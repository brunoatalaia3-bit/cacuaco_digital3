import { NivelAcesso, AmbitoTipo, PermissaoAcao, UserAccountItem } from '../types';
import { getStoredDirecaoEntidades } from '../data/direcoesEntidadesData';

export type { NivelAcesso, AmbitoTipo, PermissaoAcao, UserAccountItem };

export interface DirecaoOption {
  id: string;
  nome: string;
  descricao: string;
  iconName?: string;
}

export const normalizeDirecaoId = (dirId?: string): string => {
  const raw = (dirId || '').toLowerCase().trim();
  if (!raw) return '';
  if (raw === 'dme' || raw === 'dmed' || raw === 'educacao' || raw === 'educação' || raw.includes('educa')) return 'educacao';
  if (raw === 'dms' || raw === 'saude' || raw === 'saúde' || raw.includes('saúd') || raw.includes('saud')) return 'saude';
  if (raw === 'dmttm' || raw === 'dmttmu' || raw === 'transportes' || raw.includes('transp') || raw.includes('tráfeg') || raw.includes('trafeg') || raw.includes('mobilid')) return 'transportes';
  if (raw === 'dmpdei' || raw === 'promocao' || raw === 'economia' || raw === 'comercio' || raw.includes('promo') || raw.includes('económ') || raw.includes('econom') || raw.includes('comérc') || raw.includes('comerc')) return 'promocao';
  if (raw === 'dmf' || raw === 'dmfsc' || raw === 'fiscalizacao' || raw.includes('fiscal')) return 'fiscalizacao';
  if (raw === 'dmapp' || raw === 'agricultura' || raw.includes('agri') || raw.includes('pesca') || raw.includes('pecuár') || raw.includes('pecuar')) return 'agricultura';
  if (raw === 'cultura' || (raw.includes('cultur') && !raw.includes('ação social') && !raw.includes('acao social'))) return 'cultura';
  if (raw === 'dmasctjd' || raw === 'dmascjd' || raw === 'social' || raw === 'accao_social' || raw === 'acao_social' || raw.includes('social')) return 'social';
  if (raw === 'dmagrs' || raw === 'ambiente' || raw.includes('ambient') || raw.includes('saneam')) return 'ambiente';
  if (raw === 'dmea' || raw === 'energia' || raw.includes('energ') || raw.includes('água') || raw.includes('agua')) return 'energia';
  if (raw === 'obras' || raw === 'infraestruturas' || raw === 'dmiuh' || raw === 'dmitahseu' || raw.includes('obra') || raw.includes('infraest') || raw.includes('urban')) return 'infraestruturas';
  if (raw === 'gcs' || raw === 'comunicacao' || raw.includes('comunic') || raw.includes('imprensa')) return 'comunicacao';
  return raw;
};

export const isMatchingDirecaoId = (a?: string, b?: string): boolean => {
  if (!a || !b) return false;
  const rawA = a.toLowerCase().trim();
  const rawB = b.toLowerCase().trim();
  if (rawA === rawB) return true;
  const normA = normalizeDirecaoId(rawA);
  const normB = normalizeDirecaoId(rawB);
  if (normA && normB && normA === normB) return true;
  if ((rawA === 'dmasctjd' && (normB === 'social' || normB === 'cultura')) ||
      (rawB === 'dmasctjd' && (normA === 'social' || normA === 'cultura'))) {
    return true;
  }
  return false;
};

export const resolveDirecaoConfigKey = (dirId?: string): string => {
  const norm = normalizeDirecaoId(dirId);
  if (norm === 'obras') return 'infraestruturas';
  return norm;
};

export const LISTA_DIRECOES_MUNICIPAIS: DirecaoOption[] = [
  { id: 'educacao', nome: 'Educação', descricao: 'Ensino primário, secundário, técnico e rede escolar' },
  { id: 'saude', nome: 'Saúde', descricao: 'Hospitais, centros de saúde e vigilância sanitária' },
  { id: 'transportes', nome: 'Transportes, Tráfego e Mobilidade', descricao: 'Trânsito, transportes públicos e táxis' },
  { id: 'promocao', nome: 'Promoção Económica e Desenvolvimento', descricao: 'Comércio, mercados e feiras municipais' },
  { id: 'fiscalizacao', nome: 'Fiscalização e Segurança Comunitária', descricao: 'Posturas municipais, fiscalização comercial e de obras' },
  { id: 'agricultura', nome: 'Agricultura, Pecuária e Pescas', descricao: 'Fomento agrícola, pecuário e extensão rural' },
  { id: 'social', nome: 'Ação Social e Solidariedade', descricao: 'Orfanatos, lares, apoio comunitário e assistência social' },
  { id: 'cultura', nome: 'Cultura, Turismo, Juventude e Desportos', descricao: 'Clubes desportivos, centros culturais, turismo e juventude' },
  { id: 'ambiente', nome: 'Ambiente, Gestão de Resíduos e Saneamento', descricao: 'Limpeza urbana e saneamento básico' },
  { id: 'obras', nome: 'Infraestruturas, Urbanismo e Habitação', descricao: 'Obras públicas, loteamentos e ordenamento' },
  { id: 'energia', nome: 'Energia e Águas', descricao: 'Articulação de redes de energia e abastecimento de água' },
  { id: 'comunicacao', nome: 'Comunicação Social e Imprensa', descricao: 'Portal municipal, notícias e relações públicas' }
];

export const LISTA_PERMISSOES_BASICAS: { id: PermissaoAcao; nome: string; descricao: string }[] = [
  { id: 'visualizar', nome: 'Visualizar', descricao: 'Consultar dados, relatórios e informações autorizadas' },
  { id: 'criar', nome: 'Criar', descricao: 'Inserir novos registos, fichas ou notícias' },
  { id: 'editar', nome: 'Editar', descricao: 'Atualizar e modificar informações existentes' },
  { id: 'eliminar', nome: 'Eliminar', descricao: 'Remover registos e conteúdos' },
  { id: 'aprovar', nome: 'Aprovar', descricao: 'Validar submissões de operadores e publicar no portal' },
  { id: 'administrar', nome: 'Administrar', descricao: 'Gerir utilizadores, permissões e parâmetros do sistema' }
];

export const getNivelNumero = (nivel: NivelAcesso | string): number => {
  switch (nivel) {
    case 'admin_geral': return 1;
    case 'secretaria_geral':
    case 'atendimento_municipe':
    case 'atendente': return 2;
    case 'admin_plataforma':
    case 'gestor_conteudo': return 3;
    case 'gestor_institucional':
    case 'gestor_direcao': return 4;
    case 'coordenador_instituicao': return 5;
    default: return 4;
  }
};

export interface NivelInfo {
  nivel: NivelAcesso;
  numero: number;
  nome: string;
  alcunha: string;
  badge: string;
  funcao: string;
  pode: string[];
  naoPode: string[];
  restricao: string;
}

export const getTituloDiretorMunicipal = (direcaoId?: string): string => {
  const dir = (direcaoId || '').toLowerCase().trim();
  switch (dir) {
    case 'educacao':
    case 'dme':
    case 'dmed':
      return 'Diretor Municipal da Educação';
    case 'saude':
    case 'dms':
      return 'Diretora Municipal da Saúde';
    case 'transportes':
    case 'dmttm':
    case 'dmttmu':
      return 'Diretor Municipal dos Transportes';
    case 'promocao':
    case 'dmpdei':
    case 'economia':
      return 'Diretor Municipal do Comércio e Mercados';
    case 'fiscalizacao':
    case 'dmf':
    case 'dmfsc':
      return 'Diretor Municipal da Fiscalização';
    case 'agricultura':
    case 'dmapp':
      return 'Diretor Municipal da Agricultura e Pescas';
    case 'social':
    case 'dmasctjd':
    case 'accao_social':
      return 'Diretor Municipal da Ação Social';
    case 'cultura':
      return 'Diretor Municipal da Cultura, Turismo e Desportos';
    case 'ambiente':
    case 'dmagrs':
      return 'Diretor Municipal do Ambiente';
    case 'obras':
    case 'infraestruturas':
    case 'dmiuh':
    case 'dmitahseu':
      return 'Diretor Municipal de Infraestruturas e Obras';
    case 'energia':
    case 'dmea':
      return 'Diretor Municipal de Energia e Águas';
    case 'comunicacao':
    case 'gcs':
      return 'Diretor Municipal da Comunicação';
    default:
      return 'Gestor de Direção';
  }
};

