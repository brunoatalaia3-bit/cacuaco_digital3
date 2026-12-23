<?php
/**
 * CONFIGURAÇÃO CENTRALIZADA E SEGURA — API v1 (Cacuaco Digital)
 * Lê exclusivamente variáveis de ambiente do servidor ou ficheiro opcional config.local.php
 * (nunca versionado no Git). Zero credenciais hardcoded.
 */

date_default_timezone_set('UTC');

$localConfig = [];
$localConfigPath = __DIR__ . '/config.local.php';
if (is_file($localConfigPath)) {
    $loaded = require $localConfigPath;
    if (is_array($loaded)) {
        $localConfig = $loaded;
    }
}

function apiEnv(string $key, string $default = ''): string
{
    global $localConfig;
    $envVal = getenv($key);
    if ($envVal !== false && $envVal !== '') {
        return (string)$envVal;
    }
    if (isset($_ENV[$key]) && $_ENV[$key] !== '') {
        return (string)$_ENV[$key];
    }
    if (isset($localConfig[$key]) && $localConfig[$key] !== '') {
        return (string)$localConfig[$key];
    }
    return $default;
}

define('APP_ENV', apiEnv('APP_ENV', 'production'));
define('DB_HOST', apiEnv('DB_HOST'));
define('DB_PORT', apiEnv('DB_PORT', '3306'));
define('DB_NAME', apiEnv('DB_NAME'));
define('DB_USER', apiEnv('DB_USER'));
define('DB_PASS', apiEnv('DB_PASS'));
define('DB_CHARSET', 'utf8mb4');

define('SESSION_TTL_HOURS', max(1, (int)apiEnv('SESSION_TTL_HOURS', '12')));
define('UPLOAD_PUBLIC_DIR', apiEnv('UPLOAD_PUBLIC_DIR', dirname(__DIR__, 2) . '/uploads'));
define('UPLOAD_PRIVATE_DIR', apiEnv('UPLOAD_PRIVATE_DIR', dirname(__DIR__, 2) . '/storage/private'));
define('UPLOAD_MAX_PDF_BYTES', 10 * 1024 * 1024);   // 10 MB
define('UPLOAD_MAX_IMG_BYTES', 5 * 1024 * 1024);    // 5 MB

// Nunca exibir erros PHP diretamente em resposta JSON
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

// Cabeçalhos de segurança e CORS restrito (sem wildcard '*' em APIs autenticadas)
function applyApiHeaders(): void
{
    if (php_sapi_name() === 'cli') {
        return;
    }

    header('Content-Type: application/json; charset=UTF-8');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Cache-Control: no-store');

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowedRaw = apiEnv('CORS_ALLOWED_ORIGINS');
    $allowed = array_filter(array_map('trim', explode(',', $allowedRaw)));

    // Permite mesma origem mesmo sem variável explícita
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($origin !== '') {
        $originHost = parse_url($origin, PHP_URL_HOST) ?: '';
        $originPort = parse_url($origin, PHP_URL_PORT);
        $originHostPort = $originPort ? "{$originHost}:{$originPort}" : $originHost;
        $isSameHost = ($host !== '' && (strcasecmp($originHostPort, $host) === 0 || strcasecmp($originHost, $host) === 0));

        if ($isSameHost || in_array($origin, $allowed, true)) {
            header("Access-Control-Allow-Origin: {$origin}");
            header('Vary: Origin');
            header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
            header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
            header('Access-Control-Max-Age: 600');
        }
    }

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

applyApiHeaders();
