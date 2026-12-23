<?php
/**
 * LISTAR NOTÍCIAS (PÚBLICO SÓ PUBLICADAS OU AUTENTICADO)
 * GET /api/v1/noticias/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(false);

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams();
    $categoria = trim((string)($_GET['categoria'] ?? ''));

    $where = ['eliminado_em IS NULL'];
    $params = [];

    if ($user === null) {
        $where[] = "estado = 'publicado'";
    } else {
        requirePermission($user, 'noticias', 'visualizar');
    }

    if ($categoria !== '') {
        $where[] = 'categoria = :cat';
        $params[':cat'] = $categoria;
    }

    $whereSql = implode(' AND ', $where);
    $countStmt = $db->prepare("SELECT COUNT(*) FROM noticias WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare(
        "SELECT id, slug, titulo, resumo, conteudo, categoria, imagem_capa_doc_id,
                direcao_origem_id, autor_nome, destaque, estado, data_publicacao, visualizacoes, criado_em
         FROM noticias
         WHERE {$whereSql}
         ORDER BY COALESCE(data_publicacao, criado_em) DESC, id DESC
         LIMIT :lim OFFSET :off"
    );
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    sendJsonResponse(true, 'Notícias carregadas com sucesso.', $stmt->fetchAll(), 200, [
        'page' => $pag['page'], 'limit' => $pag['limit'], 'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar notícias.');
}
