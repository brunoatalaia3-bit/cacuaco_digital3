import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Shield, Lock, User, LogOut, LayoutDashboard, Newspaper, GraduationCap, 
  FileText, MessageSquare, Users, Plus, Trash2, Edit3, CheckCircle2, 
  Search, Eye, Settings, ShieldAlert, Key, Building2, RefreshCw, Filter, Clock,
  Calendar, Image, Folder, Activity, Globe, Menu, X, ChevronDown, ChevronRight, Layers, ShieldCheck, UserCheck,
  Phone, HelpCircle, Landmark, Check, HeartPulse, ArrowRight, ArrowUpRight, AlertCircle, Inbox, CheckSquare,
  FileCheck2, Send, CornerDownRight, BarChart2, Truck, Store, Bookmark, FileDown, Smartphone, ClipboardList, Mail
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
  filterInstitutionsByScope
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
import { HealthExplorer } from '../../components/HealthExplorer';
import { DIRECOES_MUNICIPAIS_DATA } from '../../data/direcoesData';
import { getStoredNews, authenticateUser, UserAccountItem, getStoredUsers, saveStoredUsers, getStoredProtocols, getStoredComunicadosInstitucionais } from '../../data/municipalStore';
import { apiLoginAdmin, USE_PHP_BACKEND } from '../../services/apiConfig';
import { matchesProtocolToDirecao } from '../../utils/rbac';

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

const getRoleDisplayName = (nivel: NivelAcesso): string => {
  return getNivelLabel(nivel);
};

