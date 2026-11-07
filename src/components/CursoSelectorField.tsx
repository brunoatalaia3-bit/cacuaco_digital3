import React, { useState } from 'react';
import { BookOpen, Plus, Check, X, Sparkles, ChevronDown, ChevronUp, Lock } from 'lucide-react';

export const CURSOS_PRESETS_MEDIO_E_SUPERIOR = [
  // Ensino Médio Geral / PUNIV
  { nome: 'Ciências Físicas e Biológicas', cat: 'Ensino Médio Geral (PUNIV)' },
  { nome: 'Ciências Económico-Jurídicas', cat: 'Ensino Médio Geral (PUNIV)' },
  { nome: 'Ciências Humanas', cat: 'Ensino Médio Geral (PUNIV)' },
  { nome: 'Processos Químicos', cat: 'Ensino Médio Geral (PUNIV)' },
  
  // TI & Tecnologia (Médio e Técnico)
  { nome: 'Técnico de Informática', cat: 'TI & Tecnologias' },
  { nome: 'Gestão de Sistemas Informáticos', cat: 'TI & Tecnologias' },
  { nome: 'Redes e Telecomunicações', cat: 'TI & Tecnologias' },
  { nome: 'Eletrónica e Telecomunicações', cat: 'TI & Tecnologias' },

  // Economia & Gestão
  { nome: 'Contabilidade e Gestão', cat: 'Economia & Gestão' },
  { nome: 'Finanças e Contabilidade', cat: 'Economia & Gestão' },
  { nome: 'Administração Pública', cat: 'Economia & Gestão' },
  { nome: 'Secretariado Executivo', cat: 'Economia & Gestão' },

  // Engenharia & Indústria
  { nome: 'Construção Civil', cat: 'Engenharia & Indústria' },
  { nome: 'Eletricidade Industrial', cat: 'Engenharia & Indústria' },
  { nome: 'Mecânica e Manutenção', cat: 'Engenharia & Indústria' },
  { nome: 'Energias Renováveis', cat: 'Engenharia & Indústria' },

  // Saúde & Agro-Pecuária
  { nome: 'Enfermagem Geral', cat: 'Saúde & Agronomia' },
  { nome: 'Análises Clínicas', cat: 'Saúde & Agronomia' },
  { nome: 'Farmácia', cat: 'Saúde & Agronomia' },
  { nome: 'Produção Agrícola / Agronomia', cat: 'Saúde & Agronomia' },
  { nome: 'Comunicação Social', cat: 'Serviços & Sociedade' },

  // Ensino Superior / Licenciaturas
  { nome: 'Direito', cat: 'Ensino Superior / Licenciatura' },
  { nome: 'Economia e Gestão de Empresas', cat: 'Ensino Superior / Licenciatura' },
  { nome: 'Engenharia Informática', cat: 'Ensino Superior / Licenciatura' },
  { nome: 'Medicina Geral', cat: 'Ensino Superior / Licenciatura' },
  { nome: 'Psicologia Clínica e das Organizações', cat: 'Ensino Superior / Licenciatura' },
  { nome: 'Pedagogia e Ciências da Educação', cat: 'Ensino Superior / Licenciatura' },
  { nome: 'Gestão de Recursos Humanos', cat: 'Ensino Superior / Licenciatura' },
  { nome: 'Relações Internacionais', cat: 'Ensino Superior / Licenciatura' }
];

export const CURSOS_PRESETS_MEDIO = CURSOS_PRESETS_MEDIO_E_SUPERIOR;

/**
 * Verifica se um nível de ensino tem oferta formativa de cursos (Apenas Médio / Técnico ou Superior)
 * Ensino Primário e I Ciclo Secundário NÃO possuem cursos opcionais.
 */
