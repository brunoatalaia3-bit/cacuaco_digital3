import React, { useState, useEffect } from 'react';
import { 
  Wheat, Landmark, Sparkles, Phone, Mail, MapPin, Clock, 
  Calendar, CheckCircle2, ArrowRight, FileText, Check,
  Fish, Award, HelpingHand, Sprout, Filter, AlertCircle, Star
} from 'lucide-react';
import { 
  DirecaoAgriculturaData, 
  getStoredAgricultura, 
  ProgramaAgriculturaItem, 
  ApoioAgriculturaItem,
  AvisoAgriculturaItem
} from '../data/municipalStore';

export const AgriculturaPublicSection: React.FC = () => {
  const [data, setData] = useState<DirecaoAgriculturaData>(getStoredAgricultura());
  const [activeTab, setActiveTab] = useState<'sobre' | 'programas' | 'apoios' | 'avisos' | 'contactos'>('sobre');
  const [filtroSetor, setFiltroSetor] = useState<string>('todos');

  useEffect(() => {
    const handleStorage = () => {
      setData(getStoredAgricultura());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const programasFiltrados = data.programas.filter(prog => {
    if (filtroSetor === 'todos') return true;
    return prog.setor === filtroSetor;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Navegação por Abas Simplificadas */}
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
            <span>Sobre o Setor</span>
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
            <Sprout className="w-3.5 h-3.5" />
            <span>Programas e Iniciativas</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeTab === 'programas' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {data.programas.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('apoios')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'apoios'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <HelpingHand className="w-3.5 h-3.5" />
            <span>Apoios e Oportunidades</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeTab === 'apoios' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {data.apoios.length}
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
            <span>Notícias & Avisos</span>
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
          Apoio ao Produtor • Mulenvos & Zona Costeira de Cacuaco Sede
        </span>
      </div>

      {/* 1. ABA: SOBRE A AGRICULTURA, PECUÁRIA E PESCAS */}
      {activeTab === 'sobre' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F52BA] bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100">
                Fomento Agropecuário e Pescas
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-2">
                Produção Alimentar e Sustentabilidade no Município de Cacuaco
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                {data.missao}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-3 flex items-center gap-2">
                <Wheat className="w-4 h-4 text-[#0F52BA]" />
                <span>Principais Potencialidades e Eixos Produtivos:</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {data.potencialidades.map((pot, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 bg-white border border-slate-200 p-3 rounded-xl shadow-2xs">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-xs text-slate-700 font-medium leading-relaxed">{pot}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <MapPin className="w-4 h-4 text-[#0F52BA]" />
                <span>Localização Operacional</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.localizacao}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Clock className="w-4 h-4 text-[#0F52BA]" />
                <span>Horário de Atendimento</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.horarioAtendimento}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Phone className="w-4 h-4 text-[#0F52BA]" />
                <span>Linha de Apoio ao Agricultor</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.telefone}</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. ABA: PROGRAMAS E INICIATIVAS */}
      {activeTab === 'programas' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
            <div>
              <h4 className="text-xs font-bold text-slate-900">Programas Municipais de Fomento</h4>
              <p className="text-[11px] text-slate-500">Iniciativas para apoio à produção familiar, cooperativas camponesas e comunidades pesqueiras.</p>
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filtroSetor}
                onChange={(e) => setFiltroSetor(e.target.value)}
                className="bg-white border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0F52BA]"
              >
                <option value="todos">Todos os Setores</option>
                <option value="Agricultura">Agricultura</option>
                <option value="Pecuária">Pecuária</option>
                <option value="Pescas">Pescas</option>
                <option value="Capacitação">Capacitação</option>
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
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {prog.setor}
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
              <p className="text-xs text-slate-500">Nenhum programa encontrado para o setor selecionado.</p>
            </div>
          )}
        </div>
      )}

      {/* 3. ABA: APOIOS E OPORTUNIDADES */}
      {activeTab === 'apoios' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.apoios.map((apoio) => (
              <div 
                key={apoio.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-[#0F52BA] border border-blue-100">
                    {apoio.tipo}
                  </span>

                  <h5 className="text-xs font-bold text-slate-900 leading-snug">
                    {apoio.titulo}
                  </h5>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p><strong>Requisitos:</strong> {apoio.requisitos}</p>
                    <p><strong>Prazo:</strong> <span className="text-emerald-700 font-semibold">{apoio.prazo}</span></p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 bg-slate-50/70 p-3 rounded-xl">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block mb-0.5">Como Ter Acesso:</span>
                  <p className="text-xs text-slate-700 font-medium leading-relaxed">{apoio.comoAceder}</p>
                </div>
              </div>
            ))}
          </div>

          {data.apoios.length === 0 && (
            <div className="bg-slate-50 border border-dashed border-slate-300 p-8 text-center rounded-2xl">
              <p className="text-xs text-slate-500">Não existem oportunidades ou apoios ativos no momento.</p>
            </div>
          )}
        </div>
      )}

      {/* 4. ABA: NOTÍCIAS & AVISOS */}
      {activeTab === 'avisos' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.avisos.map((aviso) => (
              <div 
                key={aviso.id}
                className={`p-5 rounded-2xl border transition-all ${
                  aviso.destaque 
                    ? 'bg-emerald-50/40 border-emerald-200' 
                    : 'bg-white border-slate-200 shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                        Informativo Setorial
                      </span>
                      {aviso.destaque && (
                        <span className="text-[10px] font-extrabold text-emerald-700 inline-flex items-center gap-1">
                          <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                          <span>Destaque</span>
                        </span>
                      )}
                    </div>
                    <h5 className="text-xs font-bold text-slate-900">
                      {aviso.titulo}
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed pt-1">
                      {aviso.resumo}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap">
                    {aviso.data}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {data.avisos.length === 0 && (
            <div className="bg-slate-50 border border-dashed border-slate-300 p-8 text-center rounded-2xl">
              <p className="text-xs text-slate-500">Nenhum aviso ou notícia registada para a Agricultura e Pescas.</p>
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
              <span>Gabinete de Atendimento e Extensão Rural</span>
            </h4>
            
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">Telefone do Apoio ao Produtor</span>
                <p className="text-slate-900 font-bold text-sm">{data.telefone}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">E-mail Oficial</span>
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
                <span>Polo de Apoio ao Camponês e Pescador</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Técnicos agrónomos e veterinários estão disponíveis para visitas de assistência técnica gratuita às cooperativas e explorações agrícolas do município de Cacuaco.
              </p>
              
              <div className="space-y-1.5 text-xs text-slate-700 font-medium pt-2 border-t border-slate-100">
                <p><strong>Polo Principal:</strong> {data.localizacao}</p>
                <p><strong>Responsável:</strong> {data.responsavel}</p>
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-[11px] text-emerald-900 leading-relaxed">
              <strong>Brigada de Pesca:</strong> Apoio direto aos pescadores na praia de Cacuaco para legalização de embarcações e materiais de salvamento náutico.
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
