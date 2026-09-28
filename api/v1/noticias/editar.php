<?php
/**
 * EDITAR NOTÍCIA NO MYSQL
 * POST/PUT /api/v1/noticias/editar.php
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
    sendJsonResponse(false, 'ID da notícia é obrigatório para edição', null, 400);
}

$titulo    = trim($input['titulo'] ?? $input['title'] ?? '');
$resumo    = trim($input['resumo'] ?? $input['summary'] ?? '');
$conteudo  = trim($input['conteudo'] ?? $input['content'] ?? '');
$categoria = trim($input['categoria'] ?? $input['category'] ?? '');
$imagem    = trim($input['imagem'] ?? $input['image'] ?? '');
$autor     = trim($input['autor'] ?? $input['author'] ?? '');
$destaque  = isset($input['destaque']) || isset($input['featured']) ? (!empty($input['destaque'] ?? $input['featured']) ? 1 : 0) : null;

try {
    $db = getDatabaseConnection();

    $updates = [];
    $params  = [':id' => $id];

    if (!empty($titulo)) {
        $updates[] = "titulo = :titulo";
        $params[':titulo'] = $titulo;
    }
    if (!empty($resumo)) {
        $updates[] = "resumo = :resumo";
        $params[':resumo'] = $resumo;
    }
    if (!empty($conteudo)) {
        $updates[] = "conteudo = :conteudo";
        $params[':conteudo'] = $conteudo;
    }
    if (!empty($categoria)) {
        $updates[] = "categoria = :categoria";
        $params[':categoria'] = $categoria;
    }
    if (!empty($imagem)) {
        $updates[] = "imagem = :imagem";
        $params[':imagem'] = $imagem;
    }
    if (!empty($autor)) {
        $updates[] = "autor = :autor";
        $params[':autor'] = $autor;
    }
    if ($destaque !== null) {
        $updates[] = "destaque = :destaque";
        $params[':destaque'] = $destaque;
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo para atualizar foi fornecido', null, 400);
    }

    $sql = "UPDATE noticias SET " . implode(', ', $updates) . " WHERE id = :id";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);

    sendJsonResponse(true, 'Notícia atualizada com sucesso no MySQL');

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao atualizar notícia no MySQL: ' . $e->getMessage(), null, 500);
}
