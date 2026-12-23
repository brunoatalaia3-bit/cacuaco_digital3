/**
 * UTILITÁRIO PURO DE NORMALIZAÇÃO DE PESQUISA DE PROTOCOLOS (SEM DEPENDÊNCIA FIREBASE)
 */

export interface ProtocolSearchKeys {
  trimmed: string;
  extractedCode: string;
  codeLower: string;
  codeNoSpecial: string;
  rawLower: string;
  rawNoSpecial: string;
  phoneTail: string;
}

export function extrairChavesBuscaProtocolo(input: string): ProtocolSearchKeys {
  const trimmed = String(input || '').trim();
  const codeMatch = trimmed.match(/\b((?:PROT|CMPC|REQ|SMS|OFC|AGD|TRN)[-_/\s]?[A-Z0-9][A-Z0-9-_/]{2,})\b/i);
  const extractedCode = codeMatch ? codeMatch[1].trim() : trimmed;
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
    phoneTail
  };
}
