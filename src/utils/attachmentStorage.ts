/**
 * Sistema Unificado de Armazenamento de Anexos (PDFs e Imagens)
 * Utiliza IndexedDB com fallback em memória para suportar ficheiros até 50MB
 * sem sobrecarregar a quota do LocalStorage (5MB) e sem estourar o limite do Firestore (1MB).
 */

const DB_NAME = 'CacuacoMunicipalAttachmentsDB';
const DB_VERSION = 1;
const STORE_NAME = 'anexos_documentos';

export interface AnexoArmazenado {
  id: string;
  nome: string;
  tamanho: string;
  tamanhoBytes: number;
  tipoMime: string;
  dataUrl: string; // Base64 completo do PDF ou Imagem
  dataUpload: string;
  origem?: string;
}

// Cache em memória para acesso síncrono e ultra-rápido
const memoryCache = new Map<string, AnexoArmazenado>();

let dbPromise: Promise<IDBDatabase | null> | null = null;

function getDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }

  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          console.warn('Incapaz de abrir IndexedDB para anexos. Operando com cache em memória.');
          resolve(null);
        };
      } catch (err) {
        console.warn('Exceção ao inicializar IndexedDB:', err);
        resolve(null);
      }
    });
  }
  return dbPromise;
}

/**
 * Salva um anexo (PDF ou Imagem) no armazenamento persistente (IndexedDB + Memória)
 */
export async function salvarAnexoNoStorage(anexo: AnexoArmazenado): Promise<string> {
  if (!anexo.id) {
    anexo.id = `anx-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  // 1. Salvar no cache em memória
  memoryCache.set(anexo.id, anexo);

  // 2. Persistir no IndexedDB
  try {
    const db = await getDb();
    if (db) {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put(anexo);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    }
  } catch (e) {
    console.warn('Erro ao salvar no IndexedDB (mantido em memória):', e);
  }

  return anexo.id;
}

/**
 * Obtém um anexo por ID do armazenamento
 */
export async function obterAnexoDoStorage(id: string): Promise<AnexoArmazenado | null> {
  if (!id) return null;

  // 1. Verificar cache em memória
  if (memoryCache.has(id)) {
    return memoryCache.get(id)!;
  }

  // 2. Consultar IndexedDB
  try {
    const db = await getDb();
    if (db) {
      const item = await new Promise<AnexoArmazenado | null>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });

      if (item) {
        memoryCache.set(id, item);
        return item;
      }
    }
  } catch (e) {
    console.warn('Erro ao ler anexo do IndexedDB:', e);
  }

  return null;
}

/**
 * Converte um arquivo do utilizador (File) diretamente em anexo armazenado de forma confiável
 */
export async function processarEArmazenarFicheiro(
  file: File,
  origem = 'geral'
): Promise<{
  id: string;
  nome: string;
  tamanho: string;
  tamanhoBytes: number;
  tipoMime: string;
  dataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = reader.result as string;
        const tamanhoFormatado = file.size > 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.round(file.size / 1024)} KB`;

        const id = `anx-${origem}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

        const anexo: AnexoArmazenado = {
          id,
          nome: file.name,
          tamanho: tamanhoFormatado,
          tamanhoBytes: file.size,
          tipoMime: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
          dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
          origem
        };

        await salvarAnexoNoStorage(anexo);

        resolve({
          id,
          nome: anexo.nome,
          tamanho: anexo.tamanho,
          tamanhoBytes: anexo.tamanhoBytes,
          tipoMime: anexo.tipoMime,
          dataUrl
        });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Falha ao ler o ficheiro selecionado.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Obtém anexo por nome de ficheiro como fallback
 */
export async function obterAnexoPorNome(nome: string): Promise<AnexoArmazenado | null> {
  if (!nome) return null;
  const cleanNome = nome.toLowerCase().trim();

  // 1. Procurar no cache de memória
  for (const item of memoryCache.values()) {
    if (item.nome && item.nome.toLowerCase().trim() === cleanNome) {
      return item;
    }
  }

  // 2. Procurar no IndexedDB
  try {
    const db = await getDb();
    if (db) {
      const allItems = await new Promise<AnexoArmazenado[]>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });

      for (const item of allItems) {
        if (item.nome && item.nome.toLowerCase().trim() === cleanNome) {
          memoryCache.set(item.id, item);
          return item;
        }
      }
    }
  } catch (e) {
    console.warn('Aviso ao consultar anexo por nome:', e);
  }

  return null;
}

/**
 * Recupera o dataUrl de um documento caso esteja apenas com id, por nome ou se estiver truncado
 */
export async function resolverDataUrlDocumento(doc?: {
  id?: string;
  dataUrl?: string;
  nome?: string;
}): Promise<string> {
  if (!doc) return '';
  if (doc.dataUrl && doc.dataUrl.length > 500 && !doc.dataUrl.startsWith('#')) {
    return doc.dataUrl;
  }
  if (doc.id) {
    const a = await obterAnexoDoStorage(doc.id);
    if (a && a.dataUrl && a.dataUrl.length > 500) return a.dataUrl;
  }
  if (doc.nome) {
    const a = await obterAnexoPorNome(doc.nome);
    if (a && a.dataUrl && a.dataUrl.length > 500) return a.dataUrl;
  }
  return doc.dataUrl || '';
}

