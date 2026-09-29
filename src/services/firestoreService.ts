import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  serverTimestamp,
  onSnapshot,
  Unsubscribe 
} from 'firebase/firestore';
import { db } from '../firebase/config';

// ==========================================
// 1. INTERFACES DE DADOS FIRESTORE
// ==========================================

export interface FirestoreProtocolo {
  id?: string;
  protocolo: string;
  cidadaoNome: string;
  cidadaoEmail?: string;
  cidadaoTelefone: string;
  bi?: string;
  distrito: string;
  bairro: string;
  tipoPedido: string;
  categoria: string;
  prioridade: string;
  assunto: string;
  mensagem: string;
  setorResponsavel: string;
  status: string;
  respostaOficial?: string;
  respondidoPor?: string;
  dataResposta?: string;
  dataSubmissao?: string;
  historicoTramitacao?: any[];
  anexos?: any[];
  dadosCriacaoEntidade?: any;
  createdAt?: any;
  updatedAt?: any;
}

export interface FirestoreNoticia {
  id?: string;
  title: string;
  summary: string;
  content: string;
  category: string;
  image: string;
  date: string;
  featured: boolean;
  author: string;
  status: string;
  views?: number;
  publishedAt?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface FirestoreInstituicao {
  id: string;
  nome: string;
  categoria: string;
  sigla?: string;
  tipo_gestao?: string;
  nivel_ensino_ou_especialidade?: string;
  area_setorial?: string;
  distrito?: string;
  bairro?: string;
  rua?: string;
  localizacao?: {
    distrito: string;
    bairro: string;
    rua: string;
  };
  responsavel_nome?: string;
  responsavel_cargo?: string;
  coordenadores?: any[];
  telefone?: string;
  email?: string;
  horario_atendimento?: string;
  contactos?: {
    telefone: string;
    email: string;
    horario_atendimento: string;
  };
  foto_url?: string;
  imagens?: string[];
  status_operacional?: string;
  approval_status?: string;
  cursos_servicos?: string[];
  cursos_ou_servicos?: string[];
  infraestruturas?: string[];
  estatisticas?: {
    utentes_alunos_qtd?: number;
    funcionarios_qtd?: number;
    salas_ou_leitos_qtd?: number;
  };
  createdAt?: any;
  updatedAt?: any;
}

export interface FirestoreCadastramentoComercial {
  id?: string;
  razaoSocial: string;
  nomeFantasia: string;
  nif: string;
  ramoAtividade: string;
  tipoEstabelecimento: string; // cantina, loja, mercado, armazém, feirante, outro
  distrito: string;
  bairro: string;
  rua?: string;
  responsavelNome: string;
  telefone: string;
  email?: string;
  estado: string; // Pendente, Em Análise, Aprovado, Rejeitado
  alvaraNumero?: string;
  observacoes?: string;
  dataSubmissao?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface FirestoreComunicado {
  id?: string;
  numeroOficio?: string;
  protocolo?: string;
  dataEnvio: string;
  horaEnvio?: string;
  fluxo?: string;
  canal?: string;
  urgencia?: string;
  instituicaoOrigemId?: string;
  instituicaoOrigemNome?: string;
  direcaoOrigemId?: string;
  direcaoOrigemNome?: string;
  destinatarioTipo?: string;
  destinatarioNome?: string;
  direcaoDestinoId?: string;
  direcaoDestinoNome?: string;
  remetenteNome?: string;
  remetenteCargo?: string;
  remetenteEmail?: string;
  remetenteTelefone?: string;
  tipoComunicado?: string;
  assunto?: string;
  mensagem?: string;
  documentoPdf?: {
    nome: string;
    tamanho: string;
    dataUrl?: string;
  };
  smsEntregue?: boolean;
  smsOperadora?: string;
  smsNumeroDestino?: string;
  smsDataEntrega?: string;
  status: string;
  despachoOficial?: any;
  lido?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface FirestoreUsuario {
  id: number | string;
  nome: string;
  email: string;
  senha?: string;
  cargo: string;
  nivel: string;
  ambitoTipo?: string;
  direcaoId?: string;
  direcaoNome?: string;
  areaSetorial?: string;
  instituicoesIds?: string[];
  instituicaoDesignada?: string;
  permissoes?: string[];
  modulosAutorizados?: string[];
  status: string;
  ultimoAcesso?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface FirestoreEvento {
  id?: string;
  titulo: string;
  descricao?: string;
  data: string;
  hora?: string;
  local?: string;
  categoria?: string;
  organizador?: string;
  createdAt?: any;
  updatedAt?: any;
}

// ==========================================
// 1. PROTOCOLOS (LEITURA, ESCRITA, SNAPSHOT)
// ==========================================

export async function fsListarProtocolos(): Promise<FirestoreProtocolo[]> {
  try {
    const q = query(collection(db, 'protocolos'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreProtocolo));
  } catch {
    const snap = await getDocs(collection(db, 'protocolos'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreProtocolo));
  }
}

export function fsSubscreverProtocolos(callback: (protocolos: FirestoreProtocolo[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'protocolos'), (snapshot) => {
    const proms = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreProtocolo));
    callback(proms);
  }, (error) => {
    console.warn('Erro ao escutar protocolos do Firestore:', error);
  });
}

export async function fsCriarProtocolo(data: Omit<FirestoreProtocolo, 'id'>): Promise<FirestoreProtocolo> {
  const col = collection(db, 'protocolos');
  const payload = {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const docRef = await addDoc(col, payload);
  return { id: docRef.id, ...data };
}

export async function fsAtualizarProtocolo(id: string, updates: Partial<FirestoreProtocolo>): Promise<void> {
  const dRef = doc(db, 'protocolos', id);
  await updateDoc(dRef, {
    ...updates,
    updatedAt: serverTimestamp()
  });
}

export async function fsEliminarProtocolo(id: string): Promise<void> {
  await deleteDoc(doc(db, 'protocolos', id));
}

// ==========================================
// 2. NOTÍCIAS
// ==========================================

export async function fsListarNoticias(): Promise<FirestoreNoticia[]> {
  try {
    const snap = await getDocs(collection(db, 'noticias'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreNoticia));
  } catch (err) {
    console.error('Erro ao listar notícias no Firestore:', err);
    return [];
  }
}

export function fsSubscreverNoticias(callback: (noticias: FirestoreNoticia[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'noticias'), (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreNoticia));
    callback(items);
  }, (error) => {
    console.warn('Erro ao escutar notícias do Firestore:', error);
  });
}

export async function fsSalvarNoticia(noticia: FirestoreNoticia): Promise<string> {
  const id = noticia.id || `noticia-${Date.now()}`;
  const dRef = doc(db, 'noticias', id);
  await setDoc(dRef, {
    ...noticia,
    id,
    updatedAt: serverTimestamp(),
    createdAt: noticia.createdAt || serverTimestamp()
  }, { merge: true });
  return id;
}

export async function fsEliminarNoticia(id: string): Promise<void> {
  await deleteDoc(doc(db, 'noticias', id));
}

// ==========================================
// 3. INSTITUIÇÕES & ESCOLAS & HOSPITAIS
// ==========================================

export async function fsListarInstituicoes(): Promise<FirestoreInstituicao[]> {
  try {
    const snap = await getDocs(collection(db, 'instituicoes'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreInstituicao));
  } catch {
    return [];
  }
}

export function fsSubscreverInstituicoes(callback: (insts: FirestoreInstituicao[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'instituicoes'), (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreInstituicao));
    callback(items);
  }, (error) => {
    console.warn('Erro ao escutar instituições do Firestore:', error);
  });
}

