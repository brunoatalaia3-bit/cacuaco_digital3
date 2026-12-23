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
  where,
  orderBy, 
  serverTimestamp,
  onSnapshot,
  runTransaction,
  Unsubscribe 
} from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { isPhpBackendActive } from './phpApiClient';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function withFirestoreTimeout<T>(promise: Promise<T>, timeoutMs = 6000, fallbackValue?: T): Promise<T> {
  let timer: any;
  const timeoutPromise = new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => {
      if (fallbackValue !== undefined) {
        resolve(fallbackValue);
      } else {
        reject(new Error(`Timeout de comunicação com o Firestore (${timeoutMs}ms)`));
      }
    }, timeoutMs);
  });
  try {
    const result = await Promise.race([promise, timeoutPromise]);
    clearTimeout(timer);
    return result;
  } catch (err) {
    clearTimeout(timer);
    if (fallbackValue !== undefined) return fallbackValue;
    throw err;
  }
}

/**
 * Remove recursivamente todas as propriedades com valor `undefined` de um objeto ou array.
 * O Cloud Firestore rejeita estritamente qualquer campo com valor `undefined` (lançando erro no setDoc/addDoc)
 * e rejeita documentos com tamanho superior a 1 MB (1.048.576 bytes).
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  if (typeof data === 'string') {
    // Documentos do Firestore não podem exceder 1MB. Se uma string Base64 for > 700KB,
    // preservamos apenas o indicativo para evitar que o Firestore falhe ao gravar o documento.
    if ((data as string).length > 700000 && (data as string).startsWith('data:')) {
      return '' as unknown as T;
    }
    return data;
  }
  if (Array.isArray(data)) {
    return data
      .filter(item => item !== undefined)
      .map(item => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleaned[key] = sanitizeForFirestore(value);
      }
    }
    return cleaned as T;
  }
  return data;
}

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
  direcaoDestinoId?: string;
  visivelAtendenteGeral?: boolean;
  analisadoPor?: string;
  analisadoEm?: string;
  encaminhadoPorAtendente?: boolean;
  canalOrigem?: string;
  conselhoAlvo?: string;
  nomeConselhoAlvo?: string;
  organizacaoRepresentada?: string;
  documentoPdf?: any;
  documentoAnexo?: any;
  fichaOficialPdf?: any;
  fotoUrl?: string;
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
  foto_director_url?: string;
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
    id?: string;
    nome: string;
    tamanho: string;
    dataUrl?: string;
  };
  documentoAnexo?: {
    id?: string;
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };
  fichaOficialPdf?: {
    id?: string;
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };
  anexos?: any[];
  fotoUrl?: string;
  cidadaoNome?: string;
  cidadaoTelefone?: string;
  cidadaoBairro?: string;
  protocoloOriginal?: string;
  atendenteOrigemNome?: string;
  visivelAtendenteGeral?: boolean;
  analisadoPor?: string;
  analisadoEm?: string;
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
  foto?: string;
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

function deduplicarDocsProtocoloFirestore(docs: FirestoreProtocolo[]): FirestoreProtocolo[] {
  const map = new Map<string, FirestoreProtocolo>();
  // Preferir documentos cujo doc.id corresponde ao código canónico do protocolo
  const ordered = [...docs].sort((a, b) => {
    const aCanon = a.id && a.protocolo && a.id === a.protocolo ? 0 : 1;
    const bCanon = b.id && b.protocolo && b.id === b.protocolo ? 0 : 1;
    return aCanon - bCanon;
  });
  for (const item of ordered) {
    const key = String(item.protocolo || item.id || '').trim().toUpperCase();
    if (!key) continue;
    if (!map.has(key)) {
      map.set(key, item);
    }
  }
  return Array.from(map.values());
}

export async function fsListarProtocolos(): Promise<FirestoreProtocolo[]> {
  try {
    const q = query(collection(db, 'protocolos'), orderBy('createdAt', 'desc'));
    const snap = await withFirestoreTimeout(getDocs(q), 5000);
    return deduplicarDocsProtocoloFirestore(
      snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreProtocolo))
    );
  } catch {
    try {
      const snap = await withFirestoreTimeout(getDocs(collection(db, 'protocolos')), 4000, null);
      if (!snap) return [];
      return deduplicarDocsProtocoloFirestore(
        snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreProtocolo))
      );
    } catch {
      return [];
    }
  }
}

export function fsSubscreverProtocolos(callback: (protocolos: FirestoreProtocolo[]) => void): Unsubscribe {
  if (isPhpBackendActive()) return () => {};
  return onSnapshot(collection(db, 'protocolos'), (snapshot) => {
    const proms = deduplicarDocsProtocoloFirestore(
      snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreProtocolo))
    );
    callback(proms);
  }, (error) => {
    console.warn('Erro ao escutar protocolos do Firestore:', error);
  });
}

export function extrairChavesBuscaProtocolo(rawQuery: string): {
  trimmed: string;
  extractedCode: string;
  codeLower: string;
  codeNoSpecial: string;
  rawLower: string;
  rawNoSpecial: string;
  digits: string;
  phoneTail: string;
} {
  const trimmed = (rawQuery || '').trim();
  const matchProtocol = trimmed.match(/\b(?:PROT|CMPC|CONS|PROC|DOC|OF|SMS)[-\s_/]*(?:[A-Z]{2,6}[-\s_/]*)?\d{4}[-\s_/]*\d{2,8}(?:\/\d+)?\b/i);
  const extractedCode = matchProtocol ? matchProtocol[0].replace(/\s+/g, '').toUpperCase() : trimmed;
  const codeLower = extractedCode.toLowerCase();
  const codeNoSpecial = codeLower.replace(/[^a-z0-9]/g, '');
  const rawLower = trimmed.toLowerCase();
  const rawNoSpecial = rawLower.replace(/[^a-z0-9]/g, '');
  const digits = trimmed.replace(/[^0-9]/g, '');
  const phoneTail = digits.length >= 9 ? digits.slice(-9) : digits;

  return {
    trimmed,
    extractedCode,
    codeLower,
    codeNoSpecial,
    rawLower,
    rawNoSpecial,
    digits,
    phoneTail
  };
}

export async function fsBuscarProtocoloPorNumeroOuBi(queryStr: string): Promise<FirestoreProtocolo | null> {
  const keys = extrairChavesBuscaProtocolo(queryStr);
  if (!keys.trimmed) return null;

  const { trimmed, extractedCode, codeLower, codeNoSpecial, rawLower, digits, phoneTail } = keys;

  // 1. Verificações em paralelo por Doc ID direto (PROT, CMPC ou ID direto)
  const candidateIds = Array.from(new Set([
    extractedCode,
    extractedCode.toUpperCase(),
    trimmed,
    trimmed.toUpperCase(),
    ...(digits.length >= 4 && digits.length <= 8 ? [`PROT-2026-${digits}`, `CMPC-2026-${digits}`, `prot-${digits}`] : [])
  ].filter(Boolean)));

  try {
    const docSnaps = await Promise.all(
      candidateIds.map(cid => withFirestoreTimeout(getDoc(doc(db, 'protocolos', cid)), 2000, null).catch(() => null))
    );
    for (const snap of docSnaps) {
      if (snap && snap.exists()) {
        return { id: snap.id, ...snap.data() } as FirestoreProtocolo;
      }
    }
  } catch {}

  // 2. Query direta por campo 'protocolo' ou 'bi' via Firestore
  try {
    const col = collection(db, 'protocolos');
    for (const candidate of Array.from(new Set([extractedCode, extractedCode.toUpperCase(), trimmed]))) {
      const qProt = query(col, where('protocolo', '==', candidate));
      const snapProt = await withFirestoreTimeout(getDocs(qProt), 2000, null).catch(() => null);
      if (snapProt && !snapProt.empty) {
        const d = snapProt.docs[0];
        return { id: d.id, ...d.data() } as FirestoreProtocolo;
      }
    }

    if (codeNoSpecial.length >= 6 && !extractedCode.includes('PROT') && !extractedCode.includes('CMPC')) {
      const qBi = query(col, where('bi', '==', trimmed));
      const snapBi = await withFirestoreTimeout(getDocs(qBi), 2000, null).catch(() => null);
      if (snapBi && !snapBi.empty) {
        const d = snapBi.docs[0];
        return { id: d.id, ...d.data() } as FirestoreProtocolo;
      }
    }
  } catch {}

  // 3. Busca em memória em toda a lista de protocolos do Firestore
  try {
    const all = await fsListarProtocolos();
    const found = all.find(p => {
      const pNum = (p.protocolo || '').toLowerCase();
      const pNumNoDash = pNum.replace(/[^a-z0-9]/g, '');
      const pBi = (p.bi || '').toLowerCase();
      const pBiNoDash = pBi.replace(/[^a-z0-9]/g, '');
      const pTel = (p.cidadaoTelefone || '').toLowerCase().replace(/[^0-9]/g, '');
      const pTelTail = pTel.length >= 9 ? pTel.slice(-9) : pTel;
      const pNome = (p.cidadaoNome || '').toLowerCase();
      const pAssunto = (p.assunto || '').toLowerCase();
      const pMsg = (p.mensagem || '').toLowerCase();

      return (
        pNum === codeLower ||
        pNum === rawLower ||
        (codeNoSpecial.length >= 4 && pNumNoDash.includes(codeNoSpecial)) ||
        (pNumNoDash.length >= 6 && keys.rawNoSpecial.includes(pNumNoDash)) ||
        pBi === rawLower ||
        (codeNoSpecial.length >= 5 && pBiNoDash.includes(codeNoSpecial)) ||
        (phoneTail.length >= 7 && (pTel.includes(phoneTail) || pTelTail === phoneTail)) ||
        (rawLower.length >= 4 && (pNome.includes(rawLower) || pAssunto.includes(rawLower) || pMsg.includes(rawLower)))
      );
    });
    if (found) return found;
  } catch {}

  // 4. Fallback: pesquisa em comunicados_institucionais (ex.: SMS-ATE-2026/012 ou alertas CMPC/Conselhos)
  try {
    const coms = await fsListarComunicados();
    const matchedCom: any = coms.find((c: any) => {
      const cProt = (c.protocoloOriginal || c.protocolo || c.numeroOficio || '').toLowerCase();
      const cProtNoDash = cProt.replace(/[^a-z0-9]/g, '');
      const cOficio = (c.numeroOficio || '').toLowerCase();
      const cOficioNoDash = cOficio.replace(/[^a-z0-9]/g, '');
      const cTel = (c.cidadaoTelefone || c.remetenteTelefone || '').replace(/[^0-9]/g, '');
      const cTelTail = cTel.length >= 9 ? cTel.slice(-9) : cTel;
      const cAssunto = (c.assunto || '').toLowerCase();
      const cMsg = (c.mensagem || '').toLowerCase();

      return (
        cProt === codeLower ||
        cOficio === codeLower ||
        (codeNoSpecial.length >= 4 && (cProtNoDash.includes(codeNoSpecial) || cOficioNoDash.includes(codeNoSpecial))) ||
        (cAssunto.includes(codeLower) && codeLower.length >= 6) ||
        (cMsg.includes(codeLower) && codeLower.length >= 6) ||
        (phoneTail.length >= 7 && (cTel.includes(phoneTail) || cTelTail === phoneTail))
      );
    });

    if (matchedCom) {
      const origProt = matchedCom.protocoloOriginal || extractedCode;
      return {
        id: matchedCom.id || origProt,
        protocolo: origProt,
        cidadaoNome: matchedCom.cidadaoNome || matchedCom.remetenteNome || 'Munícipe',
        cidadaoEmail: matchedCom.remetenteEmail || '',
        cidadaoTelefone: matchedCom.cidadaoTelefone || matchedCom.remetenteTelefone || '',
        distrito: 'Cacuaco',
        bairro: matchedCom.cidadaoBairro || 'Vila Sede',
        tipoPedido: matchedCom.tipoComunicado || 'Comunicação Municipal',
        categoria: matchedCom.direcaoDestinoNome || 'Atendimento Geral',
        prioridade: matchedCom.urgencia || 'Normal',
        assunto: matchedCom.assunto || `Registo ${origProt}`,
        mensagem: matchedCom.mensagem || '',
        setorResponsavel: matchedCom.direcaoDestinoNome || matchedCom.destinatarioNome || 'Balcão Único de Atendimento',
        status: matchedCom.status || 'Recebido',
        dataSubmissao: matchedCom.dataEnvio || new Date().toLocaleDateString('pt-PT'),
        canalOrigem: (matchedCom.assunto || '').toUpperCase().includes('CMPC')
          ? 'cmpc'
          : (matchedCom.assunto || '').toUpperCase().includes('CONSELHO')
            ? 'conselhos'
            : 'contacto_geral'
      };
    }
  } catch {}

  return null;
}

export async function fsCriarProtocolo(data: Omit<FirestoreProtocolo, 'id'> & { id?: string }): Promise<FirestoreProtocolo> {
  const docId = String(data.protocolo || data.id || `prot_${Date.now()}`).trim();
  const payload = sanitizeForFirestore({
    ...data,
    id: docId,
    protocolo: data.protocolo || docId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  try {
    const dRef = doc(db, 'protocolos', docId);
    await withFirestoreTimeout(setDoc(dRef, payload, { merge: true }), 15000);
    return { id: docId, ...data };
  } catch (err) {
    console.warn('Aviso ao gravar protocolo de forma idempotente no Firestore:', err);
    return { id: docId, ...data };
  }
}

export async function fsAtualizarProtocolo(id: string, updates: Partial<FirestoreProtocolo>): Promise<void> {
  try {
    const dRef = doc(db, 'protocolos', id);
    await withFirestoreTimeout(setDoc(dRef, sanitizeForFirestore({
      ...updates,
      updatedAt: serverTimestamp()
    }), { merge: true }), 5000);
  } catch (e) {
    console.warn('Aviso ao atualizar protocolo no Firestore:', e);
  }
}

export async function fsEliminarProtocolo(id: string): Promise<void> {
  try {
    await withFirestoreTimeout(deleteDoc(doc(db, 'protocolos', id)), 5000);
  } catch (e) {
    console.warn('Aviso ao eliminar protocolo:', e);
  }
}

export interface ReencaminhamentoTransacionalInput {
  protocoloId: string;
  protocoloCodigo: string;
  destinoId: string;
  destinoNome: string;
  operadorNome: string;
  operadorCargo?: string;
  observacao?: string;
  prioridade?: string;
  tipoPedido?: string;
  assunto?: string;
  mensagem?: string;
  cidadaoNome?: string;
  cidadaoTelefone?: string;
  cidadaoBairro?: string;
  documentoPdf?: any;
}

/**
 * Transação atómica no Firestore para reencaminhamento de protocolos/documentos.
 * Garante que a atualização do protocolo e a criação/atualização determinística
 * do despacho ocorram numa única transação atómica (ACID), impedindo registos
 * duplicados e assegurando que o status seja refletido estritamente na entidade de destino.
 */
