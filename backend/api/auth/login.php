<?php
/**
 * ENDPOINT DE AUTENTICAÇÃO ADMINISTRATIVA (PHP + MySQL)
 * POST /api/auth/login.php
 * Autenticação por Token (Sem sessões PHP para compatibilidade com React SPA)
 */

require_once __DIR__ . '/../config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse('error', 'Método não permitido. Utilize POST.', null, 405);
}

$input = getJsonInput();
$email = trim($input['email'] ?? '');
$senha = trim($input['senha'] ?? '');

if (empty($email) || empty($senha)) {
    sendJsonResponse('error', 'Preencha o e-mail e a senha de acesso', null, 400);
}

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare("SELECT * FROM usuarios_admin WHERE email = :email AND ativo = 1 LIMIT 1");
    $stmt->execute([':email' => $email]);
    $user = $stmt->fetch();

    if ($user && password_verify($senha, $user['senha_hash'])) {
        // Atualiza timestamp do último login no banco
        $updateStmt = $db->prepare("UPDATE usuarios_admin SET ultimo_login = NOW() WHERE id = :id");
        $updateStmt->execute([':id' => $user['id']]);

        // Remove o hash de senha da resposta por segurança
        unset($user['senha_hash']);

        // Gera token criptográfico seguro de autenticação para o frontend React
        $token = bin2hex(random_bytes(32));
        $user['token'] = $token;

        sendJsonResponse('success', 'Autenticação realizada com sucesso', [
            'token' => $token,
            'user'  => $user
        ]);
    } else {
        sendJsonResponse('error', 'Credenciais inválidas. Verifique o e-mail e a senha.', null, 401);
    }
} catch (Exception $e) {
    sendJsonResponse('error', 'Erro interno no servidor: ' . $e->getMessage(), null, 500);
}
