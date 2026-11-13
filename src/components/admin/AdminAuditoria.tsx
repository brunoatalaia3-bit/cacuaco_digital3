import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  ShieldCheck, 
  Search, 
  Filter, 
  RefreshCw, 
  UserCheck, 
  Activity, 
  Building2, 
  AlertTriangle, 
  CheckCircle2, 
  FileText, 
  Printer, 
  Download, 
  Plus, 
  Check, 
  X, 
  MapPin, 
  Users, 
  TrendingUp, 
  Send, 
  Eye, 
  ChevronRight, 
  ChevronDown, 
  Layers, 
  Award,
  Calendar,
  Phone,
  Mail,
  SlidersHorizontal,
  FolderSync
} from 'lucide-react';
import { 
  OcorrenciaConselho, 
  DossierTransicaoData,
  getStoredOcorrenciasConselhos, 
  saveStoredOcorrenciasConselhos,
  getStoredDossierTransicao,
  PrioridadeOcorrencia,
  EstadoOcorrencia
} from '../../data/conselhosOcorrenciasData';

export interface LogAuditoriaMock {
  id: number;
  utilizador: string;
  perfil: string;
  modulo: string;
  acao: string;
  data: string;
  hora: string;
  ip: string;
  estado: 'Sucesso' | 'Alerta' | 'Bloqueado';
  detalhe?: string;
}

interface AdminAuditoriaProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
  userEmail?: string;
}

