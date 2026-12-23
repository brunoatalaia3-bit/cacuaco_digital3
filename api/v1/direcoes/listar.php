<?php
/**
 * CATÁLOGOS INSTITUCIONAIS E TERRITORIAIS
 * GET /api/v1/direcoes/listar.php
 * Devolve direções municipais, categorias de instituição, distritos e bairros ativos.
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);

try {
    $db = getDatabaseConnection();

    $direcoes = $db->query(
        'SELECT id, codigo, slug, nome, descricao, ordem
         FROM direcoes WHERE ativo = 1 ORDER BY ordem ASC, nome ASC'
    )->fetchAll();

    $categorias = $db->query(
        'SELECT id, codigo, nome, direcao_padrao_id, ordem
         FROM categorias_instituicao WHERE ativo = 1 ORDER BY ordem ASC, nome ASC'
    )->fetchAll();

    $distritos = $db->query(
        'SELECT id, codigo, nome FROM distritos WHERE ativo = 1 ORDER BY nome ASC'
    )->fetchAll();

    $bairros = $db->query(
        'SELECT id, distrito_id, codigo, nome FROM bairros WHERE ativo = 1 ORDER BY nome ASC'
    )->fetchAll();

    sendJsonResponse(true, 'Catálogos institucionais carregados.', [
        'direcoes'   => $direcoes,
        'categorias' => $categorias,
        'distritos'  => $distritos,
        'bairros'    => $bairros,
    ], 200);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar catálogos institucionais.');
}
