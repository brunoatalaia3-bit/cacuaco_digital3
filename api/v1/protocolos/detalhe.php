<?php
/**
 * DETALHE DE PROTOCOLO (PÚBLICO POR NÚMERO+BI/TELEFONE OU AUTENTICADO)
 * GET /api/v1/protocolos/detalhe.php?numero=PROT-2026-...&bi=...
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(false);

$id = (int)($_GET['id'] ?? 0);
$numero = trim((string)($_GET['numero'] ?? $_GET['protocolo'] ?? ''));
$biOuTel = trim((string)($_GET['bi'] ?? $_GET['telefone'] ?? ''));

if ($id <= 0 && $numero === '') {
    sendJsonResponse(false, 'Informe o ID ou o número do protocolo.', null, 400);
}

try {
    $db = getDatabaseConnection();

    if ($user !== null) {
        requirePermission($user, 'protocolos', 'visualizar');
    } elseif ($numero === '' || $biOuTel === '') {
        sendJsonResponse(false, 'Para consulta pública informe o número do protocolo e o BI/NIF ou telefone.', null, 401);
    }

    if ($id > 0 && $user !== null) {
        $stmt = $db->prepare('SELECT * FROM protocolos WHERE id = :id AND eliminado_em IS NULL LIMIT 1');
        $stmt->execute([':id' => $id]);
    } else {
        $stmt = $db->prepare('SELECT * FROM protocolos WHERE numero_protocolo = :num AND eliminado_em IS NULL LIMIT 1');
        $stmt->execute([':num' => $numero]);
    }
    $prot = $stmt->fetch();
    if (!$prot) {
        sendJsonResponse(false, 'Protocolo não encontrado.', null, 404);
    }

    if ($user !== null) {
        if (!isMunicipalWideUser($user)) {
            if ($user['ambito'] === 'direcao') {
                enforceDirectionScope($user, $prot['direcao_atual_id'] !== null ? (int)$prot['direcao_atual_id'] : null);
            } else {
                enforceInstitutionScope($user, $prot['instituicao_id'] !== null ? (int)$prot['instituicao_id'] : null);
            }
        }
    } else {
        $normInput = preg_replace('/[^a-zA-Z0-9]/', '', strtolower($biOuTel)) ?? '';
        $normBi = preg_replace('/[^a-zA-Z0-9]/', '', strtolower((string)($prot['requerente_bi_nif'] ?? ''))) ?? '';
        $normTel = preg_replace('/[^0-9]/', '', (string)($prot['requerente_telefone'] ?? '')) ?? '';
        $inputDigits = preg_replace('/[^0-9]/', '', $biOuTel) ?? '';
        $matchBi = ($normBi !== '' && $normInput === $normBi);
        $matchTel = (strlen($inputDigits) >= 7 && strlen($normTel) >= 7 && substr($normTel, -9) === substr($inputDigits, -9));
        if (!$matchBi && !$matchTel) {
            sendJsonResponse(false, 'Os dados de verificação não correspondem a este protocolo.', null, 403);
        }
    }

    $histSql = $user !== null
        ? 'SELECT id, acao, estado_anterior, estado_novo, direcao_origem_id, direcao_destino_id, utilizador_id, nota, visivel_cidadao, criado_em
           FROM protocolo_historico WHERE protocolo_id = :pid ORDER BY criado_em ASC'
        : 'SELECT id, acao, estado_novo, nota, criado_em
           FROM protocolo_historico WHERE protocolo_id = :pid AND visivel_cidadao = 1 ORDER BY criado_em ASC';

    $histStmt = $db->prepare($histSql);
    $histStmt->execute([':pid' => (int)$prot['id']]);
    $historico = $histStmt->fetchAll();

    if ($user === null) {
        sendJsonResponse(true, 'Protocolo encontrado.', [
            'numero_protocolo' => $prot['numero_protocolo'],
            'tipo_servico'     => $prot['tipo_servico'],
            'assunto'          => $prot['assunto'],
            'estado'           => $prot['estado'],
            'resposta_final'   => $prot['resposta_final'],
            'data_resposta'    => $prot['data_resposta'],
            'data_submissao'   => $prot['data_submissao'],
            'historico'        => $historico,
        ]);
    }

    $prot['historico'] = $historico;
    sendJsonResponse(true, 'Protocolo carregado.', $prot);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao consultar protocolo.');
}
