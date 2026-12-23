<?php
/**
 * LISTAR CONFIGURAÇÕES DO SISTEMA
 * GET /api/v1/configuracoes/listar.php
 * Sem autenticação: devolve apenas registos com publica = 1.
 * Autenticado com permissão configuracoes:visualizar: devolve todas as configurações.
 */

require_once __DIR__ . '/../auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(false);

$verTodas = ($user !== null && hasPermission($user, 'configuracoes', 'visualizar'));
$grupo = trim((string)($_GET['grupo'] ?? ''));

try {
    $db = getDatabaseConnection();
    $where = [];
    $params = [];

    if (!$verTodas) {
        $where[] = 'c.publica = 1';
    }
    if ($grupo !== '') {
        $where[] = 'c.grupo = :grupo';
        $params[':grupo'] = mb_substr($grupo, 0, 60);
    }

    $whereSql = !empty($where) ? 'WHERE ' . implode(' AND ', $where) : '';

    $stmt = $db->prepare(
        "SELECT c.id, c.grupo, c.chave, c.valor, c.tipo_valor, c.publica, c.atualizado_em
         FROM configuracoes_sistema c
         {$whereSql}
         ORDER BY c.grupo ASC, c.chave ASC"
    );
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    foreach ($rows as &$row) {
        $row['id'] = (int)$row['id'];
        $row['publica'] = (int)$row['publica'] === 1;
    }
    unset($row);

    sendJsonResponse(true, 'Configurações carregadas com sucesso.', $rows, 200, [
        'total' => count($rows),
        'escopo' => $verTodas ? 'completo' : 'publico',
    ]);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao listar configurações do sistema.');
}