export const isNivelComCursos = (nivel?: string): boolean => {
  if (!nivel) return false;
  const n = nivel.toLowerCase().trim();

  // Exclusões explícitas: Primário ou I Ciclo / Secundário Geral de 7ª à 9ª classe
  if ((n.includes('primar') || n === 'primario' || n === 'inici') && !n.includes('medio') && !n.includes('médio')) {
    return false;
  }
  if (
    (n.includes('secund') || n.includes('i ciclo') || n.includes('ciclo 1') || n.includes('7ª') || n.includes('9ª')) &&
    !n.includes('medio') &&
    !n.includes('médio') &&
    !n.includes('ii ciclo') &&
    !n.includes('superior')
  ) {
    return false;
  }

  // Habilitado se for Médio, Técnico ou Superior
  return (
    n.includes('medio') ||
    n.includes('médio') ||
    n.includes('tecnico') ||
    n.includes('técnico') ||
    n.includes('superior') ||
    n.includes('gradua') ||
    n.includes('licenciatura') ||
    n.includes('universit') ||
    n.includes('faculdade') ||
    n.includes('instituto') ||
    n.includes('politecnico') ||
    n.includes('politécnico') ||
    n.includes('10ª') ||
    n.includes('11ª') ||
    n.includes('12ª') ||
    n.includes('13ª')
  );
};

interface CursoSelectorFieldProps {
  cursosStr: string;
  onChange: (val: string) => void;
  nivelEnsino?: string; // 'medio' | 'secundario' | 'primario' | 'superior' or custom string
  label?: string;
  sublabel?: string;
  requiredForMedio?: boolean;
}

