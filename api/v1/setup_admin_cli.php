<?php
/**
 * CRIAÇÃO SEGURA DO PRIMEIRO ADMINISTRADOR GERAL (APENAS CLI)
 * Uso: php api/v1/setup_admin_cli.php
 */

if (php_sapi_name() !== 'cli') {
    http_response_code(403);
    exit('Este script só pode ser executado via linha de comando (CLI).');
}

require_once __DIR__ . '/db.php';

try {
    $db = getDatabaseConnection();

    $countStmt = $db->query(
        "SELECT COUNT(*) FROM utilizadores u
         JOIN perfis_acesso p ON p.id = u.perfil_id
         WHERE p.codigo = 'admin_geral' AND u.eliminado_em IS NULL"
    );
    if ((int)$countStmt->fetchColumn() > 0) {
        fwrite(STDOUT, "Já existe pelo menos um utilizador admin_geral. Operação cancelada.\n");
        exit(0);
    }

    fwrite(STDOUT, "Nome completo: ");
    $nome = trim((string)fgets(STDIN));
    fwrite(STDOUT, "E-mail oficial: ");
    $email = strtolower(trim((string)fgets(STDIN)));
    fwrite(STDOUT, "Palavra-passe (mín. 10 caracteres): ");
    $senha = trim((string)fgets(STDIN));

    if ($nome === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($senha) < 10) {
        fwrite(STDERR, "Dados inválidos. Forneça nome, e-mail válido e palavra-passe com pelo menos 10 caracteres.\n");
        exit(1);
    }

    $perfilStmt = $db->prepare("SELECT id FROM perfis_acesso WHERE codigo = 'admin_geral' LIMIT 1");
    $perfilStmt->execute();
    $perfilId = (int)$perfilStmt->fetchColumn();
    if ($perfilId <= 0) {
        fwrite(STDERR, "Perfil admin_geral não encontrado. Execute 08_dados_iniciais_indispensaveis.sql primeiro.\n");
        exit(1);
    }

    $hash = password_hash($senha, PASSWORD_DEFAULT);
    $insert = $db->prepare(
        "INSERT INTO utilizadores
            (perfil_id, ambito, nome_completo, email, cargo, senha_hash, must_change_password, estado, criado_em, atualizado_em)
         VALUES
            (:pid, 'municipio', :nome, :email, 'Administrador Geral do Sistema', :hash, 0, 'ativo', :criado, :atualizado)"
    );
    $agora = utcNow();
    $insert->execute([
        ':pid'        => $perfilId,
        ':nome'       => $nome,
        ':email'      => $email,
        ':hash'       => $hash,
        ':criado'     => $agora,
        ':atualizado' => $agora,
    ]);

    $newId = (int)$db->lastInsertId();
    logAudit($db, $newId, 'ADMIN_BOOTSTRAP_CLI', 'utilizadores', 'utilizadores', $newId, 'Criação inicial do primeiro admin_geral via CLI.');

    fwrite(STDOUT, "Utilizador admin_geral criado com sucesso (ID: {$newId}).\n");
} catch (Throwable $e) {
    fwrite(STDERR, 'Erro: ' . $e->getMessage() . "\n");
    exit(1);
}
