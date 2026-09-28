<?php
/**
 * ELIMINAR INSTITUIÇÃO / ESCOLA NO MYSQL
 * POST/DELETE /api/v1/instituicoes/eliminar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'DELETE'])) {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id    = trim($input['id'] ?? $_GET['id'] ?? '');

if (empty($id)) {
    sendJsonResponse(false, 'ID da instituição é obrigatório para remoção', null, 400);
}

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare("DELETE FROM instituicoes WHERE id = :id");
    $stmt->execute([':id' => $id]);

    if ($stmt->rowCount() > 0) {
        sendJsonResponse(true, 'Instituição/Escola eliminada com sucesso do MySQL');
    } else {
        sendJsonResponse(false, 'Nenhuma instituição encontrada com o ID fornecido', null, 404);
    }

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao eliminar instituição do MySQL: ' . $e->getMessage(), null, 500);
}