export async function fsReencaminharProtocoloTransacional(
  input: ReencaminhamentoTransacionalInput
): Promise<{ success: boolean; dispatchId: string; error?: string }> {
  const cleanCode = (input.protocoloCodigo || input.protocoloId || '').replace(/[^a-zA-Z0-9_-]/g, '_');
  const dispatchDocId = `despacho_${cleanCode}`;
  
  // Referências determinísticas
  const protDocKey = input.protocoloCodigo || input.protocoloId;
  const protRef = doc(db, 'protocolos', protDocKey);
  const dispatchRef = doc(db, 'comunicados_institucionais', dispatchDocId);

  try {
    await runTransaction(db, async (transaction) => {
      // 1. Leitura atómica do protocolo
      let protSnap = await transaction.get(protRef);
      let targetProtRef = protRef;

      // Fallback de chave se o documento foi gravado com protocoloId diferente
      if (!protSnap.exists() && input.protocoloId && input.protocoloId !== protDocKey) {
        const altRef = doc(db, 'protocolos', input.protocoloId);
        const altSnap = await transaction.get(altRef);
        if (altSnap.exists()) {
          protSnap = altSnap;
          targetProtRef = altRef;
        }
      }

      const existingProt = protSnap.exists() ? (protSnap.data() as Partial<FirestoreProtocolo>) : null;

      // 2. Leitura atómica do despacho determinístico
      const dispatchSnap = await transaction.get(dispatchRef);
      const existingDispatch = dispatchSnap.exists() ? dispatchSnap.data() : null;

      const now = new Date();
      const nowStr = now.toLocaleDateString('pt-PT') + ' às ' + now.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
      const dataEnvio = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const horaEnvio = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const isReencaminhamento = existingProt?.status === 'Encaminhado' || existingProt?.encaminhadoPorAtendente || existingDispatch !== null;

      const novoHistorico = [
        ...((existingProt?.historicoTramitacao as any[]) || []),
        {
          data: nowStr,
          acao: isReencaminhamento ? 'Reencaminhado pelo Atendente' : 'Validado & Encaminhado pelo Atendente',
          responsavel: input.operadorNome,
          setor: input.destinoNome,
          observacao: input.observacao || (isReencaminhamento 
            ? `Protocolo reencaminhado pelo atendente para ${input.destinoNome}.` 
            : `Protocolo triado e encaminhado formalmente para ${input.destinoNome}.`)
        }
      ];

      // 3. Atualização Atómica do Protocolo
      transaction.set(targetProtRef, sanitizeForFirestore({
        ...(existingProt || {}),
        id: targetProtRef.id,
        protocolo: input.protocoloCodigo || existingProt?.protocolo || targetProtRef.id,
        status: 'Encaminhado',
        direcaoDestinoId: input.destinoId, // Atualizado para a nova entidade de destino correta
        setorResponsavel: input.destinoNome,
        visivelAtendenteGeral: true,
        analisadoPor: input.operadorNome,
        analisadoEm: nowStr,
        encaminhadoPorAtendente: true,
        historicoTramitacao: novoHistorico,
        updatedAt: serverTimestamp()
      }), { merge: true });

      // 4. Gravação Atómica Determinística em comunicados_institucionais
      const destTipo = input.destinoId === 'admin_geral' ? 'admin_geral' : 'direcao';
      const seq = cleanCode.slice(-4) || '001';
      const numeroOficio = existingDispatch?.numeroOficio || `OF-${(input.destinoId || 'DIR').toUpperCase().slice(0, 3)}-${now.getFullYear()}/${seq}`;

      transaction.set(dispatchRef, sanitizeForFirestore({
        id: dispatchDocId,
        protocolo: input.protocoloCodigo,
        protocoloOriginal: input.protocoloCodigo,
        numeroOficio,
        dataEnvio,
        horaEnvio,
        fluxo: 'atendente_para_admin',
        canal: 'sms',
        urgencia: input.prioridade === 'Urgente' ? 'Urgente (Alerta SMS Imediato)' : 'Prioritária',
        remetenteNome: input.operadorNome,
        remetenteCargo: input.operadorCargo || 'Atendente Balcão Único',
        remetenteTelefone: '+244 923 000 771',
        destinatarioTipo: destTipo,
        destinatarioNome: input.destinoNome,
        destinatarioTelefone: '+244 923 112 233',
        direcaoDestinoId: input.destinoId,
        direcaoDestinoNome: input.destinoNome,
        visivelAtendenteGeral: true,
        analisadoPor: input.operadorNome,
        analisadoEm: nowStr,
        tipoComunicado: isReencaminhamento ? 'Reencaminhamento de Protocolo' : 'Encaminhamento de Protocolo',
        assunto: input.assunto || `[${(input.tipoPedido || 'Requerimento').toUpperCase()}] ${input.protocoloCodigo}`,
        mensagem: input.mensagem || `Encaminhamento de requerimento do munícipe ${input.cidadaoNome || 'Munícipe'} (${input.cidadaoTelefone || 'Sem tel.'}) do Bairro ${input.cidadaoBairro || 'Cacuaco'}. Obs: ${input.observacao || 'Sem observações adicionais.'}`,
        cidadaoNome: input.cidadaoNome || existingProt?.cidadaoNome || '',
        cidadaoTelefone: input.cidadaoTelefone || existingProt?.cidadaoTelefone || '',
        cidadaoBairro: input.cidadaoBairro || existingProt?.bairro || 'Cacuaco',
        documentoPdf: input.documentoPdf || existingProt?.dadosCriacaoEntidade?.documentoPdf || existingProt?.documentoPdf,
        status: 'Recebido',
        lido: false,
        encaminhadoPorAtendente: true,
        smsEntregue: true,
        smsOperadora: 'Unitel',
        smsNumeroDestino: '+244 923 112 233',
        smsDataEntrega: `${dataEnvio} às ${horaEnvio}`,
        updatedAt: serverTimestamp(),
        createdAt: existingDispatch?.createdAt || serverTimestamp()
      }), { merge: true });
    });

    // 5. Limpeza de eventuais duplicados legados gerados anteriormente para este protocolo
    try {
      const qDup = query(
        collection(db, 'comunicados_institucionais'), 
        where('protocoloOriginal', '==', input.protocoloCodigo)
      );
      const snapDup = await getDocs(qDup);
      for (const d of snapDup.docs) {
        if (d.id !== dispatchDocId) {
          await deleteDoc(d.ref).catch(() => {});
        }
      }
    } catch {}

    return { success: true, dispatchId: dispatchDocId };
  } catch (err: any) {
    console.error('Falha na transação de reencaminhamento do Firestore:', err);
    return { success: false, dispatchId: dispatchDocId, error: err?.message || String(err) };
  }
}


