import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText, Plus, X, Search, Paperclip,
  CheckCircle2, AlertCircle, Clock, ChevronDown,
  ChevronUp, ChevronLeft, ChevronRight, ArrowRight, ShieldCheck, Download,
  Mail, ClipboardList, Shield, Landmark, Lock, Edit3, MessageSquare,
  Building2, GraduationCap, Globe, Smartphone, FileDown, Eye, Image as ImageIcon,
} from 'lucide-react';
import {
  ComunicadoInstitucional
} from '../../types';
import {
  getStoredComunicadosInstitucionais,
  saveStoredComunicadosInstitucionais,
  addComunicadoInstitucional,
  despacharComunicadoInstitucional,
  getStoredProtocols,
  saveStoredProtocols,
  convocarCidadaoParaAssinatura,
  markAllSmsAsRead,
  sincronizarComunicadosComFirestore,
  sincronizarProtocolosComFirestore,
  CitizenProtocol
} from '../../data/municipalStore';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { isPhpBackendActive } from '../../services/phpApiClient';
import { LISTA_DIRECOES_MUNICIPAIS, getDestinatariosPermitidosEnvio, matchesProtocolToDirecao, isMatchingDirecaoId, normalizeDirecaoId } from '../../utils/rbac';
import { usePagination } from '../../hooks/usePagination';
import { PaginationControls } from '../common/PaginationControls';
import { 
  descarregarPdfSeguro, 
  descarregarSomenteFichaOficial,
  descarregarAnexosEnviados,
  descarregarImagemSegura,
  converterProtocoloParaPdfOptions, 
  converterComunicadoParaPdfOptions,
  obterAnexosEnviadosProtocolo,
  obterAnexosEnviadosComunicado,
  extrairFotosItemBalcao,
  FotoExtraidaBalcao,
  PdfDocumentOptions,
  PdfAttachmentInput
} from '../../utils/pdfDocumentGenerator';
import { resolverDataUrlDocumento } from '../../utils/attachmentStorage';
import { apiEditarProtocolo } from '../../services/apiConfig';
import { deduplicateProtocols, sortByArrivalOrder, parseArrivalTimestamp, normalizeProtocolCode, getProtocolDeduplicationKey } from '../../utils/protocolDeduplication';

interface AdminComunicacoesSMSProps {
  direcaoFiltroId?: string;
  direcaoNome?: string;
  onShowFeedback?: (msg: string) => void;
  userRole?: string;
  userEmail?: string;
  userNome?: string;
  userCargo?: string;
  userInstituicoesIds?: string[];
  userInstituicaoDesignada?: string;
  initialTab?: 'interno' | 'protocolos';
}

// PDF padrão em Base64 para download/visualização direta
const SAMPLE_PDF_DATA_URL = 'data:application/pdf;base64,JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL0NyZWF0b3IgKFBvcnRhbCBNdW5pY2lwYWwgZGUgQ2FjdWFjbyAtIEFkbWluaXN0cmHDp8OjbyBNdW5pY2lwYWwpCi9Qcm9kdWNlciAoR292ZXJubyBkZSBBbmdvbGEpCi9UaXRsZSAoRG9jdW1lbnRvIE9maWNpYWwgQWRtaW5pc3RyYXRpdm8pCj4+CmVuZG9iagoxIDAgb2JqCjw8Ci9UeXBlIC9DYXRhbG9nCi9QYWdlcyAyIDAgUgo+PgplbmRvYmoKMiAwIG9iago8PAovVHlwZSAvUGFnZXMKL0tpZHMgWzMgMCBSXQovQ291bnQgMQo+PgplbmRvYmoKMyAwIG9iago8PAovVHlwZSAvUGFnZQovUGFyZW50IDIgMCBSCi9NZWRpYUJveCBbMCAwIDU5NSA4NDJdCi9Db250ZW50cyA1IDAgUgovUmVzb3VyY2VzIDw8Ci9Gb250IDw8Ci9GMSA2IDAgUgo+Pgo+Pgo+PgplbmRvYmoKNiAwIG9iago8PAovVHlwZSAvRm9udAovU3VidHlwZSAvVHlwZTEKL0Jhc2VGb250IC9IZWx2ZXRpY2EKL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcKPj4KZW5kb2JqCjUgMCBvYmoKPDwKL0xlbmd0aCAxNzUKPj4Kc3RyZWFtCkJUCi9GMSAxNCBUZgoxIDAgMCAxIDUwIDc3MCBUbQooUkVQw5pCTElDQSBERSBBTkdPTEEgLSBHT1ZFUk5PIExPQ0FMKSBUagowIC0yNSBUZAovRjEgMTIgVGYKKEFETUlOSVNUSkHDh8ODTyBNVU5JQ0lQQUwgREUgQ0FDVUFDTykgVGoKMCAtMzAgVGMKKERvY3VtZW50byBPZmljaWFsIGRlIEV4cGVkaWVudGUgZSBDb211bmljYcOnw6NvKSBUagpFVAplbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA3CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDEzNSAwMDAwMCBuIAowMDAwMDAwMTg0IDAwMDAwIG4gCjAwMDAwMDAyMzUgMDAwMDAgbiAKMDAwMDAwMDAxNSAwMDAwMCBuIAowMDAwMDAwNDI5IDAwMDAwIG4gCjAwMDAwMDAzMzYgMDAwMDAgbiAKdHJhaWxlcgo8PAovU2l6ZSA3Ci9Sb290IDEgMCBSCj4+CnN0YXJ0eHJlZgo2NTQKJSVFT0Y=';

// Tipo unificado para exibição minimalista
interface DocumentoProtocoloItem {
  id: string;
  tipoFluxo: 'interno' | 'protocolo_utente';
  protocoloNum: string;
  titulo: string;
  cidadaoNome?: string;
  cidadaoTelefone?: string;
  distritoBairro?: string;
  dataHora: string;
  remetenteNome: string;
  remetenteCargo?: string;
  destinatarioNome: string;
  atendenteNome?: string;
  analisadoPor?: string;
  analisadoEm?: string;
  dadosCriacaoEntidade?: CitizenProtocol['dadosCriacaoEntidade'];
  mensagem: string;
  status: string;
  statusColor: 'yellow' | 'green' | 'blue' | 'slate';
  statusLabel: string;
  documentoPdf?: {
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };
  documentoAnexo?: {
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };
  fichaOficialPdf?: {
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };
  fotoUrl?: string;
  fotos?: FotoExtraidaBalcao[];
  nomeEntidade?: string;
  despachoOficial?: {
    texto?: string;
    responsavel?: string;
    data?: string;
  };
  rawComunicado?: ComunicadoInstitucional;
  rawProtocol?: CitizenProtocol;
}

const extractCanonicalProtocolKeyFromText = (...candidates: Array<string | undefined | null>): string => {
  for (const raw of candidates) {
    if (!raw) continue;
    const match = raw.match(/(?:PROT|CMPC)-\d{4}-\d+/i);
    if (match) {
      const norm = normalizeProtocolCode(match[0]);
      if (norm) return norm;
    }
  }
  for (const raw of candidates) {
    if (!raw) continue;
    const norm = normalizeProtocolCode(raw);
    if (norm) return norm;
  }
  return '';
};

