<?php
/**
 * ALTERAÇÃO SEGURA DE PALAVRA-PASSE
 * POST /api/v1/auth/alterar_senha.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(true);

$input = getJsonInput();
$senhaAtual = (string)($input['senha_atual'] ?? $input['currentPassword'] ?? '');
$novaSenha  = (string)($input['nova_senha'] ?? $input['newPassword'] ?? '');

if ($senhaAtual === '' || strlen($novaSenha) < 8) {
    sendJsonResponse(false, 'Forneça a palavra-passe atual e uma nova com pelo menos 8 caracteres.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare('SELECT senha_hash FROM utilizadores WHERE id = :id LIMIT 1');
    $stmt->execute([':id' => $user['id']]);
    $hashAtual = (string)$stmt->fetchColumn();

    if ($hashAtual === '' || !password_verify($senhaAtual, $hashAtual)) {
        sendJsonResponse(false, 'A palavra-passe atual está incorreta.', null, 401);
    }

    $novoHash = password_hash($novaSenha, PASSWORD_DEFAULT);

    $db->beginTransaction();
    $up = $db->prepare(
        'UPDATE utilizadores
         SET senha_hash = :hash, must_change_password = 0, atualizado_por_id = :uid, atualizado_em = :agora
         WHERE id = :id'
    );
    $up->execute([
        ':hash'  => $novoHash,
        ':uid'   => $user['id'],
        ':agora' => utcNow(),
        ':id'    => $user['id'],
    ]);

    revokeAllUserSessions($db, $user['id'], $user['sessao_id']);
    logAudit($db, $user['id'], 'SENHA_ALTERADA', 'auth', 'utilizadores', $user['id'], 'Palavra-passe alterada; restantes sessões revogadas.');
    $db->commit();

    sendJsonResponse(true, 'Palavra-passe alterada com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao alterar palavra-passe.');
}
