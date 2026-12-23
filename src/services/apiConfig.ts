/**
 * ADAPTADOR DE DADOS E SINCRONIZAÇÃO (FIREBASE FIRESTORE NATIVO + VERCEL READY)
 * Portal Oficial da Administração Municipal de Cacuaco Digital
 */

export { STORAGE_KEYS, getStorageData, setStorageData, removeStorageData } from './storageService';
import {
  fsListarProtocolos,
  fsCriarProtocolo,
  fsAtualizarProtocolo,
  fsEliminarProtocolo,
  fsBuscarProtocoloPorNumeroOuBi,
  extrairChavesBuscaProtocolo,
  fsSubscreverProtocolos,
  fsListarNoticias,
  fsSalvarNoticia,
  fsEliminarNoticia,
  fsSubscreverNoticias,
  fsListarInstituicoes,
  fsSalvarInstituicao,
  fsEliminarInstituicao,
  fsSubscreverInstituicoes,
  fsListarCadastramentos,
  fsSalvarCadastramento,
  fsEliminarCadastramento,
  fsSubscreverCadastramentos,
  fsListarComunicados,
  fsSalvarComunicado,
  fsEliminarComunicado,
  fsSubscreverComunicados,
  fsListarUtilizadores,
  fsSalvarUtilizador,
  fsEliminarUtilizador,
  fsSubscreverUtilizadores,
  fsObterUtilizadorPorEmail,
  fsListarEventos,
  fsSalvarEvento,
  fsEliminarEvento,
  fsSubscreverEventos,
  fsObterConfiguracoes,
  fsSalvarConfiguracoes,
  fsListarHeroSlides,
  fsSalvarHeroSlides,
  fsSubscreverHeroSlides,
  FirestoreHeroSlide,
  FirestoreProtocolo,
  FirestoreNoticia,
  FirestoreInstituicao,
  FirestoreCadastramentoComercial,
  FirestoreComunicado,
  FirestoreUsuario,
  FirestoreEvento,
  fsReencaminharProtocoloTransacional,
  ReencaminhamentoTransacionalInput
} from './firestoreService';

export {
  fsReencaminharProtocoloTransacional,
  type ReencaminhamentoTransacionalInput,
  type FirestoreComunicado
};

import { uploadImagemOtimizada } from '../utils/imageOptimizer';
import {
  isPhpBackendActive,
  getPhpApiBaseUrl,
  phpRequest,
  phpUploadDocument,
  getDocumentoDownloadUrl,
  PhpApiError
} from './phpApiClient';

export {
  fsSubscreverProtocolos,
  fsSubscreverNoticias,
  fsSubscreverInstituicoes,
  fsSubscreverCadastramentos,
  fsSubscreverComunicados,
  fsSubscreverUtilizadores,
  fsSubscreverEventos,
  fsSubscreverHeroSlides,
  fsListarHeroSlides,
  fsSalvarHeroSlides,
  getDocumentoDownloadUrl,
  PhpApiError
};

export function apiLimparLocalStorageLegado(): void {
  // Mantido para compatibilidade
}

export const USE_PHP_BACKEND: boolean = isPhpBackendActive();
export const USE_FIREBASE_FIRESTORE: boolean = !USE_PHP_BACKEND;

let phpRuntimeOverride: boolean | null = null;

export function getApiBaseUrl(): string {
  return isPhpEnvironmentActive() ? getPhpApiBaseUrl() : 'https://firestore.googleapis.com';
}

export const API_BASE_URL: string = getApiBaseUrl();

export function isPhpEnvironmentActive(): boolean {
  if (phpRuntimeOverride !== null) return phpRuntimeOverride;
  return isPhpBackendActive();
}

export function setPhpRuntimeAvailable(available: boolean): void {
  phpRuntimeOverride = available;
}

export async function fetchPhpApi<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await phpRequest<T>(endpoint, {
    method: options.method || 'GET',
    body: options.body,
    headers: options.headers
  });
  return res.data;
}

// =========================================================================
// MAPEAMENTO BIDIRECIONAL DE ESTADOS E PERFIS (REACT <-> MYSQL v2)
// =========================================================================
const PROTOCOL_STATUS_TO_PHP: Record<string, string> = {
  'recebido': 'recebido',
  'pendente': 'recebido',
  'em análise': 'em_analise',
  'em analise': 'em_analise',
  'em_analise': 'em_analise',
  'encaminhado': 'encaminhado',
  'encaminhado para direção': 'encaminhado',
  'encaminhado secretaria geral': 'encaminhado_secretaria_geral',
  'encaminhado_secretaria_geral': 'encaminhado_secretaria_geral',
  'validado pela direção': 'validado_direcao',
  'validado_direcao': 'validado_direcao',
  'aprovado aguarda assinatura': 'aprovado_aguarda_assinatura',
  'aprovado_aguarda_assinatura': 'aprovado_aguarda_assinatura',
  'convocado para assinatura': 'convocado_assinatura',
  'convocado_assinatura': 'convocado_assinatura',
  'em atendimento': 'em_atendimento',
  'em_atendimento': 'em_atendimento',
  'respondido': 'respondido',
  'concluído': 'concluido',
  'concluido': 'concluido',
  'rejeitado': 'rejeitado',
  'arquivado': 'arquivado'
};

const PROTOCOL_STATUS_FROM_PHP: Record<string, string> = {
  'recebido': 'Recebido',
  'em_analise': 'Em análise',
  'encaminhado': 'Encaminhado',
  'encaminhado_secretaria_geral': 'Encaminhado Secretaria Geral',
  'validado_direcao': 'Validado pela Direção',
  'aprovado_aguarda_assinatura': 'Aprovado - Aguarda Assinatura',
  'convocado_assinatura': 'Convocado para Assinatura',
  'em_atendimento': 'Em Atendimento',
  'respondido': 'Respondido',
  'concluido': 'Concluído',
  'rejeitado': 'Rejeitado',
  'arquivado': 'Arquivado'
};

const mapProtocolFromPhp = (p: any) => ({
  id: String(p.id),
  protocolo: p.numero_protocolo || p.protocolo || String(p.id),
  cidadaoNome: p.requerente_nome || p.cidadaoNome || 'Munícipe',
  cidadaoEmail: p.requerente_email || p.cidadaoEmail || '',
  cidadaoTelefone: p.requerente_telefone || p.cidadaoTelefone || '',
  bi: p.requerente_bi_nif || p.bi || '',
  distrito: p.distrito_nome || p.distrito || 'Sede',
  bairro: p.bairro_nome || p.bairro || 'Vila Sede',
  tipoPedido: p.tipo_servico || p.tipoPedido || 'Geral',
  categoria: p.categoria_assunto || p.categoria || 'Geral',
  prioridade: p.prioridade || 'normal',
  assunto: p.assunto || '',
  mensagem: p.descricao || p.mensagem || '',
  setorResponsavel: p.direcao_nome || p.setorResponsavel || 'Atendimento Geral',
  direcaoDestinoId: p.direcao_atual_id ? String(p.direcao_atual_id) : undefined,
  status: PROTOCOL_STATUS_FROM_PHP[p.estado] || p.estado || 'Recebido',
  respostaOficial: p.resposta_final || p.respostaOficial,
  dataResposta: p.data_resposta || p.dataResposta,
  dataSubmissao: p.data_submissao || p.criado_em || '',
  historicoTramitacao: Array.isArray(p.historico)
    ? p.historico.map((h: any) => ({
        data: h.criado_em || h.data || '',
        acao: h.acao || '',
        observacao: h.nota || h.observacao || '',
        estadoAnterior: h.estado_anterior,
        estadoNovo: h.estado_novo
      }))
    : (p.historicoTramitacao || [])
});

