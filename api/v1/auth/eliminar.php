<?php
/**
 * DESATIVAÇÃO LÓGICA (SOFT DELETE) DE UTILIZADOR
 * POST/DELETE /api/v1/auth/eliminar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'DELETE']);
$actor = authenticateRequest(true);
requirePermission($actor, 'utilizadores', 'eliminar');

$input = getJsonInput();
$id = (int)($input['id'] ?? $_GET['id'] ?? 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do utilizador é obrigatório.', null, 400);
}
if ($id === $actor['id']) {
    sendJsonResponse(false, 'Não pode desativar a sua própria conta.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $db->beginTransaction();

    $agora = utcNow();
    $stmt = $db->prepare(
        "UPDATE utilizadores
         SET estado = 'inativo', eliminado_em = :elim, atualizado_por_id = :actor, atualizado_em = :atualizado
         WHERE id = :id AND eliminado_em IS NULL"
    );
    $stmt->execute([':elim' => $agora, ':atualizado' => $agora, ':actor' => $actor['id'], ':id' => $id]);

    if ($stmt->rowCount() === 0) {
        $db->rollBack();
        sendJsonResponse(false, 'Utilizador não encontrado.', null, 404);
    }

    $delCoord = $db->prepare('DELETE FROM instituicao_coordenador_ativo WHERE utilizador_id = :uid');
    $delCoord->execute([':uid' => $id]);

    revokeAllUserSessions($db, $id);
    logAudit($db, $actor['id'], 'UTILIZADOR_DESATIVADO', 'utilizadores', 'utilizadores', $id, 'Conta desativada logicamente (soft delete).');
    $db->commit();

    sendJsonResponse(true, 'Utilizador desativado com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao desativar utilizador.');
}
