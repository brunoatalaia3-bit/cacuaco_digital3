import React, { useState, useEffect, useRef } from 'react';
import { 
  Newspaper, Plus, Trash2, ShieldAlert, AlertTriangle, CheckCircle2, Clock, 
  Eye, Calendar, Sparkles, Tag, Info, AlertCircle, Image as ImageIcon,
  Upload, FolderOpen, Camera, Search, Filter, Check, Layers, X, Link2, RotateCcw,
  Send, MessageSquare, Building2, User, CheckSquare, Edit3, ArrowRight, CornerDownRight,
  ExternalLink, FileText, Smartphone, Inbox, CheckCheck, Sliders, ShieldCheck, Mail,
  RefreshCw
} from 'lucide-react';
import { 
  getStoredNews, 
  saveNewsList, 
  getStoredAlerts, 
  saveAlertsList, 
  getAggregatedGallery,
  ExtendedNewsItem, 
  ExtendedAlertItem, 
  MAX_SIMULTANEOUS_NEWS,
  getEditorialSettings,
  getStoredContentSMS,
  sendContentApprovalSMS,
  ContentApprovalSMS,
  EditorialSettings
} from '../../data/municipalStore';
import { uploadImagemOtimizada, sanitizarUrlImagem } from '../../utils/imageOptimizer';
import { apiCriarNoticia, apiListarNoticias, apiUploadImagem, apiEliminarNoticia, USE_PHP_BACKEND } from '../../services/apiConfig';
import { ImageDropzoneUploader } from '../common/ImageDropzoneUploader';
import { usePagination } from '../../hooks/usePagination';
import { PaginationControls } from '../common/PaginationControls';

interface AdminNoticiasProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
  onNavigateToTab?: (tab: string, subTab?: string) => void;
  currentUser?: {
    id?: string;
    nome?: string;
    cargo?: string;
    email?: string;
    nivel?: string;
    ambito?: string;
    areaSetorial?: string;
    direcaoId?: string;
    instituicaoDesignada?: string;
    instituicoesIds?: string[];
  };
}

// Catálogo de Fotografias Oficiais do Portal e Município de Cacuaco
const INSTITUTIONAL_PORTAL_PHOTOS = [
  {
    id: 'site-photo-1',
    titulo: 'Hospital Geral de Cacuaco Heróis de Kibando — Fachada & Bloco Central',
    categoria: 'Saúde',
    url: '/hospital_geral_cacuaco_1783077288761.jpg',
    origem: 'Rede Hospitalar do Município'
  },
  {
    id: 'site-photo-2',
    titulo: 'Nova Infraestrutura Escolar Moderna de Cacuaco — Educação',
    categoria: 'Educação',
    url: '/escola_moderna_1783077275597.jpg',
    origem: 'Direção Municipal da Educação'
  },
  {
    id: 'site-photo-3',
    titulo: 'Complexo Escolar Ndala Muleba — Salas Climatizadas',
    categoria: 'Educação',
    url: '/escola_ndala_muleba_1783077246437.jpg',
    origem: 'Rede Escolar Cacuaco'
  },
  {
    id: 'site-photo-4',
    titulo: 'Visita de Trabalho e Inspeção às Instalações Escolares',
    categoria: 'Educação',
    url: '/escola_visita_1783077261303.jpg',
    origem: 'Gabinete de Inspeção'
  },
  {
    id: 'site-photo-5',
    titulo: 'Administrador Municipal de Cacuaco — Fernando Francisco João',
    categoria: 'Geral',
    url: '/fernando_francisco_joao.jpg',
    origem: 'Gabinete do Administrador'
  },
  {
    id: 'site-photo-6',
    titulo: 'Hospital Geral de Cacuaco Heróis de Kibando — Cuidados e Triagem',
    categoria: 'Saúde',
    url: '/hospital_geral_cacuaco_1783077288761.jpg',
    origem: 'Direção Municipal da Saúde'
  },
  {
    id: 'site-photo-7',
    titulo: 'Estudantes e Ensino no Município de Cacuaco',
    categoria: 'Educação',
    url: '/escola_moderna_1783077275597.jpg',
    origem: 'Rede de Ensino'
  },
  {
    id: 'site-photo-8',
    titulo: 'Edifício Administrativo Municipal de Cacuaco',
    categoria: 'Ambiente',
    url: '/IMG-20260703-WA0032.jpg',
    origem: 'Sede Municipal'
  },
  {
    id: 'site-photo-9',
    titulo: 'Comércio, Feiras e Atendimento ao Munícipe',
    categoria: 'Comércio',
    url: '/cacuaco_sede_banner_1790785538665.jpg',
    origem: 'Comércio & Licenciamento'
  },
  {
    id: 'site-photo-10',
    titulo: 'Infraestruturas e Serviços Comunitários de Cacuaco',
    categoria: 'Infraestruturas',
    url: '/IMG-20260703-WA0032.jpg',
    origem: 'Direção de Infraestruturas'
  },
  {
    id: 'site-photo-11',
    titulo: 'Liderança e Sessão de Trabalho da Administração de Cacuaco',
    categoria: 'Geral',
    url: '/adm_cacuaco_wide_hero_1790785522710.jpg',
    origem: 'Administração Municipal'
  },
  {
    id: 'site-photo-12',
    titulo: 'Sede e Distrito Central de Cacuaco',
    categoria: 'Infraestruturas',
    url: '/cacuaco_sede_banner_1790785538665.jpg',
    origem: 'Distrito Sede'
  }
];

