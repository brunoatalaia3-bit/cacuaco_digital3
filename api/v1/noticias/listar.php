<?php
/**
 * LISTAR NOTÍCIAS DO MYSQL
 * GET /api/v1/noticias/listar.php
 */

require_once __DIR__ . '/../db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

try {
    $db = getDatabaseConnection();
    $categoria = trim($_GET['categoria'] ?? '');
    $limite    = (int)($_GET['limite'] ?? 50);

    $sql = "SELECT id, titulo, resumo, conteudo, categoria, imagem, data_publicacao AS date, autor, destaque FROM noticias WHERE 1=1";
    $params = [];

    if (!empty($categoria)) {
        $sql .= " AND categoria = :cat";
        $params[':cat'] = $categoria;
    }

    $sql .= " ORDER BY data_publicacao DESC, id DESC LIMIT " . max(1, min(200, $limite));

    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $noticias = $stmt->fetchAll();

    $formatted = array_map(function($n) {
        return [
            'id'          => String($n['id']),
            'title'       => $n['titulo'],
            'summary'     => $n['resumo'],
            'content'     => $n['conteudo'],
            'category'    => $n['categoria'],
            'image'       => $n['imagem'],
            'imageUrl'    => $n['imagem'],
            'date'        => $n['date'],
            'author'      => $n['autor'],
            'featured'    => (bool)$n['destaque'],
            'status'      => 'Publicado',
            'publishedAt' => $n['date']
        ];
    }, $noticias);

    sendJsonResponse(true, 'Notícias recuperadas com sucesso do MySQL', $formatted);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao carregar notícias do MySQL: ' . $e->getMessage(), null, 500);
}
