<?php
$pageTitle = "Notícias e Comunicados";
require_once __DIR__ . '/config/database.php';

$categoria = trim($_GET['cat'] ?? '');
$paginaAtual = max(1, intval($_GET['pagina'] ?? 1));
$itensPorPagina = 9;
$offset = ($paginaAtual - 1) * $itensPorPagina;

$noticias = [];
$totalNoticias = 0;

try {
    $db = getDatabaseConnection();
    
    // Contagem otimizada usando índices
    if (!empty($categoria)) {
        $stmtCount = $db->prepare("SELECT COUNT(*) FROM noticias WHERE categoria = :c");
        $stmtCount->execute([':c' => $categoria]);
        $totalNoticias = (int)$stmtCount->fetchColumn();

        // Consulta somente colunas necessárias para listagem
        $stmt = $db->prepare("SELECT id, titulo, resumo, categoria, imagem, data_publicacao FROM noticias WHERE categoria = :c ORDER BY data_publicacao DESC LIMIT :limit OFFSET :offset");
        $stmt->bindValue(':c', $categoria, PDO::PARAM_STR);
        $stmt->bindValue(':limit', $itensPorPagina, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
    } else {
        $totalNoticias = (int)$db->query("SELECT COUNT(*) FROM noticias")->fetchColumn();

        $stmt = $db->prepare("SELECT id, titulo, resumo, categoria, imagem, data_publicacao FROM noticias ORDER BY data_publicacao DESC LIMIT :limit OFFSET :offset");
        $stmt->bindValue(':limit', $itensPorPagina, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        $stmt->execute();
    }
    $noticias = $stmt->fetchAll();
} catch (Exception $e) {
    // Tratamento de contingência
}

$totalPaginas = max(1, ceil($totalNoticias / $itensPorPagina));

require_once __DIR__ . '/includes/header.php';
?>

<div class="bg-gradient-to-r from-[#0A3266] to-[#1054A3] text-white py-12 px-4">
    <div class="max-w-7xl mx-auto">
        <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight">Notícias & Comunicados Oficiais</h1>
        <p class="text-blue-100 mt-2 text-sm sm:text-base">Acompanhe as ações, obras e atividades da Administração Municipal de Cacuaco.</p>
    </div>
</div>

<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

    <!-- FILTROS DE CATEGORIA -->
    <div class="flex flex-wrap gap-2 mb-8">
        <a href="noticias.php" class="px-4 py-2 rounded-xl text-xs font-bold transition-colors <?php echo empty($categoria) ? 'bg-[#1054A3] text-white' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'; ?>">
            Todas as Categorias
        </a>
        <a href="noticias.php?cat=Saúde" class="px-4 py-2 rounded-xl text-xs font-bold transition-colors <?php echo $categoria === 'Saúde' ? 'bg-[#1054A3] text-white' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'; ?>">
            Saúde
        </a>
        <a href="noticias.php?cat=Educação" class="px-4 py-2 rounded-xl text-xs font-bold transition-colors <?php echo $categoria === 'Educação' ? 'bg-[#1054A3] text-white' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'; ?>">
            Educação
        </a>
        <a href="noticias.php?cat=Infraestruturas" class="px-4 py-2 rounded-xl text-xs font-bold transition-colors <?php echo $categoria === 'Infraestruturas' ? 'bg-[#1054A3] text-white' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'; ?>">
            Infraestruturas
        </a>
        <a href="noticias.php?cat=Economia" class="px-4 py-2 rounded-xl text-xs font-bold transition-colors <?php echo $categoria === 'Economia' ? 'bg-[#1054A3] text-white' : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'; ?>">
            Economia & Licenciamento
        </a>
    </div>

    <!-- LISTA DE NOTÍCIAS -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
        <?php if (!empty($noticias)): ?>
            <?php foreach ($noticias as $item): ?>
                <article class="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col">
                    <?php if (!empty($item['imagem'])): ?>
                        <?php 
                            $imgSrc = htmlspecialchars(str_starts_with($item['imagem'], 'http') ? $item['imagem'] : $item['imagem']);
                        ?>
                        <div class="w-full h-48 bg-slate-100 overflow-hidden relative">
                            <img src="<?php echo $imgSrc; ?>" 
                                 alt="<?php echo htmlspecialchars($item['titulo']); ?>" 
                                 loading="lazy" 
                                 decoding="async" 
                                 width="400" 
                                 height="225" 
                                 class="w-full h-48 object-cover transition-transform duration-300 hover:scale-105">
                        </div>
                    <?php else: ?>
                        <div class="w-full h-48 bg-slate-200 flex items-center justify-center text-slate-400">
                            <i class="fa-solid fa-newspaper text-4xl"></i>
                        </div>
                    <?php endif; ?>
                    
                    <div class="p-6 flex-grow flex flex-col justify-between">
                        <div>
                            <div class="flex items-center gap-2 text-xs text-slate-500 mb-2">
                                <span class="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1054A3] font-semibold"><?php echo htmlspecialchars($item['categoria']); ?></span>
                                <span>•</span>
                                <span><?php echo date('d/m/Y', strtotime($item['data_publicacao'])); ?></span>
                            </div>
                            <h3 class="font-bold text-slate-900 text-lg mb-2 leading-snug hover:text-[#1054A3] transition-colors">
                                <a href="noticia_detalhe.php?id=<?php echo $item['id']; ?>"><?php echo htmlspecialchars($item['titulo']); ?></a>
                            </h3>
                            <p class="text-xs text-slate-600 line-clamp-3 mb-4"><?php echo htmlspecialchars($item['resumo']); ?></p>
                        </div>
                        <a href="noticia_detalhe.php?id=<?php echo $item['id']; ?>" class="text-xs font-bold text-[#1054A3] hover:underline inline-flex items-center gap-1">
                            Ler notícia completa <i class="fa-solid fa-angle-right text-xs"></i>
                        </a>
                    </div>
                </article>
            <?php endforeach; ?>
        <?php else: ?>
            <div class="col-span-3 bg-white p-12 rounded-2xl text-center border border-slate-200 text-slate-500">
                <i class="fa-solid fa-newspaper text-4xl mb-3 text-slate-300 block"></i>
                <p class="font-medium text-base">Nenhuma notícia encontrada nesta categoria.</p>
                <a href="noticias.php" class="text-xs font-bold text-[#1054A3] hover:underline mt-2 inline-block">Ver todas as notícias</a>
            </div>
        <?php endif; ?>
    </div>

    <!-- PAGINAÇÃO EFICIENTE -->
    <?php if ($totalPaginas > 1): ?>
        <div class="mt-12 flex items-center justify-between border-t border-slate-200 pt-6">
            <span class="text-xs text-slate-500">Página <?php echo $paginaAtual; ?> de <?php echo $totalPaginas; ?> (<?php echo $totalNoticias; ?> publicações)</span>
            <div class="flex gap-2">
                <?php if ($paginaAtual > 1): ?>
                    <a href="noticias.php?<?php echo http_build_query(array_merge($_GET, ['pagina' => $paginaAtual - 1])); ?>" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold hover:bg-slate-50">Anterior</a>
                <?php endif; ?>
                <?php if ($paginaAtual < $totalPaginas): ?>
                    <a href="noticias.php?<?php echo http_build_query(array_merge($_GET, ['pagina' => $paginaAtual + 1])); ?>" class="px-4 py-2 rounded-xl bg-[#1054A3] text-white text-xs font-bold hover:bg-blue-700">Seguinte</a>
                <?php endif; ?>
            </div>
        </div>
    <?php endif; ?>

</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