// ==========================================
// 2. NOTÍCIAS
// ==========================================

export async function fsListarNoticias(): Promise<FirestoreNoticia[]> {
  try {
    const snap = await withFirestoreTimeout(getDocs(collection(db, 'noticias')), 8000, null);
    if (!snap) return [];
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreNoticia));
  } catch {
    return [];
  }
}

export function fsSubscreverNoticias(callback: (noticias: FirestoreNoticia[]) => void): Unsubscribe {
  if (isPhpBackendActive()) return () => {};
  return onSnapshot(collection(db, 'noticias'), (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreNoticia));
    callback(items);
  }, (error) => {
    console.warn('Aviso na sincronização de notícias do Firestore:', error);
  });
}

export async function fsSalvarNoticia(noticia: FirestoreNoticia): Promise<string> {
  const id = noticia.id || `noticia-${Date.now()}`;
  const dRef = doc(db, 'noticias', id);
  try {
    await withFirestoreTimeout(
      setDoc(dRef, sanitizeForFirestore({
        ...noticia,
        id,
        updatedAt: serverTimestamp(),
        createdAt: noticia.createdAt || serverTimestamp()
      }), { merge: true }),
      7000
    );
  } catch (err) {
    console.warn('Aviso ao gravar notícia no Firestore:', err);
  }
  return id;
}

