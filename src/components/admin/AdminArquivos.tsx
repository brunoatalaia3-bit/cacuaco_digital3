import React, { useState, useRef, useEffect } from 'react';
import { 
  Folder, FileText, Image as ImageIcon, FileCode, Download, Trash2, 
  Search, Filter, Upload, Eye, Link2, Check, Copy, Sparkles, X, Plus
} from 'lucide-react';
import { uploadImagemOtimizada } from '../../utils/imageOptimizer';

/**
 * MÓDULO GESTOR DE ARQUIVOS E DOCUMENTOS MUNICIPAIS
 * Permite carregar documentos e imagens do armazenamento local e obter links para uso no portal.
 */

export interface ArquivoMock {
  id: number;
  nome: string;
  categoria: 'Fotografias' | 'Documentos' | 'PDFs' | 'Outros';
  tamanho: string;
  data: string;
  autor: string;
  formato: string;
  url?: string;
  isLocalUpload?: boolean;
}

const STORAGE_KEY = 'cacuaco_stored_arquivos_v1';

const DEFAULT_FILES: ArquivoMock[] = [
  { id: 1, nome: 'Relatorio_Anual_Inspecao_ITTTIC_2026.pdf', categoria: 'PDFs', tamanho: '3.4 MB', data: '21/07/2026', autor: 'Custódio Martins', formato: 'PDF', url: '#' },
  { id: 2, nome: 'Plano_Diretor_Saneamento_Cacuaco.pdf', categoria: 'PDFs', tamanho: '8.1 MB', data: '19/07/2026', autor: 'Direção de Obras', formato: 'PDF', url: '#' },
  { id: 3, nome: 'Foto_Inauguracao_Laboratorio_Fibras.jpg', categoria: 'Fotografias', tamanho: '2.8 MB', data: '18/07/2026', autor: 'Imprensa', formato: 'JPG', url: '/src/assets/images/hospital_geral_cacuaco_1783077288761.jpg' },
  { id: 4, nome: 'Formulario_Solicitacao_Alvara_Comercial.docx', categoria: 'Documentos', tamanho: '450 KB', data: '15/07/2026', autor: 'Balcão Único', formato: 'DOCX', url: '#' },
  { id: 5, nome: 'Mapa_Geografico_Bairros_Cacuaco.png', categoria: 'Fotografias', tamanho: '5.2 MB', data: '10/07/2026', autor: 'Urbanismo', formato: 'PNG', url: '/src/assets/images/escola_moderna_1783077275597.jpg' },
  { id: 6, nome: 'Tabela_Taxas_Licenciamento_2026.xlsx', categoria: 'Outros', tamanho: '1.1 MB', data: '05/07/2026', autor: 'Finanças', formato: 'XLSX', url: '#' }
];

interface AdminArquivosProps {
  onShowFeedback: (msg: string) => void;
  currentUser?: {
    nome?: string;
    cargo?: string;
    areaSetorial?: string;
  };
}

