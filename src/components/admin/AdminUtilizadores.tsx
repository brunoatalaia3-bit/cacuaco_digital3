import React, { useState, useEffect } from 'react';
import { 
  Users, UserPlus, Key, Shield, Check, X, Edit3, Trash2, CheckCircle2, XCircle, Search, 
  ShieldAlert, Lock, CheckSquare, Square, Info, ShieldCheck, UserCheck, AlertTriangle,
  Building2, GraduationCap, Clock, AlertCircle, Eye, SlidersHorizontal, ChevronDown, 
  Layers, Landmark, CheckCheck, RefreshCw, Sparkles, Save, Plus
} from 'lucide-react';
import { NivelAcesso, AmbitoTipo, PermissaoAcao, UserAccountStatus, UserAccountItem } from '../../types';
import { 
  getStoredUsers, 
  saveStoredUsers,
  createStoredUser, 
  updateStoredUser, 
  deleteStoredUser,
  getStoredInstituicoes,
  INITIAL_USERS 
} from '../../data/municipalStore';
import { apiCriarUtilizador, apiListarUtilizadores, apiEliminarUtilizador } from '../../services/apiConfig';
import { fsSubscreverUtilizadores } from '../../services/firestoreService';
import { apiData } from '../../services/apiData';
import { usePagination } from '../../hooks/usePagination';
import { PaginationControls } from '../common/PaginationControls';
import { 
  LISTA_DIRECOES_MUNICIPAIS, 
  LISTA_PERMISSOES_BASICAS, 
  getNivelLabel, 
  getNivelBadge, 
  getAmbitoLabel,
  canEditUser,
  canDeleteUser,
  INFO_NIVEIS_ACESSO,
  getNivelInfo
} from '../../utils/rbac';

/*
 =========================================================================
  MÓDULO SIMPLIFICADO DE GESTÃO DE UTILIZADORES (3 CONCEITOS FUNDAMENTAIS)
  1. NÍVEL DE ACESSO (8 Níveis Oficiais)
  2. ÂMBITO & DIREÇÕES MUNICIPAIS (Município, Direção Setorial, Instituição)
  3. PERMISSÕES (Visualizar, Criar, Editar, Eliminar, Aprovar, Administrar)
  
  Cálculo de Acesso:
  UTILIZADOR -> NÍVEL -> ÂMBITO -> PERMISSÕES -> DADOS VISÍVEIS -> AÇÕES DISPONÍVEIS
 =========================================================================
*/

export interface InstituicaoOption {
  id: string;
  nome: string;
  categoria: string;
  direcaoId: string;
}

export const INSTITUICOES_BASE: InstituicaoOption[] = [
  // 1. EDUCAÇÃO
  { id: 'escola-itttic', nome: 'Instituto Técnico de Telecomunicações ITTTIC (Mulenvos)', categoria: 'Ensino Técnico', direcaoId: 'educacao' },
  { id: 'escola-4002', nome: 'Complexo Escolar Nº 4002 (Cacuaco Sede)', categoria: 'Ensino Secundário', direcaoId: 'educacao' },
  { id: 'escola-5012', nome: 'Complexo Escolar Nº 5012 (Kikolo)', categoria: 'Ensino Primário e Iº Ciclo', direcaoId: 'educacao' },
  { id: 'escola-5001', nome: 'Escola Primária Nº 5001 (Ndala Muleba)', categoria: 'Ensino Primário', direcaoId: 'educacao' },
  { id: 'escola-dombosco', nome: 'Instituto Politécnico Dom Bosco', categoria: 'Ensino Técnico-Profissional', direcaoId: 'educacao' },
  { id: 'escola-impc', nome: 'Instituto Médio Politécnico de Cacuaco (IMPC)', categoria: 'Ensino Politécnico', direcaoId: 'educacao' },
  { id: 'escola-liceu-4010', nome: 'Liceu de Cacuaco Nº 4010', categoria: 'Ensino Secundário Geral', direcaoId: 'educacao' },

  // 2. SAÚDE
  { id: 'hosp-geral', nome: 'Hospital Municipal de Cacuaco (Sede)', categoria: 'Hospital Municipal', direcaoId: 'saude' },
  { id: 'cs-kicolo', nome: 'Centro de Saúde Materno-Infantil do Kikolo', categoria: 'Materno-Infantil', direcaoId: 'saude' },
  { id: 'cs-mulenvos', nome: 'Centro de Saúde dos Mulenvos de Baixo', categoria: 'Centro de Saúde', direcaoId: 'saude' },
  { id: 'cm-sequele', nome: 'Centro Médico da Cidade do Sequele', categoria: 'Centro Médico', direcaoId: 'saude' },
  { id: 'ps-ceramica', nome: 'Posto de Saúde da Cerâmica', categoria: 'Posto de Saúde', direcaoId: 'saude' },
  { id: 'ps-boa-esperanca', nome: 'Posto de Saúde Comunitário Boa Esperança', categoria: 'Posto de Saúde', direcaoId: 'saude' },

  // 3. TRANSPORTES, TRÁFEGO E MOBILIDADE
  { id: 'terminal-cacuaco', nome: 'Terminal Rodoviário Intermunicipal de Cacuaco', categoria: 'Terminal Rodoviário', direcaoId: 'transportes' },
  { id: 'paragem-kikolo', nome: 'Paragem Central & Terminal de Táxis do Kikolo', categoria: 'Terminal de Táxis', direcaoId: 'transportes' },
  { id: 'terminal-mulenvos', nome: 'Terminal de Autocarros dos Mulenvos de Baixo', categoria: 'Terminal de Passageiros', direcaoId: 'transportes' },
  { id: 'brigada-regulacao-transito', nome: 'Centro Integrado de Gestão e Regulação de Tráfego', categoria: 'Regulação de Trânsito', direcaoId: 'transportes' },
  { id: 'posto-vistoria-veiculos', nome: 'Posto Municipal de Vistoria de Táxis e Candongueiros', categoria: 'Vistoria e Licenciamento', direcaoId: 'transportes' },

  // 4. PROMOÇÃO ECONÓMICA E DESENVOLVIMENTO
  { id: 'mercado-kicolo', nome: 'Mercado Municipal do Kikolo (Feira Grande)', categoria: 'Mercado Municipal', direcaoId: 'promocao' },
  { id: 'mercado-mulenvos', nome: 'Mercado Municipal dos Mulenvos', categoria: 'Mercado Municipal', direcaoId: 'promocao' },
  { id: 'mercado-praia', nome: 'Mercado de Pescado da Praia de Cacuaco', categoria: 'Mercado Municipal', direcaoId: 'promocao' },
  { id: 'mercado-sequele', nome: 'Mercado Municipal da Cidade do Sequele', categoria: 'Mercado Estruturado', direcaoId: 'promocao' },
  { id: 'feira-bela-vista', nome: 'Feira Municipal de Produtos Nacionais da Bela Vista', categoria: 'Feira e Fomento', direcaoId: 'promocao' },
  { id: 'balcao-empreendedor', nome: 'Balcão Municipal do Empreendedor e Cooperativas', categoria: 'Fomento Económico', direcaoId: 'promocao' },

  // 5. FISCALIZAÇÃO E SEGURANÇA COMUNITÁRIA
  { id: 'brigada-fiscal-sede', nome: 'Comando Central de Fiscalização Municipal (Sede)', categoria: 'Comando Geral', direcaoId: 'fiscalizacao' },
  { id: 'posto-fiscal-kikolo', nome: 'Posto Integrado de Fiscalização e Posturas do Kikolo', categoria: 'Posto Setorial', direcaoId: 'fiscalizacao' },
  { id: 'posto-fiscal-mulenvos', nome: 'Delegação Setorial de Fiscalização dos Mulenvos', categoria: 'Delegação Distrital', direcaoId: 'fiscalizacao' },
  { id: 'brigada-fiscal-obras', nome: 'Equipa Especial de Fiscalização de Obras e Posturas Urbanas', categoria: 'Obras e Posturas', direcaoId: 'fiscalizacao' },

  // 6. AGRICULTURA, PECUÁRIA E PESCAS
  { id: 'coop-esperanca-mulenvos', nome: 'Cooperativa Agrícola "Esperança dos Mulenvos"', categoria: 'Cooperativa Agrícola', direcaoId: 'agricultura' },
  { id: 'nucleo-pesca-artesanal', nome: 'Núcleo Central de Pescadores e Armadores de Cacuaco', categoria: 'Núcleo de Pesca', direcaoId: 'agricultura' },
  { id: 'posto-extensao-rural-funda', nome: 'Posto Municipal de Extensão Agrária e Pecuária', categoria: 'Extensão Rural', direcaoId: 'agricultura' },
  { id: 'associacao-horticolas-kikolo', nome: 'Associação de Apoio aos Horticultores do Kikolo', categoria: 'Fomento Agrário', direcaoId: 'agricultura' },

  // 7. AÇÃO SOCIAL, CULTURA, TURISMO, JUVENTUDE E DESPORTOS
  { id: 'casa-cultura-cacuaco', nome: 'Casa Municipal da Cultura de Cacuaco', categoria: 'Centro Cultural', direcaoId: 'social' },
  { id: 'centro-turistico-marco', nome: 'Centro Interpretativo do Marco Histórico de Cacuaco', categoria: 'Património Histórico', direcaoId: 'social' },
  { id: 'pavilhao-multiusos', nome: 'Complexo Polidesportivo Municipal de Cacuaco', categoria: 'Infraestrutura Desportiva', direcaoId: 'social' },
  { id: 'centro-juventude-kikolo', nome: 'Centro Comunitário de Juventude e Ação Social do Kikolo', categoria: 'Juventude e Social', direcaoId: 'social' },

  // 8. AMBIENTE, GESTÃO DE RESÍDUOS E SANEAMENTO
  { id: 'estacao-triagem-residuos', nome: 'Estação de Triagem e Transferência de Resíduos Sede', categoria: 'Gestão de Resíduos', direcaoId: 'ambiente' },
  { id: 'centro-saneamento-kikolo', nome: 'Centro Operacional de Limpeza Urbana e Drenagem do Kikolo', categoria: 'Saneamento Básico', direcaoId: 'ambiente' },
  { id: 'brigada-verde-cacuaco', nome: 'Centro de Educação e Monitorização Ambiental de Cacuaco', categoria: 'Arborização e Ambiente', direcaoId: 'ambiente' },

  // 9. INFRAESTRUTURAS, URBANISMO E HABITAÇÃO
  { id: 'gabinete-tecnico-obras', nome: 'Gabinete Técnico de Obras e Empreitadas Municipais', categoria: 'Gabinete Técnico', direcaoId: 'obras' },
  { id: 'estaleiro-manutencao-vias', nome: 'Estaleiro Municipal de Conservação de Vias e Valas', categoria: 'Estaleiro Operacional', direcaoId: 'obras' },
  { id: 'delegacao-cadastro-terras', nome: 'Delegação Municipal de Planeamento e Cadastro Territorial', categoria: 'Ordenamento Urbano', direcaoId: 'obras' },

  // 10. ENERGIA E ÁGUAS
  { id: 'centro-distribuicao-epal', nome: 'Centro de Distribuição de Água de Cacuaco (EPAL)', categoria: 'Abastecimento de Água', direcaoId: 'energia' },
  { id: 'subestacao-eletrica-ende', nome: 'Subestação de Distribuição Elétrica (ENDE Kikolo)', categoria: 'Rede Elétrica', direcaoId: 'energia' },
  { id: 'posto-chafarizes-comunitarios', nome: 'Unidade Municipal de Monitorização de Chafarizes dos Mulenvos', categoria: 'Águas Comunitárias', direcaoId: 'energia' },

  // 11. COMUNICAÇÃO SOCIAL E IMPRENSA
  { id: 'redacao-portal-municipal', nome: 'Redação Central do Portal Municipal e Assessoria de Imprensa', categoria: 'Imprensa e Redação', direcaoId: 'comunicacao' },
  { id: 'estudio-multimedia-cacuaco', nome: 'Estúdio de Comunicação Multimédia e Transmissões Oficiais', categoria: 'Multimédia Oficial', direcaoId: 'comunicacao' }
];