export const AdminComunicacoesSMS: React.FC<AdminComunicacoesSMSProps> = ({
  direcaoFiltroId,
  direcaoNome,
  onShowFeedback,
  userRole = 'admin_geral',
  userEmail = 'admin.geral@cacuaco.gov.ao',
  userNome = 'Administrador Geral',
  userCargo = 'Administrador Geral Municipal',
  userInstituicoesIds,
  userInstituicaoDesignada,
  initialTab
}) => {
  const isAdminPlataforma = userRole === 'admin_plataforma' || userRole === 'gestor_conteudo';

  // Aba ativa principal: 'interno' | 'protocolos'
  const [activeWorkflowTab, setActiveWorkflowTab] = useState<'interno' | 'protocolos'>(
    initialTab || (isAdminPlataforma ? 'interno' : 'interno')
  );

  useEffect(() => {
    if (initialTab) {
      setActiveWorkflowTab(initialTab);
    }
  }, [initialTab]);
  
  // Lista de Comunicados e Protocolos
  const [comunicados, setComunicados] = useState<ComunicadoInstitucional[]>([]);
  const [citizenProtocols, setCitizenProtocols] = useState<CitizenProtocol[]>([]);
  
  // Controle de expansão de notas/comentários por item ID (a entidade só vê se clicar)
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  // Filtro de pesquisa
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modais
  const [showModalNovoEnvio, setShowModalNovoEnvio] = useState<boolean>(false);
  const [showModalDespacho, setShowModalDespacho] = useState<boolean>(false);
  const [selectedItemForDespacho, setSelectedItemForDespacho] = useState<DocumentoProtocoloItem | null>(null);
  const [despachoTexto, setDespachoTexto] = useState<string>('');
  const [novoStatus, setNovoStatus] = useState<string>('Despachado');
  const [selectedPhotoModal, setSelectedPhotoModal] = useState<{ fotos: FotoExtraidaBalcao[]; index: number; titulo: string } | null>(null);

  // Modal Convocatória para Assinatura Presencial (Notificação SMS e E-mail)
  const [showModalConvocar, setShowModalConvocar] = useState<boolean>(false);
  const [convItem, setConvItem] = useState<DocumentoProtocoloItem | null>(null);
  const [convData, setConvData] = useState<string>('');
  const [convHorario, setConvHorario] = useState<string>('09:30');
  const [convLocal, setConvLocal] = useState<string>('Gabinete de Atendimento e Licenciamento – Edifício Sede da Administração Municipal de Cacuaco');
  const [convDocs, setConvDocs] = useState<string>('B.I. original do promotor/requerente, Cópia do NIF, Parecer técnico de vistoria, 2 Fotografias tipo passe');
  const [convParecer, setConvParecer] = useState<string>('Processo de licenciamento analisado e deferido favoravelmente. Convocado para comparecer na administração municipal com os documentos originais para assinatura presencial do termo e levantamento da licença.');
  const [convNotificarSms, setConvNotificarSms] = useState<boolean>(true);
  const [convNotificarEmail, setConvNotificarEmail] = useState<boolean>(true);
  const [convEmail, setConvEmail] = useState<string>('');

  // Formulário de Novo Envio
  const [formWorkflowTipo, setFormWorkflowTipo] = useState<'interno' | 'protocolo_utente'>('interno');
  const [formDestinatario, setFormDestinatario] = useState<string>('educacao');
  const [formAssunto, setFormAssunto] = useState<string>('');
  const [formCidadaoNome, setFormCidadaoNome] = useState<string>('');
  const [formAtendenteNome, setFormAtendenteNome] = useState<string>('Maria João (Atendente Balcão Único)');
  const [formMensagem, setFormMensagem] = useState<string>('');
  const [formPdf, setFormPdf] = useState<{ id?: string; nome: string; tamanho: string; dataUrl: string } | null>(null);
  const [formDocAnexo, setFormDocAnexo] = useState<{ id?: string; nome: string; tamanho: string; dataUrl: string } | null>(null);
  const [formError, setFormError] = useState<string>('');
  const [modalActionError, setModalActionError] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string>('');

  // Obter destinos permitidos pelas regras municipais
  const destinatariosPermitidosInfo = useMemo(() => {
    return getDestinatariosPermitidosEnvio({
      nivel: userRole,
      direcaoId: direcaoFiltroId,
      direcaoNome,
      instituicaoDesignada: userInstituicaoDesignada,
      instituicoesIds: userInstituicoesIds,
      cargo: userCargo
    });
  }, [userRole, direcaoFiltroId, direcaoNome, userInstituicaoDesignada, userInstituicoesIds, userCargo]);

  // Sincronizar o destinatário padrão se não for válido para o perfil
  useEffect(() => {
    if (destinatariosPermitidosInfo.locked) {
      setFormDestinatario(destinatariosPermitidosInfo.defaultDestinoId);
    } else if (!destinatariosPermitidosInfo.options.some(o => o.id === formDestinatario)) {
      setFormDestinatario(destinatariosPermitidosInfo.defaultDestinoId);
    }
  }, [destinatariosPermitidosInfo, formDestinatario]);

  // Carregar dados
  const loadData = () => {
    const coms = getStoredComunicadosInstitucionais();
    setComunicados(coms);
    const prots = getStoredProtocols();
    setCitizenProtocols(prots);
  };

  useEffect(() => {
    // Ao clicar e abrir a aba/módulo de Mensagens SMS, todas as mensagens não lidas são marcadas como lidas automaticamente
    markAllSmsAsRead();
    loadData();

    // Sincronização remota inicial com o Firestore (apenas quando modo PHP está desativado)
    if (!isPhpBackendActive()) {
      sincronizarComunicadosComFirestore().then(coms => {
        setComunicados(coms);
      }).catch(() => {});

      sincronizarProtocolosComFirestore().then(prots => {
        setCitizenProtocols(prots);
      }).catch(() => {});
    }

    // Escuta em tempo real do Cloud Firestore (desativada quando backend PHP está ativo)
    let unsubComunicados = () => {};
    let unsubProtocolos = () => {};
    if (!isPhpBackendActive()) {
      try {
        unsubComunicados = onSnapshot(collection(db, 'comunicados_institucionais'), (snapshot) => {
          if (snapshot.empty) {
            setComunicados([]);
            saveStoredComunicadosInstitucionais([]);
          } else {
            const list = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as ComunicadoInstitucional));
            setComunicados(list);
            saveStoredComunicadosInstitucionais(list);
          }
        }, (err) => console.warn('Erro ao escutar comunicados em tempo real:', err));
      } catch {}

      try {
        unsubProtocolos = onSnapshot(collection(db, 'protocolos'), (snapshot) => {
          if (snapshot.empty) {
            setCitizenProtocols([]);
            saveStoredProtocols([]);
          } else {
            const localMap = new Map(getStoredProtocols().map(lp => [getProtocolDeduplicationKey(lp), lp]));
            const rawList = snapshot.docs.map(docSnap => {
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
            const list = deduplicateProtocols(rawList);
            setCitizenProtocols(list);
            saveStoredProtocols(list);
          }
        }, (err) => console.warn('Erro ao escutar protocolos em tempo real:', err));
      } catch {}
    }

    window.addEventListener('cacuaco_comunicados_changed', loadData);
    window.addEventListener('municipal_protocols_changed', loadData);
    return () => {
      unsubComunicados();
      unsubProtocolos();
      window.removeEventListener('cacuaco_comunicados_changed', loadData);
      window.removeEventListener('municipal_protocols_changed', loadData);
    };
  }, []);

  // Alternar visualização da nota/SMS (clique para expandir/ocultar)
  const toggleNote = (id: string) => {
    setExpandedNotes(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // Upload do ficheiro PDF
  // Upload do ficheiro PDF
  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormError('Por favor anexe um ficheiro em formato PDF (.pdf).');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setFormError('O ficheiro selecionado ultrapassa o limite de 15 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      const tamanho = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` 
        : `${Math.round(file.size / 1024)} KB`;

      const docId = `pdf-sms-${Date.now()}`;
      setFormPdf({
        id: docId,
        nome: file.name,
        tamanho,
        dataUrl
      });

      try {
        const { salvarAnexoNoStorage } = await import('../../utils/attachmentStorage');
        await salvarAnexoNoStorage({
          id: docId,
          nome: file.name,
          tamanho,
          tamanhoBytes: file.size,
          tipoMime: 'application/pdf',
          dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT'),
          origem: 'admin_comunicacoes_sms'
        });
      } catch (errStorage) {
        console.warn('Aviso ao persistir anexo PDF no storage:', errStorage);
      }
    };
    reader.readAsDataURL(file);
  };

  // Upload dos Documentos Pessoais & Anexos do Utente (BI, NIF, Comprovativos, etc.)
  const handleDocAnexoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      setFormError('Os documentos pessoais do utente ultrapassam o limite de 20 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      const tamanho = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` 
        : `${Math.round(file.size / 1024)} KB`;

      const docId = `doc-utente-${Date.now()}`;
      setFormDocAnexo({
        id: docId,
        nome: file.name,
        tamanho,
        dataUrl
      });

      try {
        const { salvarAnexoNoStorage } = await import('../../utils/attachmentStorage');
        await salvarAnexoNoStorage({
          id: docId,
          nome: file.name,
          tamanho,
          tamanhoBytes: file.size,
          tipoMime: file.type || 'application/pdf',
          dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT'),
          origem: 'protocolo_utente_anexos'
        });
      } catch (errStorage) {
        console.warn('Aviso ao persistir documentos do utente:', errStorage);
      }
    };
    reader.readAsDataURL(file);
  };

  const getAnexosDoItem = (item: DocumentoProtocoloItem): PdfAttachmentInput[] => {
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

  const resolveFotosSms = async (fotos: FotoExtraidaBalcao[]): Promise<FotoExtraidaBalcao[]> => {
    const out: FotoExtraidaBalcao[] = [];
    for (const f of fotos) {
      let url = f.url || '';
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

  const handleAbrirGaleriaFotos = async (item: DocumentoProtocoloItem, startIdx = 0) => {
    const rawFotos = item.fotos && item.fotos.length > 0
      ? item.fotos
      : extrairFotosItemBalcao(item.rawProtocol, item.rawComunicado);
    const resolvidas = await resolveFotosSms(rawFotos);
    if (resolvidas.length === 0) {
      onShowFeedback?.('Nenhuma imagem disponível para visualização neste registo.');
      return;
    }
    setSelectedPhotoModal({
      fotos: resolvidas,
      index: Math.min(Math.max(0, startIdx), resolvidas.length - 1),
      titulo: item.nomeEntidade || item.titulo
    });
  };

  const handleBaixarFotoSms = async (foto: FotoExtraidaBalcao) => {
    let url = foto.url || '';
    if (!url && foto.anexoId) {
      try {
        url = (await resolverDataUrlDocumento({ id: foto.anexoId, dataUrl: '', nome: foto.nome })) || '';
      } catch {}
    }
    if (!url) {
      onShowFeedback?.(`Não foi possível descarregar a imagem "${foto.nome}".`);
      return;
    }
    await descarregarImagemSegura(foto.nome, url);
    onShowFeedback?.(`A descarregar imagem: ${foto.nome}`);
  };

  const handleBaixarTodasFotosSms = async (fotos: FotoExtraidaBalcao[]) => {
    const resolvidas = await resolveFotosSms(fotos);
    if (resolvidas.length === 0) {
      onShowFeedback?.('Não há imagens disponíveis para download.');
      return;
    }
    for (let i = 0; i < resolvidas.length; i++) {
      await descarregarImagemSegura(resolvidas[i].nome, resolvidas[i].url);
      if (i < resolvidas.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 180));
      }
    }
    onShowFeedback?.(`Download concluído de ${resolvidas.length} imagem(ns).`);
  };

  // Download direto de um anexo ou ficha oficial quando chamado pelos modais internos
  const handleDownloadPdf = async (
    pdf: { nome: string; dataUrl?: string; id?: string },
    rawProtocol?: CitizenProtocol,
    rawComunicado?: ComunicadoInstitucional
  ) => {
    try {
      const anexos = rawProtocol
        ? obterAnexosEnviadosProtocolo(rawProtocol)
        : rawComunicado
          ? obterAnexosEnviadosComunicado(rawComunicado)
          : [pdf];

      if (anexos.length > 0) {
        const res = await descarregarAnexosEnviados(anexos);
        if (res.baixados > 0) {
          onShowFeedback?.(`A descarregar documento enviado: ${res.nomes.join(', ')}...`);
          return;
        }
      }

      const options: PdfDocumentOptions = rawProtocol
        ? converterProtocoloParaPdfOptions(rawProtocol)
        : rawComunicado
          ? converterComunicadoParaPdfOptions(rawComunicado, 'Administração Municipal')
          : {
              titulo: 'FICHA OFICIAL DE DOCUMENTO ADMINISTRATIVO',
              numeroProtocolo: pdf.nome.replace(/\.pdf$/i, ''),
              assunto: pdf.nome,
              mensagem: 'Documento oficial emitido ou tramitado no Painel Administrativo de Cacuaco.',
              setorResponsavel: 'Administração Municipal de Cacuaco',
              status: 'Registado'
            };

      const numLimpo = (options.numeroProtocolo || 'DOC').replace(/[^a-zA-Z0-9_-]/g, '_');
      descarregarSomenteFichaOficial(options, `Ficha_Oficial_${numLimpo}.pdf`);
      onShowFeedback?.(`A descarregar Ficha Oficial "Ficha_Oficial_${numLimpo}.pdf"...`);
    } catch (err) {
      console.warn('Erro ao descarregar PDF:', err);
      descarregarPdfSeguro(pdf.nome, pdf.dataUrl);
    }
  };

  // Download exclusivo da Ficha Oficial Municipal (apenas os dados do formulário timbrado, sem misturar anexos)
  const handleDownloadFichaOficial = (item: DocumentoProtocoloItem) => {
    const cleanNum = (item.protocoloNum || 'PROT').replace(/[^a-zA-Z0-9_-]/g, '_');
    const nome = `Ficha_Oficial_${cleanNum}.pdf`;

    let options: PdfDocumentOptions | undefined = item.rawProtocol
      ? converterProtocoloParaPdfOptions(item.rawProtocol)
      : undefined;

    if (!options && item.rawComunicado) {
      options = converterComunicadoParaPdfOptions(item.rawComunicado, 'Administração Municipal');
    }

    if (!options) {
      options = {
        titulo: 'FICHA OFICIAL DE ATENDIMENTO AO MUNÍCIPE',
        numeroProtocolo: item.protocoloNum,
        cidadaoNome: item.cidadaoNome || item.remetenteNome || 'Munícipe / Solicitante',
        distrito: 'Cacuaco',
        bairro: 'Vila Sede',
        assunto: item.titulo,
        mensagem: item.mensagem || 'Documento registado na Administração Municipal de Cacuaco.',
        dataSubmissao: item.dataHora,
        setorResponsavel: item.destinatarioNome || 'Administração Municipal',
        status: item.statusLabel || item.status || 'Recebido',
        despachoOficial: item.despachoOficial
      };
    }

    descarregarSomenteFichaOficial(options, nome);
    if (onShowFeedback) {
      onShowFeedback(`A descarregar Ficha Oficial (${nome})...`);
    }
  };

  // Download exclusivo do(s) documento(s) original(is) enviado(s) pelo munícipe/requerente (nunca substitui pela Ficha Oficial)
  const handleDownloadDocEnviado = async (item: DocumentoProtocoloItem, specificAnexo?: PdfAttachmentInput) => {
    const anexos = specificAnexo ? [specificAnexo] : getAnexosDoItem(item);
    if (anexos.length === 0) {
      onShowFeedback?.('Nenhum documento anexo foi encontrado neste processo.');
      return;
    }

    const res = await descarregarAnexosEnviados(anexos);
    if (res.baixados > 0) {
      onShowFeedback?.(
        res.baixados === 1
          ? `A descarregar documento enviado: ${res.nomes[0]}...`
          : `A descarregar ${res.baixados} documentos enviados: ${res.nomes.join(', ')}...`
      );
    } else {
      onShowFeedback?.(
        `Aviso: o ficheiro anexado "${anexos[0]?.nome || 'documento'}" não possui conteúdo disponível nesta sessão.`
      );
    }
  };



  // Submissão do Documento / Protocolo
  const handleSubmitEnvio = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formAssunto.trim()) {
      setFormError('Por favor preencha o assunto ou título.');
      return;
    }

    if (formWorkflowTipo === 'protocolo_utente' && !formCidadaoNome.trim()) {
      setFormError('Por favor informe o nome do munícipe requerente.');
      return;
    }

    setIsSending(true);

    const matchedOpt = destinatariosPermitidosInfo.options.find(o => o.id === formDestinatario);
    let destNome = matchedOpt ? matchedOpt.nome : 'Direção Municipal';
    let destTipo: any = matchedOpt ? matchedOpt.destinatarioTipo : 'direcao';

    if (!matchedOpt) {
      const foundDir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === formDestinatario);
      if (foundDir) {
        destNome = foundDir.nome;
      } else if (formDestinatario === 'admin_geral') {
        destNome = 'Administração Municipal (Gabinete do Administrador Geral)';
        destTipo = 'admin_geral';
      } else if (formDestinatario === 'admin_auxiliar') {
        destNome = 'Admin Técnico (Gestão de Contas & Retificações)';
        destTipo = 'admin_adjunto';
      } else if (formDestinatario === 'admin_plataforma' || formDestinatario === 'gestor_conteudo') {
        destNome = 'Administrador da Plataforma Digital';
        destTipo = 'admin_plataforma';
      } else if (formDestinatario === 'secretaria_geral' || formDestinatario === 'atendente_geral') {
        destNome = 'Secretaria Geral';
        destTipo = 'atendente';
      } else if (formDestinatario.startsWith('atendente_setorial_')) {
        destNome = `Atendente Setorial (${destNome})`;
        destTipo = 'atendente';
      }
    }

    const finalPdf = formPdf || {
      nome: `${formAssunto.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30) || 'Oficio'}.pdf`,
      tamanho: '1.45 MB',
      dataUrl: SAMPLE_PDF_DATA_URL
    };

    setTimeout(() => {
      const isAdmin = userRole === 'admin_geral' || userRole === 'administrador' || userRole === 'superadmin';
      const isOrigemAdmin = !direcaoFiltroId || isAdmin;
      const isInstitution = 
        userRole === 'coordenador_instituicao' ||
        userRole === 'gestor_instituicao' ||
        userRole === 'operador_institucional' ||
        userRole === 'operador' ||
        Boolean(userInstituicaoDesignada && !direcaoFiltroId);
      const isParaConteudo = formDestinatario === 'admin_plataforma' || formDestinatario === 'gestor_conteudo';
      const isParaEscola = destTipo === 'escola';

      const dirDestinoIdFinal = isParaConteudo 
        ? 'conteudo' 
        : (formDestinatario === 'secretaria_geral' || formDestinatario === 'atendente_geral')
          ? 'atendimento'
          : formDestinatario.startsWith('atendente_setorial_')
            ? formDestinatario.replace('atendente_setorial_', '')
            : formDestinatario;

      if (formWorkflowTipo === 'protocolo_utente') {
        // Registo de protocolo de utente triado pelo atendente
        addComunicadoInstitucional({
          assunto: formAssunto.trim(),
          mensagem: formMensagem.trim() || 'Requerimento com documentação conferida e validada no atendimento.',
          fluxo: 'atendente_para_admin',
          canal: 'oficio_pdf',
          urgencia: 'Normal',
          remetenteNome: formAtendenteNome,
          remetenteCargo: 'Atendente Balcão Único',
          remetenteEmail: userEmail,
          direcaoOrigemId: 'balcao_unico',
          direcaoOrigemNome: 'Balcão Único do Cidadão',
          destinatarioTipo: destTipo,
          destinatarioNome: destNome,
          direcaoDestinoId: dirDestinoIdFinal,
          direcaoDestinoNome: destNome,
          tipoComunicado: 'Ofício de Solicitação',
          cidadaoNome: formCidadaoNome.trim(),
          atendenteOrigemNome: formAtendenteNome.split('(')[0].trim(),
          protocoloOriginal: `2026/${Math.floor(100 + Math.random() * 900)}`,
          documentoPdf: finalPdf,
          documentoAnexo: formDocAnexo || undefined,
          status: 'Recebido'
        });
      } else {
        // Envio direto interno entre Direções, Instituições, Operadores e Administração
        let fluxoFinal: any = 'direcao_para_direcao';
        if (isInstitution) {
          if (isParaConteudo) {
            fluxoFinal = 'instituicao_para_portal';
          } else if (formDestinatario.includes('atendente')) {
            fluxoFinal = 'escola_para_atendente';
          } else {
            fluxoFinal = 'escola_para_direcao';
          }
        } else if (isOrigemAdmin) {
          fluxoFinal = 'admin_para_direcao';
        } else if (formDestinatario === 'admin_geral' || formDestinatario === 'admin_plataforma' || formDestinatario === 'gestor_conteudo' || formDestinatario === 'secretaria_geral' || formDestinatario.includes('atendente')) {
          fluxoFinal = 'direcao_para_admin';
        } else if (destTipo === 'escola') {
          fluxoFinal = 'direcao_para_escola';
        }

        const remetenteOrigemId = isInstitution 
          ? (userInstituicaoDesignada || 'instituicao')
          : (isOrigemAdmin ? 'admin_geral' : (direcaoFiltroId || 'direcao'));

        const remetenteOrigemNome = isInstitution
          ? (userInstituicaoDesignada || userCargo || 'Instituição Municipal')
          : (isOrigemAdmin 
              ? 'Administração Municipal de Cacuaco (Gabinete do Administrador Geral)' 
              : (direcaoNome || userCargo || 'Direção Municipal'));

        addComunicadoInstitucional({
          assunto: formAssunto.trim(),
          mensagem: formMensagem.trim() || (isParaConteudo ? 'Solicitação de publicação de notícia/conteúdo oficial no portal municipal.' : 'Documento oficial enviado para despacho administrativo.'),
          fluxo: fluxoFinal,
          canal: isParaConteudo ? 'sms' : 'oficio_pdf',
          urgencia: 'Normal',
          remetenteNome: remetenteOrigemNome,
          remetenteCargo: userCargo || (isAdminPlataforma ? 'Administrador da Plataforma Digital' : (isOrigemAdmin ? 'Administração Municipal' : 'Direção Municipal')),
          remetenteEmail: userEmail,
          direcaoOrigemId: remetenteOrigemId,
          direcaoOrigemNome: remetenteOrigemNome,
          destinatarioTipo: destTipo,
          destinatarioNome: destNome,
          direcaoDestinoId: dirDestinoIdFinal,
          direcaoDestinoNome: destNome,
          tipoComunicado: isParaConteudo ? 'SMS de Solicitação' : (isParaEscola ? 'Ofício de Solicitação' : 'Relatório Periódico'),
          documentoPdf: finalPdf,
          documentoAnexo: formDocAnexo || undefined,
          smsEntregue: true,
          smsOperadora: 'Unitel',
          status: isParaConteudo ? 'Enviado por SMS' : 'Recebido'
        });
      }

      setIsSending(false);
      setShowModalNovoEnvio(false);

      setFormAssunto('');
      setFormCidadaoNome('');
      setFormMensagem('');
      setFormPdf(null);
      setFormDocAnexo(null);
      loadData();

      const msg = formWorkflowTipo === 'protocolo_utente'
        ? `Protocolo de ${formCidadaoNome} e respetivos documentos validados e encaminhados com sucesso para ${destNome}!`
        : (formDestinatario === 'admin_plataforma' || formDestinatario === 'gestor_conteudo')
          ? `Pedido de publicação e SMS enviados com sucesso para o Administrador da Plataforma Digital!`
          : `Documento "${formAssunto}" enviado com sucesso para ${destNome}!`;

      setFeedbackSuccess(msg);
      setTimeout(() => setFeedbackSuccess(''), 5000);
      if (onShowFeedback) {
        onShowFeedback(msg);
      }
    }, 400);
  };

  // Abrir Modal de Convocatória Presencial
  const handleOpenConvocar = (item: DocumentoProtocoloItem) => {
    setConvItem(item);
    setModalActionError('');
    const d = new Date();
    d.setDate(d.getDate() + 3);
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    setConvData(`${dia}/${mes}/${ano}`);
    setConvHorario('09:30');
    setConvLocal('Gabinete de Atendimento e Licenciamento – Edifício Sede da Administração Municipal de Cacuaco');
    setConvDocs('B.I. original do promotor/requerente, Cópia do NIF, Parecer técnico de vistoria, 2 Fotografias tipo passe');
    setConvParecer('Processo de licenciamento analisado e deferido favoravelmente. Convocado para comparecer na administração municipal com os documentos originais para assinatura presencial do termo e levantamento da licença.');
    setConvEmail(item.rawProtocol?.cidadaoEmail || '');
    setConvNotificarSms(true);
    setConvNotificarEmail(Boolean(item.rawProtocol?.cidadaoEmail));
    setShowModalConvocar(true);
  };

  // Submeter Convocatória Oficial por SMS e/ou E-mail
  const handleSalvarConvocar = (e: React.FormEvent) => {
    e.preventDefault();
    setModalActionError('');
    if (!convItem) return;
    if (!convData.trim()) {
      setModalActionError('Por favor, indique a Data Marcada para Comparecência.');
      return;
    }
    if (!convHorario.trim()) {
      setModalActionError('Por favor, indique o Horário de Atendimento.');
      return;
    }
    if (!convLocal.trim()) {
      setModalActionError('Por favor, indique o Gabinete / Local de Atendimento.');
      return;
    }
    if (convNotificarEmail && !convEmail.trim()) {
      setModalActionError('Por favor, informe o endereço de E-mail do munícipe ou desmarque a opção de E-mail.');
      return;
    }

    const protId = convItem.rawProtocol?.id || convItem.rawProtocol?.protocolo || convItem.protocoloNum;
    const res = convocarCidadaoParaAssinatura(
      {
        protocoloId: protId,
        dataComparência: convData.trim(),
        horario: convHorario.trim(),
        localGabinete: convLocal.trim(),
        documentosNecessarios: convDocs.trim(),
        parecerDespacho: convParecer.trim(),
        enviarSms: convNotificarSms,
        enviarEmail: convNotificarEmail,
        emailDestino: convEmail.trim()
      },
      userNome,
      userCargo,
      userEmail
    );

    setShowModalConvocar(false);
    setConvItem(null);
    loadData();

    const canais: string[] = [];
    if (convNotificarSms) canais.push('SMS');
    if (convNotificarEmail && convEmail) canais.push('E-mail');
    const canaisTxt = canais.length > 0 ? ` (${canais.join(' & ')})` : '';

    const msg = res.success 
      ? `Convocatória oficial emitida e notificação${canaisTxt} enviada com sucesso para o munícipe!`
      : `Erro ao emitir convocatória: ${res.message}`;
    setFeedbackSuccess(msg);
    setTimeout(() => setFeedbackSuccess(''), 5000);
    if (onShowFeedback) onShowFeedback(msg);
  };

  // Abrir Modal de Despacho / Publicação
  const handleOpenDespacho = (item: DocumentoProtocoloItem) => {
    setSelectedItemForDespacho(item);
    setModalActionError('');
    setDespachoTexto(item.despachoOficial?.texto || '');
    setNovoStatus(
      isAdminPlataforma
        ? 'Publicado'
        : (item.status === 'Despachado' ? 'Despachado' : 'Despachado')
    );
    setShowModalDespacho(true);
  };

  // Guardar Despacho / Publicação Editorial
  const handleSalvarDespacho = (e: React.FormEvent) => {
    e.preventDefault();
    setModalActionError('');
    if (!selectedItemForDespacho) return;
    if (!despachoTexto.trim()) {
      setModalActionError('Por favor, preencha o parecer ou despacho antes de confirmar.');
      return;
    }

    // Se for Comunicado Institucional
    if (selectedItemForDespacho.rawComunicado) {
      despacharComunicadoInstitucional(
        selectedItemForDespacho.rawComunicado.id,
        despachoTexto.trim(),
        userNome,
        novoStatus as any,
        userCargo || (isAdminPlataforma ? 'Administrador da Plataforma Digital' : 'Administração Municipal')
      );
    }

    // Se for Protocolo de Munícipe
    if (selectedItemForDespacho.rawProtocol) {
      const all = getStoredProtocols();
      const pIdx = all.findIndex(p => p.id === selectedItemForDespacho.rawProtocol?.id || p.protocolo === selectedItemForDespacho.rawProtocol?.protocolo);
      if (pIdx !== -1) {
        const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
        const p = all[pIdx];
        p.status = novoStatus as any;
        p.respostaOficial = despachoTexto.trim();
        p.respondidoPor = `${userNome} (${userCargo})`;
        p.dataResposta = nowStr;
        p.analisadoPor = `${userNome} (${userCargo})`;
        p.analisadoEm = nowStr;
        p.visivelAtendenteGeral = true;
        p.historicoTramitacao = [
          ...(p.historicoTramitacao || []),
          {
            data: nowStr,
            acao: `Despacho Administrativo: ${novoStatus}`,
            responsavel: `${userNome} (${userCargo})`,
            setor: p.setorResponsavel || 'Administração Municipal',
            observacao: despachoTexto.trim()
          }
        ];

        all[pIdx] = p;
        saveStoredProtocols(all);

        apiEditarProtocolo({
          protocolo: p.protocolo,
          status: p.status,
          respostaOficial: p.respostaOficial,
          respondidoPor: p.respondidoPor,
          analisadoPor: p.analisadoPor,
          analisadoEm: p.analisadoEm,
          visivelAtendenteGeral: true,
          historicoTramitacao: p.historicoTramitacao
        }).catch(err => console.warn('Aviso ao sincronizar protocolo com Firestore:', err));

        // Enviar notificação oficial por SMS para o munícipe
        try {
          const smsMensagem = `ADM. MUNICIPAL DE CACUACO: Prezado(a) ${p.cidadaoNome}, o seu requerimento (${p.protocolo}) foi despachado: "${despachoTexto.trim()}". Estado: ${novoStatus}. Atendimento: 923 000 000.`;
          addComunicadoInstitucional({
            protocolo: p.protocolo,
            fluxo: 'direcao_para_admin',
            canal: 'sms',
            urgencia: 'Normal',
            remetenteNome: userNome,
            remetenteCargo: userCargo || 'Administração Municipal',
            remetenteEmail: userEmail,
            destinatarioTipo: 'todos',
            destinatarioNome: `${p.cidadaoNome} (Munícipe)`,
            destinatarioTelefone: p.cidadaoTelefone,
            direcaoDestinoId: normalizeDirecaoId(p.direcaoDestinoId || p.setorResponsavel || 'administracao') || 'administracao',
            direcaoDestinoNome: p.setorResponsavel || 'Administração Municipal de Cacuaco',
            tipoComunicado: 'SMS de Notificação de Protocolo',
            assunto: `DESPACHO: ${p.protocolo} - ${p.assunto}`,
            mensagem: smsMensagem,
            documentoPdf: p.dadosCriacaoEntidade?.documentoPdf || p.documentoPdf,
            cidadaoNome: p.cidadaoNome,
            cidadaoTelefone: p.cidadaoTelefone,
            cidadaoBairro: p.bairro,
            protocoloOriginal: p.protocolo,
            visivelAtendenteGeral: true,
            analisadoPor: `${userNome} (${userCargo})`,
            analisadoEm: nowStr,
            smsEntregue: true,
            smsOperadora: 'Unitel',
            smsNumeroDestino: p.cidadaoTelefone,
            status: 'Enviado por SMS',
            despachoOficial: {
              texto: despachoTexto.trim(),
              responsavel: userNome,
              cargoDespachante: userCargo || 'Administração Municipal',
              data: new Date().toLocaleDateString('pt-PT')
            }
          });
        } catch (err) {
          console.warn('Aviso ao enviar SMS de despacho:', err);
        }
      }
    }

    setShowModalDespacho(false);
    setSelectedItemForDespacho(null);
    loadData();

    const msg = isAdminPlataforma
      ? 'Publicação / Resposta editorial registada com sucesso no portal!'
      : 'Despacho administrativo registado com sucesso!';
    setFeedbackSuccess(msg);
    setTimeout(() => setFeedbackSuccess(''), 5000);
    if (onShowFeedback) {
      onShowFeedback(msg);
    }
  };

  // Mapear dados unificados com deduplicação e ordenação por ordem de chegada
  const unifiedItems: DocumentoProtocoloItem[] = useMemo(() => {
    const list: DocumentoProtocoloItem[] = [];
    const seenProtocolKeys = new Set<string>();

    // 1. Deduplicar protocolos
    const uniqueProtocols = deduplicateProtocols(citizenProtocols);

    // 2. Protocolos de Munícipes (CitizenProtocols do balcão/portal)
    uniqueProtocols.forEach(p => {
      const pKey = normalizeProtocolCode(p.protocolo || p.id);
      if (pKey) seenProtocolKeys.add(pKey);

      const atendenteTramit = p.historicoTramitacao?.find(h => 
        h.acao.toLowerCase().includes('triagem') || 
        h.responsavel.toLowerCase().includes('atendente') ||
        h.responsavel.toLowerCase().includes('balcão')
      );
      const atendenteNome = atendenteTramit ? atendenteTramit.responsavel : 'Atendimento Digital ao Munícipe';

      const isConvocado = p.status === 'Convocado para Assinatura' || Boolean(p.dadosConvocatoria?.dataComparência);
      const isDespachado = p.status === 'Respondido' || p.status === 'Concluído' || isConvocado;
      const statusLabel = isConvocado
        ? 'Convocado p/ Assinatura (SMS)'
        : isDespachado
        ? 'Despachado'
        : `Encaminhado para ${p.setorResponsavel || 'Direção Competente'}`;

      const pdfNome = p.dadosCriacaoEntidade?.documentoPdf?.nome || p.documentoPdf?.nome || p.anexos?.[0]?.nomeOriginal || `Ficha_Oficial_${p.protocolo.replace(/\//g, '_')}.pdf`;
      const pdfDataUrl = p.dadosCriacaoEntidade?.documentoPdf?.dataUrl || p.documentoPdf?.dataUrl || p.anexos?.[0]?.urlPreview || '';
      const pdfTamanho = p.dadosCriacaoEntidade?.documentoPdf?.tamanho || p.documentoPdf?.tamanho || p.anexos?.[0]?.tamanhoFormatado || '1.24 MB';

      const isSamplePdfData = (url?: string) =>
        !url ||
        url.length < 1500 ||
        url.includes('JVBERi0xLjQKJcTl8uXrp/Og0MTGC');

      const entPdf = p.dadosCriacaoEntidade?.documentoPdf;
      const nonFichaEntPdf = entPdf && !entPdf.nome.toLowerCase().includes('ficha') && !isSamplePdfData(entPdf.dataUrl)
        ? entPdf
        : undefined;
      const nonFichaProtPdf = p.documentoPdf && !p.documentoPdf.nome.toLowerCase().includes('ficha') && !isSamplePdfData(p.documentoPdf.dataUrl)
        ? p.documentoPdf
        : undefined;

      const docAnexo = p.documentoAnexo || (p.anexos && p.anexos.length > 0 ? {
        nome: p.anexos[0].nomeOriginal,
        tamanho: p.anexos[0].tamanhoFormatado,
        dataUrl: p.anexos[0].urlPreview,
        dataUpload: p.dataSubmissao
      } : (nonFichaEntPdf || nonFichaProtPdf));

      const fichaOficial = p.fichaOficialPdf || {
        nome: `Ficha_Oficial_${p.protocolo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
        tamanho: '1.25 MB'
      };

      const fotosExtraidas = extrairFotosItemBalcao(p, undefined);
      const fotoEstabelecimento = fotosExtraidas[0]?.url || p.fotoUrl || p.dadosCriacaoEntidade?.foto_url || p.dadosCriacaoEntidade?.imagens?.[0];
      const nomeEnt = p.dadosCriacaoEntidade?.nomeEntidade || p.dadosCriacaoEntidade?.nome;
      const distritoBairro = [p.distrito, p.bairro].filter(Boolean).join(' • ');

      list.push({
        id: `cp-${p.id}`,
        tipoFluxo: 'protocolo_utente',
        protocoloNum: p.protocolo.replace(/^PROT-/, ''),
        titulo: p.assunto,
        cidadaoNome: p.cidadaoNome,
        cidadaoTelefone: p.cidadaoTelefone,
        distritoBairro,
        dataHora: p.dataSubmissao,
        remetenteNome: p.cidadaoNome,
        destinatarioNome: p.setorResponsavel || 'Direção Competente',
        atendenteNome,
        analisadoPor: p.analisadoPor || p.encaminhadoPor || p.respondidoPor,
        analisadoEm: p.analisadoEm || p.dataEncaminhamento || p.dataResposta,
        dadosCriacaoEntidade: p.dadosCriacaoEntidade,
        mensagem: p.mensagem,
        status: p.status,
        statusColor: isConvocado ? 'green' : (isDespachado ? 'green' : 'yellow'),
        statusLabel,
        documentoPdf: {
          nome: pdfNome,
          tamanho: pdfTamanho,
          dataUrl: pdfDataUrl
        },
        documentoAnexo: docAnexo,
        fichaOficialPdf: fichaOficial,
        fotoUrl: fotoEstabelecimento,
        fotos: fotosExtraidas,
        nomeEntidade: nomeEnt,
        despachoOficial: p.respostaOficial ? {
          texto: p.respostaOficial,
          responsavel: p.respondidoPor,
          data: p.dataResposta
        } : undefined,
        rawProtocol: p
      });
    });

    // 3. Comunicados e Documentos Internos / Protocolos de Atendente (unificados sem duplicação)
    comunicados.forEach(c => {
      const isUtente = Boolean(c.cidadaoNome || c.fluxo === 'atendente_para_admin' || c.tipoComunicado === 'SMS Munícipe Redirecionada' || c.tipoComunicado === 'SMS de Cadastramento Comercial' || c.tipoComunicado === 'SMS de Notificação de Protocolo');
      const protNum = c.protocoloOriginal || c.protocolo?.replace(/^SMS-ATEND-/, '') || c.numeroOficio;
      const protKey = extractCanonicalProtocolKeyFromText(c.protocoloOriginal, c.protocolo, c.numeroOficio, c.assunto);

      // Unificar na mesma SMS/cartão sempre que o código canónico já existir (evita SMS duplicados)
      if (protKey && seenProtocolKeys.has(protKey)) {
        const existing = list.find(item =>
          extractCanonicalProtocolKeyFromText(item.protocoloNum, item.rawProtocol?.protocolo, item.titulo) === protKey
        );
        if (existing) {
          if (c.direcaoDestinoNome && (!existing.destinatarioNome || existing.destinatarioNome === 'Direção Competente')) {
            existing.destinatarioNome = c.direcaoDestinoNome;
          }
          if (c.despachoOficial && !existing.despachoOficial) {
            existing.despachoOficial = {
              texto: c.despachoOficial.despachoTexto || c.despachoOficial.texto,
              responsavel: c.despachoOficial.despachadoPor || c.despachoOficial.responsavel,
              data: c.despachoOficial.dataDespacho || c.despachoOficial.data
            };
          }
          if (!existing.analisadoPor && (c.analisadoPor || c.despachoOficial?.despachadoPor || c.despachoOficial?.responsavel)) {
            existing.analisadoPor = c.analisadoPor || c.despachoOficial?.despachadoPor || c.despachoOficial?.responsavel;
            existing.analisadoEm = c.analisadoEm || c.despachoOficial?.dataDespacho || c.despachoOficial?.data;
          }
          if (!existing.rawComunicado) {
            existing.rawComunicado = c;
          }
          if (!existing.documentoAnexo && c.documentoAnexo) {
            existing.documentoAnexo = c.documentoAnexo;
          }
          if (!existing.fichaOficialPdf && c.fichaOficialPdf) {
            existing.fichaOficialPdf = c.fichaOficialPdf;
          }
          if (!existing.fotoUrl && c.fotoUrl) {
            existing.fotoUrl = c.fotoUrl;
          }
          const mergedFotos = extrairFotosItemBalcao(existing.rawProtocol, c);
          if (mergedFotos.length > (existing.fotos?.length || 0)) {
            existing.fotos = mergedFotos;
          }
          if (!existing.cidadaoTelefone && (c.cidadaoTelefone || c.remetenteTelefone)) {
            existing.cidadaoTelefone = c.cidadaoTelefone || c.remetenteTelefone;
          }
        }
        return;
      }

      if (protKey) seenProtocolKeys.add(protKey);

      const analisadoPorCom = c.analisadoPor || c.despachoOficial?.despachadoPor || c.despachoOficial?.responsavel;
      const analisadoEmCom = c.analisadoEm || c.despachoOficial?.dataDespacho || c.despachoOficial?.data;
      const fotosCom = extrairFotosItemBalcao(undefined, c);

      if (isUtente) {
        const isDespachado = c.status === 'Despachado';
        const statusLabel = isDespachado
          ? 'Despachado'
          : `Encaminhado para ${c.direcaoDestinoNome || 'Direção'}`;

        list.push({
          id: `com-${c.id}`,
          tipoFluxo: 'protocolo_utente',
          protocoloNum: protNum,
          titulo: c.assunto.replace(/^SMS URGENTE REDIRECIONADA:\s*/i, '').replace(/^SMS REDIRECIONADA:\s*/i, ''),
          cidadaoNome: c.cidadaoNome || 'Munícipe de Cacuaco',
          cidadaoTelefone: c.cidadaoTelefone || c.remetenteTelefone || c.destinatarioTelefone,
          distritoBairro: c.cidadaoBairro,
          dataHora: `${c.dataEnvio}${c.horaEnvio ? `, ${c.horaEnvio}` : ''}`,
          remetenteNome: c.cidadaoNome || c.remetenteNome,
          destinatarioNome: c.direcaoDestinoNome,
          atendenteNome: c.atendenteOrigemNome ? `${c.atendenteOrigemNome} (Atendente Balcão Único)` : c.remetenteNome,
          analisadoPor: analisadoPorCom,
          analisadoEm: analisadoEmCom,
          mensagem: c.mensagem || 'Requerimento com documentação conferida.',
          status: c.status,
          statusColor: isDespachado ? 'green' : 'yellow',
          statusLabel,
          documentoPdf: c.documentoPdf || {
            nome: `Processo_${c.numeroOficio.replace(/\//g, '_')}.pdf`,
            tamanho: '1.20 MB',
            dataUrl: SAMPLE_PDF_DATA_URL
          },
          documentoAnexo: c.documentoAnexo || (c.documentoPdf && !c.documentoPdf.nome.toLowerCase().includes('ficha') && !c.documentoPdf.nome.toLowerCase().includes('oficio_') && c.documentoPdf.dataUrl && c.documentoPdf.dataUrl.length >= 1500 && !c.documentoPdf.dataUrl.includes('JVBERi0xLjQKJcTl8uXrp/Og0MTGC') ? c.documentoPdf : undefined),
          fichaOficialPdf: c.fichaOficialPdf || {
            nome: `Ficha_Oficial_${protNum.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
            tamanho: '1.25 MB'
          },
          fotoUrl: fotosCom[0]?.url || c.fotoUrl,
          fotos: fotosCom,
          despachoOficial: c.despachoOficial ? {
            texto: c.despachoOficial.despachoTexto || c.despachoOficial.texto,
            responsavel: c.despachoOficial.despachadoPor || c.despachoOficial.responsavel,
            data: c.despachoOficial.dataDespacho || c.despachoOficial.data
          } : undefined,
          rawComunicado: c
        });
      } else {
        // Envio Direto (Interno)
        const isDespachado = c.status === 'Despachado';
        const statusLabel = isDespachado ? 'Despachado' : c.status;
        const internalAnexo = c.documentoAnexo || (
          c.documentoPdf &&
          !c.documentoPdf.nome.toLowerCase().includes('ficha') &&
          c.documentoPdf.dataUrl &&
          c.documentoPdf.dataUrl.length >= 1500 &&
          !c.documentoPdf.dataUrl.includes('JVBERi0xLjQKJcTl8uXrp/Og0MTGC')
            ? c.documentoPdf
            : undefined
        );

        list.push({
          id: `com-int-${c.id}`,
          tipoFluxo: 'interno',
          protocoloNum: c.protocolo || c.numeroOficio,
          titulo: c.assunto,
          cidadaoTelefone: c.cidadaoTelefone || c.remetenteTelefone || c.destinatarioTelefone,
          distritoBairro: c.cidadaoBairro,
          dataHora: `${c.dataEnvio}${c.horaEnvio ? `, ${c.horaEnvio}` : ''}`,
          remetenteNome: c.direcaoOrigemNome || c.remetenteNome,
          remetenteCargo: c.remetenteCargo,
          destinatarioNome: c.destinatarioNome || c.direcaoDestinoNome,
          analisadoPor: analisadoPorCom,
          analisadoEm: analisadoEmCom,
          mensagem: c.mensagem || 'Comunicação oficial interna expedida.',
          status: c.status,
          statusColor: isDespachado ? 'green' : 'blue',
          statusLabel,
          documentoPdf: c.documentoPdf || {
            nome: `Oficio_${c.numeroOficio.replace(/\//g, '_')}.pdf`,
            tamanho: '1.45 MB',
            dataUrl: SAMPLE_PDF_DATA_URL
          },
          documentoAnexo: internalAnexo,
          fichaOficialPdf: c.fichaOficialPdf || {
            nome: `Ficha_Oficial_${(c.protocolo || c.numeroOficio).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
            tamanho: '1.25 MB'
          },
          fotoUrl: fotosCom[0]?.url || c.fotoUrl,
          fotos: fotosCom,
          despachoOficial: c.despachoOficial ? {
            texto: c.despachoOficial.despachoTexto || c.despachoOficial.texto,
            responsavel: c.despachoOficial.despachadoPor || c.despachoOficial.responsavel,
            data: c.despachoOficial.dataDespacho || c.despachoOficial.data
          } : undefined,
          rawComunicado: c
        });
      }
    });

    // Ordenação estrita por ordem de chegada (mais recentes primeiro)
    return sortByArrivalOrder(list, item => item.dataHora, undefined, true);
  }, [comunicados, citizenProtocols]);

  const isAdminGeral = userRole === 'admin_geral' || userRole === 'administrador' || userRole === 'superadmin';
  // Por padrão oficial: Administrador só visualiza o que lhe é encaminhado
  const [filtroEntidadeGeral, setFiltroEntidadeGeral] = useState<string>('admin_geral');

  // Filtragem e isolamento estrito por entidade/direção
  const itemsAutorizados = useMemo(() => {
    const isCoordinator = userRole === 'coordenador_instituicao' || userRole === 'gestor_instituicao' || userRole === 'operador_institucional' || userRole === 'operador';
    const myInstituicoes = [
      ...(userInstituicoesIds || []),
      ...(userInstituicaoDesignada ? [userInstituicaoDesignada] : [])
    ].map(s => s.toLowerCase().trim()).filter(Boolean);

    return unifiedItems.filter(item => {
      // 1. Administrador da Plataforma Digital: comunicações editoriais/publicações
      if (isAdminPlataforma) {
        if (item.tipoFluxo === 'interno') {
          return Boolean(
            item.destinatarioNome.toLowerCase().includes('plataforma') ||
            item.destinatarioNome.toLowerCase().includes('conteúdo') ||
            item.destinatarioNome.toLowerCase().includes('portal') ||
            item.remetenteNome.toLowerCase().includes('plataforma') ||
            item.remetenteNome.toLowerCase().includes('conteúdo') ||
            item.rawComunicado?.destinatarioTipo === 'admin_plataforma' ||
            (item.rawComunicado?.destinatarioTipo as string) === 'gestor_conteudo' ||
            (item.rawComunicado?.direcaoDestinoId === 'conteudo') ||
            item.titulo.toLowerCase().includes('publicação') ||
            item.titulo.toLowerCase().includes('portal') ||
            item.titulo.toLowerCase().includes('notícia')
          );
        }
        return false;
      }

      // 2. Coordenador / Gestor de Instituição / Operador: estritamente da sua instituição
      if (isCoordinator) {
        const dirCanon = normalizeDirecaoId(direcaoFiltroId || '');

        if (item.tipoFluxo === 'interno') {
          const c = item.rawComunicado;
          const dDestino = (c?.direcaoDestinoId || '').toLowerCase().trim();
          const dOrigem = (c?.direcaoOrigemId || '').toLowerCase().trim();
          const destNome = (item.destinatarioNome || '').toLowerCase().trim();
          const remNome = (item.remetenteNome || '').toLowerCase().trim();

          const isDestino = myInstituicoes.some(inst => 
            dDestino === inst || dDestino.includes(inst) || destNome.includes(inst)
          );
          const isOrigem = myInstituicoes.some(inst => 
            dOrigem === inst || dOrigem.includes(inst) || remNome.includes(inst)
          );
          const isDirBroadcast =
            (dDestino.startsWith('todas_') && dirCanon && isMatchingDirecaoId(dDestino.replace(/^todas_/, ''), dirCanon)) ||
            (c?.destinatarioTipo === 'todas_escolas' && (dirCanon === 'educacao' || myInstituicoes.some(id => 
              id.includes('esc') || id.includes('liceu') || id.includes('colegio') || id.includes('mutu')
            ))) ||
            (dDestino === 'todas_saude' && (dirCanon === 'saude' || myInstituicoes.some(id =>
              id.includes('hosp') || id.includes('centr') || id.includes('clin') || id.includes('saud')
            )));

          return isDestino || isOrigem || isDirBroadcast;
        }

        if (item.tipoFluxo === 'protocolo_utente') {
          const p = item.rawProtocol;
          const setor = (p?.setorResponsavel || item.destinatarioNome || '').toLowerCase().trim();
          const nomeEnt = (p?.dadosCriacaoEntidade?.nomeEntidade || '').toLowerCase().trim();
          return myInstituicoes.some(inst => setor.includes(inst) || nomeEnt.includes(inst));
        }

        return false;
      }

      // 3. Gestor de Direção: estritamente da sua direção atribuída
      const isDirecaoEspecifica = Boolean(
        (userRole === 'gestor_direcao' || userRole === 'gestor_institucional' || (direcaoFiltroId && direcaoFiltroId !== 'todos' && direcaoFiltroId !== 'admin_geral')) &&
        !isAdminGeral && !isCoordinator &&
        userRole !== 'atendimento_municipe' && userRole !== 'atendente' && userRole !== 'secretaria_geral'
      );
      if (isDirecaoEspecifica) {
        const fId = (direcaoFiltroId || '').toLowerCase().trim();
        const dNome = (direcaoNome || '').toLowerCase().trim();

        const isMatchingDir = (myDir: string, target: string) => {
          if (!myDir || !target) return false;
          const cleanTarget = target.toLowerCase().trim().replace(/^atendente_setorial_/, '').replace(/^todas_/, '');
          return isMatchingDirecaoId(myDir, target) || isMatchingDirecaoId(myDir, cleanTarget);
        };

        if (item.tipoFluxo === 'interno') {
          const c = item.rawComunicado;
          const dDestino = (c?.direcaoDestinoId || '').toLowerCase().trim();
          const dOrigem = (c?.direcaoOrigemId || '').toLowerCase().trim();
          const destNome = (item.destinatarioNome || '').toLowerCase().trim();
          const remNome = (item.remetenteNome || '').toLowerCase().trim();

          const isDestino = isMatchingDir(fId, dDestino) || isMatchingDir(fId, destNome) || (dNome && destNome.includes(dNome));
          const isOrigem = isMatchingDir(fId, dOrigem) || isMatchingDir(fId, remNome) || (dNome && remNome.includes(dNome));
          const isBroadcast = c?.destinatarioTipo === 'todas_direcoes';

          return isDestino || isOrigem || isBroadcast;
        }

        if (item.tipoFluxo === 'protocolo_utente') {
          const p = item.rawProtocol;
          const c = item.rawComunicado;
          const targetDir = (p?.direcaoDestinoId || c?.direcaoDestinoId || '').toLowerCase().trim();
          const setor = (p?.setorResponsavel || item.destinatarioNome || '').toLowerCase().trim();
          return isMatchingDir(fId, targetDir) || isMatchingDir(fId, setor) || (dNome && setor.includes(dNome)) || (p ? matchesProtocolToDirecao(p, fId) : false);
        }

        return false;
      }

      // 4. Atendente de Balcão (Geral ou Setorial):
      if (userRole === 'atendimento_municipe' || userRole === 'atendente' || userRole === 'secretaria_geral') {
        const isSectoralAttendant = Boolean(direcaoFiltroId && direcaoFiltroId !== 'geral' && direcaoFiltroId !== 'todos');

        // Atendente Setorial: SÓ recebe o que provém / pertence à sua Direção!
        if (isSectoralAttendant) {
          if (item.tipoFluxo === 'protocolo_utente') {
            const p = item.rawProtocol;
            const c = item.rawComunicado;
            return Boolean(
              (p && (matchesProtocolToDirecao(p, direcaoFiltroId!) || isMatchingDirecaoId(p.direcaoDestinoId, direcaoFiltroId!) || isMatchingDirecaoId(p.setorResponsavel, direcaoFiltroId!))) ||
              (c && (isMatchingDirecaoId(c.direcaoDestinoId, direcaoFiltroId!) || isMatchingDirecaoId(c.direcaoOrigemId, direcaoFiltroId!)))
            );
          }
          if (item.tipoFluxo === 'interno') {
            const c = item.rawComunicado;
            const dDestino = (c?.direcaoDestinoId || '').toLowerCase().trim();
            const dOrigem = (c?.direcaoOrigemId || '').toLowerCase().trim();
            const fId = direcaoFiltroId!.toLowerCase().trim();
            const normFId = normalizeDirecaoId(fId);
            return Boolean(
              isMatchingDirecaoId(dDestino, fId) ||
              isMatchingDirecaoId(dOrigem, fId) ||
              isMatchingDirecaoId(c?.direcaoDestinoNome, fId) ||
              isMatchingDirecaoId(c?.direcaoOrigemNome, fId) ||
              dDestino === `atendente_setorial_${normFId}` ||
              dDestino === `atendente_setorial_${fId}` ||
              dOrigem === `atendente_setorial_${normFId}` ||
              (c?.destinatarioTipo === 'atendente' && isMatchingDirecaoId(dDestino, fId))
            );
          }
          return false;
        }

        // Atendente Geral: recebe protocolos gerais, contactos de cidadãos e mensagens roteadas ao balcão geral
        if (item.tipoFluxo === 'protocolo_utente') {
          return item.rawProtocol?.visivelAtendenteGeral !== false;
        }
        if (item.tipoFluxo === 'interno') {
          const c = item.rawComunicado;
          return Boolean(
            c?.visivelAtendenteGeral === true ||
            c?.destinatarioTipo === 'atendente' ||
            c?.destinatarioTipo === 'balcao_unico' ||
            c?.destinatarioTipo === 'todos' ||
            c?.direcaoDestinoId === 'atendimento' ||
            c?.direcaoDestinoId === 'atendente_geral' ||
            c?.direcaoDestinoId === 'secretaria_geral' ||
            c?.direcaoDestinoId === 'balcao_unico' ||
            c?.direcaoDestinoId === 'admin_geral' ||
            c?.destinatarioNome?.toLowerCase().includes('atend') ||
            c?.destinatarioNome?.toLowerCase().includes('balc') ||
            c?.destinatarioNome?.toLowerCase().includes('secretaria')
          );
        }
        return true;
      }

      // 5. Administrador Geral:
      // REGRA OFICIAL EXPRESSA: "a administração ou mesmo admin só recebe o que lhe for encaminhado por uma direção"
      if (isAdminGeral) {
        // Se o Administrador selecionou supervisionar uma Direção específica no filtro
        if (filtroEntidadeGeral !== 'admin_geral' && filtroEntidadeGeral !== 'todos' && filtroEntidadeGeral !== 'todos_supervisao') {
          const t = filtroEntidadeGeral.toLowerCase().trim();
          if (item.tipoFluxo === 'interno') {
            const c = item.rawComunicado;
            const dDestino = (c?.direcaoDestinoId || '').toLowerCase().trim();
            const dOrigem = (c?.direcaoOrigemId || '').toLowerCase().trim();
            const destNome = (item.destinatarioNome || '').toLowerCase().trim();
            const remNome = (item.remetenteNome || '').toLowerCase().trim();
            return (
              isMatchingDirecaoId(dDestino, t) ||
              isMatchingDirecaoId(dOrigem, t) ||
              destNome.includes(t) ||
              remNome.includes(t)
            );
          }
          if (item.tipoFluxo === 'protocolo_utente') {
            const p = item.rawProtocol;
            const c = item.rawComunicado;
            const targetDir = (p?.direcaoDestinoId || c?.direcaoDestinoId || '').toLowerCase().trim();
            const setor = (p?.setorResponsavel || item.destinatarioNome || '').toLowerCase().trim();
            return (
              isMatchingDirecaoId(targetDir, t) ||
              targetDir.includes(t) ||
              setor.includes(t) ||
              (p ? matchesProtocolToDirecao(p, t) : false)
            );
          }
          return false;
        }

        // Modo Supervisão Global explícito (quando o admin clica "Supervisão Geral de Todas as Entidades")
        if (filtroEntidadeGeral === 'todos_supervisao') {
          return true;
        }

        // POR PADRÃO: Gabinete do Administrador Geral SÓ recebe o que lhe foi endereçado ou encaminhado por uma Direção / Atendente!
        if (item.tipoFluxo === 'interno') {
          const c = item.rawComunicado;
          const dDestino = (c?.direcaoDestinoId || '').toLowerCase().trim();
          const dOrigem = (c?.direcaoOrigemId || '').toLowerCase().trim();
          const destTipo = (c?.destinatarioTipo || '').toLowerCase().trim();
          const destNome = (item.destinatarioNome || '').toLowerCase().trim();
          const remNome = (item.remetenteNome || '').toLowerCase().trim();

          const isDestinoAdmin = 
            dDestino === 'admin_geral' || 
            dDestino === 'gabinete_administrador' || 
            dDestino === 'administracao' ||
            destTipo === 'admin_geral' ||
            destTipo === 'administrador' ||
            destNome.includes('gabinete do admin') ||
            destNome.includes('administração municipal') ||
            destNome.includes('administrador geral');

          const isOrigemAdmin = 
            dOrigem === 'admin_geral' || 
            dOrigem === 'gabinete_administrador' ||
            remNome.includes('gabinete do admin') ||
            remNome.includes('administração municipal');

          return isDestinoAdmin || isOrigemAdmin;
        }

        if (item.tipoFluxo === 'protocolo_utente') {
          const p = item.rawProtocol;
          const c = item.rawComunicado;
          const targetDir = (p?.direcaoDestinoId || c?.direcaoDestinoId || '').toLowerCase().trim();
          const setor = (p?.setorResponsavel || item.destinatarioNome || '').toLowerCase().trim();

          const isForwardedToAdmin = 
            targetDir === 'admin_geral' ||
            targetDir === 'gabinete_administrador' ||
            targetDir === 'administracao' ||
            setor.includes('gabinete do admin') ||
            setor.includes('administração (gabinete') ||
            setor.includes('administrador geral');

          return isForwardedToAdmin;
        }

        return false;
      }

      return true;
    });
  }, [unifiedItems, direcaoFiltroId, direcaoNome, isAdminGeral, isAdminPlataforma, filtroEntidadeGeral, userRole, userInstituicoesIds, userInstituicaoDesignada]);

  // Contadores corretos baseados nos itens do contexto da entidade
  const countInterno = useMemo(() => {
    return itemsAutorizados.filter(i => i.tipoFluxo === 'interno').length;
  }, [itemsAutorizados]);

  const countProtocolos = useMemo(() => {
    return itemsAutorizados.filter(i => i.tipoFluxo === 'protocolo_utente').length;
  }, [itemsAutorizados]);

  // Itens filtrados pela aba e busca
  const displayedItems = useMemo(() => {
    return itemsAutorizados.filter(item => {
      if (activeWorkflowTab === 'interno' && item.tipoFluxo !== 'interno') return false;
      if (activeWorkflowTab === 'protocolos' && item.tipoFluxo !== 'protocolo_utente') return false;

      if (searchTerm.trim() !== '') {
        const term = searchTerm.toLowerCase();
        const match =
          item.titulo.toLowerCase().includes(term) ||
          item.protocoloNum.toLowerCase().includes(term) ||
          item.remetenteNome.toLowerCase().includes(term) ||
          item.destinatarioNome.toLowerCase().includes(term) ||
          (item.cidadaoNome && item.cidadaoNome.toLowerCase().includes(term)) ||
          (item.atendenteNome && item.atendenteNome.toLowerCase().includes(term)) ||
          item.mensagem.toLowerCase().includes(term);
        if (!match) return false;
      }

      return true;
    });
  }, [itemsAutorizados, activeWorkflowTab, searchTerm]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: displayedItemsPaginados,
    startIndex,
    endIndex
  } = usePagination(displayedItems, { initialPageSize: 8 });

  // Limpeza de título de Documento Interno
  const cleanInternalTitle = (t: string) => {
    return t.replace(/^DOCUMENTO INTERNO\s*[-—–]\s*/i, '').trim();
  };

  // Limpeza de título de Protocolo
  const cleanProtocolTitle = (t: string) => {
    return t.replace(/^PROTOCOLO\s*(?:#[^—–\-]+)?\s*[-—–]\s*/i, '').trim();
  };

  // Formatação limpa de datas: "2026-03-11, 08:30" -> "11 Mar, 08:30"
  const formatCleanDate = (dStr?: string) => {
    if (!dStr) return '';
    const match = dStr.match(/(\d{4})-(\d{2})-(\d{2})(?:[,\s]+(\d{2}:\d{2}))?/);
    if (match) {
      const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      const day = parseInt(match[3], 10);
      const month = months[parseInt(match[2], 10) - 1] || match[2];
      const time = match[4] ? `, ${match[4]}` : '';
      return `${day} ${month}${time}`;
    }
    return dStr;
  };

  // Formatação amigável e enxuta de nomes
  const formatRemetenteName = (name?: string) => {
    if (!name) return 'Direção';
    const low = name.toLowerCase();
    if (low.includes('atendente setorial')) return name;
    if (low.includes('atendente geral') || low.includes('balcão único') || low.includes('secretaria geral')) return 'Balcão Único';
    if (low.includes('educação') || low.includes('educacao')) return 'Dir. Educação';
    if (low.includes('saúde') || low.includes('saude')) return 'Dir. Saúde';
    if (low.includes('transporte')) return 'Dir. Transportes';
    if (low.includes('ambiente')) return 'Dir. Ambiente';
    if (low.includes('económico') || low.includes('promoção') || low.includes('promocao')) return 'Dir. Económica';
    if (low.includes('fiscalização') || low.includes('fiscalizacao')) return 'Dir. Fiscalização';
    if (low.includes('ação social') || low.includes('accao social') || low.includes('acao social')) return 'Dir. Ação Social';
    if (low.includes('cultura') || low.includes('turismo') || low.includes('desporto')) return 'Dir. Cultura';
    if (low.includes('energia') || low.includes('água') || low.includes('agua')) return 'Dir. Energia e Águas';
    if (low.includes('infraestrutura') || low.includes('obras') || low.includes('urbanismo')) return 'Dir. Infraestruturas';
    if (low.includes('agricultura') || low.includes('pescas') || low.includes('pecuária')) return 'Dir. Agricultura';
    if (low.includes('escola 4002') || low.includes('antónio mateus')) return 'Escola 4002 / Operador';
    if (low.includes('escola')) return name;
    return name;
  };

  const formatDestinatarioName = (name?: string) => {
    if (!name) return 'Gabinete';
    const low = name.toLowerCase();
    if (low.includes('plataforma') || low.includes('conteúdo') || low.includes('portal')) return 'Administrador da Plataforma Digital';
    if (low.includes('escolas')) return 'Escolas de Cacuaco';
    if (low.includes('gabinete') && low.includes('geral')) return 'Gabinete do Admin. Geral';
    if (low.includes('atendente setorial')) return name;
    if (low.includes('atendente geral') || low.includes('balcão') || low.includes('secretaria geral')) return 'Balcão Único';
    if (low.includes('educação') || low.includes('educacao')) return 'Dir. Educação';
    if (low.includes('saúde') || low.includes('saude')) return 'Dir. Saúde';
    if (low.includes('transporte')) return 'Dir. Transportes';
    if (low.includes('ambiente')) return 'Dir. Ambiente';
    if (low.includes('económico') || low.includes('promoção') || low.includes('promocao')) return 'Dir. Económica';
    if (low.includes('fiscalização') || low.includes('fiscalizacao')) return 'Dir. Fiscalização';
    if (low.includes('ação social') || low.includes('accao social') || low.includes('acao social')) return 'Dir. Ação Social';
    if (low.includes('cultura') || low.includes('turismo') || low.includes('desporto')) return 'Dir. Cultura';
    if (low.includes('energia') || low.includes('água') || low.includes('agua')) return 'Dir. Energia e Águas';
    if (low.includes('infraestrutura') || low.includes('obras') || low.includes('urbanismo')) return 'Dir. Infraestruturas';
    if (low.includes('agricultura') || low.includes('pescas') || low.includes('pecuária')) return 'Dir. Agricultura';
    return name;
  };

  const formatMunicipeName = (name?: string) => {
    if (!name) return 'Munícipe';
    const parts = name.trim().split(/\s+/);
    if (parts.length > 2) return `${parts[0]} ${parts[1]}`;
    return name;
  };

  const formatAtendenteName = (name?: string) => {
    if (!name) return 'Maria João';
    return name.replace(/\s*\([^)]*\)/g, '').trim();
  };

  return (
    <div className="space-y-4">
      
      {/* ALERTA DE SUCESSO */}
      {feedbackSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-emerald-900 text-xs font-semibold shadow-2xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{feedbackSuccess}</span>
          </div>
          <button
            onClick={() => setFeedbackSuccess('')}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CABEÇALHO GESTÃO DE DOCUMENTOS & PROTOCOLOS (Exibido na Aba Protocolos de Utentes como no Layout 2) */}
      {activeWorkflowTab === 'protocolos' && (
        <div className="bg-white px-5 py-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              GESTÃO DE DOCUMENTOS & PROTOCOLOS
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Fluxo oficial: envios diretos internos e triagem presencial/remota de requerimentos de utentes.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormWorkflowTipo('protocolo_utente');
              setFormAssunto('');
              setFormCidadaoNome('');
              setFormMensagem('');
              setFormPdf(null);
              setFormError('');
              setShowModalNovoEnvio(true);
            }}
            className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-amber-300" />
            <span>+ Enviar Documento</span>
          </button>
        </div>
      )}

      {/* FAIXA INSTITUCIONAL / GABINETE / POSTO */}
      {userRole === 'admin_auxiliar' ? (
        <div className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs flex items-center gap-3 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-slate-900">Gabinete do Admin Técnico • Modo de Acompanhamento</div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
              Por diretriz municipal, as <strong>SMS e protocolos</strong> de munícipes e comunicações da Administração são canalizados e despachados exclusivamente pelo <strong>Administrador Geral</strong>.
            </p>
          </div>
        </div>
      ) : userRole === 'admin_geral' || isAdminGeral ? (
        <div className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs flex items-center gap-3 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Landmark className="w-4 h-4 text-[#1054A3]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-slate-900 flex items-center justify-between flex-wrap gap-2">
              <span>Gabinete do Administrador Municipal Geral</span>
              <div className="flex items-center gap-1.5 font-normal text-xs">
                <span className="text-slate-500 font-semibold">Visualizar Entidade:</span>
                <select
                  value={filtroEntidadeGeral}
                  onChange={(e) => setFiltroEntidadeGeral(e.target.value)}
                  className="bg-white border border-slate-300 rounded-md px-2 py-1 text-slate-700 text-xs font-medium focus:outline-none focus:border-[#1054A3]"
                >
                  <option value="admin_geral">Gabinete do Administrador Geral (Apenas o que me é encaminhado)</option>
                  <option value="todos_supervisao">Supervisão Global (Todas as Entidades)</option>
                  <optgroup label="Supervisionar Direções Municipais">
                    {LISTA_DIRECOES_MUNICIPAIS.map(d => (
                      <option key={d.id} value={d.id}>{d.nome}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Supervisionar Instituições">
                    <option value="escola">Escolas / Ensino</option>
                    <option value="saude">Unidades de Saúde</option>
                  </optgroup>
                </select>
              </div>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
              Canal oficial do Gabinete do Administrador Geral. {filtroEntidadeGeral === 'admin_geral' ? 'A exibir estritamente as comunicações e protocolos encaminhados pelas Direções à Administração.' : `Modo de supervisão: a exibir comunicações da entidade selecionada (${filtroEntidadeGeral}).`}
            </p>
          </div>
        </div>
      ) : userRole === 'gestor_direcao' || userRole === 'gestor_institucional' ? (
        <div className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs flex items-center gap-3 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-[#1054A3]" />
          </div>
          <div>
            <div className="font-bold text-slate-900">
              Gabinete da Direção Municipal {direcaoNome ? `de ${direcaoNome}` : (userCargo || '')}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
              Canal setorial oficial de expedição direta, receção de orientações e acompanhamento de protocolos de utentes da Direção.
            </p>
          </div>
        </div>
      ) : userRole === 'gestor_instituicao' ? (
        <div className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs flex items-center gap-3 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4 text-[#1054A3]" />
          </div>
          <div>
            <div className="font-bold text-slate-900">
              Direção da Instituição • {userCargo || 'Escola / Unidade'}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
              Canal institucional de envio direto com a Direção Municipal e receção de orientações oficiais e protocolos comunitários da instituição.
            </p>
          </div>
        </div>
      ) : userRole === 'operador' || userRole === 'operador_institucional' ? (
        <div className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs flex items-center gap-3 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <ClipboardList className="w-4 h-4 text-[#1054A3]" />
          </div>
          <div>
            <div className="font-bold text-slate-900">
              Posto Operacional Institucional • {userCargo || 'Operador de Registo'}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
              Expedição de documentos, pedidos diretos de publicação e registo de encaminhamentos de utentes.
            </p>
          </div>
        </div>
      ) : (userRole === 'admin_plataforma' || userRole === 'gestor_conteudo') ? (
        <div className="bg-slate-50 border border-slate-200 text-slate-800 rounded-xl px-4 py-3 text-xs flex items-center gap-3 shadow-2xs">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="font-bold text-slate-900">Administrador da Plataforma Digital</div>
            <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
              Central de receção de <strong>pedidos de publicação e atualizações do portal</strong> enviados por SMS e PDF pelas Direções Municipais e Unidades Orgânicas.
            </p>
          </div>
        </div>
      ) : null}

      {/* ABAS DE FLUXO & FILTRO POR ASSUNTO */}
      <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Abas: [ Envio Direto ] e [ Protocolos de Utentes ] */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveWorkflowTab('interno')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all flex items-center gap-2 whitespace-nowrap ${
              activeWorkflowTab === 'interno'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>{isAdminPlataforma ? 'Envio Direto' : (activeWorkflowTab === 'interno' ? 'Envio Direto' : 'Envio Direto (Interno)')}</span>
            <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
              activeWorkflowTab === 'interno' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {countInterno}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveWorkflowTab('protocolos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all flex items-center gap-2 whitespace-nowrap ${
              activeWorkflowTab === 'protocolos'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Protocolos de Munícipes</span>
            <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono ${
              activeWorkflowTab === 'protocolos' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {countProtocolos}
            </span>
          </button>
        </div>

        {/* Campo de pesquisa e botão de envio interno */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64 min-w-0">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Filtrar por assunto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white"
            />
          </div>
          {activeWorkflowTab === 'interno' && (
            <button
              type="button"
              onClick={() => {
                setFormWorkflowTipo('interno');
                setFormAssunto('');
                setFormCidadaoNome('');
                setFormMensagem('');
                setFormPdf(null);
                setFormError('');
                setShowModalNovoEnvio(true);
              }}
              className="px-2.5 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white font-semibold rounded-lg text-xs flex items-center gap-1 cursor-pointer shadow-2xs shrink-0 transition-colors"
              title="Enviar novo documento interno"
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              <span className="sm:inline">Enviar</span>
            </button>
          )}
        </div>
      </div>

      {/* Indicador de Ordem de Chegada */}
      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 py-0.5">
        <div className="flex items-center gap-1.5 font-medium">
          <Clock className="w-3.5 h-3.5 text-[#1054A3]" />
          <span>Organizado por <strong>ordem de chegada</strong> (mais recentes primeiro).</span>
        </div>
        <span className="font-semibold text-slate-600 hidden sm:inline">
          {displayedItems.length} {displayedItems.length === 1 ? 'registo' : 'registos'}
        </span>
      </div>

      {/* LISTAGEM COM AS NOVAS CAIXAS ENXUTAS */}
      {displayedItemsPaginados.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center border border-slate-200/80 space-y-2">
          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="text-xs font-bold text-slate-700">Nenhum registo encontrado</h3>
          <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
            Não existem documentos ou protocolos para o filtro selecionado.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100 shadow-2xs overflow-hidden">
            {displayedItemsPaginados.map((item) => {
            const isExpanded = !!expandedNotes[item.id];
            
            // Badge de status enxuta
            const statusBadgeText = item.tipoFluxo === 'interno'
              ? (item.statusLabel.toLowerCase().includes('enviado') ? 'Enviado p/ SMS' : item.statusLabel)
              : (item.statusLabel.toLowerCase().includes('encaminhado') ? 'Encaminhado' : item.statusLabel);

            return (
              <div key={item.id} className="p-3.5 sm:p-4 hover:bg-slate-50/60 transition-colors space-y-2.5">
                
                {/* CABEÇALHO DA SMS: PROTOCOLO + TÍTULO + SINAL DE ANÁLISE / ESTADO */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {item.tipoFluxo === 'protocolo_utente' ? (
                      <>
                        <span className="font-mono text-xs sm:text-sm font-bold text-[#1054A3] tabular-nums shrink-0">
                          #{item.protocoloNum}
                        </span>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate" title={item.titulo}>
                          {cleanProtocolTitle(item.titulo)}
                        </h3>
                      </>
                    ) : (
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate" title={item.titulo}>
                        {cleanInternalTitle(item.titulo)}
                      </h3>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    {(() => {
                      const analiseAutor = item.analisadoPor || item.despachoOficial?.responsavel;
                      const foiEncaminhado = Boolean(item.rawProtocol?.encaminhadoPor || item.rawProtocol?.status === 'Encaminhado');
                      if (analiseAutor) {
                        return (
                          <span
                            className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap"
                            title={item.analisadoEm ? `Registado em ${item.analisadoEm}` : undefined}
                          >
                            {foiEncaminhado ? `Analisado / Encaminhado por ${analiseAutor}` : `Analisado por ${analiseAutor}`}
                          </span>
                        );
                      }
                      if (foiEncaminhado) {
                        return (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200 whitespace-nowrap">
                            Encaminhado para {formatDestinatarioName(item.destinatarioNome)}
                          </span>
                        );
                      }
                      return (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                          Aguarda Análise
                        </span>
                      );
                    })()}

                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-800 border border-slate-200 whitespace-nowrap">
                      {statusBadgeText}
                    </span>
                  </div>
                </div>

                {/* VISÃO MINIMIZADA: LINHA COMPACTA DE / PARA / DATA */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
                  <span>
                    {item.tipoFluxo === 'protocolo_utente' ? 'Requerente: ' : 'De: '}
                    <strong className="text-slate-900 font-semibold">
                      {item.tipoFluxo === 'protocolo_utente' ? formatMunicipeName(item.cidadaoNome) : formatRemetenteName(item.remetenteNome)}
                    </strong>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span>
                    Para: <strong className="text-slate-800 font-semibold">{formatDestinatarioName(item.destinatarioNome)}</strong>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="font-mono tabular-nums text-slate-500">{formatCleanDate(item.dataHora)}</span>
                </div>

                {/* EM BAIXO NA MESMA SMS: BOTÕES PDF SEPARADOS + BOTÃO ÚNICO DE IMAGENS + AÇÕES */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleDownloadFichaOficial(item)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-[#1054A3] text-xs font-semibold rounded-md border border-slate-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                      title="Descarregar Ficha Oficial Timbrada do Município (dados do formulário) em PDF"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#1054A3]" />
                      <span>Ficha Oficial (PDF)</span>
                    </button>

                    {getAnexosDoItem(item).map((anx, anxIdx) => (
                      <button
                        key={`${item.id}-anx-btn-${anxIdx}`}
                        type="button"
                        onClick={() => handleDownloadDocEnviado(item, anx)}
                        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-md border border-amber-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs max-w-[200px]"
                        title={`Descarregar anexo separado: ${anx.nome}`}
                      >
                        <FileDown className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span className="truncate">{anx.nome || `Doc. Anexo ${anxIdx + 1}`}</span>
                      </button>
                    ))}

                    {(() => {
                      const itemFotos = item.fotos && item.fotos.length > 0
                        ? item.fotos
                        : extrairFotosItemBalcao(item.rawProtocol, item.rawComunicado);
                      if (itemFotos.length === 0) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => handleAbrirGaleriaFotos(item, 0)}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-semibold rounded-md border border-indigo-200 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                          title={`Abrir e descarregar todas as ${itemFotos.length} imagem(ns) do pedido em formato de imagem`}
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-indigo-700" />
                          <span>{itemFotos.length === 1 ? 'Imagem (1)' : `Imagens (${itemFotos.length})`}</span>
                        </button>
                      );
                    })()}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                    {item.tipoFluxo === 'protocolo_utente' && (
                      <button
                        type="button"
                        onClick={() => handleOpenConvocar(item)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                        title="Convocar munícipe por SMS com dia marcado para assinatura presencial na administração"
                      >
                        <Smartphone className="w-3.5 h-3.5 text-white" />
                        <span>Convocar p/ Assinatura (SMS)</span>
                      </button>
                    )}

                    {isAdminPlataforma ? (
                      <button
                        type="button"
                        onClick={() => handleOpenDespacho(item)}
                        className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-md border border-emerald-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Publicar / Responder</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenDespacho(item)}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold rounded-md border border-slate-300 flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-600" />
                        <span>Responder</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => toggleNote(item.id)}
                      aria-expanded={isExpanded}
                      className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-600 text-xs font-medium rounded-md border border-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
                      title={isExpanded ? 'Minimizar detalhes completos' : 'Maximizar detalhes completos'}
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  </div>
                </div>

                {/* CAIXA EXPANSÍVEL DA NOTA / SMS / DESPACHO */}
                {isExpanded && (
                  <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-2.5 animate-in fade-in duration-150">
                    {/* DADOS ESTRUTURADOS COMPLETOS DO FORMULÁRIO */}
                    <div className="bg-white border border-slate-200/90 rounded-lg p-2.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                        Dados Estruturados do Formulário
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-1.5 text-[11px]">
                        <div>
                          <span className="text-slate-500">{item.tipoFluxo === 'protocolo_utente' ? 'Requerente: ' : 'De: '}</span>
                          <strong className="text-slate-900">
                            {item.tipoFluxo === 'protocolo_utente' ? formatMunicipeName(item.cidadaoNome) : formatRemetenteName(item.remetenteNome)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Direção / Destino: </span>
                          <strong className="text-slate-800">{formatDestinatarioName(item.destinatarioNome)}</strong>
                        </div>
                        {item.cidadaoTelefone && (
                          <div className="tabular-nums">
                            <span className="text-slate-500">Contacto: </span>
                            <strong className="text-slate-800 font-mono">{item.cidadaoTelefone}</strong>
                          </div>
                        )}
                        <div className="tabular-nums">
                          <span className="text-slate-500">Data: </span>
                          <strong className="text-slate-700 font-mono">{formatCleanDate(item.dataHora)}</strong>
                        </div>
                        {item.distritoBairro && (
                          <div>
                            <span className="text-slate-500">Localização: </span>
                            <strong className="text-slate-800">{item.distritoBairro}</strong>
                          </div>
                        )}
                        {item.dadosCriacaoEntidade?.nomeEntidade && (
                          <div>
                            <span className="text-slate-500">Entidade: </span>
                            <strong className="text-slate-900">{item.dadosCriacaoEntidade.nomeEntidade}</strong>
                          </div>
                        )}
                        {item.dadosCriacaoEntidade?.categoria && (
                          <div>
                            <span className="text-slate-500">Categoria: </span>
                            <strong className="text-slate-800">{item.dadosCriacaoEntidade.categoria}</strong>
                          </div>
                        )}
                        {item.dadosCriacaoEntidade?.responsavelNome && (
                          <div>
                            <span className="text-slate-500">Responsável: </span>
                            <strong className="text-slate-800">{item.dadosCriacaoEntidade.responsavelNome}</strong>
                          </div>
                        )}
                        {item.dadosCriacaoEntidade?.nif && (
                          <div className="tabular-nums">
                            <span className="text-slate-500">NIF / Alvará: </span>
                            <strong className="text-slate-800 font-mono">{item.dadosCriacaoEntidade.nif}</strong>
                          </div>
                        )}
                        {item.dadosCriacaoEntidade?.indicadorPrincipal?.valor && (
                          <div className="tabular-nums">
                            <span className="text-slate-500">{item.dadosCriacaoEntidade.indicadorPrincipal.rotulo}: </span>
                            <strong className="text-slate-800">{item.dadosCriacaoEntidade.indicadorPrincipal.valor}</strong>
                          </div>
                        )}
                        {Array.isArray(item.dadosCriacaoEntidade?.camposEspecificos) && item.dadosCriacaoEntidade.camposEspecificos.map((ce) => (
                          <div key={ce.chave} title={`${ce.label}: ${ce.valor}`}>
                            <span className="text-slate-500">{ce.label}: </span>
                            <strong className="text-slate-800">{ce.valor}</strong>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">
                          {item.rawComunicado?.canal === 'sms' || item.tipoFluxo === 'interno' ? 'Conteúdo da Mensagem / Pedido via SMS:' : 'Conteúdo do Documento / Requerimento:'}
                        </span>
                        {item.rawComunicado?.smsEntregue && (
                          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-medium">
                            SMS Recebido via {item.rawComunicado.smsOperadora || 'Unitel'}
                          </span>
                        )}
                      </div>
                      <p className="italic leading-relaxed text-slate-800 bg-white p-2.5 rounded border border-slate-200/80 whitespace-pre-line">
                        "{item.mensagem}"
                      </p>
                    </div>

                    {/* BANNER DE CONVOCATÓRIA PRESENCIAL REGISTADA */}
                    {item.rawProtocol?.dadosConvocatoria && item.rawProtocol.dadosConvocatoria.dataComparência && (
                      <div className="pt-2 border-t border-emerald-200 bg-emerald-50/80 p-3 rounded-lg text-emerald-950 text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold flex items-center gap-1.5 text-emerald-900 text-xs">
                            <Smartphone className="w-4 h-4 text-emerald-700" />
                            Convocatória para Assinatura Presencial (SMS Enviada)
                          </span>
                          <span className="text-[10px] bg-white font-mono font-bold text-emerald-700 px-2 py-0.5 rounded border border-emerald-300">
                            Unitel • Entregue
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                          <div>
                            <span className="text-emerald-700 font-semibold">Data Marcada:</span>{' '}
                            <strong>{item.rawProtocol.dadosConvocatoria.dataComparência} às {item.rawProtocol.dadosConvocatoria.horario || '09:30'}</strong>
                          </div>
                          <div>
                            <span className="text-emerald-700 font-semibold">Local:</span>{' '}
                            <strong>{item.rawProtocol.dadosConvocatoria.localGabinete}</strong>
                          </div>
                          <div className="sm:col-span-2">
                            <span className="text-emerald-700 font-semibold">Documentos Originais a Apresentar:</span>{' '}
                            <strong>{item.rawProtocol.dadosConvocatoria.documentosNecessarios}</strong>
                          </div>
                        </div>
                        {item.rawProtocol.dadosConvocatoria.smsTexto && (
                          <p className="text-[10px] text-emerald-800 italic pt-1 border-t border-emerald-200 leading-relaxed">
                            Texto SMS: "{item.rawProtocol.dadosConvocatoria.smsTexto}"
                          </p>
                        )}
                      </div>
                    )}

                    {/* SERVIÇOS, INFRAESTRUTURAS & GALERIA DE IMAGENS (FORA DO PDF, DISPONÍVEIS NA SMS) */}
                    {(() => {
                      const ent = item.dadosCriacaoEntidade;
                      const servicosEnt: string[] = Array.isArray(ent?.cursosOuServicos)
                        ? ent!.cursosOuServicos
                        : Array.isArray((ent as any)?.servicos)
                          ? (ent as any).servicos
                          : [];
                      const infraEnt: string[] = Array.isArray(ent?.infraestruturas) ? ent!.infraestruturas : [];
                      const itemFotos = item.fotos && item.fotos.length > 0
                        ? item.fotos
                        : extrairFotosItemBalcao(item.rawProtocol, item.rawComunicado);

                      return (
                        <>
                          {(servicosEnt.length > 0 || infraEnt.length > 0) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-white border border-slate-200 rounded-lg p-3">
                              {servicosEnt.length > 0 && (
                                <div>
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                                    Serviços Oferecidos pela Instituição
                                  </span>
                                  <ul className="space-y-0.5 text-xs text-slate-800 list-disc list-inside">
                                    {servicosEnt.map((s, idx) => (
                                      <li key={idx}>{s}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              {infraEnt.length > 0 && (
                                <div>
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                                    Infraestruturas e Recursos Disponíveis
                                  </span>
                                  <ul className="space-y-0.5 text-xs text-slate-800 list-disc list-inside">
                                    {infraEnt.map((inf, idx) => (
                                      <li key={idx}>{inf}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}

                          {itemFotos.length > 0 && (
                            <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                                  <ImageIcon className="w-3.5 h-3.5 text-[#1054A3]" />
                                  <span>Registo Fotográfico ({itemFotos.length} imagens — apenas formato imagem)</span>
                                </span>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleAbrirGaleriaFotos(item, 0)}
                                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-bold rounded-md border border-indigo-200 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Abrir Galeria</span>
                                  </button>
                                  {itemFotos.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleBaixarTodasFotosSms(itemFotos)}
                                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-md border border-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Download className="w-3 h-3" />
                                      <span>Baixar Todas ({itemFotos.length})</span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {itemFotos.map((foto, fIdx) => (
                                  <div key={foto.id} className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 flex flex-col">
                                    <div
                                      onClick={() => handleAbrirGaleriaFotos(item, fIdx)}
                                      className="aspect-video bg-slate-100 relative overflow-hidden cursor-pointer group"
                                    >
                                      {foto.url ? (
                                        <img
                                          src={foto.url}
                                          alt={foto.categoria}
                                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                                          Imagem
                                        </div>
                                      )}
                                      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[9px] font-bold truncate max-w-[90%]">
                                        {foto.categoria}
                                      </span>
                                    </div>
                                    <div className="p-1.5 flex items-center justify-between gap-1 bg-white border-t border-slate-200">
                                      <button
                                        type="button"
                                        onClick={() => handleAbrirGaleriaFotos(item, fIdx)}
                                        className="text-[10px] font-semibold text-[#1054A3] hover:underline cursor-pointer"
                                      >
                                        Ampliar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleBaixarFotoSms(foto)}
                                        className="text-[10px] font-semibold text-emerald-700 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                                      >
                                        <Download className="w-2.5 h-2.5" />
                                        <span>Baixar</span>
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      );
                    })()}

                    {/* DOWNLOADS: FICHA OFICIAL E DOCUMENTO ENVIADO PELO MUNÍCIPE */}
                    <div className="space-y-2 pt-1 border-t border-slate-200">
                      {/* 1. Ficha Oficial do Município */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-slate-200">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-[#1054A3] shrink-0" />
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800 truncate block text-xs">
                              {item.fichaOficialPdf?.nome || `Ficha_Oficial_${item.protocoloNum}.pdf`}
                            </span>
                            <span className="text-slate-400 font-mono text-[10px] block">
                              Ficha Cadastral Timbrada Oficial da Administração Municipal
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownloadFichaOficial(item)}
                          className="px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-md flex items-center gap-1.5 cursor-pointer shadow-2xs self-start sm:self-auto shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Baixar Ficha Oficial</span>
                        </button>
                      </div>

                      {/* 2. Documento(s) Anexado(s) pelo Munícipe / Solicitante (se houver) */}
                      {getAnexosDoItem(item).map((anx, anxIdx) => (
                        <div key={`${item.id}-anx-${anxIdx}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-amber-50/70 p-2.5 rounded-lg border border-amber-200/80">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileDown className="w-4 h-4 text-amber-700 shrink-0" />
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-800 truncate block text-xs">
                                {anx.nome || `Documento_Anexado_${anxIdx + 1}.pdf`}
                              </span>
                              <span className="text-amber-800/80 text-[10px] block font-medium">
                                Documento Enviado pelo Munícipe / Solicitante {anx.tamanho ? `(${anx.tamanho})` : ''}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDownloadDocEnviado(item, anx)}
                            className="px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold rounded-md border border-amber-300 flex items-center gap-1.5 cursor-pointer shadow-2xs self-start sm:self-auto shrink-0"
                          >
                            <Download className="w-3.5 h-3.5 text-amber-800" />
                            <span>Baixar Doc. Enviado</span>
                          </button>
                        </div>
                      ))}
                    </div>

                    {item.despachoOficial && (
                      <div className="pt-2 border-t border-slate-200 text-slate-900 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-[11px] text-slate-800 mb-0.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>
                            {isAdminPlataforma ? 'ESTADO EDITORIAL / PUBLICAÇÃO NO PORTAL' : 'DESPACHO OFICIAL REGISTADO'} ({item.despachoOficial.data}):
                          </span>
                        </div>
                        <p className="italic font-medium text-slate-800 pl-5">
                          "{item.despachoOficial.texto}"
                        </p>
                        {item.despachoOficial.responsavel && (
                          <p className="text-[10px] text-slate-500 pl-5 mt-0.5">
                            Por: {item.despachoOficial.responsavel}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

              </div>
            );
          })}
        </div>

        {displayedItems.length > 0 && (
          <div className="pt-1">
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              startIndex={startIndex}
              endIndex={endIndex}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={[5, 8, 16, 32]}
              itemName="documentos"
            />
          </div>
        )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ENVIAR NOVO DOCUMENTO (MANTIDO E SIMPLIFICADO)                      */}
      {/* ========================================================================= */}
      {showModalNovoEnvio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0 sticky top-0 z-10 bg-white">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                Enviar Novo Documento
              </h3>
              <button
                type="button"
                onClick={() => setShowModalNovoEnvio(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmitEnvio} noValidate className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 space-y-3.5 text-xs overflow-y-auto flex-1">
                {formError && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-700 font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Seletor de Tipo de Fluxo */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFormWorkflowTipo('interno')}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                      formWorkflowTipo === 'interno'
                        ? 'bg-white text-slate-900 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>Documento Interno</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormWorkflowTipo('protocolo_utente')}
                    className={`py-1.5 px-2 rounded-md text-xs font-semibold cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                      formWorkflowTipo === 'protocolo_utente'
                        ? 'bg-white text-slate-900 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ClipboardList className="w-3.5 h-3.5 text-slate-500" />
                    <span>Protocolo de Utente</span>
                  </button>
                </div>

                {/* Se for protocolo de utente: Nome do Munícipe e Atendente */}
                {formWorkflowTipo === 'protocolo_utente' && (
                  <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg space-y-2.5">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        Munícipe Requerente *
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: João Domingos"
                        value={formCidadaoNome}
                        onChange={(e) => setFormCidadaoNome(e.target.value)}
                        className="w-full p-2 bg-white border border-amber-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#1054A3]"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-700 font-bold mb-1">
                        Atendente Responsável pela Triagem & Verificação *
                      </label>
                      <input
                        type="text"
                        value={formAtendenteNome}
                        onChange={(e) => setFormAtendenteNome(e.target.value)}
                        className="w-full p-2 bg-white border border-amber-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#1054A3]"
                      />
                    </div>
                  </div>
                )}

                {/* 1. Destinatário * */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    1. Destinatário *
                  </label>
                  {destinatariosPermitidosInfo.locked ? (
                    <div className="space-y-1.5">
                      <div className="w-full p-2.5 bg-blue-50/80 border border-blue-200 rounded-lg font-bold text-slate-800 flex items-center justify-between">
                        <span>{destinatariosPermitidosInfo.options[0]?.nome}</span>
                        <span className="text-[10px] font-mono bg-blue-100 text-[#1054A3] px-2 py-0.5 rounded font-bold uppercase">
                          Direção Tutelar
                        </span>
                      </div>
                      {destinatariosPermitidosInfo.lockedReason && (
                        <p className="text-[11px] text-blue-700 font-medium leading-tight">
                          {destinatariosPermitidosInfo.lockedReason}
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <select
                        value={formDestinatario}
                        onChange={(e) => setFormDestinatario(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white"
                      >
                        {Array.from(new Set(destinatariosPermitidosInfo.options.map(o => o.grupo))).map(grupo => (
                          <optgroup key={grupo} label={grupo}>
                            {destinatariosPermitidosInfo.options.filter(o => o.grupo === grupo).map(opt => (
                              <option key={opt.id} value={opt.id}>
                                {opt.nome}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      {destinatariosPermitidosInfo.lockedReason && (
                        <p className="text-[11px] text-blue-700 font-medium leading-tight mt-1.5">
                          {destinatariosPermitidosInfo.lockedReason}
                        </p>
                      )}
                    </>
                  )}
                </div>

                {/* 2. Assunto / Título do Documento * */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    2. Assunto / Tipo de Pedido *
                  </label>
                  {formDestinatario === 'admin_auxiliar' ? (
                    <select
                      value={formAssunto}
                      onChange={(e) => setFormAssunto(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 font-bold focus:outline-none focus:border-[#1054A3] focus:bg-white text-xs"
                    >
                      <option value="">Selecione o tipo de ação técnica em contas...</option>
                      <option value="Criar Conta de Utilizador">Criar Conta de Utilizador</option>
                      <option value="Retificar Conta de Utilizador">Retificar Conta de Utilizador</option>
                      <option value="Retificar Permissões / Credenciais">Retificar Permissões / Credenciais</option>
                      <option value="Eliminar Conta de Utilizador">Eliminar Conta de Utilizador</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      placeholder={formWorkflowTipo === 'protocolo_utente' ? "Ex: Requerimento de Licença de Obra" : "Ex: Relatório Trimestral da Saúde"}
                      value={formAssunto}
                      onChange={(e) => setFormAssunto(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white"
                    />
                  )}
                </div>

                {/* 3. Anexos do Documento / Protocolo */}
                {formWorkflowTipo === 'protocolo_utente' ? (
                  <div className="space-y-3 pt-1">
                    {/* Espaço 1: Ficha Oficial do Protocolo */}
                    <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-slate-800 font-bold text-xs">
                          3. Ficha Oficial do Protocolo (PDF) *
                        </label>
                        <span className="text-[10px] font-mono text-[#1054A3] bg-white px-2 py-0.5 rounded border border-blue-200 font-semibold">
                          Ficha de Triagem
                        </span>
                      </div>

                      {formPdf ? (
                        <div className="flex items-center justify-between p-2.5 bg-white border border-blue-200 rounded-lg text-slate-800 shadow-2xs">
                          <div className="flex items-center gap-2 truncate pr-2">
                            <FileText className="w-4 h-4 text-[#1054A3] shrink-0" />
                            <span className="font-semibold truncate text-xs">{formPdf.nome}</span>
                            <span className="text-slate-500 text-[11px] shrink-0">({formPdf.tamanho})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setFormPdf(null)}
                            className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                            title="Remover ficheiro"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div>
                          <label className="border border-dashed border-blue-300 hover:border-[#1054A3] bg-white rounded-lg p-3 flex flex-col items-center justify-center cursor-pointer transition-colors text-center">
                            <Paperclip className="w-4 h-4 text-blue-500 mb-1" />
                            <span className="text-slate-700 font-medium text-xs">
                              Clique para selecionar a Ficha Oficial em PDF (Máx. 15 MB)
                            </span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              onChange={handlePdfUpload}
                              className="hidden"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => {
                              setFormPdf({
                                nome: `Ficha_Oficial_${formAssunto.trim().replace(/\s+/g, '_') || 'Protocolo'}.pdf`,
                                tamanho: '1.45 MB',
                                dataUrl: SAMPLE_PDF_DATA_URL
                              });
                            }}
                            className="mt-1.5 text-[11px] text-[#1054A3] hover:underline font-semibold block"
                          >
                            + Gerar e anexar modelo oficial timbrado em PDF
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Espaço 2: Documentos Pessoais & Anexos do Utente */}
                    <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-slate-800 font-bold text-xs">
                          4. Documentos Pessoais & Anexos do Utente (B.I., NIF, Comprovativos, Fotos)
                        </label>
                        <span className="text-[10px] font-mono text-amber-800 bg-white px-2 py-0.5 rounded border border-amber-200 font-semibold">
                          Anexos do Utente
                        </span>
                      </div>

                      {formDocAnexo ? (
                        <div className="flex items-center justify-between p-2.5 bg-white border border-amber-200 rounded-lg text-slate-800 shadow-2xs">
                          <div className="flex items-center gap-2 truncate pr-2">
                            <FileDown className="w-4 h-4 text-amber-600 shrink-0" />
                            <span className="font-semibold truncate text-xs">{formDocAnexo.nome}</span>
                            <span className="text-slate-500 text-[11px] shrink-0">({formDocAnexo.tamanho})</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setFormDocAnexo(null)}
                            className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                            title="Remover anexo do utente"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div>
                          <label className="border border-dashed border-amber-300 hover:border-amber-600 bg-white rounded-lg p-3 flex flex-col items-center justify-center cursor-pointer transition-colors text-center">
                            <Paperclip className="w-4 h-4 text-amber-500 mb-1" />
                            <span className="text-slate-700 font-medium text-xs">
                              Clique para anexar Documentos do Utente (PDF, JPG, PNG — Máx. 20 MB)
                            </span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf,image/*"
                              onChange={handleDocAnexoUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      3. Anexar Ficheiro PDF *
                    </label>
                    
                    {formPdf ? (
                      <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800">
                        <div className="flex items-center gap-2 truncate pr-2">
                          <FileText className="w-4 h-4 text-red-600 shrink-0" />
                          <span className="font-semibold truncate">{formPdf.nome}</span>
                          <span className="text-slate-500 text-[11px] shrink-0">({formPdf.tamanho})</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormPdf(null)}
                          className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                          title="Remover ficheiro"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div>
                        <label className="border border-dashed border-slate-300 hover:border-[#1054A3] bg-slate-50/80 rounded-lg p-3.5 flex flex-col items-center justify-center cursor-pointer transition-colors text-center">
                          <Paperclip className="w-4 h-4 text-slate-400 mb-1" />
                          <span className="text-slate-700 font-medium">
                            Clique para selecionar o ficheiro PDF (Máx. 10 MB)
                          </span>
                          <input
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={handlePdfUpload}
                            className="hidden"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            setFormPdf({
                              nome: `${formAssunto.trim().replace(/\s+/g, '_') || 'Documento_Oficial'}.pdf`,
                              tamanho: '1.45 MB',
                              dataUrl: SAMPLE_PDF_DATA_URL
                            });
                          }}
                          className="mt-1 text-[11px] text-[#1054A3] hover:underline font-semibold block"
                        >
                          + Anexar modelo oficial pré-gerado em PDF
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 4/5. Comentário / Observações */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    {formWorkflowTipo === 'protocolo_utente' ? '5. Comentário / Observações' : '4. Comentário / Observações'}
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Escreva aqui as notas ou orientações sobre este documento..."
                    value={formMensagem}
                    onChange={(e) => setFormMensagem(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white resize-none"
                  />
                </div>
              </div>

              {/* Botões */}
              <div className="p-3 sm:p-4 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setShowModalNovoEnvio(false)}
                  className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="px-3.5 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white font-semibold rounded-lg cursor-pointer transition-colors disabled:opacity-50"
                >
                  {isSending ? 'A Enviar...' : 'Enviar PDF'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CONVOCATÓRIA PARA ASSINATURA PRESENCIAL (NOTIFICAÇÃO SMS)          */}
      {/* ========================================================================= */}
      {showModalConvocar && convItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-4 sm:p-5 flex items-center justify-between shrink-0 sticky top-0 z-10 border-b border-emerald-700/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <span className="text-[10px] font-mono text-emerald-300 font-bold uppercase tracking-wider block">
                    Tratamento Oficial • Convocatória Presencial
                  </span>
                  <h3 className="font-extrabold text-sm sm:text-base">
                    Convocatória p/ Assinatura — #{convItem.protocoloNum}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModalConvocar(false)}
                className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarConvocar} noValidate className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 space-y-3.5 text-xs overflow-y-auto flex-1">
                {modalActionError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{modalActionError}</span>
                  </div>
                )}

                {/* Resumo do Requerente */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 space-y-1">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-1.5 mb-1">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Munícipe Requerente:</span>
                      <strong className="text-slate-900">{convItem.cidadaoNome || convItem.remetenteNome}</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Contacto SMS:</span>
                      <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {convItem.rawProtocol?.cidadaoTelefone || 'Telefone Registado'}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 truncate">
                    <strong>Assunto:</strong> {convItem.titulo}
                  </p>
                </div>

                {/* Data e Horário */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-800 font-bold mb-1">
                      Data Marcada para Comparecência *
                    </label>
                    <input
                      type="text"
                      value={convData}
                      onChange={(e) => setConvData(e.target.value)}
                      placeholder="Ex: 15/10/2026"
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-800 font-bold mb-1">
                      Horário de Atendimento *
                    </label>
                    <input
                      type="text"
                      value={convHorario}
                      onChange={(e) => setConvHorario(e.target.value)}
                      placeholder="Ex: 09:30"
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 font-bold"
                    />
                  </div>
                </div>

                {/* Local / Gabinete */}
                <div>
                  <label className="block text-slate-800 font-bold mb-1">
                    Gabinete / Local de Atendimento na Administração *
                  </label>
                  <input
                    type="text"
                    value={convLocal}
                    onChange={(e) => setConvLocal(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                {/* Documentos Necessários */}
                <div>
                  <label className="block text-slate-800 font-bold mb-1">
                    Documentos Originais a Apresentar para Assinatura *
                  </label>
                  <input
                    type="text"
                    value={convDocs}
                    onChange={(e) => setConvDocs(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                {/* Parecer / Despacho Oficial */}
                <div>
                  <label className="block text-slate-800 font-bold mb-1">
                    Parecer Técnico / Despacho Homologado *
                  </label>
                  <textarea
                    rows={3}
                    value={convParecer}
                    onChange={(e) => setConvParecer(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-emerald-600 resize-none"
                  />
                </div>

                {/* Opções de Notificação ao Munícipe (E-mail & SMS) */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                  <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider block">
                    Canais de Notificação ao Munícipe
                  </span>

                  {/* Opção E-mail */}
                  <div className="space-y-1.5">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={convNotificarEmail}
                        onChange={(e) => setConvNotificarEmail(e.target.checked)}
                        className="w-4 h-4 text-[#1054A3] rounded focus:ring-[#1054A3]"
                      />
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-[#1054A3]" />
                        Enviar Convocatória por E-mail
                      </span>
                    </label>

                    {convNotificarEmail && (
                      <div className="pl-6 pt-1">
                        <input
                          type="email"
                          placeholder="exemplo@gmail.com ou email.do.municipe@gmail.com"
                          value={convEmail}
                          onChange={(e) => setConvEmail(e.target.value)}
                          className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:border-[#1054A3]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Opção SMS */}
                  <div className="pt-2 border-t border-slate-200/80">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={convNotificarSms}
                        onChange={(e) => setConvNotificarSms(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                      />
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-emerald-700" />
                        Enviar Notificação por SMS para o telefone registado
                      </span>
                    </label>
                    <p className="text-[10px] text-slate-500 pl-6 mt-0.5">
                      Contacto: {convItem.rawProtocol?.cidadaoTelefone || 'Telefone Registado'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-3 sm:p-4 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setShowModalConvocar(false)}
                  className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer transition-colors flex items-center gap-2 shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Emitir Convocatória & Notificar Munícipe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {showModalDespacho && selectedItemForDespacho && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-200 flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0 sticky top-0 z-10 bg-white">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  {isAdminPlataforma ? 'Publicar no Portal / Responder Pedido' : 'Responder / Emitir Despacho'}
                </h3>
                <p className="text-[11px] text-slate-500 truncate max-w-sm mt-0.5">
                  Ref: {selectedItemForDespacho.titulo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModalDespacho(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSalvarDespacho} noValidate className="flex flex-col flex-1 overflow-hidden">
              <div className="p-4 sm:p-5 space-y-3.5 text-xs overflow-y-auto flex-1">
                {modalActionError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{modalActionError}</span>
                  </div>
                )}

                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-[11px] space-y-1 text-slate-600">
                  <p>
                    <strong>Origem:</strong> {selectedItemForDespacho.cidadaoNome ? `Munícipe ${selectedItemForDespacho.cidadaoNome}` : selectedItemForDespacho.remetenteNome}
                  </p>
                  <p>
                    <strong>Data de Entrada:</strong> {selectedItemForDespacho.dataHora}
                  </p>
                  {selectedItemForDespacho.mensagem && (
                    <p className="italic text-slate-500 pt-1 border-t border-slate-200/60">
                      "{selectedItemForDespacho.mensagem}"
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Novo Estado
                  </label>
                  {isAdminPlataforma ? (
                    <select
                      value={novoStatus}
                      onChange={(e) => setNovoStatus(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-800 focus:outline-none focus:border-[#1054A3]"
                    >
                      <option value="Publicado">Publicado no Portal Municipal (Disponível aos Munícipes)</option>
                      <option value="Em Análise">Em Redação / Edição de Fotografia</option>
                      <option value="Aguardando">Aguardando Informações Adicionais da Direção</option>
                    </select>
                  ) : (
                    <select
                      value={novoStatus}
                      onChange={(e) => setNovoStatus(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-800 focus:outline-none focus:border-[#1054A3]"
                    >
                      <option value="Despachado">Despachado (Validado e Homologado)</option>
                      <option value="Em Análise">Em Análise (A aguardar instrução técnica)</option>
                      <option value="Encaminhado">Encaminhado para Direção Competente</option>
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    {isAdminPlataforma ? 'Nota Editorial / Parecer de Publicação *' : 'Despacho / Parecer da Administração Municipal *'}
                  </label>
                  <textarea
                    rows={4}
                    placeholder={
                      isAdminPlataforma
                        ? 'Ex: Comunicado e fotos inseridos no portal municipal com sucesso. Notícia disponível na secção oficial.'
                        : 'Ex: Documento rececionado e validado. Providenciar reforço da fiscalização sanitária.'
                    }
                    value={despachoTexto}
                    onChange={(e) => {
                      setDespachoTexto(e.target.value);
                      if (modalActionError) setModalActionError('');
                    }}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white resize-none"
                  />
                </div>
              </div>

              <div className="p-3 sm:p-4 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setShowModalDespacho(false)}
                  className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white font-semibold rounded-lg cursor-pointer transition-colors"
                >
                  {isAdminPlataforma ? 'Confirmar Publicação' : 'Registar Despacho'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE GALERIA DE IMAGENS DO PEDIDO (APENAS IMAGENS E DOWNLOAD EM FORMATO IMAGEM) */}
      {selectedPhotoModal && selectedPhotoModal.fotos.length > 0 && (() => {
        const currentFoto = selectedPhotoModal.fotos[selectedPhotoModal.index] || selectedPhotoModal.fotos[0];
        const total = selectedPhotoModal.fotos.length;
        return (
          <div
            onClick={() => setSelectedPhotoModal(null)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50 overflow-y-auto animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 my-auto flex flex-col max-h-[90vh]"
            >
              <div className="bg-[#1054A3] text-white px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block tabular-nums">
                    {currentFoto.categoria} • Imagem {selectedPhotoModal.index + 1} de {total}
                  </span>
                  <h3 className="font-bold text-xs sm:text-sm truncate">
                    {selectedPhotoModal.titulo}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBaixarFotoSms(currentFoto)}
                    className="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    title="Descarregar esta imagem em formato de imagem"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Descarregar Imagem</span>
                  </button>
                  {total > 1 && (
                    <button
                      type="button"
                      onClick={() => handleBaixarTodasFotosSms(selectedPhotoModal.fotos)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer tabular-nums"
                      title="Descarregar todas as imagens em formato de imagem"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Todas ({total})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedPhotoModal(null)}
                    className="p-1.5 rounded-lg text-white hover:bg-white/20 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="relative p-3 bg-slate-950 flex items-center justify-center flex-1 min-h-[300px]">
                {total > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPhotoModal(prev =>
                        prev ? { ...prev, index: (prev.index - 1 + total) % total } : null
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black/85 text-white rounded-full cursor-pointer transition-colors"
                    title="Imagem Anterior"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}

                <img
                  src={currentFoto.url}
                  alt={currentFoto.categoria}
                  className="max-h-[60vh] w-auto max-w-full object-contain rounded-lg"
                />

                {total > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPhotoModal(prev =>
                        prev ? { ...prev, index: (prev.index + 1) % total } : null
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black/85 text-white rounded-full cursor-pointer transition-colors"
                    title="Próxima Imagem"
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
                      className={`relative w-20 h-14 rounded-md overflow-hidden border-2 shrink-0 cursor-pointer transition-all ${
                        idx === selectedPhotoModal.index ? 'border-[#1054A3] ring-2 ring-blue-200' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                      title={f.categoria}
                    >
                      <img src={f.url} alt={f.categoria} className="w-full h-full object-cover" />
                      <span className="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[9px] font-semibold px-1 truncate">
                        {f.categoria}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}


    </div>
  );
};