export const AdminAuditoria: React.FC<AdminAuditoriaProps> = ({ 
  onShowFeedback,
  userRole = 'admin_geral',
  userEmail = 'admin.geral@cacuaco.gov.ao'
}) => {
  const isAdminGeral = userRole === 'admin_geral';
  const isReadOnly = userRole === 'admin_auxiliar' || userRole === 'visualizador';

  // Sub-abas do painel de governação e registo
  const [activeTab, setActiveTab] = useState<'auditoria_site' | 'ocorrencias_conselhos' | 'dossier_transicao'>('auditoria_site');

  // =========================================================================
  // 1. REGISTO CENTRAL DE AUDITORIA DO SITE
  // =========================================================================
  const [logs, setLogs] = useState<LogAuditoriaMock[]>([
    { 
      id: 1, 
      utilizador: 'Dr. Custódio Martins', 
      perfil: 'Administrador Geral', 
      modulo: 'Utilizadores', 
      acao: 'Criou credenciais para Nível 3 (Director Municipal da Educação)', 
      data: '05/09/2026', 
      hora: '09:14', 
      ip: '197.231.10.45', 
      estado: 'Sucesso',
      detalhe: 'Atribuição de âmbito setorial Direção da DME com permissão de gestão de escolas.'
    },
    { 
      id: 2, 
      utilizador: 'Conselho Moradores Kicolo', 
      perfil: 'Auscultação Comunitária', 
      modulo: 'Ocorrências dos Conselhos', 
      acao: 'Registo de ocorrência urgente: Infiltração e risco no PT de energia do Bairro Paraíso', 
      data: '04/09/2026', 
      hora: '14:20', 
      ip: '197.231.10.60', 
      estado: 'Alerta',
      detalhe: 'Deliberação do CMAC encaminhada à Direção de Energia e Águas (DMEA).'
    },
    { 
      id: 3, 
      utilizador: 'Gabinete de Comunicação', 
      perfil: 'Administrador da Plataforma Digital', 
      modulo: 'Notícias & Imprensa', 
      acao: 'Publicou comunicado: "Intervenção e Desassoreamento de Valas no Distrito de Kikolo"', 
      data: '04/09/2026', 
      hora: '11:30', 
      ip: '197.231.10.12', 
      estado: 'Sucesso',
      detalhe: 'Notícia em destaque com 4 fotografias e despacho executivo.'
    },
    { 
      id: 4, 
      utilizador: 'Maria Sambo', 
      perfil: 'Operador de Atendimento', 
      modulo: 'Atendimento ao Munícipe', 
      acao: 'Validou protocolo munícipe #PR-2026-882 (Pedido de Atestado de Residência - Mulenvos)', 
      data: '03/09/2026', 
      hora: '16:05', 
      ip: '197.231.10.88', 
      estado: 'Sucesso',
      detalhe: 'Documento expedido com assinatura digital e código de verificação QR.'
    },
    { 
      id: 5, 
      utilizador: 'Tentativa Anónima Externa', 
      perfil: 'Endereço Não Autorizado', 
      modulo: 'Segurança & Firewall', 
      acao: 'Tentativa bloqueada de autenticação administrativa múltipla', 
      data: '03/09/2026', 
      hora: '02:40', 
      ip: '105.168.4.190', 
      estado: 'Bloqueado',
      detalhe: 'Endereço IP colocado em lista cinzenta por 24 horas após 5 tentativas falhadas.'
    },
    { 
      id: 6, 
      utilizador: 'Eng. Manuel Faustino', 
      perfil: 'Director Municipal DMEA', 
      modulo: 'Direcções & Obras', 
      acao: 'Atualizou estado do projeto de Iluminação LED para 74% de execução física', 
      data: '02/09/2026', 
      hora: '15:10', 
      ip: '197.231.10.55', 
      estado: 'Sucesso',
      detalhe: 'Instalação de 180 novos postes no Distrito dos Mulenvos de Baixo.'
    },
    { 
      id: 7, 
      utilizador: 'Dr. Custódio Martins', 
      perfil: 'Administrador Geral', 
      modulo: 'Governação & Sucessão', 
      acao: 'Consolidou o Dossier de Transição e Inventário Municipal do 3º Trimestre', 
      data: '01/09/2026', 
      hora: '10:00', 
      ip: '197.231.10.45', 
      estado: 'Sucesso',
      detalhe: 'Atualização dos quadros de 154 escolas, 42 postos de saúde e 10 Direcções Municipais.'
    }
  ]);

  const [searchLogTerm, setSearchLogTerm] = useState('');
  const [filterLogModulo, setFilterLogModulo] = useState('todos');
  const [filterLogEstado, setFilterLogEstado] = useState('todos');
  const [selectedLogDetail, setSelectedLogDetail] = useState<LogAuditoriaMock | null>(null);

  const filteredLogs = logs.filter(l => {
    const matchSearch = 
      l.utilizador.toLowerCase().includes(searchLogTerm.toLowerCase()) || 
      l.acao.toLowerCase().includes(searchLogTerm.toLowerCase()) ||
      l.ip.includes(searchLogTerm) ||
      (l.detalhe && l.detalhe.toLowerCase().includes(searchLogTerm.toLowerCase()));
    const matchModulo = filterLogModulo === 'todos' || l.modulo === filterLogModulo;
    const matchEstado = filterLogEstado === 'todos' || l.estado === filterLogEstado;
    return matchSearch && matchModulo && matchEstado;
  });

  // =========================================================================
  // 2. OCORRÊNCIAS DOS CONSELHOS MUNICIPAIS (AUSCULTAÇÃO COMUNITÁRIA)
  // =========================================================================
  const [ocorrencias, setOcorrencias] = useState<OcorrenciaConselho[]>([]);
  const [filterDistrito, setFilterDistrito] = useState<string>('todos');
  const [filterPrioridade, setFilterPrioridade] = useState<string>('todos');
  const [filterEstado, setFilterEstado] = useState<string>('todos');
  const [searchOcorrencia, setSearchOcorrencia] = useState<string>('');
  
  // Modal de Despacho / Detalhe de Ocorrência do Conselho
  const [selectedOcorrencia, setSelectedOcorrencia] = useState<OcorrenciaConselho | null>(null);
  const [despachoTexto, setDespachoTexto] = useState('');
  const [novoEstado, setNovoEstado] = useState<EstadoOcorrencia>('Encaminhado_Tutela');

  useEffect(() => {
    setOcorrencias(getStoredOcorrenciasConselhos());
  }, []);

  const handleSaveDespacho = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOcorrencia) return;

    const updatedList = ocorrencias.map(item => {
      if (item.id === selectedOcorrencia.id) {
        return {
          ...item,
          despachoAdministrador: despachoTexto || item.despachoAdministrador,
          estado: novoEstado,
          dataUltimaAtualizacao: new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
        };
      }
      return item;
    });

    setOcorrencias(updatedList);
    saveStoredOcorrenciasConselhos(updatedList);

    // Registar automaticamente no log de auditoria
    const newAuditLog: LogAuditoriaMock = {
      id: Date.now(),
      utilizador: 'Administrador Geral',
      perfil: 'Administrador Geral',
      modulo: 'Ocorrências dos Conselhos',
      acao: `Emitiu despacho na ocorrência [${selectedOcorrencia.codigo}] - ${selectedOcorrencia.assunto.substring(0, 45)}...`,
      data: new Date().toLocaleDateString('pt-PT'),
      hora: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
      ip: '197.231.10.45',
      estado: 'Sucesso',
      detalhe: `Novo estado: ${novoEstado}. Despacho: ${despachoTexto}`
    };
    setLogs(prev => [newAuditLog, ...prev]);

    setSelectedOcorrencia(null);
    onShowFeedback('Despacho executivo registado e encaminhado à Direção Tutelar com sucesso!');
  };

  const filteredOcorrencias = ocorrencias.filter(o => {
    const matchSearch = 
      o.codigo.toLowerCase().includes(searchOcorrencia.toLowerCase()) ||
      o.assunto.toLowerCase().includes(searchOcorrencia.toLowerCase()) ||
      o.bairro.toLowerCase().includes(searchOcorrencia.toLowerCase()) ||
      o.conselhoOrigem.toLowerCase().includes(searchOcorrencia.toLowerCase()) ||
      o.descricao.toLowerCase().includes(searchOcorrencia.toLowerCase());
    const matchDist = filterDistrito === 'todos' || o.distrito === filterDistrito;
    const matchPrio = filterPrioridade === 'todos' || o.prioridade === filterPrioridade;
    const matchEst = filterEstado === 'todos' || o.estado === filterEstado;
    return matchSearch && matchDist && matchPrio && matchEst;
  });

  // Estatísticas de Ocorrências dos Conselhos
  const totalOcorrencias = ocorrencias.length;
  const resolvidasCount = ocorrencias.filter(o => o.estado === 'Resolvido').length;
  const emIntervencaoCount = ocorrencias.filter(o => o.estado === 'Em_Intervencao' || o.estado === 'Encaminhado_Tutela').length;
  const urgentesCount = ocorrencias.filter(o => o.prioridade === 'Urgente').length;

  // =========================================================================
  // 3. DOSSIER DE TRANSIÇÃO E SUCESSÃO ADMINISTRATIVA
  // =========================================================================
  const dossierData = getStoredDossierTransicao();
  const [showPrintModal, setShowPrintModal] = useState(false);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">

      {/* CABEÇALHO DO CENTRO DE GOVERNAÇÃO, AUDITORIA & REGISTO */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-md border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider rounded-md">
                Gabinete do Administrador Municipal
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Cacuaco • Luanda • Angola
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-amber-400" />
              <span>Centro de Governação, Auditoria & Registo Municipal</span>
            </h2>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Supervisão global em tempo real: registo inalterável de tudo o que acontece no site, 
              acompanhamento direto das deliberações dos Conselhos Comunitários (CMAC e distritos) e 
              dossier oficial de transição governamental para assegurar a continuidade da administração pública.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setOcorrencias(getStoredOcorrenciasConselhos());
                onShowFeedback('Registos, ocorrências e base de dados sincronizados.');
              }}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer border border-slate-700"
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
              <span>Sincronizar Dados</span>
            </button>
          </div>
        </div>

        {/* NAVEGAÇÃO ENTRE AS 3 ABAS PRINCIPAIS */}
        <div className="pt-3 border-t border-slate-800 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('auditoria_site')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'auditoria_site'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4 text-amber-300" />
            <span>Registo do Site & Auditoria Geral</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-900 font-mono">
              {logs.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('ocorrencias_conselhos')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'ocorrencias_conselhos'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4 text-amber-300" />
            <span>Ocorrências dos Conselhos Municipais (CMAC)</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-slate-950 font-black">
              {totalOcorrencias}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('dossier_transicao')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'dossier_transicao'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <FolderSync className="w-4 h-4 text-amber-300" />
            <span>Dossier de Transição & Sucessão Administrativa</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-500 text-slate-950 font-bold">
              Oficial
            </span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: REGISTO CENTRAL DE AUDITORIA DO SITE */}
      {/* ========================================================================= */}
      {activeTab === 'auditoria_site' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          
          {/* Barra de Filtros e Pesquisa */}
          <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchLogTerm}
                  onChange={(e) => setSearchLogTerm(e.target.value)}
                  placeholder="Pesquisar por utilizador, ação executada, endereço IP ou detalhes operacionais..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full md:w-auto">
                <select
                  value={filterLogModulo}
                  onChange={(e) => setFilterLogModulo(e.target.value)}
                  className="w-full sm:w-auto p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="todos">Todos os Módulos</option>
                  <option value="Utilizadores">Utilizadores</option>
                  <option value="Ocorrências dos Conselhos">Ocorrências dos Conselhos</option>
                  <option value="Notícias & Imprensa">Notícias & Imprensa</option>
                  <option value="Atendimento ao Munícipe">Atendimento ao Munícipe</option>
                  <option value="Segurança & Firewall">Segurança & Firewall</option>
                  <option value="Direcções & Obras">Direcções & Obras</option>
                  <option value="Governação & Sucessão">Governação & Sucessão</option>
                </select>

                <select
                  value={filterLogEstado}
                  onChange={(e) => setFilterLogEstado(e.target.value)}
                  className="w-full sm:w-auto p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="todos">Todos os Estados</option>
                  <option value="Sucesso">Sucesso</option>
                  <option value="Alerta">Alerta</option>
                  <option value="Bloqueado">Bloqueado</option>
                </select>

                <button
                  onClick={() => {
                    const printWindow = window.open('', '_blank');
                    if (printWindow) {
                      printWindow.document.write(`
                        <html>
                          <head>
                            <title>Relatório Oficial de Auditoria - Cacuaco</title>
                            <style>
                              body { font-family: sans-serif; font-size: 12px; padding: 20px; color: #1e293b; }
                              h1 { font-size: 16px; margin-bottom: 4px; }
                              table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                              th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
                              th { background: #f1f5f9; font-weight: bold; }
                            </style>
                          </head>
                          <body>
                            <h1>ADMINISTRAÇÃO MUNICIPAL DE CACUACO</h1>
                            <p><strong>Relatório de Auditoria e Histórico de Atividades do Portal</strong> - Emitido em ${new Date().toLocaleString('pt-PT')}</p>
                            <table>
                              <thead>
                                <tr>
                                  <th>Data/Hora</th>
                                  <th>Utilizador</th>
                                  <th>Módulo</th>
                                  <th>Ação Executada</th>
                                  <th>IP</th>
                                  <th>Estado</th>
                                </tr>
                              </thead>
                              <tbody>
                                ${filteredLogs.map(l => `
                                  <tr>
                                    <td>${l.data} ${l.hora}</td>
                                    <td>${l.utilizador} (${l.perfil})</td>
                                    <td>${l.modulo}</td>
                                    <td>${l.acao}</td>
                                    <td>${l.ip}</td>
                                    <td>${l.estado}</td>
                                  </tr>
                                `).join('')}
                              </tbody>
                            </table>
                          </body>
                        </html>
                      `);
                      printWindow.document.close();
                      printWindow.print();
                    }
                  }}
                  className="col-span-2 sm:col-span-1 p-2 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  title="Exportar Relatório em Formato Oficial"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Exportar Auditoria</span>
                </button>
              </div>
            </div>
          </div>

          {/* Tabela Principal de Logs de Atividades */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs font-bold text-slate-700">
              <span className="uppercase text-[10px] text-slate-500 font-extrabold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                Registos em Tempo Real ({filteredLogs.length} eventos listados)
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                Log imutável certificado • SHA-256
              </span>
            </div>

            {/* Versão Cartões em Celular */}
            <div className="block md:hidden divide-y divide-slate-100 p-3 space-y-3">
              {filteredLogs.map((log) => (
                <div key={log.id} className="pt-3 first:pt-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-400">
                      {log.data} • {log.hora}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      log.estado === 'Sucesso' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : log.estado === 'Alerta'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {log.estado}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 text-xs">{log.utilizador}</span>
                      <span className="text-[10px] text-slate-500">({log.perfil})</span>
                    </div>
                    <span className="inline-block mt-1 px-1.5 py-0.5 bg-blue-50 text-blue-800 border border-blue-100 rounded text-[9px] font-bold">
                      {log.modulo}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed font-medium">
                    {log.acao}
                  </p>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                    <span className="text-slate-400 font-mono">IP: {log.ip}</span>
                    <button
                      onClick={() => setSelectedLogDetail(log)}
                      className="px-2 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 rounded text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Detalhes</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Versão Tabela em Desktop */}
            <div className="hidden md:block overflow-x-auto w-full max-w-full">
              <table className="w-full text-left border-collapse text-xs min-w-[750px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-3">Data e Hora</th>
                    <th className="p-3">Utilizador & Perfil</th>
                    <th className="p-3">Módulo</th>
                    <th className="p-3">Ação Registada</th>
                    <th className="p-3">Origem (IP)</th>
                    <th className="p-3">Estado</th>
                    <th className="p-3 text-right">Detalhe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                        <div>{log.data}</div>
                        <div className="text-[10px] text-slate-400">{log.hora}</div>
                      </td>

                      <td className="p-3">
                        <p className="font-bold text-slate-900 leading-snug">{log.utilizador}</p>
                        <p className="text-[10px] text-slate-500 font-semibold">{log.perfil}</p>
                      </td>

                      <td className="p-3">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-800 border border-blue-100 rounded text-[10px] font-bold whitespace-nowrap">
                          {log.modulo}
                        </span>
                      </td>

                      <td className="p-3 font-medium text-slate-800 max-w-md">
                        <p className="line-clamp-2 leading-relaxed">{log.acao}</p>
                      </td>

                      <td className="p-3 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                        {log.ip}
                      </td>

                      <td className="p-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                          log.estado === 'Sucesso' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : log.estado === 'Alerta'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {log.estado}
                        </span>
                      </td>

                      <td className="p-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedLogDetail(log)}
                          className="p-1.5 bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 rounded-lg transition-colors cursor-pointer"
                          title="Ver Informações Completas da Operação"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Modal de Detalhe do Log */}
          {selectedLogDetail && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-blue-400" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-white">
                      Registo Detalhado de Auditoria
                    </h3>
                  </div>
                  <button 
                    onClick={() => setSelectedLogDetail(null)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-3 text-xs text-slate-700">
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Utilizador</span>
                      <p className="font-bold text-slate-900">{selectedLogDetail.utilizador}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Perfil</span>
                      <p className="font-semibold text-slate-800">{selectedLogDetail.perfil}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Data e Hora</span>
                      <p className="font-mono text-slate-800">{selectedLogDetail.data} às {selectedLogDetail.hora}</p>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Endereço IP</span>
                      <p className="font-mono text-slate-800">{selectedLogDetail.ip}</p>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Ação Executada</span>
                    <p className="font-bold text-slate-900 mt-0.5 leading-relaxed">{selectedLogDetail.acao}</p>
                  </div>

                  {selectedLogDetail.detalhe && (
                    <div className="p-3 bg-blue-50/80 rounded-xl border border-blue-100">
                      <span className="text-[10px] font-bold text-blue-900 uppercase">Metadados e Impacto</span>
                      <p className="text-slate-700 mt-1 leading-relaxed">{selectedLogDetail.detalhe}</p>
                    </div>
                  )}
                </div>

                <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
                  <button
                    onClick={() => setSelectedLogDetail(null)}
                    className="px-4 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: OCORRÊNCIAS DOS CONSELHOS MUNICIPAIS (AUSCULTAÇÃO COMUNITÁRIA) */}
      {/* ========================================================================= */}
      {activeTab === 'ocorrencias_conselhos' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          
          {/* BANNER DE IDENTIFICAÇÃO DOS CONSELHOS */}
          <div className="bg-linear-to-r from-blue-900 to-indigo-900 text-white p-5 rounded-2xl shadow-sm space-y-2 border border-blue-800">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-amber-300" />
              <h3 className="text-sm font-black uppercase tracking-wide text-white">
                Conselho Municipal de Auscultação da Comunidade (CMAC) & Conselhos Distritais
              </h3>
            </div>
            <p className="text-xs text-blue-100 leading-relaxed max-w-4xl">
              Canal de governação participativa que centraliza as deliberações, reivindicações e problemas apresentados 
              pelas Comissões de Moradores, Autoridades Tradicionais (Sobas) e Conselhos dos 3 Distritos Urbanos 
              (Cacuaco Sede, Kikolo e Mulenvos).
            </p>
          </div>

          {/* CARDS DE ESTATÍSTICAS DOS CONSELHOS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Total de Casos no CMAC</span>
              <p className="text-2xl font-black text-slate-900 mt-1">{totalOcorrencias}</p>
              <span className="text-[10px] text-blue-600 font-semibold">Plenário & Distritos</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Casos Urgentes</span>
              <p className="text-2xl font-black text-rose-600 mt-1">{urgentesCount}</p>
              <span className="text-[10px] text-rose-700 font-semibold">Prioridade Imediata</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Em Intervenção / Tutela</span>
              <p className="text-2xl font-black text-amber-600 mt-1">{emIntervencaoCount}</p>
              <span className="text-[10px] text-amber-700 font-semibold">Brigadas Técnicas Ativas</span>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Resolvidas com Sucesso</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">{resolvidasCount}</p>
              <span className="text-[10px] text-emerald-700 font-semibold">Soluções Concluídas</span>
            </div>
          </div>

          {/* FILTROS E PESQUISA DAS OCORRÊNCIAS DOS CONSELHOS */}
          <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchOcorrencia}
                  onChange={(e) => setSearchOcorrencia(e.target.value)}
                  placeholder="Pesquisar ocorrência dos conselhos por código, assunto, bairro ou conselho..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto flex-wrap sm:flex-nowrap">
                <select
                  value={filterDistrito}
                  onChange={(e) => setFilterDistrito(e.target.value)}
                  className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="todos">Todos os Distritos</option>
                  <option value="Cacuaco Sede">Cacuaco Sede</option>
                  <option value="Kikolo">Kikolo</option>
                  <option value="Mulenvos">Mulenvos</option>
                </select>

                <select
                  value={filterPrioridade}
                  onChange={(e) => setFilterPrioridade(e.target.value)}
                  className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="todos">Todas Prioridades</option>
                  <option value="Urgente">Urgente</option>
                  <option value="Alta">Alta</option>
                  <option value="Média">Média</option>
                  <option value="Baixa">Baixa</option>
                </select>

                <select
                  value={filterEstado}
                  onChange={(e) => setFilterEstado(e.target.value)}
                  className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-none"
                >
                  <option value="todos">Todos os Estados</option>
                  <option value="Auscultado_Conselho">Auscultado no Conselho</option>
                  <option value="Deliberado">Deliberado</option>
                  <option value="Encaminhado_Tutela">Encaminhado à Tutela</option>
                  <option value="Em_Intervencao">Em Intervenção</option>
                  <option value="Resolvido">Resolvido</option>
                </select>
              </div>
            </div>
          </div>

          {/* LISTA EXPANSÍVEL DE OCORRÊNCIAS DOS CONSELHOS */}
          <div className="space-y-3">
            {filteredOcorrencias.map((ocorrencia) => (
              <div 
                key={ocorrencia.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 hover:border-blue-300 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                        {ocorrencia.codigo}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {ocorrencia.conselhoOrigem}
                      </span>
                      <span className="text-[10px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100">
                        {ocorrencia.distrito}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                        ocorrencia.prioridade === 'Urgente'
                          ? 'bg-rose-100 text-rose-800'
                          : ocorrencia.prioridade === 'Alta'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        Prioridade {ocorrencia.prioridade}
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-black text-slate-900 leading-snug">
                      {ocorrencia.assunto}
                    </h4>

                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{ocorrencia.bairro} ({ocorrencia.distrito})</span>
                      <span className="text-slate-300">•</span>
                      <span className="font-semibold text-slate-700">Impacto: {ocorrencia.impactoEstimado}</span>
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-end justify-between sm:justify-start gap-2 shrink-0">
                    <span className={`px-3 py-1 rounded-xl text-xs font-black uppercase ${
                      ocorrencia.estado === 'Resolvido'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ocorrencia.estado === 'Em_Intervencao'
                        ? 'bg-amber-100 text-amber-900'
                        : ocorrencia.estado === 'Encaminhado_Tutela'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {ocorrencia.estado.replace('_', ' ')}
                    </span>

                    <span className="text-[10px] text-slate-400 font-mono">
                      Registo: {ocorrencia.data} às {ocorrencia.hora}
                    </span>
                  </div>
                </div>

                {/* DESCRIÇÃO E DELIBERAÇÃO DO CONSELHO */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 space-y-1">
                    <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                      <FileText className="w-3 h-3 text-slate-400" /> Descrição do Problema no Bairro
                    </span>
                    <p className="text-slate-700 leading-relaxed">{ocorrencia.descricao}</p>
                  </div>

                  <div className="bg-indigo-50/60 p-3 rounded-xl border border-indigo-100 space-y-1">
                    <span className="text-[10px] font-bold text-indigo-900 uppercase flex items-center gap-1">
                      <Award className="w-3 h-3 text-indigo-500" /> Deliberação do Conselho & Acta
                    </span>
                    <p className="text-slate-800 leading-relaxed font-medium">{ocorrencia.deliberacaoConselho}</p>
                    {ocorrencia.actaReuniaoNumero && (
                      <p className="text-[10px] text-indigo-700 font-mono mt-1">
                        Registo: {ocorrencia.actaReuniaoNumero}
                      </p>
                    )}
                  </div>
                </div>

                {/* TUTELA RESPONSÁVEL E DESPACHO DO ADMINISTRADOR */}
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase text-amber-900">
                        Direção Municipal Tutelar:
                      </span>
                      <span className="font-bold text-slate-900">
                        {ocorrencia.direcaoTutelar} ({ocorrencia.direcaoSigla})
                      </span>
                    </div>
                    {ocorrencia.despachoAdministrador ? (
                      <p className="text-slate-800 italic">
                        <strong>Despacho do Administrador:</strong> "{ocorrencia.despachoAdministrador}"
                      </p>
                    ) : (
                      <p className="text-amber-800 italic font-semibold">
                        Aguardando despacho executivo do Administrador Municipal.
                      </p>
                    )}
                    <p className="text-[10px] text-slate-500">
                      Responsável pelo Acompanhamento: <strong>{ocorrencia.responsavelAcompanhamento}</strong>
                    </p>
                  </div>

                  {/* Ação: Administrador Geral pode emitir ou atualizar despacho */}
                  <div className="shrink-0">
                    <button
                      onClick={() => {
                        setSelectedOcorrencia(ocorrencia);
                        setDespachoTexto(ocorrencia.despachoAdministrador || '');
                        setNovoEstado(ocorrencia.estado);
                      }}
                      className="px-3.5 py-2 bg-[#1054A3] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isAdminGeral ? 'Emitir / Atualizar Despacho' : 'Consultar Ficha do Despacho'}</span>
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>

          {/* MODAL DE EMISSÃO DE DESPACHO PELO ADMINISTRADOR */}
          {selectedOcorrencia && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold text-blue-400 bg-blue-900/50 px-2 py-0.5 rounded">
                        {selectedOcorrencia.codigo}
                      </span>
                      <span className="text-xs font-bold text-slate-300">
                        {selectedOcorrencia.distrito}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-white">
                      Despacho Executivo do Administrador Municipal
                    </h3>
                  </div>
                  <button 
                    onClick={() => setSelectedOcorrencia(null)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveDespacho} className="p-5 space-y-4 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                      Assunto da Ocorrência Comunitária
                    </label>
                    <p className="font-bold text-slate-900 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      {selectedOcorrencia.assunto}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                        Direção Municipal Tutelar
                      </label>
                      <input
                        type="text"
                        disabled
                        value={`${selectedOcorrencia.direcaoTutelar} (${selectedOcorrencia.direcaoSigla})`}
                        className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2 font-semibold text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                        Novo Estado do Processo
                      </label>
                      <select
                        disabled={isReadOnly}
                        value={novoEstado}
                        onChange={(e) => setNovoEstado(e.target.value as EstadoOcorrencia)}
                        className="w-full bg-white border border-slate-300 rounded-xl p-2 font-bold text-slate-800 focus:border-blue-600 focus:outline-none"
                      >
                        <option value="Auscultado_Conselho">Auscultado no Conselho</option>
                        <option value="Deliberado">Deliberado em Plenário</option>
                        <option value="Encaminhado_Tutela">Encaminhado à Tutela</option>
                        <option value="Em_Intervencao">Em Intervenção no Terreno</option>
                        <option value="Resolvido">Resolvido e Concluído</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">
                      Texto do Despacho do Administrador Municipal *
                    </label>
                    <textarea
                      disabled={isReadOnly}
                      rows={4}
                      value={despachoTexto}
                      onChange={(e) => setDespachoTexto(e.target.value)}
                      placeholder="Ex: Despacho nº 425/GADM/2026: Autorizada a deslocação imediata da brigada técnica da DMEA com prioridade..."
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:bg-white"
                      required
                    />
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">
                      O despacho será notificado à Direção Tutelar e arquivado na acta.
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedOcorrencia(null)}
                        className="px-3.5 py-2 bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        Cancelar
                      </button>
                      {!isReadOnly && (
                        <button
                          type="submit"
                          className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-sm"
                        >
                          Salvar Despacho Oficial
                        </button>
                      )}
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: DOSSIER DE TRANSIÇÃO E SUCESSÃO ADMINISTRATIVA */}
      {/* ========================================================================= */}
      {activeTab === 'dossier_transicao' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          
          {/* BANNER DO DOSSIER DE TRANSIÇÃO */}
          <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-sm border border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="px-2.5 py-0.5 bg-amber-400 text-slate-950 font-black text-[10px] uppercase rounded-md">
                  Instrumento de Sucessão & Continuidade
                </span>
                <h3 className="text-base sm:text-lg font-black text-white">
                  Dossier Oficial de Transição e Transmissão de Pastas
                </h3>
                <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                  Compilação executiva e institucional preparada para que, em caso de transição de liderança 
                  ou sucessão governamental, o novo Administrador Municipal disponha de imediato de todo 
                  o inventário, panorama territorial, estado das 10 Direcções Municipais e prioridades críticas dos primeiros 90 dias.
                </p>
              </div>

              <button
                onClick={() => setShowPrintModal(true)}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 shadow-sm"
              >
                <Printer className="w-4 h-4" />
                <span>Imprimir / Exportar Dossier de Posse</span>
              </button>
            </div>
          </div>

          {/* QUADRO GERAL DO MUNICÍPIO */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">
                  1. Panorama Territorial & Demográfico do Município
                </h4>
                <p className="text-xs text-slate-500">Dados consolidados para o mandato e planeamento estratégico</p>
              </div>
              <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                Atualização: {dossierData.dataAtualizacao}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase">População Estimada</span>
                <p className="text-base font-black text-slate-900 mt-0.5">{dossierData.populacaoEstimada}</p>
                <span className="text-[10px] text-slate-500">Habitantes</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Área Territorial</span>
                <p className="text-base font-black text-slate-900 mt-0.5">{dossierData.extensaoTerritorial}</p>
                <span className="text-[10px] text-slate-500">Extensão total</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Densidade Demográfica</span>
                <p className="text-base font-black text-slate-900 mt-0.5">{dossierData.densidadePopulacional}</p>
                <span className="text-[10px] text-slate-500">Concentração urbana</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Divisão Administrativa</span>
                <p className="text-base font-black text-slate-900 mt-0.5">3 Distritos Urbanos</p>
                <span className="text-[10px] text-slate-500">Cacuaco Sede, Kikolo, Mulenvos</span>
              </div>
            </div>

            {/* TABELA DE DISTRITOS E COMUNA */}
            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left text-xs min-w-[550px]">
                <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase">
                  <tr>
                    <th className="p-2.5">Distrito / Comuna</th>
                    <th className="p-2.5">Tipologia</th>
                    <th className="p-2.5">Sede Administrativa</th>
                    <th className="p-2.5">População Aprox.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {dossierData.distritosComunas.map((dist, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900">{dist.nome}</td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          dist.tipo === 'Comuna' ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-800'
                        }`}>
                          {dist.tipo}
                        </span>
                      </td>
                      <td className="p-2.5">{dist.sede}</td>
                      <td className="p-2.5 font-bold text-slate-800">{dist.populacaoAprox} hab.</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* INVENTÁRIO CONSOLIDADO DAS REDES PÚBLICAS */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h4 className="font-bold text-slate-900 text-sm">
                2. Inventário Consolidado de Equipamentos & Infraestruturas Públicas
              </h4>
              <p className="text-xs text-slate-500">Balanço das redes municipais em operação no município</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-blue-900 uppercase">Rede Escolar</span>
                <p className="text-xl font-black text-blue-900">{dossierData.indicadoresChave.totalEscolas} Escolas</p>
                <p className="text-[10px] text-slate-600">{dossierData.indicadoresChave.totalAlunos}</p>
                <p className="text-[10px] text-slate-500">{dossierData.indicadoresChave.totalProfessores}</p>
              </div>

              <div className="p-3 bg-emerald-50/70 border border-emerald-100 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-emerald-900 uppercase">Rede Sanitária</span>
                <p className="text-xl font-black text-emerald-900">{dossierData.indicadoresChave.totalUnidadesSaude} Unidades</p>
                <p className="text-[10px] text-slate-600">{dossierData.indicadoresChave.atendimentosSaudeMes}</p>
                <p className="text-[10px] text-slate-500">Hospitais, centros e postos</p>
              </div>

              <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-purple-900 uppercase">Conselhos & Auscultação</span>
                <p className="text-xl font-black text-purple-900">{dossierData.indicadoresChave.ocorrenciasConselhosTotal} Ocorrências</p>
                <p className="text-[10px] text-emerald-700 font-bold">{dossierData.indicadoresChave.ocorrenciasResolvidas} Resolvidas</p>
                <p className="text-[10px] text-slate-500">Plenário CMAC ativo</p>
              </div>

              <div className="p-3 bg-amber-50/70 border border-amber-100 rounded-xl space-y-1">
                <span className="text-[10px] font-bold text-amber-900 uppercase">Pendências de Despacho</span>
                <p className="text-xl font-black text-amber-900">{dossierData.indicadoresChave.processosPendentesDespacho} Processos</p>
                <p className="text-[10px] text-amber-800 font-semibold">Prioridade imediata</p>
                <p className="text-[10px] text-slate-500">Aguardando assinatura</p>
              </div>
            </div>
          </div>

          {/* OBRAS E PROJETOS EM CURSO */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h4 className="font-bold text-slate-900 text-sm">
                3. Principais Obras e Projetos Públicos em Execução
              </h4>
              <p className="text-xs text-slate-500">Estado de execução física, orçamentos e prazos contratuais</p>
            </div>

            <div className="overflow-x-auto border border-slate-100 rounded-xl">
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase">

                  <tr>
                    <th className="p-2.5">Designação da Obra / Projeto</th>
                    <th className="p-2.5">Direção</th>
                    <th className="p-2.5">Orçamento</th>
                    <th className="p-2.5">Execução Física</th>
                    <th className="p-2.5">Previsão</th>
                    <th className="p-2.5">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {dossierData.obrasEProjetosEmCurso.map((obra, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-slate-900">{obra.nome}</td>
                      <td className="p-2.5 font-semibold text-blue-700">{obra.direcao}</td>
                      <td className="p-2.5 font-mono text-slate-800">{obra.orcamento}</td>
                      <td className="p-2.5 font-black text-emerald-700">{obra.execucaoFisica}</td>
                      <td className="p-2.5 text-slate-600">{obra.previsaoConclusao}</td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded text-[10px] font-bold">
                          {obra.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* PRIORIDADES DOS PRIMEIROS 30 / 60 DIAS DE POSSE */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="border-b border-amber-200 pb-2">
              <h4 className="font-bold text-amber-950 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-700" />
                <span>4. Agenda Prioritária para os Primeiros 30 Dias de Mandato (Tomada de Posse)</span>
              </h4>
              <p className="text-xs text-amber-800">
                Compromissos inadiáveis para o novo Administrador Municipal manter a máquina pública em pleno funcionamento
              </p>
            </div>

            <ul className="space-y-2 text-xs text-amber-950">
              {dossierData.prioridadesImediatas30Dias.map((prio, idx) => (
                <li key={idx} className="flex items-start gap-2 bg-white/80 p-2.5 rounded-xl border border-amber-100">
                  <span className="w-5 h-5 rounded-full bg-amber-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed font-medium">{prio}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* MODAL / VISÃO DE IMPRESSÃO FORMAL DO DOSSIER DE POSSE */}
          {showPrintModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col">
                <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-amber-400" />
                    <h3 className="text-sm font-black uppercase tracking-wider text-white">
                      Documento Oficial de Transmissão de Pastas
                    </h3>
                  </div>
                  <button 
                    onClick={() => setShowPrintModal(false)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* CONTEÚDO PRONTO PARA IMPRESSÃO FORMAL */}
                <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-slate-800 text-xs">
                  <div className="text-center border-b border-slate-300 pb-4 space-y-1">
                    <p className="font-bold uppercase tracking-widest text-[11px] text-slate-600">REPÚBLICA DE ANGOLA</p>
                    <p className="font-bold uppercase tracking-wider text-[11px] text-slate-600">GOVERNO PROVINCIAL DE LUANDA</p>
                    <h2 className="text-base sm:text-lg font-black text-slate-950 uppercase">ADMINISTRAÇÃO MUNICIPAL DE CACUACO</h2>
                    <p className="text-xs font-bold text-blue-900">DOSSIER INSTITUCIONAL DE TRANSMISSÃO DE PASTAS & SUCESSÃO ADMINISTRATIVA</p>
                  </div>

                  <div className="space-y-2">
                    <p className="leading-relaxed text-slate-700">
                      O presente dossier consolida os dados operacionais, demográficos e patrimoniais da Administração Municipal de Cacuaco, 
                      para efeitos de transmissão de pastas e posse do Administrador Municipal titular, garantindo a continuidade ininterrupta 
                      dos serviços públicos, projetos em execução e compromissos com as comunidades.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border border-slate-200 p-4 rounded-xl">
                    <div>
                      <p><strong>Município:</strong> Cacuaco</p>
                      <p><strong>Província:</strong> Luanda</p>
                      <p><strong>População Estimada:</strong> 1.350.000 habitantes</p>
                    </div>
                    <div>
                      <p><strong>Divisão:</strong> 6 Distritos Urbanos + 1 Comuna</p>
                      <p><strong>Rede Escolar:</strong> 154 Escolas (182.400 alunos)</p>
                      <p><strong>Rede Sanitária:</strong> 42 Unidades de Saúde</p>
                    </div>
                  </div>

                  <div>
                    <h5 className="font-bold uppercase text-slate-900 mb-2">Quadro das 10 Direcções Municipais:</h5>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      {dossierData.direcoesMunicipais.map((d, i) => (
                        <div key={i} className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                          <strong>{d.sigla}</strong> - {d.nome} ({d.projetosAtivos} projetos ativos)
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* TERMO DE ASSINATURA FORMAL */}
                  <div className="pt-8 border-t border-slate-300 grid grid-cols-2 gap-8 text-center text-[11px]">
                    <div className="space-y-6">
                      <p className="font-semibold text-slate-600">O Administrador Cessante</p>
                      <div className="border-b border-slate-400 w-3/4 mx-auto"></div>
                      <p className="font-bold text-slate-900">Dr. Custódio Martins</p>
                    </div>

                    <div className="space-y-6">
                      <p className="font-semibold text-slate-600">O Administrador Sucessor (Tomada de Posse)</p>
                      <div className="border-b border-slate-400 w-3/4 mx-auto"></div>
                      <p className="font-bold text-slate-900">[Nome do Administrador Sucessor]</p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                  <span className="text-[10px] text-slate-500">
                    Cópia oficial arquivada na Secretaria Geral e no Gabinete do Governo Provincial de Luanda.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowPrintModal(false)}
                      className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Fechar
                    </button>
                    <button
                      onClick={() => {
                        window.print();
                        onShowFeedback('Dossier enviado para impressão oficial.');
                      }}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Imprimir Termo Oficial</span>
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
};
