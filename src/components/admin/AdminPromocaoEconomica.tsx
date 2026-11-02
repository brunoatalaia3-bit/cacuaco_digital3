import React, { useState, useEffect } from 'react';
import { 
  Store, Building2, Plus, Edit3, Trash2, CheckCircle2, 
  Search, Filter, MapPin, Phone, Mail, FileText, Check, 
  X, Users, DollarSign, TrendingUp, AlertCircle, ShoppingBag,
  ShieldCheck
} from 'lucide-react';

export interface EstabelecimentoComercial {
  id: string;
  nome: string;
  tipo: 'Mercado Municipal' | 'Supermercado' | 'Cantina / Retalho' | 'Armazém Comercial' | 'Feira / Venda Ambulante' | 'Prestação de Serviços';
  proprietario: string;
  nif: string;
  telefone: string;
  distrito: string;
  bairro: string;
  alvaraStatus: 'Válido' | 'Pendente' | 'Em Renovação' | 'Suspenso';
  taxaMensalKz: number;
  dataRegisto: string;
}

interface AdminPromocaoEconomicaProps {
  onShowFeedback: (msg: string) => void;
  isReadOnly?: boolean;
  userRole?: string;
  userInstituicoesIds?: string[];
  userInstituicaoDesignada?: string;
}

