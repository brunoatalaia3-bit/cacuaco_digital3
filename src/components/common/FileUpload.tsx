import React, { useState, useRef } from 'react';
import { Upload, FileText, Image as ImageIcon, X, CheckCircle2, AlertCircle, Eye } from 'lucide-react';

/**
 * COMPONENTE REUTILIZÁVEL DE UPLOAD DE FICHEIROS COM VALIDAÇÃO & MOCK STORAGE
 * 
 * FLUXO TÉCNICO COMPLETO:
 * 1. Seleção / Drag & Drop do Ficheiro (PDF ou Imagens PNG, JPG, WEBP)
 * 2. Validação Automática: Tipo MIME e Tamanho Máximo (ex: 10MB)
 * 3. Armazenamento Simulado (Mock URL / Base64)
 * 4. Associação ao Módulo (Pedidos do Munícipe, Notícias, Escolas, Documentos, etc.)
 * 5. Pré-visualização & Download Simulado
 * 
 * NOTA TÉCNICA PARA FUTURA INTEGRAÇÃO PHP & MYSQL:
 * - PHP Endpoint: POST /api/v1/upload.php
 * - Form Field: enctype="multipart/form-data"
 * - PHP Storage: move_uploaded_file() em /uploads/{modulo}/
 * - SQL Database: INSERT INTO anexos (nome_original, caminho_servidor, tipo_mime, tamanho_bytes)
 */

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
  allowedTypes?: string[]; // Ex: ['pdf', 'image/jpeg', 'image/png', 'image/webp']
  multiple?: boolean;
  onFilesSelected: (files: UploadedFileMock[]) => void;
  initialFiles?: UploadedFileMock[];
  moduloOrigem?: string; // Ex: 'atendimento', 'noticias', 'escolas', 'documentos'
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label = 'Anexar Ficheiros ou Documentos Comprovativos',
  sublabel = 'Formatos suportados: PDF, PNG, JPG (Máx: 10MB)',
  maxSizeMB = 10,
  allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'pdf', 'png', 'jpg'],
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
      // 1. Validação de Tamanho
      if (file.size > maxSizeBytes) {
        setErrorMsg(`O ficheiro "${file.name}" excede o limite máximo permitido de ${maxSizeMB}MB.`);
        continue;
      }

      // 2. Validação de Extensão / MIME
      const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
      const isPdf = file.type.includes('pdf') || fileExt === 'pdf';
      const isImg = file.type.includes('image') || ['png', 'jpg', 'jpeg', 'webp'].includes(fileExt);

      if (!isPdf && !isImg) {
        setErrorMsg(`Formato não suportado para "${file.name}". Utilize apenas PDF ou Imagens (PNG/JPG).`);
        continue;
      }

      try {
        // Leitura real do arquivo em Base64 DataURL
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(new Error('Erro ao ler dados do ficheiro'));
          reader.readAsDataURL(file);
        });

        const entryId = 'file-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
        const tamanhoFormatado = formatFileSize(file.size);

        // Salvar cópia no attachmentStorage seguro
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
    <div className="space-y-3">
      {label && (
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
          {label}
        </label>
      )}

      {/* Dropzone Box */}
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
          dragActive
            ? 'border-[#1054A3] bg-blue-50/80 scale-[0.99]'
            : 'border-slate-300 hover:border-[#1054A3] bg-slate-50/60 hover:bg-slate-50'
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

        <div className="flex flex-col items-center justify-center space-y-2">
          <div className="w-10 h-10 rounded-full bg-blue-100 text-[#1054A3] flex items-center justify-center">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-800">
              Clique para selecionar ou arraste os ficheiros até aqui
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {sublabel}
            </p>
          </div>
          <span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">
            Modulo: {moduloOrigem.toUpperCase()} | Validação Client-Side Ativa
          </span>
        </div>
      </div>

      {/* Erros de Validação */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-2.5 flex items-center gap-2 text-rose-800 text-xs animate-in fade-in">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Ficheiros Anexados */}
      {filesList.length > 0 && (
        <div className="space-y-2 pt-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Ficheiros Anexados ({filesList.length}):
          </span>

          <div className="grid grid-cols-1 gap-2">
            {filesList.map(file => {
              const isPdf = file.tipoMime.includes('pdf');
              return (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-2.5 bg-white border border-slate-200 rounded-xl shadow-xs text-xs group hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isPdf ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {isPdf ? <FileText className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate max-w-xs sm:max-w-md">
                        {file.nomeOriginal}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                        <span>{file.tamanhoFormatado}</span>
                        <span>•</span>
                        <span>{file.dataUpload}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Validado
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveFile(file.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer transition-colors"
                      title="Remover ficheiro"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
