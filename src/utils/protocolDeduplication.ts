import { CitizenProtocol } from '../data/municipalStore';

const PT_MONTHS: Record<string, number> = {
  jan: 0,
  fev: 1,
  mar: 2,
  abr: 3,
  mai: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  set: 8,
  out: 9,
  nov: 10,
  dez: 11
};

/**
 * Normaliza o código textual de um protocolo para efeito de chave única
 */
export const normalizeProtocolCode = (input?: string | null): string => {
  if (!input) return '';
  return String(input)
    .trim()
    .toUpperCase()
    .replace(/^#+/, '')
    .trim();
};

/**
 * Extrai uma chave canónica única e segura para evitar qualquer duplicação de protocolos.
 * Se o item tiver 'PROT-2026-815289' em 'protocolo' ou 'id' ou 'numeroProtocolo',
 * a chave retornada será sempre 'PROT-2026-815289'.
 */
export const getProtocolDeduplicationKey = (p: {
  id?: string;
  protocolo?: string;
  numeroProtocolo?: string;
  bi?: string;
  cidadaoTelefone?: string;
  assunto?: string;
}): string => {
  const prot = normalizeProtocolCode(p.protocolo || (p as any).numero_protocolo || (p as any).numeroProtocolo);
  if (prot && (prot.startsWith('PROT-') || prot.startsWith('CMPC-'))) {
    return prot;
  }

  const idStr = normalizeProtocolCode(p.id);
  if (idStr && (idStr.startsWith('PROT-') || idStr.startsWith('CMPC-'))) {
    return idStr;
  }

  if (prot) return prot;
  if (idStr) return idStr;

  // Fallback seguro baseado em telefone + BI + assunto para evitar duplicação de submissões idênticas
  const tel = (p.cidadaoTelefone || '').replace(/\D/g, '');
  const bi = (p.bi || '').trim().toUpperCase();
  const assunto = (p.assunto || '').trim().toLowerCase().slice(0, 35);
  return `SIG_${tel}_${bi}_${assunto}`;
};

/**
 * Deduplica estritamente uma lista de protocolos, unificando estados mais recentes.
 */
export const deduplicateProtocols = <T extends CitizenProtocol>(list: T[]): T[] => {
  if (!Array.isArray(list) || list.length === 0) return [];

  const map = new Map<string, T>();

  for (const item of list) {
    if (!item) continue;
    const key = getProtocolDeduplicationKey(item);
    const existing = map.get(key);

    if (!existing) {
      map.set(key, item);
    } else {
      // Unifica informações preservando estado encaminhado, histórico mais longo e observações
      const hasForwarded = item.status === 'Encaminhado' || item.encaminhadoPorAtendente || existing.status === 'Encaminhado' || existing.encaminhadoPorAtendente;
      const statusFinal = hasForwarded ? 'Encaminhado' : (item.status && item.status !== 'Recebido' ? item.status : existing.status);
      const historicoTramitacao = (item.historicoTramitacao?.length || 0) >= (existing.historicoTramitacao?.length || 0)
        ? item.historicoTramitacao
        : existing.historicoTramitacao;

      map.set(key, {
        ...existing,
        ...item,
        status: statusFinal,
        encaminhadoPorAtendente: hasForwarded,
        direcaoDestinoId: item.direcaoDestinoId || existing.direcaoDestinoId,
        setorResponsavel: item.setorResponsavel || existing.setorResponsavel,
        historicoTramitacao
      });
    }
  }

  return Array.from(map.values());
};

/**
 * Converte qualquer formato de data/hora usado na aplicação para um timestamp numérico (ms).
 * Exemplos suportados:
 * - "02/11/2026, 19:55:51"
 * - "02/11/2026 19:55"
 * - "2 Nov, 20:21"
 * - "26 Out, 19:49"
 * - "2026-11-02, 20:21"
 * - "2026-11-02T20:21:00Z"
 */
export function parseArrivalTimestamp(dateStr?: string, timeStr?: string): number {
  if (!dateStr && !timeStr) return 0;
  const combined = `${dateStr || ''} ${timeStr || ''}`.trim();
  if (!combined) return 0;

  // 1. Tentar parser nativo ISO / RFC
  const standard = Date.parse(combined);
  if (!isNaN(standard) && standard > 946684800000) {
    return standard;
  }

  // 2. Formato Português: DD/MM/YYYY [às / , / ' '] HH:MM[:SS]
  const slashMatch = combined.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[^\d]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (slashMatch) {
    const day = parseInt(slashMatch[1], 10);
    const month = parseInt(slashMatch[2], 10) - 1;
    const year = parseInt(slashMatch[3], 10);
    const hour = slashMatch[4] ? parseInt(slashMatch[4], 10) : 0;
    const min = slashMatch[5] ? parseInt(slashMatch[5], 10) : 0;
    const sec = slashMatch[6] ? parseInt(slashMatch[6], 10) : 0;
    return new Date(year, month, day, hour, min, sec).getTime();
  }

  // 3. Formato YYYY-MM-DD [HH:MM[:SS]]
  const isoMatch = combined.match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:[^\d]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    const hour = isoMatch[4] ? parseInt(isoMatch[4], 10) : 0;
    const min = isoMatch[5] ? parseInt(isoMatch[5], 10) : 0;
    const sec = isoMatch[6] ? parseInt(isoMatch[6], 10) : 0;
    return new Date(year, month, day, hour, min, sec).getTime();
  }

  // 4. Formato Textual: "2 Nov, 20:21" ou "26 Out, 19:49" ou "2 de Novembro de 2026"
  const ptMatch = combined.match(/(\d{1,2})\s+(?:de\s+)?([a-zA-Z]{3,})(?:[^\d]+(?:(\d{4})[^\d]+)?)?(?:(?:[àa]s\s*|,\s*|\s+)(\d{1,2}):(\d{1,2}))?/i);
  if (ptMatch) {
    const day = parseInt(ptMatch[1], 10);
    const mStr = ptMatch[2].toLowerCase().slice(0, 3);
    const month = PT_MONTHS[mStr] !== undefined ? PT_MONTHS[mStr] : 0;
    const year = ptMatch[3] ? parseInt(ptMatch[3], 10) : 2026;
    const hour = ptMatch[4] ? parseInt(ptMatch[4], 10) : 0;
    const min = ptMatch[5] ? parseInt(ptMatch[5], 10) : 0;
    return new Date(year, month, day, hour, min, 0).getTime();
  }

  return 0;
}

/**
 * Ordena qualquer lista de itens por ordem cronológica de chegada (mais recentes primeiro por padrão).
 */
export function sortByArrivalOrder<T>(
  items: T[],
  getDate: (item: T) => string | undefined,
  getTime?: (item: T) => string | undefined,
  descending = true
): T[] {
  return [...items].sort((a, b) => {
    const timeA = parseArrivalTimestamp(getDate(a), getTime ? getTime(a) : undefined);
    const timeB = parseArrivalTimestamp(getDate(b), getTime ? getTime(b) : undefined);
    return descending ? timeB - timeA : timeA - timeB;
  });
}
