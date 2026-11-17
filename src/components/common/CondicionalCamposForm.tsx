import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { CategoriaSchemaCondicional } from '../../data/direcoesFormulariosSchema';

export interface CondicionalCamposFormProps {
  schema: CategoriaSchemaCondicional;
  valoresCampos: Record<string, any>;
  onCampoChange: (chave: string, valor: any) => void;
  servicosSelecionados: string[];
  onServicosChange: (novos: string[]) => void;
  infraestruturasSelecionadas: string[];
  onInfraestruturasChange: (novas: string[]) => void;
  indicadorValor: string;
  onIndicadorValorChange: (v: string) => void;
  indicadorRotulo: string;
  onIndicadorRotuloChange: (r: string) => void;
  corHex?: string;
  invalidFieldKey?: string;
}

export const CondicionalCamposForm: React.FC<CondicionalCamposFormProps> = ({
  schema,
  valoresCampos,
  onCampoChange,
  servicosSelecionados,
  onServicosChange,
  infraestruturasSelecionadas,
  onInfraestruturasChange,
  indicadorValor,
  onIndicadorValorChange,
  indicadorRotulo,
  onIndicadorRotuloChange,
  corHex = '#1054A3',
  invalidFieldKey
}) => {
  const [novoServicoExtra, setNovoServicoExtra] = useState('');
  const [novaInfraExtra, setNovaInfraExtra] = useState('');

  const toggleMultiValor = (chave: string, opcao: string) => {
    const atual: string[] = Array.isArray(valoresCampos[chave]) ? valoresCampos[chave] : [];
    const existe = atual.includes(opcao);
    const proximo = existe ? atual.filter((item) => item !== opcao) : [...atual, opcao];
    onCampoChange(chave, proximo);
  };

  const toggleListaItem = (lista: string[], setLista: (v: string[]) => void, item: string) => {
    if (lista.includes(item)) {
      setLista(lista.filter((x) => x !== item));
    } else {
      setLista([...lista, item]);
    }
  };

  const adicionarServicoExtra = () => {
    const clean = novoServicoExtra.trim();
    if (!clean) return;
    if (!servicosSelecionados.includes(clean)) {
      onServicosChange([...servicosSelecionados, clean]);
    }
    setNovoServicoExtra('');
  };

  const adicionarInfraExtra = () => {
    const clean = novaInfraExtra.trim();
    if (!clean) return;
    if (!infraestruturasSelecionadas.includes(clean)) {
      onInfraestruturasChange([...infraestruturasSelecionadas, clean]);
    }
    setNovaInfraExtra('');
  };

  return (
    <div className="space-y-5 pt-4 border-t border-slate-200 animate-in fade-in duration-200">
      {/* Bloco 1: Campos Específicos Condicionais da Categoria (Sem caixas aninhadas nem ícones decorativos) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
            Especificações Técnicas: {schema.label}
          </h4>
          <span className="text-[11px] font-medium text-slate-500">
            Campos adaptados à categoria
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {schema.camposEspecificos.map((campo) => {
            const val = valoresCampos[campo.chave];
            const fieldKey = `campo-${campo.chave}`;
            const isInvalid = invalidFieldKey === fieldKey;

            if (campo.tipo === 'multiselect') {
              const selecionados: string[] = Array.isArray(val) ? val : [];
              return (
                <div
                  key={campo.chave}
                  data-field-key={fieldKey}
                  className={`md:col-span-2 space-y-2 pt-1 rounded-lg ${isInvalid ? 'p-2 border border-rose-400 bg-rose-50/40' : ''}`}
                >
                  <label className="block text-xs font-bold text-slate-800">
                    {campo.label} {campo.obrigatorio && <span className="text-rose-600">*</span>}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(campo.opcoes || []).map((opt) => {
                      const active = selecionados.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleMultiValor(campo.chave, opt)}
                          className={`text-left px-3 py-2 rounded-lg border text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-slate-50 border-slate-800 text-slate-900 font-semibold'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                              active ? 'text-white border-transparent' : 'bg-white border-slate-300'
                            }`}
                            style={active ? { backgroundColor: corHex } : undefined}
                          >
                            {active && <Check className="w-3 h-3" />}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            }

            if (campo.tipo === 'select') {
              return (
                <div key={campo.chave} data-field-key={fieldKey} className="space-y-1">
                  <label className="block text-xs font-bold text-slate-800">
                    {campo.label} {campo.obrigatorio && <span className="text-rose-600">*</span>}
                  </label>
                  <select
                    value={typeof val === 'string' ? val : ''}
                    onChange={(e) => onCampoChange(campo.chave, e.target.value)}
                    className={`w-full bg-slate-50 border p-2.5 rounded-lg text-xs font-medium text-slate-900 focus:outline-none cursor-pointer ${
                      isInvalid ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300 focus:border-slate-800 focus:bg-white'
                    }`}
                  >
                    <option value="">Seleccionar opção...</option>
                    {(campo.opcoes || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              );
            }

            if (campo.tipo === 'number') {
              return (
                <div key={campo.chave} data-field-key={fieldKey} className="space-y-1">
                  <label className="block text-xs font-bold text-slate-800">
                    {campo.label} {campo.obrigatorio && <span className="text-rose-600">*</span>}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      placeholder={campo.placeholder || '0'}
                      value={val ?? ''}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        onCampoChange(campo.chave, nextVal);
                        if (campo.alimentaIndicadorPrincipal) {
                          const formatted = nextVal
                            ? campo.unidade
                              ? `${nextVal} ${campo.unidade}`
                              : nextVal
                            : '';
                          onIndicadorValorChange(formatted);
                          if (campo.rotuloIndicadorDerivado) {
                            onIndicadorRotuloChange(campo.rotuloIndicadorDerivado);
                          }
                        }
                      }}
                      className={`w-full bg-slate-50 border p-2.5 rounded-lg text-xs font-semibold text-slate-900 tabular-nums focus:outline-none pr-20 ${
                        isInvalid ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300 focus:border-slate-800 focus:bg-white'
                      }`}
                    />
                    {campo.unidade && (
                      <span className="absolute right-3 text-[11px] font-bold text-slate-500 pointer-events-none">
                        {campo.unidade}
                      </span>
                    )}
                  </div>
                </div>
              );
            }

            return (
              <div key={campo.chave} data-field-key={fieldKey} className="space-y-1">
                <label className="block text-xs font-bold text-slate-800">
                  {campo.label} {campo.obrigatorio && <span className="text-rose-600">*</span>}
                </label>
                <input
                  type="text"
                  placeholder={campo.placeholder || ''}
                  value={typeof val === 'string' ? val : ''}
                  onChange={(e) => onCampoChange(campo.chave, e.target.value)}
                  className={`w-full bg-slate-50 border p-2.5 rounded-lg text-xs font-medium text-slate-900 focus:outline-none ${
                    isInvalid ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300 focus:border-slate-800 focus:bg-white'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Indicador Principal da Ficha (Linha limpa, sem caixa pesada aninhada) */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div data-field-key="indicadorValor" className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700 uppercase">
              Valor do Indicador na Ficha *
            </label>
            <input
              type="text"
              placeholder={schema.placeholderIndicadorPadrao}
              value={indicadorValor}
              onChange={(e) => onIndicadorValorChange(e.target.value)}
              className={`w-full bg-slate-50 border focus:bg-white p-2.5 rounded-lg text-xs font-bold text-slate-900 tabular-nums focus:outline-none ${
                invalidFieldKey === 'indicadorValor' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
          </div>
          <div data-field-key="indicadorRotulo" className="space-y-1">
            <label className="block text-[11px] font-bold text-slate-700 uppercase">
              Rótulo do Indicador na Ficha *
            </label>
            <input
              type="text"
              placeholder={schema.rotuloIndicadorPadrao}
              value={indicadorRotulo}
              onChange={(e) => onIndicadorRotuloChange(e.target.value)}
              className={`w-full bg-slate-50 border focus:bg-white p-2.5 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none ${
                invalidFieldKey === 'indicadorRotulo' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300'
              }`}
            />
          </div>
        </div>
      </div>

      {/* Bloco 2: Serviços Oferecidos & Infraestruturas Disponíveis (Divisória limpa, zero ícones decorativos) */}
      <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Serviços Oferecidos */}
        <div
          data-field-key="servicos"
          className={`space-y-3 rounded-lg ${invalidFieldKey === 'servicos' ? 'p-2 border border-rose-400 bg-rose-50/40' : ''}`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Serviços Oferecidos *
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              {servicosSelecionados.length} sel.
            </span>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {Array.from(new Set([...schema.servicosSugeridos, ...servicosSelecionados])).map((srv) => {
              const checked = servicosSelecionados.includes(srv);
              return (
                <button
                  key={srv}
                  type="button"
                  onClick={() => toggleListaItem(servicosSelecionados, onServicosChange, srv)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-slate-50 border-slate-800 text-slate-900 font-semibold'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                      checked ? 'text-white border-transparent' : 'bg-white border-slate-300'
                    }`}
                    style={checked ? { backgroundColor: corHex } : undefined}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="leading-snug">{srv}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-1.5 pt-1">
            <input
              type="text"
              placeholder="Adicionar outro serviço..."
              value={novoServicoExtra}
              onChange={(e) => setNovoServicoExtra(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  adicionarServicoExtra();
                }
              }}
              className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:bg-white"
            />
            <button
              type="button"
              onClick={adicionarServicoExtra}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>

        {/* Infraestruturas Disponíveis */}
        <div
          data-field-key="infraestruturas"
          className={`space-y-3 rounded-lg ${invalidFieldKey === 'infraestruturas' ? 'p-2 border border-rose-400 bg-rose-50/40' : ''}`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
              Infraestruturas Disponíveis *
            </span>
            <span className="text-[11px] font-mono tabular-nums text-slate-500">
              {infraestruturasSelecionadas.length} sel.
            </span>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {Array.from(new Set([...schema.infraestruturasSugeridas, ...infraestruturasSelecionadas])).map((inf) => {
              const checked = infraestruturasSelecionadas.includes(inf);
              return (
                <button
                  key={inf}
                  type="button"
                  onClick={() => toggleListaItem(infraestruturasSelecionadas, onInfraestruturasChange, inf)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg border text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-slate-50 border-slate-800 text-slate-900 font-semibold'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                      checked ? 'text-white border-transparent' : 'bg-white border-slate-300'
                    }`}
                    style={checked ? { backgroundColor: corHex } : undefined}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="leading-snug">{inf}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-1.5 pt-1">
            <input
              type="text"
              placeholder="Adicionar outra infraestrutura..."
              value={novaInfraExtra}
              onChange={(e) => setNovaInfraExtra(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  adicionarInfraExtra();
                }
              }}
              className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:bg-white"
            />
            <button
              type="button"
              onClick={adicionarInfraExtra}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
