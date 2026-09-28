<?php
/**
 * LISTAR PROTOCOLOS DO MYSQL
 * GET /api/v1/protocolos/listar.php
 */

require_once __DIR__ . '/../db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

try {
    $db = getDatabaseConnection();
    $estado = trim($_GET['estado'] ?? '');
    $search = trim($_GET['search'] ?? $_GET['q'] ?? '');

    $sql = "SELECT 
        id,
        numero_protocolo AS protocolo,
        cidadao_nome AS cidadaoNome,
        cidadao_email AS cidadaoEmail,
        cidadao_telefone AS cidadaoTelefone,
        bi,
        distrito,
        bairro,
        tipo_pedido AS tipoPedido,
        categoria,
        prioridade,
        assunto,
        descricao AS mensagem,
        estado AS status,
        resposta_admin AS respostaOficial,
        data_resposta AS dataResposta,
        criado_em AS dataSubmissao
        FROM protocolos WHERE 1=1";
    
    $params = [];

    if (!empty($estado)) {
        $sql .= " AND estado = :estado";
        $params[':estado'] = $estado;
    }

    if (!empty($search)) {
        $sql .= " AND (numero_protocolo LIKE :search OR cidadao_nome LIKE :search OR bi LIKE :search OR assunto LIKE :search)";
        $params[':search'] = "%{$search}%";
    }

    $sql .= " ORDER BY id DESC LIMIT 200";

    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $protocolos = $stmt->fetchAll();

    sendJsonResponse(true, 'Lista de protocolos recuperada com sucesso', $protocolos);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao carregar protocolos do MySQL: ' . $e->getMessage(), null, 500);
}
