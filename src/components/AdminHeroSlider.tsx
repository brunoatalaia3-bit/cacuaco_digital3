import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Pause, 
  Building2, 
  PhoneCall 
} from 'lucide-react';
import { CacuacoLogo } from './CacuacoLogo';
import { Button } from './Button';
import { 
  AdminHeroSlide, 
  getStoredHeroSlides, 
  INITIAL_HERO_SLIDES 
} from '../data/municipalStore';
import { fsSubscreverHeroSlides } from '../services/firestoreService';

export const AdminHeroSlider: React.FC = () => {
  const navigate = useNavigate();
  const [slides, setSlides] = useState<AdminHeroSlide[]>(() => {
    try {
      const stored = getStoredHeroSlides();
      const active = stored.filter(s => s.ativo !== false);
      if (active.length > 0) return active;
    } catch {}
    return INITIAL_HERO_SLIDES;
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const AUTOPLAY_INTERVAL = 5500; // 5.5s per slide

  // Load slides from central municipal store
  const loadSlides = useCallback(() => {
    try {
      const stored = getStoredHeroSlides();
      const active = stored.filter(s => s.ativo !== false);
      if (active.length > 0) {
        setSlides(active);
        return;
      }
    } catch {
      // Fallback to default
    }
    setSlides(INITIAL_HERO_SLIDES);
  }, []);

  useEffect(() => {
    loadSlides();
    window.addEventListener('cacuaco_hero_slides_changed', loadSlides);

    // Subscrição em tempo real ao Firestore
    const unsub = fsSubscreverHeroSlides((firestoreSlides) => {
      if (firestoreSlides && Array.isArray(firestoreSlides) && firestoreSlides.length > 0) {
        const active = firestoreSlides.filter((s: any) => s.ativo !== false);
        if (active.length > 0) {
          setSlides(active as any);
        }
      }
    });

    return () => {
      window.removeEventListener('cacuaco_hero_slides_changed', loadSlides);
      unsub();
    };
  }, [loadSlides]);

  // Adjust current index if slides array shrinks
  useEffect(() => {
    if (currentIndex >= slides.length) {
      setCurrentIndex(0);
    }
  }, [slides.length, currentIndex]);

  const goToNext = useCallback(() => {
    setCurrentIndex(prev => (prev + 1) % slides.length);
  }, [slides.length]);

  const goToPrev = useCallback(() => {
    setCurrentIndex(prev => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  // Autoplay management
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(goToNext, AUTOPLAY_INTERVAL);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, goToNext]);

  // Handle touch swipe for mobile responsiveness
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX - touchEndX;

    if (diff > 45) {
      goToNext();
    } else if (diff < -45) {
      goToPrev();
    }
    setTouchStartX(null);
  };

  const activeSlide = slides[currentIndex] || slides[0];

  return (
    <section 
      id="admin-hero-section"
      className="relative w-full bg-[#1054A3] text-white pt-4 pb-10 sm:pb-14 overflow-hidden border-b-4 border-[#F5A623]"
    >
      {/* Background with requested #1054A3 tone */}
      <div className="absolute inset-0 bg-[#1054A3]"></div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        {/* Top official tag */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 text-white text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-full border border-white/15">
            <span>Portal Oficial da Administração Municipal de Cacuaco</span>
          </div>
        </div>

        {/* ROTATING BANNER: Showcase of Administration Photographs */}
        <div 
          id="admin-images-carousel"
          className="relative w-full rounded-2xl overflow-hidden shadow-2xl border border-white/20 bg-slate-900 select-none group"
          onMouseEnter={() => setIsPlaying(false)}
          onMouseLeave={() => setIsPlaying(true)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Images viewport */}
          <div className="relative w-full h-[320px] sm:h-[400px] md:h-[460px] lg:h-[510px] overflow-hidden bg-slate-950">
            {slides.map((slide, index) => {
              const isActive = index === currentIndex;
              const focalPosition = slide.foco || 'object-center';

              return (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                    isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                  aria-hidden={!isActive}
                >
                  {/* Main High-Definition Foreground Image with Smart Focal Alignment and Crisp Rendering */}
                  <img
                    src={slide.image}
                    alt={slide.title}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className={`w-full h-full object-cover ${focalPosition} transition-transform duration-7000 ease-out image-render-crisp ${
                      isActive ? 'scale-[1.005]' : 'scale-100'
                    }`}
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.src.includes('/IMG-20260703-WA0032.jpg')) {
                        target.src = '/IMG-20260703-WA0032.jpg';
                      }
                    }}
                  />
                  
                  {/* Visual gradient protection specifically positioned for crisp text readability without fogging the photo */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 via-40% to-transparent"></div>
                  <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-black/20"></div>
                </div>
              );
            })}

            {/* Top info badge on the active slide */}
            <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex items-center gap-2">
              <span className="px-3 py-1 bg-[#F5A623] text-slate-950 font-extrabold text-[10px] sm:text-xs uppercase tracking-wider rounded-md shadow-md">
                {activeSlide.tag}
              </span>
            </div>

            {/* Slider Controls: Counter & Pause/Play toggle in top right */}
            <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2">
              <div className="px-2.5 py-1 bg-black/50 backdrop-blur-xs text-white text-[11px] font-mono font-bold rounded-md border border-white/20">
                {String(currentIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
              </div>
              <button
                id="carousel-play-pause-btn"
                onClick={() => setIsPlaying(prev => !prev)}
                className="p-1.5 bg-black/50 hover:bg-black/80 text-white rounded-md border border-white/20 backdrop-blur-xs transition-colors cursor-pointer"
                title={isPlaying ? 'Pausar rotação' : 'Iniciar rotação'}
                aria-label={isPlaying ? 'Pausar rotação automática' : 'Iniciar rotação automática'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Navigation Arrows: Left & Right */}
            <button
              id="carousel-prev-btn"
              onClick={goToPrev}
              className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-3 rounded-full bg-black/40 hover:bg-[#F5A623] text-white hover:text-slate-950 border border-white/20 hover:border-[#F5A623] transition-all duration-200 cursor-pointer backdrop-blur-xs shadow-lg"
              title="Fotografia anterior"
              aria-label="Ver fotografia anterior da administração"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            <button
              id="carousel-next-btn"
              onClick={goToNext}
              className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 p-2 sm:p-3 rounded-full bg-black/40 hover:bg-[#F5A623] text-white hover:text-slate-950 border border-white/20 hover:border-[#F5A623] transition-all duration-200 cursor-pointer backdrop-blur-xs shadow-lg"
              title="Próxima fotografia"
              aria-label="Ver próxima fotografia da administração"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            {/* Bottom Overlay with Photograph Description and Emblem */}
            <div className="absolute bottom-0 inset-x-0 z-20 p-4 sm:p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-1.5 sm:space-y-2">
                <p className="text-[11px] sm:text-xs text-amber-300 font-bold uppercase tracking-wider">
                  Administração Municipal de Cacuaco em Ação
                </p>
                <h2 className="text-lg sm:text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-snug drop-shadow-md">
                  {activeSlide.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xl line-clamp-2 drop-shadow-xs">
                  {activeSlide.subtitle}
                </p>
              </div>

              {/* Official Cacuaco Emblem Badge in bottom corner */}
              <div className="hidden sm:flex items-center gap-3 bg-black/50 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/20 shrink-0 self-start md:self-end">
                <CacuacoLogo className="h-9 w-9" showText={false} />
                <div className="text-left">
                  <p className="text-[9px] font-bold uppercase text-amber-400 tracking-wider">Governo Local</p>
                  <p className="text-[11px] font-extrabold text-white leading-tight">Município de Cacuaco</p>
                </div>
              </div>
            </div>

            {/* Slide Progress Dots Indicator along bottom edge */}
            <div className="absolute bottom-2.5 inset-x-0 z-20 flex justify-center items-center gap-1.5">
              {slides.map((_, idx) => (
                <button
                  key={`dot-${idx}`}
                  onClick={() => goToSlide(idx)}
                  className={`transition-all duration-300 rounded-full cursor-pointer ${
                    idx === currentIndex 
                      ? 'w-7 sm:w-9 h-1.5 bg-[#F5A623]' 
                      : 'w-2 sm:w-2.5 h-1.5 bg-white/40 hover:bg-white/70'
                  }`}
                  aria-label={`Ir para a foto ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* CONTEXTUAL CARD: Welcome text & the TWO requested buttons */}
        <div 
          id="admin-contextual-card"
          className="bg-white rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-200 text-slate-800 transition-all"
        >
          <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
            
            {/* Left text: Discover Cacuaco Administration */}
            <div className="space-y-2 text-center md:text-left flex-1">
              <p className="text-[11px] font-extrabold text-[#1054A3] uppercase tracking-wider">
                DESCUBRA O MUNICÍPIO DE CACUACO
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1054A3] tracking-tight">
                Bem-vindo ao Cacuaco Digital
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-normal leading-relaxed max-w-2xl">
                O portal oficial da Administração Municipal de Cacuaco. Acompanhe as notícias, comunicados oficiais, 
                estrutura dos órgãos de direção e canais de atendimento aos munícipes.
              </p>
            </div>

            {/* Right: The TWO buttons requested by the user */}
            <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center justify-center gap-3 shrink-0">
              <Button 
                id="hero-explore-btn"
                variant="secondary" 
                onClick={() => navigate('/administracao')}
                className="w-full sm:w-auto text-xs sm:text-sm py-3 px-6 shadow-md hover:shadow-lg font-bold gap-2 text-white bg-[#F5A623] hover:bg-[#d9820f] border-none"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>Conhecer a Administração</span>
              </Button>

              <Button 
                id="hero-contact-btn"
                variant="outline" 
                onClick={() => navigate('/contactos')}
                className="w-full sm:w-auto text-xs sm:text-sm py-3 px-6 border-2 border-[#1054A3] text-[#1054A3] hover:bg-[#1054A3] hover:text-white font-bold gap-2 transition-all"
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span>Contactar Administração</span>
              </Button>
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
