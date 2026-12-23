<?php
/**
 * ESTATÍSTICAS MUNICIPAIS EM TEMPO REAL
 * GET /api/v1/estatisticas.php
 * Devolve contadores agregados públicos; se autenticado, inclui métricas operacionais adicionais.
 */

require_once __DIR__ . '/auth_middleware.php';

requireHttpMethod(['GET']);
$user = authenticateRequest(false);

try {
    $db = getDatabaseConnection();

    $totalProtocolos = (int)$db->query(
        'SELECT COUNT(*) FROM protocolos WHERE eliminado_em IS NULL'
    )->fetchColumn();

    $protocolosPendentes = (int)$db->query(
        "SELECT COUNT(*) FROM protocolos WHERE eliminado_em IS NULL AND estado IN ('recebido','em_analise','encaminhado','encaminhado_secretaria_geral')"
    )->fetchColumn();

    $totalNoticias = (int)$db->query(
        "SELECT COUNT(*) FROM noticias WHERE eliminado_em IS NULL AND estado = 'publicado'"
    )->fetchColumn();

    $totalEventos = (int)$db->query(
        "SELECT COUNT(*) FROM eventos WHERE eliminado_em IS NULL AND estado = 'publicado'"
    )->fetchColumn();

    $totalInstituicoes = (int)$db->query(
        "SELECT COUNT(*) FROM instituicoes WHERE eliminado_em IS NULL AND estado_aprovacao = 'aprovado' AND estado_operacional = 'ativa'"
    )->fetchColumn();

    $totalEscolas = (int)$db->query(
        "SELECT COUNT(*)
         FROM instituicoes i
         JOIN categorias_instituicao c ON c.id = i.categoria_id
         WHERE i.eliminado_em IS NULL AND i.estado_aprovacao = 'aprovado'
           AND LOWER(c.codigo) IN ('escola','instituto','creche','ensino')"
    )->fetchColumn();

    $totalSaude = (int)$db->query(
        "SELECT COUNT(*)
         FROM instituicoes i
         JOIN categorias_instituicao c ON c.id = i.categoria_id
         WHERE i.eliminado_em IS NULL AND i.estado_aprovacao = 'aprovado'
           AND LOWER(c.codigo) IN ('hospital','centro_saude','posto_saude','clinica')"
    )->fetchColumn();

    $totalCadastramentos = (int)$db->query(
        'SELECT COUNT(*) FROM cadastramentos_comerciais WHERE eliminado_em IS NULL'
    )->fetchColumn();

    $totalAgendamentos = (int)$db->query(
        "SELECT COUNT(*) FROM agendamentos WHERE estado IN ('pendente','confirmado')"
    )->fetchColumn();

    $payload = [
        'total_protocolos'     => $totalProtocolos,
        'protocolos_pendentes' => $protocolosPendentes,
        'total_noticias'       => $totalNoticias,
        'total_eventos'        => $totalEventos,
        'total_instituicoes'   => $totalInstituicoes,
        'total_escolas'        => $totalEscolas,
        'total_saude'          => $totalSaude,
        'total_cadastramentos' => $totalCadastramentos,
        'total_agendamentos'   => $totalAgendamentos,
    ];

    if ($user !== null) {
        $payload['total_utilizadores'] = hasPermission($user, 'utilizadores', 'visualizar')
            ? (int)$db->query('SELECT COUNT(*) FROM utilizadores WHERE eliminado_em IS NULL')->fetchColumn()
            : null;
        $payload['total_documentos'] = hasPermission($user, 'documentos', 'visualizar')
            ? (int)$db->query("SELECT COUNT(*) FROM documentos WHERE eliminado_em IS NULL AND estado = 'ativo'")->fetchColumn()
            : null;
    }

    sendJsonResponse(true, 'Estatísticas municipais carregadas.', $payload, 200);
} catch (Throwable $e) {
    handleApiException($e, 'Erro ao carregar estatísticas municipais.');
}
