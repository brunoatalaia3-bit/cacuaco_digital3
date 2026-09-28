<?php
/**
 * MIDDLEWARE DE VALIDAÇÃO DE BEARER TOKEN
 * Compatível com InfinityFree sem usar getallheaders()
 */

require_once __DIR__ . '/db.php';

function authenticateRequest() {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

    if (empty($authHeader) && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }

    if (empty($authHeader)) {
        sendJsonResponse(false, 'Token de autorização não fornecido (Authorization: Bearer <token>)', null, 401);
    }

    if (!preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
        sendJsonResponse(false, 'Formato do cabeçalho de autorização inválido', null, 401);
    }

    $token = trim($matches[1]);
    if (empty($token)) {
        sendJsonResponse(false, 'Token Bearer vazio ou inválido', null, 401);
    }

    return $token;
}
