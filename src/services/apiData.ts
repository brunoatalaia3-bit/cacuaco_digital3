/**
 * ============================================================================
 * SERVIÇO CENTRALIZADO DE DADOS MUNICIPAIS (API DATA & REALTIME FIRESTORE STATE)
 * Portal Institucional da Administração Municipal de Cacuaco
 * ============================================================================
 * 
 * Camada unificada de persistência e sincronização em tempo real via Cloud Firestore.
 * Garante que qualquer alteração realizada no painel Administrativo (criação,
 * edição ou exclusão de escolas, hospitais, notícias, comércios ou protocolos)
 * reflita instantaneamente na Home, nos Catálogos Públicos e em todos os dispositivos.
 */

import { useState, useEffect, useCallback } from 'react';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp, 
  Unsubscribe 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { 
  InstituicaoMunicipal, 
  HealthFacility, 
  NewsItem, 
  StatisticItem, 
  CategoriaInstituicao,
  UserAccountItem 
} from '../types';
import { 
  Escola, 
  CitizenProtocol, 
  ExtendedNewsItem, 
  normalizeEscola, 
  normalizeHealthFacility, 
  getStoredSchools, 
  getStoredHealthFacilities, 
  getStoredInstituicoes, 
  getStoredProtocols, 
  saveStoredProtocols,
  getStoredNews,
  getStoredUsers,
  saveStoredUsers,
  deduplicateAndNormalizeUsers,
  INITIAL_USERS,
  getDynamicStatistics
} from '../data/municipalStore';
import { getStoredDirecaoEntidades } from '../data/direcoesEntidadesData';
import { deduplicateProtocols, getProtocolDeduplicationKey } from '../utils/protocolDeduplication';
import { 
  fsSalvarInstituicao, 
  fsEliminarInstituicao, 
  fsCriarProtocolo, 
  fsAtualizarProtocolo, 
  fsEliminarProtocolo,
  fsSalvarNoticia,
  fsEliminarNoticia,
  fsSalvarUtilizador,
  fsEliminarUtilizador,
  fsListarUtilizadores,
  sanitizeForFirestore,
  FirestoreInstituicao,
  FirestoreProtocolo,
  FirestoreNoticia,
  FirestoreUsuario
} from './firestoreService';
import { isPhpBackendActive, phpRequest } from './phpApiClient';

const KEY_INSTITUICOES = 'cacuaco_instituicoes_unificadas_v2';
const KEY_SCHOOLS = 'cacuaco_schools_data_prod_v1';
const KEY_HEALTH = 'cacuaco_health_facilities_prod_v1';

// ============================================================================
// CACHE EM MEMÓRIA CENTRALIZADO (SINGLETON STATE)
// ============================================================================
interface CentralState {
  instituicoes: InstituicaoMunicipal[];
  escolas: Escola[];
  healthFacilities: HealthFacility[];
  protocolos: CitizenProtocol[];
  noticias: ExtendedNewsItem[];
  usuarios: UserAccountItem[];
  initialized: boolean;
}

const state: CentralState = {
  instituicoes: [],
  escolas: [],
  healthFacilities: [],
  protocolos: [],
  noticias: [],
  usuarios: [],
  initialized: false
};

// Listeners internos para componentes que subscrevem atualizações em tempo real
const subscribers = new Set<() => void>();
const notifySubscribers = () => {
  subscribers.forEach(cb => {
    try {
      cb();
    } catch (err) {
      console.warn('Erro ao notificar subscritor:', err);
    }
  });
};

// ============================================================================
// INICIALIZAÇÃO DE SUBSCRIÇÕES EM TEMPO REAL (FIRESTORE WEBSOCKET/LONG-POLLING)
// ============================================================================
let activeUnsubscribers: Unsubscribe[] = [];

