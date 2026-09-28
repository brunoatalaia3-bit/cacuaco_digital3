<?php
/**
 * API REST de Gestão e Consulta de Instituições Municipais (PHP/PDO)
 * Portal Oficial de Cacuaco Digital
 * 
 * Funcionalidades:
 * - GET: Listagem com filtros por categoria, distrito e termo de busca
 * - POST: Registo/atualização de instituição com suporte a foto_url e upload de fachada
 *         com conversão/otimização automática para WebP via GD Library.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Carregar conexão à base de dados PDO
if (file_exists(__DIR__ . '/config/database.php')) {
    require_once __DIR__ . '/config/database.php';
} elseif (file_exists(__DIR__ . '/../config/database.php')) {
    require_once __DIR__ . '/../config/database.php';
} elseif (file_exists(__DIR__ . '/config.php')) {
    require_once __DIR__ . '/config.php';
}

// Carregar módulo de otimização de imagem WebP
if (file_exists(__DIR__ . '/includes/image_optimizer.php')) {
    require_once __DIR__ . '/includes/image_optimizer.php';
} elseif (file_exists(__DIR__ . '/../includes/image_optimizer.php')) {
    require_once __DIR__ . '/../includes/image_optimizer.php';
}

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $db = getDatabaseConnection();
        $categoria = trim($_GET['categoria'] ?? '');
        $distrito = trim($_GET['distrito'] ?? '');
        $busca = trim($_GET['busca'] ?? $_GET['q'] ?? '');

        $sql = "SELECT * FROM instituicoes WHERE approval_status = 'Publicado'";
        $params = [];

        if (!empty($categoria) && $categoria !== 'todas') {
            $sql .= " AND categoria = :categoria";
            $params[':categoria'] = $categoria;
        }

        if (!empty($distrito) && $distrito !== 'todos') {
            $sql .= " AND distrito = :distrito";
            $params[':distrito'] = $distrito;
        }

        if (!empty($busca)) {
            $sql .= " AND (nome LIKE :b1 OR bairro LIKE :b2 OR rua LIKE :b3 OR sigla LIKE :b4 OR nivel_ensino_ou_especialidade LIKE :b5)";
            $searchTerm = "%{$busca}%";
            $params[':b1'] = $searchTerm;
            $params[':b2'] = $searchTerm;
            $params[':b3'] = $searchTerm;
            $params[':b4'] = $searchTerm;
            $params[':b5'] = $searchTerm;
        }

        $sql .= " ORDER BY criado_em DESC LIMIT 150";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $lista = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Deserializar JSONs caso existam e formatar dados unificados
        foreach ($lista as &$item) {
            $item['imagens'] = !empty($item['imagens_json']) ? json_decode($item['imagens_json'], true) : [];
            $item['cursos_ou_servicos'] = !empty($item['cursos_servicos_json']) ? json_decode($item['cursos_servicos_json'], true) : [];
            $item['infraestruturas'] = !empty($item['infraestruturas_json']) ? json_decode($item['infraestruturas_json'], true) : [];
            
            // Garantir suporte a fotos_infraestrutura (array com no mínimo fotos de fachada e instalações)
            $item['fotos_infraestrutura'] = !empty($item['imagens']) ? $item['imagens'] : [];
            if (!empty($item['foto_url']) && empty($item['fotos_infraestrutura'])) {
                $item['fotos_infraestrutura'] = [$item['foto_url']];
            }
            $item['imagens'] = $item['fotos_infraestrutura'];

            // Dados unificados do Director da Instituição (ROLE_DIRECTOR)
            $item['directorNome'] = !empty($item['responsavel_nome']) ? $item['responsavel_nome'] : '';
            $item['directorCargo'] = !empty($item['responsavel_cargo']) ? $item['responsavel_cargo'] : 'Director da Instituição';
            $item['foto_director_url'] = !empty($item['foto_director_url']) ? $item['foto_director_url'] : '';
        }

        echo json_encode([
            'sucesso' => true,
            'total' => count($lista),
            'dados' => $lista
        ], JSON_UNESCAPED_UNICODE);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'sucesso' => false,
            'erro' => 'Erro ao consultar instituições: ' . $e->getMessage()
        ], JSON_UNESCAPED_UNICODE);
    }

} elseif ($method === 'POST') {
    try {
        $db = getDatabaseConnection();

        // Garantir que a coluna foto_director_url existe na tabela instituicoes
        try {
            $db->exec("ALTER TABLE instituicoes ADD COLUMN foto_director_url MEDIUMTEXT DEFAULT NULL AFTER responsavel_cargo");
        } catch (Exception $e) {
            // Ignorar se a coluna já existir
        }

        // Pode receber JSON ou Multipart (com upload de arquivo)
        $input = [];
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        if (strpos($contentType, 'application/json') !== false) {
            $input = json_decode(file_get_contents('php://input'), true) ?? [];
        } else {
            $input = $_POST;
        }

        // Processar upload de foto de fachada/infraestrutura via multipart
        $fotoUrl = trim($input['foto_url'] ?? '');
        $file = $_FILES['foto'] ?? $_FILES['imagem'] ?? $_FILES['file'] ?? null;

        if ($file && function_exists('otimizarEGuardarImagem')) {
            $resUpload = otimizarEGuardarImagem($file, 'instituicoes', 1280, 800, 82);
            if ($resUpload['sucesso'] && !empty($resUpload['caminho'])) {
                $fotoUrl = $resUpload['caminho'];
            }
        }

        // Processar foto do Director da Instituição
        $fotoDirectorUrl = trim($input['foto_director_url'] ?? $input['foto_responsavel_url'] ?? '');
        $fileDirector = $_FILES['foto_director'] ?? $_FILES['foto_responsavel'] ?? null;

        if ($fileDirector && function_exists('otimizarEGuardarImagem')) {
            $resDirUpload = otimizarEGuardarImagem($fileDirector, 'perfis', 800, 800, 85);
            if ($resDirUpload['sucesso'] && !empty($resDirUpload['caminho'])) {
                $fotoDirectorUrl = $resDirUpload['caminho'];
            }
        }

        // Processar fotos de infraestrutura (array de no mínimo 2 fotos)
        $fotosInfra = $input['fotos_infraestrutura'] ?? $input['imagens'] ?? [];
        if (is_string($fotosInfra)) {
            $decoded = json_decode($fotosInfra, true);
            if (is_array($decoded)) {
                $fotosInfra = $decoded;
            } elseif (!empty($fotosInfra)) {
                $fotosInfra = [$fotosInfra];
            } else {
                $fotosInfra = [];
            }
        }
        if (!empty($fotoUrl) && empty($fotosInfra)) {
            $fotosInfra = [$fotoUrl];
        }
        $imagensJson = !empty($fotosInfra) ? json_encode(array_values($fotosInfra), JSON_UNESCAPED_UNICODE) : null;

        // Gerar ID seguro caso não fornecido
        $id = trim($input['id'] ?? '');
        if (empty($id)) {
            $catSlug = preg_replace('/[^a-z0-9]/', '', strtolower($input['categoria'] ?? 'inst'));
            $id = $catSlug . '-' . time() . '-' . rand(100, 999);
        }

        $nome = trim($input['nome'] ?? 'Instituição Sem Nome');
        $categoria = trim($input['categoria'] ?? 'escola');
        $sigla = trim($input['sigla'] ?? '');
        $tipoGestao = trim($input['tipo_gestao'] ?? 'publica');
        $nivelOuEsp = trim($input['nivel_ensino_ou_especialidade'] ?? '');
        $areaSetorial = trim($input['area_setorial'] ?? 'Serviços Municipais');
        $direcaoId = trim($input['direcao_id'] ?? '');
        $direcaoNome = trim($input['direcao_nome'] ?? '');
        $protocoloOrigem = trim($input['protocolo_origem'] ?? '');
        $distrito = trim($input['distrito'] ?? 'Cacuaco Sede');
        $bairro = trim($input['bairro'] ?? 'Vila Sede');
        $rua = trim($input['rua'] ?? 'Avenida Principal');
        
        // Dados do Director Unificado
        $respNome = trim($input['directorNome'] ?? $input['responsavel_nome'] ?? '');
        $respCargo = trim($input['directorCargo'] ?? $input['responsavel_cargo'] ?? 'Director da Instituição');
        
        $telefone = trim($input['telefone'] ?? '');
        $email = trim($input['email'] ?? '');
        $horario = trim($input['horario_atendimento'] ?? '08:00 - 17:00');

        $capacidade = intval($input['capacidade_utentes'] ?? 100);
        $funcionarios = intval($input['funcionarios_qtd'] ?? 10);
        $salasLeitos = intval($input['salas_leitos_qtd'] ?? 4);

        $cursosJson = !empty($input['cursos_ou_servicos']) ? (is_array($input['cursos_ou_servicos']) ? json_encode($input['cursos_ou_servicos']) : $input['cursos_ou_servicos']) : null;
        $infrasJson = !empty($input['infraestruturas']) ? (is_array($input['infraestruturas']) ? json_encode($input['infraestruturas']) : $input['infraestruturas']) : null;

        $statusOp = trim($input['status_operacional'] ?? 'Ativa');
        $approvalStatus = trim($input['approval_status'] ?? 'Publicado');
        $submetidoPor = trim($input['submetido_por'] ?? 'Cidadão / Representante');
        $aprovadoPor = trim($input['aprovado_por'] ?? 'Direção Municipal');
        $observacoes = trim($input['observacoes'] ?? '');

        // INSERT ou UPDATE (ON DUPLICATE KEY UPDATE)
        $sql = "INSERT INTO instituicoes (
            id, categoria, nome, sigla, tipo_gestao, nivel_ensino_ou_especialidade, area_setorial,
            direcao_id, direcao_nome, protocolo_origem, distrito, bairro, rua,
            responsavel_nome, responsavel_cargo, foto_director_url, telefone, email, horario_atendimento,
            foto_url, imagens_json, cursos_servicos_json, infraestruturas_json,
            capacidade_utentes, funcionarios_qtd, salas_leitos_qtd, status_operacional,
            approval_status, submetido_por, aprovado_por, observacoes
        ) VALUES (
            :id, :categoria, :nome, :sigla, :tipo_gestao, :nivel, :area_setorial,
            :direcao_id, :direcao_nome, :protocolo_origem, :distrito, :bairro, :rua,
            :resp_nome, :resp_cargo, :foto_director_url, :telefone, :email, :horario,
            :foto_url, :imagens_json, :cursos_json, :infras_json,
            :capacidade, :funcionarios, :salas_leitos, :status_operacional,
            :approval_status, :submetido_por, :aprovado_por, :observacoes
        ) ON DUPLICATE KEY UPDATE
            nome = VALUES(nome),
            sigla = VALUES(sigla),
            tipo_gestao = VALUES(tipo_gestao),
            nivel_ensino_ou_especialidade = VALUES(nivel_ensino_ou_especialidade),
            responsavel_nome = VALUES(responsavel_nome),
            responsavel_cargo = VALUES(responsavel_cargo),
            foto_director_url = COALESCE(VALUES(foto_director_url), foto_director_url),
            foto_url = COALESCE(VALUES(foto_url), foto_url),
            imagens_json = COALESCE(VALUES(imagens_json), imagens_json),
            telefone = VALUES(telefone),
            email = VALUES(email),
            horario_atendimento = VALUES(horario_atendimento),
            atualizado_em = CURRENT_TIMESTAMP";

        $stmt = $db->prepare($sql);
        $stmt->execute([
            ':id' => $id,
            ':categoria' => $categoria,
            ':nome' => $nome,
            ':sigla' => $sigla,
            ':tipo_gestao' => $tipoGestao,
            ':nivel' => $nivelOuEsp,
            ':area_setorial' => $areaSetorial,
            ':direcao_id' => $direcaoId,
            ':direcao_nome' => $direcaoNome,
            ':protocolo_origem' => $protocoloOrigem,
            ':distrito' => $distrito,
            ':bairro' => $bairro,
            ':rua' => $rua,
            ':resp_nome' => $respNome,
            ':resp_cargo' => $respCargo,
            ':foto_director_url' => $fotoDirectorUrl ?: null,
            ':telefone' => $telefone,
            ':email' => $email,
            ':horario' => $horario,
            ':foto_url' => $fotoUrl ?: null,
            ':imagens_json' => $imagensJson,
            ':cursos_json' => $cursosJson,
            ':infras_json' => $infrasJson,
            ':capacidade' => $capacidade,
            ':funcionarios' => $funcionarios,
            ':salas_leitos' => $salasLeitos,
            ':status_operacional' => $statusOp,
            ':approval_status' => $approvalStatus,
            ':submetido_por' => $submetidoPor,
            ':aprovado_por' => $aprovadoPor,
            ':observacoes' => $observacoes
        ]);

        echo json_encode([
            'sucesso' => true,
            'id' => $id,
            'foto_url' => $fotoUrl,
            'foto_director_url' => $fotoDirectorUrl,
            'fotos_infraestrutura' => $fotosInfra,
            'mensagem' => 'Instituição registada com sucesso na base de dados municipal.'
        ], JSON_UNESCAPED_UNICODE);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'sucesso' => false,
            'erro' => 'Erro ao salvar instituição: ' . $e->getMessage()
        ], JSON_UNESCAPED_UNICODE);
    }
} else {
    http_response_code(405);
    echo json_encode(['sucesso' => false, 'erro' => 'Método não permitido']);
}
