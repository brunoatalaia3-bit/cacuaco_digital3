<?php
/**
 * LISTAR COMUNICADOS / SMS INTERNAS (FILTRADO POR ÂMBITO E DESTINATÁRIO)
 * GET /api/v1/comunicados/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(true);
requirePermission($user, 'comunicacoes', 'visualizar');

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams();

    if (isMunicipalWideUser($user)) {
        $whereSql = 'c.eliminado_em IS NULL';
        $params = [];
    } else {
        $activeInst = (int)($user['coordenador_instituicao_ativa_id'] ?? $user['instituicao_id'] ?? 0);
        $dirId = (int)($user['direcao_id'] ?? 0);
        $whereSql = "c.eliminado_em IS NULL AND (
            c.remetente_utilizador_id = :self1
            OR EXISTS (
                SELECT 1 FROM comunicado_destinatarios cd
                WHERE cd.comunicado_id = c.id AND (
                    cd.tipo_destino = 'todos'
                    OR cd.utilizador_id = :self2
                    OR (cd.direcao_id = :dir AND :dir_chk > 0)
                    OR (cd.instituicao_id = :inst AND :inst_chk > 0)
                )
            )
        )";
        $params = [
            ':self1'    => $user['id'],
            ':self2'    => $user['id'],
            ':dir'      => $dirId,
            ':dir_chk'  => $dirId,
            ':inst'     => $activeInst,
            ':inst_chk' => $activeInst,
        ];
    }

    $countStmt = $db->prepare("SELECT COUNT(*) FROM comunicados c WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $sql = "SELECT
                c.id, c.assunto, c.mensagem, c.canal, c.tipo_comunicado,
                c.prioridade, c.estado, c.remetente_utilizador_id,
                c.remetente_direcao_id, c.remetente_instituicao_id,
                c.protocolo_relacionado_id, c.comunicado_pai_id, c.criado_em,
                u.nome_completo AS remetente_nome
            FROM comunicados c
            LEFT JOIN utilizadores u ON u.id = c.remetente_utilizador_id
            WHERE {$whereSql}
            ORDER BY c.id DESC
            LIMIT :lim OFFSET :off";

    $stmt = $db->prepare($sql);
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    sendJsonResponse(true, 'Comunicados carregados com sucesso.', $stmt->fetchAll(), 200, [
        'page' => $pag['page'], 'limit' => $pag['limit'], 'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar comunicados.');
}