export function initializeRealtimeDataSync(): () => void {
  if (state.initialized) {
    return () => {};
  }
  state.initialized = true;

  // Modo PHP/MySQL v2: não abre listeners Firestore; carrega dados da API REST PHP
  if (isPhpBackendActive()) {
    const syncFromPhp = async () => {
      try {
        const [instRes, newsRes] = await Promise.allSettled([
          phpRequest<any[]>('instituicoes/listar.php', { skipAuth: false }),
          phpRequest<any[]>('noticias/listar.php', { skipAuth: false })
        ]);
        if (instRes.status === 'fulfilled' && Array.isArray(instRes.value?.data)) {
          const docs = instRes.value.data.map((i: any) => ({
            ...i,
            id: String(i.id),
            categoria: i.categoria_codigo || i.categoria || 'escola',
            area_setorial: i.direcao_nome || i.area_setorial || '',
            localizacao: {
              distrito: i.distrito_nome || i.distrito || 'Sede',
              bairro: i.bairro_nome || i.bairro || 'Vila Sede',
              rua: i.endereco || i.rua || ''
            }
          })) as InstituicaoMunicipal[];
          state.instituicoes = docs;
          state.escolas = docs.filter(i => i.categoria === 'escola' || (i.area_setorial || '').toLowerCase().includes('educa')).map(normalizeEscola);
          state.healthFacilities = docs.filter(i => ['hospital', 'centro_saude', 'posto_saude'].includes(i.categoria) || (i.area_setorial || '').toLowerCase().includes('saúd')).map(normalizeHealthFacility);
          window.dispatchEvent(new Event('municipal_instituicoes_changed'));
          window.dispatchEvent(new Event('municipal_schools_changed'));
          window.dispatchEvent(new Event('municipal_health_changed'));
        }
        if (newsRes.status === 'fulfilled' && Array.isArray(newsRes.value?.data)) {
          state.noticias = newsRes.value.data.map((n: any) => ({
            id: String(n.id),
            title: n.titulo || n.title || 'Notícia Oficial',
            summary: n.resumo || n.summary || '',
            content: n.conteudo || n.content || '',
            category: n.categoria || n.category || 'Institucional',
            image: n.imagem_url || n.imagem || '/adm_fernando_joao_1783077231745.webp',
            imageUrl: n.imagem_url || n.imagem || '',
            date: n.data_publicacao || n.criado_em || new Date().toISOString().split('T')[0],
            featured: Boolean(n.destaque),
            author: n.autor_nome || 'Gabinete de Comunicação Social e Imprensa',
            status: n.estado === 'publicado' ? 'Publicado' : (n.estado || 'Rascunho'),
            views: Number(n.visualizacoes) || 0
          })) as ExtendedNewsItem[];
          window.dispatchEvent(new Event('municipal_news_changed'));
        }
        window.dispatchEvent(new Event('municipal_statistics_changed'));
        notifySubscribers();
      } catch (err) {
        console.warn('Falha ao sincronizar estado inicial via API PHP:', err);
      }
    };
    void syncFromPhp();
    return () => {
      state.initialized = false;
    };
  }

  // 1. Subscrição em Tempo Real: Instituições (Escolas, Hospitais, Mercados, etc.)
  try {
    const unsubInst = onSnapshot(collection(db, 'instituicoes'), (snapshot) => {
      const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as InstituicaoMunicipal));
      state.instituicoes = docs;

      // Filtrar e normalizar escolas em tempo real
      const schoolDocs = docs.filter(i => 
        i.categoria === 'escola' || 
        (i.area_setorial && i.area_setorial.toLowerCase().includes('educa'))
      );
      state.escolas = schoolDocs.map(normalizeEscola);

      // Filtrar e normalizar estabelecimentos de saúde em tempo real
      const healthDocs = docs.filter(i => 
        i.categoria === 'hospital' || 
        i.categoria === 'centro_saude' || 
        i.categoria === 'posto_saude' || 
        (i.area_setorial && i.area_setorial.toLowerCase().includes('saúd'))
      );
      state.healthFacilities = healthDocs.map(normalizeHealthFacility);

      // Atualizar cache offline seguro
      try {
        localStorage.setItem(KEY_INSTITUICOES, JSON.stringify(docs));
        localStorage.setItem(KEY_SCHOOLS, JSON.stringify(state.escolas));
        localStorage.setItem(KEY_HEALTH, JSON.stringify(state.healthFacilities));
      } catch {}

      // Disparar eventos globais
      window.dispatchEvent(new Event('municipal_instituicoes_changed'));
      window.dispatchEvent(new Event('municipal_schools_changed'));
      window.dispatchEvent(new Event('municipal_health_changed'));
      window.dispatchEvent(new Event('municipal_statistics_changed'));

      notifySubscribers();
    }, (error) => {
      console.warn('Alerta na subscrição em tempo real de instituições:', error);
    });
    activeUnsubscribers.push(unsubInst);
  } catch (err) {
    console.warn('Erro ao inicializar escuta de instituições:', err);
  }

  // 2. Subscrição em Tempo Real: Protocolos dos Munícipes
  try {
    const unsubProt = onSnapshot(collection(db, 'protocolos'), (snapshot) => {
      const localMap = new Map(
        getStoredProtocols().map(lp => [getProtocolDeduplicationKey(lp), lp])
      );
      const rawDocs = snapshot.docs.map(d => {
        const data = d.data();
        const protCode = data.protocolo || d.id;
        const localMatch = localMap.get(getProtocolDeduplicationKey({ id: d.id, protocolo: protCode }));
        return {
          id: d.id,
          protocolo: protCode,
          cidadaoNome: data.cidadaoNome || localMatch?.cidadaoNome || 'Munícipe',
          cidadaoEmail: data.cidadaoEmail || localMatch?.cidadaoEmail || '',
          cidadaoTelefone: data.cidadaoTelefone || localMatch?.cidadaoTelefone || '',
          bi: data.bi || localMatch?.bi || '',
          distrito: data.distrito || localMatch?.distrito || 'Sede',
          bairro: data.bairro || localMatch?.bairro || 'Vila Sede',
          tipoPedido: data.tipoPedido || localMatch?.tipoPedido || 'Pedido de Informação',
          categoria: data.categoria || localMatch?.categoria || 'Geral',
          prioridade: data.prioridade || localMatch?.prioridade || 'Média',
          assunto: data.assunto || localMatch?.assunto || 'Requerimento',
          mensagem: data.mensagem || localMatch?.mensagem || '',
          anexos: (Array.isArray(data.anexos) && data.anexos.length > 0) ? data.anexos : (localMatch?.anexos || []),
          documentoAnexo: data.documentoAnexo || localMatch?.documentoAnexo,
          fichaOficialPdf: data.fichaOficialPdf || localMatch?.fichaOficialPdf,
          documentoPdf: data.documentoPdf || localMatch?.documentoPdf,
          fotoUrl: data.fotoUrl || localMatch?.fotoUrl,
          dadosCriacaoEntidade: data.dadosCriacaoEntidade || localMatch?.dadosCriacaoEntidade,
          dadosConvocatoria: data.dadosConvocatoria || localMatch?.dadosConvocatoria,
          canalOrigem: data.canalOrigem || localMatch?.canalOrigem,
          direcaoDestinoId: data.direcaoDestinoId || localMatch?.direcaoDestinoId,
          visivelAtendenteGeral: data.visivelAtendenteGeral ?? localMatch?.visivelAtendenteGeral ?? true,
          analisadoPor: data.analisadoPor || localMatch?.analisadoPor,
          analisadoEm: data.analisadoEm || localMatch?.analisadoEm,
          encaminhadoPorAtendente: data.encaminhadoPorAtendente ?? localMatch?.encaminhadoPorAtendente,
          dataSubmissao: data.dataSubmissao || localMatch?.dataSubmissao || new Date().toLocaleString('pt-PT'),
          setorResponsavel: data.setorResponsavel || localMatch?.setorResponsavel || 'Atendimento Geral',
          status: data.status || localMatch?.status || 'Recebido',
          respostaOficial: data.respostaOficial || localMatch?.respostaOficial,
          respondidoPor: data.respondidoPor || localMatch?.respondidoPor,
          dataResposta: data.dataResposta || localMatch?.dataResposta,
          historicoTramitacao: (Array.isArray(data.historicoTramitacao) && data.historicoTramitacao.length > 0)
            ? data.historicoTramitacao
            : (localMatch?.historicoTramitacao || [])
        } as CitizenProtocol;
      });

      const docs = deduplicateProtocols(rawDocs);
      state.protocolos = docs;
      saveStoredProtocols(docs);

      window.dispatchEvent(new Event('municipal_protocolos_changed'));
      window.dispatchEvent(new Event('municipal_statistics_changed'));
      notifySubscribers();
    }, (error) => {
      console.warn('Alerta na subscrição em tempo real de protocolos:', error);
    });
    activeUnsubscribers.push(unsubProt);
  } catch (err) {
    console.warn('Erro ao inicializar escuta de protocolos:', err);
  }

  // 3. Subscrição em Tempo Real: Notícias Municipais
  try {
    const unsubNews = onSnapshot(collection(db, 'noticias'), (snapshot) => {
      const docs = snapshot.docs.map(d => {
        const data = d.data();
        let img = data.image || data.imagem || '';
        if (img && !img.startsWith('http') && !img.startsWith('/') && !img.startsWith('data:')) {
          img = `https://cacuaco.gt.tc/${img.replace(/^\/+/, '')}`;
        }
        return {
          id: d.id,
          title: data.title || data.titulo || 'Notícia Oficial',
          summary: data.summary || data.resumo || '',
          content: data.content || data.conteudo || '',
          category: data.category || data.categoria || 'Institucional',
          image: img || '/adm_fernando_joao_1783077231745.webp',
          imageUrl: img,
          date: data.date || data.data_publicacao || new Date().toISOString().split('T')[0],
          featured: Boolean(data.featured || data.destaque),
          author: data.author || data.autor || 'Gabinete de Comunicação Social e Imprensa',
          status: data.status || 'Publicado',
          views: Number(data.views) || 120
        } as ExtendedNewsItem;
      });

      state.noticias = docs;
      try {
        localStorage.setItem('cacuaco_news_prod_v1', JSON.stringify(docs));
      } catch {}

      window.dispatchEvent(new Event('municipal_news_changed'));
      notifySubscribers();
    }, (error) => {
      console.warn('Alerta na subscrição em tempo real de notícias:', error);
    });
    activeUnsubscribers.push(unsubNews);
  } catch (err) {
    console.warn('Erro ao inicializar escuta de notícias:', err);
  }

  // 4. Subscrição em Tempo Real: Utilizadores (Contas de Acesso)
  try {
    const unsubUsers = onSnapshot(collection(db, 'usuarios'), (snapshot) => {
      const docs = snapshot.docs.map(d => {
        const u = d.data();
        const cleanEmail = (u.email || '').toLowerCase().trim();
        return {
          id: d.id || u.id || `user_${cleanEmail.replace(/[^a-z0-9_-]/g, '_')}`,
          nome: u.nome || u.name || 'Utilizador',
          email: cleanEmail,
          senha: u.senha || 'admin',
          cargo: u.cargo || 'Funcionário Municipal',
          nivel: (u.nivel_acesso || u.nivel || 'operador') as any,
          ambitoTipo: (u.ambito_tipo || u.ambitoTipo || 'municipio') as any,
          direcaoId: u.direcao_id || u.direcaoId,
          direcaoNome: u.direcaoNome,
          areaSetorial: u.areaSetorial,
          instituicoesIds: u.instituicoes_ids || u.instituicoesIds,
          instituicaoDesignada: u.instituicaoDesignada,
          permissoes: Array.isArray(u.permissoes) ? u.permissoes : ['visualizar'],
          modulosAutorizados: u.modulosAutorizados || ['todas'],
          status: (u.status || 'Ativa') as any,
          ultimoAcesso: u.ultimo_acesso || u.ultimoAcesso || 'Ativo agora'
        } as UserAccountItem;
      });

      const hasAdminGeral = docs.some(u => u.nivel === 'admin_geral' || (u.email && u.email.toLowerCase().includes('admin.geral')));
      const hasAdminAdjunto = docs.some(u => u.nivel === 'admin_auxiliar' || (u.email && u.email.toLowerCase().includes('admin.adjunto')));

      if (!hasAdminGeral) docs.unshift(INITIAL_USERS[0]);
      if (!hasAdminAdjunto) docs.push(INITIAL_USERS[1]);

      const normalizedDocs = deduplicateAndNormalizeUsers(docs);
      state.usuarios = normalizedDocs;
      try {
        saveStoredUsers(normalizedDocs);
      } catch {}

      window.dispatchEvent(new Event('municipal_users_changed'));
      notifySubscribers();
    }, (error) => {
      console.warn('Alerta na subscrição em tempo real de utilizadores:', error);
    });
    activeUnsubscribers.push(unsubUsers);
  } catch (err) {
    console.warn('Erro ao inicializar escuta de utilizadores:', err);
  }

  return () => {
    activeUnsubscribers.forEach(unsub => unsub());
    activeUnsubscribers = [];
    state.initialized = false;
  };
}

