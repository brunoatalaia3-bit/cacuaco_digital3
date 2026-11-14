import React, { useState, useRef } from 'react';
import { CloudUpload, FileText, Image as ImageIcon, X, CheckCircle2, AlertCircle } from 'lucide-react';

export interface UploadedFileMock {
  id: string;
  nomeOriginal: string;
  tamanhoFormatado: string;
  tamanhoBytes: number;
  tipoMime: string;
  urlPreview: string;
  dataUpload: string;
}

interface FileUploadProps {
  label?: string;
  sublabel?: string;
  maxSizeMB?: number;
  allowedTypes?: string[];
  multiple?: boolean;
  onFilesSelected: (files: UploadedFileMock[]) => void;
  initialFiles?: UploadedFileMock[];
  moduloOrigem?: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label = 'Anexar Documentos ou Fotografias (Opcional)',
  sublabel = 'PDF, PNG ou JPG até 10MB',
  maxSizeMB = 10,
  multiple = false,
  onFilesSelected,
  initialFiles = [],
  moduloOrigem = 'atendimento'
}) => {
  const [filesList, setFilesList] = useState<UploadedFileMock[]>(initialFiles);
  const [dragActive, setDragActive] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const processFiles = async (rawFiles: FileList | File[]) => {
    setErrorMsg(null);
    const newFiles: UploadedFileMock[] = [];
    const maxSizeBytes = maxSizeMB * 1024 * 1024;
    const filesArr = Array.from(rawFiles);

    for (const file of filesArr) {
      if (file.size > maxSizeBytes) {
        setErrorMsg(`O ficheiro "${file.name}" excede o limite máximo permitido de ${maxSizeMB}MB.`);
        continue;
      }

      const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
      const isPdf = file.type.includes('pdf') || fileExt === 'pdf';
      const isImg = file.type.includes('image') || ['png', 'jpg', 'jpeg', 'webp'].includes(fileExt);

      if (!isPdf && !isImg) {
        setErrorMsg(`Formato não suportado para "${file.name}". Utilize apenas PDF ou Imagens (PNG/JPG).`);
        continue;
      }

      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Erro ao ler dados do ficheiro'));
          reader.readAsDataURL(file);
        });

        const entryId = 'file-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
        const tamanhoFormatado = formatFileSize(file.size);

        try {
          const { salvarAnexoNoStorage } = await import('../../utils/attachmentStorage');
          await salvarAnexoNoStorage({
            id: entryId,
            nome: file.name,
            tamanho: tamanhoFormatado,
            tamanhoBytes: file.size,
            tipoMime: isPdf ? 'application/pdf' : file.type || 'image/jpeg',
            dataUrl,
            dataUpload: new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
            origem: moduloOrigem
          });
        } catch (e) {
          console.warn('Aviso ao armazenar anexo secundário:', e);
        }

        const mockEntry: UploadedFileMock = {
          id: entryId,
          nomeOriginal: file.name,
          tamanhoFormatado,
          tamanhoBytes: file.size,
          tipoMime: isPdf ? 'application/pdf' : file.type || 'image/jpeg',
          urlPreview: dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
        };

        newFiles.push(mockEntry);
      } catch (err) {
        console.error('Erro ao ler ficheiro:', err);
        setErrorMsg(`Falha ao ler o ficheiro "${file.name}". Tente novamente.`);
      }
    }

    if (newFiles.length > 0) {
      setFilesList(prev => {
        const updated = multiple ? [...prev, ...newFiles] : newFiles;
        onFilesSelected(updated);
        return updated;
      });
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
      processFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFiles(e.target.files);
    }
  };

  const handleRemoveFile = (id: string) => {
    const updated = filesList.filter(f => f.id !== id);
    setFilesList(updated);
    onFilesSelected(updated);
  };

  return (
    <div className="space-y-2.5">
      {label && (
        <label className="block text-xs font-semibold text-[#0f172a]">
          {label}
        </label>
      )}

      {/* Área de Upload Compacta (máx. 100px) */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`h-[88px] max-h-[100px] px-4 py-2.5 rounded-lg border border-dashed cursor-pointer transition-colors flex items-center justify-center gap-3 ${
          dragActive
            ? 'border-[#1e3a8a] bg-blue-50/60'
            : 'border-[#e2e8f0] bg-[#f8fafc] hover:border-[#1e3a8a]/50 hover:bg-slate-100/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept=".pdf,image/png,image/jpeg,image/webp"
          onChange={handleChange}
          className="hidden"
        />

        <CloudUpload className="w-5 h-5 text-[#1e3a8a] shrink-0" />
        <div className="text-left min-w-0">
          <p className="text-xs font-medium text-[#0f172a] leading-snug truncate">
            Clique para selecionar ou arraste os ficheiros
          </p>
          <p className="text-[11px] text-[#64748b] leading-snug truncate">
            {sublabel}
          </p>
        </div>
      </div>

      {/* Erros de Validação */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 flex items-center gap-2 text-rose-800 text-xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Ficheiros Anexados */}
      {filesList.length > 0 && (
        <div className="space-y-1.5">
          {filesList.map(file => {
            const isPdf = file.tipoMime.includes('pdf');
            return (
              <div
                key={file.id}
                className="flex items-center justify-between px-3 py-2 bg-[#f8fafc] border border-[#e2e8f0] rounded-lg text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isPdf ? (
                    <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[#1e3a8a] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-[#0f172a] truncate max-w-xs sm:max-w-md">
                      {file.nomeOriginal}
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      {file.tamanhoFormatado}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Anexado
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(file.id)}
                    className="p-1 text-[#64748b] hover:text-rose-600 rounded cursor-pointer transition-colors"
                    title="Remover ficheiro"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
