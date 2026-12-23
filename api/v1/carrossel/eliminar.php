<?php
/**
 * DESATIVAR SLIDE DO CARROSSEL (SOFT DISABLE)
 * POST/DELETE /api/v1/carrossel/eliminar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'DELETE']);
$user = authenticateRequest(true);
if (!hasPermission($user, 'configuracoes', 'eliminar') && !hasPermission($user, 'configuracoes', 'editar')) {
    sendJsonResponse(false, 'Sem permissão para remover slides do carrossel.', null, 403);
}

$input = getJsonInput();
$id = isset($input['id']) ? (int)$input['id'] : (isset($_GET['id']) ? (int)$_GET['id'] : 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do slide inválido.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $chk = $db->prepare('SELECT id, titulo FROM carrossel_slides WHERE id = :id LIMIT 1');
    $chk->execute([':id' => $id]);
    $row = $chk->fetch();
    if (!$row) {
        sendJsonResponse(false, 'Slide não encontrado.', null, 404);
    }

    $upd = $db->prepare('UPDATE carrossel_slides SET ativo = 0, atualizado_por_id = :uid, atualizado_em = :at WHERE id = :id');
    $upd->execute([':uid' => $user['id'], ':at' => utcNow(), ':id' => $id]);

    logAudit($db, $user['id'], 'desativar', 'configuracoes', 'carrossel_slide', $id, 'Slide desativado: ' . $row['titulo']);
    sendJsonResponse(true, 'Slide desativado com sucesso.');
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao desativar slide do carrossel.');
}