// Inicializa sob demanda segura apenas se ainda não ativo
// (A sincronização primária é gerenciada pelo municipalStore para evitar colisões de WebChannel)
if (typeof window !== 'undefined' && !(window as any).__municipalFirestoreSyncStarted) {
  (window as any).__municipalFirestoreSyncStarted = true;
  initializeRealtimeDataSync();
}

// ============================================================================
// SERVIÇOS DIRETOS DA API DATA (CRUD CENTRALIZADO NO FIRESTORE)
// ============================================================================
export const apiData = {
  // --------------------------------------------------------------------------
  // ESCOLAS
  // --------------------------------------------------------------------------
  async getSchools(): Promise<Escola[]> {
    if (state.escolas.length > 0) return state.escolas;
    try {
      const snap = await getDocs(collection(db, 'instituicoes'));
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as InstituicaoMunicipal));
      const schools = list.filter(i => 
        i.categoria === 'escola' || 
        (i.area_setorial && i.area_setorial.toLowerCase().includes('educa'))
      );
      if (schools.length > 0) {
        state.escolas = schools.map(normalizeEscola);
        return state.escolas;
      }
    } catch {}
    return getStoredSchools();
  },

  async saveSchool(school: Partial<Escola> & { id?: string; nome: string }): Promise<Escola> {
    const normalized = normalizeEscola(school);
    const id = normalized.id || `escola-${Date.now()}`;
    normalized.id = id;

    // Converter para InstituicaoMunicipal
    const instPayload: FirestoreInstituicao = {
      id,
      categoria: 'escola',
      nome: normalized.nome,
      sigla: normalized.nome.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 8),
      tipo_gestao: normalized.tipo_gestao,
      nivel_ensino_ou_especialidade: normalized.nivel_ensino,
      area_setorial: 'Educação',
      localizacao: normalized.localizacao,
      distrito: normalized.localizacao.distrito,
      bairro: normalized.localizacao.bairro,
      rua: normalized.localizacao.rua,
      responsavel_nome: normalized.coordenadores?.[0]?.nome || '',
      responsavel_cargo: normalized.coordenadores?.[0]?.cargo || 'Director Geral',
      coordenadores: normalized.coordenadores,
      cursos_ou_servicos: normalized.cursos,
      infraestruturas: normalized.infraestruturas,
      estatisticas: {
        utentes_alunos_qtd: normalized.estatisticas.alunos_qtd,
        funcionarios_qtd: normalized.estatisticas.funcionarios_qtd,
        salas_ou_leitos_qtd: normalized.estatisticas.salas_qtd
      },
      contactos: normalized.contactos,
      telefone: normalized.contactos.telefone,
      email: normalized.contactos.email,
      horario_atendimento: normalized.contactos.horario_atendimento,
      foto_url: normalized.foto_url,
      imagens: normalized.imagens,
      status_operacional: normalized.status,
      approval_status: 'Publicado'
    };

    // Gravar no Firestore
    await fsSalvarInstituicao(instPayload);

    // Atualizar cache em memória
    state.escolas = [normalized, ...state.escolas.filter(e => e.id !== id)];
    notifySubscribers();

    return normalized;
  },

  async deleteSchool(id: string): Promise<void> {
    await fsEliminarInstituicao(id);
    state.escolas = state.escolas.filter(e => e.id !== id);
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // UNIDADES DE SAÚDE (HOSPITAIS E CENTROS MÉDICOS)
  // --------------------------------------------------------------------------
  async getHealthFacilities(): Promise<HealthFacility[]> {
    if (state.healthFacilities.length > 0) return state.healthFacilities;
    try {
      const snap = await getDocs(collection(db, 'instituicoes'));
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as InstituicaoMunicipal));
      const health = list.filter(i => 
        i.categoria === 'hospital' || 
        i.categoria === 'centro_saude' || 
        i.categoria === 'posto_saude' || 
        (i.area_setorial && i.area_setorial.toLowerCase().includes('saúd'))
      );
      if (health.length > 0) {
        state.healthFacilities = health.map(normalizeHealthFacility);
        return state.healthFacilities;
      }
    } catch {}
    return getStoredHealthFacilities();
  },

  async saveHealthFacility(facility: Partial<HealthFacility> & { id?: string; name: string }): Promise<HealthFacility> {
    const normalized = normalizeHealthFacility(facility);
    const id = normalized.id || `health-${Date.now()}`;
    normalized.id = id;

    const instPayload: FirestoreInstituicao = {
      id,
      categoria: normalized.category?.toLowerCase().includes('posto') 
        ? 'posto_saude' 
        : normalized.category?.toLowerCase().includes('centro') 
        ? 'centro_saude' 
        : 'hospital',
      nome: normalized.name,
      tipo_gestao: normalized.type as any,
      nivel_ensino_ou_especialidade: normalized.category,
      area_setorial: 'Saúde',
      localizacao: {
        distrito: normalized.location.district,
        bairro: normalized.location.neighborhood,
        rua: normalized.location.street
      },
      distrito: normalized.location.district,
      bairro: normalized.location.neighborhood,
      rua: normalized.location.street,
      responsavel_nome: normalized.directorNome || 'Diretor Clínico',
      responsavel_cargo: normalized.directorCargo || 'Diretor Clínico',
      cursos_ou_servicos: normalized.services,
      infraestruturas: normalized.infrastructures,
      estatisticas: {
        utentes_alunos_qtd: normalized.statistics.dailyConsultations,
        salas_ou_leitos_qtd: normalized.statistics.bedsCount,
        funcionarios_qtd: normalized.statistics.nursesCount + normalized.statistics.doctorsCount
      },
      contactos: {
        telefone: normalized.contacts.phone,
        email: normalized.contacts.email,
        horario_atendimento: normalized.contacts.hours
      },
      telefone: normalized.contacts.phone,
      email: normalized.contacts.email,
      horario_atendimento: normalized.contacts.hours,
      foto_url: normalized.foto_url,
      imagens: normalized.imagens,
      status_operacional: 'Ativa',
      approval_status: 'Publicado'
    };

    await fsSalvarInstituicao(instPayload);
    state.healthFacilities = [normalized, ...state.healthFacilities.filter(h => h.id !== id)];
    notifySubscribers();

    return normalized;
  },

  async deleteHealthFacility(id: string): Promise<void> {
    await fsEliminarInstituicao(id);
    state.healthFacilities = state.healthFacilities.filter(h => h.id !== id);
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // INSTITUIÇÕES UNIFICADAS (COMÉRCIO, MERCADOS, ARMAZÉNS, INFRAESTRUTURAS)
  // --------------------------------------------------------------------------
  async getInstituicoes(categoria?: string): Promise<InstituicaoMunicipal[]> {
    if (state.instituicoes.length > 0) {
      if (categoria && categoria !== 'todas') {
        return state.instituicoes.filter(i => i.categoria === categoria);
      }
      return state.instituicoes;
    }
    const stored = getStoredInstituicoes();
    if (categoria && categoria !== 'todas') {
      return stored.filter(i => i.categoria === categoria);
    }
    return stored;
  },

  async saveInstituicao(inst: Partial<InstituicaoMunicipal> & { id?: string; nome: string; categoria: CategoriaInstituicao }): Promise<InstituicaoMunicipal> {
    const id = inst.id || `inst-${Date.now()}`;
    const rawAny = inst as any;
    const payload: FirestoreInstituicao = {
      ...inst,
      id,
      nome: inst.nome,
      categoria: inst.categoria,
      tipo_gestao: inst.tipo_gestao || 'publica',
      distrito: inst.localizacao?.distrito || rawAny.distrito || 'Sede',
      bairro: inst.localizacao?.bairro || rawAny.bairro || 'Vila Sede',
      rua: inst.localizacao?.rua || rawAny.rua || 'Avenida Principal',
      localizacao: {
        distrito: inst.localizacao?.distrito || rawAny.distrito || 'Sede',
        bairro: inst.localizacao?.bairro || rawAny.bairro || 'Vila Sede',
        rua: inst.localizacao?.rua || rawAny.rua || 'Avenida Principal'
      },
      status_operacional: inst.status_operacional || 'Ativa',
      approval_status: inst.approval_status || 'Publicado'
    };

    await fsSalvarInstituicao(payload);
    state.instituicoes = [payload as InstituicaoMunicipal, ...state.instituicoes.filter(i => i.id !== id)];
    notifySubscribers();

    return payload as InstituicaoMunicipal;
  },

  async deleteInstituicao(id: string): Promise<void> {
    await fsEliminarInstituicao(id);
    state.instituicoes = state.instituicoes.filter(i => i.id !== id);
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // PROTOCOLOS DOS MUNÍCIPES
  // --------------------------------------------------------------------------
  async getProtocols(): Promise<CitizenProtocol[]> {
    if (state.protocolos.length > 0) return state.protocolos;
    return getStoredProtocols();
  },

  async consultProtocol(numeroOuBiOuTel: string): Promise<CitizenProtocol | null> {
    const queryStr = numeroOuBiOuTel.trim().toLowerCase();
    const cleanNoDash = queryStr.replace(/[^a-z0-9]/g, '');

    // 1. Tentar busca direta no Firestore
    try {
      const snap = await getDoc(doc(db, 'protocolos', numeroOuBiOuTel.trim()));
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as CitizenProtocol;
      }
    } catch {}

    // 2. Tentar busca no cache e lista de protocolos
    const list = state.protocolos.length > 0 ? state.protocolos : getStoredProtocols();
    const found = list.find(p => {
      const pNum = (p.protocolo || '').toLowerCase();
      const pBi = (p.bi || '').toLowerCase();
      const pTel = (p.cidadaoTelefone || '').toLowerCase().replace(/[^0-9]/g, '');
      const qTel = queryStr.replace(/[^0-9]/g, '');

      return (
        pNum === queryStr ||
        pNum.replace(/[^a-z0-9]/g, '').includes(cleanNoDash) ||
        pBi === queryStr ||
        (cleanNoDash.length >= 6 && pBi.replace(/[^a-z0-9]/g, '').includes(cleanNoDash)) ||
        (qTel.length >= 7 && pTel.includes(qTel))
      );
    });

    return found || null;
  },

  async createProtocol(data: Omit<CitizenProtocol, 'id' | 'dataSubmissao'> & { id?: string }): Promise<CitizenProtocol> {
    const randNum = Math.floor(100000 + Math.random() * 900000);
    const numProtocolo = data.protocolo || `PROT-2026-${randNum}`;
    const payload: FirestoreProtocolo = {
      ...data,
      id: numProtocolo,
      protocolo: numProtocolo,
      dataSubmissao: new Date().toLocaleString('pt-PT'),
      status: data.status || 'Recebido',
      setorResponsavel: data.setorResponsavel || 'Atendimento Geral ao Munícipe',
      historicoTramitacao: data.historicoTramitacao || [
        {
          data: new Date().toLocaleString('pt-PT'),
          acao: 'Protocolo Submetido pelo Munícipe (Cloud Firestore)',
          responsavel: data.cidadaoNome,
          setor: 'Atendimento Geral',
          observacao: 'Requerimento oficial gerado na base de dados.'
        }
      ]
    };

    const saved = await fsCriarProtocolo(payload);
    state.protocolos = [saved as CitizenProtocol, ...state.protocolos.filter(p => p.id !== numProtocolo)];
    notifySubscribers();

    return saved as CitizenProtocol;
  },

  async updateProtocol(id: string, updates: Partial<CitizenProtocol>): Promise<void> {
    await fsAtualizarProtocolo(id, updates as Partial<FirestoreProtocolo>);
    state.protocolos = state.protocolos.map(p => p.id === id ? { ...p, ...updates } : p);
    notifySubscribers();
  },

  async deleteProtocol(id: string): Promise<void> {
    await fsEliminarProtocolo(id);
    state.protocolos = state.protocolos.filter(p => p.id !== id);
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // NOTÍCIAS MUNICIPAIS
  // --------------------------------------------------------------------------
  async getNews(): Promise<ExtendedNewsItem[]> {
    if (state.noticias.length > 0) return state.noticias;
    return getStoredNews(false);
  },

  async saveNews(newsItem: Partial<ExtendedNewsItem> & { title: string }): Promise<string> {
    const rawAny = newsItem as any;
    const payload: FirestoreNoticia = {
      id: newsItem.id,
      title: newsItem.title,
      summary: newsItem.summary || '',
      content: newsItem.content || '',
      category: newsItem.category || 'Institucional',
      image: newsItem.image || rawAny.imageUrl || '',
      date: newsItem.date || new Date().toISOString().split('T')[0],
      featured: Boolean(rawAny.featured || rawAny.destaque),
      author: rawAny.author || rawAny.autor || 'Gabinete de Comunicação Social',
      status: newsItem.status || 'Publicado'
    };

    const id = await fsSalvarNoticia(payload);
    return id;
  },

  async deleteNews(id: string): Promise<void> {
    await fsEliminarNoticia(id);
    state.noticias = state.noticias.filter(n => n.id !== id);
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // UTILIZADORES / CONTAS DE ACESSO (FIRESTORE REALTIME COMO FONTE DA VERDADE)
  // --------------------------------------------------------------------------
  async getUsers(): Promise<UserAccountItem[]> {
    if (state.usuarios.length > 0) return state.usuarios;
    try {
      const snap = await getDocs(collection(db, 'usuarios'));
      if (!snap.empty) {
        const docs = snap.docs.map(d => {
          const u = d.data();
          const cleanEmail = (u.email || '').toLowerCase().trim();
          return {
            id: d.id || u.id,
            nome: u.nome || u.name || 'Utilizador',
            email: cleanEmail,
            senha: u.senha || 'admin',
            cargo: u.cargo || 'Funcionário Municipal',
            nivel: (u.nivel_acesso || u.nivel || 'operador') as any,
            ambitoTipo: (u.ambito_tipo || u.ambitoTipo || 'municipio') as any,
            direcaoId: u.direcao_id || u.direcaoId,
            direcaoNome: u.direcaoNome,
            areaSetorial: u.areaSetorial,
            instituicoesIds: u.instituicoes_ids || u.instituicoesIds,
            instituicaoDesignada: u.instituicaoDesignada,
            permissoes: Array.isArray(u.permissoes) ? u.permissoes : ['visualizar'],
            modulosAutorizados: u.modulosAutorizados || ['todas'],
            status: (u.status || 'Ativa') as any,
            ultimoAcesso: u.ultimo_acesso || u.ultimoAcesso || 'Ativo agora'
          } as UserAccountItem;
        });

        const hasAdminGeral = docs.some(u => u.nivel === 'admin_geral' || (u.email && u.email.toLowerCase().includes('admin.geral')));
        const hasAdminAdjunto = docs.some(u => u.nivel === 'admin_auxiliar' || (u.email && u.email.toLowerCase().includes('admin.adjunto')));

        if (!hasAdminGeral) docs.unshift(INITIAL_USERS[0]);
        if (!hasAdminAdjunto) docs.push(INITIAL_USERS[1]);

        const normalizedDocs = deduplicateAndNormalizeUsers(docs);
        state.usuarios = normalizedDocs;
        return normalizedDocs;
      }
    } catch {}
    return deduplicateAndNormalizeUsers(INITIAL_USERS);
  },

  async saveUser(user: Partial<UserAccountItem> & { nome: string; email: string }): Promise<UserAccountItem> {
    const cleanEmail = user.email.toLowerCase().trim();
    const id = user.id ? String(user.id) : `user_${cleanEmail.replace(/[^a-z0-9_-]/g, '_')}`;
    const normalizedNivel = ((user.nivel as string) === 'gestor_conteudo' ? 'admin_plataforma' : (user.nivel || 'operador')) as any;
    const payload: FirestoreUsuario = sanitizeForFirestore({
      id,
      nome: user.nome.trim(),
      email: cleanEmail,
      senha: user.senha || 'admin',
      cargo: user.cargo || 'Funcionário Municipal',
      nivel: normalizedNivel,
      ambitoTipo: user.ambitoTipo || 'municipio',
      direcaoId: user.direcaoId,
      direcaoNome: user.direcaoNome,
      areaSetorial: user.areaSetorial,
      instituicoesIds: user.instituicoesIds,
      instituicaoDesignada: user.instituicaoDesignada,
      permissoes: user.permissoes || ['visualizar'],
      modulosAutorizados: user.modulosAutorizados || ['todas'],
      status: user.status || 'Ativa',
      ultimoAcesso: user.ultimoAcesso || 'Ativo agora',
      foto: user.foto
    });

    await fsSalvarUtilizador(payload);
    state.usuarios = deduplicateAndNormalizeUsers([
      payload as UserAccountItem,
      ...state.usuarios.filter(u => {
        if (u.email === cleanEmail || String(u.id) === id) return false;
        if (normalizedNivel === 'admin_plataforma' && (u.nivel === 'admin_plataforma' || (u.nivel as string) === 'gestor_conteudo')) return false;
        return true;
      })
    ]);
    notifySubscribers();
    return payload as UserAccountItem;
  },

  async updateUser(id: string | number, updates: Partial<UserAccountItem>): Promise<void> {
    const current = state.usuarios.find(u => String(u.id) === String(id) || (updates.email && u.email === updates.email.toLowerCase().trim()));
    if (!current) {
      if (updates.nome && updates.email) {
        await this.saveUser(updates as any);
      }
      return;
    }
    const merged = { ...current, ...updates };
    await this.saveUser(merged);
  },

  async deleteUser(idOrEmail: string | number): Promise<void> {
    await fsEliminarUtilizador(idOrEmail);
    const raw = String(idOrEmail).toLowerCase().trim();
    state.usuarios = state.usuarios.filter(u => String(u.id) !== raw && u.email.toLowerCase().trim() !== raw);
    notifySubscribers();
  },

  // --------------------------------------------------------------------------
  // CONTADORES ESTATÍSTICOS DA HOME ("O Cacuaco em Números")
  // --------------------------------------------------------------------------
  getLiveStatistics(): StatisticItem[] {
    const totalEscolas = state.escolas.length > 0 ? state.escolas.length : getStoredSchools().length;
    const totalHospitais = state.healthFacilities.length > 0 ? state.healthFacilities.length : getStoredHealthFacilities().length;
    
    const allInsts = state.instituicoes.length > 0 ? state.instituicoes : getStoredInstituicoes();
    const mercados = allInsts.filter(i => 
      i.categoria === 'mercado' || i.categoria === 'cantina' || i.categoria === 'armazem' ||
      (i.area_setorial && i.area_setorial.toLowerCase().includes('econ'))
    ).length;
    const totalMercados = Math.max(mercados, 6);

    const uniqueProtocols = deduplicateProtocols(
      state.protocolos.length > 0 ? state.protocolos : getStoredProtocols()
    );
    const totalProtocolos = uniqueProtocols.length;
    const totalServicos = String(totalProtocolos);

    const infraEntidades = getStoredDirecaoEntidades('infraestruturas');
    const totalProjetos = infraEntidades.length > 0 ? infraEntidades.length : 0;

    return [
      { count: String(totalEscolas), label: "Escolas Catalogadas", iconName: "GraduationCap" },
      { count: String(totalHospitais), label: "Unidades de Saúde", iconName: "HeartPulse" },
      { count: String(totalMercados), label: "Mercados & Comércio", iconName: "Store" },
      { count: totalServicos, label: "Protocolos Ativos", iconName: "FileCheck" },
      { count: String(totalProjetos), label: "Projetos Municipais", iconName: "Hammer" }
    ];
  }
};

// ============================================================================
// HOOKS REATIVOS PARA COMPONENTES REACT
// ============================================================================

/**
 * Hook para listar e gerir Escolas com sincronização automática em tempo real
 */
export function useSchools() {
  const [escolas, setEscolas] = useState<Escola[]>(() => {
    return state.escolas.length > 0 ? state.escolas : getStoredSchools();
  });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await apiData.getSchools();
    setEscolas(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    const handleUpdate = () => {
      setEscolas(state.escolas.length > 0 ? state.escolas : getStoredSchools());
    };
    subscribers.add(handleUpdate);
    window.addEventListener('municipal_schools_changed', handleUpdate);
    return () => {
      subscribers.delete(handleUpdate);
      window.removeEventListener('municipal_schools_changed', handleUpdate);
    };
  }, []);

  return {
    escolas,
    loading,
    refresh,
    saveSchool: apiData.saveSchool,
    deleteSchool: apiData.deleteSchool
  };
}

/**
 * Hook para listar e gerir Unidades de Saúde com sincronização automática em tempo real
 */
export function useHealthFacilities() {
  const [facilities, setFacilities] = useState<HealthFacility[]>(() => {
    return state.healthFacilities.length > 0 ? state.healthFacilities : getStoredHealthFacilities();
  });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await apiData.getHealthFacilities();
    setFacilities(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    const handleUpdate = () => {
      setFacilities(state.healthFacilities.length > 0 ? state.healthFacilities : getStoredHealthFacilities());
    };
    subscribers.add(handleUpdate);
    window.addEventListener('municipal_health_changed', handleUpdate);
    return () => {
      subscribers.delete(handleUpdate);
      window.removeEventListener('municipal_health_changed', handleUpdate);
    };
  }, []);

  return {
    facilities,
    loading,
    refresh,
    saveHealthFacility: apiData.saveHealthFacility,
    deleteHealthFacility: apiData.deleteHealthFacility
  };
}