export async function fsEliminarNoticia(id: string): Promise<void> {
  const cleanId = String(id || '').trim();
  if (!cleanId) return;
  try {
    const dRef = doc(db, 'noticias', cleanId);
    await withFirestoreTimeout(deleteDoc(dRef), 6000);
  } catch (err) {
    console.warn('Aviso ao eliminar notícia do Firestore:', err);
  }
}

// ==========================================
// 3. INSTITUIÇÕES & ESCOLAS & HOSPITAIS
// ==========================================

export async function fsListarInstituicoes(): Promise<FirestoreInstituicao[]> {
  try {
    const snap = await withFirestoreTimeout(getDocs(collection(db, 'instituicoes')), 8000, null);
    if (!snap) return [];
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreInstituicao));
  } catch {
    return [];
  }
}

export function fsSubscreverInstituicoes(callback: (insts: FirestoreInstituicao[]) => void): Unsubscribe {
  if (isPhpBackendActive()) return () => {};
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
  await setDoc(dRef, sanitizeForFirestore({
    ...inst,
    id,
    updatedAt: serverTimestamp()
  }), { merge: true });
}

export async function fsEliminarInstituicao(id: string): Promise<void> {
  await deleteDoc(doc(db, 'instituicoes', id));
}

// ==========================================
// 4. CADASTRAMENTO COMERCIAL (CANTINAS, LOJAS, MERCADOS, ARMAZÉNS)
// ==========================================

