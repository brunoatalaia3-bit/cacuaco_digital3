import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Phone, Mail, Clock, MapPin, CheckCircle2, MessageSquare, AlertTriangle,
  Users, Search, FileText, Send, ArrowRight, AlertCircle, Store, Download, Smartphone, Copy, Check
} from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { FileUpload, UploadedFileMock } from '../components/common/FileUpload';
import {
  getContactosData, ContactosData, createNewProtocol,
  getStoredProtocols, CitizenProtocol
} from '../data/municipalStore';
import { apiConsultarProtocolo } from '../services/apiConfig';
import { extrairChavesBuscaProtocolo } from '../services/firestoreService';
import {
  descarregarSomenteFichaOficial,
  converterProtocoloParaPdfOptions
} from '../utils/pdfDocumentGenerator';

export const Contactos: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'contacto';

  useEffect(() => {
    if (rawTab === 'cadastramento' || rawTab === 'comercio' || rawTab === 'promocao' || rawTab === 'desenvolvimento') {
      navigate('/administracao?tab=cadastramento', { replace: true });
    }
  }, [rawTab, navigate]);

  const getInitialChannel = (tab: string): 'geral' | 'cmpc' | 'conselhos' | 'cadastramento' => {
    if (tab === 'cmpc' || tab === 'protecao') return 'cmpc';
    if (tab === 'conselhos') return 'conselhos';
    if (tab === 'cadastramento') return 'cadastramento';
    return 'geral';
  };

  const [selectedChannel, setSelectedChannel] = useState<'geral' | 'cmpc' | 'conselhos' | 'cadastramento'>(getInitialChannel(rawTab));
  const [activeSubTab, setActiveSubTab] = useState<string>(rawTab === 'cmpc' || rawTab === 'conselhos' ? 'contacto' : rawTab);
  const [contactosInfo, setContactosInfo] = useState<ContactosData>(getContactosData());

  useEffect(() => {
    const handleDataChange = () => setContactosInfo(getContactosData());
    window.addEventListener('municipal_data_changed', handleDataChange);
    return () => window.removeEventListener('municipal_data_changed', handleDataChange);
  }, []);

  useEffect(() => {
    const channel = getInitialChannel(rawTab);
    setSelectedChannel(channel);
    if (channel === 'geral') {
      setActiveSubTab(rawTab);
    }
  }, [rawTab]);

  // Estado dos Formulários (sem campo de Operadora — apenas Telefone Principal)
  const [formNome, setFormNome] = useState('');
  const [formTelefone, setFormTelefone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formBI, setFormBI] = useState('');
  const [formDistrito, setFormDistrito] = useState('Sede');
  const [formBairro, setFormBairro] = useState('');
  const [formTipo, setFormTipo] = useState<'Reclamação' | 'Sugestão' | 'Denúncia' | 'Pedido de Informação' | 'Pedido de Serviço' | 'Outro'>('Pedido de Informação');
  const [formCategoria, setFormCategoria] = useState('Geral');
  const [formPrioridade, setFormPrioridade] = useState<'Baixa' | 'Média' | 'Alta' | 'Urgente'>('Média');
  const [formAssunto, setFormAssunto] = useState('');
  const [formDescricao, setFormDescricao] = useState('');
  const [formAnexos, setFormAnexos] = useState<UploadedFileMock[]>([]);
  const [formConsentimento, setFormConsentimento] = useState(false);
  const [formConselhoAlvo, setFormConselhoAlvo] = useState('CACC');

  // Estados de Submissão & Protocolo
  const [submitted, setSubmitted] = useState(false);
  const [generatedProtocol, setGeneratedProtocol] = useState<CitizenProtocol | null>(null);
  const [consentError, setConsentError] = useState<string | null>(null);

  // Estados da Consulta de Protocolo
  const [searchProtocolInput, setSearchProtocolInput] = useState(() => searchParams.get('codigo') || '');
  const [foundProtocol, setFoundProtocol] = useState<CitizenProtocol | null>(null);
  const [protocolSearchAttempted, setProtocolSearchAttempted] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const resetForm = () => {
    setFormNome('');
    setFormTelefone('');
    setFormEmail('');
    setFormBI('');
    setFormDistrito('Sede');
    setFormBairro('');
    setFormPrioridade('Média');
    setFormAssunto('');
    setFormDescricao('');
    setFormAnexos([]);
    setFormConsentimento(false);
    setConsentError(null);
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    setSubmitted(false);
    setGeneratedProtocol(null);
    resetForm();

    if (selectedChannel === 'cmpc') {
      setFormTipo('Denúncia');
      setFormCategoria('Proteção Civil & Urgência (CMPC)');
      setFormPrioridade('Urgente');
    } else if (selectedChannel === 'conselhos') {
      setFormTipo('Sugestão');
      setFormCategoria('Conselho Municipal / Concertação Social');
      setFormPrioridade('Alta');
    } else {
      setFormTipo('Pedido de Informação');
      setFormCategoria('Geral');
    }
  }, [selectedChannel, activeSubTab]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setConsentError(null);

    if (!formConsentimento) {
      setConsentError('É necessário confirmar o consentimento para submeter o pedido.');
      return;
    }

    let catEnvio = formCategoria;
    let tipoEnvio = formTipo;
    let prioridadeEnvio = formPrioridade;
    const assuntoEnvio = formAssunto.trim();
    const descricaoEnvio = formDescricao.trim();
    let canalOrigemEnvio: 'contacto_geral' | 'cmpc' | 'conselhos' = 'contacto_geral';
    let conselhoAlvoEnvio: string | undefined = undefined;
    let nomeConselhoAlvoEnvio: string | undefined = undefined;
    let organizacaoEnvio: string | undefined = undefined;

    if (selectedChannel === 'conselhos') {
      canalOrigemEnvio = 'conselhos';
      const conselhoMap: Record<string, { nome: string; sigla: string }> = {
        CACC: { nome: 'Conselho Municipal de Auscultação da Comunidade', sigla: 'CMAC / CACC' },
        CMJ: { nome: 'Conselho Municipal da Juventude', sigla: 'CMJ' },
        CMAS: { nome: 'Conselho Municipal de Acção Social', sigla: 'CMAS' }
      };
      const infoConselho = conselhoMap[formConselhoAlvo] || {
        nome: `Conselho Municipal (${formConselhoAlvo})`,
        sigla: formConselhoAlvo
      };
      conselhoAlvoEnvio = infoConselho.sigla;
      nomeConselhoAlvoEnvio = infoConselho.nome;
      organizacaoEnvio = formBairro.trim() || 'Cidadão / Sociedade Civil';
      catEnvio = `Conselhos Municipais: ${infoConselho.sigla}`;
      tipoEnvio = 'Sugestão';
      prioridadeEnvio = 'Alta';
    } else if (selectedChannel === 'cmpc') {
      canalOrigemEnvio = 'cmpc';
      catEnvio = 'Comissão Municipal de Proteção Civil (CMPC)';
      tipoEnvio = 'Denúncia';
      prioridadeEnvio = 'Urgente';
    } else {
      canalOrigemEnvio = 'contacto_geral';
    }

    const created = createNewProtocol({
      cidadaoNome: formNome.trim(),
      cidadaoEmail: formEmail.trim(),
      cidadaoTelefone: formTelefone.trim(),
      bi: formBI.trim(),
      distrito: formDistrito,
      bairro: formBairro.trim() || 'Não especificado',
      tipoPedido: tipoEnvio,
      categoria: catEnvio,
      prioridade: prioridadeEnvio,
      assunto: assuntoEnvio,
      mensagem: descricaoEnvio,
      anexos: formAnexos,
      canalOrigem: canalOrigemEnvio,
      conselhoAlvo: conselhoAlvoEnvio,
      nomeConselhoAlvo: nomeConselhoAlvoEnvio,
      organizacaoRepresentada: organizacaoEnvio
    });

    setGeneratedProtocol(created);
    setSubmitted(true);
  };

  const executarBuscaProtocolo = async (rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query) return;

    try {
      const res = await apiConsultarProtocolo(query);
      if (res && (res.protocolo || res.numeroProtocolo || res.cidadao_nome || res.cidadaoNome)) {
        const p = res;
        setFoundProtocol({
          id: String(p.id || 'p-1'),
          protocolo: p.protocolo || p.numeroProtocolo || query,
          cidadaoNome: p.cidadao_nome || p.cidadaoNome || 'Munícipe',
          cidadaoEmail: p.cidadao_email || p.cidadaoEmail || '',
          cidadaoTelefone: p.cidadao_telefone || p.cidadaoTelefone || '',
          bi: p.bi || '',
          distrito: p.distrito || 'Sede',
          bairro: p.bairro || '',
          tipoPedido: (p.tipo_pedido || p.tipoPedido || 'Pedido de Informação') as any,
          categoria: p.categoria || 'Geral',
          prioridade: (p.prioridade || 'Média') as any,
          assunto: p.assunto || '',
          mensagem: p.mensagem || p.descricao || '',
          anexos: p.anexos,
          dadosCriacaoEntidade: p.dadosCriacaoEntidade,
          canalOrigem: p.canalOrigem || p.canal_origem,
          conselhoAlvo: p.conselhoAlvo || p.conselho_alvo,
          nomeConselhoAlvo: p.nomeConselhoAlvo || p.nome_conselho_alvo,
          organizacaoRepresentada: p.organizacaoRepresentada || p.organizacao_representada,
          dataSubmissao: p.data_submissao || p.dataSubmissao || new Date().toISOString().split('T')[0],
          setorResponsavel: p.setor_responsavel || p.setorResponsavel || 'Atendimento Geral',
          status: (p.status || p.estado || 'Recebido') as any,
          respostaOficial: p.respostaOficial || p.resposta_admin || p.resposta,
          respondidoPor: p.respondidoPor || p.respondido_por,
          dataResposta: p.dataResposta || p.data_resposta,
          historicoTramitacao: Array.isArray(p.historicoTramitacao)
            ? p.historicoTramitacao
            : [
                {
                  data: p.data_submissao || p.dataSubmissao || new Date().toISOString().split('T')[0],
                  acao: 'Registo Oficial',
                  responsavel: p.cidadao_nome || p.cidadaoNome || 'Munícipe',
                  setor: 'Atendimento',
                  observacao: 'Protocolo registado na base de dados oficial.'
                }
              ]
        });
        setProtocolSearchAttempted(true);
        return;
      }
    } catch {
      // continua busca local caso servidor não localize
    }

    const keys = extrairChavesBuscaProtocolo(query);
    const list = getStoredProtocols();
    const match = list.find(p => {
      const pNum = (p.protocolo || '').toLowerCase();
      const pNumNoDash = pNum.replace(/[^a-z0-9]/g, '');
      const pBi = (p.bi || '').toLowerCase();
      const pBiNoDash = pBi.replace(/[^a-z0-9]/g, '');
      const pTel = (p.cidadaoTelefone || '').toLowerCase().replace(/[^0-9]/g, '');
      const pTelTail = pTel.length >= 9 ? pTel.slice(-9) : pTel;
      const pNome = (p.cidadaoNome || '').toLowerCase();

      return (
        pNum === keys.codeLower ||
        pNum === keys.rawLower ||
        (keys.codeNoSpecial.length >= 4 && pNumNoDash.includes(keys.codeNoSpecial)) ||
        (pNumNoDash.length >= 6 && keys.rawNoSpecial.includes(pNumNoDash)) ||
        (keys.rawLower.length >= 4 && pBi === keys.rawLower) ||
        (keys.codeNoSpecial.length >= 6 && pBiNoDash.includes(keys.codeNoSpecial)) ||
        (keys.phoneTail.length >= 7 && (pTel.includes(keys.phoneTail) || pTelTail === keys.phoneTail)) ||
        (keys.rawLower.length >= 4 && pNome.includes(keys.rawLower))
      );
    });
    setFoundProtocol(match || null);
    setProtocolSearchAttempted(true);
  };

  useEffect(() => {
    const codigoUrl = searchParams.get('codigo') || '';
    if (codigoUrl.trim()) {
      setSearchProtocolInput(codigoUrl.trim());
      setSelectedChannel('geral');
      setActiveSubTab('protocolo');
      executarBuscaProtocolo(codigoUrl.trim());
    }
  }, [searchParams]);

  const handleSearchProtocol = async (e: React.FormEvent) => {
    e.preventDefault();
    await executarBuscaProtocolo(searchProtocolInput);
  };

  const getStatusColor = (status: CitizenProtocol['status']) => {
    switch (status) {
      case 'Recebido':
        return 'bg-blue-50 text-[#1e3a8a] border-blue-200';
      case 'Em análise':
      case 'Em atendimento':
        return 'bg-blue-50 text-[#1e3a8a] border-blue-200';
      case 'Encaminhado':
        return 'bg-slate-100 text-[#0f172a] border-[#e2e8f0]';
      case 'Respondido':
      case 'Concluído':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      default:
        return 'bg-slate-100 text-[#0f172a] border-[#e2e8f0]';
    }
  };

  const handleDownloadOfficialPdf = (prot: CitizenProtocol) => {
    const opts = converterProtocoloParaPdfOptions(prot);
    descarregarSomenteFichaOficial(opts, `Ficha_Oficial_${prot.protocolo}.pdf`);
  };

  // Classes reutilizáveis limpas (sem gaiolas, inputs #f8fafc, borda fina #e2e8f0)
  const inputClass =
    'w-full px-3.5 py-2.5 bg-[#f8fafc] border border-[#e2e8f0] rounded-lg text-sm text-[#0f172a] placeholder:text-[#64748b] focus:bg-white focus:border-[#1e3a8a] focus:ring-2 focus:ring-[#1e3a8a]/15 focus:outline-none transition-colors';
  const labelClass = 'block text-xs font-semibold text-[#0f172a] mb-1.5';
  const submitBtnClass =
    'w-full py-3.5 px-6 bg-[#1e3a8a] hover:bg-[#172e6e] text-white font-semibold rounded-lg text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer';

  const renderSuccessCard = (
    titulo: string,
    subtitulo: string,
    prot: CitizenProtocol
  ) => (
    <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 space-y-5">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-lg font-bold text-[#0f172a]">{titulo}</h3>
          <p className="text-sm text-[#64748b] mt-0.5">{subtitulo}</p>
        </div>
      </div>

      <div className="border-t border-b border-[#e2e8f0] divide-y divide-[#e2e8f0] text-sm">
        <div className="py-2.5 flex items-center justify-between gap-4">
          <span className="text-[#64748b]">Número de Protocolo</span>
          <div className="flex items-center gap-2">
            <strong className="font-mono text-[#0f172a] select-all">{prot.protocolo}</strong>
            <button
              type="button"
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(prot.protocolo).catch(() => {});
                }
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 2500);
              }}
              className="px-2 py-1 text-xs font-semibold bg-[#f8fafc] hover:bg-slate-100 border border-[#e2e8f0] rounded-md text-[#1e3a8a] inline-flex items-center gap-1 cursor-pointer"
              title="Copiar número de protocolo"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
        </div>
        <div className="py-2.5 flex items-center justify-between gap-4">
          <span className="text-[#64748b]">Data de Registo</span>
          <span className="text-[#0f172a]">{prot.dataSubmissao}</span>
        </div>
        <div className="py-2.5 flex items-center justify-between gap-4">
          <span className="text-[#64748b]">Estado</span>
          <span className="font-medium text-[#1e3a8a]">{prot.status}</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 pt-1">
        <button
          type="button"
          onClick={() => handleDownloadOfficialPdf(prot)}
          className="flex-1 py-3 px-4 bg-[#1e3a8a] hover:bg-[#172e6e] text-white font-semibold rounded-lg text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Descarregar Documento Oficial (PDF)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSearchProtocolInput(prot.protocolo);
            setFoundProtocol(prot);
            setProtocolSearchAttempted(true);
            setSelectedChannel('geral');
            setActiveSubTab('protocolo');
          }}
          className="py-3 px-4 bg-[#f8fafc] hover:bg-slate-100 border border-[#e2e8f0] text-[#0f172a] font-semibold rounded-lg text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Search className="w-4 h-4 text-[#64748b]" />
          <span>Acompanhar</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            resetForm();
          }}
          className="py-3 px-4 bg-white hover:bg-[#f8fafc] border border-[#e2e8f0] text-[#64748b] font-medium rounded-lg text-sm transition-colors cursor-pointer"
        >
          Novo Pedido
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16 font-sans text-[#0f172a]">
      <div className="max-w-3xl mx-auto px-4 pt-6 space-y-6">
        <Breadcrumb items={[{ label: 'Início', path: '/' }, { label: 'Falar Connosco' }]} />

        {/* Cabeçalho de Página Limpo */}
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0f172a] tracking-tight">
            Falar Connosco
          </h1>
          <p className="text-sm text-[#64748b]">
            Selecione o canal adequado e preencha o formulário para registar a sua solicitação na Administração Municipal de Cacuaco.
          </p>
        </div>

        {/* Navegação de Canais sem caixas pesadas */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedChannel('geral');
                setActiveSubTab('contacto');
                setSearchParams({ tab: 'contacto' });
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                selectedChannel === 'geral' && activeSubTab !== 'protocolo'
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                  : 'bg-white text-[#0f172a] border-[#e2e8f0] hover:bg-slate-50'
              }`}
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="truncate">Contacto Geral</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedChannel('cmpc');
                setSearchParams({ tab: 'cmpc' });
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                selectedChannel === 'cmpc'
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                  : 'bg-white text-[#0f172a] border-[#e2e8f0] hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span className="truncate">CMPC – Proteção Civil</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedChannel('conselhos');
                setSearchParams({ tab: 'conselhos' });
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                selectedChannel === 'conselhos'
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                  : 'bg-white text-[#0f172a] border-[#e2e8f0] hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span className="truncate">Conselhos Municipais</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedChannel('geral');
                setActiveSubTab('protocolo');
                setSearchParams({ tab: 'protocolo' });
              }}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                selectedChannel === 'geral' && activeSubTab === 'protocolo'
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                  : 'bg-white text-[#0f172a] border-[#e2e8f0] hover:bg-slate-50'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="truncate">Protocolo</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 px-3.5 bg-white border border-[#e2e8f0] rounded-lg text-xs text-[#64748b]">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-[#1e3a8a] shrink-0" />
              <span>
                Cadastramento Comercial disponível na Direção Municipal de Promoção Económica.
              </span>
            </div>
            <Link
              to="/administracao?tab=cadastramento"
              className="text-[#1e3a8a] hover:underline font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <span>Aceder</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* ====================================================== */}
        {/* CANAL 1: CONTACTO GERAL OU ACOMPANHAMENTO DE PROTOCOLO */}
        {/* ====================================================== */}
        {selectedChannel === 'geral' && (
          <div className="space-y-6">
            {activeSubTab === 'protocolo' ? (
              <div className="space-y-6">
                <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#0f172a]">
                      Acompanhamento de Protocolo
                    </h2>
                    <p className="text-xs text-[#64748b] mt-1">
                      Insira o código do protocolo (ex.: PROT-2026-000001) ou o telefone principal registado.
                    </p>
                  </div>

                  <form onSubmit={handleSearchProtocol} className="space-y-3">
                    <input
                      type="text"
                      required
                      value={searchProtocolInput}
                      onChange={(e) => setSearchProtocolInput(e.target.value)}
                      placeholder="Ex: PROT-2026-000001 ou +244 923 000 000"
                      className={inputClass}
                    />
                    <button type="submit" className={submitBtnClass}>
                      <Search className="w-4 h-4" />
                      <span>Consultar Protocolo</span>
                    </button>
                  </form>
                </div>

                {protocolSearchAttempted && (
                  <div>
                    {foundProtocol ? (
                      <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e8f0] pb-4">
                          <div>
                            <span className="text-xs font-mono text-[#64748b]">
                              {foundProtocol.protocolo}
                            </span>
                            <h3 className="text-lg font-bold text-[#0f172a] mt-0.5">
                              {foundProtocol.assunto}
                            </h3>
                            <p className="text-xs text-[#64748b] mt-1">
                              Submetido em {foundProtocol.dataSubmissao} • {foundProtocol.distrito} ({foundProtocol.bairro})
                            </p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(foundProtocol.status)}`}>
                            {foundProtocol.status}
                          </span>
                        </div>

                        <div className="divide-y divide-[#e2e8f0] text-sm">
                          <div className="py-2.5 flex justify-between gap-4">
                            <span className="text-[#64748b]">Requerente</span>
                            <span className="font-medium text-[#0f172a] text-right">{foundProtocol.cidadaoNome}</span>
                          </div>
                          <div className="py-2.5 flex justify-between gap-4">
                            <span className="text-[#64748b]">Telefone Principal</span>
                            <span className="text-[#0f172a] text-right">{foundProtocol.cidadaoTelefone}</span>
                          </div>
                          {foundProtocol.cidadaoEmail && (
                            <div className="py-2.5 flex justify-between gap-4">
                              <span className="text-[#64748b]">Email</span>
                              <span className="text-[#0f172a] text-right">{foundProtocol.cidadaoEmail}</span>
                            </div>
                          )}
                          <div className="py-2.5 flex justify-between gap-4">
                            <span className="text-[#64748b]">Setor Responsável</span>
                            <span className="text-[#0f172a] text-right">{foundProtocol.setorResponsavel}</span>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-xs font-semibold text-[#64748b] block">Descrição do Pedido</span>
                          <p className="text-sm text-[#0f172a] leading-relaxed bg-[#f8fafc] border border-[#e2e8f0] rounded-lg p-3.5">
                            {foundProtocol.mensagem}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownloadOfficialPdf(foundProtocol)}
                          className={submitBtnClass}
                        >
                          <Download className="w-4 h-4" />
                          <span>Descarregar Documento Oficial (PDF)</span>
                        </button>

                        {foundProtocol.dadosConvocatoria && foundProtocol.dadosConvocatoria.dataComparência && (
                          <div className="border-t border-[#e2e8f0] pt-4 space-y-2 text-xs">
                            <div className="flex items-center gap-2 font-semibold text-[#0f172a]">
                              <Smartphone className="w-4 h-4 text-emerald-700" />
                              <span>Convocatória Presencial para Assinatura</span>
                            </div>
                            <p className="text-[#64748b]">
                              Data: <strong className="text-[#0f172a]">{foundProtocol.dadosConvocatoria.dataComparência} às {foundProtocol.dadosConvocatoria.horario || '09:30'}</strong> — {foundProtocol.dadosConvocatoria.localGabinete}
                            </p>
                            <p className="text-[#64748b]">
                              Documentos: {foundProtocol.dadosConvocatoria.documentosNecessarios}
                            </p>
                          </div>
                        )}

                        {foundProtocol.respostaOficial && (
                          <div className="border-t border-[#e2e8f0] pt-4 space-y-1.5">
                            <span className="text-xs font-semibold text-emerald-800 block">
                              Resposta Oficial da Administração
                            </span>
                            <p className="text-sm text-[#0f172a] bg-emerald-50/50 border border-emerald-200 rounded-lg p-3.5">
                              {foundProtocol.respostaOficial}
                            </p>
                            <p className="text-[11px] text-[#64748b]">
                              {foundProtocol.respondidoPor || 'Gabinete de Atendimento'} • {foundProtocol.dataResposta || 'Recente'}
                            </p>
                          </div>
                        )}

                        {foundProtocol.historicoTramitacao && foundProtocol.historicoTramitacao.length > 0 && (
                          <div className="border-t border-[#e2e8f0] pt-4 space-y-2.5">
                            <span className="text-xs font-semibold text-[#0f172a] block">Histórico de Tramitação</span>
                            <div className="space-y-2">
                              {foundProtocol.historicoTramitacao.map((hist, idx) => (
                                <div key={idx} className="text-xs flex items-start justify-between gap-3 py-1.5 border-b border-[#e2e8f0] last:border-b-0">
                                  <div>
                                    <p className="font-semibold text-[#0f172a]">{hist.acao}</p>
                                    <p className="text-[#64748b]">{hist.responsavel} ({hist.setor})</p>
                                  </div>
                                  <span className="text-[11px] font-mono text-[#64748b] shrink-0">{hist.data}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-white border border-[#e2e8f0] rounded-xl p-6 text-center space-y-2">
                        <AlertCircle className="w-6 h-6 text-rose-600 mx-auto" />
                        <h3 className="font-semibold text-sm text-[#0f172a]">Protocolo não encontrado</h3>
                        <p className="text-xs text-[#64748b]">
                          Não existe registo para "{searchProtocolInput}". Verifique o código ou número inserido.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : submitted && generatedProtocol ? (
              renderSuccessCard(
                'Pedido Registado com Sucesso',
                'A sua solicitação deu entrada no Balcão Único da Administração Municipal de Cacuaco.',
                generatedProtocol
              )
            ) : (
              /* FORMULÁRIO CONTACTO GERAL — 1 ÚNICA COLUNA SIMPLES E ORGANIZADA */
              <form onSubmit={handleFormSubmit} className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 space-y-5">
                <div className="border-b border-[#e2e8f0] pb-4">
                  <h2 className="text-xl font-bold text-[#0f172a]">
                    Contacto Geral e Atendimento ao Munícipe
                  </h2>
                  <p className="text-xs text-[#64748b] mt-1">
                    Preencha os dados abaixo. Após o envio, será gerado o seu número de protocolo e a respetiva ficha oficial.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className={labelClass}>
                      Nome Completo <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formNome}
                      onChange={(e) => setFormNome(e.target.value)}
                      placeholder="Ex: João Baptista Silva"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Telefone Principal <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={formTelefone}
                      onChange={(e) => setFormTelefone(e.target.value)}
                      placeholder="Ex: +244 923 000 000"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Bilhete de Identidade (BI) <span className="text-[#64748b] font-normal">(Opcional)</span>
                    </label>
                    <input
                      type="text"
                      value={formBI}
                      onChange={(e) => setFormBI(e.target.value)}
                      placeholder="Ex: 005489210LA042"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Email <span className="text-[#64748b] font-normal">(Opcional)</span>
                    </label>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="Ex: joao.silva@email.com"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Distrito Urbano <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={formDistrito}
                      onChange={(e) => setFormDistrito(e.target.value)}
                      className={inputClass}
                    >
                      <option value="Sede">Distrito Urbano de Cacuaco (Sede)</option>
                      <option value="Kicolo">Distrito Urbano do Kikolo</option>
                      <option value="Mulenvos">Distrito Urbano dos Mulenvos</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Bairro <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formBairro}
                      onChange={(e) => setFormBairro(e.target.value)}
                      placeholder="Ex: Bairro Comercial, Zona 3"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Assunto <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formAssunto}
                      onChange={(e) => setFormAssunto(e.target.value)}
                      placeholder="Ex: Solicitação de iluminação pública na Rua Principal"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Descrição Pormenorizada <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={formDescricao}
                      onChange={(e) => setFormDescricao(e.target.value)}
                      placeholder="Descreva detalhadamente a sua solicitação..."
                      className={inputClass}
                    />
                  </div>

                  <FileUpload
                    key={`upload-${selectedChannel}`}
                    label="Anexos (Opcional)"
                    sublabel="PDF, PNG ou JPG até 10MB"
                    multiple={true}
                    moduloOrigem="atendimento"
                    onFilesSelected={(files) => setFormAnexos(files)}
                  />
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    required
                    checked={formConsentimento}
                    onChange={(e) => setFormConsentimento(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-[#1e3a8a] focus:ring-[#1e3a8a] border-[#e2e8f0]"
                  />
                  <span className="text-xs text-[#64748b] leading-relaxed">
                    Declaro que as informações prestadas são verdadeiras e autorizo o tratamento dos meus dados exclusivamente para este protocolo. <span className="text-rose-600">*</span>
                  </span>
                </label>

                {consentError && (
                  <p className="text-xs text-rose-600">{consentError}</p>
                )}

                <button type="submit" className={submitBtnClass}>
                  <Send className="w-4 h-4" />
                  <span>Enviar Pedido e Gerar Protocolo</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* ====================================================== */}
        {/* CANAL 2: CMPC – PROTEÇÃO CIVIL (1 ÚNICA COLUNA)         */}
        {/* ====================================================== */}
        {selectedChannel === 'cmpc' && (
          <div className="space-y-6">
            {submitted && generatedProtocol ? (
              renderSuccessCard(
                'Ocorrência Comunicada à CMPC',
                'O seu alerta prioritário foi registado no Piquete da Comissão Municipal de Proteção Civil de Cacuaco.',
                generatedProtocol
              )
            ) : (
              <form onSubmit={handleFormSubmit} className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 space-y-5">
                <div className="border-b border-[#e2e8f0] pb-4">
                  <h2 className="text-xl font-bold text-[#0f172a]">
                    Comunicar Ocorrência ou Risco à Proteção Civil (CMPC)
                  </h2>
                  <p className="text-xs text-[#64748b] mt-1">
                    Registe situações de risco, inundações, desabamentos ou emergências para resposta prioritária.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className={labelClass}>
                      Nome do Denunciante <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formNome}
                      onChange={(e) => setFormNome(e.target.value)}
                      placeholder="Ex: Manuel Agostinho"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Telefone Principal <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={formTelefone}
                      onChange={(e) => setFormTelefone(e.target.value)}
                      placeholder="Ex: +244 923 000 000"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Distrito <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={formDistrito}
                      onChange={(e) => setFormDistrito(e.target.value)}
                      className={inputClass}
                    >
                      <option value="Sede">Distrito Urbano de Cacuaco (Sede)</option>
                      <option value="Kicolo">Distrito Urbano do Kikolo</option>
                      <option value="Mulenvos">Distrito Urbano dos Mulenvos</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Bairro / Ponto de Referência <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formBairro}
                      onChange={(e) => setFormBairro(e.target.value)}
                      placeholder="Ex: Bairro Kicolo, junto à Vala Principal"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Tipo de Risco <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formAssunto}
                      onChange={(e) => setFormAssunto(e.target.value)}
                      placeholder="Ex: Obstrução de vala com risco de inundação"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Descrição Detalhada do Risco <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={formDescricao}
                      onChange={(e) => setFormDescricao(e.target.value)}
                      placeholder="Descreva a gravidade da ocorrência, vias afetadas ou risco imediato..."
                      className={inputClass}
                    />
                  </div>

                  <FileUpload
                    key={`upload-${selectedChannel}`}
                    label="Anexar Fotografias ou Documentos (Opcional)"
                    sublabel="PDF, PNG ou JPG até 10MB"
                    multiple={true}
                    moduloOrigem="cmpc"
                    onFilesSelected={(files) => setFormAnexos(files)}
                  />
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    required
                    checked={formConsentimento}
                    onChange={(e) => setFormConsentimento(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-[#1e3a8a] focus:ring-[#1e3a8a] border-[#e2e8f0]"
                  />
                  <span className="text-xs text-[#64748b] leading-relaxed">
                    Autorizo o encaminhamento prioritário desta ocorrência ao Piquete da CMPC Cacuaco. <span className="text-rose-600">*</span>
                  </span>
                </label>

                {consentError && (
                  <p className="text-xs text-rose-600">{consentError}</p>
                )}

                <button type="submit" className={submitBtnClass}>
                  <Send className="w-4 h-4" />
                  <span>Enviar Denúncia Urgente à CMPC</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* ====================================================== */}
        {/* CANAL 3: CONSELHOS MUNICIPAIS (1 ÚNICA COLUNA)          */}
        {/* ====================================================== */}
        {selectedChannel === 'conselhos' && (
          <div className="space-y-6">
            {submitted && generatedProtocol ? (
              renderSuccessCard(
                'Proposta Submetida ao Conselho Municipal',
                'O seu contributo foi registado e encaminhado para apreciação do secretariado do conselho selecionado.',
                generatedProtocol
              )
            ) : (
              <form onSubmit={handleFormSubmit} className="bg-white border border-[#e2e8f0] rounded-xl p-6 sm:p-8 space-y-5">
                <div className="border-b border-[#e2e8f0] pb-4">
                  <h2 className="text-xl font-bold text-[#0f172a]">
                    Submeter Proposta aos Conselhos Municipais
                  </h2>
                  <p className="text-xs text-[#64748b] mt-1">
                    Organizações comunitárias e cidadãos podem apresentar contributos e propostas aos órgãos consultivos do município.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className={labelClass}>
                      Conselho de Destino <span className="text-rose-600">*</span>
                    </label>
                    <select
                      value={formConselhoAlvo}
                      onChange={(e) => setFormConselhoAlvo(e.target.value)}
                      className={inputClass}
                    >
                      <option value="CACC">Conselho Municipal de Auscultação da Comunidade</option>
                      <option value="CMJ">Conselho Municipal da Juventude</option>
                      <option value="CMAS">Conselho Municipal de Acção Social</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Organização / Representação <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formBairro}
                      onChange={(e) => setFormBairro(e.target.value)}
                      placeholder="Ex: Associação de Moradores do Bairro Comercial"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Nome do Representante <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formNome}
                      onChange={(e) => setFormNome(e.target.value)}
                      placeholder="Ex: António Domingos"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Telefone Principal <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={formTelefone}
                      onChange={(e) => setFormTelefone(e.target.value)}
                      placeholder="Ex: +244 923 000 000"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Título da Proposta <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formAssunto}
                      onChange={(e) => setFormAssunto(e.target.value)}
                      placeholder="Ex: Melhoria do saneamento no mercado municipal"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Detalhes do Contributo <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={formDescricao}
                      onChange={(e) => setFormDescricao(e.target.value)}
                      placeholder="Descreva os objetivos, benefícios comunitários e soluções propostas..."
                      className={inputClass}
                    />
                  </div>

                  <FileUpload
                    key={`upload-${selectedChannel}`}
                    label="Anexar Documento de Suporte (Opcional)"
                    sublabel="PDF, PNG ou JPG até 10MB"
                    multiple={true}
                    moduloOrigem="conselhos"
                    onFilesSelected={(files) => setFormAnexos(files)}
                  />
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    required
                    checked={formConsentimento}
                    onChange={(e) => setFormConsentimento(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-[#1e3a8a] focus:ring-[#1e3a8a] border-[#e2e8f0]"
                  />
                  <span className="text-xs text-[#64748b] leading-relaxed">
                    Declaro que esta submissão representa a posição da entidade/comunidade indicada para apreciação do conselho. <span className="text-rose-600">*</span>
                  </span>
                </label>

                {consentError && (
                  <p className="text-xs text-rose-600">{consentError}</p>
                )}

                <button type="submit" className={submitBtnClass}>
                  <Send className="w-4 h-4" />
                  <span>Submeter Proposta ao Conselho Municipal</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Rodapé discreto com contactos do Gabinete de Atendimento (em coluna única organizada) */}
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-5 space-y-3 text-xs text-[#64748b]">
          <div className="font-semibold text-[#0f172a] flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#1e3a8a]" />
            <span>Gabinete de Atendimento ao Munícipe — Administração Municipal de Cacuaco</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-[#1e3a8a] shrink-0" />
              <span>{contactosInfo.horario}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#1e3a8a] shrink-0" />
              <span>{contactosInfo.telefone1}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#1e3a8a] shrink-0" />
              <span className="truncate">{contactosInfo.emailOficial}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#1e3a8a] shrink-0" />
              <span>{contactosInfo.endereco}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