export const getFuncaoInstitucionalLabel = (
  nivel: NivelAcesso | string,
  direcaoId?: string,
  instituicoesIds?: string[],
  instituicaoDesignada?: string,
  cargo?: string
): string => {
  const raw = String(nivel);

  if (raw === 'admin_geral') {
    return 'Administrador Geral';
  }

  if (raw === 'admin_auxiliar') {
    return 'Admin Técnico';
  }

  if (raw === 'secretaria_geral' || raw === 'atendimento_municipe' || raw === 'atendente') {
    return 'Secretaria Geral';
  }

  if (raw === 'admin_plataforma' || raw === 'gestor_conteudo') {
    return 'Administrador da Plataforma Digital';
  }

  if (raw === 'gestor_direcao' || raw === 'gestor_institucional') {
    return getTituloDiretorMunicipal(direcaoId);
  }

  if (
    raw === 'coordenador_instituicao' || 
    raw === 'gestor_instituicao' || 
    raw === 'operador_institucional' || 
    raw === 'operador' || 
    raw === 'director' || 
    raw === 'ROLE_DIRECTOR' ||
    raw === 'ponto_focal_instituicao' ||
    raw === 'ROLE_INSTITUTION_FOCAL_POINT'
  ) {
    if (instituicaoDesignada) {
      const lower = instituicaoDesignada.trim().toLowerCase();
      const prefix = lower.startsWith('escola') ? 'Coordenador da ' : 
                     (lower.startsWith('instituto') || lower.startsWith('complexo') || lower.startsWith('hospital') || lower.startsWith('centro')) ? 'Coordenador do ' : 'Coordenador de ';
      return `${prefix}${instituicaoDesignada}`;
    }
    if (cargo && (cargo.toLowerCase().includes('coordenador') || cargo.toLowerCase().includes('director') || cargo.toLowerCase().includes('escola') || cargo.toLowerCase().includes('hospital') || cargo.toLowerCase().includes('itttic'))) {
      return cargo;
    }
    return 'Coordenador de Instituição';
  }

  return 'Utilizador Municipal';
};

export const INFO_NIVEIS_ACESSO: Record<string, NivelInfo> = {
  admin_geral: {
    nivel: 'admin_geral',
    numero: 1,
    nome: 'Administrador',
    alcunha: 'Administrador',
    badge: 'Administrador',
    funcao: 'Visão executiva global do município: acompanhamento de todas as direções, diretores municipais, relatórios consolidados e estado geral.',
    pode: [
      'Visão executiva global de todo o município',
      'Quadro de acompanhamento de todas as Direções e Diretores Municipais',
      'Consulta a relatórios consolidados e indicadores de todos os setores',
      'Acompanhamento de processos, requerimentos e protocolos'
    ],
    naoPode: [
      'Não altera configurações de sistema',
      'Não edita ou elimina contas de utilizadores',
      'Não altera cadastros internos de direções ou instituições'
    ],
    restricao: 'Visão executiva global e acompanhamento do município.'
  },
  admin_auxiliar: {
    nivel: 'admin_auxiliar',
    numero: 2,
    nome: 'Admin Técnico',
    alcunha: 'Admin Técnico',
    badge: 'Admin Técnico',
    funcao: 'Nível principal de gestão técnica de contas de utilizadores, credenciais, permissões e retificações operacionais em todos os níveis.',
    pode: [
      'Criar novas contas de utilizadores no sistema',
      'Retificar credenciais, palavras-passe e permissões em todos os níveis',
      'Ativar, desativar, bloquear e eliminar contas de utilizadores',
      'Receber e processar solicitações técnicas de outros níveis',
      'Supervisão técnica operacional'
    ],
    naoPode: [
      'Não publica notícias no portal público'
    ],
    restricao: 'Gestão técnica principal de contas e retificações operacionais do sistema.'
  },
  gestor_institucional: {
    nivel: 'gestor_institucional',
    numero: 3,
    nome: 'Gestor de Direção',
    alcunha: 'Diretor Municipal',
    badge: 'Gestor de Direção',
    funcao: 'Tutela executiva sobre a sua Direção Municipal e respetivas instituições.',
    pode: [
      'Poder exclusivo de desativar e reativar instituições da sua Direção',
      'Visão completa da sua Direção: instituições, indicadores e relatórios operacionais',
      'Cadastrar novas instituições no município sob a sua tutela',
      'Supervisionar os Coordenadores de Instituição da sua Direção',
      'Definir parâmetros e autorizações da Direção',
      'Encaminhar propostas de pautas e notícias ao Administrador da Plataforma Digital'
    ],
    naoPode: [
      'Aceder a dados ou instituições de outras Direções Municipais',
      'Publicar notícias gerais diretamente sem mediação do Administrador da Plataforma Digital',
      'Criar utilizadores de nível administrativo superior ou configurações globais'
    ],
    restricao: 'Exclusividade de mandato: Apenas 1 Gestor por Direção Municipal.'
  },
  coordenador_instituicao: {
    nivel: 'coordenador_instituicao',
    numero: 4,
    nome: 'Coordenador da Instituição',
    alcunha: 'Coordenador',
    badge: 'Coordenador da Instituição',
    funcao: 'Responsável operacional pela sua unidade de ensino, saúde ou serviço atribuído.',
    pode: [
      'Alterar todos os dados sobre a instituição que lhe foi atribuída',
      'Editar fotografias (fachada principal, infraestruturas, diretor) e informações gerais',
      'Editar e atualizar turnos, estatísticas, contactos, localização e serviços',
      'Anexar e gerir documentos oficiais em PDF da instituição',
      'Enviar relatórios e comunicações à Direção Municipal'
    ],
    naoPode: [
      'Não pode desativar ou eliminar a instituição (competência do Gestor de Direção)',
      'Não pode cadastrar novas instituições no município',
      'Não tem acesso de edição a outras instituições ou outras Direções'
    ],
    restricao: 'Responsável exclusivo pela sua instituição atribuída.'
  },
  secretaria_geral: {
    nivel: 'secretaria_geral',
    numero: 2,
    nome: 'Secretaria Geral',
    alcunha: 'Secretaria Geral',
    badge: 'Secretaria Geral',
    funcao: 'Recepção, atendimento oficial, tramitação e despacho de requerimentos, protocolos e documentos municipais.',
    pode: [
      'Receber, tramitar e despachar requerimentos e protocolos municipais',
      'Encaminhar processos e notificações para as Direções Municipais competentes',
      'Gerir despachos, comunicações e convocatórias oficiais de munícipes e entidades'
    ],
    naoPode: [
      'Publicar notícias ou matérias de imprensa no portal municipal',
      'Gerir utilizadores ou permissões globais do sistema',
      'Alterar dados cadastrais estruturais de instituições'
    ],
    restricao: 'Atendimento oficial e tramitação documental do município.'
  },
  atendimento_municipe: {
    nivel: 'secretaria_geral',
    numero: 2,
    nome: 'Secretaria Geral',
    alcunha: 'Secretaria Geral',
    badge: 'Secretaria Geral',
    funcao: 'Recepção, atendimento oficial, tramitação e despacho de requerimentos, protocolos e documentos municipais.',
    pode: [
      'Receber, tramitar e despachar requerimentos e protocolos municipais',
      'Encaminhar processos e notificações para as Direções Municipais competentes'
    ],
    naoPode: [
      'Publicar notícias no portal',
      'Gerir utilizadores globais'
    ],
    restricao: 'Atendimento oficial e tramitação documental.'
  },
  admin_plataforma: {
    nivel: 'admin_plataforma',
    numero: 3,
    nome: 'Administrador da Plataforma Digital',
    alcunha: 'Administrador da Plataforma',
    badge: 'Administrador da Plataforma Digital',
    funcao: 'Gestão da comunicação oficial, redação editorial, carrossel, galeria de fotografias e conteúdos públicos do portal.',
    pode: [
      'Editar e atualizar o Órgão de Direção Municipal',
      'Gerir o Carrossel da Página Inicial e a Galeria Oficial de fotografias e vídeos',
      'Publicar, editar e moderar notícias, reportagens, avisos e eventos',
      'Editar conteúdos institucionais e alertas informativos do portal'
    ],
    naoPode: [
      'Alterar processos administrativos e despachos internos das Direções',
      'Gerir contas ou perfis de outros utilizadores'
    ],
    restricao: 'Acesso restrito à comunicação e conteúdos do portal.'
  }
};

