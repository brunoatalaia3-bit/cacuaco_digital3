<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

requireLogin();
$usuario = getUsuarioLogado();

// ESTATÍSTICAS
$totais = [
    'protocolos' => 0,
    'pendentes'   => 0,
    'cmpc'        => 0,
    'comercial'   => 0,
    'agendamentos'=> 0
];

$recentes = [];

try {
    $db = getDatabaseConnection();
    
    $totais['protocolos']  = $db->query("SELECT COUNT(*) FROM protocolos")->fetchColumn();
    $totais['pendentes']   = $db->query("SELECT COUNT(*) FROM protocolos WHERE estado IN ('Submetido', 'Em Análise')")->fetchColumn();
    $totais['cmpc']        = $db->query("SELECT COUNT(*) FROM protocolos WHERE categoria LIKE '%CMPC%'")->fetchColumn();
    $totais['comercial']   = $db->query("SELECT COUNT(*) FROM cadastramentos_comerciais WHERE estado = 'Pendente'")->fetchColumn();
    $totais['agendamentos']= $db->query("SELECT COUNT(*) FROM agendamentos WHERE estado = 'Pendente'")->fetchColumn();

    $stmt = $db->query("SELECT * FROM protocolos ORDER BY id DESC LIMIT 5");
    $recentes = $stmt->fetchAll();
} catch (Exception $e) {
    //
}
?>
<!DOCTYPE html>
<html lang="pt-AO">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Painel Administrativo - Cacuaco Digital</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        body { font-family: 'Inter', sans-serif; }
    </style>
