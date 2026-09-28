    </main>

    <!-- RODAPÉ MUNICIPAL -->
    <footer class="bg-slate-900 text-slate-300 border-t-4 border-[#1054A3] mt-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
                
                <!-- COLUNA 1: IDENTIDADE -->
                <div>
                    <div class="flex items-center gap-3 mb-4">
                        <div class="w-10 h-10 rounded-lg bg-[#1054A3] flex items-center justify-center text-white font-bold text-lg">
                            <i class="fa-solid fa-landmark"></i>
                        </div>
                        <h2 class="font-extrabold text-white text-lg">CACUACO <span class="text-blue-400">DIGITAL</span></h2>
                    </div>
                    <p class="text-xs text-slate-400 leading-relaxed mb-4">
                        Portal Oficial de Serviços e Atendimento da Administração Municipal de Cacuaco. Província de Luanda, República de Angola.
                    </p>
                    <div class="flex gap-3 text-slate-400">
                        <a href="#" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-blue-600 hover:text-white flex items-center justify-center transition-colors"><i class="fa-brands fa-facebook-f"></i></a>
                        <a href="#" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-blue-400 hover:text-white flex items-center justify-center transition-colors"><i class="fa-brands fa-twitter"></i></a>
                        <a href="#" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-red-600 hover:text-white flex items-center justify-center transition-colors"><i class="fa-brands fa-youtube"></i></a>
                    </div>
                </div>

                <!-- COLUNA 2: NAVEGAÇÃO RÁPIDA -->
                <div>
                    <h3 class="text-white font-bold text-sm uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">Links Rápidos</h3>
                    <ul class="space-y-2 text-xs">
                        <li><a href="index.php" class="hover:text-white transition-colors flex items-center gap-1.5"><i class="fa-solid fa-angle-right text-blue-500"></i> Página Inicial</a></li>
                        <li><a href="sobre.php" class="hover:text-white transition-colors flex items-center gap-1.5"><i class="fa-solid fa-angle-right text-blue-500"></i> O Município de Cacuaco</a></li>
                        <li><a href="administracao.php" class="hover:text-white transition-colors flex items-center gap-1.5"><i class="fa-solid fa-angle-right text-blue-500"></i> Orgãos Municipais</a></li>
                        <li><a href="servicos.php" class="hover:text-white transition-colors flex items-center gap-1.5"><i class="fa-solid fa-angle-right text-blue-500"></i> Licenciamento e Serviços</a></li>
                        <li><a href="noticias.php" class="hover:text-white transition-colors flex items-center gap-1.5"><i class="fa-solid fa-angle-right text-blue-500"></i> Notícias e Imprensa</a></li>
                    </ul>
                </div>

                <!-- COLUNA 3: ATENDIMENTO & CMPC -->
                <div>
                    <h3 class="text-white font-bold text-sm uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">Cidadaia & Apoio</h3>
                    <ul class="space-y-2 text-xs">
                        <li><a href="contactos.php" class="hover:text-white transition-colors flex items-center gap-1.5"><i class="fa-solid fa-headset text-blue-400"></i> Fale Connosco & Protocolo</a></li>
                        <li><a href="contactos.php#consultar" class="hover:text-white transition-colors flex items-center gap-1.5"><i class="fa-solid fa-magnifying-glass text-blue-400"></i> Consultar Estado do Pedido</a></li>
                        <li><a href="cmpc.php" class="hover:text-white transition-colors flex items-center gap-1.5 text-red-400 font-medium"><i class="fa-solid fa-shield-halved text-red-500"></i> Proteção Civil (CMPC)</a></li>
                        <li><a href="admin/login.php" class="hover:text-white transition-colors flex items-center gap-1.5"><i class="fa-solid fa-user-lock text-slate-400"></i> Portal do Funcionário</a></li>
                    </ul>
                </div>

                <!-- COLUNA 4: CONTACTOS DE EMERGÊNCIA -->
                <div>
                    <h3 class="text-white font-bold text-sm uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">Linhas Directas</h3>
                    <div class="space-y-3 text-xs">
                        <div class="p-3 rounded-lg bg-slate-800/80 border border-slate-700">
                            <span class="text-slate-400 block mb-0.5">Sede da Administração:</span>
                            <span class="text-white font-semibold">Vila de Cacuaco, Luanda - Angola</span>
                        </div>
                        <div class="p-3 rounded-lg bg-red-950/40 border border-red-900/60 text-red-200">
                            <span class="font-bold block text-red-400"><i class="fa-solid fa-triangle-exclamation"></i> Emergências Municipais:</span>
                            <span class="font-bold text-lg text-white">113 / 115 / 116</span>
                        </div>
                    </div>
                </div>

            </div>

            <!-- COPYRIGHT -->
            <div class="border-t border-slate-800 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
                <p>&copy; <?php echo date('Y'); ?> Administração Municipal de Cacuaco. Todos os direitos reservados.</p>
                <p class="text-slate-500">Governo Provincial de Luanda - República de Angola</p>
            </div>
        </div>
    </footer>

</body>
</html>