const mapUserFromPhp = (u: any) => ({
  id: u.id,
  nome: u.nome_completo || u.nome || '',
  email: u.email || '',
  cargo: u.cargo || '',
  nivel: u.perfil_codigo || u.nivel || 'gestor_direcao',
  nivel_acesso: u.perfil_codigo || u.nivel || 'gestor_direcao',
  ambitoTipo: u.ambito || u.ambitoTipo || 'municipio',
  direcaoId: u.direcao_id ? String(u.direcao_id) : u.direcaoId,
  direcaoNome: u.direcao_nome || u.direcaoNome,
  instituicaoDesignada: u.coordenador_instituicao_ativa_id
    ? String(u.coordenador_instituicao_ativa_id)
    : (u.instituicao_id ? String(u.instituicao_id) : u.instituicaoDesignada),
  instituicoesIds: u.coordenador_instituicao_ativa_id
    ? [String(u.coordenador_instituicao_ativa_id)]
    : (u.instituicao_id ? [String(u.instituicao_id)] : u.instituicoesIds),
  permissoes: u.permissoes || ['visualizar'],
  status: u.estado === 'ativo' ? 'Ativa' : (u.estado || 'Ativa'),
  mustChangePassword: Boolean(u.must_change_password)
});

const mapNewsFromPhp = (n: any) => ({
  id: String(n.id),
  titulo: n.titulo || n.title || '',
  resumo: n.resumo || n.summary || '',
  conteudo: n.conteudo || n.content || '',
  categoria: n.categoria || n.category || 'Geral',
  imagem: n.imagem_url || n.imagem || '',
  data_publicacao: n.data_publicacao || n.criado_em || '',
  autor: n.autor_nome || n.autor || 'Gabinete de Comunicação Social',
  destaque: n.destaque ? 1 : 0,
  estado: n.estado || 'publicado'
});

const mapInstituicaoFromPhp = (i: any) => ({
  ...i,
  id: String(i.id),
  nome: i.nome || '',
  categoria: i.categoria_codigo || i.categoria || 'escola',
  area_setorial: i.direcao_nome || i.area_setorial || '',
  localizacao: {
    distrito: i.distrito_nome || i.distrito || 'Sede',
    bairro: i.bairro_nome || i.bairro || 'Vila Sede',
    rua: i.endereco || i.rua || ''
  },
  contactos: {
    telefone: i.telefone || '',
    email: i.email || '',
    horario_atendimento: i.horario_atendimento || ''
  }
});

// =========================================================================
// MÉTODOS DIRETOS DO FIRESTORE (TOTALMENTE NATIVO NO CLOUD FIRESTORE)
// =========================================================================

/**
 * 1. Autenticação Administrativa Multi-Dispositivo
 */
export async function apiLoginAdmin(email: string, senha: string): Promise<{ token?: string; user?: any; sucesso: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    const res = await phpRequest<{ token: string; utilizador: any; permissoes?: any }>('auth/login.php', {
      method: 'POST',
      skipAuth: true,
      ignoreUnauthorizedEvent: true,
      body: { email: email.trim().toLowerCase(), senha }
    });
    const rawUser = res.data?.utilizador || res.data;
    const token = res.data?.token;
    if (!token || !rawUser) {
      return { sucesso: false, message: res.message || 'Credenciais inválidas.' };
    }
    return {
      sucesso: true,
      token,
      user: mapUserFromPhp({ ...rawUser, permissoes: res.data?.permissoes ?? rawUser.permissoes })
    };
  }

  try {
    const cleanEmail = email.trim().toLowerCase();
    const cleanSenha = senha.trim();

    // 1. Consulta direta O(1) pelo documento canónico do utilizador
    let user: any = await fsObterUtilizadorPorEmail(cleanEmail);

    // 2. Fallback: procurar em todos os utilizadores remotos
    if (!user) {
      const users = await fsListarUtilizadores();
      user = users.find(u => (u.email || '').toLowerCase().trim() === cleanEmail);
    }

    if (user) {
      if ((user.senha || 'admin').trim() === cleanSenha) {
        return {
          sucesso: true,
          token: 'token_firestore_' + (user.id || cleanEmail),
          user: {
            id: user.id || cleanEmail,
            nome: user.nome,
            email: user.email,
            cargo: user.cargo,
            nivel: user.nivel,
            nivel_acesso: user.nivel,
            ambitoTipo: user.ambitoTipo,
            direcaoId: user.direcaoId,
            direcaoNome: user.direcaoNome,
            areaSetorial: user.areaSetorial,
            instituicoesIds: user.instituicoesIds,
            instituicaoDesignada: user.instituicaoDesignada,
            permissoes: user.permissoes || ['visualizar'],
            modulosAutorizados: user.modulosAutorizados || ['todas'],
            status: user.status
          }
        };
      }
    }
  } catch (e) {
    console.warn('Erro ao autenticar com Firestore:', e);
  }
  return { sucesso: false };
}

export async function apiLogoutAdmin(): Promise<void> {
  if (!isPhpEnvironmentActive()) return;
  try {
    await phpRequest('auth/logout.php', { method: 'POST', ignoreUnauthorizedEvent: true });
  } catch {
    // Mesmo que o token já tenha expirado, o chamador limpa a sessão local
  }
}

export async function apiAlterarSenha(senhaAtual: string, novaSenha: string): Promise<{ sucesso: boolean; message?: string }> {
  if (!isPhpEnvironmentActive()) {
    return { sucesso: false, message: 'Alteração de senha gerida pelo servidor PHP.' };
  }
  try {
    const res = await phpRequest('auth/alterar_senha.php', {
      method: 'POST',
      body: { senha_atual: senhaAtual, nova_senha: novaSenha }
    });
    return { sucesso: true, message: res.message };
  } catch (err: any) {
    return { sucesso: false, message: err?.message };
  }
}

export async function apiListarUtilizadores(): Promise<any[]> {
  if (isPhpEnvironmentActive()) {
    const res = await phpRequest<any[]>('auth/listar.php', { query: { limit: 200 } });
    return Array.isArray(res.data) ? res.data.map(mapUserFromPhp) : [];
  }
  try {
    return await fsListarUtilizadores();
  } catch {
    return [];
  }
}

export async function apiCriarUtilizador(dados: any): Promise<{ sucesso: boolean; id?: any; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<{ id: number }>('auth/criar.php', {
        method: 'POST',
        body: {
          nome_completo: dados.nome || dados.nome_completo,
          email: dados.email,
          senha: dados.senha,
          cargo: dados.cargo,
          perfil_codigo: dados.nivel || dados.perfil_codigo || 'gestor_direcao',
          ambito: dados.ambito || dados.ambitoTipo || 'municipio',
          direcao_id: dados.direcaoId ? Number(dados.direcaoId) : null,
          instituicao_id: dados.instituicaoId ? Number(dados.instituicaoId) : null
        }
      });
      return { sucesso: true, id: res.data?.id, message: res.message };
    } catch (err: any) {
      return { sucesso: false, message: err?.message };
    }
  }
  try {
    const id = dados.id || Date.now();
    await fsSalvarUtilizador({
      id,
      nome: dados.nome,
      email: dados.email,
      senha: dados.senha || 'admin',
      cargo: dados.cargo,
      nivel: dados.nivel,
      ambitoTipo: dados.ambito || dados.ambitoTipo || 'municipio',
      direcaoId: dados.direcaoId,
      direcaoNome: dados.direcaoNome,
      areaSetorial: dados.areaSetorial,
      instituicoesIds: dados.instituicoesIds || (dados.instituicaoId ? [dados.instituicaoId] : (dados.instituicaoDesignada ? [dados.instituicaoDesignada] : undefined)),
      instituicaoDesignada: dados.instituicaoDesignada || (Array.isArray(dados.instituicoesIds) ? dados.instituicoesIds[0] : undefined),
      permissoes: dados.permissoes || ['visualizar'],
      modulosAutorizados: dados.modulosAutorizados || ['todas'],
      status: dados.status || 'Ativa',
      ultimoAcesso: dados.ultimoAcesso || 'Recentemente criado'
    });
    return { sucesso: true, id, message: 'Utilizador sincronizado no Cloud Firestore' };
  } catch (err: any) {
    return { sucesso: false, message: err.message };
  }
}