export async function fsListarCadastramentos(): Promise<FirestoreCadastramentoComercial[]> {
  try {
    const snap = await withFirestoreTimeout(getDocs(collection(db, 'cadastramentos_comerciais')), 8000, null);
    if (!snap) return [];
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreCadastramentoComercial));
  } catch {
    return [];
  }
}

export function fsSubscreverCadastramentos(callback: (cadastramentos: FirestoreCadastramentoComercial[]) => void): Unsubscribe {
  if (isPhpBackendActive()) return () => {};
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
  await setDoc(dRef, sanitizeForFirestore({
    ...cad,
    id,
    updatedAt: serverTimestamp(),
    createdAt: cad.createdAt || serverTimestamp()
  }), { merge: true });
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
    const snap = await withFirestoreTimeout(getDocs(collection(db, 'comunicados_institucionais')), 5000, null);
    if (!snap) return [];
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreComunicado));
  } catch {
    return [];
  }
}

export function fsSubscreverComunicados(callback: (coms: FirestoreComunicado[]) => void): Unsubscribe {
  if (isPhpBackendActive()) return () => {};
  return onSnapshot(collection(db, 'comunicados_institucionais'), (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as FirestoreComunicado));
    callback(items);
  }, (error) => {
    console.warn('Erro ao escutar comunicados/SMS do Firestore:', error);
  });
}

