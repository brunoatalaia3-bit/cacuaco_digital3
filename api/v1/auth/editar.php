<?php
/**
 * EDITAR UTILIZADOR (REVOGA SESSÕES EM SUSPENSÃO OU MUDANÇA DE PERFIL)
 * POST/PUT /api/v1/auth/editar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PUT', 'PATCH']);
$actor = authenticateRequest(true);
requirePermission($actor, 'utilizadores', 'editar');

$input = getJsonInput();
$id = (int)($input['id'] ?? 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do utilizador é obrigatório.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $curStmt = $db->prepare(
        'SELECT u.*, p.codigo AS perfil_codigo, p.nivel_hierarquia
         FROM utilizadores u
         JOIN perfis_acesso p ON p.id = u.perfil_id
         WHERE u.id = :id AND u.eliminado_em IS NULL
         LIMIT 1'
    );
    $curStmt->execute([':id' => $id]);
    $current = $curStmt->fetch();
    if (!$current) {
        sendJsonResponse(false, 'Utilizador não encontrado.', null, 404);
    }

    if ($actor['perfil_codigo'] !== 'admin_geral' && (int)$current['nivel_hierarquia'] <= (int)$actor['nivel_hierarquia']) {
        sendJsonResponse(false, 'Sem permissão para alterar este utilizador.', null, 403);
    }

    $updates = [];
    $params = [':id' => $id, ':actor' => $actor['id'], ':agora' => utcNow()];
    $mustRevokeSessions = false;
    $newEstado = $current['estado'];

    if (isset($input['nome']) || isset($input['nome_completo'])) {
        $nome = trim((string)($input['nome'] ?? $input['nome_completo']));
        if ($nome !== '') {
            $updates[] = 'nome_completo = :nome';
            $params[':nome'] = $nome;
        }
    }
    if (array_key_exists('telefone', $input)) {
        $updates[] = 'telefone = :tel';
        $params[':tel'] = trim((string)$input['telefone']) ?: null;
    }
    if (array_key_exists('cargo', $input)) {
        $updates[] = 'cargo = :cargo';
        $params[':cargo'] = trim((string)$input['cargo']) ?: null;
    }
    if (isset($input['estado'])) {
        $estado = trim((string)$input['estado']);
        if (!in_array($estado, ['pendente', 'ativo', 'suspenso', 'inativo'], true)) {
            sendJsonResponse(false, 'Estado inválido.', null, 400);
        }
        $updates[] = 'estado = :estado';
        $params[':estado'] = $estado;
        $newEstado = $estado;
        if ($estado !== 'ativo') {
            $mustRevokeSessions = true;
        }
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo válido fornecido para atualização.', null, 400);
    }

    $updates[] = 'atualizado_por_id = :actor';
    $updates[] = 'atualizado_em = :agora';

    $db->beginTransaction();

    $sql = 'UPDATE utilizadores SET ' . implode(', ', $updates) . ' WHERE id = :id';
    $stmt = $db->prepare($sql);
    $stmt->execute($params);

    if ($newEstado !== 'ativo') {
        $delCoord = $db->prepare('DELETE FROM instituicao_coordenador_ativo WHERE utilizador_id = :uid');
        $delCoord->execute([':uid' => $id]);
    }

    if ($mustRevokeSessions) {
        revokeAllUserSessions($db, $id);
    }

    logAudit($db, $actor['id'], 'UTILIZADOR_EDITADO', 'utilizadores', 'utilizadores', $id, 'Dados do utilizador atualizados.');
    $db->commit();

    sendJsonResponse(true, 'Utilizador atualizado com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao atualizar utilizador.');
}
