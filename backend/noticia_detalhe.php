<?php
require_once __DIR__ . '/config/database.php';

$id = $_GET['id'] ?? 0;
$noticia = null;

try {
    $db = getDatabaseConnection();
    $stmt = $db->prepare("SELECT * FROM noticias WHERE id = :id");
    $stmt->execute([':id' => $id]);
    $noticia = $stmt->fetch();
} catch (Exception $e) {
    // BD erro
}

if (!$noticia) {
    header('Location: noticias.php');
    exit;
}

$pageTitle = $noticia['titulo'];
require_once __DIR__ . '/includes/header.php';
?>

<div class="bg-slate-100 border-b border-slate-200 py-4 px-4 text-xs text-slate-600">
    <div class="max-w-4xl mx-auto flex items-center gap-2">
        <a href="index.php" class="hover:text-[#1054A3]">Início</a>
        <span>/</span>
        <a href="noticias.php" class="hover:text-[#1054A3]">Notícias</a>
        <span>/</span>
        <span class="text-slate-900 font-medium truncate"><?php echo htmlspecialchars($noticia['titulo']); ?></span>
    </div>
</div>

<article class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <div class="mb-6">
        <div class="flex items-center gap-3 text-xs text-slate-500 mb-3">
            <span class="px-3 py-1 rounded-full bg-blue-100 text-[#1054A3] font-bold uppercase tracking-wider"><?php echo htmlspecialchars($noticia['categoria']); ?></span>
            <span>•</span>
            <span>Publicado a <?php echo date('d/m/Y', strtotime($noticia['data_publicacao'])); ?></span>
            <span>•</span>
            <span>Autor: <?php echo htmlspecialchars($noticia['autor']); ?></span>
        </div>
        <h1 class="text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight"><?php echo htmlspecialchars($noticia['titulo']); ?></h1>
    </div>

    <?php if (!empty($noticia['imagem'])): ?>
        <img src="<?php echo htmlspecialchars($noticia['imagem']); ?>" alt="<?php echo htmlspecialchars($noticia['titulo']); ?>" class="w-full max-h-[450px] object-cover rounded-2xl shadow-md mb-8">
    <?php endif; ?>

    <div class="p-6 sm:p-8 bg-white rounded-2xl border border-slate-200 shadow-sm leading-relaxed text-slate-800 space-y-4 text-sm sm:text-base">
        <p class="font-semibold text-slate-900 text-lg border-b border-slate-100 pb-4 mb-4">
            <?php echo htmlspecialchars($noticia['resumo']); ?>
        </p>
        <div>
            <?php echo nl2br(htmlspecialchars($noticia['conteudo'])); ?>
        </div>
    </div>

    <div class="mt-8 pt-6 border-t border-slate-200 flex justify-between items-center text-xs">
        <a href="noticias.php" class="font-bold text-[#1054A3] hover:underline flex items-center gap-1">
            <i class="fa-solid fa-arrow-left"></i> Voltar à lista de notícias
        </a>
        <button onclick="window.print()" class="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 transition-colors">
            <i class="fa-solid fa-print"></i> Imprimir Notícia
        </button>
    </div>
</article>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
