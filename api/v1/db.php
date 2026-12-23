<?php
/**
 * LIGAÇÃO PDO CENTRALIZADA E UTILITÁRIOS UNIFORMES — API v1 (Cacuaco Digital)
 * Sem driver simulado (ResilientMockPDO removido). Usa exclusivamente MySQL/MariaDB via PDO.
 */

require_once __DIR__ . '/config.php';

function getDatabaseConnection(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    if (DB_HOST === '' || DB_NAME === '' || DB_USER === '') {
        error_log('[API v1] Variáveis DB_HOST, DB_NAME ou DB_USER não configuradas.');
        throw new RuntimeException('Configuração da base de dados incompleta no servidor.');
    }

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=%s',
        DB_HOST,
        DB_PORT,
        DB_NAME,
        DB_CHARSET
    );

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    $pdo->exec("SET time_zone = '+00:00'");
    $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
    return $pdo;
}

function sendJsonResponse(bool $success, string $message, $data = null, int $statusCode = 200, array $meta = []): void
{
    if (!headers_sent() && php_sapi_name() !== 'cli') {
        http_response_code($statusCode);
    }

    $payload = [
        'success'   => $success,
        'message'   => $message,
        'data'      => $data,
        'timestamp' => gmdate('c'),
    ];
    if (!empty($meta)) {
        $payload['meta'] = $meta;
    }

    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function handleApiException(Throwable $e, string $publicMessage = 'Ocorreu um erro interno ao processar o pedido.'): void
{
    error_log('[API v1] ' . get_class($e) . ': ' . $e->getMessage());

    if ($e instanceof PDOException) {
        $sqlState = (string)($e->errorInfo[0] ?? '');
        $driverCode = (int)($e->errorInfo[1] ?? 0);

        if ($driverCode === 1062 || $sqlState === '23000') {
            if ($driverCode === 1062) {
                sendJsonResponse(false, 'Registo duplicado ou restrição de unicidade violada.', null, 409);
            }
            if ($driverCode === 1451) {
                sendJsonResponse(false, 'Não é possível eliminar este registo porque existem dados associados.', null, 409);
            }
            if ($driverCode === 1452) {
                sendJsonResponse(false, 'Referência inválida para uma entidade relacionada.', null, 422);
            }
        }
    }

    $detail = APP_ENV === 'development' ? $e->getMessage() : null;
    sendJsonResponse(false, $publicMessage, $detail !== null ? ['debug' => $detail] : null, 500);
}

function requireHttpMethod(array $allowedMethods): string
{
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? '');
    if (!in_array($method, $allowedMethods, true)) {
        sendJsonResponse(false, 'Método HTTP não permitido para este endpoint.', null, 405);
    }
    return $method;
}

function getJsonInput(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return is_array($_POST) ? $_POST : [];
    }
    $decoded = json_decode($raw, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
        sendJsonResponse(false, 'Corpo JSON inválido.', null, 400);
    }
    return $decoded;
}

function getPaginationParams(int $defaultLimit = 50, int $maxLimit = 200): array
{
    $page = max(1, (int)($_GET['page'] ?? 1));
    $limit = (int)($_GET['limit'] ?? $defaultLimit);
    if ($limit < 1) {
        $limit = $defaultLimit;
    }
    if ($limit > $maxLimit) {
        $limit = $maxLimit;
    }
    return [
        'page'   => $page,
        'limit'  => $limit,
        'offset' => ($page - 1) * $limit,
    ];
}

function getRequestIp(): ?string
{
    $ip = trim((string)($_SERVER['REMOTE_ADDR'] ?? ''));
    return $ip !== '' ? substr($ip, 0, 45) : null;
}

function utcNow(): string
{
    return gmdate('Y-m-d H:i:s');
}

function logAudit(
    PDO $db,
    ?int $utilizadorId,
    string $acao,
    string $modulo,
    ?string $entidadeTipo,
    ?int $entidadeId,
    string $resumo,
    $anterior = null,
    $novo = null
): void {
    $stmt = $db->prepare(
        'INSERT INTO auditoria_logs
            (utilizador_id, acao, modulo, entidade_tipo, entidade_id, resumo, detalhe_anterior, detalhe_novo, ip_origem, criado_em)
         VALUES
            (:uid, :acao, :modulo, :etipo, :eid, :resumo, :ant, :novo, :ip, :criado)'
    );
    $stmt->execute([
        ':uid'    => $utilizadorId,
        ':acao'   => substr($acao, 0, 80),
        ':modulo' => substr($modulo, 0, 80),
        ':etipo'  => $entidadeTipo !== null ? substr($entidadeTipo, 0, 80) : null,
        ':eid'    => $entidadeId,
        ':resumo' => substr($resumo, 0, 500),
        ':ant'    => $anterior !== null ? json_encode($anterior, JSON_UNESCAPED_UNICODE) : null,
        ':novo'   => $novo !== null ? json_encode($novo, JSON_UNESCAPED_UNICODE) : null,
        ':ip'     => getRequestIp(),
        ':criado' => utcNow(),
    ]);
}

function createNotification(
    PDO $db,
    string $titulo,
    string $mensagem,
    string $nivel = 'info',
    ?int $utilizadorId = null,
    ?int $direcaoId = null,
    ?int $perfilId = null,
    ?string $entidadeTipo = null,
    ?int $entidadeId = null
): void {
    $allowedLevels = ['info', 'sucesso', 'aviso', 'critico'];
    if (!in_array($nivel, $allowedLevels, true)) {
        $nivel = 'info';
    }
    $stmt = $db->prepare(
        'INSERT INTO notificacoes
            (utilizador_id, direcao_id, perfil_id, titulo, mensagem, nivel, entidade_tipo, entidade_id, lida, criado_em)
         VALUES
            (:uid, :dir, :perfil, :titulo, :msg, :nivel, :etipo, :eid, 0, :criado)'
    );
    $stmt->execute([
        ':uid'    => $utilizadorId,
        ':dir'    => $direcaoId,
        ':perfil' => $perfilId,
        ':titulo' => substr($titulo, 0, 160),
        ':msg'    => substr($mensagem, 0, 500),
        ':nivel'  => $nivel,
        ':etipo'  => $entidadeTipo,
        ':eid'    => $entidadeId,
        ':criado' => utcNow(),
    ]);
}

function slugify(string $text): string
{
    $text = mb_strtolower(trim($text), 'UTF-8');
    $map = [
        'á'=>'a','à'=>'a','ã'=>'a','â'=>'a','ä'=>'a',
        'é'=>'e','è'=>'e','ê'=>'e','ë'=>'e',
        'í'=>'i','ì'=>'i','î'=>'i','ï'=>'i',
        'ó'=>'o','ò'=>'o','õ'=>'o','ô'=>'o','ö'=>'o',
        'ú'=>'u','ù'=>'u','û'=>'u','ü'=>'u',
        'ç'=>'c','ñ'=>'n'
    ];
    $text = strtr($text, $map);
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
    $text = trim($text, '-');
    return $text !== '' ? $text : 'registo';
}
