<?php
$pageTitle = "Página Inicial";
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/includes/header.php';

// Busca notícias recentes no MySQL
$noticias = [];
try {
    $db = getDatabaseConnection();
    $stmt = $db->query("SELECT * FROM noticias ORDER BY destaque DESC, data_publicacao DESC LIMIT 3");
    $noticias = $stmt->fetchAll();
} catch (Exception $e) {
    // Caso a conexão ainda não tenha sido configurada no InfinityFree
}
?>

<!-- BANNER HERO PRINCIPAL IDÊNTICO AO REACT -->
<section class="relative bg-gradient-to-b from-[#1054A3] via-[#1054A3] to-[#0D3F7C] text-white py-16 md:py-24 px-4 overflow-hidden text-center shadow-lg">
    <div class="max-w-4xl mx-auto relative z-10 space-y-6 flex flex-col items-center">
        
        <!-- BADGE INSTITUCIONAL -->
        <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold tracking-wider text-amber-300 uppercase shadow-sm">
            <i class="fa-solid fa-wand-magic-sparkles text-amber-400"></i> PORTAL OFICIAL DA ADMINISTRAÇÃO DE CACUACO
        </div>

        <!-- TÍTULO PRINCIPAL -->
        <h1 class="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white leading-tight">
            Bem-vindo ao Cacuaco Digital
        </h1>

        <!-- SUBTÍTULO DESCRITIVO -->
        <p class="text-blue-100 text-base sm:text-lg md:text-xl leading-relaxed max-w-3xl font-normal">
            O portal oficial que aproxima os cidadãos dos serviços da Administração Municipal de Cacuaco. Encontre com facilidade informações sobre escolas, saúde, licenças e comércio.
        </p>
        
        <!-- BOTÕES DE AÇÃO -->
        <div class="flex flex-wrap justify-center gap-4 pt-4">
            <a href="servicos.php" class="px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm sm:text-base shadow-lg shadow-amber-900/20 transition-all transform hover:-translate-y-0.5 flex items-center gap-2">
                Explorar Serviços
            </a>
            <a href="contactos.php" class="px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-bold text-sm sm:text-base border border-white/30 transition-all flex items-center gap-2">
                Contactar Administração
            </a>
        </div>

    </div>
</section>

<!-- CAIXA DE CONSULTA RÁPIDA DE PROTOCOLO FLUTUANTE -->
<section class="max-w-4xl mx-auto px-4 -mt-8 relative z-20">
    <div class="bg-white rounded-2xl p-6 sm:p-8 text-slate-800 shadow-2xl border border-slate-200">
        <div class="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-blue-50 text-[#1054A3] flex items-center justify-center font-bold text-lg">
                    <i class="fa-solid fa-barcode"></i>
                </div>
                <div>
                    <h2 class="font-bold text-slate-900 text-base">Consulta Rápida de Protocolo</h2>
                    <p class="text-xs text-slate-500">Insira o código do protocolo ou BI do cidadão</p>
                </div>
            </div>
            <a href="cmpc.php" class="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-lg border border-red-200 flex items-center gap-1.5">
                <i class="fa-solid fa-shield-halved"></i> Alertas CMPC
            </a>
        </div>

        <form action="contactos.php" method="GET" class="flex flex-col sm:flex-row gap-3">
            <input type="hidden" name="acao" value="consultar">
            <div class="relative flex-grow">
                <input type="text" name="q" required placeholder="Ex: PROT-2026-123456 ou 009876543LA042" class="w-full px-4 py-3.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#1054A3] focus:border-[#1054A3] outline-none text-sm pr-10">
                <i class="fa-solid fa-search absolute right-3.5 top-4 text-slate-400"></i>
            </div>
            <button type="submit" class="py-3.5 px-6 rounded-xl bg-[#1054A3] hover:bg-blue-800 text-white font-bold text-sm shadow-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap">
                Verificar Estado <i class="fa-solid fa-arrow-right"></i>
            </button>
        </form>
    </div>
</section>