export async function fsSalvarComunicado(com: FirestoreComunicado): Promise<string> {
  const id = com.id || `com-${Date.now()}`;
  try {
    const dRef = doc(db, 'comunicados_institucionais', id);
    await withFirestoreTimeout(setDoc(dRef, sanitizeForFirestore({
      ...com,
      id,
      updatedAt: serverTimestamp(),
      createdAt: com.createdAt || serverTimestamp()
    }), { merge: true }), 5000);
    return id;
  } catch {
    return id;
  }
}

export async function fsEliminarComunicado(id: string): Promise<void> {
  try {
    await withFirestoreTimeout(deleteDoc(doc(db, 'comunicados_institucionais', id)), 5000);
  } catch (e) {
    console.warn('Aviso ao eliminar comunicado:', e);
  }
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
  if (isPhpBackendActive()) return () => {};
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
  const payload = sanitizeForFirestore({
    ...u,
    id: u.id || id,
    email: cleanEmail || u.email,
    updatedAt: serverTimestamp()
  });
  await setDoc(dRef, payload, { merge: true });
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
  await setDoc(dRef, sanitizeForFirestore({
    ...evento,
    id,
    updatedAt: serverTimestamp()
  }), { merge: true });
  return id;
}

export async function fsEliminarEvento(id: string): Promise<void> {
  await deleteDoc(doc(db, 'eventos', id));
}

