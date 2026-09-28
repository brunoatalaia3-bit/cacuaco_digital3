<?php
/**
 * ENDPOINT PARA CRIAÇÃO DE AGENDAMENTO DE ATENDIMENTO
 * POST /backend/api/agendamentos/criar.php
 */

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse('error', 'Método não permitido', null, 405);
}

$input = getJsonInput();

$nomeCidadao     = trim($input['nome_cidadao'] ?? $input['nomeCidadao'] ?? '');
$telefone        = trim($input['telefone'] ?? '');
$email           = trim($input['email'] ?? '');
$bi              = trim($input['bi'] ?? '');
$departamento    = trim($input['departamento'] ?? 'Gabinete do Administrador');
$dataAgendamento = trim($input['data_agendamento'] ?? $input['dataAgendamento'] ?? '');
$horaAgendamento = trim($input['hora_agendamento'] ?? $input['horaAgendamento'] ?? '09:00');
$assunto         = trim($input['assunto'] ?? '');

if (empty($nomeCidadao) || empty($telefone) || empty($dataAgendamento)) {
    sendJsonResponse('error', 'Nome, telefone e data de agendamento são obrigatórios', null, 400);
}

try {
    $db = getDatabaseConnection();
    $sql = "INSERT INTO agendamentos 
            (nome_cidadao, telefone, email, bi, departamento, data_agendamento, hora_agendamento, assunto, estado)
            VALUES 
            (:nome, :tel, :email, :bi, :dep, :data, :hora, :assunto, 'Pendente')";

    $stmt = $db->prepare($sql);
    $stmt->execute([
        ':nome'    => $nomeCidadao,
        ':tel'     => $telefone,
        ':email'   => $email,
        ':bi'      => $bi,
        ':dep'     => $departamento,
        ':data'    => $dataAgendamento,
        ':hora'    => $horaAgendamento,
        ':assunto' => $assunto
    ]);

    sendJsonResponse('success', 'Agendamento solicitado com sucesso', ['id' => $db->lastInsertId()], 201);
} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao efetuar agendamento: ' . $e->getMessage(), null, 500);
}
