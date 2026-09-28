<?php
/**
 * CRIAR INSTITUIÇÃO / ESCOLA NO MYSQL
 * POST /api/v1/instituicoes/criar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();

$nome      = trim($input['nome'] ?? $input['nomeEntidade'] ?? '');
$categoria = trim($input['categoria'] ?? $input['tipoEntidade'] ?? 'escola');
$sigla     = trim($input['sigla'] ?? '');
$tipoGestao= trim($input['tipo_gestao'] ?? $input['tipoGestao'] ?? 'publica');
$nivelEsp  = trim($input['nivel_ensino_ou_especialidade'] ?? $input['nivelEnsinoOuEspecialidade'] ?? 'Ensino Geral');
$areaSetor = trim($input['area_setorial'] ?? ($categoria === 'escola' ? 'Educação' : 'Serviços Municipais'));

$loc       = $input['localizacao'] ?? [];
$distrito  = trim($input['distrito'] ?? $loc['distrito'] ?? 'Sede');
$bairro    = trim($input['bairro'] ?? $loc['bairro'] ?? 'Vila Sede');
$rua       = trim($input['rua'] ?? $loc['rua'] ?? 'Avenida Principal');

$respNome  = trim($input['responsavel_nome'] ?? $input['responsavelNome'] ?? '');
$respCargo = trim($input['responsavel_cargo'] ?? $input['responsavelCargo'] ?? 'Diretor / Responsável');

$tel       = trim($input['telefone'] ?? $input['contactos']['telefone'] ?? '');
$email     = trim($input['email'] ?? $input['contactos']['email'] ?? '');
$horario   = trim($input['horario_atendimento'] ?? $input['contactos']['horario_atendimento'] ?? '08:00 - 15:00');

$fotoUrl   = trim($input['foto_url'] ?? $input['fotoUrl'] ?? '');
$imagens   = is_array($input['imagens'] ?? null) ? json_encode($input['imagens']) : null;
$cursos    = is_array($input['cursos_ou_servicos'] ?? null) ? json_encode($input['cursos_ou_servicos']) : null;
$infras    = is_array($input['infraestruturas'] ?? null) ? json_encode($input['infraestruturas']) : null;

$estat     = $input['estatisticas'] ?? [];
$capacidade= (int)($input['capacidade_utentes'] ?? $estat['utentes_alunos_qtd'] ?? 100);
$funcQtd   = (int)($input['funcionarios_qtd'] ?? $estat['funcionarios_qtd'] ?? 10);
$salasQtd  = (int)($input['salas_leitos_qtd'] ?? $estat['salas_ou_leitos_qtd'] ?? 5);

if (empty($nome)) {
    sendJsonResponse(false, 'O nome da instituição/escola é obrigatório', null, 400);
}

$id = trim($input['id'] ?? '');
if (empty($id)) {
    $slug = strtolower(preg_replace('/[^a-zA-Z0-9]/', '-', $nome));
    $id = "{$categoria}-{$slug}-" . substr(time(), -4);
}

try {
    $db = getDatabaseConnection();
    $sql = "INSERT INTO instituicoes 
        (id, categoria, nome, sigla, tipo_gestao, nivel_ensino_ou_especialidade, area_setorial, distrito, bairro, rua, responsavel_nome, responsavel_cargo, telefone, email, horario_atendimento, foto_url, imagens_json, cursos_servicos_json, infraestruturas_json, capacidade_utentes, funcionarios_qtd, salas_leitos_qtd, status_operacional, approval_status)
        VALUES 
        (:id, :cat, :nome, :sigla, :gestao, :nivel, :area, :distrito, :bairro, :rua, :rnome, :rcargo, :tel, :email, :horario, :foto, :imgs, :cursos, :infras, :cap, :func, :salas, 'Ativa', 'Publicado')
        ON DUPLICATE KEY UPDATE 
            nome = VALUES(nome),
            categoria = VALUES(categoria),
            distrito = VALUES(distrito),
            bairro = VALUES(bairro),
            foto_url = VALUES(foto_url)";

    $stmt = $db->prepare($sql);
    $stmt->execute([
        ':id'       => $id,
        ':cat'      => $categoria,
        ':nome'     => $nome,
        ':sigla'    => $sigla,
        ':gestao'   => $tipoGestao,
        ':nivel'    => $nivelEsp,
        ':area'     => $areaSetor,
        ':distrito' => $distrito,
        ':bairro'   => $bairro,
        ':rua'      => $rua,
        ':rnome'    => $respNome,
        ':rcargo'   => $respCargo,
        ':tel'      => $tel,
        ':email'    => $email,
        ':horario'  => $horario,
        ':foto'     => $fotoUrl,
        ':imgs'     => $imagens,
        ':cursos'   => $cursos,
        ':infras'   => $infras,
        ':cap'      => $capacidade,
        ':func'     => $funcQtd,
        ':salas'    => $salasQtd
    ]);

    sendJsonResponse(true, 'Instituição/Escola criada com sucesso no MySQL', [
        'id'        => $id,
        'nome'      => $nome,
        'categoria' => $categoria,
        'distrito'  => $distrito
    ], 201);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao criar instituição no MySQL: ' . $e->getMessage(), null, 500);
}
