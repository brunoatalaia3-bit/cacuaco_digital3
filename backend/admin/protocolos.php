<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

requirePermission('atendimento');
$usuario = getUsuarioLogado();

$mensagemSucesso = '';
$mensagemErro = '';

// ATUALIZAÇÃO DE PROTOCOLO POR TÉCNICO / ADMINISTRADOR
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['atualizar_protocolo'])) {
    $id = intval($_POST['protocolo_id'] ?? 0);
    $novoEstado = trim($_POST['estado'] ?? '');
    $resposta   = trim($_POST['resposta_admin'] ?? '');

    if ($id > 0 && !empty($novoEstado)) {
        try {
            $db = getDatabaseConnection();
            $stmt = $db->prepare("UPDATE protocolos SET estado = :e, resposta_admin = :r, data_resposta = NOW() WHERE id = :id");
            $stmt->execute([
                ':e'  => $novoEstado,
                ':r'  => $resposta,
                ':id' => $id
            ]);
            $mensagemSucesso = "Estado do protocolo atualizado com sucesso!";
        } catch (Exception $e) {
            $mensagemErro = "Erro ao atualizar protocolo: " . $e->getMessage();
        }
    }
}

// BUSCA PROTOCOLOS
$protocolos = [];
$filtroEstado = $_GET['estado'] ?? '';
$filtroCategoria = $_GET['cat'] ?? '';

try {
    $db = getDatabaseConnection();
    $sql = "SELECT * FROM protocolos WHERE 1=1";
    $params = [];

    if (!empty($filtroEstado)) {
        $sql .= " AND estado = :est";
        $params[':est'] = $filtroEstado;
    }
    if (!empty($filtroCategoria)) {
        $sql .= " AND categoria LIKE :cat";
        $params[':cat'] = "%" . $filtroCategoria . "%";
    }

    $sql .= " ORDER BY id DESC LIMIT 50";
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $protocolos = $stmt->fetchAll();
} catch (Exception $e) {
    $mensagemErro = "Erro ao carregar protocolos: " . $e->getMessage();
}

