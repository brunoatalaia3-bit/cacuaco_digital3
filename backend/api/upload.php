<?php
/**
 * API REST de Upload Seguro & Otimizado de Imagens para WebP (GD Library)
 * Entrada: multipart/form-data com campo 'imagem', 'foto' ou 'file'
 * Saída: JSON com { sucesso: true, caminho: "uploads/noticias/...", url: "..." }
 */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['sucesso' => false, 'erro' => 'Método não permitido. Utilize POST.']);
    exit;
}

// Localiza o módulo otimizador GD
if (file_exists(__DIR__ . '/includes/image_optimizer.php')) {
    require_once __DIR__ . '/includes/image_optimizer.php';
} elseif (file_exists(__DIR__ . '/../includes/image_optimizer.php')) {
    require_once __DIR__ . '/../includes/image_optimizer.php';
} elseif (file_exists(__DIR__ . '/image_optimizer.php')) {
    require_once __DIR__ . '/image_optimizer.php';
}

$file = $_FILES['imagem'] ?? $_FILES['foto'] ?? $_FILES['file'] ?? null;
if (!$file) {
    http_response_code(400);
    echo json_encode(['sucesso' => false, 'erro' => 'Nenhum ficheiro recebido no formulário de envio.']);
    exit;
}

$presetKey = strtolower(trim($_POST['preset'] ?? ''));
$presetConfig = !empty($presetKey) && function_exists('getPresetConfig') ? getPresetConfig($presetKey) : null;

$subpasta = preg_replace('/[^a-zA-Z0-9_\-]/', '', $_POST['pasta'] ?? ($presetConfig['subpasta'] ?? 'geral'));
if (empty($subpasta)) {
    $subpasta = 'geral';
}

$maxWidth = isset($_POST['maxWidth']) 
    ? min(2560, max(100, intval($_POST['maxWidth']))) 
    : ($presetConfig['maxWidth'] ?? 1200);

$maxHeight = isset($_POST['maxHeight']) 
    ? min(2560, max(100, intval($_POST['maxHeight']))) 
    : ($presetConfig['maxHeight'] ?? 1200);

$quality = isset($_POST['qualidade']) 
    ? min(100, max(50, intval($_POST['qualidade']))) 
    : ($presetConfig['quality'] ?? 82);

$resultado = otimizarEGuardarImagem($file, $subpasta, $maxWidth, $maxHeight, $quality);

if ($resultado['sucesso']) {
    http_response_code(200);
    echo json_encode($resultado);
} else {
    http_response_code(400);
    echo json_encode($resultado);
}
