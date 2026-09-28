<?php
/**
 * LISTAR EVENTOS DO MYSQL
 * GET /api/v1/eventos/listar.php
 */

require_once __DIR__ . '/../db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

try {
    $db = getDatabaseConnection();

    // Auto-criação da tabela eventos caso não exista
    $db->exec("CREATE TABLE IF NOT EXISTS eventos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(255) NOT NULL,
        descricao TEXT DEFAULT NULL,
        categoria VARCHAR(100) DEFAULT 'Geral',
        data VARCHAR(100) DEFAULT NULL,
        local VARCHAR(255) DEFAULT NULL,
        imagem MEDIUMTEXT DEFAULT NULL,
        status ENUM('Publicado', 'Em Revisão', 'Rascunho') DEFAULT 'Publicado',
        criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

    $stmt = $db->query("SELECT id, titulo, descricao, categoria, data, local, imagem, status FROM eventos ORDER BY id DESC LIMIT 100");
    $eventos = $stmt->fetchAll();

    $formatted = array_map(function($e) {
        return [
            'id'        => String($e['id']),
            'titulo'    => $e['titulo'],
            'descricao' => $e['descricao'] ?? '',
            'categoria' => $e['categoria'] ?? 'Geral',
            'data'      => $e['data'] ?? '',
            'local'     => $e['local'] ?? 'Cacuaco',
            'imagem'    => $e['imagem'] ?? '',
            'status'    => $e['status'] ?? 'Publicado'
        ];
    }, $eventos);

    sendJsonResponse(true, 'Lista de eventos recuperada do MySQL', $formatted);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao carregar eventos do MySQL: ' . $e->getMessage(), null, 500);
}
