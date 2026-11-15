import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  FileText, 
  Phone, 
  MapPin, 
  User, 
  ChevronDown, 
  ChevronUp, 
  Download, 
  X, 
  RefreshCw,
  Send, 
  CheckCircle2, 
  Clock, 
  Smartphone, 
  FileDown, 
  Eye, 
  MessageSquare,
  Building2,
  Share2
} from 'lucide-react';
import { 
  getStoredProtocols, 
  saveStoredProtocols, 
  CitizenProtocol, 
  getStoredComunicadosInstitucionais, 
  saveStoredComunicadosInstitucionais,
  addComunicadoInstitucional,
  sincronizarProtocolosComFirestore,
  sincronizarComunicadosComFirestore,
  markAllSmsAsRead,
  logAuditEvent,
  addNotification
} from '../../data/municipalStore';
import { LISTA_DIRECOES_MUNICIPAIS, matchesProtocolToDirecao, isMatchingDirecaoId, normalizeDirecaoId } from '../../utils/rbac';
import { 
  descarregarPdfSeguro, 
  descarregarSomenteFichaOficial,
  gerarPdfDataUrl,
  converterProtocoloParaPdfOptions, 
  converterComunicadoParaPdfOptions,
  obterAnexosEnviadosProtocolo,
  obterAnexosEnviadosComunicado,
  resolverAnexoEnviado,
  descarregarAnexosEnviados,
  PdfDocumentOptions,
  PdfAttachmentInput
} from '../../utils/pdfDocumentGenerator';
import { ComunicadoInstitucional } from '../../types';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { apiEditarProtocolo, apiReencaminharProtocoloTransacional } from '../../services/apiConfig';
import { deduplicateProtocols, sortByArrivalOrder } from '../../utils/protocolDeduplication';
import { usePagination } from '../../hooks/usePagination';
import { PaginationControls } from '../common/PaginationControls';

interface AdminAtendenteBalcaoProps {
  userRole?: string;
  userEmail?: string;
  userNome?: string;
  userCargo?: string;
  direcaoId?: string;
  direcaoNome?: string;
  ambitoTipo?: string;
  onShowFeedback?: (msg: string) => void;
}

// Categorias orgânicas solicitadas pelo município
export type CategoriaDocumento = 'todos' | 'sms_direccoes' | 'orgao' | 'contactos' | 'conselhos';

// Item unificado para renderização limpa e versátil
interface ItemDocumentoUnificado {
  id: string;
  tipoItem: 'protocolo' | 'comunicado';
  categoria: 'sms_direccoes' | 'orgao' | 'contactos' | 'conselhos';
  categoriaLabel: string;
  numero: string;
  titulo: string;
  remetente: string;
  destinatario: string;
  dataHora: string;
  timestamp: number;
  status: string;
  prioridade?: string;
  mensagem: string;
  rawProtocol?: CitizenProtocol;
  rawComunicado?: ComunicadoInstitucional;
  documentoPdf?: { nome: string; dataUrl?: string };
  documentoAnexo?: { nome: string; dataUrl?: string };
  fotoUrl?: string;
}

