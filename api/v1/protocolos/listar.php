<?php
/**
 * LISTAR PROTOCOLOS (AUTENTICADO E FILTRADO POR ÂMBITO)
 * GET /api/v1/protocolos/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(true);
requirePermission($user, 'protocolos', 'visualizar');

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams();
    $estado = trim((string)($_GET['estado'] ?? ''));
    $search = trim((string)($_GET['search'] ?? $_GET['q'] ?? ''));

    $where = ['p.eliminado_em IS NULL'];
    $params = [];

    if (!isMunicipalWideUser($user)) {
        if ($user['ambito'] === 'direcao' && $user['direcao_id'] !== null) {
            $where[] = 'p.direcao_atual_id = :esc_dir';
            $params[':esc_dir'] = $user['direcao_id'];
        } elseif ($user['perfil_codigo'] === 'coordenador_instituicao' || $user['ambito'] === 'instituicao') {
            $activeInst = $user['coordenador_instituicao_ativa_id'] ?? $user['instituicao_id'];
            $where[] = 'p.instituicao_id = :esc_inst';
            $params[':esc_inst'] = (int)$activeInst;
        } else {
            sendJsonResponse(false, 'Âmbito inválido para consulta de protocolos.', null, 403);
        }
    }

    $allowedStates = [
        'recebido','em_analise','encaminhado','encaminhado_secretaria_geral',
        'validado_direcao','aprovado_aguarda_assinatura','convocado_assinatura',
        'em_atendimento','respondido','concluido','rejeitado','arquivado'
    ];
    if ($estado !== '' && in_array($estado, $allowedStates, true)) {
        $where[] = 'p.estado = :estado';
        $params[':estado'] = $estado;
    }

    if ($search !== '') {
        $like = '%' . $search . '%';
        $where[] = '(p.numero_protocolo LIKE :q1 OR p.requerente_nome LIKE :q2 OR p.requerente_bi_nif LIKE :q3 OR p.assunto LIKE :q4)';
        $params[':q1'] = $like;
        $params[':q2'] = $like;
        $params[':q3'] = $like;
        $params[':q4'] = $like;
    }

    $whereSql = implode(' AND ', $where);
    $countStmt = $db->prepare("SELECT COUNT(*) FROM protocolos p WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $sql = "SELECT
                p.id, p.numero_protocolo, p.tipo_servico, p.categoria_assunto,
                p.assunto, p.descricao, p.requerente_nome, p.requerente_bi_nif,
                p.requerente_telefone, p.requerente_email, p.estado, p.prioridade,
                p.canal_origem, p.direcao_atual_id, p.instituicao_id,
                p.distrito_id, p.bairro_id, p.resposta_final, p.data_resposta,
                p.data_submissao, p.data_ultima_movimentacao, p.data_conclusao,
                d.nome AS direcao_nome, i.nome AS instituicao_nome
            FROM protocolos p
            LEFT JOIN direcoes d ON d.id = p.direcao_atual_id
            LEFT JOIN instituicoes i ON i.id = p.instituicao_id
            WHERE {$whereSql}
            ORDER BY p.id DESC
            LIMIT :lim OFFSET :off";

    $stmt = $db->prepare($sql);
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    sendJsonResponse(true, 'Protocolos carregados com sucesso.', $stmt->fetchAll(), 200, [
        'page'  => $pag['page'],
        'limit' => $pag['limit'],
        'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar protocolos.');
}
