/**
 * CLIENTE HTTP CENTRALIZADO PARA A API REST PHP v1 (MySQL v2)
 * Portal Oficial da Administração Municipal de Cacuaco Digital
 *
 * Centraliza URLs, modo de backend (VITE_DATA_BACKEND), autenticação Bearer,
 * timeouts, tratamento uniforme de erros, uploads e expiração de sessão.
 */

import { obterTokenSessao, limparSessao } from '../utils/session';

export type DataBackendMode = 'php' | 'firebase';

export interface PhpApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    nao_lidas?: number;
    escopo?: string;
    [key: string]: any;
  };
}

export class PhpApiError extends Error {
  public readonly status: number;
  public readonly payload?: any;
  public readonly isNetworkError: boolean;
  public readonly isTimeout: boolean;

  constructor(
    message: string,
    status = 0,
    options?: { payload?: any; isNetworkError?: boolean; isTimeout?: boolean }
  ) {
    super(message);
    this.name = 'PhpApiError';
    this.status = status;
    this.payload = options?.payload;
    this.isNetworkError = Boolean(options?.isNetworkError);
    this.isTimeout = Boolean(options?.isTimeout);
  }
}

const DEFAULT_TIMEOUT_MS = 15000;

function readEnv(key: string): string {
  try {
    const val = (import.meta as any)?.env?.[key];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

/**
 * Resolve o modo ativo de backend de dados:
 * - Defina VITE_DATA_BACKEND=php no .env (produção AngoWeb / staging) para usar exclusivamente PHP/MySQL.
 * - Mantém 'firebase' por defeito apenas enquanto a validação em servidor PHP/MySQL não for ativada.
 */
export function getDataBackendMode(): DataBackendMode {
  const configured = readEnv('VITE_DATA_BACKEND').toLowerCase();
  if (configured === 'php') return 'php';
  if (configured === 'firebase') return 'firebase';
  return 'firebase';
}

export function isPhpBackendActive(): boolean {
  return getDataBackendMode() === 'php';
}

export function getPhpApiBaseUrl(): string {
  const configured = readEnv('VITE_API_BASE_URL');
  const base = configured || '/api/v1';
  return base.replace(/\/+$/, '');
}

export function buildPhpApiUrl(
  endpoint: string,
  query?: Record<string, string | number | boolean | null | undefined>
): string {
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  let url = `${getPhpApiBaseUrl()}/${cleanEndpoint}`;

  if (query) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && String(v) !== '') {
        params.append(k, String(v));
      }
    }
    const qs = params.toString();
    if (qs) {
      url += (url.includes('?') ? '&' : '?') + qs;
    }
  }
  return url;
}

export function getDocumentoDownloadUrl(uuidPublico: string): string {
  return buildPhpApiUrl('documentos/download.php', { uuid: uuidPublico });
}

export interface PhpRequestOptions extends Omit<RequestInit, 'body'> {
  body?: any;
  query?: Record<string, string | number | boolean | null | undefined>;
  timeoutMs?: number;
  skipAuth?: boolean;
  /** Evita disparar evento global de expiração (ex.: durante o próprio login) */
  ignoreUnauthorizedEvent?: boolean;
}

function handleUnauthorizedSession(skipEvent?: boolean): void {
  if (skipEvent || typeof window === 'undefined') return;
  limparSessao();
  window.dispatchEvent(new CustomEvent('cacuaco_session_expired', {
    detail: { message: 'A sua sessão expirou. Inicie sessão novamente.' }
  }));
}

export async function phpRequest<T = any>(
  endpoint: string,
  options: PhpRequestOptions = {}
): Promise<PhpApiResponse<T>> {
  const {
    body,
    query,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    skipAuth = false,
    ignoreUnauthorizedEvent = false,
    headers: customHeaders,
    method = 'GET',
    ...rest
  } = options;

  const url = buildPhpApiUrl(endpoint, query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...((customHeaders as Record<string, string>) || {})
  };

  if (!isFormData && body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = obterTokenSessao();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  try {
    const response = await fetch(url, {
      ...rest,
      method,
      headers,
      body: body === undefined
        ? undefined
        : isFormData
          ? body
          : typeof body === 'string'
            ? body
            : JSON.stringify(body),
      signal: controller.signal
    });

    clearTimeout(timer);

    const contentType = response.headers.get('content-type') || '';
    let parsed: PhpApiResponse<T> | null = null;

    if (contentType.includes('application/json')) {
      try {
        parsed = (await response.json()) as PhpApiResponse<T>;
      } catch {
        parsed = null;
      }
    } else {
      const text = await response.text().catch(() => '');
      throw new PhpApiError(
        text ? 'Resposta inesperada do servidor PHP (esperado JSON).' : `Erro HTTP ${response.status}`,
        response.status,
        { payload: text }
      );
    }

    if (response.status === 401) {
      handleUnauthorizedSession(ignoreUnauthorizedEvent);
    }

    if (!response.ok || (parsed && parsed.success === false)) {
      throw new PhpApiError(
        parsed?.message || `Falha na comunicação com o servidor (${response.status}).`,
        response.status,
        { payload: parsed }
      );
    }

    if (!parsed) {
      throw new PhpApiError('Resposta JSON vazia do servidor PHP.', response.status);
    }

    return parsed;
  } catch (err: any) {
    clearTimeout(timer);
    if (err instanceof PhpApiError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      throw new PhpApiError('O servidor demorou demasiado a responder (timeout). Tente novamente.', 0, {
        isTimeout: true,
        isNetworkError: true
      });
    }
    throw new PhpApiError(
      'Sem ligação ao servidor da API. Verifique a sua ligação à internet ou o estado do servidor.',
      0,
      { isNetworkError: true, payload: err }
    );
  }
}

export async function phpUploadDocument(
  file: File,
  meta: {
    visibilidade?: 'publico' | 'interno' | 'restrito';
    categoria_doc?: string;
    entidade_tipo?: string;
    entidade_id?: number | string;
  } = {}
): Promise<PhpApiResponse<{
  id: number;
  uuid_publico: string;
  nome_original: string;
  mime_type: string;
  tamanho_bytes: number;
  checksum_sha256: string;
  download_url?: string;
}>> {
  const form = new FormData();
  form.append('ficheiro', file);
  if (meta.visibilidade) form.append('visibilidade', meta.visibilidade);
  if (meta.categoria_doc) form.append('categoria_doc', meta.categoria_doc);
  if (meta.entidade_tipo) form.append('entidade_tipo', meta.entidade_tipo);
  if (meta.entidade_id !== undefined && meta.entidade_id !== null) {
    form.append('entidade_id', String(meta.entidade_id));
  }

  return phpRequest('documentos/upload.php', {
    method: 'POST',
    body: form,
    timeoutMs: 60000
  });
}

export async function checkPhpApiHealth(): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await phpRequest('health.php', { skipAuth: true, timeoutMs: 6000 });
    return { ok: Boolean(res.success), message: res.message || 'API operacional' };
  } catch (err: any) {
    return { ok: false, message: err?.message || 'API indisponível' };
  }
}
