<?php
/**
 * LISTAR PEDIDOS DE TRANSPORTE
 * GET /api/v1/transportes/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(true);
requirePermission($user, 'transportes', 'visualizar');

$estado = trim((string)($_GET['estado'] ?? ''));

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams(30, 100);
    $where = ['t.eliminado_em IS NULL'];
    $params = [];

    if ($estado !== '' && in_array($estado, ['recebido', 'em_analise', 'encaminhado', 'concluido', 'rejeitado'], true)) {
        $where[] = 't.estado = :estado';
        $params[':estado'] = $estado;
    }

    $whereSql = implode(' AND ', $where);
    $countStmt = $db->prepare("SELECT COUNT(*) FROM pedidos_transporte t WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare(
        "SELECT t.*, dt.nome AS distrito_nome
         FROM pedidos_transporte t
         LEFT JOIN distritos dt ON dt.id = t.distrito_id
         WHERE {$whereSql}
         ORDER BY t.id DESC
         LIMIT :lim OFFSET :off"
    );
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v, PDO::PARAM_STR);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    sendJsonResponse(true, 'Pedidos de transporte carregados.', $stmt->fetchAll(), 200, [
        'page' => $pag['page'],
        'limit' => $pag['limit'],
        'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar pedidos de transporte.');
}
