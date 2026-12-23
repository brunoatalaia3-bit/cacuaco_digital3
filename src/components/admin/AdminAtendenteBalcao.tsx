import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  FileText, 
  Phone, 
  MapPin, 
  User, 
  ChevronDown, 
  ChevronUp, 
  ChevronLeft,
  ChevronRight,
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
  Share2,
  Camera,
  Image as ImageIcon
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
  extrairFotosItemBalcao,
  descarregarImagemSegura,
  FotoExtraidaBalcao,
  PdfDocumentOptions,
  PdfAttachmentInput
} from '../../utils/pdfDocumentGenerator';
import { resolverDataUrlDocumento } from '../../utils/attachmentStorage';
import { ComunicadoInstitucional } from '../../types';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { isPhpBackendActive } from '../../services/phpApiClient';
import { apiEditarProtocolo, apiReencaminharProtocoloTransacional } from '../../services/apiConfig';
import { deduplicateProtocols, sortByArrivalOrder, normalizeProtocolCode, getProtocolDeduplicationKey } from '../../utils/protocolDeduplication';
import { usePagination } from '../../hooks/usePagination';
import { PaginationControls } from '../common/PaginationControls';
import { FichaInstitucionalResponsiva } from '../common/FichaInstitucionalResponsiva';
import { normalizarProtocoloParaFicha } from '../../data/direcoesFormulariosSchema';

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
  analisadoPor?: string;
  analisadoEm?: string;
  cidadaoTelefone?: string;
  cidadaoEmail?: string;
  distritoBairro?: string;
  dadosCriacaoEntidade?: CitizenProtocol['dadosCriacaoEntidade'];
  rawProtocol?: CitizenProtocol;
  rawComunicado?: ComunicadoInstitucional;
  linkedComunicado?: ComunicadoInstitucional;
  documentoPdf?: { nome: string; dataUrl?: string };
  documentoAnexo?: { nome: string; dataUrl?: string };
  fotoUrl?: string;
  fotos: FotoExtraidaBalcao[];
}

