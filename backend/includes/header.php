<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}
$paginaAtual = basename($_SERVER['PHP_SELF']);
?>
<!DOCTYPE html>
<html lang="pt-AO" class="scroll-smooth">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo isset($pageTitle) ? $pageTitle . ' - ' : ''; ?>Administração Municipal de Cacuaco</title>
    <meta name="description" content="Portal Oficial da Administração Municipal de Cacuaco - Governo da Província de Luanda, Angola">
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
        body { font-family: 'Inter', sans-serif; }
    </style>
</head>
<body class="bg-slate-50 text-slate-800 antialiased flex flex-col min-h-screen">

    <!-- BARRA SUPERIOR DE GOVERNO -->
    <div class="bg-[#0A3266] text-white text-xs py-2 px-4 shadow-sm border-b border-blue-900/40">
        <div class="max-w-7xl mx-auto flex justify-between items-center">
            <div class="flex items-center gap-3 font-medium">
                <span>Governo da República de Angola</span>
                <span class="text-blue-300">|</span>
                <span>Província de Luanda</span>
            </div>
            <div class="flex items-center gap-4 text-slate-200">
                <span class="text-xs text-blue-200 font-medium">Cacuaco - Município Real</span>
                <span class="text-blue-300">|</span>
                <a href="admin/login.php" class="hover:text-white transition-colors flex items-center gap-1">
                    <i class="fa-solid fa-lock text-xs"></i> Área Restrita
                </a>
            </div>
        </div>
    </div>

    <!-- CABEÇALHO PRINCIPAL E NAVEGAÇÃO -->
    <header class="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-xs">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <div class="flex items-center justify-between">
                
                <!-- LOGO E TÍTULO COM SVG OFICIAL -->
                <a href="index.php" class="flex items-center gap-3 select-none group">
                    <div class="w-12 h-12 flex-shrink-0 drop-shadow-sm group-hover:scale-105 transition-transform">
                        <svg viewBox="0 0 120 120" class="w-full h-full" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <linearGradient id="crest-sky-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stop-color="#D32F2F" />
                                    <stop offset="35%" stop-color="#F57C00" />
                                    <stop offset="70%" stop-color="#FBC02D" />
                                    <stop offset="100%" stop-color="#FFF59D" />
                                </linearGradient>
                                <linearGradient id="crest-sea-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stop-color="#4E2300" />
                                    <stop offset="50%" stop-color="#6D3200" />
                                    <stop offset="100%" stop-color="#1E0B00" />
                                </linearGradient>
                                <radialGradient id="crest-sun-glow" cx="50%" cy="50%" r="50%">
                                    <stop offset="0%" stop-color="#FFFFFF" />
                                    <stop offset="40%" stop-color="#FFEE58" stop-opacity="0.95" />
                                    <stop offset="75%" stop-color="#F57C00" stop-opacity="0.5" />
                                    <stop offset="100%" stop-color="#E64A19" stop-opacity="0" />
                                </radialGradient>
                                <path id="crest-text-path-top" d="M 14,60 A 46,46 0 0,1 106,60" fill="none" />
                                <path id="crest-text-path-bottom" d="M 106,60 A 46.5,46.5 0 0,1 14,60" fill="none" />
                            </defs>
                            <circle cx="60" cy="60" r="57" fill="#0D47A1" stroke="#FFD54F" stroke-width="1.25" />
                            <circle cx="60" cy="60" r="54" fill="none" stroke="#FFFFFF" stroke-width="1" />
                            <circle cx="60" cy="60" r="51.5" fill="none" stroke="#FFFFFF" stroke-width="0.5" stroke-dasharray="1.5 1.5" opacity="0.6" />
                            <mask id="crest-inner-mask">
                                <circle cx="60" cy="60" r="41" fill="#FFFFFF" />
                            </mask>
                            <g mask="url(#crest-inner-mask)">
                                <rect x="18" y="18" width="84" height="42" fill="url(#crest-sky-grad)" />
                                <rect x="18" y="60" width="84" height="42" fill="url(#crest-sea-grad)" />
                                <circle cx="60" cy="60" r="22" fill="url(#crest-sun-glow)" />
                                <circle cx="60" cy="55" r="5" fill="#FFFFFF" />
                                <path d="M 18,98 L 28,82 L 38,80 L 46,84 L 54,83 L 68,83 L 76,79 L 84,82 L 92,85 L 102,98 Z" fill="#1C0E05" />
                                <path d="M 43,83 C 43,78 46,78 46,83 L 46,101 M 49,83 C 49,78 52,78 52,83 L 52,101 M 55,82 C 55,77 58,77 58,82 L 58,101 M 62,82 C 62,77 65,77 65,82 L 65,101 M 68,83 C 68,78 71,78 71,83 L 71,101 M 74,83 C 74,78 77,78 77,83 L 77,101" stroke="#1C0A00" stroke-width="1.5" stroke-linecap="round" />
                                <path d="M 33,55 C 33,51 87,51 87,55 L 87,70 C 87,74 33,74 33,70 Z" fill="#F4D03F" stroke="#1C0A00" stroke-width="1.5" />
                                <path d="M 33,55 C 33,49 87,49 87,55 Z" fill="#CBB035" stroke="#1C0A00" stroke-width="1.5" />
                                <text x="60" y="65" fill="#1C0A00" font-size="11" font-weight="900" text-anchor="middle">cacuaco</text>
                            </g>
                            <circle cx="60" cy="60" r="41.5" fill="none" stroke="#FFD54F" stroke-width="1.25" />
                            <text font-family="sans-serif" font-weight="900" font-size="5.3" fill="#FFFFFF" letter-spacing="0.8">
                                <textPath href="#crest-text-path-top" startOffset="50%" text-anchor="middle">ADMINISTRAÇÃO MUNICIPAL DE CACUACO</textPath>
                            </text>
                            <text font-family="sans-serif" font-weight="900" font-size="5.3" fill="#FFFFFF" letter-spacing="0.8">
                                <textPath href="#crest-text-path-bottom" startOffset="50%" text-anchor="middle">CACUACO - MUNICÍPIO REAL</textPath>
                            </text>
                        </svg>
                    </div>
                    <div class="flex flex-col">
                        <h1 class="font-black text-slate-900 text-sm sm:text-base leading-tight tracking-tight uppercase group-hover:text-[#1054A3] transition-colors">
                            Adm. Municipal de Cacuaco
                        </h1>
                        <p class="text-xs text-slate-500 font-semibold">Cacuaco Digital</p>
                    </div>
                </a>

                <!-- NAV DESKTOP -->
                <nav class="hidden lg:flex items-center gap-1">
                    <a href="index.php" class="px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors <?php echo $paginaAtual == 'index.php' ? 'bg-blue-50 text-[#1054A3]' : 'text-slate-700 hover:bg-slate-100 hover:text-[#1054A3]'; ?>">
                        Início
                    </a>
                    <a href="sobre.php" class="px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors <?php echo $paginaAtual == 'sobre.php' ? 'bg-blue-50 text-[#1054A3]' : 'text-slate-700 hover:bg-slate-100 hover:text-[#1054A3]'; ?>">
                        O Município
                    </a>
                    <a href="administracao.php" class="px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors <?php echo $paginaAtual == 'administracao.php' ? 'bg-blue-50 text-[#1054A3]' : 'text-slate-700 hover:bg-slate-100 hover:text-[#1054A3]'; ?>">
                        Administração
                    </a>
                    <a href="servicos.php" class="px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors <?php echo $paginaAtual == 'servicos.php' ? 'bg-blue-50 text-[#1054A3]' : 'text-slate-700 hover:bg-slate-100 hover:text-[#1054A3]'; ?>">
                        Serviços
                    </a>
                    <a href="noticias.php" class="px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors <?php echo $paginaAtual == 'noticias.php' ? 'bg-blue-50 text-[#1054A3]' : 'text-slate-700 hover:bg-slate-100 hover:text-[#1054A3]'; ?>">
                        Notícias
                    </a>
                    <a href="cmpc.php" class="px-3.5 py-2 rounded-lg text-sm font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors flex items-center gap-1.5 ml-1">
                        <i class="fa-solid fa-shield-halved text-red-600"></i> CMPC
                    </a>
                    <a href="contactos.php" class="px-4 py-2 rounded-lg text-sm font-bold bg-[#1054A3] text-white hover:bg-blue-800 transition-colors shadow-sm ml-2">
                        Fale Connosco
                    </a>
                </nav>

                <!-- BOTÃO MOBILE / BUSCA -->
                <div class="flex items-center gap-2">
                    <a href="contactos.php#consultar" class="p-2 text-slate-600 hover:text-[#1054A3] rounded-lg" title="Pesquisar">
                        <i class="fa-solid fa-magnifying-glass text-lg"></i>
                    </a>
                    <button id="mobile-menu-btn" class="lg:hidden p-2 text-slate-700 hover:text-blue-700 rounded-lg focus:outline-none">
                        <i class="fa-solid fa-bars text-2xl"></i>
                    </button>
                </div>
            </div>
        </div>

        <!-- MENU MOBILE -->
        <div id="mobile-menu" class="hidden md:hidden bg-white border-b border-slate-200 px-4 pt-2 pb-4 space-y-2">
            <a href="index.php" class="block px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1054A3]">Início</a>
            <a href="sobre.php" class="block px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1054A3]">O Município</a>
            <a href="administracao.php" class="block px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1054A3]">Administração</a>
            <a href="servicos.php" class="block px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1054A3]">Serviços</a>
            <a href="noticias.php" class="block px-3 py-2 rounded-md font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1054A3]">Notícias</a>
            <a href="cmpc.php" class="block px-3 py-2 rounded-md font-bold text-red-700 bg-red-50">CMPC - Proteção Civil</a>
            <a href="contactos.php" class="block px-3 py-2 rounded-md font-bold bg-[#1054A3] text-white text-center">Fale Connosco / Protocolo</a>
        </div>
    </header>

    <script>
        document.getElementById('mobile-menu-btn')?.addEventListener('click', function() {
            document.getElementById('mobile-menu')?.classList.toggle('hidden');
        });
    </script>

    <!-- CONTEÚDO PRINCIPAL DA PÁGINA -->
    <main class="flex-grow">
