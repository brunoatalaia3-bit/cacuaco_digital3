<?php
/**
 * ENDPOINT DE CADASTRAMENTO COMERCIAL
 * POST /backend/api/cadastramento/salvar.php
 */

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse('error', 'Método não permitido', null, 405);
}

$input = getJsonInput();

$razaoSocial   = trim($input['razao_social'] ?? $input['razaoSocial'] ?? '');
$nomeComercial = trim($input['nome_comercial'] ?? $input['nomeComercial'] ?? '');
$nif           = trim($input['nif'] ?? '');
$ramoAtividade = trim($input['ramo_atividade'] ?? $input['ramoAtividade'] ?? '');
$distrito      = trim($input['distrito'] ?? '');
$bairro        = trim($input['bairro'] ?? '');
$endereco      = trim($input['endereco'] ?? '');
$telefone      = trim($input['telefone'] ?? '');
$email         = trim($input['email'] ?? '');

if (empty($razaoSocial) || empty($nif) || empty($telefone)) {
    sendJsonResponse('error', 'Razão Social, NIF e Telefone são campos obrigatórios', null, 400);
}

try {
    $db = getDatabaseConnection();
    $sql = "INSERT INTO cadastramentos_comerciais 
            (razao_social, nome_comercial, nif, ramo_atividade, distrito, bairro, endereco, telefone, email, estado)
            VALUES 
            (:razao, :nome, :nif, :ramo, :dist, :bairro, :end, :tel, :email, 'Pendente')";

    $stmt = $db->prepare($sql);
    $stmt->execute([
        ':razao'  => $razaoSocial,
        ':nome'   => $nomeComercial ?: $razaoSocial,
        ':nif'    => $nif,
        ':ramo'   => $ramoAtividade,
        ':dist'   => $distrito,
        ':bairro' => $bairro,
        ':end'    => $endereco,
        ':tel'    => $telefone,
        ':email'  => $email
    ]);

    sendJsonResponse('success', 'Cadastramento comercial submetido com sucesso', ['id' => $db->lastInsertId()], 201);
} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao salvar cadastramento comercial: ' . $e->getMessage(), null, 500);
}