// PROTOCOLO SELECIONADO PARA DETALHE / EDIÇÃO
$selecionado = null;
if (isset($_GET['id']) && intval($_GET['id']) > 0) {
    try {
        $db = getDatabaseConnection();
        $stmt = $db->prepare("SELECT * FROM protocolos WHERE id = :id LIMIT 1");
        $stmt->execute([':id' => intval($_GET['id'])]);
        $selecionado = $stmt->fetch();
    } catch (Exception $e) {}
}
?>
<!DOCTYPE html>
<html lang="pt-AO">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gestão de Protocolos - Cacuaco Digital Admin</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body class="bg-slate-100 text-slate-800 antialiased min-h-screen flex flex-col">

    <!-- HEADER DE NAVEGAÇÃO ADMIN -->
    <header class="bg-slate-900 text-white border-b border-slate-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex justify-between items-center">
            <a href="index.php" class="font-bold text-lg text-white">CACUACO <span class="text-blue-400">ADMIN</span></a>
            <div class="flex items-center gap-3 text-xs">
                <span class="text-slate-300"><?php echo htmlspecialchars($usuario['nome']); ?> (<?php echo htmlspecialchars($usuario['nivel_acesso']); ?>)</span>
                <a href="logout.php" class="px-3 py-1 rounded bg-red-600 font-bold text-white">Sair</a>
            </div>
        </div>
    </header>

    <div class="bg-white border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 py-2 text-xs font-bold">
            <a href="index.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Dashboard</a>
            <a href="protocolos.php" class="px-3 py-1.5 rounded bg-blue-50 text-[#1054A3]">Protocolos & CMPC</a>
            <a href="noticias.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Notícias</a>
            <a href="agendamentos.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Agendamentos</a>
            <a href="cadastramentos.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Cadastramento Comercial</a>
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

        <?php if ($mensagemErro): ?>
            <div class="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-bold">
                <?php echo htmlspecialchars($mensagemErro); ?>
            </div>
        <?php endif; ?>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">

            <!-- LISTA DE PROTOCOLOS -->
            <div class="<?php echo $selecionado ? 'lg:col-span-7' : 'lg:col-span-12'; ?>">
                <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                        <div>
                            <h1 class="text-xl font-bold text-slate-900">Gestão de Protocolos & Pedidos</h1>
                            <p class="text-xs text-slate-500">Filtrar e responder aos cidadãos do Cacuaco</p>
                        </div>
                        
                        <!-- FILTROS -->
                        <div class="flex gap-2 text-xs">
                            <a href="protocolos.php" class="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 font-bold">Todos</a>
                            <a href="protocolos.php?estado=Submetido" class="px-3 py-1.5 rounded bg-blue-100 text-blue-800 font-bold">Pendentes</a>
                            <a href="protocolos.php?cat=CMPC" class="px-3 py-1.5 rounded bg-red-100 text-red-800 font-bold">CMPC Alertas</a>
                        </div>
                    </div>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs">
                            <thead>
                                <tr class="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                                    <th class="p-3">Protocolo</th>
                                    <th class="p-3">Cidadão</th>
                                    <th class="p-3">Categoria</th>
                                    <th class="p-3">Estado</th>
                                    <th class="p-3 text-right">Ação</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100">
                                <?php foreach ($protocolos as $item): ?>
                                    <tr class="hover:bg-slate-50 <?php echo ($selecionado && $selecionado['id'] == $item['id']) ? 'bg-blue-50/50' : ''; ?>">
                                        <td class="p-3 font-mono font-bold text-[#1054A3]"><?php echo htmlspecialchars($item['numero_protocolo']); ?></td>
                                        <td class="p-3 font-semibold text-slate-900"><?php echo htmlspecialchars($item['cidadao_nome']); ?></td>
                                        <td class="p-3 text-slate-600"><?php echo htmlspecialchars($item['categoria']); ?></td>
                                        <td class="p-3">
                                            <span class="px-2 py-0.5 rounded text-[10px] font-bold 
                                                <?php echo $item['estado'] === 'Concluído' ? 'bg-emerald-100 text-emerald-800' : ($item['estado'] === 'Em Análise' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'); ?>">
                                                <?php echo htmlspecialchars($item['estado']); ?>
                                            </span>
                                        </td>
                                        <td class="p-3 text-right">
                                            <a href="protocolos.php?id=<?php echo $item['id']; ?>" class="px-2.5 py-1 bg-[#1054A3] text-white rounded font-bold hover:bg-blue-800">Ver / Tratar</a>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- DETALHES E PAINEL DE RESPOSTA -->
            <?php if ($selecionado): ?>
                <div class="lg:col-span-5">
                    <div class="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sticky top-20">
                        <div class="flex justify-between items-center mb-4 border-b border-slate-100 pb-3">
                            <div>
                                <span class="font-mono font-bold text-base text-[#1054A3]"><?php echo htmlspecialchars($selecionado['numero_protocolo']); ?></span>
                                <span class="text-xs text-slate-400 block"><?php echo date('d/m/Y H:i', strtotime($selecionado['criado_em'])); ?></span>
                            </div>
                            <a href="protocolos.php" class="text-slate-400 hover:text-slate-600 text-lg">&times;</a>
                        </div>

                        <div class="space-y-3 text-xs mb-6">
                            <div><strong class="text-slate-700">Cidadão:</strong> <?php echo htmlspecialchars($selecionado['cidadao_nome']); ?></div>
                            <div><strong class="text-slate-700">Telefone:</strong> <?php echo htmlspecialchars($selecionado['cidadao_telefone']); ?></div>
                            <div><strong class="text-slate-700">BI:</strong> <?php echo htmlspecialchars($selecionado['bi'] ?: 'Não facultado'); ?></div>
                            <div><strong class="text-slate-700">Distrito / Bairro:</strong> <?php echo htmlspecialchars($selecionado['distrito']); ?> / <?php echo htmlspecialchars($selecionado['bairro']); ?></div>
                            <div><strong class="text-slate-700">Assunto:</strong> <?php echo htmlspecialchars($selecionado['assunto']); ?></div>
                            <div class="p-3 bg-slate-50 rounded-lg border border-slate-200 font-normal leading-relaxed">
                                <strong class="block text-slate-800 mb-1">Descrição:</strong>
                                <?php echo nl2br(htmlspecialchars($selecionado['descricao'])); ?>
                            </div>
                        </div>

                        <!-- FORMULÁRIO DE ATUALIZAÇÃO -->
                        <form action="protocolos.php?id=<?php echo $selecionado['id']; ?>" method="POST" class="space-y-4 border-t border-slate-100 pt-4">
                            <input type="hidden" name="atualizar_protocolo" value="1">
                            <input type="hidden" name="protocolo_id" value="<?php echo $selecionado['id']; ?>">

                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Alterar Estado do Processo</label>
                                <select name="estado" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs font-bold outline-none">
                                    <option value="Submetido" <?php echo $selecionado['estado'] === 'Submetido' ? 'selected' : ''; ?>>Submetido</option>
                                    <option value="Em Análise" <?php echo $selecionado['estado'] === 'Em Análise' ? 'selected' : ''; ?>>Em Análise</option>
                                    <option value="Em Processamento" <?php echo $selecionado['estado'] === 'Em Processamento' ? 'selected' : ''; ?>>Em Processamento</option>
                                    <option value="Concluído" <?php echo $selecionado['estado'] === 'Concluído' ? 'selected' : ''; ?>>Concluído / Respondido</option>
                                    <option value="Arquivado" <?php echo $selecionado['estado'] === 'Arquivado' ? 'selected' : ''; ?>>Arquivado</option>
                                </select>
                            </div>

                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Resposta Oficial da Administração</label>
                                <textarea name="resposta_admin" rows="4" placeholder="Escreva aqui a resposta oficial que será exibida ao cidadão ao consultar o protocolo..." class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none"><?php echo htmlspecialchars($selecionado['resposta_admin'] ?? ''); ?></textarea>
                            </div>

                            <button type="submit" class="w-full py-3 bg-[#1054A3] hover:bg-blue-800 text-white font-bold rounded-xl text-xs shadow transition-colors">
                                Guardar Alterações do Protocolo
                            </button>
                        </form>
                    </div>
                </div>
            <?php endif; ?>

        </div>

    </main>

</body>
</html>
