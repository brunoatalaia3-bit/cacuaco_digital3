import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  ArrowRight,
  Newspaper,
  Building2,
  Phone,
  Info,
  GraduationCap,
  HeartPulse,
  MapPin
} from 'lucide-react';
import {
  getStoredNews,
  getStoredSchools,
  getStoredHealthFacilities,
  getStoredInstituicoes
} from '../data/municipalStore';
import { govMembersList } from '../data/municipalData';
import { DIRECAO_CONFIGS, getStoredDirecaoEntidades } from '../data/direcoesEntidadesData';
import { getIdentidadeDirecao } from '../data/direcoesFormulariosSchema';

interface SearchBarProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

type SearchResultType = 'instituicao' | 'administracao' | 'noticia' | 'contacto' | 'geral';
type SearchFilterTab = 'todos' | 'instituicoes' | 'administracao' | 'noticias';

interface IndexedSearchItem {
  id: string;
  title: string;
  description: string;
  locationLabel?: string;
  category: string;
  url: string;
  type: SearchResultType;
  subKind?: 'escola' | 'saude' | 'entidade';
  titleNorm: string;
  categoryNorm: string;
  locationNorm: string;
  searchBlob: string;
}

interface SearchResult extends IndexedSearchItem {
  score: number;
}

const normalizeSearchText = (value: string): string =>
  (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const mapInstituicaoDirTab = (inst: any): string => {
  const rawDir = normalizeSearchText(String(inst?.direcao_id || inst?.area_setorial || ''));
  const cat = normalizeSearchText(String(inst?.categoria || ''));

  if (cat === 'escola' || rawDir.includes('educa')) return 'educacao';
  if (cat === 'hospital' || cat === 'centro_saude' || cat === 'posto_saude' || rawDir.includes('saud')) return 'saude';
  if (rawDir.includes('social') || cat === 'social') return 'social';
  if (rawDir.includes('transport') || cat === 'transporte' || cat === 'terminal' || cat === 'paragem') return 'transportes';
  if (rawDir.includes('cultur') || rawDir.includes('turism') || rawDir.includes('desport') || cat === 'cultura') return 'cultura';
  if (rawDir.includes('energ') || rawDir.includes('agua') || cat === 'energia' || cat === 'ende') return 'energia';
  if (rawDir.includes('infra') || rawDir.includes('obra') || rawDir.includes('habit') || cat === 'infraestruturas') return 'infraestruturas';
  if (rawDir.includes('agric') || rawDir.includes('pesc') || cat === 'cooperativa' || cat === 'pesca') return 'agricultura';
  if (rawDir.includes('fiscal') || rawDir.includes('segur') || cat === 'fiscalizacao') return 'fiscalizacao';
  if (
    rawDir.includes('promocao') ||
    rawDir.includes('econom') ||
    rawDir.includes('comerc') ||
    ['mercado', 'loja', 'cantina', 'armazem', 'restaurante', 'empresa', 'igreja'].includes(cat)
  ) {
    return 'promocao';
  }
  return 'promocao';
};

export const SearchBar: React.FC<SearchBarProps> = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SearchFilterTab>('todos');
  const [dataRevision, setDataRevision] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const bumpRevision = () => setDataRevision(r => r + 1);
    window.addEventListener('municipal_instituicoes_changed', bumpRevision);
    window.addEventListener('municipal_schools_changed', bumpRevision);
    window.addEventListener('municipal_health_changed', bumpRevision);
    window.addEventListener('cacuaco_direcao_entidades_changed', bumpRevision);
    window.addEventListener('municipal_news_changed', bumpRevision);
    return () => {
      window.removeEventListener('municipal_instituicoes_changed', bumpRevision);
      window.removeEventListener('municipal_schools_changed', bumpRevision);
      window.removeEventListener('municipal_health_changed', bumpRevision);
      window.removeEventListener('cacuaco_direcao_entidades_changed', bumpRevision);
      window.removeEventListener('municipal_news_changed', bumpRevision);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'unset';
      };
    } else {
      setQuery('');
      setActiveFilter('todos');
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const searchIndex = useMemo<IndexedSearchItem[]>(() => {
    if (!isOpen) return [];

    const items: IndexedSearchItem[] = [];
    const seenInstIds = new Set<string>();
    const seenInstNames = new Set<string>();

    const pushInstitution = (entry: {
      id: string;
      nome: string;
      category: string;
      locationLabel: string;
      description: string;
      url: string;
      subKind: 'escola' | 'saude' | 'entidade';
      extraKeywords?: string[];
    }) => {
      const nomeLimpo = (entry.nome || '').trim();
      if (!nomeLimpo) return;
      const nomeNorm = normalizeSearchText(nomeLimpo);
      if (seenInstIds.has(entry.id) || seenInstNames.has(nomeNorm)) return;
      seenInstIds.add(entry.id);
      seenInstNames.add(nomeNorm);

      const categoryNorm = normalizeSearchText(entry.category);
      const locationNorm = normalizeSearchText(entry.locationLabel);
      const blob = normalizeSearchText([
        nomeLimpo,
        entry.category,
        entry.locationLabel,
        entry.description,
        ...(entry.extraKeywords || [])
      ].join(' '));

      items.push({
        id: `inst-${entry.id}`,
        title: nomeLimpo,
        description: entry.description,
        locationLabel: entry.locationLabel,
        category: entry.category,
        url: entry.url,
        type: 'instituicao',
        subKind: entry.subKind,
        titleNorm: nomeNorm,
        categoryNorm,
        locationNorm,
        searchBlob: blob
      });
    };

    // 1. Escolas (Educação)
    try {
      const escolas = getStoredSchools();
      escolas.forEach((escola: any) => {
        if (
          escola.status === 'Inativa' ||
          escola.status === 'Inativo' ||
          escola.ativo === false ||
          escola.ativo === 0
        ) {
          return;
        }
        const gestaoLabel =
          escola.tipo_gestao === 'publica'
            ? 'Pública'
            : escola.tipo_gestao === 'comparticipada'
            ? 'Comparticipada'
            : 'Privada';
        const nivelLabel =
          escola.nivel_ensino === 'primario'
            ? 'Ensino Primário'
            : escola.nivel_ensino === 'secundario'
            ? 'Ensino Secundário'
            : escola.nivel_ensino === 'medio'
            ? 'Ensino Médio / Técnico'
            : escola.nivel_ensino || 'Ensino Geral';

        const distrito = escola.localizacao?.distrito || 'Cacuaco';
        const bairro = escola.localizacao?.bairro || 'Sede';
        const cursos = Array.isArray(escola.cursos) ? escola.cursos.filter(Boolean) : [];
        const infra = Array.isArray(escola.infraestruturas) ? escola.infraestruturas.filter(Boolean) : [];
        const directorNome = escola.coordenadores?.[0]?.nome || escola.director?.nome || escola.responsavelNome || '';

        pushInstitution({
          id: escola.id,
          nome: escola.nome,
          category: `Instituição · Educação (${gestaoLabel})`,
          locationLabel: `${distrito}, Bairro ${bairro}`,
          description: `${nivelLabel}${cursos.length > 0 ? ` · ${cursos.slice(0, 3).join(', ')}` : ''}`,
          url: `/administracao?tab=educacao&instId=${encodeURIComponent(escola.id)}&q=${encodeURIComponent(escola.nome)}`,
          subKind: 'escola',
          extraKeywords: [
            'escola',
            'ensino',
            'educacao',
            'matricula',
            escola.localizacao?.rua || '',
            directorNome,
            ...cursos,
            ...infra
          ]
        });
      });
    } catch {
      // ignore
    }

    // 2. Unidades de Saúde
    try {
      const unidadesSaude = getStoredHealthFacilities();
      unidadesSaude.forEach((unit: any) => {
        if (unit.statusText === 'Inativa' || unit.statusText === 'Inativo') return;
        const distrito = unit.location?.district || 'Cacuaco';
        const bairro = unit.location?.neighborhood || 'Sede';
        const servicos = Array.isArray(unit.services) ? unit.services.filter(Boolean) : [];
        const infra = Array.isArray(unit.infrastructures) ? unit.infrastructures.filter(Boolean) : [];

        pushInstitution({
          id: unit.id,
          nome: unit.name,
          category: `Instituição · Saúde (${unit.category || (unit.type === 'publica' ? 'Pública' : 'Privada')})`,
          locationLabel: `${distrito}, Bairro ${bairro}`,
          description: `${unit.statusText || 'Unidade de Saúde'}${servicos.length > 0 ? ` · ${servicos.slice(0, 3).join(', ')}` : ''}`,
          url: `/administracao?tab=saude&instId=${encodeURIComponent(unit.id)}&q=${encodeURIComponent(unit.name)}`,
          subKind: 'saude',
          extraKeywords: [
            'hospital',
            'saude',
            'centro de saude',
            'posto medico',
            'clinica',
            'vacinacao',
            'urgencia',
            unit.location?.street || '',
            unit.directorNome || '',
            ...servicos,
            ...infra
          ]
        });
      });
    } catch {
      // ignore
    }

    // 3. Instituições das 8 Direções Executivas
    Object.keys(DIRECAO_CONFIGS).forEach((dirId) => {
      try {
        const cfg = DIRECAO_CONFIGS[dirId];
        const identidade = getIdentidadeDirecao(dirId);
        const entidades = getStoredDirecaoEntidades(dirId);

        entidades.forEach((ent) => {
          if (ent.status === 'Inativa' || ent.status === 'Inativo') return;
          const servicos = Array.isArray(ent.servicos) ? ent.servicos.filter(Boolean) : [];
          const infra = Array.isArray(ent.infraestruturas) ? ent.infraestruturas.filter(Boolean) : [];
          const distrito = ent.distrito || 'Cacuaco';
          const bairro = ent.bairro || 'Sede';
          const directorNome = ent.director?.nome || ent.responsavelNome || '';

          pushInstitution({
            id: ent.id,
            nome: ent.nome,
            category: `Instituição · ${identidade.sigla} (${ent.categoriaLabel || ent.categoria})`,
            locationLabel: `${distrito}, Bairro ${bairro}`,
            description:
              servicos.length > 0
                ? `${cfg.nomeDirecao} · ${servicos.slice(0, 3).join(', ')}`
                : ent.detalhesTexto || cfg.nomeDirecao,
            url: `/administracao?tab=${encodeURIComponent(dirId)}&instId=${encodeURIComponent(ent.id)}&q=${encodeURIComponent(ent.nome)}`,
            subKind: 'entidade',
            extraKeywords: [
              cfg.nomeDirecao,
              identidade.nomeOficial,
              ent.categoria,
              ent.categoriaLabel,
              ent.tipoGestao,
              ent.rua || '',
              ent.nifOuAlvara || '',
              directorNome,
              ...servicos,
              ...infra
            ]
          });
        });
      } catch {
        // ignore
      }
    });

    // 4. Instituições unificadas adicionais (Firestore / módulo unificado)
    try {
      const unified = getStoredInstituicoes();
      unified.forEach((inst: any) => {
        if (
          inst.status_operacional === 'Inativa' ||
          inst.approval_status === 'Rejeitado'
        ) {
          return;
        }
        const dirTab = mapInstituicaoDirTab(inst);
        const distrito = inst.distrito || inst.localizacao?.distrito || 'Cacuaco';
        const bairro = inst.bairro || inst.localizacao?.bairro || 'Sede';
        const servicos = Array.isArray(inst.cursos_ou_servicos) ? inst.cursos_ou_servicos.filter(Boolean) : [];
        const directorNome = inst.director?.nome || inst.responsavel_nome || inst.responsavelNome || '';

        pushInstitution({
          id: inst.id,
          nome: inst.nome,
          category: `Instituição · ${inst.area_setorial || inst.categoria || 'Municipal'}`,
          locationLabel: `${distrito}, Bairro ${bairro}`,
          description: `${inst.nivel_ensino_ou_especialidade || inst.categoria || 'Unidade Municipal'}${servicos.length > 0 ? ` · ${servicos.slice(0, 3).join(', ')}` : ''}`,
          url: `/administracao?tab=${encodeURIComponent(dirTab)}&instId=${encodeURIComponent(inst.id)}&q=${encodeURIComponent(inst.nome)}`,
          subKind: dirTab === 'educacao' ? 'escola' : dirTab === 'saude' ? 'saude' : 'entidade',
          extraKeywords: [
            inst.sigla || '',
            inst.categoria || '',
            inst.area_setorial || '',
            directorNome,
            ...servicos
          ]
        });
      });
    } catch {
      // ignore
    }

    // 5. Direções Municipais & Serviços de Apoio Técnico
    const direcoesIndex = [
      { title: 'Direção Municipal da Educação', description: 'Escolas primárias, secundárias, colégios, matrículas e inspeção pedagógica', category: 'Direção Municipal', url: '/administracao?tab=educacao' },
      { title: 'Direção Municipal da Saúde', description: 'Hospitais, centros e postos de saúde, vacinação e atendimento clínico', category: 'Direção Municipal', url: '/administracao?tab=saude' },
      { title: 'Direção Municipal de Promoção do Desenvolvimento Económico Integrado', description: 'Mercados municipais, lojas, cantinas, armazéns, restaurantes, empresas e alvarás', category: 'Direção Municipal', url: '/administracao?tab=promocao' },
      { title: 'Direção Municipal da Ação Social', description: 'Orfanatos, lares da terceira idade, centros de apoio e solidariedade', category: 'Direção Municipal', url: '/administracao?tab=social' },
      { title: 'Direção Municipal dos Transportes, Tráfego e Mobilidade', description: 'Terminais rodoviários, paragens, rotas, táxis e operadoras de transporte', category: 'Direção Municipal', url: '/administracao?tab=transportes' },
      { title: 'Direção Municipal da Cultura, Turismo, Juventude e Desportos', description: 'Clubes desportivos, centros culturais, associações juvenis e espaços turísticos', category: 'Direção Municipal', url: '/administracao?tab=cultura' },
      { title: 'Direção Municipal de Energia e Águas', description: 'Chafarizes, furos de água, reservatórios, EPAL e subestações ENDE', category: 'Direção Municipal', url: '/administracao?tab=energia' },
      { title: 'Direção Municipal das Infraestruturas, Ordenamento, Habitação e Ambiente', description: 'Obras públicas, loteamentos habitacionais, espaços verdes e saneamento', category: 'Direção Municipal', url: '/administracao?tab=infraestruturas' },
      { title: 'Direção Municipal da Agricultura, Pecuária e Pescas', description: 'Cooperativas agrícolas, fazendas, centros pesqueiros e pecuária', category: 'Direção Municipal', url: '/administracao?tab=agricultura' },
      { title: 'Direção Municipal da Fiscalização e Segurança Comunitária', description: 'Inspeção comercial, fiscalização de obras, posturas municipais e segurança', category: 'Direção Municipal', url: '/administracao?tab=fiscalizacao' },
      { title: 'Gabinete de Estudos, Planeamento e Estatística (GEPE)', description: 'Planeamento estratégico, PIIM, PDM e estatísticas municipais', category: 'Apoio Técnico', url: '/administracao?tab=gepe' },
      { title: 'Gabinete Jurídico e de Intercâmbio', description: 'Assessoria jurídica, pareceres, editais e posturas municipais', category: 'Apoio Técnico', url: '/administracao?tab=juridico' },
      { title: 'Gabinete de Comunicação Social e Imprensa', description: 'Notas de imprensa, comunicados oficiais e portal municipal', category: 'Apoio Técnico', url: '/administracao?tab=imprensa' },
      { title: 'Secretaria-Geral', description: 'Recursos humanos, expediente geral, arquivo e certificação documental', category: 'Apoio Técnico', url: '/administracao?tab=secretaria' }
    ];

    direcoesIndex.forEach((dir, idx) => {
      items.push({
        id: `dir-${idx}`,
        title: dir.title,
        description: dir.description,
        category: dir.category,
        url: dir.url,
        type: 'administracao',
        titleNorm: normalizeSearchText(dir.title),
        categoryNorm: normalizeSearchText(dir.category),
        locationNorm: '',
        searchBlob: normalizeSearchText(`${dir.title} ${dir.description} ${dir.category}`)
      });
    });

    // 6. Órgãos de Direção (membros do executivo)
    govMembersList.forEach((member, idx) => {
      items.push({
        id: `gov-${idx}`,
        title: member.name,
        description: `${member.role} - ${member.bio.slice(0, 100)}...`,
        category: 'Órgãos de Direção',
        url: '/administracao?tab=direcao',
        type: 'administracao',
        titleNorm: normalizeSearchText(member.name),
        categoryNorm: normalizeSearchText('Órgãos de Direção'),
        locationNorm: '',
        searchBlob: normalizeSearchText(`${member.name} ${member.role} ${member.bio}`)
      });
    });

    // 7. Secções principais do Portal
    const siteSections = [
      { title: 'Órgãos de Direção Municipal', description: 'Administrador Municipal e Administradores Adjuntos de Cacuaco', category: 'Administração', url: '/administracao?tab=direcao', type: 'administracao' as const },
      { title: 'Serviços de Apoio Técnico e Instrumental', description: 'Secretaria Geral, Gabinete Jurídico, Inspeção, Comunicação e GEPE', category: 'Administração', url: '/administracao?tab=tecnico', type: 'administracao' as const },
      { title: 'Serviços Executivos Desconcentrados', description: 'Catálogo completo das 10 Direções Municipais de Cacuaco', category: 'Administração', url: '/administracao?tab=desconcentrados', type: 'administracao' as const },
      { title: 'Sobre o Município de Cacuaco', description: 'História, geografia, distritos urbanos, comunas e dados gerais de Cacuaco', category: 'Institucional', url: '/sobre', type: 'geral' as const },
      { title: 'Contactos, Fale Connosco e Protocolos', description: 'Balcão de atendimento, acompanhamento de protocolo, telefones e horários', category: 'Atendimento', url: '/contactos', type: 'contacto' as const },
      { title: 'CMPC - Comissão Municipal de Proteção Civil', description: 'Contactos de emergência 113, 115, bombeiros, prevenção de riscos e apoio', category: 'Emergência e Proteção', url: '/contactos?tab=cmpc', type: 'contacto' as const }
    ];

    siteSections.forEach((sec, idx) => {
      items.push({
        id: `sec-${idx}`,
        title: sec.title,
        description: sec.description,
        category: sec.category,
        url: sec.url,
        type: sec.type,
        titleNorm: normalizeSearchText(sec.title),
        categoryNorm: normalizeSearchText(sec.category),
        locationNorm: '',
        searchBlob: normalizeSearchText(`${sec.title} ${sec.description} ${sec.category}`)
      });
    });

    // 8. Notícias dinâmicas ativas
    try {
      const activeNews = getStoredNews(false);
      activeNews.forEach((news) => {
        items.push({
          id: `news-${news.id}`,
          title: news.title,
          description: news.summary,
          category: `Notícia · ${news.category}`,
          url: `/?newsId=${news.id}`,
          type: 'noticia',
          titleNorm: normalizeSearchText(news.title),
          categoryNorm: normalizeSearchText(`Notícia ${news.category}`),
          locationNorm: '',
          searchBlob: normalizeSearchText(`${news.title} ${news.summary} ${news.content || ''} ${news.category}`)
        });
      });
    } catch {
      // ignore
    }

    return items;
  }, [isOpen, dataRevision]);

  const allMatchedResults = useMemo<SearchResult[]>(() => {
    const normalizedQuery = normalizeSearchText(query);
    if (!normalizedQuery) return [];

    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return [];

    const matches: SearchResult[] = [];

    for (let i = 0; i < searchIndex.length; i++) {
      const item = searchIndex[i];
      let matchedAll = true;
      for (let t = 0; t < tokens.length; t++) {
        if (!item.searchBlob.includes(tokens[t])) {
          matchedAll = false;
          break;
        }
      }
      if (!matchedAll) continue;

      let score = 0;
      if (item.titleNorm === normalizedQuery) score += 200;
      else if (item.titleNorm.startsWith(normalizedQuery)) score += 120;
      else if (item.titleNorm.includes(normalizedQuery)) score += 80;
      else if (tokens.every(t => item.titleNorm.includes(t))) score += 60;

      if (item.locationNorm && tokens.some(t => item.locationNorm.includes(t))) score += 25;
      if (tokens.some(t => item.categoryNorm.includes(t))) score += 20;
      if (item.type === 'instituicao') score += 10;

      matches.push({ ...item, score });
    }

    matches.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
    return matches;
  }, [query, searchIndex]);

  const counts = useMemo(() => {
    let instituicoes = 0;
    let administracao = 0;
    let noticias = 0;
    allMatchedResults.forEach((r) => {
      if (r.type === 'instituicao') instituicoes++;
      else if (r.type === 'noticia') noticias++;
      else administracao++;
    });
    return {
      todos: allMatchedResults.length,
      instituicoes,
      administracao,
      noticias
    };
  }, [allMatchedResults]);

  const displayedResults = useMemo(() => {
    const filtered =
      activeFilter === 'todos'
        ? allMatchedResults
        : activeFilter === 'instituicoes'
        ? allMatchedResults.filter(r => r.type === 'instituicao')
        : activeFilter === 'noticias'
        ? allMatchedResults.filter(r => r.type === 'noticia')
        : allMatchedResults.filter(r => r.type === 'administracao' || r.type === 'contacto' || r.type === 'geral');

    return filtered.slice(0, 20);
  }, [allMatchedResults, activeFilter]);

  const totalInstitutionsCount = useMemo(
    () => searchIndex.filter(i => i.type === 'instituicao').length,
    [searchIndex]
  );

  if (!isOpen) return null;

  const renderResultIcon = (res: SearchResult) => {
    if (res.type === 'instituicao') {
      if (res.subKind === 'escola') return <GraduationCap className="w-4 h-4" />;
      if (res.subKind === 'saude') return <HeartPulse className="w-4 h-4" />;
      return <Building2 className="w-4 h-4" />;
    }
    if (res.type === 'noticia') return <Newspaper className="w-4 h-4" />;
    if (res.type === 'administracao') return <Building2 className="w-4 h-4" />;
    if (res.type === 'contacto') return <Phone className="w-4 h-4" />;
    return <Info className="w-4 h-4" />;
  };

  return (
    <div
      id="search-modal-backdrop"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
    >
      <div
        id="search-modal-container"
        className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden border border-[#DEE2E6] flex flex-col max-h-[78vh] animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Box */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#DEE2E6] bg-slate-50">
          <Search className="w-5 h-5 text-[#5C677D] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Pesquisar instituições, escolas, hospitais, mercados, bairros ou serviços..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-[#212529] placeholder-[#5C677D] text-sm sm:text-base min-w-0"
          />
          {query && (
            <button
              id="clear-search-query"
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-full hover:bg-slate-200 text-[#5C677D] cursor-pointer"
              title="Limpar pesquisa"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            id="close-search-modal"
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-white border border-[#DEE2E6] text-[#5C677D] rounded-md hover:bg-slate-100 text-xs font-medium transition-all cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>

        {/* Filter Tabs when searching */}
        {query.trim() !== '' && (
          <div className="px-4 py-2 bg-white border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: 'todos' as const, label: 'Tudo', count: counts.todos },
              { id: 'instituicoes' as const, label: 'Instituições', count: counts.instituicoes },
              { id: 'administracao' as const, label: 'Direções e Serviços', count: counts.administracao },
              { id: 'noticias' as const, label: 'Notícias', count: counts.noticias }
            ].map((tab) => {
              const active = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#1054A3] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Results / Help Text */}
        <div className="flex-1 overflow-y-auto p-4">
          {query.trim() === '' ? (
            <div className="text-center py-10 text-[#5C677D]">
              <Search className="w-10 h-10 mx-auto mb-3 text-slate-300" />
              <p className="font-semibold text-[#212529] mb-1">
                Pesquisa Rápida de Instituições e Serviços
              </p>
              <p className="text-xs sm:text-sm max-w-md mx-auto">
                Pesquise instantaneamente entre {totalInstitutionsCount} instituições registadas (escolas, hospitais, mercados, centros sociais, empresas), direções municipais e notícias.
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {['Escola', 'Hospital', 'Mercado', 'Kikolo', 'Centro', 'Alvará', 'Vacinação', 'Bombeiros'].map((keyword) => (
                  <button
                    id={`search-suggest-${keyword}`}
                    key={keyword}
                    type="button"
                    onClick={() => setQuery(keyword)}
                    className="px-3 py-1.5 bg-slate-100 text-xs font-semibold text-[#1054A3] rounded-lg hover:bg-[#1054A3]/10 transition-colors cursor-pointer"
                  >
                    {keyword}
                  </button>
                ))}
              </div>
            </div>
          ) : displayedResults.length > 0 ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between px-2 pb-2">
                <p className="text-xs font-semibold text-[#5C677D] uppercase tracking-wider">
                  Resultados ({displayedResults.length}{allMatchedResults.length > displayedResults.length ? ` de ${allMatchedResults.length}` : ''})
                </p>
              </div>

              {displayedResults.map((res, index) => (
                <button
                  id={`search-result-${index}`}
                  key={res.id}
                  type="button"
                  onClick={() => {
                    onNavigate(res.url);
                    onClose();
                  }}
                  className="w-full text-left flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-[#DEE2E6] transition-all group cursor-pointer"
                >
                  <div className="mt-0.5 p-2 rounded-md bg-[#1054A3]/5 text-[#1054A3] group-hover:bg-[#1054A3] group-hover:text-white transition-colors shrink-0">
                    {renderResultIcon(res)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-[#1054A3]/10 text-[#1054A3] rounded">
                        {res.category}
                      </span>
                      {res.locationLabel && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{res.locationLabel}</span>
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-sm text-[#212529] mt-1 group-hover:text-[#1054A3] transition-colors truncate">
                      {res.title}
                    </p>
                    <p className="text-xs text-[#5C677D] line-clamp-1 mt-0.5">{res.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 self-center text-slate-300 group-hover:text-[#1054A3] group-hover:translate-x-1 transition-all shrink-0" />
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-[#5C677D]">
              <p className="font-semibold text-sm text-[#212529] mb-1">Nenhum resultado para "{query}"</p>
              <p className="text-xs">Tente pesquisar pelo nome da instituição, bairro, distrito ou direção municipal.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
