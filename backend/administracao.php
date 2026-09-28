<?php
$pageTitle = "Administração Municipal";
require_once __DIR__ . '/includes/header.php';
?>

<div class="bg-gradient-to-r from-[#0A3266] to-[#1054A3] text-white py-12 px-4">
    <div class="max-w-7xl mx-auto">
        <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight">Administração Municipal</h1>
        <p class="text-blue-100 mt-2 text-sm sm:text-base">Estrutura Orgânica, Gabinete do Administrador e Direções Municipais.</p>
    </div>
</div>

<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    
    <!-- LIDERANÇA -->
    <div class="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm mb-12">
        <div class="flex flex-col md:flex-row items-center gap-8">
            <div class="w-32 h-32 rounded-2xl bg-slate-200 flex items-center justify-center text-slate-400 text-5xl font-bold flex-shrink-0 border-2 border-blue-600">
                <i class="fa-solid fa-user-tie"></i>
            </div>
            <div>
                <span class="px-3 py-1 rounded-full bg-blue-50 text-[#1054A3] text-xs font-bold uppercase tracking-wider">Órgão Executivo Municipal</span>
                <h2 class="text-2xl font-black text-slate-900 mt-1">Gabinete do Administrador Municipal</h2>
                <p class="text-slate-600 text-sm mt-2 leading-relaxed">
                    O Administrador Municipal dirige a política de desenvolvimento local, coordena os serviços da administração pública no município e assegura a execução das decisões do Governo Provincial de Luanda.
                </p>
                <div class="mt-4 flex flex-wrap gap-3">
                    <a href="contactos.php#agendamento" class="px-4 py-2 rounded-lg bg-[#1054A3] text-white text-xs font-bold hover:bg-blue-800 transition-colors">
                        Solicitar Audiência / Agendamento
                    </a>
                </div>
            </div>
        </div>
    </div>

    <!-- DIREÇÕES MUNICIPAIS -->
    <h2 class="text-2xl font-bold text-slate-900 mb-6">Direções Municipais & Pelouros</h2>
    
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-500 transition-colors">
            <div class="w-10 h-10 rounded-xl bg-blue-50 text-[#1054A3] flex items-center justify-center text-lg font-bold mb-4">
                <i class="fa-solid fa-graduation-cap"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-1">Direção Municipal da Educação (DME)</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Supervisão da rede de escolas primárias, secundárias e programas de alfabetização municipal.</p>
            <a href="contactos.php?categoria=Educacao" class="text-xs font-bold text-[#1054A3] hover:underline">Solicitar Serviço DME &rarr;</a>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-500 transition-colors">
            <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg font-bold mb-4">
                <i class="fa-solid fa-hospital-user"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-1">Direção Municipal da Saúde (DMS)</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Gestão dos centros de saúde, postos médicos municipais e campanhas de saúde pública.</p>
            <a href="contactos.php?categoria=Saude" class="text-xs font-bold text-emerald-600 hover:underline">Solicitar Serviço DMS &rarr;</a>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-500 transition-colors">
            <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg font-bold mb-4">
                <i class="fa-solid fa-[#1054A3] fa-screwdriver-wrench"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-1">Infraestruturas & Serviços Técnicos (DIT)</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Obras públicas, manutenção de vias, iluminação pública, saneamento e ordenamento urbano.</p>
            <a href="contactos.php?categoria=Infraestruturas" class="text-xs font-bold text-amber-600 hover:underline">Solicitar Serviço DIT &rarr;</a>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-500 transition-colors">
            <div class="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-lg font-bold mb-4">
                <i class="fa-solid fa-shop"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-1">Atividades Económicas & Licenciamento</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Licenciamento comercial, feiras, mercados municipais e apoio ao empreendedorismo.</p>
            <a href="servicos.php#cadastramento" class="text-xs font-bold text-purple-600 hover:underline">Ir para Cadastramento Comercial &rarr;</a>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-500 transition-colors">
            <div class="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center text-lg font-bold mb-4">
                <i class="fa-solid fa-shield-halved"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-1">Comissão de Proteção Civil (CMPC)</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Prevenção e socorro em episódios de cheias, alagamentos e riscos ambientais.</p>
            <a href="cmpc.php" class="text-xs font-bold text-red-600 hover:underline">Ver Alertas e Ocorrências &rarr;</a>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-500 transition-colors">
            <div class="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center text-lg font-bold mb-4">
                <i class="fa-solid fa-bullhorn"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-1">Gabinete de Comunicação Social</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Relações públicas, transparência governamental, imprensa e publicação de comunicados.</p>
            <a href="noticias.php" class="text-xs font-bold text-slate-700 hover:underline">Ler Comunicados &rarr;</a>
        </div>

    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
