import React, { useState, useEffect, useRef } from 'react';
import { 
  Image as ImageIcon, Upload, Plus, Trash2, Search, Filter, Tag, Eye, Layers, Sparkles, 
  Building2, GraduationCap, HeartPulse, Newspaper, Calendar, X, Send, CheckCircle2, Clock,
  FolderOpen, Lock, ShieldAlert, Check
} from 'lucide-react';
import { 
  getAggregatedGallery, 
  getStoredDirectGallery, 
  saveStoredDirectGallery, 
  CentralGalleryItem 
} from '../../data/municipalStore';
import { uploadImagemOtimizada } from '../../utils/imageOptimizer';
import { apiUploadImagem } from '../../services/apiConfig';
import { ImageDropzoneUploader } from '../common/ImageDropzoneUploader';

interface AdminGaleriaProps {
  onShowFeedback: (msg: string) => void;
  currentUser?: {
    id?: string;
    nome?: string;
    cargo?: string;
    email?: string;
    nivel?: string;
    ambito?: string;
    areaSetorial?: string;
    direcaoId?: string;
  };
}

export const AdminGaleria: React.FC<AdminGaleriaProps> = ({ onShowFeedback, currentUser }) => {
  // REGRA ESTRITA: Apenas o Administrador da Plataforma Digital pode postar, publicar e remover imagens da Galeria Oficial
  const isContentManager = currentUser?.nivel === 'admin_plataforma' || currentUser?.nivel === 'gestor_conteudo';
  const isAdminSupervisor = currentUser?.nivel === 'admin_geral' || currentUser?.nivel === 'admin_auxiliar' || currentUser?.nivel === 'admin';
  const isVisualizador = currentUser?.nivel === 'visualizador';

  const [items, setItems] = useState<CentralGalleryItem[]>([]);
  const [directItems, setDirectItems] = useState<CentralGalleryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('Todas');
  const [selectedImageModal, setSelectedImageModal] = useState<CentralGalleryItem | null>(null);

  // Modal para Adicionar Fotografia / Sugerir ao Administrador da Plataforma Digital
  const [showAddModal, setShowAddModal] = useState(false);
  const [novaFotoTitulo, setNovaFotoTitulo] = useState('');
  const [novaFotoOrigem, setNovaFotoOrigem] = useState(currentUser?.areaSetorial || 'Direção Municipal');
  const [novaFotoCategoria, setNovaFotoCategoria] = useState<'Administração & Governo' | 'Escolas & Educação' | 'Saúde & Hospitais' | 'Notícias' | 'Eventos' | 'Geral'>('Geral');
  const [novaFotoUrl, setNovaFotoUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadGallery = () => {
    setItems(getAggregatedGallery());
    setDirectItems(getStoredDirectGallery());
  };

  useEffect(() => {
    loadGallery();
    window.addEventListener('municipal_gallery_changed', loadGallery);
    window.addEventListener('municipal_news_changed', loadGallery);
    window.addEventListener('municipal_events_changed', loadGallery);
    window.addEventListener('municipal_data_changed', loadGallery);
    return () => {
      window.removeEventListener('municipal_gallery_changed', loadGallery);
      window.removeEventListener('municipal_news_changed', loadGallery);
      window.removeEventListener('municipal_events_changed', loadGallery);
      window.removeEventListener('municipal_data_changed', loadGallery);
    };
  }, []);

  // Upload direto do ficheiro para /upload.php no InfinityFree
  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecione um ficheiro de imagem válido (JPG, PNG, WebP).');
      return;
    }

    try {
      const res = await apiUploadImagem(file, 'galeria');
      setNovaFotoUrl(res.url);
      onShowFeedback(`Fotografia carregada com sucesso no servidor PHP (/upload.php)!`);
    } catch (err) {
      console.warn('Falha no upload direto, utilizando compressão otimizada:', err);
      try {
        const res = await uploadImagemOtimizada(file, 'geral', 1200, 800);
        setNovaFotoUrl(res.url);
        onShowFeedback(`Fotografia otimizada em WebP (${res.reducaoPercentual}% menor)!`);
      } catch (e) {
        console.error(e);
        onShowFeedback('Erro ao processar e comprimir imagem.');
      }
    }
  };

  const handleSavePhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaFotoTitulo.trim() || !novaFotoUrl.trim()) {
      alert('Por favor preencha o título e selecione ou insira a URL da fotografia.');
      return;
    }

    if (isVisualizador) {
      onShowFeedback('Ação Bloqueada: Perfis de visualização não têm permissão para submeter fotografias.');
      return;
    }

    const newPhoto: CentralGalleryItem = {
      id: 'dir-gal-' + Date.now(),
      titulo: novaFotoTitulo.trim(),
      categoria: novaFotoCategoria,
      origem: novaFotoOrigem.trim() || (currentUser?.areaSetorial || 'Galeria Municipal Central'),
      fotoUrl: novaFotoUrl.trim(),
      data: new Date().toLocaleDateString('pt-PT'),
      isDirectUpload: true,
      status: isContentManager ? 'Publicado' : 'Pendente_Revisao',
      submetidoPor: currentUser?.nome || 'Utilizador do Portal',
      submetidoPorCargo: currentUser?.cargo || 'Colaborador Municipal',
      origemDirecaoId: currentUser?.direcaoId || 'geral'
    };

    const currentDirect = getStoredDirectGallery();
    saveStoredDirectGallery([newPhoto, ...currentDirect]);
    
    if (isContentManager) {
      onShowFeedback('Fotografia publicada na Galeria Oficial do Portal pelo Administrador da Plataforma Digital!');
    } else {
      onShowFeedback('Fotografia encaminhada ao Administrador da Plataforma Digital! Apenas o Administrador da Plataforma Digital pode aprovar e publicar oficialmente.');
    }

    setNovaFotoTitulo('');
    setNovaFotoUrl('');
    setShowAddModal(false);
  };

  const handleApprovePendingPhoto = (id: string) => {
    if (!isContentManager) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital pode aprovar fotografias para publicação oficial.');
      return;
    }
    const currentDirect = getStoredDirectGallery();
    const updated = currentDirect.map(p => p.id === id ? { ...p, status: 'Publicado' as const } : p);
    saveStoredDirectGallery(updated);
    onShowFeedback('Fotografia aprovada e publicada na Galeria Oficial!');
  };

  const handleRejectPendingPhoto = (id: string) => {
    if (!isContentManager) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital pode moderar fotografias.');
      return;
    }
    if (confirm('Deseja rejeitar e remover esta proposta de fotografia?')) {
      const currentDirect = getStoredDirectGallery();
      const updated = currentDirect.filter(p => p.id !== id);
      saveStoredDirectGallery(updated);
      onShowFeedback('Proposta de fotografia rejeitada.');
    }
  };

  const handleDeleteDirectPhoto = (id: string) => {
    if (!isContentManager) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital pode remover imagens da galeria oficial.');
      return;
    }

    if (confirm('Tem a certeza que deseja eliminar esta fotografia da Galeria Central?')) {
      const currentDirect = getStoredDirectGallery();
      const updated = currentDirect.filter(p => p.id !== id);
      saveStoredDirectGallery(updated);
      onShowFeedback('Fotografia removida com sucesso!');
    }
  };

  // Fotos pendentes de moderação pelo Gestor de Conteúdo
  const pendingPhotos = directItems.filter(p => p.status === 'Pendente_Revisao');

  // Filtragem
  const filteredItems = items.filter(item => {
    const matchSearch = item.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        item.origem.toLowerCase().includes(searchTerm.toLowerCase());
    const matchCat = selectedCat === 'Todas' || item.categoria === selectedCat;
    return matchSearch && matchCat;
  });

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'Administração & Governo':
        return <Building2 className="w-3.5 h-3.5 text-blue-600" />;
      case 'Escolas & Educação':
        return <GraduationCap className="w-3.5 h-3.5 text-[#1054A3]" />;
      case 'Saúde & Hospitais':
        return <HeartPulse className="w-3.5 h-3.5 text-rose-600" />;
      case 'Notícias':
        return <Newspaper className="w-3.5 h-3.5 text-emerald-600" />;
      case 'Eventos':
        return <Calendar className="w-3.5 h-3.5 text-amber-600" />;
      default:
        return <ImageIcon className="w-3.5 h-3.5 text-purple-600" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* BANNER DE SUPERVISÃO INSTITUCIONAL OU GOVERNANÇA EDITORIAL */}
      {isAdminSupervisor && (
        <div className="p-4 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row items-start gap-3.5 shadow-xs">
          <div className="p-2 bg-amber-500 text-slate-950 rounded-xl shrink-0 mt-0.5 shadow-xs">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1 text-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-amber-900 uppercase tracking-wide">
                Modo de Supervisão Institucional
              </span>
              <span className="bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded text-[10px]">
                Apenas o Administrador da Plataforma Digital posta e publica oficialmente
              </span>
            </div>
            <p className="text-slate-700 leading-relaxed font-medium">
              A postagem, curadoria técnica e publicação de fotografias na <strong>Galeria Oficial do Portal de Cacuaco</strong> é de <strong>competência exclusiva do Administrador da Plataforma Digital</strong>. Como Administrador, dispõe de acesso integral de consulta e supervisão sobre todo o acervo.
            </p>
          </div>
        </div>
      )}

      {!isContentManager && !isAdminSupervisor && !isVisualizador && (
        <div className="p-4 bg-gradient-to-r from-blue-50 via-sky-50 to-indigo-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row items-start gap-3.5 shadow-xs">
          <div className="p-2 bg-[#1054A3] text-white rounded-xl shrink-0 mt-0.5">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1 text-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-[#1054A3] uppercase tracking-wide">
                Galeria Oficial do Município de Cacuaco
              </span>
              <span className="bg-blue-100 text-[#1054A3] font-bold px-2 py-0.5 rounded text-[10px]">
                Direção / Operador → Administrador da Plataforma Digital
              </span>
            </div>
            <p className="text-slate-600 leading-relaxed font-medium">
              As fotografias submetidas pelas Direções Municipais são encaminhadas diretamente ao <strong>Administrador da Plataforma Digital</strong>. Apenas o Administrador da Plataforma Digital tem permissão para validar e publicar oficialmente as imagens na Galeria Pública do Portal.
            </p>
          </div>
        </div>
      )}

      {/* SEÇÃO DE FOTOGRAFIAS PENDENTES DE MODERAÇÃO (EXCLUSIVO ADMINISTRADOR DA PLATAFORMA DIGITAL) */}
      {isContentManager && pendingPhotos.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-amber-500 text-slate-950 rounded-lg">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-amber-950 uppercase tracking-wide">
                  Propostas de Fotografias Pendentes de Validação ({pendingPhotos.length})
                </h4>
                <p className="text-xs text-amber-800/80">
                  Submetidas pelas Direções Municipais. Apenas o Administrador da Plataforma Digital pode aprovar para publicação no portal.
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-amber-900 bg-amber-200/80 px-2.5 py-0.5 rounded-full">
              Curadoria Editorial
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
            {pendingPhotos.map((photo) => (
              <div key={photo.id} className="bg-white border border-amber-200 rounded-xl p-3 flex flex-col justify-between space-y-2 shadow-xs">
                <div className="aspect-video w-full rounded-lg overflow-hidden bg-slate-100">
                  <img src={photo.fotoUrl} alt={photo.titulo} className="w-full h-full object-cover" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-slate-900 line-clamp-1">{photo.titulo}</h5>
                  <p className="text-[11px] text-slate-500">Origem: {photo.origem} • Por: {photo.submetidoPor}</p>
                </div>
                <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                  <button
                    onClick={() => handleApprovePendingPhoto(photo.id)}
                    className="flex-1 py-1.5 px-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-all"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Aprovar & Publicar</span>
                  </button>
                  <button
                    onClick={() => handleRejectPendingPhoto(photo.id)}
                    className="py-1.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg text-xs font-bold cursor-pointer transition-all"
                    title="Rejeitar Foto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cabeçalho da Secção */}
      <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-[#1054A3]" />
              <h3 className="text-base font-extrabold text-[#1054A3] uppercase tracking-wide">
                Galeria Central Unificada de Cacuaco
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Repositório central de todas as fotografias públicas: Administração, Direções, Escolas, Hospitais e Eventos.
            </p>
          </div>

          {isContentManager ? (
            <button
              onClick={() => {
                setNovaFotoTitulo('');
                setNovaFotoUrl('');
                setNovaFotoOrigem('Galeria Municipal Central');
                setShowAddModal(true);
              }}
              className="px-4 py-2.5 bg-[#1054A3] hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>Publicar Foto na Galeria</span>
            </button>
          ) : isAdminSupervisor ? (
            <span className="px-3 py-2 bg-slate-100 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0">
              <Lock className="w-3.5 h-3.5 text-amber-500" />
              <span>Supervisão: Postagem via Administrador da Plataforma Digital</span>
            </span>
          ) : isVisualizador ? null : (
            <button
              onClick={() => {
                setNovaFotoTitulo('');
                setNovaFotoUrl('');
                setNovaFotoOrigem(currentUser?.areaSetorial || 'Direção Municipal');
                setShowAddModal(true);
              }}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white font-medium text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>Sugerir Foto ao Administrador da Plataforma Digital</span>
            </button>
          )}
        </div>

        {/* Barra de Pesquisa e Filtros */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por título, escola, hospital ou evento..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-[#1054A3]"
            />
          </div>

          <div>
            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="Todas">Todas as Categorias ({items.length})</option>
              <option value="Administração & Governo">Administração & Governo</option>
              <option value="Escolas & Educação">Escolas & Educação</option>
              <option value="Saúde & Hospitais">Saúde & Hospitais</option>
              <option value="Notícias">Notícias & Imprensa</option>
              <option value="Eventos">Eventos</option>
              <option value="Geral">Geral</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid de Fotografias */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <ImageIcon className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-800">Nenhuma fotografia encontrada</h4>
          <p className="text-xs text-slate-500">Tente ajustar o termo de pesquisa ou a categoria selecionada.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all group flex flex-col justify-between"
            >
              <div className="relative aspect-video sm:aspect-4/3 overflow-hidden bg-slate-100">
                <img
                  src={item.fotoUrl}
                  alt={item.titulo}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-slate-950/80 text-white text-[9px] font-bold backdrop-blur-xs flex items-center gap-1">
                    {getCategoryIcon(item.categoria)}
                    <span>{item.categoria}</span>
                  </span>
                </div>

                <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    onClick={() => setSelectedImageModal(item)}
                    className="p-2 bg-white text-slate-900 rounded-full shadow-lg hover:scale-110 transition-transform cursor-pointer"
                    title="Ver Foto Ampliada"
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  {item.isDirectUpload && isContentManager && (
                    <button
                      onClick={() => handleDeleteDirectPhoto(item.id)}
                      className="p-2 bg-rose-600 text-white rounded-full shadow-lg hover:scale-110 transition-transform cursor-pointer"
                      title="Eliminar da Galeria"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="p-3.5 space-y-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
                    {item.titulo}
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                    Origem: {item.origem}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-medium">
                  <span>{item.data}</span>
                  <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono">
                    Oficial
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL ADICIONAR / SUGERIR FOTOGRAFIA */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <form 
            onSubmit={handleSavePhoto} 
            className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl max-w-lg w-full shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden my-auto animate-in zoom-in-95 duration-150"
          >
            {/* Header Sticky */}
            <div className="px-5 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between shrink-0 sticky top-0 z-10 bg-white">
              <h4 className="text-xs sm:text-sm font-extrabold text-[#1054A3] uppercase tracking-wide flex items-center gap-2">
                <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="truncate">{isContentManager ? 'Publicar Fotografia na Galeria Central' : 'Sugerir Fotografia ao Administrador da Plataforma Digital'}</span>
              </h4>
              <button 
                type="button" 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 rounded-md cursor-pointer shrink-0"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Título / Descrição da Fotografia *
                </label>
                <input 
                  type="text" 
                  value={novaFotoTitulo}
                  onChange={(e) => setNovaFotoTitulo(e.target.value)}
                  placeholder="Ex: Cerimónia de Abertura do Ano Lectivo no Cacuaco..."
                  required
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:border-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Categoria *
                  </label>
                  <select
                    value={novaFotoCategoria}
                    onChange={(e) => setNovaFotoCategoria(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:bg-white focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Administração & Governo">Administração & Governo</option>
                    <option value="Escolas & Educação">Escolas & Educação</option>
                    <option value="Saúde & Hospitais">Saúde & Hospitais</option>
                    <option value="Notícias">Notícias</option>
                    <option value="Eventos">Eventos</option>
                    <option value="Geral">Geral</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Origem / Departamento
                  </label>
                  <input 
                    type="text" 
                    value={novaFotoOrigem}
                    onChange={(e) => setNovaFotoOrigem(e.target.value)}
                    placeholder="Ex: Direção Municipal da Educação"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none focus:border-[#1054A3]"
                  />
                </div>
              </div>

              {/* SELEÇÃO OU CARREGAMENTO DA FOTO OTIMIZADA */}
              <div className="space-y-3 bg-slate-50 p-3 sm:p-4 rounded-2xl border border-slate-200">
                <ImageDropzoneUploader
                  label="Fotografia para a Galeria"
                  preset="galeria"
                  value={novaFotoUrl}
                  aspectRatio="video"
                  onChange={(caminho, previewUrl) => setNovaFotoUrl(previewUrl || caminho)}
                  onRemove={() => setNovaFotoUrl('')}
                  helpText="O sistema converte automaticamente para WebP 1600×1060 em alta fidelidade."
                />

                <div className="pt-2 border-t border-slate-200/80">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Ou insira o caminho local do ficheiro no servidor (Opcional):
                  </label>
                  <input 
                    type="text" 
                    value={novaFotoUrl}
                    onChange={(e) => setNovaFotoUrl(e.target.value)}
                    placeholder="Ex: /uploads/foto.webp ou /IMG-20260703-WA0032.jpg"
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-[#1054A3]"
                  />
                </div>
              </div>
            </div>

            {/* Footer Sticky */}
            <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50 shrink-0 sticky bottom-0 z-10">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl cursor-pointer transition-colors"
              >
                Cancelar
              </button>

              {isContentManager ? (
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md cursor-pointer flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-4 h-4 text-amber-400" />
                  <span>Publicar Foto</span>
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md cursor-pointer flex items-center gap-2 transition-colors"
                >
                  <Send className="w-4 h-4 text-amber-400" />
                  <span>Encaminhar ao Administrador da Plataforma Digital</span>
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* MODAL FOTO EXPANDIDA */}
      {selectedImageModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="max-w-4xl w-full bg-slate-900 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-800 space-y-3 p-3 sm:p-4 my-auto">
            <div className="flex items-center justify-between text-white pb-2 border-b border-slate-800">
              <div className="min-w-0 pr-2">
                <h4 className="text-xs sm:text-sm font-bold truncate">{selectedImageModal.titulo}</h4>
                <p className="text-[11px] sm:text-xs text-slate-400">{selectedImageModal.origem} • {selectedImageModal.data}</p>
              </div>
              <button
                onClick={() => setSelectedImageModal(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[70vh] flex items-center justify-center bg-black/40 rounded-xl sm:rounded-2xl overflow-hidden">
              <img
                src={selectedImageModal.fotoUrl}
                alt={selectedImageModal.titulo}
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
