<?php
/**
 * EDITAR UTILIZADOR NO MYSQL
 * POST/PUT /api/v1/auth/editar.php
 */

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../auth_middleware.php';

authenticateRequest();

if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'PUT'])) {
    sendJsonResponse(false, 'Método não permitido', null, 405);
}

$input = getJsonInput();
$id    = (int)($input['id'] ?? 0);
$nome  = trim($input['nome'] ?? '');
$email = strtolower(trim($input['email'] ?? ''));
$cargo = trim($input['cargo'] ?? '');
$nivel = trim($input['nivel'] ?? '');
$senha = trim($input['senha'] ?? '');
$status = trim($input['status'] ?? '');

if ($id <= 0 && empty($email)) {
    sendJsonResponse(false, 'ID ou E-mail é obrigatório para identificação do utilizador', null, 400);
}

try {
    $db = getDatabaseConnection();

    $updates = [];
    $params  = [];

    if (!empty($nome)) {
        $updates[] = "nome = :nome";
        $params[':nome'] = $nome;
    }
    if (!empty($cargo)) {
        $updates[] = "cargo = :cargo";
        $params[':cargo'] = $cargo;
    }
    if (!empty($nivel)) {
        $updates[] = "nivel_acesso = :nivel";
        $params[':nivel'] = $nivel;
    }
    if (!empty($senha)) {
        $updates[] = "senha_hash = :hash";
        $params[':hash'] = password_hash($senha, PASSWORD_DEFAULT);
    }
    if (!empty($status)) {
        $updates[] = "ativo = :ativo";
        $params[':ativo'] = ($status === 'Ativa' || $status === '1') ? 1 : 0;
    }

    if (empty($updates)) {
        sendJsonResponse(false, 'Nenhum campo fornecido para atualização', null, 400);
    }

    $sql = "UPDATE usuarios_admin SET " . implode(', ', $updates) . " ";
    if ($id > 0) {
        $sql .= "WHERE id = :id";
        $params[':id'] = $id;
    } else {
        $sql .= "WHERE LOWER(email) = :email";
        $params[':email'] = $email;
    }

    $stmt = $db->prepare($sql);
    $stmt->execute($params);

    sendJsonResponse(true, 'Utilizador atualizado com sucesso no MySQL');

} catch (Exception $e) {
    sendJsonResponse(false, 'Erro ao atualizar utilizador no MySQL: ' . $e->getMessage(), null, 500);
}