export async function fsSalvarInstituicao(inst: FirestoreInstituicao): Promise<void> {
  const id = inst.id || `inst-${Date.now()}`;
  const dRef = doc(db, 'instituicoes', id);
  await setDoc(dRef, {
    ...inst,
    id,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

export async function fsEliminarInstituicao(id: string): Promise<void> {
  await deleteDoc(doc(db, 'instituicoes', id));
}

// ==========================================
// 4. CADASTRAMENTO COMERCIAL (CANTINAS, LOJAS, MERCADOS, ARMAZÉNS)
// ==========================================

export async function fsListarCadastramentos(): Promise<FirestoreCadastramentoComercial[]> {
  try {
    const snap = await getDocs(collection(db, 'cadastramentos_comerciais'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreCadastramentoComercial));
  } catch {
    return [];
  }
}

export function fsSubscreverCadastramentos(callback: (cadastramentos: FirestoreCadastramentoComercial[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'cadastramentos_comerciais'), (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreCadastramentoComercial));
    callback(items);
  }, (error) => {
    console.warn('Erro ao escutar cadastramentos comerciais:', error);
  });
}

export async function fsSalvarCadastramento(cad: FirestoreCadastramentoComercial): Promise<string> {
  const id = cad.id || `comercial-${Date.now()}`;
  const dRef = doc(db, 'cadastramentos_comerciais', id);
  await setDoc(dRef, {
    ...cad,
    id,
    updatedAt: serverTimestamp(),
    createdAt: cad.createdAt || serverTimestamp()
  }, { merge: true });
  return id;
}

export async function fsEliminarCadastramento(id: string): Promise<void> {
  await deleteDoc(doc(db, 'cadastramentos_comerciais', id));
}

// ==========================================
// 5. COMUNICADOS INTERNOS, SMS E DESPACHOS ENTRE DIREÇÃO E ADMIN
// ==========================================

export async function fsListarComunicados(): Promise<FirestoreComunicado[]> {
  try {
    const snap = await getDocs(collection(db, 'comunicados_institucionais'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreComunicado));
  } catch {
    return [];
  }
}

export function fsSubscreverComunicados(callback: (coms: FirestoreComunicado[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'comunicados_institucionais'), (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreComunicado));
    callback(items);
  }, (error) => {
    console.warn('Erro ao escutar comunicados/SMS do Firestore:', error);
  });
}

