import { jsPDF } from 'jspdf';
import { CitizenProtocol } from '../data/municipalStore';

export interface PdfDocumentOptions {
  titulo?: string;
  subtitulo?: string;
  numeroProtocolo?: string;
  cidadaoNome?: string;
  cidadaoBi?: string;
  cidadaoTelefone?: string;
  cidadaoEmail?: string;
  distrito?: string;
  bairro?: string;
  assunto?: string;
  mensagem?: string;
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
  };
}

/**
 * Utilitário de Geração de Documentos Oficiais em PDF (Client-side com jsPDF)
 * Produz documentos autênticos com o timbre oficial da República de Angola e da Administração Municipal de Cacuaco.
 */
export function gerarPdfOficialProtocolo(dados: PdfDocumentOptions): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  // 1. CABEÇALHO OFICIAL DO GOVERNO
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(20, 35, 60);
  doc.text('REPÚBLICA DE ANGOLA', pageWidth / 2, y, { align: 'center' });
  y += 5;

  doc.setFontSize(9);
  doc.setTextColor(50, 70, 95);
  doc.text('GOVERNO DA PROVÍNCIA DE LUANDA', pageWidth / 2, y, { align: 'center' });
  y += 5;

  doc.setFontSize(11);
  doc.setTextColor(16, 84, 163); // Azul Institucional de Cacuaco
  doc.text('ADMINISTRAÇÃO MUNICIPAL DE CACUACO', pageWidth / 2, y, { align: 'center' });
  y += 4;

  // Linhas decorativas (Bandeira / Dourado Institucional)
  doc.setDrawColor(245, 166, 35); // Dourado
  doc.setLineWidth(1);
  doc.line(margin, y, pageWidth - margin, y);
  y += 1.5;

  doc.setDrawColor(16, 84, 163); // Azul
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // 2. TÍTULO DO DOCUMENTO E PROTOCOLO EM DESTAQUE
  const numProt = dados.numeroProtocolo || 'PROT-2026-000000';
  doc.setFillColor(243, 246, 252);
  doc.setDrawColor(210, 225, 245);
  doc.roundedRect(margin, y, contentWidth, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(16, 84, 163);
  doc.text(dados.titulo || 'FICHA OFICIAL DE REQUERIMENTO & LICENCIAMENTO', margin + 4, y + 6);

  doc.setFontSize(9);
  doc.setTextColor(70, 80, 95);
  doc.text(dados.subtitulo || 'Sistema Integrado de Protocolos e Atendimento Municipal', margin + 4, y + 12);

  // Caixa de Protocolo à direita
  doc.setFillColor(16, 84, 163);
  doc.roundedRect(pageWidth - margin - 58, y + 2.5, 54, 13, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7.5);
  doc.text('Nº DE PROTOCOLO OFICIAL', pageWidth - margin - 31, y + 6.5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text(numProt, pageWidth - margin - 31, y + 12, { align: 'center' });
  y += 24;

  // 3. SECÇÃO: DADOS DO REQUERENTE
  desenharSecaoCabecalho(doc, '1. DADOS DE IDENTIFICAÇÃO DO REQUERENTE / PROMOTOR', margin, y, contentWidth);
  y += 7;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 40, 55);

  const reqNome = dados.cidadaoNome || 'Não especificado';
  const reqBi = dados.cidadaoBi || 'Não informado';
  const reqTel = dados.cidadaoTelefone || 'Não informado';
  const reqEmail = dados.cidadaoEmail || 'Não informado';
  const reqDistrito = dados.distrito || 'Cacuaco Sede';
  const reqBairro = dados.bairro || 'Sede';

  doc.text(`Nome Completo: `, margin + 2, y);
  doc.setFont('helvetica', 'bold');
  doc.text(reqNome, margin + 28, y);

  doc.setFont('helvetica', 'normal');
  doc.text(`B.I. / NIF: `, margin + 105, y);
  doc.setFont('helvetica', 'bold');
  doc.text(reqBi, margin + 122, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.text(`Telefone: `, margin + 2, y);
  doc.setFont('helvetica', 'bold');
  doc.text(reqTel, margin + 28, y);

  doc.setFont('helvetica', 'normal');
  doc.text(`Correio Eletrónico: `, margin + 105, y);
  doc.setFont('helvetica', 'bold');
  doc.text(reqEmail, margin + 132, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.text(`Distrito Urbano: `, margin + 2, y);
  doc.setFont('helvetica', 'bold');
  doc.text(reqDistrito, margin + 28, y);

  doc.setFont('helvetica', 'normal');
  doc.text(`Bairro / Zona: `, margin + 105, y);
  doc.setFont('helvetica', 'bold');
  doc.text(reqBairro, margin + 128, y);
  y += 8;

  // 4. SECÇÃO: DETALHES DO PROCESSO & ENTIDADE (SE HOUVER)
  const ent = dados.dadosCriacaoEntidade;
  if (ent && ent.nomeEntidade) {
    desenharSecaoCabecalho(doc, '2. CARACTERIZAÇÃO DA ENTIDADE / PROJETO A LICENCIAR', margin, y, contentWidth);
    y += 7;

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 40, 55);

    doc.text(`Denominação Oficial: `, margin + 2, y);
    doc.setFont('helvetica', 'bold');
    doc.text(ent.nomeEntidade, margin + 35, y);
    y += 5;

    const tipoGestao = ent.tipoGestao === 'publica' ? 'Pública' : ent.tipoGestao === 'comparticipada' ? 'Comparticipada' : 'Privada';
    const categoria = ent.categoria || ent.nivelEnsinoOuEspecialidade || 'Educação / Ensino Geral';
    doc.setFont('helvetica', 'normal');
    doc.text(`Regime de Gestão: `, margin + 2, y);
    doc.setFont('helvetica', 'bold');
    doc.text(tipoGestao, margin + 35, y);

    doc.setFont('helvetica', 'normal');
    doc.text(`Nível / Categoria: `, margin + 85, y);
    doc.setFont('helvetica', 'bold');
    doc.text(categoria, margin + 112, y);
    y += 5;

    const enderecoEntidade = `${ent.distrito || reqDistrito}, Bairro ${ent.bairro || reqBairro}${ent.rua ? ' - ' + ent.rua : ''}`;
    doc.setFont('helvetica', 'normal');
    doc.text(`Endereço da Sede: `, margin + 2, y);
    doc.setFont('helvetica', 'bold');
    doc.text(enderecoEntidade, margin + 35, y);
    y += 5;

    if (ent.capacidadeQtd) {
      doc.setFont('helvetica', 'normal');
      doc.text(`Capacidade Prevista: `, margin + 2, y);
      doc.setFont('helvetica', 'bold');
      doc.text(`${ent.capacidadeQtd} Alunos / Utentes`, margin + 35, y);
      y += 5;
    }

    if (ent.cursosOuServicos && Array.isArray(ent.cursosOuServicos) && ent.cursosOuServicos.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.text(`Cursos / Especialidades: `, margin + 2, y);
      doc.setFont('helvetica', 'bold');
      const cursosStr = ent.cursosOuServicos.join(', ');
      const splitCursos = doc.splitTextToSize(cursosStr, contentWidth - 42);
      doc.text(splitCursos, margin + 40, y);
      y += splitCursos.length * 4.5 + 1;
    }

    if (ent.infraestruturas && Array.isArray(ent.infraestruturas) && ent.infraestruturas.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.text(`Infraestruturas Físicas: `, margin + 2, y);
      doc.setFont('helvetica', 'bold');
      const infraStr = ent.infraestruturas.join(', ');
      const splitInfra = doc.splitTextToSize(infraStr, contentWidth - 42);
      doc.text(splitInfra, margin + 40, y);
      y += splitInfra.length * 4.5 + 1;
    }

    y += 2;
  }

  // 5. SECÇÃO: OBJETO DO REQUERIMENTO
  desenharSecaoCabecalho(doc, '3. OBJETO DO REQUERIMENTO & MENSAGEM DO MUNÍCIPE', margin, y, contentWidth);
  y += 7;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 40, 55);

  doc.text(`Assunto Principal: `, margin + 2, y);
  doc.setFont('helvetica', 'bold');
  doc.text(dados.assunto || 'Requerimento de Licenciamento & Abertura', margin + 30, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.text(`Sector Competente: `, margin + 2, y);
  doc.setFont('helvetica', 'bold');
  doc.text(dados.setorResponsavel || 'Direção Municipal Competente', margin + 30, y);

  doc.setFont('helvetica', 'normal');
  doc.text(`Data de Entrada: `, margin + 115, y);
  doc.setFont('helvetica', 'bold');
  doc.text(dados.dataSubmissao || new Date().toLocaleDateString('pt-PT'), margin + 140, y);
  y += 6;

  // Caixa com a descrição
  const msgTexto = dados.mensagem || 'Submissão de requerimento formal para apreciação da Administração Municipal de Cacuaco.';
  doc.setFillColor(250, 252, 255);
  doc.setDrawColor(225, 235, 245);
  const msgLinhas = doc.splitTextToSize(msgTexto, contentWidth - 8);
  const msgBoxHeight = Math.max(12, msgLinhas.length * 4.2 + 5);

  doc.roundedRect(margin, y, contentWidth, msgBoxHeight, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(50, 60, 75);
  doc.text(msgLinhas, margin + 4, y + 4.5);
  y += msgBoxHeight + 5;

  // 6. SECÇÃO: DESPACHO OFICIAL & CONVOCATÓRIA (EM DESTAQUE SE DISPONÍVEL)
  const conv = dados.dadosConvocatoria;
  const desp = dados.despachoOficial;

  if (conv && conv.dataComparência) {
    // BANNER DE CONVOCATÓRIA OFICIAL PARA ASSINATURA
    doc.setFillColor(236, 253, 245); // Fundo verde claro
    doc.setDrawColor(52, 211, 153); // Borda verde esmeralda
    doc.roundedRect(margin, y, contentWidth, 32, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(6, 95, 70); // Verde escuro
    doc.text('CONVOCATÓRIA OFICIAL: COMPARECÊNCIA PARA ASSINATURA DO PROCESSO', margin + 4, y + 6);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 80, 60);

    doc.text(`Data Marcada: `, margin + 4, y + 12);
    doc.setFont('helvetica', 'bold');
    doc.text(conv.dataComparência, margin + 26, y + 12);

    doc.setFont('helvetica', 'normal');
    doc.text(`Horário: `, margin + 70, y + 12);
    doc.setFont('helvetica', 'bold');
    doc.text(conv.horario || '09:00', margin + 84, y + 12);

    doc.setFont('helvetica', 'normal');
    doc.text(`Local / Gabinete: `, margin + 4, y + 17);
    doc.setFont('helvetica', 'bold');
    doc.text(conv.localGabinete || 'Edifício Sede da Administração Municipal de Cacuaco', margin + 30, y + 17);

    const docsTexto = Array.isArray(conv.documentosNecessarios) 
      ? conv.documentosNecessarios.join('; ') 
      : (conv.documentosNecessarios || 'B.I. original, Parecer Técnico, Termo de Compromisso e Alvará Comercial.');
    
    doc.setFont('helvetica', 'normal');
    doc.text(`Documentos Originais a Apresentar: `, margin + 4, y + 22);
    doc.setFont('helvetica', 'bold');
    const docsSplit = doc.splitTextToSize(docsTexto, contentWidth - 56);
    doc.text(docsSplit, margin + 54, y + 22);

    if (desp && desp.texto) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(7.5);
      doc.setTextColor(50, 70, 60);
      doc.text(`Despacho Oficial: "${desp.texto}" (${desp.responsavel || 'Administração Municipal'})`, margin + 4, y + 29);
    }

    y += 36;
  } else if (desp && desp.texto) {
    desenharSecaoCabecalho(doc, '4. DESPACHO DA ADMINISTRAÇÃO MUNICIPAL', margin, y, contentWidth);
    y += 7;

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(220, 230, 240);
    doc.roundedRect(margin, y, contentWidth, 18, 1.5, 1.5, 'FD');

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 84, 163);
    doc.text(`Estado Atual: ${dados.status || 'Despachado'}`, margin + 4, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 40, 55);
    doc.text(`Despacho: "${desp.texto}"`, margin + 4, y + 10);
    doc.text(`Por: ${desp.responsavel || 'Administração'} (${desp.cargo || 'Direção Competente'}) em ${desp.data || new Date().toLocaleDateString('pt-PT')}`, margin + 4, y + 15);
    y += 22;
  }

  // 7. CARIMBO OFICIAL E VALIDAÇÃO DIGITAL (RODAPÉ DA PÁGINA)
  const footerY = 262;
  doc.setDrawColor(220, 230, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 5, pageWidth - margin, footerY - 5);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 115, 130);
  doc.text('Documento gerado eletronicamente pelo Portal Oficial da Administração Municipal de Cacuaco.', margin, footerY - 1);
  doc.text(`Autenticação Digital: SHA-${numProt.replace(/[^0-9]/g, '')}-${Date.now().toString(36).toUpperCase()}`, margin, footerY + 3);
  doc.text('Edifício Sede: Rua Direita de Cacuaco, Luanda, Angola • contacto@administracaocacuaco.gov.ao', margin, footerY + 7);

  // Selo Digital da Administração
  doc.setDrawColor(16, 84, 163);
  doc.setLineWidth(0.8);
  doc.roundedRect(pageWidth - margin - 42, footerY - 4, 42, 14, 1.5, 1.5, 'D');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(16, 84, 163);
  doc.text('GOVERNO DE ANGOLA', pageWidth - margin - 21, footerY, { align: 'center' });
  doc.text('ADM. MUNICIPAL DE CACUACO', pageWidth - margin - 21, footerY + 3.5, { align: 'center' });
  doc.setTextColor(245, 166, 35);
  doc.text('★ VALIDAÇÃO DIGITAL ★', pageWidth - margin - 21, footerY + 7, { align: 'center' });

  return doc;
}

