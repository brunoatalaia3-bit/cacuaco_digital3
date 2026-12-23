<?php
/**
 * LISTAR CADASTRAMENTOS COMERCIAIS
 * GET /api/v1/cadastramentos/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(true);
requirePermission($user, 'cadastramentos', 'visualizar');

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams();
    $search = trim((string)($_GET['search'] ?? $_GET['q'] ?? ''));

    $where = ['c.eliminado_em IS NULL'];
    $params = [];

    if ($search !== '') {
        $like = '%' . $search . '%';
        $where[] = '(c.nome_comercial LIKE :q1 OR c.razao_social LIKE :q2 OR c.nif LIKE :q3 OR c.numero_alvara LIKE :q4)';
        $params[':q1'] = $like;
        $params[':q2'] = $like;
        $params[':q3'] = $like;
        $params[':q4'] = $like;
    }

    $whereSql = implode(' AND ', $where);
    $countStmt = $db->prepare("SELECT COUNT(*) FROM cadastramentos_comerciais c WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare(
        "SELECT c.*, dt.nome AS distrito_nome, b.nome AS bairro_nome
         FROM cadastramentos_comerciais c
         LEFT JOIN distritos dt ON dt.id = c.distrito_id
         LEFT JOIN bairros b ON b.id = c.bairro_id
         WHERE {$whereSql}
         ORDER BY c.id DESC
         LIMIT :lim OFFSET :off"
    );
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    sendJsonResponse(true, 'Cadastramentos comerciais carregados.', $stmt->fetchAll(), 200, [
        'page' => $pag['page'], 'limit' => $pag['limit'], 'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar cadastramentos comerciais.');
}
