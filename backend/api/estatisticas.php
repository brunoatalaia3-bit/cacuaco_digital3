<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

if (file_exists(__DIR__ . '/config/database.php')) {
    require_once __DIR__ . '/config/database.php';
} elseif (file_exists(__DIR__ . '/../config/database.php')) {
    require_once __DIR__ . '/../config/database.php';
}

try {
    $db = getDatabaseConnection();
    
    $totalProtocolos = $db->query("SELECT COUNT(*) FROM protocolos")->fetchColumn();
    $protocolosPendentes = $db->query("SELECT COUNT(*) FROM protocolos WHERE estado = 'Submetido'")->fetchColumn();
    $alertasCMPC = $db->query("SELECT COUNT(*) FROM protocolos WHERE categoria = 'CMPC - Proteção Civil'")->fetchColumn();
    $noticiasTotal = $db->query("SELECT COUNT(*) FROM noticias")->fetchColumn();
    $cadastramentosTotal = $db->query("SELECT COUNT(*) FROM cadastramentos_comerciais")->fetchColumn();
    $agendamentosTotal = $db->query("SELECT COUNT(*) FROM agendamentos")->fetchColumn();

    echo json_encode([
        'sucesso' => true,
        'estatisticas' => [
            'total_protocolos' => (int)$totalProtocolos,
            'protocolos_pendentes' => (int)$protocolosPendentes,
            'alertas_cmpc' => (int)$alertasCMPC,
            'total_noticias' => (int)$noticiasTotal,
            'total_cadastramentos' => (int)$cadastramentosTotal,
            'total_agendamentos' => (int)$agendamentosTotal
        ]
    ]);
} catch (Exception $e) {
    echo json_encode(['sucesso' => false, 'erro' => $e->getMessage()]);
}
