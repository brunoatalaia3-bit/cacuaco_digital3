<?php
/**
 * ENDPOINT DE LISTAGEM DE NOTÍCIAS (Otimizado com Paginação e Cache)
 * GET /backend/api/noticias/listar.php?pagina=1&limite=10&categoria=Saude
 */

require_once __DIR__ . '/../config.php';

// Cache de 60 segundos no browser / proxy móvel para poupar consultas repetidas
header('Cache-Control: public, max-age=60, stale-while-revalidate=300');

try {
    $pagina = max(1, intval($_GET['pagina'] ?? 1));
    $limite = min(50, max(1, intval($_GET['limite'] ?? 10)));
    $offset = ($pagina - 1) * $limite;
    $categoria = trim($_GET['categoria'] ?? '');

    $db = getDatabaseConnection();

    if (!empty($categoria)) {
        $stmtCount = $db->prepare("SELECT COUNT(*) FROM noticias WHERE categoria = :c");
        $stmtCount->execute([':c' => $categoria]);
        $total = (int)$stmtCount->fetchColumn();

        $stmt = $db->prepare("SELECT id, titulo, resumo, categoria, imagem, data_publicacao, destaque, autor 
                               FROM noticias 
                               WHERE categoria = :c 
                               ORDER BY data_publicacao DESC, id DESC 
                               LIMIT :limit OFFSET :offset");
        $stmt->bindValue(':c', $categoria, PDO::PARAM_STR);
        $stmt->bindValue(':limit', $limite, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
    } else {
        $total = (int)$db->query("SELECT COUNT(*) FROM noticias")->fetchColumn();

        $stmt = $db->prepare("SELECT id, titulo, resumo, categoria, imagem, data_publicacao, destaque, autor 
                               FROM noticias 
                               ORDER BY data_publicacao DESC, id DESC 
                               LIMIT :limit OFFSET :offset");
        $stmt->bindValue(':limit', $limite, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
    }

    $noticias = $stmt->fetchAll();
    $totalPaginas = max(1, ceil($total / $limite));

    sendJsonResponse('success', 'Notícias recuperadas com sucesso', [
        'itens' => $noticias,
        'paginacao' => [
            'pagina_atual' => $pagina,
            'limite' => $limite,
            'total_registos' => $total,
            'total_paginas' => $totalPaginas
        ]
    ]);
} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao listar notícias: ' . $e->getMessage(), null, 500);
}