export const getNivelInfo = (nivel: NivelAcesso): NivelInfo => {
  const raw = nivel as string;
  const normalized = (raw === 'gestor_direcao' ? 'gestor_institucional' :
                      raw === 'operador' ? 'operador_institucional' :
                      raw === 'atendente' || raw === 'atendimento_municipe' ? 'secretaria_geral' :
                      raw === 'gestor_conteudo' ? 'admin_plataforma' : raw);
  return INFO_NIVEIS_ACESSO[normalized] || INFO_NIVEIS_ACESSO['secretaria_geral'];
};

export const getNivelLabel = (
  nivel: NivelAcesso, 
  direcaoId?: string, 
  instituicoesIds?: string[], 
  instituicaoDesignada?: string, 
  cargo?: string
): string => {
  return getFuncaoInstitucionalLabel(nivel, direcaoId, instituicoesIds, instituicaoDesignada, cargo);
};

export const getNivelBadge = (
  nivel: NivelAcesso, 
  direcaoId?: string, 
  instituicoesIds?: string[], 
  instituicaoDesignada?: string, 
  cargo?: string
): string => {
  return getFuncaoInstitucionalLabel(nivel, direcaoId, instituicoesIds, instituicaoDesignada, cargo);
};

export const getNivelDescricao = (nivel: NivelAcesso): string => {
  const info = getNivelInfo(nivel);
  return info.funcao;
};

export const getAmbitoLabel = (
  ambitoTipo: AmbitoTipo, 
  direcaoId?: string, 
  instituicoesIds?: string[]
): string => {
  if (ambitoTipo === 'municipio') {
    return 'Município (Geral)';
  }
  if (ambitoTipo === 'direcao') {
    const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === direcaoId);
    return dir ? `Direção da ${dir.nome}` : `Direção Municipal (${direcaoId || 'Geral'})`;
  }
  if (ambitoTipo === 'instituicao') {
    const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === direcaoId);
    const count = instituicoesIds?.length || 0;
    const prefix = dir ? `${dir.nome}: ` : '';
    if (count === 0) return `${prefix}Instituição (Geral)`;
    if (count === 1) return `${prefix}${instituicoesIds![0]}`;
    return `${prefix}${count} Instituições`;
  }
  return 'Geral';
};

/**
 * REGRAS DE HIERARQUIA PARA CRIAÇÃO DE UTILIZADORES:
 * - O único que pode criar contas é o Administrador-Adjunto (admin_auxiliar).
 * - O Administrador-Adjunto pode criar níveis 2 a 8 (NUNCA nível 1 - Administrador Geral).
 * - Demais perfis (incluindo Administrador Geral): NÃO criam contas.
 */
export const getAllowedCreationLevels = (userNivel: NivelAcesso | string): NivelAcesso[] => {
  const raw = String(userNivel || '').toLowerCase();
  // Admin Técnico é o gestor técnico de contas
  if (
    raw === 'admin_auxiliar' || 
    raw === 'admin_adjunto' ||
    raw === 'admin_tecnico'
  ) {
    return [
      'admin_geral',
      'admin_auxiliar',
      'gestor_institucional',
      'coordenador_instituicao',
      'secretaria_geral',
      'admin_plataforma'
    ];
  }
  return [];
};

/**
 * REGRAS DE SEGURANÇA PARA CRIAÇÃO E GESTÃO DE CONTAS:
 * - Admin Técnico (admin_auxiliar): Nível principal responsável por criar, retificar, ativar e gerir contas no sistema.
 * - Administrador (admin_geral): Acompanhamento e visão executiva de todo o município (modo de consulta, sem botões de alteração).
 */
export const canCreateAccounts = (userNivel: NivelAcesso | string): boolean => {
  const raw = String(userNivel || '').toLowerCase();
  return (
    raw === 'admin_auxiliar' || 
    raw === 'admin_adjunto' ||
    raw === 'admin_tecnico'
  );
};

export const canManageAccounts = (userNivel: NivelAcesso | string): boolean => {
  const raw = String(userNivel || '').toLowerCase();
  return (
    raw === 'admin_auxiliar' || 
    raw === 'admin_adjunto' ||
    raw === 'admin_tecnico'
  );
};

/**
 * REGRAS DE SEGURANÇA PARA EDIÇÃO E RETIFICAÇÃO DE UTILIZADORES:
 * - Admin Técnico (admin_auxiliar): Faz toda a retificação quando necessário em todos os níveis.
 * - Administrador (admin_geral): Visão executiva global, apenas visualização de dados.
 */
export const canEditUser = (
  currentUser: { nivel: NivelAcesso | string; id?: number | string; email?: string } | NivelAcesso | string | null | undefined,
  targetUser: { nivel: NivelAcesso | string; id?: number | string; email?: string } | NivelAcesso | string | null | undefined
): boolean => {
  if (!currentUser || !targetUser) return false;
  const currentNivel = typeof currentUser === 'object' ? currentUser.nivel : currentUser;
  const targetNivel = typeof targetUser === 'object' ? targetUser.nivel : targetUser;

  // Admin Técnico faz toda a retificação necessária nas contas
  if (currentNivel === 'admin_auxiliar' || currentNivel === 'admin_adjunto' || currentNivel === 'admin_tecnico') {
    return true;
  }

  // Administrador tem papel executivo de consulta de todo o município
  return false;
};

/**
 * REGRAS DE SEGURANÇA PARA ELIMINAÇÃO DE CONTAS:
 * - Admin Técnico (admin_auxiliar): Responsável por eliminar contas quando solicitado (exceto auto-eliminação).
 * - Demais perfis: Não podem eliminar contas.
 */
export const canDeleteUser = (
  currentUser: { nivel: NivelAcesso | string; id?: number | string; email?: string } | NivelAcesso | string | null | undefined,
  targetUser: { nivel: NivelAcesso | string; id?: number | string; email?: string } | NivelAcesso | string | null | undefined
): boolean => {
  if (!currentUser || !targetUser) return false;
  const currentNivel = typeof currentUser === 'object' ? currentUser.nivel : currentUser;
  const targetNivel = typeof targetUser === 'object' ? targetUser.nivel : targetUser;

  const currentId = typeof currentUser === 'object' && currentUser.id ? String(currentUser.id) : null;
  const targetId = typeof targetUser === 'object' && targetUser.id ? String(targetUser.id) : null;
  const currentEmail = typeof currentUser === 'object' && currentUser.email ? currentUser.email.toLowerCase() : null;
  const targetEmail = typeof targetUser === 'object' && targetUser.email ? targetUser.email.toLowerCase() : null;

  const isSelf = (currentId && targetId && currentId === targetId) || 
                 (currentEmail && targetEmail && currentEmail === targetEmail);

  // Ninguém pode auto-eliminar a sua própria conta
  if (isSelf) return false;

  // Admin Técnico pode eliminar contas de utilizadores
  if (currentNivel === 'admin_auxiliar' || currentNivel === 'admin_adjunto' || currentNivel === 'admin_tecnico') {
    return true;
  }

  return false;
};

/**
 * REGRA CENTRAL DE SOMENTE LEITURA PARA DIRECÇÕES E INSTITUIÇÕES:
 * Ambos Administrador Geral e Administrador-Adjunto têm visão global e somente leitura
 * de todo o sistema (Direcção → Instituições → Instituição).
 * Não podem editar, eliminar ou validar dados das Direcções ou Instituições.
 */
export const isReadOnlyForDirecoesAndInstituicoes = (nivel: NivelAcesso | string | undefined | null): boolean => {
  if (!nivel) return true;
  return nivel === 'admin_geral' || nivel === 'admin_auxiliar';
};

/**
 * REGRA CENTRAL DE PERMISSÃO DE AÇÕES:
 * 1. Administrador da Plataforma Digital: Gestão de publicações, fotos, carrossel e notícias.
 * 2. Administrador Geral: Gestão executiva e supervisão.
 * 3. Secretaria Geral: Recepção, protocolo e tramitação.
 */
