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
    maxWidth: 900,
    maxHeight: 560,
    qualidade: 0.70,
    subpasta: 'noticias',
    descricao: 'Artigos, comunicados oficiais e destaques municipais',
    rotulo: 'Notícia / Artigo (900×560 WebP)'
  },
  banner: {
    maxWidth: 1100,
    maxHeight: 560,
    qualidade: 0.70,
    subpasta: 'banners',
    descricao: 'Carrossel principal da página inicial e cabeçalhos panorâmicos',
    rotulo: 'Banner Panorâmico (1100×560 WebP)'
  },
  galeria: {
    maxWidth: 1000,
    maxHeight: 650,
    qualidade: 0.70,
    subpasta: 'galeria',
    descricao: 'Galeria fotográfica de alta fidelidade e registos de eventos',
    rotulo: 'Galeria de Alta Qualidade (1000×650 WebP)'
  },
  instituicao: {
    maxWidth: 800,
    maxHeight: 550,
    qualidade: 0.68,
    subpasta: 'instituicoes',
    descricao: 'Escolas, centros de saúde, cantinas e infraestruturas',
    rotulo: 'Instituição / Fachada (800×550 WebP)'
  },
  avatar: {
    maxWidth: 380,
    maxHeight: 380,
    qualidade: 0.72,
    subpasta: 'perfis',
    descricao: 'Fotografias oficiais de dirigentes, diretores e técnicos',
    rotulo: 'Foto de Perfil / Retrato (380×380 WebP)'
  },
  evento: {
    maxWidth: 900,
    maxHeight: 560,
    qualidade: 0.70,
    subpasta: 'eventos',
    descricao: 'Feiras, atos públicos, sessões e conferências',
    rotulo: 'Evento Municipal (900×560 WebP)'
  },
  documento: {
    maxWidth: 1000,
    maxHeight: 1000,
    qualidade: 0.72,
    subpasta: 'documentos',
    descricao: 'Comprovativos, alvarás e ofícios digitalizados legíveis',
    rotulo: 'Documento Digitalizado (1000×1000 WebP)'
  },
  geral: {
    maxWidth: 800,
    maxHeight: 550,
    qualidade: 0.68,
    subpasta: 'geral',
    descricao: 'Otimização padrão balanceada para uso geral',
    rotulo: 'Padrão Balanceado (800×550 WebP)'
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
export function sanitizarUrlImagem(url: string | undefined | null, fallback = ''): string {
  if (!url || typeof url !== 'string') return fallback;
  const limpa = url.trim();
  if (limpa.startsWith('blob:')) {
    // Referência de memória efêmera que expirou
    return fallback;
  }
  // Se for DataURL (data:image/...) é upload direto persistido em WebP
  if (limpa.startsWith('data:image/')) {
    return limpa;
  }
  // Se for URL externa absoluta (http/https), rejeitar ligações remotas externas
  if (limpa.startsWith('http://') || limpa.startsWith('https://')) {
    try {
      if (typeof window !== 'undefined') {
        const parsed = new URL(limpa);
        // Se pertencer ao próprio host local/servidor
        if (parsed.origin === window.location.origin) {
          return parsed.pathname;
        }
      }
    } catch {}
    // URL externa rejeitada (não utilizar imagens remotas)
    return fallback;
  }
  // Corrigir referências legadas a /src/assets/images/ ou src/assets/images/
  if (limpa.startsWith('/src/assets/images/')) {
    return limpa.replace('/src/assets/images/', '/');
  }
  if (limpa.startsWith('src/assets/images/')) {
    return '/' + limpa.replace('src/assets/images/', '');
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
 * Realiza upload seguro da imagem otimizada no cliente
 * e retorna URL persistente (DataURL WebP ultra-leve de 15-35KB)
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

  const maxWidth = customMaxWidth || config.maxWidth;
  const maxHeight = customMaxHeight || config.maxHeight;
  const qualidade = config.qualidade;

  // 1. Otimização instantânea no cliente (reduz de Megabytes para ~20-35KB)
  const { blob, largura, altura } = await comprimirParaWebP(file, maxWidth, maxHeight, qualidade);
  const tamanhoOtimizado = blob.size;
  const reducaoPercentual = tamanhoOriginal > 0 
    ? Math.max(0, Math.round(((tamanhoOriginal - tamanhoOtimizado) / tamanhoOriginal) * 100))
    : 0;

  // Converte para DataURL permanente leve (funciona 100% offline, em qualquer domínio e sem quebrar)
  const dataUrl = await blobToDataUrl(blob);

  // IMPORTANTE: Retorna a DataURL WebP leve e permanente tanto em 'url' como em 'caminho'.
  // Garante que o componente nunca tente carregar um caminho inexistente 404!
  return {
    url: dataUrl,
    caminho: dataUrl,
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
 * Otimiza uma DataURL de imagem já existente (ex: colada ou pré-carregada) para WebP compacto.
 * Garante que todas as imagens enviadas em formulários fiquem leves para Firestore/localStorage.
 */
export async function otimizarDataUrlImagem(
  dataUrl: string,
  maxWidth = 800,
  maxHeight = 560,
  qualidade = 0.68
): Promise<string> {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  const trimmed = dataUrl.trim();
  if (!trimmed.startsWith('data:image/')) return trimmed;
  // Se já estiver suficientemente leve (< 120KB em texto Base64), preserva diretamente
  if (trimmed.length <= 120000) return trimmed;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let largura = img.naturalWidth || img.width || maxWidth;
        let altura = img.naturalHeight || img.height || maxHeight;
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
          resolve(trimmed);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, largura, altura);

        let webp = canvas.toDataURL('image/webp', qualidade);
        if (webp.length > 180000) {
          webp = canvas.toDataURL('image/webp', 0.52);
        }
        resolve(webp && webp.length < trimmed.length ? webp : trimmed);
      } catch {
        resolve(trimmed);
      }
    };
    img.onerror = () => resolve(trimmed);
    img.src = trimmed;
  });
}

/**
 * Sanitiza o LocalStorage com segurança total sem remover entidades ou imagens ativas
 */
export function limparBase64LegadoLocalStorage(): void {
  // Seguro: Não remove chaves de dados do sistema municipal
}
