<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if (file_exists(__DIR__ . '/config/database.php')) {
    require_once __DIR__ . '/config/database.php';
} elseif (file_exists(__DIR__ . '/../config/database.php')) {
    require_once __DIR__ . '/../config/database.php';
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Consultar protocolo por número ou por BI
    $codigo = $_GET['codigo'] ?? $_GET['numero'] ?? '';
    $bi = $_GET['bi'] ?? '';

    try {
        $db = getDatabaseConnection();
        if (!empty($codigo)) {
            $stmt = $db->prepare("SELECT * FROM protocolos WHERE numero_protocolo = :c LIMIT 1");
            $stmt->execute([':c' => $codigo]);
            $res = $stmt->fetch();
            echo json_encode(['sucesso' => true, 'dados' => $res ? [$res] : []]);
        } elseif (!empty($bi)) {
            $stmt = $db->prepare("SELECT * FROM protocolos WHERE bi = :b ORDER BY id DESC");
            $stmt->execute([':b' => $bi]);
            $res = $stmt->fetchAll();
            echo json_encode(['sucesso' => true, 'dados' => $res]);
        } else {
            $res = $db->query("SELECT * FROM protocolos ORDER BY id DESC LIMIT 50")->fetchAll();
            echo json_encode(['sucesso' => true, 'dados' => $res]);
        }
    } catch (Exception $e) {
        echo json_encode(['sucesso' => false, 'erro' => $e->getMessage()]);
    }
} elseif ($method === 'POST') {
    // Receber JSON enviado do React ou Form
    $input = json_decode(file_get_contents('php://input'), true) ?? $_POST;

    $nome      = trim($input['cidadao_nome'] ?? $input['nome'] ?? 'Cidadão');
    $email     = trim($input['cidadao_email'] ?? $input['email'] ?? '');
    $telefone  = trim($input['cidadao_telefone'] ?? $input['telefone'] ?? '');
    $bi        = trim($input['bi'] ?? '');
    $distrito  = trim($input['distrito'] ?? 'Sede');
    $bairro    = trim($input['bairro'] ?? 'Não especificado');
    $tipo      = trim($input['tipo_pedido'] ?? 'Pedido de Informação');
    $categoria = trim($input['categoria'] ?? 'Geral');
    $prioridade= trim($input['prioridade'] ?? 'Média');
    $assunto   = trim($input['assunto'] ?? 'Solicitação de Atendimento');
    $descricao = trim($input['descricao'] ?? $input['mensagem'] ?? '');

    $prefixo = ($categoria === 'CMPC - Proteção Civil') ? 'CMPC' : 'PROT';
    $numProtocolo = $prefixo . '-2026-' . rand(100000, 999999);

    try {
        $db = getDatabaseConnection();
        $stmt = $db->prepare("INSERT INTO protocolos (numero_protocolo, cidadao_nome, cidadao_email, cidadao_telefone, bi, distrito, bairro, tipo_pedido, categoria, prioridade, assunto, descricao) VALUES (:np, :cn, :ce, :ct, :bi, :dis, :bai, :tp, :cat, :prio, :ass, :desc)");
        $stmt->execute([
            ':np'   => $numProtocolo,
            ':cn'   => $nome,
            ':ce'   => $email,
            ':ct'   => $telefone,
            ':bi'   => $bi,
            ':dis'  => $distrito,
            ':bai'  => $bairro,
            ':tp'   => $tipo,
            ':cat'  => $categoria,
            ':prio' => $prioridade,
            ':ass'  => $assunto,
            ':desc' => $descricao
        ]);

        echo json_encode([
            'sucesso' => true,
            'numero_protocolo' => $numProtocolo,
            'mensagem' => 'Protocolo registado com sucesso no MySQL!'
        ]);
    } catch (Exception $e) {
        echo json_encode(['sucesso' => false, 'erro' => $e->getMessage()]);
    }
}
