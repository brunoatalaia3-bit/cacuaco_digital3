<?php
/**
 * EDITAR NOTÍCIA
 * POST/PUT /api/v1/noticias/editar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PUT', 'PATCH']);
$user = authenticateRequest(true);
requirePermission($user, 'noticias', 'editar');

$input = getJsonInput();
$id = (int)($input['id'] ?? 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID da notícia é obrigatório.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $curStmt = $db->prepare('SELECT id, direcao_origem_id, estado FROM noticias WHERE id = :id AND eliminado_em IS NULL LIMIT 1');
    $curStmt->execute([':id' => $id]);
    $current = $curStmt->fetch();
    if (!$current) {
        sendJsonResponse(false, 'Notícia não encontrada.', null, 404);
    }

    if (!isMunicipalWideUser($user)) {
        enforceDirectionScope($user, $current['direcao_origem_id'] !== null ? (int)$current['direcao_origem_id'] : null);
    }

    $updates = [];
    $agora = utcNow();
    $params = [':id' => $id, ':atualizado' => $agora];

    foreach (['titulo', 'resumo', 'conteudo', 'categoria'] as $field) {
        if (array_key_exists($field, $input)) {
            $updates[] = "`{$field}` = :f_{$field}";
            $params[":f_{$field}"] = trim((string)$input[$field]);
        }
    }
    if (array_key_exists('destaque', $input)) {
        $updates[] = 'destaque = :destaque';
        $params[':destaque'] = !empty($input['destaque']) ? 1 : 0;
    }
    if (array_key_exists('estado', $input)) {
        $novoEstado = trim((string)$input['estado']);
        if (!in_array($novoEstado, ['rascunho', 'em_revisao', 'publicado', 'arquivado'], true)) {
            sendJsonResponse(false, 'Estado inválido.', null, 400);
        }
        if ($novoEstado === 'publicado') {
            requirePermission($user, 'noticias', 'aprovar');
            $updates[] = 'aprovado_por_id = :aprov_id';
            $updates[] = 'data_publicacao = COALESCE(data_publicacao, :datapub)';
            $params[':aprov_id'] = $user['id'];
            $params[':datapub'] = $agora;
        }
        $updates[] = 'estado = :estado';
        $params[':estado'] = $novoEstado;
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo válido fornecido.', null, 400);
    }

    $updates[] = 'atualizado_em = :atualizado';
    $db->beginTransaction();
    $stmt = $db->prepare('UPDATE noticias SET ' . implode(', ', $updates) . ' WHERE id = :id');
    $stmt->execute($params);
    logAudit($db, $user['id'], 'NOTICIA_EDITADA', 'noticias', 'noticias', $id, 'Notícia atualizada.');
    $db->commit();

    sendJsonResponse(true, 'Notícia atualizada com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao atualizar notícia.');
}