export const canPublishContent = (
  user: { nivel: NivelAcesso | string } | null | undefined
): boolean => {
  if (!user) return false;
  return user.nivel === 'admin_plataforma' || (user.nivel as string) === 'gestor_conteudo';
};

export const canPerformAction = (
  user: { nivel: NivelAcesso | string; permissoes?: PermissaoAcao[] } | null | undefined, 
  action: PermissaoAcao,
  contexto?: 'direcoes' | 'instituicoes' | 'utilizadores' | 'geral' | 'publicacao' | 'comunicacao'
): boolean => {
  if (!user) return false;

  // Apenas o Administrador da Plataforma Digital pode postar/publicar imagens, notícias, carrossel e eventos no Portal Público
  if (contexto === 'publicacao' || contexto === 'comunicacao') {
    if (action === 'criar' || action === 'editar' || action === 'eliminar' || action === 'aprovar') {
      return user.nivel === 'admin_plataforma' || (user.nivel as string) === 'gestor_conteudo';
    }
    return true; // visualizar
  }

  // Em Direcções e Instituições: Ambos Administrador Geral e Administrador-Adjunto têm visão global e somente leitura
  if (contexto === 'direcoes' || contexto === 'instituicoes') {
    if (user.nivel === 'admin_geral' || user.nivel === 'admin_auxiliar') {
      return action === 'visualizar';
    }
  }

  // Administrador tem visão executiva de todo o município (apenas visualização)
  if (user.nivel === 'admin_geral') {
    return action === 'visualizar';
  }

  // Admin Técnico é o gestor técnico de utilizadores e contas (criar, editar, eliminar, administrar)
  if (user.nivel === 'admin_auxiliar' || (user.nivel as string) === 'admin_adjunto' || (user.nivel as string) === 'admin_tecnico') {
    if (contexto === 'utilizadores') {
      return true;
    }
    return action === 'visualizar';
  }

  // Gestor Institucional tem aprovação no seu âmbito
  if ((user.nivel === 'gestor_institucional' || user.nivel === 'gestor_direcao') && action === 'aprovar') {
    return true;
  }

  return user.permissoes ? user.permissoes.includes(action) : false;
};

/**
 * DETERMINA OS SUBMÓDULOS DE UMA DIREÇÃO/SETOR ESPECÍFICO
 */
export const getUserDirecaoSubmodules = (user: {
  direcaoId?: string;
  areaSetorial?: string;
  instituicaoDesignada?: string;
  instituicoesIds?: string[];
}): string[] => {
  const dir = (user.direcaoId || '').toLowerCase().trim();
  const area = (user.areaSetorial || '').toLowerCase().trim();
  const inst = (user.instituicaoDesignada || '').toLowerCase().trim();
  const instIds = (user.instituicoesIds || []).join(' ').toLowerCase();
  const combined = `${dir} ${area} ${inst} ${instIds}`;

  if (combined.includes('educa') || combined.includes('escola') || combined.includes('ensino') || combined.includes('itttic') || dir === 'dmed' || dir === 'dme') {
    return ['escolas'];
  }
  if (combined.includes('saud') || combined.includes('saúd') || combined.includes('hosp') || combined.includes('matern') || dir === 'dms') {
    return ['hospitais'];
  }
  if (combined.includes('transp') || combined.includes('trafego') || combined.includes('tráfego') || combined.includes('mobilid') || dir === 'dmttm' || dir === 'dmttmu') {
    return ['transportes'];
  }
  if (combined.includes('promoc') || combined.includes('comerc') || combined.includes('mercado') || combined.includes('cantina') || dir === 'dmpdei' || dir === 'economia') {
    return ['promocao'];
  }
  if (combined.includes('agri') || combined.includes('pesca') || combined.includes('pecuar') || dir === 'dmapp') {
    return ['agricultura'];
  }
  if (combined.includes('fiscal') || dir === 'dmf' || dir === 'dmfsc') {
    return ['fiscalizacao'];
  }
  if (combined.includes('obra') || combined.includes('infra') || combined.includes('urban') || dir === 'dmiuh' || dir === 'dmitahseu') {
    return ['infraestruturas', 'obras'];
  }
  if (dir === 'cultura' || (combined.includes('cultur') && !dir.includes('social')) || combined.includes('desport') || combined.includes('turism')) {
    return ['cultura'];
  }
  if (combined.includes('social') || dir === 'dmasctjd' || dir === 'dmascjd') {
    return ['social'];
  }
  if (combined.includes('ambient') || combined.includes('saneam') || dir === 'dmagrs') {
    return ['ambiente'];
  }
  if (combined.includes('energia') || combined.includes('agua') || combined.includes('água') || dir === 'dmea') {
    return ['energia'];
  }
  if (combined.includes('comunic') || combined.includes('imprensa') || dir === 'gcs') {
    return ['noticias', 'comunicacao'];
  }
  return [];
};

/**
 * REGRA DE VISIBILIDADE DE MÓDULOS NO MENU CONFORME A ESPECIFICAÇÃO DOS 8 NÍVEIS E ÂMBITO:
 */
export const isModuleAllowed = (
  user: { 
    nivel?: NivelAcesso | string; 
    ambitoTipo?: AmbitoTipo | string; 
    direcaoId?: string; 
    areaSetorial?: string;
    instituicaoDesignada?: string;
    instituicoesIds?: string[];
    permissoes?: PermissaoAcao[];
    modulosAutorizados?: string[];
    role?: string;
  } | null | undefined,
  moduleKey: string
): boolean => {
  if (!user) return false;

  const rawNivel = String(user.nivel || (user as any).role || '').toLowerCase().trim();

  const nivel: NivelAcesso = 
    (rawNivel.includes('adjunto') || rawNivel.includes('auxiliar')) ? 'admin_auxiliar' :
    (rawNivel.includes('secretaria') || rawNivel.includes('atend')) ? 'secretaria_geral' :
    (rawNivel.includes('plataforma') || rawNivel.includes('conteudo') || rawNivel.includes('imprensa')) ? 'admin_plataforma' :
    (rawNivel.includes('diretor') || rawNivel.includes('direcao') || rawNivel.includes('institucional')) ? 'gestor_institucional' :
    (rawNivel.includes('coordenador') || rawNivel.includes('escola') || rawNivel.includes('focal') || rawNivel.includes('operador')) ? 'coordenador_instituicao' :
    'admin_geral';

  // REGRA ESTRITA: O módulo de Configurações do Site é gerido pelo Administrador da Plataforma Digital.
  if (moduleKey === 'configuracoes') {
    return nivel === 'admin_plataforma';
  }

  // NÍVEL 1 – ADMINISTRADOR GERAL (O "SUPERVISOR MÁXIMO")
  if (nivel === 'admin_geral') {
    const allowed = [
      'dashboard', 
      'servicos', 
      'servicos_guias', 
      'protocolos',
      'protocolos_direcao',
      'mensagens', 
      'contactos', 
      'comunicados_direcao',
      'estrutura', 
      'direcoes', 
      'escolas', 
      'hospitais', 
      'transportes', 
      'promocao', 
      'agricultura',
      'fiscalizacao',
      'infraestruturas',
      'obras',
      'social',
      'cultura',
      'ambiente',
      'energia',
      'utilizadores', 
      'utilizadores_contas', 
      'auditoria'
    ];
    return allowed.includes(moduleKey);
  }

  // NÍVEL 2 – ADMINISTRADOR AUXILIAR (O "SUB-CHEFE")
  if (nivel === 'admin_auxiliar') {
    const allowed = [
      'dashboard', 
      'comunicacao', 
      'noticias', 
      'eventos', 
      'galeria', 
      'carrossel',
      'faq', 
      'servicos', 
      'servicos_guias', 
      'protocolos',
      'protocolos_direcao',
      'mensagens', 
      'contactos', 
      'estrutura', 
      'direcoes', 
      'escolas', 
      'hospitais', 
      'transportes', 
      'promocao', 
      'agricultura',
      'fiscalizacao',
      'infraestruturas',
      'obras',
      'social',
      'cultura',
      'ambiente',
      'energia',
      'utilizadores', 
      'utilizadores_contas', 
      'aprovacoes', 
      'aprovacoes_workflow', 
      'auditoria'
    ];
    return allowed.includes(moduleKey);
  }

  // NÍVEL 3 – GESTOR DE DIREÇÃO (O "DIRETOR MUNICIPAL")
  if (nivel === 'gestor_institucional' || (nivel as string) === 'gestor_direcao') {
    const dirSubmodules = getUserDirecaoSubmodules(user);
    const allowed = [
      'dashboard', 
      'comunicacao',
      'noticias',
      'estrutura', 
      ...dirSubmodules,
      'protocolos',
      'protocolos_direcao',
      'servicos',
      'servicos_guias',
      'mensagens',
      'aprovacoes', 
      'aprovacoes_workflow',
      'utilizadores',
      'utilizadores_contas'
    ];
    return allowed.includes(moduleKey);
  }

  // NÍVEL 4 – COORDENADOR DE INSTITUIÇÃO (O "COORDENADOR ESCOLAR / DA UNIDADE")
  if (nivel === 'coordenador_instituicao') {
    const dirSubmodules = getUserDirecaoSubmodules(user);
    return ['dashboard', 'comunicacao', 'noticias', 'servicos',
            'comunicados_direcao', 'estrutura', ...dirSubmodules,
            'utilizadores', 'utilizadores_contas'].includes(moduleKey);
  }

  // NÍVEL 2 – SECRETARIA GERAL (Atendimento Oficial e Tramitação de Documentos)
  if (nivel === 'secretaria_geral') {
    const allowed = [
      'dashboard', 
      'servicos', 
      'servicos_guias', 
      'protocolos',
      'protocolos_direcao',
      'mensagens', 
      'contactos',
      'estrutura'
    ];
    if (user.ambitoTipo === 'municipio') {
      allowed.push('escolas', 'hospitais');
    } else {
      const dirSubmodules = getUserDirecaoSubmodules(user);
      allowed.push(...dirSubmodules);
    }
    return allowed.includes(moduleKey);
  }

  // NÍVEL 3 – ADMINISTRADOR DA PLATAFORMA DIGITAL (Conteúdo, Redação, Notícias, Carrossel)
  if (nivel === 'admin_plataforma') {
    const allowed = [
      'dashboard', 
      'comunicacao', 
      'noticias', 
      'eventos', 
      'galeria', 
      'carrossel',
      'faq', 
      'servicos',
      'comunicados_direcao',
      'configuracoes',
      'direcao',
      'fale_connosco',
      'sobre',
      'urgencias',
      'utilizadores',
      'utilizadores_contas'
    ];
    return allowed.includes(moduleKey);
  }

  return false;
};

