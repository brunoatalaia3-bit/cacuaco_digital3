import React, { useState, useEffect, useCallback } from 'react';
import { 
  Database, RefreshCw, CheckCircle2, AlertTriangle, 
  Trash2, Copy, Check, Eye, X, ShieldAlert,
  Server, HardDrive, Search, ExternalLink, ArrowRightLeft,
  FileText, Clock, Layers
} from 'lucide-react';
import { collection, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { getStoredProtocols, saveStoredProtocols, CitizenProtocol } from '../../data/municipalStore';

interface FirestoreDocItem {
  id: string;
  protocoloNum: string;
  cidadaoNome: string;
  cidadaoTelefone?: string;
  cidadaoEmail?: string;
  assunto: string;
  categoria: string;
  tipoPedido?: string;
  status: string;
  dataSubmissao: string;
  distrito?: string;
  bairro?: string;
  rawData: any;
}

interface AdminProtocolosDiagnosticoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowFeedback?: (msg: string) => void;
}

export const AdminProtocolosDiagnosticoModal: React.FC<AdminProtocolosDiagnosticoModalProps> = ({
  isOpen,
  onClose,
  onShowFeedback
}) => {
  const [loading, setLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  // Dados do Firestore
  const [firestoreDocs, setFirestoreDocs] = useState<FirestoreDocItem[]>([]);
  const [comunicadosCount, setComunicadosCount] = useState<number>(0);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  // Dados da Interface / Cache Local
  const [localProtocols, setLocalProtocols] = useState<CitizenProtocol[]>([]);

  // Filtro e modal de inspeção
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedRawDoc, setSelectedRawDoc] = useState<FirestoreDocItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isWipingAll, setIsWipingAll] = useState(false);
  const [confirmWipeModal, setConfirmWipeModal] = useState(false);

  // Executa a leitura direta do Firestore e do Cache Local
  const fetchDiagnostics = useCallback(async () => {
    setLoading(true);
    setFirestoreError(null);
    const start = performance.now();

    try {
      // 1. Consulta direta e pura à coleção 'protocolos' do Cloud Firestore
      const protSnap = await getDocs(collection(db, 'protocolos'));
      const duration = Math.round(performance.now() - start);
      setLatencyMs(duration);

      const items: FirestoreDocItem[] = protSnap.docs.map(d => {
        const data = d.data();
        let dataStr = 'N/D';
        if (data.dataSubmissao) {
          dataStr = String(data.dataSubmissao);
        } else if (data.createdAt?.toDate) {
          dataStr = data.createdAt.toDate().toLocaleString('pt-PT');
        } else if (data.createdAt?.seconds) {
          dataStr = new Date(data.createdAt.seconds * 1000).toLocaleString('pt-PT');
        }

        return {
          id: d.id,
          protocoloNum: data.protocolo || data.numeroProtocolo || data.numero_protocolo || d.id,
          cidadaoNome: data.cidadaoNome || data.cidadao_nome || data.nome || 'Não especificado',
          cidadaoTelefone: data.cidadaoTelefone || data.cidadao_telefone,
          cidadaoEmail: data.cidadaoEmail || data.cidadao_email,
          assunto: data.assunto || data.titulo || 'Sem assunto',
          categoria: data.categoria || data.area_setorial || 'Geral',
          tipoPedido: data.tipoPedido || data.tipo_pedido,
          status: data.status || 'Recebido',
          dataSubmissao: dataStr,
          distrito: data.distrito,
          bairro: data.bairro,
          rawData: data
        };
      });

      // Ordenar os mais recentes primeiro
      setFirestoreDocs(items);

      // 2. Consulta adicional à coleção 'comunicados_institucionais'
      try {
        const comSnap = await getDocs(collection(db, 'comunicados_institucionais'));
        setComunicadosCount(comSnap.size);
      } catch {
        setComunicadosCount(0);
      }

      // 3. Leitura do estado da Interface / Cache Local
      const stored = getStoredProtocols();
      setLocalProtocols(stored);

      setLastChecked(new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err: any) {
      console.error('Erro no diagnóstico Firestore:', err);
      setFirestoreError(err.message || 'Falha ao conectar com o Cloud Firestore.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchDiagnostics();
    }
  }, [isOpen, fetchDiagnostics]);

  if (!isOpen) return null;

  // Estatísticas comparativas
  const firestoreCount = firestoreDocs.length;
  const localCount = localProtocols.length;
  const localActiveCount = localProtocols.filter(p => p.status === 'Recebido' || p.status === 'Encaminhado' || p.status === 'Em análise').length;
  const isSynchronized = firestoreCount === localCount;

  // Filtragem da lista
  const filteredDocs = firestoreDocs.filter(d => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      d.id.toLowerCase().includes(q) ||
      d.protocoloNum.toLowerCase().includes(q) ||
      d.cidadaoNome.toLowerCase().includes(q) ||
      d.assunto.toLowerCase().includes(q) ||
      d.status.toLowerCase().includes(q)
    );
  });

  // Copiar ID para área de transferência
  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    if (onShowFeedback) onShowFeedback(`ID "${id}" copiado para a área de transferência.`);
  };

  // Copiar relatório completo
  const handleCopyReport = () => {
    const report = {
      dataVerificacao: new Date().toISOString(),
      latenciaMs: latencyMs,
      bancoDeDadosFirestore: {
        totalProtocolos: firestoreCount,
        totalComunicadosSMS: comunicadosCount,
        idsProtocolos: firestoreDocs.map(d => ({
          idDocFirestore: d.id,
          numeroProtocolo: d.protocoloNum,
          cidadao: d.cidadaoNome,
          status: d.status,
          data: d.dataSubmissao
        }))
      },
      interfaceLocalCache: {
        totalProtocolos: localCount,
        totalAtivos: localActiveCount
      },
      consistencia: isSynchronized ? '100% Consistente' : 'Divergência detetada'
    };

    navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    if (onShowFeedback) onShowFeedback('Relatório completo de diagnóstico copiado!');
  };

  // Forçar alinhamento do cache local com o banco de dados real
  const handleAlignLocalWithFirestore = () => {
    const converted: CitizenProtocol[] = firestoreDocs.map(d => ({
      id: d.id,
      protocolo: d.protocoloNum,
      cidadaoNome: d.cidadaoNome,
      cidadaoEmail: d.cidadaoEmail || '',
      cidadaoTelefone: d.cidadaoTelefone || '',
      bi: d.rawData.bi || '',
      distrito: d.distrito || 'Sede',
      bairro: d.bairro || 'Vila Sede',
      tipoPedido: (d.tipoPedido || 'Pedido de Informação') as any,
      categoria: d.categoria as any,
      prioridade: d.rawData.prioridade || 'Média',
      assunto: d.assunto,
      mensagem: d.rawData.mensagem || d.rawData.descricao || '',
      setorResponsavel: d.rawData.setorResponsavel || 'Atendimento Geral',
      status: d.status as any,
      dataSubmissao: d.dataSubmissao,
      respostaOficial: d.rawData.respostaOficial,
      historicoTramitacao: Array.isArray(d.rawData.historicoTramitacao) ? d.rawData.historicoTramitacao : []
    }));

    saveStoredProtocols(converted);
    setLocalProtocols(converted);
    window.dispatchEvent(new Event('municipal_protocolos_changed'));
    window.dispatchEvent(new Event('municipal_protocols_changed'));
    window.dispatchEvent(new Event('municipal_statistics_changed'));

    if (onShowFeedback) {
      onShowFeedback(`Cache local sincronizado com os ${firestoreCount} protocolos do Firestore.`);
    }
  };

  // Eliminar um documento isolado do Firestore
  const handleDeleteSingleDoc = async (id: string, protocoloNum: string) => {
    if (!window.confirm(`Tem a certeza que deseja eliminar o protocolo ID "${id}" (${protocoloNum}) diretamente do Cloud Firestore?`)) {
      return;
    }

    setDeletingId(id);
    try {
      await deleteDoc(doc(db, 'protocolos', id));
      
      // Remover do cache local se existir
      const remainingLocal = localProtocols.filter(p => p.id !== id && p.protocolo !== id && p.protocolo !== protocoloNum);
      saveStoredProtocols(remainingLocal);
      setLocalProtocols(remainingLocal);
      window.dispatchEvent(new Event('municipal_protocolos_changed'));
      window.dispatchEvent(new Event('municipal_protocols_changed'));

      if (onShowFeedback) onShowFeedback(`Documento ${protocoloNum} eliminado do Firestore.`);
      await fetchDiagnostics();
    } catch (err: any) {
      alert(`Erro ao eliminar documento: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  // Esvaziar / Purgar todos os protocolos
  const handleWipeAll = async () => {
    setIsWipingAll(true);
    setConfirmWipeModal(false);

    try {
      const snap = await getDocs(collection(db, 'protocolos'));
      for (const d of snap.docs) {
        await deleteDoc(doc(db, 'protocolos', d.id));
      }

      // Limpar cache local
      saveStoredProtocols([]);
      setLocalProtocols([]);
      localStorage.setItem('cacuaco_protocols_prod_v1', JSON.stringify([]));
      window.dispatchEvent(new Event('municipal_protocolos_changed'));
      window.dispatchEvent(new Event('municipal_protocols_changed'));
      window.dispatchEvent(new Event('municipal_statistics_changed'));

      if (onShowFeedback) onShowFeedback('Todos os protocolos foram eliminados do Cloud Firestore.');
      await fetchDiagnostics();
    } catch (err: any) {
      alert(`Erro na purga do banco: ${err.message}`);
    } finally {
      setIsWipingAll(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        
        {/* CABEÇALHO */}
        <div className="px-6 py-4.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  Diagnóstico de Protocolos & Conferência Firestore
                </h3>
                <span className="text-[10px] uppercase tracking-wider font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  Ao Vivo
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Comparação explícita entre a base de dados Google Cloud Firestore e a interface do utilizador.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchDiagnostics}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              title="Consultar novamente o Firestore"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar Agora</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* CORPO DO DIAGNÓSTICO */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* BANNER DE ERRO SE HOUVER */}
          {firestoreError && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div className="text-xs text-red-800 space-y-1">
                <p className="font-bold">Erro ao contactar o Cloud Firestore</p>
                <p>{firestoreError}</p>
              </div>
            </div>
          )}

          {/* PAINEL DE COMPARAÇÃO / CARDS DE MÉTRICAS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* CARD 1: BANCO DE DADOS FIRESTORE */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5 text-blue-600" />
                  Cloud Firestore (Remoto)
                </span>
                {latencyMs !== null && (
                  <span className="font-mono text-[10px] text-slate-400">
                    {latencyMs}ms
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900 font-mono">
                  {loading ? '...' : firestoreCount}
                </span>
                <span className="text-xs text-slate-600 font-medium">
                  protocolos registados no banco
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500">
                <span>Coleção: <code className="font-mono text-slate-700 bg-slate-200/60 px-1 rounded">protocolos</code></span>
                <span>SMS: <strong>{comunicadosCount}</strong></span>
              </div>
            </div>

            {/* CARD 2: INTERFACE & CACHE LOCAL */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
                  Interface & Cache do Navegador
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  LocalStorage
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900 font-mono">
                  {localCount}
                </span>
                <span className="text-xs text-slate-600 font-medium">
                  protocolos em memória
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-500">
                <span>Ativos no painel: <strong>{localActiveCount}</strong></span>
                <span>Concluídos: <strong>{localCount - localActiveCount}</strong></span>
              </div>
            </div>

            {/* CARD 3: STATUS DE CONSISTÊNCIA */}
            <div className={`p-4 rounded-xl border space-y-2 ${
              isSynchronized 
                ? 'border-emerald-200 bg-emerald-50/50' 
                : 'border-amber-200 bg-amber-50/50'
            }`}>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <ArrowRightLeft className={`w-3.5 h-3.5 ${isSynchronized ? 'text-emerald-600' : 'text-amber-600'}`} />
                  Consistência dos Dados
                </span>
                {lastChecked && (
                  <span className="font-mono text-[10px] text-slate-500">
                    {lastChecked}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {isSynchronized ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-emerald-900 leading-tight">
                        100% Sincronizado
                      </p>
                      <p className="text-[11px] text-emerald-700">
                        {firestoreCount === 0 
                          ? 'Banco de dados e interface totalmente limpos (0 protocolos).' 
                          : 'A interface exibe a contagem exata do Firestore.'}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-amber-900 leading-tight">
                        Divergência Detetada
                      </p>
                      <p className="text-[11px] text-amber-700">
                        Firestore possui {firestoreCount} vs Interface possui {localCount}.
                      </p>
                    </div>
                  </>
                )}
              </div>
              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between">
                {!isSynchronized ? (
                  <button
                    onClick={handleAlignLocalWithFirestore}
                    className="text-[11px] font-bold text-[#1054A3] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    Re-alinhar cache com Firestore
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-500">
                    Sem divergências entre o banco e a tela.
                  </span>
                )}
                <button
                  onClick={handleCopyReport}
                  className="text-[11px] font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  title="Copiar relatório em JSON"
                >
                  <Copy className="w-3 h-3" />
                  Copiar Relatório
                </button>
              </div>
            </div>

          </div>

          {/* BARRA DE AÇÕES DA TABELA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Pesquisar por ID do documento, protocolo, cidadão ou assunto..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full pl-8.5 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1054A3] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              {firestoreCount > 0 && (
                <button
                  onClick={() => setConfirmWipeModal(true)}
                  disabled={isWipingAll}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Purgar Todos ({firestoreCount})</span>
                </button>
              )}
            </div>
          </div>

          {/* LISTA EXPLÍCITA DE TODOS OS IDS DE PROTOCOLOS NO FIRESTORE */}
          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-600" />
                <span className="text-xs font-bold text-slate-800">
                  Lista Explícita de Documentos no Firestore ({filteredDocs.length} de {firestoreCount})
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                coleção: protocolos
              </span>
            </div>

            {loading ? (
              <div className="p-12 text-center space-y-3">
                <RefreshCw className="w-6 h-6 text-[#1054A3] animate-spin mx-auto" />
                <p className="text-xs text-slate-500 font-medium">
                  A consultar documentos em tempo real no Cloud Firestore...
                </p>
              </div>
            ) : firestoreCount === 0 ? (
              <div className="p-12 text-center space-y-3 bg-emerald-50/20">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h4 className="text-sm font-bold text-slate-900">
                    Nenhum protocolo ativo no Cloud Firestore (0 registos)
                  </h4>
                  <p className="text-xs text-slate-500">
                    A coleção está completamente limpa. Qualquer submissão realizada no portal público ou balcão passará a figurar aqui imediatamente com seu ID único para conferência.
                  </p>
                </div>
              </div>
            ) : filteredDocs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Nenhum protocolo corresponde ao filtro "{searchFilter}".
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-2.5 px-3 w-10 text-center">#</th>
                      <th className="py-2.5 px-3">ID do Documento (Firestore)</th>
                      <th className="py-2.5 px-3">Protocolo Oficial</th>
                      <th className="py-2.5 px-3">Munícipe</th>
                      <th className="py-2.5 px-3">Assunto / Categoria</th>
                      <th className="py-2.5 px-3">Estado</th>
                      <th className="py-2.5 px-3">Data Registo</th>
                      <th className="py-2.5 px-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDocs.map((item, idx) => {
                      const isStatusConcluido = item.status === 'Concluído';
                      const isStatusEncaminhado = item.status === 'Encaminhado';

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-2.5 px-3 text-center text-slate-400 font-mono text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-slate-900">
                            <div className="flex items-center gap-1.5">
                              <span>{item.id}</span>
                              <button
                                onClick={() => handleCopyId(item.id)}
                                className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5 rounded"
                                title="Copiar ID do Documento"
                              >
                                {copiedId === item.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-blue-700 font-bold">
                            {item.protocoloNum}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            <div className="font-medium truncate max-w-[160px]">{item.cidadaoNome}</div>
                            {item.cidadaoTelefone && (
                              <div className="text-[10px] text-slate-400 font-mono">{item.cidadaoTelefone}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            <div className="truncate max-w-[200px] font-medium" title={item.assunto}>
                              {item.assunto}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate max-w-[200px]">
                              {item.categoria} {item.tipoPedido ? `• ${item.tipoPedido}` : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isStatusConcluido
                                ? 'bg-emerald-100 text-emerald-800'
                                : isStatusEncaminhado
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-500 text-[11px] font-mono whitespace-nowrap">
                            {item.dataSubmissao}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => setSelectedRawDoc(item)}
                                className="p-1 text-slate-500 hover:text-[#1054A3] hover:bg-blue-50 rounded transition-colors cursor-pointer"
                                title="Inspecionar Payload JSON do Firestore"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteSingleDoc(item.id, item.protocoloNum)}
                                disabled={deletingId === item.id}
                                className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors cursor-pointer disabled:opacity-50"
                                title="Eliminar este documento do Firestore"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

        {/* RODAPÉ DO MODAL */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Instância Firestore: <strong>ai-studio-remixcacuacodigi</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchDiagnostics}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer transition-colors"
            >
              Re-executar Teste
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>

      </div>

      {/* SUB-MODAL: INSPEÇÃO JSON DO DOCUMENTO */}
      {selectedRawDoc && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                <h4 className="text-sm font-bold font-mono">
                  Payload Firestore: {selectedRawDoc.id}
                </h4>
              </div>
              <button
                onClick={() => setSelectedRawDoc(null)}
                className="text-slate-400 hover:text-white p-1 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 font-mono text-[11px] bg-slate-950 text-slate-100">
              <pre className="whitespace-pre-wrap break-all">
                {JSON.stringify(selectedRawDoc.rawData, null, 2)}
              </pre>
            </div>
            <div className="px-5 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs">
              <button
                onClick={() => handleCopyId(JSON.stringify(selectedRawDoc.rawData, null, 2))}
                className="text-slate-700 font-semibold hover:text-[#1054A3] flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar JSON
              </button>
              <button
                onClick={() => setSelectedRawDoc(null)}
                className="px-3 py-1 bg-slate-900 text-white rounded-md font-semibold cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-MODAL: CONFIRMAÇÃO DE PURGA GERAL */}
      {confirmWipeModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl border border-red-200 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-900">
                Confirmar Purga Total do Banco Firestore?
              </h4>
              <p className="text-xs text-slate-600">
                Esta ação irá eliminar permanentemente todos os <strong>{firestoreCount}</strong> documentos da coleção <code>protocolos</code> no Google Cloud Firestore e esvaziar o cache local da interface.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmWipeModal(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleWipeAll}
                className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer transition-colors"
              >
                Sim, Eliminar Tudo do Banco
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
