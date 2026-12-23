<?php
/**
 * CRIAR OU ATUALIZAR SLIDE DO CARROSSEL PRINCIPAL
 * POST/PUT /api/v1/carrossel/salvar.php
 * Requer permissão configuracoes:editar ou configuracoes:criar.
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST', 'PUT']);
$user = authenticateRequest(true);
if (!hasPermission($user, 'configuracoes', 'editar') && !hasPermission($user, 'configuracoes', 'criar')) {
    sendJsonResponse(false, 'Sem permissão para gerir slides do carrossel.', null, 403);
}

$input = getJsonInput();
$id = isset($input['id']) && is_numeric($input['id']) ? (int)$input['id'] : 0;
$titulo = trim((string)($input['titulo'] ?? ''));
if ($titulo === '') {
    sendJsonResponse(false, 'O título do slide é obrigatório.', null, 422);
}

$etiqueta = isset($input['etiqueta']) ? mb_substr(trim((string)$input['etiqueta']), 0, 80) : null;
$subtitulo = isset($input['subtitulo']) ? mb_substr(trim((string)$input['subtitulo']), 0, 500) : null;
$foco = isset($input['foco_enquadramento']) ? mb_substr(trim((string)$input['foco_enquadramento']), 0, 40) : null;
$linkDestino = isset($input['link_destino']) ? trim((string)$input['link_destino']) : null;
$ordem = isset($input['ordem']) ? max(0, (int)$input['ordem']) : 0;
$ativo = array_key_exists('ativo', $input) ? (!empty($input['ativo']) ? 1 : 0) : 1;
$imagemDocId = isset($input['imagem_doc_id']) && is_numeric($input['imagem_doc_id']) ? (int)$input['imagem_doc_id'] : null;

if ($linkDestino !== null && $linkDestino !== '') {
    $safeLink = preg_match('#^(/|https?://)#i', $linkDestino) === 1;
    if (!$safeLink) {
        sendJsonResponse(false, 'link_destino deve iniciar com / ou http(s)://.', null, 422);
    }
    $linkDestino = mb_substr($linkDestino, 0, 255);
} else {
    $linkDestino = null;
}

try {
    $db = getDatabaseConnection();
    $agora = utcNow();

    if ($imagemDocId !== null) {
        $chkDoc = $db->prepare('SELECT id FROM documentos WHERE id = :did AND eliminado_em IS NULL LIMIT 1');
        $chkDoc->execute([':did' => $imagemDocId]);
        if (!$chkDoc->fetch()) {
            sendJsonResponse(false, 'Documento de imagem indicado não existe.', null, 422);
        }
    }

    $db->beginTransaction();

    if ($id > 0) {
        $chk = $db->prepare('SELECT id FROM carrossel_slides WHERE id = :id LIMIT 1');
        $chk->execute([':id' => $id]);
        if (!$chk->fetch()) {
            $db->rollBack();
            sendJsonResponse(false, 'Slide não encontrado.', null, 404);
        }
        $upd = $db->prepare(
            'UPDATE carrossel_slides
             SET etiqueta = :etiq, titulo = :titulo, subtitulo = :sub,
                 foco_enquadramento = :foco, imagem_doc_id = :doc_id,
                 link_destino = :link, ordem = :ordem, ativo = :ativo,
                 atualizado_por_id = :uid, atualizado_em = :at
             WHERE id = :id'
        );
        $upd->execute([
            ':etiq'   => $etiqueta,
            ':titulo' => mb_substr($titulo, 0, 200),
            ':sub'    => $subtitulo,
            ':foco'   => $foco,
            ':doc_id' => $imagemDocId,
            ':link'   => $linkDestino,
            ':ordem'  => $ordem,
            ':ativo'  => $ativo,
            ':uid'    => $user['id'],
            ':at'     => $agora,
            ':id'     => $id,
        ]);
        $slideId = $id;
        $acao = 'editar';
    } else {
        $ins = $db->prepare(
            'INSERT INTO carrossel_slides
                (etiqueta, titulo, subtitulo, foco_enquadramento, imagem_doc_id, link_destino, ordem, ativo, atualizado_por_id, atualizado_em)
             VALUES
                (:etiq, :titulo, :sub, :foco, :doc_id, :link, :ordem, :ativo, :uid, :at)'
        );
        $ins->execute([
            ':etiq'   => $etiqueta,
            ':titulo' => mb_substr($titulo, 0, 200),
            ':sub'    => $subtitulo,
            ':foco'   => $foco,
            ':doc_id' => $imagemDocId,
            ':link'   => $linkDestino,
            ':ordem'  => $ordem,
            ':ativo'  => $ativo,
            ':uid'    => $user['id'],
            ':at'     => $agora,
        ]);
        $slideId = (int)$db->lastInsertId();
        $acao = 'criar';
    }

    logAudit($db, $user['id'], $acao, 'configuracoes', 'carrossel_slide', $slideId, "Slide do carrossel guardado: {$titulo}");
    $db->commit();

    sendJsonResponse(true, 'Slide do carrossel guardado com sucesso.', ['id' => $slideId], $id > 0 ? 200 : 201);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao guardar slide do carrossel.');
}