/**
 * FILTRA AS DIREÇÕES VISÍVEIS PARA O UTILIZADOR
 */
export const filterDirectionsByScope = <T extends { id: string; nome?: string }>(
  user: { nivel: NivelAcesso; ambitoTipo: AmbitoTipo; direcaoId?: string },
  directions: T[]
): T[] => {
  if (user.nivel === 'admin_geral' || user.nivel === 'admin_auxiliar' || user.ambitoTipo === 'municipio') {
    return directions;
  }
  if (user.ambitoTipo === 'direcao' && user.direcaoId) {
    return directions.filter(d => isMatchingDirecaoId(d.id, user.direcaoId));
  }
  return [];
};

/**
 * FILTRA AS INSTITUIÇÕES VISÍVEIS PARA O UTILIZADOR
 */
export const filterInstitutionsByScope = <T extends { id: string; categoria?: string; areaSetorial?: string; direcao_id?: string }>(
  user: { nivel: NivelAcesso; ambitoTipo: AmbitoTipo; direcaoId?: string; instituicoesIds?: string[] },
  institutions: T[]
): T[] => {
  if (user.nivel === 'admin_geral' || user.nivel === 'admin_auxiliar' || user.ambitoTipo === 'municipio') {
    return institutions;
  }

  // Gestor Institucional (Área Setorial)
  if (user.ambitoTipo === 'direcao' || user.nivel === 'gestor_institucional' || user.nivel === 'gestor_direcao') {
    const normDir = normalizeDirecaoId(user.direcaoId);
    if (!normDir) return institutions;
    return institutions.filter(i => {
      if (i.direcao_id && isMatchingDirecaoId(i.direcao_id, normDir)) return true;
      const cat = (i.categoria || '').toLowerCase();
      const area = (i.areaSetorial || '').toLowerCase();
      if (normDir === 'educacao') return cat === 'escola' || area.includes('educa');
      if (normDir === 'saude') return cat === 'hospital' || cat === 'centro_saude' || cat === 'posto_saude' || area.includes('saúd') || area.includes('saud');
      if (normDir === 'promocao') return ['mercado', 'cantina', 'armazem', 'loja', 'empresa', 'igreja'].includes(cat) || area.includes('comérc') || area.includes('económ');
      if (normDir === 'transportes') return cat === 'transporte' || area.includes('transp');
      if (normDir === 'fiscalizacao') return cat === 'fiscalizacao' || area.includes('fiscal');
      if (normDir === 'agricultura') return cat === 'cooperativa' || cat === 'pesca' || area.includes('agri') || area.includes('pesca');
      if (normDir === 'social') return cat === 'social' || area.includes('social');
      if (normDir === 'cultura') return cat === 'cultura' || area.includes('cultur') || area.includes('desport');
      if (normDir === 'infraestruturas') return cat === 'infraestruturas' || area.includes('infra') || area.includes('obra');
      if (normDir === 'energia') return cat === 'energia' || cat === 'ende' || area.includes('energ') || area.includes('água');
      if (normDir === 'ambiente') return area.includes('ambien');
      return isMatchingDirecaoId(area, normDir) || isMatchingDirecaoId(cat, normDir);
    });
  }

  // Coordenador de Instituição (Nível 4)
  if (user.ambitoTipo === 'instituicao' || user.nivel === 'coordenador_instituicao' || (user.nivel as string) === 'gestor_instituicao' || (user.nivel as string) === 'operador_institucional') {
    const assignedIds = user.instituicoesIds || [];
    if (assignedIds.length === 0) return [];
    return institutions.filter(i => 
      assignedIds.includes(i.id) || 
      assignedIds.some(aid => i.id.includes(aid) || aid.includes(i.id))
    );
  }

  return institutions;
};

/**
 * Normaliza e mapeia os setores/categorias de protocolos com o ID da Direção Municipal
 */
