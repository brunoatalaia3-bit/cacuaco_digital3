<?php
/**
 * CRIAR PROTOCOLO (PÚBLICO OU AUTENTICADO) + REGISTO INICIAL EM protocolo_historico
 * POST /api/v1/protocolos/criar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(false);

$input = getJsonInput();
$nome = trim((string)($input['requerente_nome'] ?? $input['cidadao_nome'] ?? $input['cidadaoNome'] ?? ''));
$email = trim((string)($input['requerente_email'] ?? $input['cidadao_email'] ?? $input['cidadaoEmail'] ?? ''));
$telefone = trim((string)($input['requerente_telefone'] ?? $input['cidadao_telefone'] ?? $input['cidadaoTelefone'] ?? ''));
$bi = trim((string)($input['requerente_bi_nif'] ?? $input['bi'] ?? ''));
$tipoServico = trim((string)($input['tipo_servico'] ?? $input['tipoPedido'] ?? 'Pedido de Informação'));
$categoria = trim((string)($input['categoria_assunto'] ?? $input['categoria'] ?? 'Geral'));
$assunto = trim((string)($input['assunto'] ?? ''));
$descricao = trim((string)($input['descricao'] ?? $input['mensagem'] ?? ''));
$prioridadeRaw = strtolower(trim((string)($input['prioridade'] ?? 'normal')));
$distritoId = isset($input['distrito_id']) && $input['distrito_id'] !== '' ? (int)$input['distrito_id'] : null;
$bairroId = isset($input['bairro_id']) && $input['bairro_id'] !== '' ? (int)$input['bairro_id'] : null;
$endereco = trim((string)($input['endereco_ocorrencia'] ?? ''));
$direcaoId = isset($input['direcao_atual_id']) && $input['direcao_atual_id'] !== '' ? (int)$input['direcao_atual_id'] : null;
$instituicaoId = isset($input['instituicao_id']) && $input['instituicao_id'] !== '' ? (int)$input['instituicao_id'] : null;
$canalRaw = strtolower(trim((string)($input['canal_origem'] ?? ($user ? 'balcao' : 'portal_publico'))));

if ($nome === '' || $assunto === '' || $descricao === '') {
    sendJsonResponse(false, 'Nome do requerente, assunto e descrição são obrigatórios.', null, 400);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendJsonResponse(false, 'O e-mail fornecido é inválido.', null, 400);
}

$prioridadeMap = ['baixa' => 'baixa', 'normal' => 'normal', 'média' => 'normal', 'media' => 'normal', 'alta' => 'alta', 'urgente' => 'urgente'];
$prioridade = $prioridadeMap[$prioridadeRaw] ?? 'normal';
$allowedCanais = ['portal_publico','balcao','secretaria_geral','direcao','instituicao','email','telefone'];
$canal = in_array($canalRaw, $allowedCanais, true) ? $canalRaw : 'portal_publico';

$prefix = (stripos($categoria, 'CMPC') !== false || stripos($categoria, 'Proteção Civil') !== false) ? 'CMPC' : 'PROT';
$ano = gmdate('Y');
$rand = strtoupper(bin2hex(random_bytes(3)));
$numeroProtocolo = "{$prefix}-{$ano}-{$rand}";

try {
    $db = getDatabaseConnection();
    $agora = utcNow();

    $db->beginTransaction();

    $ins = $db->prepare(
        "INSERT INTO protocolos
            (numero_protocolo, tipo_servico, categoria_assunto, assunto, descricao,
             requerente_nome, requerente_bi_nif, requerente_telefone, requerente_email,
             distrito_id, bairro_id, endereco_ocorrencia, estado, prioridade, canal_origem,
             direcao_atual_id, instituicao_id, criado_por_id,
             data_submissao, data_ultima_movimentacao, criado_em, atualizado_em)
         VALUES
            (:num, :tipo, :cat, :assunto, :desc,
             :nome, :bi, :tel, :email,
             :dist, :bairro, :end, 'recebido', :prio, :canal,
             :dir, :inst, :criador,
             :subm, :mov, :criado, :atualizado)"
    );
    $ins->execute([
        ':num'        => $numeroProtocolo,
        ':tipo'       => substr($tipoServico, 0, 100),
        ':cat'        => substr($categoria, 0, 100),
        ':assunto'    => substr($assunto, 0, 255),
        ':desc'       => $descricao,
        ':nome'       => substr($nome, 0, 160),
        ':bi'         => $bi !== '' ? substr($bi, 0, 40) : null,
        ':tel'        => $telefone !== '' ? substr($telefone, 0, 40) : null,
        ':email'      => $email !== '' ? substr($email, 0, 191) : null,
        ':dist'       => $distritoId,
        ':bairro'     => $bairroId,
        ':end'        => $endereco !== '' ? substr($endereco, 0, 255) : null,
        ':prio'       => $prioridade,
        ':canal'      => $canal,
        ':dir'        => $direcaoId,
        ':inst'       => $instituicaoId,
        ':criador'    => $user ? $user['id'] : null,
        ':subm'       => $agora,
        ':mov'        => $agora,
        ':criado'     => $agora,
        ':atualizado' => $agora,
    ]);
    $protocoloId = (int)$db->lastInsertId();

    $hist = $db->prepare(
        "INSERT INTO protocolo_historico
            (protocolo_id, acao, estado_anterior, estado_novo, direcao_destino_id, utilizador_id, nota, visivel_cidadao, criado_em)
         VALUES
            (:pid, 'SUBMISSAO', NULL, 'recebido', :dir, :uid, 'Protocolo registado no sistema.', 1, :criado)"
    );
    $hist->execute([
        ':pid'    => $protocoloId,
        ':dir'    => $direcaoId,
        ':uid'    => $user ? $user['id'] : null,
        ':criado' => $agora,
    ]);

    logAudit($db, $user ? $user['id'] : null, 'PROTOCOLO_CRIADO', 'protocolos', 'protocolos', $protocoloId, "Protocolo {$numeroProtocolo} criado via {$canal}.");
    $db->commit();

    sendJsonResponse(true, 'Protocolo registado com sucesso.', [
        'id'               => $protocoloId,
        'numero_protocolo' => $numeroProtocolo,
        'estado'           => 'recebido',
        'prioridade'       => $prioridade,
        'data_submissao'   => $agora,
    ], 201);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao registar protocolo.');
}
