<?php
/**
 * CRIAR NOTÍCIA (PUBLICAÇÃO DIRETA EXIGE PERMISSÃO aprovar)
 * POST /api/v1/noticias/criar.php
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['POST']);
$user = authenticateRequest(true);
requirePermission($user, 'noticias', 'criar');

$input = getJsonInput();
$titulo = trim((string)($input['titulo'] ?? ''));
$resumo = trim((string)($input['resumo'] ?? ''));
$conteudo = trim((string)($input['conteudo'] ?? ''));
$categoria = trim((string)($input['categoria'] ?? 'Geral'));
$destaque = !empty($input['destaque']) ? 1 : 0;
$estado = trim((string)($input['estado'] ?? 'rascunho'));

if ($titulo === '' || $resumo === '' || $conteudo === '') {
    sendJsonResponse(false, 'Título, resumo e conteúdo são obrigatórios.', null, 400);
}
if (!in_array($estado, ['rascunho', 'em_revisao', 'publicado', 'arquivado'], true)) {
    $estado = 'rascunho';
}
if ($estado === 'publicado' && !hasPermission($user, 'noticias', 'aprovar')) {
    $estado = 'em_revisao';
}

try {
    $db = getDatabaseConnection();
    $slug = slugify($titulo) . '-' . substr(bin2hex(random_bytes(2)), 0, 4);
    $agora = utcNow();
    $dirOrigem = $user['direcao_id'] ?? (isset($input['direcao_origem_id']) ? (int)$input['direcao_origem_id'] : null);

    $db->beginTransaction();
    $stmt = $db->prepare(
        'INSERT INTO noticias
            (slug, titulo, resumo, conteudo, categoria, imagem_capa_doc_id, direcao_origem_id,
             autor_utilizador_id, autor_nome, destaque, estado, aprovado_por_id, data_publicacao, criado_em, atualizado_em)
         VALUES
            (:slug, :titulo, :resumo, :conteudo, :cat, :img, :dir,
             :autor_id, :autor_nome, :destaque, :estado, :aprov_id, :datapub, :criado, :atualizado)'
    );
    $stmt->execute([
        ':slug'       => $slug,
        ':titulo'     => substr($titulo, 0, 255),
        ':resumo'     => substr($resumo, 0, 500),
        ':conteudo'   => $conteudo,
        ':cat'        => substr($categoria, 0, 80),
        ':img'        => isset($input['imagem_capa_doc_id']) && $input['imagem_capa_doc_id'] !== '' ? (int)$input['imagem_capa_doc_id'] : null,
        ':dir'        => $dirOrigem,
        ':autor_id'   => $user['id'],
        ':autor_nome' => $user['nome_completo'],
        ':destaque'   => $destaque,
        ':estado'     => $estado,
        ':aprov_id'   => $estado === 'publicado' ? $user['id'] : null,
        ':datapub'    => $estado === 'publicado' ? $agora : null,
        ':criado'     => $agora,
        ':atualizado' => $agora,
    ]);
    $newId = (int)$db->lastInsertId();

    logAudit($db, $user['id'], 'NOTICIA_CRIADA', 'noticias', 'noticias', $newId, "Notícia criada: {$titulo} ({$estado}).");
    $db->commit();

    sendJsonResponse(true, 'Notícia criada com sucesso.', ['id' => $newId, 'slug' => $slug, 'estado' => $estado], 201);
} catch (Throwable $e) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    handleApiException($e, 'Erro ao criar notícia.');
}
