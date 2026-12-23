<?php
/**
 * LISTAR SLIDES DO CARROSSEL PRINCIPAL (HERO)
 * GET /api/v1/carrossel/listar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(false);
$verTodos = ($user !== null && hasPermission($user, 'configuracoes', 'visualizar'));

try {
    $db = getDatabaseConnection();
    $whereSql = $verTodos ? '' : 'WHERE cs.ativo = 1';

    $stmt = $db->prepare(
        "SELECT cs.id, cs.codigo_legado, cs.etiqueta, cs.titulo, cs.subtitulo,
                cs.foco_enquadramento, cs.imagem_doc_id, cs.link_destino,
                cs.ordem, cs.ativo, cs.atualizado_em,
                d.uuid_publico AS imagem_uuid, d.url_externa_legada AS imagem_url_legada
         FROM carrossel_slides cs
         LEFT JOIN documentos d ON d.id = cs.imagem_doc_id
         {$whereSql}
         ORDER BY cs.ordem ASC, cs.id ASC"
    );
    $stmt->execute();
    $rows = $stmt->fetchAll();

    foreach ($rows as &$r) {
        $r['id'] = (int)$r['id'];
        $r['ordem'] = (int)$r['ordem'];
        $r['ativo'] = (int)$r['ativo'] === 1;
        $r['imagem_url'] = !empty($r['imagem_uuid'])
            ? ('/api/v1/documentos/download.php?uuid=' . urlencode($r['imagem_uuid']))
            : ($r['imagem_url_legada'] ?? '');
    }
    unset($r);

    sendJsonResponse(true, 'Slides do carrossel carregados.', $rows, 200, ['total' => count($rows)]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar slides do carrossel.');
}
