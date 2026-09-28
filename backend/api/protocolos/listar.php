<?php
/**
 * ENDPOINT DE LISTAGEM DE PROTOCOLOS (PAINEL ADMIN)
 * GET /backend/api/protocolos/listar.php
 */

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse('error', 'Método não permitido', null, 405);
}

try {
    $db = getDatabaseConnection();
    $estado = trim($_GET['estado'] ?? '');
    $categoria = trim($_GET['categoria'] ?? '');

    $sql = "SELECT * FROM protocolos WHERE 1=1";
    $params = [];

    if (!empty($estado)) {
        $sql .= " AND estado = :estado";
        $params[':estado'] = $estado;
    }

    if (!empty($categoria)) {
        $sql .= " AND categoria LIKE :categoria";
        $params[':categoria'] = "%{$categoria}%";
    }

    $sql .= " ORDER BY id DESC LIMIT 100";

    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $lista = $stmt->fetchAll();

    sendJsonResponse('success', 'Lista de protocolos recuperada', $lista);

} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao carregar protocolos: ' . $e->getMessage(), null, 500);
}