export const getTodasInstituicoesOptions = (): InstituicaoOption[] => {
  const dynamicInsts = getStoredInstituicoes();
  const optionsMap = new Map<string, InstituicaoOption>();

  // 1. Inserir instituições base estruturadas
  INSTITUICOES_BASE.forEach(i => optionsMap.set(i.id, i));

  // 2. Inserir instituições dinâmicas cadastradas no sistema
  if (Array.isArray(dynamicInsts)) {
    dynamicInsts.forEach((inst: any) => {
      let dir = inst.area_setorial || 'educacao';
      if (inst.categoria === 'escola') dir = 'educacao';
      else if (inst.categoria === 'hospital' || inst.categoria === 'centro_saude' || inst.categoria === 'posto_saude') dir = 'saude';
      else if (inst.categoria === 'mercado' || inst.categoria === 'armazem' || inst.categoria === 'cantina' || inst.categoria === 'feira') dir = 'promocao';
      else if (inst.categoria === 'terminal' || inst.categoria === 'paragem') dir = 'transportes';

      const opt: InstituicaoOption = {
        id: inst.id,
        nome: inst.nome,
        categoria: inst.categoria || 'Unidade Municipal',
        direcaoId: dir
      };
      optionsMap.set(inst.id, opt);
    });
  }

  return Array.from(optionsMap.values());
};

interface AdminUtilizadoresProps {
  onShowFeedback: (msg: string) => void;
  currentUserRole?: string;
  userDirecaoScope?: string;
  currentUserId?: string | number;
  currentUserEmail?: string;
  currentUserName?: string;
  onLogout?: () => void;
}

