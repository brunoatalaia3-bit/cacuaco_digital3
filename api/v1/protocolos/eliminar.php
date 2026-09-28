<?php
/**
 * ELIMINAR PROTOCOLO NO MYSQL
 * POST/DELETE /api/v1/protocolos/eliminar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

// Requer autenticação por token Bearer
authenticateRequest();

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'DELETE'])) {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id = (int)($input['id'] ?? $_GET['id'] ?? 0);
$numeroProtocolo = trim($input['numero_protocolo'] ?? $input['protocolo'] ?? $_GET['protocolo'] ?? '');

if ($id <= 0 && empty($numeroProtocolo)) {
    sendJsonResponse(false, 'ID ou Número do Protocolo é obrigatório', null, 400);
}

try {
    $db = getDatabaseConnection();

    if ($id > 0) {
        $stmt = $db->prepare("DELETE FROM protocolos WHERE id = :id");
        $stmt->execute([':id' => $id]);
    } else {
        $stmt = $db->prepare("DELETE FROM protocolos WHERE numero_protocolo = :num");
        $stmt->execute([':num' => $numeroProtocolo]);
    }

    if ($stmt->rowCount() > 0) {
        sendJsonResponse(true, 'Protocolo eliminado com sucesso do MySQL');
    } else {
        sendJsonResponse(false, 'Nenhum protocolo encontrado com o identificador fornecido', null, 404);
    }

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao eliminar protocolo no MySQL: ' . $e->getMessage(), null, 500);
}