export const matchesProtocolToDirecao = (
  protocol: { setorResponsavel?: string; categoria?: string; tipoPedido?: string; assunto?: string; direcaoDestinoId?: string },
  direcaoId: string,
  areaSetorialFallback?: string
): boolean => {
  const rawDir = (direcaoId || areaSetorialFallback || '').toLowerCase().trim();
  const normDir = normalizeDirecaoId(rawDir);
  if (!normDir) return false;

  const targetDir = (protocol.direcaoDestinoId || '').toLowerCase().trim();
  if (targetDir && targetDir !== 'admin_geral' && targetDir !== 'gabinete_administrador' && targetDir !== 'administracao') {
    return isMatchingDirecaoId(targetDir, rawDir);
  }

  const setor = (protocol.setorResponsavel || '').toLowerCase().trim();
  const cat = (protocol.categoria || '').toLowerCase().trim();
  const tipo = (protocol.tipoPedido || '').toLowerCase().trim();
  const assunto = (protocol.assunto || '').toLowerCase().trim();
  const combined = `${setor} ${cat} ${tipo} ${assunto}`;

  if (normDir === 'educacao') {
    return combined.includes('educa') || combined.includes('escola') || combined.includes('ensino') || combined.includes('itttic') || combined.includes('bolsa') || combined.includes('matrícula') || combined.includes('matricula');
  }

  if (normDir === 'saude') {
    return combined.includes('saúde') || combined.includes('saude') || combined.includes('hospital') || combined.includes('maternidade') || combined.includes('vacina') || combined.includes('posto de saúde') || combined.includes('médic') || combined.includes('medic');
  }

  if (normDir === 'transportes') {
    return combined.includes('transporte') || combined.includes('trânsito') || combined.includes('transito') || combined.includes('mobilidade') || combined.includes('táxi') || combined.includes('taxi') || combined.includes('paragem') || combined.includes('autocarro') || combined.includes('terminal');
  }

  if (normDir === 'promocao') {
    return combined.includes('comércio') || combined.includes('comercio') || combined.includes('mercado') || combined.includes('feira') || combined.includes('venda') || combined.includes('cantina') || combined.includes('armazém') || combined.includes('armazem') || combined.includes('investimento') || combined.includes('desenvolvimento') || combined.includes('promoção económica') || combined.includes('promocao economica') || combined.includes('restaurante') || combined.includes('loja');
  }

  if (normDir === 'fiscalizacao') {
    return combined.includes('fiscal') || combined.includes('vistoria') || combined.includes('postura') || combined.includes('ocupação') || combined.includes('ocupacao') || combined.includes('ruído') || combined.includes('ruido') || combined.includes('obstrução');
  }

  if (normDir === 'agricultura') {
    return combined.includes('agri') || combined.includes('pesca') || combined.includes('pecuár') || combined.includes('pecuar') || combined.includes('campo') || combined.includes('rural') || combined.includes('horta') || combined.includes('fazenda') || combined.includes('cooperativa');
  }

  if (normDir === 'cultura') {
    return combined.includes('cultura') || combined.includes('turismo') || combined.includes('juventude') || combined.includes('desporto') || combined.includes('clube') || combined.includes('biblioteca') || combined.includes('museu');
  }

  if (normDir === 'social') {
    if (rawDir === 'dmasctjd') {
      return combined.includes('social') || combined.includes('cultura') || combined.includes('turismo') || combined.includes('juventude') || combined.includes('desporto') || combined.includes('vulner') || combined.includes('solidár') || combined.includes('solidar') || combined.includes('orfanat') || combined.includes('lar') || combined.includes('abrigo');
    }
    return combined.includes('social') || combined.includes('ação social') || combined.includes('acao social') || combined.includes('vulner') || combined.includes('solidár') || combined.includes('solidar') || combined.includes('orfanat') || combined.includes('lar') || combined.includes('abrigo') || combined.includes('caridade');
  }

  if (normDir === 'ambiente') {
    return combined.includes('ambiente') || combined.includes('lixo') || combined.includes('resíduo') || combined.includes('residuo') || combined.includes('saneamento') || combined.includes('limpeza') || combined.includes('árvore') || combined.includes('arvore') || combined.includes('drenagem') || combined.includes('vala');
  }

  if (normDir === 'infraestruturas') {
    return combined.includes('obra') || combined.includes('infraestrutura') || combined.includes('urbanismo') || combined.includes('habita') || combined.includes('estrada') || combined.includes('rua') || combined.includes('asfalto') || combined.includes('passeio') || combined.includes('construção') || combined.includes('construcao') || combined.includes('iluminação') || combined.includes('iluminacao') || combined.includes('loteamento');
  }

  if (normDir === 'energia') {
    return combined.includes('energia') || combined.includes('água') || combined.includes('agua') || combined.includes('elétr') || combined.includes('eletr') || combined.includes('poste') || combined.includes('transformador') || combined.includes('chafariz') || combined.includes('furo') || combined.includes('epal') || combined.includes('ende');
  }

  if (normDir === 'comunicacao') {
    return combined.includes('comunicação') || combined.includes('comunicacao') || combined.includes('imprensa') || combined.includes('notícia') || combined.includes('noticia') || combined.includes('jornal') || combined.includes('portal');
  }

  return setor.includes(rawDir) || cat.includes(rawDir) || setor.includes(normDir) || cat.includes(normDir);
};

export const getDirecaoGovernanteDaInstituicao = (
  instituicaoNome?: string,
  categoria?: string,
  areaSetorial?: string
): { id: string; nome: string; sigla: string } => {
  const combined = `${instituicaoNome || ''} ${categoria || ''} ${areaSetorial || ''}`.toLowerCase();

  if (combined.includes('escola') || combined.includes('ensino') || combined.includes('liceu') || combined.includes('colegio') || combined.includes('colégio') || combined.includes('magistério') || combined.includes('mutu') || combined.includes('educa')) {
    return { id: 'educacao', nome: 'Direção Municipal da Educação', sigla: 'DME' };
  }
  if (combined.includes('saúde') || combined.includes('saude') || combined.includes('hospital') || combined.includes('maternidade') || combined.includes('clínica') || combined.includes('clinica') || combined.includes('posto de saúde') || combined.includes('centro de saúde')) {
    return { id: 'saude', nome: 'Direção Municipal da Saúde', sigla: 'DMS' };
  }
  if (combined.includes('transporte') || combined.includes('tráfego') || combined.includes('trafego') || combined.includes('mobilidade') || combined.includes('táxi') || combined.includes('paragem') || combined.includes('terminal') || combined.includes('frota')) {
    return { id: 'transportes', nome: 'Direção Municipal de Transportes, Tráfego e Mobilidade', sigla: 'DMTTM' };
  }
  if (combined.includes('mercado') || combined.includes('feira') || combined.includes('comércio') || combined.includes('comercio') || combined.includes('cantina') || combined.includes('armazém') || combined.includes('armazem') || combined.includes('loja') || combined.includes('restaurante') || combined.includes('económ') || combined.includes('econom') || combined.includes('promo')) {
    return { id: 'promocao', nome: 'Direção Municipal de Promoção Económica e Desenvolvimento', sigla: 'DMPDEI' };
  }
  if (combined.includes('ambiente') || combined.includes('resíduo') || combined.includes('residuo') || combined.includes('saneamento') || combined.includes('lixo') || combined.includes('limpeza')) {
    return { id: 'ambiente', nome: 'Direção Municipal do Ambiente, Gestão de Resíduos e Saneamento', sigla: 'DMAGRS' };
  }
  if (combined.includes('infraestrutura') || combined.includes('urbanismo') || combined.includes('habitação') || combined.includes('habitacao') || combined.includes('obra') || combined.includes('construção') || combined.includes('construcao') || combined.includes('loteamento')) {
    return { id: 'infraestruturas', nome: 'Direção Municipal de Infraestruturas, Urbanismo e Habitação', sigla: 'DMIUH' };
  }
  if (combined.includes('energia') || combined.includes('água') || combined.includes('agua') || combined.includes('chafariz') || combined.includes('epal') || combined.includes('ende')) {
    return { id: 'energia', nome: 'Direção Municipal de Energia e Águas', sigla: 'DMEA' };
  }
  if (combined.includes('agricultura') || combined.includes('pesca') || combined.includes('pecuária') || combined.includes('pecuaria') || combined.includes('fazenda') || combined.includes('cooperativa')) {
    return { id: 'agricultura', nome: 'Direção Municipal da Agricultura, Pecuária e Pescas', sigla: 'DMAPP' };
  }
  if (combined.includes('cultura') || combined.includes('turismo') || combined.includes('juventude') || combined.includes('desporto') || combined.includes('clube') || combined.includes('biblioteca')) {
    return { id: 'cultura', nome: 'Direção Municipal da Cultura, Turismo, Juventude e Desportos', sigla: 'DMCTJD' };
  }
  if (combined.includes('social') || combined.includes('orfanat') || combined.includes('lar') || combined.includes('caridade') || combined.includes('abrigo') || combined.includes('solidar')) {
    return { id: 'social', nome: 'Direção Municipal da Ação Social', sigla: 'DMASCTJD' };
  }
  if (combined.includes('fiscal') || combined.includes('vistoria') || combined.includes('postura')) {
    return { id: 'fiscalizacao', nome: 'Direção Municipal de Fiscalização e Segurança Comunitária', sigla: 'DMF' };
  }

  return { id: 'educacao', nome: 'Direção Municipal da Educação', sigla: 'DME' };
};

export interface DestinatarioPermitidoOption {
  id: string;
  nome: string;
  grupo: 'Governo & Direção Tutelar' | 'Administração Municipal' | 'Portal Municipal' | 'Atendimento ao Munícipe' | 'Direções Municipais' | 'Instituições Subordinadas' | 'Administração & Suporte Técnico';
  destinatarioTipo: 'admin_geral' | 'admin_adjunto' | 'direcao' | 'admin_plataforma' | 'atendente' | 'escola';
}

/**
 * REGRAS DE ROTEAMENTO DE ENVIO DE SMS & COMUNICADOS:
 * 1. Instituições (Escolas, Hospitais, etc.): SÓ podem enviar pedidos para a sua Direção tutelar.
 * 2. Direções Municipais: Podem enviar para Admin Geral, Administrador da Plataforma Digital, Atendente Geral e Atendente da sua própria Direção.
 * 3. Administração Geral: Pode enviar para todas as Direções, Instituições e Atendentes.
 */
