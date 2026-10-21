/**
 * Utilitário de Geração da Insígnia da República de Angola
 * Desenha em Canvas 2D de alta definição o Brasão Oficial do Estado Angolano
 * para inclusão em documentos timbrados oficiais (jsPDF) e cabeçalhos formais.
 * 
 * Elementos Heráldicos da República de Angola (Lei Constitucional):
 * 1. Roda Dentada (trabalhadores e produção industrial)
 * 2. Ramo de Café e Algodão (camponeses e produção agrícola)
 * 3. Catana e Enxada cruzadas ao centro (trabalho e luta)
 * 4. Sol Nascente (nova vida e alvorecer)
 * 5. Estrela de Cinco Pontas no topo (internacionalismo e progresso)
 * 6. Livro Aberto na base (educação e cultura)
 * 7. Faixa dourada com a divisa: "REPÚBLICA DE ANGOLA"
 */

let cachedInsigniaDataUrl: string | null = null;

export function obterInsigniaAngolaDataUrl(tamanho = 320): string {
  if (cachedInsigniaDataUrl) {
    return cachedInsigniaDataUrl;
  }

  if (typeof document === 'undefined') {
    return '';
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = tamanho;
    canvas.height = tamanho;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const cx = tamanho / 2;
    const cy = tamanho / 2;
    const r = tamanho * 0.42;

    ctx.clearRect(0, 0, tamanho, tamanho);

    // 1. SOL NASCENTE E HORIZONTE AO CENTRO
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.1, r * 0.58, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    // Céu vermelho da aurora angolana
    const gradCeu = ctx.createLinearGradient(cx, cy - r * 0.5, cx, cy + r * 0.5);
    gradCeu.addColorStop(0, '#C62828'); // Vermelho bandeira
    gradCeu.addColorStop(0.65, '#E53935');
    gradCeu.addColorStop(1, '#FFB300'); // Amarelo sol
    ctx.fillStyle = gradCeu;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Raios do Sol Nascente
    ctx.fillStyle = '#FFE082';
    const numRaios = 11;
    for (let i = 0; i < numRaios; i++) {
      const ang = (Math.PI / (numRaios + 1)) * (i + 1);
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.25);
      ctx.lineTo(cx + Math.cos(Math.PI + ang) * r * 0.8, cy + r * 0.25 - Math.sin(ang) * r * 0.8);
      ctx.lineTo(cx + Math.cos(Math.PI + ang + 0.12) * r * 0.8, cy + r * 0.25 - Math.sin(ang + 0.12) * r * 0.8);
      ctx.closePath();
      ctx.fill();
    }

    // Disco do Sol
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.22, r * 0.22, 0, Math.PI, true);
    ctx.fillStyle = '#FFD54F';
    ctx.fill();
    ctx.strokeStyle = '#FFA000';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();

    // 2. RODA DENTADA DOURADA (À DIREITA - PRODUÇÃO INDUSTRIAL)
    ctx.save();
    ctx.fillStyle = '#F5A623';
    ctx.strokeStyle = '#B7791F';
    ctx.lineWidth = 2;

    const gearRadiusOuter = r * 0.88;
    const gearRadiusInner = r * 0.76;
    const dentesQtd = 10;

    ctx.beginPath();
    for (let i = 0; i <= dentesQtd; i++) {
      const a = -Math.PI * 0.35 + (i / dentesQtd) * (Math.PI * 0.85);
      const step = (Math.PI * 0.85) / dentesQtd;
      
      const x1 = cx + Math.cos(a) * gearRadiusOuter;
      const y1 = cy + Math.sin(a) * gearRadiusOuter;
      const x2 = cx + Math.cos(a + step * 0.4) * gearRadiusOuter;
      const y2 = cy + Math.sin(a + step * 0.4) * gearRadiusOuter;
      const x3 = cx + Math.cos(a + step * 0.5) * gearRadiusInner;
      const y3 = cy + Math.sin(a + step * 0.5) * gearRadiusInner;
      const x4 = cx + Math.cos(a + step * 0.9) * gearRadiusInner;
      const y4 = cy + Math.sin(a + step * 0.9) * gearRadiusInner;

      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.lineTo(x4, y4);
    }
    // Fechar o semicírculo interno da engrenagem
    ctx.arc(cx, cy, gearRadiusInner * 0.85, Math.PI * 0.5, -Math.PI * 0.35, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. RAMO DE CAFÉ E ALGODÃO (À ESQUERDA - AGRICULTURA)
    ctx.save();
    ctx.strokeStyle = '#1B5E20';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.82, Math.PI * 0.55, Math.PI * 1.35, false);
    ctx.stroke();

    // Folhas de café
    const numFolhas = 7;
    for (let i = 0; i < numFolhas; i++) {
      const a = Math.PI * 0.55 + (i / (numFolhas - 1)) * (Math.PI * 0.75);
      const lx = cx + Math.cos(a) * r * 0.82;
      const ly = cy + Math.sin(a) * r * 0.82;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + Math.PI / 2);

      // Folha verde
      ctx.fillStyle = i % 2 === 0 ? '#2E7D32' : '#388E3C';
      ctx.beginPath();
      ctx.ellipse(-8, -4, 11, 5, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1B5E20';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Bagas vermelhas de café
      ctx.fillStyle = '#D32F2F';
      ctx.beginPath();
      ctx.arc(2, -2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(5, 2, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();

    // 4. CATANA E ENXADA CRUZADAS (AO CENTRO)
    ctx.save();
    ctx.translate(cx, cy + r * 0.05);

    // Enxada (diagonal direita-para-esquerda)
    ctx.save();
    ctx.rotate(-Math.PI * 0.22);
    // Cabo de madeira da enxada
    ctx.fillStyle = '#6D4C41';
    ctx.fillRect(-3, -r * 0.55, 6, r * 1.05);
    ctx.strokeStyle = '#3E2723';
    ctx.lineWidth = 1;
    ctx.strokeRect(-3, -r * 0.55, 6, r * 1.05);
    // Lâmina de ferro da enxada
    ctx.fillStyle = '#E0E0E0';
    ctx.beginPath();
    ctx.moveTo(-16, -r * 0.55);
    ctx.lineTo(16, -r * 0.55);
    ctx.lineTo(14, -r * 0.55 - 16);
    ctx.lineTo(-14, -r * 0.55 - 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#424242';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Catana (diagonal esquerda-para-direita)
    ctx.save();
    ctx.rotate(Math.PI * 0.22);
    // Cabo da catana
    ctx.fillStyle = '#3E2723';
    ctx.fillRect(-3.5, r * 0.25, 7, r * 0.25);
    // Guarda-mão
    ctx.fillStyle = '#FFC107';
    ctx.fillRect(-7, r * 0.24, 14, 4);
    // Lâmina curvada de aço
    ctx.fillStyle = '#ECEFF1';
    ctx.beginPath();
    ctx.moveTo(-3, r * 0.24);
    ctx.lineTo(-3, -r * 0.52);
    ctx.quadraticCurveTo(6, -r * 0.58, 4, -r * 0.62);
    ctx.lineTo(4, r * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#37474F';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // 5. LIVRO ABERTO NA BASE (EDUCAÇÃO E CULTURA)
    ctx.save();
    const bookY = cy + r * 0.65;
    const bookW = r * 0.68;
    const bookH = r * 0.22;

    // Páginas brancas abertas
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 1.5;

    // Página esquerda
    ctx.beginPath();
    ctx.moveTo(cx, bookY + bookH * 0.7);
    ctx.quadraticCurveTo(cx - bookW * 0.25, bookY + bookH * 0.4, cx - bookW * 0.5, bookY + bookH * 0.6);
    ctx.lineTo(cx - bookW * 0.5, bookY - bookH * 0.3);
    ctx.quadraticCurveTo(cx - bookW * 0.25, bookY - bookH * 0.5, cx, bookY - bookH * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Página direita
    ctx.beginPath();
    ctx.moveTo(cx, bookY + bookH * 0.7);
    ctx.quadraticCurveTo(cx + bookW * 0.25, bookY + bookH * 0.4, cx + bookW * 0.5, bookY + bookH * 0.6);
    ctx.lineTo(cx + bookW * 0.5, bookY - bookH * 0.3);
    ctx.quadraticCurveTo(cx + bookW * 0.25, bookY - bookH * 0.5, cx, bookY - bookH * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Linhas de texto representativas
    ctx.strokeStyle = '#90A4AE';
    ctx.lineWidth = 1;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(cx - bookW * 0.42, bookY - bookH * 0.1 + k * 4);
      ctx.lineTo(cx - bookW * 0.08, bookY - bookH * 0.1 + k * 4);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + bookW * 0.08, bookY - bookH * 0.1 + k * 4);
      ctx.lineTo(cx + bookW * 0.42, bookY - bookH * 0.1 + k * 4);
      ctx.stroke();
    }
    ctx.restore();

    // 6. ESTRELA DE CINCO PONTAS NO TOPO (PROGRESSO)
    ctx.save();
    const starX = cx;
    const starY = cy - r * 0.88;
    const starRadius = r * 0.15;
    desenharEstrela(ctx, starX, starY, 5, starRadius, starRadius * 0.45);
    ctx.fillStyle = '#FFD54F';
    ctx.fill();
    ctx.strokeStyle = '#F57F17';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // 7. FAIXA DOURADA COM O NOME DA NAÇÃO: REPÚBLICA DE ANGOLA
    ctx.save();
    const ribbonY = cy + r * 0.88;
    const ribbonW = r * 1.05;
    const ribbonH = r * 0.18;

    // Fundo da faixa
    ctx.fillStyle = '#FFC107';
    ctx.strokeStyle = '#B7791F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - ribbonW / 2, ribbonY);
    ctx.quadraticCurveTo(cx, ribbonY - 4, cx + ribbonW / 2, ribbonY);
    ctx.lineTo(cx + ribbonW / 2 + 6, ribbonY + ribbonH);
    ctx.quadraticCurveTo(cx, ribbonY + ribbonH - 4, cx - ribbonW / 2 - 6, ribbonY + ribbonH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Texto da divisa nacional
    ctx.fillStyle = '#1A1A1A';
    ctx.font = `bold ${Math.round(tamanho * 0.038)}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('REPÚBLICA DE ANGOLA', cx, ribbonY + ribbonH / 2 - 1);
    ctx.restore();

    cachedInsigniaDataUrl = canvas.toDataURL('image/png');
    return cachedInsigniaDataUrl;
  } catch (err) {
    console.warn('Aviso ao gerar insígnia de Angola em Canvas:', err);
    return '';
  }
}

function desenharEstrela(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pontas: number,
  rExt: number,
  rInt: number
) {
  let rot = (Math.PI / 2) * 3;
  let x = cx;
  let y = cy;
  const step = Math.PI / pontas;

  ctx.beginPath();
  ctx.moveTo(cx, cy - rExt);
  for (let i = 0; i < pontas; i++) {
    x = cx + Math.cos(rot) * rExt;
    y = cy + Math.sin(rot) * rExt;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * rInt;
    y = cy + Math.sin(rot) * rInt;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - rExt);
  ctx.closePath();
}
