<?php
/**
 * ENDPOINT DE CONSULTA DE PROTOCOLO (PHP + MySQL)
 * GET /backend/api/protocolos/consultar.php?q=PROT-2026-123456
 */

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse('error', 'Método não permitido', null, 405);
}

$busca = trim($_GET['q'] ?? $_GET['protocolo'] ?? $_GET['bi'] ?? '');

if (empty($busca)) {
    sendJsonResponse('error', 'Informe o número do protocolo ou número do BI para consulta', null, 400);
}

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare("SELECT * FROM protocolos WHERE numero_protocolo = :busca OR bi = :busca ORDER BY id DESC LIMIT 5");
    $stmt->execute([':busca' => $busca]);
    $resultados = $stmt->fetchAll();

    if ($resultados) {
        sendJsonResponse('success', 'Protocolo(s) encontrado(s)', $resultados);
    } else {
        sendJsonResponse('error', 'Nenhum protocolo encontrado com a chave informada', null, 404);
    }
} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao consultar protocolo: ' . $e->getMessage(), null, 500);
}