export const AdminPromocaoEconomica: React.FC<AdminPromocaoEconomicaProps> = ({
  onShowFeedback,
  isReadOnly = false,
  userRole = 'admin_geral',
  userInstituicoesIds,
  userInstituicaoDesignada
}) => {
  const isGestorInstituicao = userRole === 'gestor_instituicao';
  const isOperador = userRole === 'operador_institucional' || userRole === 'operador';
  const isGestorDirecao = userRole === 'gestor_direcao';
  const isAdmin = userRole === 'admin_geral' || userRole === 'admin_auxiliar';

  const canManage = (isGestorDirecao || isAdmin) && !isReadOnly;
  const canEdit = (isGestorDirecao || isAdmin || isOperador) && !isReadOnly;
  const [activeTab, setActiveTab] = useState<'estabelecimentos' | 'mercados' | 'programas'>('estabelecimentos');
  const [searchTerm, setSearchTerm] = useState('');
  const [tipoFilter, setTipoFilter] = useState('todos');
  const [statusFilter, setStatusFilter] = useState('todos');

  const [estabelecimentos, setEstabelecimentos] = useState<EstabelecimentoComercial[]>(() => {
    const saved = localStorage.getItem('municipal_comercio_data');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { /* ignore */ }
    }
    return [
      {
        id: 'COM-001',
        nome: 'Mercado Municipal do Kicolo (Setor Central)',
        tipo: 'Mercado Municipal',
        proprietario: 'Administração Municipal de Cacuaco',
        nif: '5417002341',
        telefone: '+244 923 111 222',
        distrito: 'Kicolo',
        bairro: 'Kicolo Central',
        alvaraStatus: 'Válido',
        taxaMensalKz: 15000,
        dataRegisto: '15/01/2026'
      },
      {
        id: 'COM-002',
        nome: 'Supermercado Kero Cacuaco',
        tipo: 'Supermercado',
        proprietario: 'Grupo Anseba Comércio Geral SA',
        nif: '5401089223',
        telefone: '+244 923 333 444',
        distrito: 'Sede',
        bairro: 'Vila Sede',
        alvaraStatus: 'Válido',
        taxaMensalKz: 75000,
        dataRegisto: '03/02/2026'
      },
      {
        id: 'COM-003',
        nome: 'Cantina Comercial Boa Esperança',
        tipo: 'Cantina / Retalho',
        proprietario: 'Mateus da Conceição Kiala',
        nif: '003452119LA041',
        telefone: '+244 944 555 666',
        distrito: 'Mulenvos',
        bairro: 'Boa Esperança',
        alvaraStatus: 'Pendente',
        taxaMensalKz: 5000,
        dataRegisto: '20/03/2026'
      },
      {
        id: 'COM-004',
        nome: 'Armazéns Gerais de Abastecimento Cacuaco Sul',
        tipo: 'Armazém Comercial',
        proprietario: 'Sociedade Logística Angola Lda',
        nif: '5419098712',
        telefone: '+244 912 777 888',
        distrito: 'Mulenvos',
        bairro: 'Mulenvos de Baixo',
        alvaraStatus: 'Válido',
        taxaMensalKz: 120000,
        dataRegisto: '12/04/2026'
      }
    ];
  });

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<EstabelecimentoComercial | null>(null);
  const [formData, setFormData] = useState<Partial<EstabelecimentoComercial>>({
    nome: '',
    tipo: 'Mercado Municipal',
    proprietario: '',
    nif: '',
    telefone: '',
    distrito: 'Sede',
    bairro: '',
    alvaraStatus: 'Válido',
    taxaMensalKz: 10000
  });

  useEffect(() => {
    localStorage.setItem('municipal_comercio_data', JSON.stringify(estabelecimentos));
  }, [estabelecimentos]);

  const handleOpenNew = () => {
    setEditingItem(null);
    setFormData({
      nome: '',
      tipo: 'Mercado Municipal',
      proprietario: '',
      nif: '',
      telefone: '',
      distrito: 'Sede',
      bairro: '',
      alvaraStatus: 'Válido',
      taxaMensalKz: 10000
    });
    setShowModal(true);
  };

  const handleOpenEdit = (item: EstabelecimentoComercial) => {
    setEditingItem(item);
    setFormData(item);
    setShowModal(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja remover este registo comercial?')) {
      setEstabelecimentos(prev => prev.filter(e => e.id !== id));
      onShowFeedback('Registo comercial removido com sucesso.');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome || !formData.proprietario) {
      alert('Preencha os campos obrigatórios.');
      return;
    }

    if (editingItem) {
      setEstabelecimentos(prev => prev.map(e => e.id === editingItem.id ? { ...e, ...formData } as EstabelecimentoComercial : e));
      onShowFeedback(`Registo comercial "${formData.nome}" atualizado.`);
    } else {
      const newItem: EstabelecimentoComercial = {
        id: `COM-00${estabelecimentos.length + 1}`,
        nome: formData.nome!,
        tipo: formData.tipo as any,
        proprietario: formData.proprietario!,
        nif: formData.nif || 'Pendente',
        telefone: formData.telefone || '+244 900 000 000',
        distrito: formData.distrito || 'Sede',
        bairro: formData.bairro || 'Vila Sede',
        alvaraStatus: (formData.alvaraStatus as any) || 'Válido',
        taxaMensalKz: Number(formData.taxaMensalKz) || 10000,
        dataRegisto: new Date().toLocaleDateString('pt-PT')
      };
      setEstabelecimentos(prev => [newItem, ...prev]);
      onShowFeedback(`Estabelecimento "${newItem.nome}" registado com sucesso.`);
    }
    setShowModal(false);
  };

  const filteredItems = estabelecimentos.filter(e => {
    const matchesSearch = 
      e.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.proprietario.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.nif.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.bairro.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTipo = tipoFilter === 'todos' || e.tipo === tipoFilter;
    const matchesStatus = statusFilter === 'todos' || e.alvaraStatus === statusFilter;
    return matchesSearch && matchesTipo && matchesStatus;
  });

  // Se for Gestor de Instituição Comercial / Mercado Municipal (Nível 4), apresenta a Visão Consolidada Direta do seu Mercado
  if (isGestorInstituicao) {
    const meuMercado = estabelecimentos.find(e => e.tipo === 'Mercado Municipal') || estabelecimentos[0];

    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Banner de Identificação do Mercado / Estabelecimento */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  {meuMercado.tipo.toUpperCase()}
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>Alvará Comercial: {meuMercado.alvaraStatus}</span>
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {userInstituicaoDesignada || meuMercado.nome}
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  Distrito Urbano de {meuMercado.distrito} — Bairro {meuMercado.bairro}
                </span>
              </p>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                Administração do Mercado
              </span>
              <p className="font-extrabold text-slate-900 text-sm">
                Sr. João Baptista Calunga
              </p>
              <p className="text-[11px] text-emerald-700 font-semibold">
                Administrador de Mercado em Exercício
              </p>
            </div>
          </div>

          {/* 4 Indicadores Essenciais do Mercado */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Bancadas & Lojas</span>
                <Store className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                420
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Bancadas ativas e armazéns</p>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Vendedores Cadastrados</span>
                <Users className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                380
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Feirantes e comerciantes locais</p>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Taxa Mensal Estimada</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                {meuMercado.taxaMensalKz.toLocaleString()} Kz
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Arrecadação municipal mensal</p>
            </div>

            <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Segurança & Limpeza</span>
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-black text-emerald-700 tracking-tight">
                100%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Operações diárias em dia</p>
            </div>
          </div>
        </div>

        {/* Informação Estruturada do Mercado */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ficha de Cadastro Oficial */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Building2 className="w-4 h-4 text-amber-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Registo Cadastral & Identificação Fiscal
              </h4>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Entidade Gestora / Proprietário:</span>
                <span className="font-bold text-slate-900">{meuMercado.proprietario}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">NIF Oficial:</span>
                <span className="font-mono font-bold text-slate-900">{meuMercado.nif}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Telefone da Administração:</span>
                <span className="font-bold text-slate-900">{meuMercado.telefone}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Data de Cadastro no Município:</span>
                <span className="font-bold text-slate-900">{meuMercado.dataRegisto}</span>
              </div>
            </div>
          </div>

          {/* Módulo de Supervisão & Decisão das Ações do Operador do Mercado (Permitir / Negar) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-amber-50 text-amber-800 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Supervisão & Autorizações do Operador / Cobrança
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    O Administrador do Mercado autoriza ou nega a atribuição de bancadas e arrecadações do operador.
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
                        Atribuição de 2 Novas Bancadas no Setor de Hortícolas
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Operador: <span className="font-semibold text-slate-800">Mateus Panzo (Fiscalização de Bancadas)</span> • Submetido hoje às 08:45
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Solicitação de feirantes cooperados com documentação e alvarás provisórios válidos.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-200/60">
                  <button
                    type="button"
                    onClick={() => onShowFeedback('Atribuição de bancada NEGADA pelo Administrador do Mercado.')}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Negar Ação</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onShowFeedback('Atribuição de bancada PERMITIDA e Homologada com sucesso!')}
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
                      Permitido pelo Administrador
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      Fecho de Arrecadação Diária de Taxas de Mercado (65.000 Kz)
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-700 font-semibold">Ontem às 17:30</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Operador: Mateus Panzo • Verificado com os talões de depósito bancário municipal.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-amber-100 text-amber-900 border border-amber-200">
              Promoção Económica
            </span>
            <span className="text-xs font-bold text-slate-500">
              Desenvolvimento Económico Integrado
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Gestão Comercial, Mercados Municipais & Alvarás
          </h2>
          <p className="text-xs text-slate-600">
            Supervisão e licenciamento de feiras, mercados municipais, comércio a retalho e arrecadação de taxas locais.
          </p>
        </div>

        {!isReadOnly && (
          <button
            onClick={handleOpenNew}
            className="px-4 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Registar Estabelecimento / Mercado</span>
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-500">Total Estabelecimentos</span>
          <p className="text-2xl font-bold text-slate-900">{estabelecimentos.length}</p>
          <span className="text-[10px] text-emerald-600 font-semibold">Cadastrados no Município</span>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-500">Mercados Municipais</span>
          <p className="text-2xl font-bold text-amber-700">
            {estabelecimentos.filter(e => e.tipo === 'Mercado Municipal').length}
          </p>
          <span className="text-[10px] text-slate-500 font-medium">Bancadas e recintos</span>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-500">Alvarás Válidos</span>
          <p className="text-2xl font-bold text-emerald-700">
            {estabelecimentos.filter(e => e.alvaraStatus === 'Válido').length}
          </p>
          <span className="text-[10px] text-emerald-600 font-semibold">Em conformidade legal</span>
        </div>
        <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-1 shadow-xs">
          <span className="text-[10px] font-bold uppercase text-slate-500">Previsão de Arrecadação</span>
          <p className="text-xl font-bold text-blue-700">
            {estabelecimentos.reduce((acc, curr) => acc + (curr.taxaMensalKz || 0), 0).toLocaleString('pt-AO')} Kz
          </p>
          <span className="text-[10px] text-slate-500 font-medium">Receita mensal estimada</span>
        </div>
      </div>

      {/* Tabela de Estabelecimentos e Mercados */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
          <div className="relative flex-1 min-w-0 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por nome, proprietário, NIF ou bairro..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-[#1054A3] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <select
              value={tipoFilter}
              onChange={(e) => setTipoFilter(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none font-medium"
            >
              <option value="todos">Todos os Tipos</option>
              <option value="Mercado Municipal">Mercados Municipais</option>
              <option value="Supermercado">Supermercados</option>
              <option value="Cantina / Retalho">Cantinas / Retalho</option>
              <option value="Armazém Comercial">Armazéns</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none font-medium"
            >
              <option value="todos">Todos os Estados</option>
              <option value="Válido">Válidos</option>
              <option value="Pendente">Pendentes</option>
              <option value="Em Renovação">Em Renovação</option>
              <option value="Suspenso">Suspensos</option>
            </select>
          </div>
        </div>

        {/* Versão Cartões em Celular */}
        <div className="block md:hidden space-y-3">
          {filteredItems.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs bg-slate-50 rounded-xl border border-slate-200">
              Nenhum estabelecimento ou mercado encontrado.
            </div>
          ) : (
            filteredItems.map(item => (
              <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <span className="text-[10px] font-mono text-[#1054A3] font-bold block">{item.id}</span>
                    <h4 className="font-bold text-slate-900 text-xs">{item.nome}</h4>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                    item.alvaraStatus === 'Válido' ? 'bg-emerald-50 text-emerald-700' :
                    item.alvaraStatus === 'Pendente' ? 'bg-amber-50 text-amber-700' :
                    'bg-rose-50 text-rose-700'
                  }`}>
                    {item.alvaraStatus}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Tipo:</span>
                    <span className="font-medium text-slate-800">{item.tipo}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Taxa Mensal:</span>
                    <span className="font-bold text-slate-900">{item.taxaMensalKz.toLocaleString('pt-AO')} Kz</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Proprietário:</span>
                    <span className="font-medium text-slate-800 truncate block">{item.proprietario}</span>
                    <span className="text-[10px] text-slate-400 font-mono">NIF: {item.nif}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Localização:</span>
                    <span className="font-medium text-slate-800">{item.distrito}</span>
                    <span className="text-[10px] text-slate-400 block">{item.bairro}</span>
                  </div>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => handleOpenEdit(item)}
                      className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Versão Tabela em Desktop */}
        <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 w-full max-w-full">
          <table className="w-full text-left text-xs border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                <th className="p-3">Código & Nome</th>
                <th className="p-3">Tipo</th>
                <th className="p-3">Proprietário / NIF</th>
                <th className="p-3">Localização</th>
                <th className="p-3">Alvará</th>
                <th className="p-3">Taxa Mensal</th>
                {!isReadOnly && <th className="p-3 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500 text-xs">
                    Nenhum estabelecimento ou mercado encontrado.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-bold text-slate-900">
                      <span className="text-[10px] font-mono text-[#1054A3] block">{item.id}</span>
                      {item.nome}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800">
                        {item.tipo}
                      </span>
                    </td>
                    <td className="p-3">
                      <p className="text-slate-900 font-medium">{item.proprietario}</p>
                      <span className="text-[10px] text-slate-500 font-mono">NIF: {item.nif}</span>
                    </td>
                    <td className="p-3 text-slate-600">
                      <p>{item.distrito}</p>
                      <span className="text-[10px] text-slate-500">{item.bairro}</span>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        item.alvaraStatus === 'Válido' ? 'bg-emerald-50 text-emerald-700' :
                        item.alvaraStatus === 'Pendente' ? 'bg-amber-50 text-amber-700' :
                        'bg-rose-50 text-rose-700'
                      }`}>
                        {item.alvaraStatus}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-slate-800">
                      {item.taxaMensalKz.toLocaleString('pt-AO')} Kz
                    </td>
                    {!isReadOnly && (
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            title="Editar"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Remover"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Form */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingItem ? 'Editar Estabelecimento / Mercado' : 'Registar Novo Estabelecimento Comercial'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Nome Comercial *</label>
                <input
                  type="text"
                  required
                  value={formData.nome || ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                  placeholder="Ex: Mercado Municipal de Cacuaco"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-[#1054A3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Tipo *</label>
                  <select
                    value={formData.tipo || 'Mercado Municipal'}
                    onChange={(e) => setFormData(prev => ({ ...prev, tipo: e.target.value as any }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  >
                    <option value="Mercado Municipal">Mercado Municipal</option>
                    <option value="Supermercado">Supermercado</option>
                    <option value="Cantina / Retalho">Cantina / Retalho</option>
                    <option value="Armazém Comercial">Armazém Comercial</option>
                    <option value="Feira / Venda Ambulante">Feira / Venda Ambulante</option>
                    <option value="Prestação de Serviços">Prestação de Serviços</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Estado Alvará</label>
                  <select
                    value={formData.alvaraStatus || 'Válido'}
                    onChange={(e) => setFormData(prev => ({ ...prev, alvaraStatus: e.target.value as any }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  >
                    <option value="Válido">Válido</option>
                    <option value="Pendente">Pendente</option>
                    <option value="Em Renovação">Em Renovação</option>
                    <option value="Suspenso">Suspenso</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Proprietário / Empresa *</label>
                  <input
                    type="text"
                    required
                    value={formData.proprietario || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, proprietario: e.target.value }))}
                    placeholder="Nome do Responsável"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">NIF / Contribuinte</label>
                  <input
                    type="text"
                    value={formData.nif || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, nif: e.target.value }))}
                    placeholder="Ex: 5401089223"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Distrito *</label>
                  <select
                    value={formData.distrito || 'Cacuaco Sede'}
                    onChange={(e) => setFormData(prev => ({ ...prev, distrito: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  >
                    <option value="Cacuaco Sede">Cacuaco Sede</option>
                    <option value="Kikolo">Kikolo</option>
                    <option value="Mulenvos">Mulenvos</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Bairro</label>
                  <input
                    type="text"
                    value={formData.bairro || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, bairro: e.target.value }))}
                    placeholder="Ex: Bairro Central"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Telefone</label>
                  <input
                    type="text"
                    value={formData.telefone || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, telefone: e.target.value }))}
                    placeholder="+244 923 000 000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Taxa Mensal (Kz)</label>
                  <input
                    type="number"
                    value={formData.taxaMensalKz || 0}
                    onChange={(e) => setFormData(prev => ({ ...prev, taxaMensalKz: Number(e.target.value) }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3 py-2 text-xs text-slate-600 font-bold hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1054A3] text-white text-xs font-bold rounded-xl hover:bg-blue-700 cursor-pointer shadow-xs"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
