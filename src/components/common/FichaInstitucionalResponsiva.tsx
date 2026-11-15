import React, { useState } from 'react';
import {
  FileDown,
  Edit3,
  X,
  User,
  Building2,
  Maximize2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { DadosFichaNormalizados } from '../../data/direcoesFormulariosSchema';
import { descarregarImagemSegura } from '../../utils/pdfDocumentGenerator';

export interface FichaInstitucionalResponsivaProps {
  dados: DadosFichaNormalizados;
  onDownloadPdf?: () => void;
  onEdit?: () => void;
  canEdit?: boolean;
  onClose?: () => void;
  embedded?: boolean;
}

export const FichaInstitucionalResponsiva: React.FC<FichaInstitucionalResponsivaProps> = ({
  dados,
  onDownloadPdf,
  onEdit,
  canEdit = false,
  onClose,
  embedded = false
}) => {
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);
  const { identidade } = dados;

  const todasFotosGaleria = [
    ...(dados.directorFoto
      ? [{ titulo: `Director / Responsável: ${dados.directorNome}`, url: dados.directorFoto }]
      : []),
    ...dados.imagensInstituicao.map((img) => ({
      titulo: img.titulo,
      url: img.url
    }))
  ];

  const abrirZoomPorUrl = (url: string) => {
    const idx = todasFotosGaleria.findIndex((f) => f.url === url);
    setZoomIndex(idx >= 0 ? idx : 0);
  };

  return (
    <div
      className={`bg-white border border-slate-200 overflow-hidden ${
        embedded ? 'rounded-xl' : 'rounded-2xl shadow-xl'
      }`}
    >
      {/* 1. CABEÇALHO INSTITUCIONAL COM IDENTIDADE PRÓPRIA DA DIREÇÃO */}
      <div
        className="text-white px-4 py-4 sm:px-6 sm:py-5"
        style={{ backgroundColor: identidade.corHex }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium tracking-wider uppercase text-white/85">
              <span>República de Angola</span>
              <span aria-hidden="true">·</span>
              <span>{identidade.sigla}</span>
              <span aria-hidden="true">·</span>
              <span>{identidade.tituloFicha}</span>
            </div>

            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white break-words">
              {dados.nomeEntidade}
            </h2>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/90">
              <span>{dados.categoriaLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Gestão {dados.tipoGestaoLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{dados.distrito}, {dados.bairro}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                className="px-3 py-1.5 bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0 transition-colors"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ficha Oficial (PDF)</span>
                <span className="sm:hidden">PDF</span>
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-white/85 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer transition-colors"
                aria-label="Fechar Ficha"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. BARRA COMPACTA DE INDICADORES CHAVE */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/50">
        <div className="px-4 py-2.5 sm:px-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            {dados.indicadorPrincipal.rotulo}
          </span>
          <strong className="text-sm sm:text-base font-bold tabular-nums block" style={{ color: identidade.corHex }}>
            {dados.indicadorPrincipal.valor}
          </strong>
        </div>

        <div className="px-4 py-2.5 sm:px-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Referência / Protocolo
          </span>
          <strong className="text-xs sm:text-sm font-bold text-slate-900 font-mono tabular-nums block truncate">
            {dados.codigoReferencia}
          </strong>
        </div>

        <div className="px-4 py-2.5 sm:px-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Situação
          </span>
          <strong className="text-xs sm:text-sm font-bold text-slate-900 block">
            {dados.status}
          </strong>
        </div>

        <div className="px-4 py-2.5 sm:px-5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Regime / Tutela
          </span>
          <strong className="text-xs sm:text-sm font-bold text-slate-900 block truncate">
            {dados.tipoGestaoLabel} · {identidade.sigla}
          </strong>
        </div>
      </div>

      {/* 3. CORPO PRINCIPAL SIMPLIFICADO COM DIVISÓRIAS FINAS E MAIS ESPAÇO */}
      <div className="p-4 sm:p-6 space-y-5">
        {/* SECÇÃO A: LIDERANÇA E LOCALIZAÇÃO */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-4 border-b border-slate-200">
          <div className="lg:col-span-6 flex items-center gap-3.5">
            <div
              onClick={() => dados.directorFoto && abrirZoomPorUrl(dados.directorFoto)}
              className={`w-16 h-16 rounded-lg overflow-hidden border-2 bg-slate-100 shrink-0 flex items-center justify-center relative group ${
                dados.directorFoto ? 'cursor-pointer' : ''
              }`}
              style={{ borderColor: identidade.corHex }}
            >
              {dados.directorFoto ? (
                <>
                  <img
                    src={dados.directorFoto}
                    alt={dados.directorNome}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Maximize2 className="w-4 h-4 text-white" />
                  </span>
                </>
              ) : (
                <User className="w-7 h-7 text-slate-300" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: identidade.corHex }}>
                Director / Coordenador
              </span>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {dados.directorNome}
              </h3>
              <p className="text-xs text-slate-600 truncate">
                {dados.directorCargo}
              </p>
              {(dados.directorTelefone || dados.directorEmail) && (
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-600 tabular-nums pt-0.5">
                  {dados.directorTelefone && <span>{dados.directorTelefone}</span>}
                  {dados.directorTelefone && dados.directorEmail && <span aria-hidden="true">·</span>}
                  {dados.directorEmail && <span className="truncate">{dados.directorEmail}</span>}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-5">
            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Localização
              </span>
              <p className="font-semibold text-slate-900">
                Distrito de {dados.distrito} · {dados.bairro}
              </p>
              {dados.rua && (
                <p className="text-slate-600">{dados.rua}</p>
              )}
            </div>

            <div className="space-y-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Funcionamento & Registo
              </span>
              {dados.horario && (
                <p className="font-semibold text-slate-900">{dados.horario}</p>
              )}
              {dados.nifOuAlvara && (
                <p className="text-slate-600 font-mono text-[11px]">
                  NIF / Alvará: {dados.nifOuAlvara}
                </p>
              )}
              {!dados.horario && !dados.nifOuAlvara && (
                <p className="text-slate-500">Horário Regular</p>
              )}
            </div>
          </div>
        </div>

        {/* SECÇÃO B: DADOS TÉCNICOS ESPECÍFICOS DO SETOR */}
        {(dados.camposEspecificos.length > 0 || dados.detalhesTexto) && (
          <div className="space-y-2.5 pb-4 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: identidade.corHex }}>
                Dados Técnicos do Setor
              </h4>
              {dados.camposEspecificos.length > 0 && (
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {dados.camposEspecificos.length} parâmetros
                </span>
              )}
            </div>

            {dados.camposEspecificos.length > 0 && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-0 text-xs">
                {dados.camposEspecificos.map((campo) => (
                  <div
                    key={campo.chave}
                    className="py-1.5 border-b border-slate-100 flex flex-col sm:flex-row sm:justify-between gap-1"
                  >
                    <dt className="text-slate-500 font-medium">{campo.label}</dt>
                    <dd className="font-semibold text-slate-900 sm:text-right">{campo.valor || 'Registado'}</dd>
                  </div>
                ))}
              </dl>
            )}

            {dados.detalhesTexto && (
              <p className="text-xs text-slate-700 leading-relaxed pt-1 whitespace-pre-line">
                {dados.detalhesTexto}
              </p>
            )}
          </div>
        )}

        {/* SECÇÃO C: SERVIÇOS OFERECIDOS & INFRAESTRUTURAS DISPONÍVEIS (LISTA LIMPA SEM ÍCONES DECORATIVOS) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-4 border-b border-slate-200">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: identidade.corHex }}>
                Serviços Oferecidos
              </h4>
              <span className="text-[11px] text-slate-500 tabular-nums">{dados.servicos.length}</span>
            </div>
            {dados.servicos.length > 0 ? (
              <ul className="space-y-1 text-xs text-slate-800">
                {dados.servicos.map((serv, i) => (
                  <li key={i} className="leading-snug py-0.5 border-b border-slate-100 last:border-b-0">
                    {serv}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">Nenhum serviço detalhado.</p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: identidade.corHex }}>
                Infraestruturas Disponíveis
              </h4>
              <span className="text-[11px] text-slate-500 tabular-nums">{dados.infraestruturas.length}</span>
            </div>
            {dados.infraestruturas.length > 0 ? (
              <ul className="space-y-1 text-xs text-slate-800">
                {dados.infraestruturas.map((inf, i) => (
                  <li key={i} className="leading-snug py-0.5 border-b border-slate-100 last:border-b-0">
                    {inf}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">Nenhuma infraestrutura detalhada.</p>
            )}
          </div>
        </div>

        {/* SECÇÃO D: REGISTO FOTOGRÁFICO DA INSTITUIÇÃO */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: identidade.corHex }}>
              Registo Fotográfico das Instalações
            </h4>
            <span className="text-[11px] text-slate-500 font-mono tabular-nums">
              {dados.imagensInstituicao.length} imagens
            </span>
          </div>

          {dados.imagensInstituicao.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {dados.imagensInstituicao.map((foto) => (
                <div key={foto.slot} className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col">
                  <div
                    onClick={() => abrirZoomPorUrl(foto.url)}
                    className="aspect-[4/3] bg-slate-100 relative overflow-hidden cursor-pointer group"
                  >
                    <img
                      src={foto.url}
                      alt={foto.titulo}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-2.5 right-2.5 text-[11px] font-semibold text-white truncate">
                      {foto.titulo}
                    </span>
                  </div>
                  <div className="px-2.5 py-1.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px]">
                    <button
                      type="button"
                      onClick={() => abrirZoomPorUrl(foto.url)}
                      className="font-semibold hover:underline cursor-pointer"
                      style={{ color: identidade.corHex }}
                    >
                      Ampliar
                    </button>
                    <button
                      type="button"
                      onClick={() => descarregarImagemSegura(`Foto_${foto.slot}_${dados.nomeEntidade}.webp`, foto.url)}
                      className="font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Descarregar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-slate-300 rounded-lg p-5 text-center text-xs text-slate-500 flex flex-col items-center gap-1.5">
              <Building2 className="w-6 h-6 text-slate-300" />
              <span>Sem fotografias das instalações anexadas.</span>
            </div>
          )}
        </div>
      </div>

      {/* 4. RODAPÉ DE AÇÕES */}
      {(onEdit || onClose || onDownloadPdf) && !embedded && (
        <div className="px-4 py-3 sm:px-6 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {canEdit && onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="px-4 py-2 text-white font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-90"
                style={{ backgroundColor: identidade.corHex }}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Editar Ficha da Instituição</span>
              </button>
            )}
            {onDownloadPdf && (
              <button
                type="button"
                onClick={onDownloadPdf}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-bold rounded-lg cursor-pointer inline-flex items-center gap-1.5 text-xs"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Descarregar Ficha Oficial (PDF)</span>
              </button>
            )}
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg cursor-pointer text-xs"
            >
              Fechar Ficha
            </button>
          )}
        </div>
      )}

      {/* VISOR AMPLIADO */}
      {zoomIndex !== null && todasFotosGaleria[zoomIndex] && (
        <div
          onClick={() => setZoomIndex(null)}
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col"
          >
            <div
              className="px-4 py-3 text-white flex items-center justify-between gap-2"
              style={{ backgroundColor: identidade.corHex }}
            >
              <span className="text-xs font-bold truncate">
                {todasFotosGaleria[zoomIndex].titulo} ({zoomIndex + 1}/{todasFotosGaleria.length})
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    descarregarImagemSegura(
                      `Ficha_Foto_${zoomIndex + 1}.webp`,
                      todasFotosGaleria[zoomIndex].url
                    )
                  }
                  className="px-2.5 py-1 bg-white/20 hover:bg-white/30 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  Descarregar
                </button>
                <button
                  type="button"
                  onClick={() => setZoomIndex(null)}
                  className="p-1 hover:bg-white/20 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="relative bg-slate-950 flex items-center justify-center p-4 min-h-[300px]">
              {todasFotosGaleria.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setZoomIndex((prev) =>
                      prev !== null ? (prev - 1 + todasFotosGaleria.length) % todasFotosGaleria.length : 0
                    )
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <img
                src={todasFotosGaleria[zoomIndex].url}
                alt={todasFotosGaleria[zoomIndex].titulo}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-auto max-w-full object-contain rounded-lg"
              />
              {todasFotosGaleria.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setZoomIndex((prev) =>
                      prev !== null ? (prev + 1) % todasFotosGaleria.length : 0
                    )
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