const extractCanonicalProtocolKey = (rawCode?: string, assunto?: string): string => {
  const clean = normalizeProtocolCode(rawCode);
  if (clean && /^(?:PROT|CMPC|202\d)/.test(clean)) return clean;
  const match = `${rawCode || ''} ${assunto || ''}`.match(/(?:PROT|CMPC)-\d{4}-\d+/i);
  if (match) return normalizeProtocolCode(match[0]);
  return clean;
};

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

  // Reencaminhamento completo da SMS (escolha livre: munícipe, direções ou administração)
  const [forwardSmsOpenMap, setForwardSmsOpenMap] = useState<Record<string, boolean>>({});
  const [forwardSmsModeMap, setForwardSmsModeMap] = useState<Record<string, 'municipe' | 'direcao' | 'admin_geral'>>({});
  const [forwardSmsPhoneMap, setForwardSmsPhoneMap] = useState<Record<string, string>>({});
  const [forwardSmsDirMap, setForwardSmsDirMap] = useState<Record<string, string>>({});
  const [forwardSmsTextMap, setForwardSmsTextMap] = useState<Record<string, string>>({});

  // Cache de URLs de fotos resolvidas do IndexedDB
  const [resolvedPhotoUrls, setResolvedPhotoUrls] = useState<Record<string, string>>({});

  // Modais de visualização
  const [selectedPdfModal, setSelectedPdfModal] = useState<{ nome: string; dataUrl: string } | null>(null);
  const [selectedPhotoModal, setSelectedPhotoModal] = useState<{ fotos: FotoExtraidaBalcao[]; index: number; titulo: string } | null>(null);
  const [selectedFichaModal, setSelectedFichaModal] = useState<CitizenProtocol | null>(null);

  const isSectoral = Boolean(direcaoId && direcaoId !== 'geral' && direcaoId !== 'todos');

  // Carregamento e sincronização em tempo real com Firestore
  useEffect(() => {
    setProtocolos(getStoredProtocols());
    setComunicados(getStoredComunicadosInstitucionais());

    let unsubProt = () => {};
    let unsubCom = () => {};
    if (!isPhpBackendActive()) {
      sincronizarProtocolosComFirestore().catch(() => {});
      sincronizarComunicadosComFirestore().catch(() => {});

      unsubProt = onSnapshot(collection(db, 'protocolos'), (snapshot) => {
        if (snapshot.empty) {
          setProtocolos([]);
        } else {
          const localMap = new Map(getStoredProtocols().map(lp => [getProtocolDeduplicationKey(lp), lp]));
          const firestoreList = snapshot.docs.map(docSnap => {
            const data = docSnap.data() as any;
            const protCode = data.protocolo || docSnap.id;
            const localMatch = localMap.get(getProtocolDeduplicationKey({ id: docSnap.id, protocolo: protCode }));
            return {
              ...localMatch,
              ...data,
              id: docSnap.id,
              protocolo: protCode,
              anexos: (Array.isArray(data.anexos) && data.anexos.length > 0) ? data.anexos : (localMatch?.anexos || []),
              documentoAnexo: data.documentoAnexo || localMatch?.documentoAnexo,
              fichaOficialPdf: data.fichaOficialPdf || localMatch?.fichaOficialPdf,
              documentoPdf: data.documentoPdf || localMatch?.documentoPdf,
              fotoUrl: data.fotoUrl || localMatch?.fotoUrl,
              dadosCriacaoEntidade: data.dadosCriacaoEntidade || localMatch?.dadosCriacaoEntidade
            } as CitizenProtocol;
          });
          setProtocolos(deduplicateProtocols(firestoreList));
        }
      }, (err) => {
        console.warn('Escuta em tempo real de protocolos:', err);
      });

      unsubCom = onSnapshot(collection(db, 'comunicados_institucionais'), (snapshot) => {
        if (snapshot.empty) {
          setComunicados([]);
        } else {
          const firestoreComs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as ComunicadoInstitucional[];
          setComunicados(firestoreComs);
        }
      }, (err) => {
        console.warn('Escuta em tempo real de comunicados:', err);
      });
    }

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

  // Mapeamento e unificação de todos os itens num único cartão por requerimento/SMS
  const todosItensUnificados = useMemo<ItemDocumentoUnificado[]>(() => {
    const lista: ItemDocumentoUnificado[] = [];
    const comsByProtKey = new Map<string, ComunicadoInstitucional[]>();
    const consumedComIds = new Set<string>();

    comunicados.forEach(c => {
      const k = extractCanonicalProtocolKey(c.protocoloOriginal || c.protocolo || c.numeroOficio, c.assunto);
      if (k) {
        const arr = comsByProtKey.get(k) || [];
        arr.push(c);
        comsByProtKey.set(k, arr);
      }
    });

    const isPlaceholderDataUrl = (url?: string) =>
      !url ||
      url.length < 1500 ||
      url.includes('JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL0NyZWF0b3IgKFBvcnRhbCBNdW5pY2lwYWwgZGUgQ2FjdWFjby');

    // 1. Processar Protocolos de Cidadãos e fundir com os Comunicados SMS associados pelo código canónico
    protocolos.forEach(p => {
      const protKey = extractCanonicalProtocolKey(p.protocolo || p.id, p.assunto);
      const linkedComs = protKey ? (comsByProtKey.get(protKey) || []) : [];

      if (isSectoral && direcaoId) {
        const normDir = normalizeDirecaoId(direcaoId);
        const matchesDir =
          matchesProtocolToDirecao(p, direcaoId) ||
          isMatchingDirecaoId(p.direcaoDestinoId, direcaoId) ||
          isMatchingDirecaoId(p.setorResponsavel, direcaoId) ||
          linkedComs.some(c =>
            isMatchingDirecaoId(c.direcaoDestinoId, direcaoId) ||
            isMatchingDirecaoId(c.direcaoOrigemId, direcaoId) ||
            isMatchingDirecaoId(c.direcaoDestinoNome, direcaoId) ||
            (c.direcaoDestinoId || '').toLowerCase().trim() === `atendente_setorial_${normDir}`
          );
        if (!matchesDir) return;
      } else {
        if (p.visivelAtendenteGeral === false) return;
      }

      linkedComs.forEach(c => consumedComIds.add(c.id));
      const latestCom = linkedComs[0];
      const comWithDespacho = linkedComs.find(c => Boolean(c.despachoOficial?.texto || c.despachoOficial?.despachoTexto || c.analisadoPor));

      let cat: 'sms_direccoes' | 'orgao' | 'conselhos' | 'contactos' = 'contactos';
      let label = 'Contactos';

      if (isCmpc(p)) {
        cat = 'orgao';
        label = 'Órgão / Proteção Civil';
      } else if (isConselho(p)) {
        cat = 'conselhos';
        label = 'Conselhos Municipais';
      } else if (
        p.dadosCriacaoEntidade ||
        p.canalOrigem === 'cadastramento' ||
        (p.direcaoDestinoId && !['atendente_geral', 'atendimento', 'admin_geral'].includes(p.direcaoDestinoId))
      ) {
        cat = 'sms_direccoes';
        label = 'SMS & Requerimentos de Direção';
      }

      const entPdf = p.dadosCriacaoEntidade?.documentoPdf;
      const nonFichaEntPdf = entPdf && !entPdf.nome.toLowerCase().includes('ficha') && !isPlaceholderDataUrl(entPdf.dataUrl)
        ? entPdf
        : undefined;
      const nonFichaProtPdf = p.documentoPdf && !p.documentoPdf.nome.toLowerCase().includes('ficha') && !isPlaceholderDataUrl(p.documentoPdf.dataUrl)
        ? p.documentoPdf
        : undefined;

      const docAnexo =
        p.documentoAnexo ||
        (p.anexos && p.anexos.length > 0
          ? { nome: p.anexos[0].nomeOriginal, dataUrl: p.anexos[0].urlPreview }
          : (nonFichaEntPdf || nonFichaProtPdf || latestCom?.documentoAnexo));

      const fotosExtraidas = extrairFotosItemBalcao(p, latestCom);
      const analisadoPorFinal =
        p.analisadoPor ||
        p.respondidoPor ||
        comWithDespacho?.analisadoPor ||
        comWithDespacho?.despachoOficial?.responsavel ||
        comWithDespacho?.despachoOficial?.despachadoPor ||
        (p.encaminhadoPorAtendente ? (p.historicoTramitacao?.[p.historicoTramitacao.length - 1]?.responsavel || undefined) : undefined);
      const analisadoEmFinal =
        p.analisadoEm ||
        p.dataResposta ||
        comWithDespacho?.analisadoEm ||
        comWithDespacho?.despachoOficial?.dataDespacho ||
        comWithDespacho?.despachoOficial?.data;

      const destinoApresentado =
        (p.setorResponsavel && p.setorResponsavel !== 'Administração Municipal de Cacuaco' ? p.setorResponsavel : '') ||
        latestCom?.direcaoDestinoNome ||
        'Balcão Único de Atendimento ao Munícipe';

      lista.push({
        id: `prot-${p.id}`,
        tipoItem: 'protocolo',
        categoria: cat,
        categoriaLabel: label,
        numero: p.protocolo || p.id,
        titulo: p.assunto || 'Requerimento Administrativo',
        remetente: p.cidadaoNome || 'Munícipe',
        destinatario: destinoApresentado,
        dataHora: p.dataSubmissao || '2026-11-02',
        timestamp: parseItemDate(p),
        status: p.status || 'Recebido',
        prioridade: p.prioridade || 'Normal',
        mensagem: p.mensagem || latestCom?.mensagem || '',
        analisadoPor: analisadoPorFinal,
        analisadoEm: analisadoEmFinal,
        cidadaoTelefone: p.cidadaoTelefone || latestCom?.cidadaoTelefone,
        cidadaoEmail: p.cidadaoEmail,
        distritoBairro: [p.distrito, p.bairro, p.dadosCriacaoEntidade?.rua].filter(Boolean).join(' • '),
        dadosCriacaoEntidade: p.dadosCriacaoEntidade,
        rawProtocol: p,
        linkedComunicado: latestCom,
        documentoPdf: p.fichaOficialPdf || p.documentoPdf || latestCom?.fichaOficialPdf,
        documentoAnexo: docAnexo,
        fotoUrl: fotosExtraidas[0]?.url || p.fotoUrl || p.dadosCriacaoEntidade?.foto_url || p.dadosCriacaoEntidade?.imagens?.[0],
        fotos: fotosExtraidas
      });
    });

    // 2. Processar Comunicados e SMS Institucionais que ainda não pertencem a nenhum protocolo já listado (sem duplicar)
    const seenOrphanComKeys = new Set<string>();
    comunicados.forEach(c => {
      if (consumedComIds.has(c.id)) return;

      const comKey = extractCanonicalProtocolKey(c.protocoloOriginal || c.protocolo || c.numeroOficio, c.assunto);
      if (comKey && /^(?:PROT|CMPC)-/.test(comKey)) {
        if (seenOrphanComKeys.has(comKey)) return;
        seenOrphanComKeys.add(comKey);
      }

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

      const fotosCom = extrairFotosItemBalcao(undefined, c);

      lista.push({
        id: `com-${c.id}`,
        tipoItem: 'comunicado',
        categoria: cat,
        categoriaLabel: label,
        numero: c.protocoloOriginal || c.numeroOficio || c.protocolo || c.id,
        titulo: (c.assunto || 'Comunicado Institucional').replace(/^REQUERIMENTO:\s*(?:PROT|CMPC)-\d{4}-\d+\s*-\s*/i, ''),
        remetente: c.cidadaoNome || c.remetenteNome || 'Direcção Municipal',
        destinatario: c.direcaoDestinoNome || c.destinatarioNome || userNome,
        dataHora: `${c.dataEnvio || ''}${c.horaEnvio ? ', ' + c.horaEnvio : ''}`.trim() || '2026-11-02',
        timestamp: parseItemDate(c),
        status: c.status || (c.canal === 'sms' ? 'Enviado por SMS' : 'Recebido'),
        prioridade: c.urgencia || 'Normal',
        mensagem: c.mensagem || '',
        analisadoPor: c.analisadoPor || c.despachoOficial?.responsavel || c.despachoOficial?.despachadoPor,
        analisadoEm: c.analisadoEm || c.despachoOficial?.dataDespacho || c.despachoOficial?.data,
        cidadaoTelefone: c.cidadaoTelefone || c.remetenteTelefone || c.smsNumeroDestino,
        distritoBairro: c.cidadaoBairro,
        rawComunicado: c,
        documentoPdf: c.fichaOficialPdf || c.documentoPdf,
        documentoAnexo: c.documentoAnexo || comNonFichaPdf,
        fotoUrl: fotosCom[0]?.url || c.fotoUrl,
        fotos: fotosCom
      });
    });

    // Ordenação unificada: mais recente primeiro (ordem de chegada)
    return sortByArrivalOrder(lista, item => item.dataHora, undefined, true);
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

  // Resolver imagens armazenadas por anexoId no IndexedDB para exibição em grelha separada
  useEffect(() => {
    let cancelado = false;
    const pendentes: FotoExtraidaBalcao[] = [];
    pagination.paginatedItems.forEach(item => {
      item.fotos.forEach(f => {
        if (!f.url && f.anexoId && !resolvedPhotoUrls[f.id]) {
          pendentes.push(f);
        }
      });
    });
    if (pendentes.length === 0) return;

    (async () => {
      const updates: Record<string, string> = {};
      for (const f of pendentes) {
        try {
          const url = await resolverDataUrlDocumento({ id: f.anexoId, dataUrl: f.url, nome: f.nome });
          if (url) updates[f.id] = url;
        } catch {}
      }
      if (!cancelado && Object.keys(updates).length > 0) {
        setResolvedPhotoUrls(prev => ({ ...prev, ...updates }));
      }
    })();

    return () => { cancelado = true; };
  }, [pagination.paginatedItems, resolvedPhotoUrls]);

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

  // Verifica se o registo permite Reencaminhar SMS completa
  const canForwardSmsItem = (item: ItemDocumentoUnificado): boolean => {
    if (item.tipoItem === 'comunicado') return true;
    if (item.tipoItem === 'protocolo') {
      const s = (item.status || '').toLowerCase();
      return (
        s.includes('aprov') ||
        s.includes('homolog') ||
        s.includes('valid') ||
        s.includes('convoc') ||
        s.includes('conclu') ||
        s.includes('cadastr') ||
        s.includes('encaminh') ||
        s.includes('respond')
      );
    }
    return false;
  };

  // Abrir/fechar painel de Reencaminhamento de SMS Completa pré-preenchido sem truncagem
  const toggleForwardSms = (item: ItemDocumentoUnificado) => {
    const opening = !forwardSmsOpenMap[item.id];
    setForwardSmsOpenMap(prev => ({ ...prev, [item.id]: opening }));
    if (opening) {
      if (!forwardSmsModeMap[item.id]) {
        setForwardSmsModeMap(prev => ({ ...prev, [item.id]: 'municipe' }));
      }
      if (forwardSmsPhoneMap[item.id] === undefined) {
        const defaultTel =
          item.rawProtocol?.cidadaoTelefone ||
          item.rawComunicado?.cidadaoTelefone ||
          item.rawComunicado?.remetenteTelefone ||
          item.rawComunicado?.smsNumeroDestino ||
          '';
        setForwardSmsPhoneMap(prev => ({ ...prev, [item.id]: defaultTel }));
      }
      if (!forwardSmsDirMap[item.id]) {
        setForwardSmsDirMap(prev => ({
          ...prev,
          [item.id]: item.rawProtocol ? getDefaultDestino(item.rawProtocol) : 'educacao'
        }));
      }
      if (forwardSmsTextMap[item.id] === undefined) {
        const fullSms =
          item.rawComunicado?.mensagem ||
          item.rawProtocol?.respostaOficial ||
          item.mensagem ||
          item.titulo;
        setForwardSmsTextMap(prev => ({ ...prev, [item.id]: fullSms }));
      }
    }
  };

  const resolveFotosParaUso = async (fotos: FotoExtraidaBalcao[]): Promise<FotoExtraidaBalcao[]> => {
    const out: FotoExtraidaBalcao[] = [];
    for (const f of fotos) {
      let url = f.url || resolvedPhotoUrls[f.id] || '';
      if (!url && f.anexoId) {
        try {
          url = (await resolverDataUrlDocumento({ id: f.anexoId, dataUrl: '', nome: f.nome })) || '';
        } catch {}
      }
      if (url) {
        out.push({ ...f, url });
      }
    }
    return out;
  };

  const handleAbrirVisorFotos = async (item: ItemDocumentoUnificado, startIdx = 0) => {
    const resolvidas = await resolveFotosParaUso(item.fotos);
    if (resolvidas.length === 0) {
      onShowFeedback?.('Nenhuma fotografia disponível para visualização neste registo.');
      return;
    }
    setSelectedPhotoModal({
      fotos: resolvidas,
      index: Math.min(Math.max(0, startIdx), resolvidas.length - 1),
      titulo: item.titulo
    });
  };

  const handleBaixarFotoIndividual = async (foto: FotoExtraidaBalcao) => {
    let url = foto.url || resolvedPhotoUrls[foto.id] || '';
    if (!url && foto.anexoId) {
      url = (await resolverDataUrlDocumento({ id: foto.anexoId, dataUrl: '', nome: foto.nome })) || '';
    }
    if (!url) {
      onShowFeedback?.(`Não foi possível descarregar a imagem "${foto.nome}".`);
      return;
    }
    descarregarImagemSegura(foto.nome, url);
    onShowFeedback?.(`A descarregar fotografia: ${foto.nome}`);
  };

  const handleBaixarTodasFotos = async (fotos: FotoExtraidaBalcao[]) => {
    const resolvidas = await resolveFotosParaUso(fotos);
    if (resolvidas.length === 0) {
      onShowFeedback?.('Não há fotografias disponíveis para download.');
      return;
    }
    for (let i = 0; i < resolvidas.length; i++) {
      descarregarImagemSegura(resolvidas[i].nome, resolvidas[i].url);
      if (i < resolvidas.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 180));
      }
    }
    onShowFeedback?.(`Download concluído de ${resolvidas.length} fotografia(s) separada(s).`);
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

      // Atualizar lista local com sinal de análise/encaminhamento e visibilidade conjunta garantida
      const updatedList = protocolos.map(p => {
        if (p.id === protocol.id || p.protocolo === protocol.protocolo) {
          return {
            ...p,
            direcaoDestinoId: destinoId,
            setorResponsavel: destinoNome,
            visivelAtendenteGeral: true,
            status: 'Encaminhado' as const,
            encaminhadoPorAtendente: true,
            analisadoPor: userNome || 'Atendente Balcão',
            analisadoEm: nowStr,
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

  // Resposta rápida conjunta (Atendente Geral ou Atendente da Direção) — atualiza protocolo e SMS com sinal de análise
  const handleEnviarRespostaRapida = (item: ItemDocumentoUnificado) => {
    const text = (replyTextMap[item.id] || '').trim();
    if (!text) {
      if (onShowFeedback) onShowFeedback('Por favor escreva uma mensagem de resposta.');
      return;
    }

    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    const operatorName = userNome || (isSectoral ? `Atendente (${direcaoNome || direcaoId})` : 'Atendente Geral');
    const normDir = isSectoral ? normalizeDirecaoId(direcaoId) : '';
    const rawCom = item.rawComunicado || item.linkedComunicado;
    const rawProt = item.rawProtocol;
    const targetDirId = rawProt?.direcaoDestinoId || rawCom?.direcaoOrigemId || (isSectoral ? normDir : 'admin_geral');
    const targetDirNome = rawProt?.setorResponsavel || rawCom?.direcaoOrigemNome || item.remetente || 'Direção Municipal';
    const senderDirId = isSectoral ? `atendente_setorial_${normDir}` : 'atendimento';
    const senderDirNome = isSectoral
      ? `Atendente Setorial (${direcaoNome || normDir})`
      : 'Balcão Único / Atendente Geral';

    if (rawProt) {
      const novoHist = [
        ...(rawProt.historicoTramitacao || []),
        {
          data: nowStr,
          acao: 'Analisado e Respondido pelo Atendimento',
          responsavel: operatorName,
          setor: senderDirNome,
          observacao: text
        }
      ];
      const updatedList = protocolos.map(p =>
        (p.id === rawProt.id || p.protocolo === rawProt.protocolo)
          ? {
              ...p,
              status: 'Respondido' as const,
              respostaOficial: text,
              respondidoPor: operatorName,
              dataResposta: nowStr,
              analisadoPor: operatorName,
              analisadoEm: nowStr,
              visivelAtendenteGeral: true,
              historicoTramitacao: novoHist
            }
          : p
      );
      saveStoredProtocols(updatedList);
      setProtocolos(updatedList);

      apiEditarProtocolo({
        id: rawProt.id,
        protocolo: rawProt.protocolo,
        status: 'Respondido',
        respostaOficial: text,
        respondidoPor: operatorName,
        dataResposta: nowStr,
        analisadoPor: operatorName,
        analisadoEm: nowStr,
        visivelAtendenteGeral: true,
        historicoTramitacao: novoHist
      }).catch(() => {});
    }

    if (rawCom) {
      const updatedComs = comunicados.map(c =>
        c.id === rawCom.id
          ? {
              ...c,
              status: 'Despachado' as const,
              analisadoPor: operatorName,
              analisadoEm: nowStr,
              despachoOficial: {
                data: nowStr,
                dataDespacho: nowStr,
                responsavel: operatorName,
                despachadoPor: operatorName,
                cargoDespachante: userCargo || senderDirNome,
                texto: text,
                despachoTexto: text
              }
            }
          : c
      );
      saveStoredComunicadosInstitucionais(updatedComs);
      setComunicados(updatedComs);
    }

    if (!rawProt) {
      addComunicadoInstitucional({
        protocolo: item.numero,
        assunto: `RE: ${item.titulo}`,
        mensagem: text,
        fluxo: 'atendente_para_admin',
        canal: 'sms',
        urgencia: 'Normal',
        remetenteNome: operatorName,
        remetenteCargo: userCargo || 'Técnico de Atendimento ao Munícipe',
        remetenteEmail: userEmail || 'atendimento@cacuaco.gov.ao',
        direcaoOrigemId: senderDirId,
        direcaoOrigemNome: senderDirNome,
        destinatarioTipo: targetDirId === 'admin_geral' ? 'admin_geral' : 'direcao',
        destinatarioNome: targetDirNome,
        direcaoDestinoId: targetDirId,
        direcaoDestinoNome: targetDirNome,
        visivelAtendenteGeral: true,
        analisadoPor: operatorName,
        analisadoEm: nowStr,
        protocoloOriginal: item.numero,
        tipoComunicado: 'Comunicação Oficial',
        smsEntregue: true,
        smsOperadora: 'Unitel',
        status: 'Enviado por SMS'
      });
    }

    logAuditEvent({
      utilizadorNome: operatorName,
      utilizadorEmail: userEmail || 'atendente@cacuaco.gov.ao',
      cargo: userCargo || 'Atendente Balcão Único',
      acao: 'RESPOSTA_COMUNICADO',
      modulo: 'atendimento',
      detalhes: `Resposta registada em ${item.numero} para ${item.remetente}: "${text}"`
    });

    addNotification({
      titulo: 'Resposta Registada no Processo',
      mensagem: `${operatorName} respondeu ao processo "${item.titulo}".`,
      tipo: 'documento'
    });

    setReplyTextMap(prev => ({ ...prev, [item.id]: '' }));
    setReplyingMap(prev => ({ ...prev, [item.id]: false }));
    if (onShowFeedback) {
      onShowFeedback(`Resposta registada e enviada com sucesso para ${item.remetente}.`);
    }
  };

  // Reencaminhamento integral da SMS (com escolha livre: munícipe, direções ou administração)
  const handleEnviarReencaminhamentoSms = async (item: ItemDocumentoUnificado) => {
    const modo = forwardSmsModeMap[item.id] || 'municipe';
    const textoCompleto = (forwardSmsTextMap[item.id] || '').trim();
    const telefoneDestino = (forwardSmsPhoneMap[item.id] || '').trim();
    const dirDestino = forwardSmsDirMap[item.id] || 'educacao';

    if (!textoCompleto) {
      onShowFeedback?.('Por favor, insira o conteúdo completo da SMS a reencaminhar.');
      return;
    }

    if (modo === 'municipe' && !telefoneDestino) {
      onShowFeedback?.('Informe o número de telefone do munícipe para envio da SMS.');
      return;
    }

    const normDir = isSectoral ? normalizeDirecaoId(direcaoId) : '';
    const senderDirId = isSectoral ? `atendente_setorial_${normDir}` : 'atendimento';
    const senderDirNome = isSectoral
      ? `Atendente Setorial (${direcaoNome || normDir})`
      : 'Balcão Único / Atendente Geral';

    let destinatarioTipo: 'admin_geral' | 'direcao' | 'atendente' = 'admin_geral';
    let destinatarioNome = 'Administração Municipal Geral';
    let direcaoDestinoId = 'admin_geral';
    let direcaoDestinoNome = 'Administração Geral';
    let destinoDescricao = 'Administração Geral';

    if (modo === 'municipe') {
      destinatarioTipo = 'atendente';
      destinatarioNome = `${item.rawProtocol?.cidadaoNome || item.remetente || 'Munícipe'} (${telefoneDestino})`;
      direcaoDestinoId = 'municipe_sms';
      direcaoDestinoNome = `SMS Munícipe (${telefoneDestino})`;
      destinoDescricao = `Munícipe (${telefoneDestino})`;
    } else if (modo === 'direcao') {
      destinatarioTipo = 'direcao';
      direcaoDestinoId = dirDestino;
      direcaoDestinoNome = getDestinoLabel(dirDestino);
      destinatarioNome = direcaoDestinoNome;
      destinoDescricao = direcaoDestinoNome;
    }

    const rawCom = item.rawComunicado;
    const rawProt = item.rawProtocol;
    const nowStr = new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

    addComunicadoInstitucional({
      protocolo: item.numero,
      protocoloOriginal: rawCom?.protocoloOriginal || rawProt?.protocolo || item.numero,
      assunto: `[REENCAMINHAMENTO SMS] ${item.titulo}`,
      mensagem: textoCompleto,
      fluxo: 'atendente_para_admin',
      canal: 'sms',
      urgencia: (item.prioridade === 'Urgente' || item.prioridade === 'Alta') ? 'Prioritária' : 'Normal',
      remetenteNome: userNome || senderDirNome,
      remetenteCargo: userCargo || 'Técnico de Atendimento ao Munícipe',
      remetenteEmail: userEmail || 'atendimento@cacuaco.gov.ao',
      direcaoOrigemId: senderDirId,
      direcaoOrigemNome: senderDirNome,
      destinatarioTipo,
      destinatarioNome,
      direcaoDestinoId,
      direcaoDestinoNome,
      tipoComunicado: 'SMS Reencaminhada na Íntegra',
      documentoPdf: rawCom?.fichaOficialPdf || rawProt?.fichaOficialPdf || rawCom?.documentoPdf || rawProt?.documentoPdf,
      fichaOficialPdf: rawCom?.fichaOficialPdf || rawProt?.fichaOficialPdf,
      documentoAnexo: rawCom?.documentoAnexo || rawProt?.documentoAnexo,
      anexos: rawProt?.anexos || rawCom?.anexos,
      fotoUrl: item.fotoUrl,
      cidadaoNome: rawProt?.cidadaoNome || rawCom?.cidadaoNome || item.remetente,
      cidadaoTelefone: telefoneDestino || rawProt?.cidadaoTelefone || rawCom?.cidadaoTelefone,
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: telefoneDestino || undefined,
      status: 'Enviado por SMS'
    });

    if (rawProt) {
      const novoHist = [
        ...(rawProt.historicoTramitacao || []),
        {
          data: nowStr,
          acao: `SMS Completa Reencaminhada para ${destinoDescricao}`,
          responsavel: userNome || 'Atendente Balcão',
          setor: senderDirNome,
          observacao: textoCompleto
        }
      ];
      const updatedList = protocolos.map(p =>
        (p.id === rawProt.id || p.protocolo === rawProt.protocolo)
          ? { ...p, historicoTramitacao: novoHist }
          : p
      );
      saveStoredProtocols(updatedList);
      setProtocolos(updatedList);
      apiEditarProtocolo({
        id: rawProt.id,
        protocolo: rawProt.protocolo,
        historicoTramitacao: novoHist
      }).catch(() => {});
    }

    logAuditEvent({
      utilizadorNome: userNome || 'Atendente Balcão',
      utilizadorEmail: userEmail || 'atendente@cacuaco.gov.ao',
      cargo: userCargo || 'Atendente Balcão Único',
      acao: 'REENCAMINHAMENTO_SMS_COMPLETA',
      modulo: 'atendimento',
      detalhes: `SMS completa do protocolo ${item.numero} reencaminhada para ${destinoDescricao}`
    });

    addNotification({
      titulo: 'SMS Reencaminhada na Íntegra',
      mensagem: `A mensagem completa de "${item.numero}" foi reencaminhada para ${destinoDescricao}.`,
      tipo: 'documento'
    });

    setForwardSmsOpenMap(prev => ({ ...prev, [item.id]: false }));
    onShowFeedback?.(`SMS completa reencaminhada com sucesso para ${destinoDescricao}.`);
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
  const handleAbrirDocAnexo = async (item: ItemDocumentoUnificado, specificAnexo?: PdfAttachmentInput) => {
    const anexos = specificAnexo ? [specificAnexo] : getAnexosDoItemBalcao(item);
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

            const anexosItem = getAnexosDoItemBalcao(item);
            const ent = item.dadosCriacaoEntidade;
            const stLow = (item.status || '').toLowerCase();
            const isEnc = stLow === 'encaminhado' || Boolean(item.rawProtocol?.encaminhadoPorAtendente);
            const isAnalisadoOuRespondido = Boolean(
              item.analisadoPor ||
              item.rawProtocol?.respostaOficial ||
              stLow.includes('respond') ||
              stLow.includes('despach') ||
              stLow.includes('conclu') ||
              stLow.includes('valid') ||
              stLow.includes('aprov') ||
              stLow.includes('convoc')
            );

            let sinalTexto = 'Aguarda Análise';
            let sinalClasses = 'bg-slate-100 text-slate-600 border-slate-200';
            if (isEnc && item.analisadoPor) {
              sinalTexto = `Encaminhado por ${item.analisadoPor.split('(')[0].trim()} para ${item.destinatario}`;
              sinalClasses = 'bg-amber-50 text-amber-800 border-amber-200';
            } else if (isEnc) {
              sinalTexto = `Encaminhado para ${item.destinatario}`;
              sinalClasses = 'bg-amber-50 text-amber-800 border-amber-200';
            } else if (isAnalisadoOuRespondido) {
              const autor = item.analisadoPor ? ` por ${item.analisadoPor.split('(')[0].trim()}` : '';
              sinalTexto = `Já Analisado${autor}`;
              sinalClasses = 'bg-emerald-50 text-emerald-800 border-emerald-200';
            }

            return (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 hover:border-slate-300 transition-all shadow-2xs space-y-2.5"
              >
                {/* Cabeçalho: Código, Título, Estado e Sinal de Análise/Encaminhamento */}
                <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#1054A3] tabular-nums">
                        {item.numero}
                      </span>
                      <span className="text-[11px] text-slate-400">·</span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.categoriaLabel}
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                      {item.titulo}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${sinalClasses}`}>
                      {sinalTexto}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      {item.status}
                    </span>
                  </div>
                </div>

                {/* VISÃO MINIMIZADA: Linha compacta De • Para • Data */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-600">
                  <span>De: <strong className="text-slate-900 font-semibold">{item.remetente}</strong></span>
                  <span className="text-slate-300">•</span>
                  <span>Para: <strong className="text-slate-800 font-semibold">{item.destinatario}</strong></span>
                  <span className="text-slate-300">•</span>
                  <span className="font-mono tabular-nums text-slate-500">{item.dataHora}</span>
                </div>

                {/* BASE DA SMS: Botões Separados de PDF + Fotografias + Ações */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {item.rawProtocol?.dadosCriacaoEntidade && (
                      <button
                        type="button"
                        onClick={() => setSelectedFichaModal(item.rawProtocol!)}
                        className="px-2.5 py-1 bg-[#1054A3] hover:bg-blue-800 text-white text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                        title="Visualizar Ficha Institucional responsiva completa com identidade da Direção"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Ver Ficha</span>
                      </button>
                    )}

                    {/* Botão exclusivo da Ficha Oficial em PDF (nunca fundido com anexos) */}
                    <button
                      type="button"
                      onClick={() => handleBaixarFichaOficial(item)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-[#1054A3] text-xs font-semibold rounded-md border border-slate-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                      title="Abrir ou descarregar exclusivamente a Ficha Oficial timbrada em PDF"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#1054A3]" />
                      <span>Ficha Oficial</span>
                    </button>

                    {/* Botões individuais e separados para cada PDF/Anexo enviado pelo utente */}
                    {anexosItem.map((anx, anxIdx) => (
                      <button
                        key={`${item.id}-btn-anx-${anxIdx}`}
                        type="button"
                        onClick={() => handleAbrirDocAnexo(item, anx)}
                        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-md border border-amber-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                        title={`Abrir ou descarregar em separado: ${anx.nome}`}
                      >
                        <FileDown className="w-3.5 h-3.5 text-amber-700" />
                        <span>{anexosItem.length > 1 ? `Doc. Anexo ${anxIdx + 1}` : 'Doc. Anexo'}</span>
                      </button>
                    ))}

                    {item.fotos.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleAbrirVisorFotos(item, 0)}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold rounded-md border border-indigo-200 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                        title={`Ver e descarregar todas as ${item.fotos.length} imagem(ns) apenas em formato de imagem`}
                      >
                        <Camera className="w-3.5 h-3.5 text-indigo-700" />
                        <span>{item.fotos.length === 1 ? 'Imagem (1)' : `Imagens (${item.fotos.length})`}</span>
                      </button>
                    )}
                  </div>

                  {/* Ações Operacionais */}
                  <div className="flex items-center gap-1.5 flex-wrap">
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

                    <button
                      type="button"
                      onClick={() => toggleReplying(item.id)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md border flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                        isReplying 
                          ? 'bg-blue-50 text-[#1054A3] border-blue-300' 
                          : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300'
                      }`}
                      title="Analisar e responder ao remetente"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
                      <span>Responder</span>
                    </button>

                    {canForwardSmsItem(item) && (
                      <button
                        type="button"
                        onClick={() => toggleForwardSms(item)}
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md border flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs ${
                          forwardSmsOpenMap[item.id]
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                        }`}
                        title="Reencaminhar a SMS completa para munícipe, direções ou administração"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Reencaminhar SMS</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      aria-expanded={isExpanded}
                      className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-600 text-xs font-medium rounded-md border border-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                      title={isExpanded ? 'Minimizar detalhes completos' : 'Maximizar detalhes completos'}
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

                {/* PAINEL DE REENCAMINHAMENTO INTEGRAL DA SMS */}
                {forwardSmsOpenMap[item.id] && (
                  <div className="pt-2 border-t border-emerald-100 mt-2 space-y-3 animate-in fade-in duration-150 bg-emerald-50/50 p-3.5 rounded-lg border border-emerald-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-emerald-900 uppercase flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-700" />
                        Reencaminhar SMS na Íntegra ({item.numero})
                      </span>
                      <span className="text-[10px] text-emerald-700 font-medium">
                        Escolha livremente o destinatário e envie todo o texto completo
                      </span>
                    </div>

                    {/* Escolha Livre do Destinatário */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setForwardSmsModeMap(prev => ({ ...prev, [item.id]: 'municipe' }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          (forwardSmsModeMap[item.id] || 'municipe') === 'municipe'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Munícipe (Telefone)
                      </button>
                      <button
                        type="button"
                        onClick={() => setForwardSmsModeMap(prev => ({ ...prev, [item.id]: 'direcao' }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          forwardSmsModeMap[item.id] === 'direcao'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Direção Municipal
                      </button>
                      <button
                        type="button"
                        onClick={() => setForwardSmsModeMap(prev => ({ ...prev, [item.id]: 'admin_geral' }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                          forwardSmsModeMap[item.id] === 'admin_geral'
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        Administração Geral
                      </button>
                    </div>

                    {(forwardSmsModeMap[item.id] || 'municipe') === 'municipe' && (
                      <div>
                        <label className="text-[10px] font-bold text-slate-700 uppercase block mb-1">
                          Número de Telefone do Munícipe *
                        </label>
                        <input
                          type="tel"
                          placeholder="Ex: +244 923 000 000"
                          value={forwardSmsPhoneMap[item.id] || ''}
                          onChange={(e) => setForwardSmsPhoneMap(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-800 focus:outline-none focus:border-emerald-700"
                        />
                      </div>
                    )}

                    {forwardSmsModeMap[item.id] === 'direcao' && (
                      <div>
                        <label className="text-[10px] font-bold text-slate-700 uppercase block mb-1">
                          Selecionar Direção Destinatária *
                        </label>
                        <select
                          value={forwardSmsDirMap[item.id] || 'educacao'}
                          onChange={(e) => setForwardSmsDirMap(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-800 focus:outline-none focus:border-emerald-700"
                        >
                          <option value="educacao">Direção de Educação</option>
                          <option value="saude">Direção de Saúde</option>
                          <option value="promocao">Direção de Promoção Económica e Comércio</option>
                          <option value="social">Direção de Ação Social e Solidariedade</option>
                          <option value="transportes">Direção de Transportes</option>
                          <option value="cultura">Direção de Cultura, Turismo, Juventude e Desportos</option>
                          <option value="energia">Direção de Energia e Águas</option>
                          <option value="obras">Direção de Obras e Infraestruturas</option>
                          <option value="agricultura">Direção de Agricultura e Pescas</option>
                          <option value="fiscalizacao">Direção de Fiscalização</option>
                          <option value="ambiente">Direção de Ambiente</option>
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="text-[10px] font-bold text-slate-700 uppercase block mb-1">
                        Texto Completo da SMS (Sem Cortes):
                      </label>
                      <textarea
                        rows={4}
                        value={forwardSmsTextMap[item.id] || ''}
                        onChange={(e) => setForwardSmsTextMap(prev => ({ ...prev, [item.id]: e.target.value }))}
                        className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg text-slate-800 leading-relaxed focus:outline-none focus:border-emerald-700"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setForwardSmsOpenMap(prev => ({ ...prev, [item.id]: false }))}
                        className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer hover:bg-slate-50"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEnviarReencaminhamentoSms(item)}
                        className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Reencaminhar SMS Completa</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* PAINEL EXPANSÍVEL DE CONTEÚDO, DADOS DO FORMULÁRIO, NOTAS E TODAS AS FOTOS SEPARADAS */}
                {isExpanded && (
                  <div className="pt-2.5 border-t border-slate-100 mt-2 text-xs text-slate-700 space-y-3 animate-in fade-in duration-150">
                    {/* Dados Estruturados do Formulário */}
                    {(item.cidadaoTelefone || item.cidadaoEmail || item.distritoBairro || ent || item.rawProtocol?.respostaOficial || item.linkedComunicado?.despachoOficial?.texto || item.rawComunicado?.despachoOficial?.texto) && (
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2 text-[11px]">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                          Dados Estruturados do Formulário
                        </span>

                        {(item.cidadaoTelefone || item.cidadaoEmail || item.distritoBairro) && (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
                            {item.cidadaoTelefone && (
                              <span>Telefone: <strong className="text-slate-800 font-mono tabular-nums">{item.cidadaoTelefone}</strong></span>
                            )}
                            {item.cidadaoEmail && (
                              <span>E-mail: <strong className="text-slate-800">{item.cidadaoEmail}</strong></span>
                            )}
                            {item.distritoBairro && (
                              <span>Localização: <strong className="text-slate-800">{item.distritoBairro}</strong></span>
                            )}
                          </div>
                        )}

                        {ent && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 pt-1.5 border-t border-slate-200/70">
                            <div>
                              <span className="text-slate-500">Entidade: </span>
                              <strong className="text-slate-900">{ent.nomeEntidade}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500">Categoria: </span>
                              <strong className="text-slate-800">{ent.categoria || ent.nivelEnsinoOuEspecialidade || ent.tipoEntidade}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500">Responsável: </span>
                              <strong className="text-slate-800">{ent.responsavelNome || item.remetente}</strong>
                            </div>
                            {ent.nif && (
                              <div>
                                <span className="text-slate-500">NIF / Alvará: </span>
                                <strong className="text-slate-800 font-mono tabular-nums">{ent.nif}</strong>
                              </div>
                            )}
                            {ent.indicadorPrincipal?.valor && (
                              <div>
                                <span className="text-slate-500">{ent.indicadorPrincipal.rotulo}: </span>
                                <strong className="text-slate-800 tabular-nums">{ent.indicadorPrincipal.valor}</strong>
                              </div>
                            )}
                            {Array.isArray(ent.camposEspecificos) && ent.camposEspecificos.map((ce) => (
                              <div key={ce.chave} title={`${ce.label}: ${ce.valor}`}>
                                <span className="text-slate-500">{ce.label}: </span>
                                <strong className="text-slate-800">{ce.valor}</strong>
                              </div>
                            ))}
                          </div>
                        )}

                        {(item.rawProtocol?.respostaOficial || item.linkedComunicado?.despachoOficial?.texto || item.rawComunicado?.despachoOficial?.texto) && (
                          <div className="pt-1.5 border-t border-emerald-200/70 text-emerald-900">
                            <span className="font-bold">Parecer / Resposta: </span>
                            <span>
                              {item.rawProtocol?.respostaOficial || item.linkedComunicado?.despachoOficial?.texto || item.rawComunicado?.despachoOficial?.texto}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {item.mensagem && (
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Conteúdo:</span>
                        <p className="italic text-slate-800 whitespace-pre-line leading-relaxed">
                          "{item.mensagem}"
                        </p>
                      </div>
                    )}

                    {(() => {
                      const entExp = item.dadosCriacaoEntidade;
                      const servsExp: string[] = Array.isArray(entExp?.cursosOuServicos)
                        ? entExp!.cursosOuServicos
                        : Array.isArray((entExp as any)?.servicos)
                          ? (entExp as any).servicos
                          : [];
                      const infrasExp: string[] = Array.isArray(entExp?.infraestruturas) ? entExp!.infraestruturas : [];
                      if (servsExp.length === 0 && infrasExp.length === 0) return null;
                      return (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                          {servsExp.length > 0 && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Serviços Oferecidos pela Instituição</span>
                              <ul className="space-y-0.5 text-xs text-slate-800 list-disc list-inside">
                                {servsExp.map((s, idx) => (
                                  <li key={idx}>{s}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {infrasExp.length > 0 && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Infraestruturas e Recursos Disponíveis</span>
                              <ul className="space-y-0.5 text-xs text-slate-800 list-disc list-inside">
                                {infrasExp.map((inf, idx) => (
                                  <li key={idx}>{inf}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Grelha Separada com Todas as Fotos (Fale Connosco e Requerimento Oficial) */}
                    {item.fotos.length > 0 && (
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold text-slate-800 uppercase flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-[#1054A3]" />
                            <span>Fotografias Anexadas em Separado ({item.fotos.length})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleBaixarTodasFotos(item.fotos)}
                            className="px-2.5 py-1 bg-[#1054A3] hover:bg-blue-800 text-white text-[11px] font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Descarregar Todas ({item.fotos.length})</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                          {item.fotos.map((foto, fIdx) => {
                            const src = foto.url || resolvedPhotoUrls[foto.id] || '';
                            return (
                              <div
                                key={foto.id}
                                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col shadow-2xs"
                              >
                                <div
                                  onClick={() => handleAbrirVisorFotos(item, fIdx)}
                                  className="aspect-video bg-slate-100 relative overflow-hidden cursor-pointer group"
                                >
                                  {src ? (
                                    <img
                                      src={src}
                                      alt={foto.nome}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-slate-400 text-[10px] font-medium">
                                      A carregar...
                                    </div>
                                  )}
                                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-bold">
                                    {foto.categoria}
                                  </span>
                                </div>
                                <div className="p-2 flex flex-col gap-1.5 flex-1 justify-between">
                                  <span className="text-[10px] font-semibold text-slate-700 truncate" title={foto.nome}>
                                    {foto.nome}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleAbrirVisorFotos(item, fIdx)}
                                      className="flex-1 py-1 px-1.5 bg-slate-100 hover:bg-blue-50 text-[#1054A3] text-[10px] font-bold rounded inline-flex items-center justify-center gap-1 cursor-pointer"
                                      title="Ver foto ampliada"
                                    >
                                      <Eye className="w-3 h-3" />
                                      <span>Ampliar</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleBaixarFotoIndividual(foto)}
                                      className="py-1 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded inline-flex items-center justify-center gap-1 cursor-pointer border border-emerald-200"
                                      title="Descarregar esta fotografia"
                                    >
                                      <Download className="w-3 h-3" />
                                      <span>Baixar</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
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

      {/* MODAL DE VISOR AMPLIADO DE FOTOGRAFIAS SEPARADAS (COM NAVEGAÇÃO E DOWNLOAD) */}
      {selectedPhotoModal && selectedPhotoModal.fotos.length > 0 && (() => {
        const currentFoto = selectedPhotoModal.fotos[selectedPhotoModal.index] || selectedPhotoModal.fotos[0];
        const total = selectedPhotoModal.fotos.length;
        return (
          <div 
            onClick={() => setSelectedPhotoModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs cursor-pointer"
          >
            <div 
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150 cursor-default flex flex-col max-h-[90vh]"
            >
              <div className="bg-[#1054A3] text-white p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-blue-200 block">
                    {currentFoto.categoria} • Foto {selectedPhotoModal.index + 1} de {total}
                  </span>
                  <span className="font-bold text-xs truncate block">{selectedPhotoModal.titulo}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBaixarFotoIndividual(currentFoto)}
                    className="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    title="Descarregar esta fotografia"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Descarregar</span>
                  </button>
                  {total > 1 && (
                    <button
                      type="button"
                      onClick={() => handleBaixarTodasFotos(selectedPhotoModal.fotos)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      title="Descarregar todas as fotografias"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Todas ({total})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoModal(null)}
                    className="p-1.5 hover:bg-white/20 rounded-lg text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="relative p-3 bg-slate-900 flex items-center justify-center flex-1 min-h-[300px]">
                {total > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPhotoModal(prev =>
                        prev ? { ...prev, index: (prev.index - 1 + total) % total } : null
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/55 hover:bg-black/80 text-white rounded-full cursor-pointer transition-colors"
                    title="Foto Anterior"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                <img
                  src={currentFoto.url}
                  alt={currentFoto.nome}
                  className="max-h-[60vh] w-auto max-w-full object-contain rounded-lg shadow-xs"
                />

                {total > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPhotoModal(prev =>
                        prev ? { ...prev, index: (prev.index + 1) % total } : null
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/55 hover:bg-black/80 text-white rounded-full cursor-pointer transition-colors"
                    title="Próxima Foto"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}
              </div>

              {total > 1 && (
                <div className="p-2.5 bg-slate-100 border-t border-slate-200 flex items-center gap-2 overflow-x-auto">
                  {selectedPhotoModal.fotos.map((f, idx) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedPhotoModal(prev => (prev ? { ...prev, index: idx } : null))}
                      className={`relative w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                        idx === selectedPhotoModal.index ? 'border-[#1054A3] ring-2 ring-blue-200' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={f.url} alt={f.nome} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* MODAL DA FICHA INSTITUCIONAL RESPONSIVA */}
      {selectedFichaModal && (
        <div
          onClick={() => setSelectedFichaModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl my-auto max-h-[92vh] overflow-y-auto rounded-2xl animate-in zoom-in-95 duration-150"
          >
            <FichaInstitucionalResponsiva
              dados={normalizarProtocoloParaFicha(selectedFichaModal)}
              onDownloadPdf={() => {
                const opts = converterProtocoloParaPdfOptions(selectedFichaModal);
                const cleanNum = (selectedFichaModal.protocolo || 'PROC').replace(/[^a-zA-Z0-9_-]/g, '_');
                descarregarSomenteFichaOficial(opts, `Ficha_Oficial_${cleanNum}.pdf`);
                onShowFeedback?.(`A descarregar Ficha Oficial (${selectedFichaModal.protocolo})`);
              }}
              onClose={() => setSelectedFichaModal(null)}
            />
          </div>
        </div>
      )}

    </div>
  );
};