export const AdminNoticias: React.FC<AdminNoticiasProps> = ({ onShowFeedback, userRole = 'admin_plataforma', currentUser }) => {
  // Determinação de Permissões:
  // REGRA ESTRITA: Apenas o Administrador da Plataforma Digital (admin_plataforma) pode postar, publicar e eliminar notícias públicas no Portal.
  const isContentManager = userRole === 'admin_plataforma' ||
                           userRole === 'gestor_conteudo' || 
                           currentUser?.nivel === 'admin_plataforma' ||
                           currentUser?.nivel === 'gestor_conteudo' || 
                           (currentUser as any)?.role === 'admin_plataforma' ||
                           (currentUser as any)?.role === 'gestor_conteudo' ||
                           (currentUser as any)?.nivelAcesso === 7 ||
                           currentUser?.areaSetorial === 'Comunicação Social e Imprensa' ||
                           (Boolean(currentUser?.cargo) && String(currentUser?.cargo).toLowerCase().includes('plataforma')) ||
                           (Boolean(currentUser?.cargo) && String(currentUser?.cargo).toLowerCase().includes('conteúdo')) ||
                           (Boolean(currentUser?.cargo) && String(currentUser?.cargo).toLowerCase().includes('conteudo')) ||
                           (Boolean(currentUser?.cargo) && String(currentUser?.cargo).toLowerCase().includes('imprensa'));
  const isAdminSupervisor = userRole === 'admin_geral' || userRole === 'admin_auxiliar' || userRole === 'admin';
  const isContentManagerOrAdmin = isContentManager || isAdminSupervisor;
  const isGestorDirecao = userRole === 'gestor_direcao' || userRole === 'gestor_institucional';
  const isVisualizador = userRole === 'visualizador';
  const canSupervise = isContentManager || isAdminSupervisor;

  // Sub-abas do painel
  const [subTab, setSubTab] = useState<'noticias' | 'propostas_direcoes' | 'urgencias' | 'minhas_pautas'>('noticias');

  // Estados de Notícias
  const [newsList, setNewsList] = useState<ExtendedNewsItem[]>([]);
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [previewItem, setPreviewItem] = useState<ExtendedNewsItem | null>(null);

  // Estados de Eliminação com Confirmação In-App
  const [newsToDelete, setNewsToDelete] = useState<ExtendedNewsItem | null>(null);
  const [alertToDelete, setAlertToDelete] = useState<ExtendedAlertItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form Notícia / Pauta
  const [newsTitle, setNewsTitle] = useState('');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsCategory, setNewsCategory] = useState('Educação');
  const [newsImage, setNewsImage] = useState('/IMG-20260703-WA0032.webp');
  const [newsDurationHours, setNewsDurationHours] = useState<number>(168); // 7 Dias por defeito
  const [newsOrigemDirecaoId, setNewsOrigemDirecaoId] = useState(currentUser?.direcaoId || 'educacao');
  const [newsOrigemDirecaoNome, setNewsOrigemDirecaoNome] = useState(currentUser?.areaSetorial || 'Direção Municipal da Educação');
  const [newsObservacaoRevisao, setNewsObservacaoRevisao] = useState('');

  // Modal de Parecer / Devolução de Pauta
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [selectedProposalToReview, setSelectedProposalToReview] = useState<ExtendedNewsItem | null>(null);
  const [reviewNote, setReviewNote] = useState('');

  // Gestão de Fotografias
  const [showSiteGalleryModal, setShowSiteGalleryModal] = useState(false);
  const [galleryFilterCategory, setGalleryFilterCategory] = useState('Todas');
  const [gallerySearchQuery, setGallerySearchQuery] = useState('');
  const [showManualUrlInput, setShowManualUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Estados de Urgências / Alertas
  const [alertsList, setAlertsList] = useState<ExtendedAlertItem[]>([]);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertType, setAlertType] = useState<'info' | 'warning' | 'urgente'>('urgente');
  const [alertContent, setAlertContent] = useState('');
  const [alertDurationHours, setAlertDurationHours] = useState<number>(72); // 3 Dias por defeito

  const loadAll = async () => {
    try {
      const apiRes = await apiListarNoticias(1, 50);
      if (apiRes && apiRes.itens && Array.isArray(apiRes.itens) && apiRes.itens.length > 0) {
        const mapped: ExtendedNewsItem[] = apiRes.itens.map((n: any) => {
          const img = sanitizarUrlImagem(n.imagem, '/IMG-20260703-WA0032.webp');
          return {
            id: String(n.id),
            title: n.titulo,
            summary: n.resumo || '',
            content: n.conteudo || n.resumo || '',
            category: n.categoria || 'Geral',
            image: img,
            imageUrl: img,
            date: n.data_publicacao || new Date().toISOString().split('T')[0],
            featured: Boolean(n.destaque),
            author: n.autor || 'Gabinete de Comunicação Social',
            status: 'Publicado',
            views: 0
          };
        });
        setNewsList(mapped);
      } else {
        const allNews = getStoredNews(true);
        setNewsList(allNews);
      }
    } catch {
      const allNews = getStoredNews(true);
      setNewsList(allNews);
    }
    setAlertsList(getStoredAlerts(true));
  };

  useEffect(() => {
    loadAll();
    window.addEventListener('municipal_news_changed', loadAll);
    window.addEventListener('municipal_alerts_changed', loadAll);
    return () => {
      window.removeEventListener('municipal_news_changed', loadAll);
      window.removeEventListener('municipal_alerts_changed', loadAll);
    };
  }, []);

  // Ajustar sub-aba padrão baseada no perfil
  useEffect(() => {
    if (!canSupervise) {
      setSubTab('minhas_pautas');
    }
  }, [userRole, canSupervise]);

  // Contagens
  const publishedNews = newsList.filter(n => n.status === 'Publicado' || n.status === 'Aprovada' || !n.status);
  const pendingProposals = newsList.filter(n => n.status === 'Em Revisão' || n.status === 'Rascunho');
  const activePublishedCount = publishedNews.filter(n => n.status !== 'Expirado').length;
  const isNewsLimitReached = activePublishedCount >= MAX_SIMULTANEOUS_NEWS;

  const {
    currentPage: pubPage,
    setCurrentPage: setPubPage,
    pageSize: pubPageSize,
    setPageSize: setPubPageSize,
    totalItems: pubTotalItems,
    totalPages: pubTotalPages,
    paginatedItems: publishedNewsPaginadas,
    startIndex: pubStartIndex,
    endIndex: pubEndIndex
  } = usePagination(publishedNews, { initialPageSize: 6 });

  // Filtragem das pautas da Direção ou Instituição do utilizador
  const myDirectionProposals = newsList.filter(n => {
    if (currentUser?.instituicaoDesignada && (n.origemDirecaoNome === currentUser.instituicaoDesignada || n.submetidoPorInstituicao === currentUser.instituicaoDesignada)) {
      return true;
    }
    if (currentUser?.direcaoId && n.origemDirecaoId === currentUser.direcaoId) {
      return true;
    }
    return n.submetidoPor === currentUser?.nome || n.submetidoPor === currentUser?.email;
  });

  // Abrir Modal de Nova Notícia / Pauta
  const handleOpenCreateModal = () => {
    setEditingNewsId(null);
    setNewsTitle('');
    setNewsSummary('');
    setNewsContent('');
    const defaultCat = currentUser?.areaSetorial 
      ? currentUser.areaSetorial.replace('Direção Municipal de ', '').replace('Direção Municipal da ', '') 
      : (currentUser?.instituicaoDesignada ? 'Educação' : 'Geral');
    setNewsCategory(defaultCat);
    setNewsImage('/escola_moderna_1783077275597.jpg');
    setNewsDurationHours(168);
    setNewsOrigemDirecaoId(currentUser?.direcaoId || 'educacao');
    setNewsOrigemDirecaoNome(currentUser?.instituicaoDesignada || currentUser?.areaSetorial || 'Instituição Municipal de Cacuaco');
    setNewsObservacaoRevisao('');
    setShowManualUrlInput(false);
    setShowNewsModal(true);
  };

  // Abrir Modal de Edição (para Gestor de Conteúdo ou para Ajustar Pauta)
  const handleOpenEditModal = (item: ExtendedNewsItem) => {
    setEditingNewsId(item.id);
    setNewsTitle(item.title);
    setNewsSummary(item.summary);
    setNewsContent(item.content || item.summary);
    setNewsCategory(item.category);
    setNewsImage(item.image || '/hospital_geral_cacuaco_1783077288761.jpg');
    setNewsDurationHours(item.displayDurationHours || 168);
    setNewsOrigemDirecaoId(item.origemDirecaoId || 'educacao');
    setNewsOrigemDirecaoNome(item.origemDirecaoNome || 'Direção Municipal da Educação');
    setNewsObservacaoRevisao(item.observacaoRevisao || '');
    setShowManualUrlInput(false);
    setShowNewsModal(true);
  };

  // Upload direto de imagem com compressão automática WebP
  const handleDirectImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecione um ficheiro de imagem válido (JPG, PNG, WebP).');
      return;
    }

    try {
      const res = await uploadImagemOtimizada(file, 'noticia');
      setNewsImage(res.url);
      onShowFeedback(`Fotografia otimizada em WebP (${res.reducaoPercentual}% menor e pronta para publicação)!`);
    } catch (err) {
      console.error(err);
      onShowFeedback('Erro ao processar e comprimir imagem.');
    }
  };

  // Galeria unificada
  const getAllSitePhotos = () => {
    const list = [...INSTITUTIONAL_PORTAL_PHOTOS];
    try {
      const gal = getAggregatedGallery();
      gal.forEach(item => {
        if (item.fotoUrl && !list.some(p => p.url === item.fotoUrl)) {
          list.push({
            id: 'gal-' + item.id,
            titulo: item.titulo,
            categoria: item.categoria === 'Saúde & Hospitais' ? 'Saúde' : item.categoria === 'Escolas & Educação' ? 'Educação' : 'Geral',
            url: item.fotoUrl,
            origem: item.origem || 'Galeria Municipal'
          });
        }
      });
    } catch (err) {
      console.error('Erro ao ler galeria agregada:', err);
    }
    return list;
  };

  const allSitePhotos = getAllSitePhotos();

  const filteredSitePhotos = allSitePhotos.filter(photo => {
    const matchesCat = galleryFilterCategory === 'Todas' || photo.categoria.toLowerCase().includes(galleryFilterCategory.toLowerCase());
    const matchesSearch = !gallerySearchQuery.trim() || 
      photo.titulo.toLowerCase().includes(gallerySearchQuery.toLowerCase()) || 
      photo.origem.toLowerCase().includes(gallerySearchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleOpenLivePreviewForm = () => {
    const expHours = newsDurationHours || 1440;
    let durationLabel = '60 Dias (2 Meses)';
    if (expHours === 24) durationLabel = '24 Horas (1 Dia)';
    else if (expHours === 48) durationLabel = '48 Horas (2 Dias)';
    else if (expHours === 72) durationLabel = '3 Dias';
    else if (expHours === 168) durationLabel = '7 Dias (1 Semana)';
    else if (expHours === 360) durationLabel = '15 Dias';
    else if (expHours === 720) durationLabel = '30 Dias (1 Mês)';
    else if (expHours === 1440) durationLabel = '60 Dias (2 Meses)';

    setPreviewItem({
      id: editingNewsId || 'preview-temp',
      title: newsTitle || 'Título da Notícia / Pauta Municipal',
      summary: newsSummary || 'Resumo do conteúdo a ser publicado no Portal do Munícipe de Cacuaco...',
      content: newsContent || newsSummary || 'Conteúdo integral detalhado com todas as informações institucionais.',
      category: newsCategory,
      date: new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }),
      image: newsImage ? sanitizarUrlImagem(newsImage.trim(), '') : '',
      status: 'Publicado',
      origemDirecaoNome: newsOrigemDirecaoNome,
      displayDurationLabel: durationLabel
    });
    setShowLivePreview(true);
  };

  const handleOpenRowPreview = (item: ExtendedNewsItem) => {
    setPreviewItem(item);
    setShowLivePreview(true);
  };

  // Submissão / Salvamento com validação estrita de RBAC
  const handleSaveNewsForm = (e: React.FormEvent, requestedStatus: 'Publicado' | 'Em Revisão' | 'Rascunho') => {
    e.preventDefault();

    if (isVisualizador) {
      onShowFeedback('Ação Bloqueada: O perfil de Visualizador não pode enviar propostas ou publicar notícias.');
      return;
    }

    if (!newsTitle.trim() || !newsSummary.trim()) {
      alert('Por favor preencha o título e o resumo da notícia.');
      return;
    }

    // REGRA DE SEGURANÇA: Se o utilizador NÃO for Gestor de Conteúdo (Nível 7),
    // ele NUNCA pode postar ou publicar diretamente como 'Publicado'.
    // O seu estado é forçado para 'Em Revisão' (encaminhado para o Gestor de Conteúdo).
    let targetStatus: 'Publicado' | 'Em Revisão' | 'Rascunho' = requestedStatus;
    if (!isContentManager && targetStatus === 'Publicado') {
      targetStatus = 'Em Revisão';
    }

    if (targetStatus === 'Publicado' && !editingNewsId && isNewsLimitReached) {
      alert(`Limite de ${MAX_SIMULTANEOUS_NEWS} notícias ativas atingido! Elimine ou aguarde que uma notícia antiga expire.`);
      return;
    }

    // Calcula data de expiração
    let expiresAt: string | undefined = undefined;
    let durationLabel = '7 Dias (1 Semana)';

    const expHours = newsDurationHours || 168;
    const expDate = new Date(Date.now() + expHours * 3600 * 1000);
    expiresAt = expDate.toISOString();

    if (expHours === 24) durationLabel = '24 Horas (1 Dia)';
    else if (expHours === 48) durationLabel = '48 Horas (2 Dias)';
    else if (expHours === 72) durationLabel = '3 Dias';
    else if (expHours === 168) durationLabel = '7 Dias (1 Semana)';
    else if (expHours === 360) durationLabel = '15 Dias';
    else if (expHours === 720) durationLabel = '30 Dias (1 Mês)';
    else if (expHours === 1440) durationLabel = '60 Dias (2 Meses)';

    let feedbackMsg = '';
    let updatedList: ExtendedNewsItem[];

    if (editingNewsId) {
      // Edição de item existente
      const existing = newsList.find(n => n.id === editingNewsId);

      const safeNewsImage = newsImage.trim() ? sanitizarUrlImagem(newsImage.trim(), '') : '';

      if (targetStatus === 'Publicado') {
        feedbackMsg = 'Notícia aprovada e publicada oficialmente no Portal Público pelo Administrador da Plataforma Digital!';
      } else if (!isContentManager) {
        feedbackMsg = 'Pauta/Notícia atualizada e reencaminhada ao Administrador da Plataforma Digital!';
      } else {
        feedbackMsg = 'Pauta guardada em revisão editorial.';
      }

      updatedList = newsList.map(n => {
        if (n.id === editingNewsId) {
          return {
            ...n,
            title: newsTitle.trim(),
            summary: newsSummary.trim(),
            content: newsContent.trim() || newsSummary.trim(),
            category: newsCategory,
            image: safeNewsImage,
            displayDurationHours: newsDurationHours,
            expiresAt,
            displayDurationLabel: durationLabel,
            status: targetStatus,
            origemDirecaoId: newsOrigemDirecaoId,
            origemDirecaoNome: newsOrigemDirecaoNome,
            observacaoRevisao: newsObservacaoRevisao,
            aprovadoPor: targetStatus === 'Publicado' ? (currentUser?.nome || 'Administrador da Plataforma Digital') : n.aprovadoPor,
            dataAprovacao: targetStatus === 'Publicado' ? new Date().toLocaleDateString('pt-PT') : n.dataAprovacao
          };
        }
        return n;
      });
    } else {
      const safeNewsImage = newsImage.trim() ? sanitizarUrlImagem(newsImage.trim(), '') : '';

      // Nova Proposta ou Nova Notícia
      if (targetStatus === 'Publicado') {
        feedbackMsg = 'Notícia publicada instantaneamente no Portal do Munícipe!';
      } else {
        feedbackMsg = 'Pauta/Notícia encaminhada com sucesso ao Administrador da Plataforma Digital! A equipa fará a revisão e a publicação oficial.';
      }

      const newNewsItem: ExtendedNewsItem = {
        id: 'news-' + Date.now(),
        title: newsTitle.trim(),
        summary: newsSummary.trim(),
        content: newsContent.trim() || newsSummary.trim(),
        category: newsCategory,
        date: new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }),
        image: safeNewsImage,
        status: targetStatus,
        origemDirecaoId: newsOrigemDirecaoId,
        origemDirecaoNome: newsOrigemDirecaoNome,
        submetidoPor: currentUser?.nome || (currentUser?.nivel === 'operador' || currentUser?.nivel === 'operador_institucional' ? 'Operador Institucional' : 'Gestor de Direção'),
        submetidoPorCargo: currentUser?.cargo || (currentUser?.nivel === 'operador' || currentUser?.nivel === 'operador_institucional' ? 'Operador da Instituição' : 'Direção Municipal'),
        submetidoPorDirecao: newsOrigemDirecaoNome,
        submetidoPorInstituicao: currentUser?.instituicaoDesignada,
        instituicaoDesignada: currentUser?.instituicaoDesignada,
        dataSubmissao: new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
        observacaoRevisao: newsObservacaoRevisao,
        displayDurationHours: newsDurationHours,
        expiresAt,
        displayDurationLabel: durationLabel,
        aprovadoPor: targetStatus === 'Publicado' ? (currentUser?.nome || 'Administrador da Plataforma Digital') : undefined,
        dataAprovacao: targetStatus === 'Publicado' ? new Date().toLocaleDateString('pt-PT') : undefined
      };
      updatedList = [newNewsItem, ...newsList];
    }

    const res = saveNewsList(updatedList);
    if (res.success) {
      apiCriarNoticia({
        titulo: newsTitle.trim(),
        resumo: newsSummary.trim(),
        conteudo: newsContent.trim() || newsSummary.trim(),
        categoria: newsCategory,
        imagem: newsImage,
        autor: currentUser?.nome || 'Gabinete de Comunicação Social',
        destaque: targetStatus === 'Publicado'
      }).then(() => {
        loadAll();
      }).catch(e => console.warn('Replicação de notícia no MySQL (/noticias/criar.php):', e.message));

      onShowFeedback(feedbackMsg);
      setNewsTitle('');
      setNewsSummary('');
      setNewsContent('');
      setEditingNewsId(null);
      setShowNewsModal(false);
    } else {
      alert(res.message);
    }
  };

  // Aprovação direta pelo Administrador da Plataforma Digital
  const handleApproveAndPublishProposal = (item: ExtendedNewsItem) => {
    if (!isContentManager) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital tem competência para aprovar e publicar oficialmente notícias no Portal.');
      return;
    }

    if (isNewsLimitReached) {
      alert(`Limite de ${MAX_SIMULTANEOUS_NEWS} notícias ativas atingido! Elimine ou aguarde que uma notícia antiga expire antes de aprovar novas.`);
      return;
    }

    const updatedList = newsList.map(n => {
      if (n.id === item.id) {
        return {
          ...n,
          status: 'Publicado' as const,
          aprovadoPor: currentUser?.nome || 'Administrador da Plataforma Digital',
          dataAprovacao: new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
        };
      }
      return n;
    });

    const res = saveNewsList(updatedList);
    if (res.success) {
      apiCriarNoticia({
        titulo: item.title,
        resumo: item.summary,
        conteudo: item.content || item.summary,
        categoria: item.category,
        imagem: item.image,
        autor: currentUser?.nome || 'Administrador da Plataforma Digital',
        destaque: true
      }).catch(e => console.warn('Aprovação de notícia no MySQL:', e.message));

      onShowFeedback(`Pauta da "${item.origemDirecaoNome || 'Direção'}" aprovada e publicada no Portal Oficial pelo Administrador da Plataforma Digital!`);
    } else {
      alert(res.message);
    }
  };

  // Enviar Parecer / Devolver Pauta para Ajustes
  const handleOpenFeedbackModal = (item: ExtendedNewsItem) => {
    setSelectedProposalToReview(item);
    setReviewNote(item.motivoRejeicaoOuAjuste || '');
    setShowFeedbackModal(true);
  };

  const handleSaveProposalFeedback = (statusFinal: 'Em Revisão' | 'Rejeitado') => {
    if (!selectedProposalToReview) return;

    const updatedList = newsList.map(n => {
      if (n.id === selectedProposalToReview.id) {
        return {
          ...n,
          status: statusFinal,
          motivoRejeicaoOuAjuste: reviewNote.trim() || 'Ajustes solicitados pela equipa editorial do Gabinete de Comunicação.'
        };
      }
      return n;
    });

    const res = saveNewsList(updatedList);
    if (res.success) {
      onShowFeedback(statusFinal === 'Rejeitado' ? 'Proposta de pauta arquivada.' : 'Parecer editorial enviado à Direção Municipal!');
      setShowFeedbackModal(false);
      setSelectedProposalToReview(null);
      setReviewNote('');
    } else {
      alert(res.message);
    }
  };

  const handleDeleteNews = (id: string) => {
    if (!isContentManager) {
      onShowFeedback('Acesso Bloqueado: Apenas o Administrador da Plataforma Digital pode eliminar artigos da agenda pública.');
      return;
    }

    const item = newsList.find(n => n.id === id);
    if (item) {
      setNewsToDelete(item);
    } else {
      // Fallback direto se item não estiver mapeado na lista
      const updated = newsList.filter(n => n.id !== id);
      setNewsList(updated);
      saveNewsList(updated);
      apiEliminarNoticia(id);
      onShowFeedback('Artigo eliminado com sucesso.');
    }
  };

  const handleConfirmDeleteNews = async () => {
    if (!newsToDelete) return;
    if (!isContentManager) {
      onShowFeedback('Acesso Bloqueado: Apenas o Administrador da Plataforma Digital pode eliminar artigos.');
      setNewsToDelete(null);
      return;
    }

    setIsDeleting(true);
    const targetId = newsToDelete.id;
    try {
      // 1. Atualização otimista imediata na lista
      const updated = newsList.filter(n => n.id !== targetId);
      setNewsList(updated);
      saveNewsList(updated);

      // 2. Eliminação permanente no Firestore / API
      await apiEliminarNoticia(targetId);

      // 3. Notificação e feedback
      window.dispatchEvent(new Event('municipal_news_changed'));
      onShowFeedback('Notícia eliminada com sucesso pelo Administrador da Plataforma Digital.');
    } catch (err) {
      console.warn('Aviso ao eliminar notícia:', err);
      onShowFeedback('Notícia removida do acervo municipal.');
    } finally {
      setIsDeleting(false);
      setNewsToDelete(null);
    }
  };

  // Gestão de Alertas / Urgências
  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isContentManager) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital pode emitir alertas oficiais no Portal.');
      return;
    }

    if (!alertTitle.trim() || !alertContent.trim()) {
      alert('Por favor preencha o título e o conteúdo do alerta.');
      return;
    }

    let expiresAt: string | undefined = undefined;
    let durationLabel = 'Sem Limite (Permanente)';

    if (alertDurationHours > 0) {
      const expDate = new Date(Date.now() + alertDurationHours * 3600 * 1000);
      expiresAt = expDate.toISOString();
      if (alertDurationHours === 24) durationLabel = '24 Horas (1 Dia)';
      else if (alertDurationHours === 48) durationLabel = '48 Horas (2 Dias)';
      else if (alertDurationHours === 72) durationLabel = '3 Dias';
      else if (alertDurationHours === 168) durationLabel = '7 Dias';
    }

    const newAlert: ExtendedAlertItem = {
      id: 'alert-' + Date.now(),
      title: alertTitle.trim(),
      type: alertType,
      date: new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }),
      content: alertContent.trim(),
      status: 'Ativo',
      displayDurationHours: alertDurationHours,
      expiresAt,
      displayDurationLabel: durationLabel
    };

    saveAlertsList([newAlert, ...alertsList]);
    onShowFeedback('Urgência / Alerta de Emergência publicado no topo do Portal Público!');
    setAlertTitle('');
    setAlertContent('');
    setShowAlertModal(false);
  };

  const handleDeleteAlert = (id: string) => {
    if (!isContentManager) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital pode remover alertas do Portal.');
      return;
    }

    const alertItem = alertsList.find(a => a.id !== id);
    const updated = alertsList.filter(a => a.id !== id);
    setAlertsList(updated);
    saveAlertsList(updated);
    window.dispatchEvent(new Event('municipal_alerts_changed'));
    onShowFeedback('Alerta de emergência removido pelo Administrador da Plataforma Digital.');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* BANNER DE GOVERNANÇA EDITORIAL INSTITUCIONAL (REGRA EXPLICADA) */}
      {!isContentManagerOrAdmin && (
        <div className="p-4 bg-gradient-to-r from-blue-50 via-sky-50 to-indigo-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row items-start gap-3.5 shadow-xs">
          <div className="p-2 bg-[#1054A3] text-white rounded-xl shrink-0 mt-0.5 shadow-xs">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1 text-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-[#1054A3] uppercase tracking-wide">
                Regra Editorial & Comunicação Institucional
              </span>
              <span className="bg-blue-100 text-[#1054A3] font-bold px-2 py-0.5 rounded text-[10px]">
                Operador / Direção → Administrador da Plataforma Digital
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed font-medium">
              No caso do <strong>Operador</strong> e <strong>Gestor de Direção</strong>, as publicações de conteúdo (Notícias, Eventos, Fotos da Galeria) <strong>NÃO carecem de aprovação do Gestor de Instituição ou Diretor de Escola</strong>. Ao registar uma pauta ou notícia, ela é <strong>automaticamente encaminhada ao Administrador da Plataforma Digital</strong>, responsável pela validação editorial e publicação oficial no Portal do Munícipe.
            </p>
          </div>
        </div>
      )}

      {/* CABEÇALHO DO MÓDULO COM ABAS ESTATÍSTICAS */}
      <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-[#1054A3]" />
              <h3 className="text-base font-extrabold text-[#1054A3] uppercase tracking-wide">
                {isContentManagerOrAdmin ? 'Redação, Gestão Editorial & Imprensa Municipal' : 'Pautas & Comunicação com o Administrador da Plataforma Digital'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {isContentManagerOrAdmin
                ? 'Validação de pautas recebidas das Direções Municipais, publicação de notícias no portal público e emissão de alertas.'
                : 'Encaminhe notícias, notas de imprensa e fotografias da sua Direção Municipal diretamente ao Administrador da Plataforma Digital.'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isContentManagerOrAdmin && (
              <span className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                isNewsLimitReached ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-blue-50 text-[#1054A3]'
              }`}>
                <Tag className="w-3.5 h-3.5" />
                <span>{activePublishedCount} / {MAX_SIMULTANEOUS_NEWS} Notícias no Portal</span>
              </span>
            )}

            {pendingProposals.length > 0 && isContentManagerOrAdmin && (
              <span className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-amber-500 text-slate-950 flex items-center gap-1.5 shadow-xs">
                <Clock className="w-3.5 h-3.5" />
                <span>{pendingProposals.length} Proposta{pendingProposals.length > 1 ? 's' : ''} das Direções</span>
              </span>
            )}
          </div>
        </div>

        {/* ABAS DE NAVEGAÇÃO */}
        <div className="flex gap-2 border-t border-slate-100 pt-3 overflow-x-auto no-scrollbar">
          {/* Aba 1: Para Gestor de Conteúdo e Admins: Notícias do Portal */}
          {isContentManagerOrAdmin && (
            <button
              onClick={() => setSubTab('noticias')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                subTab === 'noticias'
                  ? 'bg-[#1054A3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Newspaper className="w-4 h-4" />
              <span>1. Notícias do Portal (Publicadas)</span>
              <span className="bg-white/20 text-white px-1.5 py-0.2 rounded-full text-[10px]">
                {publishedNews.length}
              </span>
            </button>
          )}

          {/* Aba 2: Propostas Recebidas das Direções (Para Gestor de Conteúdo) */}
          {isContentManagerOrAdmin && (
            <button
              onClick={() => setSubTab('propostas_direcoes')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 relative ${
                subTab === 'propostas_direcoes'
                  ? 'bg-[#1054A3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Send className="w-4 h-4 text-amber-300" />
              <span>2. Propostas das Direções Municipais</span>
              {pendingProposals.length > 0 && (
                <span className="bg-amber-400 text-slate-950 font-black px-1.5 py-0.2 rounded-full text-[10px]">
                  {pendingProposals.length}
                </span>
              )}
            </button>
          )}

          {/* Aba para Gestor de Direção: Minhas Pautas Encaminhadas */}
          {!isContentManagerOrAdmin && (
            <button
              onClick={() => setSubTab('minhas_pautas')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                subTab === 'minhas_pautas'
                  ? 'bg-[#1054A3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Send className="w-4 h-4 text-amber-500" />
              <span>Minhas Pautas Encaminhadas ao Administrador da Plataforma Digital</span>
              <span className="bg-blue-100 text-[#1054A3] px-2 py-0.5 rounded-full text-[10px] font-bold">
                {myDirectionProposals.length}
              </span>
            </button>
          )}

          {/* Aba de Notícias Públicas Gerais (Consulta para Direção) */}
          {!isContentManagerOrAdmin && (
            <button
              onClick={() => setSubTab('noticias')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                subTab === 'noticias'
                  ? 'bg-[#1054A3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Eye className="w-4 h-4 text-slate-500" />
              <span>Notícias Atualmente no Portal Público ({publishedNews.length})</span>
            </button>
          )}

          {/* Aba 3: Urgências e Alertas */}
          {isContentManagerOrAdmin && (
            <button
              onClick={() => setSubTab('urgencias')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                subTab === 'urgencias'
                  ? 'bg-[#1054A3] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-rose-500" />
              <span>3. Urgências & Alertas Municipais</span>
              <span className="bg-rose-100 text-rose-700 px-1.5 py-0.2 rounded-full text-[10px] font-bold">
                {alertsList.length}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ABA: MINHAS PAUTAS ENCAMINHADAS (VISÃO DO GESTOR DE DIREÇÃO) */}
      {/* ========================================================================= */}
      {subTab === 'minhas_pautas' && !isContentManagerOrAdmin && (
        <div className="space-y-6">
          {/* BARRA DE AÇÃO PRINCIPAL */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 border border-slate-200 rounded-2xl shadow-xs">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Pautas da sua Direção Submetidas para Publicação
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Acompanhe o estado de aprovação e publicação das propostas enviadas ao Administrador da Plataforma Digital.
              </p>
            </div>

            <button
              onClick={handleOpenCreateModal}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-medium text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Encaminhar Nova Pauta ao Administrador da Plataforma Digital</span>
            </button>
          </div>

          {/* LISTA DAS MINHAS PAUTAS */}
          {myDirectionProposals.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1054A3] flex items-center justify-center mx-auto">
                <Send className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Nenhuma pauta encaminhada até ao momento
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Deseja divulgar uma atividade, inauguração, projeto ou aviso da sua Direção Municipal? 
                Clique no botão acima para redigir a proposta e encaminhar diretamente ao Administrador da Plataforma Digital.
              </p>
              <button
                onClick={handleOpenCreateModal}
                className="mt-2 px-4 py-2 bg-[#1054A3] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Encaminhar Primeira Pauta
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {myDirectionProposals.map((item) => (
                <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 hover:border-[#1054A3] transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 w-full">
                      {item.image ? (
                        <img 
                          src={item.image} 
                          alt={item.title} 
                          className="w-full sm:w-24 h-40 sm:h-20 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100" 
                        />
                      ) : (
                        <div className="w-full sm:w-24 h-28 sm:h-20 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}

                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-[#1054A3] border border-blue-100">
                            {item.category}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500">
                            Submetido em {item.dataSubmissao || item.date}
                          </span>
                        </div>

                        <h4 className="text-sm font-bold text-slate-900 leading-snug">
                          {item.title}
                        </h4>

                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {item.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end gap-2 shrink-0">
                      {/* STATUS BADGES */}
                      {item.status === 'Publicado' && (
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Publicado no Portal pelo Administrador da Plataforma Digital</span>
                        </span>
                      )}

                      {(item.status === 'Em Revisão' || item.status === 'Rascunho' || !item.status) && (
                        <span className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-bold flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Pendente de Avaliação na Plataforma Digital</span>
                        </span>
                      )}

                      {item.status === 'Rejeitado' && (
                        <span className="px-3 py-1 bg-rose-50 text-rose-800 border border-rose-200 rounded-full text-xs font-bold flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                          <span>Devolvido para Ajustes</span>
                        </span>
                      )}

                      {item.aprovadoPor && (
                        <span className="text-[11px] text-slate-500 font-medium">
                          Validado por: <strong>{item.aprovadoPor}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Parecer do Administrador da Plataforma Digital se houver */}
                  {item.motivoRejeicaoOuAjuste && (
                    <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-xs space-y-1">
                      <span className="font-bold text-amber-900 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-amber-700" />
                        Parecer do Administrador da Plataforma Digital:
                      </span>
                      <p className="text-amber-800 italic">"{item.motivoRejeicaoOuAjuste}"</p>
                    </div>
                  )}

                  {/* AÇÕES */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <button
                      onClick={() => handleOpenRowPreview(item)}
                      className="text-[#1054A3] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Pré-visualizar Como Munícipe</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEditModal(item)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                        <span>Ajustar Conteúdo da Pauta</span>
                      </button>

                      <button
                        onClick={() => handleDeleteNews(item.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                        title="Eliminar pauta"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA: PROPOSTAS DAS DIREÇÕES MUNICIPAIS (VISÃO DO GESTOR DE CONTEÚDO) */}
      {/* ========================================================================= */}
      {subTab === 'propostas_direcoes' && isContentManagerOrAdmin && (
        <div className="space-y-6">
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-[#1054A3] uppercase tracking-wide">
                Fila de Pautas & Notícias Encaminhadas pelas Direções Municipais
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Revise os textos das direções, enquadre o estilo jornalístico e publique diretamente no portal oficial.
              </p>
            </div>

            <span className="text-xs font-bold bg-blue-50 text-[#1054A3] px-3 py-1 rounded-full border border-blue-100">
              {pendingProposals.length} Pauta{pendingProposals.length !== 1 ? 's' : ''} a Aguardar Revisão
            </span>
          </div>

          {pendingProposals.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Todas as pautas das Direções Municipais foram avaliadas!
              </h4>
              <p className="text-xs text-slate-500">
                Não existem pautas pendentes no momento. Novas submissões aparecerão aqui automaticamente.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {pendingProposals.map((item) => (
                <div key={item.id} className="bg-white border-2 border-amber-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex flex-col sm:flex-row items-start gap-3 sm:gap-4 w-full">
                      {item.image ? (
                        <img 
                          src={item.image} 
                          alt={item.title} 
                          className="w-full sm:w-28 h-44 sm:h-24 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100" 
                        />
                      ) : (
                        <div className="w-full sm:w-28 h-28 sm:h-24 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                          <ImageIcon className="w-6 h-6" />
                        </div>
                      )}

                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-800">
                            {item.origemDirecaoNome || 'Direção Municipal'}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            {item.category}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            Submetido por: <strong>{item.submetidoPor || 'Gestor de Direção'}</strong> ({item.submetidoPorCargo || 'Nível 3'})
                          </span>
                        </div>

                        <h4 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                          {item.title}
                        </h4>

                        <p className="text-xs text-slate-600 leading-relaxed">
                          {item.summary}
                        </p>

                        {item.observacaoRevisao && (
                          <p className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 p-2 rounded-lg font-medium">
                            <strong>Nota da Direção:</strong> {item.observacaoRevisao}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* BOTÕES DE AÇÃO EDITORIAL DO GESTOR DE CONTEÚDO */}
                    <div className="flex flex-row lg:flex-col gap-2 shrink-0 self-start">
                      <button
                        onClick={() => handleApproveAndPublishProposal(item)}
                        className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg flex items-center gap-1.5 cursor-pointer transition-all"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Aprovar & Publicar no Portal</span>
                      </button>

                      <button
                        onClick={() => handleOpenEditModal(item)}
                        className="px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-800 font-medium text-xs rounded-lg border border-slate-300 flex items-center gap-1.5 cursor-pointer transition-all"
                      >
                        <Edit3 className="w-4 h-4 text-slate-600" />
                        <span>Rever Texto & Foto Oficial</span>
                      </button>

                      <button
                        onClick={() => handleOpenFeedbackModal(item)}
                        className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                        <span>Solicitar Ajustes à Direção</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA: NOTÍCIAS DO PORTAL (PUBLICADAS) */}
      {/* ========================================================================= */}
      {subTab === 'noticias' && (
        <div className="space-y-6">
          
          {/* Alerta de Limite se atingido */}
          {isNewsLimitReached && isContentManagerOrAdmin && (
            <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-xl flex items-start gap-3 text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-extrabold uppercase">Limite Máximo de 20 Notícias Simultâneas no Portal Atingido</p>
                <p className="font-medium text-amber-800">
                  O portal público já possui 20 notícias ativas em exibição. Elimine ou arquive notícias antigas antes de publicar novas.
                </p>
              </div>
            </div>
          )}

          {/* Bar de Ação */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 border border-slate-200 rounded-2xl shadow-xs">
            <span className="text-xs font-bold text-slate-700 uppercase">
              {isContentManagerOrAdmin ? `Artigos Publicados no Portal (${publishedNews.length})` : `Notícias em Exibição no Portal Público (${publishedNews.length})`}
            </span>
            
            {isContentManagerOrAdmin ? (
              <button
                onClick={handleOpenCreateModal}
                disabled={isNewsLimitReached}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-xs transition-all ${
                  isNewsLimitReached
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-[#1054A3] hover:bg-blue-700 text-white'
                }`}
              >
                <Plus className="w-4 h-4 text-amber-400" />
                <span>Publicar Nova Notícia Direta</span>
              </button>
            ) : (
              <button
                onClick={handleOpenCreateModal}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Encaminhar Nova Pauta ao Administrador da Plataforma Digital</span>
              </button>
            )}
          </div>

          {/* Lista de Notícias */}
          {publishedNews.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2 shadow-xs">
              <Newspaper className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">Nenhuma notícia publicada</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Não existem notícias ou editais publicados no portal neste momento. Utilize o botão acima para redigir e publicar uma nova matéria.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {publishedNewsPaginadas.map((item) => (
                <div 
                  key={item.id} 
                  className={`bg-white border rounded-2xl p-4 shadow-xs flex flex-col justify-between space-y-3 transition-all ${
                    item.status === 'Expirado' ? 'border-rose-200 bg-rose-50/30 opacity-75' : 'border-slate-200 hover:border-blue-400'
                  }`}
                >
                <div className="space-y-2.5">
                  <div className="relative h-44 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                    {item.image ? (
                      <img 
                        src={item.image} 
                        alt={item.title} 
                        className="w-full h-full object-cover" 
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 gap-1 p-3">
                        <FileText className="w-8 h-8 text-slate-300" />
                        <span className="text-[10px] font-semibold text-slate-400">Sem fotografia</span>
                      </div>
                    )}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 bg-slate-950/80 text-white text-[10px] font-bold rounded-md backdrop-blur-xs">
                        {item.category}
                      </span>
                      {item.origemDirecaoNome && (
                        <span className="px-2 py-0.5 bg-[#1054A3]/90 text-white text-[10px] font-bold rounded-md backdrop-blur-xs">
                          {item.origemDirecaoNome}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {item.date}
                    </span>
                    {item.displayDurationLabel && (
                      <span className="flex items-center gap-1 text-[#1054A3] font-bold">
                        <Clock className="w-3 h-3" />
                        {item.displayDurationLabel}
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                    {item.title}
                  </h4>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <button
                    onClick={() => handleOpenRowPreview(item)}
                    className="text-[#1054A3] font-bold hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Pré-visualizar</span>
                  </button>

                  {isContentManagerOrAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEditModal(item)}
                        className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                        title="Editar notícia"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteNews(item.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="Eliminar notícia"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            </div>

            {publishedNews.length > 0 && (
              <div className="pt-2">
                <PaginationControls
                  currentPage={pubPage}
                  totalPages={pubTotalPages}
                  totalItems={pubTotalItems}
                  startIndex={pubStartIndex}
                  endIndex={pubEndIndex}
                  pageSize={pubPageSize}
                  onPageChange={setPubPage}
                  onPageSizeChange={setPubPageSize}
                  pageSizeOptions={[4, 6, 12, 24]}
                  itemName="notícias publicadas"
                />
              </div>
            )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA: URGÊNCIAS & ALERTAS (APENAS GESTOR DE CONTEÚDO / ADMIN) */}
      {/* ========================================================================= */}
      {subTab === 'urgencias' && isContentManagerOrAdmin && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white p-4 border border-slate-200 rounded-2xl shadow-xs">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                Alertas e Urgências Prioritárias no Topo do Portal
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Emitir comunicados de aviso, vacinação, trânsito ou proteção civil.
              </p>
            </div>

            <button
              onClick={() => setShowAlertModal(true)}
              className="w-full sm:w-auto justify-center px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Emitir Novo Alerta</span>
            </button>
          </div>

          {alertsList.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2 shadow-xs">
              <AlertTriangle className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">Nenhum alerta ou aviso ativo</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Não existem alertas ou avisos de urgência emitidos no momento. Utilize o botão acima para emitir comunicados urgentes para os munícipes.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {alertsList.map((alert) => (
                <div key={alert.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                        alert.type === 'urgente' ? 'bg-rose-100 text-rose-800' : alert.type === 'warning' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {alert.type}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">{alert.date}</span>
                      {alert.displayDurationLabel && (
                        <span className="text-[10px] text-purple-700 bg-purple-50 px-2 py-0.5 rounded font-bold">
                          {alert.displayDurationLabel}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{alert.title}</h4>
                    <p className="text-xs text-slate-600">{alert.content}</p>
                  </div>

                  <button
                    onClick={() => handleDeleteAlert(alert.id)}
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer shrink-0"
                    title="Eliminar Alerta"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DE CRIAÇÃO / EDIÇÃO / ENCAMINHAMENTO DE PAUTA */}
      {/* ========================================================================= */}
      {showNewsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl max-w-2xl w-full shadow-2xl flex flex-col my-auto max-h-[92vh] sm:max-h-[88vh] overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-3.5 bg-white shrink-0 sticky top-0 z-10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-[#1054A3] rounded-xl">
                  {isContentManagerOrAdmin ? <Newspaper className="w-5 h-5" /> : <Send className="w-5 h-5 text-amber-500" />}
                </div>
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {isContentManagerOrAdmin
                      ? (editingNewsId ? 'Editar & Publicar Notícia Oficial' : 'Publicar Nova Notícia no Portal')
                      : 'Encaminhar Proposta de Notícia ao Administrador da Plataforma Digital'}
                  </h4>
                  <p className="text-[11px] sm:text-xs text-slate-500 hidden sm:block">
                    {isContentManagerOrAdmin
                      ? 'Preencha os dados oficiais para publicação imediata no Portal do Munícipe.'
                      : 'Submeta o artigo e fotografia da sua Direção. O Administrador da Plataforma Digital avaliará e publicará no portal.'}
                  </p>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowNewsModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form 
              onSubmit={(e) => handleSaveNewsForm(e, isContentManagerOrAdmin ? 'Publicado' : 'Em Revisão')} 
              className="flex flex-col flex-1 overflow-hidden min-h-0"
            >
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">

            {/* DIREÇÃO DE ORIGEM & CATEGORIA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Direção Municipal de Origem *
                </label>
                <select
                  value={newsOrigemDirecaoId}
                  onChange={(e) => {
                    setNewsOrigemDirecaoId(e.target.value);
                    const sel = e.target.options[e.target.selectedIndex].text;
                    setNewsOrigemDirecaoNome(sel);
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-[#1054A3]"
                >
                  <option value="educacao">Direção Municipal da Educação</option>
                  <option value="saude">Direção Municipal da Saúde</option>
                  <option value="infraestruturas">Direção de Infraestruturas e Obras</option>
                  <option value="transportes">Direção de Transportes e Tráfego</option>
                  <option value="promocao">Direção de Promoção Económica</option>
                  <option value="ambiente">Direção de Ambiente e Salubridade</option>
                  <option value="fiscalizacao">Direção de Fiscalização</option>
                  <option value="administracao">Gabinete do Administrador Municipal</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Categoria Temática *
                </label>
                <select
                  value={newsCategory}
                  onChange={(e) => setNewsCategory(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:ring-2 focus:ring-[#1054A3]"
                >
                  <option value="Educação">Educação & Ensino</option>
                  <option value="Saúde">Saúde & Hospitais</option>
                  <option value="Infraestruturas">Infraestruturas & Vias</option>
                  <option value="Ambiente">Ambiente & Salubridade</option>
                  <option value="Comércio">Comércio & Economia</option>
                  <option value="Transportes">Transportes & Tráfego</option>
                  <option value="Geral">Geral & Administração</option>
                </select>
              </div>
            </div>

            {/* TÍTULO */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Título da Notícia / Pauta *
              </label>
              <input 
                type="text" 
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="Ex: Entrega de Novas Carteiras Escolares e Kits Pedagógicos..."
                required
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-[#1054A3]"
              />
            </div>

            {/* RESUMO / LEAD */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Resumo da Notícia (Lead Informativo) *
              </label>
              <textarea 
                value={newsSummary}
                onChange={(e) => setNewsSummary(e.target.value)}
                placeholder="Breve resumo em 2-3 linhas destacando os pontos principais da pauta..."
                rows={2}
                required
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-[#1054A3]"
              />
            </div>

            {/* CONTEÚDO COMPLETO */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Texto Integral da Notícia
              </label>
              <textarea 
                value={newsContent}
                onChange={(e) => setNewsContent(e.target.value)}
                placeholder="Descreva todos os detalhes, datas, declarações e informações relevantes..."
                rows={4}
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-[#1054A3]"
              />
            </div>

            {/* SELEÇÃO E ANEXO DE FOTOGRAFIA OTIMIZADA */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <ImageDropzoneUploader
                label="Fotografia da Notícia / Pauta"
                preset="noticia"
                value={newsImage}
                aspectRatio="video"
                onChange={(caminho, previewUrl, stats) => {
                  setNewsImage(previewUrl || caminho);
                  if (stats) {
                    onShowFeedback(`Fotografia otimizada em WebP (${stats.reducaoPercentual}% menor)!`);
                  }
                }}
                onRemove={() => setNewsImage('')}
                helpText="Redimensionamento automático para 1280×800 WebP com qualidade oficial de imprensa."
                required
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowSiteGalleryModal(true)}
                  className="px-3 py-1.5 bg-[#1054A3] hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>Escolher do Catálogo Municipal ({allSitePhotos.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowManualUrlInput(!showManualUrlInput)}
                  className="text-[11px] text-slate-500 hover:text-slate-800 font-semibold underline flex items-center gap-1 cursor-pointer"
                >
                  <Link2 className="w-3 h-3" />
                  <span>{showManualUrlInput ? 'Ocultar URL manual' : 'Inserir URL direta'}</span>
                </button>
              </div>

              {showManualUrlInput && (
                <input
                  type="text"
                  value={newsImage}
                  onChange={(e) => setNewsImage(e.target.value)}
                  placeholder="Ex: /uploads/noticia.webp ou /IMG-20260703-WA0032.jpg"
                  className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg"
                />
              )}
            </div>

            {/* OBSERVAÇÃO INTERNA PARA A PLATAFORMA DIGITAL (SE FOR GESTOR DE DIREÇÃO) */}
            {!isContentManagerOrAdmin && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Observações / Mensagem para o Administrador da Plataforma Digital (Opcional)
                </label>
                <input 
                  type="text" 
                  value={newsObservacaoRevisao}
                  onChange={(e) => setNewsObservacaoRevisao(e.target.value)}
                  placeholder="Ex: Favor dar destaque na página inicial antes de sexta-feira..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800"
                />
              </div>
            )}

            {/* TEMPO DE EXIBIÇÃO NO SITE (SE FOR ADMINISTRADOR DA PLATAFORMA DIGITAL) */}
            {isContentManagerOrAdmin && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Tempo de Exibição Ativa no Portal
                </label>
                <select
                  value={newsDurationHours}
                  onChange={(e) => setNewsDurationHours(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800"
                >
                  <option value={24}>24 Horas (1 Dia)</option>
                  <option value={72}>3 Dias</option>
                  <option value={168}>7 Dias (1 Semana) — Recomendado</option>
                  <option value={360}>15 Dias</option>
                  <option value={720}>30 Dias (1 Mês)</option>
                </select>
              </div>
            )}

              </div>

              {/* Sticky Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-100 px-4 sm:px-6 py-3 bg-slate-50 shrink-0 sticky bottom-0 z-10">
                <button
                  type="button"
                  onClick={handleOpenLivePreviewForm}
                  className="px-3 py-1.5 text-xs font-bold text-[#1054A3] hover:bg-blue-50 rounded-xl flex items-center gap-1.5 cursor-pointer w-full sm:w-auto justify-center sm:justify-start"
                >
                  <Eye className="w-4 h-4" />
                  <span>Pré-visualizar Artigo</span>
                </button>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setShowNewsModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl cursor-pointer"
                  >
                    Cancelar
                  </button>

                  {isContentManagerOrAdmin ? (
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md cursor-pointer flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-amber-400" />
                      <span>Publicar Notícia Oficial</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-xl cursor-pointer flex items-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>Encaminhar ao Administrador da Plataforma Digital</span>
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DE PARECER / SOLICITAÇÃO DE AJUSTES PELO GESTOR DE CONTEÚDO */}
      {/* ========================================================================= */}
      {showFeedbackModal && selectedProposalToReview && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-lg w-full shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-xs sm:text-sm font-extrabold text-[#1054A3] uppercase tracking-wide flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                <span>Devolver Pauta à Direção Municipal</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setShowFeedbackModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-700">
                Pauta: <strong>{selectedProposalToReview.title}</strong>
              </p>
              <p className="text-xs text-slate-500">
                Destinatário: <strong>{selectedProposalToReview.origemDirecaoNome || 'Direção Municipal'}</strong> ({selectedProposalToReview.submetidoPor})
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Parecer Editorial / Ajustes Solicitados *
              </label>
              <textarea 
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Ex: Favor anexar fotos com melhor resolução e confirmar a data oficial da inauguração..."
                rows={4}
                required
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:ring-2 focus:ring-[#1054A3]"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => handleSaveProposalFeedback('Rejeitado')}
                className="w-full sm:w-auto px-3 py-2 text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-xl cursor-pointer text-center"
              >
                Arquivar Pauta
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setShowFeedbackModal(false)}
                  className="px-3 py-2 text-slate-600 hover:bg-slate-100 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveProposalFeedback('Em Revisão')}
                  className="px-4 py-2 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5 text-amber-400" />
                  <span>Enviar Parecer à Direção</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DE CATÁLOGO FOTOGRÁFICO DO MUNICÍPIO */}
      {/* ========================================================================= */}
      {showSiteGalleryModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl max-w-4xl w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-3.5 bg-white shrink-0 sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[#1054A3]" />
                <h4 className="text-xs sm:text-sm font-extrabold text-[#1054A3] uppercase tracking-wide">
                  Catálogo de Fotografias Oficiais de Cacuaco
                </h4>
              </div>
              <button 
                type="button" 
                onClick={() => setShowSiteGalleryModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {/* Filtros da Galeria */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative w-full sm:w-2/3">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input 
                    type="text" 
                    value={gallerySearchQuery} 
                    onChange={(e) => setGallerySearchQuery(e.target.value)} 
                    placeholder="Pesquisar foto institucional..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                  />
                </div>

                <select 
                  value={galleryFilterCategory}
                  onChange={(e) => setGalleryFilterCategory(e.target.value)}
                  className="w-full sm:w-1/3 py-2 px-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  <option value="Todas">Todas as Categorias</option>
                  <option value="Educação">Educação & Escolas</option>
                  <option value="Saúde">Saúde & Hospitais</option>
                  <option value="Infraestruturas">Infraestruturas</option>
                  <option value="Ambiente">Ambiente</option>
                  <option value="Geral">Geral & Administração</option>
                </select>
              </div>

              {/* Grid de Fotos */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3 overflow-y-auto p-1">
                {filteredSitePhotos.map((photo) => (
                  <div 
                    key={photo.id}
                    onClick={() => {
                      setNewsImage(photo.url);
                      setShowSiteGalleryModal(false);
                      onShowFeedback('Fotografia oficial selecionada com sucesso!');
                    }}
                    className={`group relative rounded-xl overflow-hidden border-2 cursor-pointer transition-all hover:scale-[1.02] ${
                      newsImage === photo.url ? 'border-[#1054A3] ring-2 ring-[#1054A3]/30' : 'border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <img 
                      src={photo.url} 
                      alt={photo.titulo} 
                      loading="lazy"
                      decoding="async"
                      className="w-full h-24 sm:h-28 object-cover" 
                    />
                    <div className="p-2 bg-white space-y-0.5">
                      <span className="text-[9px] font-bold text-[#1054A3] block uppercase">{photo.categoria}</span>
                      <p className="text-[10px] font-medium text-slate-800 line-clamp-2">{photo.titulo}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 px-4 sm:px-6 py-3 bg-slate-50 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowSiteGalleryModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DE EMISSÃO DE ALERTA DE EMERGÊNCIA */}
      {/* ========================================================================= */}
      {showAlertModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <form onSubmit={handleCreateAlert} className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-lg w-full shadow-2xl space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-xs sm:text-sm font-extrabold text-rose-700 uppercase tracking-wide flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <span>Emitir Alerta Prioritário no Portal</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setShowAlertModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Título do Alerta *</label>
              <input 
                type="text" 
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                placeholder="Ex: Alerta de Vacinação Contra Poliomielite..."
                required
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Nível de Urgência</label>
                <select
                  value={alertType}
                  onChange={(e) => setAlertType(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  <option value="urgente">Urgente / Emergência</option>
                  <option value="warning">Aviso / Condicionamento</option>
                  <option value="info">Informativo / Campanha</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Tempo de Exibição</label>
                <select
                  value={alertDurationHours}
                  onChange={(e) => setAlertDurationHours(Number(e.target.value))}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  <option value={24}>24 Horas</option>
                  <option value={72}>3 Dias</option>
                  <option value={168}>7 Dias</option>
                  <option value={0}>Sem Limite (Permanente)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Conteúdo do Alerta *</label>
              <textarea 
                value={alertContent}
                onChange={(e) => setAlertContent(e.target.value)}
                placeholder="Descreva as instruções para os munícipes..."
                rows={3}
                required
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setShowAlertModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold uppercase rounded-xl cursor-pointer"
              >
                Publicar Alerta
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL DE PRÉ-VISUALIZAÇÃO AO VIVO COMO NO PORTAL PÚBLICO */}
      {/* ========================================================================= */}
      {showLivePreview && previewItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl max-w-3xl w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden shadow-2xl my-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-3.5 bg-white shrink-0 sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-blue-50 text-[#1054A3] rounded-lg">
                  <Eye className="w-4 h-4" />
                </span>
                <h4 className="text-xs font-extrabold text-[#1054A3] uppercase tracking-wider">
                  Pré-visualização Oficial no Portal do Munícipe
                </h4>
              </div>
              <button 
                type="button" 
                onClick={() => setShowLivePreview(false)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ARTIGO ESTILIZADO */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
              <div className="relative h-48 sm:h-64 rounded-xl sm:rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                {previewItem.image ? (
                  <img 
                    src={previewItem.image} 
                    alt={previewItem.title} 
                    className="w-full h-full object-cover" 
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 text-slate-400 gap-1.5 p-4 text-center">
                    <FileText className="w-10 h-10 text-slate-300" />
                    <span className="text-xs font-semibold text-slate-400">Sem fotografia associada</span>
                  </div>
                )}
                <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 bg-slate-950/80 text-white text-[10px] sm:text-xs font-bold rounded-lg backdrop-blur-xs">
                    {previewItem.category}
                  </span>
                  {previewItem.origemDirecaoNome && (
                    <span className="px-2.5 py-1 bg-[#1054A3]/90 text-white text-[10px] sm:text-xs font-bold rounded-lg backdrop-blur-xs">
                      {previewItem.origemDirecaoNome}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] sm:text-xs text-slate-500 font-medium">
                <span>{previewItem.date}</span>
                <span>•</span>
                <span>Administração Municipal de Cacuaco</span>
              </div>

              <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 leading-tight">
                {previewItem.title}
              </h2>

              <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed border-l-4 border-[#1054A3] pl-3 py-1 bg-blue-50/50 rounded-r-xl">
                {previewItem.summary}
              </p>

              <div className="text-xs sm:text-sm text-slate-600 leading-relaxed space-y-3 pt-2">
                {previewItem.content ? (
                  previewItem.content.split('\n').map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))
                ) : (
                  <p>{previewItem.summary}</p>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 px-4 sm:px-6 py-3 bg-slate-50 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setShowLivePreview(false)}
                className="px-5 py-2 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs"
              >
                Fechar Visualização
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE ELIMINAÇÃO DE NOTÍCIA (EXCLUSIVO GESTOR DE CONTEÚDO) */}
      {newsToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 bg-rose-100 rounded-full">
                <Trash2 className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Eliminar Notícia do Portal</h3>
                <p className="text-xs text-slate-500">Ação exclusiva do Administrador da Plataforma Digital</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold bg-[#1054A3] text-white px-2 py-0.5 rounded">
                  {newsToDelete.category}
                </span>
                <span className="text-xs text-slate-500">{newsToDelete.date}</span>
              </div>
              <p className="text-sm font-bold text-slate-900 leading-snug">
                {newsToDelete.title}
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Tem a certeza que deseja eliminar definitivamente este artigo? Ele deixará de estar visível para todos os munícipes na página inicial e na agenda oficial.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setNewsToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteNews}
                disabled={isDeleting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>A eliminar...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirmar Eliminação</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
