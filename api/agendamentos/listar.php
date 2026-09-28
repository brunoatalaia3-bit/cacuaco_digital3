<?php
/**
 * ENDPOINT DE LISTAGEM DE AGENDAMENTOS (ADMIN)
 * GET /backend/api/agendamentos/listar.php
 */

require_once __DIR__ . '/../config.php';

try {
    $db = getDatabaseConnection();
    $stmt = $db->query("SELECT * FROM agendamentos ORDER BY data_agendamento ASC, id DESC LIMIT 100");
    $lista = $stmt->fetchAll();

    sendJsonResponse('success', 'Lista de agendamentos recuperada', $lista);
} catch (Exception $e) {
    sendJsonResponse('error', 'Erro ao listar agendamentos: ' . $e->getMessage(), null, 500);
}
