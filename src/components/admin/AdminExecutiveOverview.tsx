import React from 'react';
import { 
  Building2, GraduationCap, HeartPulse, FileText, 
  MapPin, ChevronRight, Activity, Layers, ArrowUpRight
} from 'lucide-react';
import { getStoredProtocols, getStoredSchools, getStoredHealthFacilities, getStoredComunicadosInstitucionais } from '../../data/municipalStore';

interface AdminExecutiveOverviewProps {
  onNavigateToTab?: (tab: string, subTab?: string) => void;
  onShowFeedback?: (msg: string) => void;
}

export const AdminExecutiveOverview: React.FC<AdminExecutiveOverviewProps> = ({
  onNavigateToTab
}) => {
  const protocols = getStoredProtocols();
  const schools = getStoredSchools();
  const healthList = getStoredHealthFacilities();
  const comunicados = getStoredComunicadosInstitucionais();

  const totalSchools = schools.length > 0 ? schools.length : 45;
  const totalHealth = healthList.length > 0 ? healthList.length : 18;
  const totalDocs = comunicados.length + protocols.length;

  return (
    <div className="space-y-5 animate-in fade-in duration-150">

      {/* 1. CABEÇALHO SÓBRIO E EXECUTIVO */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Administração Municipal de Cacuaco
            </span>
            <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Gabinete do Administrador Municipal
            </h1>
            <p className="text-xs text-slate-500">
              Supervisão central do município, acompanhamento das direções tutelares e documentação oficial.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <div className="text-right px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-[10px] text-slate-500 uppercase block font-bold">
                Território de Cacuaco
              </span>
              <p className="text-xs font-bold text-slate-900">
                4 Distritos & Comunas
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. INDICADORES CENTRAIS CONSOLIDADOS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Direções</span>
            <Building2 className="w-4 h-4 text-[#1054A3]" />
          </div>
          <p className="text-2xl font-black text-slate-900">10</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Órgãos de Gestão Municipal</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Rede Escolar</span>
            <GraduationCap className="w-4 h-4 text-[#1054A3]" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalSchools}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Escolas & Institutos</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Rede Sanitária</span>
            <HeartPulse className="w-4 h-4 text-[#1054A3]" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalHealth}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Hospitais & Centros</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase">Documentos & Atos</span>
            <FileText className="w-4 h-4 text-[#1054A3]" />
          </div>
          <p className="text-2xl font-black text-slate-900">{totalDocs || 42}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">Relatórios & Processos</p>
        </div>
      </div>

      {/* 3. DOIS ACESSOS EXECUTIVOS DIRETOS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Acesso às Direções Municipais */}
        <div 
          onClick={() => onNavigateToTab && onNavigateToTab('direcoes_admin')}
          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#1054A3] bg-blue-50 px-2 py-0.5 rounded">
                Aba Principal
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1054A3] transition-colors" />
            </div>

            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-[#1054A3] transition-colors">
              Direções Municipais & Unidades
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Consulte as 10 Direções organizadas por âmbito setorial. Aceda a cada Direção para visualizar titulares, escolas, hospitais, rotas e projetos sem barreiras.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#1054A3] mt-3">
            <span>Aceder ao Quadro de Direções</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>

        {/* Acesso aos Documentos & Relatórios */}
        <div 
          onClick={() => onNavigateToTab && onNavigateToTab('servicos', 'comunicados_direcao')}
          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs hover:border-[#1054A3] transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                Arquivo Oficial
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1054A3] transition-colors" />
            </div>

            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-[#1054A3] transition-colors">
              Documentos & Relatórios Oficiais
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Consulte relatórios periódicos, pareceres técnicos, ofícios e circulares de todas as direções municipais consolidados num único repositório.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#1054A3] mt-3">
            <span>Consultar Documentos & Protocolos</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* 4. ESTRUTURA DO TERRITÓRIO MUNICIPAL */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="border-b border-slate-100 pb-2">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#1054A3]" />
            <span>Divisão Territorial de Cacuaco</span>
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Articulação administrativa e geográfica das comunas e distritos urbanos do município.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { nome: 'Distrito Urbano da Vila Sede', sede: 'Edifício Central da Administração', foco: 'Sede administrativa, serviços centrais e comércio' },
            { nome: 'Distrito Urbano do Kikolo', sede: 'Posto Administrativo do Kikolo', foco: 'Polo comercial, mercados municipais e alta densidade' },
            { nome: 'Distrito dos Mulenvos de Cima', sede: 'Posto dos Mulenvos', foco: 'Áreas residenciais, expansão urbana e pequenas oficinas' },
            { nome: 'Comuna da Funda', sede: 'Administração Comunal da Funda', foco: 'Polos agrícolas, cooperativas, bacias e turismo natural' }
          ].map((dist, idx) => (
            <div key={idx} className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-1">
              <p className="text-xs font-bold text-slate-900">{dist.nome}</p>
              <p className="text-[11px] text-slate-600 font-medium">{dist.sede}</p>
              <p className="text-[10px] text-slate-500 leading-snug">{dist.foco}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
};
