<?php
/**
 * ENCERRAR SESSÃO ATUAL (REVOGAÇÃO REAL)
 * POST /api/v1/auth/logout.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(true);

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare('UPDATE utilizador_sessoes SET revogada_em = :agora WHERE id = :sid');
    $stmt->execute([':agora' => utcNow(), ':sid' => $user['sessao_id']]);

    logAudit($db, $user['id'], 'LOGOUT', 'auth', 'utilizadores', $user['id'], 'Sessão encerrada pelo utilizador.');
    sendJsonResponse(true, 'Sessão encerrada com sucesso.');
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao encerrar sessão.');
}
