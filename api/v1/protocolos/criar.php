<?php
/**
 * CRIAR PROTOCOLO NO MYSQL
 * POST /api/v1/protocolos/criar.php
 */

require_once __DIR__ . '/../db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();

$cidadaoNome  = trim($input['cidadao_nome'] ?? $input['cidadaoNome'] ?? '');
$cidadaoEmail = trim($input['cidadao_email'] ?? $input['cidadaoEmail'] ?? '');
$cidadaoTel   = trim($input['cidadao_telefone'] ?? $input['cidadaoTelefone'] ?? '');
$bi           = trim($input['bi'] ?? '');
$distrito     = trim($input['distrito'] ?? 'Sede');
$bairro       = trim($input['bairro'] ?? 'Vila Sede');
$tipoPedido   = trim($input['tipo_pedido'] ?? $input['tipoPedido'] ?? 'Pedido de Informação');
$categoria    = trim($input['categoria'] ?? 'Geral');
$prioridade   = trim($input['prioridade'] ?? 'Média');
$assunto      = trim($input['assunto'] ?? '');
$descricao    = trim($input['descricao'] ?? $input['mensagem'] ?? '');

if (empty($cidadaoNome)) {
    sendJsonResponse(false, 'O nome do cidadão é obrigatório', null, 400);
}
if (empty($assunto) || empty($descricao)) {
    sendJsonResponse(false, 'O assunto e a descrição da solicitação são obrigatórios', null, 400);
}

$prefix = 'PROT';
if (strpos(strtoupper($categoria), 'CMPC') !== false || strpos(strtoupper($categoria), 'PROTEÇÃO CIVIL') !== false) {
    $prefix = 'CMPC';
}
$ano = date('Y');
$rand = sprintf("%06d", rand(1, 999999));
$numeroProtocolo = "{$prefix}-{$ano}-{$rand}";

try {
    $db = getDatabaseConnection();
    $sql = "INSERT INTO protocolos 
        (numero_protocolo, cidadao_nome, cidadao_email, cidadao_telefone, bi, distrito, bairro, tipo_pedido, categoria, prioridade, assunto, descricao, estado)
        VALUES 
        (:num, :nome, :email, :tel, :bi, :distrito, :bairro, :tipo, :cat, :prio, :assunto, :desc, 'Recebido')";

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

    $data = [
        'id'               => (int)$idInserido,
        'protocolo'        => $numeroProtocolo,
        'numeroProtocolo'  => $numeroProtocolo,
        'cidadaoNome'      => $cidadaoNome,
        'cidadaoEmail'     => $cidadaoEmail,
        'cidadaoTelefone'  => $cidadaoTel,
        'bi'               => $bi,
        'distrito'         => $distrito,
        'bairro'           => $bairro,
        'tipoPedido'       => $tipoPedido,
        'categoria'        => $categoria,
        'prioridade'       => $prioridade,
        'assunto'          => $assunto,
        'mensagem'         => $descricao,
        'status'           => 'Recebido',
        'dataSubmissao'    => date('Y-m-d H:i:s')
    ];

    sendJsonResponse(true, 'Protocolo criado com sucesso no MySQL', $data, 201);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao gravar protocolo no MySQL: ' . $e->getMessage(), null, 500);
}
