<?php
$pageTitle = "Serviços & Cadastramento Comercial";
require_once __DIR__ . '/config/database.php';

$mensagemSucesso = '';
$mensagemErro = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['cadastramento_comercial'])) {
    $razaoSocial   = trim($_POST['razao_social'] ?? '');
    $nomeComercial = trim($_POST['nome_comercial'] ?? '');
    $nif           = trim($_POST['nif'] ?? '');
    $ramoAtividade = trim($_POST['ramo_atividade'] ?? '');
    $distrito      = trim($_POST['distrito'] ?? '');
    $bairro        = trim($_POST['bairro'] ?? '');
    $endereco      = trim($_POST['endereco'] ?? '');
    $telefone      = trim($_POST['telefone'] ?? '');
    $email         = trim($_POST['email'] ?? '');

    if (empty($razaoSocial) || empty($nif) || empty($telefone)) {
        $mensagemErro = "A Razão Social, o NIF e o Telefone são campos obrigatórios.";
    } else {
        try {
            $db = getDatabaseConnection();
            $sql = "INSERT INTO cadastramentos_comerciais 
                    (razao_social, nome_comercial, nif, ramo_atividade, distrito, bairro, endereco, telefone, email, estado)
                    VALUES 
                    (:razao, :nome, :nif, :ramo, :dist, :bairro, :end, :tel, :email, 'Pendente')";
            $stmt = $db->prepare($sql);
            $stmt->execute([
                ':razao'  => $razaoSocial,
                ':nome'   => $nomeComercial ?: $razaoSocial,
                ':nif'    => $nif,
                ':ramo'   => $ramoAtividade,
                ':dist'   => $distrito,
                ':bairro' => $bairro,
                ':end'    => $endereco,
                ':tel'    => $telefone,
                ':email'  => $email
            ]);

            $mensagemSucesso = "Cadastramento Comercial submetido com sucesso! A Direção das Atividades Económicas procederá à análise dos dados.";
        } catch (Exception $e) {
            $mensagemErro = "Erro ao submeter cadastramento: " . $e->getMessage();
        }
    }
}

require_once __DIR__ . '/includes/header.php';
?>

<div class="bg-gradient-to-r from-[#0A3266] to-[#1054A3] text-white py-12 px-4">
    <div class="max-w-7xl mx-auto">
        <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight">Serviços Municipais & Licenciamento</h1>
        <p class="text-blue-100 mt-2 text-sm sm:text-base">Guia de Serviços Públicos e Cadastramento Comercial do Município.</p>
    </div>
</div>

<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

    <?php if ($mensagemSucesso): ?>
        <div class="mb-8 p-6 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800">
            <h3 class="font-bold text-lg mb-1"><i class="fa-solid fa-check-circle"></i> Registo Efetuado!</h3>
            <p class="text-sm"><?php echo htmlspecialchars($mensagemSucesso); ?></p>
        </div>
    <?php endif; ?>

    <?php if ($mensagemErro): ?>
        <div class="mb-8 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
            <?php echo htmlspecialchars($mensagemErro); ?>
        </div>
    <?php endif; ?>

    <!-- CATÁLOGO DE SERVIÇOS -->
    <h2 class="text-2xl font-bold text-slate-900 mb-6">Catálogo de Serviços Disponíveis</h2>
    
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        
        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div class="w-10 h-10 rounded-xl bg-blue-100 text-[#1054A3] flex items-center justify-center font-bold text-lg mb-3">
                <i class="fa-solid fa-id-card"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-2">Atestados e Certidões</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Emissão de Atestado de Residência, Atestado de Pobreza e Certidões Administrativas.</p>
            <a href="contactos.php?tipo=Atestado" class="text-xs font-bold text-[#1054A3] hover:underline">Requerer Atestado &rarr;</a>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div class="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-lg mb-3">
                <i class="fa-solid fa-store"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-2">Licença Comercial / Alvará</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Licenciamento de estabelecimentos comerciais, bancadas de mercado e serviços.</p>
            <a href="#cadastramento" class="text-xs font-bold text-purple-700 hover:underline">Ir para Cadastramento &rarr;</a>
        </div>

        <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg mb-3">
                <i class="fa-solid fa-compass-drafting"></i>
            </div>
            <h3 class="font-bold text-slate-900 text-base mb-2">Licença de Obra e Construção</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">Aprovação de projetos de construção, obras de remodelação e vedações de terrenos.</p>
            <a href="contactos.php?categoria=Infraestruturas" class="text-xs font-bold text-emerald-700 hover:underline">Solicitar Licença de Obra &rarr;</a>
        </div>

    </div>

    <!-- FORMULÁRIO DE CADASTRAMENTO COMERCIAL -->
    <div id="cadastramento" class="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        <div class="max-w-3xl">
            <span class="px-3 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-bold uppercase tracking-wider">Direção das Atividades Económicas</span>
            <h2 class="text-2xl font-black text-slate-900 mt-2 mb-1">Cadastramento Comercial Municipal</h2>
            <p class="text-xs text-slate-500 mb-6">Registe o seu negócio no portal municipal para obter a licença e cadastramento oficial.</p>

            <form action="servicos.php#cadastramento" method="POST" class="space-y-4">
                <input type="hidden" name="cadastramento_comercial" value="1">

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Razão Social / Nome da Empresa *</label>
                        <input type="text" name="razao_social" required placeholder="Ex: Comercial Cacuaco, Lda" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Nome Comercial / Nome Fantasia</label>
                        <input type="text" name="nome_comercial" placeholder="Ex: Loja do Povo" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">NIF (Número de Identificação Fiscal) *</label>
                        <input type="text" name="nif" required placeholder="Ex: 5001234567" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Ramo de Atividade *</label>
                        <select name="ramo_atividade" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                            <option value="Comércio a Retalho">Comércio a Retalho</option>
                            <option value="Comércio a Grosso">Comércio a Grosso</option>
                            <option value="Prestação de Serviços">Prestação de Serviços</option>
                            <option value="Restauração e Hotelaria">Restauração e Hotelaria</option>
                            <option value="Oficina e Indústria Ligeira">Oficina e Indústria Ligeira</option>
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Distrito Urbano *</label>
                        <select name="distrito" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                            <option value="Cacuaco Sede">Cacuaco Sede</option>
                            <option value="Kicolo">Kicolo</option>
                            <option value="Funda">Funda</option>
                            <option value="Sequele">Sequele</option>
                            <option value="Mulenvos de Baixo">Mulenvos de Baixo</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Bairro *</label>
                        <input type="text" name="bairro" required placeholder="Ex: Bairro Boavista" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Telefone da Empresa *</label>
                        <input type="tel" name="telefone" required placeholder="Ex: 923 000 000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">E-mail da Empresa</label>
                        <input type="email" name="email" placeholder="contacto@empresa.co.ao" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-bold text-slate-700 mb-1">Endereço Físico / Localização Exata</label>
                    <textarea name="endereco" rows="2" placeholder="Rua, número do estabelecimento, pontos de referência..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none"></textarea>
                </div>

                <button type="submit" class="w-full py-3.5 rounded-xl bg-[#1054A3] hover:bg-blue-800 text-white font-bold text-sm shadow-md transition-colors flex items-center justify-center gap-2">
                    <i class="fa-solid fa-file-export"></i> Submeter Cadastramento Comercial
                </button>
            </form>
        </div>
    </div>

</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
