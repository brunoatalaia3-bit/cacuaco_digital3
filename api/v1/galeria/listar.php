<?php
/**
 * LISTAR ITENS DA GALERIA MUNICIPAL
 * GET /api/v1/galeria/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(false);
$verTodos = ($user !== null && hasPermission($user, 'galeria', 'visualizar'));
$categoria = trim((string)($_GET['categoria'] ?? ''));

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams(30, 100);
    $where = ['g.eliminado_em IS NULL'];
    $params = [];

    if (!$verTodos) {
        $where[] = "g.estado = 'publicado'";
    }
    if ($categoria !== '') {
        $where[] = 'g.categoria = :cat';
        $params[':cat'] = mb_substr($categoria, 0, 80);
    }

    $whereSql = implode(' AND ', $where);
    $countStmt = $db->prepare("SELECT COUNT(*) FROM galeria_itens g WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare(
        "SELECT g.*, d.uuid_publico AS imagem_uuid, d.url_externa_legada AS imagem_url_legada
         FROM galeria_itens g
         LEFT JOIN documentos d ON d.id = g.imagem_doc_id
         WHERE {$whereSql}
         ORDER BY g.data_registo DESC, g.id DESC
         LIMIT :lim OFFSET :off"
    );
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v, PDO::PARAM_STR);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll();

    foreach ($rows as &$r) {
        $r['id'] = (int)$r['id'];
        $r['imagem_url'] = !empty($r['imagem_uuid'])
            ? ('/api/v1/documentos/download.php?uuid=' . urlencode($r['imagem_uuid']))
            : ($r['imagem_url_legada'] ?? '');
    }
    unset($r);

    sendJsonResponse(true, 'Galeria carregada.', $rows, 200, [
        'page' => $pag['page'],
        'limit' => $pag['limit'],
        'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar galeria municipal.');
}
