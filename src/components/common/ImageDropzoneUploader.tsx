import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  CheckCircle2, 
  AlertCircle, 
  RefreshCw, 
  Trash2, 
  Zap,
  Sparkles,
  Info
} from 'lucide-react';
import { 
  uploadImagemOtimizada, 
  formatBytes, 
  ImagePresetType, 
  IMAGE_PRESETS, 
  OptimizedImageResult 
} from '../../utils/imageOptimizer';

interface ImageDropzoneUploaderProps {
  label?: string;
  preset?: ImagePresetType;
  value?: string;
  onChange: (caminhoRelativo: string, previewUrl: string, stats?: OptimizedImageResult) => void;
  onRemove?: () => void;
  aspectRatio?: 'video' | 'banner' | 'square' | 'auto';
  helpText?: string;
  className?: string;
  required?: boolean;
}

export const ImageDropzoneUploader: React.FC<ImageDropzoneUploaderProps> = ({
  label = 'Fotografia / Imagem Oficial',
  preset = 'geral',
  value = '',
  onChange,
  onRemove,
  aspectRatio = 'video',
  helpText,
  className = '',
  required = false
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stats, setStats] = useState<OptimizedImageResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const presetConfig = IMAGE_PRESETS[preset] || IMAGE_PRESETS.geral;

  // Sincroniza estado de preview caso o valor externo seja limpo ou alterado
  useEffect(() => {
    if (!value) {
      setStats(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [value]);

  const currentPreview = value || stats?.url || '';

  const handleFileProcess = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Por favor selecione um ficheiro de imagem válido (JPG, PNG, GIF ou WebP).');
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);

    try {
      // Executa otimização automática completa (WebP + Redimensionamento proporcional + Compressão bicúbica)
      const resultado = await uploadImagemOtimizada(file, preset);
      setStats(resultado);
      onChange(resultado.caminho, resultado.url, resultado);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao otimizar a imagem. Tente novamente.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStats(null);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (onRemove) {
      onRemove();
    } else {
      onChange('', '');
    }
  };

  const getAspectClass = () => {
    switch (aspectRatio) {
      case 'banner':
        return 'aspect-[21/9] min-h-[160px]';
      case 'square':
        return 'aspect-square min-h-[160px] max-w-[240px] mx-auto';
      case 'video':
        return 'aspect-video min-h-[180px]';
      default:
        return 'min-h-[160px]';
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Label e Indicador do Preset */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <ImageIcon className="w-3.5 h-3.5 text-[#1054A3]" />
          <span>{label}</span>
          {required && <span className="text-red-500 font-bold">*</span>}
        </label>
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
          <Zap className="w-3 h-3 text-emerald-600 fill-emerald-600" />
          <span>Auto WebP ({presetConfig.maxWidth}×{presetConfig.maxHeight})</span>
        </span>
      </div>

      {/* Container Principal de Upload / Preview */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => !isProcessing && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl overflow-hidden cursor-pointer transition-all duration-200 group ${
          dragActive 
            ? 'border-[#1054A3] bg-blue-50/50 ring-4 ring-blue-500/10' 
            : currentPreview 
              ? 'border-slate-300 hover:border-[#1054A3] bg-slate-900' 
              : 'border-slate-300 hover:border-[#1054A3] bg-slate-50/70 hover:bg-slate-50'
        } ${getAspectClass()}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleInputChange}
          className="hidden"
        />

        {/* Estado: A processar / comprimir */}
        {isProcessing && (
          <div className="absolute inset-0 z-30 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-4 text-white">
            <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
            <div className="text-center space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Otimização Inteligente Ativa</span>
              </p>
              <p className="text-xs text-slate-200 font-medium">
                A redimensionar, comprimir e converter para WebP...
              </p>
            </div>
          </div>
        )}

        {/* Estado: Imagem Carregada (Preview) */}
        {currentPreview && !isProcessing ? (
          <div className="relative w-full h-full flex items-center justify-center bg-slate-950">
            <img
              src={currentPreview}
              alt="Pré-visualização otimizada"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
              onError={(e) => {
                e.currentTarget.src = '/IMG-20260703-WA0032.jpg';
              }}
            />

            {/* Gradiente de proteção para botões */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-3">
              <div className="flex items-center justify-between">
                <span className="bg-emerald-600/90 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-md shadow-sm backdrop-blur-xs flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>WebP Otimizado</span>
                </span>
                <button
                  type="button"
                  onClick={handleClear}
                  title="Remover imagem"
                  className="p-1.5 bg-red-600 hover:bg-red-700 text-white rounded-md shadow-md transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="text-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/90 hover:bg-white text-slate-900 font-bold text-xs rounded-lg shadow-lg backdrop-blur-xs">
                  <RefreshCw className="w-3.5 h-3.5 text-[#1054A3]" />
                  <span>Clique para substituir foto</span>
                </span>
              </div>
            </div>

            {/* Badge permanente com o formato no canto inferior */}
            <div className="absolute bottom-2 left-2 z-10 pointer-events-none">
              <span className="px-2 py-0.5 bg-black/70 text-white text-[9px] font-mono font-bold rounded backdrop-blur-xs">
                {stats ? `${stats.largura}×${stats.altura} • ${stats.formato.toUpperCase()}` : 'WEBP'}
              </span>
            </div>
          </div>
        ) : !isProcessing ? (
          /* Estado Vazio: Convite para Selecionar */
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-blue-100/80 text-[#1054A3] flex items-center justify-center group-hover:scale-110 group-hover:bg-[#1054A3] group-hover:text-white transition-all shadow-xs">
              <Upload className="w-6 h-6" />
            </div>
            
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-800">
                <span className="text-[#1054A3] underline">Clique para selecionar</span> ou arraste a fotografia
              </p>
              <p className="text-[11px] text-[#5C677D]">
                Suporta qualquer resolução (JPG, PNG, WebP)
              </p>
            </div>

            <div className="pt-1 flex items-center gap-2 text-[10px] text-slate-500 font-medium bg-white/80 px-2.5 py-1 rounded-md border border-slate-200">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>O sistema redimensiona e converte para WebP automaticamente</span>
            </div>
          </div>
        ) : null}
      </div>

      {/* Relatório de Otimização Automática (quando imagem foi comprimida) */}
      {stats && (
        <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-lg p-2.5 flex items-center justify-between text-xs animate-in fade-in-50 duration-200">
          <div className="flex items-center gap-2 text-emerald-900 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold text-[11px] text-emerald-950">
                Otimização concluída com sucesso ({stats.reducaoPercentual}% de compressão)
              </p>
              <p className="text-[10px] text-emerald-800 font-mono">
                {formatBytes(stats.tamanhoOriginal)} ➔ {formatBytes(stats.tamanhoOtimizado)} ({stats.largura}×{stats.altura}px)
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded font-bold shrink-0">
            {stats.caminho.split('/').pop()}
          </span>
        </div>
      )}

      {/* Mensagem de Erro se houver */}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-2.5 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Texto de Apoio / Contexto */}
      {helpText && !errorMsg && !stats && (
        <p className="text-[11px] text-[#5C677D] font-medium flex items-center gap-1">
          <Info className="w-3 h-3 text-slate-400 shrink-0" />
          <span>{helpText}</span>
        </p>
      )}
    </div>
  );
};
