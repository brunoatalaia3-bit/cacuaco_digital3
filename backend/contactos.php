<?php
$pageTitle = "Fale Connosco & Protocolo";
require_once __DIR__ . '/config/database.php';

$mensagemSucesso = '';
$mensagemErro = '';
$protocoloGerado = null;
$resultadosBusca = null;

// PROCESSAMENTO DO FORMULÁRIO DE NOVO PROTOCOLO
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['acao_protocolo'])) {
    $nome       = trim($_POST['cidadao_nome'] ?? '');
    $email      = trim($_POST['cidadao_email'] ?? '');
    $telefone   = trim($_POST['cidadao_telefone'] ?? '');
    $bi         = trim($_POST['bi'] ?? '');
    $distrito   = trim($_POST['distrito'] ?? 'Sede');
    $bairro     = trim($_POST['bairro'] ?? 'Não especificado');
    $tipoPedido = trim($_POST['tipo_pedido'] ?? 'Pedido de Informação');
    $categoria  = trim($_POST['categoria'] ?? 'Geral');
    $prioridade = trim($_POST['prioridade'] ?? 'Média');
    $assunto    = trim($_POST['assunto'] ?? '');
    $descricao  = trim($_POST['descricao'] ?? '');

    if (empty($assunto) || empty($descricao) || empty($nome) || empty($telefone)) {
        $mensagemErro = "Por favor preencha todos os campos obrigatórios (Nome, Telefone, Assunto e Descrição).";
    } else {
        $prefix = (strpos(strtoupper($categoria), 'CMPC') !== false) ? 'CMPC' : 'PROT';
        $ano = date('Y');
        $rand = sprintf("%06d", rand(1, 999999));
        $numProt = "{$prefix}-{$ano}-{$rand}";

        try {
            $db = getDatabaseConnection();
            $sql = "INSERT INTO protocolos 
                    (numero_protocolo, cidadao_nome, cidadao_email, cidadao_telefone, bi, distrito, bairro, tipo_pedido, categoria, prioridade, assunto, descricao, estado)
                    VALUES 
                    (:num, :nome, :email, :tel, :bi, :distrito, :bairro, :tipo, :cat, :prio, :assunto, :desc, 'Submetido')";
            $stmt = $db->prepare($sql);
            $stmt->execute([
                ':num'      => $numProt,
                ':nome'     => $nome,
                ':email'    => $email,
                ':tel'      => $telefone,
                ':bi'       => $bi,
                ':distrito' => $distrito,
                ':bairro'   => $bairro,
                ':tipo'     => $tipoPedido,
                ':cat'      => $categoria,
                ':prio'     => $prioridade,
                ':assunto'  => $assunto,
                ':desc'     => $descricao
            ]);

            $mensagemSucesso = "Solicitação registada com sucesso!";
            $protocoloGerado = $numProt;
        } catch (Exception $e) {
            $mensagemErro = "Erro ao guardar no banco de dados: " . $e->getMessage();
        }
    }
}

// PROCESSAMENTO DE BUSCA DE PROTOCOLO
if (isset($_GET['q']) && !empty($_GET['q'])) {
    $termo = trim($_GET['q']);
    try {
        $db = getDatabaseConnection();
        $stmt = $db->prepare("SELECT * FROM protocolos WHERE numero_protocolo = :t OR bi = :t ORDER BY id DESC LIMIT 5");
        $stmt->execute([':t' => $termo]);
        $resultadosBusca = $stmt->fetchAll();
    } catch (Exception $e) {
        $mensagemErro = "Erro ao efetuar busca: " . $e->getMessage();
    }
}

