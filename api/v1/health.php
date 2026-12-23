<?php
/**
 * VERIFICAÇÃO DE SAÚDE DA API E DA LIGAÇÃO MYSQL
 * GET /api/v1/health.php
 */

require_once __DIR__ . '/db.php';

requireHttpMethod(['GET']);

try {
    $db = getDatabaseConnection();
    $stmt = $db->query('SELECT 1 AS ok');
    $ok = (int)$stmt->fetchColumn() === 1;

    sendJsonResponse($ok, $ok ? 'API e base de dados operacionais.' : 'Base de dados indisponível.', [
        'status' => $ok ? 'ok' : 'degraded',
        'schema' => 'v2',
    ], $ok ? 200 : 503);
} catch (Throwable $e) {
    error_log('[API v1 health] ' . $e->getMessage());
    sendJsonResponse(false, 'Ligação à base de dados indisponível.', ['status' => 'degraded'], 503);
}
