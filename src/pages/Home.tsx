import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calendar, Tag, BookOpen, X, Newspaper, ShieldAlert, Building2, Users } from 'lucide-react';
import { AdminHeroSlider } from '../components/AdminHeroSlider';
import { NewsCard } from '../components/NewsCard';
import { StatisticCard } from '../components/StatisticCard';
import { SectionTitle } from '../components/SectionTitle';
import { getStoredAlerts, getStoredNews, getDynamicStatistics, ExtendedNewsItem, ExtendedAlertItem, syncStatisticsFromApi } from '../data/municipalStore';
import { apiListarNoticias, apiGetEstatisticas } from '../services/apiConfig';
import { StatisticItem } from '../types';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [alerts, setAlerts] = useState<ExtendedAlertItem[]>([]);
  const [news, setNews] = useState<ExtendedNewsItem[]>(() => getStoredNews(false));
  const [statistics, setStatistics] = useState<StatisticItem[]>(() => getDynamicStatistics());
  const [showAllNews, setShowAllNews] = useState(false);

  const newsId = searchParams.get('newsId');
  const selectedNews = newsId ? news.find(n => n.id === newsId) : null;

  const handleCloseNewsModal = () => {
    setSearchParams(params => {
      params.delete('newsId');
      return params;
    });
  };

  const loadNoticiasDiretoDaApi = async () => {
    const local = getStoredNews(false);
    if (local && local.length > 0) {
      setNews(local);
    }
    try {
      const res = await apiListarNoticias(1, 20);
      if (res && res.itens && Array.isArray(res.itens) && res.itens.length > 0) {
        const mapped: ExtendedNewsItem[] = res.itens.map((n: any) => {
          let img = n.imagem || '';
          if (img && !img.startsWith('http') && !img.startsWith('/')) {
            img = `https://cacuaco.gt.tc/${img.replace(/^\/+/, '')}`;
          }
          return {
            id: String(n.id),
            title: n.titulo,
            summary: n.resumo || '',
            content: n.conteudo || n.resumo || '',
            category: n.categoria || 'Institucional',
            image: img || '/src/assets/images/adm_fernando_joao_1783077231745.webp',
            imageUrl: img,
            date: n.data_publicacao || new Date().toISOString().split('T')[0],
            featured: Boolean(n.destaque),
            author: n.autor || 'Gabinete de Comunicação Social e Imprensa',
            status: 'Publicado',
            views: 142
          };
        });
        setNews(mapped);
      } else {
        setNews(getStoredNews(false));
      }
    } catch {
      setNews(getStoredNews(false));
    }
  };

  const loadData = () => {
    setAlerts(getStoredAlerts(false));
    setNews(getStoredNews(false));
    setStatistics(getDynamicStatistics());
  };

  const refreshStatistics = () => {
    setStatistics(getDynamicStatistics());
  };

  useEffect(() => {
    loadData();
    loadNoticiasDiretoDaApi();
    syncStatisticsFromApi();
    window.addEventListener('municipal_news_changed', loadData);
    window.addEventListener('municipal_alerts_changed', loadData);
    window.addEventListener('municipal_data_changed', loadData);
    window.addEventListener('municipal_statistics_changed', refreshStatistics);
    window.addEventListener('municipal_health_changed', refreshStatistics);
    window.addEventListener('municipal_schools_changed', refreshStatistics);
    window.addEventListener('municipal_direcoes_entidades_changed', refreshStatistics);
    window.addEventListener('municipal_protocolos_changed', refreshStatistics);
    return () => {
      window.removeEventListener('municipal_news_changed', loadData);
      window.removeEventListener('municipal_alerts_changed', loadData);
      window.removeEventListener('municipal_data_changed', loadData);
      window.removeEventListener('municipal_statistics_changed', refreshStatistics);
      window.removeEventListener('municipal_health_changed', refreshStatistics);
      window.removeEventListener('municipal_schools_changed', refreshStatistics);
      window.removeEventListener('municipal_direcoes_entidades_changed', refreshStatistics);
      window.removeEventListener('municipal_protocolos_changed', refreshStatistics);
    };
  }, []);

  return (
    <div className="space-y-16 pb-16 animate-in fade-in duration-300">
      
      {/* 1. Hero Showcase: Rotating Administration Photographs & Discovery Card */}
      <AdminHeroSlider />

      {/* 2. Municipal Alert notice banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="bg-white rounded-lg shadow-md border border-[#DEE2E6] overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Alert Header */}
          <div className="bg-[#1054A3] text-white p-4 md:col-span-3 flex items-center gap-3 md:flex-col md:justify-center md:text-center shrink-0">
            <div className="p-2 bg-white/10 rounded-full">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-blue-200">Avisos e Alertas</p>
              <p className="font-bold text-xs">Informação de Utilidade Pública</p>
            </div>
          </div>
          
          {/* Alert Content Sliding/Scrolling */}
          <div className="p-5 md:col-span-9 flex flex-col justify-between space-y-2">
            {alerts.length > 0 ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-bold uppercase px-2 py-0.5 bg-red-100 text-red-600 rounded">Urgente</span>
                  <span className="text-[10px] text-[#5C677D] font-bold">{alerts[0].date}</span>
                </div>
                <h3 className="font-sans font-bold text-sm text-[#212529] tracking-tight">{alerts[0].title}</h3>
                <p className="text-xs text-[#5C677D] leading-relaxed line-clamp-2">{alerts[0].content}</p>
                <div className="pt-2">
                  <Link 
                    id="view-alert-link"
                    to="/contactos" 
                    className="text-xs font-bold text-[#1054A3] hover:underline flex items-center gap-1"
                  >
                    Contactar Atendimento Municipal <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#5C677D] italic">Nenhum alerta ativo de momento.</p>
            )}
          </div>
        </div>
      </section>

      {/* 3. Statistics Area */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <SectionTitle 
          title="O Cacuaco em Números" 
          subtitle="A evolução constante do nosso município e os indicadores dos nossos serviços comunitários ativos."
          centered={true}
        />

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
          {statistics.map((stat, idx) => (
            <StatisticCard 
              key={idx}
              count={stat.count}
              label={stat.label}
              iconName={stat.iconName}
            />
          ))}
        </div>
      </section>

      {/* 4. Latest News (Notícias) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <SectionTitle 
            title="Últimas Notícias e Editais" 
            subtitle="Acompanhe as últimas publicações, decisões oficiais e comunicados à imprensa da Administração de Cacuaco."
          />
          {news.length > 3 && (
            <button 
              id="view-all-news-link"
              onClick={() => {
                setShowAllNews(!showAllNews);
                setTimeout(() => {
                  const element = document.getElementById('home-news-container');
                  element?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }}
              className="text-xs font-bold text-[#1054A3] hover:underline flex items-center gap-1 shrink-0 self-start cursor-pointer bg-transparent border-none outline-none"
            >
              {showAllNews ? 'Ver Menos Notícias' : 'Ver Todas Notícias'}
            </button>
          )}
        </div>

        {news.length > 0 ? (
          <div id="home-news-container" className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(showAllNews ? news : news.slice(0, 3)).map((item) => (
              <NewsCard 
                key={item.id}
                item={item}
              />
            ))}
          </div>
        ) : (
          <div id="home-no-news-box" className="bg-white border border-slate-200 border-t-4 border-t-[#0F52BA] rounded-2xl p-8 sm:p-10 text-center flex flex-col items-center justify-center space-y-4 shadow-xs">
            <div className="w-14 h-14 bg-[#0F52BA] text-white rounded-2xl flex items-center justify-center shadow-xs">
              <Newspaper className="w-7 h-7 text-amber-400" />
            </div>
            <div className="space-y-1.5 max-w-lg">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0F52BA]">Portal de Notícias e Editais</p>
              <h4 className="text-base font-bold text-[#212529]">Sem Notícias Publicadas no Momento</h4>
              <p className="text-xs text-[#5C677D] leading-relaxed">
                Não existem notícias, comunicados ou editais ativos no momento. Quando a Administração Municipal publicar novos informativos ou notas oficiais, eles serão apresentados aqui em tempo real.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 7. Institutional CTA Call Out */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#1054A3] text-white rounded-xl p-8 md:p-12 text-center relative overflow-hidden shadow-md">
          {/* Decorative background shapes */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl"></div>

          <div className="relative max-w-2xl mx-auto space-y-4">
            <h2 className="text-xl md:text-2xl font-bold font-sans tracking-tight">Precisa de esclarecer alguma dúvida?</h2>
            <p className="text-xs md:text-sm text-blue-100/90 leading-relaxed font-medium">
              A nossa equipa de apoio ao munícipe e as repartições administrativas estão prontas para auxiliar nas suas solicitações de matrículas, licenciamento ou suporte comunitário.
            </p>
            <div className="pt-4">
              <Link 
                id="cta-contact-link"
                to="/contactos" 
                className="inline-flex items-center justify-center px-6 py-3 bg-[#F5A623] hover:bg-amber-600 text-white rounded-md text-xs font-bold tracking-wider uppercase transition-colors shadow-xs"
              >
                Falar Connosco Presencial ou Online
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Central News Detail Modal */}
      {selectedNews && (
        <div id={`news-modal-${selectedNews.id}`} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs transition-opacity" onClick={handleCloseNewsModal}>
          <div 
            id={`news-modal-content-${selectedNews.id}`}
            className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden border border-[#DEE2E6] flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="relative bg-gradient-to-r from-[#0A3261] to-[#1054A3] p-6 text-white shrink-0">
              <button 
                id={`close-news-modal-${selectedNews.id}`}
                onClick={handleCloseNewsModal}
                className="absolute top-4 right-4 p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              
              <div className="space-y-2 pr-8">
                <span className="bg-[#F5A623] text-white text-[9px] font-bold px-2.5 py-0.5 rounded uppercase tracking-wider inline-block">
                  {selectedNews.category}
                </span>
                <h2 className="text-sm sm:text-base font-bold leading-tight font-sans text-white">
                  {selectedNews.title}
                </h2>
              </div>
            </div>

            {/* Modal Body Scroll */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {selectedNews.image && (
                <div className="rounded-xl overflow-hidden border border-slate-200 shadow-xs max-h-72 w-full bg-slate-100">
                  <img 
                    src={selectedNews.image} 
                    alt={selectedNews.title} 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover" 
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/IMG-20260703-WA0032.webp';
                    }}
                  />
                </div>
              )}

              <div className="flex items-center gap-2 text-xs text-[#5C677D] font-semibold border-b border-slate-100 pb-3">
                <Calendar className="w-3.5 h-3.5 text-[#1054A3]" />
                <span>Publicado em {selectedNews.date}</span>
                <span className="opacity-30">|</span>
                <Tag className="w-3.5 h-3.5 text-[#1054A3]" />
                <span>Administração Municipal de Cacuaco</span>
              </div>

              {/* Summary quote */}
              <div className="border-l-4 border-amber-500 pl-4 py-1.5 text-xs font-semibold text-[#1054A3] bg-amber-50/50 rounded-r">
                {selectedNews.summary}
              </div>

              {/* Main Content paragraphs */}
              <div className="text-xs text-[#212529] leading-relaxed space-y-3 font-medium">
                {selectedNews.content.split('\n\n').map((para: string, pIdx: number) => (
                  <p key={pIdx}>{para}</p>
                ))}
              </div>

              {/* Official notice seal */}
              <div className="pt-6 border-t border-slate-100 flex flex-col items-center text-center text-[10px] text-[#5C677D] font-medium space-y-1">
                <BookOpen className="w-6 h-6 text-[#1054A3]/40 mb-1" />
                <p className="uppercase tracking-wider font-bold text-[#1054A3]">Administração Municipal de Cacuaco</p>
                <p>Gabinete de Comunicação Institucional e Imprensa</p>
                <p className="text-slate-400">Portal Oficial dos Serviços Municipais</p>
              </div>
            </div>

            {/* Modal Footer Controls */}
            <div className="px-6 py-4 bg-slate-50 border-t border-[#DEE2E6] flex justify-end shrink-0">
              <button
                id={`close-news-modal-footer-${selectedNews.id}`}
                onClick={handleCloseNewsModal}
                className="px-4 py-2 bg-white border border-[#DEE2E6] text-xs font-bold text-[#5C677D] hover:bg-slate-100 rounded-md transition-all cursor-pointer"
              >
                Fechar Artigo
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
