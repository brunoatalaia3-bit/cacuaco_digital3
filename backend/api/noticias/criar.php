<?php
/**
 * ENDPOINT PARA PUBLICAÇÃO DE NOTÍCIAS (ADMIN)
 * POST /backend/api/noticias/criar.php
 */

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse('error', 'Método não permitido', null, 405);
}

$input = getJsonInput();
$titulo    = trim($input['titulo'] ?? '');
$resumo    = trim($input['resumo'] ?? '');
$conteudo  = trim($input['conteudo'] ?? '');
$categoria = trim($input['categoria'] ?? 'Geral');
$imagem    = trim($input['imagem'] ?? '');

if (empty($titulo) || empty($conteudo)) {
    sendJsonResponse('error', 'Título e conteúdo da notícia são obrigatórios', null, 400);
}

try {
    $db = getDatabaseConnection();
    $sql = "INSERT INTO noticias (titulo, resumo, conteudo, categoria, imagem, data_publicacao) VALUES (:t, :r, :c, :cat, :img, CURDATE())";
    $stmt = $db->prepare($sql);
    $stmt->execute([
        ':t'   => $titulo,
        ':r'   => $resumo ?: substr($conteudo, 0, 150) . '...',
        ':c'   => $conteudo,
        ':cat' => $categoria,
        ':img' => $imagem
    ]);

    sendJsonResponse('success', 'Notícia publicada com sucesso', ['id' => $db->lastInsertId()], 201);
} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao publicar notícia: ' . $e->getMessage(), null, 500);
}
