import React, { useState, useEffect, useRef } from 'react';
import { 
  Calendar, Plus, Search, Filter, Trash2, Edit3, CheckCircle2, Clock, 
  MapPin, Eye, Tag, Upload, Image as ImageIcon, Link2, AlertCircle, Sparkles, Send, ShieldCheck,
  ShieldAlert, Lock, Check, Inbox, MessageSquare, ArrowRight, UserCheck, X, FileText
} from 'lucide-react';
import { uploadImagemOtimizada, sanitizarUrlImagem } from '../../utils/imageOptimizer';
import { ImageDropzoneUploader } from '../common/ImageDropzoneUploader';
import { StoredEventItem, getStoredEvents, saveEventsList } from '../../data/municipalStore';
import { usePagination } from '../../hooks/usePagination';
import { PaginationControls } from '../common/PaginationControls';

/**
 * MÓDULO DE GESTÃO DE EVENTOS MUNICIPAIS
 * 
 * REGRA ESTRITA DE PUBLICAÇÃO:
 * - O Administrador da Plataforma Digital (admin_plataforma) é a autoridade máxima editorial:
 *   cria e publica diretamente na agenda oficial, e RECEBE as propostas das direções e operadores.
 * - Operadores das Direções e Secretarias propõem eventos, que entram na caixa de "Propostas Recebidas"
 *   do Administrador da Plataforma Digital.
 * - Administradores dispõem de supervisão institucional.
 */

interface AdminEventosProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
  currentUser?: {
    id?: string;
    nome?: string;
    cargo?: string;
    email?: string;
    nivel?: string;
    ambito?: string;
    areaSetorial?: string;
    direcaoId?: string;
  };
}

