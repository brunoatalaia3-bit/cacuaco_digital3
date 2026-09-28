<?php
/**
 * LISTAR UTILIZADORES DO MYSQL
 * GET /api/v1/auth/listar.php
 */

require_once __DIR__ . '/../db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

try {
    $db = getDatabaseConnection();
    $stmt = $db->query("SELECT id, nome, email, cargo, nivel_acesso AS nivel, ativo, criado_em, ultimo_login FROM usuarios_admin ORDER BY id ASC");
    $users = $stmt->fetchAll();

    $formatted = array_map(function($u) {
        return [
            'id'           => (int)$u['id'],
            'nome'         => $u['nome'],
            'email'        => $u['email'],
            'cargo'        => $u['cargo'],
            'nivel'        => $u['nivel'],
            'status'       => ((int)$u['ativo'] === 1) ? 'Ativa' : 'Desativada',
            'ultimoAcesso' => $u['ultimo_login'] ? $u['ultimo_login'] : 'Ainda não acedeu'
        ];
    }, $users);

    sendJsonResponse(true, 'Lista de utilizadores recuperada do MySQL', $formatted);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao carregar utilizadores do MySQL: ' . $e->getMessage(), null, 500);
}
