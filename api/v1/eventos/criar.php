<?php
/**
 * CRIAR EVENTO MUNICIPAL
 * POST /api/v1/eventos/criar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(true);
requirePermission($user, 'eventos', 'criar');

$input = getJsonInput();
$titulo = trim((string)($input['titulo'] ?? ''));
$descricao = trim((string)($input['descricao'] ?? ''));
$categoria = trim((string)($input['categoria'] ?? 'Institucional'));
$dataEvento = trim((string)($input['data_evento'] ?? $input['data'] ?? ''));
$horaEvento = trim((string)($input['hora_evento'] ?? $input['hora'] ?? ''));
$localEvento = trim((string)($input['local_evento'] ?? $input['local'] ?? ''));
$estado = trim((string)($input['estado'] ?? 'em_revisao'));

if ($titulo === '' || $descricao === '' || $dataEvento === '' || $localEvento === '') {
    sendJsonResponse(false, 'Título, descrição, data_evento e local_evento são obrigatórios.', null, 400);
}
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dataEvento)) {
    sendJsonResponse(false, 'Formato inválido para data_evento (use AAAA-MM-DD).', null, 400);
}
if (!in_array($estado, ['rascunho', 'em_revisao', 'publicado', 'cancelado', 'arquivado'], true)) {
    $estado = 'em_revisao';
}
if ($estado === 'publicado' && !hasPermission($user, 'eventos', 'aprovar')) {
    $estado = 'em_revisao';
}

try {
    $db = getDatabaseConnection();
    $agora = utcNow();
    $db->beginTransaction();

    $stmt = $db->prepare(
        'INSERT INTO eventos
            (titulo, descricao, categoria, data_evento, hora_evento, local_evento,
             imagem_doc_id, direcao_origem_id, submetido_por_id, aprovado_por_id, estado, criado_em, atualizado_em)
         VALUES
            (:titulo, :desc, :cat, :data, :hora, :local,
             :img, :dir, :subm, :aprov, :estado, :criado, :atualizado)'
    );
    $stmt->execute([
        ':titulo'     => substr($titulo, 0, 255),
        ':desc'       => $descricao,
        ':cat'        => substr($categoria, 0, 80),
        ':data'       => $dataEvento,
        ':hora'       => $horaEvento !== '' ? $horaEvento : null,
        ':local'      => substr($localEvento, 0, 255),
        ':img'        => isset($input['imagem_doc_id']) && $input['imagem_doc_id'] !== '' ? (int)$input['imagem_doc_id'] : null,
        ':dir'        => $user['direcao_id'] ?? (isset($input['direcao_origem_id']) ? (int)$input['direcao_origem_id'] : null),
        ':subm'       => $user['id'],
        ':aprov'      => $estado === 'publicado' ? $user['id'] : null,
        ':estado'     => $estado,
        ':criado'     => $agora,
        ':atualizado' => $agora,
    ]);
    $newId = (int)$db->lastInsertId();
    logAudit($db, $user['id'], 'EVENTO_CRIADO', 'eventos', 'eventos', $newId, "Evento criado: {$titulo} ({$estado}).");
    $db->commit();

    sendJsonResponse(true, 'Evento criado com sucesso.', ['id' => $newId, 'estado' => $estado], 201);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao criar evento.');
}
