<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';

requirePermission('admin_geral');
$usuario = getUsuarioLogado();

$mensagemSucesso = '';
$mensagemErro = '';

// ADICIONAR NOVO UTILIZADOR ADMINISTRATIVO
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['criar_usuario'])) {
    $nome   = trim($_POST['nome'] ?? '');
    $email  = trim($_POST['email'] ?? '');
    $senha  = trim($_POST['senha'] ?? '');
    $cargo  = trim($_POST['cargo'] ?? 'Técnico Administrativo');
    $nivel  = trim($_POST['nivel_acesso'] ?? 'atendimento');

    if (empty($nome) || empty($email) || empty($senha)) {
        $mensagemErro = "Por favor preencha o Nome, E-mail e Palavra-passe.";
    } else {
        try {
            $db = getDatabaseConnection();
            $hash = password_hash($senha, PASSWORD_BCRYPT);
            $stmt = $db->prepare("INSERT INTO usuarios_admin (nome, email, senha_hash, cargo, nivel_acesso) VALUES (:n, :e, :s, :c, :nv)");
            $stmt->execute([
                ':n' => $nome, ':e' => $email, ':s' => $hash, ':c' => $cargo, ':nv' => $nivel
            ]);
            $mensagemSucesso = "Novo utilizador '$nome' registado com o nível de acesso '$nivel'!";
        } catch (Exception $e) {
            $mensagemErro = "Erro ao criar utilizador (o e-mail já pode estar em uso): " . $e->getMessage();
        }
    }
}

// ALTERAR ESTADO (ATIVO / INATIVO)
if (isset($_GET['toggle_status']) && isset($_GET['id'])) {
    $id = intval($_GET['id']);
    try {
        $db = getDatabaseConnection();
        $stmt = $db->prepare("UPDATE usuarios_admin SET ativo = NOT ativo WHERE id = :id AND id != :my_id");
        $stmt->execute([':id' => $id, ':my_id' => $usuario['id']]);
        $mensagemSucesso = "Estado do utilizador alterado.";
    } catch (Exception $e) {}
}

$usuariosList = [];
try {
    $db = getDatabaseConnection();
    $usuariosList = $db->query("SELECT * FROM usuarios_admin ORDER BY id ASC")->fetchAll();
} catch (Exception $e) {}
?>
<!DOCTYPE html>
<html lang="pt-AO">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gestão de Utilizadores & Permissões - Cacuaco Admin</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body class="bg-slate-100 text-slate-800 antialiased min-h-screen flex flex-col">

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
            <a href="protocolos.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Protocolos & CMPC</a>
            <a href="noticias.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Notícias</a>
            <a href="agendamentos.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Agendamentos</a>
            <a href="cadastramentos.php" class="px-3 py-1.5 rounded hover:bg-slate-100">Cadastramento Comercial</a>
            <a href="usuarios.php" class="px-3 py-1.5 rounded text-purple-700 bg-purple-50 border border-purple-200 ml-auto">Utilizadores & Permissões</a>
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
            
            <!-- LISTA DE UTILIZADORES -->
            <div class="lg:col-span-7">
                <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                    <h1 class="text-xl font-bold text-slate-900 mb-2">Controlo de Utilizadores & Permissões (RBAC)</h1>
                    <p class="text-xs text-slate-500 mb-6">Gestão de contas e níveis de acesso dos funcionários municipais</p>

                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs border-collapse">
                            <thead>
                                <tr class="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                                    <th class="p-3">Nome / E-mail</th>
                                    <th class="p-3">Cargo</th>
                                    <th class="p-3">Nível de Acesso</th>
                                    <th class="p-3">Estado</th>
                                    <th class="p-3 text-right">Ação</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-100">
                                <?php foreach ($usuariosList as $u): ?>
                                    <tr class="hover:bg-slate-50">
                                        <td class="p-3 font-bold text-slate-900">
                                            <?php echo htmlspecialchars($u['nome']); ?>
                                            <span class="block text-[10px] text-slate-500 font-normal"><?php echo htmlspecialchars($u['email']); ?></span>
                                        </td>
                                        <td class="p-3 text-slate-600"><?php echo htmlspecialchars($u['cargo']); ?></td>
                                        <td class="p-3 font-bold text-purple-700">
                                            <span class="px-2 py-0.5 rounded bg-purple-50 border border-purple-200">
                                                <?php echo htmlspecialchars($u['nivel_acesso']); ?>
                                            </span>
                                        </td>
                                        <td class="p-3">
                                            <span class="px-2 py-0.5 rounded text-[10px] font-bold <?php echo $u['ativo'] ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'; ?>">
                                                <?php echo $u['ativo'] ? 'Ativo' : 'Bloqueado'; ?>
                                            </span>
                                        </td>
                                        <td class="p-3 text-right">
                                            <?php if ($u['id'] != $usuario['id']): ?>
                                                <a href="usuarios.php?toggle_status=1&id=<?php echo $u['id']; ?>" class="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 font-bold rounded">
                                                    <?php echo $u['ativo'] ? 'Bloquear' : 'Ativar'; ?>
                                                </a>
                                            <?php else: ?>
                                                <span class="text-[10px] text-slate-400 font-bold">(Sua Conta)</span>
                                            <?php endif; ?>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- REGISTAR NOVO UTILIZADOR -->
            <div class="lg:col-span-5">
                <div class="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sticky top-20">
                    <h2 class="text-lg font-bold text-slate-900 mb-1">Criar Novo Utilizador Municipal</h2>
                    <p class="text-xs text-slate-500 mb-4">Adicione um novo técnico ou gestor ao painel</p>

                    <form action="usuarios.php" method="POST" class="space-y-4">
                        <input type="hidden" name="criar_usuario" value="1">

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Nome Completo *</label>
                            <input type="text" name="nome" required placeholder="Ex: Manuel Silva" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none focus:border-purple-600">
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">E-mail Institucional *</label>
                            <input type="email" name="email" required placeholder="m.silva@cacuaco.gov.ao" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none focus:border-purple-600">
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Palavra-passe Inicial *</label>
                            <input type="password" name="senha" required placeholder="••••••••" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none focus:border-purple-600">
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Cargo / Função</label>
                            <input type="text" name="cargo" placeholder="Ex: Técnico de Atendimento Cidades" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none">
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Nível de Permissão (RBAC) *</label>
                            <select name="nivel_acesso" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs font-bold outline-none">
                                <option value="atendimento">Atendimento (Visualizar e Responder Protocolos)</option>
                                <option value="gestor_direcao">Gestor de Direção (Gerir Notícias, Cadastramentos, Agendamentos)</option>
                                <option value="admin_geral">Admin Geral (Acesso Total + Gestão de Utilizadores)</option>
                                <option value="auditor">Auditor (Somente Leitura e Relatórios)</option>
                            </select>
                        </div>

                        <button type="submit" class="w-full py-3 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-xs transition-colors shadow">
                            Registar Utilizador e Atribuir Permissões
                        </button>
                    </form>
                </div>
            </div>

        </div>

    </main>

</body>
</html>