export const AdminUtilizadores: React.FC<AdminUtilizadoresProps> = ({ 
  onShowFeedback,
  currentUserRole = 'admin_geral',
  userDirecaoScope = 'educacao',
  currentUserId = '1',
  currentUserEmail = 'admin.geral@cacuaco.gov.ao',
  currentUserName = 'Administrador Geral',
  onLogout
}) => {
  const normalizedRole = String(currentUserRole || '').toLowerCase();
  const isAdmin = normalizedRole === 'admin_geral' || normalizedRole === 'admin_auxiliar' || normalizedRole === 'admin' || normalizedRole === 'administrador' || normalizedRole === 'superadmin' || normalizedRole === 'admin_adjunto';
  const isAdjunto = normalizedRole === 'admin_auxiliar' || normalizedRole === 'admin_adjunto';
  const isGeral = normalizedRole === 'admin_geral' || normalizedRole === 'admin' || normalizedRole === 'administrador';
  
  // Apenas o Administrador Geral pode criar novas contas de utilizador. O Adjunto não pode.
  const canCreateAccounts = isGeral;
  const canManageAccounts = isAdmin;
  const [utilizadores, setUtilizadores] = useState<UserAccountItem[]>(() => getStoredUsers());

  const loadUtilizadores = async () => {
    const localUsers = getStoredUsers();
    try {
      const res = await apiListarUtilizadores();
      if (Array.isArray(res) && res.length > 0) {
        const localMap = new Map(localUsers.map(u => [(u.email || '').toLowerCase().trim(), u]));
        const mapped: UserAccountItem[] = res.map((u: any, idx: number) => {
          const cleanEmail = (u.email || '').toLowerCase().trim();
          const localItem = localMap.get(cleanEmail);
          return {
            id: u.id || localItem?.id || (idx + 1),
            nome: u.nome || u.name || localItem?.nome || 'Utilizador',
            email: cleanEmail,
            senha: u.senha || localItem?.senha || 'admin',
            cargo: u.cargo || localItem?.cargo || 'Funcionário Municipal',
            nivel: (u.nivel_acesso || u.nivel || localItem?.nivel || 'operador') as any,
            ambitoTipo: (u.ambito_tipo || u.ambitoTipo || localItem?.ambitoTipo || 'municipio') as any,
            direcaoId: u.direcao_id || u.direcaoId || localItem?.direcaoId,
            direcaoNome: u.direcaoNome || localItem?.direcaoNome,
            areaSetorial: u.areaSetorial || localItem?.areaSetorial,
            instituicoesIds: u.instituicoes_ids || u.instituicoesIds || localItem?.instituicoesIds,
            instituicaoDesignada: u.instituicaoDesignada || localItem?.instituicaoDesignada,
            permissoes: Array.isArray(u.permissoes) ? u.permissoes : (localItem?.permissoes || ['visualizar']),
            modulosAutorizados: u.modulosAutorizados || localItem?.modulosAutorizados || ['todas'],
            status: (u.status || localItem?.status || 'Ativa') as any,
            ultimoAcesso: u.ultimo_acesso || u.ultimoAcesso || localItem?.ultimoAcesso || 'Ativo agora',
            foto: u.foto || localItem?.foto
          };
        });

        // Adicionar utilizadores locais que ainda não estejam na lista remota
        localUsers.forEach(lu => {
          const luEmail = (lu.email || '').toLowerCase().trim();
          if (!mapped.some(m => (m.email || '').toLowerCase().trim() === luEmail)) {
            mapped.push(lu);
          }
        });

        // Garantir que as contas de liderança executiva apareçam sempre
        const hasAdminGeral = mapped.some(u => u.nivel === 'admin_geral' || (u.email && u.email.toLowerCase().includes('admin.geral')));
        const hasAdminAdjunto = mapped.some(u => u.nivel === 'admin_auxiliar' || (u.email && u.email.toLowerCase().includes('admin.adjunto')));

        if (!hasAdminGeral) mapped.unshift(INITIAL_USERS[0]);
        if (!hasAdminAdjunto) mapped.push(INITIAL_USERS[1]);

        setUtilizadores(mapped);
        return;
      }
    } catch (err) {
      console.warn('Falha ao listar utilizadores na base remota:', err);
    }
    setUtilizadores(localUsers);
  };

  useEffect(() => {
    loadUtilizadores();

    // Subscrição em Tempo Real direta ao Cloud Firestore para Utilizadores (Contas)
    const unsub = fsSubscreverUtilizadores((res) => {
      if (Array.isArray(res) && res.length > 0) {
        const localUsers = getStoredUsers();
        const localMap = new Map(localUsers.map(u => [(u.email || '').toLowerCase().trim(), u]));
        const mapped: UserAccountItem[] = res.map((u: any, idx: number) => {
          const cleanEmail = (u.email || '').toLowerCase().trim();
          const localItem = localMap.get(cleanEmail);
          return {
            id: u.id || localItem?.id || (idx + 1),
            nome: u.nome || u.name || localItem?.nome || 'Utilizador',
            email: cleanEmail,
            senha: u.senha || localItem?.senha || 'admin',
            cargo: u.cargo || localItem?.cargo || 'Funcionário Municipal',
            nivel: (u.nivel_acesso || u.nivel || localItem?.nivel || 'operador') as any,
            ambitoTipo: (u.ambito_tipo || u.ambitoTipo || localItem?.ambitoTipo || 'municipio') as any,
            direcaoId: u.direcao_id || u.direcaoId || localItem?.direcaoId,
            direcaoNome: u.direcaoNome || localItem?.direcaoNome,
            areaSetorial: u.areaSetorial || localItem?.areaSetorial,
            instituicoesIds: u.instituicoes_ids || u.instituicoesIds || localItem?.instituicoesIds,
            instituicaoDesignada: u.instituicaoDesignada || localItem?.instituicaoDesignada,
            permissoes: Array.isArray(u.permissoes) ? u.permissoes : (localItem?.permissoes || ['visualizar']),
            modulosAutorizados: u.modulosAutorizados || localItem?.modulosAutorizados || ['todas'],
            status: (u.status || localItem?.status || 'Ativa') as any,
            ultimoAcesso: u.ultimo_acesso || u.ultimoAcesso || localItem?.ultimoAcesso || 'Ativo agora',
            foto: u.foto || localItem?.foto
          };
        });

        const hasAdminGeral = mapped.some(u => u.nivel === 'admin_geral' || (u.email && u.email.toLowerCase().includes('admin.geral')));
        const hasAdminAdjunto = mapped.some(u => u.nivel === 'admin_auxiliar' || (u.email && u.email.toLowerCase().includes('admin.adjunto')));

        if (!hasAdminGeral) mapped.unshift(INITIAL_USERS[0]);
        if (!hasAdminAdjunto) mapped.push(INITIAL_USERS[1]);

        setUtilizadores(mapped);
        saveStoredUsers(mapped);
      }
    });

    const handleUsersChanged = () => {
      loadUtilizadores();
    };
    window.addEventListener('municipal_users_changed', handleUsersChanged);
    return () => {
      unsub();
      window.removeEventListener('municipal_users_changed', handleUsersChanged);
    };
  }, []);

  const [searchTerm, setSearchTerm] = useState('');
  const [filtroNivel, setFiltroNivel] = useState<string>('todos');
  const [filtroAmbito, setFiltroAmbito] = useState<string>('todos');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  
  // Modais
  const [showNovoModal, setShowNovoModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccountItem | null>(null);
  const [showSenhaModal, setShowSenhaModal] = useState<number | string | null>(null);
  const [novaSenhaInput, setNovaSenhaInput] = useState('');
  const [customInstInput, setCustomInstInput] = useState('');

  // Modal de Confirmação Segura de Eliminação de Conta
  const [userToDelete, setUserToDelete] = useState<{
    id: number | string;
    nome: string;
    email: string;
    cargo: string;
    nivel: NivelAcesso;
    direcaoId?: string;
    areaSetorial?: string;
    instituicoesIds?: string[];
    instituicaoDesignada?: string;
    avisoMandato?: string;
  } | null>(null);

  // Formulário de Criação / Edição
  const [formData, setFormData] = useState<{
    nome: string;
    email: string;
    senha: string;
    cargo: string;
    nivel: NivelAcesso;
    ambitoTipo: AmbitoTipo;
    direcaoId: string;
    instituicoesIds: string[];
    permissoes: PermissaoAcao[];
  }>({
    nome: '',
    email: '',
    senha: 'admin',
    cargo: 'Técnico Administrativo',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'educacao',
    instituicoesIds: ['escola-4002'],
    permissoes: ['visualizar', 'criar', 'editar', 'aprovar']
  });

  const countAdminGeral = utilizadores.filter(u => u.nivel === 'admin_geral').length;
  const countAdminAuxiliar = utilizadores.filter(u => u.nivel === 'admin_auxiliar').length;
  const countPendentes = utilizadores.filter(u => u.status === 'Pendente').length;

  // =========================================================================
  // REGRAS DE UNICIDADE MUNICIPAL & INSTITUCIONAL (1 POR DIREÇÃO / 1 POR ESCOLA)
  // =========================================================================

  // Obter titular atual de uma Direção Municipal (Gestor de Direção / Nível 3)
  const getGestorDirecaoTitular = (dirId: string, excludeUserId?: number | string): UserAccountItem | undefined => {
    if (!dirId) return undefined;
    const cleanDir = dirId.trim().toLowerCase();
    return utilizadores.find(u => {
      if (excludeUserId !== undefined && String(u.id) === String(excludeUserId)) return false;
      // Mandato revogado ou conta desativada desocupa a direção
      if (u.status === 'Desativada' || (u.status as string) === 'Revogada') return false;
      const isGestorDir = u.nivel === 'gestor_direcao' || u.nivel === 'gestor_institucional';
      if (!isGestorDir) return false;
      const uDir = (u.direcaoId || u.areaSetorial || '').trim().toLowerCase();
      return uDir === cleanDir;
    });
  };

  // Obter titular atual de uma Instituição / Escola (Gestor de Instituição / Nível 4)
  const getGestorInstituicaoTitular = (instIdOrName: string, excludeUserId?: number | string): UserAccountItem | undefined => {
    if (!instIdOrName) return undefined;
    const cleanTarget = instIdOrName.trim().toLowerCase();
    return utilizadores.find(u => {
      if (excludeUserId !== undefined && String(u.id) === String(excludeUserId)) return false;
      if (u.status === 'Desativada' || (u.status as string) === 'Revogada') return false;
      const isGestorInst = (
        u.nivel === 'coordenador_instituicao' ||
        (u.nivel as string) === 'gestor_instituicao' ||
        (u.nivel as string) === 'director' ||
        (u.nivel as string) === 'ROLE_DIRECTOR' ||
        (u.nivel as string) === 'ponto_focal_instituicao'
      );
      if (!isGestorInst) return false;
      const ids = u.instituicoesIds || (u.instituicaoDesignada ? [u.instituicaoDesignada] : []);
      return ids.some(id => id.trim().toLowerCase() === cleanTarget);
    });
  };

  // Obter primeira Direção que esteja vaga (sem Gestor de Direção)
  const getPrimeiraDirecaoLivre = (excludeUserId?: number | string): string => {
    const livre = LISTA_DIRECOES_MUNICIPAIS.find(d => !getGestorDirecaoTitular(d.id, excludeUserId));
    return livre ? livre.id : LISTA_DIRECOES_MUNICIPAIS[0].id;
  };

  // Lógica quando o Nível muda no Formulário
  const handleNivelChange = (novoNivel: NivelAcesso) => {
    let newAmbito: AmbitoTipo = formData.ambitoTipo;
    let newPerms: PermissaoAcao[] = [...formData.permissoes];
    let newDirecaoId = formData.direcaoId;
    let newInsts = [...formData.instituicoesIds];

    if (novoNivel === 'admin_geral') {
      newAmbito = 'municipio';
      newPerms = ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'];
    } else if (novoNivel === 'admin_auxiliar') {
      newAmbito = 'municipio';
      newPerms = ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'];
    } else if (novoNivel === 'gestor_institucional' || novoNivel === 'gestor_direcao') {
      newAmbito = 'direcao';
      newPerms = ['visualizar', 'criar', 'editar', 'aprovar'];
      // Se a direção atual já tiver titular, seleciona automaticamente uma vaga disponível
      const titularAtual = getGestorDirecaoTitular(newDirecaoId, editingUser?.id);
      if (titularAtual) {
        newDirecaoId = getPrimeiraDirecaoLivre(editingUser?.id);
      }
    } else if (
      novoNivel === 'coordenador_instituicao' ||
      (novoNivel as string) === 'ROLE_DIRECTOR' || 
      (novoNivel as string) === 'director' || 
      (novoNivel as string) === 'ponto_focal_instituicao' || 
      (novoNivel as string) === 'ROLE_INSTITUTION_FOCAL_POINT' || 
      (novoNivel as string) === 'gestor_instituicao'
    ) {
      newAmbito = 'instituicao';
      newPerms = ['visualizar', 'editar'];
      // Atribuição de 1 unidade para o Coordenador / Ponto Focal da Instituição
      const allOpts = getTodasInstituicoesOptions();
      const instsDessaDir = allOpts.filter(i => i.direcaoId === newDirecaoId || (newDirecaoId === 'promocao' && i.direcaoId === 'comercio'));
      const instLivre = instsDessaDir.find(i => !getGestorInstituicaoTitular(i.id, editingUser?.id));
      newInsts = instLivre ? [instLivre.id] : (instsDessaDir.length > 0 ? [instsDessaDir[0].id] : []);
    } else if ((novoNivel as string) === 'operador_institucional' || (novoNivel as string) === 'operador') {
      newAmbito = 'instituicao';
      newPerms = ['visualizar', 'editar'];
    } else if (novoNivel === 'atendimento_municipe' || novoNivel === 'atendente') {
      newAmbito = formData.ambitoTipo === 'direcao' ? 'direcao' : 'municipio';
      newPerms = ['visualizar', 'criar', 'editar'];
    } else if (novoNivel === 'gestor_conteudo') {
      newAmbito = 'municipio';
      newPerms = ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'];
    } else if (novoNivel === 'visualizador') {
      newAmbito = formData.ambitoTipo === 'direcao' ? 'direcao' : 'municipio';
      newPerms = ['visualizar'];
    }

    setFormData(prev => ({
      ...prev,
      nivel: novoNivel,
      ambitoTipo: newAmbito,
      direcaoId: newDirecaoId,
      instituicoesIds: newInsts,
      permissoes: newPerms
    }));
  };

  // Alternar permissão individual
  const togglePermissao = (pId: PermissaoAcao) => {
    if (formData.nivel === 'visualizador') {
      return;
    }
    if (pId === 'visualizar') {
      return;
    }

    setFormData(prev => {
      const exists = prev.permissoes.includes(pId);
      const updated = exists ? prev.permissoes.filter(p => p !== pId) : [...prev.permissoes, pId];
      return { ...prev, permissoes: updated };
    });
  };

  // Alternar instituição na seleção
  const toggleInstituicao = (instId: string) => {
    // Para Coordenador de Instituição (Coordenador, Gestor de Instituição e Operador - Tudo em Um):
    // Regra estrita: Responsável por uma ÚNICA instituição e não mais.
    const isCoordenadorPerfil = (
      formData.nivel === 'coordenador_instituicao' ||
      (formData.nivel as string) === 'gestor_instituicao' ||
      (formData.nivel as string) === 'operador_institucional' ||
      (formData.nivel as string) === 'operador' ||
      (formData.nivel as string) === 'ponto_focal_instituicao' ||
      (formData.nivel as string) === 'director' ||
      formData.ambitoTipo === 'instituicao'
    );

    if (isCoordenadorPerfil) {
      const titularAtual = getGestorInstituicaoTitular(instId, editingUser?.id);
      if (titularAtual) {
        const instObj = INSTITUICOES_BASE.find(i => i.id === instId);
        const instNome = instObj?.nome || instId;
        alert(
          `REGRA DE UNICIDADE INSTITUCIONAL:\n\nA escola/instituição "${instNome}" já possui um Coordenador Titular nomeado:\n${titularAtual.nome} (${titularAtual.cargo})\n\nDe acordo com a orgânica municipal, cada instituição só pode ter 1 único Coordenador Responsável e cada Coordenador responde por uma única instituição e não mais.`
        );
        return;
      }
      // Seleção exclusiva de 1 instituição (responsável por uma única instituição e não mais)
      setFormData(prev => {
        const alreadySel = prev.instituicoesIds.includes(instId);
        return {
          ...prev,
          instituicoesIds: alreadySel ? [] : [instId]
        };
      });
      return;
    }

    // Para outros níveis: seleção múltipla normal
    setFormData(prev => {
      const exists = prev.instituicoesIds.includes(instId);
      const updated = exists ? prev.instituicoesIds.filter(i => i !== instId) : [...prev.instituicoesIds, instId];
      return { ...prev, instituicoesIds: updated };
    });
  };

  // Adicionar instituição personalizada que não conste na lista padrão
  const handleAddCustomInst = () => {
    const trimmed = customInstInput.trim();
    if (!trimmed) return;
    const isCoordenadorPerfil = formData.nivel === 'coordenador_instituicao' || formData.ambitoTipo === 'instituicao';
    if (isCoordenadorPerfil) {
      setFormData(prev => ({
        ...prev,
        instituicoesIds: [trimmed]
      }));
    } else {
      if (!formData.instituicoesIds.includes(trimmed)) {
        setFormData(prev => ({
          ...prev,
          instituicoesIds: [...prev.instituicoesIds, trimmed]
        }));
      }
    }
    setCustomInstInput('');
  };

  // Submeter novo utilizador
  const handleCriarUtilizador = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome.trim() || !formData.email.trim() || !formData.senha.trim()) {
      alert('Por favor preencha todos os campos obrigatórios.');
      return;
    }

    if (!isGeral) {
      alert('AÇÃO BLOQUEADA: Apenas o Administrador Geral (Admin Geral) tem permissão para criar novas contas de utilizador. O Administrador-Adjunto não possui esta competência.');
      return;
    }

    // Regra Municipal: Cada Direção só pode ter 1 Gestor Titular ativo
    if (formData.nivel === 'gestor_direcao' || formData.nivel === 'gestor_institucional') {
      const titularAtual = getGestorDirecaoTitular(formData.direcaoId);
      if (titularAtual) {
        const dirNome = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === formData.direcaoId)?.nome || formData.direcaoId;
        alert(`AÇÃO BLOQUEADA: A "${dirNome}" já possui um Gestor Titular em funções (${titularAtual.nome} - ${titularAtual.email}).\n\nConforme as regras institucionais, cada Direção Municipal só pode ter um único Gestor de Direção. Para registar um novo gestor nesta pasta, o mandato do titular atual deve ser formalmente revogado.`);
        return;
      }
    }

    // Regra Municipal: Coordenador de Instituição é responsável por UMA ÚNICA instituição e não mais
    const isCoordenadorCriar = (
      formData.nivel === 'coordenador_instituicao' ||
      (formData.nivel as string) === 'gestor_instituicao' ||
      (formData.nivel as string) === 'operador_institucional' ||
      (formData.nivel as string) === 'operador' ||
      (formData.nivel as string) === 'ponto_focal_instituicao' ||
      formData.ambitoTipo === 'instituicao'
    );

    if (isCoordenadorCriar) {
      if (!formData.instituicoesIds || formData.instituicoesIds.length === 0) {
        alert('AÇÃO BLOQUEADA: É obrigatório selecionar uma instituição para o Coordenador de Instituição.');
        return;
      }
      if (formData.instituicoesIds.length > 1) {
        alert('AÇÃO BLOQUEADA: Regra Institucional Municipal:\nO Coordenador de Instituição (Coordenador, Gestor e Operador - Tudo em Um) é responsável por UMA ÚNICA instituição e não mais.');
        return;
      }
      const titularAtual = getGestorInstituicaoTitular(formData.instituicoesIds[0]);
      if (titularAtual) {
        const instObj = INSTITUICOES_BASE.find(i => i.id === formData.instituicoesIds[0]);
        const instNome = instObj?.nome || formData.instituicoesIds[0];
        alert(`AÇÃO BLOQUEADA: A instituição "${instNome}" já possui um Coordenador Responsável nomeado (${titularAtual.nome} - ${titularAtual.email}). Cada instituição só pode ter 1 titular.`);
        return;
      }
    }

    const cleanEmail = formData.email.trim().toLowerCase();
    const userId = `user_${cleanEmail.replace(/[^a-z0-9_-]/g, '_')}`;

    try {
      await apiData.saveUser({
        id: userId,
        nome: formData.nome.trim(),
        email: cleanEmail,
        senha: formData.senha,
        cargo: formData.cargo.trim(),
        nivel: formData.nivel,
        ambitoTipo: formData.ambitoTipo,
        direcaoId: (formData.ambitoTipo === 'direcao' || formData.ambitoTipo === 'instituicao') ? formData.direcaoId : undefined,
        instituicoesIds: formData.ambitoTipo === 'instituicao' ? formData.instituicoesIds.slice(0, 1) : undefined,
        permissoes: formData.nivel === 'visualizador' ? ['visualizar'] : formData.permissoes,
        status: 'Ativa'
      });

      setShowNovoModal(false);
      onShowFeedback(`Utilizador "${formData.nome}" registado e sincronizado na base de dados com sucesso!`);
    } catch (err: any) {
      alert(`Erro ao criar utilizador: ${err?.message || 'Falha de comunicação com o servidor'}`);
    }
  };

  // Abrir Modal de Edição
  const handleOpenEdit = (u: UserAccountItem) => {
    const isTargetAdminGeral = u.nivel === 'admin_geral';
    const isSelf = (currentUserId && String(u.id) === String(currentUserId)) ||
                   (currentUserEmail && u.email.toLowerCase() === currentUserEmail.toLowerCase()) ||
                   (isGeral && isTargetAdminGeral);

    // Regra: O Admin Adjunto não pode editar a conta do Admin Geral
    if (isAdjunto && isTargetAdminGeral) {
      alert('AÇÃO BLOQUEADA: O Administrador-Adjunto não tem permissão para editar a conta do Administrador Geral.');
      return;
    }

    // Regra: Apenas Administradores podem editar utilizadores
    if (!isAdmin) {
      alert('AÇÃO BLOQUEADA: O seu perfil não possui permissão para editar utilizadores.');
      return;
    }

    setEditingUser(u);
    setFormData({
      nome: u.nome,
      email: u.email,
      senha: u.senha || 'admin',
      cargo: u.cargo,
      nivel: u.nivel,
      ambitoTipo: u.ambitoTipo || (u.instituicaoDesignada ? 'instituicao' : u.areaSetorial ? 'direcao' : 'municipio'),
      direcaoId: u.direcaoId || (u.areaSetorial ? u.areaSetorial.toLowerCase() : 'educacao'),
      instituicoesIds: u.instituicoesIds && u.instituicoesIds.length > 0 ? (u.ambitoTipo === 'instituicao' || u.nivel === 'coordenador_instituicao' ? [u.instituicoesIds[0]] : u.instituicoesIds) : (u.instituicaoDesignada ? [u.instituicaoDesignada] : ['escola-4002']),
      permissoes: u.permissoes && Array.isArray(u.permissoes) && u.permissoes.length > 0 && typeof u.permissoes[0] === 'string' && ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'].includes(u.permissoes[0]) 
        ? (u.permissoes as PermissaoAcao[]) 
        : ['visualizar', 'criar', 'editar']
    });
  };

  // Salvar Edição
  const handleSalvarEdicao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    // Regra Municipal: Cada Direção só pode ter 1 Gestor Titular ativo
    if (formData.nivel === 'gestor_direcao' || formData.nivel === 'gestor_institucional') {
      const titularAtual = getGestorDirecaoTitular(formData.direcaoId, editingUser.id);
      if (titularAtual) {
        const dirNome = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === formData.direcaoId)?.nome || formData.direcaoId;
        alert(`AÇÃO BLOQUEADA: A "${dirNome}" já possui um Gestor Titular em funções (${titularAtual.nome} - ${titularAtual.email}).\n\nConforme as regras institucionais, cada Direção Municipal só pode ter um único Gestor de Direção. Para atribuir esta pasta, o mandato do titular atual deve ser formalmente revogado.`);
        return;
      }
    }

    // Regra Municipal: Coordenador de Instituição é responsável por UMA ÚNICA instituição e não mais
    const isCoordenadorEditar = (
      formData.nivel === 'coordenador_instituicao' ||
      (formData.nivel as string) === 'gestor_instituicao' ||
      (formData.nivel as string) === 'operador_institucional' ||
      (formData.nivel as string) === 'operador' ||
      (formData.nivel as string) === 'ponto_focal_instituicao' ||
      formData.ambitoTipo === 'instituicao'
    );

    if (isCoordenadorEditar) {
      if (!formData.instituicoesIds || formData.instituicoesIds.length === 0) {
        alert('AÇÃO BLOQUEADA: É obrigatório selecionar uma instituição para o Coordenador de Instituição.');
        return;
      }
      if (formData.instituicoesIds.length > 1) {
        alert('AÇÃO BLOQUEADA: Regra Institucional Municipal:\nO Coordenador de Instituição (Coordenador, Gestor e Operador - Tudo em Um) é responsável por UMA ÚNICA instituição e não mais.');
        return;
      }
      const titularAtual = getGestorInstituicaoTitular(formData.instituicoesIds[0], editingUser.id);
      if (titularAtual) {
        const instObj = INSTITUICOES_BASE.find(i => i.id === formData.instituicoesIds[0]);
        const instNome = instObj?.nome || formData.instituicoesIds[0];
        alert(`AÇÃO BLOQUEADA: A instituição "${instNome}" já possui um Coordenador Responsável nomeado (${titularAtual.nome} - ${titularAtual.email}). Cada instituição só pode ter 1 titular.`);
        return;
      }
    }

    await apiData.updateUser(editingUser.id, {
      nome: formData.nome.trim(),
      email: formData.email.trim().toLowerCase(),
      senha: formData.senha,
      cargo: formData.cargo.trim(),
      nivel: formData.nivel,
      ambitoTipo: formData.ambitoTipo,
      direcaoId: (formData.ambitoTipo === 'direcao' || formData.ambitoTipo === 'instituicao') ? formData.direcaoId : undefined,
      instituicoesIds: formData.ambitoTipo === 'instituicao' ? formData.instituicoesIds.slice(0, 1) : undefined,
      permissoes: formData.nivel === 'visualizador' ? ['visualizar'] : formData.permissoes,
      foto: editingUser.foto
    });

    setEditingUser(null);
    onShowFeedback(`Conta de "${formData.nome}" atualizada com sucesso!`);
  };


  // Aprovar Conta Pendente
  const handleAprovarConta = async (id: number | string, nome: string) => {
    await apiData.updateUser(id, { status: 'Ativa', ultimoAcesso: 'Aprovada hoje' });
    onShowFeedback(`Conta de "${nome}" foi APROVADA e ativada.`);
  };

  // Alternar Bloqueio / Ativação
  const handleToggleStatus = async (id: number | string, currentStatus: UserAccountStatus) => {
    const targetUser = utilizadores.find(u => String(u.id) === String(id));
    if (!targetUser) return;

    if (targetUser.nivel === 'admin_geral') {
      alert('AÇÃO BLOQUEADA: Não é permitido desativar ou bloquear a conta do Administrador Geral!');
      return;
    }

    if (!isAdmin) {
      alert('AÇÃO BLOQUEADA: Apenas Administradores têm permissão para alterar o estado das contas.');
      return;
    }

    let novoStatus: UserAccountStatus = 'Ativa';
    if (currentStatus === 'Ativa') novoStatus = 'Bloqueada';
    else if (currentStatus === 'Bloqueada') novoStatus = 'Desativada';
    else novoStatus = 'Ativa';

    await apiData.updateUser(id, { status: novoStatus });
    onShowFeedback(`Estado da conta de ${targetUser.nome} alterado para "${novoStatus}".`);
  };

  // Solicitar Eliminação de Utilizador (Abre Modal de Confirmação Seguro)
  const handleRequestEliminar = (u: UserAccountItem) => {
    const isTargetAdminGeral = u.nivel === 'admin_geral';
    const isTargetAdjunto = u.nivel === 'admin_auxiliar';
    const isSelf = (currentUserId && String(u.id) === String(currentUserId)) ||
                   (currentUserEmail && u.email.toLowerCase() === currentUserEmail.toLowerCase()) ||
                   (isGeral && isTargetAdminGeral) ||
                   (isAdjunto && isTargetAdjunto);

    // Regra Institucional: Ninguém pode eliminar a sua própria conta
    if (isSelf) {
      onShowFeedback('AÇÃO BLOQUEADA: Não é permitido auto-eliminar a sua própria conta.');
      return;
    }

    // Regra 1: Administrador-Adjunto NÃO pode eliminar a conta do Administrador Geral
    if (isAdjunto && isTargetAdminGeral) {
      onShowFeedback('AÇÃO BLOQUEADA: O Administrador-Adjunto não tem autorização para eliminar a conta do Administrador Geral.');
      return;
    }

    // Regra 2: Apenas Administradores (Geral e Adjunto) podem eliminar contas
    if (!isAdmin) {
      onShowFeedback('AÇÃO BLOQUEADA: O seu perfil não possui permissão para eliminar contas no sistema.');
      return;
    }

    const dirId = u.direcaoId || (u.areaSetorial ? u.areaSetorial.toLowerCase() : '');
    const dirNome = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === dirId)?.nome || u.areaSetorial || 'Direção';
    let avisoMandato = '';

    if (isTargetAdjunto) {
      avisoMandato = `Está a eliminar a conta do Administrador-Adjunto Municipal (${u.nome}). Esta ação revogará todos os privilégios executivos desta conta na administração.`;
    } else if (u.nivel === 'gestor_direcao' || u.nivel === 'gestor_institucional') {
      avisoMandato = `Ao eliminar esta conta, o cargo de GESTOR DE DIREÇÃO da pasta "${dirNome}" ficará VAGO no sistema, permitindo a nomeação de um novo titular.`;
    } else if ((u.nivel as string) === 'gestor_instituicao') {
      const instId = u.instituicoesIds?.[0] || u.instituicaoDesignada || '';
      const instNome = INSTITUICOES_BASE.find(i => i.id === instId)?.nome || instId || 'Escola / Unidade';
      avisoMandato = `Ao eliminar esta conta, a vaga de GESTOR TITULAR (Diretor) da "${instNome}" ficará VAGA no sistema, permitindo a nomeação de um novo gestor.`;
    }

    setUserToDelete({
      id: u.id,
      nome: u.nome,
      email: u.email,
      cargo: u.cargo,
      nivel: u.nivel,
      direcaoId: u.direcaoId,
      areaSetorial: u.areaSetorial,
      instituicoesIds: u.instituicoesIds,
      instituicaoDesignada: u.instituicaoDesignada,
      avisoMandato
    });
  };

  // Confirmação Efetiva de Eliminação de Utilizador
  const handleConfirmarEliminacao = async () => {
    if (!userToDelete) return;

    const { id, nome, email, nivel, direcaoId, areaSetorial } = userToDelete;
    const dirId = direcaoId || (areaSetorial ? areaSetorial.toLowerCase() : '');
    const dirNome = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === dirId)?.nome || areaSetorial || 'Direção';

    // 1. Remover do Firestore e emitir atualização em tempo real
    await apiData.deleteUser(email || id);

    // 2. Fechar modal de confirmação
    setUserToDelete(null);

    if (nivel === 'admin_auxiliar') {
      onShowFeedback(`Conta do Administrador-Adjunto "${nome}" eliminada pelo Administrador Geral.`);
    } else if (nivel === 'gestor_direcao' || nivel === 'gestor_institucional') {
      onShowFeedback(`Conta de "${nome}" eliminada com sucesso. O cargo de Gestor da Direção de ${dirNome} ficou disponível para nova nomeação.`);
    } else if ((nivel as string) === 'gestor_instituicao') {
      onShowFeedback(`Conta de "${nome}" eliminada com sucesso. A vaga de Gestor Titular (Diretor) ficou disponível para nova nomeação.`);
    } else {
      onShowFeedback(`Conta de "${nome}" eliminada permanentemente do sistema.`);
    }
  };

  // Filtragem de Utilizadores na Tabela
  const filteredUtilizadores = utilizadores.filter(u => {
    // Isolamento estrito de dados por perfil
    // Gestor de Direção (N3): vê apenas utilizadores da sua Direção (N4, N5, N8 da Direção)
    if (currentUserRole === 'gestor_institucional' || currentUserRole === 'gestor_direcao') {
      const isMyDir = u.direcaoId === userDirecaoScope || (u.areaSetorial && u.areaSetorial.toLowerCase() === userDirecaoScope);
      const isMyRoleAllowed = ['ROLE_DIRECTOR', 'director', 'ponto_focal_instituicao', 'ROLE_INSTITUTION_FOCAL_POINT', 'gestor_instituicao', 'operador_institucional', 'operador', 'visualizador', 'gestor_institucional', 'gestor_direcao'].includes(u.nivel);
      if (!isMyDir || !isMyRoleAllowed) return false;
    }

    const matchesSearch = 
      u.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.cargo.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesNivel = filtroNivel === 'todos' || 
      (filtroNivel === 'coordenador_instituicao' || filtroNivel === 'ponto_focal_instituicao' || filtroNivel === 'ROLE_DIRECTOR'
        ? (u.nivel === 'coordenador_instituicao' || (u.nivel as string) === 'ROLE_DIRECTOR' || (u.nivel as string) === 'director' || (u.nivel as string) === 'ponto_focal_instituicao' || (u.nivel as string) === 'ROLE_INSTITUTION_FOCAL_POINT' || (u.nivel as string) === 'gestor_instituicao' || (u.nivel as string) === 'operador_institucional' || (u.nivel as string) === 'operador')
        : (filtroNivel === 'gestor_institucional' || filtroNivel === 'gestor_direcao'
            ? (u.nivel === 'gestor_institucional' || u.nivel === 'gestor_direcao')
            : u.nivel === filtroNivel));
    const matchesAmbito = filtroAmbito === 'todos' || u.ambitoTipo === filtroAmbito;
    const matchesStatus = filtroStatus === 'todos' || u.status === filtroStatus;

    return matchesSearch && matchesNivel && matchesAmbito && matchesStatus;
  });

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: utilizadoresPaginados,
    startIndex,
    endIndex
  } = usePagination(filteredUtilizadores, { initialPageSize: 10 });

  // Modal para Parametrização de Acesso do Visualizador pelo Gestor de Direção
  const [visualizadorConfigModal, setVisualizadorConfigModal] = useState<UserAccountItem | null>(null);
  const [tempModulosAutorizados, setTempModulosAutorizados] = useState<string[]>([]);

  const handleOpenVisualizadorConfig = (u: UserAccountItem) => {
    setVisualizadorConfigModal(u);
    setTempModulosAutorizados(u.modulosAutorizados || ['escolas', 'noticias', 'servicos_guias']);
  };

  const toggleModuloAutorizado = (moduloKey: string) => {
    setTempModulosAutorizados(prev => 
      prev.includes(moduloKey) ? prev.filter(m => m !== moduloKey) : [...prev, moduloKey]
    );
  };

  const handleSalvarModulosVisualizador = () => {
    if (!visualizadorConfigModal) return;
    updateStoredUser(visualizadorConfigModal.id, {
      modulosAutorizados: tempModulosAutorizados
    });
    onShowFeedback(`Permissões de consulta do Visualizador "${visualizadorConfigModal.nome}" atualizadas com sucesso!`);
    setVisualizadorConfigModal(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* PENDÊNCIAS DE APROVAÇÃO (SE HOUVER - APENAS ADMINS) */}
      {isAdmin && countPendentes > 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 p-4 rounded-2xl shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Contas Pendentes de Autorização ({countPendentes})</span>
            </div>
            <span className="text-[10px] text-amber-700 font-mono">Requer Despacho do Administrador Geral</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {utilizadores.filter(u => u.status === 'Pendente').map(pend => {
              const isPendSelf = (currentUserId && String(pend.id) === String(currentUserId)) ||
                                 (currentUserEmail && pend.email.toLowerCase() === currentUserEmail.toLowerCase());

              return (
                <div key={pend.id} className="bg-white p-3 rounded-xl border border-amber-200 flex items-center justify-between gap-3 shadow-2xs">
                  <div>
                    <p className="font-bold text-xs text-slate-900">{pend.nome}</p>
                    <p className="text-[10px] text-slate-500">{pend.email} • {pend.cargo}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-50 text-[#1054A3] border border-blue-100">
                        {getNivelLabel(pend.nivel, pend.direcaoId, pend.instituicoesIds, pend.instituicaoDesignada, pend.cargo)}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-slate-100 text-slate-600">
                        {getAmbitoLabel(pend.ambitoTipo, pend.direcaoId, pend.instituicoesIds)}
                      </span>
                    </div>
                  </div>

                  {/* Apenas o Administrador Geral pode aprovar, e NUNCA a sua própria conta */}
                  {isGeral && !isPendSelf && (
                    <button
                      onClick={() => handleAprovarConta(pend.id, pend.nome)}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs flex items-center gap-1 shadow-xs cursor-pointer shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Aprovar
                    </button>
                  )}

                  {isPendSelf && (
                    <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-lg shrink-0">
                      Aguardando validação superior
                    </span>
                  )}

                  {isAdjunto && !isPendSelf && (
                    <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg shrink-0">
                      Requer despacho do Admin Geral
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CABEÇALHO DO MÓDULO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 border border-slate-200 rounded-xl shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1054A3]" />
            <h3 className="text-sm font-bold text-[#1054A3] uppercase tracking-wide">
              {isAdmin ? 'Gestão de Utilizadores & Segurança' : 'Lista de Funcionários & Utilizadores do Portal'}
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isAdmin 
              ? 'Controlo de contas, cargos e acessos aos módulos da administração municipal.'
              : 'Diretório e consulta de servidores públicos, técnicos e colaboradores registados no Portal Municipal de Cacuaco.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {canCreateAccounts && (
            <button
              onClick={() => {
                setFormData({
                  nome: '',
                  email: '',
                  senha: '',
                  cargo: '',
                  nivel: 'coordenador_instituicao',
                  ambitoTipo: 'direcao',
                  direcaoId: 'educacao',
                  instituicoesIds: [],
                  permissoes: ['visualizar', 'criar', 'editar']
                });
                setShowNovoModal(true);
              }}
              className="px-4 py-2.5 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0 transition-all"
            >
              <UserPlus className="w-4 h-4 text-amber-300" />
              <span>Criar Utilizador</span>
            </button>
          )}

          {!isAdmin && (
            <span className="text-[11px] font-bold text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-slate-500" />
              <span>Modo Consulta</span>
            </span>
          )}
        </div>
      </div>

      {/* BARRA DE PESQUISA & FILTROS MULTIDIMENSIONAIS */}
      <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-4 relative">
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por nome, cargo ou e-mail..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="sm:col-span-3">
          <select
            value={filtroNivel}
            onChange={(e) => setFiltroNivel(e.target.value)}
            className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="todos">Todas as Funções ({utilizadores.length})</option>
            <option value="admin_geral">Administrador Geral</option>
            <option value="admin_auxiliar">Administrador-Adjunto</option>
            <option value="gestor_institucional">Direção Municipal</option>
            <option value="coordenador_instituicao">Coordenação de Instituição / Escola</option>
            <option value="atendimento_municipe">Atendente Geral (Balcão Único)</option>
            <option value="gestor_conteudo">Gestor de Conteúdo</option>
            <option value="visualizador">Visualizador</option>
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={filtroAmbito}
            onChange={(e) => setFiltroAmbito(e.target.value)}
            className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="todos">Todos os Âmbitos</option>
            <option value="municipio">Âmbito: Município Inteiro</option>
            <option value="direcao">Âmbito: Direção Municipal</option>
            <option value="instituicao">Âmbito: Instituições Específicas</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="todos">Todos os Estados</option>
            <option value="Ativa">Ativa</option>
            <option value="Pendente">Pendente</option>
            <option value="Bloqueada">Bloqueada</option>
            <option value="Desativada">Desativada</option>
          </select>
        </div>
      </div>

      {/* FORMULÁRIO DE CRIAÇÃO / EDIÇÃO MODAL RESPONSIVO */}
      {(showNovoModal || editingUser) && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4">
          <form 
            onSubmit={editingUser ? handleSalvarEdicao : handleCriarUtilizador} 
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-150 overflow-hidden"
          >
            {/* Cabeçalho Fixo */}
            <div className="flex justify-between items-center px-5 py-3.5 border-b border-slate-100 bg-white shrink-0">
              <div className="flex items-center gap-2">
                {editingUser ? <Edit3 className="w-5 h-5 text-[#1054A3]" /> : <UserPlus className="w-5 h-5 text-[#1054A3]" />}
                <h4 className="text-sm font-bold text-slate-900">
                  {editingUser ? `Editar Conta de ${editingUser.nome}` : 'Registar Novo Utilizador Municipal'}
                </h4>
              </div>
              <button 
                type="button" 
                onClick={() => { setShowNovoModal(false); setEditingUser(null); }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Conteúdo com Scroll Suave */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* 1. DADOS DE IDENTIFICAÇÃO */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Nome Completo *</label>
                  <input 
                    type="text" 
                    value={formData.nome}
                    onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                    placeholder="Ex: Dra. Ana Francisca"
                    required
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">E-mail Institucional *</label>
                  <input 
                    type="email" 
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="ana.francisca@cacuaco.gov.ao"
                    required
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Cargo / Função Profissional *</label>
                  <input 
                    type="text" 
                    value={formData.cargo}
                    onChange={(e) => setFormData(prev => ({ ...prev, cargo: e.target.value }))}
                    placeholder="Ex: Director Municipal / Assistente Técnico"
                    required
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>

                {!editingUser && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Palavra-passe Inicial *</label>
                    <input 
                      type="password" 
                      value={formData.senha}
                      onChange={(e) => setFormData(prev => ({ ...prev, senha: e.target.value }))}
                      placeholder="••••••••"
                      required
                      className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* 2. FUNÇÃO INSTITUCIONAL */}
              <div className="bg-slate-50/80 p-3.5 sm:p-4 border border-slate-200/80 rounded-xl space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-900 uppercase mb-1">
                    1. Função / Cargo Institucional *
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Define a autoridade e as regras de responsabilidade institucional do utilizador.
                  </p>
                  <select 
                    value={formData.nivel}
                    onChange={(e) => handleNivelChange(e.target.value as NivelAcesso)}
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-800 focus:border-blue-600 focus:outline-none cursor-pointer"
                  >
                    {currentUserRole === 'admin_geral' && (
                      <option value="admin_geral">Administrador Geral</option>
                    )}
                    {currentUserRole === 'admin_geral' && (
                      <option value="admin_auxiliar">Administrador-Adjunto</option>
                    )}
                    <option value="gestor_institucional">Direção Municipal (Diretor Setorial)</option>
                    <option value="coordenador_instituicao">Coordenação de Instituição / Escola</option>
                    <option value="atendimento_municipe">Atendente Geral (Balcão Único)</option>
                    <option value="gestor_conteudo">Gestor de Conteúdo</option>
                    <option value="visualizador">Visualizador (Auditor / Consulta)</option>
                  </select>

                  {/* Resumo Sucinto da Atribuição */}
                  {(() => {
                    const info = getNivelInfo(formData.nivel);
                    return (
                      <div className="mt-2 px-3 py-2 rounded-xl bg-blue-50/70 border border-blue-100 flex items-center justify-between text-xs gap-3">
                        <p className="text-slate-700 text-[11px] leading-snug">
                          <strong className="text-slate-900">Atribuição Institucional:</strong> {info.funcao}
                        </p>
                      </div>
                    );
                  })()}
                </div>

                {/* 3. CONCEITO 2: ÂMBITO & DIRECÇÃO MUNICIPAL */}
                <div className="pt-2.5 border-t border-slate-200 space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-900 uppercase mb-0.5">
                      2. Âmbito & Jurisdição Operacional *
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Define a abrangência de atuação e a vinculação oficial do utilizador.
                    </p>
                  </div>

                  {/* CASO A: ATENDENTE (NÍVEL 6) e VISUALIZADOR (NÍVEL 8) - Seleção Clara: Geral vs. Por Direção */}
                  {(formData.nivel === 'atendimento_municipe' || formData.nivel === 'atendente' || formData.nivel === 'visualizador') && (
                    <div className="p-3 bg-blue-50/60 border border-blue-100 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-900">
                          {formData.nivel === 'visualizador' ? 'Tipo de Visualização' : 'Modalidade de Atendimento no Balcão'}
                        </label>
                        <span className="text-[10px] font-bold text-blue-700 bg-white px-2 py-0.5 rounded-md border border-blue-200">
                          {formData.ambitoTipo === 'municipio' ? 'Âmbito Geral' : 'Por Direção Setorial'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, ambitoTipo: 'municipio' }))}
                          className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer flex items-center gap-2.5 ${
                            formData.ambitoTipo === 'municipio'
                              ? 'bg-[#1054A3] text-white border-[#1054A3] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <Landmark className="w-4 h-4 shrink-0" />
                          <div className="truncate">
                            <p className="font-bold leading-tight truncate">
                              {formData.nivel === 'visualizador' ? 'Visualizador Geral' : 'Atendente Geral'}
                            </p>
                            <span className="text-[10px] opacity-85 block truncate">
                              {formData.nivel === 'visualizador' ? 'Município Inteiro (Geral)' : 'Balcão Único Central (todos os setores)'}
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, ambitoTipo: 'direcao' }))}
                          className={`p-2.5 rounded-xl border text-left text-xs font-semibold transition-all cursor-pointer flex items-center gap-2.5 ${
                            formData.ambitoTipo === 'direcao'
                              ? 'bg-[#1054A3] text-white border-[#1054A3] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <Building2 className="w-4 h-4 shrink-0" />
                          <div className="truncate">
                            <p className="font-bold leading-tight truncate">
                              {formData.nivel === 'visualizador' ? 'Visualizador Setorial' : 'Atendente por Direção'}
                            </p>
                            <span className="text-[10px] opacity-85 block truncate">
                              {formData.nivel === 'visualizador' ? 'Direção Municipal específica' : 'Balcão exclusivo de uma Direção'}
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* CASO B: SELEÇÃO DE DIREÇÃO MUNICIPAL (Para Gestor de Direção, Gestor Institucional, Operador, Atendente por Direção ou Visualizador Setorial) */}
                  {(
                    formData.nivel === 'gestor_institucional' || 
                    (formData.nivel as string) === 'gestor_direcao' ||
                    (formData.nivel as string) === 'gestor_instituicao' ||
                    (formData.nivel as string) === 'operador_institucional' ||
                    (formData.nivel as string) === 'operador' ||
                    formData.ambitoTipo === 'direcao' ||
                    formData.ambitoTipo === 'instituicao'
                  ) && (
                    <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-bold text-slate-900 uppercase">
                          {formData.nivel === 'gestor_institucional' || formData.nivel === 'gestor_direcao'
                            ? 'Direção Municipal de Responsabilidade (1 Titular Exclusivo) *'
                            : formData.nivel === 'atendimento_municipe' || formData.nivel === 'atendente'
                            ? 'Direção Municipal do Balcão Setorial *'
                            : 'Direção Municipal de Tutela *'}
                        </label>
                        <span className="text-[10px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                          {LISTA_DIRECOES_MUNICIPAIS.length} Direções Municipais
                        </span>
                      </div>

                      <select
                        value={formData.direcaoId}
                        onChange={(e) => {
                          const novaDir = e.target.value;
                          const allOpts = getTodasInstituicoesOptions();
                          const instsDessaDir = allOpts.filter(i => i.direcaoId === novaDir || (novaDir === 'promocao' && i.direcaoId === 'comercio'));
                          setFormData(prev => ({
                            ...prev,
                            direcaoId: novaDir,
                            instituicoesIds: instsDessaDir.length > 0 ? [instsDessaDir[0].id] : []
                          }));
                        }}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none cursor-pointer"
                      >
                        {LISTA_DIRECOES_MUNICIPAIS.map(dir => (
                          <option key={dir.id} value={dir.id}>
                            {dir.nome} — {dir.descricao}
                          </option>
                        ))}
                      </select>

                      {/* Resumo da Direção Selecionada */}
                      {(() => {
                        const dirAtual = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === formData.direcaoId);
                        if (!dirAtual) return null;

                        return (
                          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs flex items-start gap-2 text-slate-700">
                            <Building2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold text-slate-900 text-[11px]">{dirAtual.nome}</p>
                              <p className="text-[10px] text-slate-500 leading-snug">{dirAtual.descricao}</p>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {/* CASO C: SELEÇÃO DE INSTITUIÇÕES / UNIDADES DE ACORDO COM A DIREÇÃO */}
                  {(
                    formData.nivel === 'coordenador_instituicao' ||
                    (formData.nivel as string) === 'ROLE_DIRECTOR' || 
                    (formData.nivel as string) === 'director' || 
                    (formData.nivel as string) === 'ponto_focal_instituicao' || 
                    (formData.nivel as string) === 'ROLE_INSTITUTION_FOCAL_POINT' || 
                    (formData.nivel as string) === 'gestor_instituicao' || 
                    (formData.nivel as string) === 'operador_institucional' || 
                    (formData.nivel as string) === 'operador' || 
                    formData.ambitoTipo === 'instituicao'
                  ) && (
                    <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-900 uppercase">
                            {formData.direcaoId === 'educacao' ? 'Escola / Unidade Escolar a Coordenar *' :
                             formData.direcaoId === 'saude' ? 'Hospital / Centro de Saúde a Coordenar *' :
                             formData.direcaoId === 'promocao' ? 'Mercado / Estabelecimento Comercial a Coordenar *' :
                             formData.direcaoId === 'transportes' ? 'Terminal / Paragem de Transportes a Coordenar *' :
                             formData.direcaoId === 'fiscalizacao' ? 'Brigada / Posto Fiscal a Coordenar *' :
                             formData.direcaoId === 'agricultura' ? 'Cooperativa / Polo Agrícola a Coordenar *' :
                             formData.direcaoId === 'social' ? 'Centro / Complexo Cultural a Coordenar *' :
                             'Instituição / Unidade de Atuação *'}
                          </label>
                          <p className="text-[10px] text-slate-500">
                            Unidades subordinadas à Direção selecionada. Escolha a instituição designada.
                          </p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          formData.instituicoesIds.length === 1 
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200' 
                            : 'text-amber-800 bg-amber-50 border-amber-200'
                        }`}>
                          {formData.instituicoesIds.length === 1 ? '1 Instituição Atribuída' : `${formData.instituicoesIds.length} selecionada(s) (Escolha 1)`}
                        </span>
                      </div>

                      {/* Notificação da Regra de Responsabilidade Única */}
                      <div className="p-2 bg-blue-50/80 border border-blue-200 rounded-lg text-[11px] text-blue-900 leading-snug">
                        <strong>Regra de Governação:</strong> O Coordenador de Instituição (coordenador, gestor e operador tudo em um) é responsável por <strong>uma única instituição e não mais</strong>. Poderá alterar dados, fotos e informações da unidade atribuída.
                      </div>

                      {/* Lista de Instituições da Direção selecionada */}
                      {(() => {
                        const allOpts = getTodasInstituicoesOptions();
                        const instituicoesFiltradas = allOpts.filter(i => 
                          i.direcaoId === formData.direcaoId || 
                          (formData.direcaoId === 'promocao' && (i.direcaoId === 'comercio' || i.direcaoId === 'mercados')) ||
                          (formData.direcaoId === 'educacao' && (i.direcaoId === 'escolas' || i.categoria.toLowerCase().includes('ensino') || i.categoria.toLowerCase().includes('escola')))
                        );
                        return (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1.5 border border-slate-200 rounded-xl bg-slate-50/50">
                            {instituicoesFiltradas.length === 0 ? (
                              <div className="col-span-2 p-3 text-center text-xs text-slate-500">
                                <p className="font-semibold">Nenhuma unidade padrão encontrada para esta direção.</p>
                                <p className="text-[10px] text-slate-400 mt-0.5">Use o campo abaixo para adicionar o nome da unidade.</p>
                              </div>
                            ) : (
                              instituicoesFiltradas.map(inst => {
                                const isSel = formData.instituicoesIds.includes(inst.id) || formData.instituicoesIds.includes(inst.nome);

                                return (
                                  <button
                                    key={inst.id}
                                    type="button"
                                    onClick={() => toggleInstituicao(inst.id)}
                                    className={`p-2 rounded-lg border text-left text-xs transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                      isSel 
                                        ? 'bg-blue-50 border-blue-400 text-blue-900 font-bold shadow-2xs' 
                                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                    }`}
                                  >
                                    <div className="truncate pr-1">
                                      <p className="truncate leading-tight">{inst.nome}</p>
                                      <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="text-[10px] text-slate-500 font-normal">{inst.categoria}</span>
                                      </div>
                                    </div>
                                    {isSel ? (
                                      <div className="w-4 h-4 rounded-full border-2 border-blue-600 flex items-center justify-center shrink-0 bg-white">
                                        <div className="w-2 h-2 rounded-full bg-blue-600" />
                                      </div>
                                    ) : (
                                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0 bg-white" />
                                    )}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        );
                      })()}

                      {/* Unidades personalizadas adicionadas */}
                      {(() => {
                        const allOpts = getTodasInstituicoesOptions();
                        const instituicoesFiltradas = allOpts.filter(i => i.direcaoId === formData.direcaoId);
                        const customIds = formData.instituicoesIds.filter(id => !instituicoesFiltradas.some(i => i.id === id || i.nome === id));
                        if (customIds.length === 0) return null;
                        return (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[10px] font-bold text-slate-500 mr-1">Personalizadas:</span>
                            {customIds.map(cId => (
                              <span key={cId} className="inline-flex items-center gap-1 text-[11px] bg-blue-50 text-blue-900 border border-blue-200 px-2 py-0.5 rounded-md font-semibold">
                                {cId}
                                <button
                                  type="button"
                                  onClick={() => toggleInstituicao(cId)}
                                  className="text-blue-500 hover:text-rose-600 cursor-pointer ml-0.5"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Opção para Adicionar Instituição Personalizada / Específica */}
                      <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                        <input
                          type="text"
                          value={customInstInput}
                          onChange={(e) => setCustomInstInput(e.target.value)}
                          placeholder="Ou digite o nome de outra instituição / posto / terminal..."
                          className="flex-1 text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddCustomInst();
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomInst}
                          className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Adicionar
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Resumo do Âmbito para Níveis Gerais (Admin Geral, Admin Auxiliar, Gestor Conteúdo, ou Atendente/Visualizador Geral) */}
                  {(formData.nivel === 'admin_geral' || formData.nivel === 'admin_auxiliar' || formData.nivel === 'gestor_conteudo' || ((formData.nivel === 'atendimento_municipe' || formData.nivel === 'atendente' || formData.nivel === 'visualizador') && formData.ambitoTipo === 'municipio')) && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3 text-xs text-slate-700">
                      <Landmark className="w-5 h-5 text-purple-700 shrink-0" />
                      <div>
                        <p className="font-bold text-slate-900">Âmbito: Município Inteiro (Geral)</p>
                        <p className="text-[11px] text-slate-500">
                          {formData.nivel === 'admin_geral' 
                            ? 'Administrador Geral com autoridade plena e supervisão de todas as Direções e Instituições de Cacuaco.' 
                            : formData.nivel === 'admin_auxiliar'
                            ? 'Administrador Auxiliar com supervisão de rotina operacional sobre todos os setores municipais.'
                            : formData.nivel === 'gestor_conteudo'
                            ? 'Gestão de comunicação, notícias e conteúdos para todo o portal municipal.'
                            : formData.nivel === 'atendimento_municipe' || formData.nivel === 'atendente'
                            ? 'Atendente do Balcão Único Central: atende e encaminha munícipes para qualquer Direção Municipal.'
                            : 'Visualizador com credencial de consulta ampla a todos os relatórios municipais.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. CONCEITO 3: PERMISSÕES DE AÇÃO */}
              <div className="bg-slate-50/80 p-3.5 sm:p-4 border border-slate-200/80 rounded-xl space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-slate-900">
                      3. Permissões de Ação Autorizadas
                    </span>
                    {formData.nivel === 'visualizador' && (
                      <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
                        O Visualizador tem acesso exclusivo de consulta ("Pode consultar, mas não pode alterar").
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  {LISTA_PERMISSOES_BASICAS.map(p => {
                    const isChecked = formData.permissoes.includes(p.id);
                    const isDisabled = formData.nivel === 'visualizador' || (p.id === 'visualizar');

                    return (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => togglePermissao(p.id)}
                        disabled={isDisabled}
                        className={`p-2 sm:p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                          isChecked 
                            ? 'bg-blue-50 border-blue-300 text-slate-900 font-bold' 
                            : 'bg-white border-slate-200 text-slate-600'
                        } ${isDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-slate-300'}`}
                      >
                        <div className={`shrink-0 ${isChecked ? 'text-[#1054A3]' : 'text-slate-400'}`}>
                          {isChecked ? <CheckCircle2 className="w-3.5 h-3.5 text-[#1054A3]" /> : <div className="w-3.5 h-3.5 rounded border border-slate-300" />}
                        </div>
                        <span className="text-xs capitalize font-medium truncate">{p.nome}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* BOTÕES DE AÇÃO FIXOS NO RODAPÉ */}
            <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/90 shrink-0">
              <div />

              <div className="flex items-center gap-2">
                <button 
                  type="button" 
                  onClick={() => { setShowNovoModal(false); setEditingUser(null); }}
                  className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-colors"
                >
                  {editingUser ? 'Guardar Alterações' : 'Criar Utilizador'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* LISTAGEM DE UTILIZADORES: CARDS NO CELULAR + TABELA NO DESKTOP */}
      
      {/* 1. VISÃO EM CARTÕES PARA CELULARES (block md:hidden) */}
      <div className="block md:hidden space-y-3">
        {utilizadoresPaginados.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-slate-500 shadow-2xs">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700 text-xs">Nenhum utilizador encontrado</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Tente ajustar os filtros de pesquisa acima.</p>
          </div>
        ) : (
          utilizadoresPaginados.map((u) => {
            const isTargetAdminGeral = u.nivel === 'admin_geral';
            const isTargetAdjunto = u.nivel === 'admin_auxiliar';
            const isSelf = (currentUserId && String(u.id) === String(currentUserId)) ||
                           (currentUserEmail && u.email.toLowerCase() === currentUserEmail.toLowerCase()) ||
                           (isGeral && isTargetAdminGeral) ||
                           (isAdjunto && isTargetAdjunto);
            const canEditThis = (isAdjunto && !isTargetAdminGeral) || (isGeral);

            return (
              <div key={`m-${u.id}`} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                {/* Cabeçalho do Card */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {u.foto ? (
                      <img 
                        src={u.foto} 
                        alt={u.nome} 
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0 shadow-xs" 
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#1054A3]/10 text-[#1054A3] flex items-center justify-center font-bold text-xs uppercase border border-[#1054A3]/20 shrink-0">
                        {u.nome?.substring(0, 2) || 'UT'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 leading-snug truncate text-xs">{u.nome}</p>
                      <p className="text-[10px] text-slate-500 truncate">{u.cargo}</p>
                      {isAdmin ? (
                        <p className="text-[10px] text-blue-700 font-mono truncate">{u.email}</p>
                      ) : (
                        <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                          <Lock className="w-2.5 h-2.5 text-slate-400" />
                          <span>•••••••••@cacuaco.gov.ao</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                    u.status === 'Ativa' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                    u.status === 'Pendente' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                    'bg-slate-100 text-slate-700 border-slate-200'
                  }`}>
                    {u.status}
                  </span>
                </div>

                {/* Função & Âmbito */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 text-[10px]">
                  <span className="font-bold px-2 py-0.5 rounded border bg-blue-50 text-blue-900 border-blue-200">
                    {getNivelBadge(u.nivel, u.direcaoId, u.instituicoesIds, u.instituicaoDesignada, u.cargo)}
                  </span>
                  <span className="text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 truncate max-w-[220px]">
                    {getAmbitoLabel(u.ambitoTipo || (u.instituicaoDesignada ? 'instituicao' : u.areaSetorial ? 'direcao' : 'municipio'), u.direcaoId || u.areaSetorial?.toLowerCase(), u.instituicoesIds)}
                  </span>
                </div>

                {/* Ações no Celular */}
                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100 flex-wrap">
                  {isGeral && u.status === 'Pendente' && !isSelf && (
                    <button 
                      onClick={() => handleAprovarConta(u.id, u.nome)}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Aprovar
                    </button>
                  )}

                  {(currentUserRole === 'gestor_institucional' || currentUserRole === 'gestor_direcao' || isGeral || isAdjunto) && u.nivel === 'visualizador' && (
                    <button
                      onClick={() => handleOpenVisualizadorConfig(u)}
                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-700" />
                      <span>Autorizar</span>
                    </button>
                  )}

                  {canEditThis && (
                    <button 
                      onClick={() => handleOpenEdit(u)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                  )}

                  {isAdmin && u.nivel !== 'admin_geral' && (
                    <button 
                      onClick={() => handleToggleStatus(u.id, u.status)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>{u.status === 'Ativa' ? 'Bloquear' : 'Ativar'}</span>
                    </button>
                  )}

                  {isAdmin && !isSelf && ((isAdjunto && !isTargetAdminGeral) || isGeral) && (
                    <button 
                      onClick={() => handleRequestEliminar(u)}
                      className="p-1.5 rounded-lg transition-colors cursor-pointer bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 shadow-2xs inline-flex items-center"
                      title="Eliminar Conta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 2. VISÃO EM TABELA PARA COMPUTADORES & TABLETS (hidden md:block) */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs w-full max-w-full">
        <table className="w-full text-left border-collapse text-xs min-w-[720px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-3.5">Funcionário & Cargo</th>
              <th className="p-3.5">Função Institucional</th>
              <th className="p-3.5">Âmbito de Jurisdição</th>
              <th className="p-3.5 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {utilizadoresPaginados.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-slate-500">
                  <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700">Nenhum utilizador encontrado</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Tente ajustar os filtros de pesquisa acima.</p>
                </td>
              </tr>
            ) : (
              utilizadoresPaginados.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                  {/* Nome e Cargo */}
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      {u.foto ? (
                        <img 
                          src={u.foto} 
                          alt={u.nome} 
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0 shadow-xs" 
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#1054A3]/10 text-[#1054A3] flex items-center justify-center font-bold text-xs uppercase border border-[#1054A3]/20 shrink-0">
                          {u.nome?.substring(0, 2) || 'UT'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 leading-snug truncate">{u.nome}</p>
                        {isAdmin ? (
                          <p className="text-[11px] text-blue-700 font-mono truncate">{u.email}</p>
                        ) : (
                          <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                            <Lock className="w-2.5 h-2.5 text-slate-400" />
                            <span>•••••••••@cacuaco.gov.ao</span>
                          </p>
                        )}
                        <p className="text-[10px] text-slate-500 mt-0.5 truncate">{u.cargo}</p>
                      </div>
                    </div>
                  </td>

                  {/* Função Institucional */}
                  <td className="p-3.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${
                      u.nivel === 'admin_geral' ? 'bg-purple-100 text-purple-900 border-purple-300' :
                      u.nivel === 'admin_auxiliar' ? 'bg-indigo-100 text-indigo-900 border-indigo-300' :
                      u.nivel === 'gestor_institucional' || u.nivel === 'gestor_direcao' ? 'bg-blue-100 text-blue-900 border-blue-300' :
                      (u.nivel as string) === 'ROLE_DIRECTOR' || (u.nivel as string) === 'director' || (u.nivel as string) === 'ponto_focal_instituicao' || (u.nivel as string) === 'ROLE_INSTITUTION_FOCAL_POINT' || (u.nivel as string) === 'gestor_instituicao' || (u.nivel as string) === 'operador_institucional' || (u.nivel as string) === 'operador' || u.nivel === 'coordenador_instituicao' ? 'bg-cyan-100 text-cyan-900 border-cyan-300' :
                      u.nivel === 'atendimento_municipe' || (u.nivel as string) === 'atendente' ? 'bg-teal-100 text-teal-900 border-teal-300' :
                      u.nivel === 'gestor_conteudo' ? 'bg-rose-100 text-rose-900 border-rose-300' :
                      'bg-slate-100 text-slate-700 border-slate-300'
                    }`}>
                      {getNivelBadge(u.nivel, u.direcaoId, u.instituicoesIds, u.instituicaoDesignada, u.cargo)}
                    </span>
                  </td>

                  {/* Âmbito */}
                  <td className="p-3.5">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-800">
                        {getAmbitoLabel(u.ambitoTipo || (u.instituicaoDesignada ? 'instituicao' : u.areaSetorial ? 'direcao' : 'municipio'), u.direcaoId || u.areaSetorial?.toLowerCase(), u.instituicoesIds)}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 capitalize">
                          {u.ambitoTipo === 'municipio' ? 'Global' : u.ambitoTipo === 'direcao' ? 'Setor Municipal' : 'Unidades Físicas'}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Ações */}
                  <td className="p-3.5 text-right space-x-1 whitespace-nowrap">
                    {/* Aprovação de conta pendente: Apenas Administrador Geral, e NUNCA a sua própria conta */}
                    {isGeral && u.status === 'Pendente' && (() => {
                      const isSelf = (currentUserId && String(u.id) === String(currentUserId)) ||
                                     (currentUserEmail && u.email.toLowerCase() === currentUserEmail.toLowerCase());
                      if (isSelf) return null;
                      return (
                        <button 
                          onClick={() => handleAprovarConta(u.id, u.nome)}
                          className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-xs"
                          title="Aprovar Conta (Despacho do Administrador Geral)"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Aprovar
                        </button>
                      );
                    })()}

                    {/* Botão Especial: Parametrização de Visualizador (N8) */}
                    {(currentUserRole === 'gestor_institucional' || currentUserRole === 'gestor_direcao' || isGeral || isAdjunto) && u.nivel === 'visualizador' && (
                      <button
                        onClick={() => handleOpenVisualizadorConfig(u)}
                        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                        title="Definir Módulos que o Visualizador pode Consultar"
                      >
                        <Eye className="w-3 h-3 text-amber-700" />
                        <span>Autorizar Consulta</span>
                      </button>
                    )}

                    {/* Editar Utilizador: Ambos os administradores podem editar contas autorizadas */}
                    {(() => {
                      const isTargetAdminGeral = u.nivel === 'admin_geral';
                      const isSelf = (currentUserId && String(u.id) === String(currentUserId)) ||
                                     (currentUserEmail && u.email.toLowerCase() === currentUserEmail.toLowerCase()) ||
                                     (isGeral && isTargetAdminGeral);

                      const canEditThis = (isAdjunto && !isTargetAdminGeral) || (isGeral);

                      if (canEditThis) {
                        return (
                          <button 
                            onClick={() => handleOpenEdit(u)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                            title={isSelf ? "Editar os Meus Dados" : "Editar Utilizador"}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        );
                      }
                      return null;
                    })()}

                    {/* Ativar / Desativar Conta: Administradores */}
                    {isAdmin && u.nivel !== 'admin_geral' && (
                      <button 
                        onClick={() => handleToggleStatus(u.id, u.status)}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors cursor-pointer"
                        title={u.status === 'Ativa' ? 'Desativar / Bloquear' : 'Ativar'}
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </button>
                    )}


                    {/* Eliminar Conta: Administrador Geral apaga o Adjunto e demais; Administrador-Adjunto apaga demais menos o Geral; NINGUÉM se auto-elimina */}
                    {isAdmin && (() => {
                      const isTargetAdminGeral = u.nivel === 'admin_geral';
                      const isTargetAdjunto = u.nivel === 'admin_auxiliar';
                      const isSelf = (currentUserId && String(u.id) === String(currentUserId)) ||
                                     (currentUserEmail && u.email.toLowerCase() === currentUserEmail.toLowerCase()) ||
                                     (isGeral && isTargetAdminGeral) ||
                                     (isAdjunto && isTargetAdjunto);

                      // Regra fundamental: Ninguém pode se auto-eliminar (sem botão de auto-eliminar)
                      if (isSelf) {
                        return null;
                      }

                      // Administrador-Adjunto não pode eliminar a conta do Administrador Geral
                      if (isAdjunto) {
                        if (isTargetAdminGeral) {
                          return (
                            <span 
                              className="p-1.5 rounded-lg bg-slate-100 text-slate-400 cursor-not-allowed inline-flex items-center"
                              title="Ação Bloqueada: O Administrador-Adjunto não tem autorização para eliminar a conta do Administrador Geral."
                            >
                              <Lock className="w-3.5 h-3.5 text-slate-400" />
                            </span>
                          );
                        }
                        return (
                          <button 
                            onClick={() => handleRequestEliminar(u)}
                            className="p-1.5 rounded-lg transition-colors cursor-pointer bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 hover:border-rose-300 shadow-2xs inline-flex items-center"
                            title="Eliminar Conta"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        );
                      }

                      // Administrador Geral: Tem o poder de apagar o Administrador-Adjunto e restantes contas subordinadas
                      if (isGeral) {
                        return (
                          <button 
                            onClick={() => handleRequestEliminar(u)}
                            className="p-1.5 rounded-lg transition-colors cursor-pointer bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 hover:border-rose-300 shadow-2xs inline-flex items-center"
                            title={isTargetAdjunto ? "Eliminar Conta do Administrador-Adjunto" : "Eliminar Conta"}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        );
                      }

                      return null;
                    })()}

                    {!isAdmin && u.nivel !== 'visualizador' && (
                      <span className="text-[10px] text-slate-400 font-medium px-2 py-0.5 bg-slate-50 border border-slate-200 rounded">
                        {u.status === 'Ativa' ? 'Conta Ativa' : u.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filteredUtilizadores.length > 0 && (
        <div className="pt-2">
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            startIndex={startIndex}
            endIndex={endIndex}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[5, 10, 20, 50]}
            itemName="utilizadores"
          />
        </div>
      )}

      {/* MODAL DE PARAMETRIZAÇÃO DE CONSULTA DO VISUALIZADOR (N8) PELO GESTOR DE DIREÇÃO (N3) */}
      {visualizadorConfigModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 overflow-hidden">
            {/* Cabeçalho Fixo */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-white shrink-0">
              <div>
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  Parametrização de Acesso do Visualizador
                </span>
                <h4 className="text-sm font-bold text-slate-900 mt-1">
                  Definir Informações de Consulta: {visualizadorConfigModal.nome}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {visualizadorConfigModal.cargo} • Direção da {visualizadorConfigModal.areaSetorial || 'Educação'}
                </p>
              </div>
              <button 
                onClick={() => setVisualizadorConfigModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Corpo com Scroll */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
              <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-700" /> Perfil de Visualizador Institucional:
                </p>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  O Administrador criou a conta e definiu a Direção. Como Gestor de Direção, selecione exatamente quais informações da sua Direção este Visualizador poderá consultar (estritamente em modo leitura).
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase">
                  Módulos & Informações Autorizadas para Consulta:
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { id: 'escolas', nome: 'Escolas & Instituições de Ensino', desc: 'Fichas, turmas, infraestruturas e dados públicos/internos da rede' },
                    { id: 'hospitais', nome: 'Hospitais & Centros de Saúde', desc: 'Capacidade hospitalar, camas, especialidades e atendimentos' },
                    { id: 'transportes', nome: 'Transportes & Mobilidade', desc: 'Rotas, paragens, frota e estatísticas de trânsito' },
                    { id: 'promocao', nome: 'Promoção Económica & Mercados', desc: 'Bancadas, feirantes, cooperativas e fomento' },
                    { id: 'noticias', nome: 'Notícias & Comunicados Oficiais', desc: 'Publicações informativas e avisos à população' },
                    { id: 'servicos_guias', nome: 'Serviços & Procedimentos', desc: 'Requisitos e documentação de processos municipais' },
                    { id: 'mensagens', nome: 'Mensagens & Protocolos', desc: 'Acompanhamento do fluxo de atendimento a cidadãos' },
                    { id: 'auditoria', nome: 'Relatórios de Auditoria & Indicadores', desc: 'Métricas de desempenho e painéis analíticos' }
                  ].map(mod => {
                    const isChecked = tempModulosAutorizados.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => toggleModuloAutorizado(mod.id)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                          isChecked 
                            ? 'bg-amber-50/80 border-amber-300 text-amber-950 font-bold' 
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div className={`mt-0.5 shrink-0 ${isChecked ? 'text-amber-700' : 'text-slate-400'}`}>
                          {isChecked ? <CheckCircle2 className="w-4 h-4 text-amber-600" /> : <div className="w-4 h-4 rounded border border-slate-300" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold leading-tight">{mod.nome}</p>
                          <p className="text-[10px] text-slate-500 font-normal leading-tight mt-0.5">{mod.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Rodapé Fixo */}
            <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-slate-100 bg-slate-50/90 shrink-0">
              <button
                type="button"
                onClick={() => setVisualizadorConfigModal(null)}
                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSalvarModulosVisualizador}
                className="px-5 py-2 bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <Save className="w-3.5 h-3.5" /> Guardar Autorizações de Consulta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE ELIMINAÇÃO DE CONTA (SEGURO PARA IFRAME) */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 overflow-hidden">
            {/* Cabeçalho */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-rose-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Eliminar Conta de Utilizador
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Ação permanente de remoção no sistema
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setUserToDelete(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Conteúdo */}
            <div className="p-5 space-y-4">
              {/* Cartão com dados do utilizador */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{userToDelete.nome}</p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                    {getNivelBadge(userToDelete.nivel, userToDelete.direcaoId, userToDelete.instituicoesIds, userToDelete.instituicaoDesignada, userToDelete.cargo)}
                  </span>
                </div>
                <p className="text-xs text-blue-700 font-mono">{userToDelete.email}</p>
                <p className="text-[11px] text-slate-500">{userToDelete.cargo}</p>
              </div>

              {/* Aviso especial de titular de Direção, Escola ou Administrador-Adjunto */}
              {userToDelete.avisoMandato && (
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold text-amber-900">Impacto Orgânico & Desocupação</p>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      {userToDelete.avisoMandato}
                    </p>
                  </div>
                </div>
              )}

              <p className="text-xs text-slate-600 leading-relaxed">
                Tem a certeza de que deseja eliminar permanentemente a conta deste utilizador? Os dados de acesso serão removidos e o utilizador não poderá mais aceder ao portal.
              </p>
            </div>

            {/* Rodapé */}
            <div className="flex justify-end gap-2.5 px-5 py-3.5 border-t border-slate-100 bg-slate-50/80">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarEliminacao}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sim, Eliminar Conta</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
