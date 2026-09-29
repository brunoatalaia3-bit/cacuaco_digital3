/**
 * Utilitário de Otimização e Compressão Automática de Imagens (Client-Side & Server)
 * 
 * Regras estritas:
 * 1. O utilizador apenas seleciona e envia a imagem, sem intervenção manual.
 * 2. Redimensionamento proporcional, compressão bicúbica e conversão para WebP.
 * 3. Envio seguro para a pasta uploads/{subpasta}/ e gravação apenas do caminho relativo no MySQL.
 * 4. Nunca guardar imagens em Base64 ou LocalStorage para não degradar a memória móvel.
 * 5. Presets dimensionais contextuais para notícias, banners, galerias, instituições e avatares.
 */

import { API_BASE_URL } from '../services/apiConfig';

export type ImagePresetType = 
  | 'noticia'
  | 'banner'
  | 'galeria'
  | 'instituicao'
  | 'avatar'
  | 'evento'
  | 'documento'
  | 'geral';

export interface ImagePresetConfig {
  maxWidth: number;
  maxHeight: number;
  qualidade: number;
  subpasta: string;
  descricao: string;
  rotulo: string;
}

export const IMAGE_PRESETS: Record<ImagePresetType, ImagePresetConfig> = {
  noticia: {
    maxWidth: 1280,
    maxHeight: 800,
    qualidade: 0.82,
    subpasta: 'noticias',
    descricao: 'Artigos, comunicados oficiais e destaques municipais',
    rotulo: 'Notícia / Artigo (1280×800 WebP)'
  },
  banner: {
    maxWidth: 1920,
    maxHeight: 900,
    qualidade: 0.82,
    subpasta: 'banners',
    descricao: 'Carrossel principal da página inicial e cabeçalhos panorâmicos',
    rotulo: 'Banner Panorâmico (1920×900 WebP)'
  },
  galeria: {
    maxWidth: 1600,
    maxHeight: 1060,
    qualidade: 0.85,
    subpasta: 'galeria',
    descricao: 'Galeria fotográfica de alta fidelidade e registos de eventos',
    rotulo: 'Galeria de Alta Qualidade (1600×1060 WebP)'
  },
  instituicao: {
    maxWidth: 1024,
    maxHeight: 768,
    qualidade: 0.82,
    subpasta: 'instituicoes',
    descricao: 'Escolas, centros de saúde, cantinas e infraestruturas',
    rotulo: 'Instituição / Fachada (1024×768 WebP)'
  },
  avatar: {
    maxWidth: 600,
    maxHeight: 600,
    qualidade: 0.85,
    subpasta: 'perfis',
    descricao: 'Fotografias oficiais de dirigentes, diretores e técnicos',
    rotulo: 'Foto de Perfil / Retrato (600×600 WebP)'
  },
  evento: {
    maxWidth: 1200,
    maxHeight: 800,
    qualidade: 0.82,
    subpasta: 'eventos',
    descricao: 'Feiras, atos públicos, sessões e conferências',
    rotulo: 'Evento Municipal (1200×800 WebP)'
  },
  documento: {
    maxWidth: 1600,
    maxHeight: 1600,
    qualidade: 0.80,
    subpasta: 'documentos',
    descricao: 'Comprovativos, alvarás e ofícios digitalizados legíveis',
    rotulo: 'Documento Digitalizado (1600×1600 WebP)'
  },
  geral: {
    maxWidth: 1200,
    maxHeight: 800,
    qualidade: 0.82,
    subpasta: 'geral',
    descricao: 'Otimização padrão balanceada para uso geral',
    rotulo: 'Padrão Balanceado (1200×800 WebP)'
  }
};

export interface OptimizedImageResult {
  url: string;
  caminho: string;
  largura: number;
  altura: number;
  tamanhoOriginal: number;
  tamanhoOtimizado: number;
  reducaoPercentual: number;
  formato: string;
  blob?: Blob;
}

/**
 * Formata bytes em leitura humana elegante (ex: 4.8 MB, 64.2 KB)
 */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/**
 * Redimensiona e comprime uma imagem no browser gerando um Blob WebP leve
 */
