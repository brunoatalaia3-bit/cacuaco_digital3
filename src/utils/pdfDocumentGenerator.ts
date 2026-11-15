import { jsPDF } from 'jspdf';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { CitizenProtocol } from '../data/municipalStore';
import { ComunicadoInstitucional } from '../types';
import { DirecaoEntidade } from '../data/direcoesEntidadesData';
import { getIdentidadeDirecao } from '../data/direcoesFormulariosSchema';
import { obterInsigniaAngolaDataUrl } from './insigniaAngola';
import { resolverDataUrlDocumento } from './attachmentStorage';

export interface PdfDocumentOptions {
  titulo?: string;
  subtitulo?: string;
  direcaoId?: string;
  canalOrigem?: 'contacto_geral' | 'cmpc' | 'conselhos' | 'cadastramento' | string;
  numeroProtocolo?: string;
  cidadaoNome?: string;
  cidadaoBi?: string;
  cidadaoTelefone?: string;
  cidadaoEmail?: string;
  distrito?: string;
  bairro?: string;
  tipoRisco?: string;
  conselhoDestino?: string;
  organizacaoRepresentada?: string;
  assunto?: string;
  mensagem?: string;
  descricaoLimpa?: string;
  dataSubmissao?: string;
  setorResponsavel?: string;
  status?: string;
  dadosCriacaoEntidade?: any;
  despachoOficial?: {
    texto?: string;
    responsavel?: string;
    data?: string;
    cargo?: string;
  };
  dadosConvocatoria?: {
    dataComparência?: string;
    horario?: string;
    localGabinete?: string;
    documentosNecessarios?: string[] | string;
    observacoes?: string;
    smsTexto?: string;
    smsTelefone?: string;
  };
  smsNotification?: {
    telefone?: string;
    mensagem?: string;
    operadora?: string;
    dataEnvio?: string;
    entregue?: boolean;
  };
  anexosNomes?: string[];
}

export interface PdfAttachmentInput {
  id?: string;
  nome?: string;
  tamanho?: string;
  tipoMime?: string;
  dataUrl?: string;
}

type CanalDocumentoPdf = 'contacto_geral' | 'cmpc' | 'conselhos';

interface TemaCanalPdf {
  canal: CanalDocumentoPdf;
  corHex: string;
  corRgb: [number, number, number];
  titulo: string;
}

const SAMPLE_PLACEHOLDER_MARKERS = [
  'JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL0NyZWF0b3IgKFBvcnRhbCBNdW5pY2lwYWwgZGUgQ2FjdWFjby',
  'JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL1RpdGxlICjEikRvY3VtZW50byBPZmljaWFsIGRlIENhY3VhY28p'
];

const FICHA_CREATOR_TAG = 'CACUACO_FICHA_OFICIAL_GENERATOR';
const FICHA_KEYWORD_TAG = 'CACUACO_FICHA_OFICIAL';

export function isPlaceholderPdfDataUrl(dataUrl?: string): boolean {
  if (!dataUrl || typeof dataUrl !== 'string') return true;
  if (dataUrl.startsWith('#')) return true;
  if (SAMPLE_PLACEHOLDER_MARKERS.some(marker => dataUrl.includes(marker))) return true;
  if (!dataUrl.startsWith('blob:') && dataUrl.length < 500) return true;
  return false;
}

function resolverTemaCanalPdf(dados: PdfDocumentOptions): TemaCanalPdf {
  const assinaturaTexto = `${dados.canalOrigem || ''} ${dados.titulo || ''} ${dados.assunto || ''} ${dados.numeroProtocolo || ''}`.toUpperCase();

  if (
    dados.canalOrigem === 'cmpc' ||
    assinaturaTexto.includes('CMPC') ||
    assinaturaTexto.includes('COMUNICAÇÃO DE RISCO') ||
    assinaturaTexto.includes('AUTO DE DENÚNCIA')
  ) {
    return {
      canal: 'cmpc',
      corHex: '#b91c1c',
      corRgb: [185, 28, 28],
      titulo: 'AUTO DE DENÚNCIA / COMUNICAÇÃO DE RISCO - CMPC'
    };
  }

  if (
    dados.canalOrigem === 'conselhos' ||
    Boolean(dados.conselhoDestino) ||
    assinaturaTexto.includes('CONSELHO MUNICIPAL') ||
    assinaturaTexto.includes('CONSELHOS MUNICIPAIS') ||
    assinaturaTexto.includes('SUBMISSÃO DE PROPOSTA')
  ) {
    return {
      canal: 'conselhos',
      corHex: '#047857',
      corRgb: [4, 120, 87],
      titulo: 'SUBMISSÃO DE PROPOSTA - CONSELHO MUNICIPAL'
    };
  }

  if (
    dados.direcaoId ||
    dados.dadosCriacaoEntidade ||
    dados.canalOrigem === 'cadastramento'
  ) {
    const refDir =
      dados.direcaoId ||
      dados.dadosCriacaoEntidade?.direcaoId ||
      dados.setorResponsavel ||
      dados.dadosCriacaoEntidade?.tipoEntidade ||
      dados.assunto;
    const identidade = getIdentidadeDirecao(refDir);
    if (identidade.dirId !== 'geral') {
      return {
        canal: 'contacto_geral',
        corHex: identidade.corHex,
        corRgb: identidade.corRgb,
        titulo: `${identidade.tituloFicha} (${identidade.sigla})`
      };
    }
  }

  return {
    canal: 'contacto_geral',
    corHex: '#1e3a8a',
    corRgb: [30, 58, 138],
    titulo: dados.titulo || 'FICHA OFICIAL DE ATENDIMENTO AO MUNÍCIPE'
  };
}

function limparPrefixoAssunto(assunto?: string): string {
  if (!assunto) return '';
  return assunto
    .replace(/^\[(CANAL DE DENÚNCIA \/ CMPC|CONSELHOS MUNICIPAIS[^\]]*|CMPC[^\]]*)\]\s*/i, '')
    .trim();
}

function limparTextoParaPdf(texto: string): string {
  if (!texto) return '';
  return texto
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]/g, '')
    .replace(/[━─═]{3,}/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .trim();
}

function extrairDescricaoLimpa(dados: PdfDocumentOptions): string {
  if (dados.descricaoLimpa && dados.descricaoLimpa.trim()) {
    return limparTextoParaPdf(dados.descricaoLimpa);
  }

  const raw = dados.mensagem || '';
  if (!raw.trim()) {
    return 'Sem descrição adicional registada.';
  }

  const marcadores = [
    'DESCRIÇÃO DETALHADA DO RISCO / OCORRÊNCIA:',
    'DETALHES DO CONTRIBUTO / PROPOSTA / PEDIDO DE AUDIÊNCIA:',
    'DESCRIÇÃO DOS FATOS:',
    'Descrição dos Fatos:',
    'MENSAGEM:'
  ];

  for (const marcador of marcadores) {
    const idx = raw.indexOf(marcador);
    if (idx !== -1) {
      const trecho = raw.slice(idx + marcador.length).trim();
      if (trecho) return limparTextoParaPdf(trecho);
    }
  }

  return limparTextoParaPdf(raw);
}

