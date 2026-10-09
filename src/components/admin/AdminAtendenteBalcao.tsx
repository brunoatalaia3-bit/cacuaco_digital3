import React, { useState, useEffect, useMemo } from 'react';
import { 
  ClipboardList, 
  Mail, 
  Send, 
  CheckCircle2, 
  Clock, 
  Search, 
  FileText, 
  Phone, 
  MapPin, 
  User, 
  ChevronDown, 
  ChevronUp, 
  Download, 
  X, 
  Filter, 
  ShieldCheck, 
  RefreshCw,
  Smartphone,
  Calendar
} from 'lucide-react';
import { 
  getStoredProtocols, 
  saveStoredProtocols, 
  CitizenProtocol, 
  getStoredComunicadosInstitucionais, 
  addComunicadoInstitucional,
  logAuditEvent,
  addNotification
} from '../../data/municipalStore';
import { LISTA_DIRECOES_MUNICIPAIS } from '../../utils/rbac';
import { descarregarPdfSeguro, converterProtocoloParaPdfOptions } from '../../utils/pdfDocumentGenerator';
import { ComunicadoInstitucional } from '../../types';

interface AdminAtendenteBalcaoProps {
  userRole?: string;
  userEmail?: string;
  userNome?: string;
  userCargo?: string;
  onShowFeedback?: (msg: string) => void;
}

