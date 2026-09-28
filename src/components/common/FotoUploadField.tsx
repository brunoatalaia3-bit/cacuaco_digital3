import React, { useState, useRef } from 'react';
import { Camera, Upload, X, Check, Image as ImageIcon, Link as LinkIcon, RefreshCw, AlertCircle } from 'lucide-react';
import { API_BASE_URL } from '../../services/apiConfig';

interface FotoUploadFieldProps {
  label?: string;
  sublabel?: string;
  fotoUrl: string;
  onChange: (url: string) => void;
  required?: boolean;
  id?: string;
}

/**
 * Utilitário para comprimir e converter imagem no cliente para WebP
 */
const otimizarImagemWebP = (file: File, maxLargura = 1280, maxAltura = 800, qualidade = 0.84): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let largura = img.width;
        let altura = img.height;

        if (largura > maxLargura || altura > maxAltura) {
          const ratio = Math.min(maxLargura / largura, maxAltura / altura);
          largura = Math.round(largura * ratio);
          altura = Math.round(altura * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = largura;
        canvas.height = altura;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        // Desenhar com interpolação suave
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, largura, altura);

        // Tentar exportar em WebP
        let webpDataUrl = canvas.toDataURL('image/webp', qualidade);
        if (!webpDataUrl.startsWith('data:image/webp')) {
          // Fallback para JPEG caso navegador antigo não suporte export WebP
          webpDataUrl = canvas.toDataURL('image/jpeg', qualidade);
        }
        resolve(webpDataUrl);
      };
      img.onerror = () => reject(new Error('Erro ao processar ficheiro de imagem.'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Erro ao ler o ficheiro.'));
    reader.readAsDataURL(file);
  });
};

export const FotoUploadField: React.FC<FotoUploadFieldProps> = ({
  label = 'Fotografia da Fachada / Instalações',
  sublabel = 'Fotografia real do edifício ou estabelecimento para verificação cadastral',
  fotoUrl,
  onChange,
  required = false,
  id = 'campo-foto-upload'
}) => {
  const [modo, setModo] = useState<'upload' | 'url'>('upload');
  const [isProcessando, setIsProcessando] = useState(false);
  const [dragAtivo, setDragAtivo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processarFicheiro = async (file: File) => {
    setErro(null);
    if (!file.type.startsWith('image/')) {
      setErro('Apenas ficheiros de imagem (JPG, PNG, WebP) são aceites.');
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      setErro('A imagem excede o tamanho limite permitido de 12 MB.');
      return;
    }

    setIsProcessando(true);
    try {
      // 1. Otimizar e comprimir imediatamente para WebP no cliente
      const webpDataUrl = await otimizarImagemWebP(file);
      onChange(webpDataUrl);

      // 2. Opcional: Tentar persistir no backend PHP caso esteja acessível
      try {
        const formData = new FormData();
        formData.append('imagem', file);
        formData.append('preset', 'instituicoes');
        const uploadUrl = API_BASE_URL.endsWith('/api') ? `${API_BASE_URL}/upload.php` : '/api/upload.php';
        const res = await fetch(uploadUrl, {
          method: 'POST',
          body: formData
        });
        if (res.ok) {
          const json = await res.json();
          if (json.sucesso && json.caminho) {
            const caminhoFinal = json.caminho.startsWith('/') ? json.caminho : `/${json.caminho}`;
            onChange(caminhoFinal);
          }
        }
      } catch (errBackend) {
        // Se a API PHP não estiver rodando ou em modo preview SPA, mantemos o WebP DataURL otimizado
        console.log('Upload de foto mantido em memória local otimizada (WebP).');
      }
    } catch (err: any) {
      setErro(err.message || 'Erro ao processar imagem.');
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

  return (
    <div className="space-y-2 text-left" id={id}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <div>
          <label className="block text-[11px] font-bold text-[#1054A3] uppercase tracking-wide">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
          {sublabel && (
            <p className="text-[10px] text-slate-500 font-medium">{sublabel}</p>
          )}
        </div>
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setModo('upload')}
            className={`px-2 py-1 rounded-md font-bold transition-all ${
              modo === 'upload' ? 'bg-white text-[#1054A3] shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-3 h-3 inline mr-1" />
            Ficheiro / Foto
          </button>
          <button
            type="button"
            onClick={() => setModo('url')}
            className={`px-2 py-1 rounded-md font-bold transition-all ${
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

      {/* Se já tiver foto definida: Mostra Preview com Ações */}
      {fotoUrl ? (
        <div className="relative rounded-xl border border-blue-200 bg-blue-50/40 p-3 flex flex-col sm:flex-row items-center gap-4 animate-in fade-in">
          <div className="w-full sm:w-36 h-28 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 shrink-0 relative group shadow-xs">
            <img
              src={fotoUrl}
              alt="Fachada da Instituição"
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <span className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
              WebP / JPG
            </span>
          </div>

          <div className="flex-1 space-y-1.5 w-full">
            <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-xs">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>Fotografia da fachada carregada com sucesso</span>
            </div>
            <p className="text-[11px] text-slate-600 line-clamp-2 break-all">
              {fotoUrl.startsWith('data:') ? 'Imagem otimizada em WebP incorporada no requerimento.' : fotoUrl}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-bold text-[#1054A3] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" /> Substituir foto
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => onChange('')}
                className="text-[11px] font-bold text-red-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3 h-3" /> Remover foto
              </button>
            </div>
          </div>
        </div>
      ) : modo === 'upload' ? (
        /* Modo Upload por Drag-and-Drop ou Clique */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
            dragAtivo
              ? 'border-[#1054A3] bg-blue-50/60'
              : 'border-slate-300 hover:border-[#1054A3] bg-slate-50 hover:bg-white'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                processarFicheiro(e.target.files[0]);
              }
            }}
          />

          {isProcessando ? (
            <div className="flex flex-col items-center justify-center space-y-2 py-2">
              <RefreshCw className="w-6 h-6 text-[#1054A3] animate-spin" />
              <p className="text-xs font-bold text-[#1054A3]">Otimizando imagem para formato WebP...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-[#1054A3] flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Clique para selecionar ou arraste a fotografia da fachada
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Formatos aceites: JPG, PNG, WEBP (Conversão automática para WebP leve)
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Modo Inserir Link URL Direto */
        <div className="space-y-1">
          <input
            type="url"
            placeholder="https://exemplo.com/fotos/fachada-instituicao.webp"
            value={fotoUrl}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-[#1054A3] focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
          />
          <p className="text-[10px] text-slate-500">Insira a URL pública da imagem da fachada.</p>
        </div>
      )}
    </div>
  );
};
