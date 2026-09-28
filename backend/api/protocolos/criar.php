<?php
/**
 * ENDPOINT DE CRIAÇÃO DE PROTOCOLO / SOLICITAÇÃO (PHP + MySQL)
 * POST /backend/api/protocolos/criar.php
 */

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse('error', 'Método não permitido', null, 405);
}

$input = getJsonInput();

$cidadaoNome  = trim($input['cidadao_nome'] ?? $input['cidadaoNome'] ?? 'Munícipe Anónimo');
$cidadaoEmail = trim($input['cidadao_email'] ?? $input['cidadaoEmail'] ?? '');
$cidadaoTel   = trim($input['cidadao_telefone'] ?? $input['cidadaoTelefone'] ?? '');
$bi           = trim($input['bi'] ?? 'CONFIDENCIAL');
$distrito     = trim($input['distrito'] ?? 'Sede');
$bairro       = trim($input['bairro'] ?? 'Não especificado');
$tipoPedido   = trim($input['tipo_pedido'] ?? $input['tipoPedido'] ?? 'Pedido de Informação');
$categoria    = trim($input['categoria'] ?? 'Geral');
$prioridade   = trim($input['prioridade'] ?? 'Média');
$assunto      = trim($input['assunto'] ?? '');
$descricao    = trim($input['descricao'] ?? '');

if (empty($assunto) || empty($descricao)) {
    sendJsonResponse('error', 'O assunto e a descrição da solicitação são obrigatórios', null, 400);
}

// Prefixos por tipo
$prefix = 'PROT';
if (strpos(strtoupper($categoria), 'CMPC') !== false || strpos(strtoupper($categoria), 'PROTEÇÃO CIVIL') !== false) {
    $prefix = 'CMPC';
} elseif (strpos(strtoupper($categoria), 'CONSELHO') !== false) {
    $prefix = 'CONS';
}

$ano = date('Y');
$rand = sprintf("%06d", rand(1, 999999));
$numeroProtocolo = "{$prefix}-{$ano}-{$rand}";

try {
    $db = getDatabaseConnection();
    $sql = "INSERT INTO protocolos 
        (numero_protocolo, cidadao_nome, cidadao_email, cidadao_telefone, bi, distrito, bairro, tipo_pedido, categoria, prioridade, assunto, descricao, estado)
        VALUES 
        (:num, :nome, :email, :tel, :bi, :distrito, :bairro, :tipo, :cat, :prio, :assunto, :desc, 'Submetido')";

    $stmt = $db->prepare($sql);
    $stmt->execute([
        ':num'      => $numeroProtocolo,
        ':nome'     => $cidadaoNome,
        ':email'    => $cidadaoEmail,
        ':tel'      => $cidadaoTel,
        ':bi'       => $bi,
        ':distrito' => $distrito,
        ':bairro'   => $bairro,
        ':tipo'     => $tipoPedido,
        ':cat'      => $categoria,
        ':prio'     => $prioridade,
        ':assunto'  => $assunto,
        ':desc'     => $descricao
    ]);

    $idInserido = $db->lastInsertId();

    sendJsonResponse('success', 'Protocolo registado com sucesso', [
        'id'               => (int) $idInserido,
        'numeroProtocolo'  => $numeroProtocolo,
        'cidadaoNome'      => $cidadaoNome,
        'distrito'         => $distrito,
        'tipoPedido'       => $tipoPedido,
        'categoria'        => $categoria,
        'prioridade'       => $prioridade,
        'assunto'          => $assunto,
        'descricao'        => $descricao,
        'estado'           => 'Submetido',
        'data'             => date('Y-m-d H:i:s')
    ], 201);

} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao gravar protocolo no banco de dados: ' . $e->getMessage(), null, 500);
}
