<?php
/**
 * LISTAR REGISTOS DE AUDITORIA (SOMENTE LEITURA)
 * GET /api/v1/auditoria/listar.php
 * Requer permissão auditoria:visualizar.
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(true);
requirePermission($user, 'auditoria', 'visualizar');

$modulo = trim((string)($_GET['modulo'] ?? ''));
$acao = trim((string)($_GET['acao'] ?? ''));
$utilizadorId = isset($_GET['utilizador_id']) && $_GET['utilizador_id'] !== '' ? (int)$_GET['utilizador_id'] : null;
$dataInicio = trim((string)($_GET['data_inicio'] ?? ''));
$dataFim = trim((string)($_GET['data_fim'] ?? ''));

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams(50, 200);

    $where = [];
    $params = [];

    if ($modulo !== '') {
        $where[] = 'a.modulo = :modulo';
        $params[':modulo'] = mb_substr($modulo, 0, 80);
    }
    if ($acao !== '') {
        $where[] = 'a.acao = :acao';
        $params[':acao'] = mb_substr($acao, 0, 80);
    }
    if ($utilizadorId !== null && $utilizadorId > 0) {
        $where[] = 'a.utilizador_id = :uid';
        $params[':uid'] = $utilizadorId;
    }
    if ($dataInicio !== '') {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataInicio)) {
            sendJsonResponse(false, 'data_inicio inválida (use YYYY-MM-DD).', null, 422);
        }
        $where[] = 'a.criado_em >= :dt_ini';
        $params[':dt_ini'] = $dataInicio . ' 00:00:00';
    }
    if ($dataFim !== '') {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataFim)) {
            sendJsonResponse(false, 'data_fim inválida (use YYYY-MM-DD).', null, 422);
        }
        $where[] = 'a.criado_em <= :dt_fim';
        $params[':dt_fim'] = $dataFim . ' 23:59:59';
    }

    $whereSql = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

    $countStmt = $db->prepare("SELECT COUNT(*) FROM auditoria_logs a {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare(
        "SELECT a.id, a.utilizador_id, u.nome_completo AS utilizador_nome, u.email AS utilizador_email,
                a.acao, a.modulo, a.entidade_tipo, a.entidade_id, a.resumo,
                a.detalhe_anterior, a.detalhe_novo, a.ip_origem, a.criado_em
         FROM auditoria_logs a
         LEFT JOIN utilizadores u ON u.id = a.utilizador_id
         {$whereSql}
         ORDER BY a.id DESC
         LIMIT :lim OFFSET :off"
    );
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v, is_int($v) ? PDO::PARAM_INT : PDO::PARAM_STR);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['id'] = (int)$row['id'];
        $row['utilizador_id'] = $row['utilizador_id'] !== null ? (int)$row['utilizador_id'] : null;
        $row['entidade_id'] = $row['entidade_id'] !== null ? (int)$row['entidade_id'] : null;
    }
    unset($row);

    sendJsonResponse(true, 'Registos de auditoria carregados.', $rows, 200, [
        'page' => $pag['page'],
        'limit' => $pag['limit'],
        'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar registos de auditoria.');
}
