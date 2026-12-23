<?php
/**
 * CRIAR AGENDAMENTO DE ATENDIMENTO PRESENCIAL
 * POST /api/v1/agendamentos/criar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$input = getJsonInput();

$nome = trim((string)($input['cidadao_nome'] ?? ''));
$bi = trim((string)($input['cidadao_bi'] ?? ''));
$telefone = trim((string)($input['cidadao_telefone'] ?? ''));
$email = trim((string)($input['cidadao_email'] ?? ''));
$assunto = trim((string)($input['assunto'] ?? ''));
$dataAg = trim((string)($input['data_agendada'] ?? ''));
$horaAg = trim((string)($input['hora_agendada'] ?? ''));
$direcaoId = isset($input['direcao_id']) && is_numeric($input['direcao_id']) ? (int)$input['direcao_id'] : null;

if ($nome === '' || $bi === '' || $telefone === '' || $assunto === '') {
    sendJsonResponse(false, 'Nome, BI, telefone e assunto são obrigatórios.', null, 422);
}
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataAg)) {
    sendJsonResponse(false, 'data_agendada inválida (use YYYY-MM-DD).', null, 422);
}
if (!preg_match('/^\d{2}:\d{2}(:\d{2})?$/', $horaAg)) {
    sendJsonResponse(false, 'hora_agendada inválida (use HH:MM).', null, 422);
}
if (strlen($horaAg) === 5) {
    $horaAg .= ':00';
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJsonResponse(false, 'Formato de e-mail inválido.', null, 422);
}

try {
    $db = getDatabaseConnection();
    $codigo = 'AGD-' . gmdate('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));
    $agora = utcNow();

    $ins = $db->prepare(
        'INSERT INTO agendamentos
            (codigo_agendamento, cidadao_nome, cidadao_bi, cidadao_telefone, cidadao_email,
             assunto, direcao_id, data_agendada, hora_agendada, estado, criado_em, atualizado_em)
         VALUES
            (:cod, :nome, :bi, :tel, :email, :assunto, :dir, :dt, :hr, :est, :criado, :atual)'
    );
    $ins->execute([
        ':cod'     => $codigo,
        ':nome'    => mb_substr($nome, 0, 160),
        ':bi'      => mb_substr($bi, 0, 40),
        ':tel'     => mb_substr($telefone, 0, 40),
        ':email'   => $email !== '' ? mb_substr($email, 0, 191) : null,
        ':assunto' => mb_substr($assunto, 0, 2000),
        ':dir'     => $direcaoId,
        ':dt'      => $dataAg,
        ':hr'      => $horaAg,
        ':est'     => 'pendente',
        ':criado'  => $agora,
        ':atual'   => $agora,
    ]);
    $id = (int)$db->lastInsertId();

    createNotification(
        $db,
        'Novo agendamento: ' . $codigo,
        "Cidadão {$nome} agendou para {$dataAg} às " . substr($horaAg, 0, 5) . '.',
        'info',
        null,
        $direcaoId,
        null,
        'agendamento',
        $id
    );

    sendJsonResponse(true, 'Agendamento registado com sucesso.', [
        'id' => $id,
        'codigo_agendamento' => $codigo,
        'estado' => 'pendente',
    ], 201);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao registar agendamento.');
}