<!-- PAINEL DE ACESSO RÁPIDO AOS SERVIÇOS -->
<section class="py-12 bg-white border-b border-slate-200">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="text-center max-w-2xl mx-auto mb-10">
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Serviços e Atendimento ao Munícipe</h2>
            <p class="text-slate-600 text-sm mt-1">Aceda rapidamente aos principais canais administrativos do Município de Cacuaco</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            <a href="contactos.php" class="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-500 hover:shadow-xl transition-all group">
                <div class="w-12 h-12 rounded-xl bg-blue-100 text-[#1054A3] flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                    <i class="fa-solid fa-file-signature"></i>
                </div>
                <h3 class="font-bold text-slate-900 text-base mb-2 group-hover:text-[#1054A3] transition-colors">Atendimento & Protocolo</h3>
                <p class="text-xs text-slate-600 leading-relaxed">Envio de solicitações, reclamações e pedidos de informação formal à Administração.</p>
            </a>

            <a href="servicos.php#cadastramento" class="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-500 hover:shadow-xl transition-all group">
                <div class="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                    <i class="fa-solid fa-store"></i>
                </div>
                <h3 class="font-bold text-slate-900 text-base mb-2 group-hover:text-emerald-700 transition-colors">Cadastramento Comercial</h3>
                <p class="text-xs text-slate-600 leading-relaxed">Registo legal de estabelecimentos comerciais, microempresas e vendedores locais.</p>
            </a>

            <a href="cmpc.php" class="p-6 rounded-2xl bg-red-50/50 border border-red-200 hover:border-red-500 hover:shadow-xl transition-all group">
                <div class="w-12 h-12 rounded-xl bg-red-100 text-red-700 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                    <i class="fa-solid fa-shield-halved"></i>
                </div>
                <h3 class="font-bold text-slate-900 text-base mb-2 group-hover:text-red-700 transition-colors">Proteção Civil (CMPC)</h3>
                <p class="text-xs text-slate-600 leading-relaxed">Comissão Municipal de Proteção Civil: denúncia de riscos, cheias e alertas de emergência.</p>
            </a>

            <a href="contactos.php#agendamento" class="p-6 rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-500 hover:shadow-xl transition-all group">
                <div class="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform">
                    <i class="fa-solid fa-calendar-check"></i>
                </div>
                <h3 class="font-bold text-slate-900 text-base mb-2 group-hover:text-purple-700 transition-colors">Agendamento Presencial</h3>
                <p class="text-xs text-slate-600 leading-relaxed">Marque um atendimento presencial nos gabinetes e direções municipais sem filas.</p>
            </a>

        </div>
    </div>
</section>

<!-- SEÇÃO DE NOTÍCIAS RECENTES -->
<section class="py-16 bg-slate-50">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-10">
            <div>
                <span class="text-xs font-bold text-[#1054A3] uppercase tracking-wider block mb-1">Informação Oficial</span>
                <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Notícias e Comunicados de Cacuaco</h2>
            </div>
            <a href="noticias.php" class="text-sm font-bold text-[#1054A3] hover:text-blue-800 mt-2 sm:mt-0 flex items-center gap-1">
                Ver Todas as Notícias <i class="fa-solid fa-arrow-right"></i>
            </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            <?php if (!empty($noticias)): ?>
                <?php foreach ($noticias as $item): ?>
                    <article class="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col">
                        <?php if (!empty($item['imagem'])): ?>
                            <img src="<?php echo htmlspecialchars($item['imagem']); ?>" alt="<?php echo htmlspecialchars($item['titulo']); ?>" class="w-full h-48 object-cover">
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
                                Ler artigo completo <i class="fa-solid fa-angle-right text-xs"></i>
                            </a>
                        </div>
                    </article>
                <?php endforeach; ?>
            <?php else: ?>
                <div class="col-span-3 bg-white p-8 rounded-2xl text-center border border-slate-200 text-slate-500">
                    <p class="font-medium">Nenhuma notícia publicada no momento. Aguarde atualizações.</p>
                </div>
            <?php endif; ?>
        </div>
    </div>
</section>

<!-- ESTATÍSTICAS E DADOS MUNICIPAIS -->
<section class="py-16 bg-[#0A3266] text-white">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            
            <div class="p-6 rounded-xl bg-white/5 border border-white/10">
                <div class="text-3xl sm:text-4xl font-black text-amber-400 mb-2">5</div>
                <div class="text-sm font-semibold text-slate-200">Distritos Urbanos</div>
                <div class="text-xs text-slate-400 mt-1">Kicolo, Sede, Funda, Sequele, Mulenvos</div>
            </div>

            <div class="p-6 rounded-xl bg-white/5 border border-white/10">
                <div class="text-3xl sm:text-4xl font-black text-amber-400 mb-2">+1.2M</div>
                <div class="text-sm font-semibold text-slate-200">Habitantes</div>
                <div class="text-xs text-slate-400 mt-1">População Estimada</div>
            </div>

            <div class="p-6 rounded-xl bg-white/5 border border-white/10">
                <div class="text-3xl sm:text-4xl font-black text-amber-400 mb-2">120+</div>
                <div class="text-sm font-semibold text-slate-200">Escolas Públicas</div>
                <div class="text-xs text-slate-400 mt-1">Ensino Primário e Secundário</div>
            </div>

            <div class="p-6 rounded-xl bg-white/5 border border-white/10">
                <div class="text-3xl sm:text-4xl font-black text-amber-400 mb-2">100%</div>
                <div class="text-sm font-semibold text-slate-200">Atendimento Digital</div>
                <div class="text-xs text-slate-400 mt-1">Atendimento ao Munícipe</div>
            </div>

        </div>
    </div>
</section>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