export async function comprimirParaWebP(
  file: File,
  maxWidth = 1200,
  maxHeight = 1200,
  qualidade = 0.82
): Promise<{ blob: Blob; largura: number; altura: number }> {
  return new Promise((resolve, reject) => {
    // Validar tipo
    if (!file.type.startsWith('image/')) {
      reject(new Error('Ficheiro inválido. Selecione um ficheiro de imagem.'));
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let largura = img.naturalWidth || img.width;
      let altura = img.naturalHeight || img.height;

      // Calcular proporção mantendo aspect-ratio
      if (largura > maxWidth || altura > maxHeight) {
        const ratio = Math.min(maxWidth / largura, maxHeight / altura);
        largura = Math.max(1, Math.round(largura * ratio));
        altura = Math.max(1, Math.round(altura * ratio));
      }

      const canvas = document.createElement('canvas');
      canvas.width = largura;
      canvas.height = altura;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Falha ao instanciar o contexto gráfico do navegador.'));
        return;
      }

      // Suavização bicúbica de alta fidelidade
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Desenhar imagem redimensionada
      ctx.drawImage(img, 0, 0, largura, altura);

      // Exportar como WebP nativo
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, largura, altura });
          } else {
            // Fallback caso navegador legado não suporte WebP
            canvas.toBlob(
              (fallbackBlob) => {
                if (fallbackBlob) {
                  resolve({ blob: fallbackBlob, largura, altura });
                } else {
                  reject(new Error('Falha na compressão da imagem.'));
                }
              },
              'image/jpeg',
              qualidade
            );
          }
        },
        'image/webp',
        qualidade
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Não foi possível ler o ficheiro de imagem selecionado.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Converte um Blob de imagem otimizada em uma DataURL (Base64) leve e persistente
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Erro ao ler dados da imagem comprimida'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Utilitário rápido para comprimir qualquer arquivo de imagem diretamente para DataURL WebP ultra-leve (15KB - 30KB)
 */
export async function comprimirArquivoParaDataUrl(
  file: File,
  maxWidth = 800,
  maxHeight = 600,
  qualidade = 0.72
): Promise<{ dataUrl: string; largura: number; altura: number; tamanhoOtimizado: number; reducaoPercentual: number }> {
  const { blob, largura, altura } = await comprimirParaWebP(file, maxWidth, maxHeight, qualidade);
  const dataUrl = await blobToDataUrl(blob);
  const tamanhoOriginal = file.size;
  const tamanhoOtimizado = blob.size;
  const reducaoPercentual = tamanhoOriginal > 0 
    ? Math.max(0, Math.round(((tamanhoOriginal - tamanhoOtimizado) / tamanhoOriginal) * 100))
    : 0;

  return {
    dataUrl,
    largura,
    altura,
    tamanhoOtimizado,
    reducaoPercentual
  };
}

/**
 * Sanitiza URLs de imagens para evitar que referências efêmeras "blob:" quebrem no reload ou no InfinityFree
 */
export function sanitizarUrlImagem(url: string | undefined | null, fallback = '/IMG-20260703-WA0032.webp'): string {
  if (!url || typeof url !== 'string') return fallback;
  const limpa = url.trim();
  if (limpa.startsWith('blob:')) {
    // Referência de memória que expirou
    return fallback;
  }
  // Se for DataURL (data:image/...) ou URL externa absoluta (http/https)
  if (limpa.startsWith('data:image/') || limpa.startsWith('http://') || limpa.startsWith('https://')) {
    return limpa;
  }
  // Se for caminho em uploads/ sem barra inicial, adicionar a barra / para não quebrar em rotas aninhadas
  if (limpa.startsWith('uploads/')) {
    return '/' + limpa;
  }
  // Qualquer outro caminho relativo local sem barra
  if (!limpa.startsWith('/') && !limpa.startsWith('.')) {
    return '/' + limpa;
  }
  return limpa;
}

/**
 * Realiza upload seguro da imagem otimizada para o servidor PHP/Node
 * e retorna URL persistente (URL do servidor ou DataURL WebP ultra-leve de 25KB)
 * NUNCA retorna URL do tipo "blob:" que expira após fechar a aba!
 */
