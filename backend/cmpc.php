<?php
$pageTitle = "CMPC - Proteção Civil";
require_once __DIR__ . '/config/database.php';

$mensagemSucesso = '';
$mensagemErro = '';
$numProtocoloCmpc = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['ocorrencia_cmpc'])) {
    $nome       = trim($_POST['nome'] ?? 'Cidadão CMPC');
    $telefone   = trim($_POST['telefone'] ?? '');
    $distrito   = trim($_POST['distrito'] ?? 'Sede');
    $bairro     = trim($_POST['bairro'] ?? '');
    $tipoRisco  = trim($_POST['tipo_risco'] ?? 'Inundação / Cheias');
    $descricao  = trim($_POST['descricao'] ?? '');

    if (empty($telefone) || empty($descricao)) {
        $mensagemErro = "O telefone de contacto e a descrição do incidente são obrigatórios.";
    } else {
        $numProtocoloCmpc = "CMPC-" . date('Y') . "-" . sprintf("%06d", rand(1, 999999));
        try {
            $db = getDatabaseConnection();
            $sql = "INSERT INTO protocolos 
                    (numero_protocolo, cidadao_nome, cidadao_telefone, distrito, bairro, tipo_pedido, categoria, prioridade, assunto, descricao, estado)
                    VALUES 
                    (:num, :nome, :tel, :dist, :bairro, 'Ocorrência de Emergência', 'CMPC - Proteção Civil', 'Urgente', :assunto, :desc, 'Submetido')";
            $stmt = $db->prepare($sql);
            $stmt->execute([
                ':num'     => $numProtocoloCmpc,
                ':nome'    => $nome,
                ':tel'     => $telefone,
                ':dist'    => $distrito,
                ':bairro'  => $bairro,
                ':assunto' => "Alerta CMPC: {$tipoRisco} em {$distrito}",
                ':desc'    => $descricao
            ]);

            $mensagemSucesso = "Ocorrência registada e encaminhada de imediato à equipa de turno do CMPC!";
        } catch (Exception $e) {
            $mensagemErro = "Erro ao encaminhar alerta: " . $e->getMessage();
        }
    }
}

require_once __DIR__ . '/includes/header.php';
?>

<div class="bg-gradient-to-r from-red-900 via-red-800 to-slate-900 text-white py-12 px-4 border-b-4 border-amber-500">
    <div class="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-700/80 text-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
                <i class="fa-solid fa-shield-halved"></i> Comissão Municipal de Proteção Civil
            </div>
            <h1 class="text-3xl sm:text-4xl font-black tracking-tight">CMPC - Proteção Civil & Prevenção de Riscos</h1>
            <p class="text-red-100 text-sm sm:text-base mt-1">Canal direto de alerta contra cheias, desabamentos e emergências no Cacuaco.</p>
        </div>

        <div class="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 text-center flex-shrink-0">
            <span class="text-xs text-red-200 block font-semibold uppercase">Linha Directa 24H/7:</span>
            <span class="text-2xl sm:text-3xl font-black text-amber-400">113 / 115 / 116</span>
        </div>
    </div>
</div>