export async function apiEditarUtilizador(dados: any): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('auth/editar.php', {
        method: 'POST',
        body: {
          id: Number(dados.id),
          nome_completo: dados.nome || dados.nome_completo,
          cargo: dados.cargo,
          perfil_codigo: dados.nivel || dados.perfil_codigo,
          ambito: dados.ambitoTipo || dados.ambito,
          direcao_id: dados.direcaoId !== undefined ? (dados.direcaoId ? Number(dados.direcaoId) : null) : undefined,
          estado: dados.estado || (dados.status === 'Suspensa' ? 'suspenso' : dados.status === 'Inativa' ? 'inativo' : 'ativo')
        }
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    if (dados.id || dados.email) {
      await fsSalvarUtilizador({
        id: dados.id || dados.email,
        nome: dados.nome || 'Utilizador',
        email: dados.email,
        senha: dados.senha || 'admin',
        cargo: dados.cargo || 'Técnico',
        nivel: dados.nivel || 'atendimento',
        ambitoTipo: dados.ambitoTipo || 'municipio',
        direcaoId: dados.direcaoId,
        direcaoNome: dados.direcaoNome,
        areaSetorial: dados.areaSetorial,
        instituicoesIds: dados.instituicoesIds || (dados.instituicaoDesignada ? [dados.instituicaoDesignada] : undefined),
        instituicaoDesignada: dados.instituicaoDesignada || (Array.isArray(dados.instituicoesIds) ? dados.instituicoesIds[0] : undefined),
        permissoes: dados.permissoes,
        modulosAutorizados: dados.modulosAutorizados,
        status: dados.status || 'Ativa',
        ultimoAcesso: dados.ultimoAcesso,
        foto: dados.foto
      });
      return { success: true };
    }
    return { success: false, message: 'ID ausente' };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function apiEliminarUtilizador(id: any): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('auth/eliminar.php', { method: 'POST', body: { id: Number(id) } });
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    await fsEliminarUtilizador(id);
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * 2. Notícias Municipais
 */
export async function apiListarNoticias(pagina = 1, limite = 20, categoria = ''): Promise<{ itens: any[]; paginacao?: any }> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<any[]>('noticias/listar.php', {
        query: { page: pagina, limit: limite, categoria: categoria || undefined }
      });
      const itens = Array.isArray(res.data) ? res.data.map(mapNewsFromPhp) : [];
      return {
        itens,
        paginacao: { total: res.meta?.total ?? itens.length, pagina: res.meta?.page ?? pagina, limite: res.meta?.limit ?? limite }
      };
    } catch {
      return { itens: [] };
    }
  }
  try {
    const list = await fsListarNoticias();
    const filtradas = categoria ? list.filter(n => n.category === categoria) : list;
    return {
      itens: filtradas.map(n => ({
        id: n.id,
        titulo: n.title,
        resumo: n.summary,
        conteudo: n.content,
        categoria: n.category,
        imagem: n.image,
        data_publicacao: n.date,
        autor: n.author,
        destaque: n.featured ? 1 : 0
      })),
      paginacao: { total: filtradas.length, pagina: 1, limite: 20 }
    };
  } catch {
    return { itens: [] };
  }
}

export async function apiCriarNoticia(noticia: any): Promise<{ sucesso: boolean; id?: any; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<{ id: number }>('noticias/criar.php', {
        method: 'POST',
        body: {
          titulo: noticia.titulo || noticia.title,
          resumo: noticia.resumo || noticia.summary || '',
          conteudo: noticia.conteudo || noticia.content || '',
          categoria: noticia.categoria || noticia.category || 'Geral',
          destaque: Boolean(noticia.destaque || noticia.featured),
          estado: noticia.estado || 'publicado',
          imagem_doc_id: noticia.imagem_doc_id ?? null
        }
      });
      window.dispatchEvent(new Event('municipal_news_changed'));
      return { sucesso: true, id: res.data?.id, message: res.message };
    } catch (err: any) {
      return { sucesso: false, message: err?.message };
    }
  }
  try {
    const id = await fsSalvarNoticia({
      title: noticia.titulo || noticia.title,
      summary: noticia.resumo || noticia.summary || '',
      content: noticia.conteudo || noticia.content || '',
      category: noticia.categoria || noticia.category || 'Geral',
      image: noticia.imagem || noticia.image || '',
      date: noticia.data_publicacao || noticia.date || new Date().toISOString().split('T')[0],
      featured: Boolean(noticia.destaque || noticia.featured),
      author: noticia.autor || noticia.author || 'Gabinete de Comunicação Social',
      status: 'Publicado'
    });
    return { sucesso: true, id, message: 'Notícia salva no Firestore' };
  } catch (err: any) {
    return { sucesso: false, message: err.message };
  }
}

export async function apiEditarNoticia(noticia: any): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('noticias/editar.php', {
        method: 'POST',
        body: {
          id: Number(noticia.id),
          titulo: noticia.titulo || noticia.title,
          resumo: noticia.resumo || noticia.summary || '',
          conteudo: noticia.conteudo || noticia.content || '',
          categoria: noticia.categoria || noticia.category || 'Geral',
          destaque: Boolean(noticia.destaque || noticia.featured),
          estado: noticia.estado
        }
      });
      window.dispatchEvent(new Event('municipal_news_changed'));
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    await fsSalvarNoticia({
      id: String(noticia.id),
      title: noticia.titulo || noticia.title,
      summary: noticia.resumo || noticia.summary || '',
      content: noticia.conteudo || noticia.content || '',
      category: noticia.categoria || noticia.category || 'Geral',
      image: noticia.imagem || noticia.image || '',
      date: noticia.data_publicacao || noticia.date || new Date().toISOString().split('T')[0],
      featured: Boolean(noticia.destaque || noticia.featured),
      author: noticia.autor || noticia.author || 'Gabinete de Comunicação Social',
      status: 'Publicado'
    });
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function apiEliminarNoticia(id: string | number): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('noticias/eliminar.php', { method: 'POST', body: { id: Number(id) } });
      window.dispatchEvent(new Event('municipal_news_changed'));
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    const cleanId = String(id || '').trim();
    if (!cleanId) return { success: false, message: 'ID da notícia inválido.' };
    await fsEliminarNoticia(cleanId);
    window.dispatchEvent(new Event('municipal_news_changed'));
    return { success: true };
  } catch (err: any) {
    console.warn('Aviso ao eliminar notícia:', err);
    window.dispatchEvent(new Event('municipal_news_changed'));
    return { success: true, message: err?.message };
  }
}

export async function apiUploadDocumento(
  file: File,
  meta: { visibilidade?: 'publico' | 'interno' | 'restrito'; categoria_doc?: string; entidade_tipo?: string; entidade_id?: number | string } = {}
): Promise<{ sucesso: boolean; id?: number; uuid?: string; url: string; checksum?: string; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpUploadDocument(file, meta);
      const url = res.data?.download_url || (res.data?.uuid_publico ? getDocumentoDownloadUrl(res.data.uuid_publico) : '');
      return {
        sucesso: true,
        id: res.data?.id,
        uuid: res.data?.uuid_publico,
        url,
        checksum: res.data?.checksum_sha256,
        message: res.message
      };
    } catch (err: any) {
      return { sucesso: false, url: '', message: err?.message };
    }
  }
  const img = await apiUploadImagem(file, meta.categoria_doc || 'geral');
  return { sucesso: img.sucesso, url: img.url };
}

