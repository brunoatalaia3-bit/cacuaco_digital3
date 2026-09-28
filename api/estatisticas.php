<?php
/**
 * API REST de Estatísticas e Indicadores Dinâmicos em Tempo Real (PHP/PDO)
 * Portal Oficial de Cacuaco Digital
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if (file_exists(__DIR__ . '/config/database.php')) {
    require_once __DIR__ . '/config/database.php';
} elseif (file_exists(__DIR__ . '/../config/database.php')) {
    require_once __DIR__ . '/../config/database.php';
} elseif (file_exists(__DIR__ . '/config.php')) {
    require_once __DIR__ . '/config.php';
}

try {
    $db = getDatabaseConnection();
    
    // Contagens seguras com tratamento de exceções
    $safeCount = function($sql) use ($db) {
        try {
            return (int)$db->query($sql)->fetchColumn();
        } catch (Exception $e) {
            return 0;
        }
    };

    $totalProtocolos = $safeCount("SELECT COUNT(*) FROM protocolos");
    $protocolosPendentes = $safeCount("SELECT COUNT(*) FROM protocolos WHERE estado = 'Submetido'");
    $alertasCMPC = $safeCount("SELECT COUNT(*) FROM protocolos WHERE categoria = 'CMPC - Proteção Civil'");
    $noticiasTotal = $safeCount("SELECT COUNT(*) FROM noticias");
    $cadastramentosTotal = $safeCount("SELECT COUNT(*) FROM cadastramentos_comerciais");
    $agendamentosTotal = $safeCount("SELECT COUNT(*) FROM agendamentos");

    // Contagens de instituições da base de dados
    $escolasDb = $safeCount("SELECT COUNT(*) FROM instituicoes WHERE categoria = 'escola' AND approval_status = 'Publicado'");
    $saudeDb = $safeCount("SELECT COUNT(*) FROM instituicoes WHERE categoria IN ('hospital', 'centro_saude', 'posto_saude') AND approval_status = 'Publicado'");
    $mercadosDb = $safeCount("SELECT COUNT(*) FROM instituicoes WHERE categoria = 'mercado' AND approval_status = 'Publicado'");
    $projetosDb = $safeCount("SELECT COUNT(*) FROM instituicoes WHERE area_setorial = 'Infraestruturas' AND approval_status = 'Publicado'");
    $totalInstituicoes = $safeCount("SELECT COUNT(*) FROM instituicoes WHERE approval_status = 'Publicado'");

    // Bases mínimas oficiais de Cacuaco combinadas com adições da base de dados
    $baseEscolas = 45;
    $baseHospitais = 18;
    $baseMercados = 12;
    $baseServicos = 350;
    $baseProjetos = 85;

    $calcEscolas = max($baseEscolas, $baseEscolas + $escolasDb);
    $calcHospitais = max($baseHospitais, $baseHospitais + $saudeDb);
    $calcMercados = max($baseMercados, $baseMercados + $mercadosDb);
    $calcServicos = ($baseServicos + $totalProtocolos + $agendamentosTotal) . '+';
    $calcProjetos = max($baseProjetos, $baseProjetos + $projetosDb);

    // Estrutura dos 5 Indicadores Oficiais para o portal ("O Cacuaco em Números")
    $indicadores = [
        [
            'count' => (string)$calcEscolas,
            'label' => 'Escolas Públicas',
            'iconName' => 'GraduationCap'
        ],
        [
            'count' => (string)$calcHospitais,
            'label' => 'Hospitais e Postos',
            'iconName' => 'HeartPulse'
        ],
        [
            'count' => (string)$calcMercados,
            'label' => 'Mercados Municipais',
            'iconName' => 'Store'
        ],
        [
            'count' => $calcServicos,
            'label' => 'Serviços Efetuados/Dia',
            'iconName' => 'FileCheck'
        ],
        [
            'count' => (string)$calcProjetos,
            'label' => 'Projetos em Execução',
            'iconName' => 'HardHat'
        ]
    ];

    echo json_encode([
        'sucesso' => true,
        'indicadores' => $indicadores,
        'estatisticas' => [
            'total_protocolos' => $totalProtocolos,
            'protocolos_pendentes' => $protocolosPendentes,
            'alertas_cmpc' => $alertasCMPC,
            'total_noticias' => $noticiasTotal,
            'total_cadastramentos' => $cadastramentosTotal,
            'total_agendamentos' => $agendamentosTotal,
            'total_instituicoes' => $totalInstituicoes,
            'escolas_cadastradas' => $escolasDb,
            'saude_cadastradas' => $saudeDb,
            'mercados_cadastrados' => $mercadosDb
        ],
        'timestamp' => date('Y-m-d H:i:s')
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    echo json_encode([
        'sucesso' => false,
        'erro' => $e->getMessage(),
        'indicadores' => [
            ['count' => '45', 'label' => 'Escolas Públicas', 'iconName' => 'GraduationCap'],
            ['count' => '18', 'label' => 'Hospitais e Postos', 'iconName' => 'HeartPulse'],
            ['count' => '12', 'label' => 'Mercados Municipais', 'iconName' => 'Store'],
            ['count' => '350+', 'label' => 'Serviços Efetuados/Dia', 'iconName' => 'FileCheck'],
            ['count' => '85', 'label' => 'Projetos em Execução', 'iconName' => 'HardHat']
        ]
    ], JSON_UNESCAPED_UNICODE);
}
