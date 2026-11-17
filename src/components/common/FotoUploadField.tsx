import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Upload, 
  X, 
  Check, 
  Link as LinkIcon, 
  RefreshCw, 
  AlertCircle, 
  User
} from 'lucide-react';
import { comprimirArquivoParaDataUrl, otimizarDataUrlImagem } from '../../utils/imageOptimizer';

export interface FotoUploadFieldProps {
  label?: string;
  sublabel?: string;
  fotoUrl: string;
  onChange: (url: string) => void;
  required?: boolean;
  id?: string;
  preset?: 'perfil' | 'fachada' | 'infraestrutura' | 'instituicao' | 'geral';
  variant?: 'card' | 'avatar' | 'compact';
  placeholderPhoto?: string;
  previewShape?: 'circle' | 'square' | 'video' | 'banner';
}

export const FotoUploadField: React.FC<FotoUploadFieldProps> = ({
  label = 'Fotografia Oficial',
  sublabel,
  fotoUrl,
  onChange,
  required = false,
  id = 'campo-foto-upload',
  preset = 'geral',
  variant = 'card',
  placeholderPhoto,
  previewShape
}) => {
  const [modo, setModo] = useState<'upload' | 'url'>('upload');
  const [isProcessando, setIsProcessando] = useState(false);
  const [dragAtivo, setDragAtivo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [inputUrlVal, setInputUrlVal] = useState(fotoUrl || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputUrlVal(fotoUrl || '');
  }, [fotoUrl]);

  // Determinar dimensões e proporções baseado no preset
  const isPerfil = preset === 'perfil' || variant === 'avatar';
  const shape = previewShape || (isPerfil ? 'circle' : variant === 'compact' ? 'square' : 'video');

  const processarFicheiro = async (file: File) => {
    setErro(null);
    if (!file.type.startsWith('image/')) {
      setErro('Apenas ficheiros de imagem (JPG, PNG, WebP) são aceites.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setErro('A imagem excede o tamanho limite permitido de 15 MB.');
      return;
    }

    setIsProcessando(true);
    try {
      const maxW = isPerfil ? 400 : 850;
      const maxH = isPerfil ? 400 : 550;
      const { dataUrl } = await comprimirArquivoParaDataUrl(file, maxW, maxH, isPerfil ? 0.72 : 0.68);
      const compactUrl = dataUrl.length > 150000
        ? await otimizarDataUrlImagem(dataUrl, maxW, maxH, 0.55)
        : dataUrl;
      onChange(compactUrl);
      setInputUrlVal(compactUrl);
    } catch (err: any) {
      setErro(err?.message || 'Erro ao processar e comprimir imagem.');
    } finally {
      setIsProcessando(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragAtivo(true);
  };

  const handleDragLeave = () => {
    setDragAtivo(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragAtivo(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processarFicheiro(e.dataTransfer.files[0]);
    }
  };

  const handleUrlSubmit = async () => {
    const val = inputUrlVal.trim();
    if (!val) return;
    const isValidUrl =
      val.startsWith('http://') ||
      val.startsWith('https://') ||
      val.startsWith('/') ||
      val.startsWith('data:image/');
    if (!isValidUrl) {
      setErro('Informe uma URL válida (https://..., caminho /... ou carregue o ficheiro).');
      return;
    }
    setErro(null);
    if (val.startsWith('data:image/') && val.length > 140000) {
      setIsProcessando(true);
      try {
        const optimized = await otimizarDataUrlImagem(val, isPerfil ? 400 : 850, isPerfil ? 400 : 550, 0.65);
        onChange(optimized);
        setInputUrlVal(optimized);
      } finally {
        setIsProcessando(false);
      }
      return;
    }
    onChange(val);
  };

  const displayImage = fotoUrl || '';

  return (
    <div className="space-y-2 text-left" id={id}>
      {/* Header com Label e Alternador de Modo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
        <div>
          <label className="block text-[11px] font-bold text-slate-900 uppercase tracking-wide">
            <span>{label}</span>
            {required && <span className="text-rose-600 ml-0.5">*</span>}
          </label>
          {sublabel && (
            <p className="text-[10px] text-slate-500 font-medium mt-0.5">{sublabel}</p>
          )}
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] self-start sm:self-auto border border-slate-200">
          <button
            type="button"
            onClick={() => setModo('upload')}
            className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
              modo === 'upload' ? 'bg-white text-[#1054A3] shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-3 h-3 inline mr-1" />
            Upload Ficheiro
          </button>
          <button
            type="button"
            onClick={() => setModo('url')}
            className={`px-2 py-0.5 rounded-md font-bold transition-all cursor-pointer ${
              modo === 'url' ? 'bg-white text-[#1054A3] shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <LinkIcon className="w-3 h-3 inline mr-1" />
            Link URL
          </button>
        </div>
      </div>

      {erro && (
        <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-1.5 animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Input de Arquivo Oculto */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            processarFicheiro(e.target.files[0]);
          }
        }}
      />

      {/* SEÇÃO PRINCIPAL DE PRÉ-VISUALIZAÇÃO / UPLOAD */}
      {fotoUrl ? (
        /* Estado com Imagem Preenchida */
        <div className="relative rounded-xl border border-blue-200 bg-blue-50/40 p-3 flex flex-col sm:flex-row items-center gap-3.5 animate-in fade-in">
          {/* Avatar ou Card de Imagem */}
          <div className={`overflow-hidden bg-slate-100 border border-slate-300 shrink-0 relative group shadow-xs ${
            shape === 'circle' 
              ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-full' 
              : shape === 'square'
              ? 'w-20 h-20 rounded-xl'
              : 'w-full sm:w-36 h-24 rounded-lg'
          }`}>
            <img
              src={displayImage}
              alt={label}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
            <span className="absolute bottom-0.5 right-0.5 bg-black/75 text-white text-[8px] font-bold px-1 py-0.2 rounded">
              WebP
            </span>
          </div>

          <div className="flex-1 space-y-1 w-full min-w-0">
            <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-xs">
              <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">Fotografia carregada com sucesso</span>
            </div>
            <p className="text-[10px] text-slate-500 font-mono truncate">
              {fotoUrl.startsWith('data:') ? 'Imagem otimizada em WebP persistente' : fotoUrl}
            </p>
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-bold text-[#1054A3] hover:underline inline-flex items-center gap-1 cursor-pointer bg-white px-2 py-0.5 rounded border border-blue-200"
              >
                <RefreshCw className="w-3 h-3" /> Substituir Imagem
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setInputUrlVal('');
                  setErro(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                className="text-[11px] font-bold text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer bg-white px-2 py-0.5 rounded border border-red-200"
              >
                <X className="w-3 h-3" /> Remover
              </button>
            </div>
          </div>
        </div>
      ) : modo === 'upload' ? (
        /* Modo Upload de Ficheiro Local (Drag & Drop ou Clique) */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
            dragAtivo
              ? 'border-[#1054A3] bg-blue-50/60 ring-2 ring-blue-400/20'
              : 'border-slate-300 hover:border-[#1054A3] bg-slate-50 hover:bg-white'
          }`}
        >
          {isProcessando ? (
            <div className="flex flex-col items-center justify-center space-y-2 py-2">
              <RefreshCw className="w-6 h-6 text-[#1054A3] animate-spin" />
              <p className="text-xs font-bold text-[#1054A3]">Otimizando imagem para formato WebP leve...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center space-y-1.5">
              <div className="w-9 h-9 rounded-full bg-blue-100 text-[#1054A3] flex items-center justify-center shadow-xs">
                {isPerfil ? <User className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  <span className="text-[#1054A3] underline">Clique para selecionar</span> ou arraste a imagem
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Formatos suportados: JPG, PNG, WebP (Compressão automática inteligente)
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Modo Link URL Direto */
        <div className="space-y-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <div className="flex gap-1.5">
            <input
              type="text"
              placeholder={isPerfil ? 'Ex: https://... ou /uploads/director.webp' : 'Ex: https://... ou /uploads/fachada.webp'}
              value={inputUrlVal}
              onChange={(e) => setInputUrlVal(e.target.value)}
              className="flex-1 bg-white border border-slate-300 focus:border-[#1054A3] text-xs font-medium p-2 rounded-lg focus:outline-none transition-colors text-slate-800"
            />
            <button
              type="button"
              onClick={handleUrlSubmit}
              disabled={!inputUrlVal.trim()}
              className="px-3 py-1.5 bg-[#1054A3] hover:bg-[#0A3261] disabled:opacity-40 text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
            >
              Aplicar
            </button>
          </div>
          <p className="text-[10px] text-slate-500">
            Cole uma URL pública ou caminho relativo de imagem.
          </p>
        </div>
      )}
    </div>
  );
};
