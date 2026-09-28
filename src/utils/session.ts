export interface SessionData {
  user: any;
  token: string;
  activeMainTab?: string;
  timestamp: number;
}

const SESSION_KEY = 'cacuaco_admin_session';
const EXPIRATION_MS = 8 * 60 * 60 * 1000; // 8 hours

export const guardarSessao = (user: any, token: string, activeMainTab: string = 'dashboard') => {
  const sessionData: SessionData = {
    user,
    token,
    activeMainTab,
    timestamp: Date.now()
  };
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData)); // backup persistence
  } catch (e) {
    console.error('Erro ao guardar sessão:', e);
  }
};

export const carregarSessao = (): SessionData | null => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const data: SessionData = JSON.parse(raw);
    if (Date.now() - data.timestamp > EXPIRATION_MS) {
      limparSessao();
      return null;
    }
    return data;
  } catch (e) {
    console.error('Erro ao carregar sessão:', e);
    return null;
  }
};

export const limparSessao = () => {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch (e) {
    console.error('Erro ao limpar sessão:', e);
  }
};
