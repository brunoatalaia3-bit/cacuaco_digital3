<?php
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/image_optimizer.php';

requirePermission('gestor_direcao');
$usuario = getUsuarioLogado();

$mensagemSucesso = '';
$mensagemErro = '';

// CRIAR OU EDITAR NOTÍCIA
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['salvar_noticia'])) {
    $id        = intval($_POST['id'] ?? 0);
    $titulo    = trim($_POST['titulo'] ?? '');
    $resumo    = trim($_POST['resumo'] ?? '');
    $conteudo  = trim($_POST['conteudo'] ?? '');
    $categoria = trim($_POST['categoria'] ?? 'Geral');
    $imagem    = trim($_POST['imagem'] ?? '');
    $destaque  = isset($_POST['destaque']) ? 1 : 0;
    $dataPub   = trim($_POST['data_publicacao'] ?? date('Y-m-d'));

    // Processamento de Upload de Imagem Direta com Conversão para WebP
    if (isset($_FILES['foto_arquivo']) && $_FILES['foto_arquivo']['error'] === UPLOAD_ERR_OK) {
        $resultadoUpload = otimizarEGuardarImagem($_FILES['foto_arquivo'], 'noticias', 1200, 800, 82);
        if ($resultadoUpload['sucesso']) {
            // Guarda ESTRITAMENTE o caminho relativo do arquivo no MySQL
            $imagem = $resultadoUpload['caminho'];
        } else {
            $mensagemErro = "Aviso no upload: " . $resultadoUpload['erro'];
        }
    }

    if (empty($titulo) || empty($resumo) || empty($conteudo)) {
        $mensagemErro = "Por favor preencha o título, o resumo e o conteúdo completo da notícia.";
    } else {
        try {
            $db = getDatabaseConnection();
            if ($id > 0) {
                $stmt = $db->prepare("UPDATE noticias SET titulo = :t, resumo = :r, conteudo = :c, categoria = :cat, imagem = :img, destaque = :d, data_publicacao = :dp WHERE id = :id");
                $stmt->execute([
                    ':t' => $titulo, ':r' => $resumo, ':c' => $conteudo, ':cat' => $categoria,
                    ':img' => $imagem, ':d' => $destaque, ':dp' => $dataPub, ':id' => $id
                ]);
                $mensagemSucesso = "Notícia atualizada com sucesso!";
            } else {
                $stmt = $db->prepare("INSERT INTO noticias (titulo, resumo, conteudo, categoria, imagem, destaque, data_publicacao, autor) VALUES (:t, :r, :c, :cat, :img, :d, :dp, :autor)");
                $stmt->execute([
                    ':t' => $titulo, ':r' => $resumo, ':c' => $conteudo, ':cat' => $categoria,
                    ':img' => $imagem, ':d' => $destaque, ':dp' => $dataPub, ':autor' => $usuario['nome']
                ]);
                $mensagemSucesso = "Nova notícia publicada no portal público!";
            }
        } catch (Exception $e) {
            $mensagemErro = "Erro ao guardar notícia: " . $e->getMessage();
        }
    }
}

// ELIMINAR NOTÍCIA
if (isset($_GET['apagar']) && intval($_GET['apagar']) > 0) {
    try {
        $db = getDatabaseConnection();
        $stmt = $db->prepare("DELETE FROM noticias WHERE id = :id");
        $stmt->execute([':id' => intval($_GET['apagar'])]);
        $mensagemSucesso = "Notícia eliminada com sucesso!";
    } catch (Exception $e) {
        $mensagemErro = "Erro ao apagar notícia: " . $e->getMessage();
    }
}

// LISTAGEM DE NOTÍCIAS COM PAGINAÇÃO EFICIENTE
$paginaAtual = max(1, intval($_GET['pagina'] ?? 1));
$itensPorPagina = 8;
$offset = ($paginaAtual - 1) * $itensPorPagina;
$totalNoticias = 0;
$noticias = [];

