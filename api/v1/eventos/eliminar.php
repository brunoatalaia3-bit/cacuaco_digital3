<?php
/**
 * ELIMINAR EVENTO NO MYSQL
 * POST/DELETE /api/v1/eventos/eliminar.php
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
    sendJsonResponse(false, 'ID do evento é obrigatório para remoção', null, 400);
}

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare("DELETE FROM eventos WHERE id = :id");
    $stmt->execute([':id' => $id]);

    if ($stmt->rowCount() > 0) {
        sendJsonResponse(true, 'Evento eliminado com sucesso do MySQL');
    } else {
        sendJsonResponse(false, 'Nenhum evento encontrado com o ID fornecido', null, 404);
    }

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao eliminar evento do MySQL: ' . $e->getMessage(), null, 500);
}
