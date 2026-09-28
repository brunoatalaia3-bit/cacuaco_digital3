import React, { useState, useEffect, useRef } from 'react';
import { Search, X, FileText, ArrowRight, BookOpen, HeartPulse, HardHat, Scale, ShieldAlert, Newspaper, Building2, Phone, Info } from 'lucide-react';
import { getStoredNews } from '../data/municipalStore';
import { govMembersList } from '../data/municipalData';

interface SearchBarProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

interface SearchResult {
  title: string;
  description: string;
  category: string;
  url: string;
  type: 'administracao' | 'noticia' | 'contacto' | 'geral';
}

export const SearchBar: React.FC<SearchBarProps> = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = 'hidden';
    } else {
      setQuery('');
      setResults([]);
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  useEffect(() => {
    if (query.trim() === '') {
      setResults([]);
      return;
    }

    const lowerQuery = query.toLowerCase();
    const matches: SearchResult[] = [];

    // 1. Search in Administration members and bodies
    govMembersList.forEach((member) => {
      if (member.name.toLowerCase().includes(lowerQuery) || member.role.toLowerCase().includes(lowerQuery) || member.bio.toLowerCase().includes(lowerQuery)) {
        matches.push({
          title: member.name,
          description: `${member.role} - ${member.bio.slice(0, 100)}...`,
          category: "Órgãos de Direção",
          url: `/administracao?tab=direcao`,
          type: 'administracao'
        });
      }
    });

    // 2. Search in Portal main sections
    const siteSections = [
      { title: "Órgãos de Direção Municipal", description: "Administrador Municipal e Administradores Adjuntos de Cacuaco", category: "Administração", url: "/administracao?tab=direcao" },
      { title: "Serviços de Apoio Técnico e Instrumental", description: "Secretaria Geral, Gabinete Jurídico, Inspeção, Comunicação e TI", category: "Administração", url: "/administracao?tab=tecnico" },
      { title: "Serviços Executivos Desconcentrados", description: "Direções Municipais de Educação, Saúde, Urbanismo, Ambiente e Comércio", category: "Administração", url: "/administracao?tab=desconcentrados" },
      { title: "Sobre o Município de Cacuaco", description: "História, geografia, distritos urbanos, comunas e dados gerais de Cacuaco", category: "Institucional", url: "/sobre" },
      { title: "Contactos e Atendimento Municipal", description: "Morada da Sede, telefones de contacto, emails e horários de funcionamento", category: "Atendimento", url: "/contactos" },
      { title: "CMPC - Comissão Municipal de Proteção Civil", description: "Contactos de emergência 113, 115, prevenção de riscos e apoio ao munícipe", category: "Emergência & Proteção", url: "/contactos?tab=cmpc" }
    ];

    siteSections.forEach((sec) => {
      if (sec.title.toLowerCase().includes(lowerQuery) || sec.description.toLowerCase().includes(lowerQuery)) {
        matches.push({
          title: sec.title,
          description: sec.description,
          category: sec.category,
          url: sec.url,
          type: sec.category === 'Atendimento' ? 'contacto' : 'geral'
        });
      }
    });

    // 3. Search in dynamic news list
    const activeNews = getStoredNews(false);
    activeNews.forEach((news) => {
      if (news.title.toLowerCase().includes(lowerQuery) || news.summary.toLowerCase().includes(lowerQuery) || (news.content && news.content.toLowerCase().includes(lowerQuery))) {
        matches.push({
          title: news.title,
          description: news.summary,
          category: `Notícia - ${news.category}`,
          url: `/?newsId=${news.id}`,
          type: 'noticia'
        });
      }
    });

    setResults(matches.slice(0, 8)); // Limit to top 8 matches for speed and layout
  }, [query]);

  if (!isOpen) return null;

  return (
    <div id="search-modal-backdrop" className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/60 backdrop-blur-xs transition-opacity duration-300">
      <div 
        id="search-modal-container"
        className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden border border-[#DEE2E6] flex flex-col max-h-[70vh] animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Box */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-[#DEE2E6] bg-slate-50">
          <Search className="w-5 h-5 text-[#5C677D]" />
          <input
            ref={inputRef}
            type="text"
            placeholder="O que procura? (ex: matricula, vacinação, licença, bombeiros...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-[#212529] placeholder-[#5C677D] text-base"
          />
          {query && (
            <button 
              id="clear-search-query"
              onClick={() => setQuery('')} 
              className="p-1 rounded-full hover:bg-slate-200 text-[#5C677D]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button 
            id="close-search-modal"
            onClick={onClose}
            className="px-3 py-1 bg-white border border-[#DEE2E6] text-[#5C677D] rounded-md hover:bg-slate-100 text-xs font-medium transition-all"
          >
            Fechar
          </button>
        </div>

        {/* Results / Help Text */}
        <div className="flex-1 overflow-y-auto p-4">
          {query.trim() === '' ? (
            <div className="text-center py-12 text-[#5C677D]">
              <Search className="w-12 h-12 mx-auto mb-3 text-[#DEE2E6]" />
              <p className="font-medium text-[#212529] mb-1">Central de Pesquisa Municipal</p>
              <p className="text-sm max-w-md mx-auto">Digite palavras-chave para encontrar informações de matrículas, vacinação, licenças comerciais, projetos e mais.</p>
              
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {['Matrícula', 'Vacinação', 'Construir', 'Alvará', 'Bombeiros', 'Turismo'].map((keyword) => (
                  <button
                    id={`search-suggest-${keyword}`}
                    key={keyword}
                    onClick={() => setQuery(keyword)}
                    className="px-3 py-1.5 bg-slate-100 text-xs font-medium text-[#1054A3] rounded-full hover:bg-[#1054A3]/10 transition-colors"
                  >
                    #{keyword}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#5C677D] px-2 pb-2 uppercase tracking-wider">Resultados Encontrados ({results.length})</p>
              
              {results.map((res, index) => (
                <button
                  id={`search-result-${index}`}
                  key={index}
                  onClick={() => {
                    onNavigate(res.url);
                    onClose();
                  }}
                  className="w-full text-left flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-[#DEE2E6] transition-all group"
                >
                  <div className="mt-0.5 p-2 rounded-md bg-[#1054A3]/5 text-[#1054A3] group-hover:bg-[#1054A3] group-hover:text-white transition-colors">
                    {res.type === 'noticia' ? (
                      <Newspaper className="w-4 h-4" />
                    ) : res.type === 'administracao' ? (
                      <Building2 className="w-4 h-4" />
                    ) : res.type === 'contacto' ? (
                      <Phone className="w-4 h-4" />
                    ) : (
                      <Info className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-[#1054A3]/10 text-[#1054A3] rounded-full">
                        {res.category}
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-[#212529] mt-1 group-hover:text-[#1054A3] transition-colors">{res.title}</p>
                    <p className="text-xs text-[#5C677D] line-clamp-1 mt-0.5">{res.description}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 self-center text-[#DEE2E6] group-hover:text-[#1054A3] group-hover:translate-x-1 transition-all" />
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-[#5C677D]">
              <p className="font-semibold text-sm text-[#212529] mb-1">Nenhum resultado para "{query}"</p>
              <p className="text-xs">Tente pesquisar por termos mais gerais, como "educação", "saúde" ou "licença".</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