export const AdminAtendenteBalcao: React.FC<AdminAtendenteBalcaoProps> = ({
  userRole = 'atendimento_municipe',
  userEmail = 'atendimento@cacuaco.gov.ao',
  userNome = 'Maria João (Balcão Único)',
  userCargo = 'Técnico de Atendimento ao Munícipe',
  onShowFeedback
}) => {
  // Divisão Estrita por Abas solicitadas:
  // ABA 1: Protocolos do Público
  // ABA 2: Documentos & SMS Diretos
  const [activeTab, setActiveTab] = useState<'protocolos' | 'documentos_sms'>('protocolos');

  // Estado dos Protocolos (Aba 1)
  const [protocolos, setProtocolos] = useState<CitizenProtocol[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTipo, setFilterTipo] = useState<string>('todos');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'pendente' | 'encaminhado'>('pendente');
  const [selectedDestinoMap, setSelectedDestinoMap] = useState<Record<string, string>>({});
  const [expandedDescMap, setExpandedDescMap] = useState<Record<string, boolean>>({});
  const [observacaoMap, setObservacaoMap] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  // Estado dos Documentos & SMS Diretos (Aba 2)
  const [documentosSms, setDocumentosSms] = useState<ComunicadoInstitucional[]>([]);
  const [searchTermDocs, setSearchTermDocs] = useState('');
  const [selectedPdfModal, setSelectedPdfModal] = useState<{ nome: string; dataUrl: string } | null>(null);
  const [expandedDocsMap, setExpandedDocsMap] = useState<Record<string, boolean>>({});
  const [replyingDocId, setReplyingDocId] = useState<string | null>(null);
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

  // Carregar dados
  const loadData = () => {
    // Carregar protocolos
    const allProtocols = getStoredProtocols();
    setProtocolos(allProtocols);

    // Carregar comunicados e filtrar os pertinentes ao atendimento / circulares gerais
    const allComunicados = getStoredComunicadosInstitucionais();
    let directToAtendimento = allComunicados.filter(c => {
      const isAtendente = c.destinatarioTipo === 'atendente' || 
                          c.destinatarioTipo === 'balcao_unico' ||
                          c.destinatarioTipo === 'todos' ||
                          c.direcaoDestinoId === 'atendimento' ||
                          c.direcaoDestinoId === 'todos' ||
                          c.destinatarioNome?.toLowerCase().includes('bruno') ||
                          c.destinatarioNome?.toLowerCase().includes('atalaia') ||
                          c.destinatarioNome?.toLowerCase().includes('atendimento');
      const isCircularGeral = c.canal === 'circular_geral' || c.tipoComunicado === 'Ordem de Serviço';
      return isAtendente || isCircularGeral;
    });

    // Garantir que o atendente sempre tenha mensagens/avisos diretos disponíveis
    if (directToAtendimento.length === 0 && allComunicados.length > 0) {
      directToAtendimento = allComunicados.slice(0, 6);
    }
    setDocumentosSms(directToAtendimento);
  };

  useEffect(() => {
    loadData();

    const handleProtocolChange = () => {
      setProtocolos(getStoredProtocols());
    };

    const handleComunicadoChange = () => {
      const allComunicados = getStoredComunicadosInstitucionais();
      let direct = allComunicados.filter(c => 
        c.destinatarioTipo === 'atendente' || 
        c.destinatarioTipo === 'balcao_unico' ||
        c.destinatarioTipo === 'todos' ||
        c.direcaoDestinoId === 'atendimento' ||
        c.direcaoDestinoId === 'todos' ||
        c.destinatarioNome?.toLowerCase().includes('bruno') ||
        c.destinatarioNome?.toLowerCase().includes('atalaia') ||
        c.destinatarioNome?.toLowerCase().includes('atendimento') ||
        c.canal === 'circular_geral' ||
        c.tipoComunicado === 'Ordem de Serviço'
      );
      if (direct.length === 0 && allComunicados.length > 0) {
        direct = allComunicados.slice(0, 6);
      }
      setDocumentosSms(direct);
    };

    window.addEventListener('municipal_protocols_changed', handleProtocolChange);
    window.addEventListener('cacuaco_comunicados_changed', handleComunicadoChange);

    return () => {
      window.removeEventListener('municipal_protocols_changed', handleProtocolChange);
      window.removeEventListener('cacuaco_comunicados_changed', handleComunicadoChange);
    };
  }, []);

  // Pre-computar contagens e sugestões padrão de destino
  const pendingProtocolsCount = useMemo(() => {
    return protocolos.filter(p => p.status === 'Recebido' || p.status === 'Em análise' || !p.encaminhadoPorAtendente).length;
  }, [protocolos]);

  const forwardedProtocolsCount = useMemo(() => {
    return protocolos.filter(p => p.status === 'Encaminhado' || p.encaminhadoPorAtendente).length;
  }, [protocolos]);

  // Determinar sugestão de destino com base nas regras municipais:
  const getDefaultDestino = (protocol: CitizenProtocol): string => {
    const tipo = (protocol.tipoPedido || '').toLowerCase();
    const cat = (protocol.categoria || '').toLowerCase();
    const txt = (protocol.assunto + ' ' + protocol.mensagem).toLowerCase();

    if (tipo.includes('denún') || tipo.includes('denun') || tipo.includes('conselh') || tipo.includes('sugest')) {
      return 'admin_geral';
    }
    if (cat.includes('água') || cat.includes('agua') || cat.includes('energia') || txt.includes('conduta') || txt.includes('tubagem')) {
      return 'energia';
    }
    if (cat.includes('obra') || cat.includes('urban') || txt.includes('lote') || txt.includes('constru')) {
      return 'obras';
    }
    if (cat.includes('saúde') || cat.includes('saude') || txt.includes('hospital') || txt.includes('vacina')) {
      return 'saude';
    }
    if (cat.includes('educa') || txt.includes('escola') || txt.includes('aluno') || txt.includes('professor')) {
      return 'educacao';
    }
    if (cat.includes('fiscal') || txt.includes('fiscal')) {
      return 'fiscalizacao';
    }
    if (cat.includes('transp') || txt.includes('táxi') || txt.includes('tráfego')) {
      return 'transportes';
    }
    return 'admin_geral';
  };

  // Mapear nome legível do destino (sem emojis)
  const getDestinoLabel = (destinoId: string): string => {
    if (destinoId === 'admin_geral') return 'Administração (Gabinete do Administrador Geral)';
    if (destinoId === 'obras') return 'Direção de Obras (Infraestruturas e Habitação)';
    if (destinoId === 'saude') return 'Direção de Saúde';
    if (destinoId === 'educacao') return 'Direção de Educação';
    const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === destinoId);
    if (dir) return `Direção Municipal de ${dir.nome}`;
    if (destinoId === 'inst-escola-1') return 'Complexo Escolar nº 4022 - Vila Flor';
    if (destinoId === 'inst-escola-2') return 'Escola Primária nº 4015 - Sequele';
    if (destinoId === 'inst-hosp-1') return 'Hospital Municipal de Cacuaco';
    if (destinoId === 'inst-cs-1') return 'Centro de Saúde do Sequele';
    return destinoId;
  };

  // Handler para submeter Encaminhamento de Protocolo
  const handleValidarEncaminhar = (protocol: CitizenProtocol) => {
    const destinoId = selectedDestinoMap[protocol.id] || getDefaultDestino(protocol);
    const destinoNome = getDestinoLabel(destinoId);
    const obs = observacaoMap[protocol.id]?.trim() || '';

    setSubmittingId(protocol.id);

    setTimeout(() => {
      const nowStr = new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
      
      const updatedList = protocolos.map(p => {
        if (p.id === protocol.id) {
          const novoHistorico = [
            ...(p.historicoTramitacao || []),
            {
              data: nowStr,
              acao: 'Validado & Encaminhado pelo Atendente',
              responsavel: `${userNome}`,
              setor: destinoNome,
              observacao: obs || `Protocolo triado no Balcão Único e encaminhado formalmente para ${destinoNome}.`
            }
          ];

          return {
            ...p,
            direcaoDestinoId: destinoId,
            setorResponsavel: destinoNome,
            status: 'Encaminhado' as const,
            encaminhadoPorAtendente: true,
            historicoTramitacao: novoHistorico
          };
        }
        return p;
      });

      saveStoredProtocols(updatedList);
      setProtocolos(updatedList);

      // Sincronizar aviso/comunicado oficial institucional para a Direção ou Administração
      try {
        const destTipo = destinoId === 'admin_geral' ? 'admin_geral' : 'direcao';
        addComunicadoInstitucional({
          protocolo: protocol.protocolo,
          horaEnvio: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
          fluxo: 'atendente_para_admin',
          canal: 'sms',
          urgencia: protocol.prioridade === 'Urgente' ? 'Urgente (Alerta SMS Imediato)' : 'Prioritária',
          remetenteNome: `${userNome}`,
          remetenteCargo: `${userCargo}`,
          remetenteTelefone: '+244 923 000 771',
          destinatarioTipo: destTipo,
          destinatarioNome: destinoNome,
          destinatarioTelefone: '+244 923 112 233',
          direcaoDestinoId: destinoId,
          direcaoDestinoNome: destinoNome,
          tipoComunicado: 'SMS Munícipe Redirecionada',
          assunto: `[${protocol.tipoPedido.toUpperCase()}] ${protocol.assunto}`,
          mensagem: `Encaminhamento de requerimento do munícipe ${protocol.cidadaoNome} (${protocol.cidadaoTelefone}) do Bairro ${protocol.bairro || 'Cacuaco'}. Detalhes: ${protocol.mensagem}`,
          cidadaoNome: protocol.cidadaoNome,
          cidadaoTelefone: protocol.cidadaoTelefone,
          cidadaoBairro: protocol.bairro || 'Cacuaco',
          protocoloOriginal: protocol.protocolo,
          atendenteOrigemNome: userNome,
          documentoPdf: protocol.dadosCriacaoEntidade?.documentoPdf || protocol.documentoPdf,
          smsEntregue: true,
          smsOperadora: 'Unitel',
          smsNumeroDestino: '+244 923 112 233',
          smsDataEntrega: nowStr,
          status: 'Recebido'
        });
      } catch (e) {
        console.error('Falha ao sincronizar comunicado institucional:', e);
      }

      // Registar auditoria
      logAuditEvent({
        utilizadorNome: userNome || 'Atendente Balcão',
        utilizadorEmail: 'atendente@cacuaco.gov.ao',
        cargo: 'Atendente Balcão Único',
        acao: 'VALIDACAO_ENCAMINHAMENTO_PROTOCOLO',
        modulo: 'atendimento',
        detalhes: `Atendente encaminhou o protocolo ${protocol.protocolo} para ${destinoNome}`
      });

      // Notificação
      addNotification({
        titulo: 'Protocolo Encaminhado',
        mensagem: `Protocolo ${protocol.protocolo} de ${protocol.cidadaoNome} encaminhado para ${destinoNome}.`,
        tipo: 'protocolo'
      });

      setSubmittingId(null);
      if (onShowFeedback) {
        onShowFeedback(`Protocolo ${protocol.protocolo} validado e encaminhado com sucesso para ${destinoNome}!`);
      }
    }, 300);
  };

  // Enviar resposta rápida para SMS / Comunicado direto
  const handleSendDocReply = (doc: ComunicadoInstitucional) => {
    const text = (replyTextMap[doc.id] || '').trim();
    if (!text) {
      if (onShowFeedback) onShowFeedback('Por favor, escreva uma mensagem de resposta.');
      return;
    }

    logAuditEvent({
      utilizadorNome: userNome || 'Atendente Balcão',
      utilizadorEmail: userEmail || 'atendente@cacuaco.gov.ao',
      cargo: userCargo || 'Atendente Balcão Único',
      acao: 'RESPOSTA_COMUNICADO_DIRETO',
      modulo: 'atendimento',
      detalhes: `Atendente respondeu ao comunicado ${doc.numeroOficio || doc.assunto}: "${text}"`
    });

    addNotification({
      titulo: 'Resposta Enviada',
      mensagem: `Resposta enviada para ${doc.remetenteNome} referente a "${doc.assunto}".`,
      tipo: 'documento'
    });

    setReplyTextMap(prev => ({ ...prev, [doc.id]: '' }));
    setReplyingDocId(null);
    if (onShowFeedback) {
      onShowFeedback(`Resposta enviada com sucesso para ${doc.remetenteNome}!`);
    }
  };

  // Filtragem dos Protocolos (Aba 1)
  const filteredProtocols = useMemo(() => {
    return protocolos.filter(p => {
      // Busca
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const matchNum = p.protocolo?.toLowerCase().includes(q);
        const matchNome = p.cidadaoNome?.toLowerCase().includes(q);
        const matchTel = p.cidadaoTelefone?.toLowerCase().includes(q);
        const matchAssunto = p.assunto?.toLowerCase().includes(q);
        const matchBairro = p.bairro?.toLowerCase().includes(q);
        if (!matchNum && !matchNome && !matchTel && !matchAssunto && !matchBairro) {
          return false;
        }
      }

      // Filtro de Tipo
      if (filterTipo !== 'todos') {
        const t = (p.tipoPedido || '').toLowerCase();
        if (filterTipo === 'denuncia' && !t.includes('denún') && !t.includes('denun')) return false;
        if (filterTipo === 'reclamacao' && !t.includes('reclam')) return false;
        if (filterTipo === 'conselho' && !t.includes('conselh') && !t.includes('sugest')) return false;
        if (filterTipo === 'servico' && !t.includes('serviço') && !t.includes('servico') && !t.includes('requer')) return false;
      }

      // Filtro de Status
      if (filterStatus === 'pendente') {
        return p.status === 'Recebido' || p.status === 'Em análise' || !p.encaminhadoPorAtendente;
      }
      if (filterStatus === 'encaminhado') {
        return p.status === 'Encaminhado' || p.encaminhadoPorAtendente;
      }

      return true;
    });
  }, [protocolos, searchTerm, filterTipo, filterStatus]);

  // Filtragem dos Documentos & SMS Diretos (Aba 2)
  const filteredDocumentosSms = useMemo(() => {
    return documentosSms.filter(d => {
      if (!searchTermDocs.trim()) return true;
      const q = searchTermDocs.toLowerCase().trim();
      return (
        d.assunto?.toLowerCase().includes(q) ||
        d.remetenteNome?.toLowerCase().includes(q) ||
        d.mensagem?.toLowerCase().includes(q) ||
        d.numeroOficio?.toLowerCase().includes(q)
      );
    });
  }, [documentosSms, searchTermDocs]);

  // Cores de tipo de protocolo (neutras com borda sutil)
  const getBadgeStyle = (tipo: string) => {
    const t = tipo.toLowerCase();
    if (t.includes('denún') || t.includes('denun')) {
      return 'bg-slate-100 text-slate-800 border-slate-200';
    }
    if (t.includes('reclam')) {
      return 'bg-slate-100 text-slate-800 border-slate-200';
    }
    if (t.includes('conselh') || t.includes('sugest')) {
      return 'bg-slate-100 text-slate-800 border-slate-200';
    }
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      
      {/* 1. CABEÇALHO DO BALCÃO ÚNICO */}
      <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              BALCÃO ÚNICO DE ATENDIMENTO AO MUNÍCIPE
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Triagem de requerimentos, denúncias e conselhos com encaminhamento setorial.
            </p>
          </div>

          {/* Cartão de Operador Ativo */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg shrink-0">
            <User className="w-4 h-4 text-slate-500" />
            <div className="text-left text-xs">
              <span className="font-semibold text-slate-800">{userNome}</span>
              <span className="text-[10px] text-slate-500 ml-1.5">• Atendente</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CARTÕES DE ESTATÍSTICA (NÚMEROS) - BAIXOS, NÚMEROS MÉDIOS, FUNDO BRANCO E BORDA SUTIL SLATE-200 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-600">Total:</span>
          </div>
          <span className="text-sm font-bold text-slate-800">{protocolos.length}</span>
        </div>

        <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-600">Pendentes:</span>
          </div>
          <span className="text-sm font-bold text-slate-800">{pendingProtocolsCount}</span>
        </div>

        <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-600">Encaminhados:</span>
          </div>
          <span className="text-sm font-bold text-slate-800">{forwardedProtocolsCount}</span>
        </div>

        <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-600">Mensagens Directas:</span>
          </div>
          <span className="text-sm font-bold text-slate-800">{documentosSms.length}</span>
        </div>
      </div>

      {/* 3. ABAS PRINCIPAIS - PADDING E ALTURA COMPACTOS */}
      <div className="bg-white p-1.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 shadow-2xs">
        <div className="flex items-center gap-1.5">
          {/* ABA 1 */}
          <button
            type="button"
            onClick={() => setActiveTab('protocolos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'protocolos'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span>Protocolos do Público ({pendingProtocolsCount > 0 ? pendingProtocolsCount : protocolos.length})</span>
          </button>

          {/* ABA 2 */}
          <button
            type="button"
            onClick={() => setActiveTab('documentos_sms')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'documentos_sms'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>Documentos & SMS Diretos ({documentosSms.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={loadData}
          title="Atualizar Dados"
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* ===================================================================== */}
      {/* CONTEÚDO DA ABA 1: PROTOCOLOS DO PÚBLICO (DENÚNCIAS, RECLAMAÇÕES, CONSELHOS) */}
      {/* ===================================================================== */}
      {activeTab === 'protocolos' && (
        <div className="space-y-3 animate-in fade-in duration-150">
          
          {/* Barra de Filtros e Pesquisa */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-2.5 shadow-2xs">
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              {/* Campo de Pesquisa */}
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Pesquisar por protocolo, munícipe, telefone, assunto ou bairro..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Filtro de Estado (Pendente vs Encaminhado) */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setFilterStatus('pendente')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                    filterStatus === 'pendente'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pendentes ({pendingProtocolsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('encaminhado')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                    filterStatus === 'encaminhado'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Encaminhados ({forwardedProtocolsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('todos')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-all ${
                    filterStatus === 'todos'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todos ({protocolos.length})
                </button>
              </div>
            </div>

            {/* Filtros Rápidos de Categoria */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-slate-100">
              <span className="text-[11px] font-semibold text-slate-400 mr-1 flex items-center gap-1 shrink-0">
                <Filter className="w-4 h-4" /> Tipo:
              </span>
              {[
                { id: 'todos', label: 'Todos os Tipos' },
                { id: 'denuncia', label: 'Denúncias' },
                { id: 'reclamacao', label: 'Reclamações' },
                { id: 'conselho', label: 'Conselhos & Sugestões' },
                { id: 'servico', label: 'Pedidos de Serviço' }
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilterTipo(pill.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    filterTipo === pill.id
                      ? 'bg-slate-900 text-white font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Diretriz Operacional para o Atendente (sem emojis) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-700 flex items-center gap-2 shadow-2xs">
            <FileText className="w-4 h-4 text-slate-500 shrink-0" />
            <p className="text-[11px] leading-relaxed">
              <strong>Procedimento Oficial:</strong> Requerimentos, denúncias e conselhos do Portal são canalizados primariamente para o Gabinete do Administrador Geral ou Direção Setorial competente. Selecione o destino no cartão e clique em <strong>Validar & Encaminhar</strong>.
            </p>
          </div>

          {/* Lista de Cartões de Protocolo */}
          {filteredProtocols.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-xs font-bold text-slate-700">Nenhum protocolo encontrado</div>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                {searchTerm || filterTipo !== 'todos' 
                  ? 'Não existem registos que correspondam aos filtros selecionados.' 
                  : 'Não há novos protocolos pendentes de triagem no momento.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredProtocols.map((protocol) => {
                const isExpanded = expandedDescMap[protocol.id] || false;
                const isSubmitting = submittingId === protocol.id;
                const isForwarded = protocol.status === 'Encaminhado' || protocol.encaminhadoPorAtendente;
                const currentSelectedDestino = selectedDestinoMap[protocol.id] || getDefaultDestino(protocol);
                const hasLongText = (protocol.mensagem || '').length > 150;

                return (
                  <div
                    key={protocol.id}
                    className={`bg-white rounded-xl border transition-all p-4 space-y-3 shadow-2xs hover:border-slate-300 ${
                      isForwarded 
                        ? 'border-slate-200 bg-slate-50/30' 
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    {/* Linha Superior: Código, Data, Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                          {protocol.protocolo}
                        </span>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-4 h-4 text-slate-400" />
                          {protocol.dataSubmissao}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Tipo de Requerimento */}
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${getBadgeStyle(protocol.tipoPedido)}`}>
                          {protocol.tipoPedido}
                        </span>

                        {/* Prioridade */}
                        {protocol.prioridade === 'Urgente' ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                            Urgente
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            {protocol.prioridade}
                          </span>
                        )}

                        {/* Estado */}
                        {protocol.status === 'Convocado para Assinatura' || protocol.dadosConvocatoria?.dataComparência ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            Convocado p/ Assinatura ({protocol.dadosConvocatoria?.dataComparência || 'Marcado'})
                          </span>
                        ) : isForwarded ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            Encaminhado
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1">
                            <Clock className="w-4 h-4 text-slate-500" />
                            Pendente de Triagem
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Dados do Munícipe (Linha Limpa e Direta) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <User className="w-4 h-4 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Munícipe</div>
                          <div className="font-semibold text-slate-800 truncate" title={protocol.cidadaoNome}>
                            {protocol.cidadaoNome}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Telefone</div>
                          <a 
                            href={`tel:${protocol.cidadaoTelefone}`}
                            className="font-medium text-slate-700 hover:text-[#1054A3] transition-colors truncate"
                          >
                            {protocol.cidadaoTelefone}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Localização</div>
                          <div className="font-medium text-slate-700 truncate" title={`${protocol.bairro || 'Vila'}, ${protocol.distrito}`}>
                            {protocol.bairro ? `${protocol.bairro}, ` : ''}{protocol.distrito}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Assunto & Descrição do Problema */}
                    <div className="space-y-1">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {protocol.assunto}
                      </h3>
                      <div className="text-xs text-slate-600 leading-relaxed">
                        {isExpanded || !hasLongText ? (
                          <p>{protocol.mensagem}</p>
                        ) : (
                          <p>{protocol.mensagem.slice(0, 140)}...</p>
                        )}
                        {hasLongText && (
                          <button
                            type="button"
                            onClick={() => setExpandedDescMap(prev => ({ ...prev, [protocol.id]: !prev[protocol.id] }))}
                            className="text-[11px] font-semibold text-[#1054A3] hover:underline mt-1 cursor-pointer inline-flex items-center gap-0.5"
                          >
                            {isExpanded ? 'Ver menos' : 'Ver descrição completa'}
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Botão de Download do PDF Oficial */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">Documento: {protocol.documentoPdf?.nome || `Ficha_Oficial_${protocol.protocolo}.pdf`}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const opts = converterProtocoloParaPdfOptions(protocol);
                          const nome = protocol.dadosCriacaoEntidade?.documentoPdf?.nome || protocol.documentoPdf?.nome || `Ficha_Oficial_${protocol.protocolo}.pdf`;
                          const dataUrl = protocol.dadosCriacaoEntidade?.documentoPdf?.dataUrl || protocol.documentoPdf?.dataUrl;
                          descarregarPdfSeguro(nome, dataUrl, opts);
                        }}
                        className="px-2.5 py-1 text-[11px] font-bold text-[#1054A3] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Descarregar PDF</span>
                      </button>
                    </div>

                    {/* BANNER DE CONVOCATÓRIA PARA ASSINATURA (SE EMITIDA) */}
                    {(protocol.dadosConvocatoria?.dataComparência || protocol.status === 'Convocado para Assinatura') && (
                      <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2.5 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                        <div className="flex items-center gap-2">
                          <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
                          <div>
                            <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                              <span>Convocado p/ Assinatura Presencial (SMS Emitida)</span>
                            </div>
                            <div className="text-[11px] text-emerald-800 mt-0.5">
                              Comparecer em: <strong>{protocol.dadosConvocatoria?.dataComparência || 'Data marcada'} às {protocol.dadosConvocatoria?.horario || '09:30'}</strong> em <em>{protocol.dadosConvocatoria?.localGabinete || 'Administração Municipal'}</em>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const opts = converterProtocoloParaPdfOptions(protocol);
                            const nome = `Convocatoria_${protocol.protocolo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
                            const dataUrl = protocol.dadosCriacaoEntidade?.documentoPdf?.dataUrl || protocol.documentoPdf?.dataUrl;
                            descarregarPdfSeguro(nome, dataUrl, opts);
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
                        >
                          <Download className="w-3 h-3 text-white" />
                          <span>PDF Convocatória</span>
                        </button>
                      </div>
                    )}

                    {/* Banner de Estado ou Encaminhamento Efetuado */}
                    {isForwarded ? (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-slate-600 shrink-0" />
                          <div>
                            <span className="font-bold text-slate-900">Destino Oficial:</span>{' '}
                            <span className="font-semibold">{protocol.setorResponsavel}</span>
                            {protocol.historicoTramitacao && protocol.historicoTramitacao.length > 0 && (
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                {protocol.historicoTramitacao[protocol.historicoTramitacao.length - 1].acao} ({protocol.historicoTramitacao[protocol.historicoTramitacao.length - 1].data})
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Opção para reavaliar encaminhamento */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const updated = protocolos.map(p => p.id === protocol.id ? { ...p, status: 'Recebido' as const, encaminhadoPorAtendente: false } : p);
                              saveStoredProtocols(updated);
                              setProtocolos(updated);
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer"
                          >
                            Reavaliar Encaminhamento
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Formulário de Triagem: Dropdown de Destino + Botão "Validar & Encaminhar" */
                      <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                          {/* Dropdown de Destino (sem emojis) */}
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                              Selecionar Destino Competente *
                            </label>
                            <select
                              value={currentSelectedDestino}
                              onChange={(e) => setSelectedDestinoMap(prev => ({ ...prev, [protocol.id]: e.target.value }))}
                              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all cursor-pointer"
                            >
                              <optgroup label="Destinos Principais Solicitados">
                                <option value="admin_geral">Administração (Gabinete do Administrador Geral)</option>
                                <option value="obras">Direção de Obras (Infraestruturas e Habitação)</option>
                                <option value="saude">Direção de Saúde</option>
                                <option value="educacao">Direção de Educação</option>
                              </optgroup>
                              <optgroup label="Outras Direções Municipais">
                                <option value="energia">Direção de Energia e Águas</option>
                                <option value="transportes">Direção de Transportes e Mobilidade</option>
                                <option value="promocao">Direção de Promoção Económica</option>
                                <option value="fiscalizacao">Direção de Fiscalização</option>
                                <option value="agricultura">Direção da Agricultura e Pescas</option>
                                <option value="social">Direção da Ação Social</option>
                                <option value="ambiente">Direção do Ambiente e Saneamento</option>
                                <option value="comunicacao">Direção de Comunicação Social</option>
                              </optgroup>
                              <optgroup label="Instituições e Equipamentos Públicos">
                                <option value="inst-escola-1">Complexo Escolar nº 4022 - Vila Flor</option>
                                <option value="inst-escola-2">Escola Primária nº 4015 - Sequele</option>
                                <option value="inst-hosp-1">Hospital Municipal de Cacuaco</option>
                                <option value="inst-cs-1">Centro de Saúde do Sequele</option>
                              </optgroup>
                            </select>
                          </div>

                          {/* Botão Validar & Encaminhar */}
                          <div className="sm:self-end">
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => handleValidarEncaminhar(protocol)}
                              className="w-full sm:w-auto px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all disabled:opacity-50"
                            >
                              {isSubmitting ? (
                                <>
                                  <RefreshCw className="w-4 h-4 animate-spin" />
                                  <span>A Encaminhar...</span>
                                </>
                              ) : (
                                <>
                                  <Send className="w-4 h-4 text-blue-200" />
                                  <span>Validar & Encaminhar</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Campo Opcional de Observação Interna do Atendente */}
                        <div>
                          <input
                            type="text"
                            placeholder="Observação opcional para despacho..."
                            value={observacaoMap[protocol.id] || ''}
                            onChange={(e) => setObservacaoMap(prev => ({ ...prev, [protocol.id]: e.target.value }))}
                            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all"
                          />
                        </div>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* CONTEÚDO DA ABA 2: DOCUMENTOS & SMS DIRETOS (SEM EMOJIS, COMPACTO EM 2 LINHAS) */}
      {/* ===================================================================== */}
      {activeTab === 'documentos_sms' && (
        <div className="space-y-3 animate-in fade-in duration-150">
          
          {/* Barra Informativa e Pesquisa */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-600" />
                <span>COMUNICADOS, ORDENS & SMS DIRETOS AO BALCÃO</span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Mensagens normativas e avisos internos dirigidos à equipa de atendimento.
              </p>
            </div>

            {/* Pesquisa de Documentos */}
            <div className="relative w-full sm:w-72 shrink-0">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filtrar por assunto ou remetente..."
                value={searchTermDocs}
                onChange={(e) => setSearchTermDocs(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Lista de Documentos e SMS Diretos */}
          {filteredDocumentosSms.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
              <Mail className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-xs font-bold text-slate-700">Nenhum documento ou aviso direto registado</div>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                Não existem comunicados ou SMS diretos no momento.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredDocumentosSms.map((doc) => {
                const isExpanded = !!expandedDocsMap[doc.id];
                const isReplying = replyingDocId === doc.id;
                const destNome = doc.destinatarioNome || userNome || 'Bruno Atalaia';
                const horaPart = doc.horaEnvio ? `, ${doc.horaEnvio}` : '';

                return (
                  <div
                    key={doc.id}
                    className="bg-white rounded-xl border border-slate-200 p-3 hover:border-slate-300 transition-all shadow-2xs space-y-1.5"
                  >
                    {/* Linha 1: Assunto e Badge de Tipo */}
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {doc.assunto}
                      </h3>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                        {doc.canal === 'sms' ? 'SMS Direto' : 'Ofício / Circular'}
                      </span>
                    </div>

                    {/* Linha 2: Metadados (De, Para, Data) + Botões PDF e Ver Conteúdo */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex items-center gap-1 text-[11px] truncate">
                        <span>De: <strong className="text-slate-700 font-semibold">{doc.remetenteNome}</strong></span>
                        <span>•</span>
                        <span>Para: <strong className="text-slate-700 font-semibold">{destNome}</strong></span>
                        <span>•</span>
                        <span>{doc.dataEnvio}{horaPart}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {doc.documentoPdf && (
                          <button
                            type="button"
                            onClick={() => setSelectedPdfModal({
                              nome: doc.documentoPdf?.nome || 'Documento_Oficial.pdf',
                              dataUrl: doc.documentoPdf?.dataUrl || ''
                            })}
                            className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <FileText className="w-4 h-4 text-slate-600" />
                            <span>PDF</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setExpandedDocsMap(prev => ({ ...prev, [doc.id]: !prev[doc.id] }))}
                          className="px-2 py-0.5 rounded text-[11px] font-semibold text-[#1054A3] hover:bg-blue-50 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>{isExpanded ? 'Ocultar' : 'Ver Conteúdo'}</span>
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* EXPANDIDO (Ao clicar em "Ver Conteúdo") */}
                    {isExpanded && (
                      <div className="pt-2.5 mt-2 border-t border-slate-100 space-y-2.5">
                        <p className="text-xs text-slate-700 leading-relaxed italic bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          "{doc.mensagem}"
                        </p>

                        <div className="flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => setReplyingDocId(isReplying ? null : doc.id)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Send className="w-4 h-4 text-slate-500" />
                            <span>Responder</span>
                          </button>
                        </div>

                        {/* Formulário Inline de Resposta */}
                        {isReplying && (
                          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-2 mt-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              Resposta ao remetente ({doc.remetenteNome})
                            </label>
                            <textarea
                              rows={2}
                              placeholder="Escreva a resposta ou confirmação de receção..."
                              value={replyTextMap[doc.id] || ''}
                              onChange={(e) => setReplyTextMap(prev => ({ ...prev, [doc.id]: e.target.value }))}
                              className="w-full p-2 bg-white border border-slate-200 rounded text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setReplyingDocId(null)}
                                className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSendDocReply(doc)}
                                className="px-3 py-1 text-xs font-bold bg-[#1054A3] text-white rounded hover:bg-[#0D4485] transition-colors cursor-pointer"
                              >
                                Enviar Resposta
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* MODAL DE VISUALIZAÇÃO DE DOCUMENTO PDF */}
      {selectedPdfModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-5 space-y-4 shadow-xl border border-slate-200 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#1054A3] shrink-0" />
                <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                  {selectedPdfModal.nome}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPdfModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-center py-6 bg-slate-50 rounded-xl border border-slate-100 p-3">
              <FileText className="w-10 h-10 text-[#1054A3] mx-auto opacity-80" />
              <div>
                <p className="text-xs font-bold text-slate-800 break-all">{selectedPdfModal.nome}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Documento emitido pelos Serviços Municipais de Cacuaco</p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => descarregarPdfSeguro(selectedPdfModal.nome, selectedPdfModal.dataUrl)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-lg transition-colors shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Descarregar Ficheiro PDF</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedPdfModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