// PROCESSAMENTO DE AGENDAMENTO PRESENCIAL
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['acao_agendamento'])) {
    $agNome  = trim($_POST['nome_cidadao'] ?? '');
    $agTel   = trim($_POST['telefone'] ?? '');
    $agEmail = trim($_POST['email'] ?? '');
    $agBi    = trim($_POST['bi'] ?? '');
    $agDep   = trim($_POST['departamento'] ?? 'Gabinete do Administrador');
    $agData  = trim($_POST['data_agendamento'] ?? '');
    $agHora  = trim($_POST['hora_agendamento'] ?? '09:00');
    $agAss   = trim($_POST['assunto'] ?? '');

    if (!empty($agNome) && !empty($agTel) && !empty($agData)) {
        try {
            $db = getDatabaseConnection();
            $stmt = $db->prepare("INSERT INTO agendamentos (nome_cidadao, telefone, email, bi, departamento, data_agendamento, hora_agendamento, assunto, estado) VALUES (:n, :t, :e, :bi, :dep, :d, :h, :a, 'Pendente')");
            $stmt->execute([
                ':n' => $agNome, ':t' => $agTel, ':e' => $agEmail, ':bi' => $agBi,
                ':dep' => $agDep, ':d' => $agData, ':h' => $agHora, ':a' => $agAss
            ]);
            $mensagemSucesso = "Agendamento presencial solicitado com sucesso! O nosso gabinete entrará em contacto.";
        } catch (Exception $e) {
            $mensagemErro = "Erro ao registar agendamento: " . $e->getMessage();
        }
    }
}

require_once __DIR__ . '/includes/header.php';
?>

<div class="bg-gradient-to-r from-[#0A3266] to-[#1054A3] text-white py-12 px-4">
    <div class="max-w-7xl mx-auto">
        <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight">Fale Connosco & Atendimento ao Cidadão</h1>
        <p class="text-blue-100 mt-2 text-sm sm:text-base">Submissão e Acompanhamento de Protocolos e Agendamentos Presenciais.</p>
    </div>
</div>

