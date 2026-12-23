import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, Lock, User, LogOut, LayoutDashboard, Newspaper, GraduationCap, 
  FileText, MessageSquare, Users, Plus, Trash2, Edit3, CheckCircle2, 
  Search, Eye, Settings, ShieldAlert, Key, Building2, RefreshCw, Filter, Clock,
  Calendar, Image, Folder, Activity, Globe, Menu, X, ChevronDown, ChevronRight, Layers, ShieldCheck, UserCheck,
  Phone, HelpCircle, Landmark, Check, HeartPulse, ArrowRight, ArrowUpRight, AlertCircle, Inbox, CheckSquare,
  FileCheck2, Send, CornerDownRight, BarChart2, Truck, Store, Bookmark, FileDown, Smartphone, ClipboardList, Mail, Database
} from 'lucide-react';
import { CacuacoLogo } from '../../components/CacuacoLogo';
import { AdminUtilizadores } from '../../components/admin/AdminUtilizadores';
import { RoleType, NivelAcesso, AmbitoTipo, PermissaoAcao } from '../../types';
import { 
  getNivelLabel, 
  getNivelBadge, 
  getAmbitoLabel, 
  canPerformAction, 
  isModuleAllowed, 
  LISTA_DIRECOES_MUNICIPAIS,
  filterDirectionsByScope,
  filterInstitutionsByScope,
  isMatchingDirecaoId,
  normalizeDirecaoId,
  resolveDirecaoConfigKey,
  matchesProtocolToDirecao
} from '../../utils/rbac';
import { AdminEventos } from '../../components/admin/AdminEventos';
import { AdminGaleria } from '../../components/admin/AdminGaleria';
import { AdminCarrossel } from '../../components/admin/AdminCarrossel';
import { AdminConfiguracoes } from '../../components/admin/AdminConfiguracoes';
import { AdminArquivos } from '../../components/admin/AdminArquivos';
import { AdminDirecoes } from '../../components/admin/AdminDirecoes';
import { AdminNoticias } from '../../components/admin/AdminNoticias';
import { AdminEscolas } from '../../components/admin/AdminEscolas';
import { AdminInstituicoes } from '../../components/admin/AdminInstituicoes';
import { AdminFAQ } from '../../components/admin/AdminFAQ';
import { AdminTransportesModule } from '../../components/admin/AdminTransportesModule';
import { AdminPromocaoEconomica } from '../../components/admin/AdminPromocaoEconomica';
import { AdminFiscalizacaoSection } from '../../components/admin/AdminFiscalizacaoSection';
import { AdminAgriculturaSection } from '../../components/admin/AdminAgriculturaSection';
import { AdminAcaoSocialSection } from '../../components/admin/AdminAcaoSocialSection';
import { AdminComunicacoesSMS } from '../../components/admin/AdminComunicacoesSMS';
import { AdminAtendenteBalcao } from '../../components/admin/AdminAtendenteBalcao';
import { AdminProtocolosDirecao } from '../../components/admin/AdminProtocolosDirecao';
import { DirecaoExplorerPadrao } from '../../components/DirecaoExplorerPadrao';
import { DIRECAO_CONFIGS } from '../../data/direcoesEntidadesData';
import { HealthExplorer } from '../../components/HealthExplorer';
import { DIRECOES_MUNICIPAIS_DATA } from '../../data/direcoesData';
import { getStoredNews, authenticateUser, UserAccountItem, getStoredUsers, saveStoredUsers, getStoredProtocols, getStoredComunicadosInstitucionais, markAllSmsAsRead } from '../../data/municipalStore';
import { apiLoginAdmin, apiLogoutAdmin, USE_PHP_BACKEND, isPhpEnvironmentActive } from '../../services/apiConfig';
import { guardarSessao, limparSessao } from '../../utils/session';
import { AdminPerfilModal } from '../../components/admin/AdminPerfilModal';
import { AdminExecutiveOverview } from '../../components/admin/AdminExecutiveOverview';
import { AdminDirecoesExecutivas } from '../../components/admin/AdminDirecoesExecutivas';

/**
 * PAINEL ADMINISTRATIVO COM ARQUITETURA BASEADA EM:
 * 1. NÍVEL DE ACESSO (Admin Geral, Gestor de Direção, Gestor Institucional, Operador, Atendente, Visualizador)
 * 2. ÂMBITO (Município, Direção, Instituição)
 * 3. PERMISSÕES (Visualizar, Criar, Editar, Eliminar, Aprovar, Administrar)
 */

interface MockNoticia {
  id: number;
  titulo: string;
  categoria: string;
  data: string;
  autor: string;
  status: 'Publicado' | 'Rascunho';
}

interface MockEscola {
  id: string;
  nome: string;
  director: string;
  tipo: string;
  alunos: number;
  status: 'Ativa' | 'Em Manutenção';
}

interface MockMensagem {
  id: number;
  cidadao: string;
  assunto: string;
  data: string;
  bairro: string;
  status: 'Pendente' | 'Respondida';
}

export interface AdminUserSession {
  id: string;
  nome: string;
  cargo: string;
  email: string;
  senha?: string;
  foto?: string;
  nivel: NivelAcesso;
  ambitoTipo: AmbitoTipo;
  direcaoId?: string;
  instituicoesIds?: string[];
  permissoes: PermissaoAcao[];
  badge: string;
  ambito: string;
  areaSetorial?: string;
  direcaoNome?: string;
  instituicaoDesignada?: string;
}

export interface MinhaAtividadeItem {
  id: string;
  momento: string;
  descricao: string;
  detalhe?: string;
}

const getRoleDisplayName = (
  nivel: NivelAcesso, 
  direcaoId?: string, 
  instituicoesIds?: string[], 
  instituicaoDesignada?: string, 
  cargo?: string
): string => {
  return getNivelLabel(nivel, direcaoId, instituicoesIds, instituicaoDesignada, cargo);
};

const getRoleBadgeText = (
  nivel: NivelAcesso, 
  direcaoId?: string, 
  instituicoesIds?: string[], 
  instituicaoDesignada?: string, 
  cargo?: string
): string => {
  return getNivelBadge(nivel, direcaoId, instituicoesIds, instituicaoDesignada, cargo);
};

/**
 * Estruturas preparadas para integração futura com PHP/MySQL Backend
 */
export interface MunicipalDashboardKPI {
  id: string;
  label: string;
  valor: number | string;
  subtexto?: string;
  moduloAlvo?: MainMenuType;
  subTabAlvo?: string;
  requerPermissao?: string;
}

export interface ProcessoPendenteItem {
  id: string;
  codigo: string;
  titulo: string;
  modulo: string;
  data: string;
  urgencia: 'alta' | 'media' | 'normal';
  targetTab?: MainMenuType;
  targetSubTab?: string;
  requerPermissao?: string;
}

export interface AtividadeRecenteItem {
  id: string;
  codigo: string;
  acao: string;
  descricao: string;
  dataHora: string;
  status: 'concluido' | 'analise' | 'encaminhado' | 'pendente';
  requerPermissao?: string;
}

// CATEGORIAS DE MENU PRINCIPAL
export type MainMenuType = 
  | 'dashboard'
  | 'direcoes_admin'
  | 'comunicacao'
  | 'servicos'
  | 'estrutura'
  | 'utilizadores'
  | 'configuracoes';

