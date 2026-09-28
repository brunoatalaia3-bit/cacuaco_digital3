<?php
/**
 * ELIMINAR UTILIZADOR NO MYSQL
 * POST/DELETE /api/v1/auth/eliminar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'DELETE'])) {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id    = (int)($input['id'] ?? $_GET['id'] ?? 0);
$email = strtolower(trim($input['email'] ?? $_GET['email'] ?? ''));

if ($id <= 0 && empty($email)) {
    sendJsonResponse(false, 'ID ou E-mail é obrigatório para remoção', null, 400);
}

try {
    $db = getDatabaseConnection();

    if ($id > 0) {
        $stmt = $db->prepare("DELETE FROM usuarios_admin WHERE id = :id");
        $stmt->execute([':id' => $id]);
    } else {
        $stmt = $db->prepare("DELETE FROM usuarios_admin WHERE LOWER(email) = :email");
        $stmt->execute([':email' => $email]);
    }

    if ($stmt->rowCount() > 0) {
        sendJsonResponse(true, 'Utilizador eliminado com sucesso do MySQL');
    } else {
        sendJsonResponse(false, 'Nenhum utilizador encontrado com o identificador fornecido', null, 404);
    }

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao eliminar utilizador do MySQL: ' . $e->getMessage(), null, 500);
}