export const AdminAtendenteBalcao: React.FC<AdminAtendenteBalcaoProps> = ({
  userRole = 'atendimento_municipe',
  userEmail = 'atendimento@cacuaco.gov.ao',
  userNome = 'Maria João (Balcão Único)',
  userCargo = 'Técnico de Atendimento ao Munícipe',
  direcaoId,
  direcaoNome,
  ambitoTipo,
  onShowFeedback
}) => {
  // Divisão orgânica solicitada:
  // 1. Todos
  // 2. SMS das Direcções
  // 3. Órgão
  // 4. Contactos
  // 5. Conselhos
  const [categoriaAtiva, setCategoriaAtiva] = useState<CategoriaDocumento>('todos');

  // Estado de Pesquisa e Filtro de Estado
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<'todos' | 'pendente' | 'encaminhado'>('todos');

  // Dados brutos
  const [protocolos, setProtocolos] = useState<CitizenProtocol[]>([]);
  const [comunicados, setComunicados] = useState<ComunicadoInstitucional[]>([]);

  // Interatividade de cartões
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [forwardingItemMap, setForwardingItemMap] = useState<Record<string, boolean>>({});
  const [selectedDestinoMap, setSelectedDestinoMap] = useState<Record<string, string>>({});
  const [observacaoMap, setObservacaoMap] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  // Resposta rápida a SMS / Direto
  const [replyingMap, setReplyingMap] = useState<Record<string, boolean>>({});
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

  // Modais de visualização
  const [selectedPdfModal, setSelectedPdfModal] = useState<{ nome: string; dataUrl: string } | null>(null);
  const [selectedPhotoModal, setSelectedPhotoModal] = useState<{ url: string; titulo: string } | null>(null);

  const isSectoral = Boolean(direcaoId && direcaoId !== 'geral' && direcaoId !== 'todos');

  // Carregamento e sincronização em tempo real com Firestore
  useEffect(() => {
    setProtocolos(getStoredProtocols());
    setComunicados(getStoredComunicadosInstitucionais());

    sincronizarProtocolosComFirestore().catch(() => {});
    sincronizarComunicadosComFirestore().catch(() => {});

    const unsubProt = onSnapshot(collection(db, 'protocolos'), (snapshot) => {
      if (!snapshot.empty) {
        const firestoreList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as CitizenProtocol[];
        setProtocolos(deduplicateProtocols(firestoreList));
      }
    }, (err) => {
      console.warn('Escuta em tempo real de protocolos:', err);
    });

    const unsubCom = onSnapshot(collection(db, 'comunicados'), (snapshot) => {
      if (!snapshot.empty) {
        const firestoreComs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ComunicadoInstitucional[];
        setComunicados(firestoreComs);
      }
    }, (err) => {
      console.warn('Escuta em tempo real de comunicados:', err);
    });

    const handleLocalProtChange = () => setProtocolos(getStoredProtocols());
    const handleLocalComChange = () => setComunicados(getStoredComunicadosInstitucionais());

    window.addEventListener('municipal_protocols_changed', handleLocalProtChange);
    window.addEventListener('municipal_protocolos_changed', handleLocalProtChange);
    window.addEventListener('cacuaco_comunicados_changed', handleLocalComChange);

    return () => {
      unsubProt();
      unsubCom();
      window.removeEventListener('municipal_protocols_changed', handleLocalProtChange);
      window.removeEventListener('municipal_protocolos_changed', handleLocalProtChange);
      window.removeEventListener('cacuaco_comunicados_changed', handleLocalComChange);
    };
  }, []);

  // Classificadores de protocolos
  const isCmpc = (p: CitizenProtocol): boolean => {
    if (p.canalOrigem === 'cmpc') return true;
    if (p.protocolo && p.protocolo.startsWith('CMPC-')) return true;
    const str = ((p.tipoPedido || '') + ' ' + (p.categoria || '') + ' ' + (p.assunto || '')).toLowerCase();
    return str.includes('cmpc') || str.includes('proteção civil') || str.includes('protecao civil') || str.includes('denúncia') || str.includes('denuncia') || str.includes('vala') || str.includes('risco');
  };

  const isConselho = (p: CitizenProtocol): boolean => {
    if (isCmpc(p)) return false;
    if (p.canalOrigem === 'conselhos') return true;
    if (p.conselhoAlvo || (p as any).nomeConselhoAlvo || (p as any).organizacaoRepresentada) return true;
    const str = ((p.tipoPedido || '') + ' ' + (p.categoria || '') + ' ' + (p.assunto || '')).toLowerCase();
    return str.includes('conselh') || str.includes('auscultação') || str.includes('auscultacao') || str.includes('comunidade');
  };

  // Determinar timestamp numérico para ordenação rigorosa por ordem de chegada
  const parseItemDate = (item: { data?: string; dataSubmissao?: string; dataEnvio?: string; horaEnvio?: string; horaSubmissao?: string }): number => {
    const raw = item.dataSubmissao || item.dataEnvio || item.data || '';
    if (!raw) return 0;
    try {
      if (raw.includes('-')) {
        const timePart = item.horaEnvio || item.horaSubmissao || '12:00';
        return new Date(`${raw}T${timePart}:00`).getTime() || 0;
      }
      if (raw.includes('/')) {
        const parts = raw.split('/');
        if (parts.length === 3) {
          const day = parseInt(parts[0], 10);
          const month = parseInt(parts[1], 10) - 1;
          const year = parseInt(parts[2].split(',')[0].trim(), 10);
          return new Date(year, month, day).getTime() || 0;
        }
      }
    } catch {}
    return 0;
  };

  // Mapeamento e unificação de todos os itens nos 4 eixos orgânicos
  const todosItensUnificados = useMemo<ItemDocumentoUnificado[]>(() => {
    const lista: ItemDocumentoUnificado[] = [];

    // 1. Processar Protocolos de Cidadãos
    protocolos.forEach(p => {
      if (isSectoral && direcaoId) {
        const matchesDir =
          matchesProtocolToDirecao(p, direcaoId) ||
          isMatchingDirecaoId(p.direcaoDestinoId, direcaoId) ||
          isMatchingDirecaoId(p.setorResponsavel, direcaoId);
        if (!matchesDir) return;
      }

      let cat: 'orgao' | 'conselhos' | 'contactos' = 'contactos';
      let label = 'Contactos';

      if (isCmpc(p)) {
        cat = 'orgao';
        label = 'Órgão / Proteção Civil';
      } else if (isConselho(p)) {
        cat = 'conselhos';
        label = 'Conselhos Municipais';
      }

      const isPlaceholderDataUrl = (url?: string) =>
        !url ||
        url.length < 1500 ||
        url.includes('JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL0NyZWF0b3IgKFBvcnRhbCBNdW5pY2lwYWwgZGUgQ2FjdWFjby');

      const entPdf = p.dadosCriacaoEntidade?.documentoPdf;
      const nonFichaEntPdf = entPdf && !entPdf.nome.toLowerCase().includes('ficha') && !isPlaceholderDataUrl(entPdf.dataUrl)
        ? entPdf
        : undefined;
      const nonFichaProtPdf = p.documentoPdf && !p.documentoPdf.nome.toLowerCase().includes('ficha') && !isPlaceholderDataUrl(p.documentoPdf.dataUrl)
        ? p.documentoPdf
        : undefined;

      const docAnexo = p.documentoAnexo || (p.anexos && p.anexos.length > 0 ? {
        nome: p.anexos[0].nomeOriginal,
        dataUrl: p.anexos[0].urlPreview
      } : (nonFichaEntPdf || nonFichaProtPdf));

      lista.push({
        id: `prot-${p.id}`,
        tipoItem: 'protocolo',
        categoria: cat,
        categoriaLabel: label,
        numero: p.protocolo || p.id,
        titulo: p.assunto || 'Requerimento Administrativo',
        remetente: p.cidadaoNome || 'Munícipe',
        destinatario: p.setorResponsavel || 'Balcão Único de Atendimento ao Munícipe',
        dataHora: p.dataSubmissao || '2026-11-02',
        timestamp: parseItemDate(p),
        status: p.status || 'Recebido',
        prioridade: p.prioridade || 'Normal',
        mensagem: p.mensagem || '',
        rawProtocol: p,
        documentoPdf: p.fichaOficialPdf || p.documentoPdf,
        documentoAnexo: docAnexo,
        fotoUrl: p.fotoUrl || p.dadosCriacaoEntidade?.foto_url || p.dadosCriacaoEntidade?.imagens?.[0]
      });
    });

    // 2. Processar Comunicados e SMS Institucionais
    comunicados.forEach(c => {
      if (isSectoral && direcaoId) {
        const normDir = normalizeDirecaoId(direcaoId);
        const dDest = (c.direcaoDestinoId || '').toLowerCase().trim();
        const dOrig = (c.direcaoOrigemId || '').toLowerCase().trim();
        const matchesSectoralCom =
          isMatchingDirecaoId(dDest, direcaoId) ||
          isMatchingDirecaoId(dOrig, direcaoId) ||
          isMatchingDirecaoId(c.direcaoDestinoNome, direcaoId) ||
          isMatchingDirecaoId(c.direcaoOrigemNome, direcaoId) ||
          isMatchingDirecaoId(c.destinatarioNome, direcaoId) ||
          isMatchingDirecaoId(c.remetenteNome, direcaoId) ||
          dDest === `atendente_setorial_${normDir}` ||
          dDest === `atendente_setorial_${direcaoId.toLowerCase().trim()}` ||
          dOrig === `atendente_setorial_${normDir}`;
        if (!matchesSectoralCom) return;
      }

      const rem = (c.remetenteNome || '').toLowerCase();
      const dest = (c.destinatarioNome || '').toLowerCase();
      const assunto = (c.assunto || '').toLowerCase();

      let cat: 'sms_direccoes' | 'orgao' | 'conselhos' = 'sms_direccoes';
      let label = 'SMS das Direcções';

      if (rem.includes('gabinete') || rem.includes('administrador') || dest.includes('gabinete') || dest.includes('administrador') || assunto.includes('órgão') || assunto.includes('cmpc')) {
        cat = 'orgao';
        label = 'Órgão Municipal';
      } else if (rem.includes('conselh') || dest.includes('conselh') || assunto.includes('conselh') || assunto.includes('ausculta')) {
        cat = 'conselhos';
        label = 'Conselhos Municipais';
      }

      const comDocPdf = c.documentoPdf;
      const comNonFichaPdf = comDocPdf && !comDocPdf.nome.toLowerCase().includes('ficha') && comDocPdf.dataUrl && comDocPdf.dataUrl.length >= 1500 && !comDocPdf.dataUrl.includes('JVBERi0xLjQKJcTl8uXrp/Og0MTGC')
        ? comDocPdf
        : undefined;

      lista.push({
        id: `com-${c.id}`,
        tipoItem: 'comunicado',
        categoria: cat,
        categoriaLabel: label,
        numero: c.numeroOficio || c.protocolo || c.id,
        titulo: c.assunto || 'Comunicado Institucional',
        remetente: c.remetenteNome || 'Direcção Municipal',
        destinatario: c.destinatarioNome || userNome,
        dataHora: `${c.dataEnvio || ''}${c.horaEnvio ? ', ' + c.horaEnvio : ''}`.trim() || '2026-11-02',
        timestamp: parseItemDate(c),
        status: c.status || (c.canal === 'sms' ? 'Enviado p/ SMS' : 'Recebido'),
        prioridade: c.urgencia || 'Normal',
        mensagem: c.mensagem || '',
        rawComunicado: c,
        documentoPdf: c.fichaOficialPdf || c.documentoPdf,
        documentoAnexo: c.documentoAnexo || comNonFichaPdf
      });
    });

    // Ordenação unificada: mais recente primeiro (ordem de chegada)
    return lista.sort((a, b) => b.timestamp - a.timestamp);
  }, [protocolos, comunicados, userNome, isSectoral, direcaoId]);

  // Contagens por categoria para os botões simples
  const counts = useMemo(() => {
    return {
      todos: todosItensUnificados.length,
      sms_direccoes: todosItensUnificados.filter(i => i.categoria === 'sms_direccoes').length,
      orgao: todosItensUnificados.filter(i => i.categoria === 'orgao').length,
      contactos: todosItensUnificados.filter(i => i.categoria === 'contactos').length,
      conselhos: todosItensUnificados.filter(i => i.categoria === 'conselhos').length,
    };
  }, [todosItensUnificados]);

  // Filtragem ativa por categoria, estado e pesquisa
  const itensFiltrados = useMemo(() => {
    return todosItensUnificados.filter(item => {
      // 1. Categoria
      if (categoriaAtiva !== 'todos' && item.categoria !== categoriaAtiva) {
        return false;
      }

      // 2. Filtro de Estado
      if (filtroEstado === 'pendente') {
        const s = item.status.toLowerCase();
        if (s === 'concluído' || s === 'concluido' || s === 'encaminhado') return false;
      } else if (filtroEstado === 'encaminhado') {
        const s = item.status.toLowerCase();
        if (s !== 'encaminhado' && !s.includes('sms')) return false;
      }

      // 3. Pesquisa por texto
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const str = `${item.numero} ${item.titulo} ${item.remetente} ${item.destinatario} ${item.mensagem}`.toLowerCase();
        if (!str.includes(q)) return false;
      }

      return true;
    });
  }, [todosItensUnificados, categoriaAtiva, filtroEstado, searchTerm]);

  // Paginação simples e rápida (exibe 8 itens por página)
  const pagination = usePagination(itensFiltrados, {
    initialPageSize: 8,
    mode: 'pages'
  });

  // Alternar expansão de conteúdo do cartão
  const toggleExpand = (id: string) => {
    setExpandedMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Alternar formulário de reencaminhamento
  const toggleForwarding = (id: string) => {
    setForwardingItemMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Alternar formulário de resposta rápida
  const toggleReplying = (id: string) => {
    setReplyingMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Sugestão de destino municipal
  const getDefaultDestino = (protocol: CitizenProtocol): string => {
    if (isCmpc(protocol) || isConselho(protocol)) {
      return 'admin_geral';
    }
    if (protocol.direcaoDestinoId) {
      const norm = normalizeDirecaoId(protocol.direcaoDestinoId);
      if (norm === 'infraestruturas') return 'obras';
      if (['educacao', 'saude', 'promocao', 'social', 'cultura', 'transportes', 'energia', 'agricultura', 'fiscalizacao', 'ambiente'].includes(norm)) {
        return norm;
      }
    }
    const cat = ((protocol.categoria || '') + ' ' + (protocol.assunto || '') + ' ' + (protocol.dadosCriacaoEntidade?.tipoEntidade || '')).toLowerCase();
    if (cat.includes('água') || cat.includes('agua') || cat.includes('energia') || cat.includes('subestação')) return 'energia';
    if (cat.includes('obra') || cat.includes('urban') || cat.includes('constru') || cat.includes('infraest') || cat.includes('habita')) return 'obras';
    if (cat.includes('saúde') || cat.includes('saude') || cat.includes('hospital') || cat.includes('clínica') || cat.includes('clinica') || cat.includes('farmácia') || cat.includes('farmacia')) return 'saude';
    if (cat.includes('educa') || cat.includes('escola') || cat.includes('colégio') || cat.includes('colegio') || cat.includes('creche')) return 'educacao';
    if (cat.includes('fiscal')) return 'fiscalizacao';
    if (cat.includes('transp') || cat.includes('táxi') || cat.includes('taxi') || cat.includes('terminal') || cat.includes('paragem')) return 'transportes';
    if (cat.includes('promo') || cat.includes('comérc') || cat.includes('comerc') || cat.includes('mercado') || cat.includes('indústr') || cat.includes('industr') || cat.includes('licença')) return 'promocao';
    if (cat.includes('cultur') || cat.includes('turism') || cat.includes('desport') || cat.includes('clube') || cat.includes('biblioteca') || cat.includes('juventude')) return 'cultura';
    if (cat.includes('social') || cat.includes('orfanato') || cat.includes('lar') || cat.includes('solidar') || cat.includes('assist')) return 'social';
    if (cat.includes('agric') || cat.includes('pesca') || cat.includes('pecuár') || cat.includes('pecuar') || cat.includes('cooperativa')) return 'agricultura';
    if (cat.includes('ambient') || cat.includes('saneam') || cat.includes('resíduo') || cat.includes('residuo')) return 'ambiente';
    return 'admin_geral';
  };

  // Nome legível do destino (sem emojis)
  const getDestinoLabel = (destinoId: string): string => {
    if (destinoId === 'admin_geral') return 'Administração (Gabinete do Administrador Geral)';
    if (destinoId === 'obras' || destinoId === 'infraestruturas') return 'Direção de Obras (Infraestruturas e Habitação)';
    if (destinoId === 'saude') return 'Direção de Saúde';
    if (destinoId === 'educacao') return 'Direção de Educação';
    const norm = normalizeDirecaoId(destinoId);
    const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => isMatchingDirecaoId(d.id, destinoId) || normalizeDirecaoId(d.id) === norm);
    if (dir) return `Direção Municipal de ${dir.nome}`;
    return destinoId;
  };

  // Execução do encaminhamento / reencaminhamento atómico
  const handleExecutarEncaminhamento = async (item: ItemDocumentoUnificado) => {
    if (!item.rawProtocol) return;
    const protocol = item.rawProtocol;
    const destinoId = selectedDestinoMap[item.id] || getDefaultDestino(protocol);
    const destinoNome = getDestinoLabel(destinoId);
    const obs = (observacaoMap[item.id] || '').trim();

    setSubmittingId(item.id);

    try {
      const nowStr = new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
      const isReencaminhamento = protocol.status === 'Encaminhado' || protocol.encaminhadoPorAtendente;

      const novoHistorico = [
        ...(protocol.historicoTramitacao || []),
        {
          data: nowStr,
          acao: isReencaminhamento ? 'Reencaminhado pelo Atendente' : 'Validado e Encaminhado pelo Atendente',
          responsavel: `${userNome}`,
          setor: destinoNome,
          observacao: obs || `Encaminhamento formal para ${destinoNome}.`
        }
      ];

      // Atualização atómica no Firestore e criação/atualização de despacho
      await apiReencaminharProtocoloTransacional({
        protocoloId: protocol.id,
        protocoloCodigo: protocol.protocolo,
        destinoId,
        destinoNome,
        operadorNome: userNome || 'Atendente Balcão',
        operadorCargo: userCargo || 'Atendente Balcão Único',
        observacao: obs,
        prioridade: protocol.prioridade,
        tipoPedido: protocol.tipoPedido,
        assunto: `[${(protocol.tipoPedido || 'Requerimento').toUpperCase()}] ${protocol.assunto}`,
        mensagem: `Encaminhamento de ${protocol.cidadaoNome} (${protocol.cidadaoTelefone || 'Sem telefone'}). Obs: ${obs || 'Sem observações adicionais.'}`,
        cidadaoNome: protocol.cidadaoNome,
        cidadaoTelefone: protocol.cidadaoTelefone,
        documentoPdf: protocol.dadosCriacaoEntidade?.documentoPdf || protocol.documentoPdf
      });

      // Atualizar lista local
      const updatedList = protocolos.map(p => {
        if (p.id === protocol.id || p.protocolo === protocol.protocolo) {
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

      logAuditEvent({
        utilizadorNome: userNome || 'Atendente Balcão',
        utilizadorEmail: userEmail || 'atendente@cacuaco.gov.ao',
        cargo: userCargo || 'Atendente Balcão Único',
        acao: isReencaminhamento ? 'REENCAMINHAMENTO_PROTOCOLO' : 'ENCAMINHAMENTO_PROTOCOLO',
        modulo: 'atendimento',
        detalhes: `Protocolo ${protocol.protocolo} encaminhado para ${destinoNome}`
      });

      setForwardingItemMap(prev => ({ ...prev, [item.id]: false }));
      if (onShowFeedback) {
        onShowFeedback(`Protocolo ${protocol.protocolo} encaminhado com sucesso para ${destinoNome}.`);
      }
    } catch (err) {
      console.error('Erro ao encaminhar protocolo:', err);
      if (onShowFeedback) {
        onShowFeedback('Erro ao encaminhar protocolo. Tente novamente.');
      }
    } finally {
      setSubmittingId(null);
    }
  };

  // Resposta rápida a SMS / Comunicado
  const handleEnviarRespostaRapida = (item: ItemDocumentoUnificado) => {
    const text = (replyTextMap[item.id] || '').trim();
    if (!text) {
      if (onShowFeedback) onShowFeedback('Por favor escreva uma mensagem de resposta.');
      return;
    }

    const normDir = isSectoral ? normalizeDirecaoId(direcaoId) : '';
    const rawCom = item.rawComunicado;
    const targetDirId = rawCom?.direcaoOrigemId || (isSectoral ? normDir : 'admin_geral');
    const targetDirNome = rawCom?.direcaoOrigemNome || item.remetente || 'Direção Municipal';
    const senderDirId = isSectoral ? `atendente_setorial_${normDir}` : 'atendimento';
    const senderDirNome = isSectoral
      ? `Atendente Setorial (${direcaoNome || normDir})`
      : 'Balcão Único / Atendente Geral';

    addComunicadoInstitucional({
      protocolo: item.numero,
      assunto: `RE: ${item.titulo}`,
      mensagem: text,
      fluxo: 'atendente_para_admin',
      canal: 'sms',
      urgencia: 'Normal',
      remetenteNome: userNome || senderDirNome,
      remetenteCargo: userCargo || 'Técnico de Atendimento ao Munícipe',
      remetenteEmail: userEmail || 'atendimento@cacuaco.gov.ao',
      direcaoOrigemId: senderDirId,
      direcaoOrigemNome: senderDirNome,
      destinatarioTipo: targetDirId === 'admin_geral' ? 'admin_geral' : 'direcao',
      destinatarioNome: targetDirNome,
      direcaoDestinoId: targetDirId,
      direcaoDestinoNome: targetDirNome,
      tipoComunicado: 'Comunicação Oficial',
      protocoloOriginal: item.numero,
      smsEntregue: true,
      smsOperadora: 'Unitel',
      status: 'Enviado por SMS'
    });

    logAuditEvent({
      utilizadorNome: userNome || 'Atendente Balcão',
      utilizadorEmail: userEmail || 'atendente@cacuaco.gov.ao',
      cargo: userCargo || 'Atendente Balcão Único',
      acao: 'RESPOSTA_COMUNICADO',
      modulo: 'atendimento',
      detalhes: `Resposta enviada para ${item.remetente}: "${text}"`
    });

    addNotification({
      titulo: 'Resposta Enviada',
      mensagem: `Resposta enviada para ${item.remetente} sobre "${item.titulo}".`,
      tipo: 'documento'
    });

    setReplyTextMap(prev => ({ ...prev, [item.id]: '' }));
    setReplyingMap(prev => ({ ...prev, [item.id]: false }));
    if (onShowFeedback) {
      onShowFeedback(`Resposta enviada com sucesso para ${item.remetente}.`);
    }
  };

  const getAnexosDoItemBalcao = (item: ItemDocumentoUnificado): PdfAttachmentInput[] => {
    const lista: PdfAttachmentInput[] = [];
    const vistos = new Set<string>();
    const addAnx = (anx?: PdfAttachmentInput | null) => {
      if (!anx) return;
      const nome = (anx.nome || '').trim();
      const chave = nome ? `nome:${nome.toLowerCase()}` : `id:${(anx.id || '').trim()}`;
      if (vistos.has(chave)) return;
      vistos.add(chave);
      lista.push(anx);
    };

    if (item.rawProtocol) {
      obterAnexosEnviadosProtocolo(item.rawProtocol).forEach(addAnx);
    }
    if (item.rawComunicado) {
      obterAnexosEnviadosComunicado(item.rawComunicado).forEach(addAnx);
    }
    if (item.documentoAnexo) {
      addAnx(item.documentoAnexo);
    }
    return lista;
  };

  // Descarregar ou abrir exclusivamente a Ficha Oficial (apenas os dados do formulário timbrado, sem misturar anexos)
  const handleBaixarFichaOficial = (item: ItemDocumentoUnificado) => {
    const cleanNum = (item.numero || 'PROC').replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `Ficha_Oficial_${cleanNum}.pdf`;

    let options: PdfDocumentOptions | undefined = item.rawProtocol
      ? converterProtocoloParaPdfOptions(item.rawProtocol)
      : undefined;

    if (!options && item.rawComunicado) {
      options = converterComunicadoParaPdfOptions(item.rawComunicado, item.destinatario || 'Secretaria Geral');
    }

    if (!options) {
      options = {
        titulo: 'FICHA OFICIAL DE ATENDIMENTO AO MUNÍCIPE',
        numeroProtocolo: item.numero,
        cidadaoNome: item.remetente || 'Munícipe / Solicitante',
        cidadaoTelefone: '+244 923 000 000',
        distrito: 'Cacuaco',
        bairro: 'Vila Sede',
        assunto: item.titulo,
        mensagem: item.mensagem || 'Documento registado na Administração Municipal de Cacuaco.',
        dataSubmissao: item.dataHora,
        setorResponsavel: item.destinatario || 'Secretaria Geral',
        status: item.status || 'Recebido'
      };
    }

    const dataUrl = gerarPdfDataUrl(options);
    if (dataUrl) {
      setSelectedPdfModal({
        nome: fileName,
        dataUrl
      });
    } else {
      descarregarSomenteFichaOficial(options, fileName);
    }

    if (onShowFeedback) {
      onShowFeedback('Ficha Oficial gerada com sucesso.');
    }
  };

  // Abrir ou descarregar exclusivamente o(s) documento(s) anexado(s) pelo utente (nunca substitui pela Ficha Oficial)
  const handleAbrirDocAnexo = async (item: ItemDocumentoUnificado) => {
    const anexos = getAnexosDoItemBalcao(item);
    if (anexos.length === 0) {
      onShowFeedback?.('Nenhum documento anexo encontrado neste registo.');
      return;
    }

    if (anexos.length === 1) {
      const resolvido = await resolverAnexoEnviado(anexos[0]);
      if (!resolvido) {
        onShowFeedback?.(`Aviso: o documento "${anexos[0]?.nome || 'anexo'}" não possui conteúdo disponível nesta sessão.`);
        return;
      }
      setSelectedPdfModal({
        nome: resolvido.nome,
        dataUrl: resolvido.dataUrl
      });
      onShowFeedback?.(`A abrir documento enviado pelo utente: ${resolvido.nome}`);
      return;
    }

    const res = await descarregarAnexosEnviados(anexos);
    if (res.baixados > 0) {
      onShowFeedback?.(`A descarregar ${res.baixados} documentos enviados: ${res.nomes.join(', ')}`);
    } else {
      onShowFeedback?.('Não foi possível recuperar o conteúdo dos anexos enviados nesta sessão.');
    }
  };

  return (
    <div className="space-y-4 text-left">
      
      {/* 1. CABEÇALHO LIMPO E VERSÁTIL */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#1054A3]" />
            <span>Documentos e Protocolos</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tramitação unificada de mensagens das direcções, órgãos, munícipes e conselhos.
          </p>
        </div>

        {/* Campo de Pesquisa Direto */}
        <div className="relative w-full sm:w-80 shrink-0">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Pesquisar documento, munícipe ou assunto..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all font-medium"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. AS 4 DIVISÕES NATURAIS E ORGÂNICAS (+ TODOS) - SEM EMOJIS, LIMPO E SIMPLES */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto py-0.5">
          {/* TODOS */}
          <button
            type="button"
            onClick={() => setCategoriaAtiva('todos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              categoriaAtiva === 'todos'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Todos ({counts.todos})
          </button>

          {/* SMS DAS DIRECÇÕES */}
          <button
            type="button"
            onClick={() => setCategoriaAtiva('sms_direccoes')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              categoriaAtiva === 'sms_direccoes'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            SMS das Direcções ({counts.sms_direccoes})
          </button>

          {/* ÓRGÃO */}
          <button
            type="button"
            onClick={() => setCategoriaAtiva('orgao')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              categoriaAtiva === 'orgao'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Órgão ({counts.orgao})
          </button>

          {/* CONTACTOS */}
          <button
            type="button"
            onClick={() => setCategoriaAtiva('contactos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              categoriaAtiva === 'contactos'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Contactos ({counts.contactos})
          </button>

          {/* CONSELHOS */}
          <button
            type="button"
            onClick={() => setCategoriaAtiva('conselhos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              categoriaAtiva === 'conselhos'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Conselhos ({counts.conselhos})
          </button>
        </div>

        {/* Filtro simples de estado */}
        <div className="flex items-center gap-1 text-[11px] text-slate-500 self-end sm:self-auto shrink-0">
          <span className="font-medium mr-1">Filtrar:</span>
          <button
            type="button"
            onClick={() => setFiltroEstado('todos')}
            className={`px-2 py-0.5 rounded cursor-pointer ${
              filtroEstado === 'todos' ? 'bg-slate-200 text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setFiltroEstado('pendente')}
            className={`px-2 py-0.5 rounded cursor-pointer ${
              filtroEstado === 'pendente' ? 'bg-slate-200 text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Pendentes
          </button>
          <button
            type="button"
            onClick={() => setFiltroEstado('encaminhado')}
            className={`px-2 py-0.5 rounded cursor-pointer ${
              filtroEstado === 'encaminhado' ? 'bg-slate-200 text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Encaminhados
          </button>
        </div>
      </div>

      {/* 3. LISTA LIMPA E VERSÁTIL DE DOCUMENTOS (EXATAMENTE COMO O UTILIZADOR PEDIU) */}
      {pagination.paginatedItems.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-xs font-bold text-slate-700">Nenhum documento encontrado</div>
          <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
            Não existem registos para a categoria e filtros selecionados.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {pagination.paginatedItems.map((item) => {
            const isExpanded = !!expandedMap[item.id];
            const isForwarding = !!forwardingItemMap[item.id];
            const isReplying = !!replyingMap[item.id];
            const isSubmittingThis = submittingId === item.id;
            const destinoPadrao = item.rawProtocol ? getDefaultDestino(item.rawProtocol) : 'admin_geral';
            const destinoEscolhido = selectedDestinoMap[item.id] || destinoPadrao;

            return (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 p-3.5 hover:border-slate-300 transition-all shadow-2xs space-y-2"
              >
                {/* Linha 1: Título e Estado */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {item.titulo}
                    </h3>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                    {item.status}
                  </span>
                </div>

                {/* Linha 2: Metadados (De, Para, Data) */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 text-[11px] truncate flex-wrap">
                    <span>De: <strong className="text-slate-800 font-semibold">{item.remetente}</strong></span>
                    <span className="text-slate-300">•</span>
                    <span>Para: <strong className="text-slate-800 font-semibold">{item.destinatario}</strong></span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500">{item.dataHora}</span>
                  </div>

                  {/* Linha de Ações Simples e Diretas */}
                  <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto flex-wrap sm:flex-nowrap">
                    {/* Botão Ficha Oficial */}
                    <button
                      type="button"
                      onClick={() => handleBaixarFichaOficial(item)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-[#1054A3] text-xs font-semibold rounded-md border border-slate-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                      title="Abrir ou descarregar a Ficha Oficial timbrada"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#1054A3]" />
                      <span>Ficha Oficial</span>
                    </button>

                    {/* Botão Anexo(s) do Utente (se existir) */}
                    {(() => {
                      const anexosItem = getAnexosDoItemBalcao(item);
                      if (anexosItem.length === 0) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => handleAbrirDocAnexo(item)}
                          className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-md border border-amber-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                          title={`Ver documento(s) anexado(s): ${anexosItem.map(a => a.nome).join(', ')}`}
                        >
                          <FileDown className="w-3.5 h-3.5 text-amber-700" />
                          <span>{anexosItem.length > 1 ? `Docs. Anexos (${anexosItem.length})` : 'Doc. Anexo'}</span>
                        </button>
                      );
                    })()}

                    {/* Botão Encaminhar (se for protocolo) */}
                    {item.tipoItem === 'protocolo' && (
                      <button
                        type="button"
                        onClick={() => toggleForwarding(item.id)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md border flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                          isForwarding 
                            ? 'bg-blue-50 text-[#1054A3] border-blue-300' 
                            : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                        }`}
                        title="Encaminhar para direcção ou administração"
                      >
                        <Send className="w-3.5 h-3.5 text-slate-600" />
                        <span>Encaminhar</span>
                      </button>
                    )}

                    {/* Botão Responder (se for comunicado / SMS directo) */}
                    {item.tipoItem === 'comunicado' && (
                      <button
                        type="button"
                        onClick={() => toggleReplying(item.id)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md border flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                          isReplying 
                            ? 'bg-blue-50 text-[#1054A3] border-blue-300' 
                            : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                        }`}
                        title="Enviar resposta ao remetente"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
                        <span>Responder</span>
                      </button>
                    )}

                    {/* Botão de Expansão de Conteúdo */}
                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-600 text-xs font-medium rounded-md border border-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Ver conteúdo e notas"
                    >
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* PAINEL EXPANSÍVEL DE REENCAMINHAMENTO */}
                {isForwarding && item.rawProtocol && (
                  <div className="pt-2 border-t border-slate-100 mt-2 space-y-2.5 animate-in fade-in duration-150 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-[11px] font-bold text-slate-700 uppercase">
                        Destino Competente:
                      </label>
                      <span className="text-[10px] text-slate-500">
                        {item.numero}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={destinoEscolhido}
                        onChange={(e) => setSelectedDestinoMap(prev => ({ ...prev, [item.id]: e.target.value }))}
                        className="sm:col-span-2 text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-800 focus:outline-none focus:border-[#1054A3]"
                      >
                        <option value="admin_geral">Administração (Gabinete do Administrador Geral)</option>
                        <option value="obras">Direção de Obras (Infraestruturas e Habitação)</option>
                        <option value="saude">Direção de Saúde</option>
                        <option value="educacao">Direção de Educação</option>
                        <option value="ambiente">Direção de Ambiente</option>
                        <option value="fiscalizacao">Direção de Fiscalização</option>
                        <option value="energia">Direção de Energia e Águas</option>
                        <option value="transportes">Direção de Transportes</option>
                        <option value="promocao">Direção de Promoção Económica e Comércio</option>
                        <option value="social">Direção de Ação Social e Solidariedade</option>
                        <option value="cultura">Direção de Cultura, Turismo, Juventude e Desportos</option>
                        <option value="agricultura">Direção de Agricultura e Pescas</option>
                        <option value="juridico">Gabinete Jurídico e Contencioso</option>
                      </select>

                      <button
                        type="button"
                        disabled={isSubmittingThis}
                        onClick={() => handleExecutarEncaminhamento(item)}
                        className="px-3 py-2 bg-[#1054A3] hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {isSubmittingThis ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>A Encaminhar...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>Validar & Encaminhar</span>
                          </>
                        )}
                      </button>
                    </div>

                    <input
                      type="text"
                      placeholder="Observação opcional para despacho..."
                      value={observacaoMap[item.id] || ''}
                      onChange={(e) => setObservacaoMap(prev => ({ ...prev, [item.id]: e.target.value }))}
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1054A3]"
                    />
                  </div>
                )}

                {/* PAINEL EXPANSÍVEL DE RESPOSTA RÁPIDA (SMS / DIRECTO) */}
                {isReplying && (
                  <div className="pt-2 border-t border-slate-100 mt-2 space-y-2 animate-in fade-in duration-150 bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <label className="text-[11px] font-bold text-slate-700 uppercase block">
                      Escrever Resposta para {item.remetente}:
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Digite a resposta ou esclarecimento..."
                        value={replyTextMap[item.id] || ''}
                        onChange={(e) => setReplyTextMap(prev => ({ ...prev, [item.id]: e.target.value }))}
                        className="flex-1 text-xs p-2 bg-white border border-slate-300 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1054A3]"
                      />
                      <button
                        type="button"
                        onClick={() => handleEnviarRespostaRapida(item)}
                        className="px-3 py-2 bg-[#1054A3] hover:bg-blue-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* PAINEL EXPANSÍVEL DE CONTEÚDO E NOTAS */}
                {isExpanded && (
                  <div className="pt-2 border-t border-slate-100 mt-2 text-xs text-slate-700 space-y-2 animate-in fade-in duration-150">
                    {item.mensagem && (
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Conteúdo:</span>
                        <p className="italic text-slate-800 whitespace-pre-line leading-relaxed">
                          "{item.mensagem}"
                        </p>
                      </div>
                    )}

                    {/* Foto da fachada / ocorrência se houver */}
                    {item.fotoUrl && (
                      <div className="flex items-center gap-2.5 p-2 bg-slate-50 rounded-lg border border-slate-200">
                        <img
                          src={item.fotoUrl}
                          alt="Registo Fotográfico"
                          onClick={() => setSelectedPhotoModal({ url: item.fotoUrl!, titulo: item.titulo })}
                          className="w-14 h-14 object-cover rounded-md border border-slate-300 cursor-pointer hover:opacity-85"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-500 uppercase block">Fotografia Anexada</span>
                          <button
                            type="button"
                            onClick={() => setSelectedPhotoModal({ url: item.fotoUrl!, titulo: item.titulo })}
                            className="text-xs text-[#1054A3] hover:underline font-semibold mt-0.5 inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Ver Imagem Ampliada</span>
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

      {/* 4. PAGINAÇÃO OFICIAL (A mostrar 1 a X de Y documentos) */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
        <PaginationControls
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          pageSize={pagination.pageSize}
          totalItems={pagination.totalItems}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          onPageChange={pagination.setCurrentPage}
          onPageSizeChange={pagination.setPageSize}
          pageSizeOptions={[6, 8, 12, 24]}
          itemName="documentos"
        />
      </div>

      {/* MODAL DE PRÉ-VISUALIZAÇÃO DE PDF */}
      {selectedPdfModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="bg-[#1054A3] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-5 h-5 text-blue-200 shrink-0" />
                <h3 className="font-bold text-sm truncate" title={selectedPdfModal.nome}>
                  {selectedPdfModal.nome}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {selectedPdfModal.dataUrl && (
                  <button
                    type="button"
                    onClick={() => descarregarPdfSeguro(selectedPdfModal.nome, selectedPdfModal.dataUrl)}
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors flex items-center gap-1 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">Descarregar</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedPdfModal(null)}
                  className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 p-2 overflow-hidden">
              {selectedPdfModal.dataUrl ? (
                selectedPdfModal.dataUrl.startsWith('data:image/') ? (
                  <div className="w-full h-full flex items-center justify-center overflow-auto bg-slate-900 rounded-lg p-2">
                    <img
                      src={selectedPdfModal.dataUrl}
                      alt={selectedPdfModal.nome}
                      className="max-h-full max-w-full object-contain rounded"
                    />
                  </div>
                ) : (
                  <iframe
                    src={selectedPdfModal.dataUrl}
                    title={selectedPdfModal.nome}
                    className="w-full h-full rounded-lg border border-slate-300 bg-white"
                  />
                )
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-2">
                  <FileText className="w-12 h-12" />
                  <p className="text-xs font-semibold">Pré-visualização não disponível.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE FOTOGRAFIA AMPLIADA */}
      {selectedPhotoModal && (
        <div 
          onClick={() => setSelectedPhotoModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs cursor-pointer"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150 cursor-default"
          >
            <div className="bg-[#1054A3] text-white p-3.5 flex items-center justify-between">
              <span className="font-bold text-xs truncate">{selectedPhotoModal.titulo}</span>
              <button
                type="button"
                onClick={() => setSelectedPhotoModal(null)}
                className="p-1 hover:bg-white/20 rounded-lg text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 bg-slate-900 flex items-center justify-center">
              <img
                src={selectedPhotoModal.url}
                alt={selectedPhotoModal.titulo}
                className="max-h-[70vh] w-auto object-contain rounded-lg shadow-xs"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