export const AdminPage: React.FC = () => {
  // Estado de Autenticação (Requer Login Seguro para Aceder ao Painel)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('cacuaco_active_user_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        return !!parsed && !!parsed.email;
      }
    } catch {}
    return false;
  });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginSenha, setLoginSenha] = useState('');
  const [loginError, setLoginError] = useState('');

  // Utilizador Ativo na Sessão (Preenchido dinamicamente após login)
  const [userSession, setUserSession] = useState<AdminUserSession>(() => {
    try {
      const stored = localStorage.getItem('cacuaco_active_user_session');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.email) return parsed;
      }
    } catch {}
    return {
      id: '1',
      nome: 'Francisco João',
      cargo: 'Administrador Municipal',
      email: 'admin.geral@cacuaco.gov.ao',
      nivel: 'admin_geral',
      ambitoTipo: 'municipio',
      ambito: 'Município (Geral)',
      permissoes: ['visualizar'],
      badge: 'Administrador'
    };
  });

  // Sincronizar sessão ativa no LocalStorage para que outros componentes (ex: Footer) saibam se o Gestor de Conteúdo está ligado
  useEffect(() => {
    if (isAuthenticated && userSession) {
      try {
        localStorage.setItem('cacuaco_active_user_session', JSON.stringify(userSession));
        window.dispatchEvent(new Event('cacuaco_session_changed'));
      } catch (e) {
        console.error('Erro ao guardar sessão ativa:', e);
      }
    } else {
      try {
        localStorage.removeItem('cacuaco_active_user_session');
        window.dispatchEvent(new Event('cacuaco_session_changed'));
      } catch (e) {
        console.error('Erro ao remover sessão ativa:', e);
      }
    }
  }, [isAuthenticated, userSession]);

  // Encerrar sessão automaticamente quando a API PHP devolver HTTP 401 (sessão expirada/revogada)
  useEffect(() => {
    const onSessionExpired = (evt: Event) => {
      const detail = (evt as CustomEvent<{ message?: string }>)?.detail;
      limparSessao();
      setIsAuthenticated(false);
      setLoginError(detail?.message || 'A sua sessão expirou. Por favor, inicie sessão novamente.');
      setActiveMainTab('dashboard');
    };
    window.addEventListener('cacuaco_session_expired', onSessionExpired);
    return () => window.removeEventListener('cacuaco_session_expired', onSessionExpired);
  }, []);

  // NAVEGAÇÃO PRINCIPAL (EXATAMENTE 6 MENUS PRINCIPAIS)
  const [activeMainTab, setActiveMainTab] = useState<MainMenuType>('dashboard');

  // SUB-ABAS DE NAVEGAÇÃO INTERNA
  const [comunicacaoSubTab, setComunicacaoSubTab] = useState<'noticias' | 'carrossel' | 'eventos' | 'galeria' | 'faq'>('noticias');
  const [servicosSubTab, setServicosSubTab] = useState<'servicos_guias' | 'protocolos_direcao' | 'comunicados_direcao' | 'mensagens' | 'contactos'>('servicos_guias');
  const [estruturaSubTab, setEstruturaSubTab] = useState<
    'direcoes' | 'escolas' | 'hospitais' | 'transportes' | 'promocao' | 'social' | 'cultura' | 'energia' | 'infraestruturas' | 'agricultura' | 'fiscalizacao' | 'ambiente'
  >('direcoes');
  const [utilizadoresSubTab, setUtilizadoresSubTab] = useState<'utilizadores_contas'>('utilizadores_contas');
  const [gestorDirecaoTab, setGestorDirecaoTab] = useState<'instituicoes' | 'ferramentas' | 'protocolos'>('instituicoes');


  // Identificação de Admin Geral / Admin Adjunto
  const isAdminOrAdjunto = userSession.nivel === 'admin_geral' || userSession.nivel === 'admin_auxiliar' || (userSession as any).role === 'admin' || (userSession as any).role === 'admin_adjunto';

  // Contar APENAS SMS não lidas (em tempo real)
  const getComsCount = (): number => {
    const list = getStoredComunicadosInstitucionais();
    const naoLidas = list.filter(c => !c.lido);

    // N1 - Admin Geral: só recebe de atendentes/direções
    if (userSession.nivel === 'admin_geral') {
      return naoLidas.filter(c =>
        c.destinatarioTipo === 'admin_geral' ||
        c.direcaoDestinoId === 'admin_geral'
      ).length;
    }

    // N2 - Admin Adjunto: só recebe de direções, admin geral e atendentes
    if (userSession.nivel === 'admin_auxiliar') {
      return naoLidas.filter(c =>
        c.remetenteNome?.toLowerCase().includes('direção') ||
        c.remetenteNome?.toLowerCase().includes('admin') ||
        c.remetenteNome?.toLowerCase().includes('atendente') ||
        c.destinatarioTipo === 'admin_adjunto' ||
        c.direcaoDestinoId === 'admin_auxiliar'
      ).length;
    }

    // N3 - Administrador da Plataforma Digital: só pedidos de publicação
    if (userSession.nivel === 'admin_plataforma' || (userSession.nivel as string) === 'gestor_conteudo') {
      return naoLidas.filter(c =>
        c.destinatarioTipo === 'admin_plataforma' ||
        (c.destinatarioTipo as string) === 'gestor_conteudo' ||
        c.direcaoDestinoId === 'conteudo' ||
        c.direcaoDestinoId === 'admin_plataforma' ||
        c.assunto?.toLowerCase().includes('publicação') ||
        c.assunto?.toLowerCase().includes('notícia')
      ).length;
    }

    // N3/N4 - Direção/Coordenador: só da sua direção ou instituição
    if (userSession.nivel === 'gestor_institucional' || 
        userSession.nivel === 'gestor_direcao' ||
        userSession.nivel === 'coordenador_instituicao') {
      const myDir = normalizeDirecaoId(userSession.direcaoId || '');
      return naoLidas.filter(c =>
        isMatchingDirecaoId(c.direcaoDestinoId, myDir) ||
        isMatchingDirecaoId(c.direcaoDestinoNome, myDir) ||
        c.direcaoDestinoId === `todas_${myDir}` ||
        (userSession.instituicoesIds || []).some(id => c.direcaoDestinoId === id) ||
        (userSession.instituicaoDesignada && c.destinatarioNome?.toLowerCase().includes(userSession.instituicaoDesignada.toLowerCase()))
      ).length;
    }

    // Atendente Setorial: só da sua direção ou encaminhados para o atendente setorial
    if ((userSession.nivel === 'atendimento_municipe' || (userSession.nivel as string) === 'atendente' || userSession.nivel === 'secretaria_geral') &&
        userSession.direcaoId && userSession.direcaoId !== 'geral' && userSession.direcaoId !== 'todos') {
      const myDir = normalizeDirecaoId(userSession.direcaoId);
      return naoLidas.filter(c =>
        c.direcaoDestinoId === `atendente_setorial_${myDir}` ||
        isMatchingDirecaoId(c.direcaoDestinoId, myDir) ||
        isMatchingDirecaoId(c.direcaoDestinoNome, myDir) ||
        isMatchingDirecaoId(c.destinatarioNome, myDir)
      ).length;
    }

    // N6 - Atendente Geral: todas as mensagens visíveis ao balcão geral e pedidos setoriais simultâneos
    return naoLidas.filter(c =>
      c.visivelAtendenteGeral !== false ||
      c.destinatarioTipo === 'atendente' ||
      c.direcaoDestinoId === 'atendimento' ||
      c.direcaoDestinoId === 'balcao_unico'
    ).length;
  };

  const [comunicadosCount, setComunicadosCount] = useState<number>(getComsCount);

  // Listener em tempo real
  useEffect(() => {
    const refreshComs = () => setComunicadosCount(getComsCount());
    refreshComs();
    
    window.addEventListener('cacuaco_comunicados_changed', refreshComs);
    window.addEventListener('municipal_data_changed', refreshComs);
    
    // Atualizar a cada 30 segundos (caso o evento não seja disparado)
    const interval = setInterval(refreshComs, 30000);
    
    return () => {
      window.removeEventListener('cacuaco_comunicados_changed', refreshComs);
      window.removeEventListener('municipal_data_changed', refreshComs);
      clearInterval(interval);
    };
  }, [userSession.nivel, userSession.direcaoId]);

  // ESTADO DE EXPANSÃO DAS SUB-ABAS NO MENU LATERAL (Inicia aberto por padrão para facilitar navegação)
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    comunicacao: true,
    servicos: true,
    estrutura: true,
    utilizadores: true,
    configuracoes: true,
  });

  useEffect(() => {
    if (activeMainTab === 'comunicacao') setExpandedMenus(prev => ({ ...prev, comunicacao: true }));
    if (activeMainTab === 'estrutura') setExpandedMenus(prev => ({ ...prev, estrutura: true }));
    if (activeMainTab === 'configuracoes') setExpandedMenus(prev => ({ ...prev, configuracoes: true }));
  }, [activeMainTab]);

  useEffect(() => {
    if (activeMainTab === 'servicos') {
      markAllSmsAsRead();
      setComunicadosCount(0);
    }
  }, [activeMainTab]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const [noticiasCount, setNoticiasCount] = useState<number>(() => getStoredNews(true).length);

  // Fechar dropdown de perfil ao clicar fora ou pressionar Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };
    if (profileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    const updateNewsCount = () => {
      setNoticiasCount(getStoredNews(true).length);
    };
    updateNewsCount();
    window.addEventListener('municipal_news_changed', updateNewsCount);
    return () => {
      window.removeEventListener('municipal_news_changed', updateNewsCount);
    };
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  // Verificador de Permissão por Módulo Específico baseado no novo RBAC
  const hasPermission = (moduleKey: string): boolean => {
    return isModuleAllowed(userSession, moduleKey);
  };

  // Verificador se o Utilizador possui pelo menos um módulo autorizado no Grupo Principal
  const hasAnyPermissionInGroup = (modules: string[]): boolean => {
    return modules.some(m => isModuleAllowed(userSession, m));
  };

  // Ajuste automático de abas e sub-abas autorizadas conforme o perfil do utilizador
  useEffect(() => {
    if (activeMainTab === 'configuracoes' && !hasPermission('configuracoes')) {
      setActiveMainTab('dashboard');
    } else if (activeMainTab === 'comunicacao' && !hasAnyPermissionInGroup(['noticias', 'carrossel', 'eventos', 'galeria', 'faq', 'comunicacao'])) {
      setActiveMainTab('dashboard');
    } else if (activeMainTab === 'servicos' && !hasPermission('servicos') && !hasPermission('protocolos') && !hasPermission('comunicados_direcao')) {
      setActiveMainTab('dashboard');
    } else if (activeMainTab === 'estrutura' && !hasAnyPermissionInGroup(['direcoes', 'escolas', 'hospitais', 'transportes', 'promocao', 'estrutura', 'agricultura', 'fiscalizacao', 'social', 'ambiente', 'energia', 'obras', 'infraestruturas'])) {
      setActiveMainTab('dashboard');
    } else if (activeMainTab === 'utilizadores' && !hasPermission('utilizadores')) {
      setActiveMainTab('dashboard');
    }

    if (activeMainTab === 'comunicacao') {
      const allowedCom: ('noticias' | 'carrossel' | 'eventos' | 'galeria' | 'faq')[] = [];
      if (hasPermission('noticias')) allowedCom.push('noticias');
      if (hasPermission('carrossel') || hasPermission('galeria')) allowedCom.push('carrossel');
      if (hasPermission('eventos')) allowedCom.push('eventos');
      if (hasPermission('galeria')) allowedCom.push('galeria');
      if (hasPermission('faq')) allowedCom.push('faq');
      if (allowedCom.length > 0 && !allowedCom.includes(comunicacaoSubTab)) {
        setComunicacaoSubTab(allowedCom[0]);
      }
    }

    if (activeMainTab === 'servicos') {
      setServicosSubTab('comunicados_direcao');
    }

    if (activeMainTab === 'estrutura') {
      const allowedEst: (
        'direcoes' | 'escolas' | 'hospitais' | 'transportes' | 'promocao' | 'social' | 'cultura' | 'energia' | 'infraestruturas' | 'agricultura' | 'fiscalizacao' | 'ambiente'
      )[] = [];
      if (hasPermission('direcoes')) allowedEst.push('direcoes');
      if (hasPermission('escolas')) allowedEst.push('escolas');
      if (hasPermission('hospitais')) allowedEst.push('hospitais');
      if (hasPermission('transportes')) allowedEst.push('transportes');
      if (hasPermission('promocao')) allowedEst.push('promocao');
      if (hasPermission('social')) allowedEst.push('social');
      if (hasPermission('cultura')) allowedEst.push('cultura');
      if (hasPermission('energia')) allowedEst.push('energia');
      if (hasPermission('infraestruturas') || hasPermission('obras')) allowedEst.push('infraestruturas');
      if (hasPermission('agricultura')) allowedEst.push('agricultura');
      if (hasPermission('fiscalizacao')) allowedEst.push('fiscalizacao');
      if (hasPermission('ambiente')) allowedEst.push('ambiente');
      if (allowedEst.length > 0 && !allowedEst.includes(estruturaSubTab)) {
        setEstruturaSubTab(allowedEst[0]);
      }
    }

    if (activeMainTab === 'utilizadores') {
      setUtilizadoresSubTab('utilizadores_contas');
    }
  }, [userSession, activeMainTab]);

  // ESTADOS MOCK DE DADOS
  const [noticias, setNoticias] = useState<MockNoticia[]>([
    { id: 1, titulo: 'Inauguração do Novo Complexo Escolar no Kicolo', categoria: 'Educação', data: '22/07/2026', autor: 'Imprensa Cacuaco', status: 'Publicado' },
    { id: 2, titulo: 'Campanha de Saneamento e Limpeza nos Bairros', categoria: 'Ambiente', data: '21/07/2026', autor: 'Administração', status: 'Publicado' },
    { id: 3, titulo: 'Obras de Asfaltagem na Via Principal dos Mulenvos', categoria: 'Obras Públicas', data: '20/07/2026', autor: 'Imprensa Cacuaco', status: 'Publicado' }
  ]);

  const [escolas, setEscolas] = useState<MockEscola[]>([
    { id: '1', nome: 'Instituto Técnico de Telecomunicação e Tecnologia de Informação (ITTTIC)', director: 'Custódio Martins', tipo: 'Pública Média', alunos: 850, status: 'Ativa' },
    { id: '2', nome: 'Escola Comparticipada Dom Bosco', director: 'Ir. Fernando Diogo', tipo: 'Comparticipada', alunos: 2150, status: 'Ativa' },
    { id: '3', nome: 'Escola Primária Nº 5001 — Ndala Muleba', director: 'Dra. Maria Bento', tipo: 'Pública Primária', alunos: 940, status: 'Ativa' },
    { id: '4', nome: 'Complexo Escolar Nº 5012 — Kicolo', director: 'Prof. António Mateus', tipo: 'Pública Secundária', alunos: 1800, status: 'Ativa' }
  ]);

  const [mensagens, setMensagens] = useState<MockMensagem[]>([
    { id: 101, cidadao: 'Manuel da Silva', assunto: 'Solicitação de Atestado de Residência Online', data: '22/07/2026', bairro: 'Sede', status: 'Pendente' },
    { id: 102, cidadao: 'Ana Paula Santos', assunto: 'Iluminação Pública na Rua do Mercado', data: '21/07/2026', bairro: 'Kicolo', status: 'Respondida' },
    { id: 103, cidadao: 'José Kiala', assunto: 'Dúvida sobre Vagas no Curso do ITTTIC', data: '20/07/2026', bairro: 'Mulenvos', status: 'Pendente' }
  ]);

  const [crudFeedback, setCrudFeedback] = useState('');

  // Manipulador de Login com Validação de Utilizadores e Nível Definido na Conta (Suporte à API PHP / MySQL)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginSenha.trim()) {
      setLoginError('Por favor preencha o e-mail institucional e a palavra-passe.');
      return;
    }

    // 1. Validar prioritariamente contra a base de dados em nuvem (Cloud Firestore) para permitir login em qualquer dispositivo
    try {
      const fsAuth = await apiLoginAdmin(loginEmail, loginSenha);
      if (fsAuth && (fsAuth.token || fsAuth.user)) {
        const u = fsAuth.user || fsAuth;
        const isAdjunto = loginEmail.toLowerCase().includes('adjunto');
        const userNivel = (u.nivel_acesso as any) || (u.nivel as any) || (isAdjunto ? 'admin_auxiliar' : 'admin_geral');
        const userAmbitoTipo = u.ambitoTipo || (userNivel === 'admin_geral' || userNivel === 'admin_auxiliar' ? 'municipio' : (u.direcaoId ? 'direcao' : 'municipio'));
        
        const sessionObj: AdminUserSession = {
          id: (u.id || '1').toString(),
          nome: u.nome || (isAdjunto ? 'Bruno João' : 'Francisco João'),
          cargo: u.cargo || (isAdjunto ? 'Administrador Técnico' : 'Administrador Municipal'),
          email: u.email || loginEmail,
          nivel: userNivel,
          ambitoTipo: userAmbitoTipo,
          direcaoId: u.direcaoId,
          direcaoNome: u.direcaoNome,
          areaSetorial: u.areaSetorial,
          instituicoesIds: u.instituicoesIds,
          instituicaoDesignada: u.instituicaoDesignada,
          ambito: u.ambito || getAmbitoLabel(userAmbitoTipo, u.direcaoId, u.instituicoesIds),
          permissoes: u.permissoes || (userNivel === 'admin_auxiliar' ? ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'] : ['visualizar']),
          badge: getRoleBadgeText(userNivel, u.direcaoId, u.instituicoesIds, u.instituicaoDesignada, u.cargo)
        };

        setLoginError('');
        setUserSession(sessionObj);
        try {
          localStorage.setItem('cacuaco_active_user_session', JSON.stringify(sessionObj));
        } catch {}

        if (fsAuth.token) {
          guardarSessao(sessionObj, fsAuth.token, 'dashboard');
          localStorage.setItem('cacuaco_admin_token', fsAuth.token);
        }

        setIsAuthenticated(true);
        setActiveMainTab('dashboard');
        return;
      }
    } catch (err: any) {
      if (USE_PHP_BACKEND || isPhpEnvironmentActive()) {
        setLoginError(err?.message || 'Não foi possível autenticar no servidor PHP.');
        return;
      }
      // Continua para fallback local apenas quando não está em modo PHP
    }

    // Em modo PHP/MySQL, nunca permitir login por fallback local no navegador
    if (USE_PHP_BACKEND || isPhpEnvironmentActive()) {
      setLoginError('Credenciais inválidas ou conta inativa.');
      return;
    }

    // 2. Fallback de autenticação local/offline (apenas modo legado/sandbox)
    const authResult = authenticateUser(loginEmail, loginSenha);
    if (authResult.success && authResult.user) {
      const user = authResult.user;
      setLoginError('');
      setUserSession({
        id: user.id.toString(),
        nome: user.nome,
        cargo: user.cargo,
        email: user.email,
        nivel: user.nivel,
        ambitoTipo: user.ambitoTipo,
        direcaoId: user.direcaoId,
        instituicoesIds: user.instituicoesIds,
        areaSetorial: user.areaSetorial,
        instituicaoDesignada: user.instituicaoDesignada,
        ambito: user.ambito || getAmbitoLabel(user.ambitoTipo, user.direcaoId, user.instituicoesIds),
        permissoes: user.permissoes || ['visualizar'],
        badge: getRoleBadgeText(user.nivel, user.direcaoId, user.instituicoesIds, user.instituicaoDesignada, user.cargo)
      });
      setIsAuthenticated(true);
      setActiveMainTab('dashboard');
      return;
    }

    setLoginError(authResult.error || 'Credenciais inválidas. Verifique os seus dados.');
  };

  // Manipulador de Logout (revoga sessão no backend PHP quando ativo)
  const handleLogout = () => {
    void apiLogoutAdmin().catch(() => {});
    try {
      limparSessao();
      window.dispatchEvent(new Event('cacuaco_session_changed'));
    } catch (e) {
      console.error('Erro ao terminar sessão:', e);
    }
    setIsAuthenticated(false);
    setLoginEmail('');
    setLoginSenha('');
    setLoginError('');
    setActiveMainTab('dashboard');
  };

  // Navegador centralizado para sub-abas e módulos
  const handleNavigate = (tab: MainMenuType | string, subTab?: string) => {
    setActiveMainTab(tab as MainMenuType);
    if (tab === 'comunicacao' && subTab) setComunicacaoSubTab(subTab as any);
    if (tab === 'servicos' && subTab) setServicosSubTab(subTab as any);
    if (tab === 'estrutura' && subTab) setEstruturaSubTab(subTab as any);
    if (tab === 'utilizadores' && subTab) setUtilizadoresSubTab(subTab as any);
  };

  // 1. Título e subtítulo contextualizados para a Visão Geral
  const getDashboardSectionInfo = () => {
    if (userSession.nivel === 'admin_geral') {
      return {
        titulo: 'Administrador Municipal',
        subtitulo: 'Visão executiva global de todas as direções, diretores, órgãos setoriais e relatórios do município.',
      };
    }
    if (userSession.nivel === 'admin_auxiliar') {
      return {
        titulo: 'Admin Técnico',
        subtitulo: 'Nível principal de gestão técnica de contas, permissões, credenciais e retificações operacionais.',
      };
    }
    if (userSession.nivel === 'coordenador_instituicao' || (userSession.nivel as string) === 'gestor_instituicao' || (userSession.nivel as string) === 'operador_institucional') {
      return {
        titulo: 'A Minha Escola — Visão Global & Acompanhamento',
        subtitulo: userSession.instituicaoDesignada || 'Acompanhamento consolidado da instituição de ensino sob sua alçada.',
      };
    }
    if (userSession.nivel === 'gestor_institucional' || userSession.nivel === 'gestor_direcao') {
      const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === userSession.direcaoId);
      const dirNome = dir ? dir.nome : (userSession.areaSetorial || 'Direção Municipal');
      return {
        titulo: `Gestão Setorial — Direção da ${dirNome}`,
        subtitulo: 'Indicadores setoriais, processos e instituições sob alçada da Direção.',
      };
    }
    if (userSession.nivel === 'secretaria_geral' || userSession.nivel === 'atendimento_municipe' || userSession.nivel === 'atendente') {
      return {
        titulo: 'Secretaria Geral — Gestão de Documentos & Expedientes',
        subtitulo: 'Recepção, tramitação oficial, triagem e despacho de requerimentos, protocolos e documentos municipais.',
      };
    }
    if (userSession.nivel === 'admin_plataforma' || (userSession.nivel as string) === 'gestor_conteudo') {
      return {
        titulo: 'Administrador da Plataforma Digital',
        subtitulo: 'Redação editorial, carrossel da página inicial, galeria oficial, eventos e notícias do portal.',
      };
    }
    return {
      titulo: 'Painel de Gestão Municipal',
      subtitulo: 'Acompanhamento do Município de Cacuaco.',
    };
  };

  // 2. Indicadores da Atividade Baseados estritamente em Nível e Âmbito
  const getDashboardKPIs = (): MunicipalDashboardKPI[] => {
    // 1. Coordenador de Instituição (Nível 4 - Coordenador Escolar / da Unidade)
    if (userSession.nivel === 'coordenador_instituicao' || (userSession.nivel as string) === 'gestor_instituicao') {
      return [
        {
          id: 'alunos_inst_kpi',
          label: 'Alunos Matriculados',
          valor: '850',
          subtexto: userSession.instituicaoDesignada || 'Capacidade ativa (ITTTIC)',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'escolas',
        },
        {
          id: 'docentes_inst_kpi',
          label: 'Corpo Técnico & Docente',
          valor: '38',
          subtexto: 'Professores e funcionários',
          moduloAlvo: 'utilizadores',
          subTabAlvo: 'utilizadores_contas',
        },
        {
          id: 'salas_inst_kpi',
          label: 'Salas & Laboratórios',
          valor: '16',
          subtexto: 'Salas ativas e oficinas',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'escolas',
        },
        {
          id: 'situacao_inst_kpi',
          label: 'Situação da Instituição',
          valor: 'Regularizada',
          subtexto: 'Direção Municipal da Educação',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'escolas',
        },
      ];
    }

    // 1b. Gestor Institucional (Genérico)
    if (userSession.nivel === 'gestor_institucional' && userSession.ambitoTipo !== 'direcao') {
      const countInst = userSession.instituicoesIds?.length || 1;
      return [
        {
          id: 'dados_inst',
          label: 'Instituições Atribuídas',
          valor: `${countInst} Unidade${countInst > 1 ? 's' : ''}`,
          subtexto: userSession.ambito || 'Instituições designadas',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'escolas',
        },
        {
          id: 'alunos_inst',
          label: 'Alunos / Utentes',
          valor: '1.420',
          subtexto: 'Capacidade e utentes ativos',
        },
        {
          id: 'docentes_inst',
          label: 'Corpo Técnico & Salas',
          valor: '42 / 18',
          subtexto: '42 Funcionários • 18 Salas',
        },
        {
          id: 'pendencias_inst',
          label: 'Acompanhamento da Unidade',
          valor: 'Regular',
          subtexto: 'Situação operacional ativa',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'escolas',
        },
      ];
    }

    // 2. Gestor de Direção
    if (userSession.nivel === 'gestor_direcao') {
      if (userSession.direcaoId === 'fiscalizacao') {
        return [
          {
            id: 'fiscal_autos',
            label: 'Autos de Fiscalização',
            valor: 42,
            subtexto: 'Notificações e autos do mês',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
          {
            id: 'fiscal_inspecoes',
            label: 'Inspeções Realizadas',
            valor: 128,
            subtexto: 'Comércio e posturas no município',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
          {
            id: 'fiscal_noticias',
            label: 'Comunicados Oficiais',
            valor: 4,
            subtexto: 'Avisos e orientações aos munícipes',
            moduloAlvo: 'comunicacao',
            subTabAlvo: 'noticias',
          },
          {
            id: 'fiscal_pendencias',
            label: 'Vistorias Pendentes',
            valor: 6,
            subtexto: 'Processos a aguardar despacho',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
        ];
      }

      if (userSession.direcaoId === 'agricultura') {
        return [
          {
            id: 'agri_coop',
            label: 'Cooperativas e Associações',
            valor: 34,
            subtexto: 'Cadastradas no município',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
          {
            id: 'agri_produtores',
            label: 'Produtores Rurais',
            valor: '1.420',
            subtexto: 'Agricultores e pescadores assistidos',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
          {
            id: 'agri_feiras',
            label: 'Feiras da Produção',
            valor: 12,
            subtexto: 'Edições municipais realizadas',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
          {
            id: 'agri_pendencias',
            label: 'Projetos de Fomento',
            valor: 5,
            subtexto: 'Apoios técnicos em curso',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
        ];
      }

      if (userSession.direcaoId === 'social') {
        return [
          {
            id: 'social_familias',
            label: 'Famílias Acompanhadas',
            valor: 890,
            subtexto: 'Programas de ação social',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
          {
            id: 'social_centros',
            label: 'Centros e Espaços',
            valor: 8,
            subtexto: 'Espaços culturais e desportivos',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
          {
            id: 'social_eventos',
            label: 'Eventos Realizados',
            valor: 18,
            subtexto: 'Cultura, juventude e desporto',
            moduloAlvo: 'comunicacao',
            subTabAlvo: 'eventos',
          },
          {
            id: 'social_pendencias',
            label: 'Apoios Solicitados',
            valor: 7,
            subtexto: 'Processos em análise',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
        ];
      }

      // Outras Direções (Educação, Saúde, Transportes, etc.)
      const isEdu = userSession.direcaoId === 'educacao';
      return [
        {
          id: 'dir_inst',
          label: isEdu ? 'Instituições Escolares' : 'Unidades & Serviços',
          valor: isEdu ? 24 : 14,
          subtexto: `Rede sob alçada da Direção`,
          moduloAlvo: 'estrutura',
          subTabAlvo: isEdu ? 'escolas' : 'direcoes',
        },
        {
          id: 'dir_noticias',
          label: 'Notícias & Avisos',
          valor: 6,
          subtexto: 'Publicações da Direção',
          moduloAlvo: 'comunicacao',
          subTabAlvo: 'noticias',
        },
        {
          id: 'dir_servicos',
          label: 'Serviços Oficiais',
          valor: 8,
          subtexto: 'Procedimentos e guias ativos',
          moduloAlvo: 'servicos',
          subTabAlvo: 'servicos_guias',
        },
        {
          id: 'dir_pendencias',
          label: 'Pendências do Setor',
          valor: 2,
          subtexto: 'Processos pendentes de revisão',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'direcoes',
        },
      ];
    }

    // 3. Operador Institucional (Nível 5)
    if ((userSession.nivel as string) === 'operador_institucional' || (userSession.nivel as string) === 'operador') {
      return [
        {
          id: 'op_registos',
          label: 'Registos Submetidos',
          valor: 18,
          subtexto: 'Fichas e dados introduzidos',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'escolas',
        },
        {
          id: 'op_rascunhos',
          label: 'Documentos & Atas',
          valor: 4,
          subtexto: 'Em preparação para envio',
          moduloAlvo: 'comunicacao',
          subTabAlvo: 'noticias',
        },
        {
          id: 'op_aguardando',
          label: 'Aguardando Validação',
          valor: 3,
          subtexto: 'Enviados para aprovação',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'direcoes',
        },
        {
          id: 'op_aprovados',
          label: 'Aprovados Recentemente',
          valor: 11,
          subtexto: 'Validados pelo Diretor',
        },
      ];
    }

    // 4. Atendimento ao Munícipe (Nível 6)
    if (userSession.nivel === 'atendimento_municipe' || userSession.nivel === 'atendente') {
      const allProtocols = getStoredProtocols();
      const pendentesCount = allProtocols.filter(p => p.status === 'Recebido' || p.status === 'Em análise' || p.status === 'Encaminhado').length;
      const concluidosCount = allProtocols.filter(p => p.status === 'Concluído').length;
      return [
        {
          id: 'pedidos_atendimento',
          label: 'Protocolos Recebidos',
          valor: allProtocols.length,
          subtexto: 'Protocolos no sistema',
          moduloAlvo: 'servicos',
          subTabAlvo: 'mensagens',
        },
        {
          id: 'protocolos_atendimento',
          label: 'Protocolos em Andamento',
          valor: pendentesCount,
          subtexto: 'Tramitações em curso',
          moduloAlvo: 'servicos',
          subTabAlvo: 'mensagens',
        },
        {
          id: 'pendentes_atendimento',
          label: 'Pendências de Atendimento',
          valor: pendentesCount,
          subtexto: 'Aguardam resposta ao munícipe',
          moduloAlvo: 'servicos',
          subTabAlvo: 'mensagens',
        },
        {
          id: 'concluidos_atendimento',
          label: 'Protocolos Concluídos',
          valor: concluidosCount,
          subtexto: 'Atendimentos finalizados',
          moduloAlvo: 'servicos',
          subTabAlvo: 'mensagens',
        },
      ];
    }

    // 5. Administrador da Plataforma Digital
    if (userSession.nivel === 'admin_plataforma' || (userSession.nivel as string) === 'gestor_conteudo') {
      return [
        {
          id: 'noticias_conteudo',
          label: 'Notícias Publicadas',
          valor: noticiasCount,
          subtexto: 'Artigos e reportagens',
          moduloAlvo: 'comunicacao',
          subTabAlvo: 'noticias',
        },
        {
          id: 'eventos_conteudo',
          label: 'Eventos na Agenda',
          valor: 6,
          subtexto: 'Eventos municipais ativos',
          moduloAlvo: 'comunicacao',
          subTabAlvo: 'eventos',
        },
        {
          id: 'galeria_conteudo',
          label: 'Álbuns Fotográficos',
          valor: 12,
          subtexto: 'Galeria oficial do município',
          moduloAlvo: 'comunicacao',
          subTabAlvo: 'galeria',
        },
        {
          id: 'faq_conteudo',
          label: 'Perguntas no FAQ',
          valor: 15,
          subtexto: 'Esclarecimentos aos munícipes',
          moduloAlvo: 'comunicacao',
          subTabAlvo: 'faq',
        },
      ];
    }

    // 5. Administrador Geral (Resumo Municipal Executivo)
    return [
      {
        id: 'dir_municipais_kpi',
        label: 'Direções Municipais',
        valor: '10',
        subtexto: 'Estrutura setorial ativa',
        moduloAlvo: 'estrutura',
        subTabAlvo: 'direcoes',
      },
      {
        id: 'inst_registadas_kpi',
        label: 'Instituições Registadas',
        valor: '38',
        subtexto: 'Escolas, saúde e mercados',
        moduloAlvo: 'estrutura',
        subTabAlvo: 'escolas',
      },
      {
        id: 'users_ativos_kpi',
        label: 'Utilizadores Ativos',
        valor: '11',
        subtexto: 'Gestores, operadores e fiscais',
        moduloAlvo: 'utilizadores',
        subTabAlvo: 'utilizadores_contas',
      },
      {
        id: 'pendencias_adm_kpi',
        label: 'Pendências Administrativas',
        valor: '2',
        subtexto: 'Validações e autorizações',
        moduloAlvo: 'utilizadores',
        subTabAlvo: 'aprovacoes_workflow',
      },
    ];
  };

  // 3. Funcoes desativadas conforme diretiva de interface
  const getMinhaAtividade = (): MinhaAtividadeItem[] => [];
  const getProcessosPendentes = (): ProcessoPendenteItem[] => [];
  const getAcessosRapidos = () => [];


  const handleMarcarMensagemRespondida = (id: number) => {
    if (!canPerformAction(userSession, 'editar')) {
      showFeedback('Ação Bloqueada: O seu perfil não possui permissão para alterar o estado da mensagem.');
      return;
    }
    setMensagens(mensagens.map(m => m.id === id ? { ...m, status: 'Respondida' } : m));
    showFeedback('Estado da mensagem atualizado para Respondida!');
  };

  const showFeedback = (msg: string) => {
    setCrudFeedback(msg);
    setTimeout(() => setCrudFeedback(''), 4000);
  };

  // =========================================================================
  // TELA DE LOGIN (QUANDO NÃO AUTENTICADO)
  // =========================================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A274E] via-[#1054A3] to-[#081D3B] text-slate-100 flex flex-col justify-center items-center p-4 selection:bg-amber-500 selection:text-slate-950 font-sans relative overflow-hidden">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-md w-full bg-[#0D3D79]/90 border border-blue-400/30 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-blue-950/80 backdrop-blur-md space-y-6 relative z-10">
          <div className="text-center space-y-3">
            <div className="inline-flex p-3 bg-amber-400/20 border border-amber-400/40 rounded-2xl mb-1 text-amber-400 shadow-inner">
              <Shield className="w-8 h-8 text-[#F5A623]" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300 bg-amber-400/20 px-3 py-1 rounded-full border border-amber-400/30 inline-block mb-1">
                Área Restrita do Servidor
              </span>
              <h1 className="text-xl font-extrabold text-white tracking-tight">
                Portal de Gestão da Administração
              </h1>
              <p className="text-xs text-blue-200 mt-1">
                Acesso exclusivo a funcionários autorizados do Município de Cacuaco
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {loginError && (
              <div className="p-3 bg-rose-500/20 border border-rose-400/40 rounded-lg text-rose-200 text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-rose-300" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-200 mb-1.5">
                E-mail Institucional (@cacuaco.gov.ao)
              </label>
              <div className="relative">
                <input 
                  type="email" 
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="utilizador@cacuaco.gov.ao"
                  autoComplete="username"
                  required
                  className="w-full bg-[#072347] border border-blue-400/40 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-blue-300/40 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all pl-9"
                />
                <User className="w-4 h-4 text-blue-300/60 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-200 mb-1.5">
                Palavra-passe de Acesso
              </label>
              <div className="relative">
                <input 
                  type="password" 
                  value={loginSenha}
                  onChange={(e) => setLoginSenha(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  className="w-full bg-[#072347] border border-blue-400/40 rounded-lg px-3.5 py-2.5 text-xs text-white placeholder-blue-300/40 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all pl-9"
                />
                <Key className="w-4 h-4 text-blue-300/60 absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-extrabold rounded-lg text-xs uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              <Lock className="w-4 h-4 text-slate-950" />
              <span>Iniciar Sessão Protegida</span>
            </button>
          </form>

          <div className="text-center pt-2">
            <Link to="/" className="text-[11px] text-blue-200/80 hover:text-white transition-colors underline">
              ← Voltar ao Portal Público do Cacuaco
            </Link>
          </div>

          <p className="text-[10px] text-blue-200/60 text-center pt-2 border-t border-blue-400/20">
            © 2026 Administração Municipal de Cacuaco — Área Reservada
          </p>
        </div>
      </div>
    );
  }

  // Renderizador unificado do Menu Lateral com ícone de expansão (ChevronDown) e sub-abas visíveis
  const renderNavMenuItems = (isMobile: boolean = false) => (
    <div className="space-y-1">

      {/* PAINEL PRINCIPAL */}
      <button
        onClick={() => { setActiveMainTab('dashboard'); if (isMobile) setMobileMenuOpen(false); }}
        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
          activeMainTab === 'dashboard'
            ? 'bg-[#1054A3] text-white shadow-xs'
            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <LayoutDashboard className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'dashboard' ? 'text-white' : 'text-slate-500'}`} />
          <span className="truncate">Painel Principal</span>
        </div>
      </button>

      {/* DIREÇÕES MUNICIPAIS (EXCLUSIVO PARA O ADMINISTRADOR - N1) */}
      {userSession.nivel === 'admin_geral' && (
        <button
          onClick={() => { setActiveMainTab('direcoes_admin'); if (isMobile) setMobileMenuOpen(false); }}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
            activeMainTab === 'direcoes_admin'
              ? 'bg-[#1054A3] text-white shadow-xs font-bold'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'direcoes_admin' ? 'text-white' : 'text-[#1054A3]'}`} />
            <span className="truncate">Direções Municipais</span>
          </div>
          <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
            activeMainTab === 'direcoes_admin' ? 'bg-white/20 text-white' : 'bg-blue-100 text-[#1054A3]'
          }`}>
            10
          </span>
        </button>
      )}

      {/* IMPRENSA & COMUNICAÇÃO (EXCLUSIVO ADMINISTRADOR DA PLATAFORMA DIGITAL) */}
      {(userSession.nivel === 'admin_plataforma' || (userSession.nivel as string) === 'gestor_conteudo') && (
        <div className="space-y-0.5">
          <button
            onClick={() => {
              setActiveMainTab('comunicacao');
              setExpandedMenus(prev => ({ ...prev, comunicacao: !prev.comunicacao }));
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMainTab === 'comunicacao'
                ? 'bg-[#1054A3] text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Newspaper className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'comunicacao' ? 'text-white' : 'text-slate-500'}`} />
              <span className="truncate">Imprensa & Comunicação</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 ml-1">
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                activeMainTab === 'comunicacao' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {noticias.length}
              </span>
              <ChevronDown className={`w-3 h-3 shrink-0 transition-transform duration-200 ${
                expandedMenus.comunicacao ? 'rotate-180' : ''
              } ${activeMainTab === 'comunicacao' ? 'text-white' : 'text-slate-400'}`} />
            </div>
          </button>

          {/* Sub-abas de Comunicação */}
          {expandedMenus.comunicacao && (
            <div className="ml-3.5 pl-2 border-l border-slate-200 space-y-0.5 my-1">
              {hasPermission('noticias') && (
                <button
                  onClick={() => {
                    setActiveMainTab('comunicacao');
                    setComunicacaoSubTab('noticias');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'comunicacao' && comunicacaoSubTab === 'noticias'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Newspaper className="w-3 h-3 shrink-0 text-[#1054A3]" />
                    <span className="truncate">Notícias & Comunicados</span>
                  </div>
                  <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeMainTab === 'comunicacao' && comunicacaoSubTab === 'noticias' ? 'bg-blue-200/60 text-[#1054A3]' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {noticiasCount}
                  </span>
                </button>
              )}

              {hasPermission('eventos') && (
                <button
                  onClick={() => {
                    setActiveMainTab('comunicacao');
                    setComunicacaoSubTab('eventos');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'comunicacao' && comunicacaoSubTab === 'eventos'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <Calendar className="w-3 h-3 shrink-0 text-slate-500" />
                  <span className="truncate">Agenda de Eventos</span>
                </button>
              )}

              {hasPermission('galeria') && (
                <button
                  onClick={() => {
                    setActiveMainTab('comunicacao');
                    setComunicacaoSubTab('galeria');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'comunicacao' && comunicacaoSubTab === 'galeria'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <Image className="w-3 h-3 shrink-0 text-slate-500" />
                  <span className="truncate">Galeria Fotográfica</span>
                </button>
              )}

              {(hasPermission('carrossel') || hasPermission('galeria')) && (
                <button
                  onClick={() => {
                    setActiveMainTab('comunicacao');
                    setComunicacaoSubTab('carrossel');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'comunicacao' && comunicacaoSubTab === 'carrossel'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <Layers className="w-3 h-3 shrink-0 text-[#1054A3]" />
                  <span className="truncate">Carrossel do Início</span>
                </button>
              )}

              {hasPermission('faq') && (
                <button
                  onClick={() => {
                    setActiveMainTab('comunicacao');
                    setComunicacaoSubTab('faq');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'comunicacao' && comunicacaoSubTab === 'faq'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <HelpCircle className="w-3 h-3 shrink-0 text-slate-500" />
                  <span className="truncate">Perguntas Frequentes (FAQ)</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* DOCUMENTOS & PROTOCOLOS / ENVIO DIRETO (N1, N2, N3, N4, N6, N7 - SEM N8) */}
      {userSession.nivel !== 'visualizador' && (
        <div className="space-y-0.5">
          <button
            onClick={() => {
              setActiveMainTab('servicos');
              setServicosSubTab('comunicados_direcao');
              if (isMobile) setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMainTab === 'servicos'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <FileText className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'servicos' ? 'text-white' : 'text-[#1054A3]'}`} />
              <span className="truncate">
                {(userSession.nivel === 'atendimento_municipe' || userSession.nivel === 'atendente' || userSession.nivel === 'secretaria_geral')
                  ? 'Documentos & Atendimento'
                  : (userSession.nivel === 'admin_plataforma' || (userSession.nivel as string) === 'gestor_conteudo')
                  ? 'Envio Direto'
                  : 'Documentos & Protocolos'}
              </span>
            </div>
            {comunicadosCount > 0 && (
              <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                activeMainTab === 'servicos' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-900'
              }`}>
                {comunicadosCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* ÓRGÃOS MUNICIPAIS / MINHA INSTITUIÇÃO (N2, N3, N4, N8 - SEM N1, N6, N7) */}
      {(['admin_auxiliar', 'gestor_institucional', 'gestor_direcao', 'coordenador_instituicao', 'visualizador'].includes(userSession.nivel as string)) && hasAnyPermissionInGroup(['escolas', 'hospitais', 'direcoes', 'transportes', 'promocao', 'social', 'cultura', 'energia', 'infraestruturas', 'obras', 'agricultura', 'fiscalizacao', 'ambiente']) && (
        <div className="space-y-0.5">
          <button
            onClick={() => {
              setActiveMainTab('estrutura');
              setExpandedMenus(prev => ({ ...prev, estrutura: !prev.estrutura }));
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMainTab === 'estrutura'
                ? 'bg-[#1054A3] text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Landmark className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'estrutura' ? 'text-white' : 'text-slate-500'}`} />
              <span className="truncate">
                {(userSession.nivel === 'coordenador_instituicao' || (userSession.nivel as string) === 'gestor_instituicao') ? 'Minha Instituição' : 'Órgãos Municipais'}
              </span>
            </div>
            <ChevronDown className={`w-3 h-3 shrink-0 transition-transform duration-200 ${
              expandedMenus.estrutura ? 'rotate-180' : ''
            } ${activeMainTab === 'estrutura' ? 'text-white' : 'text-slate-400'}`} />
          </button>

          {/* Sub-abas de Órgãos Municipais */}
          {expandedMenus.estrutura && (
            <div className="ml-3.5 pl-2 border-l border-slate-200 space-y-0.5 my-1">
              {hasPermission('direcoes') && (
                <button
                  onClick={() => {
                    setActiveMainTab('estrutura');
                    setEstruturaSubTab('direcoes');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'estrutura' && estruturaSubTab === 'direcoes'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Building2 className="w-3 h-3 shrink-0 text-[#1054A3]" />
                    <span className="truncate">Direções Municipais</span>
                  </div>
                  <span className="text-[9px] font-bold bg-blue-100 text-[#1054A3] px-1.5 py-0.2 rounded">
                    10
                  </span>
                </button>
              )}

              {hasPermission('escolas') && (
                <button
                  onClick={() => {
                    setActiveMainTab('estrutura');
                    setEstruturaSubTab('escolas');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'estrutura' && estruturaSubTab === 'escolas'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <GraduationCap className="w-3 h-3 shrink-0 text-slate-500" />
                    <span className="truncate">
                      {(userSession.nivel === 'coordenador_instituicao' || (userSession.nivel as string) === 'gestor_instituicao') ? 'A Minha Escola' : 'Rede Escolar'}
                    </span>
                  </div>
                  <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                    activeMainTab === 'estrutura' && estruturaSubTab === 'escolas' ? 'bg-blue-200/60 text-[#1054A3]' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {(userSession.nivel === 'coordenador_instituicao' || (userSession.nivel as string) === 'gestor_instituicao') ? '1' : escolas.length}
                  </span>
                </button>
              )}

              {hasPermission('hospitais') && (
                <button
                  onClick={() => {
                    setActiveMainTab('estrutura');
                    setEstruturaSubTab('hospitais');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'estrutura' && estruturaSubTab === 'hospitais'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <HeartPulse className="w-3 h-3 shrink-0 text-slate-500" />
                  <span className="truncate">Hospitais & Saúde</span>
                </button>
              )}

              {[
                { key: 'transportes' as const, label: 'Transportes & Mobilidade', Icon: Truck },
                { key: 'promocao' as const, label: 'Promoção Económica', Icon: Store },
                { key: 'social' as const, label: 'Ação Social', Icon: Users },
                { key: 'cultura' as const, label: 'Cultura & Desporto', Icon: Bookmark },
                { key: 'energia' as const, label: 'Energia & Águas', Icon: Activity },
                { key: 'infraestruturas' as const, label: 'Infraestruturas & Obras', Icon: Layers },
                { key: 'agricultura' as const, label: 'Agricultura & Pescas', Icon: Globe },
                { key: 'fiscalizacao' as const, label: 'Fiscalização', Icon: ShieldCheck }
              ].map(({ key, label, Icon }) => {
                const permAllowed = key === 'infraestruturas' ? (hasPermission('infraestruturas') || hasPermission('obras')) : hasPermission(key);
                if (!permAllowed) return null;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      setActiveMainTab('estrutura');
                      setEstruturaSubTab(key);
                      if (isMobile) setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                      activeMainTab === 'estrutura' && estruturaSubTab === key
                        ? 'bg-blue-50 text-[#1054A3] font-bold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0 text-slate-500" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* UTILIZADORES & PERMISSÕES (EXCLUSIVO ADMIN TÉCNICO - N2) */}
      {userSession.nivel === 'admin_auxiliar' && (
        <div className="space-y-0.5">
          <button
            onClick={() => {
              setActiveMainTab('utilizadores');
              setUtilizadoresSubTab('utilizadores_contas');
              if (isMobile) setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMainTab === 'utilizadores'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Users className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'utilizadores' ? 'text-white' : 'text-slate-500'}`} />
              <span className="truncate">Utilizadores & Permissões</span>
            </div>
          </button>
        </div>
      )}

      {/* CONFIGURAÇÕES GLOBAIS (EXCLUSIVO ADMINISTRADOR DA PLATAFORMA DIGITAL) */}
      {(userSession.nivel === 'admin_plataforma' || (userSession.nivel as string) === 'gestor_conteudo') && (
        <div className="space-y-0.5">
          <button
            onClick={() => {
              setActiveMainTab('configuracoes');
              setExpandedMenus(prev => ({ ...prev, configuracoes: !prev.configuracoes }));
            }}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMainTab === 'configuracoes'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Settings className={`w-3.5 h-3.5 shrink-0 ${activeMainTab === 'configuracoes' ? 'text-white' : 'text-slate-500'}`} />
              <span className="truncate">Configurações do Site</span>
            </div>
            <ChevronDown className={`w-3 h-3 shrink-0 transition-transform duration-200 ${
              expandedMenus.configuracoes ? 'rotate-180' : ''
            } ${activeMainTab === 'configuracoes' ? 'text-white' : 'text-slate-400'}`} />
          </button>

          {/* Sub-abas de Configurações */}
          {expandedMenus.configuracoes && (
            <div className="ml-3.5 pl-2 border-l border-slate-200 space-y-0.5 my-1">
              <button
                onClick={() => {
                  setActiveMainTab('configuracoes');
                  if (isMobile) setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                  activeMainTab === 'configuracoes'
                    ? 'bg-blue-50 text-[#1054A3] font-bold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                }`}
              >
                <Settings className="w-3 h-3 shrink-0 text-slate-500" />
                <span className="truncate">Contactos, Rodapé & Sede</span>
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );

  // =========================================================================
  // PAINEL DE GESTÃO (QUANDO AUTENTICADO)
  // =========================================================================
  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans selection:bg-blue-200">
      
      {/* Toast Feedback */}
      {crudFeedback && (
        <div className="fixed top-12 right-4 z-50 bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-xs font-bold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-emerald-200" />
          <span>{crudFeedback}</span>
        </div>
      )}

      {/* Top Bar Administrativa Oficial */}
      <header className="bg-gradient-to-r from-blue-600 to-sky-600 text-white border-b-2 border-amber-400 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 py-2 sm:py-3 flex items-center justify-between gap-1.5 sm:gap-2">
          
          {/* Brand Admin */}
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 sm:p-2 text-white hover:bg-white/10 active:bg-white/20 rounded-xl transition-all cursor-pointer focus:outline-none shrink-0"
              title="Abrir Menu Lateral"
              aria-label="Abrir Menu Lateral"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5 text-amber-400" />
              ) : (
                <Menu className="w-5 h-5 text-amber-400" />
              )}
            </button>

            <Link to="/" title="Ir para o Portal Público Cacuaco Digital" className="p-0.5 rounded-full hover:opacity-90 transition-all shrink-0 flex items-center justify-center">
              <CacuacoLogo className="w-8 h-8 sm:w-9 sm:h-9" showText={false} />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-extrabold text-xs sm:text-sm lg:text-base tracking-tight text-white uppercase truncate">
                  <span className="sm:hidden">Painel ADM</span>
                  <span className="hidden sm:inline">Painel Administrativo</span>
                </span>
              </div>
              <p className="text-[10px] text-sky-100 hidden sm:block truncate">Administração Municipal de Cacuaco — Província de Luanda</p>
            </div>
          </div>


          {/* Botão de Perfil do Utilizador com Foto */}
          <div className="relative shrink-0">
            <button
              onClick={() => setShowProfileModal(true)}
              className="flex items-center gap-2 px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-xl hover:bg-white/15 active:bg-white/20 transition-all cursor-pointer select-none"
              title="Abrir Meu Perfil (Editar E-mail, Senha e Fotografia)"
              aria-label="Abrir Meu Perfil"
            >
              {userSession.foto ? (
                <img 
                  src={userSession.foto} 
                  alt={userSession.nome} 
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-white/60 shadow-xs shrink-0" 
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-black flex items-center justify-center text-xs shadow-xs shrink-0 ring-2 ring-white/30">
                  <User className="w-4 h-4 text-slate-950" />
                </div>
              )}
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-white leading-tight flex items-center gap-1">
                  <span>{userSession.nome}</span>
                  <ChevronDown className="w-3 h-3 text-amber-300" />
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-sky-100 font-semibold truncate max-w-[150px]">{userSession.cargo}</span>
                </div>
              </div>
            </button>
          </div>

        </div>
      </header>

      {/* Main Layout Area: Sidebar (7 Menus) + Content */}
      <div className="flex-grow max-w-7xl w-full mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start min-w-0 max-w-full">
        
        {/* DESKTOP SIDEBAR */}
        <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-xs space-y-3">
          
          {/* Card Resumo do Perfil Ativo */}
          <button
            onClick={() => setShowProfileModal(true)}
            className="w-full text-left p-3 bg-slate-50 hover:bg-slate-100/90 border border-slate-100 hover:border-blue-200 rounded-xl space-y-2 transition-all cursor-pointer group"
            title="Clique para ver e editar o seu perfil"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {userSession.foto ? (
                  <img 
                    src={userSession.foto} 
                    alt={userSession.nome} 
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-[#1054A3]/20 shrink-0" 
                  />
                ) : (
                  <div className="p-2 bg-blue-50 text-[#1054A3] rounded-lg shrink-0 group-hover:bg-[#1054A3] group-hover:text-white transition-colors">
                    <UserCheck className="w-4 h-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate group-hover:text-[#1054A3] transition-colors">{userSession.nome}</p>
                  <p className="text-[10px] text-slate-500 font-medium truncate">{userSession.cargo}</p>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3] group-hover:translate-x-0.5 transition-all shrink-0" />
            </div>
          </button>

          {/* LISTA DOS MENUS PRINCIPAIS COM SUB-ABAS */}
          {renderNavMenuItems(false)}

          {/* SESSÃO E SAÍDA */}
          <div className="pt-2 border-t border-slate-100">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50/80 transition-all cursor-pointer group"
              title="Sair do Painel Administrativo"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <LogOut className="w-4 h-4 shrink-0 text-rose-500" />
                <span className="truncate">Terminar Sessão</span>
              </div>
            </button>
          </div>

        </aside>

        {/* MOBILE MENU DRAWER */}
        {mobileMenuOpen && (
          <div id="admin-mobile-drawer" className="fixed inset-0 z-50 lg:hidden flex justify-start">
            <div 
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity duration-200"
              onClick={() => setMobileMenuOpen(false)}
            ></div>

            <div className="relative flex flex-col w-80 max-w-[85vw] bg-white h-full shadow-2xl z-50 animate-in slide-in-from-left duration-200 border-r border-slate-200">
              <div className="bg-[#1054A3] text-white p-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="shrink-0 flex items-center justify-center">
                    <CacuacoLogo className="w-8 h-8" showText={false} />
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-white uppercase tracking-wider block truncate">Painel de Gestão</span>
                    <p className="text-[10px] text-blue-100 truncate">Cacuaco Digital</p>
                  </div>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-all cursor-pointer"
                  aria-label="Fechar Menu Lateral"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setShowProfileModal(true);
                  }}
                  className="w-full text-left p-3 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-xl transition-all cursor-pointer group"
                  title="Ver e Editar Perfil Institucional"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {userSession.foto ? (
                        <img 
                          src={userSession.foto} 
                          alt={userSession.nome} 
                          className="w-9 h-9 rounded-full object-cover ring-2 ring-[#1054A3]/20 shrink-0" 
                        />
                      ) : (
                        <div className="p-2 bg-blue-50 text-[#1054A3] rounded-lg shrink-0 group-hover:bg-[#1054A3] group-hover:text-white transition-colors">
                          <UserCheck className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{userSession.nome}</p>
                        <p className="text-[10px] text-slate-500 font-medium truncate">{userSession.cargo}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </div>
                </button>

                <div>
                  {renderNavMenuItems(true)}

                  <div className="pt-2 border-t border-slate-100 mt-3">
                    <button
                      onClick={() => { handleLogout(); setMobileMenuOpen(false); }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <div className="flex items-center gap-2.5">
                        <LogOut className="w-4 h-4 text-rose-500" />
                        <span>Terminar Sessão</span>
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ÁREA DE CONTEÚDO PRINCIPAL DO PAINEL */}
        <main className="lg:col-span-9 space-y-4 sm:space-y-6 min-w-0 w-full max-w-full overflow-x-hidden">

          {/* MENU 1: DASHBOARD DINÂMICO & INSTITUCIONAL */}
          {activeMainTab === 'dashboard' && (
            <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-200 min-w-0 max-w-full">

              {/* ========================================================================= */}
              {/* CASO A1: TELA EXECUTIVA DO ADMINISTRADOR (NÍVEL 1) */}
              {/* ========================================================================= */}
              {userSession.nivel === 'admin_geral' && (
                <div className="space-y-4 sm:space-y-6">
                  <AdminExecutiveOverview 
                    onNavigateToTab={handleNavigate} 
                    onShowFeedback={showFeedback} 
                  />
                </div>
              )}

              {/* ========================================================================= */}
              {/* CASO A2: TELA OPERACIONAL DO ADMIN TÉCNICO (NÍVEL 2) */}
              {/* ========================================================================= */}
              {userSession.nivel === 'admin_auxiliar' && (
                <div className="space-y-6">
                  {/* Bloco 1: Saudação */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">
                        Bem-vindo, {userSession.nome}
                      </h2>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        {userSession.cargo} — Nível Principal de Gestão Técnica de Contas & Retificações
                      </p>
                    </div>
                  </div>

                  {/* Bloco 2: 4 KPIs */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div 
                      onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">Utilizadores</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">{getStoredUsers().length}</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Contas Registadas</p>
                    </div>

                    <div 
                      onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">Contas Pendentes</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-amber-600">
                        {getStoredUsers().filter(u => u.status === 'Pendente').length}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Aguardando Validação</p>
                    </div>

                    <div 
                      onClick={() => handleNavigate('servicos', 'comunicados_direcao')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">Mensagens Técnicas</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">{comunicadosCount}</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Pedidos de Retificação</p>
                    </div>

                    <div 
                      onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">Ações Técnicas</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">Total</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Retificações & Gestão</p>
                    </div>
                  </div>

                  {/* Gestão Direta de Utilizadores para o Admin Técnico */}
                  <AdminUtilizadores
                    onShowFeedback={showFeedback}
                    currentUserRole={userSession.nivel}
                    userDirecaoScope={userSession.direcaoId}
                    currentUserId={userSession.id}
                    currentUserEmail={userSession.email}
                    currentUserName={userSession.nome}
                    onLogout={handleLogout}
                  />
                </div>
              )}

              {/* ========================================================================= */}
              {/* CASO B: DASHBOARDS CONTEXTUALIZADAS PARA OUTROS NÍVEIS (N3, N4, N5, N6, N7, N8) */}
              {/* ========================================================================= */}
              {userSession.nivel !== 'admin_geral' && userSession.nivel !== 'admin_auxiliar' && (
                <div className="space-y-6">
                  
                  {/* CASO 1: COORDENADOR DE INSTITUIÇÃO -> VISÃO DA SUA INSTITUIÇÃO DE ACORDO COM A SUA DIREÇÃO */}
                  {((userSession.nivel as string) === 'coordenador_instituicao' || (userSession.nivel as string) === 'gestor_instituicao' || (userSession.nivel as string) === 'operador_institucional' || (userSession.nivel as string) === 'operador' || userSession.ambitoTipo === 'instituicao') ? (
                    (() => {
                      const rawDir = userSession.direcaoId || userSession.areaSetorial || '';
                      const instIds = (userSession.instituicoesIds || []).join(' ').toLowerCase();
                      const instDes = (userSession.instituicaoDesignada || '').toLowerCase();
                      const combinedCoord = `${rawDir} ${instIds} ${instDes}`.toLowerCase();

                      const canonicalCoordDir = rawDir
                        ? normalizeDirecaoId(rawDir)
                        : combinedCoord.includes('escola') || combinedCoord.includes('itttic') || combinedCoord.includes('educa')
                        ? 'educacao'
                        : combinedCoord.includes('hosp') || combinedCoord.includes('centro') || combinedCoord.includes('posto') || combinedCoord.includes('saud')
                        ? 'saude'
                        : combinedCoord.includes('mercado') || combinedCoord.includes('feira') || combinedCoord.includes('cantina') || combinedCoord.includes('loja') || combinedCoord.includes('promoc')
                        ? 'promocao'
                        : combinedCoord.includes('transp') || combinedCoord.includes('terminal') || combinedCoord.includes('paragem')
                        ? 'transportes'
                        : combinedCoord.includes('fiscal')
                        ? 'fiscalizacao'
                        : combinedCoord.includes('agri') || combinedCoord.includes('pesca') || combinedCoord.includes('coop')
                        ? 'agricultura'
                        : combinedCoord.includes('cultur') || combinedCoord.includes('clube') || combinedCoord.includes('turismo')
                        ? 'cultura'
                        : combinedCoord.includes('social') || combinedCoord.includes('orfan') || combinedCoord.includes('lar')
                        ? 'social'
                        : combinedCoord.includes('energ') || combinedCoord.includes('agua') || combinedCoord.includes('água') || combinedCoord.includes('chafariz')
                        ? 'energia'
                        : combinedCoord.includes('obra') || combinedCoord.includes('infraest') || combinedCoord.includes('habit')
                        ? 'infraestruturas'
                        : 'saude';

                      if (canonicalCoordDir === 'educacao') {
                        return (
                          <AdminEscolas 
                            onShowFeedback={showFeedback} 
                            isReadOnly={false} 
                            userRole={userSession.nivel}
                            userInstituicoesIds={userSession.instituicoesIds}
                            userInstituicaoDesignada={userSession.instituicaoDesignada}
                            onNavigateToNoticias={() => handleNavigate('comunicacao', 'noticias')}
                          />
                        );
                      }

                      const coordConfigKey = resolveDirecaoConfigKey(canonicalCoordDir);
                      if (coordConfigKey && DIRECAO_CONFIGS[coordConfigKey]) {
                        return (
                          <DirecaoExplorerPadrao
                            config={DIRECAO_CONFIGS[coordConfigKey]}
                            isPainelAdmin={true}
                            isReadOnly={false}
                            userRole={userSession.nivel}
                            userInstituicoesIds={userSession.instituicoesIds}
                            userInstituicaoDesignada={userSession.instituicaoDesignada}
                            onShowFeedback={showFeedback}
                          />
                        );
                      }

                      // Saúde ou Unidade Genérica
                      return (
                        <div className="space-y-4">
                          <AdminInstituicoes 
                            onShowFeedback={showFeedback}
                            userRole={userSession.nivel}
                            userEmail={userSession.email}
                            userDirecaoId={canonicalCoordDir || 'saude'}
                            userAreaSetorial={userSession.areaSetorial || 'Saúde'}
                            userInstituicoesIds={userSession.instituicoesIds}
                            userInstituicaoDesignada={userSession.instituicaoDesignada}
                          />
                        </div>
                      );
                    })()
                  ) : (userSession.nivel === 'gestor_direcao' || (userSession.ambitoTipo === 'direcao' && userSession.nivel === 'gestor_institucional')) ? (
                    /* CASO 2: GESTOR DE DIREÇÃO (PACOTE COMPLETO UNIFORME PARA TODAS AS DIREÇÕES) */
                    (() => {
                      const canonicalDirId = normalizeDirecaoId(userSession.direcaoId || 'educacao');
                      const dirConfigKey = resolveDirecaoConfigKey(canonicalDirId);
                      const direcaoCfg = DIRECAO_CONFIGS[dirConfigKey];

                      const renderFerramentasSetoriais = () => {
                        if (canonicalDirId === 'transportes') {
                          return (
                            <AdminTransportesModule 
                              onShowFeedback={showFeedback} 
                              userRole={userSession.nivel} 
                              isReadOnly={false}
                              userInstituicoesIds={userSession.instituicoesIds} 
                              userInstituicaoDesignada={userSession.instituicaoDesignada} 
                            />
                          );
                        }
                        if (canonicalDirId === 'promocao') {
                          return (
                            <AdminPromocaoEconomica 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel}
                              userInstituicoesIds={userSession.instituicoesIds} 
                              userInstituicaoDesignada={userSession.instituicaoDesignada} 
                            />
                          );
                        }
                        if (canonicalDirId === 'fiscalizacao') {
                          return (
                            <AdminFiscalizacaoSection 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel} 
                            />
                          );
                        }
                        if (canonicalDirId === 'agricultura') {
                          return (
                            <AdminAgriculturaSection 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel} 
                            />
                          );
                        }
                        if (canonicalDirId === 'social') {
                          return (
                            <AdminAcaoSocialSection 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel} 
                            />
                          );
                        }
                        return (
                          <AdminDirecoes 
                            onShowFeedback={showFeedback} 
                            isReadOnly={false} 
                            userRole={userSession.nivel} 
                            userEmail={userSession.email}
                            userDirecaoScope={canonicalDirId} 
                          />
                        );
                      };

                      const renderCatalogoInstituicoes = () => {
                        if (canonicalDirId === 'educacao') {
                          return (
                            <AdminEscolas 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel}
                              userInstituicoesIds={userSession.instituicoesIds}
                              userInstituicaoDesignada={userSession.instituicaoDesignada}
                            />
                          );
                        }
                        if (canonicalDirId === 'saude') {
                          return (
                            <HealthExplorer 
                              userRole={userSession.nivel} 
                              isReadOnly={false} 
                              userInstituicoesIds={userSession.instituicoesIds} 
                              userInstituicaoDesignada={userSession.instituicaoDesignada} 
                              onShowFeedback={showFeedback} 
                            />
                          );
                        }
                        if (direcaoCfg) {
                          return (
                            <DirecaoExplorerPadrao
                              config={direcaoCfg}
                              isPainelAdmin={true}
                              isReadOnly={false}
                              userRole={userSession.nivel}
                              userInstituicoesIds={userSession.instituicoesIds}
                              userInstituicaoDesignada={userSession.instituicaoDesignada}
                              onShowFeedback={showFeedback}
                            />
                          );
                        }
                        return (
                          <AdminDirecoes 
                            onShowFeedback={showFeedback} 
                            isReadOnly={false} 
                            userRole={userSession.nivel} 
                            userEmail={userSession.email}
                            userDirecaoScope={canonicalDirId} 
                          />
                        );
                      };

                      const hasFerramentasTab = canonicalDirId !== 'educacao' && canonicalDirId !== 'saude';

                      return (
                        <div className="space-y-4">
                          <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs inline-flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setGestorDirecaoTab('instituicoes')}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                gestorDirecaoTab === 'instituicoes'
                                  ? 'bg-[#1054A3] text-white shadow-xs'
                                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <Building2 className="w-3.5 h-3.5" />
                              <span>Instituições & Cadastro</span>
                            </button>

                            {hasFerramentasTab && (
                              <button
                                type="button"
                                onClick={() => setGestorDirecaoTab('ferramentas')}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                  gestorDirecaoTab === 'ferramentas'
                                    ? 'bg-[#1054A3] text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                }`}
                              >
                                <Layers className="w-3.5 h-3.5" />
                                <span>Gestão Setorial</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setGestorDirecaoTab('protocolos')}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                gestorDirecaoTab === 'protocolos'
                                  ? 'bg-[#1054A3] text-white shadow-xs'
                                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Protocolos & Licenciamento</span>
                            </button>
                          </div>

                          {gestorDirecaoTab === 'instituicoes' && renderCatalogoInstituicoes()}
                          {gestorDirecaoTab === 'ferramentas' && hasFerramentasTab && renderFerramentasSetoriais()}
                          {gestorDirecaoTab === 'protocolos' && (
                            <AdminProtocolosDirecao
                              onShowFeedback={showFeedback}
                              userRole={userSession.nivel}
                              userEmail={userSession.email}
                              userName={userSession.nome}
                              userDirecaoId={canonicalDirId}
                              userCargo={userSession.cargo}
                              userAmbitoTipo={userSession.ambitoTipo}
                              onNavigateToEntidade={() => setGestorDirecaoTab('instituicoes')}
                            />
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    /* CASO 3: DEMAIS NÍVEIS (N3, N4, N6, N7, N8) -> DASHBOARD SETORIAL PADRÃO */
                    <div className="space-y-6">
                      {/* Indicadores Contextuais da Função */}
                      <div className="space-y-3">
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            {getDashboardSectionInfo().titulo}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {getDashboardSectionInfo().subtitulo}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                          {getDashboardKPIs().map((kpi) => (
                            <div
                              key={kpi.id}
                              onClick={() => {
                                if (kpi.moduloAlvo && userSession.nivel !== 'visualizador') {
                                  handleNavigate(kpi.moduloAlvo, kpi.subTabAlvo);
                                }
                              }}
                              className={`bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs transition-all ${
                                kpi.moduloAlvo && userSession.nivel !== 'visualizador' 
                                  ? 'cursor-pointer hover:border-[#1054A3]' 
                                  : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                                  {kpi.label}
                                </span>
                                {kpi.moduloAlvo && userSession.nivel !== 'visualizador' && (
                                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                                )}
                              </div>
                              <p className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                                {kpi.valor}
                              </p>
                              {kpi.subtexto && (
                                <p className="text-[11px] text-slate-500 font-medium mt-1 leading-snug truncate">
                                  {kpi.subtexto}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              )}

            </div>
          )}

          {/* MENU EXCLUSIVO DO ADMINISTRADOR: DIREÇÕES MUNICIPAIS & UNIDADES TUTELADAS */}
          {activeMainTab === 'direcoes_admin' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <AdminDirecoesExecutivas
                onNavigateToTab={handleNavigate}
                onShowFeedback={showFeedback}
              />
            </div>
          )}

          {/* MENU 2: IMPRENSA & COMUNICAÇÃO (Organizado em sub-abas) */}
          {activeMainTab === 'comunicacao' && !isAdminOrAdjunto && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Barra de Navegação Minimalista por Abas */}
              <div className="bg-slate-100/90 p-1 sm:p-1.5 rounded-xl border border-slate-200/80 inline-flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar max-w-full">
                {hasPermission('noticias') && (
                  <button
                    onClick={() => setComunicacaoSubTab('noticias')}
                    className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer ${
                      comunicacaoSubTab === 'noticias'
                        ? 'bg-white text-[#1054A3] shadow-xs font-bold border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <Newspaper className="w-3.5 h-3.5 text-[#1054A3]" />
                    <span>Notícias & Comunicados</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[9px] sm:text-[10px] font-bold ${
                      comunicacaoSubTab === 'noticias' ? 'bg-blue-50 text-[#1054A3]' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {noticiasCount}
                    </span>
                  </button>
                )}

                {hasPermission('eventos') && (
                  <button
                    onClick={() => setComunicacaoSubTab('eventos')}
                    className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer ${
                      comunicacaoSubTab === 'eventos'
                        ? 'bg-white text-[#1054A3] shadow-xs font-bold border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>Agenda de Eventos</span>
                  </button>
                )}

                {hasPermission('galeria') && (
                  <button
                    onClick={() => setComunicacaoSubTab('galeria')}
                    className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer ${
                      comunicacaoSubTab === 'galeria'
                        ? 'bg-white text-[#1054A3] shadow-xs font-bold border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <Image className="w-3.5 h-3.5 text-slate-500" />
                    <span>Galeria Fotográfica</span>
                  </button>
                )}

                {(hasPermission('carrossel') || hasPermission('galeria')) && (
                  <button
                    onClick={() => setComunicacaoSubTab('carrossel')}
                    className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer ${
                      comunicacaoSubTab === 'carrossel'
                        ? 'bg-white text-[#1054A3] shadow-xs font-bold border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 text-[#1054A3]" />
                    <span>Carrossel do Início</span>
                  </button>
                )}

                {hasPermission('faq') && (
                  <button
                    onClick={() => setComunicacaoSubTab('faq')}
                    className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-all flex items-center gap-1.5 sm:gap-2 shrink-0 cursor-pointer ${
                      comunicacaoSubTab === 'faq'
                        ? 'bg-white text-[#1054A3] shadow-xs font-bold border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                    <span>Perguntas Frequentes (FAQ)</span>
                  </button>
                )}
              </div>

              {/* Conteúdo da Sub-Aba Ativa */}
              {comunicacaoSubTab === 'noticias' && (
                <AdminNoticias onShowFeedback={showFeedback} userRole={userSession.nivel} currentUser={userSession} />
              )}

              {comunicacaoSubTab === 'eventos' && (
                <AdminEventos onShowFeedback={showFeedback} userRole={userSession.nivel} currentUser={userSession} />
              )}

              {comunicacaoSubTab === 'galeria' && (
                <AdminGaleria onShowFeedback={showFeedback} currentUser={userSession} />
              )}

              {comunicacaoSubTab === 'carrossel' && (
                <AdminCarrossel onShowFeedback={showFeedback} currentUser={userSession} />
              )}

              {comunicacaoSubTab === 'faq' && (
                <AdminFAQ onShowFeedback={showFeedback} userRole={userSession.nivel} />
              )}

            </div>
          )}

          {/* MENU: DOCUMENTOS & PROTOCOLOS / BALCÃO ÚNICO DE ATENDIMENTO */}
          {activeMainTab === 'servicos' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              {(userSession.nivel === 'atendimento_municipe' || userSession.nivel === 'atendente' || userSession.nivel === 'secretaria_geral') ? (
                <AdminAtendenteBalcao
                  userRole={userSession.nivel}
                  userEmail={userSession.email}
                  userNome={userSession.nome}
                  userCargo={userSession.cargo}
                  direcaoId={userSession.direcaoId}
                  direcaoNome={userSession.direcaoNome}
                  ambitoTipo={userSession.ambitoTipo}
                  onShowFeedback={showFeedback}
                />
              ) : (
                <AdminComunicacoesSMS
                  direcaoFiltroId={userSession.direcaoId}
                  direcaoNome={userSession.direcaoNome}
                  onShowFeedback={showFeedback}
                  userRole={userSession.nivel}
                  userEmail={userSession.email}
                  userNome={userSession.nome}
                  userCargo={userSession.cargo}
                  userInstituicoesIds={userSession.instituicoesIds}
                  userInstituicaoDesignada={userSession.instituicaoDesignada}
                  initialTab="protocolos"
                />
              )}
            </div>
          )}

          {/* MENU 4: ÓRGÃOS MUNICIPAIS (DIREÇÕES, ESCOLAS & HOSPITAIS) */}
          {activeMainTab === 'estrutura' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              
              {/* Barra de Navegação por Sub-Abas dos Órgãos Municipais */}
              {(userSession.nivel as string) !== 'gestor_instituicao' && (userSession.nivel as string) !== 'operador_institucional' && (
                <div className="bg-white p-1.5 sm:p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {hasPermission('direcoes') && (
                    <button
                      onClick={() => setEstruturaSubTab('direcoes')}
                      className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                        estruturaSubTab === 'direcoes'
                          ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <Building2 className={`w-3.5 h-3.5 ${estruturaSubTab === 'direcoes' ? 'text-white' : 'text-[#1054A3]'}`} />
                      <span>Direções Municipais</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        estruturaSubTab === 'direcoes' ? 'bg-white/20 text-white' : 'bg-blue-100 text-[#1054A3]'
                      }`}>
                        10
                      </span>
                    </button>
                  )}

                  {hasPermission('escolas') && (
                    <button
                      onClick={() => setEstruturaSubTab('escolas')}
                      className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                        estruturaSubTab === 'escolas'
                          ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <GraduationCap className={`w-3.5 h-3.5 ${estruturaSubTab === 'escolas' ? 'text-white' : 'text-slate-500'}`} />
                      <span>Rede Escolar</span>
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                        estruturaSubTab === 'escolas' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {escolas.length}
                      </span>
                    </button>
                  )}

                  {hasPermission('hospitais') && (
                    <button
                      onClick={() => setEstruturaSubTab('hospitais')}
                      className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                        estruturaSubTab === 'hospitais'
                          ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <HeartPulse className={`w-3.5 h-3.5 ${estruturaSubTab === 'hospitais' ? 'text-white' : 'text-slate-500'}`} />
                      <span>Unidades de Saúde</span>
                    </button>
                  )}

                  {[
                    { key: 'transportes' as const, label: 'Transportes & Tráfego', Icon: Truck },
                    { key: 'promocao' as const, label: 'Promoção Económica', Icon: Store },
                    { key: 'social' as const, label: 'Ação Social', Icon: Users },
                    { key: 'cultura' as const, label: 'Cultura & Desporto', Icon: Bookmark },
                    { key: 'energia' as const, label: 'Energia & Águas', Icon: Activity },
                    { key: 'infraestruturas' as const, label: 'Infraestruturas & Obras', Icon: Layers },
                    { key: 'agricultura' as const, label: 'Agricultura & Pescas', Icon: Globe },
                    { key: 'fiscalizacao' as const, label: 'Fiscalização', Icon: ShieldCheck }
                  ].map(({ key, label, Icon }) => {
                    const permAllowed = key === 'infraestruturas' ? (hasPermission('infraestruturas') || hasPermission('obras')) : hasPermission(key);
                    if (!permAllowed) return null;
                    return (
                      <button
                        key={key}
                        onClick={() => setEstruturaSubTab(key)}
                        className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                          estruturaSubTab === key
                            ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${estruturaSubTab === key ? 'text-white' : 'text-slate-500'}`} />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Conteúdo da Sub-Aba Ativa */}
              {estruturaSubTab === 'direcoes' && (
                <AdminDirecoes 
                  onShowFeedback={showFeedback} 
                  isReadOnly={userSession.nivel === 'visualizador' || userSession.nivel === 'admin_geral' || userSession.nivel === 'admin_auxiliar'} 
                  userRole={userSession.nivel} 
                  userEmail={userSession.email}
                  userDirecaoScope={userSession.ambitoTipo === 'direcao' ? userSession.direcaoId : undefined}
                />
              )}

              {estruturaSubTab === 'escolas' && (
                <AdminEscolas 
                  onShowFeedback={showFeedback} 
                  isReadOnly={userSession.nivel === 'visualizador' || userSession.nivel === 'admin_geral' || userSession.nivel === 'admin_auxiliar'} 
                  userRole={userSession.nivel}
                  userInstituicoesIds={userSession.instituicoesIds}
                  userInstituicaoDesignada={userSession.instituicaoDesignada}
                />
              )}

              {estruturaSubTab === 'hospitais' && (
                <div className="space-y-4">
                  <HealthExplorer 
                    userRole={userSession.nivel} 
                    isReadOnly={userSession.nivel === 'visualizador' || userSession.nivel === 'atendimento_municipe'} 
                    userInstituicoesIds={userSession.instituicoesIds}
                    userInstituicaoDesignada={userSession.instituicaoDesignada}
                    onShowFeedback={showFeedback} 
                  />
                </div>
              )}

              {estruturaSubTab === 'transportes' && (
                <div className="space-y-6">
                  <DirecaoExplorerPadrao
                    config={DIRECAO_CONFIGS.transportes}
                    isPainelAdmin={true}
                    isReadOnly={userSession.nivel === 'visualizador'}
                    userRole={userSession.nivel}
                    userInstituicoesIds={userSession.instituicoesIds}
                    userInstituicaoDesignada={userSession.instituicaoDesignada}
                    onShowFeedback={showFeedback}
                  />
                  <AdminTransportesModule 
                    onShowFeedback={showFeedback} 
                    userRole={userSession.nivel}
                    userInstituicoesIds={userSession.instituicoesIds}
                    userInstituicaoDesignada={userSession.instituicaoDesignada}
                  />
                </div>
              )}

              {estruturaSubTab === 'promocao' && (
                <div className="space-y-6">
                  <DirecaoExplorerPadrao
                    config={DIRECAO_CONFIGS.promocao}
                    isPainelAdmin={true}
                    isReadOnly={userSession.nivel === 'visualizador'}
                    userRole={userSession.nivel}
                    userInstituicoesIds={userSession.instituicoesIds}
                    userInstituicaoDesignada={userSession.instituicaoDesignada}
                    onShowFeedback={showFeedback}
                  />
                  <AdminPromocaoEconomica 
                    onShowFeedback={showFeedback} 
                    isReadOnly={userSession.nivel === 'visualizador'} 
                    userRole={userSession.nivel}
                    userInstituicoesIds={userSession.instituicoesIds}
                    userInstituicaoDesignada={userSession.instituicaoDesignada}
                  />
                </div>
              )}

              {(['social', 'cultura', 'energia', 'infraestruturas', 'agricultura', 'fiscalizacao', 'ambiente'] as const).includes(estruturaSubTab as any) && (() => {
                const keyMap: Record<string, string> = { ambiente: 'infraestruturas' };
                const resolvedCfgKey = keyMap[estruturaSubTab] || estruturaSubTab;
                const cfg = DIRECAO_CONFIGS[resolvedCfgKey];
                if (!cfg) return null;
                return (
                  <DirecaoExplorerPadrao
                    config={cfg}
                    isPainelAdmin={true}
                    isReadOnly={userSession.nivel === 'visualizador'}
                    userRole={userSession.nivel}
                    userInstituicoesIds={userSession.instituicoesIds}
                    userInstituicaoDesignada={userSession.instituicaoDesignada}
                    onShowFeedback={showFeedback}
                  />
                );
              })()}

            </div>
          )}

          {/* MENU 5: UTILIZADORES & PERMISSÕES */}
          {activeMainTab === 'utilizadores' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <AdminUtilizadores 
                onShowFeedback={showFeedback} 
                currentUserRole={userSession.nivel} 
                userDirecaoScope={userSession.ambitoTipo === 'direcao' ? userSession.direcaoId : undefined}
                currentUserId={userSession.id}
                currentUserEmail={userSession.email}
                currentUserName={userSession.nome}
                onLogout={handleLogout}
              />
            </div>
          )}

          {/* MENU 6: CONFIGURAÇÕES GLOBAIS - EXCLUSIVO ADMINISTRADOR DA PLATAFORMA DIGITAL */}
          {activeMainTab === 'configuracoes' && (userSession.nivel === 'admin_plataforma' || (userSession.nivel as string) === 'gestor_conteudo') && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <AdminConfiguracoes onShowFeedback={showFeedback} userRole={userSession.nivel} />
            </div>
          )}

        </main>
      </div>

      {/* MODAL DE PERFIL DO UTILIZADOR (ALTERAR E-MAIL, PALAVRA-PASSE E FOTOGRAFIA) */}
      {showProfileModal && (
        <AdminPerfilModal 
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          userSession={userSession}
          onUpdateSession={(updated) => setUserSession(prev => ({ ...prev, ...updated }))}
          onShowFeedback={showFeedback}
          onLogout={handleLogout}
        />
      )}


    </div>
  );
};