export const CursoSelectorField: React.FC<CursoSelectorFieldProps> = ({
  cursosStr,
  onChange,
  nivelEnsino = 'medio',
  label,
  sublabel,
  requiredForMedio = true
}) => {
  const [novoCursoInput, setNovoCursoInput] = useState('');
  const [modoManual, setModoManual] = useState(false);
  const [categoriaExpandida, setCategoriaExpandida] = useState<string | null>(null);

  const habilitado = isNivelComCursos(nivelEnsino);

  // Parse comma-separated string into active courses array
  const listaCursosAtivos = cursosStr
    ? cursosStr.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  const handleAddCurso = (cursoNome: string) => {
    if (!habilitado) return;
    const trimmed = cursoNome.trim();
    if (!trimmed) return;
    
    // Check if already present case-insensitive
    const jaExiste = listaCursosAtivos.some(c => c.toLowerCase() === trimmed.toLowerCase());
    if (!jaExiste) {
      const novaLista = [...listaCursosAtivos, trimmed];
      onChange(novaLista.join(', '));
    }
    setNovoCursoInput('');
  };

  const handleRemoveCurso = (indexParaRemover: number) => {
    const novaLista = listaCursosAtivos.filter((_, idx) => idx !== indexParaRemover);
    onChange(novaLista.join(', '));
  };

  const handleTogglePreset = (cursoNome: string) => {
    if (!habilitado) return;
    const index = listaCursosAtivos.findIndex(c => c.toLowerCase() === cursoNome.toLowerCase());
    if (index >= 0) {
      handleRemoveCurso(index);
    } else {
      handleAddCurso(cursoNome);
    }
  };

  const handleKeyDownInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCurso(novoCursoInput);
    }
  };

  // Se NÃO for instituição do Ensino Médio ou Superior, a opção fica desabilitada de forma compacta
  if (!habilitado) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600 font-medium min-w-0">
          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">
            <strong className="text-slate-700">Cursos:</strong> Habilitado apenas para Ensino Médio ou Superior.
          </span>
        </div>
        <span className="text-[10px] text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded font-bold shrink-0">
          Currículo Geral
        </span>
      </div>
    );
  }

  // Group presets by category
  const categorias = Array.from(new Set(CURSOS_PRESETS_MEDIO_E_SUPERIOR.map(c => c.cat)));

  return (
    <div className="space-y-3 bg-white p-4 rounded-xl border border-blue-200/80 shadow-2xs transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <div>
          <label className="block text-xs font-extrabold text-[#1054A3] uppercase flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-amber-500" />
            <span>{label || 'Cursos e Oferta Formativa (Ensino Médio / Técnico / Superior)'}</span>
            {requiredForMedio && (
              <span className="text-red-500 text-xs font-bold" title="Recomendado para o Ensino Médio/Superior">*</span>
            )}
          </label>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">
            {sublabel || 'Selecione os cursos autorizados ministrados nesta escola ou adicione novos cursos personalizados.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModoManual(!modoManual)}
          className="text-[10px] font-bold text-slate-500 hover:text-[#1054A3] underline self-start sm:self-auto cursor-pointer"
        >
          {modoManual ? 'Ver Seleção Visual de Cursos' : 'Editar Texto Direto'}
        </button>
      </div>

      {modoManual ? (
        <div className="space-y-1.5">
          <textarea
            rows={3}
            value={cursosStr}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ex: Ciências Físicas e Biológicas, Técnico de Informática, Contabilidade e Gestão"
            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-lg focus:border-blue-600 focus:bg-white focus:outline-none font-medium text-slate-800"
          />
          <p className="text-[10px] text-slate-400">Separe os nomes dos cursos por vírgula.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* CURSOS SELECCIONADOS / ATIVOS BADGES */}
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">
              Cursos Adicionados ({listaCursosAtivos.length}):
            </span>
            {listaCursosAtivos.length === 0 ? (
              <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center gap-2 font-medium">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Nenhum curso adicionado ainda. Clique nos cursos pré-definidos abaixo ou digite o nome de um curso para adicionar.</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {listaCursosAtivos.map((curso, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-[#1054A3] border border-blue-200 rounded-full text-xs font-bold shadow-2xs group hover:border-blue-300 transition-colors"
                  >
                    <span>{curso}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCurso(idx)}
                      className="text-blue-400 hover:text-red-600 p-0.5 rounded-full hover:bg-red-50 transition-colors cursor-pointer"
                      title="Remover curso"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* ADICIONAR CURSO PERSONALIZADO INPUT */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={novoCursoInput}
              onChange={(e) => setNovoCursoInput(e.target.value)}
              onKeyDown={handleKeyDownInput}
              placeholder="Digitar outro curso (ex: Técnico de Frio, Engenharia Civil, Direito)..."
              className="flex-1 text-xs p-2 bg-slate-50 border border-slate-300 rounded-lg focus:border-blue-600 focus:bg-white focus:outline-none font-medium text-slate-800"
            />
            <button
              type="button"
              onClick={() => handleAddCurso(novoCursoInput)}
              disabled={!novoCursoInput.trim()}
              className="px-3 py-2 bg-[#1054A3] hover:bg-blue-800 disabled:bg-slate-300 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar</span>
            </button>
          </div>

          {/* PRESETS DE CURSOS DO ENSINO MÉDIO E SUPERIOR */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-600 uppercase flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                <span>Cursos Frequentes (Ensino Médio, Técnico & Superior):</span>
              </span>
            </div>

            <div className="space-y-2">
              {categorias.map((cat) => {
                const cursosDaCat = CURSOS_PRESETS_MEDIO_E_SUPERIOR.filter(c => c.cat === cat);
                const isExpanded = categoriaExpandida === null || categoriaExpandida === cat;

                return (
                  <div key={cat} className="bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/70">
                    <div 
                      onClick={() => setCategoriaExpandida(categoriaExpandida === cat ? null : cat)}
                      className="flex items-center justify-between cursor-pointer select-none mb-1.5"
                    >
                      <span className="text-[10px] font-extrabold text-slate-700 uppercase tracking-wider">
                        {cat}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-0.5">
                        {cursosDaCat.filter(c => listaCursosAtivos.some(a => a.toLowerCase() === c.nome.toLowerCase())).length}/{cursosDaCat.length}
                        {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </span>
                    </div>

                    {isExpanded && (
                      <div className="flex flex-wrap gap-1.5">
                        {cursosDaCat.map((preset) => {
                          const isSelected = listaCursosAtivos.some(
                            a => a.toLowerCase() === preset.nome.toLowerCase()
                          );

                          return (
                            <button
                              key={preset.nome}
                              type="button"
                              onClick={() => handleTogglePreset(preset.nome)}
                              className={`text-xs px-2.5 py-1 rounded-md font-semibold border transition-all flex items-center gap-1 cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:bg-blue-50/50'
                              }`}
                            >
                              {isSelected ? (
                                <Check className="w-3 h-3 stroke-[3]" />
                              ) : (
                                <Plus className="w-3 h-3 text-slate-400" />
                              )}
                              <span>{preset.nome}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
