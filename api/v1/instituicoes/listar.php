<?php
/**
 * LISTAR INSTITUIÇÕES MUNICIPAIS (PÚBLICO SÓ PUBLICADAS OU AUTENTICADO POR ÂMBITO)
 * GET /api/v1/instituicoes/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(false);

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams();
    $categoria = trim((string)($_GET['categoria'] ?? ''));
    $direcaoId = isset($_GET['direcao_id']) && $_GET['direcao_id'] !== '' ? (int)$_GET['direcao_id'] : null;
    $search = trim((string)($_GET['search'] ?? $_GET['q'] ?? ''));

    $where = ['i.eliminado_em IS NULL'];
    $params = [];

    if ($user === null) {
        $where[] = "i.visibilidade = 'publico' AND i.estado_aprovacao = 'publicada' AND i.ativo = 1";
    } else {
        requirePermission($user, 'instituicoes', 'visualizar');
        if (!isMunicipalWideUser($user)) {
            if ($user['ambito'] === 'direcao' && $user['direcao_id'] !== null) {
                $where[] = 'i.direcao_id = :esc_dir';
                $params[':esc_dir'] = $user['direcao_id'];
            } elseif ($user['perfil_codigo'] === 'coordenador_instituicao' || $user['ambito'] === 'instituicao') {
                $activeInst = $user['coordenador_instituicao_ativa_id'] ?? $user['instituicao_id'];
                $where[] = 'i.id = :esc_inst';
                $params[':esc_inst'] = (int)$activeInst;
            }
        }
    }

    if ($categoria !== '') {
        $where[] = 'c.codigo = :cat';
        $params[':cat'] = $categoria;
    }
    if ($direcaoId !== null && $direcaoId > 0) {
        $where[] = 'i.direcao_id = :dir_filter';
        $params[':dir_filter'] = $direcaoId;
    }
    if ($search !== '') {
        $like = '%' . $search . '%';
        $where[] = '(i.nome LIKE :q1 OR i.sigla LIKE :q2 OR dt.nome LIKE :q3)';
        $params[':q1'] = $like;
        $params[':q2'] = $like;
        $params[':q3'] = $like;
    }

    $whereSql = implode(' AND ', $where);
    $countStmt = $db->prepare(
        "SELECT COUNT(*) FROM instituicoes i
         JOIN categorias_instituicao c ON c.id = i.categoria_id
         JOIN distritos dt ON dt.id = i.distrito_id
         WHERE {$whereSql}"
    );
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $sql = "SELECT
                i.id, i.codigo_oficial, i.nome, i.sigla, i.tipo_gestao,
                c.codigo AS categoria_codigo, c.nome AS categoria_nome,
                i.direcao_id, d.nome AS direcao_nome,
                i.distrito_id, dt.nome AS distrito_nome,
                i.bairro_id, b.nome AS bairro_nome,
                i.endereco, i.telefone, i.email, i.horario_funcionamento,
                i.nivel_ensino_ou_especialidade, i.area_setorial,
                i.director_nome, i.director_cargo,
                i.estado_operacional, i.estado_aprovacao, i.visibilidade, i.ativo,
                ica.utilizador_id AS coordenador_ativo_id,
                u.nome_completo AS coordenador_ativo_nome
            FROM instituicoes i
            JOIN categorias_instituicao c ON c.id = i.categoria_id
            JOIN direcoes d ON d.id = i.direcao_id
            JOIN distritos dt ON dt.id = i.distrito_id
            LEFT JOIN bairros b ON b.id = i.bairro_id
            LEFT JOIN instituicao_coordenador_ativo ica ON ica.instituicao_id = i.id
            LEFT JOIN utilizadores u ON u.id = ica.utilizador_id
            WHERE {$whereSql}
            ORDER BY i.nome ASC
            LIMIT :lim OFFSET :off";

    $stmt = $db->prepare($sql);
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();

    $rows = array_map(static function (array $r): array {
        $r['id'] = (string)$r['id'];
        $r['direcao_id'] = (int)$r['direcao_id'];
        $r['distrito_id'] = (int)$r['distrito_id'];
        $r['bairro_id'] = $r['bairro_id'] !== null ? (int)$r['bairro_id'] : null;
        $r['coordenador_ativo_id'] = $r['coordenador_ativo_id'] !== null ? (int)$r['coordenador_ativo_id'] : null;
        $r['ativo'] = (int)$r['ativo'] === 1;
        return $r;
    }, $stmt->fetchAll());

    sendJsonResponse(true, 'Instituições carregadas com sucesso.', $rows, 200, [
        'page'  => $pag['page'],
        'limit' => $pag['limit'],
        'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar instituições.');
}
