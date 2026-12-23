<?php
/**
 * ELIMINAÇÃO LÓGICA (SOFT DELETE) DE INSTITUIÇÃO
 * POST/DELETE /api/v1/instituicoes/eliminar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'DELETE']);
$user = authenticateRequest(true);
requirePermission($user, 'instituicoes', 'eliminar');

$input = getJsonInput();
$id = (int)($input['id'] ?? $_GET['id'] ?? 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID da instituição é obrigatório.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $agora = utcNow();

    $db->beginTransaction();
    $stmt = $db->prepare(
        "UPDATE instituicoes
         SET ativo = 0, estado_aprovacao = 'arquivada', eliminado_em = :elim, atualizado_por_id = :actor, atualizado_em = :atualizado
         WHERE id = :id AND eliminado_em IS NULL"
    );
    $stmt->execute([':elim' => $agora, ':actor' => $user['id'], ':atualizado' => $agora, ':id' => $id]);

    if ($stmt->rowCount() === 0) {
        $db->rollBack();
        sendJsonResponse(false, 'Instituição não encontrada.', null, 404);
    }

    $delCoord = $db->prepare('DELETE FROM instituicao_coordenador_ativo WHERE instituicao_id = :inst');
    $delCoord->execute([':inst' => $id]);

    logAudit($db, $user['id'], 'INSTITUICAO_ELIMINADA_LOGICO', 'instituicoes', 'instituicoes', $id, 'Instituição arquivada logicamente (soft delete).');
    $db->commit();

    sendJsonResponse(true, 'Instituição removida logicamente com sucesso.');
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao remover instituição.');
}
