import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, Landmark, Phone, Mail, MapPin, Clock, 
  Calendar, CheckCircle2, AlertTriangle, FileText, 
  Shield, Check, Search, Filter, AlertCircle, MessageSquare
} from 'lucide-react';
import { 
  DirecaoFiscalizacaoData, 
  getStoredFiscalizacao, 
  AcaoFiscalizacaoItem, 
  AvisoFiscalizacaoItem 
} from '../data/municipalStore';

export const FiscalizacaoPublicSection: React.FC = () => {
  const [data, setData] = useState<DirecaoFiscalizacaoData>(getStoredFiscalizacao());
  const [activeTab, setActiveTab] = useState<'sobre' | 'acoes' | 'avisos' | 'contactos'>('sobre');
  const [filtroTipo, setFiltroTipo] = useState<string>('todos');

  useEffect(() => {
    // Sincronizar com armazenamento
    const handleStorage = () => {
      setData(getStoredFiscalizacao());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const acoesFiltradas = data.acoes.filter(acao => {
    if (filtroTipo === 'todos') return true;
    return acao.tipo === filtroTipo;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Navegação Simplificada em Abas */}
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
            <span>Sobre a Fiscalização</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('acoes')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'acoes'
                ? 'bg-[#0F52BA] text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Ações de Fiscalização</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
              activeTab === 'acoes' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
              {data.acoes.length}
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
            <span>Avisos & Editais</span>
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
            <span>Contactos & Denúncias</span>
          </button>
        </div>

        <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline-block">
          Atendimento Oficial • Fiscalização Municipal
        </span>
      </div>

      {/* 1. ABA: SOBRE A FISCALIZAÇÃO */}
      {activeTab === 'sobre' && (
        <div className="space-y-6 animate-in fade-in duration-150">
          <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-5 sm:p-6 space-y-4">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#0F52BA] bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100">
                Missão e Competência
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-2">
                Fiscalização e Posturas Municipais de Cacuaco
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                {data.missao}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide mb-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F52BA]" />
                <span>Principais Competências Regulamentares:</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {data.competencias.map((comp, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 bg-white border border-slate-200 p-3 rounded-xl shadow-2xs">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-xs text-slate-700 font-medium leading-relaxed">{comp}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Cartões Rápidos de Informação */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Clock className="w-4 h-4 text-[#0F52BA]" />
                <span>Horário de Atendimento</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.horarioAtendimento}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <MapPin className="w-4 h-4 text-[#0F52BA]" />
                <span>Localização</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.localizacao}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-1.5">
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
                <Phone className="w-4 h-4 text-[#0F52BA]" />
                <span>Linha Direta de Denúncias</span>
              </div>
              <p className="text-xs font-bold text-slate-900">{data.telefoneDenuncias}</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. ABA: AÇÕES DE FISCALIZAÇÃO */}
      {activeTab === 'acoes' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
            <div>
              <h4 className="text-xs font-bold text-slate-900">Ações e Operações no Terreno</h4>
              <p className="text-[11px] text-slate-500">Acompanhe as principais ações de ordenamento e fiscalização nos distritos de Cacuaco.</p>
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value)}
                className="bg-white border border-slate-200 text-slate-700 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0F52BA]"
              >
                <option value="todos">Todos os Tipos</option>
                <option value="Comércio">Comércio</option>
                <option value="Obras e Urbanismo">Obras e Urbanismo</option>
                <option value="Saneamento e Espaço Público">Saneamento</option>
                <option value="Segurança Comunitária">Segurança Comunitária</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {acoesFiltradas.map((acao) => (
              <div 
                key={acao.id} 
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-5 shadow-2xs space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-[#0F52BA] border border-blue-100">
                      {acao.tipo}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      acao.estado === 'Concluída' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : acao.estado === 'Em Curso'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {acao.estado}
                    </span>
                  </div>

                  <h5 className="text-xs font-bold text-slate-900 leading-snug">
                    {acao.titulo}
                  </h5>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {acao.resumo}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {acao.distrito}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    {acao.data}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {acoesFiltradas.length === 0 && (
            <div className="bg-slate-50 border border-dashed border-slate-300 p-8 text-center rounded-2xl">
              <p className="text-xs text-slate-500">Nenhuma ação de fiscalização registada para o filtro selecionado.</p>
            </div>
          )}
        </div>
      )}

      {/* 3. ABA: AVISOS E EDITAIS */}
      {activeTab === 'avisos' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="grid grid-cols-1 gap-4">
            {data.avisos.map((aviso) => (
              <div 
                key={aviso.id}
                className={`p-5 rounded-2xl border transition-all ${
                  aviso.urgente 
                    ? 'bg-rose-50/40 border-rose-200' 
                    : 'bg-white border-slate-200 shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        aviso.urgente 
                          ? 'bg-rose-100 text-rose-800' 
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {aviso.categoria}
                      </span>
                      {aviso.urgente && (
                        <span className="text-[10px] font-extrabold text-rose-700 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" />
                          Urgente / Prazo em Vigor
                        </span>
                      )}
                    </div>
                    <h5 className="text-sm font-bold text-slate-900">
                      {aviso.titulo}
                    </h5>
                    <p className="text-xs text-slate-600 leading-relaxed pt-1">
                      {aviso.conteudo}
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
              <p className="text-xs text-slate-500">Não existem avisos ou editais pendentes de publicação.</p>
            </div>
          )}
        </div>
      )}

      {/* 4. ABA: CONTACTOS & DENÚNCIAS */}
      {activeTab === 'contactos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#0F52BA]" />
              <span>Canais de Atendimento e Contacto</span>
            </h4>
            
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">Telefone Geral</span>
                <p className="text-slate-900 font-bold text-sm">{data.telefone}</p>
              </div>

              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 space-y-1">
                <span className="text-[10px] font-bold uppercase text-[#0F52BA]">Linha Direta de Denúncias</span>
                <p className="text-[#0F52BA] font-extrabold text-sm">{data.telefoneDenuncias}</p>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-500">E-mail Oficial</span>
                <p className="text-slate-900 font-bold">{data.email}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#0F52BA]" />
                <span>Gabinete de Atendimento ao Munícipe</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Para esclarecimento de dúvidas sobre licenças de ocupação, regularização de publicidade exterior ou denúncias de infrações urbanísticas, dirija-se presencialmente ao nosso gabinete.
              </p>
              
              <div className="space-y-1.5 text-xs text-slate-700 font-medium pt-2 border-t border-slate-100">
                <p><strong>Endereço:</strong> {data.localizacao}</p>
                <p><strong>Horário:</strong> {data.horarioAtendimento}</p>
                <p><strong>Responsável:</strong> {data.responsavel}</p>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-800 leading-relaxed">
              <strong>Nota:</strong> As denúncias de obras clandestinas e ocupações anárquicas podem ser feitas com total garantia de confidencialidade.
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