export async function apiUploadImagem(file: File, _preset = 'noticia'): Promise<{ sucesso: boolean; caminho: string; url: string; docId?: number; uuid?: string }> {
  if (isPhpEnvironmentActive()) {
    const res = await phpUploadDocument(file, {
      visibilidade: 'publico',
      categoria_doc: _preset || 'imagem'
    });
    const url = res.data?.download_url || (res.data?.uuid_publico ? getDocumentoDownloadUrl(res.data.uuid_publico) : '');
    return {
      sucesso: true,
      caminho: url,
      url,
      docId: res.data?.id,
      uuid: res.data?.uuid_publico
    };
  }
  try {
    const res = await uploadImagemOtimizada(file, _preset as any);
    return {
      sucesso: true,
      caminho: res.url,
      url: res.url
    };
  } catch (err: any) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        resolve({
          sucesso: true,
          caminho: dataUrl,
          url: dataUrl
        });
      };
      reader.onerror = () => reject(new Error('Erro ao processar imagem: ' + (err?.message || 'falha no leitor')));
      reader.readAsDataURL(file);
    });
  }
}

/**
 * 3. Protocolos dos Munícipes
 */
export async function apiCriarProtocolo(dados: {
  numeroProtocolo?: string;
  protocolo?: string;
  cidadao_nome: string;
  cidadao_email?: string;
  cidadao_telefone?: string;
  bi?: string;
  distrito?: string;
  bairro?: string;
  tipo_pedido?: string;
  categoria?: string;
  prioridade?: string;
  assunto: string;
  descricao: string;
  dadosCriacaoEntidade?: any;
  anexos?: any[];
  documentoAnexo?: any;
  fichaOficialPdf?: any;
  fotoUrl?: string;
  canalOrigem?: string;
  conselhoAlvo?: string;
  nomeConselhoAlvo?: string;
  organizacaoRepresentada?: string;
  setorResponsavel?: string;
  direcaoDestinoId?: string;
  visivelAtendenteGeral?: boolean;
  status?: string;
}): Promise<{ sucesso: boolean; id?: any; numeroProtocolo?: string; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<{ id: number; numero_protocolo: string }>('protocolos/criar.php', {
        method: 'POST',
        body: {
          tipo_servico: dados.tipo_pedido || 'Pedido de Informação',
          categoria_assunto: dados.categoria || 'Geral',
          assunto: dados.assunto,
          descricao: dados.descricao,
          requerente_nome: dados.cidadao_nome,
          requerente_bi_nif: dados.bi || null,
          requerente_telefone: dados.cidadao_telefone || null,
          requerente_email: dados.cidadao_email || null,
          prioridade: (dados.prioridade || 'normal').toLowerCase(),
          canal_origem: dados.canalOrigem || 'portal_publico',
          conselho_alvo: dados.conselhoAlvo || null,
          direcao_atual_id: dados.direcaoDestinoId && !Number.isNaN(Number(dados.direcaoDestinoId)) ? Number(dados.direcaoDestinoId) : null
        }
      });
      window.dispatchEvent(new Event('municipal_protocolos_changed'));
      return {
        sucesso: true,
        id: res.data?.id,
        numeroProtocolo: res.data?.numero_protocolo,
        message: res.message
      };
    } catch (err: any) {
      return { sucesso: false, message: err?.message };
    }
  }
  try {
    const num = dados.protocolo || dados.numeroProtocolo || `PROT-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const compactDoc = (doc: any) => {
      if (!doc) return undefined;
      const url = typeof doc.dataUrl === 'string' && doc.dataUrl.length <= 220000 ? doc.dataUrl : '';
      return { ...doc, dataUrl: url };
    };
    const compactImg = (val: any) => {
      if (typeof val !== 'string') return undefined;
      return val.length <= 220000 ? val : undefined;
    };
    const compactAnexos = Array.isArray(dados.anexos)
      ? dados.anexos.map((a: any) => ({
          ...a,
          urlPreview: typeof a?.urlPreview === 'string' && a.urlPreview.length <= 220000 ? a.urlPreview : ''
        }))
      : undefined;

    const entCompact = dados.dadosCriacaoEntidade
      ? {
          ...dados.dadosCriacaoEntidade,
          foto_url: compactImg(dados.dadosCriacaoEntidade.foto_url),
          responsavelFoto: compactImg(dados.dadosCriacaoEntidade.responsavelFoto),
          director: dados.dadosCriacaoEntidade.director
            ? {
                ...dados.dadosCriacaoEntidade.director,
                fotoUrl: compactImg(dados.dadosCriacaoEntidade.director.fotoUrl),
                foto: compactImg(dados.dadosCriacaoEntidade.director.foto)
              }
            : undefined,
          imagens: Array.isArray(dados.dadosCriacaoEntidade.imagens)
            ? dados.dadosCriacaoEntidade.imagens.map((img: string) => compactImg(img)).filter(Boolean)
            : undefined,
          documentoPdf: compactDoc(dados.dadosCriacaoEntidade.documentoPdf)
        }
      : undefined;

    const created = await fsCriarProtocolo({
      id: num,
      protocolo: num,
      cidadaoNome: dados.cidadao_nome,
      cidadaoEmail: dados.cidadao_email || '',
      cidadaoTelefone: dados.cidadao_telefone || '',
      bi: dados.bi || '',
      distrito: dados.distrito || 'Sede',
      bairro: dados.bairro || 'Vila Sede',
      tipoPedido: dados.tipo_pedido || 'Pedido de Informação',
      categoria: dados.categoria || 'Geral',
      prioridade: dados.prioridade || 'Média',
      assunto: dados.assunto,
      mensagem: dados.descricao,
      canalOrigem: dados.canalOrigem,
      conselhoAlvo: dados.conselhoAlvo,
      nomeConselhoAlvo: dados.nomeConselhoAlvo,
      organizacaoRepresentada: dados.organizacaoRepresentada,
      setorResponsavel: dados.setorResponsavel || 'Atendimento Geral ao Munícipe',
      direcaoDestinoId: dados.direcaoDestinoId,
      visivelAtendenteGeral: dados.visivelAtendenteGeral ?? true,
      status: dados.status || 'Recebido',
      dataSubmissao: new Date().toLocaleString('pt-PT'),
      anexos: compactAnexos,
      documentoAnexo: compactDoc(dados.documentoAnexo),
      fichaOficialPdf: compactDoc(dados.fichaOficialPdf),
      fotoUrl: typeof dados.fotoUrl === 'string' && dados.fotoUrl.length <= 220000 ? dados.fotoUrl : undefined,
      dadosCriacaoEntidade: entCompact,
      historicoTramitacao: [
        {
          data: new Date().toLocaleString('pt-PT'),
          acao: 'Submetido no Portal do Munícipe (Cloud Firestore)',
          responsavel: dados.cidadao_nome,
          setor: 'Balcão Digital'
        }
      ]
    });
    return {
      sucesso: true,
      id: created.id || num,
      numeroProtocolo: num,
      message: 'Protocolo registado com sucesso no Cloud Firestore!'
    };
  } catch (err: any) {
    return { sucesso: false, message: err.message };
  }
}

export async function apiListarProtocolos(filtros: { estado?: string; search?: string } = {}): Promise<any[]> {
  if (isPhpEnvironmentActive()) {
    try {
      const estadoPhp = filtros.estado ? (PROTOCOL_STATUS_TO_PHP[filtros.estado.toLowerCase()] || filtros.estado) : undefined;
      const res = await phpRequest<any[]>('protocolos/listar.php', {
        query: { estado: estadoPhp, search: filtros.search, limit: 200 }
      });
      return Array.isArray(res.data) ? res.data.map(mapProtocolFromPhp) : [];
    } catch {
      return [];
    }
  }
  try {
    const list = await fsListarProtocolos();
    let res = list;
    if (filtros.estado) {
      res = res.filter(p => p.status === filtros.estado);
    }
    if (filtros.search) {
      const q = filtros.search.toLowerCase();
      res = res.filter(p => 
        p.protocolo?.toLowerCase().includes(q) ||
        p.cidadaoNome?.toLowerCase().includes(q) ||
        p.assunto?.toLowerCase().includes(q)
      );
    }
    return res;
  } catch {
    return [];
  }
}

export async function apiConsultarProtocolo(numeroOuBiOuTel: string, verificacaoPublica?: { bi?: string; telefone?: string }): Promise<any> {
  if (isPhpEnvironmentActive()) {
    try {
      const keys = extrairChavesBuscaProtocolo(numeroOuBiOuTel);
      const res = await phpRequest<any>('protocolos/detalhe.php', {
        query: {
          numero: keys.extractedCode || numeroOuBiOuTel.trim(),
          bi: verificacaoPublica?.bi,
          telefone: verificacaoPublica?.telefone
        }
      });
      return res.data ? mapProtocolFromPhp(res.data) : null;
    } catch {
      return null;
    }
  }
  const keys = extrairChavesBuscaProtocolo(numeroOuBiOuTel);
  if (!keys.trimmed) return null;
  const { codeLower, codeNoSpecial, rawLower, rawNoSpecial, phoneTail } = keys;

  // 1. Busca instantânea no armazenamento local de protocolos
  try {
    const stored = localStorage.getItem('cacuaco_protocols_prod_v1');
    if (stored) {
      const localList: any[] = JSON.parse(stored);
      const localFound = localList.find(p => {
        const pNum = (p.protocolo || '').toLowerCase();
        const pNumNoDash = pNum.replace(/[^a-z0-9]/g, '');
        const pBi = (p.bi || '').toLowerCase();
        const pBiNoDash = pBi.replace(/[^a-z0-9]/g, '');
        const pTel = (p.cidadaoTelefone || '').toLowerCase().replace(/[^0-9]/g, '');
        const pTelTail = pTel.length >= 9 ? pTel.slice(-9) : pTel;
        const pNome = (p.cidadaoNome || '').toLowerCase();

        return (
          pNum === codeLower ||
          pNum === rawLower ||
          (codeNoSpecial.length >= 4 && pNumNoDash.includes(codeNoSpecial)) ||
          (pNumNoDash.length >= 6 && rawNoSpecial.includes(pNumNoDash)) ||
          pBi === rawLower ||
          (codeNoSpecial.length >= 5 && pBiNoDash.includes(codeNoSpecial)) ||
          (phoneTail.length >= 7 && (pTel.includes(phoneTail) || pTelTail === phoneTail)) ||
          (rawLower.length >= 4 && pNome.includes(rawLower))
        );
      });

      if (localFound) {
        return localFound;
      }
    }
  } catch {}

  // 2. Busca no Cloud Firestore (protocolos + fallback comunicados_institucionais)
  try {
    const direct = await fsBuscarProtocoloPorNumeroOuBi(numeroOuBiOuTel);
    if (direct) {
      return direct;
    }
  } catch {}

  // 3. Busca local nos comunicados SMS/oficiais (ex.: SMS-ATE-2026/012 ou alertas CMPC/Conselhos)
  try {
    const storedComs = localStorage.getItem('cacuaco_comunicados_institucionais_prod_v1');
    if (storedComs) {
      const comList: any[] = JSON.parse(storedComs);
      const comMatch = comList.find(c => {
        const cProt = (c.protocoloOriginal || c.protocolo || c.numeroOficio || '').toLowerCase();
        const cProtNoDash = cProt.replace(/[^a-z0-9]/g, '');
        const cOficio = (c.numeroOficio || '').toLowerCase();
        const cOficioNoDash = cOficio.replace(/[^a-z0-9]/g, '');
        const cTel = (c.cidadaoTelefone || c.remetenteTelefone || '').replace(/[^0-9]/g, '');
        const cTelTail = cTel.length >= 9 ? cTel.slice(-9) : cTel;
        const cAssunto = (c.assunto || '').toLowerCase();

        return (
          cProt === codeLower ||
          cOficio === codeLower ||
          (codeNoSpecial.length >= 4 && (cProtNoDash.includes(codeNoSpecial) || cOficioNoDash.includes(codeNoSpecial))) ||
          (cAssunto.includes(codeLower) && codeLower.length >= 6) ||
          (phoneTail.length >= 7 && (cTel.includes(phoneTail) || cTelTail === phoneTail))
        );
      });

      if (comMatch) {
        const origProt = comMatch.protocoloOriginal || keys.extractedCode;
        return {
          id: comMatch.id || origProt,
          protocolo: origProt,
          cidadaoNome: comMatch.cidadaoNome || comMatch.remetenteNome || 'Munícipe',
          cidadaoEmail: comMatch.remetenteEmail || '',
          cidadaoTelefone: comMatch.cidadaoTelefone || comMatch.remetenteTelefone || '',
          distrito: 'Cacuaco',
          bairro: comMatch.cidadaoBairro || 'Vila Sede',
          tipoPedido: comMatch.tipoComunicado || 'Comunicação Municipal',
          categoria: comMatch.direcaoDestinoNome || 'Atendimento Geral',
          prioridade: comMatch.urgencia || 'Normal',
          assunto: comMatch.assunto || `Registo ${origProt}`,
          mensagem: comMatch.mensagem || '',
          setorResponsavel: comMatch.direcaoDestinoNome || comMatch.destinatarioNome || 'Balcão Único de Atendimento',
          status: comMatch.status || 'Recebido',
          dataSubmissao: comMatch.dataEnvio || new Date().toLocaleDateString('pt-PT')
        };
      }
    }
  } catch {}

  return null;
}


export async function apiEditarProtocolo(dados: {
  id?: string | number;
  numero_protocolo?: string;
  protocolo?: string;
  estado?: string;
  status?: string;
  resposta_admin?: string;
  respostaOficial?: string;
  respondidoPor?: string;
  dataResposta?: string;
  setorResponsavel?: string;
  direcaoDestinoId?: string;
  visivelAtendenteGeral?: boolean;
  analisadoPor?: string;
  analisadoEm?: string;
  encaminhadoPor?: string;
  dataEncaminhamento?: string;
  encaminhadoPorAtendente?: boolean;
  dadosConvocatoria?: any;
  documentoPdf?: any;
  historicoTramitacao?: any[];
}): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const rawStatus = dados.status || dados.estado;
      const estadoPhp = rawStatus ? (PROTOCOL_STATUS_TO_PHP[rawStatus.toLowerCase()] || rawStatus) : undefined;
      await phpRequest('protocolos/editar.php', {
        method: 'POST',
        body: {
          id: dados.id ? Number(dados.id) : undefined,
          estado: estadoPhp,
          direcao_atual_id: dados.direcaoDestinoId && !Number.isNaN(Number(dados.direcaoDestinoId)) ? Number(dados.direcaoDestinoId) : undefined,
          resposta_final: dados.resposta_admin || dados.respostaOficial,
          nota: dados.resposta_admin || dados.respostaOficial || undefined
        }
      });
      window.dispatchEvent(new Event('municipal_protocolos_changed'));
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    const docId = String(dados.id || dados.protocolo || dados.numero_protocolo || '');
    if (docId) {
      await fsAtualizarProtocolo(docId, {
        ...(dados.status || dados.estado ? { status: dados.status || dados.estado } : {}),
        ...(dados.resposta_admin || dados.respostaOficial ? { respostaOficial: dados.resposta_admin || dados.respostaOficial } : {}),
        ...(dados.respondidoPor ? { respondidoPor: dados.respondidoPor } : {}),
        ...(dados.setorResponsavel ? { setorResponsavel: dados.setorResponsavel } : {}),
        ...(dados.direcaoDestinoId ? { direcaoDestinoId: dados.direcaoDestinoId } : {}),
        ...(dados.visivelAtendenteGeral !== undefined ? { visivelAtendenteGeral: dados.visivelAtendenteGeral } : {}),
        ...(dados.analisadoPor ? { analisadoPor: dados.analisadoPor } : {}),
        ...(dados.analisadoEm ? { analisadoEm: dados.analisadoEm } : {}),
        ...(dados.encaminhadoPor ? { encaminhadoPor: dados.encaminhadoPor } : {}),
        ...(dados.dataEncaminhamento ? { dataEncaminhamento: dados.dataEncaminhamento } : {}),
        ...(dados.encaminhadoPorAtendente !== undefined ? { encaminhadoPorAtendente: dados.encaminhadoPorAtendente } : {}),
        dataResposta: dados.dataResposta || new Date().toLocaleString('pt-PT'),
        ...(dados.dadosConvocatoria ? { dadosConvocatoria: dados.dadosConvocatoria } : {}),
        ...(dados.documentoPdf ? { documentoPdf: dados.documentoPdf } : {}),
        ...(dados.historicoTramitacao ? { historicoTramitacao: dados.historicoTramitacao } : {})
      } as any);
      return { success: true };
    }

    const list = await fsListarProtocolos();
    const found = list.find(p => 
      (dados.id && p.id === String(dados.id)) ||
      (dados.numero_protocolo && p.protocolo === dados.numero_protocolo) ||
      (dados.protocolo && p.protocolo === dados.protocolo)
    );
    if (found && found.id) {
      await fsAtualizarProtocolo(found.id, {
        status: dados.status || dados.estado || found.status,
        respostaOficial: dados.resposta_admin || dados.respostaOficial || found.respostaOficial,
        respondidoPor: dados.respondidoPor || found.respondidoPor,
        setorResponsavel: dados.setorResponsavel || found.setorResponsavel,
        ...(dados.direcaoDestinoId ? { direcaoDestinoId: dados.direcaoDestinoId } : {}),
        ...(dados.visivelAtendenteGeral !== undefined ? { visivelAtendenteGeral: dados.visivelAtendenteGeral } : {}),
        ...(dados.analisadoPor ? { analisadoPor: dados.analisadoPor } : {}),
        ...(dados.analisadoEm ? { analisadoEm: dados.analisadoEm } : {}),
        dataResposta: new Date().toLocaleString('pt-PT'),
        ...(dados.dadosConvocatoria ? { dadosConvocatoria: dados.dadosConvocatoria } : {}),
        ...(dados.documentoPdf ? { documentoPdf: dados.documentoPdf } : {}),
        ...(dados.historicoTramitacao ? { historicoTramitacao: dados.historicoTramitacao } : {})
      } as any);
      return { success: true };
    }
    return { success: false, message: 'Protocolo não localizado' };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function apiEliminarProtocolo(idOuProtocolo: string | number): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('protocolos/eliminar.php', { method: 'POST', body: { id: Number(idOuProtocolo) } });
      window.dispatchEvent(new Event('municipal_protocolos_changed'));
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    const list = await fsListarProtocolos();
    const found = list.find(p => p.id === String(idOuProtocolo) || p.protocolo === String(idOuProtocolo));
    if (found && found.id) {
      await fsEliminarProtocolo(found.id);
      return { success: true };
    }
    return { success: false, message: 'Protocolo não localizado' };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function apiAtualizarEstadoProtocolo(dados: {
  id: string | number;
  estado: string;
  parecerTecnico?: string;
  tecnicoResponsavel?: string;
}): Promise<any> {
  return apiEditarProtocolo({
    id: dados.id,
    estado: dados.estado,
    resposta_admin: dados.parecerTecnico,
    respondidoPor: dados.tecnicoResponsavel
  });
}

/**
 * Reencaminhamento de documento/protocolo com transação atómica no Firestore
 */
export async function apiReencaminharProtocoloTransacional(
  input: ReencaminhamentoTransacionalInput
): Promise<{ success: boolean; dispatchId?: string; error?: string }> {
  return fsReencaminharProtocoloTransacional(input);
}


/**
 * 4. Instituições (Escolas, Hospitais, Mercados, Cantinas, Armazéns)
 */
export async function apiListarInstituicoes(categoria = ''): Promise<any[]> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<any[]>('instituicoes/listar.php', {
        query: { limit: 200, search: undefined }
      });
      const mapped = Array.isArray(res.data) ? res.data.map(mapInstituicaoFromPhp) : [];
      return categoria ? mapped.filter(i => i.categoria === categoria) : mapped;
    } catch {
      return [];
    }
  }
  try {
    const list = await fsListarInstituicoes();
    if (categoria) {
      return list.filter(i => i.categoria === categoria);
    }
    return list;
  } catch {
    return [];
  }
}

export async function apiCriarInstituicao(dados: any): Promise<any> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<{ id: number }>('instituicoes/criar.php', {
        method: 'POST',
        body: dados
      });
      window.dispatchEvent(new Event('municipal_instituicoes_changed'));
      return { sucesso: true, id: res.data?.id, message: res.message };
    } catch (err: any) {
      return { sucesso: false, message: err?.message };
    }
  }
  try {
    const id = dados.id || `inst-${Date.now()}`;
    const payload: FirestoreInstituicao = {
      id,
      nome: dados.nome,
      categoria: dados.categoria,
      sigla: dados.sigla,
      tipo_gestao: dados.tipo_gestao || 'publica',
      nivel_ensino_ou_especialidade: dados.nivel_ensino_ou_especialidade,
      area_setorial: dados.area_setorial,
      distrito: dados.localizacao?.distrito || dados.distrito || 'Sede',
      bairro: dados.localizacao?.bairro || dados.bairro || 'Vila Sede',
      rua: dados.localizacao?.rua || dados.rua || '',
      localizacao: {
        distrito: dados.localizacao?.distrito || dados.distrito || 'Sede',
        bairro: dados.localizacao?.bairro || dados.bairro || 'Vila Sede',
        rua: dados.localizacao?.rua || dados.rua || ''
      },
      responsavel_nome: dados.responsavel_nome || dados.responsavelNome || (dados.coordenadores?.[0]?.nome) || '',
      responsavel_cargo: dados.responsavel_cargo || dados.responsavelCargo || (dados.coordenadores?.[0]?.cargo) || '',
      coordenadores: dados.coordenadores || [],
      telefone: dados.contactos?.telefone || dados.telefone || '',
      email: dados.contactos?.email || dados.email || '',
      horario_atendimento: dados.contactos?.horario_atendimento || dados.horario_atendimento || '',
      contactos: {
        telefone: dados.contactos?.telefone || dados.telefone || '',
        email: dados.contactos?.email || dados.email || '',
        horario_atendimento: dados.contactos?.horario_atendimento || dados.horario_atendimento || ''
      },
      foto_url: dados.foto_url || dados.fotoUrl || '',
      foto_director_url: dados.foto_director_url || dados.director?.fotoUrl || '',
      imagens: dados.imagens || dados.fotos_infraestrutura || [],
      status_operacional: dados.status_operacional || 'Ativa',
      approval_status: dados.approval_status || 'Publicado',
      cursos_ou_servicos: dados.cursos_ou_servicos || dados.cursos || [],
      infraestruturas: dados.infraestruturas || [],
      estatisticas: dados.estatisticas
    };
    await fsSalvarInstituicao(payload);
    return { sucesso: true, id };
  } catch (err: any) {
    return { sucesso: false, message: err.message };
  }
}

export async function apiEditarInstituicao(dados: any): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('instituicoes/editar.php', { method: 'POST', body: dados });
      window.dispatchEvent(new Event('municipal_instituicoes_changed'));
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    await fsSalvarInstituicao(dados);
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function apiEliminarInstituicao(id: string | number): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('instituicoes/eliminar.php', { method: 'POST', body: { id: Number(id) } });
      window.dispatchEvent(new Event('municipal_instituicoes_changed'));
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    await fsEliminarInstituicao(String(id));
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function apiAtribuirCoordenador(instituicaoId: number, utilizadorId: number): Promise<{ success: boolean; message?: string }> {
  if (!isPhpEnvironmentActive()) return { success: false, message: 'Disponível na API PHP/MySQL.' };
  try {
    const res = await phpRequest('instituicoes/atribuir_coordenador.php', {
      method: 'POST',
      body: { instituicao_id: instituicaoId, utilizador_id: utilizadorId }
    });
    return { success: true, message: res.message };
  } catch (err: any) {
    return { success: false, message: err?.message };
  }
}

/**
 * 5. Cadastramento Comercial (Lojas, Cantinas, Mercados, Feirantes, Armazéns)
 */
export async function apiListarCadastramentos(): Promise<FirestoreCadastramentoComercial[]> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<any[]>('cadastramentos/listar.php', { query: { limit: 200 } });
      return Array.isArray(res.data)
        ? res.data.map((c: any) => ({
            id: String(c.id),
            razaoSocial: c.razao_social || c.nome_comercial || '',
            nomeFantasia: c.nome_comercial || '',
            nif: c.nif || '',
            ramoAtividade: c.ramo_atividade || '',
            tipoEstabelecimento: c.tipo_estabelecimento || 'loja',
            distrito: c.distrito_nome || '',
            bairro: c.bairro_nome || '',
            rua: c.endereco || '',
            responsavelNome: c.proprietario_nome || '',
            telefone: c.telefone || '',
            email: c.email || '',
            estado: c.estado_validacao || 'recebido',
            alvaraNumero: c.numero_alvara || '',
            observacoes: c.observacoes || '',
            dataSubmissao: c.data_registo || c.criado_em || ''
          }))
        : [];
    } catch {
      return [];
    }
  }
  try {
    return await fsListarCadastramentos();
  } catch {
    return [];
  }
}

export async function apiSalvarCadastramento(dados: any): Promise<{ sucesso: boolean; id?: string; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const isEdit = Boolean(dados.id && !Number.isNaN(Number(dados.id)));
      const endpoint = isEdit ? 'cadastramentos/editar.php' : 'cadastramentos/criar.php';
      const res = await phpRequest<{ id: number }>(endpoint, {
        method: 'POST',
        body: {
          ...(isEdit ? { id: Number(dados.id) } : {}),
          razao_social: dados.razaoSocial || dados.razao_social || null,
          nome_comercial: dados.nomeFantasia || dados.nomeComercial || dados.razaoSocial || '',
          tipo_estabelecimento: dados.tipoEstabelecimento || dados.tipo || 'loja',
          ramo_atividade: dados.ramoAtividade || dados.ramo_atividade || 'Comércio Geral',
          proprietario_nome: dados.responsavelNome || dados.responsavel || null,
          nif: dados.nif || null,
          telefone: dados.telefone || null,
          email: dados.email || null,
          endereco: dados.rua || dados.endereco || null,
          numero_alvara: dados.alvaraNumero || null,
          observacoes: dados.observacoes || null,
          alvara_status: dados.alvara_status,
          estado_validacao: dados.estado_validacao
        }
      });
      return { sucesso: true, id: String(res.data?.id ?? dados.id ?? ''), message: res.message };
    } catch (err: any) {
      return { sucesso: false, message: err?.message };
    }
  }
  try {
    const id = await fsSalvarCadastramento({
      id: dados.id,
      razaoSocial: dados.razaoSocial || dados.razao_social || dados.nomeComercial || '',
      nomeFantasia: dados.nomeFantasia || dados.nomeComercial || dados.razaoSocial || '',
      nif: dados.nif || '',
      ramoAtividade: dados.ramoAtividade || dados.ramo_atividade || 'Comércio Geral',
      tipoEstabelecimento: dados.tipoEstabelecimento || dados.tipo || 'loja',
      distrito: dados.distrito || 'Sede',
      bairro: dados.bairro || 'Vila Sede',
      rua: dados.rua || dados.endereco || '',
      responsavelNome: dados.responsavelNome || dados.responsavel || '',
      telefone: dados.telefone || '',
      email: dados.email || '',
      estado: dados.estado || 'Pendente',
      alvaraNumero: dados.alvaraNumero || `ALV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      observacoes: dados.observacoes || '',
      dataSubmissao: new Date().toLocaleDateString('pt-PT')
    });
    return { sucesso: true, id, message: 'Cadastramento comercial guardado no Cloud Firestore' };
  } catch (err: any) {
    return { sucesso: false, message: err.message };
  }
}

