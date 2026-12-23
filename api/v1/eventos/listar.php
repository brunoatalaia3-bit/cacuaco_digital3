<?php
/**
 * LISTAR EVENTOS (PÚBLICO SÓ PUBLICADOS OU AUTENTICADO)
 * GET /api/v1/eventos/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(false);

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams();
    $where = ['eliminado_em IS NULL'];
    $params = [];

    if ($user === null) {
        $where[] = "estado = 'publicado'";
    } else {
        requirePermission($user, 'eventos', 'visualizar');
    }

    $whereSql = implode(' AND ', $where);
    $countStmt = $db->prepare("SELECT COUNT(*) FROM eventos WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare(
        "SELECT id, titulo, descricao, categoria, data_evento, hora_evento, local_evento,
                imagem_doc_id, direcao_origem_id, estado, nota_devolucao, criado_em
         FROM eventos
         WHERE {$whereSql}
         ORDER BY data_evento DESC, id DESC
         LIMIT :lim OFFSET :off"
    );
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    sendJsonResponse(true, 'Eventos carregados com sucesso.', $stmt->fetchAll(), 200, [
        'page' => $pag['page'], 'limit' => $pag['limit'], 'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar eventos.');
}
