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
    localStorage.removeItem('cacuaco_admin_token');
    localStorage.removeItem('cacuaco_active_user_session');
    sessionStorage.removeItem('cacuaco_active_user_session');
  } catch (e) {
    console.error('Erro ao limpar sessão:', e);
  }
};

export const estaSessaoExpirada = (data: SessionData | null): boolean => {
  if (!data || !data.timestamp) return true;
  return Date.now() - data.timestamp > EXPIRATION_MS;
};

export const obterTokenSessao = (): string | null => {
  try {
    const sessao = carregarSessao();
    if (sessao && !estaSessaoExpirada(sessao) && sessao.token) {
      return sessao.token;
    }
    const legacy = localStorage.getItem('cacuaco_admin_token');
    return legacy && legacy.trim() !== '' ? legacy.trim() : null;
  } catch {
    return null;
  }
};

export const atualizarTokenSessao = (token: string, user?: any) => {
  const atual = carregarSessao();
  guardarSessao(user ?? atual?.user ?? null, token, atual?.activeMainTab ?? 'dashboard');
  try {
    localStorage.setItem('cacuaco_admin_token', token);
  } catch (e) {
    console.error('Erro ao atualizar token de sessão:', e);
  }
};

