import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { 
  Phone, Mail, Clock, MapPin, CheckCircle2, MessageSquare, AlertTriangle, 
  ShieldCheck, Upload, X, Users, Scale, ShieldAlert, Search, FileText, 
  Send, ArrowRight, HelpCircle, AlertCircle, FileCheck, Info, Flame, CloudRain, Car, Radio, Shield, HeartHandshake, Building2, Calendar,
  Store, RotateCcw, Check, Download, Smartphone
} from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { FileUpload, UploadedFileMock } from '../components/common/FileUpload';
import { 
  getContactosData, ContactosData, createNewProtocol, 
  getStoredProtocols, CitizenProtocol 
} from '../data/municipalStore';
import { apiCriarProtocolo, apiConsultarProtocolo } from '../services/apiConfig';
import { descarregarPdfSeguro, converterProtocoloParaPdfOptions } from '../utils/pdfDocumentGenerator';

/**
 * MÓDULO PÚBLICO: FALE CONNOSCO / ATENDIMENTO AO MUNÍCIPE (CAPÍTULO 8)
 * 
 * Canais Principais:
 * 1. CONTACTO GERAL
 * 2. CMPC – COMISSÃO MUNICIPAL DE PROTEÇÃO CIVIL
 * 3. CONSELHOS MUNICIPAIS
 * 
 * (Nota: O Cadastramento Comercial é realizado na Direção Municipal de Promoção do Desenvolvimento Económico Integrado)
 */