export const AdminEventos: React.FC<AdminEventosProps> = ({ onShowFeedback, userRole, currentUser }) => {
  // REGRA ESTRITA: Identificação infalível do Administrador da Plataforma Digital
  const effectiveRole = userRole || currentUser?.nivel;
  const isContentManager = 
    effectiveRole === 'admin_plataforma' ||
    effectiveRole === 'gestor_conteudo' || 
    currentUser?.email === 'admin.plataforma@cacuaco.gov.ao' ||
    currentUser?.email === 'imprensa.conteudo@cacuaco.gov.ao' || 
    Boolean(currentUser?.nome && currentUser.nome.toLowerCase().includes('carlos francisco')) ||
    Boolean(currentUser?.cargo && (
      currentUser.cargo.toLowerCase().includes('plataforma') ||
      currentUser.cargo.toLowerCase().includes('conteúdo') ||
      currentUser.cargo.toLowerCase().includes('conteudo') ||
      currentUser.cargo.toLowerCase().includes('comunicação') ||
      currentUser.cargo.toLowerCase().includes('comunicacao') ||
      currentUser.cargo.toLowerCase().includes('redator')
    ));

  const isAdminSupervisor = !isContentManager && (
    effectiveRole === 'admin_geral' || 
    effectiveRole === 'admin_auxiliar' || 
    effectiveRole === 'admin'
  );
  
  const isVisualizador = !isContentManager && !isAdminSupervisor && effectiveRole === 'visualizador';

  // Sub-abas de navegação interna
  const [subTab, setSubTab] = useState<'agenda' | 'propostas' | 'minhas_propostas'>('agenda');

  // Estado sincronizado com o municipalStore
  const [eventos, setEventos] = useState<StoredEventItem[]>(() => getStoredEvents());

  const reloadEvents = () => {
    setEventos(getStoredEvents());
  };

  useEffect(() => {
    reloadEvents();
    window.addEventListener('municipal_events_changed', reloadEvents);
    return () => {
      window.removeEventListener('municipal_events_changed', reloadEvents);
    };
  }, []);

  const [searchTerm, setSearchTerm] = useState('');
  const [catFilter, setCatFilter] = useState('Todas');
  const [showModal, setShowModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  // Modal de Devolução / Parecer
  const [showDevolucaoModal, setShowDevolucaoModal] = useState(false);
  const [selectedProposalToReturn, setSelectedProposalToReturn] = useState<StoredEventItem | null>(null);
  const [parecerDevolucao, setParecerDevolucao] = useState('');

  // Form State
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [data, setData] = useState('');
  const [hora, setHora] = useState('');
  const [local, setLocal] = useState('');
  const [categoria, setCategoria] = useState('Geral');
  const [status, setStatus] = useState<'Publicado' | 'Em Revisão' | 'Rascunho'>('Publicado');
  const [imagem, setImagem] = useState('/IMG-20260703-WA0032.jpg');

  // Propostas pendentes a aguardar validação do Gestor de Conteúdo
  const pendingProposals = eventos.filter(e => e.status === 'Em Revisão');
  const publishedEvents = eventos.filter(e => e.status === 'Publicado');
  const myProposals = eventos.filter(e => 
    e.submetidoPor?.toLowerCase() === currentUser?.nome?.toLowerCase() ||
    (currentUser?.areaSetorial && e.origem?.toLowerCase().includes(currentUser.areaSetorial.toLowerCase()))
  );

  const resetForm = () => {
    setEditingEventId(null);
    setTitulo('');
    setDescricao('');
    setData('');
    setHora('');
    setLocal('');
    setCategoria('Geral');
    setImagem('/IMG-20260703-WA0032.jpg');
    setStatus(isContentManager ? 'Publicado' : 'Em Revisão');
  };

  const openCreateModal = () => {
    resetForm();
    setStatus(isContentManager ? 'Publicado' : 'Em Revisão');
    setShowModal(true);
  };

  const openEditModal = (item: StoredEventItem) => {
    setEditingEventId(item.id);
    setTitulo(item.titulo);
    setDescricao(item.descricao);
    setData(item.data);
    setHora(item.hora);
    setLocal(item.local);
    setCategoria(item.categoria);
    setImagem(item.imagem);
    setStatus(item.status);
    setShowModal(true);
  };

  const handleSalvarEvento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !data.trim()) {
      alert('Por favor preencha o título e a data do evento.');
      return;
    }

    // Se é o Gestor de Conteúdo, publica diretamente ou escolhe o estado.
    // Se é outro operador/direção, entra obrigatoriamente como "Em Revisão" para o Gestor de Conteúdo avaliar.
    let targetStatus: 'Publicado' | 'Em Revisão' | 'Rascunho' = status;
    if (!isContentManager) {
      targetStatus = 'Em Revisão';
    }

    let updatedList: StoredEventItem[];
    const safeImage = sanitizarUrlImagem(imagem.trim(), '/IMG-20260703-WA0032.jpg');

    if (editingEventId) {
      updatedList = eventos.map(ev => {
        if (ev.id === editingEventId) {
          return {
            ...ev,
            titulo: titulo.trim(),
            descricao: descricao.trim(),
            data: data.trim(),
            hora: hora.trim() || '09:00',
            local: local.trim() || 'Município do Cacuaco',
            imagem: safeImage,
            categoria,
            status: targetStatus
          };
        }
        return ev;
      });
      onShowFeedback(
        isContentManager && targetStatus === 'Publicado'
          ? 'Evento oficial atualizado e publicado na agenda do portal!'
          : 'Alterações guardadas com sucesso!'
      );
    } else {
      const novoEvento: StoredEventItem = {
        id: `ev-${Date.now()}`,
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        data: data.trim(),
        hora: hora.trim() || '09:00',
        local: local.trim() || 'Município do Cacuaco',
        imagem: safeImage,
        categoria,
        status: targetStatus,
        origem: isContentManager 
          ? 'Administração Municipal de Cacuaco' 
          : (currentUser?.areaSetorial || currentUser?.cargo || 'Direção Setorial'),
        submetidoPor: currentUser?.nome || (isContentManager ? 'Carlos Francisco' : 'Operador'),
        submetidoPorCargo: currentUser?.cargo || (isContentManager ? 'Redator e Gestor de Comunicação' : 'Operador'),
        dataSubmissao: 'Hoje às ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      updatedList = [novoEvento, ...eventos];

      if (isContentManager) {
        onShowFeedback('Evento oficial registado e publicado com sucesso na agenda do Portal!');
      } else {
        onShowFeedback('Proposta de evento encaminhada com sucesso para a caixa de entrada do Administrador da Plataforma Digital!');
      }
    }

    saveEventsList(updatedList);
    setEventos(updatedList);
    resetForm();
    setShowModal(false);
  };

  // Aprovação oficial da proposta pelo Administrador da Plataforma Digital
  const handleAprovarEvento = (id: string) => {
    if (!isContentManager) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital pode aprovar eventos oficiais.');
      return;
    }
    const updated = eventos.map(ev => 
      ev.id === id ? { ...ev, status: 'Publicado' as const, notaDevolucao: undefined } : ev
    );
    saveEventsList(updated);
    setEventos(updated);
    onShowFeedback('Proposta aprovada! O evento foi publicado oficialmente na agenda do Portal de Cacuaco.');
  };

  // Devolução com parecer editorial
  const handleConfirmarDevolucao = () => {
    if (!selectedProposalToReturn) return;
    const updated = eventos.map(ev => 
      ev.id === selectedProposalToReturn.id 
        ? { ...ev, status: 'Rascunho' as const, notaDevolucao: parecerDevolucao.trim() } 
        : ev
    );
    saveEventsList(updated);
    setEventos(updated);
    setShowDevolucaoModal(false);
    setSelectedProposalToReturn(null);
    setParecerDevolucao('');
    onShowFeedback('Proposta devolvida ao autor com nota editorial!');
  };

  // Eliminar evento
  const handleEliminar = (id: string, t: string) => {
    if (!isContentManager && !isAdminSupervisor) {
      onShowFeedback('Apenas o Administrador da Plataforma Digital ou Administradores podem eliminar eventos da agenda.');
      return;
    }
    if (confirm(`Tem a certeza que deseja eliminar o evento "${t}"?`)) {
      const updated = eventos.filter(ev => ev.id !== id);
      saveEventsList(updated);
      setEventos(updated);
      onShowFeedback('Evento eliminado com sucesso!');
    }
  };

  // Filtro de pesquisa
  const filteredEventos = eventos.filter(e => {
    const matchSearch = e.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        e.local.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat = catFilter === 'Todas' || e.categoria === catFilter;
    
    if (subTab === 'agenda') {
      return matchSearch && matchCat && e.status === 'Publicado';
    } else if (subTab === 'propostas') {
      return matchSearch && matchCat && e.status === 'Em Revisão';
    } else if (subTab === 'minhas_propostas') {
      const isMine = e.submetidoPor?.toLowerCase() === currentUser?.nome?.toLowerCase() ||
        (currentUser?.areaSetorial && e.origem?.toLowerCase().includes(currentUser.areaSetorial.toLowerCase()));
      return matchSearch && matchCat && isMine;
    }
    return matchSearch && matchCat;
  });

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: eventosPaginados,
    startIndex,
    endIndex
  } = usePagination(filteredEventos, { initialPageSize: 9 });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* BANNER INFORMATIVO / SUPERVISÃO INSTITUCIONAL */}
      {isAdminSupervisor && (
        <div className="p-4 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border border-amber-200 rounded-2xl flex items-start gap-3.5 shadow-xs">
          <div className="p-2 bg-amber-500 text-slate-950 rounded-xl shrink-0 mt-0.5 shadow-xs">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1 text-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-amber-900 uppercase tracking-wide">
                Supervisão Institucional da Agenda
              </span>
              <span className="bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded text-[10px]">
                Validação Editorial Exclusiva do Administrador da Plataforma Digital
              </span>
            </div>
            <p className="text-slate-700 leading-relaxed font-medium">
              A publicação oficial de eventos na agenda municipal é centralizada pelo <strong>Administrador da Plataforma Digital</strong>. Como Administrador, dispõe de supervisão global sobre todos os eventos publicados e em análise.
            </p>
          </div>
        </div>
      )}

      {/* BANNER PARA OPERADORES E DIREÇÕES (EXPLICA QUE ELES PROPÕEM E O GESTOR RECEBE) */}
      {!isContentManager && !isAdminSupervisor && !isVisualizador && (
        <div className="p-4 bg-gradient-to-r from-blue-50 via-sky-50 to-indigo-50 border border-blue-200 rounded-2xl flex items-start gap-3.5 shadow-xs">
          <div className="p-2 bg-[#1054A3] text-white rounded-xl shrink-0 mt-0.5 shadow-xs">
            <Send className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1 text-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-[#1054A3] uppercase tracking-wide">
                Submissão de Pautas & Eventos Setoriais
              </span>
              <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[10px]">
                Destino: Administrador da Plataforma Digital
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed font-medium">
              Os eventos submetidos pela sua Direção ou Instituição são encaminhados diretamente para o <strong>Administrador da Plataforma Digital</strong>, que faz a revisão editorial e publica na agenda oficial do Portal.
            </p>
          </div>
        </div>
      )}

      {/* ALERTA DE PROPOSTAS RECEBIDAS A AGUARDAR VALIDAÇÃO (VISÃO DO GESTOR DE CONTEÚDO) */}
      {isContentManager && pendingProposals.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/5 border-2 border-amber-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Inbox className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wide flex items-center gap-2">
                <span>Recebeu {pendingProposals.length} Nova{pendingProposals.length !== 1 ? 's' : ''} Proposta{pendingProposals.length !== 1 ? 's' : ''} de Evento</span>
                <span className="bg-amber-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                  Pendente
                </span>
              </h4>
              <p className="text-xs text-amber-900 mt-0.5">
                Direções e operadores submeteram atividades que aguardam a sua validação editorial para publicação.
              </p>
            </div>
          </div>

          <button
            onClick={() => setSubTab('propostas')}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer flex items-center justify-center gap-2 shrink-0 transition-all"
          >
            <span>Rever Propostas Agora ({pendingProposals.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CABEÇALHO COM AÇÕES */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 border border-slate-200 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#1054A3]" />
            <h3 className="text-sm font-extrabold text-[#1054A3] uppercase tracking-wide">
              {isContentManager 
                ? 'Gestão da Agenda & Eventos Municipais' 
                : 'Agenda Municipal & Propostas de Eventos'}
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isContentManager 
              ? 'Painel Editorial Oficial: publique novos eventos e aprove as propostas enviadas pelas Direções e Operadores.'
              : 'Agendamento de cerimónias institucionais, feiras, inaugurações e atividades nos bairros do Cacuaco.'}
          </p>
        </div>

        {/* BOTÃO DE AÇÃO:
            - GESTOR DE CONTEÚDO: "Criar Novo Evento" (publica direto, não propõe para si mesmo!)
            - OUTROS: "Propor Evento ao Gestor de Conteúdo"
        */}
        {isContentManager ? (
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm shrink-0 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Novo Evento</span>
          </button>
        ) : isAdminSupervisor ? (
          <span className="px-3.5 py-2 bg-slate-100 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0">
            <Lock className="w-3.5 h-3.5 text-amber-500" />
            <span>Supervisão Institucional</span>
          </span>
        ) : isVisualizador ? null : (
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm shrink-0 transition-all"
          >
            <Send className="w-4 h-4 text-amber-400" />
            <span>Propor Evento ao Administrador da Plataforma Digital</span>
          </button>
        )}
      </div>

      {/* SUB-ABAS DE NAVEGAÇÃO */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setSubTab('agenda')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
            subTab === 'agenda'
              ? 'bg-[#1054A3] text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Agenda Oficial (Publicados)</span>
          <span className={`px-2 py-0.2 text-[10px] rounded-full font-black ${
            subTab === 'agenda' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
          }`}>
            {publishedEvents.length}
          </span>
        </button>

        {/* ABA EXCLUSIVA DO GESTOR DE CONTEÚDO & ADMINS: CAIXA DE PROPOSTAS RECEBIDAS */}
        {(isContentManager || isAdminSupervisor) && (
          <button
            onClick={() => setSubTab('propostas')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              subTab === 'propostas'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            <Inbox className="w-4 h-4 text-amber-400" />
            <span>Propostas Recebidas das Direções</span>
            {pendingProposals.length > 0 && (
              <span className="px-2 py-0.2 bg-amber-400 text-slate-950 text-[10px] rounded-full font-black animate-pulse">
                {pendingProposals.length} pendente{pendingProposals.length !== 1 ? 's' : ''}
              </span>
            )}
          </button>
        )}

        {/* ABA PARA QUEM NÃO É GESTOR DE CONTEÚDO: MINHAS PROPOSTAS */}
        {!isContentManager && !isAdminSupervisor && (
          <button
            onClick={() => setSubTab('minhas_propostas')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
              subTab === 'minhas_propostas'
                ? 'bg-[#1054A3] text-white shadow-xs'
                : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            <Send className="w-4 h-4 text-amber-400" />
            <span>Minhas Propostas Submetidas</span>
            <span className="px-2 py-0.2 text-[10px] rounded-full font-black bg-slate-100 text-slate-700">
              {myProposals.length}
            </span>
          </button>
        )}
      </div>

      {/* FILTROS E PESQUISA */}
      <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-grow w-full">
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por título, local ou direção..."
            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        </div>

        <div className="w-full sm:w-auto shrink-0 flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select 
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-700 focus:outline-none focus:border-[#1054A3]"
          >
            <option value="Todas">Todas as Categorias</option>
            <option value="Economia & Juventude">Economia & Juventude</option>
            <option value="Ambiente & Saúde">Ambiente & Saúde</option>
            <option value="Cultura & Educação">Cultura & Educação</option>
            <option value="Geral">Geral</option>
          </select>
        </div>
      </div>

      {/* MODAL / FORMULÁRIO DE REGISTO OU PROPOSTA RESPONSIVO */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
            <div className="flex justify-between items-center px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white shrink-0 sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 text-[#1054A3] rounded-lg">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#1054A3] uppercase">
                    {isContentManager 
                      ? (editingEventId ? 'Editar Evento Oficial' : 'Registar Novo Evento Municipal') 
                      : 'Proposta de Evento para o Administrador da Plataforma Digital'}
                  </h4>
                  <p className="text-[11px] text-slate-500 hidden sm:block">
                    {isContentManager 
                      ? 'Publicação direta na agenda oficial do Portal de Cacuaco' 
                      : 'A sua proposta será recebida e validada pelo Administrador da Plataforma Digital'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`text-[10px] px-2.5 py-1 rounded-full font-mono font-bold hidden sm:inline-block ${
                  isContentManager ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {isContentManager ? 'Publicação Oficial Direta' : 'Destinatário: Administrador da Plataforma Digital'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSalvarEvento} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Título do Evento *</label>
                  <input 
                    type="text" 
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    placeholder="Ex: Cerimónia de Entrega de Carteiras Escolares"
                    required
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Descrição Curta *</label>
                  <textarea 
                    rows={2}
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Detalhes sobre os objetivos, autoridades presentes e público-alvo..."
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Data *</label>
                    <input 
                      type="text" 
                      value={data}
                      onChange={(e) => setData(e.target.value)}
                      placeholder="DD/MM/AAAA"
                      required
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Hora *</label>
                    <input 
                      type="text" 
                      value={hora}
                      onChange={(e) => setHora(e.target.value)}
                      placeholder="Ex: 09:30"
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Localização / Bairro *</label>
                    <input 
                      type="text" 
                      value={local}
                      onChange={(e) => setLocal(e.target.value)}
                      placeholder="Ex: Escola Nº 5001 - Bairro Ndala Muleba"
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none"
                    />
                  </div>
                </div>

                {/* FOTOGRAFIA DO EVENTO COM COMPRESSÃO AUTOMÁTICA WEBP */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
                  <ImageDropzoneUploader
                    label="Cartaz / Fotografia Oficial do Evento"
                    preset="evento"
                    value={imagem}
                    aspectRatio="video"
                    onChange={(caminho, previewUrl, stats) => {
                      const safeUrl = sanitizarUrlImagem(previewUrl || caminho, '/IMG-20260703-WA0032.jpg');
                      setImagem(safeUrl);
                      if (stats) {
                        onShowFeedback(`Cartaz do evento otimizado em WebP (${stats.reducaoPercentual}% menor)!`);
                      }
                    }}
                    onRemove={() => setImagem('')}
                    helpText="Conversão automática para WebP 1200×800 com redução drástica de peso e máxima nitidez."
                  />

                  <div className="pt-2 border-t border-slate-200">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Ou insira o caminho local do ficheiro no servidor (Opcional):
                    </label>
                    <input 
                      type="text" 
                      value={imagem}
                      onChange={(e) => setImagem(e.target.value)}
                      placeholder="Ex: /uploads/cartaz.webp ou /IMG-20260703-WA0032.jpg"
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:border-[#1054A3] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Categoria *</label>
                    <select 
                      value={categoria}
                      onChange={(e) => setCategoria(e.target.value)}
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl"
                    >
                      <option value="Economia & Juventude">Economia & Juventude</option>
                      <option value="Ambiente & Saúde">Ambiente & Saúde</option>
                      <option value="Cultura & Educação">Cultura & Educação</option>
                      <option value="Geral">Geral</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Estado da Atividade *</label>
                    <select 
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      disabled={!isContentManager}
                      className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      {isContentManager ? (
                        <>
                          <option value="Publicado">Publicado Oficialmente (Visível no Portal)</option>
                          <option value="Em Revisão">Em Revisão Editorial</option>
                          <option value="Rascunho">Rascunho Interno</option>
                        </>
                      ) : (
                        <option value="Em Revisão">Encaminhar ao Administrador da Plataforma Digital (Revisão)</option>
                      )}
                    </select>
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="flex items-center justify-end gap-2 px-4 sm:px-6 py-3 border-t border-slate-200 bg-slate-50 shrink-0 sticky bottom-0 z-10">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer flex items-center gap-2 shadow-xs transition-all"
                >
                  {isContentManager ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>{editingEventId ? 'Atualizar Evento Oficial' : 'Guardar & Publicar Oficialmente'}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 text-amber-400" />
                      <span>Submeter Proposta ao Administrador da Plataforma Digital</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE DEVOLUÇÃO COM PARECER RESPONSIVO */}
      {showDevolucaoModal && selectedProposalToReturn && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50 animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-6 border border-slate-200 shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-xs font-extrabold text-[#1054A3] uppercase flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-amber-500" />
                <span>Devolver Proposta com Nota Editorial</span>
              </h4>
              <button onClick={() => setShowDevolucaoModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Indique o parecer editorial para a proposta <strong>"{selectedProposalToReturn.titulo}"</strong>. A Direção/Operador receberá esta nota para fazer as correções necessárias.
            </p>

            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Parecer do Administrador da Plataforma Digital *</label>
              <textarea
                rows={3}
                value={parecerDevolucao}
                onChange={(e) => setParecerDevolucao(e.target.value)}
                placeholder="Ex: Favor ajustar o horário de início para as 10:00 e confirmar se a fotografia possui resolução adequada..."
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDevolucaoModal(false)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarDevolucao}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span>Confirmar Devolução</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SEÇÃO PRINCIPAL: LISTAGEM DE CARDS DE EVENTOS OU PROPOSTAS */}
      {filteredEventos.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1054A3] flex items-center justify-center mx-auto">
            <Calendar className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-900">
            {subTab === 'propostas' 
              ? 'Não existem propostas de eventos pendentes no momento' 
              : 'Nenhum evento encontrado com os filtros selecionados'}
          </h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {subTab === 'propostas'
              ? 'Todas as propostas enviadas pelas Direções e Operadores já foram avaliadas e publicadas na agenda.'
              : 'Utilize o botão acima para criar ou propor um novo evento municipal.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {eventosPaginados.map((item) => (
            <div 
              key={item.id} 
              className={`bg-white border rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between transition-all ${
                item.status === 'Em Revisão' ? 'border-amber-300 ring-1 ring-amber-200' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="relative h-36 bg-slate-100 overflow-hidden">
                  <img 
                    src={item.imagem} 
                    alt={item.titulo} 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover" 
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div className="absolute top-2 left-2 flex gap-1">
                    <span className="text-[9px] font-bold uppercase bg-slate-900/80 text-white px-2 py-0.5 rounded backdrop-blur-xs">
                      {item.categoria}
                    </span>
                  </div>
                  <div className="absolute top-2 right-2">
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded shadow-xs ${
                      item.status === 'Publicado' 
                        ? 'bg-emerald-600 text-white' 
                        : item.status === 'Em Revisão' 
                          ? 'bg-amber-500 text-slate-950 font-black' 
                          : 'bg-slate-500 text-white'
                    }`}>
                      {item.status === 'Publicado' ? 'Oficialmente Publicado' : item.status === 'Em Revisão' ? 'Aguardando Aprovação' : 'Rascunho'}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <h4 className="font-extrabold text-xs text-slate-900 leading-snug line-clamp-2">{item.titulo}</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-2 font-medium">{item.descricao}</p>

                  <div className="pt-2 border-t border-slate-100 text-[10px] space-y-1.5 text-slate-600 font-medium">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#1054A3] shrink-0" />
                      <span>{item.data} às {item.hora}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="truncate">{item.local}</span>
                    </div>

                    {/* Origem e autor da submissão */}
                    <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-500">
                      <span className="truncate font-semibold text-slate-700">
                        {item.origem || 'Direção Setorial'}
                      </span>
                      {item.submetidoPor && (
                        <span className="truncate text-slate-400">
                          Por: {item.submetidoPor.split(' ')[0]}
                        </span>
                      )}
                    </div>

                    {/* Nota editorial de devolução, se existir */}
                    {item.notaDevolucao && (
                      <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[10px] text-rose-800">
                        <strong>Nota do Administrador da Plataforma Digital:</strong> {item.notaDevolucao}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* BARRA DE AÇÕES DO CARD */}
              <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-1">
                {/* AÇÕES EXCLUSIVAS DO GESTOR DE CONTEÚDO PARA PROPOSTAS RECEBIDAS */}
                {item.status === 'Em Revisão' && isContentManager ? (
                  <div className="flex items-center gap-1.5 w-full">
                    <button
                      onClick={() => handleAprovarEvento(item.id)}
                      className="flex-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-xs"
                      title="Aprovar e publicar imediatamente no Portal"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Aprovar & Publicar</span>
                    </button>

                    <button
                      onClick={() => openEditModal(item)}
                      className="p-1.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] rounded-xl transition-colors cursor-pointer"
                      title="Ajustar dados antes de publicar"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => {
                        setSelectedProposalToReturn(item);
                        setShowDevolucaoModal(true);
                      }}
                      className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl transition-colors cursor-pointer"
                      title="Devolver proposta com parecer editorial"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>

                    <button 
                      onClick={() => handleEliminar(item.id, item.titulo)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition-colors cursor-pointer"
                      title="Rejeitar e eliminar proposta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : item.status === 'Em Revisão' ? (
                  <div className="w-full flex items-center justify-between">
                    <span className="text-[10px] text-amber-900 bg-amber-100/90 px-2.5 py-1 rounded-md font-bold flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-amber-600 animate-spin" />
                      <span>Aguardando Validação do Administrador da Plataforma Digital</span>
                    </span>
                  </div>
                ) : (
                  <div className="w-full flex items-center justify-between">
                    <span className="text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Ativo na Agenda Oficial</span>
                    </span>

                    {/* Ações para o Gestor de Conteúdo ou Administrador em eventos publicados */}
                    {(isContentManager || isAdminSupervisor) && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg transition-colors cursor-pointer"
                          title="Editar Evento"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => handleEliminar(item.id, item.titulo)}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                          title="Eliminar Evento da Agenda"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          </div>

          {filteredEventos.length > 0 && (
            <div className="pt-2">
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalItems}
                startIndex={startIndex}
                endIndex={endIndex}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
                pageSizeOptions={[6, 9, 18, 36]}
                itemName="eventos"
              />
            </div>
          )}
        </div>
      )}

    </div>
  );
};
