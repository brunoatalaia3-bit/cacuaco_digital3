<?php
/**
 * CONEXÃO COM O BANCO DE DADOS MYSQL / MARIADB (PDO)
 * Portal Oficial da Administração Municipal de Cacuaco Digital
 * 100% Compatível com Hospedagem InfinityFree (MariaDB / phpMyAdmin)
 * 
 * INSTRUÇÕES INFINITYFREE:
 * 1. Acesse o painel da InfinityFree -> "MySQL Databases"
 * 2. Obtenha: MySQL Hostname, MySQL Database Name, MySQL Username e Senha da Conta
 * 3. Preencha ou substitua as constantes abaixo conforme os dados do seu painel.
 */

// CREDENCIAIS INFINITYFREE:
// Altere com os dados da sua conta InfinityFree se não estiver usando variáveis de ambiente:
define('DB_HOST', getenv('DB_HOST') ?: 'sql300.infinityfree.com'); // Ex: sql101.infinityfree.com, sql200.infinityfree.com, sql300.infinityfree.com ou localhost
define('DB_NAME', getenv('DB_NAME') ?: 'epiz_34567890_cacuaco_digital'); // Nome completo do banco no InfinityFree (com prefixo epiz_...)
define('DB_USER', getenv('DB_USER') ?: 'epiz_34567890'); // Usuário MySQL fornecido no painel InfinityFree
define('DB_PASS', getenv('DB_PASS') ?: 'SUA_SENHA_AQUI'); // Senha da sua conta de hospedagem InfinityFree
define('DB_PORT', getenv('DB_PORT') ?: '3306');
define('DB_CHARSET', 'utf8mb4');

function getDatabaseConnection() {
    static $pdo = null;

    if ($pdo === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";port=" . DB_PORT . ";dbname=" . DB_NAME . ";charset=" . DB_CHARSET;
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
            ];
            $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            header('Content-Type: application/json; charset=utf-8');
            http_response_code(500);
            echo json_encode([
                'status'  => 'error',
                'message' => 'Falha na conexão com o Banco de Dados MySQL: ' . $e->getMessage()
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    return $pdo;
}