/**
 * Hook para listar e gerir Instituições com sincronização automática em tempo real
 */
export function useInstituicoes(categoria?: string) {
  const [instituicoes, setInstituicoes] = useState<InstituicaoMunicipal[]>(() => {
    const base = state.instituicoes.length > 0 ? state.instituicoes : getStoredInstituicoes();
    if (categoria && categoria !== 'todas') {
      return base.filter(i => i.categoria === categoria);
    }
    return base;
  });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await apiData.getInstituicoes(categoria);
    setInstituicoes(data);
    setLoading(false);
  }, [categoria]);

  useEffect(() => {
    const handleUpdate = () => {
      const base = state.instituicoes.length > 0 ? state.instituicoes : getStoredInstituicoes();
      if (categoria && categoria !== 'todas') {
        setInstituicoes(base.filter(i => i.categoria === categoria));
      } else {
        setInstituicoes(base);
      }
    };
    subscribers.add(handleUpdate);
    window.addEventListener('municipal_instituicoes_changed', handleUpdate);
    return () => {
      subscribers.delete(handleUpdate);
      window.removeEventListener('municipal_instituicoes_changed', handleUpdate);
    };
  }, [categoria]);

  return {
    instituicoes,
    loading,
    refresh,
    saveInstituicao: apiData.saveInstituicao,
    deleteInstituicao: apiData.deleteInstituicao
  };
}

