<?php
/**
 * EDITAR EVENTO MUNICIPAL
 * POST/PUT /api/v1/eventos/editar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PUT', 'PATCH']);
$user = authenticateRequest(true);
requirePermission($user, 'eventos', 'editar');

$input = getJsonInput();
$id = (int)($input['id'] ?? 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do evento é obrigatório.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $curStmt = $db->prepare('SELECT id, direcao_origem_id FROM eventos WHERE id = :id AND eliminado_em IS NULL LIMIT 1');
    $curStmt->execute([':id' => $id]);
    $current = $curStmt->fetch();
    if (!$current) {
        sendJsonResponse(false, 'Evento não encontrado.', null, 404);
    }

    if (!isMunicipalWideUser($user)) {
        enforceDirectionScope($user, $current['direcao_origem_id'] !== null ? (int)$current['direcao_origem_id'] : null);
    }

    $updates = [];
    $params = [':id' => $id, ':atualizado' => utcNow()];
    foreach (['titulo', 'descricao', 'categoria', 'data_evento', 'hora_evento', 'local_evento', 'nota_devolucao'] as $field) {
        if (array_key_exists($field, $input)) {
            $val = trim((string)$input[$field]);
            $updates[] = "`{$field}` = :f_{$field}";
            $params[":f_{$field}"] = $val !== '' ? $val : null;
        }
    }
    if (array_key_exists('estado', $input)) {
        $novoEstado = trim((string)$input['estado']);
        if (!in_array($novoEstado, ['rascunho', 'em_revisao', 'publicado', 'cancelado', 'arquivado'], true)) {
            sendJsonResponse(false, 'Estado inválido.', null, 400);
        }
        if ($novoEstado === 'publicado') {
            requirePermission($user, 'eventos', 'aprovar');
            $updates[] = 'aprovado_por_id = :aprov_id';
            $params[':aprov_id'] = $user['id'];
        }
        $updates[] = 'estado = :estado';
        $params[':estado'] = $novoEstado;
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo válido fornecido.', null, 400);
    }
    $updates[] = 'atualizado_em = :atualizado';

    $db->beginTransaction();
    $stmt = $db->prepare('UPDATE eventos SET ' . implode(', ', $updates) . ' WHERE id = :id');
    $stmt->execute($params);
    logAudit($db, $user['id'], 'EVENTO_EDITADO', 'eventos', 'eventos', $id, 'Evento atualizado.');
    $db->commit();

    sendJsonResponse(true, 'Evento atualizado com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao atualizar evento.');
}
