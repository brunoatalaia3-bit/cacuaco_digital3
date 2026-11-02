import React, { useState, useEffect } from 'react';
import { 
  FileText, Plus, Search, Trash2, CheckCircle2, XCircle, Clock, Send, Eye, 
  ShieldAlert, ArrowRight, User, Building, MessageSquare, CornerDownRight, 
  Filter, RefreshCw, Archive, Share2, Check, AlertCircle, Building2, MapPin, 
  Phone, Mail, FileCheck, Layers, HelpCircle, Lock, ShieldCheck, Tag, Smartphone
} from 'lucide-react';
import { 
  getStoredProtocols, saveStoredProtocols, CitizenProtocol, 
  logAuditEvent, addNotification, addComunicadoInstitucional 
} from '../../data/municipalStore';
import { filterProtocolsByScope, NivelAcesso, AmbitoTipo, getNivelInfo } from '../../utils/rbac';

interface AdminServicosProps {
  onShowFeedback: (msg: string) => void;
  currentUser?: {
    id?: string | number;
    nome: string;
    email: string;
    cargo: string;
    nivel: NivelAcesso;
    ambitoTipo: AmbitoTipo;
    direcaoId?: string;
    instituicoesIds?: string[];
    areaSetorial?: string;
  };
}

export const AdminServicos: React.FC<AdminServicosProps> = ({ onShowFeedback, currentUser }) => {
  const [protocolsList, setProtocolsList] = useState<CitizenProtocol[]>(getStoredProtocols());

  
  // Filtros e Pesquisa
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [filterDistrict, setFilterDistrict] = useState<string>('todos');
  const [filterPriority, setFilterPriority] = useState<string>('todos');
  const [filterTipo, setFilterTipo] = useState<string>('todos');

  // Modais de Ação
  const [selectedProtocol, setSelectedProtocol] = useState<CitizenProtocol | null>(null);
  const [activeModal, setActiveModal] = useState<'view' | 'respond' | 'forward' | 'change_status' | 'redirect_sms' | null>(null);

  // Formulários de Modais
  const [respostaTexto, setRespostaTexto] = useState('');
  const [tecnicoNome, setTecnicoNome] = useState('Dr. António Francisco (Gabinete de Atendimento)');
  const [setorEncaminhamento, setSetorEncaminhamento] = useState('Infraestruturas');
  const [novoEstado, setNovoEstado] = useState<CitizenProtocol['status']>('Em análise');
  const [observacaoTexto, setObservacaoTexto] = useState('');

  // Redirecionamento de SMS para Administração Geral (Exclusivo Administrador Geral)
  const [smsRedirecionamentoTexto, setSmsRedirecionamentoTexto] = useState('');
  const [smsDestinatarioTipo] = useState<'admin_geral'>('admin_geral');
  const [smsUrgencia, setSmsUrgencia] = useState<'Normal' | 'Prioritária' | 'Urgente (Alerta SMS Imediato)'>('Urgente (Alerta SMS Imediato)');

  const reloadProtocols = () => {
    setProtocolsList(getStoredProtocols());
  };

  const handleRedirecionarSmsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProtocol) return;

    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

    // 1. Criar Comunicado / SMS na store oficial de comunicações da Administração - Exclusivo Admin Geral
    addComunicadoInstitucional({
      fluxo: 'atendente_para_admin',
      canal: 'sms',
      remetenteNome: currentUser?.nome || tecnicoNome,
      remetenteCargo: currentUser?.cargo || 'Técnico de Atendimento ao Munícipe',
      remetenteEmail: currentUser?.email || 'atendimento@cacuaco.gov.ao',
      remetenteTelefone: '+244 923 000 771',
      destinatarioTipo: 'admin_geral',
      destinatarioNome: 'Gabinete do Administrador Municipal Geral',
      destinatarioTelefone: '+244 923 112 233',
      direcaoDestinoId: 'admin_geral',
      direcaoDestinoNome: 'Administração Municipal (Gabinete do Administrador Geral)',
      tipoComunicado: 'SMS Munícipe Redirecionada',
      assunto: `SMS REDIRECIONADA [${selectedProtocol.protocolo}]: ${selectedProtocol.assunto}`,
      mensagem: smsRedirecionamentoTexto,
      urgencia: smsUrgencia,
      cidadaoNome: selectedProtocol.cidadaoNome,
      cidadaoTelefone: selectedProtocol.cidadaoTelefone,
      cidadaoBairro: selectedProtocol.bairro,
      protocoloOriginal: selectedProtocol.protocolo,
      atendenteOrigemNome: currentUser?.nome || tecnicoNome,
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: '+244 923 112 233',
      smsDataEntrega: nowStr,
      status: 'Recebido'
    });

    // 2. Registar no histórico de tramitação do protocolo
    const updatedList = protocolsList.map(p => {
      if (p.id === selectedProtocol.id) {
        const newHist = [
          ...(p.historicoTramitacao || []),
          {
            data: nowStr,
            acao: 'Redirecionado via SMS para Gabinete do Administrador Geral',
            responsavel: currentUser?.nome || tecnicoNome,
            setor: 'Gabinete do Administrador Geral',
            observacao: `Alerta SMS enviado ao Administrador Geral: "${smsRedirecionamentoTexto}"`
          }
        ];
        return {
          ...p,
          historicoTramitacao: newHist,
          status: p.status === 'Recebido' ? ('Encaminhado' as const) : p.status
        };
      }
      return p;
    });

    saveStoredProtocols(updatedList);
    setProtocolsList(updatedList);

    logAuditEvent({
      utilizadorNome: currentUser?.nome || tecnicoNome,
      utilizadorEmail: currentUser?.email || 'atendimento@cacuaco.gov.ao',
      cargo: currentUser?.cargo || 'Técnico de Atendimento ao Munícipe',
      acao: 'Redirecionamento de SMS para Administrador Geral',
      modulo: 'Atendimento & SMS',
      detalhes: `Protocolo ${selectedProtocol.protocolo} do cidadão ${selectedProtocol.cidadaoNome} redirecionado como SMS exclusivamente para o Gabinete do Administrador Geral`
    });

    addNotification({
      titulo: 'SMS Redirecionada para o Administrador Geral',
      mensagem: `O protocolo ${selectedProtocol.protocolo} (${selectedProtocol.cidadaoNome}) foi transmitido por SMS exclusivamente ao Gabinete do Administrador Geral.`,
      tipo: 'protocolo'
    });

    onShowFeedback(`SMS do protocolo ${selectedProtocol.protocolo} redirecionada com sucesso para o Administrador Geral!`);
    setActiveModal(null);
    setSmsRedirecionamentoTexto('');
  };

  useEffect(() => {
    reloadProtocols();
    const handleChanged = () => reloadProtocols();
    window.addEventListener('municipal_protocols_changed', handleChanged);
    return () => window.removeEventListener('municipal_protocols_changed', handleChanged);
  }, []);

  // 1. Filtragem estrita por Âmbito de Jurisdição do Utilizador (Âmbito Geral vs Âmbito Setorial)
  const scopedProtocols = filterProtocolsByScope(currentUser, protocolsList);

  // Informações de Perfil e Âmbito do Atendente
  const isAtendente = currentUser?.nivel === 'atendimento_municipe' || currentUser?.nivel === 'atendente';
  const isAtendenteSetorial = isAtendente && currentUser?.ambitoTipo === 'direcao';
  const isAtendenteGeral = isAtendente && (currentUser?.ambitoTipo === 'municipio' || !currentUser?.ambitoTipo);
  const direcaoAtribuidaNome = currentUser?.areaSetorial || 
    (currentUser?.direcaoId === 'educacao' ? 'Direção Municipal da Educação' :
     currentUser?.direcaoId === 'saude' ? 'Direção Municipal da Saúde' :
     currentUser?.direcaoId === 'transportes' ? 'Direção Municipal dos Transportes' :
     currentUser?.direcaoId === 'promocao' ? 'Direção de Desenvolvimento Económico & Mercados' :
     currentUser?.direcaoId === 'fiscalizacao' ? 'Direção Municipal da Fiscalização' :
     currentUser?.direcaoId === 'agricultura' ? 'Direção de Agricultura, Pecuária e Pescas' :
     currentUser?.direcaoId === 'social' ? 'Direção da Ação Social, Cultura e Desporto' :
     currentUser?.direcaoId === 'ambiente' ? 'Direção de Ambiente e Saneamento' :
     currentUser?.direcaoId === 'obras' ? 'Direção de Infraestruturas e Obras' :
     currentUser?.direcaoId === 'energia' ? 'Direção de Energia e Águas' :
     currentUser?.direcaoId || 'Direção Setorial');

  // Cálculos do Dashboard de Indicadores no Âmbito Autorizado
  const totalRecebidos = scopedProtocols.length;
  const countPendentes = scopedProtocols.filter(p => p.status === 'Recebido').length;
  const countEmAnalise = scopedProtocols.filter(p => p.status === 'Em análise').length;
  const countEncaminhados = scopedProtocols.filter(p => p.status === 'Encaminhado').length;
  const countEmAtendimento = scopedProtocols.filter(p => p.status === 'Em atendimento').length;
  const countRespondidos = scopedProtocols.filter(p => p.status === 'Respondido').length;
  const countConcluidos = scopedProtocols.filter(p => p.status === 'Concluído').length;
  const countArquivados = scopedProtocols.filter(p => p.status === 'Arquivado').length;
  const tempoMedioResposta = '1.8 Dias Úteis'; // Mock Metric

  // Lista Filtrada por Busca e Critérios de Filtro
  const filteredProtocols = scopedProtocols.filter(p => {
    const matchesSearch = 
      p.protocolo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.cidadaoNome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.cidadaoTelefone.includes(searchTerm) ||
      p.assunto.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.bairro.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'todos' || p.status === filterStatus;
    const matchesDistrict = filterDistrict === 'todos' || p.distrito === filterDistrict;
    const matchesPriority = filterPriority === 'todos' || p.prioridade === filterPriority;
    const matchesTipo = filterTipo === 'todos' || p.tipoPedido === filterTipo;

    return matchesSearch && matchesStatus && matchesDistrict && matchesPriority && matchesTipo;
  });

  // Ação: Responder a um Protocolo
  const handleResponderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProtocol || !respostaTexto.trim()) return;

    /*
     * PHP Endpoint: POST /api/v1/admin/protocolos/responder.php
     */
    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

    const updatedList = protocolsList.map(p => {
      if (p.id === selectedProtocol.id) {
        const newHist = [
          ...(p.historicoTramitacao || []),
          {
            data: nowStr,
            acao: 'Resposta Oficial Elaborada',
            responsavel: tecnicoNome,
            setor: p.setorResponsavel,
            observacao: respostaTexto
          }
        ];

        return {
          ...p,
          status: 'Respondido' as CitizenProtocol['status'],
          respostaOficial: respostaTexto,
          respondidoPor: tecnicoNome,
          dataResposta: nowStr,
          historicoTramitacao: newHist
        };
      }
      return p;
    });

    saveStoredProtocols(updatedList);
    setProtocolsList(updatedList);

    // Auditoria e Notificação
    logAuditEvent({
      utilizadorNome: tecnicoNome,
      utilizadorEmail: 'atendimento@cacuaco.gov.ao',
      cargo: 'Técnico de Atendimento ao Munícipe',
      acao: 'Elaboração de Resposta Oficial ao Protocolo',
      modulo: 'Atendimento ao Munícipe',
      detalhes: `Apresentada resposta oficial ao protocolo ${selectedProtocol.protocolo}`
    });

    addNotification({
      titulo: 'Protocolo Respondido',
      mensagem: `O protocolo ${selectedProtocol.protocolo} de ${selectedProtocol.cidadaoNome} recebeu resposta oficial.`,
      tipo: 'protocolo'
    });

    onShowFeedback(`Resposta oficial registada no protocolo ${selectedProtocol.protocolo}!`);
    setActiveModal(null);
    setRespostaTexto('');
  };

  // Ação: Encaminhar Protocolo para Setor
  const handleEncaminharSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProtocol) return;

    /*
     * PHP Endpoint: POST /api/v1/admin/protocolos/encaminhar.php
     */
    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

    const setorNomeMap: Record<string, string> = {
      'Administração Geral': 'Gabinete do Administrador Geral',
      'Educação': 'Direção Municipal da Educação',
      'Saúde': 'Direção Municipal da Saúde',
      'Infraestruturas': 'Direção Municipal de Infraestruturas e Obras',
      'Proteção Civil (CMPC)': 'Comissão Municipal de Proteção Civil (CMPC)',
      'Ambiente': 'Direção Municipal do Ambiente e Espaços Verdes',
      'Serviços Urbanos': 'Direção de Saneamento e Serviços Urbanos'
    };

    const targetSetorLabel = setorNomeMap[setorEncaminhamento] || setorEncaminhamento;

    const updatedList = protocolsList.map(p => {
      if (p.id === selectedProtocol.id) {
        const newHist = [
          ...(p.historicoTramitacao || []),
          {
            data: nowStr,
            acao: `Encaminhado para ${targetSetorLabel}`,
            responsavel: tecnicoNome,
            setor: targetSetorLabel,
            observacao: observacaoTexto || `Processo remetido para análise técnica e intervenção setorial.`
          }
        ];

        return {
          ...p,
          status: 'Encaminhado' as CitizenProtocol['status'],
          setorResponsavel: targetSetorLabel,
          historicoTramitacao: newHist
        };
      }
      return p;
    });

    saveStoredProtocols(updatedList);
    setProtocolsList(updatedList);

    logAuditEvent({
      utilizadorNome: tecnicoNome,
      utilizadorEmail: 'atendimento@cacuaco.gov.ao',
      cargo: 'Técnico de Atendimento ao Munícipe',
      acao: 'Encaminhamento de Protocolo para Setor',
      modulo: 'Atendimento ao Munícipe',
      detalhes: `Protocolo ${selectedProtocol.protocolo} encaminhado para ${targetSetorLabel}`
    });

    addNotification({
      titulo: 'Protocolo Encaminhado',
      mensagem: `O protocolo ${selectedProtocol.protocolo} foi encaminhado para a área de ${targetSetorLabel}.`,
      tipo: 'protocolo'
    });

    onShowFeedback(`Protocolo ${selectedProtocol.protocolo} encaminhado para ${targetSetorLabel}!`);
    setActiveModal(null);
    setObservacaoTexto('');
  };

  // Ação: Alterar Estado do Protocolo
  const handleAlterarEstadoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProtocol) return;

    /*
     * PHP Endpoint: POST /api/v1/admin/protocolos/alterar_estado.php
     */
    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

    const updatedList = protocolsList.map(p => {
      if (p.id === selectedProtocol.id) {
        const newHist = [
          ...(p.historicoTramitacao || []),
          {
            data: nowStr,
            acao: `Estado Alterado para ${novoEstado}`,
            responsavel: tecnicoNome,
            setor: p.setorResponsavel,
            observacao: observacaoTexto || `Atualização manual de estado para ${novoEstado}`
          }
        ];

        return {
          ...p,
          status: novoEstado,
          historicoTramitacao: newHist
        };
      }
      return p;
    });

    saveStoredProtocols(updatedList);
    setProtocolsList(updatedList);

    logAuditEvent({
      utilizadorNome: tecnicoNome,
      utilizadorEmail: 'atendimento@cacuaco.gov.ao',
      cargo: 'Técnico de Atendimento ao Munícipe',
      acao: 'Alteração de Estado de Protocolo',
      modulo: 'Atendimento ao Munícipe',
      detalhes: `Estado do protocolo ${selectedProtocol.protocolo} alterado para ${novoEstado}`
    });

    onShowFeedback(`Estado do protocolo ${selectedProtocol.protocolo} alterado para ${novoEstado}!`);
    setActiveModal(null);
    setObservacaoTexto('');
  };

  // Ação Rápida: Arquivar Protocolo
  const handleArquivar = (protocol: CitizenProtocol) => {
    if (!window.confirm(`Tem a certeza que deseja arquivar o protocolo ${protocol.protocolo}?`)) return;

    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

    const updatedList = protocolsList.map(p => {
      if (p.id === protocol.id) {
        const newHist = [
          ...(p.historicoTramitacao || []),
          {
            data: nowStr,
            acao: 'Protocolo Arquivado',
            responsavel: 'Administrador Geral / Atendimento',
            setor: p.setorResponsavel,
            observacao: 'Processo arquivado na base de dados municipal.'
          }
        ];

        return {
          ...p,
          status: 'Arquivado' as CitizenProtocol['status'],
          historicoTramitacao: newHist
        };
      }
      return p;
    });

    saveStoredProtocols(updatedList);
    setProtocolsList(updatedList);

    logAuditEvent({
      utilizadorNome: 'Administrador Geral',
      utilizadorEmail: 'admin.geral@cacuaco.gov.ao',
      cargo: 'Administrador Geral',
      acao: 'Arquivamento de Protocolo',
      modulo: 'Atendimento ao Munícipe',
      detalhes: `Arquivado protocolo ${protocol.protocolo}`
    });

    onShowFeedback(`Protocolo ${protocol.protocolo} arquivado com sucesso!`);
  };

  const getStatusBadgeClass = (status: CitizenProtocol['status']) => {
    switch (status) {
      case 'Recebido':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Em análise':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Encaminhado':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Em atendimento':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'Respondido':
        return 'bg-teal-100 text-teal-800 border-teal-300';
      case 'Concluído':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'Arquivado':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };

  const getPriorityBadge = (prio: CitizenProtocol['prioridade']) => {
    switch (prio) {
      case 'Urgente':
        return <span className="bg-rose-100 text-rose-800 border border-rose-300 text-[10px] px-2 py-0.5 rounded-full font-bold">Urgente</span>;
      case 'Alta':
        return <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] px-2 py-0.5 rounded-full font-bold">Alta</span>;
      case 'Média':
        return <span className="bg-blue-100 text-blue-800 border border-blue-300 text-[10px] px-2 py-0.5 rounded-full font-bold">Média</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 border border-slate-300 text-[10px] px-2 py-0.5 rounded-full font-bold">Baixa</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* BANNER DE IDENTIFICAÇÃO DO ÂMBITO DE ATENDIMENTO (NÍVEL 6 E OUTROS) */}
      {isAtendente && (
        <div className={`p-4 rounded-2xl border transition-all ${
          isAtendenteSetorial 
            ? 'bg-amber-50/80 border-amber-300 text-amber-950' 
            : 'bg-blue-50/80 border-blue-300 text-blue-950'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className={`p-2.5 rounded-xl text-white shadow-xs shrink-0 ${
                isAtendenteSetorial ? 'bg-amber-600' : 'bg-[#1054A3]'
              }`}>
                {isAtendenteSetorial ? <Building2 className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    {isAtendenteSetorial ? 'Atendente Setorial' : 'Atendente Geral'}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    isAtendenteSetorial 
                      ? 'bg-amber-100 border-amber-300 text-amber-900' 
                      : 'bg-blue-100 border-blue-300 text-blue-900'
                  }`}>
                    Nível 6 — Atendente
                  </span>
                  <span className="text-[11px] font-mono opacity-80">
                    Âmbito: <strong>{isAtendenteSetorial ? direcaoAtribuidaNome : 'Todo o Município (Visão Global)'}</strong>
                  </span>
                </div>
                <p className="text-xs mt-0.5 opacity-90 leading-relaxed">
                  {isAtendenteSetorial 
                    ? `Visualização e gestão restrita aos pedidos e protocolos da ${direcaoAtribuidaNome}. Protocolos de outras Direções estão protegidos e inacessíveis.`
                    : 'Visão global e transversal de todos os protocolos municipais com capacidade de triagem, resposta e encaminhamento para as Direções municipais.'
                  }
                </p>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-2 self-start sm:self-auto bg-white/70 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-black/5 text-xs font-bold">
              <Tag className="w-3.5 h-3.5 text-slate-500" />
              <span>{filteredProtocols.length} {filteredProtocols.length === 1 ? 'Protocolo no seu Âmbito' : 'Protocolos no seu Âmbito'}</span>
            </div>
          </div>
        </div>
      )}

      {/* 1. INDICADORES DO DASHBOARD DE ATENDIMENTO AO MUNÍCIPE */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-2 sm:p-3 text-center shadow-2xs">
          <span className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">Recebidos</span>
          <p className="text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5 sm:mt-1">{totalRecebidos}</p>
          <span className="text-[8px] sm:text-[9px] text-slate-500 font-mono block truncate">Total Geral</span>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-2 sm:p-3 text-center shadow-2xs">
          <span className="text-[9px] sm:text-[10px] font-bold text-blue-700 uppercase tracking-wider block truncate">Novos</span>
          <p className="text-lg sm:text-xl font-extrabold text-blue-800 mt-0.5 sm:mt-1">{countPendentes}</p>
          <span className="text-[8px] sm:text-[9px] text-blue-600 font-mono block truncate">Status: Recebido</span>
        </div>

        <div className="bg-purple-50 border border-purple-200 rounded-xl p-2 sm:p-3 text-center shadow-2xs">
          <span className="text-[9px] sm:text-[10px] font-bold text-purple-700 uppercase tracking-wider block truncate">Em Análise</span>
          <p className="text-lg sm:text-xl font-extrabold text-purple-800 mt-0.5 sm:mt-1">{countEmAnalise}</p>
          <span className="text-[8px] sm:text-[9px] text-purple-600 font-mono block truncate">Triagem Técnica</span>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-2 sm:p-3 text-center shadow-2xs">
          <span className="text-[9px] sm:text-[10px] font-bold text-amber-700 uppercase tracking-wider block truncate">Encaminhados</span>
          <p className="text-lg sm:text-xl font-extrabold text-amber-800 mt-0.5 sm:mt-1">{countEncaminhados}</p>
          <span className="text-[8px] sm:text-[9px] text-amber-600 font-mono block truncate">Nos Setores</span>
        </div>

        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-2 sm:p-3 text-center shadow-2xs">
          <span className="text-[9px] sm:text-[10px] font-bold text-indigo-700 uppercase tracking-wider block truncate">Em Atendimento</span>
          <p className="text-lg sm:text-xl font-extrabold text-indigo-800 mt-0.5 sm:mt-1">{countEmAtendimento}</p>
          <span className="text-[8px] sm:text-[9px] text-indigo-600 font-mono block truncate">Em Execução</span>
        </div>

        <div className="bg-teal-50 border border-teal-200 rounded-xl p-2 sm:p-3 text-center shadow-2xs">
          <span className="text-[9px] sm:text-[10px] font-bold text-teal-700 uppercase tracking-wider block truncate">Respondidos</span>
          <p className="text-lg sm:text-xl font-extrabold text-teal-800 mt-0.5 sm:mt-1">{countRespondidos}</p>
          <span className="text-[8px] sm:text-[9px] text-teal-600 font-mono block truncate">Com Resposta</span>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2 sm:p-3 text-center shadow-2xs">
          <span className="text-[9px] sm:text-[10px] font-bold text-emerald-700 uppercase tracking-wider block truncate">Concluídos</span>
          <p className="text-lg sm:text-xl font-extrabold text-emerald-800 mt-0.5 sm:mt-1">{countConcluidos}</p>
          <span className="text-[8px] sm:text-[9px] text-emerald-600 font-mono block truncate">Finalizados</span>
        </div>

        <div className="bg-slate-900 text-white rounded-xl p-2 sm:p-3 text-center shadow-2xs">
          <span className="text-[9px] sm:text-[10px] font-bold text-amber-400 uppercase tracking-wider block truncate">Tempo Médio</span>
          <p className="text-sm font-extrabold text-white mt-1 sm:mt-1.5">{tempoMedioResposta}</p>
          <span className="text-[8px] sm:text-[9px] text-slate-400 font-mono block truncate">Média Municipal</span>
        </div>
      </div>

      {/* 2. BARRA DE PESQUISA E FILTROS AVANÇADOS */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5 sm:gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 w-full min-w-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por protocolo, munícipe, telefone, bairro..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-[#1054A3] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Filtro Estado */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full sm:w-auto px-2 py-1.5 sm:py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 focus:ring-2 focus:ring-[#1054A3]"
            >
              <option value="todos">Todos os Estados</option>
              <option value="Recebido">Recebido</option>
              <option value="Em análise">Em análise</option>
              <option value="Encaminhado">Encaminhado</option>
              <option value="Em atendimento">Em atendimento</option>
              <option value="Respondido">Respondido</option>
              <option value="Concluído">Concluído</option>
              <option value="Arquivado">Arquivado</option>
            </select>

            {/* Filtro Distrito */}
            <select
              value={filterDistrict}
              onChange={(e) => setFilterDistrict(e.target.value)}
              className="w-full sm:w-auto px-2 py-1.5 sm:py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 focus:ring-2 focus:ring-[#1054A3]"
            >
              <option value="todos">Todos os Distritos</option>
              <option value="Cacuaco Sede">Cacuaco Sede</option>
              <option value="Kikolo">Kikolo</option>
              <option value="Mulenvos">Mulenvos</option>
            </select>

            {/* Filtro Prioridade */}
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="w-full sm:w-auto px-2 py-1.5 sm:py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-700 focus:ring-2 focus:ring-[#1054A3]"
            >
              <option value="todos">Todas Prioridades</option>
              <option value="Urgente">Urgente</option>
              <option value="Alta">Alta</option>
              <option value="Média">Média</option>
              <option value="Baixa">Baixa</option>
            </select>

            <button
              onClick={() => {
                setSearchTerm('');
                setFilterStatus('todos');
                setFilterDistrict('todos');
                setFilterPriority('todos');
                setFilterTipo('todos');
              }}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer justify-self-center sm:justify-self-auto"
              title="Limpar Filtros"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. TABELA / CARDS DE GESTÃO DOS PEDIDOS DOS MUNÍCIPES */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
        <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
          <span>Pedidos e Requerimentos do Munícipe ({filteredProtocols.length})</span>
          <span className="text-[10px] font-mono text-slate-400">Atendimento Municipal</span>
        </div>

        {/* 3A. VISÃO EM CARTÕES NO CELULAR (block md:hidden) */}
        <div className="block md:hidden divide-y divide-slate-100">
          {filteredProtocols.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs">
              Nenhum protocolo encontrado com os filtros aplicados.
            </div>
          ) : (
            filteredProtocols.map((prot) => (
              <div key={`m-${prot.id}`} className="p-3.5 space-y-2.5 hover:bg-slate-50/60 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-bold text-blue-900 block truncate">{prot.protocolo}</span>
                    <h4 className="font-bold text-slate-900 text-xs mt-0.5 truncate">{prot.cidadaoNome}</h4>
                    <p className="text-[11px] font-mono text-slate-500 truncate">{prot.cidadaoTelefone}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-block ${getStatusBadgeClass(prot.status)}`}>
                      {prot.status}
                    </span>
                    <div className="block">{getPriorityBadge(prot.prioridade)}</div>
                  </div>
                </div>

                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-[11px] space-y-1 text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{prot.tipoPedido || 'Atendimento'}</span>
                    <span className="text-slate-400 font-mono">{prot.dataSubmissao}</span>
                  </div>
                  <p className="truncate text-slate-700">
                    <span className="font-medium text-slate-500">Local: </span>
                    {prot.bairro ? `${prot.bairro}, ` : ''}{prot.distrito}
                  </p>
                  {prot.assunto && (
                    <p className="truncate text-slate-800 font-medium">
                      "{prot.assunto}"
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-1.5 flex-wrap pt-1">
                  <button
                    onClick={() => { setSelectedProtocol(prot); setActiveModal('view'); }}
                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-700" /> Ver
                  </button>
                  <button
                    onClick={() => { setSelectedProtocol(prot); setRespostaTexto(prot.respostaOficial || ''); setActiveModal('respond'); }}
                    className="px-2 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Responder
                  </button>
                  <button
                    onClick={() => {
                      setSelectedProtocol(prot);
                      setSmsRedirecionamentoTexto(`[SMS BALCÃO ÚNICO - Cidadão: ${prot.cidadaoNome} | Tel: ${prot.cidadaoTelefone}]: ${prot.assunto} (Bairro: ${prot.bairro}). Solicitamos despacho superior da Administração.`);
                      setActiveModal('redirect_sms');
                    }}
                    className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-emerald-600" /> SMS
                  </button>
                  <button
                    onClick={() => { setSelectedProtocol(prot); setActiveModal('forward'); }}
                    className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Encaminhar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 3B. VISÃO EM TABELA PARA COMPUTADORES & TABLETS (hidden md:block) */}
        <div className="hidden md:block overflow-x-auto w-full max-w-full">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3">Protocolo</th>
                <th className="p-3">Cidadão / Contacto</th>
                <th className="p-3">Tipo / Categoria</th>
                <th className="p-3">Prioridade</th>
                <th className="p-3">Bairro / Distrito</th>
                <th className="p-3">Data</th>
                <th className="p-3">Estado</th>
                <th className="p-3 text-right">Ações de Gestão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProtocols.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-500 text-xs">
                    Nenhum protocolo encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredProtocols.map((prot) => (
                  <tr key={prot.id} className="hover:bg-slate-50/80 transition-colors">
                    
                    {/* Protocolo */}
                    <td className="p-3 font-mono font-bold text-blue-900 whitespace-nowrap">
                      {prot.protocolo}
                    </td>

                    {/* Cidadão */}
                    <td className="p-3">
                      <p className="font-bold text-slate-900">{prot.cidadaoNome}</p>
                      <p className="text-[11px] font-mono text-slate-500">{prot.cidadaoTelefone}</p>
                    </td>

                    {/* Tipo / Categoria */}
                    <td className="p-3">
                      <span className="font-bold text-slate-800 block">{prot.tipoPedido || 'Atendimento'}</span>
                      <span className="text-[10px] text-slate-500 block">{prot.categoria || 'Geral'}</span>
                    </td>

                    {/* Prioridade */}
                    <td className="p-3">
                      {getPriorityBadge(prot.prioridade)}
                    </td>

                    {/* Localização */}
                    <td className="p-3">
                      <p className="font-medium text-slate-800">{prot.bairro}</p>
                      <p className="text-[10px] text-slate-500 font-bold">{prot.distrito}</p>
                    </td>

                    {/* Data */}
                    <td className="p-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {prot.dataSubmissao}
                    </td>

                    {/* Estado */}
                    <td className="p-3 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border inline-block ${getStatusBadgeClass(prot.status)}`}>
                        {prot.status}
                      </span>
                    </td>

                    {/* Ações */}
                    <td className="p-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* Botão Visualizar */}
                        <button
                          onClick={() => {
                            setSelectedProtocol(prot);
                            setActiveModal('view');
                          }}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          title="Visualizar Pedido Completo"
                        >
                          <Eye className="w-3.5 h-3.5 text-blue-700" />
                          Ver
                        </button>

                        {/* Botão Responder */}
                        <button
                          onClick={() => {
                            setSelectedProtocol(prot);
                            setRespostaTexto(prot.respostaOficial || '');
                            setActiveModal('respond');
                          }}
                          className="px-2 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          title="Responder ao Cidadão"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Responder
                        </button>

                        {/* Botão Redirecionar SMS para Administração */}
                        <button
                          onClick={() => {
                            setSelectedProtocol(prot);
                            setSmsRedirecionamentoTexto(`[SMS BALCÃO ÚNICO - Cidadão: ${prot.cidadaoNome} | Tel: ${prot.cidadaoTelefone}]: ${prot.assunto} (Bairro: ${prot.bairro}). Solicitamos despacho superior da Administração.`);
                            setActiveModal('redirect_sms');
                          }}
                          className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          title="Redirecionar via SMS para a Administração Geral / Adjunta"
                        >
                          <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>SMS Admin</span>
                        </button>

                        {/* Botão Encaminhar */}
                        <button
                          onClick={() => {
                            setSelectedProtocol(prot);
                            setActiveModal('forward');
                          }}
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          title="Encaminhar para Setor"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          Encaminhar
                        </button>

                        {/* Botão Alterar Estado */}
                        <button
                          onClick={() => {
                            setSelectedProtocol(prot);
                            setNovoEstado(prot.status);
                            setActiveModal('change_status');
                          }}
                          className="px-2 py-1 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 rounded font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          title="Alterar Estado de Tramitação"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          Estado
                        </button>

                        {/* Botão Arquivar */}
                        <button
                          onClick={() => handleArquivar(prot)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors"
                          title="Arquivar Processo"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. MODAL DETALHADO: VISUALIZAR PROTOCOLO */}
      {activeModal === 'view' && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto animate-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 sm:p-5 flex items-center justify-between border-b border-slate-800 shrink-0 sticky top-0 z-10">
              <div>
                <span className="text-[10px] font-mono text-amber-400 font-bold block uppercase tracking-wider">
                  Detalhamento de Protocolo Oficial
                </span>
                <h3 className="text-base sm:text-lg font-bold flex items-center gap-2 flex-wrap">
                  {selectedProtocol.protocolo}
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${getStatusBadgeClass(selectedProtocol.status)}`}>
                    {selectedProtocol.status}
                  </span>
                </h3>
              </div>

              <button
                onClick={() => setActiveModal(null)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1">
              {/* Informação do Requerente */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cidadão Requerente</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedProtocol.cidadaoNome}</p>
                  <p className="text-slate-600">Telefone: {selectedProtocol.cidadaoTelefone}</p>
                  {selectedProtocol.cidadaoEmail && <p className="text-slate-600">Email: {selectedProtocol.cidadaoEmail}</p>}
                  {selectedProtocol.bi && <p className="font-mono text-slate-500">BI: {selectedProtocol.bi}</p>}
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Classificação & Localização</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedProtocol.tipoPedido} ({selectedProtocol.categoria})</p>
                  <p className="text-slate-600">Distrito: {selectedProtocol.distrito} | Bairro: {selectedProtocol.bairro}</p>
                  <p className="text-slate-600">Setor Atual: {selectedProtocol.setorResponsavel}</p>
                  <p className="text-slate-600 font-bold">Data Entrada: {selectedProtocol.dataSubmissao}</p>
                </div>
              </div>

              {/* Mensagem e Assunto */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Assunto & Descrição Original
                </span>
                <h4 className="font-bold text-slate-900 text-sm bg-blue-50 p-2.5 rounded-lg border border-blue-200">
                  {selectedProtocol.assunto}
                </h4>
                <p className="text-xs text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed italic">
                  "{selectedProtocol.mensagem}"
                </p>
              </div>

              {/* Resposta Oficial (Se houver) */}
              {selectedProtocol.respostaOficial && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2">
                  <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider block flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    Resposta Oficial Elaborada
                  </span>
                  <p className="text-xs text-slate-800 bg-white p-3 rounded-lg border border-emerald-200 leading-relaxed font-medium">
                    {selectedProtocol.respostaOficial}
                  </p>
                  <p className="text-[11px] text-emerald-800 font-bold">
                    Elaborado por: {selectedProtocol.respondidoPor} • Data: {selectedProtocol.dataResposta}
                  </p>
                </div>
              )}

              {/* Histórico / Tramitação */}
              <div className="space-y-3 pt-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Histórico Completo de Tramitação (Audit Log)
                </span>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedProtocol.historicoTramitacao?.map((h, i) => (
                    <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{h.acao}</span>
                        <span className="font-mono text-[10px] text-slate-400">{h.data}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Responsável: <strong>{h.responsavel}</strong> ({h.setor})
                      </p>
                      {h.observacao && <p className="text-[11px] text-slate-500 italic">{h.observacao}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-slate-100 p-3 sm:p-4 border-t border-slate-200 flex justify-end shrink-0">
              <button
                onClick={() => setActiveModal(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MODAL: RESPONDER AO PROTOCOLO */}
      {activeModal === 'respond' && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <form onSubmit={handleResponderSubmit} className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto animate-in zoom-in-95 duration-200">
            <div className="bg-teal-800 text-white p-4 flex items-center justify-between shrink-0 sticky top-0 z-10">
              <h3 className="font-bold text-xs sm:text-sm flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                <span>Responder ao Protocolo {selectedProtocol.protocolo}</span>
              </h3>
              <button type="button" onClick={() => setActiveModal(null)} className="text-white/80 hover:text-white p-1 rounded-lg">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div className="bg-slate-50 p-3 rounded-xl border text-xs text-slate-700 space-y-1">
                <p><strong>Requerente:</strong> {selectedProtocol.cidadaoNome} ({selectedProtocol.cidadaoTelefone})</p>
                <p><strong>Assunto:</strong> {selectedProtocol.assunto}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Texto da Resposta Oficial ao Munícipe *
                </label>
                <textarea
                  required
                  rows={5}
                  value={respostaTexto}
                  onChange={(e) => setRespostaTexto(e.target.value)}
                  placeholder="Escreva aqui a resposta técnica ou esclarecimento oficial que será apresentado ao cidadão na consulta de protocolo..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Técnico / Funcionalismo Responsável
                </label>
                <input
                  type="text"
                  required
                  value={tecnicoNome}
                  onChange={(e) => setTecnicoNome(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800"
                />
              </div>
            </div>

            <div className="bg-slate-100 p-3 sm:p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
              <span className="text-[10px] font-mono text-slate-500">Mudar estado para "Respondido"</span>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="px-5 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl text-xs shadow-md cursor-pointer">
                  Gravar Resposta Oficial
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 6. MODAL: ENCAMINHAR PROTOCOLO */}
      {activeModal === 'forward' && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <form onSubmit={handleEncaminharSubmit} className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto animate-in zoom-in-95 duration-200">
            <div className="bg-amber-800 text-white p-4 flex items-center justify-between shrink-0 sticky top-0 z-10">
              <h3 className="font-bold text-xs sm:text-sm flex items-center gap-2">
                <Share2 className="w-4 h-4" />
                <span>Encaminhar Protocolo {selectedProtocol.protocolo}</span>
              </h3>
              <button type="button" onClick={() => setActiveModal(null)} className="text-white/80 hover:text-white p-1 rounded-lg">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Selecione o Setor / Direção Municipal de Destino *
                </label>
                <select
                  value={setorEncaminhamento}
                  onChange={(e) => setSetorEncaminhamento(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-amber-700"
                >
                  <option value="Educação">Direção Municipal da Educação (Escolas e Centros de Formação)</option>
                  <option value="Saúde">Direção Municipal da Saúde (Hospitais, Clínicas e Postos)</option>
                  <option value="Promoção Económica e Desenvolvimento">Direção de Promoção Económica (Mercados, Cantinas, Lojas e Armazéns)</option>
                  <option value="Transportes">Direção Municipal de Transportes, Tráfego e Mobilidade</option>
                  <option value="Agricultura">Direção Municipal de Agricultura, Pecuária e Pescas</option>
                  <option value="Fiscalização">Direção Municipal de Fiscalização e Segurança Comunitária</option>
                  <option value="Infraestruturas">Direção Municipal de Infraestruturas, Urbanismo e Habitação</option>
                  <option value="Ambiente">Direção Municipal do Ambiente, Resíduos e Saneamento</option>
                  <option value="Energia e Águas">Direção Municipal de Energia e Águas</option>
                  <option value="Ação Social">Direção de Ação Social, Cultura, Juventude e Desportos</option>
                  <option value="Comunicação Social">Gabinete de Comunicação Social e Imprensa</option>
                  <option value="Administração Geral">Administração Geral (Gabinete do Administrador)</option>
                  <option value="Proteção Civil (CMPC)">Comissão Municipal de Proteção Civil (CMPC)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Observações de Encaminhamento (Instruções do Gabinete)
                </label>
                <textarea
                  rows={3}
                  value={observacaoTexto}
                  onChange={(e) => setObservacaoTexto(e.target.value)}
                  placeholder="Adicione orientações técnicas para o setor responsável..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="bg-slate-100 p-3 sm:p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
              <span className="text-[10px] font-mono text-slate-500">Mudar estado para "Encaminhado"</span>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer">
                  Cancelar
                </button>
                <button type="submit" className="px-5 py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-xl text-xs shadow-md cursor-pointer">
                  Confirmar Encaminhamento
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 7. MODAL: ALTERAR ESTADO MANUALMENTE */}
      {activeModal === 'change_status' && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <form onSubmit={handleAlterarEstadoSubmit} className="bg-white rounded-2xl max-w-lg w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto animate-in zoom-in-95 duration-200">
            <div className="bg-purple-800 text-white p-4 flex items-center justify-between shrink-0 sticky top-0 z-10">
              <h3 className="font-bold text-xs sm:text-sm flex items-center gap-2">
                <Layers className="w-4 h-4" />
                <span>Alterar Estado do Protocolo {selectedProtocol.protocolo}</span>
              </h3>
              <button type="button" onClick={() => setActiveModal(null)} className="text-white/80 hover:text-white p-1 rounded-lg">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Selecione o Novo Estado no Ciclo de Vida *
                </label>
                <select
                  value={novoEstado}
                  onChange={(e) => setNovoEstado(e.target.value as any)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-purple-700"
                >
                  <option value="Recebido">Recebido (Entrada no Sistema)</option>
                  <option value="Em análise">Em análise (Triagem Inicial)</option>
                  <option value="Encaminhado">Encaminhado (Setor Técnico)</option>
                  <option value="Em atendimento">Em atendimento (Execução no Terreno)</option>
                  <option value="Respondido">Respondido (Resposta Emitida)</option>
                  <option value="Concluído">Concluído (Finalizado com Sucesso)</option>
                  <option value="Arquivado">Arquivado (Processo Arquivado)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Justificação / Nota de Tramitação
                </label>
                <textarea
                  rows={2}
                  value={observacaoTexto}
                  onChange={(e) => setObservacaoTexto(e.target.value)}
                  placeholder="Breve nota justificativa para registo no histórico de auditoria..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="bg-slate-100 p-3 sm:p-4 border-t flex justify-end gap-2 shrink-0">
              <button type="button" onClick={() => setActiveModal(null)} className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-5 py-2 bg-purple-700 hover:bg-purple-800 text-white font-bold rounded-xl text-xs shadow-md cursor-pointer">
                Gravar Novo Estado
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 8. MODAL: REDIRECIONAR COMO SMS PARA A ADMINISTRAÇÃO */}
      {activeModal === 'redirect_sms' && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <form onSubmit={handleRedirecionarSmsSubmit} className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto animate-in zoom-in-95 duration-200">
            <div className="bg-gradient-to-r from-emerald-800 to-teal-800 text-white p-4 flex items-center justify-between shrink-0 sticky top-0 z-10">
              <h3 className="font-bold text-xs sm:text-sm flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-300" />
                <span>Redirecionar SMS para Administração Municipal</span>
              </h3>
              <button 
                type="button" 
                onClick={() => setActiveModal(null)} 
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 text-xs text-[#1054A3] space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-[#1054A3]">
                  <CheckCircle2 className="w-4 h-4 text-[#1054A3]" />
                  <span>Transmissão Direta para o Gabinete do Administrador Geral</span>
                </div>
                <p className="text-[11px] text-blue-900 leading-relaxed">
                  Por diretriz municipal, esta mensagem de alerta e protocolo serão encaminhados <strong>exclusivamente para o Administrador Geral</strong> (não para os adjuntos), permitindo despacho superior imediato.
                </p>
              </div>

              {/* Informações do Munícipe / Protocolo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Protocolo de Origem</span>
                  <span className="font-mono font-bold text-slate-900">{selectedProtocol.protocolo}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Munícipe / Bairro</span>
                  <span className="font-bold text-slate-900 truncate block">{selectedProtocol.cidadaoNome} ({selectedProtocol.bairro})</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Telefone Munícipe</span>
                  <span className="font-mono text-slate-700">{selectedProtocol.cidadaoTelefone}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Atendente Transmissor</span>
                  <span className="text-slate-800 font-medium">{currentUser?.nome || tecnicoNome}</span>
                </div>
              </div>

              {/* Destinatário Exclusivo */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Destinatário Superior da Administração
                </label>
                <div className="p-3 bg-slate-50 border border-slate-300 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#1054A3] flex items-center justify-center font-bold text-sm shrink-0">
                      AG
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Gabinete do Administrador Municipal Geral</div>
                      <div className="text-[11px] text-slate-500">Destinatário exclusivo para despacho de SMS e protocolos</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#1054A3] border border-blue-200 shrink-0">
                    Direcionamento Único
                  </span>
                </div>
              </div>

              {/* Grau de Urgência */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nível de Urgência / Prioridade
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['Normal', 'Prioritária', 'Urgente (Alerta SMS Imediato)'] as const).map((urg) => (
                    <button
                      key={urg}
                      type="button"
                      onClick={() => setSmsUrgencia(urg)}
                      className={`p-2 rounded-xl text-xs font-bold border transition-all text-center cursor-pointer ${
                        smsUrgencia === urg
                          ? urg.includes('Urgente')
                            ? 'bg-rose-50 border-rose-500 text-rose-700 shadow-xs'
                            : 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {urg.replace(' (Alerta SMS Imediato)', '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Texto do SMS / Alerta */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Mensagem SMS / Nota do Atendente para Despacho
                </label>
                <textarea
                  rows={4}
                  required
                  value={smsRedirecionamentoTexto}
                  onChange={(e) => setSmsRedirecionamentoTexto(e.target.value)}
                  placeholder="Escreva a síntese do pedido ou reclamação para a liderança da Administração..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs leading-relaxed text-slate-800"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  O texto será registrado como alerta oficial na Central de Comunicações & SMS dos Administradores.
                </p>
              </div>
            </div>

            <div className="bg-slate-100 p-3 sm:p-4 border-t flex justify-end gap-2 shrink-0">
              <button 
                type="button" 
                onClick={() => setActiveModal(null)} 
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold rounded-xl text-xs shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Transmitir SMS ao Gabinete</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