export const getDestinatariosPermitidosEnvio = (user: {
  nivel?: string;
  direcaoId?: string;
  direcaoNome?: string;
  instituicaoDesignada?: string;
  instituicoesIds?: string[];
  cargo?: string;
}): { options: DestinatarioPermitidoOption[]; defaultDestinoId: string; locked: boolean; lockedReason?: string } => {
  const isInstitution = 
    user.nivel === 'coordenador_instituicao' ||
    user.nivel === 'gestor_instituicao' ||
    user.nivel === 'operador_institucional' ||
    user.nivel === 'operador' ||
    Boolean(user.instituicaoDesignada && !user.direcaoId);

  // 1. REGRA: Instituições (Escolas, Hospitais, etc.) podem comunicar com:
  //    - Sua respetiva Direção Tutelar
  //    - Atendente da sua própria Direção (Atendente Setorial)
  //    - Atendente Geral (Balcão Central)
  //    - Administrador da Plataforma Digital (Portal Municipal)
  if (isInstitution) {
    const governante = getDirecaoGovernanteDaInstituicao(
      user.instituicaoDesignada || user.cargo,
      undefined,
      user.direcaoId
    );
    const options: DestinatarioPermitidoOption[] = [
      {
        id: governante.id,
        nome: governante.nome,
        grupo: 'Governo & Direção Tutelar',
        destinatarioTipo: 'direcao'
      },
      {
        id: 'admin_auxiliar',
        nome: 'Admin Técnico (Criação, Eliminação & Retificação de Contas)',
        grupo: 'Administração & Suporte Técnico',
        destinatarioTipo: 'admin_adjunto'
      },
      {
        id: `atendente_setorial_${governante.id}`,
        nome: `Atendente Setorial (${governante.nome})`,
        grupo: 'Atendimento ao Munícipe',
        destinatarioTipo: 'atendente'
      },
      {
        id: 'atendente_geral',
        nome: 'Atendente Geral (Balcão Central)',
        grupo: 'Atendimento ao Munícipe',
        destinatarioTipo: 'atendente'
      },
      {
        id: 'admin_plataforma',
        nome: 'Administrador da Plataforma Digital',
        grupo: 'Portal Municipal',
        destinatarioTipo: 'admin_plataforma'
      }
    ];

    return {
      options,
      defaultDestinoId: governante.id,
      locked: false,
      lockedReason: `Regra Municipal: Comunicações da instituição autorizadas com a sua Direção Tutelar (${governante.sigla}), Admin Técnico, Atendente e Portal.`
    };
  }

  // 2. REGRA: Direções Municipais podem enviar para:
  //    - Admin Geral (Administração Municipal)
  //    - Admin Técnico (Criação, Eliminação e Retificação de Contas)
  //    - Administrador da Plataforma Digital (Portal)
  //    - Atendente Geral (Balcão Único Central)
  //    - Atendente da sua respetiva Direção
  //    - Instituições da sua própria área
  const isDirecao = Boolean(
    user.direcaoId && 
    user.direcaoId !== 'geral' && 
    user.direcaoId !== 'todos' && 
    (user.nivel === 'gestor_direcao' || user.nivel === 'gestor_institucional' || user.nivel === 'diretor' || (user.nivel as any) === 'diretor_municipal')
  );

  if (isDirecao) {
    const canonicalDir = normalizeDirecaoId(user.direcaoId!);
    const configKey = resolveDirecaoConfigKey(canonicalDir);
    const dirObj = LISTA_DIRECOES_MUNICIPAIS.find(d => isMatchingDirecaoId(d.id, canonicalDir)) || { id: canonicalDir, nome: user.direcaoNome || 'Direção Municipal' };

    const options: DestinatarioPermitidoOption[] = [
      {
        id: 'admin_geral',
        nome: 'Administração Geral (Gabinete do Administrador Geral)',
        grupo: 'Administração Municipal',
        destinatarioTipo: 'admin_geral'
      },
      {
        id: 'admin_auxiliar',
        nome: 'Admin Técnico (Criação, Eliminação & Retificação de Contas)',
        grupo: 'Administração & Suporte Técnico',
        destinatarioTipo: 'admin_adjunto'
      },
      {
        id: 'admin_plataforma',
        nome: 'Administrador da Plataforma Digital',
        grupo: 'Portal Municipal',
        destinatarioTipo: 'admin_plataforma'
      },
      {
        id: 'atendente_geral',
        nome: 'Atendente Geral (Balcão Único Central)',
        grupo: 'Atendimento ao Munícipe',
        destinatarioTipo: 'atendente'
      },
      {
        id: `atendente_setorial_${canonicalDir}`,
        nome: `Atendente da Direção (${dirObj.nome})`,
        grupo: 'Atendimento ao Munícipe',
        destinatarioTipo: 'atendente'
      }
    ];

    // Adiciona instituições da pasta da direção
    if (canonicalDir === 'educacao') {
      options.push(
        { id: 'todas_escolas', nome: 'Rede Escolar de Cacuaco (Todas as Escolas)', grupo: 'Instituições Subordinadas', destinatarioTipo: 'escola' },
        { id: 'escola_mutu', nome: 'Magistério Mutu-ya-Kevela Cacuaco', grupo: 'Instituições Subordinadas', destinatarioTipo: 'escola' },
        { id: 'escola_4001', nome: 'Complexo Escolar nº 4001 - Vila Sede', grupo: 'Instituições Subordinadas', destinatarioTipo: 'escola' }
      );
    } else if (canonicalDir === 'saude') {
      options.push(
        { id: 'todas_saude', nome: 'Rede Sanitária de Cacuaco (Todas as Unidades)', grupo: 'Instituições Subordinadas', destinatarioTipo: 'escola' },
        { id: 'hospital_cacuaco', nome: 'Hospital Municipal de Cacuaco', grupo: 'Instituições Subordinadas', destinatarioTipo: 'escola' },
        { id: 'centro_kicolo', nome: 'Centro Materno-Infantil do Kicolo', grupo: 'Instituições Subordinadas', destinatarioTipo: 'escola' }
      );
    } else {
      options.push({
        id: `todas_${canonicalDir}`,
        nome: `Todas as Instituições (${dirObj.nome})`,
        grupo: 'Instituições Subordinadas',
        destinatarioTipo: 'escola'
      });
      const dynamicEnts = getStoredDirecaoEntidades(configKey);
      dynamicEnts.slice(0, 40).forEach(ent => {
        if (!options.some(o => o.id === ent.id)) {
          options.push({
            id: ent.id,
            nome: ent.nome,
            grupo: 'Instituições Subordinadas',
            destinatarioTipo: 'escola'
          });
        }
      });
    }

    return {
      options,
      defaultDestinoId: 'admin_geral',
      locked: false
    };
  }

  // 3. REGRA: Atendentes (Geral ou Setorial)
  if (user.nivel === 'atendimento_municipe' || (user.nivel as string) === 'atendente' || user.nivel === 'secretaria_geral') {
    if (user.direcaoId && user.direcaoId !== 'geral' && user.direcaoId !== 'todos') {
      const canonicalDir = normalizeDirecaoId(user.direcaoId);
      const configKey = resolveDirecaoConfigKey(canonicalDir);
      const dirObj = LISTA_DIRECOES_MUNICIPAIS.find(d => isMatchingDirecaoId(d.id, canonicalDir));
      const secOptions: DestinatarioPermitidoOption[] = [
        {
          id: canonicalDir,
          nome: dirObj ? dirObj.nome : 'Direção Municipal Responsável',
          grupo: 'Governo & Direção Tutelar',
          destinatarioTipo: 'direcao'
        },
        {
          id: 'atendente_geral',
          nome: 'Atendente Geral (Balcão Único Central)',
          grupo: 'Atendimento ao Munícipe',
          destinatarioTipo: 'atendente'
        },
        {
          id: 'admin_geral',
          nome: 'Administração Geral (Gabinete do Administrador Geral)',
          grupo: 'Administração Municipal',
          destinatarioTipo: 'admin_geral'
        },
        {
          id: 'admin_auxiliar',
          nome: 'Admin Técnico (Criação, Eliminação & Retificação de Contas)',
          grupo: 'Administração & Suporte Técnico',
          destinatarioTipo: 'admin_adjunto'
        },
        {
          id: 'admin_plataforma',
          nome: 'Administrador da Plataforma Digital',
          grupo: 'Portal Municipal',
          destinatarioTipo: 'admin_plataforma'
        }
      ];

      if (canonicalDir === 'educacao') {
        secOptions.push({ id: 'todas_escolas', nome: 'Rede Escolar de Cacuaco (Todas as Escolas)', grupo: 'Instituições Subordinadas', destinatarioTipo: 'escola' });
      } else if (canonicalDir === 'saude') {
        secOptions.push({ id: 'todas_saude', nome: 'Rede Sanitária de Cacuaco (Todas as Unidades)', grupo: 'Instituições Subordinadas', destinatarioTipo: 'escola' });
      } else {
        secOptions.push({
          id: `todas_${canonicalDir}`,
          nome: `Todas as Instituições (${dirObj ? dirObj.nome : canonicalDir})`,
          grupo: 'Instituições Subordinadas',
          destinatarioTipo: 'escola'
        });
        const dynamicEnts = getStoredDirecaoEntidades(configKey);
        dynamicEnts.slice(0, 40).forEach(ent => {
          if (!secOptions.some(o => o.id === ent.id)) {
            secOptions.push({
              id: ent.id,
              nome: ent.nome,
              grupo: 'Instituições Subordinadas',
              destinatarioTipo: 'escola'
            });
          }
        });
      }

      return {
        options: secOptions,
        defaultDestinoId: canonicalDir,
        locked: false
      };
    }
  }

  // 4. ADMIN GERAL / ADMIN AUXILIAR / ATENDENTE GERAL: Envia para todas as Direções, Atendentes, Administrador da Plataforma Digital e Instituições
  const allOptions: DestinatarioPermitidoOption[] = [
    { id: 'admin_geral', nome: 'Gabinete do Administrador Geral', grupo: 'Administração Municipal', destinatarioTipo: 'admin_geral' },
    { id: 'admin_auxiliar', nome: 'Admin Técnico (Criação, Eliminação & Retificação de Contas)', grupo: 'Administração & Suporte Técnico', destinatarioTipo: 'admin_adjunto' },
    { id: 'admin_plataforma', nome: 'Administrador da Plataforma Digital', grupo: 'Portal Municipal', destinatarioTipo: 'admin_plataforma' },
    { id: 'atendente_geral', nome: 'Atendente Geral (Balcão Central)', grupo: 'Atendimento ao Munícipe', destinatarioTipo: 'atendente' }
  ];

  LISTA_DIRECOES_MUNICIPAIS.forEach(dir => {
    const canonicalDir = normalizeDirecaoId(dir.id);
    allOptions.push({
      id: canonicalDir,
      nome: dir.nome,
      grupo: 'Direções Municipais',
      destinatarioTipo: 'direcao'
    });
    allOptions.push({
      id: `atendente_setorial_${canonicalDir}`,
      nome: `Atendente Setorial (${dir.nome})`,
      grupo: 'Atendimento ao Munícipe',
      destinatarioTipo: 'atendente'
    });
  });

  return {
    options: allOptions,
    defaultDestinoId: 'educacao',
    locked: false
  };
};

