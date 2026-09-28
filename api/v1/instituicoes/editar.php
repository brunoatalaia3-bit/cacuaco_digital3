<?php
/**
 * EDITAR INSTITUIÇÃO / ESCOLA NO MYSQL
 * POST/PUT /api/v1/instituicoes/editar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'PUT'])) {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id    = trim($input['id'] ?? '');

if (empty($id)) {
    sendJsonResponse(false, 'ID da instituição é obrigatório para edição', null, 400);
}

$nome      = trim($input['nome'] ?? $input['nomeEntidade'] ?? '');
$categoria = trim($input['categoria'] ?? '');
$sigla     = trim($input['sigla'] ?? '');
$distrito  = trim($input['distrito'] ?? $input['localizacao']['distrito'] ?? '');
$bairro    = trim($input['bairro'] ?? $input['localizacao']['bairro'] ?? '');
$rua       = trim($input['rua'] ?? $input['localizacao']['rua'] ?? '');
$fotoUrl   = trim($input['foto_url'] ?? $input['fotoUrl'] ?? '');
$status    = trim($input['status_operacional'] ?? $input['status'] ?? '');

try {
    $db = getDatabaseConnection();

    $updates = [];
    $params  = [':id' => $id];

    if (!empty($nome)) {
        $updates[] = "nome = :nome";
        $params[':nome'] = $nome;
    }
    if (!empty($categoria)) {
        $updates[] = "categoria = :categoria";
        $params[':categoria'] = $categoria;
    }
    if (!empty($sigla)) {
        $updates[] = "sigla = :sigla";
        $params[':sigla'] = $sigla;
    }
    if (!empty($distrito)) {
        $updates[] = "distrito = :distrito";
        $params[':distrito'] = $distrito;
    }
    if (!empty($bairro)) {
        $updates[] = "bairro = :bairro";
        $params[':bairro'] = $bairro;
    }
    if (!empty($rua)) {
        $updates[] = "rua = :rua";
        $params[':rua'] = $rua;
    }
    if (!empty($fotoUrl)) {
        $updates[] = "foto_url = :foto";
        $params[':foto'] = $fotoUrl;
    }
    if (!empty($status)) {
        $updates[] = "status_operacional = :status";
        $params[':status'] = $status;
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo fornecido para atualização', null, 400);
    }

    $sql = "UPDATE instituicoes SET " . implode(', ', $updates) . " WHERE id = :id";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);

    sendJsonResponse(true, 'Instituição/Escola atualizada com sucesso no MySQL');

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao atualizar instituição no MySQL: ' . $e->getMessage(), null, 500);
}
