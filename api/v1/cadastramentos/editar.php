<?php
/**
 * EDITAR / VALIDAR CADASTRAMENTO COMERCIAL
 * POST/PUT/PATCH /api/v1/cadastramentos/editar.php
 * Requer permissão cadastramentos:editar.
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PUT', 'PATCH']);
$user = authenticateRequest(true);
requirePermission($user, 'cadastramentos', 'editar');

$input = getJsonInput();
$id = isset($input['id']) ? (int)$input['id'] : (isset($_GET['id']) ? (int)$_GET['id'] : 0);
if ($id <= 0) {
    sendJsonResponse(false, 'ID do cadastramento inválido.', null, 400);
}

$allowedAlvara = ['valido', 'pendente', 'em_renovacao', 'suspenso', 'indeferido'];
$allowedValidacao = ['recebido', 'em_analise', 'aprovado', 'rejeitado', 'arquivado'];

try {
    $db = getDatabaseConnection();

    $stmtAtual = $db->prepare('SELECT * FROM cadastramentos_comerciais WHERE id = :id AND eliminado_em IS NULL LIMIT 1');
    $stmtAtual->execute([':id' => $id]);
    $atual = $stmtAtual->fetch();
    if (!$atual) {
        sendJsonResponse(false, 'Cadastramento comercial não encontrado.', null, 404);
    }

    $fields = [];
    $params = [':id' => $id];

    $textFields = [
        'razao_social' => 200,
        'nome_comercial' => 200,
        'tipo_estabelecimento' => 80,
        'ramo_atividade' => 120,
        'proprietario_nome' => 160,
        'nif' => 40,
        'telefone' => 40,
        'email' => 191,
        'endereco' => 255,
        'numero_alvara' => 60,
        'observacoes' => 4000,
    ];

    foreach ($textFields as $col => $maxLen) {
        if (array_key_exists($col, $input)) {
            $val = $input[$col] !== null ? trim((string)$input[$col]) : null;
            if ($col === 'nome_comercial' || $col === 'tipo_estabelecimento' || $col === 'ramo_atividade') {
                if ($val === null || $val === '') {
                    sendJsonResponse(false, "O campo {$col} não pode ficar vazio.", null, 422);
                }
            }
            if ($col === 'email' && $val !== null && $val !== '' && !filter_var($val, FILTER_VALIDATE_EMAIL)) {
                sendJsonResponse(false, 'Formato de e-mail inválido.', null, 422);
            }
            $placeholder = ':f_' . $col;
            $fields[] = "`{$col}` = {$placeholder}";
            $params[$placeholder] = ($val !== null && $val !== '') ? mb_substr($val, 0, $maxLen) : null;
        }
    }

    if (array_key_exists('distrito_id', $input)) {
        $distritoId = ($input['distrito_id'] !== null && $input['distrito_id'] !== '') ? (int)$input['distrito_id'] : null;
        if ($distritoId !== null) {
            $chkD = $db->prepare('SELECT id FROM distritos WHERE id = :did AND ativo = 1 LIMIT 1');
            $chkD->execute([':did' => $distritoId]);
            if (!$chkD->fetch()) {
                sendJsonResponse(false, 'Distrito indicado não existe ou está inativo.', null, 422);
            }
        }
        $fields[] = '`distrito_id` = :f_distrito_id';
        $params[':f_distrito_id'] = $distritoId;
    }

    if (array_key_exists('bairro_id', $input)) {
        $bairroId = ($input['bairro_id'] !== null && $input['bairro_id'] !== '') ? (int)$input['bairro_id'] : null;
        if ($bairroId !== null) {
            $chkB = $db->prepare('SELECT id, distrito_id FROM bairros WHERE id = :bid AND ativo = 1 LIMIT 1');
            $chkB->execute([':bid' => $bairroId]);
            $bairroRow = $chkB->fetch();
            if (!$bairroRow) {
                sendJsonResponse(false, 'Bairro indicado não existe ou está inativo.', null, 422);
            }
            $effDistrito = array_key_exists(':f_distrito_id', $params) ? $params[':f_distrito_id'] : ($atual['distrito_id'] !== null ? (int)$atual['distrito_id'] : null);
            if ($effDistrito !== null && (int)$bairroRow['distrito_id'] !== $effDistrito) {
                sendJsonResponse(false, 'O bairro indicado não pertence ao distrito selecionado.', null, 422);
            }
        }
        $fields[] = '`bairro_id` = :f_bairro_id';
        $params[':f_bairro_id'] = $bairroId;
    }

    if (array_key_exists('taxa_mensal_kz', $input)) {
        if (!is_numeric($input['taxa_mensal_kz'])) {
            sendJsonResponse(false, 'O valor de taxa_mensal_kz deve ser numérico.', null, 422);
        }
        $taxa = round((float)$input['taxa_mensal_kz'], 2);
        if ($taxa < 0) {
            sendJsonResponse(false, 'O valor de taxa_mensal_kz não pode ser negativo.', null, 422);
        }
        $fields[] = '`taxa_mensal_kz` = :f_taxa';
        $params[':f_taxa'] = number_format($taxa, 2, '.', '');
    }

    if (array_key_exists('alvara_status', $input)) {
        $alvara = strtolower(trim((string)$input['alvara_status']));
        if (!in_array($alvara, $allowedAlvara, true)) {
            sendJsonResponse(false, 'Estado de alvará inválido.', null, 422);
        }
        $fields[] = '`alvara_status` = :f_alvara';
        $params[':f_alvara'] = $alvara;
    }

    $validacaoAlterada = false;
    if (array_key_exists('estado_validacao', $input)) {
        $estadoVal = strtolower(trim((string)$input['estado_validacao']));
        if (!in_array($estadoVal, $allowedValidacao, true)) {
            sendJsonResponse(false, 'Estado de validação inválido.', null, 422);
        }
        $fields[] = '`estado_validacao` = :f_validacao';
        $params[':f_validacao'] = $estadoVal;
        $validacaoAlterada = ($estadoVal !== $atual['estado_validacao']);
        if (in_array($estadoVal, ['aprovado', 'rejeitado'], true)) {
            $fields[] = '`validado_por_id` = :f_validado_por';
            $params[':f_validado_por'] = $user['id'];
        }
    }

    if (array_key_exists('data_registo', $input)) {
        $dataReg = $input['data_registo'] !== null ? trim((string)$input['data_registo']) : null;
        if ($dataReg !== null && $dataReg !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataReg)) {
            sendJsonResponse(false, 'Formato de data_registo inválido (use YYYY-MM-DD).', null, 422);
        }
        $fields[] = '`data_registo` = :f_data_registo';
        $params[':f_data_registo'] = ($dataReg !== null && $dataReg !== '') ? $dataReg : null;
    }

    if (empty($fields)) {
        sendJsonResponse(false, 'Nenhum campo válido fornecido para atualização.', null, 400);
    }

    $fields[] = '`atualizado_em` = :f_atualizado';
    $params[':f_atualizado'] = utcNow();

    $db->beginTransaction();
    $sql = 'UPDATE cadastramentos_comerciais SET ' . implode(', ', $fields) . ' WHERE id = :id AND eliminado_em IS NULL';
    $stmtUpd = $db->prepare($sql);
    $stmtUpd->execute($params);

    $stmtNovo = $db->prepare('SELECT * FROM cadastramentos_comerciais WHERE id = :id LIMIT 1');
    $stmtNovo->execute([':id' => $id]);
    $novo = $stmtNovo->fetch();

    logAudit(
        $db,
        $user['id'],
        $validacaoAlterada ? 'validar' : 'editar',
        'cadastramentos',
        'cadastramento_comercial',
        $id,
        'Cadastramento comercial atualizado: ' . ($novo['nome_comercial'] ?? ('#' . $id)),
        [
            'alvara_status' => $atual['alvara_status'],
            'estado_validacao' => $atual['estado_validacao'],
            'taxa_mensal_kz' => $atual['taxa_mensal_kz'],
        ],
        [
            'alvara_status' => $novo['alvara_status'] ?? null,
            'estado_validacao' => $novo['estado_validacao'] ?? null,
            'taxa_mensal_kz' => $novo['taxa_mensal_kz'] ?? null,
        ]
    );

    $db->commit();

    sendJsonResponse(true, 'Cadastramento comercial atualizado com sucesso.', $novo, 200);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao atualizar cadastramento comercial.');
}
