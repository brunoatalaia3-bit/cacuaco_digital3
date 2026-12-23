<?php
/**
 * DOWNLOAD SEGURO DE DOCUMENTOS (CONTROLO DE ACESSO + PATH CONFINEMENT)
 * GET /api/v1/documentos/download.php?uuid=<uuid>
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$uuid = trim((string)($_GET['uuid'] ?? ''));
if ($uuid === '' || !preg_match('/^[a-f0-9-]{36}$/i', $uuid)) {
    sendJsonResponse(false, 'Identificador de documento inválido.', null, 400);
}

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare("SELECT * FROM documentos WHERE uuid_publico = :uuid AND estado = 'ativo' AND eliminado_em IS NULL LIMIT 1");
    $stmt->execute([':uuid' => $uuid]);
    $doc = $stmt->fetch();
    if (!$doc) {
        sendJsonResponse(false, 'Documento não encontrado.', null, 404);
    }

    if ($doc['visibilidade'] !== 'publico') {
        $user = authenticateRequest(true);
        requirePermission($user, 'documentos', 'visualizar');
    }

    if ($doc['armazenamento'] === 'externo_legado') {
        sendJsonResponse(false, 'Documento armazenado em referência externa legada.', ['url' => $doc['url_externa_legada']], 409);
    }

    $baseRoot = realpath($doc['armazenamento'] === 'publico' ? UPLOAD_PUBLIC_DIR : UPLOAD_PRIVATE_DIR);
    if ($baseRoot === false) {
        sendJsonResponse(false, 'Armazenamento indisponível.', null, 500);
    }

    $fullPath = realpath($baseRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, (string)$doc['caminho_relativo']));
    if ($fullPath === false || strpos($fullPath, $baseRoot . DIRECTORY_SEPARATOR) !== 0 || !is_file($fullPath)) {
        sendJsonResponse(false, 'Ficheiro físico não encontrado.', null, 404);
    }

    $safeName = preg_replace('/[^a-zA-Z0-9._-]/', '_', (string)$doc['nome_original']) ?: ('documento.' . $doc['extensao']);
    header('Content-Type: ' . $doc['mime_type']);
    header('Content-Length: ' . filesize($fullPath));
    header('Content-Disposition: attachment; filename="' . $safeName . '"');
    header('X-Content-Type-Options: nosniff');
    readfile($fullPath);
    exit;
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao descarregar documento.');
}
