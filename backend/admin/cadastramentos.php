<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

requirePermission('gestor_direcao');
$usuario = getUsuarioLogado();

$mensagemSucesso = '';

if (isset($_GET['mudar_estado']) && isset($_GET['id'])) {
    $id = intval($_GET['id']);
    $est = trim($_GET['mudar_estado']);
    try {
        $db = getDatabaseConnection();
        $stmt = $db->prepare("UPDATE cadastramentos_comerciais SET estado = :e WHERE id = :id");
        $stmt->execute([':e' => $est, ':id' => $id]);
        $mensagemSucesso = "Registo comercial atualizado para '$est'.";
    } catch (Exception $e) {}
}

$lista = [];
try {
    $db = getDatabaseConnection();
    $lista = $db->query("SELECT * FROM cadastramentos_comerciais ORDER BY id DESC")->fetchAll();
} catch (Exception $e) {}
?>
<!DOCTYPE html>
<html lang="pt-AO">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cadastramento Comercial - Cacuaco Admin</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body class="bg-slate-100 text-slate-800 antialiased min-h-screen flex flex-col">

    <header class="bg-slate-900 text-white border-b border-slate-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex justify-between items-center">
            <a href="index.php" class="font-bold text-lg text-white">CACUACO <span class="text-blue-400">ADMIN</span></a>
            <div class="flex items-center gap-3 text-xs">
                <span class="text-slate-300"><?php echo htmlspecialchars($usuario['nome']); ?></span>
                <a href="logout.php" class="px-3 py-1 rounded bg-red-600 font-bold text-white">Sair</a>
            </div>
        </div>
    </header>

    <div class="bg-white border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 py-2 text-xs font-bold">
            <a href="index.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Dashboard</a>
            <a href="protocolos.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Protocolos & CMPC</a>
            <a href="noticias.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Notícias</a>
            <a href="agendamentos.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Agendamentos</a>
            <a href="cadastramentos.php" class="px-3 py-1.5 rounded bg-blue-50 text-[#1054A3]">Cadastramento Comercial</a>
            <?php if (hasPermission('admin_geral')): ?>
                <a href="usuarios.php" class="px-3 py-1.5 rounded text-purple-700 bg-purple-50 ml-auto">Utilizadores & Permissões</a>
            <?php endif; ?>
        </div>
    </div>

    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-grow w-full">

        <?php if ($mensagemSucesso): ?>
            <div class="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold">
                <?php echo htmlspecialchars($mensagemSucesso); ?>
            </div>
        <?php endif; ?>

        <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h1 class="text-xl font-bold text-slate-900 mb-4">Análise de Cadastramentos Comerciais</h1>

            <div class="overflow-x-auto">
                <table class="w-full text-left text-xs border-collapse">
                    <thead>
                        <tr class="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                            <th class="p-3">Empresa / Razão Social</th>
                            <th class="p-3">NIF</th>
                            <th class="p-3">Ramo</th>
                            <th class="p-3">Distrito / Bairro</th>
                            <th class="p-3">Telefone</th>
                            <th class="p-3">Estado</th>
                            <th class="p-3 text-right">Ação</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        <?php foreach ($lista as $row): ?>
                            <tr class="hover:bg-slate-50">
                                <td class="p-3 font-bold text-slate-900">
                                    <?php echo htmlspecialchars($row['razao_social']); ?>
                                    <span class="block text-[10px] text-slate-500 font-normal"><?php echo htmlspecialchars($row['nome_comercial']); ?></span>
                                </td>
                                <td class="p-3 font-mono font-bold text-slate-700"><?php echo htmlspecialchars($row['nif']); ?></td>
                                <td class="p-3 text-slate-600"><?php echo htmlspecialchars($row['ramo_atividade']); ?></td>
                                <td class="p-3 text-slate-600"><?php echo htmlspecialchars($row['distrito']); ?> / <?php echo htmlspecialchars($row['bairro']); ?></td>
                                <td class="p-3 font-medium text-slate-800"><?php echo htmlspecialchars($row['telefone']); ?></td>
                                <td class="p-3">
                                    <span class="px-2 py-0.5 rounded text-[10px] font-bold 
                                        <?php echo $row['estado'] === 'Aprovado' ? 'bg-emerald-100 text-emerald-800' : ($row['estado'] === 'Rejeitado' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'); ?>">
                                        <?php echo htmlspecialchars($row['estado']); ?>
                                    </span>
                                </td>
                                <td class="p-3 text-right space-x-1">
                                    <a href="cadastramentos.php?id=<?php echo $row['id']; ?>&mudar_estado=Aprovado" class="px-2.5 py-1 bg-emerald-600 text-white rounded font-bold">Aprovar</a>
                                    <a href="cadastramentos.php?id=<?php echo $row['id']; ?>&mudar_estado=Rejeitado" class="px-2.5 py-1 bg-red-600 text-white rounded font-bold">Rejeitar</a>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            </div>
        </div>

    </main>

</body>
</html>