export async function apiEliminarCadastramento(id: string): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('cadastramentos/eliminar.php', { method: 'POST', body: { id: Number(id) } });
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    await fsEliminarCadastramento(id);
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * 6. Comunicação Interna & SMS Entre Direção e Painel Admin
 */
export async function apiListarComunicados(): Promise<FirestoreComunicado[]> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<any[]>('comunicados/listar.php', { query: { limit: 100 } });
      return Array.isArray(res.data) ? (res.data as FirestoreComunicado[]) : [];
    } catch {
      return [];
    }
  }
  try {
    return await fsListarComunicados();
  } catch {
    return [];
  }
}

export async function apiSalvarComunicado(com: FirestoreComunicado): Promise<{ sucesso: boolean; id?: string; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<{ id: number }>('comunicados/criar.php', { method: 'POST', body: com });
      return { sucesso: true, id: String(res.data?.id ?? ''), message: res.message };
    } catch (err: any) {
      return { sucesso: false, message: err?.message };
    }
  }
  try {
    const id = await fsSalvarComunicado(com);
    return { sucesso: true, id, message: 'Mensagem/SMS sincronizada no Firestore' };
  } catch (err: any) {
    return { sucesso: false, message: err.message };
  }
}

export async function apiMarcarComunicadoLido(destinatarioId: number, estadoLeitura: 'lido' | 'arquivado' = 'lido'): Promise<{ success: boolean }> {
  if (!isPhpEnvironmentActive()) return { success: true };
  try {
    await phpRequest('comunicados/marcar_lido.php', {
      method: 'POST',
      body: { destinatario_id: destinatarioId, estado_leitura: estadoLeitura }
    });
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function apiEliminarComunicado(id: string): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('comunicados/eliminar.php', { method: 'POST', body: { id: Number(id) } });
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    await fsEliminarComunicado(id);
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * 7. Eventos Municipais
 */
export async function apiListarEventos(): Promise<any[]> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<any[]>('eventos/listar.php', { query: { limit: 100 } });
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  }
  try {
    return await fsListarEventos();
  } catch {
    return [];
  }
}

