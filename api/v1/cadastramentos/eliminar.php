<?php
/**
 * ELIMINAR (SOFT DELETE) CADASTRAMENTO COMERCIAL
 * POST/DELETE /api/v1/cadastramentos/eliminar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'DELETE']);
$user = authenticateRequest(true);
requirePermission($user, 'cadastramentos', 'eliminar');

$input = getJsonInput();
$id = isset($input['id']) ? (int)$input['id'] : (isset($_GET['id']) ? (int)$_GET['id'] : 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do cadastramento inválido.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $chk = $db->prepare('SELECT id, nome_comercial FROM cadastramentos_comerciais WHERE id = :id AND eliminado_em IS NULL LIMIT 1');
    $chk->execute([':id' => $id]);
    $row = $chk->fetch();
    if (!$row) {
        sendJsonResponse(false, 'Cadastramento comercial não encontrado.', null, 404);
    }

    $agora = utcNow();
    $upd = $db->prepare('UPDATE cadastramentos_comerciais SET eliminado_em = :elim, atualizado_em = :at WHERE id = :id');
    $upd->execute([':elim' => $agora, ':at' => $agora, ':id' => $id]);

    logAudit($db, $user['id'], 'eliminar', 'cadastramentos', 'cadastramento_comercial', $id, 'Cadastramento removido logicamente: ' . $row['nome_comercial']);
    sendJsonResponse(true, 'Cadastramento comercial eliminado com sucesso.');
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao eliminar cadastramento comercial.');
}
