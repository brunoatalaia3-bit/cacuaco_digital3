<?php
/**
 * CRIAR EVENTO NO MYSQL
 * POST /api/v1/eventos/criar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();

$titulo    = trim($input['titulo'] ?? $input['title'] ?? '');
$descricao = trim($input['descricao'] ?? $input['description'] ?? '');
$categoria = trim($input['categoria'] ?? 'Geral');
$data      = trim($input['data'] ?? $input['date'] ?? date('Y-m-d'));
$local     = trim($input['local'] ?? $input['location'] ?? 'Cacuaco');
$imagem    = trim($input['imagem'] ?? $input['image'] ?? '');
$status    = trim($input['status'] ?? 'Publicado');

if (empty($titulo)) {
    sendJsonResponse(false, 'O título do evento é obrigatório', null, 400);
}

try {
    $db = getDatabaseConnection();

    $stmt = $db->prepare("INSERT INTO eventos (titulo, descricao, categoria, data, local, imagem, status) VALUES (:titulo, :desc, :cat, :data, :local, :img, :status)");
    $stmt->execute([
        ':titulo' => $titulo,
        ':desc'   => $descricao,
        ':cat'    => $categoria,
        ':data'   => $data,
        ':local'  => $local,
        ':img'    => $imagem,
        ':status' => $status
    ]);

    $newId = $db->lastInsertId();

    sendJsonResponse(true, 'Evento criado com sucesso no MySQL', [
        'id'        => String($newId),
        'titulo'    => $titulo,
        'descricao' => $descricao,
        'categoria' => $categoria,
        'data'      => $data,
        'local'     => $local,
        'imagem'    => $imagem,
        'status'    => $status
    ], 201);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao criar evento no MySQL: ' . $e->getMessage(), null, 500);
}