/**
 * FILTRA PROTOCOLOS CONFORME O ÂMBITO DE ATENDIMENTO E REGRA DE TRAMITAÇÃO MUNICIPAL:
 * - Atendente Setorial de Direção Específica:
 *   SÓ recebe os protocolos que provêm / pertencem à sua respectiva Direção.
 * - Atendente Geral / Balcão Central:
 *   Recebe os protocolos gerais, contactos gerais, conselhos municipais e denúncias.
 * - Administrador Geral / Auxiliar:
 *   Visualiza protocolos validados e encaminhados pelo atendimento.
 * - Gestor de Direção:
 *   Visualiza os protocolos da sua área específica.
 */
export const filterProtocolsByScope = <T extends { setorResponsavel?: string; categoria?: string; tipoPedido?: string; assunto?: string; encaminhadoPorAtendente?: boolean; status?: string }>(
  user: { nivel: NivelAcesso; ambitoTipo: AmbitoTipo; direcaoId?: string } | null | undefined,
  protocols: T[]
): T[] => {
  if (!user) return [];

  // 1. Administrador (Geral ou Auxiliar):
  // Regra expressa: Administração só recebe e visualiza aquilo que lhe for expressamente encaminhado
  if (user.nivel === 'admin_geral' || user.nivel === 'admin_auxiliar' || (user.nivel as string) === 'administrador') {
    return protocols.filter(p => {
      const isEncaminhado = p.encaminhadoPorAtendente === true || p.status === 'Encaminhado' || p.status === 'Respondido' || p.status === 'Concluído';
      if (!isEncaminhado) return false;
      const target = ((p as any).direcaoDestinoId || '').toLowerCase().trim();
      const setor = (p.setorResponsavel || '').toLowerCase().trim();
      return (
        target === 'admin_geral' || 
        target === 'gabinete_administrador' || 
        target === 'administracao' || 
        setor.includes('gabinete do admin') ||
        setor.includes('administração (gabinete') ||
        setor.includes('administrador geral')
      );
    });
  }

  // 2. Atendente Setorial de Direção Específica:
  // Conforme regra municipal expressa: submissões do canal de denúncia, conselhos municipais e contactos gerais
  // caem SOMENTE para a Atendente Geral (Balcão Central). O Atendente Setorial só recebe o que foi formalmente
  // validado e encaminhado pelo Balcão Central para a sua Direção respetiva.
  const isSectoralAttendant = (user.nivel === 'atendimento_municipe' || (user.nivel as string) === 'atendente' || user.nivel === 'secretaria_geral') &&
    Boolean(user.direcaoId && user.direcaoId !== 'geral' && user.direcaoId !== 'todos');

  if (isSectoralAttendant) {
    const myDir = user.direcaoId!.toLowerCase().trim();
    return protocols.filter(p => {
      const isEncaminhado = p.status === 'Encaminhado' || p.encaminhadoPorAtendente === true;
      if (!isEncaminhado) return false;
      const targetDir = ((p as any).direcaoDestinoId || '').toLowerCase().trim();
      if (targetDir) {
        return isMatchingDirecaoId(targetDir, myDir) || targetDir.includes(myDir);
      }
      return matchesProtocolToDirecao(p, user.direcaoId!);
    });
  }

  // 3. Atendente Geral / Balcão Único Central (sem direção específica vinculada):
  // Recebe todos os protocolos do portal (contacto geral, denúncias CMPC, conselhos municipais) para triagem inicial.
  if (user.nivel === 'atendimento_municipe' || (user.nivel as string) === 'atendente' || user.nivel === 'secretaria_geral' || user.ambitoTipo === 'municipio') {
    return protocols;
  }

  // 4. Gestor de Direção Municipal:
  // REGRA OFICIAL EXPRESSA: "o que se envia em uma direção a respectiva direção recebe e somente ela"
  if (user.nivel === 'gestor_direcao' || user.nivel === 'gestor_institucional' || (user.ambitoTipo === 'direcao' && user.direcaoId)) {
    const myDir = (user.direcaoId || '').toLowerCase().trim();
    return protocols.filter(p => {
      const targetDir = ((p as any).direcaoDestinoId || '').toLowerCase().trim();
      if (targetDir) {
        return isMatchingDirecaoId(targetDir, myDir) || targetDir.includes(myDir);
      }
      return matchesProtocolToDirecao(p, myDir);
    });
  }

  // 5. Caso o utilizador tenha âmbito de instituição, filtra pelos protocolos da instituição
  return protocols;
};

/**
 * REGRAS DE DIRECIONAMENTO E DESPACHO DE SMS E PROTOCOLOS DA ADMINISTRAÇÃO:
 * - SMS e Protocolos de munícipes para a Administração Municipal são direcionados
 *   exclusivamente para o Administrador Geral (admin_geral).
 * - O Administrador-Adjunto (admin_auxiliar) NÃO é destinatário de SMS/Protocolos da Administração
 *   e opera em modo de acompanhamento sem competência de despacho direto nestas matérias.
 */
export const canDispatchAdminProtocolsAndSMS = (nivel: NivelAcesso | string | undefined | null): boolean => {
  return nivel === 'admin_geral';
};

