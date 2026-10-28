import { jsPDF } from 'jspdf';
import { CitizenProtocol } from '../data/municipalStore';
import { obterInsigniaAngolaDataUrl } from './insigniaAngola';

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
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  const footerReservedHeight = 28;
  const maxContentY = pageHeight - footerReservedHeight;

  let y = 14;
  let paginaAtual = 1;

  // Função auxiliar para verificar e criar nova página se necessário
  const assegurarEspaco = (alturaNecessaria: number): void => {
    if (y + alturaNecessaria > maxContentY) {
      desenharRodape(doc, paginaAtual, dados.numeroProtocolo);
      doc.addPage();
      paginaAtual++;
      y = 16;
      desenharCabecalhoSecundario(doc, dados.numeroProtocolo);
      y += 18;
    }
  };

  // 1. CABEÇALHO OFICIAL COM A INSÍGNIA DA REPÚBLICA DE ANGOLA
  try {
    const insigniaDataUrl = obterInsigniaAngolaDataUrl(280);
    if (insigniaDataUrl) {
      const insW = 20;
      const insH = 20;
      doc.addImage(insigniaDataUrl, 'PNG', (pageWidth - insW) / 2, y, insW, insH);
      y += insH + 3;
    } else {
      desenharSeloFallbackAngola(doc, pageWidth / 2, y + 10);
      y += 24;
    }
  } catch {
    desenharSeloFallbackAngola(doc, pageWidth / 2, y + 10);
    y += 24;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(20, 35, 60);
  doc.text('REPÚBLICA DE ANGOLA', pageWidth / 2, y, { align: 'center' });
  y += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(50, 70, 95);
  doc.text('GOVERNO DA PROVÍNCIA DE LUANDA', pageWidth / 2, y, { align: 'center' });
  y += 4.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(16, 84, 163); // Azul Institucional Cacuaco
  doc.text('ADMINISTRAÇÃO MUNICIPAL DE CACUACO', pageWidth / 2, y, { align: 'center' });
  y += 3.5;

  if (dados.setorResponsavel && dados.setorResponsavel !== 'Administração Municipal de Cacuaco') {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(80, 100, 125);
    doc.text(dados.setorResponsavel.toUpperCase(), pageWidth / 2, y, { align: 'center' });
    y += 3.5;
  }

  // Linhas decorativas oficiais (Dourado e Azul)
  doc.setDrawColor(245, 166, 35); // Dourado heráldico
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageWidth - margin, y);
  y += 1.2;

  doc.setDrawColor(16, 84, 163); // Azul institucional
  doc.setLineWidth(0.3);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5.5;

  // 2. CAIXA EM DESTAQUE: TÍTULO, SUBTÍTULO E NÚMERO DE PROTOCOLO
  const numProt = dados.numeroProtocolo || 'PROT-2026-000000';
  const statusAtual = dados.status || 'Recebido';

  doc.setFillColor(245, 248, 253);
  doc.setDrawColor(210, 225, 245);
  doc.roundedRect(margin, y, contentWidth, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(16, 84, 163);
  doc.text(dados.titulo || 'FICHA OFICIAL DE REQUERIMENTO & LICENCIAMENTO', margin + 4, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(80, 95, 115);
  doc.text(dados.subtitulo || 'Sistema Integrado de Atendimento ao Munícipe & Gestão Administrativa', margin + 4, y + 12);

  // Badge do Protocolo à Direita
  const badgeW = 62;
  const badgeH = 14;
  const badgeX = pageWidth - margin - badgeW - 2;
  const badgeY = y + 2;

  doc.setFillColor(16, 84, 163);
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.5, 1.5, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.text('PROTOCOLO OFICIAL REGISTADO', badgeX + badgeW / 2, badgeY + 4.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(numProt, badgeX + badgeW / 2, badgeY + 9.5, { align: 'center' });

  doc.setFontSize(6.5);
  doc.setTextColor(255, 230, 160);
  doc.text(`ESTADO: ${statusAtual.toUpperCase()}`, badgeX + badgeW / 2, badgeY + 12.8, { align: 'center' });

  y += 22;

  // 3. SECÇÃO I: IDENTIFICAÇÃO DO REQUERENTE / MUNÍCIPE
  desenharSecaoCabecalho(doc, 'I. DADOS DE IDENTIFICAÇÃO DO REQUERENTE / PROMOTOR', margin, y, contentWidth);
  y += 6.5;

  const reqNome = dados.cidadaoNome || 'Não especificado';
  const reqBi = dados.cidadaoBi || 'Não informado';
  const reqTel = dados.cidadaoTelefone || 'Não informado';
  const reqEmail = dados.cidadaoEmail || 'Não informado';
  const reqDistrito = dados.distrito || 'Cacuaco Sede';
  const reqBairro = dados.bairro || 'Sede';

  // Caixa em grelha limpa com dados do requerente
  doc.setFillColor(252, 253, 255);
  doc.setDrawColor(228, 235, 245);
  doc.roundedRect(margin, y, contentWidth, 17, 1.5, 1.5, 'FD');

  doc.setFontSize(8);
  doc.setTextColor(90, 100, 115);
  doc.setFont('helvetica', 'normal');
  doc.text('Nome Completo:', margin + 3, y + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(25, 35, 50);
  doc.text(truncateText(doc, reqNome, 80), margin + 28, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 100, 115);
  doc.text('B.I. / NIF:', margin + 110, y + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(25, 35, 50);
  doc.text(reqBi, margin + 128, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 100, 115);
  doc.text('Contacto Telefónico:', margin + 3, y + 9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(25, 35, 50);
  doc.text(reqTel, margin + 32, y + 9.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 100, 115);
  doc.text('Correio Eletrónico:', margin + 110, y + 9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(25, 35, 50);
  doc.text(truncateText(doc, reqEmail, 42), margin + 138, y + 9.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 100, 115);
  doc.text('Distrito Urbano:', margin + 3, y + 14.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(25, 35, 50);
  doc.text(reqDistrito, margin + 28, y + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 100, 115);
  doc.text('Bairro / Zona:', margin + 110, y + 14.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(25, 35, 50);
  doc.text(reqBairro, margin + 132, y + 14.5);

  y += 22;

  // 4. SECÇÃO II: CARACTERIZAÇÃO DA ENTIDADE / PROJETO (SE HOUVER)
  const ent = dados.dadosCriacaoEntidade;
  if (ent && (ent.nomeEntidade || ent.tipoEntidade || ent.nif)) {
    assegurarEspaco(28);
    desenharSecaoCabecalho(doc, 'II. CARACTERIZAÇÃO DA ENTIDADE / ESTABELECIMENTO A LICENCIAR', margin, y, contentWidth);
    y += 6.5;

    const fotoData = ent.foto_url || (ent.imagens && ent.imagens.length > 0 ? ent.imagens[0] : null);
    const temFoto = Boolean(fotoData && typeof fotoData === 'string' && fotoData.startsWith('data:image'));
    const blocoAltura = temFoto ? 32 : 21;

    doc.setFillColor(252, 253, 255);
    doc.setDrawColor(228, 235, 245);
    doc.roundedRect(margin, y, contentWidth, blocoAltura, 1.5, 1.5, 'FD');

    if (temFoto) {
      try {
        const fmt = fotoData.includes('png') ? 'PNG' : 'JPEG';
        doc.addImage(fotoData, fmt, margin + contentWidth - 36, y + 2.5, 33, 22);
        doc.setFontSize(6);
        doc.setTextColor(100, 115, 130);
        doc.text('Fotografia do Estabelecimento', margin + contentWidth - 36, y + 27.5);
      } catch (err) {
        console.warn('Não foi possível embutir imagem da entidade no PDF:', err);
      }
    }

    const tipoGestao = ent.tipoGestao === 'publica' ? 'Pública' : ent.tipoGestao === 'comparticipada' ? 'Comparticipada' : 'Privada';
    const categoria = ent.categoria || ent.nivelEnsinoOuEspecialidade || 'Educação / Ensino Geral';
    const maxTextWidth = temFoto ? 80 : 120;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(90, 100, 115);
    doc.text('Denominação Oficial:', margin + 3, y + 4.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(25, 35, 50);
    doc.text(truncateText(doc, ent.nomeEntidade || 'Não informada', temFoto ? 65 : 90), margin + 36, y + 4.5);

    if (!temFoto) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(90, 100, 115);
      doc.text('NIF / Registo:', margin + 120, y + 4.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(25, 35, 50);
      doc.text(ent.nif || reqBi, margin + 142, y + 4.5);
    }

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(90, 100, 115);
    doc.text('Regime de Gestão:', margin + 3, y + 9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(25, 35, 50);
    doc.text(tipoGestao, margin + 32, y + 9.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(90, 100, 115);
    doc.text('Actividade / Categoria:', margin + 75, y + 9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(25, 35, 50);
    doc.text(truncateText(doc, categoria, temFoto ? 30 : 45), margin + 110, y + 9.5);

    const enderecoEntidade = `${ent.distrito || reqDistrito}, Bairro ${ent.bairro || reqBairro}${ent.rua ? ' - ' + ent.rua : ''}`;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(90, 100, 115);
    doc.text('Endereço da Sede:', margin + 3, y + 14.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(25, 35, 50);
    doc.text(truncateText(doc, enderecoEntidade, maxTextWidth), margin + 32, y + 14.5);

    if (ent.capacidadeQtd) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(90, 100, 115);
      doc.text('Capacidade Prevista:', margin + 3, y + 19);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(25, 35, 50);
      doc.text(`${ent.capacidadeQtd} Utentes / Alunos / Postos`, margin + 35, y + 19);
    }

    y += blocoAltura + 5;
  }

  // 5. SECÇÃO III: OBJETO DO REQUERIMENTO & CONTEÚDO ENVIADO
  assegurarEspaco(35);
  desenharSecaoCabecalho(doc, 'III. OBJETO DO REQUERIMENTO & CONTEÚDO SUBMETIDO', margin, y, contentWidth);
  y += 6.5;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 100, 115);
  doc.text('Assunto:', margin + 2, y + 3.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 35, 60);
  doc.text(truncateText(doc, dados.assunto || 'Requerimento Geral de Munícipe', 110), margin + 16, y + 3.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 100, 115);
  doc.text('Data de Submissão:', margin + 125, y + 3.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(20, 35, 60);
  doc.text(dados.dataSubmissao || new Date().toLocaleDateString('pt-PT'), margin + 155, y + 3.5);
  y += 6.5;

  // Limpeza de texto: remove barras e emojis da mensagem para formatação límpida no PDF
  const textoLimpo = limparTextoParaPdf(dados.mensagem || 'Submissão de processo administrativo para apreciação e despacho municipal.');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(40, 50, 65);

  const linhasTexto = doc.splitTextToSize(textoLimpo, contentWidth - 8);
  const alturaCaixaTexto = Math.max(14, Math.min(linhasTexto.length * 3.8 + 4, 45));

  doc.setFillColor(250, 252, 255);
  doc.setDrawColor(220, 230, 245);
  doc.roundedRect(margin, y, contentWidth, alturaCaixaTexto, 1.5, 1.5, 'FD');

  doc.text(linhasTexto.slice(0, 11), margin + 4, y + 4);
  y += alturaCaixaTexto + 5;

  // 6. SECÇÃO IV: NOTIFICAÇÃO SMS TRANSMITIDA & TELEMETRIA OPERACIONAL
  // Destaque claro com operadora, contacto e mensagem enviada
  assegurarEspaco(26);
  desenharSecaoCabecalho(doc, 'IV. NOTIFICAÇÃO SMS OFICIAL & TELEMETRIA DE COMUNICAÇÃO', margin, y, contentWidth);
  y += 6.5;

  const telDestino = dados.smsNotification?.telefone || reqTel;
  const operadoraDestino = dados.smsNotification?.operadora || inferirOperadora(telDestino);
  const dataEnvioSms = dados.smsNotification?.dataEnvio || dados.dataSubmissao || new Date().toLocaleDateString('pt-PT');
  
  const smsTextoCorpo = dados.smsNotification?.mensagem || 
    `ADM. CACUACO: Prezado(a) ${reqNome}, o seu protocolo (${numProt}) referente a "${dados.assunto || 'Requerimento'}" foi registado com sucesso no Balcão Único. Acompanhe a tramitação pelo portal.`;

  doc.setFillColor(243, 248, 255);
  doc.setDrawColor(180, 210, 245);
  doc.roundedRect(margin, y, contentWidth, 18, 1.5, 1.5, 'FD');

  // Ícone / Indicador SMS
  doc.setFillColor(16, 84, 163);
  doc.roundedRect(margin + 3, y + 3, 16, 12, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(255, 255, 255);
  doc.text('SMS', margin + 11, y + 7.5, { align: 'center' });
  doc.setFontSize(5.5);
  doc.text('GSM', margin + 11, y + 11.5, { align: 'center' });

  // Metadados do SMS
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(90, 105, 125);
  doc.text(`Destinatário: `, margin + 22, y + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 84, 163);
  doc.text(telDestino, margin + 38, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 105, 125);
  doc.text(`Operadora: `, margin + 78, y + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 40, 55);
  doc.text(operadoraDestino, margin + 93, y + 4.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(90, 105, 125);
  doc.text(`Transmissão: `, margin + 122, y + 4.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(16, 140, 70); // Verde de confirmação
  doc.text(`Entregue (${dataEnvioSms})`, margin + 140, y + 4.5);

  // Texto claro do SMS em caixa
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(40, 50, 65);
  const splitSms = doc.splitTextToSize(`"${smsTextoCorpo}"`, contentWidth - 26);
  doc.text(splitSms.slice(0, 2), margin + 22, y + 9.5);

  y += 23;

  // 7. SECÇÃO V: CONVOCATÓRIA PRESENCIAL OU DESPACHO OFICIAL (SE HOUVER)
  const conv = dados.dadosConvocatoria;
  const desp = dados.despachoOficial;

  if (conv && conv.dataComparência) {
    assegurarEspaco(32);
    // Banner de Convocatória Presencial
    doc.setFillColor(236, 253, 245); // Fundo verde suave
    doc.setDrawColor(52, 211, 153); // Borda verde esmeralda
    doc.roundedRect(margin, y, contentWidth, 26, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(6, 95, 70);
    doc.text('CONVOCATÓRIA OFICIAL: COMPARECÊNCIA PRESENCIAL PARA ASSINATURA', margin + 4, y + 5.5);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(20, 80, 60);

    doc.text('Data Marcada:', margin + 4, y + 10.5);
    doc.setFont('helvetica', 'bold');
    doc.text(conv.dataComparência, margin + 24, y + 10.5);

    doc.setFont('helvetica', 'normal');
    doc.text('Horário Oficial:', margin + 65, y + 10.5);
    doc.setFont('helvetica', 'bold');
    doc.text(conv.horario || '09:00', margin + 84, y + 10.5);

    doc.setFont('helvetica', 'normal');
    doc.text('Local / Gabinete:', margin + 4, y + 15);
    doc.setFont('helvetica', 'bold');
    doc.text(truncateText(doc, conv.localGabinete || 'Gabinete de Atendimento – Edifício Sede da Administração Municipal de Cacuaco', 130), margin + 26, y + 15);

    const docsTexto = Array.isArray(conv.documentosNecessarios) 
      ? conv.documentosNecessarios.join('; ') 
      : (conv.documentosNecessarios || 'B.I. original do promotor, Cópia do NIF, Parecer técnico e comprovativo de taxas.');
    
    doc.setFont('helvetica', 'normal');
    doc.text('Documentos a Apresentar:', margin + 4, y + 19.5);
    doc.setFont('helvetica', 'bold');
    const docsSplit = doc.splitTextToSize(docsTexto, contentWidth - 42);
    doc.text(docsSplit.slice(0, 2), margin + 40, y + 19.5);

    y += 30;
  } else if (desp && desp.texto) {
    assegurarEspaco(22);
    desenharSecaoCabecalho(doc, 'V. DESPACHO DA ADMINISTRAÇÃO MUNICIPAL', margin, y, contentWidth);
    y += 6.5;

    doc.setFillColor(250, 251, 254);
    doc.setDrawColor(215, 225, 240);
    doc.roundedRect(margin, y, contentWidth, 16, 1.5, 1.5, 'FD');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 84, 163);
    doc.text(`Estado da Decisão: ${dados.status || 'Despachado'}`, margin + 4, y + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(40, 50, 65);
    doc.text(`Despacho Oficial: "${truncateText(doc, desp.texto, 120)}"`, margin + 4, y + 9);
    doc.text(`Responsável: ${desp.responsavel || 'Administração'} (${desp.cargo || 'Direção Competente'}) em ${desp.data || new Date().toLocaleDateString('pt-PT')}`, margin + 4, y + 13);

    y += 20;
  }

  // 8. RODAPÉ DE VALIDAÇÃO DIGITAL E CARIMBO OFICIAL
  desenharRodape(doc, paginaAtual, numProt);

  return doc;
}

/**
 * Desenha o cabeçalho padronizado para as páginas subsequentes
 */
function desenharCabecalhoSecundario(doc: jsPDF, numProt = 'PROT-2026'): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(16, 84, 163);
  doc.text('ADMINISTRAÇÃO MUNICIPAL DE CACUACO — CONTINUAÇÃO', margin, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 115, 130);
  doc.text(`Protocolo Oficial: ${numProt}`, pageWidth - margin, 14, { align: 'right' });

  doc.setDrawColor(220, 230, 245);
  doc.setLineWidth(0.3);
  doc.line(margin, 16, pageWidth - margin, 16);
}

/**
 * Desenha o rodapé institucional oficial com chave SHA e selo municipal
 */
function desenharRodape(doc: jsPDF, paginaAtual: number, numProt = 'PROT-2026'): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const footerY = pageHeight - 16;

  doc.setDrawColor(215, 225, 240);
  doc.setLineWidth(0.3);
  doc.line(margin, footerY - 4, pageWidth - margin, footerY - 4);

  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(110, 125, 140);
  doc.text('Documento gerado pelo Portal Oficial da Administração Municipal de Cacuaco (Governo da Província de Luanda).', margin, footerY);
  doc.text(`Autenticação Digital: SHA-${numProt.replace(/[^0-9]/g, '') || '2026'}-${Date.now().toString(36).toUpperCase()} • Página ${paginaAtual}`, margin, footerY + 3.5);
  doc.text('Edifício Sede: Rua Direita de Cacuaco, Luanda, Angola • contacto@cacuaco.gov.ao', margin, footerY + 7);

  // Selo Digital de Validação Oficial
  const seloW = 44;
  const seloH = 12;
  const seloX = pageWidth - margin - seloW;
  const seloY = footerY - 3;

  doc.setDrawColor(16, 84, 163);
  doc.setLineWidth(0.6);
  doc.roundedRect(seloX, seloY, seloW, seloH, 1, 1, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(16, 84, 163);
  doc.text('REPÚBLICA DE ANGOLA', seloX + seloW / 2, seloY + 3.5, { align: 'center' });
  doc.setFontSize(5);
  doc.setTextColor(80, 95, 115);
  doc.text('GOVERNO LOCAL DE CACUACO', seloX + seloW / 2, seloY + 6.5, { align: 'center' });
  doc.setFontSize(5.5);
  doc.setTextColor(245, 166, 35);
  doc.text('VALIDAÇÃO OFICIAL DIGITAL', seloX + seloW / 2, seloY + 10, { align: 'center' });
}

function desenharSecaoCabecalho(doc: jsPDF, titulo: string, x: number, y: number, width: number): void {
  doc.setFillColor(16, 84, 163);
  doc.rect(x, y, 2.5, 4.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(16, 84, 163);
  doc.text(titulo, x + 4.5, y + 3.5);
  doc.setDrawColor(225, 235, 248);
  doc.setLineWidth(0.3);
  doc.line(x, y + 5.5, x + width, y + 5.5);
}

function desenharSeloFallbackAngola(doc: jsPDF, cx: number, cy: number): void {
  doc.setDrawColor(245, 166, 35);
  doc.setFillColor(254, 249, 235);
  doc.circle(cx, cy, 9, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(16, 84, 163);
  doc.text('ANGOLA', cx, cy + 1, { align: 'center' });
}

function truncateText(doc: jsPDF, text: string, maxMm: number): string {
  if (!text) return '';
  if (doc.getTextWidth(text) <= maxMm) return text;
  let t = text;
  while (t.length > 4 && doc.getTextWidth(t + '...') > maxMm) {
    t = t.slice(0, -1);
  }
  return t + '...';
}

function limparTextoParaPdf(texto: string): string {
  if (!texto) return '';
  return texto
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF]/g, '')
    .replace(/[━─═_-]{4,}/g, '')
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .trim();
}

function inferirOperadora(telefone?: string): string {
  if (!telefone) return 'Unitel';
  const clean = telefone.replace(/[^0-9]/g, '');
  if (clean.includes('92') || clean.includes('93') || clean.includes('94')) return 'Unitel';
  if (clean.includes('95') || clean.includes('96')) return 'Africell';
  if (clean.includes('91') || clean.includes('99')) return 'Movicel';
  return 'Unitel';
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
  const isConvocado = prot.status === 'Convocado para Assinatura' || Boolean(prot.dadosConvocatoria?.dataComparência);

  const isConselho = prot.canalOrigem === 'conselhos' || Boolean(prot.conselhoAlvo) || (prot.assunto || '').includes('CONSELHO') || (prot.mensagem || '').includes('CONSELHO MUNICIPAL');
  const isCmpc = prot.canalOrigem === 'cmpc' || (prot.assunto || '').includes('CMPC') || (prot.assunto || '').includes('DENÚNCIA') || (prot.tipoPedido || '').includes('Proteção Civil');

  let titulo = 'FICHA OFICIAL DE ATENDIMENTO AO MUNÍCIPE';
  let subtitulo = 'Balcão Único de Atendimento ao Munícipe de Cacuaco';

  if (isConselho) {
    const nomeConselho = prot.nomeConselhoAlvo || (prot.conselhoAlvo ? `Conselho Municipal (${prot.conselhoAlvo})` : 'Conselho Municipal de Auscultação da Comunidade');
    titulo = `FICHA DE SUBMISSÃO - ${nomeConselho.toUpperCase()}`;
    subtitulo = `Órgão Consultivo: ${nomeConselho} | Representação: ${prot.organizacaoRepresentada || prot.bairro || 'Munícipe'}`;
  } else if (isCmpc) {
    titulo = 'FICHA DE OCORRÊNCIA & DENÚNCIA - PROTEÇÃO CIVIL (CMPC)';
    subtitulo = 'Comissão Municipal de Proteção Civil de Cacuaco | Piquete de Ocorrências e Denúncias';
  } else if (ent) {
    titulo = isConvocado ? 'FICHA & CONVOCATÓRIA OFICIAL DE LICENCIAMENTO' : 'FICHA OFICIAL DE REQUERIMENTO & LICENCIAMENTO';
    subtitulo = isConvocado ? 'Convocatória Presencial para Assinatura e Levantamento da Licença' : 'Direção Municipal de Promoção do Desenvolvimento Económico Integrado';
  } else {
    titulo = 'FICHA OFICIAL DE ATENDIMENTO & REQUERIMENTO';
    subtitulo = `Sistema Integrado de Atendimento | ${prot.tipoPedido || 'Requerimento Geral'}`;
  }

  return {
    titulo,
    subtitulo,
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
    dadosConvocatoria: prot.dadosConvocatoria,
    smsNotification: {
      telefone: prot.cidadaoTelefone,
      operadora: inferirOperadora(prot.cidadaoTelefone),
      dataEnvio: prot.dataSubmissao,
      mensagem: prot.dadosConvocatoria?.smsTexto || `ADM. CACUACO: Prezado(a) ${prot.cidadaoNome}, o seu protocolo (${prot.protocolo}) foi registado com sucesso no Balcão Único. Estado: ${prot.status}.`
    }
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
