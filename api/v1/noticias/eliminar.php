<?php
/**
 * ELIMINAR NOTÍCIA NO MYSQL
 * POST/DELETE /api/v1/noticias/eliminar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'DELETE'])) {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id    = (int)($input['id'] ?? $_GET['id'] ?? 0);

if ($id <= 0) {
    sendJsonResponse(false, 'ID da notícia é obrigatório para remoção', null, 400);
}

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare("DELETE FROM noticias WHERE id = :id");
    $stmt->execute([':id' => $id]);

    if ($stmt->rowCount() > 0) {
        sendJsonResponse(true, 'Notícia eliminada com sucesso do MySQL');
    } else {
        sendJsonResponse(false, 'Nenhuma notícia encontrada com o ID fornecido', null, 404);
    }

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao eliminar notícia do MySQL: ' . $e->getMessage(), null, 500);
}
