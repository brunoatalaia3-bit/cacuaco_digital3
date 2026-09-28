<?php
/**
 * ENDPOINT DE ATUALIZAÇÃO DE STATUS DE PROTOCOLO (ADMIN)
 * POST/PUT /backend/api/protocolos/atualizar_estado.php
 */

require_once __DIR__ . '/../config.php';

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'PUT'])) {
    sendJsonResponse('error', 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id = (int) ($input['id'] ?? 0);
$numeroProtocolo = trim($input['numero_protocolo'] ?? $input['numeroProtocolo'] ?? '');
$estado = trim($input['estado'] ?? 'Em Análise');
$resposta = trim($input['resposta_admin'] ?? $input['respostaAdmin'] ?? '');

if ($id <= 0 && empty($numeroProtocolo)) {
    sendJsonResponse('error', 'ID ou Número de Protocolo é obrigatório', null, 400);
}

try {
    $db = getDatabaseConnection();
    
    $sql = "UPDATE protocolos SET estado = :estado, resposta_admin = :resposta, data_resposta = NOW() ";
    if ($id > 0) {
        $sql .= "WHERE id = :id";
        $params = [':estado' => $estado, ':resposta' => $resposta, ':id' => $id];
    } else {
        $sql .= "WHERE numero_protocolo = :num";
        $params = [':estado' => $estado, ':resposta' => $resposta, ':num' => $numeroProtocolo];
    }

    $stmt = $db->prepare($sql);
    $stmt->execute($params);

    sendJsonResponse('success', 'Status do protocolo atualizado com sucesso');

} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao atualizar protocolo: ' . $e->getMessage(), null, 500);
}
