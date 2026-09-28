<?php
/**
 * ENDPOINT DE LISTAGEM DE CADASTRAMENTOS COMERCIAIS
 * GET /backend/api/cadastramento/listar.php
 */

require_once __DIR__ . '/../config.php';

try {
    $db = getDatabaseConnection();
    $stmt = $db->query("SELECT * FROM cadastramentos_comerciais ORDER BY id DESC LIMIT 100");
    $lista = $stmt->fetchAll();

    sendJsonResponse('success', 'Lista de cadastramentos comerciais recuperada', $lista);
} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao listar cadastramentos: ' . $e->getMessage(), null, 500);
}
