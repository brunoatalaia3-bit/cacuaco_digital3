<?php
/**
 * CRIAR UTILIZADOR NO MYSQL
 * POST /api/v1/auth/criar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$nome  = trim($input['nome'] ?? '');
$email = strtolower(trim($input['email'] ?? ''));
$senha = trim($input['senha'] ?? 'admin123');
$cargo = trim($input['cargo'] ?? 'Técnico Administrativo');
$nivel = trim($input['nivel'] ?? 'atendimento');

if (empty($nome) || empty($email)) {
    sendJsonResponse(false, 'O nome e o e-mail são obrigatórios', null, 400);
}

try {
    $db = getDatabaseConnection();

    // Verifica duplicação de e-mail
    $check = $db->prepare("SELECT id FROM usuarios_admin WHERE LOWER(email) = :email");
    $check->execute([':email' => $email]);
    if ($check->fetch()) {
        sendJsonResponse(false, 'Já existe uma conta registada com este e-mail', null, 400);
    }

    $hash = password_hash($senha, PASSWORD_DEFAULT);

    $stmt = $db->prepare("INSERT INTO usuarios_admin (nome, email, senha_hash, cargo, nivel_acesso, ativo) VALUES (:nome, :email, :hash, :cargo, :nivel, 1)");
    $stmt->execute([
        ':nome'  => $nome,
        ':email' => $email,
        ':hash'  => $hash,
        ':cargo' => $cargo,
        ':nivel' => $nivel
    ]);

    $newId = $db->lastInsertId();

    sendJsonResponse(true, 'Utilizador criado com sucesso no MySQL', [
        'id'     => (int)$newId,
        'nome'   => $nome,
        'email'  => $email,
        'cargo'  => $cargo,
        'nivel'  => $nivel,
        'status' => 'Ativa'
    ], 201);

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao criar utilizador no MySQL: ' . $e->getMessage(), null, 500);
}