try {
    $db = getDatabaseConnection();
    $totalNoticias = (int) $db->query("SELECT COUNT(*) FROM noticias")->fetchColumn();
    
    // Consulta apenas os campos necessários com LIMIT e OFFSET
    $stmt = $db->prepare("SELECT id, titulo, resumo, categoria, imagem, data_publicacao, destaque FROM noticias ORDER BY id DESC LIMIT :limit OFFSET :offset");
    $stmt->bindValue(':limit', $itensPorPagina, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();
    $noticias = $stmt->fetchAll();
} catch (Exception $e) {}

$totalPaginas = max(1, ceil($totalNoticias / $itensPorPagina));

// EDITAR REGISTO SELECIONADO
$editNoticia = null;
if (isset($_GET['editar']) && intval($_GET['editar']) > 0) {
    try {
        $db = getDatabaseConnection();
        $stmt = $db->prepare("SELECT id, titulo, resumo, conteudo, categoria, imagem, data_publicacao, destaque FROM noticias WHERE id = :id LIMIT 1");
        $stmt->execute([':id' => intval($_GET['editar'])]);
        $editNoticia = $stmt->fetch();
    } catch (Exception $e) {}
}
?>
<!DOCTYPE html>
<html lang="pt-AO">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gestão de Notícias - Cacuaco Digital Admin</title>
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
            <a href="noticias.php" class="px-3 py-1.5 rounded bg-blue-50 text-[#1054A3]">Notícias</a>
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
            
            <!-- LISTA DE NOTÍCIAS -->
            <div class="lg:col-span-7">
                <div class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                    <h1 class="text-xl font-bold text-slate-900 mb-4">Notícias & Comunicados Publicados</h1>
                    
                    <div class="space-y-4">
                        <?php if (empty($noticias)): ?>
                            <p class="text-xs text-slate-500 py-4">Nenhuma notícia registada no sistema.</p>
                        <?php endif; ?>
                        <?php foreach ($noticias as $item): ?>
                            <div class="p-4 rounded-xl border border-slate-200 bg-slate-50 flex justify-between items-start gap-4">
                                <div class="flex items-start gap-3">
                                    <?php if (!empty($item['imagem'])): ?>
                                        <img src="<?php echo htmlspecialchars(str_starts_with($item['imagem'], 'http') ? $item['imagem'] : '../' . ltrim($item['imagem'], '/')); ?>" 
                                             alt="Capa" 
                                             loading="lazy" 
                                             width="72" 
                                             height="54" 
                                             class="w-18 h-14 object-cover rounded-lg border border-slate-200 shrink-0 bg-slate-200">
                                    <?php endif; ?>
                                    <div>
                                        <div class="flex items-center gap-2 text-[10px] text-slate-500 mb-1">
                                            <span class="px-2 py-0.5 rounded bg-blue-100 text-[#1054A3] font-bold"><?php echo htmlspecialchars($item['categoria']); ?></span>
                                            <span><?php echo date('d/m/Y', strtotime($item['data_publicacao'])); ?></span>
                                            <?php if ($item['destaque']): ?>
                                                <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">Destaque</span>
                                            <?php endif; ?>
                                        </div>
                                        <h3 class="font-bold text-slate-900 text-sm"><?php echo htmlspecialchars($item['titulo']); ?></h3>
                                        <p class="text-xs text-slate-600 line-clamp-2 mt-1"><?php echo htmlspecialchars($item['resumo']); ?></p>
                                    </div>
                                </div>
                                <div class="flex items-center gap-1 shrink-0">
                                    <a href="noticias.php?editar=<?php echo $item['id']; ?>" class="p-2 rounded bg-blue-100 text-[#1054A3] hover:bg-blue-200 font-bold text-xs"><i class="fa-solid fa-pen"></i></a>
                                    <a href="noticias.php?apagar=<?php echo $item['id']; ?>" onclick="return confirm('Tem a certeza que deseja eliminar esta notícia?');" class="p-2 rounded bg-red-100 text-red-700 hover:bg-red-200 font-bold text-xs"><i class="fa-solid fa-trash"></i></a>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>

                    <!-- PAGINAÇÃO EFICIENTE -->
                    <?php if ($totalPaginas > 1): ?>
                        <div class="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
                            <span class="text-slate-500">Página <?php echo $paginaAtual; ?> de <?php echo $totalPaginas; ?> (Total: <?php echo $totalNoticias; ?> notícias)</span>
                            <div class="flex gap-2">
                                <?php if ($paginaAtual > 1): ?>
                                    <a href="noticias.php?pagina=<?php echo $paginaAtual - 1; ?>" class="px-3 py-1.5 rounded-lg border border-slate-300 font-bold hover:bg-slate-100">Anterior</a>
                                <?php endif; ?>
                                <?php if ($paginaAtual < $totalPaginas): ?>
                                    <a href="noticias.php?pagina=<?php echo $paginaAtual + 1; ?>" class="px-3 py-1.5 rounded-lg bg-[#1054A3] text-white font-bold hover:bg-blue-700">Seguinte</a>
                                <?php endif; ?>
                            </div>
                        </div>
                    <?php endif; ?>
                </div>
            </div>

            <!-- FORMULÁRIO DE NOTÍCIA -->
            <div class="lg:col-span-5">
                <div class="bg-white rounded-2xl border border-slate-200 shadow-lg p-6 sticky top-20">
                    <h2 class="text-lg font-bold text-slate-900 mb-4">
                        <?php echo $editNoticia ? 'Editar Notícia' : 'Publicar Nova Notícia'; ?>
                    </h2>

                    <form action="noticias.php" method="POST" enctype="multipart/form-data" class="space-y-4">
                        <input type="hidden" name="salvar_noticia" value="1">
                        <input type="hidden" name="id" value="<?php echo $editNoticia['id'] ?? 0; ?>">

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Título da Notícia *</label>
                            <input type="text" name="titulo" required value="<?php echo htmlspecialchars($editNoticia['titulo'] ?? ''); ?>" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none focus:border-blue-600">
                        </div>

                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Categoria</label>
                                <select name="categoria" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none">
                                    <option value="Geral" <?php echo ($editNoticia['categoria'] ?? '') === 'Geral' ? 'selected' : ''; ?>>Geral</option>
                                    <option value="Saúde" <?php echo ($editNoticia['categoria'] ?? '') === 'Saúde' ? 'selected' : ''; ?>>Saúde</option>
                                    <option value="Educação" <?php echo ($editNoticia['categoria'] ?? '') === 'Educação' ? 'selected' : ''; ?>>Educação</option>
                                    <option value="Infraestruturas" <?php echo ($editNoticia['categoria'] ?? '') === 'Infraestruturas' ? 'selected' : ''; ?>>Infraestruturas</option>
                                    <option value="Economia" <?php echo ($editNoticia['categoria'] ?? '') === 'Economia' ? 'selected' : ''; ?>>Economia</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1">Data</label>
                                <input type="date" name="data_publicacao" value="<?php echo $editNoticia['data_publicacao'] ?? date('Y-m-d'); ?>" class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none">
                            </div>
                        </div>

                        <div class="p-3 bg-blue-50/60 rounded-xl border border-blue-100 space-y-2">
                            <label class="block text-xs font-bold text-[#1054A3]">Upload de Imagem (Otimização Automática WebP)</label>
                            <input type="file" name="foto_arquivo" accept="image/jpeg,image/png,image/webp" class="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#1054A3] file:text-white hover:file:bg-blue-700">
                            <p class="text-[11px] text-slate-500">O servidor comprime, redimensiona para WebP leve e salva em <code class="text-blue-700 font-mono">uploads/noticias/</code>, gravando apenas o caminho no MySQL (sem base64).</p>
                            
                            <div class="pt-2 border-t border-blue-100">
                                <label class="block text-[11px] font-medium text-slate-600 mb-1">Ou caminho/URL existente:</label>
                                <input type="text" name="imagem" value="<?php echo htmlspecialchars($editNoticia['imagem'] ?? ''); ?>" placeholder="uploads/noticias/... ou https://..." class="w-full p-2 rounded-lg border border-slate-300 text-xs outline-none bg-white">
                            </div>
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Resumo Curto *</label>
                            <textarea name="resumo" rows="2" required class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none"><?php echo htmlspecialchars($editNoticia['resumo'] ?? ''); ?></textarea>
                        </div>

                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Conteúdo Completo *</label>
                            <textarea name="conteudo" rows="6" required class="w-full p-2.5 rounded-lg border border-slate-300 text-xs outline-none"><?php echo htmlspecialchars($editNoticia['conteudo'] ?? ''); ?></textarea>
                        </div>

                        <div class="flex items-center gap-2">
                            <input type="checkbox" name="destaque" id="destaque" <?php echo !empty($editNoticia['destaque']) ? 'checked' : ''; ?> class="rounded text-blue-600">
                            <label for="destaque" class="text-xs font-bold text-slate-700">Colocar na Página Inicial (Destaque)</label>
                        </div>

                        <button type="submit" class="w-full py-3 bg-[#1054A3] hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors">
                            <?php echo $editNoticia ? 'Guardar Alterações' : 'Publicar Notícia'; ?>
                        </button>
                    </form>
                </div>
            </div>

        </div>

    </main>

</body>
</html>
