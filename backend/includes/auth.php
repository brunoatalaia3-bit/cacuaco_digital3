<?php
/**
 * GERENCIADOR DE AUTENTICAÇÃO E PERMISSÕES (RBAC - Role Based Access Control)
 * Portal Oficial da Administração Municipal de Cacuaco
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

/**
 * Níveis de Acesso suportados:
 * - admin_geral: Acesso total (todas as áreas + gestão de utilizadores e permissões)
 * - gestor_direcao: Gestão de protocolos, notícias, agendamentos e cadastramentos
 * - atendimento: Gestão de protocolos e agendamentos presenciais
 * - auditor: Visualização de relatórios, histórico e logs (somente leitura)
 */

/**
 * Verifica se o usuário está autenticado no painel
 */
function isAuthenticated() {
    return isset($_SESSION['usuario_id']) && !empty($_SESSION['usuario_id']);
}

/**
 * Exige login para acessar a página
 */
function requireLogin() {
    if (!isAuthenticated()) {
        header('Location: login.php?erro=sessao_expirada');
        exit;
    }
}

/**
 * Retorna os dados do usuário logado na sessão
 */
function getUsuarioLogado() {
    if (!isAuthenticated()) return null;
    return [
        'id'           => $_SESSION['usuario_id'],
        'nome'         => $_SESSION['usuario_nome'] ?? 'Utilizador',
        'email'        => $_SESSION['usuario_email'] ?? '',
        'cargo'        => $_SESSION['usuario_cargo'] ?? 'Técnico',
        'nivel_acesso' => $_SESSION['usuario_nivel'] ?? 'atendimento'
    ];
}

/**
 * Verifica se o usuário possui uma permissão específica ou superior
 */
function hasPermission($nivelRequerido) {
    if (!isAuthenticated()) return false;
    
    $nivelAtual = $_SESSION['usuario_nivel'] ?? 'atendimento';

    // Admin Geral tem permissão total
    if ($nivelAtual === 'admin_geral') return true;

    // Matriz de Permissões
    $hierarquia = [
        'auditor'        => 1,
        'atendimento'    => 2,
        'gestor_direcao' => 3,
        'admin_geral'    => 4
    ];

    $pesoAtual     = $hierarquia[$nivelAtual] ?? 1;
    $pesoRequerido = $hierarquia[$nivelRequerido] ?? 4;

    return $pesoAtual >= $pesoRequerido;
}

/**
 * Exige um nível de permissão mínimo. Se não possuir, bloqueia o acesso.
 */
function requirePermission($nivelRequerido) {
    requireLogin();
    if (!hasPermission($nivelRequerido)) {
        http_response_code(403);
        echo "<!DOCTYPE html>
        <html lang='pt'>
        <head>
            <meta charset='UTF-8'>
            <title>Acesso Negado - Administração Municipal de Cacuaco</title>
            <script src='https://cdn.tailwindcss.com'></script>
        </head>
        <body class='bg-slate-100 flex items-center justify-center h-screen'>
            <div class='bg-white p-8 rounded-xl shadow-lg text-center max-w-md border border-slate-200'>
                <div class='w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold'>!</div>
                <h2 class='text-2xl font-bold text-slate-800 mb-2'>Permissão Insuficiente</h2>
                <p class='text-slate-600 mb-6'>O seu nível de acesso (" . htmlspecialchars($_SESSION['usuario_nivel'] ?? 'não definido') . ") não tem permissão para aceder a este recurso.</p>
                <a href='index.php' class='bg-blue-700 text-white px-6 py-2 rounded-lg hover:bg-blue-800 font-medium inline-block'>Voltar ao Painel</a>
            </div>
        </body>
        </html>";
        exit;
    }
}
