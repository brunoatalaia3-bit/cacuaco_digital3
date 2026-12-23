<?php
/**
 * SALVAR (CRIAR/ATUALIZAR) CONFIGURAÇÃO DO SISTEMA
 * POST/PUT /api/v1/configuracoes/salvar.php
 * Requer permissão configuracoes:administrar.
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PUT']);
$user = authenticateRequest(true);
requirePermission($user, 'configuracoes', 'administrar');

$input = getJsonInput();
$grupo = trim((string)($input['grupo'] ?? ''));
$chave = trim((string)($input['chave'] ?? ''));
$valorRaw = array_key_exists('valor', $input) ? $input['valor'] : null;
$tipoValor = strtolower(trim((string)($input['tipo_valor'] ?? 'texto')));
$publica = !empty($input['publica']) ? 1 : 0;

if ($grupo === '' || !preg_match('/^[a-z0-9_.-]{1,60}$/i', $grupo)) {
    sendJsonResponse(false, 'Grupo inválido (use letras, números, _, . ou -, máx. 60 caracteres).', null, 422);
}
if ($chave === '' || !preg_match('/^[a-z0-9_.-]{1,80}$/i', $chave)) {
    sendJsonResponse(false, 'Chave inválida (use letras, números, _, . ou -, máx. 80 caracteres).', null, 422);
}

$allowedTypes = ['texto', 'texto_longo', 'numero', 'booleano', 'url', 'email'];
if (!in_array($tipoValor, $allowedTypes, true)) {
    sendJsonResponse(false, 'tipo_valor inválido.', null, 422);
}

$valor = null;
if ($valorRaw !== null) {
    if (is_bool($valorRaw)) {
        $valor = $valorRaw ? '1' : '0';
    } else {
        $valor = trim((string)$valorRaw);
    }

    if ($valor !== '') {
        if ($tipoValor === 'numero' && !is_numeric($valor)) {
            sendJsonResponse(false, 'O valor deve ser numérico para tipo_valor = numero.', null, 422);
        }
        if ($tipoValor === 'booleano' && !in_array(strtolower($valor), ['0', '1', 'true', 'false', 'sim', 'nao', 'não'], true)) {
            sendJsonResponse(false, 'O valor deve ser booleano (0/1 ou true/false).', null, 422);
        }
        if ($tipoValor === 'email' && !filter_var($valor, FILTER_VALIDATE_EMAIL)) {
            sendJsonResponse(false, 'O valor deve ser um e-mail válido.', null, 422);
        }
        if ($tipoValor === 'url') {
            $isValidUrl = filter_var($valor, FILTER_VALIDATE_URL) !== false
                && preg_match('/^https?:\/\//i', $valor);
            if (!$isValidUrl) {
                sendJsonResponse(false, 'O valor deve ser um URL http:// ou https:// válido.', null, 422);
            }
        }
    }
}

try {
    $db = getDatabaseConnection();
    $agora = utcNow();

    $stmtExist = $db->prepare(
        'SELECT * FROM configuracoes_sistema WHERE grupo = :grupo AND chave = :chave LIMIT 1'
    );
    $stmtExist->execute([':grupo' => $grupo, ':chave' => $chave]);
    $anterior = $stmtExist->fetch() ?: null;

    $db->beginTransaction();

    if ($anterior) {
        $stmtUpd = $db->prepare(
            'UPDATE configuracoes_sistema
             SET valor = :val, tipo_valor = :tipo, publica = :pub, atualizado_por_id = :uid, atualizado_em = :at
             WHERE id = :id'
        );
        $stmtUpd->execute([
            ':val' => $valor,
            ':tipo' => $tipoValor,
            ':pub' => $publica,
            ':uid' => $user['id'],
            ':at' => $agora,
            ':id' => (int)$anterior['id'],
        ]);
        $cfgId = (int)$anterior['id'];
        $acao = 'atualizar';
    } else {
        $stmtIns = $db->prepare(
            'INSERT INTO configuracoes_sistema (grupo, chave, valor, tipo_valor, publica, atualizado_por_id, atualizado_em)
             VALUES (:grupo, :chave, :val, :tipo, :pub, :uid, :at)'
        );
        $stmtIns->execute([
            ':grupo' => $grupo,
            ':chave' => $chave,
            ':val' => $valor,
            ':tipo' => $tipoValor,
            ':pub' => $publica,
            ':uid' => $user['id'],
            ':at' => $agora,
        ]);
        $cfgId = (int)$db->lastInsertId();
        $acao = 'criar';
    }

    logAudit(
        $db,
        $user['id'],
        $acao,
        'configuracoes',
        'configuracao_sistema',
        $cfgId,
        "Configuração {$grupo}.{$chave} guardada.",
        $anterior ? ['valor' => $anterior['valor'], 'tipo_valor' => $anterior['tipo_valor'], 'publica' => (int)$anterior['publica']] : null,
        ['valor' => $valor, 'tipo_valor' => $tipoValor, 'publica' => $publica]
    );

    $db->commit();

    sendJsonResponse(true, 'Configuração guardada com sucesso.', [
        'id' => $cfgId,
        'grupo' => $grupo,
        'chave' => $chave,
        'valor' => $valor,
        'tipo_valor' => $tipoValor,
        'publica' => $publica === 1,
        'atualizado_em' => $agora,
    ], $anterior ? 200 : 201);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao guardar configuração do sistema.');
}
