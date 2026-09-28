<?php
/**
 * EDITAR / ATUALIZAR ESTADO DE PROTOCOLO NO MYSQL
 * POST/PUT /api/v1/protocolos/editar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

// Requer autenticação por token Bearer
authenticateRequest();

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'PUT'])) {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id = (int)($input['id'] ?? 0);
$numeroProtocolo = trim($input['numero_protocolo'] ?? $input['protocolo'] ?? $input['numeroProtocolo'] ?? '');
$estado = trim($input['estado'] ?? $input['status'] ?? '');
$respostaAdmin = trim($input['resposta_admin'] ?? $input['respostaOficial'] ?? $input['parecerTecnico'] ?? '');

if ($id <= 0 && empty($numeroProtocolo)) {
    sendJsonResponse(false, 'ID ou Número do Protocolo é obrigatório', null, 400);
}

try {
    $db = getDatabaseConnection();

    $updates = [];
    $params = [];

    if (!empty($estado)) {
        $updates[] = "estado = :estado";
        $params[':estado'] = $estado;
    }

    if (!empty($respostaAdmin)) {
        $updates[] = "resposta_admin = :resposta, data_resposta = NOW()";
        $params[':resposta'] = $respostaAdmin;
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo para atualizar foi fornecido', null, 400);
    }

    $sql = "UPDATE protocolos SET " . implode(', ', $updates) . " ";

    if ($id > 0) {
        $sql .= "WHERE id = :id";
        $params[':id'] = $id;
    } else {
        $sql .= "WHERE numero_protocolo = :num";
        $params[':num'] = $numeroProtocolo;
    }

    $stmt = $db->prepare($sql);
    $stmt->execute($params);

    sendJsonResponse(true, 'Protocolo atualizado com sucesso no MySQL');

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao atualizar protocolo no MySQL: ' . $e->getMessage(), null, 500);
}
