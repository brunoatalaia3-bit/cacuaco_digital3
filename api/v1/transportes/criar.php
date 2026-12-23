<?php
/**
 * CRIAR PEDIDO DE TRANSPORTE
 * POST /api/v1/transportes/criar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(false);
$input = getJsonInput();

$tipo = trim((string)($input['tipo_pedido'] ?? 'Geral'));
$solicitante = trim((string)($input['solicitante_nome'] ?? ''));
$telefone = trim((string)($input['solicitante_telefone'] ?? ''));
$origem = trim((string)($input['origem'] ?? ''));
$destino = trim((string)($input['destino'] ?? ''));
$descricao = trim((string)($input['descricao'] ?? ''));
$dataPrevista = trim((string)($input['data_prevista'] ?? ''));
$distritoId = isset($input['distrito_id']) && is_numeric($input['distrito_id']) ? (int)$input['distrito_id'] : null;

if ($solicitante === '' || $descricao === '') {
    sendJsonResponse(false, 'solicitante_nome e descricao são obrigatórios.', null, 422);
}
if ($dataPrevista !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataPrevista)) {
    sendJsonResponse(false, 'data_prevista inválida (use YYYY-MM-DD).', null, 422);
}

try {
    $db = getDatabaseConnection();
    $numero = 'TRN-' . gmdate('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));
    $agora = utcNow();

    $ins = $db->prepare(
        'INSERT INTO pedidos_transporte
            (numero_pedido, tipo_pedido, solicitante_nome, solicitante_telefone,
             origem, destino, distrito_id, descricao, data_prevista, estado,
             responsavel_id, criado_em, atualizado_em)
         VALUES
            (:num, :tipo, :sol, :tel, :orig, :dest, :dist, :descr, :dtp, :est, :resp, :criado, :atual)'
    );
    $ins->execute([
        ':num'    => $numero,
        ':tipo'   => mb_substr($tipo, 0, 60),
        ':sol'    => mb_substr($solicitante, 0, 160),
        ':tel'    => $telefone !== '' ? mb_substr($telefone, 0, 40) : null,
        ':orig'   => $origem !== '' ? mb_substr($origem, 0, 255) : null,
        ':dest'   => $destino !== '' ? mb_substr($destino, 0, 255) : null,
        ':dist'   => $distritoId,
        ':descr'  => mb_substr($descricao, 0, 4000),
        ':dtp'    => $dataPrevista !== '' ? $dataPrevista : null,
        ':est'    => 'recebido',
        ':resp'   => $user ? $user['id'] : null,
        ':criado' => $agora,
        ':atual'  => $agora,
    ]);
    $id = (int)$db->lastInsertId();

    if ($user) {
        logAudit($db, $user['id'], 'criar', 'transportes', 'pedido_transporte', $id, "Pedido de transporte criado: {$numero}");
    }

    sendJsonResponse(true, 'Pedido de transporte registado com sucesso.', [
        'id' => $id,
        'numero_pedido' => $numero,
        'estado' => 'recebido',
    ], 201);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao criar pedido de transporte.');
}
