import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Copy, Check, Download, Search, X, FileText } from 'lucide-react';
import { CitizenProtocol } from '../../data/municipalStore';
import {
  converterProtocoloParaPdfOptions,
  descarregarSomenteFichaOficial
} from '../../utils/pdfDocumentGenerator';

interface ProtocoloConfirmacaoModalProps {
  protocolo: CitizenProtocol | null;
  titulo?: string;
  subtitulo?: string;
  onClose: () => void;
  onAcompanhar?: (codigo: string) => void;
}

export const ProtocoloConfirmacaoModal: React.FC<ProtocoloConfirmacaoModalProps> = ({
  protocolo,
  titulo = 'Registo Submetido com Sucesso!',
  subtitulo = 'Guarde o seu código de protocolo oficial para acompanhar todo o andamento do processo em tempo real.',
  onClose,
  onAcompanhar
}) => {
  const navigate = useNavigate();
  const [copiado, setCopiado] = useState(false);

  if (!protocolo) return null;

  const handleCopiar = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(protocolo.protocolo).catch(() => {});
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const handleBaixarFicha = () => {
    const opts = converterProtocoloParaPdfOptions(protocolo);
    descarregarSomenteFichaOficial(opts, `Ficha_Oficial_${protocolo.protocolo}.pdf`);
  };

  const handleAcompanhar = () => {
    if (onAcompanhar) {
      onAcompanhar(protocolo.protocolo);
      onClose();
      return;
    }
    onClose();
    navigate(`/contactos?tab=protocolo&codigo=${encodeURIComponent(protocolo.protocolo)}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 my-8">
        <div className="bg-[#0F52BA] text-white p-5 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-300/40 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold leading-tight">
                {titulo}
              </h3>
              <p className="text-xs text-blue-100 mt-1 leading-relaxed">
                {subtitulo}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-white/15 rounded-lg text-white transition-colors cursor-pointer shrink-0"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {/* Código de Protocolo em Destaque */}
          <div className="bg-slate-50 border-2 border-dashed border-[#0F52BA]/35 rounded-xl p-4 text-center space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Número Oficial de Protocolo
            </span>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="font-mono font-black text-xl sm:text-2xl text-[#0F52BA] tracking-wide select-all">
                {protocolo.protocolo}
              </span>
              <button
                type="button"
                onClick={handleCopiar}
                className="px-2.5 py-1 bg-white hover:bg-blue-50 text-[#0F52BA] border border-blue-200 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                {copiado ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Utilize este código para acompanhar o andamento e despachos do processo.
            </p>
          </div>

          {/* Resumo Estruturado */}
          <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 text-xs">
            <div className="px-3.5 py-2.5 flex justify-between gap-3">
              <span className="text-slate-500 font-medium">Assunto / Instituição</span>
              <span className="font-bold text-slate-900 text-right truncate max-w-[65%]">
                {protocolo.dadosCriacaoEntidade?.nomeEntidade || protocolo.assunto}
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex justify-between gap-3">
              <span className="text-slate-500 font-medium">Responsável / Requerente</span>
              <span className="font-semibold text-slate-800 text-right">{protocolo.cidadaoNome}</span>
            </div>
            <div className="px-3.5 py-2.5 flex justify-between gap-3">
              <span className="text-slate-500 font-medium">Direção / Setor</span>
              <span className="font-semibold text-[#0F52BA] text-right">{protocolo.setorResponsavel}</span>
            </div>
            <div className="px-3.5 py-2.5 flex justify-between gap-3">
              <span className="text-slate-500 font-medium">Estado Atual</span>
              <span className="font-bold text-emerald-700 text-right">{protocolo.status}</span>
            </div>
            <div className="px-3.5 py-2.5 flex justify-between gap-3">
              <span className="text-slate-500 font-medium">Data de Registo</span>
              <span className="text-slate-700 font-mono text-right">{protocolo.dataSubmissao}</span>
            </div>
          </div>

          {/* Ações */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleBaixarFicha}
              className="flex-1 py-2.5 px-4 bg-[#0F52BA] hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>Ficha Oficial (PDF)</span>
            </button>
            <button
              type="button"
              onClick={handleAcompanhar}
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Search className="w-4 h-4" />
              <span>Acompanhar Andamento</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Concluir e Fechar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
