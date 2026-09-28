import React, { useEffect, useState } from 'react';
import { Landmark, Compass, MapPin, Users, History, Anchor, Store } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { SectionTitle } from '../components/SectionTitle';
import { StatisticCard } from '../components/StatisticCard';
import { getSobreData, SobreData, getDynamicStatistics } from '../data/municipalStore';
import { StatisticItem } from '../types';

export const Sobre: React.FC = () => {
  const [sobreData, setSobreData] = useState<SobreData>(getSobreData());
  const [statistics, setStatistics] = useState<StatisticItem[]>(() => getDynamicStatistics());

  useEffect(() => {
    window.scrollTo(0, 0);

    const handleDataChange = () => {
      setSobreData(getSobreData());
      setStatistics(getDynamicStatistics());
    };
    window.addEventListener('municipal_data_changed', handleDataChange);
    window.addEventListener('municipal_statistics_changed', handleDataChange);
    window.addEventListener('municipal_health_changed', handleDataChange);
    window.addEventListener('municipal_schools_changed', handleDataChange);
    window.addEventListener('municipal_direcoes_entidades_changed', handleDataChange);
    window.addEventListener('municipal_protocolos_changed', handleDataChange);
    return () => {
      window.removeEventListener('municipal_data_changed', handleDataChange);
      window.removeEventListener('municipal_statistics_changed', handleDataChange);
      window.removeEventListener('municipal_health_changed', handleDataChange);
      window.removeEventListener('municipal_schools_changed', handleDataChange);
      window.removeEventListener('municipal_direcoes_entidades_changed', handleDataChange);
      window.removeEventListener('municipal_protocolos_changed', handleDataChange);
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-10 animate-in fade-in duration-200">
      
      {/* Breadcrumb */}
      <Breadcrumb 
        items={[
          { label: 'Sobre o Município', path: '/sobre' }
        ]} 
      />

      {/* Header / Title */}
      <SectionTitle 
        title="Sobre o Município do Cacuaco" 
        subtitle={sobreData.subtitulo || "Conheça a história, a geografia, os distritos urbanos e a rica identidade cultural que definem um dos maiores municípios de Angola."}
      />

      {/* Intro section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* Left column: Description of the city */}
        <div className="lg:col-span-8 bg-white border border-[#DEE2E6] rounded-xl p-6 md:p-8 space-y-6 flex flex-col justify-between shadow-xs">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#1054A3]/10 text-[#1054A3] text-[10px] font-bold uppercase tracking-wider rounded-full">
              <Landmark className="w-3.5 h-3.5" />
              <span>Identidade Territorial</span>
            </div>
            <h3 className="font-sans font-bold text-lg md:text-xl text-[#212529] tracking-tight">
              {sobreData.titulo}
            </h3>
            <div className="text-xs text-[#5C677D] leading-relaxed space-y-3 font-medium">
              {sobreData.historiaParagraph1 && <p>{sobreData.historiaParagraph1}</p>}
              {sobreData.historiaParagraph2 && <p>{sobreData.historiaParagraph2}</p>}
              {sobreData.historiaParagraph3 && <p>{sobreData.historiaParagraph3}</p>}
            </div>
          </div>

          {sobreData.citacao && (
            <div className="border-t border-slate-100 pt-6">
              <blockquote className="border-l-4 border-[#F5A623] pl-4 py-1 bg-amber-50/50 rounded-r text-xs font-semibold text-[#1054A3] italic">
                "{sobreData.citacao}"
              </blockquote>
            </div>
          )}
        </div>

        {/* Right column: Highlights and quick specs */}
        <div className="lg:col-span-4 bg-slate-50 border border-[#DEE2E6] rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h4 className="font-sans font-bold text-xs text-[#1054A3] uppercase tracking-wider">Informações Geográficas</h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-bold text-[#5C677D] uppercase tracking-wider">Localização</p>
                  <p className="text-xs font-semibold text-[#212529]">{sobreData.localizacao}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Anchor className="w-4 h-4 text-[#1054A3] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-bold text-[#5C677D] uppercase tracking-wider">Recursos Principais</p>
                  <p className="text-xs font-semibold text-[#212529]">{sobreData.recursos}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-bold text-[#5C677D] uppercase tracking-wider">Divisão Administrativa</p>
                  <p className="text-xs font-semibold text-[#212529]">{sobreData.divisao}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Core values block */}
          <div className="bg-[#1054A3] text-white rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-1.5">
              <History className="w-4 h-4 text-amber-400" />
              <p className="text-[10px] font-bold uppercase tracking-wider">Valores Fundamentais</p>
            </div>
            <p className="text-[11px] leading-relaxed opacity-90 font-medium">
              {sobreData.valores}
            </p>
          </div>
        </div>

      </div>

      {/* Distritos Urbanos section */}
      <section className="space-y-6">
        <div className="border-b border-slate-200 pb-2">
          <h3 className="font-sans font-bold text-sm text-[#1054A3] uppercase tracking-wider flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#F5A623]" />
            Distritos Urbanos e Comunidades do Cacuaco
          </h3>
          <p className="text-xs text-[#5C677D] mt-1">Conheça as especificidades e vocações territoriais de cada área do município.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {sobreData.distritos.map((distrito, idx) => (
            <div 
              key={distrito.id || idx}
              className="bg-white border border-[#DEE2E6] rounded-xl p-6 hover:shadow-xs hover:border-[#1054A3]/30 transition-all duration-150 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1054A3]/10 text-[#1054A3] text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <h4 className="font-sans font-extrabold text-sm text-[#212529] tracking-tight">
                    {distrito.name}
                  </h4>
                </div>
                <p className="text-xs text-[#5C677D] leading-relaxed font-medium">
                  {distrito.desc}
                </p>
              </div>

              {distrito.features && distrito.features.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {distrito.features.map((feat, fIdx) => (
                    <span 
                      key={fIdx}
                      className="px-2.5 py-1 bg-slate-100 text-[#1054A3] text-[10px] font-bold rounded-full"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Statistics Row (using statisticsList) */}
      <section className="space-y-6">
        <div className="border-b border-slate-200 pb-2">
          <h3 className="font-sans font-bold text-sm text-[#1054A3] uppercase tracking-wider flex items-center gap-2">
            <Store className="w-5 h-5 text-emerald-600" />
            Infraestruturas e Serviços em Destaque
          </h3>
          <p className="text-xs text-[#5C677D] mt-1">Dados reais de atendimento e rede de apoio público municipal.</p>
        </div>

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

    </div>
  );
};
