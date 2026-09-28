<?php
/**
 * LISTAR INSTITUIÇÕES E ESCOLAS DO MYSQL
 * GET /api/v1/instituicoes/listar.php
 */

require_once __DIR__ . '/../db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

try {
    $db = getDatabaseConnection();
    $categoria = trim($_GET['categoria'] ?? '');
    $search    = trim($_GET['search'] ?? $_GET['q'] ?? '');

    $sql = "SELECT * FROM instituicoes WHERE 1=1";
    $params = [];

    if (!empty($categoria)) {
        $sql .= " AND categoria = :cat";
        $params[':cat'] = $categoria;
    }

    if (!empty($search)) {
        $sql .= " AND (nome LIKE :search OR sigla LIKE :search OR distrito LIKE :search)";
        $params[':search'] = "%{$search}%";
    }

    $sql .= " ORDER BY nome ASC LIMIT 200";

    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $instituicoes = $stmt->fetchAll();

    $formatted = array_map(function($i) {
        $imagens = !empty($i['imagens_json']) ? json_decode($i['imagens_json'], true) : [];
        if (!is_array($imagens)) $imagens = [];
        if (!empty($i['foto_url']) && !in_array($i['foto_url'], $imagens)) {
            array_unshift($imagens, $i['foto_url']);
        }

        $cursos = !empty($i['cursos_servicos_json']) ? json_decode($i['cursos_servicos_json'], true) : [];
        if (!is_array($cursos)) $cursos = [];

        $infras = !empty($i['infraestruturas_json']) ? json_decode($i['infraestruturas_json'], true) : [];
        if (!is_array($infras)) $infras = [];

        return [
            'id'                           => String($i['id']),
            'categoria'                    => $i['categoria'],
            'nome'                         => $i['nome'],
            'sigla'                        => $i['sigla'] ?? '',
            'tipo_gestao'                  => $i['tipo_gestao'] ?? 'publica',
            'nivel_ensino_ou_especialidade' => $i['nivel_ensino_ou_especialidade'] ?? 'Ensino Geral',
            'area_setorial'                => $i['area_setorial'] ?? 'Educação',
            'localizacao'                  => [
                'distrito' => $i['distrito'] ?? 'Sede',
                'bairro'   => $i['bairro'] ?? 'Vila Sede',
                'rua'      => $i['rua'] ?? 'Avenida Principal'
            ],
            'coordenadores'                => [
                [
                    'cargo'  => $i['responsavel_cargo'] ?? 'Diretor / Responsável',
                    'nome'   => $i['responsavel_nome'] ?? 'Responsável',
                    'estado' => 'Em Exercício de Funções'
                ]
            ],
            'contactos'                    => [
                'telefone'            => $i['telefone'] ?? '',
                'email'               => $i['email'] ?? '',
                'horario_atendimento' => $i['horario_atendimento'] ?? '08:00 - 15:00'
            ],
            'cursos_ou_servicos'           => $cursos,
            'infraestruturas'              => $infras,
            'estatisticas'                 => [
                'utentes_alunos_qtd' => (int)($i['capacidade_utentes'] ?? 0),
                'funcionarios_qtd'   => (int)($i['funcionarios_qtd'] ?? 0),
                'salas_ou_leitos_qtd'=> (int)($i['salas_leitos_qtd'] ?? 0)
            ],
            'foto_url'                     => $i['foto_url'] ?? '',
            'imagens'                      => $imagens,
            'status_operacional'           => $i['status_operacional'] ?? 'Ativa',
            'approval_status'              => $i['approval_status'] ?? 'Publicado'
        ];
    }, $instituicoes);

    sendJsonResponse(true, 'Lista de instituições recuperada do MySQL', $formatted);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao carregar instituições do MySQL: ' . $e->getMessage(), null, 500);
}
