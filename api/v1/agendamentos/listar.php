<?php
/**
 * LISTAR AGENDAMENTOS DE ATENDIMENTO
 * GET /api/v1/agendamentos/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(true);
requirePermission($user, 'protocolos', 'visualizar');

$estado = trim((string)($_GET['estado'] ?? ''));

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams(30, 100);
    $where = [];
    $params = [];

    if ($estado !== '' && in_array($estado, ['pendente', 'confirmado', 'atendido', 'cancelado', 'faltou'], true)) {
        $where[] = 'a.estado = :estado';
        $params[':estado'] = $estado;
    }
    if (!isMunicipalWideUser($user) && $user['direcao_id'] !== null) {
        $where[] = 'a.direcao_id = :sc_dir';
        $params[':sc_dir'] = $user['direcao_id'];
    }

    $whereSql = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';
    $countStmt = $db->prepare("SELECT COUNT(*) FROM agendamentos a {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare(
        "SELECT a.*, d.nome AS direcao_nome
         FROM agendamentos a
         LEFT JOIN direcoes d ON d.id = a.direcao_id
         {$whereSql}
         ORDER BY a.data_agendada DESC, a.hora_agendada DESC
         LIMIT :lim OFFSET :off"
    );
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v, is_int($v) ? PDO::PARAM_INT : PDO::PARAM_STR);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    sendJsonResponse(true, 'Agendamentos carregados.', $stmt->fetchAll(), 200, [
        'page' => $pag['page'],
        'limit' => $pag['limit'],
        'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar agendamentos.');
}
