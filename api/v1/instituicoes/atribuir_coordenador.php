<?php
/**
 * ATRIBUIR OU SUBSTITUIR COORDENADOR ATIVO DE INSTITUIÇÃO (TRANSAÇÃO ATÓMICA 1:1)
 * POST /api/v1/instituicoes/atribuir_coordenador.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$actor = authenticateRequest(true);
requirePermission($actor, 'instituicoes', 'editar');
requirePermission($actor, 'utilizadores', 'editar');

$input = getJsonInput();
$instituicaoId = (int)($input['instituicao_id'] ?? 0);
$utilizadorId = (int)($input['utilizador_id'] ?? 0);

if ($instituicaoId <= 0 || $utilizadorId <= 0) {
    sendJsonResponse(false, 'instituicao_id e utilizador_id são obrigatórios.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $db->beginTransaction();

    $instStmt = $db->prepare('SELECT id, nome, direcao_id FROM instituicoes WHERE id = :id AND eliminado_em IS NULL FOR UPDATE');
    $instStmt->execute([':id' => $instituicaoId]);
    $inst = $instStmt->fetch();
    if (!$inst) {
        $db->rollBack();
        sendJsonResponse(false, 'Instituição não encontrada.', null, 404);
    }

    enforceDirectionScope($actor, (int)$inst['direcao_id']);

    $usrStmt = $db->prepare(
        "SELECT u.id, u.estado, p.codigo AS perfil_codigo
         FROM utilizadores u
         JOIN perfis_acesso p ON p.id = u.perfil_id
         WHERE u.id = :uid AND u.eliminado_em IS NULL
         LIMIT 1 FOR UPDATE"
    );
    $usrStmt->execute([':uid' => $utilizadorId]);
    $targetUser = $usrStmt->fetch();

    if (!$targetUser || $targetUser['estado'] !== 'ativo' || $targetUser['perfil_codigo'] !== 'coordenador_instituicao') {
        $db->rollBack();
        sendJsonResponse(false, 'O utilizador deve estar ativo e possuir perfil coordenador_instituicao.', null, 422);
    }

    // Remove vínculo anterior desta instituição ou deste utilizador (substituição atómica 1:1)
    $prevStmt = $db->prepare('SELECT utilizador_id FROM instituicao_coordenador_ativo WHERE instituicao_id = :inst');
    $prevStmt->execute([':inst' => $instituicaoId]);
    $prevUserId = $prevStmt->fetchColumn();

    $del = $db->prepare('DELETE FROM instituicao_coordenador_ativo WHERE instituicao_id = :inst OR utilizador_id = :uid');
    $del->execute([':inst' => $instituicaoId, ':uid' => $utilizadorId]);

    $agora = utcNow();
    $ins = $db->prepare(
        'INSERT INTO instituicao_coordenador_ativo (instituicao_id, utilizador_id, atribuido_por_id, atribuido_em)
         VALUES (:inst, :uid, :actor, :agora)'
    );
    $ins->execute([
        ':inst'  => $instituicaoId,
        ':uid'   => $utilizadorId,
        ':actor' => $actor['id'],
        ':agora' => $agora,
    ]);

    $syncUsr = $db->prepare('UPDATE utilizadores SET instituicao_id = :inst, direcao_id = :dir, atualizado_em = :agora WHERE id = :uid');
    $syncUsr->execute([
        ':inst'  => $instituicaoId,
        ':dir'   => (int)$inst['direcao_id'],
        ':agora' => $agora,
        ':uid'   => $utilizadorId,
    ]);

    logAudit(
        $db,
        $actor['id'],
        'COORDENADOR_ATRIBUIDO',
        'instituicoes',
        'instituicoes',
        $instituicaoId,
        "Coordenador ativo atualizado na instituição {$inst['nome']}.",
        ['utilizador_anterior_id' => $prevUserId !== false ? (int)$prevUserId : null],
        ['utilizador_novo_id' => $utilizadorId]
    );
    $db->commit();

    sendJsonResponse(true, 'Coordenador ativo atribuído com sucesso.', [
        'instituicao_id' => $instituicaoId,
        'utilizador_id'  => $utilizadorId,
    ]);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao atribuir coordenador ativo.');
}