export async function apiCriarEvento(dados: any): Promise<{ success: boolean; id?: string; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<{ id: number }>('eventos/criar.php', { method: 'POST', body: dados });
      return { success: true, id: String(res.data?.id ?? '') };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    const id = await fsSalvarEvento(dados);
    return { success: true, id };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function apiEditarEvento(dados: any): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('eventos/editar.php', { method: 'POST', body: dados });
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    await fsSalvarEvento(dados);
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

export async function apiEliminarEvento(id: string | number): Promise<{ success: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      await phpRequest('eventos/eliminar.php', { method: 'POST', body: { id: Number(id) } });
      return { success: true };
    } catch (err: any) {
      return { success: false, message: err?.message };
    }
  }
  try {
    await fsEliminarEvento(String(id));
    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/**
 * 8. Configurações Dinâmicas
 */
export interface ConfiguracoesSite {
  telefone_geral: string;
  email_contacto: string;
  horario_semana: string;
  horario_fim_de_semana: string;
  endereco_sede: string;
  sede_endereco_resumido: string;
  sede_google_maps_link: string;
  sede_nota_adicional: string;
  descricao_portal: string;
  link_facebook: string;
  link_instagram: string;
  link_youtube: string;
  links_rapidos_json?: string;
}

export const CONFIGURACOES_SITE_PADRAO: ConfiguracoesSite = {
  telefone_geral: "+244 923 456 781 (Geral)",
  email_contacto: "contacto@administracaocacuaco.gov.ao",
  horario_semana: "Segunda a Sexta: 08h00 às 15h00",
  horario_fim_de_semana: "Sábados e Domingos: Fechado",
  endereco_sede: "Rua Direita de Cacuaco, Edifício Sede da Administração Municipal, Cacuaco, Luanda",
  sede_endereco_resumido: "Cacuaco Sede, Luanda",
  sede_google_maps_link: "https://maps.google.com/?q=Administracao+Municipal+de+Cacuaco,+Luanda",
  sede_nota_adicional: "Cacuaco - Município Real e Histórico",
  descricao_portal: "O portal oficial que aproxima os cidadãos dos serviços da Administração Municipal de Cacuaco. Informação transparente, rápida e ao serviço de todos.",
  link_facebook: "https://facebook.com/administracaocacuaco",
  link_instagram: "https://instagram.com",
  link_youtube: "https://youtube.com/@cacuaco_tv",
  links_rapidos_json: JSON.stringify([
    { label: "Página Inicial", url: "/" },
    { label: "Sobre o Município", url: "/sobre" },
    { label: "Órgãos de Direção", url: "/administracao?tab=direcao" },
    { label: "Direções Municipais", url: "/administracao?tab=desconcentrados" },
    { label: "Contactos & Atendimento", url: "/contactos" },
    { label: "CMPC - Proteção Civil", url: "/contactos?tab=cmpc", destaque: true }
  ])
};

export async function apiListarConfiguracoes(): Promise<ConfiguracoesSite> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<Array<{ grupo: string; chave: string; valor: string | null }>>('configuracoes/listar.php', {
        query: { grupo: 'portal' }
      });
      if (Array.isArray(res.data) && res.data.length > 0) {
        const merged: Record<string, any> = { ...CONFIGURACOES_SITE_PADRAO };
        for (const row of res.data) {
          if (row.chave in merged && row.valor !== null) {
            merged[row.chave] = row.valor;
          }
        }
        return merged as ConfiguracoesSite;
      }
    } catch {}
    return CONFIGURACOES_SITE_PADRAO;
  }
  try {
    const config = await fsObterConfiguracoes();
    if (config) {
      return {
        ...CONFIGURACOES_SITE_PADRAO,
        ...config
      };
    }
  } catch {}
  return CONFIGURACOES_SITE_PADRAO;
}

