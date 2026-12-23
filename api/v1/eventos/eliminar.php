<?php
/**
 * ELIMINAÇÃO LÓGICA (SOFT DELETE) DE EVENTO
 * POST/DELETE /api/v1/eventos/eliminar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'DELETE']);
$user = authenticateRequest(true);
requirePermission($user, 'eventos', 'eliminar');

$input = getJsonInput();
$id = (int)($input['id'] ?? $_GET['id'] ?? 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do evento é obrigatório.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $agora = utcNow();
    $db->beginTransaction();
    $stmt = $db->prepare("UPDATE eventos SET estado = 'arquivado', eliminado_em = :elim, atualizado_em = :atualizado WHERE id = :id AND eliminado_em IS NULL");
    $stmt->execute([':elim' => $agora, ':atualizado' => $agora, ':id' => $id]);
    if ($stmt->rowCount() === 0) {
        $db->rollBack();
        sendJsonResponse(false, 'Evento não encontrado.', null, 404);
    }
    logAudit($db, $user['id'], 'EVENTO_ELIMINADO_LOGICO', 'eventos', 'eventos', $id, 'Evento arquivado logicamente.');
    $db->commit();
    sendJsonResponse(true, 'Evento removido logicamente com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao remover evento.');
}