<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

    <?php if ($mensagemSucesso): ?>
        <div class="mb-8 p-6 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800">
            <div class="flex items-center gap-3 font-bold text-lg mb-1">
                <i class="fa-solid fa-[#1054A3] fa-circle-check text-emerald-600"></i> Alerta Registado com Sucesso!
            </div>
            <p class="text-sm"><?php echo htmlspecialchars($mensagemSucesso); ?></p>
            <div class="mt-3 font-mono font-bold text-red-700 text-base">
                Protocolo CMPC: <?php echo htmlspecialchars($numProtocoloCmpc); ?>
            </div>
        </div>
    <?php endif; ?>

    <?php if ($mensagemErro): ?>
        <div class="mb-8 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
            <?php echo htmlspecialchars($mensagemErro); ?>
        </div>
    <?php endif; ?>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        <!-- FORMULÁRIO DE OCORRÊNCIA CMPC -->
        <div class="lg:col-span-7">
            <div class="bg-white p-8 rounded-2xl border border-red-200 shadow-sm">
                <h2 class="text-xl font-extrabold text-slate-900 mb-2 flex items-center gap-2">
                    <i class="fa-solid fa-triangle-exclamation text-red-600"></i> Reportar Ocorrência / Risco Imediato
                </h2>
                <p class="text-xs text-slate-500 mb-6">Utilize este formulário para notificar a equipa técnica do CMPC sobre situações de perigo iminente.</p>

                <form action="cmpc.php" method="POST" class="space-y-4">
                    <input type="hidden" name="ocorrencia_cmpc" value="1">

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Nome (Opcional)</label>
                            <input type="text" name="nome" placeholder="O seu nome" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-red-500 outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Telefone de Contacto *</label>
                            <input type="tel" name="telefone" required placeholder="Ex: 923 000 000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-red-500 outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Distrito Urbano *</label>
                            <select name="distrito" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-red-500 outline-none">
                                <option value="Kicolo">Kicolo</option>
                                <option value="Cacuaco Sede">Cacuaco Sede</option>
                                <option value="Funda">Funda</option>
                                <option value="Sequele">Sequele</option>
                                <option value="Mulenvos de Baixo">Mulenvos de Baixo</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1">Bairro / Ponto de Referência</label>
                            <input type="text" name="bairro" placeholder="Ex: Bairro Boavista, perto da paragem" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-red-500 outline-none">
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Tipo de Risco / Emergência *</label>
                        <select name="tipo_risco" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-red-500 outline-none">
                            <option value="Acumulação de Águas de Chuva / Alagamento">Acumulação de Águas de Chuva / Alagamento</option>
                            <option value="Inundação de Residências">Inundação de Residências</option>
                            <option value="Risco de Desabamento de Vedações / Casas">Risco de Desabamento de Vedações / Casas</option>
                            <option value="Obstrução de Valas de Drenagem">Obstrução de Valas de Drenagem</option>
                            <option value="Queda de Postes Elétricos / Cabos Soltos">Queda de Postes Elétricos / Cabos Soltos</option>
                            <option value="Outro Incidente Grave">Outro Incidente Grave</option>
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1">Descrição Detalhada do Incidente *</label>
                        <textarea name="descricao" rows="4" required placeholder="Descreva o que está a acontecer para podermos enviar os meios adequados..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-red-500 outline-none"></textarea>
                    </div>

                    <button type="submit" class="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm shadow-md transition-colors flex items-center justify-center gap-2">
                        <i class="fa-solid fa-bullhorn"></i> Enviar Alerta Urgente ao CMPC
                    </button>
                </form>
            </div>
        </div>

        <!-- RECOMENDAÇÕES E TELEFONES ÚTEIS -->
        <div class="lg:col-span-5 space-y-6">
            <div class="bg-amber-50 border border-amber-200 p-6 rounded-2xl">
                <h3 class="font-bold text-amber-900 text-base mb-3 flex items-center gap-2">
                    <i class="fa-solid fa-lightbulb text-amber-600"></i> Medidas de Segurança em Época de Chuvas
                </h3>
                <ul class="space-y-2 text-xs text-amber-900/80 leading-relaxed">
                    <li class="flex items-start gap-2"><i class="fa-solid fa-check text-amber-600 mt-0.5"></i> Mantenha limpas as sarjetas e caleiras das residências.</li>
                    <li class="flex items-start gap-2"><i class="fa-solid fa-check text-amber-600 mt-0.5"></i> Não atire lixo nas valas de drenagem pluvial.</li>
                    <li class="flex items-start gap-2"><i class="fa-solid fa-check text-amber-600 mt-0.5"></i> Desligue aparelhos elétricos durante trovoadas intensas.</li>
                    <li class="flex items-start gap-2"><i class="fa-solid fa-check text-amber-600 mt-0.5"></i> Evite atravessar zonas com águas acumuladas com correnteza.</li>
                </ul>
            </div>

            <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 class="font-bold text-slate-900 text-base mb-4 border-b border-slate-100 pb-2">Contactos de Emergência no Município</h3>
                <div class="space-y-3 text-xs">
                    <div class="p-3 bg-slate-50 rounded-lg flex justify-between items-center">
                        <span class="font-bold text-slate-800">Serviço de Proteção Civil:</span>
                        <span class="font-mono font-bold text-red-600">113 / 115</span>
                    </div>
                    <div class="p-3 bg-slate-50 rounded-lg flex justify-between items-center">
                        <span class="font-bold text-slate-800">Polícia Nacional (Cacuaco):</span>
                        <span class="font-mono font-bold text-[#1054A3]">111</span>
                    </div>
                    <div class="p-3 bg-slate-50 rounded-lg flex justify-between items-center">
                        <span class="font-bold text-slate-800">INEM / Ambulância:</span>
                        <span class="font-mono font-bold text-emerald-600">116</span>
                    </div>
                </div>
            </div>
        </div>

    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
