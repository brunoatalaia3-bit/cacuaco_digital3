import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Upload, 
  CheckCircle2, 
  Eye, 
  EyeOff, 
  ArrowUp, 
  ArrowDown, 
  RotateCcw, 
  Sparkles, 
  X, 
  Image as ImageIcon,
  Sliders,
  ExternalLink,
  Layers,
  ShieldAlert,
  Lock
} from 'lucide-react';
import { 
  AdminHeroSlide, 
  getStoredHeroSlides, 
  saveStoredHeroSlides, 
  resetStoredHeroSlides,
  INITIAL_HERO_SLIDES 
} from '../../data/municipalStore';
import { uploadImagemOtimizada, sanitizarUrlImagem } from '../../utils/imageOptimizer';
import { ImageDropzoneUploader } from '../common/ImageDropzoneUploader';

interface AdminCarrosselProps {
  onShowFeedback: (msg: string) => void;
  currentUser?: {
    id?: string;
    nome?: string;
    cargo?: string;
    email?: string;
    nivel?: string;
  };
}

export const AdminCarrossel: React.FC<AdminCarrosselProps> = ({ onShowFeedback, currentUser }) => {
  // Permissões: Administrador da Plataforma Digital, Administrador Geral e Admin Técnico
  const isAuthorized = !currentUser || 
    currentUser.nivel === 'admin_plataforma' || 
    currentUser.nivel === 'gestor_conteudo' || 
    currentUser.nivel === 'admin_geral' || 
    currentUser.nivel === 'admin_auxiliar' || 
    currentUser.nivel === 'admin' ||
    (currentUser as any)?.role === 'admin' ||
    (currentUser as any)?.role === 'admin_geral' ||
    (currentUser as any)?.role === 'admin_adjunto';

  const [slides, setSlides] = useState<AdminHeroSlide[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingSlide, setEditingSlide] = useState<AdminHeroSlide | null>(null);

  // Form states
  const [formImage, setFormImage] = useState('');
  const [formTag, setFormTag] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formFoco, setFormFoco] = useState('object-[center_20%]');
  const [formAtivo, setFormAtivo] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadSlides = () => {
    setSlides(getStoredHeroSlides());
  };

  useEffect(() => {
    loadSlides();
    window.addEventListener('cacuaco_hero_slides_changed', loadSlides);
    return () => {
      window.removeEventListener('cacuaco_hero_slides_changed', loadSlides);
    };
  }, []);

  // Upload de imagem otimizada para WebP
  const handleFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecione um ficheiro de imagem válido (JPG, PNG, WebP).');
      return;
    }

    try {
      const res = await uploadImagemOtimizada(file, 'banner', 1100, 560);
      setFormImage(res.url);
      onShowFeedback(`Fotografia otimizada em WebP (${res.reducaoPercentual}% menor)!`);
    } catch (err) {
      console.error(err);
      onShowFeedback('Erro ao processar e comprimir fotografia.');
    }
  };

  const handleOpenAddModal = () => {
    setEditingSlide(null);
    setFormImage('/IMG-20260703-WA0032.jpg');
    setFormTag('Administração Municipal');
    setFormTitle('');
    setFormSubtitle('');
    setFormFoco('object-[center_20%]');
    setFormAtivo(true);
    setShowModal(true);
  };

  const handleOpenEditModal = (slide: AdminHeroSlide) => {
    setEditingSlide(slide);
    setFormImage(slide.image);
    setFormTag(slide.tag);
    setFormTitle(slide.title);
    setFormSubtitle(slide.subtitle);
    setFormFoco(slide.foco || 'object-[center_20%]');
    setFormAtivo(slide.ativo !== false);
    setShowModal(true);
  };

  const handleSaveSlide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formImage.trim() || !formTitle.trim()) {
      alert('Por favor forneça uma fotografia e o título principal.');
      return;
    }

    if (!isAuthorized) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital pode adicionar ou editar fotografias no carrossel.');
      return;
    }

    const currentSlides = [...slides];
    const safeImage = sanitizarUrlImagem(formImage.trim(), '/IMG-20260703-WA0032.jpg');

    if (editingSlide) {
      // Retificar slide existente
      const updated = currentSlides.map(s => {
        if (s.id === editingSlide.id) {
          return {
            ...s,
            image: safeImage,
            tag: formTag.trim() || 'Administração Municipal',
            title: formTitle.trim().toUpperCase(),
            subtitle: formSubtitle.trim(),
            foco: formFoco,
            ativo: formAtivo,
            dataAtualizacao: new Date().toLocaleDateString('pt-PT')
          };
        }
        return s;
      });
      saveStoredHeroSlides(updated);
      onShowFeedback('Fotografia retificada no Carrossel do Início!');
    } else {
      // Criar nova foto para o carrossel
      const newSlide: AdminHeroSlide = {
        id: 'hero-slide-' + Date.now(),
        image: safeImage,
        tag: formTag.trim() || 'Administração Municipal',
        title: formTitle.trim().toUpperCase(),
        subtitle: formSubtitle.trim(),
        foco: formFoco,
        ordem: currentSlides.length + 1,
        ativo: formAtivo,
        dataAtualizacao: new Date().toLocaleDateString('pt-PT')
      };
      saveStoredHeroSlides([...currentSlides, newSlide]);
      onShowFeedback('Nova fotografia adicionada ao Carrossel do Início!');
    }

    setShowModal(false);
    setEditingSlide(null);
  };

  const handleToggleAtivo = (slideId: string) => {
    if (!isAuthorized) {
      onShowFeedback('Ação restrita ao Administrador da Plataforma Digital.');
      return;
    }
    const updated = slides.map(s => {
      if (s.id === slideId) {
        return { ...s, ativo: s.ativo === false ? true : false };
      }
      return s;
    });
    saveStoredHeroSlides(updated);
    onShowFeedback('Estado da fotografia atualizado no carrossel!');
  };

  const handleDeleteSlide = (slideId: string) => {
    if (!isAuthorized) {
      onShowFeedback('Ação restrita ao Administrador da Plataforma Digital.');
      return;
    }
    if (slides.length <= 1) {
      alert('O carrossel deve conter pelo menos uma fotografia ativa.');
      return;
    }
    if (confirm('Tem a certeza de que deseja remover esta fotografia do Carrossel do Início?')) {
      const updated = slides.filter(s => s.id !== slideId);
      // Re-index ordem
      const reindexed = updated.map((s, idx) => ({ ...s, ordem: idx + 1 }));
      saveStoredHeroSlides(reindexed);
      onShowFeedback('Fotografia removida do carrossel.');
    }
  };

  const handleMoveOrder = (index: number, direction: 'up' | 'down') => {
    if (!isAuthorized) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slides.length) return;

    const newSlides = [...slides];
    const temp = newSlides[index];
    newSlides[index] = newSlides[targetIndex];
    newSlides[targetIndex] = temp;

    const reindexed = newSlides.map((s, idx) => ({ ...s, ordem: idx + 1 }));
    saveStoredHeroSlides(reindexed);
    onShowFeedback('Ordem das fotografias atualizada!');
  };

  const handleResetDefaults = () => {
    if (!isAuthorized) {
      onShowFeedback('Ação Bloqueada: Apenas o Administrador da Plataforma Digital pode alterar ou restaurar fotografias do carrossel.');
      return;
    }
    if (confirm('Deseja restaurar as 6 fotografias oficiais padrão da Administração no carrossel?')) {
      resetStoredHeroSlides();
      onShowFeedback('Fotografias padrão da Administração restauradas com sucesso!');
    }
  };

  const activeCount = slides.filter(s => s.ativo !== false).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Banner Informativo de Restrição de Postagem */}
      {!isAuthorized && (
        <div className="p-4 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border border-amber-200 rounded-2xl flex items-start gap-3.5 shadow-xs">
          <div className="p-2 bg-amber-500 text-slate-950 rounded-xl shrink-0 mt-0.5 shadow-xs">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="text-xs space-y-1 text-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-amber-900 uppercase tracking-wide">
                Modo de Consulta & Supervisão
              </span>
              <span className="bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded text-[10px]">
                Apenas Administrador da Plataforma Digital pode postar/publicar
              </span>
            </div>
            <p className="text-slate-700 leading-relaxed font-medium">
              Conforme as diretrizes institucionais, a <strong>publicação, adição, ordenação e gestão de fotografias no Carrossel da Página Inicial</strong> é de <strong>competência exclusiva do Administrador da Plataforma Digital</strong>. Os restantes perfis têm acesso de consulta para acompanhamento e supervisão.
            </p>
          </div>
        </div>
      )}

      {/* Editorial Header Banner */}
      <div className="bg-white p-5 sm:p-6 border border-slate-200 rounded-2xl shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-[#1054A3] text-white rounded-xl">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#1054A3] uppercase tracking-wide">
                  Gestão do Carrossel do Início
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Controle as fotografias oficiais da Administração Municipal de Cacuaco em rotação no topo do portal.
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {isAuthorized ? (
              <>
                <button
                  onClick={handleResetDefaults}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer border border-slate-200"
                  title="Restaurar as 6 fotos originais oficiais"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  <span>Restaurar Originais</span>
                </button>

                <button
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-[#1054A3] hover:bg-[#0A3261] rounded-xl shadow-sm hover:shadow-md transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Fotografia</span>
                </button>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-500 bg-slate-100 rounded-xl border border-slate-200">
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                <span>Exclusivo Administrador da Plataforma Digital</span>
              </span>
            )}
          </div>
        </div>

        {/* Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
            <p className="text-[10px] uppercase font-bold text-slate-500">Total de Imagens</p>
            <p className="text-lg font-extrabold text-slate-800">{slides.length}</p>
          </div>
          <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-100">
            <p className="text-[10px] uppercase font-bold text-[#1054A3]">Ativas no Início</p>
            <p className="text-lg font-extrabold text-[#1054A3]">{activeCount}</p>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
            <p className="text-[10px] uppercase font-bold text-slate-500">Tempo de Rotação</p>
            <p className="text-lg font-extrabold text-slate-800">5.5 segundos</p>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60">
            <p className="text-[10px] uppercase font-bold text-slate-500">Cor de Fundo Oficial</p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="w-4 h-4 rounded-full bg-[#1054A3] border border-white shadow-xs"></span>
              <span className="font-mono font-bold text-xs text-slate-700">#1054A3</span>
            </div>
          </div>
        </div>
      </div>

      {/* List of Slides */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-1">
          <span>ORDEM DE EXIBIÇÃO NO INÍCIO</span>
          <span>{activeCount} DE {slides.length} VISÍVEIS</span>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {slides.map((slide, index) => {
            const isFirst = index === 0;
            const isLast = index === slides.length - 1;
            const isAtivo = slide.ativo !== false;

            return (
              <div 
                key={slide.id}
                className={`bg-white border rounded-2xl p-4 sm:p-5 shadow-xs transition-all flex flex-col md:flex-row md:items-center gap-4 ${
                  isAtivo ? 'border-slate-200 hover:border-blue-300' : 'border-slate-200 opacity-60 bg-slate-50/70'
                }`}
              >
                {/* Drag / Order indicator */}
                <div className="flex items-center gap-2 md:flex-col justify-center shrink-0">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 text-xs font-extrabold flex items-center justify-center border border-slate-200 font-mono">
                    #{index + 1}
                  </span>
                  
                  {isAuthorized && (
                    <div className="flex md:flex-col gap-1">
                      <button
                        onClick={() => handleMoveOrder(index, 'up')}
                        disabled={isFirst}
                        className={`p-1 rounded text-slate-500 hover:bg-slate-100 transition-colors ${
                          isFirst ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
                        }`}
                        title="Mover para cima"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveOrder(index, 'down')}
                        disabled={isLast}
                        className={`p-1 rounded text-slate-500 hover:bg-slate-100 transition-colors ${
                          isLast ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
                        }`}
                        title="Mover para baixo"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Thumbnail */}
                <div className="relative w-full sm:w-52 h-32 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-slate-200 group">
                  <img 
                    src={slide.image} 
                    alt={slide.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.src = '/IMG-20260703-WA0032.jpg';
                    }}
                  />
                  <div className="absolute top-2 left-2">
                    <span className="px-2 py-0.5 bg-[#F5A623] text-slate-950 font-extrabold text-[9px] uppercase tracking-wider rounded">
                      {slide.tag}
                    </span>
                  </div>
                </div>

                {/* Content info */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full ${
                      isAtivo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}>
                      {isAtivo ? <CheckCircle2 className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{isAtivo ? 'Visível no Início' : 'Oculto'}</span>
                    </span>

                    {slide.dataAtualizacao && (
                      <span className="text-[10px] text-slate-400 font-medium">
                        Atualizado em {slide.dataAtualizacao}
                      </span>
                    )}
                  </div>

                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight leading-snug">
                    {slide.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-normal">
                    {slide.subtitle || 'Sem descrição inserida.'}
                  </p>
                </div>

                {/* Controls */}
                {isAuthorized ? (
                  <div className="flex items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 justify-end shrink-0">
                    <button
                      onClick={() => handleToggleAtivo(slide.id)}
                      className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        isAtivo 
                          ? 'border-slate-200 text-slate-600 hover:bg-slate-100' 
                          : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                      }`}
                      title={isAtivo ? 'Ocultar do Início' : 'Publicar no Início'}
                    >
                      {isAtivo ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>

                    <button
                      onClick={() => handleOpenEditModal(slide)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-[#1054A3] bg-blue-50 hover:bg-blue-100 rounded-xl border border-blue-200 transition-all cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Retificar</span>
                    </button>

                    <button
                      onClick={() => handleDeleteSlide(slide.id)}
                      className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-200 transition-all cursor-pointer"
                      title="Eliminar do carrossel"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 pt-2 md:pt-0 text-[11px] text-slate-400 font-semibold italic">
                    <Lock className="w-3 h-3 text-slate-400" />
                    <span>Modo Supervisão</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL: Adicionar ou Retificar Fotografia */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
            
            {/* Header Sticky */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-100 bg-white shrink-0 sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-[#1054A3] text-white rounded-xl">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {editingSlide ? 'Retificar Fotografia do Carrossel' : 'Nova Fotografia para o Carrossel do Início'}
                </h3>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlide} className="flex flex-col flex-1 overflow-hidden min-h-0">
              
              {/* Scrollable Body */}
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
                {/* Image Preview & Upload Automático WebP */}
                <div className="bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-200 space-y-3">
                  <ImageDropzoneUploader
                    label="Fotografia Panorâmica do Banner"
                    preset="banner"
                    value={formImage}
                    aspectRatio="banner"
                    onChange={(caminho, previewUrl, stats) => {
                      const finalUrl = sanitizarUrlImagem(previewUrl || caminho, '/IMG-20260703-WA0032.jpg');
                      setFormImage(finalUrl);
                      if (stats) {
                        onShowFeedback(`Banner otimizado em WebP (${stats.reducaoPercentual}% menor)!`);
                      }
                    }}
                    onRemove={() => setFormImage('/IMG-20260703-WA0032.jpg')}
                    helpText="Otimização automática para 1920×900 WebP de alta velocidade com compressão inteligente."
                    required
                  />

                  <div className="pt-2 border-t border-slate-200/80">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Caminho Relativo ou URL da Imagem:
                    </label>
                    <input
                      type="text"
                      value={formImage}
                      onChange={(e) => setFormImage(e.target.value)}
                      placeholder="ex: uploads/banners/banner_123.webp ou /IMG-20260703-WA0032.jpg"
                      className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:border-[#1054A3] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Tag / Categoria */}
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">
                    Etiqueta / Categoria *
                  </label>
                  <input
                    type="text"
                    value={formTag}
                    onChange={(e) => setFormTag(e.target.value)}
                    placeholder="Ex: Sede Governamental, Obras Públicas, Educação..."
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none font-bold"
                    required
                  />
                </div>

                {/* Título Principal */}
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">
                    Título Principal em Destaque *
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Ex: ADMINISTRAÇÃO MUNICIPAL DE CACUACO"
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none font-extrabold uppercase"
                    required
                  />
                </div>

                {/* Subtítulo / Descrição */}
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">
                    Subtítulo / Descrição Contextual
                  </label>
                  <textarea
                    rows={2}
                    value={formSubtitle}
                    onChange={(e) => setFormSubtitle(e.target.value)}
                    placeholder="Ex: Trabalho contínuo, modernização dos serviços públicos e proximidade com todos os munícipes."
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none"
                  />
                </div>

                {/* Enquadramento e Foco Visual */}
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 uppercase mb-1">
                    Ponto de Foco Visual (Evita cortes no rosto em PC e Celular)
                  </label>
                  <select
                    value={formFoco}
                    onChange={(e) => setFormFoco(e.target.value)}
                    className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl focus:border-[#1054A3] focus:outline-none font-bold text-slate-800"
                  >
                    <option value="object-[center_12%]">Foco Superior / Rosto do Dirigente (Ideal para Retratos)</option>
                    <option value="object-[center_20%]">Foco Médio-Superior (Ideal para Comitivas e Grupos)</option>
                    <option value="object-center">Foco Central (Paisagens e Fachadas de Edifícios)</option>
                    <option value="object-[center_70%]">Foco Inferior (Detalhes no Solo ou Pavimento)</option>
                  </select>
                </div>

                {/* Toggle Ativo */}
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">Exibir no Carrossel</p>
                    <p className="text-[11px] text-slate-500">A fotografia estará em rotação na página inicial do site.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formAtivo}
                      onChange={(e) => setFormAtivo(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1054A3]"></div>
                  </label>
                </div>
              </div>

              {/* Submit Buttons Sticky Footer */}
              <div className="flex items-center justify-end gap-2 px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50 shrink-0 sticky bottom-0 z-10">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-bold text-white bg-[#1054A3] hover:bg-[#0A3261] rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {editingSlide ? 'Guardar Retificações' : 'Publicar no Carrossel'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