export const AdminArquivos: React.FC<AdminArquivosProps> = ({ onShowFeedback, currentUser }) => {
  const [arquivos, setArquivos] = useState<ArquivoMock[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Erro ao ler arquivos locais:', e);
    }
    return DEFAULT_FILES;
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [categoriaAtiva, setCategoriaAtiva] = useState<'Todas' | 'Fotografias' | 'Documentos' | 'PDFs' | 'Outros'>('Todas');
  const [previewFile, setPreviewFile] = useState<ArquivoMock | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Salvar no localStorage sempre que houver modificações
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(arquivos));
    } catch (e) {
      console.error('Erro ao persistir arquivos:', e);
    }
  }, [arquivos]);

  // Carregar ficheiro real do computador/disco local
  const handleRealFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    let cat: 'Fotografias' | 'Documentos' | 'PDFs' | 'Outros' = 'Outros';
    const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';

    if (file.type.startsWith('image/')) {
      cat = 'Fotografias';
    } else if (file.type.includes('pdf') || ext === 'PDF') {
      cat = 'PDFs';
    } else if (file.type.includes('word') || file.type.includes('document') || ext === 'DOC' || ext === 'DOCX') {
      cat = 'Documentos';
    }

    const sizeFormatted = file.size > 1024 * 1024 
      ? (file.size / (1024 * 1024)).toFixed(1) + ' MB' 
      : (file.size / 1024).toFixed(0) + ' KB';

    // Otimização: Se for imagem, comprime em WebP e envia para uploads/
    if (file.type.startsWith('image/')) {
      uploadImagemOtimizada(file, 'geral', 1400, 1000).then((res) => {
        const novo: ArquivoMock = {
          id: Date.now(),
          nome: file.name,
          categoria: cat,
          tamanho: (res.tamanhoOtimizado / 1024).toFixed(0) + ' KB (WebP)',
          data: new Date().toLocaleDateString('pt-PT'),
          autor: currentUser?.nome || 'Utilizador do Sistema',
          formato: 'WEBP',
          url: res.url,
          isLocalUpload: true
        };
        setArquivos([novo, ...arquivos]);
        onShowFeedback(`Fotografia "${file.name}" otimizada em WebP (${res.reducaoPercentual}% menor)!`);
      }).catch((err) => {
        console.error(err);
        onShowFeedback('Erro ao processar ficheiro de imagem.');
      });
    } else {
      // Documentos / PDFs: leitura persistente via DataURL e attachmentStorage
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result as string;
        try {
          const { salvarAnexoNoStorage } = await import('../../utils/attachmentStorage');
          await salvarAnexoNoStorage({
            id: `arquivo-${Date.now()}`,
            nome: file.name,
            tamanho: sizeFormatted,
            tamanhoBytes: file.size,
            tipoMime: file.type || 'application/pdf',
            dataUrl,
            dataUpload: new Date().toLocaleDateString('pt-PT'),
            origem: 'gestor_arquivos'
          });
        } catch {}

        const novo: ArquivoMock = {
          id: Date.now(),
          nome: file.name,
          categoria: cat,
          tamanho: sizeFormatted,
          data: new Date().toLocaleDateString('pt-PT'),
          autor: currentUser?.nome || 'Utilizador do Sistema',
          formato: ext,
          url: dataUrl,
          isLocalUpload: true
        };
        setArquivos(prev => [novo, ...prev]);
        onShowFeedback(`Ficheiro "${file.name}" registado com sucesso!`);
      };
      reader.readAsDataURL(file);
    }

    // Limpar input
    e.target.value = '';
  };

  const handleEliminar = (id: number, nome: string) => {
    if (confirm(`Tem certeza que deseja apagar o ficheiro "${nome}"?`)) {
      setArquivos(arquivos.filter(a => a.id !== id));
      onShowFeedback('Ficheiro removido do gestor.');
    }
  };

  const handleCopyLink = (file: ArquivoMock) => {
    if (file.url && file.url !== '#') {
      navigator.clipboard.writeText(file.url);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId(null), 2000);
      onShowFeedback('Link do ficheiro copiado para a área de transferência!');
    } else {
      onShowFeedback(`Link gerado: /arquivos/cacuaco/${file.nome}`);
    }
  };

  const filteredArquivos = arquivos.filter(a => {
    const matchSearch = a.nome.toLowerCase().includes(searchTerm.toLowerCase()) || a.autor.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat = categoriaAtiva === 'Todas' || a.categoria === categoriaAtiva;
    return matchSearch && matchCat;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 border border-slate-200 rounded-xl shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Folder className="w-5 h-5 text-[#1054A3]" />
            <h3 className="text-sm font-extrabold text-[#1054A3] uppercase tracking-wide">
              Gestor Integrado de Arquivos & Documentos
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Repositório central de imagens, relatórios, editais em PDF e formulários da Administração Municipal.
          </p>
        </div>

        <div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleRealFileUpload} 
            className="hidden" 
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-[#1054A3] hover:bg-blue-700 text-white font-bold rounded-lg text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm shrink-0 transition-all"
          >
            <Upload className="w-4 h-4 text-amber-400" />
            <span>Carregar do Dispositivo Local</span>
          </button>
        </div>
      </div>

      {/* Tabs por Categoria */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {(['Todas', 'Fotografias', 'Documentos', 'PDFs', 'Outros'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategoriaAtiva(cat)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              categoriaAtiva === cat
                ? 'bg-[#1054A3] text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Pesquisa */}
      <div className="bg-white p-4 border border-slate-200 rounded-xl shadow-xs">
        <div className="relative">
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por nome do ficheiro ou autor..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>
      </div>

      {/* Lista de Ficheiros */}
      {/* Versão Cartões em Celular */}
      <div className="block md:hidden space-y-2.5">
        {filteredArquivos.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-white rounded-xl border border-slate-200">
            Nenhum ficheiro encontrado.
          </div>
        ) : (
          filteredArquivos.map((file) => (
            <div key={file.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {file.categoria === 'PDFs' && <FileText className="w-4 h-4 text-rose-500 shrink-0" />}
                  {file.categoria === 'Fotografias' && <ImageIcon className="w-4 h-4 text-blue-500 shrink-0" />}
                  {file.categoria === 'Documentos' && <FileText className="w-4 h-4 text-amber-500 shrink-0" />}
                  {file.categoria === 'Outros' && <FileCode className="w-4 h-4 text-emerald-500 shrink-0" />}
                  <span className="font-bold text-slate-900 text-xs truncate">{file.nome}</span>
                </div>
                <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 font-bold rounded text-[9px] shrink-0">
                  {file.categoria}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                <span>{file.tamanho} • {file.data}</span>
                <span className="text-slate-600 font-sans">{file.autor}</span>
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                {file.url && file.url !== '#' && file.categoria === 'Fotografias' && (
                  <button 
                    type="button"
                    onClick={() => setPreviewFile(file)}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer"
                    title="Pré-visualizar"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                )}

                <button 
                  type="button"
                  onClick={() => handleCopyLink(file)}
                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                >
                  {copiedId === file.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === file.id ? 'Copiado' : 'Link'}</span>
                </button>

                <button 
                  type="button"
                  onClick={() => {
                    if (file.url && file.url.startsWith('data:')) {
                      const a = document.createElement('a');
                      a.href = file.url;
                      a.download = file.nome;
                      a.click();
                    } else {
                      onShowFeedback(`A descarregar ${file.nome}`);
                    }
                  }}
                  className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg cursor-pointer"
                  title="Transferir Ficheiro"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>

                <button 
                  type="button"
                  onClick={() => handleEliminar(file.id, file.nome)}
                  className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg cursor-pointer"
                  title="Eliminar Ficheiro"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Versão Tabela em Desktop */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-x-auto shadow-xs w-full max-w-full">
        <table className="w-full text-left border-collapse text-xs min-w-[650px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-3">Nome do Ficheiro</th>
              <th className="p-3">Categoria</th>
              <th className="p-3">Tamanho</th>
              <th className="p-3">Enviado por</th>
              <th className="p-3">Data</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {filteredArquivos.map((file) => (
              <tr key={file.id} className="hover:bg-slate-50 transition-colors">
                <td className="p-3 font-bold text-slate-900 flex items-center gap-2">
                  {file.categoria === 'PDFs' && <FileText className="w-4 h-4 text-rose-500 shrink-0" />}
                  {file.categoria === 'Fotografias' && <ImageIcon className="w-4 h-4 text-blue-500 shrink-0" />}
                  {file.categoria === 'Documentos' && <FileText className="w-4 h-4 text-amber-500 shrink-0" />}
                  {file.categoria === 'Outros' && <FileCode className="w-4 h-4 text-emerald-500 shrink-0" />}
                  <span className="truncate max-w-xs">{file.nome}</span>
                  {file.isLocalUpload && (
                    <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-bold">
                      Local
                    </span>
                  )}
                </td>
                <td className="p-3">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 font-bold rounded text-[10px]">
                    {file.categoria}
                  </span>
                </td>
                <td className="p-3 text-slate-500 font-mono text-[11px]">{file.tamanho}</td>
                <td className="p-3 text-slate-600">{file.autor}</td>
                <td className="p-3 text-slate-500 text-[11px]">{file.data}</td>
                <td className="p-3 text-right space-x-1 whitespace-nowrap">
                  {file.url && file.url !== '#' && file.categoria === 'Fotografias' && (
                    <button 
                      type="button"
                      onClick={() => setPreviewFile(file)}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded transition-colors cursor-pointer"
                      title="Pré-visualizar"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button 
                    type="button"
                    onClick={() => handleCopyLink(file)}
                    className="p-1.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] rounded transition-colors cursor-pointer"
                    title="Copiar Link / URL"
                  >
                    {copiedId === file.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>

                  <button 
                    type="button"
                    onClick={() => {
                      if (file.url && file.url.startsWith('data:')) {
                        const a = document.createElement('a');
                        a.href = file.url;
                        a.download = file.nome;
                        a.click();
                      } else {
                        onShowFeedback(`A descarregar ${file.nome}`);
                      }
                    }}
                    className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded transition-colors cursor-pointer"
                    title="Transferir Ficheiro"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>

                  <button 
                    type="button"
                    onClick={() => handleEliminar(file.id, file.nome)}
                    className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded transition-colors cursor-pointer"
                    title="Eliminar Ficheiro"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal de Pré-visualização de Imagem */}
      {previewFile && previewFile.url && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-4 max-w-2xl w-full space-y-3 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h4 className="text-xs font-bold text-slate-900 truncate">{previewFile.nome}</h4>
              <button 
                type="button"
                onClick={() => setPreviewFile(null)}
                className="p-1 text-slate-400 hover:text-slate-800 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-hidden flex items-center justify-center bg-slate-100 rounded-xl">
              <img src={previewFile.url} alt={previewFile.nome} className="max-h-[60vh] w-auto object-contain" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="px-4 py-1.5 bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