/**
 * Hook para os contadores estatísticos em tempo real da Home
 */
export function useMunicipalStats() {
  const [statistics, setStatistics] = useState<StatisticItem[]>(() => apiData.getLiveStatistics());

  useEffect(() => {
    const handleUpdate = () => {
      setStatistics(apiData.getLiveStatistics());
    };
    subscribers.add(handleUpdate);
    window.addEventListener('municipal_statistics_changed', handleUpdate);
    window.addEventListener('municipal_schools_changed', handleUpdate);
    window.addEventListener('municipal_health_changed', handleUpdate);
    window.addEventListener('municipal_instituicoes_changed', handleUpdate);
    window.addEventListener('municipal_protocolos_changed', handleUpdate);
    return () => {
      subscribers.delete(handleUpdate);
      window.removeEventListener('municipal_statistics_changed', handleUpdate);
      window.removeEventListener('municipal_schools_changed', handleUpdate);
      window.removeEventListener('municipal_health_changed', handleUpdate);
      window.removeEventListener('municipal_instituicoes_changed', handleUpdate);
      window.removeEventListener('municipal_protocolos_changed', handleUpdate);
    };
  }, []);

  return { statistics };
}

/**
 * Hook para listar e gerir Utilizadores com sincronização em tempo real via Firestore
 */
export function useUsers() {
  const [users, setUsers] = useState<UserAccountItem[]>(() => {
    return state.usuarios.length > 0 ? state.usuarios : INITIAL_USERS;
  });
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    const data = await apiData.getUsers();
    setUsers(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    const handleUpdate = () => {
      setUsers(state.usuarios.length > 0 ? state.usuarios : INITIAL_USERS);
    };
    subscribers.add(handleUpdate);
    window.addEventListener('municipal_users_changed', handleUpdate);
    return () => {
      subscribers.delete(handleUpdate);
      window.removeEventListener('municipal_users_changed', handleUpdate);
    };
  }, []);

  return {
    users,
    loading,
    refresh,
    saveUser: apiData.saveUser,
    updateUser: apiData.updateUser,
    deleteUser: apiData.deleteUser
  };
}

export default apiData;
