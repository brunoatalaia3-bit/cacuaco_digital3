import React, { useState, useEffect, useMemo } from 'react';
import { 
  Building2, GraduationCap, HeartPulse, Store, Utensils, Warehouse, 
  Search, MapPin, Phone, Mail, Clock, Eye, X, ChevronRight, Users, 
  Sparkles, ExternalLink, ShieldCheck, CheckCircle2, Filter
} from 'lucide-react';
import { InstituicaoMunicipal, CategoriaInstituicao } from '../types';
import { getStoredInstituicoes, getDefaultCategoryPhotos } from '../data/municipalStore';
import { getDefaultDirectorPhoto } from '../data/direcoesEntidadesData';

interface PublicInstituicoesCatalogProps {
  initialCategoria?: string;
}

export const PublicInstituicoesCatalog: React.FC<PublicInstituicoesCatalogProps> = ({ 
  initialCategoria = 'todas' 
}) => {
  const [instituicoes, setInstituicoes] = useState<InstituicaoMunicipal[]>([]);
  const [categoria, setCategoria] = useState<string>(initialCategoria);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [distritoFilter, setDistritoFilter] = useState<string>('todos');
  const [selectedInst, setSelectedInst] = useState<InstituicaoMunicipal | null>(null);

  useEffect(() => {
    const load = () => {
      setInstituicoes(getStoredInstituicoes());
    };
    load();
    window.addEventListener('municipal_instituicoes_changed', load);
    return () => {
      window.removeEventListener('municipal_instituicoes_changed', load);
    };
  }, []);

  const distritos = useMemo(() => {
    const setD = new Set<string>();
    instituicoes.forEach(i => {
      if (i.localizacao?.distrito) setD.add(i.localizacao.distrito);
    });
    return Array.from(setD).sort();
  }, [instituicoes]);

  const filtered = useMemo(() => {
    return instituicoes.filter(inst => {
      // Apenas instituições publicadas e ativas são exibidas no catálogo público
      if (inst.approval_status && inst.approval_status !== 'Publicado') return false;
      if (inst.status_operacional === 'Inativa' || (inst as any).status === 'Inativa' || (inst as any).status === 'Inativo' || (inst as any).ativo === false || (inst as any).ativo === 0) return false;

      // Filtro categoria
      if (categoria !== 'todas') {
        if (categoria === 'escola' && inst.categoria !== 'escola') return false;
        if (categoria === 'saude' && inst.categoria !== 'hospital' && inst.categoria !== 'posto_saude') return false;
        if (categoria === 'mercado' && inst.categoria !== 'mercado' && inst.categoria !== 'cantina') return false;
        if (categoria === 'outros' && (inst.categoria === 'escola' || inst.categoria === 'hospital' || inst.categoria === 'posto_saude' || inst.categoria === 'mercado' || inst.categoria === 'cantina')) return false;
      }

      // Filtro distrito
      if (distritoFilter !== 'todos' && inst.localizacao?.distrito !== distritoFilter) {
        return false;
      }

      // Pesquisa
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchName = inst.nome.toLowerCase().includes(q);
        const matchEnd = (inst.localizacao?.rua || '').toLowerCase().includes(q);
        const matchBairro = (inst.localizacao?.bairro || '').toLowerCase().includes(q);
        const matchDist = (inst.localizacao?.distrito || '').toLowerCase().includes(q);
        const matchSigla = (inst.sigla || '').toLowerCase().includes(q);
        const matchEsp = (inst.nivel_ensino_ou_especialidade || '').toLowerCase().includes(q);
        return matchName || matchEnd || matchBairro || matchDist || matchSigla || matchEsp;
      }

      return true;
    });
  }, [instituicoes, categoria, distritoFilter, searchTerm]);

  const getCategoryBadge = (cat: CategoriaInstituicao) => {
    switch (cat) {
      case 'escola':
        return { label: 'Educação / Escola', color: 'bg-blue-50 text-blue-700 border-blue-200', icon: GraduationCap };
      case 'hospital':
        return { label: 'Hospital Municipal', color: 'bg-rose-50 text-rose-700 border-rose-200', icon: HeartPulse };
      case 'posto_saude':
        return { label: 'Centro / Posto de Saúde', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: HeartPulse };
      case 'mercado':
        return { label: 'Mercado Municipal', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Store };
      case 'cantina':
        return { label: 'Comércio / Cantina', color: 'bg-orange-50 text-orange-700 border-orange-200', icon: Utensils };
      default:
        return { label: 'Equipamento Municipal', color: 'bg-slate-50 text-slate-700 border-slate-200', icon: Building2 };
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Seção */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#1054A3]" />
              <span>Catálogo de Instituições e Equipamentos Públicos</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Consulte a rede de escolas, unidades sanitárias, mercados e instalações municipais ao serviço dos cidadãos de Cacuaco.
            </p>
          </div>

          <div className="text-xs font-semibold px-3 py-1.5 bg-blue-50 text-[#1054A3] rounded-xl border border-blue-100 self-start md:self-auto">
            {filtered.length} {filtered.length === 1 ? 'instituição encontrada' : 'instituições encontradas'}
          </div>
        </div>

        {/* Barra de Filtros e Pesquisa */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
          {/* Campo de Pesquisa */}
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por nome, bairro ou serviço..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white"
            />
          </div>

          {/* Filtro por Categoria */}
          <div className="sm:col-span-3">
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white cursor-pointer"
            >
              <option value="todas">Todas as Categorias</option>
              <option value="escola">Escolas & Educação</option>
              <option value="saude">Saúde & Hospitais</option>
              <option value="mercado">Mercados & Comércio</option>
              <option value="outros">Outros Equipamentos</option>
            </select>
          </div>

          {/* Filtro por Distrito */}
          <div className="sm:col-span-3">
            <select
              value={distritoFilter}
              onChange={(e) => setDistritoFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white cursor-pointer"
            >
              <option value="todos">Todos os Distritos</option>
              {distritos.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grade de Instituições */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-700">Nenhuma instituição encontrada</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Não encontramos equipamentos municipais com os critérios selecionados. Tente ajustar o termo de pesquisa ou alterar o filtro de categoria.
          </p>
          <button
            type="button"
            onClick={() => { setSearchTerm(''); setCategoria('todas'); setDistritoFilter('todos'); }}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((inst) => {
            const badge = getCategoryBadge(inst.categoria);
            const Icon = badge.icon;
            const defaultPhotos = getDefaultCategoryPhotos(inst.categoria);
            const infraPhotos = (inst.imagens && inst.imagens.length >= 2) ? inst.imagens.slice(0, 2) : (inst.imagens && inst.imagens.length === 1 ? [inst.imagens[0], defaultPhotos[1]] : defaultPhotos);
            const directorFoto = inst.director?.fotoUrl || inst.director?.foto || inst.fotoUrl || inst.coordenadores?.[0]?.foto || getDefaultDirectorPhoto(0);
            const directorNome = inst.director?.nome || inst.responsavelNome || inst.coordenadores?.[0]?.nome || 'Director Nomeado';
            const directorCargo = inst.director?.cargo || inst.responsavelCargo || inst.coordenadores?.[0]?.cargo || 'Director da Instituição';

            return (
              <div
                key={inst.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-[#1054A3]/50 hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Fotografias da Infraestrutura (Mínimo 2 Fotos) */}
                  <div className="h-36 sm:h-40 w-full overflow-hidden relative bg-slate-100 grid grid-cols-2 gap-0.5">
                    <img
                      src={infraPhotos[0]}
                      alt={`${inst.nome} 1`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    <img
                      src={infraPhotos[1]}
                      alt={`${inst.nome} 2`}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    <div className="absolute top-2 left-2 z-10">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 shadow-xs bg-white/95 backdrop-blur-xs ${badge.color}`}>
                        <Icon className="w-3 h-3" />
                        <span>{badge.label}</span>
                      </span>
                    </div>
                    <div className="absolute bottom-1.5 right-1.5 z-10 bg-black/60 text-white text-[9px] font-bold px-1.5 py-0.5 rounded backdrop-blur-2xs">
                      2 fotos
                    </div>
                  </div>

                  {/* Conteúdo */}
                  <div className="p-4 space-y-2.5">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#1054A3] transition-colors leading-snug">
                      {inst.nome}
                    </h3>

                    {/* Localização */}
                    <div className="flex items-start gap-1.5 text-xs text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">
                        {inst.localizacao?.rua ? `${inst.localizacao.rua}, ` : ''}
                        {inst.localizacao?.bairro ? `${inst.localizacao.bairro}, ` : ''}
                        {inst.localizacao?.distrito}
                      </span>
                    </div>

                    {/* Contacto se houver */}
                    {inst.contactos?.telefone && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{inst.contactos.telefone}</span>
                      </div>
                    )}

                    {/* Especialidade ou Nível */}
                    {inst.nivel_ensino_ou_especialidade && (
                      <p className="text-[11px] text-slate-500 line-clamp-1 pt-1 border-t border-slate-100">
                        {inst.nivel_ensino_ou_especialidade}
                      </p>
                    )}

                    {/* Director da Instituição (Foto, Nome e Cargo) */}
                    <div className="flex items-center gap-2.5 pt-2 border-t border-slate-100">
                      <img 
                        src={directorFoto} 
                        alt={directorNome}
                        className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0 shadow-2xs"
                        onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[9px] uppercase font-bold text-slate-500 block leading-tight">Director:</span>
                        <p className="font-bold text-slate-900 text-xs truncate leading-tight">
                          {directorNome}
                        </p>
                        <p className="text-[10px] text-[#1054A3] font-semibold truncate leading-tight">
                          {directorCargo}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rodapé do Card */}
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500">
                    {inst.localizacao?.distrito || 'Cacuaco'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedInst(inst)}
                    className="text-xs font-bold text-[#1054A3] hover:text-[#0D4485] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Ver Detalhes</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalhes da Instituição */}
      {selectedInst && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-2xl rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            {/* Header Sticky */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 sticky top-0 z-10 bg-white">
              <div className="min-w-0 pr-3">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border inline-block mb-1 ${getCategoryBadge(selectedInst.categoria).color}`}>
                  {getCategoryBadge(selectedInst.categoria).label}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {selectedInst.nome}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInst(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 text-xs">
              {/* Galeria de Fotos da Infraestrutura (Mínimo 2 Fotos) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 uppercase text-[10px] tracking-wider">
                    Fotografias da Infraestrutura
                  </h4>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    Instalações Oficiais
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-2 gap-2">
                  {((selectedInst.imagens && selectedInst.imagens.length >= 2) 
                    ? selectedInst.imagens.slice(0, 2) 
                    : (selectedInst.imagens && selectedInst.imagens.length === 1 
                        ? [selectedInst.imagens[0], getDefaultCategoryPhotos(selectedInst.categoria)[1]] 
                        : getDefaultCategoryPhotos(selectedInst.categoria))
                  ).map((img, idx) => (
                    <div key={idx} className="h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                      <img
                        src={img}
                        alt={`${selectedInst.nome} - Foto ${idx + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Card Oficial do Director da Instituição */}
              <div className="bg-gradient-to-br from-slate-50 to-blue-50/50 p-4 rounded-xl border border-blue-100 flex items-center gap-3.5">
                <img 
                  src={selectedInst.director?.fotoUrl || selectedInst.director?.foto || selectedInst.fotoUrl || selectedInst.coordenadores?.[0]?.foto || getDefaultDirectorPhoto(0)} 
                  alt="Director"
                  className="w-14 h-14 rounded-full object-cover border-2 border-[#1054A3] shrink-0 shadow-xs"
                  onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                />
                <div className="min-w-0 flex-1">
                  <span className="inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-[#1054A3] text-white mb-1">
                    Director da Instituição
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 truncate">
                    {selectedInst.director?.nome || selectedInst.responsavelNome || selectedInst.coordenadores?.[0]?.nome || 'Director Nomeado'}
                  </h4>
                  <p className="text-xs text-[#1054A3] font-semibold">
                    {selectedInst.director?.cargo || selectedInst.responsavelCargo || selectedInst.coordenadores?.[0]?.cargo || 'Director da Instituição'}
                  </p>
                </div>
              </div>

              {/* Informações Básicas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Localização / Distrito</div>
                  <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                    <span>
                      {selectedInst.localizacao?.rua ? `${selectedInst.localizacao.rua}, ` : ''}
                      {selectedInst.localizacao?.bairro ? `${selectedInst.localizacao.bairro}, ` : ''}
                      {selectedInst.localizacao?.distrito}
                    </span>
                  </div>
                </div>

                {selectedInst.contactos?.telefone && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Contacto Telefónico</div>
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                      <a href={`tel:${selectedInst.contactos.telefone}`} className="hover:text-[#1054A3] transition-colors">
                        {selectedInst.contactos.telefone}
                      </a>
                    </div>
                  </div>
                )}

                {selectedInst.contactos?.email && (
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Correio Eletrónico</div>
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                      <a href={`mailto:${selectedInst.contactos.email}`} className="hover:text-[#1054A3] transition-colors">
                        {selectedInst.contactos.email}
                      </a>
                    </div>
                  </div>
                )}

                {selectedInst.contactos?.horario_atendimento && (
                  <div className="space-y-1 sm:col-span-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Horário de Funcionamento</div>
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>{selectedInst.contactos.horario_atendimento}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Cursos / Serviços ou Infraestruturas */}
              {selectedInst.cursos_ou_servicos && selectedInst.cursos_ou_servicos.length > 0 && (
                <div className="space-y-2 pt-1">
                  <h4 className="font-bold text-slate-800 uppercase text-[10px] tracking-wider">
                    Serviços & Especialidades Disponíveis
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedInst.cursos_ou_servicos.map((srv, idx) => (
                      <span key={idx} className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200">
                        {srv}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Estatísticas resumidas se houver */}
              {selectedInst.estatisticas && (
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <div className="text-xs sm:text-sm font-bold text-[#1054A3]">{selectedInst.estatisticas.utentes_alunos_qtd || 0}</div>
                    <div className="text-[9px] text-slate-500 font-semibold uppercase">Capacidade / Utentes</div>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <div className="text-xs sm:text-sm font-bold text-slate-800">{selectedInst.estatisticas.funcionarios_qtd || 0}</div>
                    <div className="text-[9px] text-slate-500 font-semibold uppercase">Profissionais</div>
                  </div>
                  <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <div className="text-xs sm:text-sm font-bold text-slate-800">{selectedInst.estatisticas.salas_ou_leitos_qtd || 0}</div>
                    <div className="text-[9px] text-slate-500 font-semibold uppercase">Salas / Leitos</div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Sticky */}
            <div className="p-3 sm:p-4 border-t border-slate-200 flex items-center justify-end bg-slate-50 shrink-0 sticky bottom-0 z-10">
              <button
                type="button"
                onClick={() => setSelectedInst(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl cursor-pointer transition-colors"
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
