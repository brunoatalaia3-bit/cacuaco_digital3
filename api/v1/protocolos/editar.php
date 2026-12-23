<?php
/**
 * ATUALIZAR / TRAMITAR PROTOCOLO (VALIDAÇÃO DE TRANSIÇÃO + HISTÓRICO + AUDITORIA)
 * POST/PUT /api/v1/protocolos/editar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PUT', 'PATCH']);
$user = authenticateRequest(true);
requirePermission($user, 'protocolos', 'editar');

$input = getJsonInput();
$id = (int)($input['id'] ?? 0);
$numero = trim((string)($input['numero_protocolo'] ?? $input['protocolo'] ?? ''));

if ($id <= 0 && $numero === '') {
    sendJsonResponse(false, 'ID ou número do protocolo é obrigatório.', null, 400);
}

$allowedTransitions = [
    'recebido'                     => ['em_analise', 'encaminhado', 'encaminhado_secretaria_geral', 'rejeitado', 'arquivado'],
    'em_analise'                   => ['encaminhado', 'encaminhado_secretaria_geral', 'validado_direcao', 'em_atendimento', 'respondido', 'rejeitado', 'arquivado'],
    'encaminhado'                  => ['em_analise', 'encaminhado_secretaria_geral', 'validado_direcao', 'em_atendimento', 'respondido', 'rejeitado'],
    'encaminhado_secretaria_geral' => ['em_analise', 'encaminhado', 'aprovado_aguarda_assinatura', 'convocado_assinatura', 'respondido', 'rejeitado'],
    'validado_direcao'             => ['encaminhado_secretaria_geral', 'aprovado_aguarda_assinatura', 'concluido', 'rejeitado'],
    'aprovado_aguarda_assinatura'  => ['convocado_assinatura', 'concluido', 'arquivado'],
    'convocado_assinatura'         => ['concluido', 'arquivado'],
    'em_atendimento'               => ['encaminhado', 'respondido', 'concluido', 'rejeitado'],
    'respondido'                   => ['concluido', 'arquivado', 'em_analise'],
    'concluido'                    => ['arquivado'],
    'rejeitado'                    => ['arquivado'],
    'arquivado'                    => [],
];

try {
    $db = getDatabaseConnection();
    $db->beginTransaction();

    if ($id > 0) {
        $stmt = $db->prepare('SELECT * FROM protocolos WHERE id = :id AND eliminado_em IS NULL LIMIT 1 FOR UPDATE');
        $stmt->execute([':id' => $id]);
    } else {
        $stmt = $db->prepare('SELECT * FROM protocolos WHERE numero_protocolo = :num AND eliminado_em IS NULL LIMIT 1 FOR UPDATE');
        $stmt->execute([':num' => $numero]);
    }
    $prot = $stmt->fetch();
    if (!$prot) {
        $db->rollBack();
        sendJsonResponse(false, 'Protocolo não encontrado.', null, 404);
    }

    if (!isMunicipalWideUser($user)) {
        if ($user['ambito'] === 'direcao') {
            enforceDirectionScope($user, $prot['direcao_atual_id'] !== null ? (int)$prot['direcao_atual_id'] : null);
        } else {
            enforceInstitutionScope($user, $prot['instituicao_id'] !== null ? (int)$prot['instituicao_id'] : null);
        }
    }

    $estadoAtual = (string)$prot['estado'];
    $novoEstado = isset($input['estado']) ? trim((string)$input['estado']) : $estadoAtual;
    $novaDirecaoId = array_key_exists('direcao_destino_id', $input)
        ? ($input['direcao_destino_id'] !== null && $input['direcao_destino_id'] !== '' ? (int)$input['direcao_destino_id'] : null)
        : ($prot['direcao_atual_id'] !== null ? (int)$prot['direcao_atual_id'] : null);
    $resposta = array_key_exists('resposta_final', $input) ? trim((string)$input['resposta_final']) : null;
    $nota = trim((string)($input['nota'] ?? ''));
    $visivelCidadao = !empty($input['visivel_cidadao']) ? 1 : 0;

    if ($novoEstado !== $estadoAtual) {
        $validNext = $allowedTransitions[$estadoAtual] ?? [];
        if (!in_array($novoEstado, $validNext, true)) {
            $db->rollBack();
            sendJsonResponse(false, "Transição de estado inválida: {$estadoAtual} → {$novoEstado}.", null, 422);
        }
        if (in_array($novoEstado, ['encaminhado', 'encaminhado_secretaria_geral'], true)) {
            requirePermission($user, 'protocolos', 'despachar');
        }
    }

    $agora = utcNow();
    $sets = ['estado = :estado', 'direcao_atual_id = :dir', 'data_ultima_movimentacao = :mov', 'atualizado_em = :atualizado'];
    $params = [
        ':estado'     => $novoEstado,
        ':dir'        => $novaDirecaoId,
        ':mov'        => $agora,
        ':atualizado' => $agora,
        ':id'         => (int)$prot['id'],
    ];

    if ($resposta !== null && $resposta !== '') {
        $sets[] = 'resposta_final = :resp';
        $sets[] = 'data_resposta = :dresp';
        $params[':resp'] = $resposta;
        $params[':dresp'] = $agora;
    }
    if ($novoEstado === 'concluido') {
        $sets[] = 'data_conclusao = :dconc';
        $params[':dconc'] = $agora;
    }

    $up = $db->prepare('UPDATE protocolos SET ' . implode(', ', $sets) . ' WHERE id = :id');
    $up->execute($params);

    $hist = $db->prepare(
        'INSERT INTO protocolo_historico
            (protocolo_id, acao, estado_anterior, estado_novo, direcao_origem_id, direcao_destino_id, utilizador_id, nota, visivel_cidadao, criado_em)
         VALUES
            (:pid, :acao, :eant, :enovo, :dorig, :ddest, :uid, :nota, :vis, :criado)'
    );
    $hist->execute([
        ':pid'    => (int)$prot['id'],
        ':acao'   => $novoEstado !== $estadoAtual ? 'MUDANCA_ESTADO' : 'ATUALIZACAO',
        ':eant'   => $estadoAtual,
        ':enovo'  => $novoEstado,
        ':dorig'  => $prot['direcao_atual_id'] !== null ? (int)$prot['direcao_atual_id'] : null,
        ':ddest'  => $novaDirecaoId,
        ':uid'    => $user['id'],
        ':nota'   => $nota !== '' ? $nota : ($resposta ?? 'Protocolo atualizado.'),
        ':vis'    => $visivelCidadao,
        ':criado' => $agora,
    ]);

    if ($novaDirecaoId !== null && $novaDirecaoId !== (int)($prot['direcao_atual_id'] ?? 0)) {
        createNotification($db, "Protocolo encaminhado: {$prot['numero_protocolo']}", "Novo protocolo atribuído à sua direção.", 'info', null, $novaDirecaoId, null, 'protocolos', (int)$prot['id']);
    }

    logAudit($db, $user['id'], 'PROTOCOLO_ATUALIZADO', 'protocolos', 'protocolos', (int)$prot['id'], "Protocolo {$prot['numero_protocolo']}: {$estadoAtual} → {$novoEstado}.");
    $db->commit();

    sendJsonResponse(true, 'Protocolo atualizado com sucesso.', [
        'id'     => (int)$prot['id'],
        'estado' => $novoEstado,
    ]);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao atualizar protocolo.');
}
