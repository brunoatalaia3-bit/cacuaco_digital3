<?php
/**
 * MARCAR NOTIFICAÇÃO COMO LIDA
 * POST/PATCH /api/v1/notificacoes/marcar_lida.php
 * Valida que a notificação pertence ao âmbito do utilizador autenticado.
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PATCH']);
$user = authenticateRequest(true);

$input = getJsonInput();
$id = isset($input['id']) ? (int)$input['id'] : (isset($_GET['id']) ? (int)$_GET['id'] : 0);
$marcarTodas = !empty($input['marcar_todas']);

try {
    $db = getDatabaseConnection();
    $agora = utcNow();

    if ($marcarTodas) {
        $scopeOr = ['utilizador_id = :sc_uid'];
        $params = [':agora' => $agora, ':sc_uid' => $user['id']];
        if ($user['direcao_id'] !== null) {
            $scopeOr[] = '(utilizador_id IS NULL AND direcao_id = :sc_dir)';
            $params[':sc_dir'] = $user['direcao_id'];
        }
        $scopeOr[] = '(utilizador_id IS NULL AND direcao_id IS NULL AND perfil_id = :sc_perfil)';
        $params[':sc_perfil'] = $user['perfil_id'];

        $stmt = $db->prepare(
            'UPDATE notificacoes SET lida = 1, lida_em = :agora
             WHERE (' . implode(' OR ', $scopeOr) . ') AND lida = 0'
        );
        $stmt->execute($params);

        sendJsonResponse(true, 'Notificações marcadas como lidas.', [
            'atualizadas' => $stmt->rowCount(),
        ], 200);
    }

    if ($id <= 0) {
        sendJsonResponse(false, 'ID de notificação inválido.', null, 400);
    }

    $stmtFind = $db->prepare('SELECT * FROM notificacoes WHERE id = :id LIMIT 1');
    $stmtFind->execute([':id' => $id]);
    $notif = $stmtFind->fetch();
    if (!$notif) {
        sendJsonResponse(false, 'Notificação não encontrada.', null, 404);
    }

    $nUid = $notif['utilizador_id'] !== null ? (int)$notif['utilizador_id'] : null;
    $nDir = $notif['direcao_id'] !== null ? (int)$notif['direcao_id'] : null;
    $nPerfil = $notif['perfil_id'] !== null ? (int)$notif['perfil_id'] : null;

    $authorized = ($nUid !== null && $nUid === $user['id'])
        || ($nUid === null && $nDir !== null && $user['direcao_id'] !== null && $nDir === $user['direcao_id'])
        || ($nUid === null && $nDir === null && $nPerfil !== null && $nPerfil === $user['perfil_id']);

    if (!$authorized) {
        sendJsonResponse(false, 'Sem autorização para atualizar esta notificação.', null, 403);
    }

    if ((int)$notif['lida'] === 0) {
        $stmtUpd = $db->prepare('UPDATE notificacoes SET lida = 1, lida_em = :agora WHERE id = :id');
        $stmtUpd->execute([':agora' => $agora, ':id' => $id]);
    }

    sendJsonResponse(true, 'Notificação marcada como lida.', [
        'id' => $id,
        'lida' => true,
        'lida_em' => $notif['lida_em'] ?? $agora,
    ], 200);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao atualizar notificação.');
}
