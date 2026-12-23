<?php
/**
 * CRIAR CADASTRAMENTO COMERCIAL (PÚBLICO OU AUTENTICADO)
 * POST /api/v1/cadastramentos/criar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(false);

$input = getJsonInput();
$nomeComercial = trim((string)($input['nome_comercial'] ?? $input['nomeFantasia'] ?? ''));
$razaoSocial = trim((string)($input['razao_social'] ?? $input['razaoSocial'] ?? ''));
$tipo = trim((string)($input['tipo_estabelecimento'] ?? $input['tipoEstabelecimento'] ?? 'loja'));
$ramo = trim((string)($input['ramo_atividade'] ?? $input['ramoAtividade'] ?? 'Comércio Geral'));
$nif = trim((string)($input['nif'] ?? ''));
$taxa = max(0, (float)($input['taxa_mensal_kz'] ?? 0));

if ($nomeComercial === '' || $ramo === '') {
    sendJsonResponse(false, 'Nome comercial e ramo de atividade são obrigatórios.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $agora = utcNow();

    $db->beginTransaction();
    $stmt = $db->prepare(
        "INSERT INTO cadastramentos_comerciais
            (razao_social, nome_comercial, tipo_estabelecimento, ramo_atividade,
             proprietario_nome, nif, telefone, email, distrito_id, bairro_id, endereco,
             alvara_status, taxa_mensal_kz, estado_validacao, observacoes, data_registo, criado_em, atualizado_em)
         VALUES
            (:razao, :nome, :tipo, :ramo,
             :prop, :nif, :tel, :email, :dist, :bairro, :end,
             'pendente', :taxa, 'recebido', :obs, :dreg, :criado, :atualizado)"
    );
    $stmt->execute([
        ':razao'      => $razaoSocial !== '' ? substr($razaoSocial, 0, 200) : null,
        ':nome'       => substr($nomeComercial, 0, 200),
        ':tipo'       => substr($tipo, 0, 80),
        ':ramo'       => substr($ramo, 0, 120),
        ':prop'       => trim((string)($input['proprietario_nome'] ?? '')) ?: null,
        ':nif'        => $nif !== '' ? substr($nif, 0, 40) : null,
        ':tel'        => trim((string)($input['telefone'] ?? '')) ?: null,
        ':email'      => trim((string)($input['email'] ?? '')) ?: null,
        ':dist'       => isset($input['distrito_id']) && $input['distrito_id'] !== '' ? (int)$input['distrito_id'] : null,
        ':bairro'     => isset($input['bairro_id']) && $input['bairro_id'] !== '' ? (int)$input['bairro_id'] : null,
        ':end'        => trim((string)($input['endereco'] ?? '')) ?: null,
        ':taxa'       => $taxa,
        ':obs'        => trim((string)($input['observacoes'] ?? '')) ?: null,
        ':dreg'       => gmdate('Y-m-d'),
        ':criado'     => $agora,
        ':atualizado' => $agora,
    ]);
    $newId = (int)$db->lastInsertId();

    logAudit($db, $user ? $user['id'] : null, 'CADASTRAMENTO_CRIADO', 'cadastramentos', 'cadastramentos_comerciais', $newId, "Cadastramento criado: {$nomeComercial}.");
    $db->commit();

    sendJsonResponse(true, 'Cadastramento comercial registado com sucesso.', ['id' => $newId, 'estado_validacao' => 'recebido'], 201);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao registar cadastramento comercial.');
}
