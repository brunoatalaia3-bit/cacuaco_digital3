<?php
$pageTitle = "O Município de Cacuaco";
require_once __DIR__ . '/includes/header.php';
?>

<div class="bg-gradient-to-r from-[#0A3266] to-[#1054A3] text-white py-12 px-4">
    <div class="max-w-7xl mx-auto">
        <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight">O Município de Cacuaco</h1>
        <p class="text-blue-100 mt-2 text-sm sm:text-base">História, Geografia, Economia e os Distritos Urbanos do Município.</p>
    </div>
</div>

<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        <div class="lg:col-span-8 space-y-8">
            <div class="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                <h2 class="text-2xl font-bold text-slate-900 mb-4 border-b border-slate-100 pb-3">Apresentação Geral</h2>
                <p class="text-slate-700 leading-relaxed mb-4 text-sm sm:text-base">
                    O Município de Cacuaco é uma das maiores e mais dinâmicas circunscrições territoriais da Província de Luanda. Banhado pelo Oceano Atlântico, combina uma forte tradição piscatória e agrícola com um vertiginoso crescimento urbano e industrial.
                </p>
                <p class="text-slate-700 leading-relaxed text-sm sm:text-base">
                    Com mais de 1,2 milhões de habitantes, Cacuaco desempenha um papel estratégico no abastecimento e desenvolvimento económico da capital angolana, articulando zonas industriais no Kicolo e Mulenvos com polos agrícolas no Funda e centros urbanos modernos como a Centralidade do Sequele.
                </p>
            </div>

            <!-- DISTRITOS URBANOS -->
            <div class="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                <h2 class="text-2xl font-bold text-slate-900 mb-6 border-b border-slate-100 pb-3">Divisão Político-Administrativa (Distritos Urbanos)</h2>
                
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    
                    <div class="p-5 rounded-xl bg-slate-50 border border-slate-200">
                        <div class="flex items-center gap-2 mb-2">
                            <i class="fa-solid fa-city text-[#1054A3]"></i>
                            <h3 class="font-bold text-slate-900">Distrito Urbano do Kicolo</h3>
                        </div>
                        <p class="text-xs text-slate-600">Importante polo comercial e demográfico, albergando grandes mercados e unidades fabris.</p>
                    </div>

                    <div class="p-5 rounded-xl bg-slate-50 border border-slate-200">
                        <div class="flex items-center gap-2 mb-2">
                            <i class="fa-solid fa-landmark text-[#1054A3]"></i>
                            <h3 class="font-bold text-slate-900">Distrito Urbano de Cacuaco Sede</h3>
                        </div>
                        <p class="text-xs text-slate-600">Centro administrativo do município, caracterizado pela orla marítima, pesca artesanal e edifícios públicos.</p>
                    </div>

                    <div class="p-5 rounded-xl bg-slate-50 border border-slate-200">
                        <div class="flex items-center gap-2 mb-2">
                            <i class="fa-solid fa-wheat-awn text-[#1054A3]"></i>
                            <h3 class="font-bold text-slate-900">Distrito Urbano do Funda</h3>
                        </div>
                        <p class="text-xs text-slate-600">Zona maioritariamente agrícola, rica em recursos hídricos (lagoas) e produção de hortícolas.</p>
                    </div>

                    <div class="p-5 rounded-xl bg-slate-50 border border-slate-200">
                        <div class="flex items-center gap-2 mb-2">
                            <i class="fa-[#1054A3] fa-solid fa-building-user text-[#1054A3]"></i>
                            <h3 class="font-bold text-slate-900">Distrito Urbano do Sequele</h3>
                        </div>
                        <p class="text-xs text-slate-600">Acomoda a Centralidade do Sequele, modelo habitacional moderno com infraestruturas sociais integradas.</p>
                    </div>

                    <div class="p-5 rounded-xl bg-slate-50 border border-slate-200 sm:col-span-2">
                        <div class="flex items-center gap-2 mb-2">
                            <i class="fa-solid fa-industry text-[#1054A3]"></i>
                            <h3 class="font-bold text-slate-900">Distrito Urbano dos Mulenvos de Baixo</h3>
                        </div>
                        <p class="text-xs text-slate-600">Zona de acentuada expansão residencial e industrial, ligando Cacuaco ao município de Viana.</p>
                    </div>

                </div>
            </div>
        </div>

        <!-- SIDEBAR DE INFORMAÇÕES -->
        <div class="lg:col-span-4 space-y-6">
            <div class="bg-blue-900 text-white p-6 rounded-2xl shadow-md">
                <h3 class="font-bold text-lg mb-3 flex items-center gap-2">
                    <i class="fa-solid fa-bullseye text-amber-400"></i> Visão & Missão
                </h3>
                <p class="text-xs text-blue-100 leading-relaxed mb-4">
                    Garantir uma administração pública transparente, eficiente e próxima do cidadão, promovendo o desenvolvimento sustentável e a melhoria da qualidade de vida de todos os cacoenses.
                </p>
            </div>

            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 class="font-bold text-slate-900 text-base mb-4 border-b border-slate-100 pb-2">Ficha Técnica do Município</h3>
                <ul class="space-y-3 text-xs text-slate-600">
                    <li class="flex justify-between border-b border-slate-100 pb-2">
                        <span class="font-semibold text-slate-800">Província:</span>
                        <span>Luanda</span>
                    </li>
                    <li class="flex justify-between border-b border-slate-100 pb-2">
                        <span class="font-semibold text-slate-800">Superfície:</span>
                        <span>571 km²</span>
                    </li>
                    <li class="flex justify-between border-b border-slate-100 pb-2">
                        <span class="font-semibold text-slate-800">Clima:</span>
                        <span>Tropical Seco</span>
                    </li>
                    <li class="flex justify-between border-b border-slate-100 pb-2">
                        <span class="font-semibold text-slate-800">Padroeira:</span>
                        <span>Nossa Senhora da Muxima</span>
                    </li>
                </ul>
            </div>
        </div>

    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
