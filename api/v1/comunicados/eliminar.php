<?php
/**
 * ELIMINAR (SOFT DELETE) COMUNICADO INTERNO
 * POST/DELETE /api/v1/comunicados/eliminar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'DELETE']);
$user = authenticateRequest(true);
requirePermission($user, 'comunicacoes', 'eliminar');

$input = getJsonInput();
$id = isset($input['id']) ? (int)$input['id'] : (isset($_GET['id']) ? (int)$_GET['id'] : 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do comunicado inválido.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $chk = $db->prepare('SELECT id, assunto FROM comunicados WHERE id = :id AND eliminado_em IS NULL LIMIT 1');
    $chk->execute([':id' => $id]);
    $row = $chk->fetch();
    if (!$row) {
        sendJsonResponse(false, 'Comunicado não encontrado.', null, 404);
    }

    $agora = utcNow();
    $upd = $db->prepare('UPDATE comunicados SET eliminado_em = :elim, atualizado_em = :at WHERE id = :id');
    $upd->execute([':elim' => $agora, ':at' => $agora, ':id' => $id]);

    logAudit($db, $user['id'], 'eliminar', 'comunicacoes', 'comunicado', $id, 'Comunicado removido logicamente: ' . $row['assunto']);
    sendJsonResponse(true, 'Comunicado eliminado com sucesso.');
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao eliminar comunicado.');
}