export async function fsSalvarComunicado(com: FirestoreComunicado): Promise<string> {
  const id = com.id || `com-${Date.now()}`;
  const dRef = doc(db, 'comunicados_institucionais', id);
  await setDoc(dRef, {
    ...com,
    id,
    updatedAt: serverTimestamp(),
    createdAt: com.createdAt || serverTimestamp()
  }, { merge: true });
  return id;
}

export async function fsEliminarComunicado(id: string): Promise<void> {
  await deleteDoc(doc(db, 'comunicados_institucionais', id));
}

// ==========================================
// 6. UTILIZADORES MULTI-DISPOSITIVO
// ==========================================

export async function fsListarUtilizadores(): Promise<FirestoreUsuario[]> {
  try {
    const snap = await getDocs(collection(db, 'usuarios'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreUsuario));
  } catch {
    return [];
  }
}

export function fsSubscreverUtilizadores(callback: (users: FirestoreUsuario[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'usuarios'), (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreUsuario));
    callback(items);
  }, (error) => {
    console.warn('Erro ao escutar utilizadores do Firestore:', error);
  });
}

export async function fsObterUtilizadorPorEmail(email: string): Promise<FirestoreUsuario | null> {
  try {
    const cleanEmail = email.toLowerCase().trim();
    const cleanId = `user_${cleanEmail.replace(/[^a-z0-9_-]/g, '_')}`;
    const snap = await getDoc(doc(db, 'usuarios', cleanId));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as FirestoreUsuario;
    }
    const all = await fsListarUtilizadores();
    const found = all.find(u => (u.email || '').toLowerCase().trim() === cleanEmail);
    return found || null;
  } catch {
    return null;
  }
}

export async function fsSalvarUtilizador(u: FirestoreUsuario): Promise<string> {
  const cleanEmail = (u.email || '').toLowerCase().trim();
  const id = cleanEmail ? `user_${cleanEmail.replace(/[^a-z0-9_-]/g, '_')}` : String(u.id);
  const dRef = doc(db, 'usuarios', id);
  await setDoc(dRef, {
    ...u,
    id: u.id || id,
    email: cleanEmail || u.email,
    updatedAt: serverTimestamp()
  }, { merge: true });
  return id;
}

export async function fsEliminarUtilizador(idOrEmail: string | number): Promise<void> {
  const raw = String(idOrEmail).toLowerCase().trim();
  const cleanId = raw.includes('@') ? `user_${raw.replace(/[^a-z0-9_-]/g, '_')}` : raw;
  try {
    await deleteDoc(doc(db, 'usuarios', cleanId));
  } catch {}
  if (cleanId !== raw) {
    try {
      await deleteDoc(doc(db, 'usuarios', raw));
    } catch {}
  }

  // Garantir que qualquer documento com o mesmo email ou ID seja eliminado do Firestore
  try {
    const snap = await getDocs(collection(db, 'usuarios'));
    for (const d of snap.docs) {
      const data = d.data();
      const docEmail = (data.email || '').toLowerCase().trim();
      const docId = String(data.id || d.id).toLowerCase().trim();
      if ((raw.includes('@') && docEmail === raw) || docId === raw || d.id === cleanId) {
        await deleteDoc(doc(db, 'usuarios', d.id));
      }
    }
  } catch (err) {
    console.warn('Aviso ao eliminar documento de utilizador no Firestore:', err);
  }
}

// ==========================================
// 7. EVENTOS MUNICIPAIS
// ==========================================

export async function fsListarEventos(): Promise<FirestoreEvento[]> {
  try {
    const snap = await getDocs(collection(db, 'eventos'));
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreEvento));
  } catch {
    return [];
  }
}

export async function fsSalvarEvento(evento: FirestoreEvento): Promise<string> {
  const id = evento.id || `evento-${Date.now()}`;
  const dRef = doc(db, 'eventos', id);
  await setDoc(dRef, {
    ...evento,
    id,
    updatedAt: serverTimestamp()
  }, { merge: true });
  return id;
}

export async function fsEliminarEvento(id: string): Promise<void> {
  await deleteDoc(doc(db, 'eventos', id));
}

export function fsSubscreverEventos(callback: (eventos: FirestoreEvento[]) => void): Unsubscribe {
  return onSnapshot(collection(db, 'eventos'), (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreEvento));
    callback(items);
  }, (error) => {
    console.warn('Erro ao escutar eventos do Firestore:', error);
  });
}

// ==========================================
// 8. CONFIGURAÇÕES
// ==========================================

export async function fsObterConfiguracoes(): Promise<any> {
  try {
    const dSnap = await getDoc(doc(db, 'configuracoes', 'site'));
    if (dSnap.exists()) {
      return dSnap.data();
    }
  } catch {}
  return null;
}

export async function fsSalvarConfiguracoes(dados: any): Promise<void> {
  await setDoc(doc(db, 'configuracoes', 'site'), {
    ...dados,
    updatedAt: serverTimestamp()
  }, { merge: true });
}