const getRoleBadgeText = (nivel: NivelAcesso): string => {
  return getNivelBadge(nivel);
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

// 6 CATEGORIAS DE MENU PRINCIPAL
export type MainMenuType = 
  | 'dashboard'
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
      cargo: 'Administrador Geral Municipal',
      email: 'admin.geral@cacuaco.gov.ao',
      nivel: 'admin_geral',
      ambitoTipo: 'municipio',
      ambito: 'Município (Geral)',
      permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'],
      badge: 'Administrador Geral'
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

  // NAVEGAÇÃO PRINCIPAL (EXATAMENTE 6 MENUS PRINCIPAIS)
  const [activeMainTab, setActiveMainTab] = useState<MainMenuType>('dashboard');

  // SUB-ABAS DE NAVEGAÇÃO INTERNA
  const [comunicacaoSubTab, setComunicacaoSubTab] = useState<'noticias' | 'carrossel' | 'eventos' | 'galeria' | 'faq'>('noticias');
  const [servicosSubTab, setServicosSubTab] = useState<'servicos_guias' | 'protocolos_direcao' | 'comunicados_direcao' | 'mensagens' | 'contactos'>('servicos_guias');
  const [estruturaSubTab, setEstruturaSubTab] = useState<'direcoes' | 'escolas' | 'hospitais' | 'transportes' | 'promocao'>('direcoes');
  const [utilizadoresSubTab, setUtilizadoresSubTab] = useState<'utilizadores_contas'>('utilizadores_contas');
  const [gestorDirecaoTab, setGestorDirecaoTab] = useState<'supervisao' | 'instituicoes' | 'protocolos' | 'comunicados'>('supervisao');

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
        c.destinatarioTipo === 'admin_adjunto'
      ).length;
    }

    // N7 - Gestor de Conteúdo: só pedidos de publicação
    if (userSession.nivel === 'gestor_conteudo') {
      return naoLidas.filter(c =>
        c.destinatarioTipo === 'gestor_conteudo' ||
        c.direcaoDestinoId === 'conteudo' ||
        c.assunto?.toLowerCase().includes('publicação') ||
        c.assunto?.toLowerCase().includes('notícia')
      ).length;
    }

    // N3/N4 - Direção/Coordenador: só da sua direção
    if (userSession.nivel === 'gestor_institucional' || 
        userSession.nivel === 'gestor_direcao' ||
        userSession.nivel === 'coordenador_instituicao') {
      return naoLidas.filter(c =>
        c.direcaoDestinoId === userSession.direcaoId ||
        c.direcaoDestinoNome?.toLowerCase().includes(userSession.direcaoId || '')
      ).length;
    }

    // N6 - Atendente: todas as não lidas
    return naoLidas.length;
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

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);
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
      const allowedEst: ('direcoes' | 'escolas' | 'hospitais' | 'transportes' | 'promocao')[] = [];
      if (hasPermission('direcoes')) allowedEst.push('direcoes');
      if (hasPermission('escolas')) allowedEst.push('escolas');
      if (hasPermission('hospitais')) allowedEst.push('hospitais');
      if (hasPermission('transportes')) allowedEst.push('transportes');
      if (hasPermission('promocao')) allowedEst.push('promocao');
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

    // 1. Validar primeiro contra as contas do repositório local/memória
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
        badge: getRoleBadgeText(user.nivel)
      });
      setIsAuthenticated(true);
      setActiveMainTab('dashboard');
      return;
    }

    // 2. Se não encontrou localmente, tentar autenticação via Cloud Firestore ou API remota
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
          cargo: u.cargo || (isAdjunto ? 'Administrador-Adjunto Municipal' : 'Administrador Geral Municipal'),
          email: u.email || loginEmail,
          nivel: userNivel,
          ambitoTipo: userAmbitoTipo,
          direcaoId: u.direcaoId,
          direcaoNome: u.direcaoNome,
          areaSetorial: u.areaSetorial,
          instituicoesIds: u.instituicoesIds,
          instituicaoDesignada: u.instituicaoDesignada,
          ambito: u.ambito || getAmbitoLabel(userAmbitoTipo, u.direcaoId, u.instituicoesIds),
          permissoes: u.permissoes || (userNivel === 'admin_geral' ? ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'] : ['visualizar', 'criar', 'editar']),
          badge: getRoleBadgeText(userNivel)
        };

        setLoginError('');
        setUserSession(sessionObj);
        try {
          localStorage.setItem('cacuaco_active_user_session', JSON.stringify(sessionObj));
        } catch {}

        if (fsAuth.token) {
          localStorage.setItem('cacuaco_admin_token', fsAuth.token);
        }

        // Sincronizar o utilizador autenticado no repositório de utilizadores local para acesso sem atrito
        try {
          const currentUsers = getStoredUsers();
          const cleanEmailKey = (u.email || loginEmail).toLowerCase().trim();
          const exists = currentUsers.find(cu => cu.email.toLowerCase().trim() === cleanEmailKey);
          if (!exists) {
            saveStoredUsers([...currentUsers, {
              id: typeof u.id === 'number' ? u.id : Date.now(),
              nome: sessionObj.nome,
              email: sessionObj.email,
              senha: loginSenha,
              cargo: sessionObj.cargo,
              nivel: sessionObj.nivel as any,
              ambitoTipo: sessionObj.ambitoTipo as any,
              direcaoId: sessionObj.direcaoId,
              direcaoNome: sessionObj.direcaoNome,
              areaSetorial: sessionObj.areaSetorial,
              instituicoesIds: sessionObj.instituicoesIds,
              instituicaoDesignada: sessionObj.instituicaoDesignada,
              permissoes: sessionObj.permissoes as any,
              modulosAutorizados: (u.modulosAutorizados || ['todas']) as any,
              status: 'Ativa',
              ultimoAcesso: 'Ativo agora'
            }]);
          }
        } catch {}

        setIsAuthenticated(true);
        setActiveMainTab('dashboard');
        return;
      }
    } catch {
      // Silencioso
    }

    setLoginError(authResult.error || 'Credenciais inválidas. Verifique os seus dados.');
  };

  // Manipulador de Logout
  const handleLogout = () => {
    try {
      localStorage.removeItem('cacuaco_active_user_session');
      sessionStorage.removeItem('cacuaco_active_user_session');
      localStorage.removeItem('cacuaco_admin_session');
      sessionStorage.removeItem('cacuaco_admin_session');
      localStorage.removeItem('cacuaco_admin_token');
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
  const handleNavigate = (tab: MainMenuType, subTab?: string) => {
    setActiveMainTab(tab);
    if (tab === 'comunicacao' && subTab) setComunicacaoSubTab(subTab as any);
    if (tab === 'servicos' && subTab) setServicosSubTab(subTab as any);
    if (tab === 'estrutura' && subTab) setEstruturaSubTab(subTab as any);
    if (tab === 'utilizadores' && subTab) setUtilizadoresSubTab(subTab as any);
  };

  // 1. Título e subtítulo contextualizados para a Visão Geral
  const getDashboardSectionInfo = () => {
    if (userSession.nivel === 'admin_geral') {
      return {
        titulo: 'Supervisão Máxima — Administrador Geral',
        subtitulo: 'Visão executiva global de todas as direções, órgãos, segurança e utilizadores municipais.',
      };
    }
    if (userSession.nivel === 'admin_auxiliar') {
      return {
        titulo: 'Gestão Operacional — Administrador Auxiliar',
        subtitulo: 'Acompanhamento do dia a dia municipal, notícias, protocolos, agendamentos e aprovações.',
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
    if (userSession.nivel === 'atendimento_municipe' || userSession.nivel === 'atendente') {
      return {
        titulo: 'Balcão Único de Atendimento ao Munícipe',
        subtitulo: 'Fluxo operacional de pedidos de cidadãos, requerimentos, reclamações e agendamentos.',
      };
    }
    if (userSession.nivel === 'gestor_conteudo') {
      return {
        titulo: 'Redação & Gestão de Conteúdo Municipal',
        subtitulo: 'Publicação de notícias, eventos, galeria e esclarecimento de dúvidas frequentes.',
      };
    }
    if (userSession.nivel === 'visualizador') {
      const isSetorial = userSession.ambitoTipo === 'direcao';
      const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === userSession.direcaoId);
      const dirNome = dir ? dir.nome : (userSession.areaSetorial || 'Direção');
      return {
        titulo: isSetorial 
          ? `Auditoria & Consulta Setorial — Direção da ${dirNome}` 
          : 'Auditoria & Fiscalização Geral Municipal',
        subtitulo: isSetorial 
          ? `Acesso estritamente de consulta aos dados, instituições e relatórios da Direção da ${dirNome} (Modo Leitura).` 
          : 'Acesso estritamente de consulta, fiscalização e acompanhamento global de todas as Direções.',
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
      const pendentesCount = mensagens.filter(m => m.status === 'Pendente').length;
      return [
        {
          id: 'pedidos_atendimento',
          label: 'Pedidos Recebidos',
          valor: 12,
          subtexto: 'Solicitações no portal',
          moduloAlvo: 'servicos',
          subTabAlvo: 'mensagens',
        },
        {
          id: 'protocolos_atendimento',
          label: 'Protocolos em Andamento',
          valor: 8,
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
          label: 'Pedidos Concluídos',
          valor: 24,
          subtexto: 'Atendimentos finalizados',
          moduloAlvo: 'servicos',
          subTabAlvo: 'mensagens',
        },
      ];
    }

    // 5. Gestor de Conteúdo (Nível 7)
    if (userSession.nivel === 'gestor_conteudo') {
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

    // 5. Visualizador
    if (userSession.nivel === 'visualizador') {
      if (userSession.ambitoTipo === 'instituicao') {
        const countInst = userSession.instituicoesIds?.length || 1;
        return [
          {
            id: 'vis_inst_cad',
            label: 'Instituição (Consulta)',
            valor: `${countInst} Unidade${countInst > 1 ? 's' : ''}`,
            subtexto: userSession.ambito || 'Instituição designada',
          },
          {
            id: 'vis_inst_utentes',
            label: 'Utentes / Capacidade',
            valor: '1.420',
            subtexto: 'Capacidade cadastrada',
          },
          {
            id: 'vis_inst_servicos',
            label: 'Serviços Públicos',
            valor: 4,
            subtexto: 'Procedimentos autorizados',
          },
          {
            id: 'vis_inst_status',
            label: 'Estado da Ficha',
            valor: 'Ativo',
            subtexto: 'Modo de leitura apenas',
          },
        ];
      }

      if (userSession.ambitoTipo === 'direcao') {
        const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === userSession.direcaoId);
        const dirNome = dir ? dir.nome : (userSession.areaSetorial || 'Direção');
        const dirId = userSession.direcaoId;
        const targetSub = dirId === 'saude' ? 'hospitais' : dirId === 'educacao' ? 'escolas' : dirId === 'transportes' ? 'transportes' : dirId === 'promocao' ? 'promocao' : 'direcoes';
        const labelUnidades = dirId === 'saude' ? 'Hospitais & Centros' : dirId === 'educacao' ? 'Escolas & Institutos' : dirId === 'transportes' ? 'Operadores de Transportes' : dirId === 'promocao' ? 'Mercados & Comércio' : 'Unidades do Setor';
        const countUnidades = dirId === 'saude' ? 8 : dirId === 'educacao' ? 14 : dirId === 'transportes' ? 12 : dirId === 'promocao' ? 6 : 4;

        return [
          {
            id: 'vis_dir_nome',
            label: 'Direção Consultada',
            valor: dirNome,
            subtexto: 'Âmbito setorial restrito',
            moduloAlvo: 'estrutura',
            subTabAlvo: 'direcoes',
          },
          {
            id: 'vis_dir_unidades',
            label: labelUnidades,
            valor: countUnidades,
            subtexto: 'Sob alçada do setor',
            moduloAlvo: 'estrutura',
            subTabAlvo: targetSub,
          },
          {
            id: 'vis_dir_noticias',
            label: 'Publicações & Notícias',
            valor: 6,
            subtexto: 'Informação pública',
            moduloAlvo: 'comunicacao',
            subTabAlvo: 'noticias',
          },
          {
            id: 'vis_dir_servicos',
            label: 'Protocolos do Setor',
            valor: 5,
            subtexto: 'Modo de leitura',
            moduloAlvo: 'servicos',
            subTabAlvo: 'mensagens',
          },
        ];
      }

      // Visualizador Geral
      return [
        {
          id: 'orgaos_vis_geral',
          label: 'Direções Municipais',
          valor: 11,
          subtexto: 'Todas as Direções (Consulta)',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'direcoes',
        },
        {
          id: 'instituicoes_vis_geral',
          label: 'Instituições Registadas',
          valor: 24,
          subtexto: 'Rede escolar e hospitalar',
          moduloAlvo: 'estrutura',
          subTabAlvo: 'escolas',
        },
        {
          id: 'servicos_vis_geral',
          label: 'Serviços no Catálogo',
          valor: 8,
          subtexto: 'Guias e procedimentos',
          moduloAlvo: 'servicos',
          subTabAlvo: 'servicos_guias',
        },
        {
          id: 'noticias_vis_geral',
          label: 'Notícias Publicadas',
          valor: noticiasCount,
          subtexto: 'Portal da Administração',
          moduloAlvo: 'comunicacao',
          subTabAlvo: 'noticias',
        },
      ];
    }

    // 6. Administrador Geral e Auxiliar (Resumo Municipal Executivo)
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

  // 3. Minha Atividade (Trilha de Auditoria do Utilizador Conectado)
  const getMinhaAtividade = (): MinhaAtividadeItem[] => {
    if ((userSession.nivel as string) === 'gestor_instituicao') {
      const scopeName = userSession.instituicaoDesignada || userSession.ambito || 'ITTTIC';
      return [
        {
          id: 'act-inst-1',
          momento: 'Hoje, 14:32',
          descricao: `Acompanhou relatório pedagógico da unidade (${scopeName})`,
          detalhe: 'Consulta e acompanhamento da frequência escolar.',
        },
        {
          id: 'act-inst-2',
          momento: 'Hoje, 11:15',
          descricao: 'Verificou quadro docente e distribuição de turmas',
          detalhe: 'Supervisão dos 38 professores e 16 salas de aula.',
        },
        {
          id: 'act-inst-3',
          momento: 'Ontem, 16:42',
          descricao: 'Validou relatório de infraestrutura e laboratórios',
          detalhe: 'Encaminhado à Direção Municipal da Educação.',
        },
        {
          id: 'act-inst-4',
          momento: 'Ontem, 10:20',
          descricao: 'Acompanhou registo de novas matrículas da secretaria',
          detalhe: '850 alunos matriculados ativos.',
        },
      ];
    }

    if (userSession.nivel === 'gestor_institucional') {
      const scopeName = userSession.ambito || 'Instituições';
      return [
        {
          id: 'act-inst-1',
          momento: 'Hoje, 14:32',
          descricao: `Acompanhou dados da unidade (${scopeName})`,
          detalhe: 'Consulta das informações técnicas e quadro directivo.',
        },
        {
          id: 'act-inst-2',
          momento: 'Hoje, 13:10',
          descricao: 'Verificou informação de contactos e capacidade',
          detalhe: 'Número de salas e infraestruturas.',
        },
        {
          id: 'act-inst-3',
          momento: 'Ontem, 16:42',
          descricao: 'Submeteu relatório de instalações',
          detalhe: 'Encaminhado para a Direção Municipal responsável.',
        },
      ];
    }

    if (userSession.nivel === 'gestor_direcao') {
      const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === userSession.direcaoId);
      const dirNome = dir ? dir.nome : (userSession.areaSetorial || 'Direção');

      if (userSession.direcaoId === 'fiscalizacao') {
        return [
          {
            id: 'act-fisc-1',
            momento: 'Hoje, 15:30',
            descricao: 'Despachou 3 autos de infração comercial',
            detalhe: 'Encaminhados para regularização no Kicolo.',
          },
          {
            id: 'act-fisc-2',
            momento: 'Hoje, 11:20',
            descricao: 'Aprovou plano de vistoria aos mercados',
            detalhe: 'Operação conjunta com as autoridades policiais.',
          },
          {
            id: 'act-fisc-3',
            momento: 'Ontem, 16:45',
            descricao: 'Emitiu comunicado sobre normas de posturas',
            detalhe: 'Orientações aos comerciantes e munícipes.',
          },
          {
            id: 'act-fisc-4',
            momento: 'Ontem, 10:00',
            descricao: 'Atualizou relatório de conformidade de obras',
            detalhe: 'Validação de 14 vistorias de construção.',
          },
        ];
      }

      if (userSession.direcaoId === 'agricultura') {
        return [
          {
            id: 'act-agri-1',
            momento: 'Hoje, 15:00',
            descricao: 'Registou nova cooperativa de produtores dos Mulenvos',
            detalhe: 'Associação com 45 produtores rurais.',
          },
          {
            id: 'act-agri-2',
            momento: 'Hoje, 11:45',
            descricao: 'Programou feira da produção agrícola',
            detalhe: 'Edição municipal agendada para a próxima semana.',
          },
          {
            id: 'act-agri-3',
            momento: 'Ontem, 16:00',
            descricao: 'Emitiu relatório de fomento pesqueiro',
            detalhe: 'Acompanhamento do setor de pesca artesanal.',
          },
          {
            id: 'act-agri-4',
            momento: 'Ontem, 09:30',
            descricao: 'Atualizou catálogo de apoio a produtores',
            detalhe: 'Orientações para obtenção de sementes e alfaias.',
          },
        ];
      }

      if (userSession.direcaoId === 'social') {
        return [
          {
            id: 'act-soc-1',
            momento: 'Hoje, 14:40',
            descricao: 'Aprovou inclusão de 20 famílias no apoio social',
            detalhe: 'Validação de inquéritos socioeconómicos.',
          },
          {
            id: 'act-soc-2',
            momento: 'Hoje, 11:00',
            descricao: 'Publicou calendário do campeonato juvenil',
            detalhe: 'Torneio inter-bairros de futsal de Cacuaco.',
          },
          {
            id: 'act-soc-3',
            momento: 'Ontem, 17:00',
            descricao: 'Registou evento cultural da juventude',
            detalhe: 'Encontro com associações juvenis na Casa da Juventude.',
          },
          {
            id: 'act-soc-4',
            momento: 'Ontem, 10:15',
            descricao: 'Atualizou dados dos centros comunitários',
            detalhe: 'Capacidade e atividades nos espaços municipais.',
          },
        ];
      }

      return [
        {
          id: 'act-dir-1',
          momento: 'Hoje, 15:10',
          descricao: `Publicou circular oficial da Direção (${dirNome})`,
          detalhe: 'Documento distribuído para as unidades municipais.',
        },
        {
          id: 'act-dir-2',
          momento: 'Hoje, 13:10',
          descricao: 'Editou informação de um serviço oficial',
          detalhe: 'Procedimento e guia atualizados no portal.',
        },
        {
          id: 'act-dir-3',
          momento: 'Ontem, 16:42',
          descricao: 'Aprovou a atualização cadastral de unidade',
          detalhe: 'Validação de dados institucionais.',
        },
        {
          id: 'act-dir-4',
          momento: 'Ontem, 10:20',
          descricao: 'Atualizou dados setoriais do município',
          detalhe: 'Registo e indicadores atualizados.',
        },
      ];
    }

    if ((userSession.nivel as string) === 'operador') {
      return [
        {
          id: 'act-op-1',
          momento: 'Hoje, 14:50',
          descricao: 'Submeteu 4 fichas de dados para revisão',
          detalhe: 'Encaminhadas ao Gestor da Direção.',
        },
        {
          id: 'act-op-2',
          momento: 'Hoje, 11:30',
          descricao: 'Criou rascunho de comunicado setorial',
          detalhe: 'Guardado para validação posterior.',
        },
        {
          id: 'act-op-3',
          momento: 'Ontem, 16:20',
          descricao: 'Atualizou lista de contactos e localizações',
          detalhe: 'Ajuste nas coordenadas geográficas.',
        },
        {
          id: 'act-op-4',
          momento: 'Ontem, 09:40',
          descricao: 'Concluiu registo de dados técnicos',
          detalhe: 'Formulários arquivados com sucesso.',
        },
      ];
    }

    if (userSession.nivel === 'atendente') {
      return [
        {
          id: 'act-atend-1',
          momento: 'Hoje, 14:15',
          descricao: 'Registou despacho no Protocolo #0087',
          detalhe: 'Encaminhamento para a Direção setorial.',
        },
        {
          id: 'act-atend-2',
          momento: 'Hoje, 11:20',
          descricao: 'Atribuiu resposta ao Pedido de Informação #1024',
          detalhe: 'Atestado de Residência — Notificação emitida ao munícipe.',
        },
        {
          id: 'act-atend-3',
          momento: 'Hoje, 09:30',
          descricao: 'Encaminhou processo de munícipe para validação',
          detalhe: 'Triagem técnica realizada com sucesso.',
        },
        {
          id: 'act-atend-4',
          momento: 'Ontem, 16:40',
          descricao: 'Concluiu 3 atendimentos ao munícipe',
          detalhe: 'Serviços de certidão e esclarecimento de taxas.',
        },
      ];
    }

    if (userSession.nivel === 'visualizador') {
      return [
        {
          id: 'act-vis-1',
          momento: 'Hoje, 14:00',
          descricao: 'Consulta realizada à listagem de dados',
          detalhe: 'Visualização dos registos autorizados no seu âmbito.',
        },
        {
          id: 'act-vis-2',
          momento: 'Hoje, 11:15',
          descricao: 'Visualização do catálogo de serviços',
          detalhe: 'Consulta aos requisitos de atendimento público.',
        },
        {
          id: 'act-vis-3',
          momento: 'Ontem, 15:30',
          descricao: 'Relatório estatístico emitido em modo leitura',
          detalhe: 'Exportação de dados consolidados.',
        },
      ];
    }

    // Administrador Geral
    return [
      {
        id: 'act-adm-1',
        momento: 'Hoje, 14:30',
        descricao: 'Validou criação de conta de utilizador',
        detalhe: 'Atribuição de nível e âmbito de segurança.',
      },
      {
        id: 'act-adm-2',
        momento: 'Hoje, 11:00',
        descricao: 'Aprovou publicação de comunicado oficial',
        detalhe: 'Aviso sobre o plano de asfaltagem 2026.',
      },
      {
        id: 'act-adm-3',
        momento: 'Ontem, 17:00',
        descricao: 'Ajustou permissões de acesso e segurança',
        detalhe: 'Atualização de níveis de autorização.',
      },
      {
        id: 'act-adm-4',
        momento: 'Ontem, 09:15',
        descricao: 'Executou verificação de integridade e auditoria',
        detalhe: 'Logs de segurança do portal sem inconformidades.',
      },
    ];
  };

  // 4. Pendências da sua responsabilidade (Adaptadas estritamente ao nível e âmbito)
  const getProcessosPendentes = (): ProcessoPendenteItem[] => {
    if ((userSession.nivel as string) === 'gestor_instituicao') {
      return [
        {
          id: 'p-inst-1',
          codigo: 'ACOMP-ESCOLA',
          titulo: 'Acompanhamento do relatório de frequência e aproveitamento',
          modulo: 'Gestão Escolar',
          data: 'Hoje às 11:20',
          urgencia: 'normal',
          targetTab: 'estrutura',
          targetSubTab: 'escolas',
        },
        {
          id: 'p-inst-2',
          codigo: 'QUADRO-CORPO',
          titulo: 'Verificação da escala do corpo docente por turno',
          modulo: 'Corpo Técnico',
          data: 'Ontem às 15:40',
          urgencia: 'media',
          targetTab: 'utilizadores',
          targetSubTab: 'utilizadores_contas',
        },
      ];
    }

    if (userSession.nivel === 'gestor_institucional') {
      return [
        {
          id: 'p-inst-1',
          codigo: 'CAD-INST',
          titulo: '1 processo de acompanhamento da instituição',
          modulo: 'Quadro Institucional',
          data: 'Hoje às 11:20',
          urgencia: 'normal',
          targetTab: 'estrutura',
          targetSubTab: 'escolas',
        },
      ];
    }

    if (userSession.nivel === 'gestor_direcao') {
      if (userSession.direcaoId === 'fiscalizacao') {
        return [
          {
            id: 'p-fisc-1',
            codigo: 'VIST-01',
            titulo: '6 vistorias técnicas pendentes de despacho do Gestor',
            modulo: 'Direção de Fiscalização',
            data: 'Hoje às 10:15',
            urgencia: 'alta',
            targetTab: 'estrutura',
            targetSubTab: 'direcoes',
          },
          {
            id: 'p-fisc-2',
            codigo: 'AUTO-04',
            titulo: 'Notificação a estabelecimento comercial aguarda validação',
            modulo: 'Autos de Fiscalização',
            data: 'Ontem às 16:30',
            urgencia: 'media',
            targetTab: 'estrutura',
            targetSubTab: 'direcoes',
          },
        ];
      }

      if (userSession.direcaoId === 'agricultura') {
        return [
          {
            id: 'p-agri-1',
            codigo: 'FOM-02',
            titulo: '3 projetos de fomento agrícola aguardam parecer da Direção',
            modulo: 'Agricultura e Pescas',
            data: 'Hoje às 09:30',
            urgencia: 'alta',
            targetTab: 'estrutura',
            targetSubTab: 'direcoes',
          },
          {
            id: 'p-agri-2',
            codigo: 'COOP-11',
            titulo: 'Validação do registo de cooperativa de pescadores',
            modulo: 'Associativismo Rural',
            data: 'Ontem às 14:20',
            urgencia: 'normal',
            targetTab: 'estrutura',
            targetSubTab: 'direcoes',
          },
        ];
      }

      if (userSession.direcaoId === 'social') {
        return [
          {
            id: 'p-soc-1',
            codigo: 'SOC-08',
            titulo: '7 pedidos de apoio social prioritário aguardam despacho',
            modulo: 'Ação Social',
            data: 'Hoje às 10:00',
            urgencia: 'alta',
            targetTab: 'estrutura',
            targetSubTab: 'direcoes',
          },
          {
            id: 'p-soc-2',
            codigo: 'EVT-CULT',
            titulo: 'Aprovação da programação cultural para o fim de semana',
            modulo: 'Cultura e Juventude',
            data: 'Ontem às 15:00',
            urgencia: 'media',
            targetTab: 'comunicacao',
            targetSubTab: 'eventos',
          },
        ];
      }

      return [
        {
          id: 'p-dir-1',
          codigo: 'REV-DIR-01',
          titulo: '2 registos setoriais aguardam revisão do Gestor',
          modulo: 'Direção Municipal',
          data: 'Hoje às 10:15',
          urgencia: 'alta',
          targetTab: 'estrutura',
          targetSubTab: 'direcoes',
        },
        {
          id: 'p-dir-2',
          codigo: 'REL-SET-04',
          titulo: 'Aprovação de relatório setorial da Direção',
          modulo: 'Direção Municipal',
          data: '18/08/2026',
          urgencia: 'normal',
          targetTab: 'estrutura',
          targetSubTab: 'direcoes',
        },
      ];
    }

    if (userSession.nivel === 'admin_auxiliar') {
      return [
        {
          id: 'p-aux-1',
          codigo: 'NOT-ED-01',
          titulo: '1 notícia aguarda revisão e publicação editorial',
          modulo: 'Notícias & Imprensa',
          data: 'Hoje às 10:15',
          urgencia: 'alta',
          targetTab: 'comunicacao',
          targetSubTab: 'noticias',
        },
        {
          id: 'p-aux-2',
          codigo: 'PROT-AUX-02',
          titulo: '3 protocolos de atendimento pendentes de despacho',
          modulo: 'Serviços & Protocolos',
          data: 'Hoje às 09:30',
          urgencia: 'alta',
          targetTab: 'servicos',
          targetSubTab: 'mensagens',
        },
        {
          id: 'p-aux-3',
          codigo: 'APROV-OP-03',
          titulo: '1 alteração cadastral aguardando validação de sub-chefia',
          modulo: 'Aprovações & Workflow',
          data: 'Ontem às 16:45',
          urgencia: 'media',
          targetTab: 'utilizadores',
          targetSubTab: 'aprovacoes_workflow',
        },
      ];
    }

    if ((userSession.nivel as string) === 'operador_institucional' || (userSession.nivel as string) === 'operador') {
      return [
        {
          id: 'p-op-1',
          codigo: 'RASC-CAD-01',
          titulo: 'Ficha de dados e documentação em preparação',
          modulo: 'Operação de Ficha',
          data: 'Hoje às 11:45',
          urgencia: 'media',
          targetTab: 'estrutura',
          targetSubTab: 'escolas',
        },
        {
          id: 'p-op-2',
          codigo: 'DOC-REQ-02',
          titulo: 'Upload de comprovativo de vistoria pendente',
          modulo: 'Operação de Ficha',
          data: 'Ontem às 16:10',
          urgencia: 'normal',
          targetTab: 'estrutura',
          targetSubTab: 'escolas',
        },
      ];
    }

    if (userSession.nivel === 'gestor_conteudo') {
      return [
        {
          id: 'p-cont-1',
          codigo: 'NOT-RASC-01',
          titulo: '2 rascunhos de notícias a aguardar redação final',
          modulo: 'Comunicação Social',
          data: 'Hoje às 11:30',
          urgencia: 'alta',
          targetTab: 'comunicacao',
          targetSubTab: 'noticias',
        },
        {
          id: 'p-cont-2',
          codigo: 'EVT-SCHED-02',
          titulo: 'Programação de evento municipal para publicar na agenda',
          modulo: 'Eventos & Agenda',
          data: 'Hoje às 10:00',
          urgencia: 'media',
          targetTab: 'comunicacao',
          targetSubTab: 'eventos',
        },
      ];
    }

    if (userSession.nivel === 'atendimento_municipe' || userSession.nivel === 'atendente') {
      return [
        {
          id: 'p-atend-1',
          codigo: 'PED-#1024',
          titulo: 'Solicitação de Atestado de Residência Online aguarda despacho',
          modulo: 'Atendimento ao Munícipe',
          data: 'Hoje às 11:20',
          urgencia: 'alta',
          targetTab: 'servicos',
          targetSubTab: 'mensagens',
        },
        {
          id: 'p-atend-2',
          codigo: 'PROT-#0087',
          titulo: 'Protocolo de Vistoria aguardando encaminhamento setorial',
          modulo: 'Protocolos',
          data: 'Hoje às 09:45',
          urgencia: 'alta',
          targetTab: 'servicos',
          targetSubTab: 'mensagens',
        },
        {
          id: 'p-atend-3',
          codigo: 'MSG-#103',
          titulo: 'Dúvida sobre procedimentos públicos aguarda resposta',
          modulo: 'Atendimento ao Munícipe',
          data: 'Hoje às 08:30',
          urgencia: 'media',
          targetTab: 'servicos',
          targetSubTab: 'mensagens',
        },
      ];
    }

    if (userSession.nivel === 'visualizador') {
      return []; // Perfil em modo de consulta — sem pendências operacionais
    }

    // Administrador Geral (Nível 1 - Supervisão Máxima, Despacho e Configurações)
    return [
      {
        id: 'p-adm-1',
        codigo: 'USR-SEC-01',
        titulo: '2 contas de utilizador aguardam autorização e criação',
        modulo: 'Utilizadores & Permissões',
        data: 'Hoje às 09:10',
        urgencia: 'alta',
        targetTab: 'utilizadores',
        targetSubTab: 'utilizadores_contas',
      },
      {
        id: 'p-adm-2',
        codigo: 'APR-DADOS-02',
        titulo: '2 pedidos de alteração cadastral submetidos para despacho',
        modulo: 'Aprovações & Workflow',
        data: 'Ontem às 16:30',
        urgencia: 'alta',
        targetTab: 'utilizadores',
        targetSubTab: 'aprovacoes_workflow',
      },
      {
        id: 'p-adm-3',
        codigo: 'AUD-SEC-03',
        titulo: 'Relatório de integridade e auditoria semanal disponível',
        modulo: 'Auditoria do Sistema',
        data: 'Hoje às 08:00',
        urgencia: 'normal',
        targetTab: 'utilizadores',
        targetSubTab: 'auditoria',
      },
    ];
  };

  // 5. Acessos Rápidos (Poucos e Relevantes por Nível e Âmbito)
  const getAcessosRapidos = () => {
    const items: { label: string; tab: MainMenuType; subTab?: string; icon: React.ReactNode; primary?: boolean }[] = [];

    if (userSession.nivel === 'admin_auxiliar') {
      items.push({
        label: '+ Publicar Nova Notícia',
        tab: 'comunicacao',
        subTab: 'noticias',
        icon: <Plus className="w-4 h-4 text-emerald-600" />,
        primary: true,
      });
      items.push({
        label: 'Documentos & Protocolos',
        tab: 'servicos',
        subTab: 'comunicados_direcao',
        icon: <FileText className="w-4 h-4 text-[#1054A3]" />,
      });
      items.push({
        label: 'Aprovações da Operação',
        tab: 'utilizadores',
        subTab: 'aprovacoes_workflow',
        icon: <CheckCircle2 className="w-4 h-4 text-amber-600" />,
      });
      items.push({
        label: 'Gestão de Contas (Níveis 3 a 8)',
        tab: 'utilizadores',
        subTab: 'utilizadores_contas',
        icon: <Users className="w-4 h-4 text-purple-600" />,
      });
      return items;
    }

    if (userSession.nivel === 'gestor_institucional' || userSession.nivel === 'gestor_direcao') {
      items.push({
        label: 'Instituições da Minha Área',
        tab: 'estrutura',
        subTab: 'direcoes',
        icon: <Building2 className="w-4 h-4 text-[#1054A3]" />,
        primary: true,
      });
      items.push({
        label: 'Documentos & Protocolos',
        tab: 'servicos',
        subTab: 'comunicados_direcao',
        icon: <FileText className="w-4 h-4 text-emerald-600" />,
      });
      items.push({
        label: 'Aprovar Alterações da Área',
        tab: 'utilizadores',
        subTab: 'aprovacoes_workflow',
        icon: <CheckCircle2 className="w-4 h-4 text-[#1054A3]" />,
      });
      return items;
    }

    if ((userSession.nivel as string) === 'gestor_instituicao') {
      items.push({
        label: 'Gerir Dados da Instituição',
        tab: 'estrutura',
        subTab: 'escolas',
        icon: <GraduationCap className="w-4 h-4 text-[#1054A3]" />,
        primary: true,
      });
      items.push({
        label: 'Documentos & Protocolos',
        tab: 'servicos',
        subTab: 'comunicados_direcao',
        icon: <FileText className="w-4 h-4 text-slate-700" />,
      });
      return items;
    }

    if ((userSession.nivel as string) === 'operador_institucional' || (userSession.nivel as string) === 'operador') {
      items.push({
        label: 'Preencher / Atualizar Ficha',
        tab: 'estrutura',
        subTab: 'escolas',
        icon: <FileText className="w-4 h-4 text-[#1054A3]" />,
        primary: true,
      });
      items.push({
        label: 'Documentos & Protocolos',
        tab: 'servicos',
        subTab: 'comunicados_direcao',
        icon: <FileText className="w-4 h-4 text-slate-700" />,
      });
      return items;
    }

    if (userSession.nivel === 'atendimento_municipe' || userSession.nivel === 'atendente') {
      items.push({
        label: 'Documentos & Protocolos',
        tab: 'servicos',
        subTab: 'comunicados_direcao',
        icon: <FileText className="w-4 h-4 text-white" />,
        primary: true,
      });
      return items;
    }

    if (userSession.nivel === 'gestor_conteudo') {
      items.push({
        label: 'Pedidos de Publicação (Envio Direto)',
        tab: 'servicos',
        subTab: 'comunicados_direcao',
        icon: <FileText className="w-4 h-4 text-emerald-600" />,
        primary: true,
      });
      items.push({
        label: '+ Redigir Nova Notícia',
        tab: 'comunicacao',
        subTab: 'noticias',
        icon: <Plus className="w-4 h-4 text-[#1054A3]" />,
      });
      items.push({
        label: 'Configurações do Portal',
        tab: 'configuracoes',
        icon: <Settings className="w-4 h-4 text-slate-700" />,
      });
      items.push({
        label: 'Agenda de Eventos',
        tab: 'comunicacao',
        subTab: 'eventos',
        icon: <Calendar className="w-4 h-4 text-[#1054A3]" />,
      });
      items.push({
        label: 'Galeria Fotográfica',
        tab: 'comunicacao',
        subTab: 'galeria',
        icon: <Image className="w-4 h-4 text-purple-600" />,
      });
      items.push({
        label: 'Perguntas Frequentes (FAQ)',
        tab: 'comunicacao',
        subTab: 'faq',
        icon: <HelpCircle className="w-4 h-4 text-slate-700" />,
      });
      return items;
    }

    if (userSession.nivel === 'visualizador') {
      if (userSession.ambitoTipo === 'direcao' && userSession.direcaoId) {
        const dirId = userSession.direcaoId;
        if (dirId === 'saude') {
          items.push({
            label: 'Consultar Hospitais e Centros de Saúde',
            tab: 'estrutura',
            subTab: 'hospitais',
            icon: <Building2 className="w-4 h-4 text-emerald-600" />,
            primary: true,
          });
          items.push({
            label: 'Documentos & Protocolos da Saúde',
            tab: 'servicos',
            subTab: 'comunicados_direcao',
            icon: <FileText className="w-4 h-4 text-[#1054A3]" />,
          });
        } else if (dirId === 'educacao') {
          items.push({
            label: 'Consultar Escolas & Institutos',
            tab: 'estrutura',
            subTab: 'escolas',
            icon: <GraduationCap className="w-4 h-4 text-[#1054A3]" />,
            primary: true,
          });
          items.push({
            label: 'Documentos & Protocolos da Educação',
            tab: 'servicos',
            subTab: 'comunicados_direcao',
            icon: <FileText className="w-4 h-4 text-blue-600" />,
          });
        } else if (dirId === 'transportes') {
          items.push({
            label: 'Consultar Operadores de Transportes',
            tab: 'estrutura',
            subTab: 'transportes',
            icon: <Layers className="w-4 h-4 text-amber-600" />,
            primary: true,
          });
          items.push({
            label: 'Documentos & Protocolos de Transportes',
            tab: 'servicos',
            subTab: 'comunicados_direcao',
            icon: <FileText className="w-4 h-4 text-[#1054A3]" />,
          });
        } else if (dirId === 'promocao') {
          items.push({
            label: 'Consultar Mercados & Comércio',
            tab: 'estrutura',
            subTab: 'promocao',
            icon: <Store className="w-4 h-4 text-emerald-600" />,
            primary: true,
          });
          items.push({
            label: 'Documentos & Protocolos Comerciais',
            tab: 'servicos',
            subTab: 'comunicados_direcao',
            icon: <FileText className="w-4 h-4 text-[#1054A3]" />,
          });
        } else {
          items.push({
            label: 'Ficha da Direção Municipal',
            tab: 'estrutura',
            subTab: 'direcoes',
            icon: <Building2 className="w-4 h-4 text-[#1054A3]" />,
            primary: true,
          });
          items.push({
            label: 'Documentos & Protocolos do Setor',
            tab: 'servicos',
            subTab: 'comunicados_direcao',
            icon: <FileText className="w-4 h-4 text-slate-700" />,
          });
        }

        items.push({
          label: 'Consultar Notícias & Avisos',
          tab: 'comunicacao',
          subTab: 'noticias',
          icon: <Newspaper className="w-4 h-4 text-slate-700" />,
        });
        items.push({
          label: 'Consultar Registos de Auditoria',
          tab: 'utilizadores',
          subTab: 'auditoria',
          icon: <Shield className="w-4 h-4 text-purple-600" />,
        });
        return items;
      }

      // Visualizador Geral (Âmbito Município)
      items.push({
        label: 'Consultar Todas as Direções & Rede',
        tab: 'estrutura',
        subTab: 'direcoes',
        icon: <Landmark className="w-4 h-4 text-[#1054A3]" />,
        primary: true,
      });
      items.push({
        label: 'Documentos & Protocolos',
        tab: 'servicos',
        subTab: 'comunicados_direcao',
        icon: <FileText className="w-4 h-4 text-[#1054A3]" />,
      });
      return items;
    }

    // Administrador Geral (Nível 1 - Supervisão Máxima)
    items.push({
      label: 'Gerir Utilizadores & Permissões',
      tab: 'utilizadores',
      subTab: 'utilizadores_contas',
      icon: <Users className="w-4 h-4 text-[#1054A3]" />,
      primary: true,
    });
    items.push({
      label: 'Documentos & Protocolos',
      tab: 'servicos',
      subTab: 'comunicados_direcao',
      icon: <FileText className="w-4 h-4 text-[#1054A3]" />,
    });
    items.push({
      label: 'Direções & Estrutura Municipal',
      tab: 'estrutura',
      subTab: 'direcoes',
      icon: <Landmark className="w-4 h-4 text-[#1054A3]" />,
    });

    return items;
  };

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

      {/* IMPRENSA & COMUNICAÇÃO (EXCLUSIVO GESTOR DE CONTEÚDO - N7) */}
      {userSession.nivel === 'gestor_conteudo' && (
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
                {userSession.nivel === 'gestor_conteudo' ? 'Envio Direto' : 'Documentos & Protocolos'}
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
      {(['admin_auxiliar', 'gestor_institucional', 'gestor_direcao', 'coordenador_instituicao', 'visualizador'].includes(userSession.nivel as string)) && hasAnyPermissionInGroup(['escolas', 'hospitais', 'direcoes', 'transportes', 'promocao']) && (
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

              {hasPermission('transportes') && (
                <button
                  onClick={() => {
                    setActiveMainTab('estrutura');
                    setEstruturaSubTab('transportes');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'estrutura' && estruturaSubTab === 'transportes'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <Truck className="w-3 h-3 shrink-0 text-slate-500" />
                  <span className="truncate">Transportes & Mobilidade</span>
                </button>
              )}

              {hasPermission('promocao') && (
                <button
                  onClick={() => {
                    setActiveMainTab('estrutura');
                    setEstruturaSubTab('promocao');
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] transition-all cursor-pointer ${
                    activeMainTab === 'estrutura' && estruturaSubTab === 'promocao'
                      ? 'bg-blue-50 text-[#1054A3] font-bold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                  }`}
                >
                  <Store className="w-3 h-3 shrink-0 text-slate-500" />
                  <span className="truncate">Promoção Económica</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* UTILIZADORES & PERMISSÕES (N1, N2 - SEM N3, N4, N6, N7, N8) */}
      {(userSession.nivel === 'admin_geral' || userSession.nivel === 'admin_auxiliar') && (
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

      {/* CONFIGURAÇÕES GLOBAIS (EXCLUSIVO GESTOR DE CONTEÚDO - N7) */}
      {userSession.nivel === 'gestor_conteudo' && (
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

            <Link to="/" title="Ir para o Portal Público" className="p-1 sm:p-1.5 bg-white/20 hover:bg-white/30 rounded-xl text-white transition-all shadow-xs shrink-0 flex items-center justify-center">
              <CacuacoLogo light={true} showText={false} className="w-7 h-7 sm:w-9 sm:h-9" />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Shield className="w-4 h-4 text-amber-400 shrink-0 hidden xs:block" />
                <span className="font-extrabold text-xs sm:text-sm lg:text-base tracking-tight text-white uppercase truncate">
                  <span className="sm:hidden">Painel ADM</span>
                  <span className="hidden sm:inline">Painel Administrativo</span>
                </span>
                <span className="text-[9px] font-black uppercase bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded shadow-xs shrink-0 hidden min-[420px]:inline-block">
                  OFICIAL
                </span>
              </div>
              <p className="text-[10px] text-sky-100 hidden sm:block truncate">Administração Municipal de Cacuaco — Província de Luanda</p>
            </div>
          </div>

          {/* User Session Profile Button & Popover */}
          <div className="relative shrink-0" ref={profileDropdownRef}>
            <button
              onClick={() => setProfileMenuOpen(prev => !prev)}
              className={`flex items-center gap-2 px-2 py-1.5 sm:px-3 sm:py-1.5 rounded-xl transition-all cursor-pointer select-none ${
                profileMenuOpen
                  ? 'bg-white/25 ring-2 ring-amber-400 shadow-inner'
                  : 'hover:bg-white/15 active:bg-white/20'
              }`}
              title="Abrir Perfil e Detalhes da Sessão"
              aria-label="Abrir Perfil e Detalhes da Sessão"
              aria-expanded={profileMenuOpen}
            >
              <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-black flex items-center justify-center text-xs shadow-xs shrink-0 ring-2 ring-white/30">
                <User className="w-4 h-4 text-slate-950" />
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-white leading-tight flex items-center gap-1">
                  <span>{userSession.nome}</span>
                  <ChevronDown className={`w-3 h-3 text-amber-300 transition-transform duration-200 ${profileMenuOpen ? 'rotate-180' : ''}`} />
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-sky-100 font-semibold truncate max-w-[150px]">{userSession.cargo}</span>
                </div>
              </div>
            </button>

            {/* Profile Popover / Dropdown - Visual idêntico à imagem solicitada */}
            {profileMenuOpen && (
              <div 
                className="absolute right-0 mt-2.5 w-[360px] sm:w-[500px] max-w-[calc(100vw-24px)] bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 text-slate-800"
                style={{ filter: 'drop-shadow(0 25px 35px rgba(0, 0, 0, 0.2))' }}
              >
                {/* Cabeçalho do Popover */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#1054A3] truncate">
                      ADMINISTRAÇÃO MUNICIPAL DE CACUACO
                    </span>
                    <span className="text-slate-300 hidden min-[400px]:inline">•</span>
                    <span className="text-[11px] font-medium text-slate-500 hidden min-[400px]:inline">
                      Painel de Gestão Municipal
                    </span>
                  </div>
                  <button
                    onClick={() => setProfileMenuOpen(false)}
                    className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0 ml-2"
                    title="Fechar Perfil"
                    aria-label="Fechar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Conteúdo Principal do Perfil - Fiel à imagem */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-tight">
                      {userSession.nome}
                    </h2>

                    {/* Cargo */}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 text-xs font-semibold">
                        <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{userSession.cargo}</span>
                      </span>
                    </div>

                    {/* Nível de Acesso e Âmbito / Direção */}
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-[#1054A3] text-xs font-bold border border-blue-200">
                        <Shield className="w-3.5 h-3.5 text-[#1054A3] shrink-0" />
                        <span>{getRoleDisplayName(userSession.nivel)}</span>
                      </span>
                      {userSession.ambito && userSession.nivel !== 'admin_geral' && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-900 text-xs font-semibold border border-amber-200">
                          <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>{userSession.ambito}</span>
                        </span>
                      )}
                    </div>
                  </div>


                </div>

                {/* Modo Somente Leitura se Visualizador */}
                {userSession.nivel === 'visualizador' && (
                  <div className="mt-4 bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center gap-2.5 text-amber-900 text-xs">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Modo de visualização e consulta estrita ativo nesta sessão.</span>
                  </div>
                )}

                {/* Rodapé com Email e Ação de Logout */}
                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3 flex-wrap">
                  <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                    <span className="truncate">{userSession.email}</span>
                  </div>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      handleLogout();
                    }}
                    className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                    title="Terminar Sessão Atual"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-600" />
                    <span>Terminar Sessão</span>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* Main Layout Area: Sidebar (7 Menus) + Content */}
      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* DESKTOP SIDEBAR */}
        <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-xs space-y-3">
          
          {/* Card Resumo do Perfil Ativo */}
          <button
            onClick={() => setProfileMenuOpen(true)}
            className="w-full text-left p-3 bg-slate-50 hover:bg-slate-100/90 border border-slate-100 hover:border-blue-200 rounded-xl space-y-2 transition-all cursor-pointer group"
            title="Clique para ver o Perfil e Sessão Ativa"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 bg-blue-50 text-[#1054A3] rounded-lg shrink-0 group-hover:bg-[#1054A3] group-hover:text-white transition-colors">
                  <UserCheck className="w-4 h-4" />
                </div>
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
                  <CacuacoLogo light={true} showText={false} className="h-7 w-7" />
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-white uppercase tracking-wider block truncate">Painel de Gestão</span>
                    <p className="text-[10px] text-blue-100 truncate">Cacuaco</p>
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
                    setProfileMenuOpen(true);
                  }}
                  className="w-full text-left p-3 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-xl transition-all cursor-pointer group"
                  title="Ver Detalhes do Perfil e Sessão"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 bg-blue-50 text-[#1054A3] rounded-lg shrink-0 group-hover:bg-[#1054A3] group-hover:text-white transition-colors">
                        <UserCheck className="w-4 h-4" />
                      </div>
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
        <main className="lg:col-span-9 space-y-6 min-w-0">

          {/* MENU 1: DASHBOARD DINÂMICO & INSTITUCIONAL */}
          {activeMainTab === 'dashboard' && (
            <div className="space-y-6 animate-in fade-in duration-200">

              {/* ========================================================================= */}
              {/* CASO A1: TELA EXECUTIVA DO ADMINISTRADOR GERAL (NÍVEL 1) */}
              {/* ========================================================================= */}
              {userSession.nivel === 'admin_geral' && (
                <div className="space-y-6">
                  {/* Bloco 1: Saudação (2 linhas: nome + estado) */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">
                        Bem-vindo, {userSession.nome}
                      </h2>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        {userSession.cargo} — Estado: Sistema Operacional & Ativo
                      </p>
                    </div>
                  </div>

                  {/* Bloco 2: 4 KPIs → [📩 Mensagens] [📋 Protocolos] [📄 Documentos] [⚠️ Pendentes] */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div 
                      onClick={() => handleNavigate('servicos', 'comunicados_direcao')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">📩 Mensagens</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">{comunicadosCount}</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Comunicações Não Lidas</p>
                    </div>

                    <div 
                      onClick={() => handleNavigate('servicos', 'protocolos_direcao')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">📋 Protocolos</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">
                        {getStoredProtocols().filter(p => p.status === 'Recebido' || p.status === 'Encaminhado').length}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Requerimentos / Processos</p>
                    </div>

                    <div 
                      onClick={() => handleNavigate('servicos', 'comunicados_direcao')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">📄 Documentos</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">
                        {getStoredComunicadosInstitucionais().filter(c => c.documentoPdf).length}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Ofícios & Relatórios</p>
                    </div>

                    <div 
                      onClick={() => handleNavigate('servicos', 'comunicados_direcao')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">⚠️ Pendentes</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-amber-600">
                        {getStoredComunicadosInstitucionais().filter(c => c.status === 'Recebido' || c.status === 'Em Análise').length}
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Despachos Pendentes</p>
                    </div>
                  </div>

                  {/* Bloco 3: Fila de decisões (máx 3 itens, cada um com [→]) */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <CheckSquare className="w-4 h-4 text-[#1054A3]" />
                        Fila de Decisões & Despachos
                      </h3>
                      <span className="text-[10px] text-slate-500 font-bold">Máximo 3 itens prioritários</span>
                    </div>
                    <div className="space-y-2">
                      {getStoredComunicadosInstitucionais()
                        .filter(c => c.status === 'Recebido' || c.status === 'Em Análise')
                        .slice(0, 3)
                        .map(item => (
                          <div 
                            key={item.id} 
                            onClick={() => handleNavigate('servicos', 'comunicados_direcao')}
                            className="flex items-center justify-between p-3 bg-slate-50 hover:bg-blue-50/60 border border-slate-200 rounded-xl cursor-pointer transition-all group"
                          >
                            <div className="min-w-0 pr-3">
                              <p className="text-xs font-bold text-slate-900 truncate">{item.assunto}</p>
                              <p className="text-[10px] text-slate-500 truncate">{item.remetenteNome} • {item.dataEnvio}</p>
                            </div>
                            <button className="px-3 py-1 bg-[#1054A3] text-white font-bold text-[11px] rounded-lg shrink-0 group-hover:bg-blue-700 flex items-center gap-1 cursor-pointer">
                              <span>Ver</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      {getStoredComunicadosInstitucionais().filter(c => c.status === 'Recebido' || c.status === 'Em Análise').length === 0 && (
                        <p className="text-xs text-slate-500 italic py-2 text-center">Sem pendências para decisão no momento.</p>
                      )}
                    </div>
                  </div>

                  {/* Bloco 4: Atalhos [📩 Mensagens] [📋 Protocolos] [📄 Documentos] [👥 Utilizadores] */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button 
                      onClick={() => handleNavigate('servicos', 'comunicados_direcao')}
                      className="p-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1054A3] font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <Mail className="w-4 h-4" />
                      <span>📩 Mensagens</span>
                    </button>
                    <button 
                      onClick={() => handleNavigate('servicos', 'protocolos_direcao')}
                      className="p-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <ClipboardList className="w-4 h-4" />
                      <span>📋 Protocolos</span>
                    </button>
                    <button 
                      onClick={() => handleNavigate('servicos', 'comunicados_direcao')}
                      className="p-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <FileText className="w-4 h-4" />
                      <span>📄 Documentos</span>
                    </button>
                    <button 
                      onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                      className="p-3 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <Users className="w-4 h-4" />
                      <span>👥 Utilizadores</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* CASO A2: TELA OPERACIONAL DO ADMINISTRADOR ADJUNTO (NÍVEL 2) */}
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
                        {userSession.cargo} — Gestão de Contas & Operação Municipal
                      </p>
                    </div>
                  </div>

                  {/* Bloco 2: 4 KPIs → [👥 Utilizadores] [🔔 Contas Pendentes] [📩 Mensagens] [🏛️ Direções] */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div 
                      onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">👥 Utilizadores</span>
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
                        <span className="text-[11px] font-bold text-slate-500 uppercase">🔔 Contas Pendentes</span>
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
                        <span className="text-[11px] font-bold text-slate-500 uppercase">📩 Mensagens</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">{comunicadosCount}</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Comunicações Internas</p>
                    </div>

                    <div 
                      onClick={() => handleNavigate('estrutura', 'direcoes')}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">🏛️ Direções</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1054A3]" />
                      </div>
                      <p className="text-2xl font-black text-slate-900">10</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">Direções Municipais</p>
                    </div>
                  </div>

                  {/* Bloco 3: Contas pendentes de criação (lista com botão [Criar]) */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-[#1054A3]" />
                        Gestão & Criação de Utilizadores
                      </h3>
                      <button 
                        onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                        className="text-xs text-[#1054A3] font-bold hover:underline"
                      >
                        + Criar Nova Conta
                      </button>
                    </div>
                    <div className="space-y-2">
                      {getStoredUsers().filter(u => u.status === 'Pendente').length > 0 ? (
                        getStoredUsers().filter(u => u.status === 'Pendente').slice(0, 3).map(u => (
                          <div key={u.id} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                            <div>
                              <p className="text-xs font-bold text-slate-900">{u.nome}</p>
                              <p className="text-[10px] text-slate-500">{u.email} • {u.cargo}</p>
                            </div>
                            <button 
                              onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                              className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-extrabold rounded-lg cursor-pointer"
                            >
                              Ativar Conta
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                          <p className="text-xs text-slate-600 font-medium">Todas as contas municipais foram devidamente processadas e validadas.</p>
                          <button 
                            onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                            className="px-3 py-1 bg-[#1054A3] text-white text-[11px] font-bold rounded-lg cursor-pointer"
                          >
                            Criar Utilizador
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bloco 4: Comunicações internas (de Direções/Admin/Atendentes) */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                        <Mail className="w-4 h-4 text-[#1054A3]" />
                        Comunicações Internas Recentes
                      </h3>
                      <span className="text-[10px] text-slate-500">Direções / Atendentes / Administração</span>
                    </div>
                    <div className="space-y-2">
                      {getStoredComunicadosInstitucionais()
                        .filter(c => 
                          c.remetenteNome?.toLowerCase().includes('direção') ||
                          c.remetenteNome?.toLowerCase().includes('admin') ||
                          c.remetenteNome?.toLowerCase().includes('atendente') ||
                          c.destinatarioTipo === 'admin_adjunto'
                        )
                        .slice(0, 3)
                        .map(item => (
                          <div 
                            key={item.id} 
                            onClick={() => handleNavigate('servicos', 'comunicados_direcao')}
                            className="flex items-center justify-between p-3 bg-slate-50 hover:bg-blue-50/60 border border-slate-200 rounded-xl cursor-pointer transition-all"
                          >
                            <div className="min-w-0 pr-3">
                              <p className="text-xs font-bold text-slate-900 truncate">{item.assunto}</p>
                              <p className="text-[10px] text-slate-500 truncate">{item.remetenteNome} • {item.dataEnvio}</p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Bloco 5: [👥 Utilizadores] [🏛️ Direções] [📋 Protocolos] [📊 Auditoria] */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button 
                      onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                      className="p-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1054A3] font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <Users className="w-4 h-4" />
                      <span>👥 Utilizadores</span>
                    </button>
                    <button 
                      onClick={() => handleNavigate('estrutura', 'direcoes')}
                      className="p-3 bg-[#1054A3] hover:bg-blue-700 border border-[#1054A3] text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <Building2 className="w-4 h-4" />
                      <span>🏛️ Direções</span>
                    </button>
                    <button 
                      onClick={() => handleNavigate('servicos', 'protocolos_direcao')}
                      className="p-3 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <ClipboardList className="w-4 h-4" />
                      <span>📋 Protocolos</span>
                    </button>
                    <button 
                      onClick={() => handleNavigate('utilizadores', 'utilizadores_contas')}
                      className="p-3 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <Activity className="w-4 h-4" />
                      <span>📊 Auditoria</span>
                    </button>
                  </div>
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
                      const dir = (userSession.direcaoId || userSession.areaSetorial || '').toLowerCase();
                      const instIds = (userSession.instituicoesIds || []).join(' ').toLowerCase();
                      const instDes = (userSession.instituicaoDesignada || '').toLowerCase();
                      const isEduca = dir.includes('educa') || dir === 'dme' || dir === 'dmed' || instIds.includes('escola') || instIds.includes('itttic') || instDes.includes('escola');
                      const isSaude = dir.includes('saud') || dir === 'dms' || instIds.includes('hosp') || instIds.includes('centro') || instIds.includes('posto') || instDes.includes('hosp');
                      const isPromocao = dir.includes('promoc') || dir.includes('comerc') || dir === 'dmpdei' || instIds.includes('mercado') || instIds.includes('feira');
                      const isTransportes = dir.includes('transp') || dir === 'dmttm' || instIds.includes('terminal') || instIds.includes('paragem');
                      const isFiscalizacao = dir.includes('fiscal') || dir === 'dmf' || instIds.includes('fiscal');
                      const isAgri = dir.includes('agri') || dir.includes('pesca') || dir === 'dmapp' || instIds.includes('coop');
                      const isSocial = dir.includes('social') || dir.includes('cultur') || dir === 'dmasctjd';

                      if (isEduca) {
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

                      if (isPromocao) {
                        return (
                          <div className="space-y-4">
                            <AdminInstituicoes 
                              onShowFeedback={showFeedback}
                              userRole={userSession.nivel}
                              userEmail={userSession.email}
                              userDirecaoId="promocao"
                              userAreaSetorial="Comércio, Mercados e Promoção Económica"
                              userInstituicoesIds={userSession.instituicoesIds}
                              userInstituicaoDesignada={userSession.instituicaoDesignada}
                            />
                          </div>
                        );
                      }

                      if (isTransportes) {
                        return (
                          <div className="space-y-4">
                            <AdminInstituicoes 
                              onShowFeedback={showFeedback}
                              userRole={userSession.nivel}
                              userEmail={userSession.email}
                              userDirecaoId="transportes"
                              userAreaSetorial="Transportes, Tráfego e Mobilidade Urbana"
                              userInstituicoesIds={userSession.instituicoesIds}
                              userInstituicaoDesignada={userSession.instituicaoDesignada}
                            />
                          </div>
                        );
                      }

                      if (isFiscalizacao) {
                        return (
                          <div className="space-y-4">
                            <AdminInstituicoes 
                              onShowFeedback={showFeedback}
                              userRole={userSession.nivel}
                              userEmail={userSession.email}
                              userDirecaoId="fiscalizacao"
                              userAreaSetorial="Fiscalização Municipal e Posturas"
                              userInstituicoesIds={userSession.instituicoesIds}
                              userInstituicaoDesignada={userSession.instituicaoDesignada}
                            />
                          </div>
                        );
                      }

                      if (isAgri) {
                        return (
                          <div className="space-y-4">
                            <AdminInstituicoes 
                              onShowFeedback={showFeedback}
                              userRole={userSession.nivel}
                              userEmail={userSession.email}
                              userDirecaoId="agricultura"
                              userAreaSetorial="Agricultura, Pecuária e Pescas"
                              userInstituicoesIds={userSession.instituicoesIds}
                              userInstituicaoDesignada={userSession.instituicaoDesignada}
                            />
                          </div>
                        );
                      }

                      if (isSocial) {
                        return (
                          <div className="space-y-4">
                            <AdminInstituicoes 
                              onShowFeedback={showFeedback}
                              userRole={userSession.nivel}
                              userEmail={userSession.email}
                              userDirecaoId="social"
                              userAreaSetorial="Ação Social, Cultura, Turismo, Juventude e Desportos"
                              userInstituicoesIds={userSession.instituicoesIds}
                              userInstituicaoDesignada={userSession.instituicaoDesignada}
                            />
                          </div>
                        );
                      }

                      // Padrão (Saúde ou Unidade Genérica):
                      return (
                        <div className="space-y-4">
                          <AdminInstituicoes 
                            onShowFeedback={showFeedback}
                            userRole={userSession.nivel}
                            userEmail={userSession.email}
                            userDirecaoId={userSession.direcaoId || 'saude'}
                            userAreaSetorial={userSession.areaSetorial || 'Saúde'}
                            userInstituicoesIds={userSession.instituicoesIds}
                            userInstituicaoDesignada={userSession.instituicaoDesignada}
                          />
                        </div>
                      );
                    })()
                  ) : (userSession.nivel === 'gestor_direcao' || (userSession.ambitoTipo === 'direcao' && userSession.nivel === 'gestor_institucional')) ? (
                    /* CASO 2: GESTOR DE DIREÇÃO (TODAS AS DIREÇÕES) */
                    <div className="space-y-6">
                      {/* Barra de Abas do Gestor de Direção */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-2 sm:p-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-1.5 sm:gap-2">
                          <button
                            type="button"
                            onClick={() => setGestorDirecaoTab('supervisao')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                              gestorDirecaoTab === 'supervisao'
                                ? 'bg-[#1054A3] text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <Building2 className="w-4 h-4" />
                            <span>Supervisão da Rede & Informações Concedidas</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setGestorDirecaoTab('instituicoes')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                              gestorDirecaoTab === 'instituicoes'
                                ? 'bg-[#1054A3] text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <Landmark className="w-4 h-4 text-emerald-600" />
                            <span>Cadastramento & Gestão de Instituições</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setGestorDirecaoTab('comunicados')}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                              gestorDirecaoTab === 'comunicados' || gestorDirecaoTab === 'protocolos'
                                ? 'bg-[#1054A3] text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <FileText className="w-4 h-4 text-amber-300" />
                            <span>Documentos & Protocolos</span>
                            {(() => {
                              const userDirComms = getStoredComunicadosInstitucionais().filter(c =>
                                !userSession.direcaoId || userSession.direcaoId === 'todas' || c.direcaoDestinoId === userSession.direcaoId
                              ).length;
                              const pendingProtocols = getStoredProtocols().filter(p => 
                                p.status === 'Encaminhado' && matchesProtocolToDirecao(p, userSession.direcaoId || '', userSession.areaSetorial || '')
                              ).length;
                              const total = userDirComms + pendingProtocols;
                              if (total > 0) {
                                return (
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                                    (gestorDirecaoTab === 'comunicados' || gestorDirecaoTab === 'protocolos') ? 'bg-white text-[#1054A3]' : 'bg-emerald-100 text-emerald-800'
                                  }`}>
                                    {total}
                                  </span>
                                );
                              }
                              return null;
                            })()}
                          </button>
                        </div>

                        <div className="text-right hidden md:block pr-2">
                          <span className="text-[10px] font-extrabold uppercase text-slate-400 block tracking-wider">
                            Gestão Setorial
                          </span>
                          <span className="text-xs font-bold text-slate-700">
                            {userSession.cargo || 'Direção Municipal'}
                          </span>
                        </div>
                      </div>

                      {gestorDirecaoTab === 'instituicoes' ? (
                        <AdminInstituicoes 
                          onShowFeedback={showFeedback}
                          userRole={userSession.nivel}
                          userEmail={userSession.email}
                          userDirecaoId={userSession.direcaoId}
                          userAreaSetorial={userSession.areaSetorial}
                        />
                      ) : (gestorDirecaoTab === 'comunicados' || gestorDirecaoTab === 'protocolos') ? (
                        <AdminComunicacoesSMS 
                          direcaoFiltroId={userSession.direcaoId}
                          direcaoNome={userSession.direcaoNome}
                          onShowFeedback={showFeedback}
                          userRole={userSession.nivel}
                          userEmail={userSession.email}
                          userNome={userSession.nome}
                          userCargo={userSession.cargo}
                        />
                      ) : (
                        (() => {
                          const dirId = userSession.direcaoId || 'educacao';
                          const dirMeta = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === dirId);
                          const dirNome = dirMeta ? dirMeta.nome : (userSession.areaSetorial || 'Direção Municipal');

                      // 1. EDUCAÇÃO
                      if (dirId === 'educacao' || dirId === 'dme') {
                        return (
                          <div className="space-y-6 animate-in fade-in duration-200">
                            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1054A3] border border-blue-200">
                                      DIREÇÃO MUNICIPAL DA EDUCAÇÃO
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3 text-amber-600" />
                                      <span>Supervisão & Informações Concedidas</span>
                                    </span>
                                  </div>
                                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                    Visão Geral da Rede Escolar Municipal
                                  </h2>
                                  <p className="text-xs text-slate-500 max-w-3xl truncate">
                                    Supervisão consolidada da rede escolar e instituições de ensino da Educação.
                                  </p>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Regime de Acesso
                                  </span>
                                  <p className="font-extrabold text-slate-900 text-sm">
                                    Consulta & Supervisão
                                  </p>
                                  <p className="text-[11px] text-emerald-700 font-semibold">
                                    Informações Concedidas
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Escolas da Rede</span>
                                    <Building2 className="w-4 h-4 text-[#1054A3]" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">24</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Unidades sob supervisão</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Alunos Matriculados</span>
                                    <Users className="w-4 h-4 text-[#1054A3]" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">18.450</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Capacidade global ativa</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Corpo Docente</span>
                                    <GraduationCap className="w-4 h-4 text-[#1054A3]" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">720</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Professores e técnicos</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Processos em Análise</span>
                                    <Clock className="w-4 h-4 text-[#1054A3]" />
                                  </div>
                                  <p className="text-2xl font-black text-amber-700 tracking-tight">2</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Pareceres pendentes</p>
                                </div>
                              </div>
                            </div>

                            <AdminEscolas 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel}
                              userInstituicoesIds={userSession.instituicoesIds}
                              userInstituicaoDesignada={userSession.instituicaoDesignada}
                            />
                          </div>
                        );
                      }

                      // 2. SAÚDE
                      if (dirId === 'saude' || dirId === 'dms') {
                        return (
                          <div className="space-y-6 animate-in fade-in duration-200">
                            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      DIREÇÃO MUNICIPAL DA SAÚDE
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3 text-amber-600" />
                                      <span>Supervisão & Informações Concedidas</span>
                                    </span>
                                  </div>
                                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                    Visão Geral da Rede Sanitária Municipal
                                  </h2>
                                  <p className="text-xs text-slate-500 max-w-3xl truncate">
                                    Supervisão consolidada das unidades sanitárias e serviços da Saúde.
                                  </p>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Regime de Acesso
                                  </span>
                                  <p className="font-extrabold text-slate-900 text-sm">
                                    Consulta & Supervisão
                                  </p>
                                  <p className="text-[11px] text-emerald-700 font-semibold">
                                    Informações Concedidas
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Unidades Sanitárias</span>
                                    <Building2 className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">28</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Hospitais, centros e postos</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Atendimentos Mensais</span>
                                    <Users className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">42.600</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Consultas e urgências</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Corpo Clínico</span>
                                    <HeartPulse className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">485</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Médicos e enfermeiros</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Vistorias & Processos</span>
                                    <Clock className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-2xl font-black text-amber-700 tracking-tight">3</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Processos em monitorização</p>
                                </div>
                              </div>
                            </div>

                            <HealthExplorer 
                              userRole={userSession.nivel} 
                              isReadOnly={false} 
                              userInstituicoesIds={userSession.instituicoesIds} 
                              userInstituicaoDesignada={userSession.instituicaoDesignada} 
                              onShowFeedback={showFeedback} 
                            />
                          </div>
                        );
                      }

                      // 3. TRANSPORTES
                      if (dirId === 'transportes' || dirId === 'dmttmu') {
                        return (
                          <div className="space-y-6 animate-in fade-in duration-200">
                            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                      DIREÇÃO MUNICIPAL DOS TRANSPORTES, TRÁFEGO E MOBILIDADE
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3 text-amber-600" />
                                      <span>Supervisão & Informações Concedidas</span>
                                    </span>
                                  </div>
                                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                    Visão Geral dos Operadores e Mobilidade Urbana
                                  </h2>
                                  <p className="text-xs text-slate-500 max-w-3xl truncate">
                                    Supervisão de operadores de transporte, rotas urbanas e mobilidade.
                                  </p>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Regime de Acesso
                                  </span>
                                  <p className="font-extrabold text-slate-900 text-sm">
                                    Consulta & Supervisão
                                  </p>
                                  <p className="text-[11px] text-emerald-700 font-semibold">
                                    Informações Concedidas
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Operadores Registados</span>
                                    <Truck className="w-4 h-4 text-amber-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">12</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Cooperativas e frotas</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Rotas & Linhas</span>
                                    <Layers className="w-4 h-4 text-amber-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">18</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Trajetos municipais ativos</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Vistorias & Licenças</span>
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">38</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Licenciamentos emitidos</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Processos em Análise</span>
                                    <Clock className="w-4 h-4 text-amber-700" />
                                  </div>
                                  <p className="text-2xl font-black text-amber-700 tracking-tight">2</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Pareceres pendentes</p>
                                </div>
                              </div>
                            </div>

                            <AdminTransportesModule 
                              onShowFeedback={showFeedback} 
                              userRole={userSession.nivel} 
                              isReadOnly={false}
                              userInstituicoesIds={userSession.instituicoesIds} 
                              userInstituicaoDesignada={userSession.instituicaoDesignada} 
                            />
                          </div>
                        );
                      }

                      // 4. PROMOÇÃO ECONÓMICA
                      if (dirId === 'promocao' || dirId === 'economia' || dirId === 'dmpdei') {
                        return (
                          <div className="space-y-6 animate-in fade-in duration-200">
                            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      DIREÇÃO MUNICIPAL DE PROMOÇÃO DO DESENVOLVIMENTO ECONÓMICO
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3 text-amber-600" />
                                      <span>Supervisão & Informações Concedidas</span>
                                    </span>
                                  </div>
                                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                    Visão Geral dos Mercados e Atividades Económicas
                                  </h2>
                                  <p className="text-xs text-slate-500 max-w-3xl">
                                    Supervisão consolidada de feiras, mercados municipais, armazéns e estabelecimentos comerciais sob alçada da Direção de Promoção Económica. O Gestor de Direção consulta exclusivamente as informações concedidas.
                                  </p>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Regime de Acesso
                                  </span>
                                  <p className="font-extrabold text-slate-900 text-sm">
                                    Consulta & Supervisão
                                  </p>
                                  <p className="text-[11px] text-emerald-700 font-semibold">
                                    Informações Concedidas
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mercados & Feiras</span>
                                    <Store className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">8</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Instalações municipais</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Comerciantes Cadastrados</span>
                                    <Users className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">1.240</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Operadores e bancas</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Vistorias Comerciais</span>
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">24</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Inspecionados no mês</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Processos de Alvará</span>
                                    <Clock className="w-4 h-4 text-amber-700" />
                                  </div>
                                  <p className="text-2xl font-black text-amber-700 tracking-tight">4</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Em tramitação regular</p>
                                </div>
                              </div>
                            </div>

                            <AdminPromocaoEconomica 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel}
                              userInstituicoesIds={userSession.instituicoesIds} 
                              userInstituicaoDesignada={userSession.instituicaoDesignada} 
                            />
                          </div>
                        );
                      }

                      // 5. FISCALIZAÇÃO
                      if (dirId === 'fiscalizacao' || dirId === 'dmfsc') {
                        return (
                          <div className="space-y-6 animate-in fade-in duration-200">
                            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                      DIREÇÃO MUNICIPAL DA FISCALIZAÇÃO E SEGURANÇA COMUNITÁRIA
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3 text-amber-600" />
                                      <span>Supervisão & Informações Concedidas</span>
                                    </span>
                                  </div>
                                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                    Visão Geral das Operações de Fiscalização e Posturas Municipais
                                  </h2>
                                  <p className="text-xs text-slate-500 max-w-3xl">
                                    Supervisão consolidada dos autos de fiscalização, inspeções de obras e posturas, notificações e equipas de fiscais em serviço no município. O Gestor de Direção consulta todas as informações concedidas.
                                  </p>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Regime de Acesso
                                  </span>
                                  <p className="font-extrabold text-slate-900 text-sm">
                                    Consulta & Supervisão
                                  </p>
                                  <p className="text-[11px] text-emerald-700 font-semibold">
                                    Informações Concedidas
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Autos de Fiscalização</span>
                                    <ShieldAlert className="w-4 h-4 text-amber-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">42</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Notificações do mês</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Inspeções Realizadas</span>
                                    <Search className="w-4 h-4 text-blue-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">128</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Comércio e posturas</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Fiscais no Terreno</span>
                                    <Users className="w-4 h-4 text-blue-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">36</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Efetivo operacional</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Vistorias Pendentes</span>
                                    <Clock className="w-4 h-4 text-amber-700" />
                                  </div>
                                  <p className="text-2xl font-black text-amber-700 tracking-tight">6</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Processos a aguardar</p>
                                </div>
                              </div>
                            </div>

                            <AdminFiscalizacaoSection 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel} 
                            />
                          </div>
                        );
                      }

                      // 6. AGRICULTURA
                      if (dirId === 'agricultura' || dirId === 'dmapp') {
                        return (
                          <div className="space-y-6 animate-in fade-in duration-200">
                            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                                      DIREÇÃO MUNICIPAL DA AGRICULTURA, PECUÁRIA E PESCAS
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3 text-amber-600" />
                                      <span>Supervisão & Informações Concedidas</span>
                                    </span>
                                  </div>
                                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                    Visão Geral da Produção Agropecuária e Pesqueira
                                  </h2>
                                  <p className="text-xs text-slate-500 max-w-3xl">
                                    Supervisão consolidada das cooperativas de camponeses, comunidades piscatórias, feiras agrícolas e projetos de fomento no município. O Gestor de Direção consulta todas as informações concedidas em modo exclusivo de supervisão.
                                  </p>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Regime de Acesso
                                  </span>
                                  <p className="font-extrabold text-slate-900 text-sm">
                                    Consulta & Supervisão
                                  </p>
                                  <p className="text-[11px] text-emerald-700 font-semibold">
                                    Informações Concedidas
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Cooperativas & Associações</span>
                                    <Building2 className="w-4 h-4 text-emerald-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">34</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Cadastradas no município</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Produtores Rurais</span>
                                    <Users className="w-4 h-4 text-emerald-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">1.420</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Agricultores e pescadores</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Feiras da Produção</span>
                                    <Store className="w-4 h-4 text-emerald-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">12</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Edições realizadas</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Projetos de Fomento</span>
                                    <Clock className="w-4 h-4 text-amber-700" />
                                  </div>
                                  <p className="text-2xl font-black text-amber-700 tracking-tight">5</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Apoios técnicos em curso</p>
                                </div>
                              </div>
                            </div>

                            <AdminAgriculturaSection 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel} 
                            />
                          </div>
                        );
                      }

                      // 7. AÇÃO SOCIAL, CULTURA E DESPORTOS
                      if (dirId === 'social' || dirId === 'dmascjd') {
                        return (
                          <div className="space-y-6 animate-in fade-in duration-200">
                            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                                      DIREÇÃO MUNICIPAL DA AÇÃO SOCIAL, CULTURA, JUVENTUDE E DESPORTOS
                                    </span>
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                                      <ShieldCheck className="w-3 h-3 text-amber-600" />
                                      <span>Supervisão & Informações Concedidas</span>
                                    </span>
                                  </div>
                                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                    Visão Geral dos Programas Sociais, Culturais e Desportivos
                                  </h2>
                                  <p className="text-xs text-slate-500 max-w-3xl">
                                    Supervisão consolidada dos centros comunitários, inquéritos socioeconómicos, famílias assistidas e eventos desportivos e culturais no município de Cacuaco. O Gestor de Direção consulta todas as informações concedidas.
                                  </p>
                                </div>

                                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    Regime de Acesso
                                  </span>
                                  <p className="font-extrabold text-slate-900 text-sm">
                                    Consulta & Supervisão
                                  </p>
                                  <p className="text-[11px] text-emerald-700 font-semibold">
                                    Informações Concedidas
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Famílias Acompanhadas</span>
                                    <Users className="w-4 h-4 text-indigo-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">890</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Programas sociais ativos</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Centros & Espaços</span>
                                    <Building2 className="w-4 h-4 text-indigo-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">8</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Espaços culturais/desportivos</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Eventos Realizados</span>
                                    <Calendar className="w-4 h-4 text-indigo-700" />
                                  </div>
                                  <p className="text-2xl font-black text-slate-900 tracking-tight">18</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Cultura, juventude e desporto</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Apoios Solicitados</span>
                                    <Clock className="w-4 h-4 text-amber-700" />
                                  </div>
                                  <p className="text-2xl font-black text-amber-700 tracking-tight">7</p>
                                  <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Processos em análise</p>
                                </div>
                              </div>
                            </div>

                            <AdminAcaoSocialSection 
                              onShowFeedback={showFeedback} 
                              isReadOnly={false} 
                              userRole={userSession.nivel} 
                            />
                          </div>
                        );
                      }

                      // 8. DEMAIS DIREÇÕES (Ambiente, Infraestruturas, Energia e Águas, Comunicação, etc.)
                      return (
                        <div className="space-y-6 animate-in fade-in duration-200">
                          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1054A3] border border-blue-200">
                                    DIREÇÃO MUNICIPAL — {dirNome.toUpperCase()}
                                  </span>
                                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3 text-amber-600" />
                                    <span>Supervisão & Informações Concedidas</span>
                                  </span>
                                </div>
                                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                                  Visão Geral dos Serviços e Estrutura — {dirNome}
                                </h2>
                                <p className="text-xs text-slate-500 max-w-3xl">
                                  Supervisão consolidada de todas as instituições, infraestruturas, serviços e relatórios sob alçada da Direção da {dirNome}. O Gestor de Direção consulta exclusivamente as informações concedidas em regime de supervisão.
                                </p>
                              </div>

                              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                  Regime de Acesso
                                </span>
                                <p className="font-extrabold text-slate-900 text-sm">
                                  Consulta & Supervisão
                                </p>
                                <p className="text-[11px] text-emerald-700 font-semibold">
                                  Informações Concedidas
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
                              <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Unidades & Serviços</span>
                                  <Building2 className="w-4 h-4 text-[#1054A3]" />
                                </div>
                                <p className="text-2xl font-black text-slate-900 tracking-tight">14</p>
                                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Rede sob alçada setorial</p>
                              </div>
                              <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Notícias & Avisos</span>
                                  <Newspaper className="w-4 h-4 text-[#1054A3]" />
                                </div>
                                <p className="text-2xl font-black text-slate-900 tracking-tight">6</p>
                                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Publicações oficiais</p>
                              </div>
                              <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Serviços Oficiais</span>
                                  <FileText className="w-4 h-4 text-[#1054A3]" />
                                </div>
                                <p className="text-2xl font-black text-slate-900 tracking-tight">8</p>
                                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Guias e procedimentos</p>
                              </div>
                              <div className="bg-slate-50 border border-slate-200/70 rounded-xl p-4">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pendências do Setor</span>
                                  <Clock className="w-4 h-4 text-[#1054A3]" />
                                </div>
                                <p className="text-2xl font-black text-amber-700 tracking-tight">2</p>
                                <p className="text-[11px] text-slate-500 mt-0.5 font-medium">Processos em análise</p>
                              </div>
                            </div>
                          </div>

                          <AdminDirecoes 
                            onShowFeedback={showFeedback} 
                            isReadOnly={false} 
                            userRole={userSession.nivel} 
                            userDirecaoScope={userSession.direcaoId} 
                          />
                        </div>
                      );
                    })()
                  )}
                  </div>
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

                      {/* Atividade e Pendências do Âmbito para outros papéis */}
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                          {/* Minha Atividade */}
                          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="border-b border-slate-100 pb-3">
                              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                                Minha Atividade
                              </h2>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Registos e ações recentes associadas à sua conta.
                              </p>
                            </div>

                            {getMinhaAtividade().length === 0 ? (
                              <div className="py-8 text-center text-xs text-slate-500">
                                <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                                <p className="font-semibold text-slate-700">Sem registos recentes</p>
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                {getMinhaAtividade().map((act) => (
                                  <div
                                    key={act.id}
                                    className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-lg flex items-start justify-between gap-3 text-xs"
                                  >
                                    <div className="min-w-0 space-y-1">
                                      <p className="font-semibold text-slate-900 leading-snug">
                                        {act.descricao}
                                      </p>
                                      {act.detalhe && (
                                        <p className="text-[11px] text-slate-500 leading-snug">
                                          {act.detalhe}
                                        </p>
                                      )}
                                    </div>
                                    <span className="text-[10px] font-bold text-[#1054A3] bg-blue-50 px-2 py-0.5 rounded shrink-0 whitespace-nowrap border border-blue-100">
                                      {act.momento}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Pendências da Responsabilidade */}
                          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-4">
                            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                              <div>
                                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                                  Pendências da sua Responsabilidade
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  Processos e itens sob sua alçada no âmbito atribuído.
                                </p>
                              </div>
                              <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md shrink-0">
                                {getProcessosPendentes().length} pendência{getProcessosPendentes().length !== 1 ? 's' : ''}
                              </span>
                            </div>

                            {getProcessosPendentes().length === 0 ? (
                              <div className="py-8 text-center text-xs text-slate-500">
                                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                                <p className="font-semibold text-slate-700">Sem pendências no momento</p>
                                <p className="text-[11px] text-slate-400 mt-0.5">Todos os processos sob a sua responsabilidade estão em dia.</p>
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                {getProcessosPendentes().map((proc) => (
                                  <div
                                    key={proc.id}
                                    onClick={() => {
                                      if (proc.targetTab && userSession.nivel !== 'visualizador') {
                                        handleNavigate(proc.targetTab, proc.targetSubTab);
                                      }
                                    }}
                                    className={`p-3 bg-slate-50/80 border border-slate-200/80 rounded-lg flex items-start justify-between gap-3 group ${
                                      proc.targetTab && userSession.nivel !== 'visualizador' 
                                        ? 'hover:bg-white hover:border-[#1054A3] transition-all cursor-pointer' 
                                        : ''
                                    }`}
                                  >
                                    <div className="min-w-0 space-y-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-[10px] font-bold text-[#1054A3] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                                          {proc.codigo}
                                        </span>
                                        <span className="text-[10px] text-slate-500 font-medium">
                                          • {proc.modulo}
                                        </span>
                                      </div>
                                      <h3 className="text-xs font-semibold text-slate-900 group-hover:text-[#1054A3] leading-snug">
                                        {proc.titulo}
                                      </h3>
                                      <p className="text-[10px] text-slate-400">
                                        {proc.data}
                                      </p>
                                    </div>
                                    {proc.targetTab && userSession.nivel !== 'visualizador' && (
                                      <div className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-[#1054A3] group-hover:translate-x-0.5 transition-transform mt-1">
                                        <span>Tratar</span>
                                        <ChevronRight className="w-3.5 h-3.5" />
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Acessos Rápidos do Papel */}
                        {getAcessosRapidos().length > 0 && userSession.nivel !== 'visualizador' && (
                          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-3">
                            <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                              Acessos Rápidos da Função
                            </h2>
                            <div className="flex flex-wrap gap-2.5">
                              {getAcessosRapidos().map((item, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => handleNavigate(item.tab, item.subTab)}
                                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                    item.primary
                                      ? 'bg-[#1054A3] text-white hover:bg-[#0D4485] shadow-xs'
                                      : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                  }`}
                                >
                                  {item.icon}
                                  <span>{item.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                </div>
              )}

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
              {(userSession.nivel === 'atendimento_municipe' || userSession.nivel === 'atendente') ? (
                <AdminAtendenteBalcao
                  userRole={userSession.nivel}
                  userEmail={userSession.email}
                  userNome={userSession.nome}
                  userCargo={userSession.cargo}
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

                  {hasPermission('transportes') && (
                    <button
                      onClick={() => setEstruturaSubTab('transportes')}
                      className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                        estruturaSubTab === 'transportes'
                          ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <Truck className={`w-3.5 h-3.5 ${estruturaSubTab === 'transportes' ? 'text-white' : 'text-slate-500'}`} />
                      <span>Transportes & Tráfego</span>
                    </button>
                  )}

                  {hasPermission('promocao') && (
                    <button
                      onClick={() => setEstruturaSubTab('promocao')}
                      className={`px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                        estruturaSubTab === 'promocao'
                          ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      <Store className={`w-3.5 h-3.5 ${estruturaSubTab === 'promocao' ? 'text-white' : 'text-slate-500'}`} />
                      <span>Promoção Económica</span>
                    </button>
                  )}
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
                <AdminTransportesModule 
                  onShowFeedback={showFeedback} 
                  userRole={userSession.nivel}
                  userInstituicoesIds={userSession.instituicoesIds}
                  userInstituicaoDesignada={userSession.instituicaoDesignada}
                />
              )}

              {estruturaSubTab === 'promocao' && (
                <AdminPromocaoEconomica 
                  onShowFeedback={showFeedback} 
                  isReadOnly={userSession.nivel === 'visualizador'} 
                  userRole={userSession.nivel}
                  userInstituicoesIds={userSession.instituicoesIds}
                  userInstituicaoDesignada={userSession.instituicaoDesignada}
                />
              )}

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

          {/* MENU 6: CONFIGURAÇÕES GLOBAIS - EXCLUSIVO GESTOR DE CONTEÚDO (N7) */}
          {activeMainTab === 'configuracoes' && userSession.nivel === 'gestor_conteudo' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <AdminConfiguracoes onShowFeedback={showFeedback} userRole={userSession.nivel} />
            </div>
          )}

        </main>

      </div>

    </div>
  );
};