</head>
<body class="bg-slate-100 text-slate-800 antialiased min-h-screen flex flex-col">

    <!-- HEADER DO PAINEL ADMIN -->
    <header class="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex justify-between items-center">
            
            <a href="index.php" class="flex items-center gap-3">
                <div class="w-9 h-9 rounded-lg bg-[#1054A3] flex items-center justify-center font-bold text-lg">
                    <i class="fa-solid fa-landmark"></i>
                </div>
                <div>
                    <h1 class="font-bold text-base leading-none">CACUACO <span class="text-blue-400">ADMIN</span></h1>
                    <span class="text-[10px] text-slate-400">Painel de Gestão Municipal</span>
                </div>
            </a>

            <div class="flex items-center gap-4 text-xs">
                <div class="hidden sm:block text-right">
                    <span class="font-bold text-white block"><?php echo htmlspecialchars($usuario['nome']); ?></span>
                    <span class="text-slate-400"><?php echo htmlspecialchars($usuario['cargo']); ?> (<?php echo htmlspecialchars($usuario['nivel_acesso']); ?>)</span>
                </div>
                <a href="../index.php" target="_blank" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium">
                    <i class="fa-solid fa-globe"></i> Ver Portal
                </a>
                <a href="logout.php" class="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold transition-colors">
                    <i class="fa-solid fa-power-off"></i> Sair
                </a>
            </div>

        </div>
    </header>

    <!-- MENU DE NAVEGAÇÃO INTERNO -->
    <div class="bg-white border-b border-slate-200 shadow-sm">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto py-2 text-xs font-bold">
            <a href="index.php" class="px-3.5 py-2 rounded-lg bg-blue-50 text-[#1054A3]">
                <i class="fa-solid fa-chart-pie mr-1"></i> Dashboard
            </a>
            <a href="protocolos.php" class="px-3.5 py-2 rounded-lg text-slate-700 hover:bg-slate-100">
                <i class="fa-solid fa-file-invoice mr-1"></i> Protocolos & CMPC
            </a>
            <a href="noticias.php" class="px-3.5 py-2 rounded-lg text-slate-700 hover:bg-slate-100">
                <i class="fa-solid fa-newspaper mr-1"></i> Notícias
            </a>
            <a href="agendamentos.php" class="px-3.5 py-2 rounded-lg text-slate-700 hover:bg-slate-100">
                <i class="fa-solid fa-calendar-check mr-1"></i> Agendamentos
            </a>
            <a href="cadastramentos.php" class="px-3.5 py-2 rounded-lg text-slate-700 hover:bg-slate-100">
                <i class="fa-solid fa-store mr-1"></i> Cadastramento Comercial
            </a>
            <?php if (hasPermission('admin_geral')): ?>
                <a href="usuarios.php" class="px-3.5 py-2 rounded-lg text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 ml-auto">
                    <i class="fa-solid fa-users-gear mr-1"></i> Utilizadores & Permissões
                </a>
            <?php endif; ?>
        </div>
    </div>

    <!-- CONTEÚDO PRINCIPAL -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full">
        
        <!-- CARDS DE RESUMO ESTATÍSTICO -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            
            <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <span class="text-xs font-semibold text-slate-500 uppercase">Total Protocolos</span>
                <div class="text-2xl font-black text-slate-900 mt-1"><?php echo $totais['protocolos']; ?></div>
                <span class="text-[10px] text-blue-600 font-bold mt-1 block">Registo geral</span>
            </div>

            <div class="bg-white p-5 rounded-2xl border border-amber-200 bg-amber-50/30 shadow-sm">
                <span class="text-xs font-semibold text-amber-800 uppercase">Pendentes de Resposta</span>
                <div class="text-2xl font-black text-amber-700 mt-1"><?php echo $totais['pendentes']; ?></div>
                <span class="text-[10px] text-amber-700 font-bold mt-1 block">Aguardam atenção</span>
            </div>

            <div class="bg-white p-5 rounded-2xl border border-red-200 bg-red-50/30 shadow-sm">
                <span class="text-xs font-semibold text-red-800 uppercase">Alertas CMPC</span>
                <div class="text-2xl font-black text-red-700 mt-1"><?php echo $totais['cmpc']; ?></div>
                <span class="text-[10px] text-red-700 font-bold mt-1 block">Proteção Civil</span>
            </div>

            <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <span class="text-xs font-semibold text-slate-500 uppercase">Comerciais Pendentes</span>
                <div class="text-2xl font-black text-slate-900 mt-1"><?php echo $totais['comercial']; ?></div>
                <span class="text-[10px] text-slate-500 font-bold mt-1 block">Para aprovação</span>
            </div>

            <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <span class="text-xs font-semibold text-slate-500 uppercase">Agendamentos</span>
                <div class="text-2xl font-black text-slate-900 mt-1"><?php echo $totais['agendamentos']; ?></div>
                <span class="text-[10px] text-slate-500 font-bold mt-1 block">Atendimento físico</span>
            </div>

        </div>

        <!-- TABELA DE PROTOCOLOS RECENTES -->
        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div class="p-6 border-b border-slate-100 flex justify-between items-center">
                <div>
                    <h2 class="font-bold text-slate-900 text-lg">Protocolos Submetidos Recentes</h2>
                    <p class="text-xs text-slate-500">Últimas solicitações registadas pelos cidadãos</p>
                </div>
                <a href="protocolos.php" class="px-4 py-2 rounded-lg bg-[#1054A3] text-white text-xs font-bold hover:bg-blue-800 transition-colors">
                    Gerir Todos os Protocolos &rarr;
                </a>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse text-xs">
                    <thead>
                        <tr class="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                            <th class="p-4">Nº Protocolo</th>
                            <th class="p-4">Cidadão</th>
                            <th class="p-4">Distrito</th>
                            <th class="p-4">Assunto</th>
                            <th class="p-4">Estado</th>
                            <th class="p-4">Data</th>
                            <th class="p-4 text-right">Ação</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <?php if (!empty($recentes)): ?>
                            <?php foreach ($recentes as $row): ?>
                                <tr class="hover:bg-slate-50/80 transition-colors">
                                    <td class="p-4 font-mono font-bold text-[#1054A3]"><?php echo htmlspecialchars($row['numero_protocolo']); ?></td>
                                    <td class="p-4 font-semibold text-slate-900"><?php echo htmlspecialchars($row['cidadao_nome']); ?></td>
                                    <td class="p-4 text-slate-600"><?php echo htmlspecialchars($row['distrito']); ?></td>
                                    <td class="p-4 text-slate-800 font-medium max-w-xs truncate"><?php echo htmlspecialchars($row['assunto']); ?></td>
                                    <td class="p-4">
                                        <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold 
                                            <?php echo $row['estado'] === 'Concluído' ? 'bg-emerald-100 text-emerald-800' : ($row['estado'] === 'Em Análise' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'); ?>">
                                            <?php echo htmlspecialchars($row['estado']); ?>
                                        </span>
                                    </td>
                                    <td class="p-4 text-slate-500"><?php echo date('d/m/Y H:i', strtotime($row['criado_em'])); ?></td>
                                    <td class="p-4 text-right">
                                        <a href="protocolos.php?id=<?php echo $row['id']; ?>" class="px-3 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-bold text-slate-700">Ver / Tratar</a>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        <?php else: ?>
                            <tr>
                                <td colspan="7" class="p-8 text-center text-slate-500">Nenhum protocolo registado no sistema.</td>
                            </tr>
                        <?php endif; ?>
                    </tbody>
                </table>
            </div>
        </div>

    </main>

</body>
</html>
