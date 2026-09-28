<?php
/**
 * EDITAR EVENTO NO MYSQL
 * POST/PUT /api/v1/eventos/editar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'PUT'])) {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id    = (int)($input['id'] ?? 0);

if ($id <= 0) {
    sendJsonResponse(false, 'ID do evento é obrigatório para edição', null, 400);
}

$titulo    = trim($input['titulo'] ?? $input['title'] ?? '');
$descricao = trim($input['descricao'] ?? $input['description'] ?? '');
$categoria = trim($input['categoria'] ?? '');
$data      = trim($input['data'] ?? '');
$local     = trim($input['local'] ?? '');
$imagem    = trim($input['imagem'] ?? $input['image'] ?? '');
$status    = trim($input['status'] ?? '');

try {
    $db = getDatabaseConnection();

    $updates = [];
    $params  = [':id' => $id];

    if (!empty($titulo)) {
        $updates[] = "titulo = :titulo";
        $params[':titulo'] = $titulo;
    }
    if (!empty($descricao)) {
        $updates[] = "descricao = :desc";
        $params[':desc'] = $descricao;
    }
    if (!empty($categoria)) {
        $updates[] = "categoria = :cat";
        $params[':cat'] = $categoria;
    }
    if (!empty($data)) {
        $updates[] = "data = :data";
        $params[':data'] = $data;
    }
    if (!empty($local)) {
        $updates[] = "local = :local";
        $params[':local'] = $local;
    }
    if (!empty($imagem)) {
        $updates[] = "imagem = :img";
        $params[':img'] = $imagem;
    }
    if (!empty($status)) {
        $updates[] = "status = :status";
        $params[':status'] = $status;
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo fornecido para atualização', null, 400);
    }

    $sql = "UPDATE eventos SET " . implode(', ', $updates) . " WHERE id = :id";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);

    sendJsonResponse(true, 'Evento atualizado com sucesso no MySQL');

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao atualizar evento no MySQL: ' . $e->getMessage(), null, 500);
}