function extrairMetadadoMensagem(rawMensagem: string | undefined, rotulo: string): string {
  if (!rawMensagem) return '';
  const escaped = rotulo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(?:^|\\n)\\s*[•*-]?\\s*${escaped}\\s*:?\\s*(.+)`, 'i');
  const match = rawMensagem.match(regex);
  return match?.[1]?.trim() || '';
}

function quebrarTextoNaturalmente(doc: jsPDF, texto: string, maxWidthMm: number): string[] {
  const limpo = limparTextoParaPdf(texto);
  if (!limpo) return ['-'];

  const paragrafos = limpo.split('\n');
  const linhasFinais: string[] = [];

  for (const paragrafo of paragrafos) {
    const p = paragrafo.trim();
    if (!p) {
      linhasFinais.push('');
      continue;
    }

    const palavras = p.split(/\s+/);
    let linhaAtual = '';

    for (const palavra of palavras) {
      const tentativa = linhaAtual ? `${linhaAtual} ${palavra}` : palavra;
      if (doc.getTextWidth(tentativa) <= maxWidthMm) {
        linhaAtual = tentativa;
      } else {
        if (linhaAtual) {
          linhasFinais.push(linhaAtual);
          linhaAtual = '';
        }
        // Só parte tokens isolados maiores que toda a largura da linha (ex. URL longa)
        if (doc.getTextWidth(palavra) > maxWidthMm) {
          const quebradas = doc.splitTextToSize(palavra, maxWidthMm) as string[];
          for (let i = 0; i < quebradas.length - 1; i++) {
            linhasFinais.push(quebradas[i]);
          }
          linhaAtual = quebradas[quebradas.length - 1] || '';
        } else {
          linhaAtual = palavra;
        }
      }
    }

    if (linhaAtual) {
      linhasFinais.push(linhaAtual);
    }
  }

  return linhasFinais.length > 0 ? linhasFinais : ['-'];
}

function escapeHtml(value: string): string {
  return (value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Gera a representação HTML oficial com CSS rigoroso:
 * - word-wrap: break-word; word-break: normal;
 * - tabela invisível com apenas linhas horizontais finas (#e2e8f0)
 * - sem caixas pesadas, sem anexos, sem tags <img> de anexos (apenas o Brasão Oficial)
 */
export function gerarHtmlDocumentoOficial(dados: PdfDocumentOptions): string {
  const tema = resolverTemaCanalPdf(dados);
  const insignia = obterInsigniaAngolaDataUrl(220);
  const numProt = dados.numeroProtocolo || 'PROT-2026-000000';
  const dataSub = dados.dataSubmissao || new Date().toLocaleDateString('pt-PT');
  const descricao = extrairDescricaoLimpa(dados);
  const assuntoLimpo = limparPrefixoAssunto(dados.assunto) || 'Pedido Municipal';
  const nome = dados.cidadaoNome || 'Não especificado';
  const telefone = dados.cidadaoTelefone || 'Não informado';
  const bi = dados.cidadaoBi || 'Não informado';
  const email = dados.cidadaoEmail || 'Não informado';
  const distrito = dados.distrito || 'Cacuaco Sede';
  const bairro = dados.bairro || 'Não especificado';

  const conselhoDestino =
    dados.conselhoDestino ||
    extrairMetadadoMensagem(dados.mensagem, 'CONSELHO SELECIONADO') ||
    'Conselho Municipal de Auscultação da Comunidade';
  const organizacao =
    dados.organizacaoRepresentada ||
    extrairMetadadoMensagem(dados.mensagem, 'ORGANIZAÇÃO / REPRESENTAÇÃO') ||
    bairro;
  const tipoRisco =
    dados.tipoRisco ||
    extrairMetadadoMensagem(dados.mensagem, 'Tipo de Ocorrência') ||
    assuntoLimpo;

  let corpoHtml = '';
  let rodapeEspecificoHtml = '';

  if (tema.canal === 'cmpc') {
    corpoHtml = `
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção I — Dados do Denunciante</div>
        <table class="invisible-table">
          <tr><th>Nome</th><td>${escapeHtml(nome)}</td></tr>
          <tr><th>Telefone Principal</th><td>${escapeHtml(telefone)}</td></tr>
        </table>
      </div>
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção II — Localização Exata do Risco</div>
        <table class="invisible-table">
          <tr><th>Distrito</th><td>${escapeHtml(distrito)}</td></tr>
          <tr><th>Bairro / Ponto de Referência</th><td>${escapeHtml(bairro)}</td></tr>
        </table>
      </div>
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção III — Classificação da Ocorrência</div>
        <table class="invisible-table">
          <tr><th>Tipo de Risco</th><td>${escapeHtml(tipoRisco)}</td></tr>
        </table>
      </div>
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção IV — Descrição Detalhada do Risco</div>
        <div class="text-block">${escapeHtml(descricao).replace(/\n/g, '<br/>')}</div>
      </div>
    `;
    rodapeEspecificoHtml = `
      <div class="channel-footer cmpc-footer">
        <div class="urgent-alert">ENVIADO COM PRIORIDADE URGENTE</div>
        <div>Piquete de Emergência CMPC: +244 923 456 781 | Comissão Municipal de Proteção Civil de Cacuaco</div>
      </div>
    `;
  } else if (tema.canal === 'conselhos') {
    corpoHtml = `
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção I — Conselho de Destino</div>
        <table class="invisible-table">
          <tr><th>Conselho de Destino</th><td>${escapeHtml(conselhoDestino)}</td></tr>
        </table>
      </div>
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção II — Dados da Organização e Representante</div>
        <table class="invisible-table">
          <tr><th>Organização</th><td>${escapeHtml(organizacao)}</td></tr>
          <tr><th>Representante</th><td>${escapeHtml(nome)}</td></tr>
          <tr><th>Telefone Principal</th><td>${escapeHtml(telefone)}</td></tr>
        </table>
      </div>
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção III — Proposta</div>
        <table class="invisible-table">
          <tr><th>Título da Proposta</th><td>${escapeHtml(assuntoLimpo)}</td></tr>
        </table>
        <div class="text-label">Detalhes do Contributo</div>
        <div class="text-block">${escapeHtml(descricao).replace(/\n/g, '<br/>')}</div>
      </div>
    `;
    rodapeEspecificoHtml = `
      <div class="channel-footer">
        <div><strong>Declaração de Representatividade:</strong> Declara-se que a presente submissão representa o contributo da entidade/comunidade indicada.</div>
        <div class="signature-line">Assinatura / Secretariado do Conselho Municipal: __________________________________________</div>
      </div>
    `;
  } else {
    corpoHtml = `
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção I — Dados do Cidadão</div>
        <table class="invisible-table">
          <tr><th>Nome</th><td>${escapeHtml(nome)}</td></tr>
          <tr><th>Telefone Principal</th><td>${escapeHtml(telefone)}</td></tr>
          <tr><th>BI</th><td>${escapeHtml(bi)}</td></tr>
          <tr><th>Email</th><td>${escapeHtml(email)}</td></tr>
        </table>
      </div>
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção II — Localização</div>
        <table class="invisible-table">
          <tr><th>Distrito</th><td>${escapeHtml(distrito)}</td></tr>
          <tr><th>Bairro</th><td>${escapeHtml(bairro)}</td></tr>
        </table>
      </div>
      <div class="section">
        <div class="section-title" style="color:${tema.corHex};border-bottom-color:${tema.corHex};">Secção III — Objeto do Pedido</div>
        <table class="invisible-table">
          <tr><th>Assunto</th><td>${escapeHtml(assuntoLimpo)}</td></tr>
        </table>
        <div class="text-label">Descrição Pormenorizada</div>
        <div class="text-block">${escapeHtml(descricao).replace(/\n/g, '<br/>')}</div>
      </div>
    `;
    rodapeEspecificoHtml = `
      <div class="channel-footer">
        <div><strong>Balcão Único de Atendimento:</strong> Telefone: +244 923 456 781 | Email: contacto@administracaocacuaco.gov.ao</div>
        <div class="digital-validation">Espaço de Validação Digital — Protocolo ${escapeHtml(numProt)}</div>
      </div>
    `;
  }

  return `<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(tema.titulo)} - ${escapeHtml(numProt)}</title>
  <style>
    body { font-family: 'Inter', 'Roboto', Arial, sans-serif; color: #0f172a; margin: 0; padding: 28px; background: #ffffff; word-wrap: break-word; word-break: normal; }
    .doc { max-width: 780px; margin: 0 auto; word-wrap: break-word; word-break: normal; }
    .base-header { text-align: center; padding-bottom: 14px; }
    .base-header img { width: 56px; height: 56px; object-fit: contain; margin-bottom: 6px; }
    .rep { font-size: 12px; font-weight: 700; letter-spacing: 0.04em; color: #0f172a; }
    .gov { font-size: 11px; color: #475569; margin-top: 2px; }
    .adm { font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 2px; }
    .banner { background: ${tema.corHex}; color: #ffffff; padding: 12px 16px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center; gap: 12px; margin: 12px 0 20px; }
    .banner-title { font-size: 13px; font-weight: 700; letter-spacing: 0.02em; }
    .banner-meta { font-size: 11px; text-align: right; white-space: nowrap; }
    .section { margin-bottom: 18px; }
    .section-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin-bottom: 8px; }
    .invisible-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .invisible-table th, .invisible-table td { border: none; border-bottom: 1px solid #e2e8f0; padding: 7px 4px; text-align: left; font-size: 12px; vertical-align: top; word-wrap: break-word; word-break: normal; }
    .invisible-table th { width: 34%; color: #64748b; font-weight: 600; }
    .invisible-table td { width: 66%; color: #0f172a; font-weight: 500; }
    .text-label { font-size: 11px; font-weight: 600; color: #64748b; margin-top: 10px; margin-bottom: 4px; }
    .text-block { font-size: 12px; line-height: 1.6; color: #0f172a; padding: 6px 0; word-wrap: break-word; word-break: normal; }
    .channel-footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #334155; line-height: 1.5; }
    .urgent-alert { font-weight: 800; color: #b91c1c; font-size: 12px; margin-bottom: 4px; letter-spacing: 0.03em; }
    .signature-line { margin-top: 14px; color: #475569; }
    .digital-validation { margin-top: 6px; color: #64748b; font-size: 10.5px; }
    .shared-footer { margin-top: 16px; padding-top: 10px; border-top: 1px solid #cbd5e1; font-size: 10px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="doc">
    <div class="base-header">
      ${insignia ? `<img src="${insignia}" alt="Brasão Oficial da República de Angola" />` : ''}
      <div class="rep">REPÚBLICA DE ANGOLA</div>
      <div class="gov">Governo Provincial de Luanda</div>
      <div class="adm">Administração Municipal de Cacuaco</div>
    </div>
    <div class="banner">
      <div class="banner-title">${escapeHtml(tema.titulo)}</div>
      <div class="banner-meta">Protocolo: <strong>${escapeHtml(numProt)}</strong><br/>Data: ${escapeHtml(dataSub)}</div>
    </div>
    ${corpoHtml}
    ${rodapeEspecificoHtml}
    <div class="shared-footer">
      <span>República de Angola • Governo Provincial de Luanda • Administração Municipal de Cacuaco</span>
      <span>Protocolo: ${escapeHtml(numProt)}</span>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Utilitário de Geração de Documentos Oficiais em PDF (Client-side com jsPDF)
 * Produz documentos textuais limpos, com identidades visuais distintas por canal,
 * cabeçalho/rodapé unificados, tabela invisível com linhas finas e zero anexos/imagens.
 */
export function gerarPdfOficialProtocolo(dados: PdfDocumentOptions): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const tema = resolverTemaCanalPdf(dados);
  const numProt = dados.numeroProtocolo || 'PROT-2026-000000';
  const dataSub = dados.dataSubmissao || new Date().toLocaleDateString('pt-PT');

  doc.setProperties({
    title: `${tema.titulo} - ${numProt}`,
    subject: limparPrefixoAssunto(dados.assunto) || tema.titulo,
    author: 'Administração Municipal de Cacuaco',
    keywords: FICHA_KEYWORD_TAG,
    creator: FICHA_CREATOR_TAG
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  const footerReservedHeight = 32;
  const maxContentY = pageHeight - footerReservedHeight;

  let y = 14;
  let paginaAtual = 1;

  const assegurarEspaco = (alturaNecessaria: number): void => {
    if (y + alturaNecessaria > maxContentY) {
      desenharRodapeUnificado(doc, paginaAtual, numProt);
      doc.addPage();
      paginaAtual++;
      y = 16;
      desenharCabecalhoSecundario(doc, numProt, tema.corRgb);
      y += 14;
    }
  };

  // 1. CABEÇALHO BASE PARTILHADO (Brasão + República de Angola + Governo + Administração)
  try {
    const insigniaDataUrl = obterInsigniaAngolaDataUrl(280);
    if (insigniaDataUrl) {
      const insW = 18;
      const insH = 18;
      doc.addImage(insigniaDataUrl, 'PNG', (pageWidth - insW) / 2, y, insW, insH);
      y += insH + 3;
    } else {
      desenharSeloFallbackAngola(doc, pageWidth / 2, y + 9);
      y += 21;
    }
  } catch {
    desenharSeloFallbackAngola(doc, pageWidth / 2, y + 9);
    y += 21;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('REPÚBLICA DE ANGOLA', pageWidth / 2, y, { align: 'center' });
  y += 4.3;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('GOVERNO PROVINCIAL DE LUANDA', pageWidth / 2, y, { align: 'center' });
  y += 4.3;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('ADMINISTRAÇÃO MUNICIPAL DE CACUACO', pageWidth / 2, y, { align: 'center' });
  y += 5;

  // 2. FAIXA DE IDENTIFICAÇÃO EXCLUSIVA DO CANAL
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const tituloLinhas = quebrarTextoNaturalmente(doc, tema.titulo, contentWidth - 8);
  const bannerHeight = Math.max(14, tituloLinhas.length * 4.5 + 8.5);
  doc.setFillColor(tema.corRgb[0], tema.corRgb[1], tema.corRgb[2]);
  doc.rect(margin, y, contentWidth, bannerHeight, 'F');

  doc.setTextColor(255, 255, 255);
  tituloLinhas.forEach((linhaTitulo, idx) => {
    doc.text(linhaTitulo, margin + 4, y + 5.8 + idx * 4.4);
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(241, 245, 249);
  const metaY = y + 5.8 + tituloLinhas.length * 4.4 + 0.6;
  doc.text(`Protocolo: ${numProt}   |   Data: ${dataSub}`, margin + 4, metaY);

  y += bannerHeight + 8;

  // Helpers internos para desenho limpo (sem gaiolas / tabela invisível com linhas horizontais finas)
  const desenharTituloSecao = (tituloSecao: string): void => {
    assegurarEspaco(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(tema.corRgb[0], tema.corRgb[1], tema.corRgb[2]);
    const linhasTituloSecao = quebrarTextoNaturalmente(doc, tituloSecao.toUpperCase(), contentWidth);
    linhasTituloSecao.forEach((lt) => {
      doc.text(lt, margin, y);
      y += 4;
    });
    y -= 2;
    doc.setDrawColor(tema.corRgb[0], tema.corRgb[1], tema.corRgb[2]);
    doc.setLineWidth(0.45);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;
  };

  const desenharTabelaInvisivel = (linhas: Array<{ label: string; valor: string }>): void => {
    const colLabelW = 58;
    const colValorW = contentWidth - colLabelW - 4;

    for (const item of linhas) {
      const valorTexto = (item.valor || 'Não informado').trim() || 'Não informado';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      const linhasLabel = quebrarTextoNaturalmente(doc, `${item.label}:`, colLabelW - 3);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const linhasValor = quebrarTextoNaturalmente(doc, valorTexto, colValorW);

      const totalLinhas = Math.max(linhasLabel.length, linhasValor.length);
      const alturaLinha = Math.max(6.5, totalLinhas * 4.3 + 2.5);

      assegurarEspaco(alturaLinha + 2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139); // #64748b
      linhasLabel.forEach((lblLine, idx) => {
        doc.text(lblLine, margin, y + 3.5 + idx * 4.2);
      });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42); // #0f172a
      linhasValor.forEach((valLine, idx) => {
        doc.text(valLine, margin + colLabelW, y + 3.5 + idx * 4.3);
      });

      y += alturaLinha;
      doc.setDrawColor(226, 232, 240); // #e2e8f0 linha horizontal fina
      doc.setLineWidth(0.2);
      doc.line(margin, y, margin + contentWidth, y);
      y += 2.2;
    }
    y += 4;
  };

  const desenharBlocoTextoCorrido = (subRotulo: string | null, texto: string): void => {
    if (subRotulo) {
      assegurarEspaco(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(subRotulo, margin, y);
      y += 4.5;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const linhas = quebrarTextoNaturalmente(doc, texto, contentWidth);

    for (const linha of linhas) {
      assegurarEspaco(5.5);
      if (linha === '') {
        y += 2.5;
      } else {
        doc.text(linha, margin, y);
        y += 4.3;
      }
    }
    y += 4;
  };

  // Extração limpa dos dados textuais
  const reqNome = dados.cidadaoNome || 'Não especificado';
  const reqTel = dados.cidadaoTelefone || 'Não informado';
  const reqBi = dados.cidadaoBi || 'Não informado';
  const reqEmail = dados.cidadaoEmail || 'Não informado';
  const reqDistrito = dados.distrito || 'Cacuaco Sede';
  const reqBairro = dados.bairro || 'Não especificado';
  const assuntoLimpo = limparPrefixoAssunto(dados.assunto) || 'Pedido Municipal';
  const descricaoLimpa = extrairDescricaoLimpa(dados);

  // 3. CORPO ESPECÍFICO DE CADA UM DOS 3 DOCUMENTOS
  if (tema.canal === 'cmpc') {
    desenharTituloSecao('Secção I: Dados do Denunciante');
    desenharTabelaInvisivel([
      { label: 'Nome', valor: reqNome },
      { label: 'Telefone Principal', valor: reqTel }
    ]);

    desenharTituloSecao('Secção II: Localização Exata do Risco');
    desenharTabelaInvisivel([
      { label: 'Distrito', valor: reqDistrito },
      { label: 'Bairro / Ponto de Referência', valor: reqBairro }
    ]);

    const tipoRisco =
      dados.tipoRisco ||
      extrairMetadadoMensagem(dados.mensagem, 'Tipo de Ocorrência') ||
      assuntoLimpo;

    desenharTituloSecao('Secção III: Classificação da Ocorrência');
    desenharTabelaInvisivel([
      { label: 'Tipo de Risco', valor: tipoRisco }
    ]);

    desenharTituloSecao('Secção IV: Descrição Detalhada do Risco');
    desenharBlocoTextoCorrido(null, descricaoLimpa);

    // Rodapé específico do canal CMPC
    assegurarEspaco(16);
    y += 2;
    doc.setDrawColor(185, 28, 28);
    doc.setLineWidth(0.35);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(185, 28, 28);
    doc.text('ENVIADO COM PRIORIDADE URGENTE', margin, y);
    y += 4.2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    const cmpcFooterLinhas = quebrarTextoNaturalmente(
      doc,
      'Piquete de Emergência CMPC: +244 923 456 781 | Comissão Municipal de Proteção Civil de Cacuaco',
      contentWidth
    );
    cmpcFooterLinhas.forEach((l) => {
      doc.text(l, margin, y);
      y += 4;
    });
    y += 2;
  } else if (tema.canal === 'conselhos') {
    const conselhoDestino =
      dados.conselhoDestino ||
      extrairMetadadoMensagem(dados.mensagem, 'CONSELHO SELECIONADO') ||
      'Conselho Municipal de Auscultação da Comunidade';
    const organizacao =
      dados.organizacaoRepresentada ||
      extrairMetadadoMensagem(dados.mensagem, 'ORGANIZAÇÃO / REPRESENTAÇÃO') ||
      reqBairro;

    desenharTituloSecao('Secção I: Conselho de Destino');
    desenharTabelaInvisivel([
      { label: 'Conselho de Destino', valor: conselhoDestino }
    ]);

    desenharTituloSecao('Secção II: Dados da Organização e Representante');
    desenharTabelaInvisivel([
      { label: 'Organização', valor: organizacao },
      { label: 'Representante', valor: reqNome },
      { label: 'Telefone Principal', valor: reqTel }
    ]);

    desenharTituloSecao('Secção III: Proposta');
    desenharTabelaInvisivel([
      { label: 'Título da Proposta', valor: assuntoLimpo }
    ]);
    desenharBlocoTextoCorrido('Detalhes do Contributo:', descricaoLimpa);

    // Rodapé específico do canal Conselhos Municipais
    assegurarEspaco(24);
    y += 2;
    doc.setDrawColor(4, 120, 87);
    doc.setLineWidth(0.35);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(4, 120, 87);
    doc.text('Declaração de Representatividade:', margin, y);
    y += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    const declLinhas = quebrarTextoNaturalmente(
      doc,
      'Declara-se que a presente proposta representa a posição da entidade/comunidade indicada para apreciação do respetivo Conselho Municipal.',
      contentWidth
    );
    declLinhas.forEach((l) => {
      doc.text(l, margin, y);
      y += 4;
    });
    y += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Assinatura / Secretariado do Conselho Municipal: ____________________________________', margin, y);
    y += 6;
  } else {
    // DOCUMENTO 1: CONTACTO GERAL
    desenharTituloSecao('Secção I: Dados do Cidadão');
    desenharTabelaInvisivel([
      { label: 'Nome', valor: reqNome },
      { label: 'Telefone Principal', valor: reqTel },
      { label: 'Bilhete de Identidade (BI)', valor: reqBi },
      { label: 'Email', valor: reqEmail }
    ]);

    desenharTituloSecao('Secção II: Localização');
    desenharTabelaInvisivel([
      { label: 'Distrito', valor: reqDistrito },
      { label: 'Bairro', valor: reqBairro }
    ]);

    desenharTituloSecao('Secção III: Objeto do Pedido');
    desenharTabelaInvisivel([
      { label: 'Assunto', valor: assuntoLimpo }
    ]);
    desenharBlocoTextoCorrido('Descrição Pormenorizada:', descricaoLimpa);

    // Caracterização completa da entidade + campos condicionais + serviços + infraestruturas + 4 fotos
    const ent = dados.dadosCriacaoEntidade;
    if (ent && (ent.nomeEntidade || ent.nome || ent.tipoEntidade || ent.nif)) {
      desenharTituloSecao('Caracterização da Entidade & Indicador Principal');
      const tipoGestao =
        ent.tipoGestao === 'publica'
          ? 'Pública'
          : ent.tipoGestao === 'comparticipada'
            ? 'Comparticipada'
            : ent.tipoGestao === 'comunitaria'
              ? 'Comunitária'
              : 'Privada';
      const categoria = ent.categoria || ent.nivelEnsinoOuEspecialidade || 'Serviço Municipal';
      const indicadorTexto = ent.indicadorPrincipal
        ? `${ent.indicadorPrincipal.valor} (${ent.indicadorPrincipal.rotulo})`
        : ent.capacidadeQtd
          ? `${ent.capacidadeQtd} Utentes / Capacidade`
          : 'Registado';
      const dirNome = ent.director?.nome || ent.responsavelNome || reqNome;
      const dirCargo = ent.director?.cargo || ent.responsavelCargo || 'Director / Responsável';
      const enderecoEnt = `Distrito ${ent.distrito || reqDistrito}, Bairro ${ent.bairro || reqBairro}${ent.rua ? `, ${ent.rua}` : ''}`;

      desenharTabelaInvisivel([
        { label: 'Denominação Oficial', valor: ent.nomeEntidade || ent.nome || 'Não informada' },
        { label: 'Categoria / Tutela', valor: `${categoria} · Gestão ${tipoGestao}` },
        { label: 'NIF / Alvará', valor: ent.nif || reqBi },
        { label: 'Indicador Principal', valor: indicadorTexto },
        { label: 'Director / Responsável', valor: `${dirNome} (${dirCargo})` },
        { label: 'Endereço Completo', valor: enderecoEnt },
        ...(ent.horario || (Array.isArray(ent.turnosOuHorario) && ent.turnosOuHorario.length > 0)
          ? [
              {
                label: 'Horário / Turnos',
                valor: ent.horario || (Array.isArray(ent.turnosOuHorario) ? ent.turnosOuHorario.join(', ') : '')
              }
            ]
          : [])
      ]);

      // Campos Condicionais Específicos do Setor
      const camposEsp: Array<{ label: string; valor: string }> = Array.isArray(ent.camposEspecificos)
        ? ent.camposEspecificos.map((c: any) => ({
            label: c.label || c.chave,
            valor: String(c.valor || 'Registado')
          }))
        : [];

      if (camposEsp.length === 0) {
        if (ent.ramoAtividade) camposEsp.push({ label: 'Objeto Social / Ramo', valor: ent.ramoAtividade });
        if (ent.inicioActividade) camposEsp.push({ label: 'Início de Actividade', valor: ent.inicioActividade });
        if (ent.tipoImovel) camposEsp.push({ label: 'Regime do Imóvel', valor: ent.tipoImovel });
        if (ent.pagaIp) camposEsp.push({ label: 'Imposto Predial (IP)', valor: ent.pagaIp });
        if (ent.epal) camposEsp.push({ label: 'Água (EPAL)', valor: ent.epal });
        if (ent.ende) camposEsp.push({ label: 'Energia (ENDE)', valor: ent.ende });
        if (ent.recolhaLixo) {
          camposEsp.push({
            label: 'Recolha de Lixo',
            valor: `${ent.recolhaLixo}${ent.empresaLixo ? ` (${ent.empresaLixo})` : ''}`
          });
        }
      }

      if (camposEsp.length > 0) {
        desenharTituloSecao('Especificações Técnicas Condicionais do Setor');
        desenharTabelaInvisivel(camposEsp);
      }

      // Serviços Oferecidos & Infraestruturas Disponíveis
      const listaServicos: string[] = Array.isArray(ent.cursosOuServicos)
        ? ent.cursosOuServicos
        : Array.isArray(ent.servicos)
          ? ent.servicos
          : [];
      const listaInfra: string[] = Array.isArray(ent.infraestruturas) ? ent.infraestruturas : [];

      if (listaServicos.length > 0) {
        desenharTituloSecao('Serviços Oferecidos pela Instituição');
        desenharBlocoTextoCorrido(
          null,
          listaServicos.map((s) => `• ${s}`).join('\n')
        );
      }

      if (listaInfra.length > 0) {
        desenharTituloSecao('Infraestruturas e Recursos Disponíveis');
        desenharBlocoTextoCorrido(
          null,
          listaInfra.map((inf) => `• ${inf}`).join('\n')
        );
      }

      // Registo Fotográfico Oficial (4 imagens em grelha 2x2 responsiva no PDF)
      const dirFoto = ent.director?.fotoUrl || ent.director?.foto || ent.responsavelFoto || '';
      const imgsInst: string[] = [];
      if (ent.foto_url) imgsInst.push(ent.foto_url);
      if (Array.isArray(ent.imagens)) {
        ent.imagens.forEach((im: string) => {
          if (im && !imgsInst.includes(im)) imgsInst.push(im);
        });
      }

      const blocosFotos = [
        { titulo: `Director: ${dirNome}`, url: dirFoto },
        { titulo: 'Foto 1: Capa Principal (Fachada)', url: imgsInst[0] || '' },
        { titulo: 'Foto 2: Infraestrutura Interior', url: imgsInst[1] || '' },
        { titulo: 'Foto 3: Espaço Complementar', url: imgsInst[2] || '' }
      ].filter((f) => Boolean(f.url));

      if (blocosFotos.length > 0) {
        desenharTituloSecao('Registo Fotográfico Oficial (Director e Instalações)');
        const cellW = (contentWidth - 6) / 2;
        const imgH = 34;
        const captionH = 7;
        const rowH = imgH + captionH + 4;

        for (let i = 0; i < blocosFotos.length; i += 2) {
          assegurarEspaco(rowH + 2);
          const par = blocosFotos.slice(i, i + 2);
          par.forEach((fotoItem, colIdx) => {
            const bx = margin + colIdx * (cellW + 6);
            doc.setDrawColor(203, 213, 225);
            doc.setFillColor(248, 250, 252);
            doc.rect(bx, y, cellW, imgH + captionH, 'FD');

            let drawn = false;
            if (fotoItem.url.startsWith('data:image/')) {
              try {
                const lower = fotoItem.url.slice(0, 40).toLowerCase();
                const fmt = lower.includes('png') ? 'PNG' : lower.includes('webp') ? 'WEBP' : 'JPEG';
                doc.addImage(fotoItem.url, fmt as any, bx + 1.5, y + 1.5, cellW - 3, imgH - 2, undefined, 'FAST');
                drawn = true;
              } catch {
                drawn = false;
              }
            }
            if (!drawn) {
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(7);
              doc.setTextColor(100, 116, 139);
              const refTxt = fotoItem.url.startsWith('http')
                ? `Imagem externa vinculada`
                : 'Imagem registada no portal';
              doc.text(refTxt, bx + cellW / 2, y + imgH / 2, { align: 'center' });
            }

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(7.2);
            doc.setTextColor(15, 23, 42);
            const capLines = quebrarTextoNaturalmente(doc, fotoItem.titulo, cellW - 4);
            doc.text(capLines[0] || fotoItem.titulo, bx + 2, y + imgH + 4.5);
          });
          y += rowH;
        }
        y += 2;
      }
    }

    // Rodapé específico do Balcão Único
    assegurarEspaco(18);
    y += 2;
    doc.setDrawColor(30, 58, 138);
    doc.setLineWidth(0.35);
    doc.line(margin, y, margin + contentWidth, y);
    y += 5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 138);
    doc.text('Balcão Único de Atendimento ao Munícipe', margin, y);
    y += 4;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(51, 65, 85);
    const balcaoLinhas = quebrarTextoNaturalmente(
      doc,
      'Telefone: +244 923 456 781 | Email: contacto@administracaocacuaco.gov.ao',
      contentWidth
    );
    balcaoLinhas.forEach((l) => {
      doc.text(l, margin, y);
      y += 4;
    });

    doc.setTextColor(100, 116, 139);
    doc.text(`Espaço para Validação Digital — Protocolo ${numProt}`, margin, y);
    y += 6;
  }

  // Despacho oficial ou convocatória presencial (apenas texto limpo, se existir)
  const conv = dados.dadosConvocatoria;
  const desp = dados.despachoOficial;

  if (conv && conv.dataComparência) {
    desenharTituloSecao('Convocatória Presencial Oficial');
    const docsTexto = Array.isArray(conv.documentosNecessarios)
      ? conv.documentosNecessarios.join('; ')
      : (conv.documentosNecessarios || 'B.I. original e documentos comprovativos.');
    desenharTabelaInvisivel([
      { label: 'Data e Horário', valor: `${conv.dataComparência} às ${conv.horario || '09:00'}` },
      { label: 'Local / Gabinete', valor: conv.localGabinete || 'Edifício Sede da Administração Municipal de Cacuaco' },
      { label: 'Documentos a Apresentar', valor: docsTexto }
    ]);
  } else if (desp && desp.texto) {
    desenharTituloSecao('Despacho da Administração Municipal');
    desenharTabelaInvisivel([
      { label: 'Estado', valor: dados.status || 'Despachado' },
      { label: 'Responsável', valor: `${desp.responsavel || 'Administração'} (${desp.data || dataSub})` }
    ]);
    desenharBlocoTextoCorrido('Parecer / Despacho:', desp.texto);
  }

  // 4. RODAPÉ OFICIAL UNIFICADO (Igual nos 3 canais)
  desenharRodapeUnificado(doc, paginaAtual, numProt);

  return doc;
}

function desenharCabecalhoSecundario(doc: jsPDF, numProt = 'PROT-2026', corRgb: [number, number, number] = [30, 58, 138]): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(corRgb[0], corRgb[1], corRgb[2]);
  doc.text('ADMINISTRAÇÃO MUNICIPAL DE CACUACO — CONTINUAÇÃO', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Protocolo: ${numProt}`, pageWidth - margin, 14, { align: 'right' });

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, 16, pageWidth - margin, 16);
}

/**
 * Rodapé institucional comum mantido em todos os 3 canais
 */
function desenharRodapeUnificado(doc: jsPDF, paginaAtual: number, numProt = 'PROT-2026'): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const footerY = pageHeight - 15;

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 4, pageWidth - margin, footerY - 4);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('República de Angola • Governo Provincial de Luanda • Administração Municipal de Cacuaco', margin, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Portal Oficial de Atendimento ao Munícipe • Protocolo ${numProt}`, margin, footerY + 3.5);
  doc.text(`Rua Direita de Cacuaco, Luanda, Angola • Página ${paginaAtual}`, margin, footerY + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Registo Digital: ${numProt}`, pageWidth - margin, footerY, { align: 'right' });
}

function desenharSeloFallbackAngola(doc: jsPDF, cx: number, cy: number): void {
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.circle(cx, cy, 8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(15, 23, 42);
  doc.text('ANGOLA', cx, cy + 1, { align: 'center' });
}

/**
 * Gera Data URI string em base64 do PDF oficial
 */
export function gerarPdfDataUrl(dados: PdfDocumentOptions): string {
  try {
    const doc = gerarPdfOficialProtocolo(dados);
    return doc.output('datauristring');
  } catch (err) {
    console.error('Erro ao gerar dataUrl do PDF:', err);
    return '';
  }
}

/**
 * Converte um CitizenProtocol completo em opções de PDF oficial timbrado
 */
export function converterProtocoloParaPdfOptions(prot: CitizenProtocol): PdfDocumentOptions {
  const ent = prot.dadosCriacaoEntidade;
  const isConselho =
    prot.canalOrigem === 'conselhos' ||
    Boolean(prot.conselhoAlvo) ||
    (prot.assunto || '').toUpperCase().includes('CONSELHO') ||
    (prot.mensagem || '').toUpperCase().includes('CONSELHO MUNICIPAL');
  const isCmpc =
    !isConselho &&
    (prot.canalOrigem === 'cmpc' ||
      (prot.assunto || '').toUpperCase().includes('CMPC') ||
      (prot.tipoPedido || '').toUpperCase().includes('PROTEÇÃO CIVIL'));

  let canalOrigem: 'contacto_geral' | 'cmpc' | 'conselhos' = 'contacto_geral';
  let titulo = 'FICHA OFICIAL DE ATENDIMENTO AO MUNÍCIPE';

  if (isConselho) {
    canalOrigem = 'conselhos';
    titulo = 'SUBMISSÃO DE PROPOSTA - CONSELHO MUNICIPAL';
  } else if (isCmpc) {
    canalOrigem = 'cmpc';
    titulo = 'AUTO DE DENÚNCIA / COMUNICAÇÃO DE RISCO - CMPC';
  }

  const conselhoDestino =
    prot.nomeConselhoAlvo ||
    (prot.conselhoAlvo ? `Conselho Municipal (${prot.conselhoAlvo})` : undefined);

  return {
    titulo,
    direcaoId: prot.direcaoDestinoId || ent?.direcaoId,
    canalOrigem,
    numeroProtocolo: prot.protocolo,
    cidadaoNome: prot.cidadaoNome,
    cidadaoBi: prot.bi,
    cidadaoTelefone: prot.cidadaoTelefone,
    cidadaoEmail: prot.cidadaoEmail,
    distrito: prot.distrito,
    bairro: prot.bairro,
    tipoRisco: isCmpc ? limparPrefixoAssunto(prot.assunto) : undefined,
    conselhoDestino,
    organizacaoRepresentada: prot.organizacaoRepresentada || prot.bairro,
    assunto: prot.assunto,
    mensagem: prot.mensagem,
    dataSubmissao: prot.dataSubmissao,
    setorResponsavel: prot.setorResponsavel,
    status: prot.status,
    dadosCriacaoEntidade: ent,
    despachoOficial: prot.respostaOficial
      ? {
          texto: prot.respostaOficial,
          responsavel: prot.respondidoPor,
          data: prot.dataResposta
        }
      : undefined,
    dadosConvocatoria: prot.dadosConvocatoria
  };
}

export function converterEntidadeParaPdfOptions(
  entidade: DirecaoEntidade,
  dirIdOverride?: string
): PdfDocumentOptions {
  const dirId = dirIdOverride || entidade.dirId;
  const identidade = getIdentidadeDirecao(dirId);
  const imgs: string[] = [];
  if (entidade.foto_url) imgs.push(entidade.foto_url);
  if (Array.isArray(entidade.imagens)) {
    entidade.imagens.forEach((im) => {
      if (im && !imgs.includes(im)) imgs.push(im);
    });
  }
  if (Array.isArray(entidade.infrastructurePhotos)) {
    entidade.infrastructurePhotos.forEach((im) => {
      if (im && !imgs.includes(im)) imgs.push(im);
    });
  }

  return {
    titulo: identidade.tituloFicha,
    direcaoId: dirId,
    canalOrigem: 'cadastramento',
    numeroProtocolo: entidade.nifOuAlvara || entidade.id,
    cidadaoNome: entidade.director?.nome || entidade.responsavelNome || 'Responsável da Instituição',
    cidadaoBi: entidade.nifOuAlvara,
    cidadaoTelefone: entidade.telefone || '+244 923 000 000',
    cidadaoEmail: entidade.email,
    distrito: entidade.distrito,
    bairro: entidade.bairro,
    assunto: `${identidade.sigla} — ${entidade.nome}`,
    mensagem: entidade.detalhesTexto || `Ficha Institucional oficial registada sob tutela da ${identidade.nomeOficial}.`,
    dataSubmissao: entidade.dataRegisto || new Date().toLocaleDateString('pt-PT'),
    setorResponsavel: identidade.nomeOficial,
    status: entidade.status,
    dadosCriacaoEntidade: {
      direcaoId: dirId,
      tipoEntidade: entidade.categoria,
      nomeEntidade: entidade.nome,
      categoria: entidade.categoriaLabel || entidade.categoria,
      tipoGestao: entidade.tipoGestao,
      distrito: entidade.distrito,
      bairro: entidade.bairro,
      rua: entidade.rua || 'Principal',
      horario: entidade.horario,
      nif: entidade.nifOuAlvara,
      responsavelNome: entidade.director?.nome || entidade.responsavelNome,
      responsavelCargo: entidade.director?.cargo || entidade.responsavelCargo,
      responsavelFoto: entidade.director?.fotoUrl || entidade.director?.foto || entidade.responsavelFoto,
      director: entidade.director,
      indicadorPrincipal: entidade.indicadorPrincipal,
      indicadorSecundario: entidade.indicadorSecundario,
      camposEspecificos: entidade.camposEspecificos,
      cursosOuServicos: entidade.servicos,
      infraestruturas: entidade.infraestruturas,
      foto_url: imgs[0],
      imagens: imgs
    }
  };
}

function isNomeFichaGerada(nome?: string): boolean {
  const n = (nome || '').trim();
  return /^(ficha[_\s-]?(oficial|protocolo|atendimento|denuncia|conselho|licenciamento)|auto[_\s-]?denuncia|submissao[_\s-]?conselho|convocatoria[_\s-]?assinatura|processo_prot)/i.test(n);
}

/**
 * Converte um ComunicadoInstitucional em opções de PDF oficial timbrado
 */
export function converterComunicadoParaPdfOptions(
  c: ComunicadoInstitucional,
  setorPadrao = 'Secretaria Geral'
): PdfDocumentOptions {
  const textoAssunto = `${c.assunto || ''} ${c.tipoComunicado || ''} ${c.mensagem || ''}`.toUpperCase();
  const isConselho = textoAssunto.includes('CONSELHO MUNICIPAL') || textoAssunto.includes('CONSELHOS MUNICIPAIS');
  const isCmpc = !isConselho && (textoAssunto.includes('CMPC') || textoAssunto.includes('PROTEÇÃO CIVIL') || textoAssunto.includes('RISCO'));

  const canalOrigem: CanalDocumentoPdf = isConselho ? 'conselhos' : isCmpc ? 'cmpc' : 'contacto_geral';
  const titulo = isConselho
    ? 'SUBMISSÃO DE PROPOSTA - CONSELHO MUNICIPAL'
    : isCmpc
      ? 'AUTO DE DENÚNCIA / COMUNICAÇÃO DE RISCO - CMPC'
      : 'FICHA OFICIAL DE ATENDIMENTO AO MUNÍCIPE';

  return {
    titulo,
    subtitulo: c.tipoComunicado || 'Sistema Integrado de Tramitação Administrativa',
    canalOrigem,
    numeroProtocolo: c.protocoloOriginal || c.protocolo || c.numeroOficio || c.id,
    cidadaoNome: c.cidadaoNome || c.remetenteNome || 'Instituição / Remetente',
    cidadaoTelefone: c.cidadaoTelefone || c.remetenteTelefone || '+244 923 000 000',
    cidadaoEmail: c.remetenteEmail,
    distrito: 'Cacuaco',
    bairro: c.cidadaoBairro || 'Vila Sede',
    tipoRisco: isCmpc ? limparPrefixoAssunto(c.assunto) : undefined,
    assunto: c.assunto,
    mensagem: c.mensagem || 'Expediente oficial submetido à Administração Municipal de Cacuaco.',
    dataSubmissao: c.dataEnvio || new Date().toLocaleDateString('pt-PT'),
    setorResponsavel: c.direcaoDestinoNome || c.destinatarioNome || setorPadrao,
    status: c.status || 'Recebido',
    despachoOficial: c.despachoOficial
      ? {
          texto: c.despachoOficial.despachoTexto || c.despachoOficial.texto,
          responsavel: c.despachoOficial.despachadoPor || c.despachoOficial.responsavel,
          cargo: c.despachoOficial.cargoDespachante,
          data: c.despachoOficial.dataDespacho || c.despachoOficial.data
        }
      : undefined
  };
}

export interface FotoExtraidaBalcao {
  id: string;
  nome: string;
  categoria: string;
  url: string;
  anexoId?: string;
}

export function isArquivoImagem(nome?: string, mime?: string, url?: string): boolean {
  const m = (mime || '').toLowerCase();
  if (m.startsWith('image/')) return true;
  const n = (nome || '').toLowerCase();
  if (/\.(jpe?g|png|webp|gif|bmp|svg|avif)$/i.test(n)) return true;
  const u = (url || '').toLowerCase();
  if (u.startsWith('data:image/')) return true;
  return false;
}

/**
 * Extrai separadamente todas as fotografias associadas a um protocolo ou comunicado
 * (foto do director/coordenador, até 3 fotografias da instituição, e anexos de imagem do Fale Connosco / requerimento),
 * preservando cada imagem individualmente sem juntar nem duplicar.
 */
export function extrairFotosItemBalcao(
  prot?: CitizenProtocol | null,
  com?: ComunicadoInstitucional | null
): FotoExtraidaBalcao[] {
  const resultado: FotoExtraidaBalcao[] = [];
  const vistasUrl = new Set<string>();
  const vistasId = new Set<string>();

  const adicionar = (item: FotoExtraidaBalcao) => {
    const cleanUrl = (item.url || '').trim();
    const cleanId = (item.anexoId || '').trim();
    if (!cleanUrl && !cleanId) return;
    if (cleanUrl && vistasUrl.has(cleanUrl)) return;
    if (cleanId && vistasId.has(cleanId) && !cleanUrl) return;
    if (cleanUrl) vistasUrl.add(cleanUrl);
    if (cleanId) vistasId.add(cleanId);
    resultado.push({
      id: item.id,
      nome: item.nome,
      categoria: item.categoria,
      url: cleanUrl,
      anexoId: cleanId || undefined
    });
  };

  const ent = prot?.dadosCriacaoEntidade;

  // 1. Foto do Director / Coordenador / Responsável
  const dirUrl =
    ent?.director?.fotoUrl ||
    ent?.director?.foto ||
    ent?.responsavelFoto;
  if (dirUrl && typeof dirUrl === 'string' && dirUrl.trim()) {
    const dirNome = ent?.director?.nome || ent?.responsavelNome || 'Director / Coordenador';
    adicionar({
      id: `foto-director-${prot?.protocolo || 'doc'}`,
      nome: `Director_${dirNome.replace(/\s+/g, '_')}.webp`,
      categoria: 'Director / Coordenador',
      url: dirUrl.trim()
    });
  }

  // 2. Fotos da Instituição (Fachada + Infraestruturas, até 3+)
  const instFotos: string[] = [];
  if (ent?.foto_url && typeof ent.foto_url === 'string' && ent.foto_url.trim()) {
    instFotos.push(ent.foto_url.trim());
  }
  if (Array.isArray(ent?.imagens)) {
    ent.imagens.forEach((img) => {
      if (typeof img === 'string' && img.trim() && !instFotos.includes(img.trim())) {
        instFotos.push(img.trim());
      }
    });
  }
  if (prot?.fotoUrl && typeof prot.fotoUrl === 'string' && prot.fotoUrl.trim() && !instFotos.includes(prot.fotoUrl.trim())) {
    instFotos.push(prot.fotoUrl.trim());
  }
  if (com?.fotoUrl && typeof com.fotoUrl === 'string' && com.fotoUrl.trim() && !instFotos.includes(com.fotoUrl.trim())) {
    instFotos.push(com.fotoUrl.trim());
  }

  instFotos.forEach((url, idx) => {
    const label = idx === 0 ? 'Fachada Principal' : `Infraestrutura ${idx}`;
    adicionar({
      id: `foto-inst-${idx}-${prot?.protocolo || com?.id || 'doc'}`,
      nome: `Instituicao_${idx + 1}.webp`,
      categoria: label,
      url
    });
  });

  // 3. Imagens anexadas pelo cidadão (Fale Connosco e Requerimentos)
  const anexosProt = Array.isArray(prot?.anexos) ? prot!.anexos : [];
  const anexosCom = Array.isArray(com?.anexos) ? com!.anexos : [];
  [...anexosProt, ...anexosCom].forEach((anx, idx) => {
    const url = anx.urlPreview || '';
    const isImg = isArquivoImagem(anx.nomeOriginal, anx.tipoMime, url);
    if (!isImg) return;
    adicionar({
      id: `foto-anexo-${anx.id || idx}`,
      nome: anx.nomeOriginal || `Fotografia_Anexa_${idx + 1}.jpg`,
      categoria: 'Anexo do Munícipe',
      url: url.startsWith('data:image/') || url.startsWith('http') || url.startsWith('/') ? url : '',
      anexoId: anx.id
    });
  });

  return resultado;
}

/**
 * Extrai todos os anexos reais submetidos pelo munícipe num protocolo (suporta múltiplos ficheiros,
 * preservando integralmente os ficheiros de `anexos` e `documentoAnexo` sem os confundir com a Ficha Oficial).
 */
export function obterAnexosEnviadosProtocolo(prot?: CitizenProtocol | null): PdfAttachmentInput[] {
  if (!prot) return [];
  const resultados: PdfAttachmentInput[] = [];
  const vistos = new Set<string>();
  const nomeFichaOficial = (prot.fichaOficialPdf?.nome || '').trim().toLowerCase();

  const adicionar = (item?: PdfAttachmentInput | null, isExplicitUserUpload = false) => {
    if (!item) return;
    const nome = (item.nome || '').trim();
    const nomeLow = nome.toLowerCase();
    if (nomeFichaOficial && nomeLow && nomeLow === nomeFichaOficial && !isExplicitUserUpload) {
      return;
    }
    if (!isExplicitUserUpload && isNomeFichaGerada(nome)) {
      return;
    }
    const temConteudoPotencial = Boolean(item.id) || Boolean(nome) || !isPlaceholderPdfDataUrl(item.dataUrl);
    if (!temConteudoPotencial) return;
    if (!item.id && isPlaceholderPdfDataUrl(item.dataUrl) && !nome) return;

    const chave = nomeLow ? `nome:${nomeLow}` : `id:${(item.id || '').trim()}`;
    if (vistos.has(chave)) {
      // Se já existe entrada sem dataUrl inline e esta tem dataUrl ou id, atualizar
      const existingIdx = resultados.findIndex(r => (r.nome || '').trim().toLowerCase() === nomeLow);
      if (existingIdx >= 0) {
        if ((!resultados[existingIdx].dataUrl || isPlaceholderPdfDataUrl(resultados[existingIdx].dataUrl)) && item.dataUrl && !isPlaceholderPdfDataUrl(item.dataUrl)) {
          resultados[existingIdx] = { ...resultados[existingIdx], dataUrl: item.dataUrl };
        }
        if (!resultados[existingIdx].id && item.id) {
          resultados[existingIdx] = { ...resultados[existingIdx], id: item.id };
        }
      }
      return;
    }
    vistos.add(chave);
    resultados.push(item);
  };

  if (Array.isArray(prot.anexos)) {
    for (const anx of prot.anexos) {
      if (!anx) continue;
      adicionar({
        id: anx.id,
        nome: anx.nomeOriginal,
        tamanho: anx.tamanhoFormatado,
        tipoMime: anx.tipoMime,
        dataUrl: anx.urlPreview
      }, true);
    }
  }

  if (prot.documentoAnexo) {
    adicionar(prot.documentoAnexo, true);
  }

  if (prot.dadosCriacaoEntidade?.documentoPdf) {
    adicionar(prot.dadosCriacaoEntidade.documentoPdf, false);
  }

  if (prot.documentoPdf) {
    adicionar(prot.documentoPdf, false);
  }

  return resultados;
}

/**
 * Extrai todos os anexos submetidos pelo munícipe num protocolo (excluindo fichas geradas e placeholders)
 */
export function extrairAnexosProtocolo(prot?: CitizenProtocol | null): PdfAttachmentInput[] {
  return obterAnexosEnviadosProtocolo(prot).filter(item => Boolean(item.id) || !isPlaceholderPdfDataUrl(item.dataUrl));
}

/**
 * Extrai os documentos originais anexados num comunicado institucional
 */
export function obterAnexosEnviadosComunicado(c?: ComunicadoInstitucional | null): PdfAttachmentInput[] {
  if (!c) return [];
  const resultados: PdfAttachmentInput[] = [];
  const vistos = new Set<string>();
  const nomeFichaOficial = (c.fichaOficialPdf?.nome || '').trim().toLowerCase();

  const adicionar = (item?: PdfAttachmentInput | null, isExplicitUserUpload = false) => {
    if (!item) return;
    const nome = (item.nome || '').trim();
    const nomeLow = nome.toLowerCase();
    if (nomeFichaOficial && nomeLow && nomeLow === nomeFichaOficial && !isExplicitUserUpload) {
      return;
    }
    if (!isExplicitUserUpload && isNomeFichaGerada(nome)) {
      return;
    }
    const temConteudoPotencial = Boolean(item.id) || Boolean(nome) || !isPlaceholderPdfDataUrl(item.dataUrl);
    if (!temConteudoPotencial) return;

    const chave = nomeLow ? `nome:${nomeLow}` : `id:${(item.id || '').trim()}`;
    if (vistos.has(chave)) return;
    vistos.add(chave);
    resultados.push(item);
  };

  const extraAnexos = (c as any).anexos;
  if (Array.isArray(extraAnexos)) {
    for (const anx of extraAnexos) {
      if (!anx) continue;
      adicionar({
        id: anx.id,
        nome: anx.nomeOriginal || anx.nome,
        tamanho: anx.tamanhoFormatado || anx.tamanho,
        tipoMime: anx.tipoMime,
        dataUrl: anx.urlPreview || anx.dataUrl
      }, true);
    }
  }

  if (c.documentoAnexo) {
    adicionar(c.documentoAnexo, true);
  }
  if (c.documentoPdf) {
    adicionar(c.documentoPdf, false);
  }

  return resultados;
}

/**
 * Extrai todos os anexos reais de um comunicado institucional
 */
export function extrairAnexosComunicado(c?: ComunicadoInstitucional | null): PdfAttachmentInput[] {
  return obterAnexosEnviadosComunicado(c).filter(item => Boolean(item.id) || !isPlaceholderPdfDataUrl(item.dataUrl));
}

function sanitizarParaWinAnsi(texto: string): string {
  if (!texto) return '';
  return limparTextoParaPdf(texto).replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
}

function decodificarBase64ParaBytes(base64: string): Uint8Array {
  const clean = base64.replace(/\s+/g, '');
  const binaryString = atob(clean);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function resolverBytesDataUrl(dataUrl: string): Promise<Uint8Array | null> {
  if (!dataUrl) return null;
  try {
    if (dataUrl.startsWith('blob:')) {
      const resp = await fetch(dataUrl);
      const buf = await resp.arrayBuffer();
      return new Uint8Array(buf);
    }
    if (dataUrl.includes(',')) {
      const base64Part = dataUrl.split(',')[1];
      if (!base64Part) return null;
      return decodificarBase64ParaBytes(base64Part);
    }
    if (dataUrl.startsWith('JVBERi') || dataUrl.startsWith('/9j/') || dataUrl.startsWith('iVBOR')) {
      return decodificarBase64ParaBytes(dataUrl);
    }
  } catch (err) {
    console.warn('Falha ao descodificar bytes do anexo:', err);
  }
  return null;
}

function detectMimeType(anexo: PdfAttachmentInput, dataUrl: string, bytes?: Uint8Array | null): 'pdf' | 'png' | 'jpg' | 'image' | 'unknown' {
  const nome = (anexo.nome || '').toLowerCase();
  const mime = (anexo.tipoMime || '').toLowerCase();

  if (bytes && bytes.length >= 4) {
    if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'pdf';
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) return 'png';
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) return 'jpg';
  }

  if (dataUrl.startsWith('data:application/pdf') || mime.includes('pdf') || nome.endsWith('.pdf')) return 'pdf';
  if (dataUrl.startsWith('data:image/png') || mime.includes('png') || nome.endsWith('.png')) return 'png';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg') || mime.includes('jpeg') || mime.includes('jpg') || nome.endsWith('.jpg') || nome.endsWith('.jpeg')) return 'jpg';
  if (dataUrl.startsWith('data:image/') || mime.startsWith('image/') || nome.endsWith('.webp') || nome.endsWith('.gif') || nome.endsWith('.bmp')) return 'image';

  return 'unknown';
}

async function converterImagemParaPngBytes(dataUrl: string): Promise<Uint8Array | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width || 800;
        const h = img.naturalHeight || img.height || 600;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const pngDataUrl = canvas.toDataURL('image/png');
        resolve(decodificarBase64ParaBytes(pngDataUrl.split(',')[1]));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function isPdfGeneratedFichaOficial(pdfDoc: PDFDocument): boolean {
  const creator = pdfDoc.getCreator() || '';
  const keywords = pdfDoc.getKeywords() || '';
  return creator.includes(FICHA_CREATOR_TAG) || keywords.includes(FICHA_KEYWORD_TAG);
}

async function adicionarPaginaAvisoAnexo(
  mergedPdf: PDFDocument,
  nomeAnexo: string,
  numProt: string,
  motivo: string
): Promise<void> {
  const page = mergedPdf.addPage([595.28, 841.89]);
  const fontBold = await mergedPdf.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await mergedPdf.embedFont(StandardFonts.Helvetica);

  page.drawRectangle({ x: 36, y: 760, width: 523.28, height: 42, color: rgb(0.95, 0.97, 0.99), borderColor: rgb(0.06, 0.33, 0.64), borderWidth: 1 });
  page.drawText('ANEXO DOCUMENTAL DO MUNÍCIPE', { x: 48, y: 785, size: 11, font: fontBold, color: rgb(0.06, 0.33, 0.64) });
  page.drawText(sanitizarParaWinAnsi(`Protocolo: ${numProt}`), { x: 48, y: 770, size: 9, font: fontRegular, color: rgb(0.25, 0.32, 0.42) });

  page.drawText(sanitizarParaWinAnsi(`Ficheiro Referenciado: ${nomeAnexo}`), { x: 48, y: 715, size: 10.5, font: fontBold, color: rgb(0.1, 0.15, 0.25) });
  page.drawText(sanitizarParaWinAnsi(motivo), { x: 48, y: 695, size: 9.5, font: fontRegular, color: rgb(0.35, 0.42, 0.52) });
}

export async function gerarPdfUnificadoBytes(
  dados: PdfDocumentOptions,
  anexos: PdfAttachmentInput[] = []
): Promise<Uint8Array> {
  const resolvedAttachments: Array<{
    anexo: PdfAttachmentInput;
    dataUrl: string;
    bytes: Uint8Array;
    kind: 'pdf' | 'png' | 'jpg' | 'image' | 'unknown';
    preloadedPdf?: PDFDocument;
  }> = [];

  const seenUrls = new Set<string>();

  for (const anx of anexos) {
    if (!anx) continue;
    if (isNomeFichaGerada(anx.nome)) continue;
    let url = anx.dataUrl || '';
    if ((!url || isPlaceholderPdfDataUrl(url)) && (anx.id || anx.nome)) {
      try {
        url = await resolverDataUrlDocumento(anx);
      } catch {
        url = '';
      }
    }
    if (!url || isPlaceholderPdfDataUrl(url)) continue;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);

    const bytes = await resolverBytesDataUrl(url);
    if (!bytes || bytes.length === 0) continue;

    const kind = detectMimeType(anx, url, bytes);
    let preloadedPdf: PDFDocument | undefined;

    if (kind === 'pdf') {
      try {
        const candidatePdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
        if (isPdfGeneratedFichaOficial(candidatePdf)) {
          continue;
        }
        preloadedPdf = candidatePdf;
      } catch {
        // Mantém sem preloadedPdf
      }
    }

    resolvedAttachments.push({ anexo: anx, dataUrl: url, bytes, kind, preloadedPdf });
  }

  // Gera a Ficha Oficial exclusivamente textual (sem anexosNomes no texto)
  const fichaDoc = gerarPdfOficialProtocolo(dados);
  const fichaBuffer = fichaDoc.output('arraybuffer');

  if (resolvedAttachments.length === 0) {
    return new Uint8Array(fichaBuffer);
  }

  const mergedPdf = await PDFDocument.load(fichaBuffer);
  const numProt = dados.numeroProtocolo || 'PROT-2026';

  mergedPdf.setTitle(sanitizarParaWinAnsi(`Processo_${numProt} - Ficha Oficial e Anexos`));
  mergedPdf.setSubject(sanitizarParaWinAnsi(dados.assunto || 'Processo Administrativo Municipal'));
  mergedPdf.setAuthor('Administração Municipal de Cacuaco');
  mergedPdf.setCreator(FICHA_CREATOR_TAG);
  mergedPdf.setKeywords([FICHA_KEYWORD_TAG]);

  for (const item of resolvedAttachments) {
    const nomeAnexo = item.anexo.nome || 'Documento_Anexado';
    try {
      if (item.kind === 'pdf') {
        const attachPdf = item.preloadedPdf || await PDFDocument.load(item.bytes, { ignoreEncryption: true });
        const indices = attachPdf.getPageIndices();
        if (indices.length > 0) {
          const copiedPages = await mergedPdf.copyPages(attachPdf, indices);
          for (const page of copiedPages) {
            mergedPdf.addPage(page);
          }
        }
      } else if (item.kind === 'png' || item.kind === 'jpg' || item.kind === 'image') {
        let embeddedImg = null;
        try {
          if (item.kind === 'png') {
            embeddedImg = await mergedPdf.embedPng(item.bytes);
          } else if (item.kind === 'jpg') {
            embeddedImg = await mergedPdf.embedJpg(item.bytes);
          }
        } catch {
          embeddedImg = null;
        }

        if (!embeddedImg) {
          const pngBytes = await converterImagemParaPngBytes(item.dataUrl);
          if (pngBytes) {
            embeddedImg = await mergedPdf.embedPng(pngBytes);
          }
        }

        if (embeddedImg) {
          const pageWidth = 595.28;
          const pageHeight = 841.89;
          const margin = 36;
          const headerSpace = 68;
          const footerSpace = 34;

          const page = mergedPdf.addPage([pageWidth, pageHeight]);
          const fontBold = await mergedPdf.embedFont(StandardFonts.HelveticaBold);
          const fontRegular = await mergedPdf.embedFont(StandardFonts.Helvetica);

          page.drawRectangle({
            x: margin,
            y: pageHeight - margin - 42,
            width: pageWidth - margin * 2,
            height: 42,
            color: rgb(0.95, 0.97, 0.99),
            borderColor: rgb(0.06, 0.33, 0.64),
            borderWidth: 0.8
          });
          page.drawText('ANEXO DOCUMENTAL DO MUNÍCIPE', {
            x: margin + 10,
            y: pageHeight - margin - 16,
            size: 9.5,
            font: fontBold,
            color: rgb(0.06, 0.33, 0.64)
          });
          page.drawText(sanitizarParaWinAnsi(`Ficheiro: ${nomeAnexo} | Protocolo: ${numProt}`), {
            x: margin + 10,
            y: pageHeight - margin - 31,
            size: 8,
            font: fontRegular,
            color: rgb(0.25, 0.32, 0.42)
          });

          const availW = pageWidth - margin * 2;
          const availH = pageHeight - margin * 2 - headerSpace - footerSpace;
          const scale = Math.min(availW / embeddedImg.width, availH / embeddedImg.height, 1);
          const drawW = embeddedImg.width * scale;
          const drawH = embeddedImg.height * scale;
          const drawX = (pageWidth - drawW) / 2;
          const drawY = margin + footerSpace + (availH - drawH) / 2;

          page.drawImage(embeddedImg, {
            x: drawX,
            y: drawY,
            width: drawW,
            height: drawH
          });

          page.drawText(
            sanitizarParaWinAnsi(`Anexo integrado (${numProt}) — Administração Municipal de Cacuaco`),
            {
              x: margin,
              y: margin + 10,
              size: 7,
              font: fontRegular,
              color: rgb(0.45, 0.52, 0.6)
            }
          );
        } else {
          await adicionarPaginaAvisoAnexo(
            mergedPdf,
            nomeAnexo,
            numProt,
            'Formato de imagem não compatível com incorporação direta em PDF.'
          );
        }
      }
    } catch (attachErr) {
      console.warn(`Não foi possível incorporar o anexo "${nomeAnexo}" no PDF unificado:`, attachErr);
      await adicionarPaginaAvisoAnexo(
        mergedPdf,
        nomeAnexo,
        numProt,
        'O ficheiro anexado encontra-se protegido ou com estrutura incompatível para fusão automática.'
      );
    }
  }

  return await mergedPdf.save();
}

function bytesToPdfDataUrl(bytes: Uint8Array): string {
  const chunkSize = 8192;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return `data:application/pdf;base64,${btoa(binary)}`;
}

export async function gerarPdfUnificadoDataUrl(
  dados: PdfDocumentOptions,
  anexos: PdfAttachmentInput[] = []
): Promise<string> {
  try {
    const bytes = await gerarPdfUnificadoBytes(dados, anexos);
    return bytesToPdfDataUrl(bytes);
  } catch (err) {
    console.error('Erro ao gerar Data URL do PDF unificado:', err);
    return gerarPdfDataUrl(dados);
  }
}

function descarregarBytesPdf(bytes: Uint8Array, nomeArquivo: string): void {
  const safeBytes = new Uint8Array(bytes);
  const blob = new Blob([safeBytes], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

export async function descarregarPdfUnificado(
  dados: PdfDocumentOptions,
  anexos: PdfAttachmentInput[] = [],
  nomeArquivo?: string
): Promise<void> {
  const numLimpo = (dados.numeroProtocolo || 'PROT-2026').replace(/[^a-zA-Z0-9_-]/g, '_');
  const finalName = nomeArquivo
    ? (nomeArquivo.toLowerCase().endsWith('.pdf') ? nomeArquivo : `${nomeArquivo}.pdf`)
    : `Processo_${numLimpo}.pdf`;

  try {
    const bytes = await gerarPdfUnificadoBytes(dados, anexos);
    descarregarBytesPdf(bytes, finalName);
  } catch (err) {
    console.error('Erro ao gerar/descarregar PDF unificado, utilizando fallback oficial:', err);
    descarregarPdfProtocolo(dados, finalName);
  }
}

/**
 * Descarrega o PDF oficial puramente textual no navegador
 */
export function descarregarPdfProtocolo(dados: PdfDocumentOptions, nomeArquivo?: string): void {
  try {
    const doc = gerarPdfOficialProtocolo(dados);
    const numLimpo = (dados.numeroProtocolo || 'PROT-2026').replace(/[^a-zA-Z0-9_-]/g, '_');
    const finalName = nomeArquivo || `Ficha_Oficial_${numLimpo}.pdf`;
    doc.save(finalName);
  } catch (err) {
    console.error('Erro ao gerar/descarregar PDF:', err);
  }
}

/**
 * Descarrega exclusivamente a Ficha Oficial do processo (somente os dados do formulário timbrado, sem misturar anexos)
 */
export function descarregarSomenteFichaOficial(dados: PdfDocumentOptions, nomeArquivo?: string): void {
  const numLimpo = (dados.numeroProtocolo || 'PROT-2026').replace(/[^a-zA-Z0-9_-]/g, '_');
  const finalName = nomeArquivo || `Ficha_Oficial_${numLimpo}.pdf`;
  descarregarPdfProtocolo(dados, finalName);
}

/**
 * Resolve o conteúdo real (dataUrl) de um documento anexado pelo utente/instituição
 */
export async function resolverAnexoEnviado(
  anx?: PdfAttachmentInput | null
): Promise<{ id?: string; nome: string; tamanho?: string; tipoMime?: string; dataUrl: string } | null> {
  if (!anx) return null;
  let url = anx.dataUrl || '';
  if ((!url || isPlaceholderPdfDataUrl(url)) && (anx.id || anx.nome)) {
    try {
      url = await resolverDataUrlDocumento({ id: anx.id, dataUrl: url, nome: anx.nome });
    } catch {
      url = '';
    }
  }
  if (!url || isPlaceholderPdfDataUrl(url)) return null;
  return {
    id: anx.id,
    nome: (anx.nome || 'Documento_Enviado.pdf').trim(),
    tamanho: anx.tamanho,
    tipoMime: anx.tipoMime,
    dataUrl: url
  };
}

/**
 * Descarrega exclusivamente o(s) documento(s) original(is) enviado(s) pelo munícipe/instituição.
 * Nunca substitui pela Ficha Oficial do sistema.
 */
export async function descarregarAnexosEnviados(
  anexos: PdfAttachmentInput[]
): Promise<{ baixados: number; falhados: number; nomes: string[] }> {
  let baixados = 0;
  let falhados = 0;
  const nomes: string[] = [];

  for (let i = 0; i < anexos.length; i++) {
    const resolvido = await resolverAnexoEnviado(anexos[i]);
    if (!resolvido) {
      falhados++;
      continue;
    }
    descarregarPdfSeguro(resolvido.nome, resolvido.dataUrl);
    baixados++;
    nomes.push(resolvido.nome);
    if (i < anexos.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 180));
    }
  }

  return { baixados, falhados, nomes };
}

/**
 * Descarrega uma fotografia individualmente (suporta data:image/*, blob: e URLs http/relativas).
 */
export async function descarregarImagemSegura(nomeArquivo: string, urlImagem: string): Promise<boolean> {
  if (!urlImagem) return false;
  const safeBase = (nomeArquivo || 'fotografia').replace(/[^a-zA-Z0-9._-]/g, '_');
  const finalName = /\.(png|jpe?g|webp|gif)$/i.test(safeBase) ? safeBase : `${safeBase}.webp`;

  if (urlImagem.startsWith('data:image/') || urlImagem.startsWith('blob:')) {
    descarregarPdfSeguro(finalName, urlImagem);
    return true;
  }

  try {
    const resp = await fetch(urlImagem);
    if (resp.ok) {
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = finalName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      return true;
    }
  } catch {
    // fallback via link direto abaixo
  }

  const link = document.createElement('a');
  link.href = urlImagem;
  link.download = finalName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}

/**
 * Descarrega a Ficha Oficial (apenas texto, sem fundir anexos) quando `dadosFallback` for fornecido,
 * ou descarrega um ficheiro/anexo direto quando chamado apenas com nome + dataUrl.
 */
export function descarregarPdfSeguro(
  nomeArquivo: string,
  dataUrl?: string,
  dadosFallback?: PdfDocumentOptions
): void {
  try {
    const isImage = (dataUrl && dataUrl.startsWith('data:image/')) ||
      nomeArquivo.toLowerCase().endsWith('.png') ||
      nomeArquivo.toLowerCase().endsWith('.jpg') ||
      nomeArquivo.toLowerCase().endsWith('.jpeg') ||
      nomeArquivo.toLowerCase().endsWith('.webp');

    const defaultExt = isImage && !dadosFallback ? '.png' : '.pdf';
    const safeName = nomeArquivo.includes('.') ? nomeArquivo : `${nomeArquivo}${defaultExt}`;

    // Para a Ficha Oficial do cidadão: gera exclusivamente o documento textual, sem anexos nem imagens
    if (dadosFallback) {
      const pdfName = safeName.toLowerCase().endsWith('.pdf')
        ? safeName
        : `${safeName.replace(/\.[^.]+$/, '')}.pdf`;
      descarregarPdfProtocolo(dadosFallback, pdfName);
      return;
    }

    if (dataUrl && dataUrl.startsWith('blob:')) {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    if (isImage && dataUrl && dataUrl.startsWith('data:image/')) {
      try {
        const parts = dataUrl.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/png';
        const byteArray = decodificarBase64ParaBytes(parts[1]);
        const blob = new Blob([new Uint8Array(byteArray)], { type: mime });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = safeName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        return;
      } catch (imgErr) {
        console.warn('Fallback para download direto de imagem:', imgErr);
      }
    }

    if (dataUrl && dataUrl.startsWith('data:application/pdf;base64,')) {
      try {
        const base64Data = dataUrl.split(',')[1];
        const byteArray = decodificarBase64ParaBytes(base64Data);
        const blob = new Blob([new Uint8Array(byteArray)], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = safeName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
        return;
      } catch (e) {
        console.warn('Fallback para download de PDF:', e);
      }
    }

    if (dataUrl && dataUrl.length > 50) {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  } catch (err) {
    console.error('Erro no descarregarPdfSeguro:', err);
    if (dadosFallback) {
      try {
        descarregarPdfProtocolo(dadosFallback, nomeArquivo);
      } catch {}
    }
  }
}

export function abrirPdfProtocoloEmNovaAba(dados: PdfDocumentOptions): void {
  try {
    const doc = gerarPdfOficialProtocolo(dados);
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
  } catch (err) {
    console.error('Erro ao abrir PDF:', err);
  }
}
