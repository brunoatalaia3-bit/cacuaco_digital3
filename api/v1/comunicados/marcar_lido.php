<?php
/**
 * MARCAR COMUNICADO COMO LIDO / ARQUIVADO PELO DESTINATÁRIO
 * POST /api/v1/comunicados/marcar_lido.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PATCH']);
$user = authenticateRequest(true);
requirePermission($user, 'comunicacoes', 'visualizar');

$input = getJsonInput();
$destinatarioId = (int)($input['destinatario_id'] ?? 0);
$estado = trim((string)($input['estado_leitura'] ?? 'lido'));

if ($destinatarioId <= 0 || !in_array($estado, ['lido', 'arquivado'], true)) {
    sendJsonResponse(false, 'destinatario_id e estado_leitura válidos são obrigatórios.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $chk = $db->prepare('SELECT * FROM comunicado_destinatarios WHERE id = :id LIMIT 1');
    $chk->execute([':id' => $destinatarioId]);
    $row = $chk->fetch();
    if (!$row) {
        sendJsonResponse(false, 'Registo de destinatário não encontrado.', null, 404);
    }

    if (!isMunicipalWideUser($user)) {
        $activeInst = (int)($user['coordenador_instituicao_ativa_id'] ?? $user['instituicao_id'] ?? 0);
        $allowed = ($row['tipo_destino'] === 'todos')
            || ((int)($row['utilizador_id'] ?? 0) === $user['id'])
            || ($user['direcao_id'] !== null && (int)($row['direcao_id'] ?? 0) === $user['direcao_id'])
            || ($activeInst > 0 && (int)($row['instituicao_id'] ?? 0) === $activeInst);
        if (!$allowed) {
            sendJsonResponse(false, 'Sem permissão para alterar este destinatário.', null, 403);
        }
    }

    $agora = utcNow();
    if ($estado === 'lido') {
        $up = $db->prepare("UPDATE comunicado_destinatarios SET estado_leitura = 'lido', lido_em = COALESCE(lido_em, :dt) WHERE id = :id");
    } else {
        $up = $db->prepare("UPDATE comunicado_destinatarios SET estado_leitura = 'arquivado', arquivado_em = :dt WHERE id = :id");
    }
    $up->execute([':dt' => $agora, ':id' => $destinatarioId]);

    sendJsonResponse(true, 'Estado de leitura atualizado.');
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao atualizar estado de leitura.');
}
