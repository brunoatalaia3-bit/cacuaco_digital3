<?php
/**
 * MIDDLEWARE DE AUTENTICAÇÃO E RBAC NO SERVIDOR — API v1 (Cacuaco Digital)
 * Valida Bearer token contra hash SHA-256 em utilizador_sessoes e aplica teto máximo do perfil.
 */

require_once __DIR__ . '/db.php';

function extractBearerToken(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header === '' && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $header = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }
    if ($header === '' || !preg_match('/^Bearer\s+(\S+)$/i', trim($header), $matches)) {
        return null;
    }
    return trim($matches[1]);
}

function hashSessionToken(string $rawToken): string
{
    return hash('sha256', $rawToken);
}

function generateSessionToken(): string
{
    return bin2hex(random_bytes(32));
}

function loadUserPermissions(PDO $db, int $userId, int $perfilId): array
{
    // Permissões base do perfil
    $stmtBase = $db->prepare(
        'SELECT m.codigo AS modulo, pp.acao, pp.permitido
         FROM perfil_permissoes pp
         JOIN modulos_sistema m ON m.id = pp.modulo_id
         WHERE pp.perfil_id = :pid AND m.ativo = 1'
    );
    $stmtBase->execute([':pid' => $perfilId]);
    $matrix = [];
    foreach ($stmtBase->fetchAll() as $row) {
        if ((int)$row['permitido'] === 1) {
            $matrix[$row['modulo']][$row['acao']] = true;
        }
    }

    // Overrides: regra de teto — um override NUNCA pode conceder acima do perfil
    $stmtOvr = $db->prepare(
        'SELECT m.codigo AS modulo, uo.acao, uo.permitido
         FROM utilizador_permissoes_override uo
         JOIN modulos_sistema m ON m.id = uo.modulo_id
         WHERE uo.utilizador_id = :uid AND m.ativo = 1'
    );
    $stmtOvr->execute([':uid' => $userId]);
    foreach ($stmtOvr->fetchAll() as $row) {
        if ((int)$row['permitido'] === 0) {
            unset($matrix[$row['modulo']][$row['acao']]);
        }
    }

    return $matrix;
}

function authenticateRequest(bool $required = true): ?array
{
    $rawToken = extractBearerToken();
    if ($rawToken === null) {
        if ($required) {
            sendJsonResponse(false, 'Autenticação obrigatória (Authorization: Bearer <token>).', null, 401);
        }
        return null;
    }

    $db = getDatabaseConnection();
    $tokenHash = hashSessionToken($rawToken);

    $stmt = $db->prepare(
        "SELECT
            s.id AS sessao_id,
            s.expira_em,
            u.id,
            u.nome_completo,
            u.nome_utilizador,
            u.email,
            u.cargo,
            u.ambito,
            u.direcao_id,
            u.departamento_id,
            u.instituicao_id,
            u.estado,
            u.must_change_password,
            u.perfil_id,
            p.codigo AS perfil_codigo,
            p.nome AS perfil_nome,
            p.nivel_hierarquia,
            ica.instituicao_id AS coordenador_instituicao_ativa_id
         FROM utilizador_sessoes s
         JOIN utilizadores u ON u.id = s.utilizador_id
         JOIN perfis_acesso p ON p.id = u.perfil_id
         LEFT JOIN instituicao_coordenador_ativo ica ON ica.utilizador_id = u.id
         WHERE s.token_hash = :th
           AND s.revogada_em IS NULL
           AND s.expira_em > UTC_TIMESTAMP()
           AND u.estado = 'ativo'
           AND u.eliminado_em IS NULL
           AND p.ativo = 1
         LIMIT 1"
    );
    $stmt->execute([':th' => $tokenHash]);
    $user = $stmt->fetch();

    if (!$user) {
        if ($required) {
            sendJsonResponse(false, 'Sessão inválida, expirada ou revogada.', null, 401);
        }
        return null;
    }

    $user['id'] = (int)$user['id'];
    $user['sessao_id'] = (int)$user['sessao_id'];
    $user['perfil_id'] = (int)$user['perfil_id'];
    $user['direcao_id'] = $user['direcao_id'] !== null ? (int)$user['direcao_id'] : null;
    $user['departamento_id'] = $user['departamento_id'] !== null ? (int)$user['departamento_id'] : null;
    $user['instituicao_id'] = $user['instituicao_id'] !== null ? (int)$user['instituicao_id'] : null;
    $user['coordenador_instituicao_ativa_id'] = $user['coordenador_instituicao_ativa_id'] !== null
        ? (int)$user['coordenador_instituicao_ativa_id']
        : null;
    $user['must_change_password'] = (int)$user['must_change_password'] === 1;
    $user['permissoes'] = loadUserPermissions($db, $user['id'], $user['perfil_id']);
    $user['token_hash'] = $tokenHash;

    return $user;
}