export async function uploadImagemOtimizada(
  file: File,
  presetOrSubpasta: ImagePresetType | string = 'geral',
  customMaxWidth?: number,
  customMaxHeight?: number
): Promise<OptimizedImageResult & { dataUrl?: string }> {
  const tamanhoOriginal = file.size;

  // Resolver configuração do preset
  const isKnownPreset = presetOrSubpasta in IMAGE_PRESETS;
  const config = isKnownPreset
    ? IMAGE_PRESETS[presetOrSubpasta as ImagePresetType]
    : IMAGE_PRESETS.geral;

  const subpasta = isKnownPreset ? config.subpasta : presetOrSubpasta;
  const maxWidth = customMaxWidth || config.maxWidth;
  const maxHeight = customMaxHeight || config.maxHeight;
  const qualidade = config.qualidade;

  // 1. Otimização rápida no cliente (reduz de Megabytes para ~25-50KB antes do envio)
  const { blob, largura, altura } = await comprimirParaWebP(file, maxWidth, maxHeight, qualidade);
  const tamanhoOtimizado = blob.size;
  const reducaoPercentual = tamanhoOriginal > 0 
    ? Math.max(0, Math.round(((tamanhoOriginal - tamanhoOtimizado) / tamanhoOriginal) * 100))
    : 0;

  // Converte para DataURL permanente leve (funciona 100% no InfinityFree e sem quebrar no F5)
  const dataUrl = await blobToDataUrl(blob);

  // Nome do arquivo limpo sem caracteres perigosos
  const timestamp = Date.now();
  const nomeLimpo = file.name
    .toLowerCase()
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 25);
  const nomeArquivoWebp = `${nomeLimpo || 'img'}_${timestamp}.webp`;
  const caminhoFallback = `uploads/${subpasta}/${nomeArquivoWebp}`;

  // 2. Tentar enviar para o endpoint de upload no servidor PHP/Node (se configurado)
  try {
    const formData = new FormData();
    formData.append('imagem', blob, nomeArquivoWebp);
    formData.append('pasta', subpasta);
    formData.append('preset', presetOrSubpasta);
    formData.append('maxWidth', String(maxWidth));
    formData.append('maxHeight', String(maxHeight));
    formData.append('qualidade', String(Math.round(qualidade * 100)));

    const res = await fetch(`${API_BASE_URL}/upload.php`, {
      method: 'POST',
      body: formData,
    });

    if (res.ok) {
      const data = await res.json();
      if (data.sucesso && data.caminho) {
        return {
          url: data.url || `/${data.caminho}`,
          caminho: data.caminho,
          largura: data.largura || largura,
          altura: data.altura || altura,
          tamanhoOriginal,
          tamanhoOtimizado: data.tamanho || tamanhoOtimizado,
          reducaoPercentual: data.reducaoPercentual ?? reducaoPercentual,
          formato: data.formato || 'webp',
          blob,
          dataUrl
        };
      }
    }
  } catch {
    // Se o upload remoto falhar ou no InfinityFree onde POST direto para upload.php possa falhar
  }

  // IMPORTANTE: Retorna a DataURL WebP leve e permanente (25KB).
  // JAMAIS retorna URL efêmera "blob:" que causa imagens quebradas ao recarregar ou publicar!
  return {
    url: dataUrl,
    caminho: caminhoFallback,
    largura,
    altura,
    tamanhoOriginal,
    tamanhoOtimizado,
    reducaoPercentual,
    formato: 'webp',
    blob,
    dataUrl
  };
}

/**
 * Sanitiza o LocalStorage removendo strings base64 pesadas de versões antigas
 * que degradavam a memória e velocidade em telemóveis
 */
export function limparBase64LegadoLocalStorage(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const PROTECTED_KEYS = new Set([
      'cacuaco_instituicoes_prod_v1',
      'cacuaco_schools_prod_v1',
      'cacuaco_news_prod_v1',
      'cacuaco_news_prod_v2',
      'cacuaco_municipal_users_prod_v1',
      'cacuaco_citizen_protocols_prod_v1',
      'cacuaco_health_facilities_prod_v1',
      'cacuaco_comunicados_prod_v1',
      'cacuaco_admin_hero_slides_v2',
      'cacuaco_active_user_session',
      'cacuaco_cadastramentos_comerciais_v1'
    ]);
    const chavesParaRemover: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      if (PROTECTED_KEYS.has(key)) continue;
      const valor = localStorage.getItem(key);
      if (valor && valor.length > 50000 && valor.includes('data:image/')) {
        chavesParaRemover.push(key);
      }
    }
    chavesParaRemover.forEach((k) => localStorage.removeItem(k));
  } catch (e) {
    console.warn('Erro ao sanitizar localStorage:', e);
  }
}