<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

    <!-- ALERTAS -->
    <?php if ($mensagemSucesso): ?>
        <div class="mb-8 p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-4">
            <div class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xl flex-shrink-0">
                <i class="fa-solid fa-check"></i>
            </div>
            <div>
                <h3 class="font-bold text-lg mb-1">Operação Concluída</h3>
                <p class="text-sm"><?php echo htmlspecialchars($mensagemSucesso); ?></p>
                <?php if ($protocoloGerado): ?>
                    <div class="mt-3 p-3 bg-white rounded-xl border border-emerald-300 font-mono text-base font-bold text-[#1054A3] inline-block">
                        Código do Protocolo: <?php echo htmlspecialchars($protocoloGerado); ?>
                    </div>
                    <p class="text-xs text-slate-500 mt-2">Guarde este número para acompanhar o estado do seu processo nesta página.</p>
                <?php endif; ?>
            </div>
        </div>
    <?php endif; ?>

    <?php if ($mensagemErro): ?>
        <div class="mb-8 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium flex items-center gap-3">
            <i class="fa-solid fa-circle-exclamation text-red-600 text-xl"></i>
            <span><?php echo htmlspecialchars($mensagemErro); ?></span>
        </div>
    <?php endif; ?>

    <!-- MÓDULO DE CONSULTA DE PROTOCOLO -->
    <div id="consultar" class="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm mb-12">
        <h2 class="text-xl font-bold text-slate-900 mb-2 flex items-center gap-2">
            <i class="fa-solid fa-magnifying-glass text-[#1054A3]"></i> Consultar Estado do Pedido ou Processo
        </h2>
        <p class="text-xs text-slate-500 mb-6">Digite o número de protocolo (ex: PROT-2026-123456) ou o BI registado.</p>

        <form action="contactos.php#consultar" method="GET" class="flex flex-col sm:flex-row gap-3">
            <input type="text" name="q" value="<?php echo htmlspecialchars($_GET['q'] ?? ''); ?>" required placeholder="Exemplo: PROT-2026-881234 ou 001234567LA032" class="flex-grow px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#1054A3] outline-none text-sm">
            <button type="submit" class="px-6 py-3 rounded-xl bg-[#1054A3] hover:bg-blue-800 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2">
                <i class="fa-solid fa-[#1054A3] fa-search"></i> Pesquisar
            </button>
        </form>

        <!-- RESULTADOS DA BUSCA -->
        <?php if ($resultadosBusca !== null): ?>
            <div class="mt-8 border-t border-slate-100 pt-6">
                <h3 class="font-bold text-slate-900 text-sm mb-4">Resultados Encontrados (<?php echo count($resultadosBusca); ?>):</h3>
                <?php if (empty($resultadosBusca)): ?>
                    <p class="text-xs text-slate-500 italic bg-slate-50 p-4 rounded-xl">Nenhum protocolo encontrado com o código fornecido.</p>
                <?php else: ?>
                    <div class="space-y-4">
                        <?php foreach ($resultadosBusca as $prot): ?>
                            <div class="p-5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                <div>
                                    <div class="flex items-center gap-2">
                                        <span class="font-mono font-bold text-sm text-[#1054A3]"><?php echo htmlspecialchars($prot['numero_protocolo']); ?></span>
                                        <span class="px-2.5 py-0.5 rounded-full text-xs font-bold 
                                            <?php echo $prot['estado'] === 'Concluído' ? 'bg-emerald-100 text-emerald-800' : ($prot['estado'] === 'Em Análise' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'); ?>">
                                            <?php echo htmlspecialchars($prot['estado']); ?>
                                        </span>
                                    </div>
                                    <h4 class="font-bold text-slate-900 text-sm mt-1"><?php echo htmlspecialchars($prot['assunto']); ?></h4>
                                    <p class="text-xs text-slate-500 mt-0.5">Distrito: <?php echo htmlspecialchars($prot['distrito']); ?> | Categoria: <?php echo htmlspecialchars($prot['categoria']); ?></p>
                                    
                                    <?php if (!empty($prot['resposta_admin'])): ?>
                                        <div class="mt-3 p-3 rounded-lg bg-white border border-blue-200 text-xs text-slate-700">
                                            <span class="font-bold text-[#1054A3] block mb-1">Resposta Oficial da Administração:</span>
                                            <?php echo nl2br(htmlspecialchars($prot['resposta_admin'])); ?>
                                        </div>
                                    <?php endif; ?>
                                </div>
                                <span class="text-xs text-slate-400 whitespace-nowrap"><?php echo date('d/m/Y H:i', strtotime($prot['criado_em'])); ?></span>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>
        <?php endif; ?>
    </div>

    <!-- FORMULÁRIO DE NOVA SOLICITAÇÃO -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        <div class="lg:col-span-8">
            <div class="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                <h2 class="text-xl font-bold text-slate-900 mb-1">Submeter Nova Solicitação / Reclamação</h2>
                <p class="text-xs text-slate-500 mb-6">Preencha o formulário abaixo para registar formalmente o seu pedido junto da Administração Municipal.</p>

                <form action="contactos.php" method="POST" class="space-y-5">
                    <input type="hidden" name="acao_protocolo" value="1">

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-semibold text-slate-700 mb-1">Nome Completo *</label>
                            <input type="text" name="cidadao_nome" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-700 mb-1">Número do BI</label>
                            <input type="text" name="bi" placeholder="Ex: 001234567LA032" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-semibold text-slate-700 mb-1">Telefone Principal *</label>
                            <input type="tel" name="cidadao_telefone" required placeholder="Ex: 923 000 000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-700 mb-1">E-mail (Opcional)</label>
                            <input type="email" name="cidadao_email" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-semibold text-slate-700 mb-1">Distrito Urbano *</label>
                            <select name="distrito" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                                <option value="Cacuaco Sede">Cacuaco Sede</option>
                                <option value="Kicolo">Kicolo</option>
                                <option value="Funda">Funda</option>
                                <option value="Sequele">Sequele</option>
                                <option value="Mulenvos de Baixo">Mulenvos de Baixo</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-slate-700 mb-1">Categoria do Pedido *</label>
                            <select name="categoria" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                                <option value="Geral">Geral / Informação</option>
                                <option value="Educacao">Educação e Escolas</option>
                                <option value="Saude">Saúde e Hospitais</option>
                                <option value="Infraestruturas">Infraestruturas e Iluminação</option>
                                <option value="Saneamento">Saneamento e Lixo</option>
                                <option value="CMPC - Proteção Civil">CMPC - Emergência / Proteção Civil</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1">Assunto / Título do Pedido *</label>
                        <input type="text" name="assunto" required placeholder="Resumo em poucas palavras" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none">
                    </div>

                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1">Descrição Detalhada *</label>
                        <textarea name="descricao" rows="4" required placeholder="Explique detalhadamente a sua solicitação ou problema..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-[#1054A3] outline-none"></textarea>
                    </div>

                    <button type="submit" class="w-full py-3.5 rounded-xl bg-[#1054A3] hover:bg-blue-800 text-white font-bold text-sm shadow-md transition-colors flex items-center justify-center gap-2">
                        <i class="fa-solid fa-paper-plane"></i> Enviar Solicitação e Gerar Protocolo
                    </button>
                </form>
            </div>
        </div>

        <!-- FORMULÁRIO DE AGENDAMENTO PRESENCIAL -->
        <div class="lg:col-span-4" id="agendamento">
            <div class="bg-slate-900 text-white p-6 rounded-2xl shadow-md border border-slate-800">
                <h3 class="font-bold text-base mb-1 flex items-center gap-2">
                    <i class="fa-solid fa-calendar-check text-amber-400"></i> Marcar Atendimento Presencial
                </h3>
                <p class="text-xs text-slate-400 mb-4">Agende uma audiência sem filas de espera.</p>

                <form action="contactos.php#agendamento" method="POST" class="space-y-3.5">
                    <input type="hidden" name="acao_agendamento" value="1">
                    
                    <div>
                        <label class="block text-xs font-medium text-slate-300 mb-1">Nome Completo</label>
                        <input type="text" name="nome_cidadao" required class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white outline-none focus:border-blue-500">
                    </div>

                    <div>
                        <label class="block text-xs font-medium text-slate-300 mb-1">Telefone</label>
                        <input type="tel" name="telefone" required class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white outline-none focus:border-blue-500">
                    </div>

                    <div>
                        <label class="block text-xs font-medium text-slate-300 mb-1">Gabinete / Departamento</label>
                        <select name="departamento" class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white outline-none focus:border-blue-500">
                            <option value="Gabinete do Administrador">Gabinete do Administrador</option>
                            <option value="Direção da Educação">Direção da Educação</option>
                            <option value="Direção da Saúde">Direção da Saúde</option>
                            <option value="Serviços Técnicos">Serviços Técnicos / Obras</option>
                        </select>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                        <div>
                            <label class="block text-xs font-medium text-slate-300 mb-1">Data Pretendida</label>
                            <input type="date" name="data_agendamento" required class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white outline-none focus:border-blue-500">
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-slate-300 mb-1">Hora</label>
                            <select name="hora_agendamento" class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white outline-none focus:border-blue-500">
                                <option value="09:00">09:00</option>
                                <option value="10:30">10:30</option>
                                <option value="12:00">12:00</option>
                                <option value="14:00">14:00</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label class="block text-xs font-medium text-slate-300 mb-1">Assunto Breve</label>
                        <input type="text" name="assunto" required class="w-full px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white outline-none focus:border-blue-500">
                    </div>

                    <button type="submit" class="w-full py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-xs transition-colors">
                        Solicitar Agendamento
                    </button>
                </form>
            </div>
        </div>

    </div>
</div>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
