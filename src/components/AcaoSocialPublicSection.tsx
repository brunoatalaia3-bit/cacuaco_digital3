import React, { useState, useEffect } from 'react';
import { 
  Heart, Sparkles, Landmark, Phone, Mail, MapPin, Clock, 
  Calendar, CheckCircle2, Trophy, Users, Palette, Check,
  AlertCircle, Filter, BookOpen, Music
} from 'lucide-react';
import { 
  DirecaoAcaoSocialData, 
  getStoredAcaoSocial, 
  ProgramaSocialItem, 
  AtividadeSocialItem,
  AvisoSocialItem
} from '../data/municipalStore';

export const AcaoSocialPublicSection: React.FC = () => {
  const [data, setData] = useState<DirecaoAcaoSocialData>(getStoredAcaoSocial());
  const [activeTab, setActiveTab] = useState<'sobre' | 'programas' | 'atividades' | 'avisos' | 'contactos'>('sobre');
  const [filtroArea, setFiltroArea] = useState<string>('todos');

  useEffect(() => {
    const handleStorage = () => {
      setData(getStoredAcaoSocial());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const programasFiltrados = data.programas.filter(prog => {
    if (filtroArea === 'todos') return true;
    return prog.area === filtroArea;
  });

  const atividadesFiltradas = data.atividades.filter(ativ => {
    if (filtroArea === 'todos') return true;
    return ativ.area === filtroArea;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Navegação por Abas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('sobre')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'sobre'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>Sobre a Direção</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('programas')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'programas'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Programas Comunitários</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeTab === 'programas' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {data.programas.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('atividades')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'atividades'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Atividades & Eventos</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeTab === 'atividades' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {data.atividades.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('avisos')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'avisos'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Avisos & Oportunidades</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeTab === 'avisos' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {data.avisos.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contactos')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'contactos'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Contactos</span>
          </button>
        </div>

        <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline-block">
          Complexo do Ndala Muleba • Ação Comunitária
        </span>
      </div>

      {/* 1. ABA: SOBRE A DIREÇÃO */}
      {activeTab === 'sobre' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F52BA] bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100">
                Desenvolvimento Humano e Comunitário
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-2">
                Ação Social, Cultura, Turismo, Juventude e Desportos
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                {data.missao}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0F52BA]" />
                <span>Eixos Integrados de Intervenção Municipal:</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {data.eixos.map((eixo, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 bg-white border border-slate-200 p-3 rounded-xl shadow-2xs">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-xs text-slate-700 font-medium leading-relaxed">{eixo}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <MapPin className="w-4 h-4 text-[#0F52BA]" />
                <span>Gabinete Central</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.localizacao}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Clock className="w-4 h-4 text-[#0F52BA]" />
                <span>Atendimento ao Cidadão</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.horarioAtendimento}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Phone className="w-4 h-4 text-[#0F52BA]" />
                <span>Telefone de Apoio Social</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.telefone}</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. ABA: PROGRAMAS COMUNITÁRIOS */}
      {activeTab === 'programas' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
            <div>
              <h4 className="text-xs font-bold text-slate-900">Programas de Impacto Social e Juventude</h4>
              <p className="text-[11px] text-slate-500">Iniciativas para apoio à terceira idade, capacitação jovem e dinamização desportiva.</p>
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filtroArea}
                onChange={(e) => setFiltroArea(e.target.value)}
                className="bg-white border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0F52BA]"
              >
                <option value="todos">Todas as Áreas</option>
                <option value="Ação Social">Ação Social</option>
                <option value="Juventude">Juventude</option>
                <option value="Desporto">Desporto</option>
                <option value="Cultura">Cultura</option>
                <option value="Turismo">Turismo</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {programasFiltrados.map((prog) => (
              <div 
                key={prog.id} 
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 shadow-2xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200">
                      {prog.area}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      prog.estado === 'Ativo' 
                        ? 'bg-blue-50 text-[#0F52BA]' 
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {prog.estado}
                    </span>
                  </div>

                  <h5 className="text-xs font-bold text-slate-900 leading-snug">
                    {prog.titulo}
                  </h5>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {prog.descricao}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">Público-Alvo:</span> {prog.publicoAlvo}
                </div>
              </div>
            ))}
          </div>

          {programasFiltrados.length === 0 && (
            <div className="bg-slate-50 border border-dashed border-slate-300 p-8 text-center rounded-2xl">
              <p className="text-xs text-slate-500">Nenhum programa encontrado para o filtro selecionado.</p>
            </div>
          )}
        </div>
      )}

      {/* 3. ABA: ATIVIDADES & EVENTOS */}
      {activeTab === 'atividades' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {atividadesFiltradas.map((ativ) => (
              <div 
                key={ativ.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 shadow-2xs space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-[#0F52BA] border border-blue-100">
                    {ativ.area}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {ativ.data}
                  </span>
                </div>

                <h5 className="text-xs font-bold text-slate-900">
                  {ativ.titulo}
                </h5>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {ativ.descricao}
                </p>

                <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#0F52BA] shrink-0" />
                  <span>{ativ.local}</span>
                </div>
              </div>
            ))}
          </div>

          {atividadesFiltradas.length === 0 && (
            <div className="bg-slate-50 border border-dashed border-slate-300 p-8 text-center rounded-2xl">
              <p className="text-xs text-slate-500">Nenhuma atividade cultural ou desportiva agendada no momento.</p>
            </div>
          )}
        </div>
      )}

      {/* 4. ABA: AVISOS & OPORTUNIDADES */}
      {activeTab === 'avisos' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.avisos.map((aviso) => (
              <div 
                key={aviso.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-50 text-purple-800">
                    {aviso.tipo}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {aviso.data}
                  </span>
                </div>

                <h5 className="text-xs font-bold text-slate-900">
                  {aviso.titulo}
                </h5>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {aviso.resumo}
                </p>
              </div>
            ))}
          </div>

          {data.avisos.length === 0 && (
            <div className="bg-slate-50 border border-dashed border-slate-300 p-8 text-center rounded-2xl">
              <p className="text-xs text-slate-500">Não existem avisos ou oportunidades comunitárias no momento.</p>
            </div>
          )}
        </div>
      )}

      {/* 5. ABA: CONTACTOS */}
      {activeTab === 'contactos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#0F52BA]" />
              <span>Balcão de Atendimento Social</span>
            </h4>
            
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">Telefone Geral</span>
                <p className="text-slate-900 font-bold text-sm">{data.telefone}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">E-mail de Contacto</span>
                <p className="text-slate-900 font-bold">{data.email}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">Horário de Funcionamento</span>
                <p className="text-slate-900 font-bold">{data.horarioAtendimento}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0F52BA]" />
                <span>Complexo Comunitário do Ndala Muleba</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                O Complexo concentra os serviços de atendimento a famílias vulneráveis, núcleos juvenis, salas de formação profissional e apoio a coletividades desportivas e culturais.
              </p>
              
              <div className="space-y-1.5 text-xs text-slate-700 font-medium pt-2 border-t border-slate-100">
                <p><strong>Localização:</strong> {data.localizacao}</p>
                <p><strong>Responsável:</strong> {data.responsavel}</p>
              </div>
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-[11px] text-purple-900 leading-relaxed">
              <strong>Atenção Comunitária:</strong> Atendimento prioritário para idosos, pessoas com mobilidade reduzida e famílias em situação de vulnerabilidade extrema.
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