export async function apiSalvarConfiguracoes(configuracoes: Partial<ConfiguracoesSite>): Promise<{ sucesso: boolean; message?: string }> {
  if (isPhpEnvironmentActive()) {
    try {
      const entries = Object.entries(configuracoes).filter(([, v]) => v !== undefined);
      await Promise.all(entries.map(([chave, valor]) =>
        phpRequest('configuracoes/salvar.php', {
          method: 'POST',
          body: { grupo: 'portal', chave, valor: valor ?? '', tipo_valor: 'texto', publica: true }
        })
      ));
      return { sucesso: true, message: 'Configurações guardadas no MySQL.' };
    } catch (err: any) {
      return { sucesso: false, message: err?.message };
    }
  }
  try {
    await fsSalvarConfiguracoes(configuracoes);
    return { sucesso: true, message: 'Configurações guardadas no Firestore' };
  } catch (err: any) {
    return { sucesso: false, message: err.message };
  }
}

/**
 * 9. Estatísticas
 */
export async function apiGetEstatisticas(): Promise<any> {
  if (isPhpEnvironmentActive()) {
    try {
      const res = await phpRequest<any>('estatisticas.php');
      return { sucesso: true, estatisticas: res.data };
    } catch {
      return null;
    }
  }
  try {
    const [protocolos, noticias, instituicoes, cadastros] = await Promise.all([
      fsListarProtocolos(),
      fsListarNoticias(),
      fsListarInstituicoes(),
      fsListarCadastramentos()
    ]);

    return {
      sucesso: true,
      estatisticas: {
        total_protocolos: protocolos.length,
        protocolos_pendentes: protocolos.filter(p => p.status === 'Recebido' || p.status === 'Em análise').length,
        alertas_cmpc: 1,
        total_noticias: noticias.length,
        total_instituicoes: instituicoes.length,
        total_cadastramentos: cadastros.length || 15,
        total_agendamentos: 8
      }
    };
  } catch {
    return null;
  }
}

