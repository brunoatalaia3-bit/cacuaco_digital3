import React, { useState } from 'react';
import { Store, CheckCircle2, Send, RotateCcw, Download, Smartphone, FileText, ArrowRight } from 'lucide-react';
import { 
  createNewProtocol, 
  ProtocolItem, 
  saveCadastramentoComercial, 
  addComunicadoInstitucional 
} from '../data/municipalStore';
import { addDirecaoEntidade } from '../data/direcoesEntidadesData';
import { apiCriarInstituicao } from '../services/apiConfig';
import { 
  descarregarPdfSeguro, 
  converterProtocoloParaPdfOptions 
} from '../utils/pdfDocumentGenerator';

interface CadastramentoComercialFormProps {
  onCancel?: () => void;
}

export const CadastramentoComercialForm: React.FC<CadastramentoComercialFormProps> = ({ onCancel }) => {
  const [submitted, setSubmitted] = useState(false);
  const [generatedProtocol, setGeneratedProtocol] = useState<ProtocolItem | null>(null);

  // Estados do formulário
  const [cadDenominacao, setCadDenominacao] = useState('');
  const [cadNif, setCadNif] = useState('');
  const [cadObjectoSocial, setCadObjectoSocial] = useState('');
  const [cadInicioActividade, setCadInicioActividade] = useState('');
  const [cadTipoImovel, setCadTipoImovel] = useState('');
  const [cadPagaIp, setCadPagaIp] = useState<'Sim' | 'Não' | ''>('');
  const [cadEpal, setCadEpal] = useState<'Sim' | 'Não' | ''>('');
  const [cadEnde, setCadEnde] = useState<'Sim' | 'Não' | ''>('');
  const [cadRecolhaLixo, setCadRecolhaLixo] = useState<'Sim' | 'Não' | ''>('');
  const [cadEmpresaLixo, setCadEmpresaLixo] = useState('');
  const [cadDistrito, setCadDistrito] = useState('Cacuaco Sede');
  const [cadBairro, setCadBairro] = useState('');
  const [cadRua, setCadRua] = useState('');
  const [cadResponsavel, setCadResponsavel] = useState('');
  const [cadTelefone, setCadTelefone] = useState('');
  const [cadEmail, setCadEmail] = useState('');

  const handleResetCadastramento = () => {
    setCadDenominacao('');
    setCadNif('');
    setCadObjectoSocial('');
    setCadInicioActividade('');
    setCadTipoImovel('');
    setCadPagaIp('');
    setCadEpal('');
    setCadEnde('');
    setCadRecolhaLixo('');
    setCadEmpresaLixo('');
    setCadDistrito('Cacuaco Sede');
    setCadBairro('');
    setCadRua('');
    setCadResponsavel('');
    setCadTelefone('');
    setCadEmail('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cadDenominacao || !cadNif || !cadResponsavel || !cadTelefone) {
      alert('Por favor preencha todos os campos obrigatórios (*).');
      return;
    }

    // Determinar categoria do estabelecimento
    const objLower = (cadObjectoSocial + ' ' + cadTipoImovel + ' ' + cadDenominacao).toLowerCase();
    const cat = 
      objLower.includes('mercado') ? 'mercado' :
      objLower.includes('loja') ? 'loja' :
      objLower.includes('cantina') ? 'cantina' :
      objLower.includes('armaz') ? 'armazem' :
      objLower.includes('restaurante') || objLower.includes('lanchonete') ? 'restaurante' :
      objLower.includes('igreja') ? 'igreja' :
      objLower.includes('empresa') ? 'empresa' : 'loja';

    const catLabel = cat === 'mercado' ? 'Mercado Municipal' : cat === 'cantina' ? 'Cantina' : cat === 'armazem' ? 'Armazém' : cat === 'restaurante' ? 'Restaurante' : cat === 'igreja' ? 'Igreja' : 'Loja Comercial';

    const dadosCriacaoEntidade = {
      tipoEntidade: cat as any,
      nomeEntidade: cadDenominacao,
      sigla: cadDenominacao.slice(0, 8).toUpperCase(),
      distrito: cadDistrito,
      bairro: cadBairro || 'Vila Sede',
      rua: cadRua,
      responsavelNome: cadResponsavel,
      responsavelCargo: 'Titular / Gerente Comercial',
      telefone: cadTelefone,
      email: cadEmail || undefined,
      categoria: catLabel,
      ramoAtividade: cadObjectoSocial || 'Comércio Retalhista',
      nif: cadNif,
      inicioActividade: cadInicioActividade || 'Imediato',
      tipoImovel: cadTipoImovel || 'Imóvel Comercial',
      pagaIp: cadPagaIp || 'Declarado',
      epal: cadEpal || 'Sim',
      ende: cadEnde || 'Sim',
      recolhaLixo: cadRecolhaLixo || 'Sim',
      empresaLixo: cadEmpresaLixo,
      tipoGestao: 'privada' as const,
      cursosOuServicos: [cadObjectoSocial || 'Comércio Retalhista', `Início de Actividade: ${cadInicioActividade || 'N/D'}`],
      infraestruturas: [
        `Imóvel: ${cadTipoImovel || 'Comercial'}`,
        `Imposto Predial (IP): ${cadPagaIp || 'Declarado'}`,
        `Água EPAL: ${cadEpal || 'Sim'}`,
        `Energia ENDE: ${cadEnde || 'Sim'}`,
        `Recolha de Resíduos: ${cadRecolhaLixo || 'Sim'}${cadEmpresaLixo ? ` (${cadEmpresaLixo})` : ''}`
      ],
      observacoesTecnicas: `Ficha cadastral de estabelecimento comercial sob NIF ${cadNif}. Actividade: ${cadObjectoSocial || 'Comércio'}. Requerente: ${cadResponsavel} (${cadTelefone} / ${cadEmail || 'Sem email'}).`
    };

    const created = createNewProtocol({
      cidadaoNome: cadResponsavel,
      cidadaoEmail: cadEmail || undefined,
      cidadaoTelefone: cadTelefone,
      bi: cadNif,
      distrito: cadDistrito,
      bairro: cadBairro || 'N/A',
      tipoPedido: 'Pedido de Serviço',
      categoria: 'Direção de Promoção do Desenvolvimento Económico Integrado',
      prioridade: 'Alta',
      assunto: `Cadastramento & Licenciamento Comercial: ${cadDenominacao}`,
      mensagem: `FICHA DE CADASTRAMENTO DE ESTABELECIMENTO COMERCIAL:
- Denominação Comercial: ${cadDenominacao}
- NIF: ${cadNif}
- Objecto Social: ${cadObjectoSocial}
- Início de Actividade: ${cadInicioActividade || 'Não especificado'}
- Imóvel: ${cadTipoImovel || 'N/D'}
- Imposto Predial: ${cadPagaIp || 'N/D'}
- EPAL (Água): ${cadEpal || 'N/D'}
- ENDE (Energia): ${cadEnde || 'N/D'}
- Recolha de Lixo: ${cadRecolhaLixo || 'N/D'} ${cadEmpresaLixo ? `(${cadEmpresaLixo})` : ''}
- Localização: ${cadDistrito}, Bairro ${cadBairro || 'Vila Sede'}, Rua/Ref: ${cadRua || 'Principal'}
- Responsável: ${cadResponsavel} (${cadTelefone} / ${cadEmail || 'Sem email'})`,
      dadosCriacaoEntidade,
      consentimentoDados: true
    });

    addDirecaoEntidade('promocao', {
      dirId: 'promocao',
      nome: cadDenominacao,
      categoria: cat,
      categoriaLabel: catLabel,
      tipoGestao: 'privada',
      distrito: cadDistrito,
      bairro: cadBairro || 'Vila Sede',
      rua: cadRua || undefined,
      responsavelNome: cadResponsavel,
      responsavelCargo: 'Titular / Gerente',
      telefone: cadTelefone,
      email: cadEmail || undefined,
      status: 'Regularizado',
      indicadorPrincipal: {
        valor: 'Cadastrado',
        rotulo: 'Situação Cadastral'
      },
      servicos: [cadObjectoSocial || 'Comércio Retalhista', 'Registo Comercial Regularizado'],
      infraestruturas: [cadTipoImovel || 'Imóvel Comercial'],
      detalhesTexto: `Estabelecimento comercial cadastrado formalmente sob o NIF ${cadNif}. Início de atividade: ${cadInicioActividade || 'N/D'}.`,
      nifOuAlvara: cadNif
    });

    // 1. Guardar no Firestore na coleção de cadastramentos_comerciais
    saveCadastramentoComercial({
      id: `cad-${Date.now()}`,
      protocolo: created.protocolo,
      razaoSocial: cadDenominacao,
      nomeFantasia: cadDenominacao,
      nif: cadNif,
      ramoAtividade: cadObjectoSocial || 'Comércio Retalhista',
      tipoEstabelecimento: cat,
      distrito: cadDistrito,
      bairro: cadBairro || 'Vila Sede',
      rua: cadRua || '',
      responsavelNome: cadResponsavel,
      telefone: cadTelefone,
      email: cadEmail || '',
      estado: 'Pendente_Validacao',
      dataSubmissao: new Date().toLocaleDateString('pt-PT')
    });

    // 2. Registar no catálogo unificado
    apiCriarInstituicao({
      id: `inst-com-${Date.now()}`,
      nome: cadDenominacao,
      categoria: (cat === 'mercado' ? 'mercado' : cat === 'cantina' ? 'cantina' : cat === 'armazem' ? 'armazem' : 'outra') as any,
      sigla: cadDenominacao.slice(0, 8).toUpperCase(),
      tipo_gestao: 'privada',
      nivel_ensino_ou_especialidade: cadObjectoSocial || 'Comércio e Serviços',
      area_setorial: 'Serviços Municipais',
      distrito: cadDistrito,
      bairro: cadBairro || 'Vila Sede',
      rua: cadRua || '',
      responsavel_nome: cadResponsavel,
      responsavel_cargo: 'Gerente / Proprietário',
      telefone: cadTelefone,
      email: cadEmail || '',
      status_operacional: 'Ativa',
      approval_status: 'Pendente'
    }).catch(() => {});

    // 3. Emitir comunicação por SMS institucional COM O PDF ANEXADO
    addComunicadoInstitucional({
      protocolo: created.protocolo,
      fluxo: 'instituicao_para_direcao',
      canal: 'sms',
      urgencia: 'Prioritária',
      remetenteNome: cadResponsavel,
      remetenteCargo: 'Titular / Gerente Comercial',
      remetenteTelefone: cadTelefone,
      remetenteEmail: cadEmail || undefined,
      destinatarioTipo: 'direcao_setorial',
      destinatarioNome: 'Direção Municipal de Promoção Económica e Desenvolvimento',
      direcaoDestinoId: 'promocao',
      direcaoDestinoNome: 'Direção Municipal de Promoção Económica',
      tipoComunicado: 'SMS de Cadastramento Comercial',
      assunto: `Novo Cadastramento: ${cadDenominacao} (${cat.toUpperCase()})`,
      mensagem: `Estabelecimento "${cadDenominacao}" (NIF: ${cadNif}) submeteu ficha cadastral para o distrito ${cadDistrito}, Bairro ${cadBairro}. Protocolo oficial: ${created.protocolo}.`,
      documentoPdf: created.documentoPdf,
      cidadaoNome: cadResponsavel,
      cidadaoTelefone: cadTelefone,
      cidadaoBairro: cadBairro || 'Cacuaco',
      protocoloOriginal: created.protocolo,
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: cadTelefone
    });

    setGeneratedProtocol(created);
    setSubmitted(true);
  };

  if (submitted && generatedProtocol) {
    const handleDownloadPdf = () => {
      const pdfOpts = converterProtocoloParaPdfOptions(generatedProtocol);
      const pdfNome = generatedProtocol.documentoPdf?.nome || `Ficha_Oficial_${generatedProtocol.protocolo}.pdf`;
      const pdfDataUrl = generatedProtocol.documentoPdf?.dataUrl;
      descarregarPdfSeguro(pdfNome, pdfDataUrl, pdfOpts);
    };

    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm text-center space-y-5 max-w-2xl mx-auto my-4 animate-in fade-in duration-300">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-1">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            Registo Efetuado • Ficha Oficial Emitida
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900">
            Cadastramento Comercial Submetido com Sucesso!
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-lg mx-auto">
            A ficha de cadastramento do estabelecimento <strong className="text-slate-900">{cadDenominacao}</strong> deu entrada formal na Direcção Municipal de Promoção do Desenvolvimento Económico Integrado.
          </p>
        </div>

        {/* CÓDIGO DO PROTOCOLO */}
        <div className="bg-slate-50 border-2 border-dashed border-[#0F52BA]/30 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Número Oficial de Protocolo
          </span>
          <div className="font-mono font-black text-[#0F52BA] text-xl sm:text-2xl tracking-wide">
            {generatedProtocol.protocolo}
          </div>
          <p className="text-[11px] text-slate-500">
            Guarde este código para acompanhar o processo presencialmente ou na consulta de protocolos do portal.
          </p>
        </div>

        {/* ALERTA DE NOTIFICAÇÃO SMS */}
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 text-left text-xs text-emerald-900 flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="space-y-1 flex-1">
            <div className="flex items-center justify-between">
              <strong className="font-extrabold text-emerald-950">Notificação por SMS Emitida</strong>
              <span className="text-[10px] font-mono bg-white px-2 py-0.2 rounded text-emerald-700 font-bold border border-emerald-200">
                Unitel • Entregue
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-emerald-800">
              Uma mensagem SMS de confirmação com os dados da ficha e o número de protocolo foi enviada para o seu contacto <strong className="font-mono text-emerald-950">{cadTelefone}</strong>.
            </p>
          </div>
        </div>

        {/* TRATAMENTO E ORIENTAÇÃO AO MUNÍCIPE */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-xs text-slate-700 space-y-2">
          <strong className="font-extrabold text-slate-900 block flex items-center gap-1.5 text-xs">
            <Store className="w-4 h-4 text-[#0F52BA]" />
            Próximos Passos & Tratamento Administrativo:
          </strong>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            1. A Direção Municipal de Promoção Económica procederá à verificação da conformidade do NIF e da morada informada.<br/>
            2. Após deferimento pelo Diretor Municipal, <strong className="text-slate-900">receberá uma nova SMS oficial com a data e horário agendados</strong> para comparecer na Administração Municipal com os documentos necessários para a assinatura do termo e levantamento da licença.
          </p>
        </div>

        {/* BOTÕES DE AÇÃO: DOWNLOAD PDF E NOVO CADASTRAMENTO */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs transition-all cursor-pointer shadow-md flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Descarregar Ficha Oficial (PDF)
          </button>

          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setGeneratedProtocol(null);
              handleResetCadastramento();
            }}
            className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4 text-slate-600" />
            Novo Cadastramento
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto text-left animate-in fade-in duration-300">
      {/* BANNER PRINCIPAL DO FORMULÁRIO */}
      <div className="bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 shadow-xs border-t-8 border-t-[#0F52BA]">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
          <div className="w-12 h-12 rounded-xl bg-[#0F52BA] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            <Store className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
              ADMINISTRAÇÃO MUNICIPAL DE CACUACO
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              FICHA DE CADASTRAMENTO DE ESTABELECIMENTOS COMERCIAIS
            </h2>
            <p className="text-xs font-bold text-[#0F52BA] mt-0.5">
              Direcção Municipal de Promoção do Desenvolvimento Económico Integrado
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Formulário oficial para cadastramento, recadastramento e regularização de estabelecimentos comerciais, prestadores de serviços, oficinas, unidades agroprocessadoras e agentes de comércio no município de Cacuaco.
        </p>
      </div>

      {/* CARD 1: DADOS DA EMPRESA / ESTABELECIMENTO */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-[#0F52BA] text-white px-6 py-3.5 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
          <span>Dados da Empresa / Estabelecimento</span>
          <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded text-white font-bold">Identificação</span>
        </div>
        <div className="p-6 sm:p-8 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Denominação Fiscal de Cacuaco / Comercial *
            </label>
            <input
              type="text"
              required
              value={cadDenominacao}
              onChange={(e) => setCadDenominacao(e.target.value)}
              placeholder="Ex: Comercial Cacuaco & Filhos, Lda"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                NIF (Número de Identificação Fiscal) *
              </label>
              <input
                type="text"
                required
                value={cadNif}
                onChange={(e) => setCadNif(e.target.value)}
                placeholder="Ex: 5417009823"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Início de Actividade *
              </label>
              <input
                type="date"
                required
                value={cadInicioActividade}
                onChange={(e) => setCadInicioActividade(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Objecto Social / Tipo de Actividade *
            </label>
            <input
              type="text"
              required
              value={cadObjectoSocial}
              onChange={(e) => setCadObjectoSocial(e.target.value)}
              placeholder="Ex: Comércio a retalho de produtos alimentares, restauração e bebidas"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all"
            />
          </div>
        </div>
      </div>

      {/* CARD 2: SOBRE O IMÓVEL */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-[#0F52BA] text-white px-6 py-3.5 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
          <span>Sobre o Imóvel</span>
          <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded text-white font-bold">Instalações</span>
        </div>
        <div className="p-6 sm:p-8 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-2">
              O imóvel é: *
            </label>
            <select
              required
              value={cadTipoImovel}
              onChange={(e) => setCadTipoImovel(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:bg-white focus:outline-none transition-all cursor-pointer"
            >
              <option value="">Seleccionar...</option>
              <option value="Próprio">Próprio</option>
              <option value="Arrendado">Arrendado</option>
              <option value="Cedido">Cedido / Comodato</option>
              <option value="Concessionado">Concessionado pela Administração</option>
              <option value="Outro">Outro</option>
            </select>
          </div>
        </div>
      </div>

      {/* CARD 3: IMPOSTO PREDIAL & SERVIÇOS BÁSICOS */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-[#0F52BA] text-white px-6 py-3.5 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
          <span>Imposto Predial & Serviços Básicos</span>
          <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded text-white font-bold">Serviços</span>
        </div>
        <div className="p-6 sm:p-8 space-y-6">
          {/* Imposto Predial */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
            <label className="block text-xs font-bold text-slate-800">Imposto Predial</label>
            <div className="flex items-center justify-between text-xs max-w-sm">
              <span className="text-slate-700 font-medium">Paga o IP?</span>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                  <input
                    type="radio"
                    name="pagaIp"
                    value="Sim"
                    checked={cadPagaIp === 'Sim'}
                    onChange={() => setCadPagaIp('Sim')}
                    className="w-4 h-4 text-[#0F52BA] focus:ring-[#0F52BA]"
                  />
                  <span>Sim</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                  <input
                    type="radio"
                    name="pagaIp"
                    value="Não"
                    checked={cadPagaIp === 'Não'}
                    onChange={() => setCadPagaIp('Não')}
                    className="w-4 h-4 text-[#0F52BA] focus:ring-[#0F52BA]"
                  />
                  <span>Não</span>
                </label>
              </div>
            </div>
          </div>

          {/* Conexões de Água & Energia */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-800 font-bold">EPAL (Água Potável)</span>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                    <input
                      type="radio"
                      name="epal"
                      value="Sim"
                      checked={cadEpal === 'Sim'}
                      onChange={() => setCadEpal('Sim')}
                      className="w-4 h-4 text-[#0F52BA]"
                    />
                    <span>Sim</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                    <input
                      type="radio"
                      name="epal"
                      value="Não"
                      checked={cadEpal === 'Não'}
                      onChange={() => setCadEpal('Não')}
                      className="w-4 h-4 text-[#0F52BA]"
                    />
                    <span>Não</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-800 font-bold">ENDE (Energia Eléctrica)</span>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                    <input
                      type="radio"
                      name="ende"
                      value="Sim"
                      checked={cadEnde === 'Sim'}
                      onChange={() => setCadEnde('Sim')}
                      className="w-4 h-4 text-[#0F52BA]"
                    />
                    <span>Sim</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                    <input
                      type="radio"
                      name="ende"
                      value="Não"
                      checked={cadEnde === 'Não'}
                      onChange={() => setCadEnde('Não')}
                      className="w-4 h-4 text-[#0F52BA]"
                    />
                    <span>Não</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Recolha de Lixo */}
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-800 font-bold">Empresa de recolha de lixo</span>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                  <input
                    type="radio"
                    name="recolhaLixo"
                    value="Sim"
                    checked={cadRecolhaLixo === 'Sim'}
                    onChange={() => setCadRecolhaLixo('Sim')}
                    className="w-4 h-4 text-[#0F52BA]"
                  />
                  <span>Sim</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold">
                  <input
                    type="radio"
                    name="recolhaLixo"
                    value="Não"
                    checked={cadRecolhaLixo === 'Não'}
                    onChange={() => {
                      setCadRecolhaLixo('Não');
                      setCadEmpresaLixo('');
                    }}
                    className="w-4 h-4 text-[#0F52BA]"
                  />
                  <span>Não</span>
                </label>
              </div>
            </div>

            {cadRecolhaLixo === 'Sim' && (
              <div className="pt-2 border-t border-slate-200 space-y-2 animate-in fade-in duration-200">
                <label className="block text-xs font-bold text-slate-800">
                  Se <strong>Sim</strong>, qual Empresa de recolha de lixo?
                </label>
                <select
                  value={cadEmpresaLixo}
                  onChange={(e) => setCadEmpresaLixo(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:outline-none cursor-pointer"
                >
                  <option value="">Seleccionar...</option>
                  <option value="ELISAL">ELISAL</option>
                  <option value="Sambizanga Limpeza">Sambizanga Limpeza</option>
                  <option value="Recolha Comunitária">Recolha Comunitária Municipal</option>
                  <option value="Empresa Privada Contratada">Empresa Privada Contratada</option>
                  <option value="Outra">Outra</option>
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CARD 4: LOCALIZAÇÃO & RESPONSÁVEL */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-xs overflow-hidden">
        <div className="bg-[#0F52BA] text-white px-6 py-3.5 font-bold text-xs uppercase tracking-wider flex items-center justify-between">
          <span>Localização e Contactos do Responsável</span>
          <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded text-white font-bold">Contactos</span>
        </div>
        <div className="p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Distrito Urbano *</label>
              <select
                value={cadDistrito}
                onChange={(e) => setCadDistrito(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              >
                <option value="Cacuaco Sede">Cacuaco Sede</option>
                <option value="Kikolo">Kikolo</option>
                <option value="Mulenvos">Mulenvos</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Bairro / Zona *</label>
              <input
                type="text"
                required
                value={cadBairro}
                onChange={(e) => setCadBairro(e.target.value)}
                placeholder="Ex: Bairro Comercial"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Rua / Ponto de Referência</label>
              <input
                type="text"
                value={cadRua}
                onChange={(e) => setCadRua(e.target.value)}
                placeholder="Ex: Junto ao Mercado Central"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Nome do Responsável / Gerente *</label>
              <input
                type="text"
                required
                value={cadResponsavel}
                onChange={(e) => setCadResponsavel(e.target.value)}
                placeholder="Ex: Manuel António Domingos"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Telefone Principal *</label>
              <input
                type="tel"
                required
                value={cadTelefone}
                onChange={(e) => setCadTelefone(e.target.value)}
                placeholder="Ex: +244 923 000 000"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">E-mail (Opcional)</label>
              <input
                type="email"
                value={cadEmail}
                onChange={(e) => setCadEmail(e.target.value)}
                placeholder="Ex: contacto@empresa.ao"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* BOTÕES DE NAVEGAÇÃO / AÇÕES */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto px-6 py-3 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold rounded-xl text-xs transition-all shadow-2xs cursor-pointer"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className="w-full sm:w-auto px-8 py-3 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-extrabold rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Submeter Cadastramento
          </button>
        </div>

        <button
          type="button"
          onClick={handleResetCadastramento}
          className="text-xs font-bold text-slate-600 hover:text-slate-900 hover:underline flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Limpar formulário
        </button>
      </div>
    </form>
  );
};
