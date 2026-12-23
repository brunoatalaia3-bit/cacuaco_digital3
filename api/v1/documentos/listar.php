<?php
/**
 * LISTAR METADADOS DE DOCUMENTOS E ANEXOS
 * GET /api/v1/documentos/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(true);
requirePermission($user, 'documentos', 'visualizar');

$categoria = trim((string)($_GET['categoria_doc'] ?? ''));
$visibilidade = trim((string)($_GET['visibilidade'] ?? ''));
$entidadeTipo = trim((string)($_GET['entidade_tipo'] ?? ''));
$entidadeId = isset($_GET['entidade_id']) && $_GET['entidade_id'] !== '' ? (int)$_GET['entidade_id'] : null;

try {
    $db = getDatabaseConnection();
    $pag = getPaginationParams(30, 100);

    $where = ["d.eliminado_em IS NULL", "d.estado = 'ativo'"];
    $params = [];
    $joinVinculos = '';

    if ($categoria !== '') {
        $where[] = 'd.categoria_doc = :cat';
        $params[':cat'] = mb_substr($categoria, 0, 60);
    }
    if ($visibilidade !== '' && in_array($visibilidade, ['publico', 'interno', 'restrito'], true)) {
        $where[] = 'd.visibilidade = :vis';
        $params[':vis'] = $visibilidade;
    }
    if (!isMunicipalWideUser($user)) {
        $where[] = "(d.visibilidade IN ('publico','interno') OR d.enviado_por_id = :owner_id)";
        $params[':owner_id'] = $user['id'];
    }
    if ($entidadeTipo !== '' && $entidadeId !== null && $entidadeId > 0) {
        $joinVinculos = 'JOIN documento_vinculos dv ON dv.documento_id = d.id';
        $where[] = 'dv.entidade_tipo = :etipo AND dv.entidade_id = :eid';
        $params[':etipo'] = mb_substr($entidadeTipo, 0, 60);
        $params[':eid'] = $entidadeId;
    }

    $whereSql = implode(' AND ', $where);
    $countStmt = $db->prepare("SELECT COUNT(DISTINCT d.id) FROM documentos d {$joinVinculos} WHERE {$whereSql}");
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    $stmt = $db->prepare(
        "SELECT DISTINCT d.id, d.uuid_publico, d.nome_original, d.extensao, d.mime_type,
                d.tamanho_bytes, d.checksum_sha256, d.categoria_doc, d.visibilidade,
                d.armazenamento, d.url_externa_legada, d.versao, d.enviado_por_id, d.criado_em
         FROM documentos d
         {$joinVinculos}
         WHERE {$whereSql}
         ORDER BY d.id DESC
         LIMIT :lim OFFSET :off"
    );
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v, is_int($v) ? PDO::PARAM_INT : PDO::PARAM_STR);
    }
    $stmt->bindValue(':lim', $pag['limit'], PDO::PARAM_INT);
    $stmt->bindValue(':off', $pag['offset'], PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll();

    foreach ($rows as &$r) {
        $r['id'] = (int)$r['id'];
        $r['tamanho_bytes'] = (int)$r['tamanho_bytes'];
        $r['download_url'] = '/api/v1/documentos/download.php?uuid=' . urlencode($r['uuid_publico']);
    }
    unset($r);

    sendJsonResponse(true, 'Documentos carregados.', $rows, 200, [
        'page' => $pag['page'],
        'limit' => $pag['limit'],
        'total' => $total,
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar documentos.');
}