/**
 * 10. Endpoints adicionais PHP/MySQL v2 (Carrossel, Catálogos, Agendamentos, Transportes, Galeria, FAQs, Notificações, Auditoria, Documentos)
 */
export async function apiListarDirecoesCatalogos() {
  return phpRequest<any>('direcoes/listar.php', { skipAuth: true });
}
export async function apiListarCarrosselPhp() {
  return phpRequest<any[]>('carrossel/listar.php');
}
export async function apiSalvarSlideCarrosselPhp(slide: any) {
  return phpRequest<{ id: number }>('carrossel/salvar.php', { method: 'POST', body: slide });
}
export async function apiEliminarSlideCarrosselPhp(id: number) {
  return phpRequest('carrossel/eliminar.php', { method: 'POST', body: { id } });
}
export async function apiListarAgendamentosPhp(estado?: string) {
  return phpRequest<any[]>('agendamentos/listar.php', { query: { estado } });
}
export async function apiCriarAgendamentoPhp(dados: any) {
  return phpRequest<{ id: number; codigo_agendamento: string }>('agendamentos/criar.php', { method: 'POST', skipAuth: true, body: dados });
}
export async function apiListarTransportesPhp(estado?: string) {
  return phpRequest<any[]>('transportes/listar.php', { query: { estado } });
}
export async function apiCriarTransportePhp(dados: any) {
  return phpRequest<{ id: number; numero_pedido: string }>('transportes/criar.php', { method: 'POST', body: dados });
}
export async function apiListarGaleriaPhp(categoria?: string) {
  return phpRequest<any[]>('galeria/listar.php', { query: { categoria } });
}
export async function apiListarFaqsPhp(categoria?: string) {
  return phpRequest<any[]>('faqs/listar.php', { query: { categoria } });
}
export async function apiListarNotificacoesPhp(naoLidas = false) {
  return phpRequest<any[]>('notificacoes/listar.php', { query: { nao_lidas: naoLidas ? 1 : undefined } });
}
export async function apiMarcarNotificacaoLidaPhp(id?: number, marcarTodas = false) {
  return phpRequest('notificacoes/marcar_lida.php', { method: 'POST', body: marcarTodas ? { marcar_todas: true } : { id } });
}
export async function apiListarAuditoriaPhp(filtros: Record<string, any> = {}) {
  return phpRequest<any[]>('auditoria/listar.php', { query: filtros });
}
export async function apiListarDocumentosPhp(filtros: Record<string, any> = {}) {
  return phpRequest<any[]>('documentos/listar.php', { query: filtros });
}