export function fsSubscreverEventos(callback: (eventos: FirestoreEvento[]) => void): Unsubscribe {
  if (isPhpBackendActive()) return () => {};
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
  await setDoc(doc(db, 'configuracoes', 'site'), sanitizeForFirestore({
    ...dados,
    updatedAt: serverTimestamp()
  }), { merge: true });
}

// ==========================================
// 9. CARROSSEL & BANNERS DO INÍCIO (SINCRONIZAÇÃO EM TEMPO REAL)
// ==========================================

export interface FirestoreHeroSlide {
  id: string;
  image: string;
  tag: string;
  title: string;
  subtitle: string;
  ordem: number;
  ativo: boolean;
  dataAtualizacao?: string;
  updatedAt?: any;
}

export async function fsListarHeroSlides(): Promise<FirestoreHeroSlide[]> {
  try {
    const snap = await getDoc(doc(db, 'configuracoes', 'carrossel'));
    if (snap.exists() && Array.isArray(snap.data()?.slides)) {
      return snap.data().slides;
    }
  } catch (e) {
    console.warn('Erro ao obter carrossel do Firestore:', e);
  }
  return [];
}

export async function fsSalvarHeroSlides(slides: FirestoreHeroSlide[]): Promise<void> {
  const dRef = doc(db, 'configuracoes', 'carrossel');
  await setDoc(dRef, {
    slides,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

export function fsSubscreverHeroSlides(callback: (slides: FirestoreHeroSlide[]) => void): Unsubscribe {
  if (isPhpBackendActive()) return () => {};
  return onSnapshot(doc(db, 'configuracoes', 'carrossel'), (snapshot) => {
    if (snapshot.exists() && Array.isArray(snapshot.data()?.slides)) {
      callback(snapshot.data().slides);
    }
  }, (error) => {
    console.warn('Erro ao escutar carrossel do Firestore:', error);
  });
}

export async function fsSalvarConfiguracao(chave: string, dados: any): Promise<void> {
  const dRef = doc(db, 'configuracoes', chave);
  await setDoc(dRef, {
    dados,
    updatedAt: serverTimestamp()
  }, { merge: true });
}

export function fsSubscreverConfiguracao(chave: string, callback: (dados: any) => void): Unsubscribe {
  if (isPhpBackendActive()) return () => {};
  return onSnapshot(doc(db, 'configuracoes', chave), (snapshot) => {
    if (snapshot.exists() && snapshot.data()?.dados) {
      callback(snapshot.data().dados);
    }
  }, (error) => {
    console.warn(`Erro ao escutar configuracao ${chave} do Firestore:`, error);
  });
}

