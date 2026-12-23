<?php
/**
 * ENVIAR COMUNICADO / SMS INTERNA (COM MÚLTIPLOS DESTINATÁRIOS)
 * POST /api/v1/comunicados/criar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(true);
requirePermission($user, 'comunicacoes', 'criar');

$input = getJsonInput();
$assunto = trim((string)($input['assunto'] ?? ''));
$mensagem = trim((string)($input['mensagem'] ?? ''));
$canal = trim((string)($input['canal'] ?? 'sms_interna'));
$tipo = trim((string)($input['tipo_comunicado'] ?? 'institucional'));
$prioridade = trim((string)($input['prioridade'] ?? 'normal'));
$destinatarios = $input['destinatarios'] ?? [];
$protocoloId = isset($input['protocolo_relacionado_id']) && $input['protocolo_relacionado_id'] !== '' ? (int)$input['protocolo_relacionado_id'] : null;

if ($assunto === '' || $mensagem === '' || !is_array($destinatarios) || empty($destinatarios)) {
    sendJsonResponse(false, 'Assunto, mensagem e pelo menos um destinatário são obrigatórios.', null, 400);
}
if (!in_array($canal, ['sms_interna', 'email', 'whatsapp', 'oficio', 'sistema'], true)) {
    $canal = 'sms_interna';
}
if (!in_array($tipo, ['institucional', 'operacional', 'protocolo', 'aprovacao_conteudo', 'alerta', 'resposta'], true)) {
    $tipo = 'institucional';
}
if (!in_array($prioridade, ['baixa', 'normal', 'alta', 'urgente'], true)) {
    $prioridade = 'normal';
}

try {
    $db = getDatabaseConnection();
    $agora = utcNow();
    $remInst = $user['coordenador_instituicao_ativa_id'] ?? $user['instituicao_id'];

    $db->beginTransaction();

    $ins = $db->prepare(
        "INSERT INTO comunicados
            (assunto, mensagem, canal, tipo_comunicado, prioridade, estado,
             remetente_utilizador_id, remetente_direcao_id, remetente_instituicao_id,
             protocolo_relacionado_id, criado_em, atualizado_em)
         VALUES
            (:assunto, :msg, :canal, :tipo, :prio, 'enviado',
             :rusr, :rdir, :rinst,
             :prot, :criado, :atualizado)"
    );
    $ins->execute([
        ':assunto'    => substr($assunto, 0, 255),
        ':msg'        => $mensagem,
        ':canal'      => $canal,
        ':tipo'       => $tipo,
        ':prio'       => $prioridade,
        ':rusr'       => $user['id'],
        ':rdir'       => $user['direcao_id'],
        ':rinst'      => $remInst,
        ':prot'       => $protocoloId,
        ':criado'     => $agora,
        ':atualizado' => $agora,
    ]);
    $comId = (int)$db->lastInsertId();

    $destIns = $db->prepare(
        "INSERT INTO comunicado_destinatarios
            (comunicado_id, tipo_destino, utilizador_id, direcao_id, instituicao_id, estado_leitura)
         VALUES
            (:cid, :tdest, :uid, :dir, :inst, 'nao_lido')"
    );

    foreach ($destinatarios as $d) {
        if (!is_array($d)) {
            continue;
        }
        $tdest = trim((string)($d['tipo_destino'] ?? ''));
        if (!in_array($tdest, ['utilizador', 'direcao', 'instituicao', 'todos'], true)) {
            continue;
        }
        $destIns->execute([
            ':cid'   => $comId,
            ':tdest' => $tdest,
            ':uid'   => $tdest === 'utilizador' && isset($d['utilizador_id']) ? (int)$d['utilizador_id'] : null,
            ':dir'   => $tdest === 'direcao' && isset($d['direcao_id']) ? (int)$d['direcao_id'] : null,
            ':inst'  => $tdest === 'instituicao' && isset($d['instituicao_id']) ? (int)$d['instituicao_id'] : null,
        ]);
    }

    logAudit($db, $user['id'], 'COMUNICADO_ENVIADO', 'comunicacoes', 'comunicados', $comId, "Comunicado enviado: {$assunto}.");
    $db->commit();

    sendJsonResponse(true, 'Comunicado enviado com sucesso.', ['id' => $comId], 201);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao enviar comunicado.');
}