function hasPermission(array $user, string $modulo, string $acao): bool
{
    if (($user['perfil_codigo'] ?? '') === 'admin_geral') {
        return true;
    }
    return !empty($user['permissoes'][$modulo][$acao]);
}

function requirePermission(array $user, string $modulo, string $acao): void
{
    if (!hasPermission($user, $modulo, $acao)) {
        sendJsonResponse(false, 'Sem permissão para executar esta operação.', null, 403);
    }
}

function isMunicipalWideUser(array $user): bool
{
    return ($user['ambito'] ?? '') === 'municipio'
        || in_array($user['perfil_codigo'] ?? '', ['admin_geral', 'admin_tecnico', 'admin_plataforma'], true);
}

function enforceDirectionScope(array $user, ?int $targetDirecaoId): void
{
    if (isMunicipalWideUser($user)) {
        return;
    }
    if (($user['ambito'] ?? '') === 'direcao') {
        if ($targetDirecaoId === null || $user['direcao_id'] !== $targetDirecaoId) {
            sendJsonResponse(false, 'Acesso restrito aos registos da sua direção municipal.', null, 403);
        }
        return;
    }
    sendJsonResponse(false, 'Acesso não autorizado para este âmbito.', null, 403);
}

function enforceInstitutionScope(array $user, ?int $targetInstituicaoId, ?int $targetDirecaoId = null): void
{
    if (isMunicipalWideUser($user)) {
        return;
    }
    if (($user['ambito'] ?? '') === 'direcao') {
        enforceDirectionScope($user, $targetDirecaoId);
        return;
    }
    if (($user['perfil_codigo'] ?? '') === 'coordenador_instituicao' || ($user['ambito'] ?? '') === 'instituicao') {
        $activeInstId = $user['coordenador_instituicao_ativa_id'] ?? $user['instituicao_id'];
        if ($activeInstId === null || $targetInstituicaoId === null || $activeInstId !== $targetInstituicaoId) {
            sendJsonResponse(false, 'Acesso restrito à instituição que coordena.', null, 403);
        }
        return;
    }
    sendJsonResponse(false, 'Acesso não autorizado para esta instituição.', null, 403);
}

function revokeAllUserSessions(PDO $db, int $userId, ?int $exceptSessionId = null): void
{
    if ($exceptSessionId !== null) {
        $stmt = $db->prepare(
            'UPDATE utilizador_sessoes SET revogada_em = :agora
             WHERE utilizador_id = :uid AND revogada_em IS NULL AND id <> :exc'
        );
        $stmt->execute([':agora' => utcNow(), ':uid' => $userId, ':exc' => $exceptSessionId]);
        return;
    }
    $stmt = $db->prepare(
        'UPDATE utilizador_sessoes SET revogada_em = :agora
         WHERE utilizador_id = :uid AND revogada_em IS NULL'
    );
    $stmt->execute([':agora' => utcNow(), ':uid' => $userId]);
}