function desenharSecaoCabecalho(doc: jsPDF, titulo: string, x: number, y: number, width: number) {
  doc.setFillColor(16, 84, 163);
  doc.rect(x, y, 2.5, 4.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(16, 84, 163);
  doc.text(titulo, x + 4.5, y + 3.5);
  doc.setDrawColor(230, 238, 248);
  doc.setLineWidth(0.4);
  doc.line(x, y + 5.5, x + width, y + 5.5);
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
 * Converte um CitizenProtocol completo em opções de PDF oficial
 */
export function converterProtocoloParaPdfOptions(prot: CitizenProtocol): PdfDocumentOptions {
  const ent = prot.dadosCriacaoEntidade;
  const isConvocado = prot.status === 'Convocado para Assinatura' || Boolean(prot.dadosConvocatoria?.dataComparência);

  return {
    titulo: isConvocado ? 'FICHA & CONVOCATÓRIA OFICIAL DE LICENCIAMENTO' : 'FICHA OFICIAL DE REQUERIMENTO & LICENCIAMENTO',
    subtitulo: isConvocado ? 'Convocatória Presencial para Assinatura e Levantamento da Licença' : 'Sistema Integrado de Protocolos e Atendimento Municipal',
    numeroProtocolo: prot.protocolo,
    cidadaoNome: prot.cidadaoNome,
    cidadaoBi: prot.bi,
    cidadaoTelefone: prot.cidadaoTelefone,
    cidadaoEmail: prot.cidadaoEmail,
    distrito: prot.distrito,
    bairro: prot.bairro,
    assunto: prot.assunto,
    mensagem: prot.mensagem,
    dataSubmissao: prot.dataSubmissao,
    setorResponsavel: prot.setorResponsavel,
    status: prot.status,
    dadosCriacaoEntidade: ent,
    despachoOficial: prot.respostaOficial ? {
      texto: prot.respostaOficial,
      responsavel: prot.respondidoPor,
      data: prot.dataResposta
    } : undefined,
    dadosConvocatoria: prot.dadosConvocatoria
  };
}

/**
 * Descarrega o PDF oficial no navegador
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
 * Descarrega o PDF ou Imagem de forma segura via Blob, suportando dataUrl existente ou gerando em tempo de execução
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

    const defaultExt = isImage ? '.png' : '.pdf';
    const safeName = nomeArquivo.includes('.') ? nomeArquivo : `${nomeArquivo}${defaultExt}`;

    // 1. Tratamento para Imagens (PNG/JPG/WebP)
    if (isImage && dataUrl && dataUrl.startsWith('data:image/')) {
      try {
        const parts = dataUrl.split(',');
        const mimeMatch = parts[0].match(/:(.*?);/);
        const mime = mimeMatch ? mimeMatch[1] : 'image/png';
        const byteCharacters = atob(parts[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mime });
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

    const isPlaceholderSample = !dataUrl || 
      dataUrl.includes('JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL0NyZWF0b3IgKFBvcnRhbCBNdW5pY2lwYWwgZGUgQ2FjdWFjby') || 
      dataUrl.length < 1500;

    // 2. Se temos dados de fallback autênticos e o dataUrl é o sample placeholder ou está ausente, gera o PDF timbrado oficial
    if (dadosFallback && isPlaceholderSample) {
      descarregarPdfProtocolo(dadosFallback, safeName);
      return;
    }

    // 3. Se tem dataUrl válido base64 (documento PDF real carregado)
    if (dataUrl && dataUrl.startsWith('data:application/pdf;base64,')) {
      try {
        const base64Data = dataUrl.split(',')[1];
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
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

    // 4. Se temos dados de fallback para gerar PDF autêntico
    if (dadosFallback) {
      descarregarPdfProtocolo(dadosFallback, safeName);
      return;
    }

    // 5. Fallback genérico para dataUrl existente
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

/**
 * Abre o PDF em nova aba ou visualizador
 */
export function abrirPdfProtocoloEmNovaAba(dados: PdfDocumentOptions): void {
  try {
    const doc = gerarPdfOficialProtocolo(dados);
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
  } catch (err) {
    console.error('Erro ao abrir PDF:', err);
  }
}
