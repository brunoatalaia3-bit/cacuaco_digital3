<?php
/**
 * ARQUIVAMENTO / ELIMINAÇÃO LÓGICA (SOFT DELETE) DE PROTOCOLO
 * POST/DELETE /api/v1/protocolos/eliminar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'DELETE']);
$user = authenticateRequest(true);
requirePermission($user, 'protocolos', 'eliminar');

$input = getJsonInput();
$id = (int)($input['id'] ?? $_GET['id'] ?? 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do protocolo é obrigatório.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $agora = utcNow();

    $db->beginTransaction();
    $stmt = $db->prepare(
        "UPDATE protocolos
         SET eliminado_em = :elim, estado = 'arquivado', atualizado_em = :atualizado
         WHERE id = :id AND eliminado_em IS NULL"
    );
    $stmt->execute([':elim' => $agora, ':atualizado' => $agora, ':id' => $id]);

    if ($stmt->rowCount() === 0) {
        $db->rollBack();
        sendJsonResponse(false, 'Protocolo não encontrado.', null, 404);
    }

    logAudit($db, $user['id'], 'PROTOCOLO_ELIMINADO_LOGICO', 'protocolos', 'protocolos', $id, 'Protocolo marcado como eliminado logicamente (soft delete).');
    $db->commit();

    sendJsonResponse(true, 'Protocolo removido logicamente com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao remover protocolo.');
}
