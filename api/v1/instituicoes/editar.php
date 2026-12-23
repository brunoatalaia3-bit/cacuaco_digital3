<?php
/**
 * EDITAR INSTITUIÇÃO MUNICIPAL (RESPEITA ÂMBITO DE DIREÇÃO OU COORDENADOR)
 * POST/PUT /api/v1/instituicoes/editar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PUT', 'PATCH']);
$user = authenticateRequest(true);
requirePermission($user, 'instituicoes', 'editar');

$input = getJsonInput();
$id = (int)($input['id'] ?? 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID da instituição é obrigatório.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $curStmt = $db->prepare('SELECT id, direcao_id, estado_aprovacao FROM instituicoes WHERE id = :id AND eliminado_em IS NULL LIMIT 1');
    $curStmt->execute([':id' => $id]);
    $current = $curStmt->fetch();
    if (!$current) {
        sendJsonResponse(false, 'Instituição não encontrada.', null, 404);
    }

    enforceInstitutionScope($user, (int)$current['id'], (int)$current['direcao_id']);

    $allowedFields = [
        'nome', 'sigla', 'endereco', 'telefone', 'email',
        'horario_funcionamento', 'nivel_ensino_ou_especialidade', 'area_setorial',
        'descricao', 'observacoes', 'director_nome', 'director_cargo',
        'estado_operacional', 'visibilidade'
    ];
    $updates = [];
    $params = [':id' => $id, ':actor' => $user['id'], ':agora' => utcNow()];

    foreach ($allowedFields as $field) {
        if (array_key_exists($field, $input)) {
            $val = trim((string)$input[$field]);
            $updates[] = "`{$field}` = :f_{$field}";
            $params[":f_{$field}"] = $val !== '' ? $val : null;
        }
    }

    if (array_key_exists('estado_aprovacao', $input)) {
        $novoAprov = trim((string)$input['estado_aprovacao']);
        if (!in_array($novoAprov, ['rascunho','pendente_aprovacao','em_revisao','aprovada','publicada','rejeitada','arquivada'], true)) {
            sendJsonResponse(false, 'estado_aprovacao inválido.', null, 400);
        }
        if (in_array($novoAprov, ['aprovada', 'publicada'], true)) {
            requirePermission($user, 'instituicoes', 'aprovar');
            $updates[] = 'aprovado_por_id = :aprov_uid';
            $updates[] = 'aprovado_em = :aprov_em';
            $params[':aprov_uid'] = $user['id'];
            $params[':aprov_em'] = utcNow();
        }
        $updates[] = 'estado_aprovacao = :aprov_est';
        $params[':aprov_est'] = $novoAprov;
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo válido fornecido para atualização.', null, 400);
    }

    $updates[] = 'atualizado_por_id = :actor';
    $updates[] = 'atualizado_em = :agora';

    $db->beginTransaction();
    $stmt = $db->prepare('UPDATE instituicoes SET ' . implode(', ', $updates) . ' WHERE id = :id');
    $stmt->execute($params);
    logAudit($db, $user['id'], 'INSTITUICAO_EDITADA', 'instituicoes', 'instituicoes', $id, 'Dados da instituição atualizados.');
    $db->commit();

    sendJsonResponse(true, 'Instituição atualizada com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao atualizar instituição.');
}
