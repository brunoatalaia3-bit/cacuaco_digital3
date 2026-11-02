import React, { useState, useEffect } from 'react';
import { 
  FileCheck, 
  FileText, 
  Activity, 
  Send, 
  Search, 
  Filter, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  User, 
  Phone, 
  MapPin, 
  Building2, 
  ShieldAlert, 
  Check, 
  Copy, 
  Eye, 
  X, 
  ChevronRight,
  Truck,
  Bus,
  AlertTriangle,
  FileSignature,
  MessageSquareWarning,
  Share2,
  ShieldCheck
} from 'lucide-react';
import { 
  TransportRequestItem, 
  TipoPedidoTransporte, 
  EstadoPedidoTransporte, 
  getStoredTransportRequests, 
  updateTransportRequestStatus 
} from '../../data/municipalStore';

interface AdminTransportesModuleProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
  isReadOnly?: boolean;
  userInstituicoesIds?: string[];
  userInstituicaoDesignada?: string;
}

export const AdminTransportesModule: React.FC<AdminTransportesModuleProps> = ({ 
  onShowFeedback,
  userRole = 'admin_geral',
  isReadOnly = false,
  userInstituicoesIds,
  userInstituicaoDesignada
}) => {
  const isGestorInstituicao = userRole === 'gestor_instituicao';
  const isOperador = userRole === 'operador_institucional' || userRole === 'operador';
  const isGestorDirecao = userRole === 'gestor_direcao';
  const isAdmin = userRole === 'admin_geral' || userRole === 'admin_auxiliar';
  const [activeTab, setActiveTab] = useState<'pedidos' | 'protocolos' | 'estados' | 'encaminhamentos'>('pedidos');
  const [requests, setRequests] = useState<TransportRequestItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoFilter, setTipoFilter] = useState<string>('todos');
  const [estadoFilter, setEstadoFilter] = useState<string>('todos');

  // Modal de Detalhes / Ação
  const [selectedRequest, setSelectedRequest] = useState<TransportRequestItem | null>(null);
  const [modalMode, setModalMode] = useState<'detalhes' | 'estado' | 'encaminhar' | null>(null);

  // Estados para edição/encaminhamento
  const [novoEstado, setNovoEstado] = useState<EstadoPedidoTransporte>('Em Análise');
  const [novaNota, setNovaNota] = useState('');
  const [orgaoDestino, setOrgaoDestino] = useState('Brigada de Trânsito / PNA');

  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const loadRequests = () => {
    setRequests(getStoredTransportRequests());
  };

  useEffect(() => {
    loadRequests();
    window.addEventListener('municipal_transport_requests_changed', loadRequests);
    return () => {
      window.removeEventListener('municipal_transport_requests_changed', loadRequests);
    };
  }, []);

  const orgaosDisponiveis = [
    'Brigada de Trânsito / PNA (Polícia Nacional)',
    'Fiscalização Municipal de Cacuaco',
    'Direção de Infraestruturas e Vias de Comunicação',
    'Gabinete do Administrador Municipal',
    'Associação de Transportadores e Taxistas de Cacuaco'
  ];

  const filteredRequests = requests.filter(r => {
    const matchSearch = 
      r.protocolo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.nomeCidadao.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.telefone.includes(searchTerm) ||
      r.distrito.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.localidade.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.descricao.toLowerCase().includes(searchTerm.toLowerCase());

    const matchTipo = tipoFilter === 'todos' || r.tipo === tipoFilter;
    const matchEstado = estadoFilter === 'todos' || r.estado === estadoFilter;

    return matchSearch && matchTipo && matchEstado;
  });

  const handleOpenEstadoModal = (req: TransportRequestItem) => {
    setSelectedRequest(req);
    setNovoEstado(req.estado);
    setNovaNota(req.notaDespacho || '');
    setModalMode('estado');
  };

  const handleOpenEncaminharModal = (req: TransportRequestItem) => {
    setSelectedRequest(req);
    setOrgaoDestino(req.encaminhadoPara || orgaosDisponiveis[0]);
    setNovaNota(req.notaDespacho || '');
    setModalMode('encaminhar');
  };

  const handleSaveEstado = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;

    updateTransportRequestStatus(selectedRequest.id, {
      estado: novoEstado,
      notaDespacho: novaNota.trim() || undefined
    });

    onShowFeedback(`Estado do pedido ${selectedRequest.protocolo} atualizado para "${novoEstado}".`);
    setModalMode(null);
    setSelectedRequest(null);
  };

  const handleSaveEncaminhamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;

    updateTransportRequestStatus(selectedRequest.id, {
      estado: 'Encaminhado',
      encaminhadoPara: orgaoDestino,
      notaDespacho: novaNota.trim() || `Encaminhado para ${orgaoDestino} para tratamento operacional.`
    });

    onShowFeedback(`Pedido ${selectedRequest.protocolo} encaminhado com sucesso para ${orgaoDestino}.`);
    setModalMode(null);
    setSelectedRequest(null);
  };

  const handleCopiar = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiadoId(id);
    setTimeout(() => setCopiadoId(null), 2000);
  };

  // Contadores rápidos para resumo
  const totalCount = requests.length;
  const pendentesCount = requests.filter(r => r.estado === 'Recebido' || r.estado === 'Em Análise').length;
  const encaminhadosCount = requests.filter(r => r.estado === 'Encaminhado').length;
  const concluidosCount = requests.filter(r => r.estado === 'Concluído').length;

  const getTipoIcon = (tipo: TipoPedidoTransporte) => {
    switch (tipo) {
      case 'Pedidos de Transporte': return Bus;
      case 'Comunicar Problema de Trânsito': return AlertTriangle;
      case 'Solicitar Autorização': return FileSignature;
      case 'Fazer Reclamação': return MessageSquareWarning;
      default: return Truck;
    }
  };

  const getEstadoBadge = (estado: EstadoPedidoTransporte) => {
    switch (estado) {
      case 'Recebido':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Em Análise':
        return 'bg-amber-100 text-amber-900 border-amber-200';
      case 'Encaminhado':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Concluído':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Rejeitado':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  // Se for Gestor de Instituição de Transportes / Terminal Rodoviário (Nível 4)
  if (isGestorInstituicao) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Banner de Identificação do Terminal / Polo */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                  INFRAESTRUTURA DE TRANSPORTES • TERMINAL RODOVIÁRIO
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>Em Operação Regular (05:00 - 22:00)</span>
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {userInstituicaoDesignada || 'Terminal Rodoviário e de Táxis do Kicolo'}
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  Distrito Urbano do Kicolo — Eixo Viário Principal de Cacuaco
                </span>
              </p>
            </div>

            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
              <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider block">
                Chefia do Terminal
              </span>
              <p className="font-extrabold text-slate-900 text-sm">
                Eng. Domingos Afonso
              </p>
              <p className="text-[11px] text-emerald-700 font-semibold">
                Responsável de Terminal em Exercício
              </p>
            </div>
          </div>

          {/* 4 Indicadores Essenciais */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Operadores / Frotas</span>
                <Truck className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                28
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Cooperativas e linhas regulares</p>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Veículos Diários</span>
                <Bus className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                ~450
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Autocarros e táxis em circulação</p>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Linhas & Rotas</span>
                <MapPin className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                14
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Rotas intermunicipais ativas</p>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Conformidade de Tráfego</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-black text-emerald-700 tracking-tight">
                98%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Inspeções e horários cumpridos</p>
            </div>
          </div>
        </div>

        {/* Governação e Atribuições */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Building2 className="w-4 h-4 text-blue-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Infraestruturas & Baías de Embarque
              </h4>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Baías de Autocarros Urbanos:</span>
                <span className="font-bold text-slate-900">8 Pistas Cobertas</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Estacionamento de Táxis Coletivos:</span>
                <span className="font-bold text-slate-900">Capacidade para 120 Viaturas</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Posto Policial / Brigada de Trânsito:</span>
                <span className="font-bold text-emerald-700">Presente 24 Horas</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Posto de Venda de Passes / Bilheteira:</span>
                <span className="font-bold text-slate-900">Operacional (06:00 - 20:00)</span>
              </div>
            </div>
          </div>

          {/* Módulo de Supervisão & Decisão das Ações do Fiscal / Operador de Pista (Permitir / Negar) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-50 text-blue-800 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Supervisão & Autorizações do Fiscal / Pista
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    O Chefe de Terminal autoriza ou nega escalas extraordinárias e registos de ocorrências.
                  </p>
                </div>
              </div>
            </div>

            {/* Lista de Ações do Operador com Permitir / Negar */}
            <div className="space-y-3">
              <div className="p-3.5 bg-slate-50/90 border border-slate-200/80 rounded-xl space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        Pendente de Autorização
                      </span>
                      <span className="text-[11px] font-bold text-slate-900">
                        Liberação de 4 Autocarros Extraordinários (Reforço Hora de Ponta)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Operador: <span className="font-semibold text-slate-800">Domingos Vunge (Fiscal de Pista)</span> • Submetido hoje às 07:15
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Rota Cacuaco - São Paulo para absorver a elevada afluência de passageiros na paragem central.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-200/60">
                  <button
                    type="button"
                    onClick={() => onShowFeedback?.('Reforço de autocarros NEGADO pelo Chefe de Terminal.')}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Negar Ação</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onShowFeedback?.('Reforço de autocarros PERMITIDO e Autorizado para pista!')}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Permitir Ação</span>
                  </button>
                </div>
              </div>

              <div className="p-3 bg-emerald-50/50 border border-emerald-200/70 rounded-xl space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      Permitido pelo Chefe de Terminal
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      Auto de Fiscalização de Cooperativa de Táxi (Conformidade 100%)
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-700 font-semibold">Ontem às 16:40</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Operador: Domingos Vunge • Homologado e arquivado para envio à Direção Municipal de Transportes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* CABEÇALHO DO MÓDULO SIMPLIFICADO */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-[#0F52BA] text-white text-[10px] font-black rounded-md uppercase">
              Transportes & Mobilidade
            </span>
            <span className="text-xs font-bold text-slate-500">
              Módulo Operacional Simplificado
            </span>
          </div>
          <h2 className="text-lg font-black text-slate-900">
            Direção Municipal de Transportes, Tráfego e Mobilidade
          </h2>
          <p className="text-xs text-slate-600">
            Fluxo: Cidadão → Pedido → Protocolo → Direção → Análise → Concluído / Encaminhado.
          </p>
        </div>

        {/* CONTADORES RÁPIDOS */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="bg-white px-3 py-2 rounded-xl border border-slate-200 text-center shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Total</span>
            <span className="text-base font-black text-slate-900">{totalCount}</span>
          </div>
          <div className="bg-amber-50 px-3 py-2 rounded-xl border border-amber-200 text-center shadow-2xs">
            <span className="text-[10px] font-bold text-amber-700 block uppercase">Em Análise</span>
            <span className="text-base font-black text-amber-900">{pendentesCount}</span>
          </div>
          <div className="bg-indigo-50 px-3 py-2 rounded-xl border border-indigo-200 text-center shadow-2xs">
            <span className="text-[10px] font-bold text-indigo-700 block uppercase">Encaminhados</span>
            <span className="text-base font-black text-indigo-900">{encaminhadosCount}</span>
          </div>
          <div className="bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200 text-center shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-700 block uppercase">Concluídos</span>
            <span className="text-base font-black text-emerald-900">{concluidosCount}</span>
          </div>
        </div>
      </div>

      {/* 4 ABAS EXCLUSIVAS DO MÓDULO ADMINISTRATIVO */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto scrollbar-thin">
        {[
          { id: 'pedidos', label: '1. Pedidos', icon: FileCheck, count: totalCount },
          { id: 'protocolos', label: '2. Protocolos', icon: FileText, count: totalCount },
          { id: 'estados', label: '3. Estado dos Pedidos', icon: Activity, count: pendentesCount },
          { id: 'encaminhamentos', label: '4. Encaminhamentos', icon: Send, count: encaminhadosCount }
        ].map(tab => {
          const IconComp = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#0F52BA] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <IconComp className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* BARRA DE FILTRO E PESQUISA GLOBAL DO MÓDULO */}
      <div className="bg-white p-3 sm:p-4 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 shadow-2xs">
        <div className="relative flex-1 min-w-0 w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por protocolo, cidadão, telefone ou localidade..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={tipoFilter}
              onChange={(e) => setTipoFilter(e.target.value)}
              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none"
            >
              <option value="todos">Todos os Tipos</option>
              <option value="Pedidos de Transporte">Pedidos de Transporte</option>
              <option value="Comunicar Problema de Trânsito">Problema de Trânsito</option>
              <option value="Solicitar Autorização">Solicitar Autorização</option>
              <option value="Fazer Reclamação">Fazer Reclamação</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600 w-full sm:w-auto">
            <select
              value={estadoFilter}
              onChange={(e) => setEstadoFilter(e.target.value)}
              className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none"
            >
              <option value="todos">Todos os Estados</option>
              <option value="Recebido">Recebido</option>
              <option value="Em Análise">Em Análise</option>
              <option value="Encaminhado">Encaminhado</option>
              <option value="Concluído">Concluído</option>
              <option value="Rejeitado">Rejeitado</option>
            </select>
          </div>
        </div>
      </div>

      {/* CONTEÚDO DAS 4 ABAS */}

      {/* 1. ABA DE PEDIDOS */}
      {activeTab === 'pedidos' && (
        <div className="space-y-4">
          {/* Versão Cartões em Celular */}
          <div className="block md:hidden space-y-3">
            {filteredRequests.length > 0 ? (
              filteredRequests.map(r => {
                const IconC = getTipoIcon(r.tipo);
                return (
                  <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <span className="font-mono font-bold text-xs text-[#0F52BA] bg-blue-50 px-2 py-0.5 rounded">
                        {r.protocolo}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${getEstadoBadge(r.estado)}`}>
                        {r.estado}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center gap-2">
                        <div className="p-1 rounded bg-slate-100 text-slate-700 shrink-0">
                          <IconC className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-bold text-slate-900">{r.tipo}</span>
                      </div>
                      <div className="text-slate-600">
                        <p className="font-semibold text-slate-800">{r.nomeCidadao}</p>
                        <p className="text-[11px] text-slate-500 font-mono">{r.telefone}</p>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        <span>{r.distrito} • {r.localidade}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {r.dataCriacao} às {r.horaCriacao}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => {
                          setSelectedRequest(r);
                          setModalMode('detalhes');
                        }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                      >
                        Detalhes
                      </button>
                      {!isReadOnly && (
                        <>
                          <button
                            onClick={() => handleOpenEstadoModal(r)}
                            className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                          >
                            Análise
                          </button>
                          <button
                            onClick={() => handleOpenEncaminharModal(r)}
                            className="px-2.5 py-1.5 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                          >
                            Encaminhar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                Nenhum pedido de transporte encontrado.
              </div>
            )}
          </div>

          {/* Versão Tabela em Desktop */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-2xs w-full max-w-full">
            <table className="w-full text-left text-xs text-slate-700 min-w-[760px]">
              <thead className="bg-slate-100 text-slate-900 uppercase text-[10px] font-extrabold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Protocolo</th>
                  <th className="p-3.5">Tipo de Solicitação</th>
                  <th className="p-3.5">Cidadão / Requerente</th>
                  <th className="p-3.5">Localidade / Distrito</th>
                  <th className="p-3.5">Data / Hora</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5 text-right">Ações Rápidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRequests.length > 0 ? (
                  filteredRequests.map(r => {
                    const IconC = getTipoIcon(r.tipo);
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3.5">
                          <span className="font-mono font-black text-[#0F52BA] bg-blue-50 px-2 py-0.5 rounded">
                            {r.protocolo}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                              <IconC className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-bold text-slate-900">{r.tipo}</span>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <p className="font-bold text-slate-900">{r.nomeCidadao}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{r.telefone}</p>
                        </td>
                        <td className="p-3.5">
                          <p className="font-medium text-slate-800">{r.distrito}</p>
                          <p className="text-[11px] text-slate-500">{r.localidade}</p>
                        </td>
                        <td className="p-3.5 text-slate-500 font-mono text-[11px]">
                          {r.dataCriacao} às {r.horaCriacao}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${getEstadoBadge(r.estado)}`}>
                            {r.estado}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-1.5">
                          <button
                            onClick={() => {
                              setSelectedRequest(r);
                              setModalMode('detalhes');
                            }}
                            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                            title="Ver Detalhes do Pedido"
                          >
                            Detalhes
                          </button>
                          {!isReadOnly && (
                            <>
                              <button
                                onClick={() => handleOpenEstadoModal(r)}
                                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                                title="Mudar Estado / Análise"
                              >
                                Análise
                              </button>
                              <button
                                onClick={() => handleOpenEncaminharModal(r)}
                                className="px-2.5 py-1.5 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                                title="Encaminhar para Órgão Operacional"
                              >
                                Encaminhar
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      Nenhum pedido de transporte encontrado com os filtros atuais.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. ABA DE PROTOCOLOS */}
      {activeTab === 'protocolos' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRequests.map(r => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 shadow-2xs hover:border-[#0F52BA]/40 transition-all">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#0F52BA]" />
                    <span className="font-mono font-black text-xs text-[#0F52BA]">
                      {r.protocolo}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${getEstadoBadge(r.estado)}`}>
                    {r.estado}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-bold text-slate-900 leading-snug">{r.tipo}</p>
                  <p className="text-slate-600"><span className="text-slate-400">Requerente:</span> {r.nomeCidadao}</p>
                  <p className="text-slate-600"><span className="text-slate-400">Contacto:</span> {r.telefone}</p>
                  <p className="text-slate-600"><span className="text-slate-400">Local:</span> {r.distrito} ({r.localidade})</p>
                  <p className="text-slate-600 font-mono text-[11px]"><span className="text-slate-400">Entrada:</span> {r.dataCriacao} às {r.horaCriacao}</p>
                </div>

                {r.encaminhadoPara && (
                  <div className="p-2.5 bg-indigo-50/70 border border-indigo-100 rounded-xl text-[11px] text-indigo-900 space-y-0.5">
                    <span className="font-bold block">↳ Encaminhado para:</span>
                    <span>{r.encaminhadoPara}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => handleCopiar(r.protocolo, r.id)}
                    className="text-[11px] font-bold text-[#0F52BA] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiadoId === r.id ? 'Copiado!' : 'Copiar Protocolo'}</span>
                  </button>

                  <button
                    onClick={() => {
                      setSelectedRequest(r);
                      setModalMode('detalhes');
                    }}
                    className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-[11px] transition-colors cursor-pointer"
                  >
                    Ver Ficha
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. ABA DE ESTADO DOS PEDIDOS */}
      {activeTab === 'estados' && (
        <div className="space-y-4">
          <div className="p-3 sm:p-4 bg-amber-50/80 border border-amber-200 rounded-2xl text-xs text-amber-900 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Gestão do Fluxo de Análise:</strong> Atualize o estado de tramitação dos pedidos recebidos e registre o parecer técnico da Direção.
              </span>
            </div>
            <span className="font-bold">{filteredRequests.length} processos nesta lista</span>
          </div>

          {/* Versão Cartões em Celular */}
          <div className="block md:hidden space-y-3">
            {filteredRequests.map(r => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <span className="font-mono font-bold text-xs text-[#0F52BA]">
                    {r.protocolo}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${getEstadoBadge(r.estado)}`}>
                    {r.estado}
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <p className="font-bold text-slate-900">{r.tipo}</p>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{r.descricao}</p>
                  <p className="text-slate-700 pt-1">
                    <span className="text-slate-400">Requerente:</span> {r.nomeCidadao} • {r.distrito}
                  </p>
                </div>

                {r.notaDespacho ? (
                  <div className="p-2 bg-slate-50 rounded-lg text-[11px] text-slate-700 border border-slate-100">
                    <span className="font-semibold block text-slate-500 text-[10px] uppercase">Parecer / Nota Técnica:</span>
                    <span>{r.notaDespacho}</span>
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400 italic block">Sem parecer registado</span>
                )}

                <div className="pt-2 border-t border-slate-100 flex justify-end">
                  <button
                    onClick={() => handleOpenEstadoModal(r)}
                    className="w-full sm:w-auto px-3 py-1.5 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-lg text-xs transition-colors cursor-pointer text-center"
                  >
                    Atualizar Estado
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Versão Tabela em Desktop */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl bg-white shadow-2xs w-full max-w-full">
            <table className="w-full text-left text-xs text-slate-700 min-w-[760px]">
              <thead className="bg-slate-100 text-slate-900 uppercase text-[10px] font-extrabold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Protocolo</th>
                  <th className="p-3.5">Solicitação</th>
                  <th className="p-3.5">Requerente</th>
                  <th className="p-3.5">Estado Atual</th>
                  <th className="p-3.5">Parecer / Nota Técnica</th>
                  <th className="p-3.5 text-right">Alterar Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRequests.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-mono font-black text-[#0F52BA]">
                      {r.protocolo}
                    </td>
                    <td className="p-3.5">
                      <p className="font-bold text-slate-900">{r.tipo}</p>
                      <p className="text-[11px] text-slate-500 truncate max-w-xs">{r.descricao}</p>
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-slate-900">{r.nomeCidadao}</p>
                      <p className="text-[11px] text-slate-500">{r.distrito}</p>
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${getEstadoBadge(r.estado)}`}>
                        {r.estado}
                      </span>
                    </td>
                    <td className="p-3.5">
                      {r.notaDespacho ? (
                        <span className="text-[11px] text-slate-700 bg-slate-100 px-2 py-1 rounded block max-w-xs truncate">
                          {r.notaDespacho}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Sem nota registada</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => handleOpenEstadoModal(r)}
                        className="px-3 py-1.5 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-lg text-[11px] transition-colors cursor-pointer shadow-2xs"
                      >
                        Atualizar Estado
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. ABA DE ENCAMINHAMENTOS */}
      {activeTab === 'encaminhamentos' && (
        <div className="space-y-4">
          <div className="p-4 bg-indigo-50/80 border border-indigo-200 rounded-2xl text-xs text-indigo-900 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-indigo-700 shrink-0" />
              <span>
                <strong>Encaminhamento Interinstitucional:</strong> Despache pedidos para as Brigadas de Trânsito, Fiscalização Municipal, Obras ou Gabinete do Administrador.
              </span>
            </div>
            <span className="font-bold">{encaminhadosCount} pedidos já encaminhados</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRequests.map(r => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Processo</span>
                    <p className="font-mono font-black text-xs text-[#0F52BA]">{r.protocolo}</p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${getEstadoBadge(r.estado)}`}>
                    {r.estado}
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <p className="font-bold text-slate-900">{r.tipo}</p>
                  <p className="text-slate-600"><span className="text-slate-400">Requerente:</span> {r.nomeCidadao} ({r.telefone})</p>
                  <p className="text-slate-600"><span className="text-slate-400">Localidade:</span> {r.distrito} • {r.localidade}</p>
                  <p className="text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs italic">
                    "{r.descricao}"
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 block">
                    Destino do Encaminhamento:
                  </span>
                  {r.encaminhadoPara ? (
                    <div className="flex items-center gap-1.5 text-indigo-900 font-bold">
                      <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{r.encaminhadoPara}</span>
                    </div>
                  ) : (
                    <span className="text-slate-400 italic">Ainda não encaminhado</span>
                  )}
                  {r.notaDespacho && (
                    <p className="text-[11px] text-slate-600 pt-1">
                      <span className="font-semibold text-slate-800">Despacho:</span> {r.notaDespacho}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    onClick={() => handleOpenEncaminharModal(r)}
                    className="px-4 py-2 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{r.encaminhadoPara ? 'Reencaminhar' : 'Encaminhar Pedido'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAIS */}

      {/* 1. MODAL DE DETALHES COMPLETOS */}
      {modalMode === 'detalhes' && selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#0F52BA]">
                  Ficha do Pedido • Transportes & Tráfego
                </span>
                <h3 className="text-base font-black text-slate-900 font-mono">
                  {selectedRequest.protocolo}
                </h3>
              </div>
              <button
                onClick={() => setModalMode(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Tipo de Pedido</span>
                  <span className="font-bold text-slate-900">{selectedRequest.tipo}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Estado</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${getEstadoBadge(selectedRequest.estado)}`}>
                    {selectedRequest.estado}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Requerente</span>
                  <span className="font-semibold text-slate-800">{selectedRequest.nomeCidadao}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Telefone</span>
                  <span className="font-mono text-slate-800">{selectedRequest.telefone}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Distrito / Local</span>
                  <span className="text-slate-800">{selectedRequest.distrito} ({selectedRequest.localidade})</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Data / Hora</span>
                  <span className="font-mono text-slate-800">{selectedRequest.dataCriacao} às {selectedRequest.horaCriacao}</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Descrição do Munícipe</span>
                <p className="p-3 bg-white border border-slate-200 rounded-xl text-slate-800 leading-relaxed">
                  {selectedRequest.descricao}
                </p>
              </div>

              {selectedRequest.encaminhadoPara && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl">
                  <span className="text-[10px] font-bold uppercase text-indigo-700 block">Órgão Destinatário</span>
                  <p className="font-bold text-indigo-900">{selectedRequest.encaminhadoPara}</p>
                </div>
              )}

              {selectedRequest.notaDespacho && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Parecer / Despacho Registado</span>
                  <p className="text-emerald-900 font-medium">{selectedRequest.notaDespacho}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => setModalMode(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs cursor-pointer"
              >
                Fechar
              </button>
              <button
                onClick={() => handleOpenEstadoModal(selectedRequest)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Alterar Estado
              </button>
              <button
                onClick={() => handleOpenEncaminharModal(selectedRequest)}
                className="px-4 py-2 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Encaminhar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. MODAL DE ALTERAÇÃO DE ESTADO */}
      {modalMode === 'estado' && selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEstado} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black text-slate-900">
                Atualizar Estado • {selectedRequest.protocolo}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Selecione o Novo Estado *
              </label>
              <select
                value={novoEstado}
                onChange={(e) => setNovoEstado(e.target.value as EstadoPedidoTransporte)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              >
                <option value="Recebido">Recebido</option>
                <option value="Em Análise">Em Análise</option>
                <option value="Encaminhado">Encaminhado</option>
                <option value="Concluído">Concluído</option>
                <option value="Rejeitado">Rejeitado</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Nota Técnica / Parecer do Despacho
              </label>
              <textarea
                rows={3}
                value={novaNota}
                onChange={(e) => setNovaNota(e.target.value)}
                placeholder="Insira observações sobre o andamento da análise, parecer técnico ou motivo de conclusão..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs cursor-pointer shadow-2xs"
              >
                Salvar Estado
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. MODAL DE ENCAMINHAMENTO */}
      {modalMode === 'encaminhar' && selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveEncaminhamento} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-black text-slate-900">
                Encaminhar Pedido • {selectedRequest.protocolo}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Órgão ou Entidade Destinatária *
              </label>
              <select
                value={orgaoDestino}
                onChange={(e) => setOrgaoDestino(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:ring-2 focus:ring-[#0F52BA] focus:outline-none"
              >
                {orgaosDisponiveis.map(o => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Despacho de Encaminhamento
              </label>
              <textarea
                rows={3}
                value={novaNota}
                onChange={(e) => setNovaNota(e.target.value)}
                placeholder="Ex: Encaminhado para averiguação no terreno e implementação das medidas necessárias..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#0F52BA] focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0F52BA] hover:bg-[#0b3d88] text-white font-bold rounded-xl text-xs cursor-pointer shadow-2xs flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Confirmar Encaminhamento</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