export const Contactos: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'contacto';

  // Redirecionar para a Direção de Promoção do Desenvolvimento Económico se for acessada a aba cadastramento
  useEffect(() => {
    if (rawTab === 'cadastramento' || rawTab === 'comercio' || rawTab === 'promocao' || rawTab === 'desenvolvimento') {
      navigate('/administracao?tab=cadastramento', { replace: true });
    }
  }, [rawTab, navigate]);

  // Determinar o Canal Principal ativo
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

  // Atualiza canal quando parâmetro da URL muda
  useEffect(() => {
    const channel = getInitialChannel(rawTab);
    setSelectedChannel(channel);
    if (channel === 'geral') {
      setActiveSubTab(rawTab);
    }
  }, [rawTab]);

  // Estado Geral do Formulário Universal de Atendimento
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
  const [isAnonimo, setIsAnonimo] = useState(false);
  const [formConselhoAlvo, setFormConselhoAlvo] = useState('CACC');

  // Estados de Submissão & Protocolo
  const [submitted, setSubmitted] = useState(false);
  const [generatedProtocol, setGeneratedProtocol] = useState<CitizenProtocol | null>(null);

  // Estados da Consulta de Protocolo
  const [searchProtocolInput, setSearchProtocolInput] = useState('');
  const [foundProtocol, setFoundProtocol] = useState<CitizenProtocol | null>(null);
  const [protocolSearchAttempted, setProtocolSearchAttempted] = useState(false);

  // Sincroniza o tipo de pedido com a sub-aba ativa do Contacto Geral
  useEffect(() => {
    window.scrollTo(0, 0);
    setSubmitted(false);
    setGeneratedProtocol(null);
    resetForm();

    if (selectedChannel === 'cmpc') {
      setFormTipo('Outro');
      setFormCategoria('Proteção Civil & Urgência (CMPC)');
      setFormPrioridade('Urgente');
    } else if (selectedChannel === 'conselhos') {
      setFormTipo('Sugestão');
      setFormCategoria('Conselho Municipal / Concertação Social');
      setFormPrioridade('Média');
    } else if (selectedChannel === 'cadastramento') {
      setFormTipo('Pedido de Serviço');
      setFormCategoria('Direção de Promoção do Desenvolvimento Económico Integrado');
      setFormPrioridade('Média');
    } else {
      setFormTipo('Pedido de Informação');
      setFormCategoria('Geral');
    }
  }, [selectedChannel, activeSubTab]);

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
    setIsAnonimo(false);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formConsentimento) {
      alert('É necessário aceitar o consentimento para o tratamento de dados pessoais segundo a Lei Geral.');
      return;
    }

    const nomeEnvio = isAnonimo ? 'Munícipe Anónimo / Confidencial' : formNome;
    const biEnvio = isAnonimo ? 'CONFIDENCIAL' : formBI;

    let catEnvio = formCategoria;
    let tipoEnvio = formTipo;
    let prioridadeEnvio = formPrioridade;
    let assuntoEnvio = formAssunto.trim();
    let mensagemEnvio = formDescricao.trim();
    let canalOrigemEnvio: 'contacto_geral' | 'cmpc' | 'conselhos' = 'contacto_geral';
    let conselhoAlvoEnvio: string | undefined = undefined;
    let nomeConselhoAlvoEnvio: string | undefined = undefined;
    let organizacaoEnvio: string | undefined = undefined;

    if (selectedChannel === 'conselhos') {
      canalOrigemEnvio = 'conselhos';
      const conselhoMap: Record<string, { nome: string; sigla: string }> = {
        'CACC': { nome: 'Conselho Municipal de Auscultação da Comunidade', sigla: 'CMAC / CACC' },
        'CMJ': { nome: 'Conselho Municipal da Juventude', sigla: 'CMJ' },
        'CMAS': { nome: 'Conselho Municipal de Acção Social', sigla: 'CMAS' }
      };
      const infoConselho = conselhoMap[formConselhoAlvo] || { nome: `Conselho Municipal (${formConselhoAlvo})`, sigla: formConselhoAlvo };
      conselhoAlvoEnvio = infoConselho.sigla;
      nomeConselhoAlvoEnvio = infoConselho.nome;
      organizacaoEnvio = formBairro || 'Cidadão / Sociedade Civil';
      catEnvio = `Conselhos Municipais: ${infoConselho.sigla}`;
      tipoEnvio = 'Sugestão';
      prioridadeEnvio = 'Alta';
      assuntoEnvio = `[CONSELHOS MUNICIPAIS - ${infoConselho.sigla}] ${formAssunto.trim()}`;

      mensagemEnvio = [
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `SUBMISSÃO AO CONSELHO MUNICIPAL`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `• CANAL DE ORIGEM: Participação Comunitária / Conselhos Municipais`,
        `• CONSELHO SELECIONADO: ${infoConselho.nome} (${infoConselho.sigla})`,
        `• ORGANIZAÇÃO / REPRESENTAÇÃO: ${organizacaoEnvio}`,
        `• NOME DO REPRESENTANTE: ${nomeEnvio}`,
        `• CONTACTO TELEFÓNICO: ${formTelefone}`,
        `• CORREIO ELETRÓNICO: ${formEmail || 'Não informado'}`,
        `• B.I. DO REPRESENTANTE: ${biEnvio}`,
        `• DISTRITO URBANO: ${formDistrito || 'Cacuaco'}`,
        `• DESTINATÁRIO INICIAL: Atendente Geral (Balcão Central) para Registo, Triagem e Reencaminhamento ao Secretariado Competente`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `TÍTULO DA PROPOSTA / ASSUNTO:`,
        `${formAssunto.trim()}`,
        ``,
        `DETALHES DO CONTRIBUTO / PROPOSTA / PEDIDO DE AUDIÊNCIA:`,
        `${formDescricao.trim()}`
      ].join('\n');
    } else if (selectedChannel === 'cmpc') {
      canalOrigemEnvio = 'cmpc';
      catEnvio = 'Comissão Municipal de Proteção Civil (CMPC)';
      tipoEnvio = 'Denúncia';
      prioridadeEnvio = 'Urgente';
      assuntoEnvio = `[CANAL DE DENÚNCIA / CMPC] ${formAssunto.trim()}`;

      mensagemEnvio = [
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `CANAL DE DENÚNCIA & PROTEÇÃO CIVIL (CMPC)`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `• CANAL DE ORIGEM: Piquete Municipal de Proteção Civil & Canal de Denúncia`,
        `• PONTO DE REFERÊNCIA / LOCAL DO RISCO: ${formBairro || 'Não especificado'}`,
        `• DISTRITO URBANO: ${formDistrito || 'Cacuaco'}`,
        `• COMUNICANTE / MUNÍCIPE: ${nomeEnvio}`,
        `• CONTACTO TELEFÓNICO: ${formTelefone}`,
        `• CORREIO ELETRÓNICO: ${formEmail || 'Não informado'}`,
        `• B.I.: ${biEnvio}`,
        `• GRAVIDADE / RISCO: Ocorrência Prioritária de Proteção Civil`,
        `• DESTINATÁRIO INICIAL: Atendente Geral (Balcão Central) para Triagem e Reencaminhamento aos Serviços Competentes`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `ASSUNTO / TIPO DE RISCO:`,
        `${formAssunto.trim()}`,
        ``,
        `DESCRIÇÃO DETALHADA DO RISCO / OCORRÊNCIA:`,
        `${formDescricao.trim()}`
      ].join('\n');
    } else {
      canalOrigemEnvio = 'contacto_geral';
      mensagemEnvio = [
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `📝 CONTACTO GERAL DO MUNÍCIPE (BALCÃO DIGITAL)`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `• CANAL DE ORIGEM: Falar Connosco / Contacto Geral`,
        `• TIPO DE PEDIDO: ${formTipo}`,
        `• CATEGORIA: ${formCategoria}`,
        `• MUNÍCIPE: ${nomeEnvio}`,
        `• B.I. / IDENTIFICAÇÃO: ${biEnvio}`,
        `• TELEFONE: ${formTelefone}`,
        `• CORREIO ELETRÓNICO: ${formEmail || 'Não informado'}`,
        `• DISTRITO URBANO: ${formDistrito}`,
        `• BAIRRO / MORADA: ${formBairro || 'Não especificado'}`,
        `• DESTINATÁRIO INICIAL: Atendente Geral (Balcão Central) para Triagem e Encaminhamento`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        `ASSUNTO:`,
        `${formAssunto.trim()}`,
        ``,
        `MENSAGEM:`,
        `${formDescricao.trim()}`
      ].join('\n');
    }

    const created = createNewProtocol({
      cidadaoNome: nomeEnvio,
      cidadaoEmail: formEmail,
      cidadaoTelefone: formTelefone,
      bi: biEnvio,
      distrito: formDistrito,
      bairro: formBairro || 'Não especificado',
      tipoPedido: tipoEnvio,
      categoria: catEnvio,
      prioridade: prioridadeEnvio,
      assunto: assuntoEnvio,
      mensagem: mensagemEnvio,
      anexos: formAnexos,
      canalOrigem: canalOrigemEnvio,
      conselhoAlvo: conselhoAlvoEnvio,
      nomeConselhoAlvo: nomeConselhoAlvoEnvio,
      organizacaoRepresentada: organizacaoEnvio
    });

    setGeneratedProtocol(created);
    setSubmitted(true);
  };

  const handleCadastramentoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nomeEnvio = formNome || 'Estabelecimento Comercial';
    const biEnvio = formBI || 'NIF-N/A';
    const catEnvio = 'Direção de Promoção do Desenvolvimento Económico Integrado';

    const created = createNewProtocol({
      cidadaoNome: nomeEnvio,
      cidadaoEmail: formEmail,
      cidadaoTelefone: formTelefone,
      bi: biEnvio,
      distrito: formDistrito,
      bairro: formBairro || 'Não especificado',
      tipoPedido: 'Pedido de Serviço',
      categoria: catEnvio,
      prioridade: 'Média',
      assunto: `Cadastramento Comercial: ${formAssunto}`,
      mensagem: formDescricao,
      anexos: []
    });

    setGeneratedProtocol(created);
    setSubmitted(true);
  };

  const handleSearchProtocol = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchProtocolInput.trim()) return;
    const query = searchProtocolInput.trim();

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
          dataSubmissao: p.data_submissao || p.dataSubmissao || new Date().toISOString().split('T')[0],
          setorResponsavel: p.setor_responsavel || p.setorResponsavel || 'Atendimento Geral',
          status: (p.status || p.estado || 'Recebido') as any,
          respostaOficial: p.respostaOficial || p.resposta_admin || p.resposta,
          respondidoPor: p.respondidoPor || p.respondido_por,
          dataResposta: p.dataResposta || p.data_resposta,
          historicoTramitacao: Array.isArray(p.historicoTramitacao) ? p.historicoTramitacao : [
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

    const list = getStoredProtocols();
    const qLower = query.toLowerCase();
    const qNoSpecial = qLower.replace(/[^a-z0-9]/g, '');
    const match = list.find(p => {
      const pNum = (p.protocolo || '').toLowerCase();
      const pBi = (p.bi || '').toLowerCase();
      const pTel = (p.cidadaoTelefone || '').toLowerCase().replace(/[^0-9]/g, '');
      return (
        pNum === qLower ||
        pNum.replace(/[^a-z0-9]/g, '').includes(qNoSpecial) ||
        pBi === qLower ||
        (qNoSpecial.length >= 6 && pBi.replace(/[^a-z0-9]/g, '').includes(qNoSpecial)) ||
        pTel.includes(qLower.replace(/[^0-9]/g, ''))
      );
    });
    setFoundProtocol(match || null);
    setProtocolSearchAttempted(true);
  };

  const getStatusColor = (status: CitizenProtocol['status']) => {
    switch (status) {
      case 'Recebido':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Em análise':
        return 'bg-blue-100 text-[#1054A3] border-blue-300';
      case 'Encaminhado':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      case 'Em atendimento':
        return 'bg-blue-50 text-blue-900 border-blue-200';
      case 'Respondido':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Concluído':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'Arquivado':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const getPriorityBadge = (prio: CitizenProtocol['prioridade']) => {
    switch (prio) {
      case 'Urgente':
        return <span className="bg-red-50 text-red-800 border border-red-200 text-[10px] px-2 py-0.5 rounded-full font-bold">Urgente</span>;
      case 'Alta':
        return <span className="bg-blue-50 text-blue-800 border border-blue-200 text-[10px] px-2 py-0.5 rounded-full font-bold">Alta</span>;
      case 'Média':
        return <span className="bg-slate-100 text-slate-700 border border-slate-200 text-[10px] px-2 py-0.5 rounded-full font-bold">Média</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 border border-slate-200 text-[10px] px-2 py-0.5 rounded-full font-bold">Baixa</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 pb-16">
      {/* Header Limpo Sem Fundo Azul (Conforme Solicitado) */}
      <div className="max-w-7xl mx-auto px-4 pt-6 pb-2">
        <Breadcrumb items={[{ label: 'Início', path: '/' }, { label: 'Falar Connosco' }]} />
        <div className="mt-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Falar Connosco
          </h1>
          <div className="w-12 h-1 bg-[#1054A3] rounded-full mt-2 mb-2" />
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            Envie-nos sugestões, dúvidas, reclamações ou agende o atendimento físico na sede municipal.
          </p>
        </div>
      </div>

      {/* CONTEÚDO PRINCIPAL COM BARRA LATERAL E SELETOR DE CANAL */}
      <div className="max-w-7xl mx-auto px-4 mt-6">
        
        {/* SELETOR PRINCIPAL DE CANAL (CONFORME FOTO DE REFERÊNCIA + BOTAO DE PROTOCOLO) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs mb-8">
          <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider block mb-3 px-1">
            CANAL DE CONTACTO
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2.5">
            {/* 1. CONTACTO GERAL */}
            <button
              onClick={() => {
                setSelectedChannel('geral');
                setActiveSubTab('contacto');
                setSearchParams({ tab: 'contacto' });
              }}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wide transition-all cursor-pointer text-left border ${
                selectedChannel === 'geral' && activeSubTab !== 'protocolo'
                  ? 'bg-[#1054A3] text-white border-[#1054A3] shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
            >
              <MessageSquare className={`w-4 h-4 shrink-0 ${selectedChannel === 'geral' && activeSubTab !== 'protocolo' ? 'text-white' : 'text-[#1054A3]'}`} />
              <span className="truncate">CONTACTO GERAL</span>
            </button>

            {/* 2. CMPC – COMISSÃO MUNICIPAL DE PROTEÇÃO CIVIL */}
            <button
              onClick={() => {
                setSelectedChannel('cmpc');
                setSearchParams({ tab: 'cmpc' });
              }}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wide transition-all cursor-pointer text-left border ${
                selectedChannel === 'cmpc'
                  ? 'bg-[#1054A3] text-white border-[#1054A3] shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
            >
              <AlertTriangle className={`w-4 h-4 shrink-0 ${selectedChannel === 'cmpc' ? 'text-white' : 'text-[#1054A3]'}`} />
              <span className="truncate">CMPC – PROTEÇÃO CIVIL</span>
            </button>

            {/* 3. CONSELHOS MUNICIPAIS */}
            <button
              onClick={() => {
                setSelectedChannel('conselhos');
                setSearchParams({ tab: 'conselhos' });
              }}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wide transition-all cursor-pointer text-left border ${
                selectedChannel === 'conselhos'
                  ? 'bg-[#1054A3] text-white border-[#1054A3] shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
            >
              <Users className={`w-4 h-4 shrink-0 ${selectedChannel === 'conselhos' ? 'text-white' : 'text-slate-600'}`} />
              <span className="truncate">CONSELHOS MUNICIPAIS</span>
            </button>

            {/* 4. ACOMPANHAMENTO DE PROTOCOLO */}
            <button
              onClick={() => {
                setSelectedChannel('geral');
                setActiveSubTab('protocolo');
                setSearchParams({ tab: 'protocolo' });
              }}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-wide transition-all cursor-pointer text-left border ${
                selectedChannel === 'geral' && activeSubTab === 'protocolo'
                  ? 'bg-[#1054A3] text-white border-[#1054A3] shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
              }`}
            >
              <Search className={`w-4 h-4 shrink-0 ${selectedChannel === 'geral' && activeSubTab === 'protocolo' ? 'text-white' : 'text-[#1054A3]'}`} />
              <span className="truncate">ACOMPANHAMENTO DE PROTOCOLO</span>
            </button>
          </div>

          {/* NOTA INSTITUCIONAL SOBRE CADASTRAMENTO COMERCIAL */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-700">
            <div className="flex items-center gap-2.5">
              <Store className="w-4 h-4 text-[#1054A3] shrink-0" />
              <span>
                <strong>Nota sobre Cadastramento Comercial:</strong> A Ficha de Cadastramento de Estabelecimentos Comerciais é gerida pela <strong>Direção Municipal de Promoção do Desenvolvimento Económico Integrado</strong>.
              </span>
            </div>
            <Link
              to="/administracao?tab=cadastramento"
              className="px-3.5 py-1.5 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-lg text-[11px] whitespace-nowrap shadow-2xs transition-all flex items-center gap-1.5 shrink-0"
            >
              <span>Aceder na Direção Económica</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* --------------------------------------------------- */}
        {/* CANAL 1: CONTACTO GERAL & FORMULÁRIO UNIVERSAL */}
        {/* --------------------------------------------------- */}
        {selectedChannel === 'geral' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* SEÇÃO DE CONSULTA DE PROTOCOLO (`protocolo` tab) */}
            {activeSubTab === 'protocolo' ? (
              <div className="space-y-8">
                {/* Box de Pesquisa */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                  <div className="max-w-2xl mx-auto text-center space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-blue-100 text-[#0F52BA] mx-auto flex items-center justify-center font-bold">
                      <Search className="w-6 h-6" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Consulta e Acompanhamento de Protocolo
                    </h2>
                    <p className="text-slate-600 text-xs">
                      Insira o número do seu protocolo (Ex: <code className="bg-slate-100 px-2 py-0.5 rounded font-mono text-blue-700 font-bold">PROT-2026-000001</code>) ou o número de telefone associado para verificar o estado atual e a resposta oficial.
                    </p>

                    <form onSubmit={handleSearchProtocol} className="flex flex-col sm:flex-row gap-2 mt-4">
                      <input
                        type="text"
                        required
                        value={searchProtocolInput}
                        onChange={(e) => setSearchProtocolInput(e.target.value)}
                        placeholder="Ex: PROT-2026-000001 ou +244 923 112 334"
                        className="flex-1 px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none uppercase font-mono font-bold"
                      />
                      <button
                        type="submit"
                        className="px-6 py-3 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Search className="w-4 h-4" />
                        Consultar Pedido
                      </button>
                    </form>
                  </div>
                </div>

                {/* Resultado da Consulta */}
                {protocolSearchAttempted && (
                  <div>
                    {foundProtocol ? (
                      <div className="bg-white border border-slate-200 rounded-2xl shadow-md overflow-hidden">
                        <div className="bg-slate-900 text-white p-6 flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="bg-blue-500/20 text-blue-300 font-mono text-xs px-2.5 py-0.5 rounded border border-blue-400/30 font-bold">
                                {foundProtocol.protocolo}
                              </span>
                              {getPriorityBadge(foundProtocol.prioridade)}
                            </div>
                            <h3 className="text-lg font-bold text-white">
                              {foundProtocol.assunto}
                            </h3>
                            <p className="text-slate-400 text-xs mt-1">
                              Submetido em: {foundProtocol.dataSubmissao} • Distrito: {foundProtocol.distrito} ({foundProtocol.bairro})
                            </p>
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] text-slate-400 block uppercase tracking-wider font-bold mb-1">
                              Estado Atual do Pedido:
                            </span>
                            <span className={`px-3 py-1.5 rounded-full text-xs font-bold border inline-block ${getStatusColor(foundProtocol.status)}`}>
                              {foundProtocol.status}
                            </span>
                          </div>
                        </div>

                        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 border-b border-slate-200">
                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Requerente</span>
                            <p className="text-xs font-bold text-slate-900">{foundProtocol.cidadaoNome}</p>
                            <p className="text-xs text-slate-600">{foundProtocol.cidadaoTelefone}</p>
                            {foundProtocol.cidadaoEmail && <p className="text-xs text-slate-600">{foundProtocol.cidadaoEmail}</p>}
                            {foundProtocol.bi && <p className="text-xs font-mono text-slate-500">BI: {foundProtocol.bi}</p>}
                          </div>

                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Classificação</span>
                            <p className="text-xs font-bold text-slate-900">Tipo: {foundProtocol.tipoPedido}</p>
                            <p className="text-xs text-slate-600">Categoria: {foundProtocol.categoria}</p>
                            <p className="text-xs text-slate-600">Setor: {foundProtocol.setorResponsavel}</p>
                          </div>

                          <div className="space-y-2">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Descrição do Pedido</span>
                            <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed italic">
                              "{foundProtocol.mensagem}"
                            </p>
                          </div>
                        </div>

                        {/* BARRA DE DOCUMENTO OFICIAL EM PDF */}
                        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs text-slate-700 min-w-0">
                            <FileText className="w-4 h-4 text-[#1054A3] shrink-0" />
                            <span className="truncate">Documento Oficial Registado: <strong>{foundProtocol.documentoPdf?.nome || `Ficha_Oficial_${foundProtocol.protocolo}.pdf`}</strong></span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const opts = converterProtocoloParaPdfOptions(foundProtocol);
                              const nome = foundProtocol.dadosCriacaoEntidade?.documentoPdf?.nome || foundProtocol.documentoPdf?.nome || `Ficha_Oficial_${foundProtocol.protocolo}.pdf`;
                              const dataUrl = foundProtocol.dadosCriacaoEntidade?.documentoPdf?.dataUrl || foundProtocol.documentoPdf?.dataUrl;
                              descarregarPdfSeguro(nome, dataUrl, opts);
                            }}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 cursor-pointer shadow-xs transition-colors shrink-0"
                          >
                            <Download className="w-4 h-4" />
                            <span>Descarregar Ficha / Convocatória (PDF)</span>
                          </button>
                        </div>

                        {/* BANNER DE CONVOCATÓRIA OFICIAL POR SMS */}
                        {foundProtocol.dadosConvocatoria && foundProtocol.dadosConvocatoria.dataComparência && (
                          <div className="p-6 bg-emerald-50/90 border-b-2 border-emerald-400 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold shadow-2xs">
                                  <Smartphone className="w-4 h-4" />
                                </div>
                                <div>
                                  <span className="text-[10px] font-mono text-emerald-800 font-bold uppercase tracking-wider block">
                                    Convocatória Oficial da Administração Municipal • Notificação SMS
                                  </span>
                                  <h4 className="text-sm font-extrabold text-emerald-950">
                                    Comparecência Presencial para Assinatura do Processo
                                  </h4>
                                </div>
                              </div>
                              <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2.5 py-1 rounded-full border border-emerald-300">
                                SMS Emitida
                              </span>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white p-4 rounded-xl border border-emerald-200 text-xs text-emerald-950">
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase block">Data Marcada:</span>
                                <strong className="text-sm text-emerald-900">{foundProtocol.dadosConvocatoria.dataComparência} às {foundProtocol.dadosConvocatoria.horario || '09:30'}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase block">Local de Atendimento:</span>
                                <strong className="text-xs text-slate-800">{foundProtocol.dadosConvocatoria.localGabinete}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold text-slate-400 uppercase block">Contacto Notificado:</span>
                                <span className="font-mono font-bold text-slate-800">{foundProtocol.cidadaoTelefone}</span>
                              </div>
                              <div className="md:col-span-3 pt-2 border-t border-slate-100">
                                <span className="text-[10px] font-bold text-slate-400 uppercase block">Documentos Originais a Apresentar para Assinatura:</span>
                                <strong className="text-xs text-slate-900">{foundProtocol.dadosConvocatoria.documentosNecessarios}</strong>
                              </div>
                            </div>

                            {foundProtocol.dadosConvocatoria.observacoes && (
                              <p className="text-xs text-emerald-900 italic bg-white/70 p-3 rounded-lg border border-emerald-200">
                                "{foundProtocol.dadosConvocatoria.observacoes}"
                              </p>
                            )}
                          </div>
                        )}

                        {foundProtocol.respostaOficial && (
                          <div className="p-6 bg-emerald-50/60 border-b border-emerald-200">
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 font-bold">
                                <CheckCircle2 className="w-5 h-5" />
                              </div>
                              <div>
                                <span className="text-xs font-bold text-emerald-900 uppercase tracking-wide block">
                                  Resposta Oficial da Administração Municipal:
                                </span>
                                <p className="text-xs text-emerald-950 mt-1 font-medium leading-relaxed bg-white p-4 rounded-xl border border-emerald-200 shadow-2xs">
                                  {foundProtocol.respostaOficial}
                                </p>
                                <p className="text-[11px] text-emerald-700 font-bold mt-2">
                                  Técnico Responsável: {foundProtocol.respondidoPor || 'Gabinete de Atendimento'} • Data: {foundProtocol.dataResposta || 'Recente'}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="p-6 bg-slate-50/50">
                          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-[#1054A3]" />
                            Histórico de Tramitação e Ações Registadas
                          </h4>

                          <div className="space-y-4 relative pl-4 border-l-2 border-slate-200 ml-2">
                            {foundProtocol.historicoTramitacao?.map((hist, idx) => (
                              <div key={idx} className="relative group">
                                <div className="absolute -left-[21px] top-1 w-3 h-3 rounded-full bg-[#1054A3] ring-4 ring-white" />
                                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs text-xs space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-900">{hist.acao}</span>
                                    <span className="text-[10px] font-mono text-slate-400">{hist.data}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-600">
                                    Responsável: <strong className="text-slate-800">{hist.responsavel}</strong> ({hist.setor})
                                  </p>
                                  {hist.observacao && (
                                    <p className="text-[11px] text-slate-500 italic bg-slate-50 p-2 rounded border border-slate-100">
                                      {hist.observacao}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center text-rose-800 space-y-2">
                        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
                        <h3 className="font-bold text-sm">Protocolo Não Encontrado</h3>
                        <p className="text-xs text-rose-700 max-w-md mx-auto">
                          Não foi localizado nenhum requerimento com a chave "<strong className="font-mono">{searchProtocolInput}</strong>". Verifique se digitou corretamente o código.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* FORMULÁRIO DE CONTACTO GERAL & PAINEL DE CONTACTOS */
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Form Columna Principal */}
                <div className="lg:col-span-2 space-y-6">
                  {submitted && generatedProtocol ? (
                    <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-6 sm:p-8 space-y-6 shadow-md">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xl shadow-md">
                          <CheckCircle2 className="w-7 h-7" />
                        </div>
                        <div>
                          <h3 className="text-lg font-extrabold text-emerald-950">
                            Pedido Registado com Sucesso!
                          </h3>
                          <p className="text-xs text-emerald-800">
                            A sua solicitação deu entrada no sistema da Administração Municipal de Cacuaco.
                          </p>
                        </div>
                      </div>

                      <div className="bg-white p-5 rounded-xl border border-emerald-200 space-y-3 font-mono text-xs shadow-2xs">
                        <div className="flex justify-between border-b pb-2">
                          <span className="text-slate-500">Número de Protocolo:</span>
                          <strong className="text-emerald-700 text-sm font-bold">{generatedProtocol.protocolo}</strong>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                          <span className="text-slate-500">Data e Hora:</span>
                          <span className="text-slate-800">{generatedProtocol.dataSubmissao}</span>
                        </div>
                        <div className="flex justify-between border-b pb-2">
                          <span className="text-slate-500">Estado Inicial:</span>
                          <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-bold">{generatedProtocol.status}</span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          onClick={() => {
                            setSearchProtocolInput(generatedProtocol.protocolo);
                            setFoundProtocol(generatedProtocol);
                            setProtocolSearchAttempted(true);
                            setActiveSubTab('protocolo');
                          }}
                          className="flex-1 py-3 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Search className="w-4 h-4" />
                          Acompanhar este Protocolo
                        </button>

                        <button
                          onClick={() => {
                            setSubmitted(false);
                            resetForm();
                          }}
                          className="py-3 px-4 bg-white hover:bg-slate-100 border border-emerald-300 text-slate-800 font-bold rounded-xl text-xs transition-all cursor-pointer"
                        >
                          Submeter Novo Pedido
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleFormSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
                      <div className="border-b border-slate-100 pb-4">
                        <span className="text-[10px] font-bold text-blue-700 uppercase tracking-widest block">
                          Formulário Oficial de Atendimento
                        </span>
                        <h2 className="text-xl font-bold text-slate-900 mt-1">
                          Contacto Geral e Atendimento ao Cidadão
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Preencha os campos abaixo para dar entrada do seu processo na Administração de Cacuaco.
                        </p>
                      </div>

                      <div className="space-y-4">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">
                          1. Identificação do Cidadão / Requerente
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Nome Completo {!isAnonimo && <span className="text-rose-500">*</span>}
                            </label>
                            <input
                              type="text"
                              required={!isAnonimo}
                              disabled={isAnonimo}
                              value={isAnonimo ? 'Confidencial / Anónimo' : formNome}
                              onChange={(e) => setFormNome(e.target.value)}
                              placeholder="Ex: João Baptista Silva"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none disabled:bg-slate-200 disabled:text-slate-500"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Telefone de Contacto <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="tel"
                              required
                              value={formTelefone}
                              onChange={(e) => setFormTelefone(e.target.value)}
                              placeholder="Ex: +244 923 000 000"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Email <span className="text-slate-400 font-normal">(Opcional)</span>
                            </label>
                            <input
                              type="email"
                              value={formEmail}
                              onChange={(e) => setFormEmail(e.target.value)}
                              placeholder="Ex: joao.silva@email.com"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Bilhete de Identidade (BI) <span className="text-slate-400 font-normal">(Opcional)</span>
                            </label>
                            <input
                              type="text"
                              disabled={isAnonimo}
                              value={isAnonimo ? 'CONFIDENCIAL' : formBI}
                              onChange={(e) => setFormBI(e.target.value)}
                              placeholder="Ex: 005489210LA042"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none uppercase font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4 pt-2">
                        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2">
                          2. Localização e Detalhes da Comunicação
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Distrito Urbano <span className="text-rose-500">*</span>
                            </label>
                            <select
                              value={formDistrito}
                              onChange={(e) => setFormDistrito(e.target.value)}
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none font-bold text-slate-800"
                            >
                              <option value="Sede">Distrito Urbano de Cacuaco (Sede)</option>
                              <option value="Kicolo">Distrito Urbano do Kikolo</option>
                              <option value="Mulenvos">Distrito Urbano dos Mulenvos</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Bairro / Zona <span className="text-rose-500">*</span>
                            </label>
                            <input
                              type="text"
                              required
                              value={formBairro}
                              onChange={(e) => setFormBairro(e.target.value)}
                              placeholder="Ex: Bairro Comercial, Zona 3"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Assunto Resumido <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={formAssunto}
                            onChange={(e) => setFormAssunto(e.target.value)}
                            placeholder="Ex: Solicitação de iluminação pública na Rua Principal"
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Descrição Pormenorizada <span className="text-rose-500">*</span>
                          </label>
                          <textarea
                            required
                            rows={4}
                            value={formDescricao}
                            onChange={(e) => setFormDescricao(e.target.value)}
                            placeholder="Descreva detalhadamente a sua solicitação..."
                            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                          />
                        </div>
                      </div>

                      <FileUpload
                        label="Anexo de Documentos ou Imagens Comprovativas (Opcional)"
                        sublabel="Pode anexar fotografias ou ficheiros PDF (Máx: 10MB)"
                        multiple={true}
                        moduloOrigem="atendimento"
                        onFilesSelected={(files) => setFormAnexos(files)}
                      />

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            required
                            checked={formConsentimento}
                            onChange={(e) => setFormConsentimento(e.target.checked)}
                            className="w-4 h-4 mt-0.5 rounded text-[#1054A3] focus:ring-[#1054A3] border-slate-300"
                          />
                          <span className="text-xs text-slate-700 leading-relaxed">
                            Declaro que as informações prestadas são verdadeiras e autorizo o tratamento dos meus dados exclusivamente para resposta a este protocolo. <span className="text-rose-500 font-bold">*</span>
                          </span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-4 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-extrabold rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        Submeter Pedido e Gerar Protocolo
                      </button>
                    </form>
                  )}
                </div>

                {/* Coluna Lateral: Contactos Institucionais Diretos & Ciclo */}
                <div className="space-y-4">
                  {/* Card: Gabinete de Atendimento */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
                    <div className="flex items-center gap-2.5 border-b border-slate-100 pb-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#1054A3] flex items-center justify-center font-bold shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-xs sm:text-sm leading-tight">Gabinete de Atendimento</h3>
                        <p className="text-[10px] sm:text-[11px] text-slate-500">Administração Municipal de Cacuaco</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                        <span className="truncate"><strong>Horário:</strong> {contactosInfo.horario}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                        <span><strong>Telefone:</strong> {contactosInfo.telefone1}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                        <span className="truncate"><strong>Email:</strong> {contactosInfo.emailOficial}</span>
                      </div>

                      <div className="flex items-start gap-2 col-span-1 sm:col-span-2 lg:col-span-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0 mt-0.5" />
                        <span className="text-[11px] leading-snug"><strong>Endereço:</strong> {contactosInfo.endereco}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* --------------------------------------------------- */}
        {/* CANAL 2: CMPC – COMISSÃO MUNICIPAL DE PROTEÇÃO CIVIL */}
        {/* --------------------------------------------------- */}
        {selectedChannel === 'cmpc' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Formulário de Ocorrência à CMPC */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
              <div className="border-b border-slate-100 pb-4 mb-6">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                  Canal Direto de Notificação de Riscos
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  Comunicar Ocorrência ou Risco à Proteção Civil (CMPC)
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Submeta relatos de inundações, valas obstruídas, desabamentos ou perigos iminentes para acionamento imediato das equipas de terreno.
                </p>
              </div>

              {submitted && generatedProtocol ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-3 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <h4 className="font-bold text-slate-900 text-base">Ocorrência Comunicada à CMPC</h4>
                  <p className="text-xs text-slate-600">
                    O seu alerta foi encaminhado com sucesso para o Piquete da Comissão Municipal de Proteção Civil de Cacuaco.
                  </p>
                  <div className="inline-block bg-white px-4 py-2 rounded-lg border border-slate-200 font-mono font-bold text-slate-900 text-sm">
                    Protocolo CMPC: {generatedProtocol.protocolo}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Seu Nome / Contacto</label>
                      <input
                        type="text"
                        required
                        value={formNome}
                        onChange={(e) => setFormNome(e.target.value)}
                        placeholder="Ex: Manuel Agostinho"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Telefone Principal *</label>
                      <input
                        type="tel"
                        required
                        value={formTelefone}
                        onChange={(e) => setFormTelefone(e.target.value)}
                        placeholder="Ex: +244 923 000 000"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Distrito Urbano da Ocorrência *</label>
                      <select
                        value={formDistrito}
                        onChange={(e) => setFormDistrito(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-slate-900 focus:outline-none"
                      >
                        <option value="Sede">Distrito Urbano de Cacuaco (Sede)</option>
                        <option value="Kicolo">Distrito Urbano do Kikolo</option>
                        <option value="Mulenvos">Distrito Urbano dos Mulenvos</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Bairro / Ponto de Referência *</label>
                      <input
                        type="text"
                        required
                        value={formBairro}
                        onChange={(e) => setFormBairro(e.target.value)}
                        placeholder="Ex: Bairro Kicolo, junto à Vala Principal"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Assunto / Tipo de Risco *</label>
                    <input
                      type="text"
                      required
                      value={formAssunto}
                      onChange={(e) => setFormAssunto(e.target.value)}
                      placeholder="Ex: Obstrução de vala com risco de inundação de habitações"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Descrição Detalhada do Risco / Ocorrência *</label>
                    <textarea
                      required
                      rows={4}
                      value={formDescricao}
                      onChange={(e) => setFormDescricao(e.target.value)}
                      placeholder="Especifique a gravidade da situação, número de habitações afetadas ou vias bloqueadas..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                    />
                  </div>

                  <FileUpload
                    label="Anexo de Imagem ou Fotografia da Ocorrência (Opcional)"
                    sublabel="Upload de fotos do local afetado (Máx: 10MB)"
                    multiple={true}
                    moduloOrigem="cmpc"
                    onFilesSelected={(files) => setFormAnexos(files)}
                  />

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={formConsentimento}
                        onChange={(e) => setFormConsentimento(e.target.checked)}
                        className="w-4 h-4 mt-0.5 rounded text-slate-900 focus:ring-slate-900 border-slate-300"
                      />
                      <span className="text-xs text-slate-700 leading-relaxed">
                        Autorizo o envio destas informações prioritárias para o piquete de emergência da CMPC Cacuaco. <span className="text-red-600 font-bold">*</span>
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs sm:text-sm transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-slate-300" />
                    Enviar Notificação Urgente à CMPC
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* --------------------------------------------------- */}
        {/* CANAL 3: CONSELHOS MUNICIPAIS */}
        {/* --------------------------------------------------- */}
        {selectedChannel === 'conselhos' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Formulário de Submissão aos Conselhos */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="border-b border-slate-100 pb-4 mb-6">
                <span className="text-[10px] font-extrabold text-blue-700 uppercase tracking-widest block">
                  Participação Comunitária Ativa
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-1">
                  Submeter Proposta ou Pedido de Audiência aos Conselhos Municipais
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Líderes comunitários, associações e cidadãos podem submeter contributos, propostas de projetos ou solicitar presença nas sessões públicas dos conselhos.
                </p>
              </div>

              {submitted && generatedProtocol ? (
                <div className="bg-blue-50 border-2 border-blue-300 rounded-2xl p-6 space-y-4 text-center">
                  <CheckCircle2 className="w-10 h-10 text-blue-600 mx-auto" />
                  <h4 className="font-extrabold text-slate-900 text-base">Proposta Submetida ao Conselho Municipal!</h4>
                  <p className="text-xs text-slate-700">
                    O seu contributo foi registado e enviado para apreciação do secretariado do conselho selecionado.
                  </p>
                  <div className="inline-block bg-white px-4 py-2 rounded-xl border border-blue-200 font-mono font-bold text-blue-900 text-sm">
                    Protocolo: {generatedProtocol.protocolo}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFormSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Conselho de Destino *</label>
                      <select
                        value={formConselhoAlvo}
                        onChange={(e) => setFormConselhoAlvo(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                      >
                        <option value="CACC">Conselho Municipal de Auscultação da Comunidade</option>
                        <option value="CMJ">Conselho Municipal da Juventude</option>
                        <option value="CMAS">Conselho Municipal de Acção Social</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Organização / Representação *</label>
                      <input
                        type="text"
                        required
                        value={formBairro}
                        onChange={(e) => setFormBairro(e.target.value)}
                        placeholder="Ex: Associação de Moradores do Bairro Comercial"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Represenante *</label>
                      <input
                        type="text"
                        required
                        value={formNome}
                        onChange={(e) => setFormNome(e.target.value)}
                        placeholder="Ex: António Domingos"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Telefone de Contacto *</label>
                      <input
                        type="tel"
                        required
                        value={formTelefone}
                        onChange={(e) => setFormTelefone(e.target.value)}
                        placeholder="Ex: +244 923 000 000"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Título da Proposta ou Assunto *</label>
                    <input
                      type="text"
                      required
                      value={formAssunto}
                      onChange={(e) => setFormAssunto(e.target.value)}
                      placeholder="Ex: Proposta de melhoria do saneamento no mercado municipal"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Detalhes do Contributo / Proposta *</label>
                    <textarea
                      required
                      rows={4}
                      value={formDescricao}
                      onChange={(e) => setFormDescricao(e.target.value)}
                      placeholder="Descreva as motivações, benefícios comunitários e soluções propostas..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
                    />
                  </div>

                  <FileUpload
                    label="Anexo de Documento de Suporte / Memória Descritiva (Opcional)"
                    sublabel="Upload de PDF ou documento da proposta (Máx: 10MB)"
                    multiple={true}
                    moduloOrigem="conselhos"
                    onFilesSelected={(files) => setFormAnexos(files)}
                  />

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={formConsentimento}
                        onChange={(e) => setFormConsentimento(e.target.checked)}
                        className="w-4 h-4 mt-0.5 rounded text-[#1054A3] focus:ring-[#1054A3] border-slate-300"
                      />
                      <span className="text-xs text-slate-700 leading-relaxed">
                        Declaro que esta submissão expressa a posição da comunidade/entidade representada para apreco do conselho. <span className="text-rose-600 font-bold">*</span>
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-4 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-extrabold rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Users className="w-5 h-5" />
                    Submeter Proposta ao Conselho Municipal
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
