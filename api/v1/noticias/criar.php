<?php
/**
 * CRIAR NOTÍCIA NO MYSQL
 * POST /api/v1/noticias/criar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();

$titulo    = trim($input['titulo'] ?? $input['title'] ?? '');
$resumo    = trim($input['resumo'] ?? $input['summary'] ?? '');
$conteudo  = trim($input['conteudo'] ?? $input['content'] ?? '');
$categoria = trim($input['categoria'] ?? $input['category'] ?? 'Geral');
$imagem    = trim($input['imagem'] ?? $input['image'] ?? '');
$autor     = trim($input['autor'] ?? $input['author'] ?? 'Gabinete de Comunicação Social');
$destaque  = !empty($input['destaque'] ?? $input['featured'] ?? false) ? 1 : 0;
$dataPub   = trim($input['data_publicacao'] ?? $input['date'] ?? date('Y-m-d'));

if (empty($titulo)) {
    sendJsonResponse(false, 'O título da notícia é obrigatório', null, 400);
}
if (empty($conteudo) && empty($resumo)) {
    sendJsonResponse(false, 'O conteúdo da notícia é obrigatório', null, 400);
}
if (empty($resumo)) {
    $resumo = mb_substr(strip_tags($conteudo), 0, 150) . '...';
}

try {
    $db = getDatabaseConnection();
    $sql = "INSERT INTO noticias (titulo, resumo, conteudo, categoria, imagem, data_publicacao, autor, destaque) 
            VALUES (:titulo, :resumo, :conteudo, :categoria, :imagem, :dataPub, :autor, :destaque)";

    $stmt = $db->prepare($sql);
    $stmt->execute([
        ':titulo'    => $titulo,
        ':resumo'    => $resumo,
        ':conteudo'  => $conteudo,
        ':categoria' => $categoria,
        ':imagem'    => $imagem,
        ':dataPub'   => $dataPub,
        ':autor'     => $autor,
        ':destaque'  => $destaque
    ]);

    $newId = $db->lastInsertId();

    sendJsonResponse(true, 'Notícia criada com sucesso no MySQL', [
        'id'          => String($newId),
        'title'       => $titulo,
        'summary'     => $resumo,
        'content'     => $conteudo,
        'category'    => $categoria,
        'image'       => $imagem,
        'imageUrl'    => $imagem,
        'date'        => $dataPub,
        'author'      => $autor,
        'featured'    => (bool)$destaque,
        'status'      => 'Publicado'
    ], 201);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao gravar notícia no MySQL: ' . $e->getMessage(), null, 500);
}
