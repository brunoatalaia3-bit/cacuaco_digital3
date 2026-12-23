<?php
/**
 * CRIAR INSTITUIÇÃO MUNICIPAL (COM RBAC, ÂMBITO E LOG DE AUDITORIA)
 * POST /api/v1/instituicoes/criar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(true);
requirePermission($user, 'instituicoes', 'criar');

$input = getJsonInput();
$nome = trim((string)($input['nome'] ?? ''));
$categoriaId = (int)($input['categoria_id'] ?? 0);
$direcaoId = (int)($input['direcao_id'] ?? 0);
$distritoId = (int)($input['distrito_id'] ?? 0);
$bairroId = isset($input['bairro_id']) && $input['bairro_id'] !== '' ? (int)$input['bairro_id'] : null;
$tipoGestao = trim((string)($input['tipo_gestao'] ?? 'publica'));
$estadoAprov = trim((string)($input['estado_aprovacao'] ?? 'pendente_aprovacao'));

if ($nome === '' || $categoriaId <= 0 || $direcaoId <= 0 || $distritoId <= 0) {
    sendJsonResponse(false, 'Nome, categoria_id, direcao_id e distrito_id são obrigatórios.', null, 400);
}
if (!in_array($tipoGestao, ['publica', 'comparticipada', 'privada', 'comunitaria'], true)) {
    sendJsonResponse(false, 'tipo_gestao inválido.', null, 400);
}
if (!in_array($estadoAprov, ['rascunho','pendente_aprovacao','em_revisao','aprovada','publicada','rejeitada','arquivada'], true)) {
    $estadoAprov = 'pendente_aprovacao';
}

enforceDirectionScope($user, $direcaoId);

try {
    $db = getDatabaseConnection();
    if ($bairroId !== null) {
        $chkBairro = $db->prepare('SELECT distrito_id FROM bairros WHERE id = :bid LIMIT 1');
        $chkBairro->execute([':bid' => $bairroId]);
        $bairroDist = $chkBairro->fetchColumn();
        if ($bairroDist === false || (int)$bairroDist !== $distritoId) {
            sendJsonResponse(false, 'O bairro informado não pertence ao distrito selecionado.', null, 422);
        }
    }

    // Só perfis com permissão aprovar podem criar diretamente como publicada/aprovada
    if (in_array($estadoAprov, ['aprovada', 'publicada'], true) && !hasPermission($user, 'instituicoes', 'aprovar')) {
        $estadoAprov = 'pendente_aprovacao';
    }

    $agora = utcNow();
    $db->beginTransaction();

    $stmt = $db->prepare(
        'INSERT INTO instituicoes
            (nome, sigla, tipo_gestao, categoria_id, direcao_id, distrito_id, bairro_id,
             endereco, telefone, email, horario_funcionamento, nivel_ensino_ou_especialidade,
             area_setorial, descricao, observacoes, director_nome, director_cargo,
             estado_operacional, estado_aprovacao, visibilidade,
             submetido_por_id, criado_por_id, criado_em, atualizado_em)
         VALUES
            (:nome, :sigla, :gestao, :cat, :dir, :dist, :bairro,
             :end, :tel, :email, :hor, :nivel,
             :area, :desc, :obs, :dnome, :dcargo,
             :op, :aprov, :vis,
             :subm, :criador, :criado, :atualizado)'
    );
    $stmt->execute([
        ':nome'       => $nome,
        ':sigla'      => trim((string)($input['sigla'] ?? '')) ?: null,
        ':gestao'     => $tipoGestao,
        ':cat'        => $categoriaId,
        ':dir'        => $direcaoId,
        ':dist'       => $distritoId,
        ':bairro'     => $bairroId,
        ':end'        => trim((string)($input['endereco'] ?? '')) ?: null,
        ':tel'        => trim((string)($input['telefone'] ?? '')) ?: null,
        ':email'      => trim((string)($input['email'] ?? '')) ?: null,
        ':hor'        => trim((string)($input['horario_funcionamento'] ?? '')) ?: null,
        ':nivel'      => trim((string)($input['nivel_ensino_ou_especialidade'] ?? '')) ?: null,
        ':area'       => trim((string)($input['area_setorial'] ?? '')) ?: null,
        ':desc'       => trim((string)($input['descricao'] ?? '')) ?: null,
        ':obs'        => trim((string)($input['observacoes'] ?? '')) ?: null,
        ':dnome'      => trim((string)($input['director_nome'] ?? '')) ?: null,
        ':dcargo'     => trim((string)($input['director_cargo'] ?? '')) ?: null,
        ':op'         => 'operacional',
        ':aprov'      => $estadoAprov,
        ':vis'        => in_array(($input['visibilidade'] ?? 'publico'), ['publico','interno','restrito'], true) ? $input['visibilidade'] : 'publico',
        ':subm'       => $user['id'],
        ':criador'    => $user['id'],
        ':criado'     => $agora,
        ':atualizado' => $agora,
    ]);
    $newId = (int)$db->lastInsertId();

    logAudit($db, $user['id'], 'INSTITUICAO_CRIADA', 'instituicoes', 'instituicoes', $newId, "Instituição criada: {$nome}.");
    $db->commit();

    sendJsonResponse(true, 'Instituição criada com sucesso.', ['id' => $newId, 'nome' => $nome, 'estado_aprovacao' => $estadoAprov], 201);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao criar instituição.');
}
