import React from 'react';
import { AlertCircle } from 'lucide-react';
import { FotoUploadField } from './FotoUploadField';

export interface FotoSlotMatrix4Props {
  directorFoto: string;
  onDirectorFotoChange: (url: string) => void;
  foto1: string;
  onFoto1Change: (url: string) => void;
  foto2: string;
  onFoto2Change: (url: string) => void;
  foto3: string;
  onFoto3Change: (url: string) => void;
  directorNomePreview?: string;
  directorCargoPreview?: string;
  instituicaoNomePreview?: string;
  corHex?: string;
  erroValidacao?: boolean;
  onRestoreDefaults?: () => void;
}

export const FotoSlotMatrix4: React.FC<FotoSlotMatrix4Props> = ({
  directorFoto,
  onDirectorFotoChange,
  foto1,
  onFoto1Change,
  foto2,
  onFoto2Change,
  foto3,
  onFoto3Change,
  erroValidacao = false,
  onRestoreDefaults
}) => {
  const filledCount = [directorFoto, foto1, foto2, foto3].filter((v) => Boolean(v && v.trim())).length;

  return (
    <div className="space-y-4 pt-4 border-t border-slate-200">
      {/* Cabeçalho Simples e Limpo com Progresso */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div className="space-y-0.5">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
            Fotografias Obrigatórias da Ficha Oficial
          </h4>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Carregue um ficheiro do dispositivo ou cole uma URL para cada uma das 4 fotografias abaixo.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-[11px] font-bold font-mono tabular-nums px-2.5 py-1 rounded-md border ${
              filledCount === 4
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : erroValidacao
                  ? 'bg-rose-50 text-rose-800 border-rose-300'
                  : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            {filledCount}/4 Carregadas
          </span>
          {onRestoreDefaults && (
            <button
              type="button"
              onClick={onRestoreDefaults}
              className="text-[11px] font-semibold text-slate-700 hover:text-slate-900 bg-white border border-slate-300 px-2.5 py-1 rounded-md cursor-pointer transition-colors"
            >
              Sugestão Padrão
            </button>
          )}
        </div>
      </div>

      {/* Grelha 2x2 Limpa com os 4 Campos Obrigatórios (Upload Local ou URL) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`p-3 rounded-xl border ${!directorFoto && erroValidacao ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 bg-white'}`}>
          <FotoUploadField
            id="slot-foto-director"
            label="Foto do Director / Coordenador"
            sublabel="Carregue do dispositivo ou cole o link na aba Link URL"
            fotoUrl={directorFoto}
            onChange={onDirectorFotoChange}
            preset="perfil"
            required
          />
        </div>

        <div className={`p-3 rounded-xl border ${!foto1 && erroValidacao ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 bg-white'}`}>
          <FotoUploadField
            id="slot-foto-fachada"
            label="Foto 1: Capa Principal (Fachada)"
            sublabel="Vista exterior frontal que identifica a instituição"
            fotoUrl={foto1}
            onChange={onFoto1Change}
            preset="fachada"
            required
          />
        </div>

        <div className={`p-3 rounded-xl border ${!foto2 && erroValidacao ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 bg-white'}`}>
          <FotoUploadField
            id="slot-foto-infra-1"
            label="Foto 2: Infraestrutura Interior / Operacional"
            sublabel="Interior, balcão, bancadas ou área principal de atendimento"
            fotoUrl={foto2}
            onChange={onFoto2Change}
            preset="infraestrutura"
            required
          />
        </div>

        <div className={`p-3 rounded-xl border ${!foto3 && erroValidacao ? 'border-rose-400 bg-rose-50/30' : 'border-slate-200 bg-white'}`}>
          <FotoUploadField
            id="slot-foto-infra-2"
            label="Foto 3: Equipamento / Espaço Complementar"
            sublabel="Armazém, balneários, equipamentos técnicos ou anexo"
            fotoUrl={foto3}
            onChange={onFoto3Change}
            preset="instituicao"
            required
          />
        </div>
      </div>

      {erroValidacao && filledCount < 4 && (
        <div className="p-2.5 bg-rose-50 border border-rose-300 rounded-lg text-xs font-semibold text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            Todas as 4 fotografias são obrigatórias (Foto do Director, Capa Principal, Infraestrutura e Espaço Complementar).
          </span>
        </div>
      )}
    </div>
  );
};
