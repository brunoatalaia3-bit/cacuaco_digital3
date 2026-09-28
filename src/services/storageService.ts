/**
 * SERVIÇO DE ARMAZENAMENTO LOCAL (LOCALSTORAGE)
 * Gerenciador centralizado de persistência de dados do Portal Cacuaco Digital.
 */

export const STORAGE_KEYS = {
  NOTICIAS: 'cacuaco_noticias_v1',
  CONTACTOS: 'cacuaco_contactos_v1',
  RECLAMACOES: 'cacuaco_reclamacoes_v1',
  AGENDAMENTOS: 'cacuaco_agendamentos_v1',
  ADMIN_SESSION: 'cacuaco_admin_session_v1',
  CONFIG_SITE: 'cacuaco_config_v1',
  CADASTRAMENTOS: 'cacuaco_cadastramentos_v1',
} as const;

/**
 * Lê dados do LocalStorage com fallback genérico de segurança
 */
export function getStorageData<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const item = localStorage.getItem(key);
    return item ? (JSON.parse(item) as T) : defaultValue;
  } catch (error) {
    console.error(`Erro ao carregar chave ${key} do LocalStorage:`, error);
    return defaultValue;
  }
}

/**
 * Guarda dados no LocalStorage
 */
export function setStorageData<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Erro ao guardar chave ${key} no LocalStorage:`, error);
    return false;
  }
}

/**
 * Remove uma chave do LocalStorage
 */
export function removeStorageData(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Erro ao remover chave ${key} do LocalStorage:`, error);
  }
}
