import React from 'react';
import { 
  X, 
  Building2, 
  MapPin, 
  User, 
  Phone, 
  Clock, 
  ShieldCheck, 
  Layers, 
  FileText, 
  AlertCircle,
  Activity,
  CheckCircle2,
  Calendar,
  Image as ImageIcon
} from 'lucide-react';
import { UnidadeGenerica } from '../../data/direcoesData';
import { getDefaultCategoryPhotos } from '../../data/municipalStore';
import { getDefaultDirectorPhoto } from '../../data/direcoesEntidadesData';

interface AdminUnidadeGenericaDetalheModalProps {
  unidade: UnidadeGenerica | null;
  isOpen: boolean;
  onClose: () => void;
  direcaoNome?: string;
  direcaoSigla?: string;
  userRole?: string;
  isReadOnly?: boolean;
}

export const AdminUnidadeGenericaDetalheModal: React.FC<AdminUnidadeGenericaDetalheModalProps> = ({
  unidade,
  isOpen,
  onClose,
  direcaoNome,
  direcaoSigla,
  userRole = 'admin_geral',
  isReadOnly = true
}) => {
  if (!isOpen || !unidade) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
        
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-start justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="space-y-1.5 min-w-0">
            {/* Breadcrumb: Direcção → Instituições → Instituição */}
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 flex-wrap">
              <span>Direcções</span>
              <span>/</span>
              <span className="text-blue-400">{direcaoSigla || 'Direcção'}</span>
              <span>/</span>
              <span>Instituições</span>
              <span>/</span>
              <span className="text-white truncate max-w-[200px]">{unidade.nome}</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight truncate">
                {unidade.nome}
              </h2>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-400/30 uppercase">
                {unidade.categoria}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                {unidade.estado}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            title="Fechar Ficha"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* READ-ONLY BANNER FOR ADMINS */}
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-[#1054A3] shrink-0" />
            <span className="text-xs text-blue-950 font-semibold truncate">
              <strong>Visão Global & Somente Leitura:</strong> Consulta integral da ficha da instituição conforme concedida à Direção.
            </span>
          </div>
          <span className="text-[10px] font-extrabold text-[#1054A3] uppercase bg-white px-2 py-0.5 rounded border border-blue-200 shrink-0">
            {userRole.replace('_', ' ')}
          </span>
        </div>

        {/* MODAL BODY */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 text-slate-700 text-xs">
          
          {/* SECTION 1: DADOS GERAIS & IDENTIFICAÇÃO */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-1.5">
              <Building2 className="w-4 h-4 text-[#1054A3]" />
              <span>Identificação & Enquadramento Orgânico</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Instituição / Unidade
                </span>
                <p className="font-bold text-slate-900 text-sm">{unidade.nome}</p>
                <p className="text-[11px] text-slate-500">{unidade.categoria}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Direção Tutelar
                </span>
                <p className="font-bold text-slate-900">{direcaoNome || 'Direção Municipal'}</p>
                <p className="text-[11px] text-[#1054A3] font-semibold">{direcaoSigla || 'DMC'}</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Regime de Visibilidade
                </span>
                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                    unidade.visibilidade === 'publico' 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : unidade.visibilidade === 'interno'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {unidade.visibilidade}
                  </span>
                  <span className="text-[10px] text-slate-500">Acesso Concedido</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: LOCALIZAÇÃO & CONTACTOS */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-1.5">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>Localização & Contactos Oficiais</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Distrito Urbano</span>
                    <p className="font-bold text-slate-900">{unidade.distrito}</p>
                  </div>
                </div>
                <div className="pt-1.5 border-t border-slate-200/60 text-[11px] text-slate-600">
                  <span className="text-slate-400">Endereço: </span>
                  <span className="font-medium text-slate-800">{unidade.localizacaoTexto}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-200 border-2 border-[#1054A3] shrink-0 shadow-2xs">
                    <img 
                      src={unidade.director?.fotoUrl || unidade.director?.foto || unidade.fotoUrl || getDefaultDirectorPhoto(0)}
                      alt="Director"
                      className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] font-black uppercase text-[#1054A3] block leading-tight">
                      Director da Instituição
                    </span>
                    <p className="font-bold text-slate-900 text-xs truncate leading-tight mt-0.5">
                      {unidade.director?.nome || unidade.responsavel}
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium truncate leading-tight">
                      {unidade.director?.cargo || 'Director / Responsável'}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200/60 flex items-center gap-2 text-[11px] text-slate-600">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-800">{unidade.contacto}</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2.5: FOTOGRAFIAS DA INFRAESTRUTURA (MÍNIMO 2 FOTOS) */}
          {(() => {
            const defaultPhotos = getDefaultCategoryPhotos(unidade.categoria);
            const infraFotos = (unidade.fotos && unidade.fotos.length >= 2)
              ? unidade.fotos
              : (unidade.fotos && unidade.fotos.length === 1)
                ? [unidade.fotos[0], defaultPhotos[1] || defaultPhotos[0]]
                : [defaultPhotos[0] || 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80', defaultPhotos[1] || 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&auto=format&fit=crop&q=80'];

            return (
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-1.5">
                  <ImageIcon className="w-4 h-4 text-[#1054A3]" />
                  <span>Fotografias da Infraestrutura (Mínimo 2 Fotos)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {infraFotos.slice(0, 2).map((foto, idx) => (
                    <div key={idx} className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-40 relative group">
                      <img 
                        src={foto} 
                        alt={`${unidade.nome} - Foto ${idx + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => { (e.target as HTMLImageElement).src = defaultPhotos[idx] || defaultPhotos[0]; }}
                      />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold rounded">
                        Foto {idx + 1}: {idx === 0 ? 'Fachada / Entrada' : 'Instalações Internas'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* SECTION 3: DETALHES OPERACIONAIS & CAPACIDADE */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-1.5">
              <Layers className="w-4 h-4 text-amber-600" />
              <span>Capacidade, Atribuições & Especificações</span>
            </h3>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
              {unidade.capacidadeOuTamanho && (
                <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500 font-medium">Capacidade Instalada / Dimensão:</span>
                  <span className="font-bold text-slate-900 bg-white px-2.5 py-0.5 rounded-md border border-slate-200 shadow-2xs">
                    {unidade.capacidadeOuTamanho}
                  </span>
                </div>
              )}

              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                  Descrição & Atribuições Operacionais
                </span>
                <p className="text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200/60">
                  {unidade.detalhes}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Registo Municipal Válido</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Vistoria Regularizada</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-600">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Supervisão Ativa</span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 4: INFORMAÇÕES DE SUPERVISÃO E PROCESSOS */}
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Regra Institucional de Consulta</span>
            </div>
            <p className="text-[11px] text-amber-800 leading-normal">
              Esta instituição integra a rede de órgãos municipais supervisionados pela Administração Municipal de Cacuaco.
              Os Administradores Geral e Adjunto dispõem de consulta integral e em tempo real dos registos e processos desta unidade sem necessidade de intervenção nos fluxos operacionais.
            </p>
          </div>

        </div>

        {/* MODAL FOOTER */}
        <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Dados sincronizados com o portal municipal</span>
          </div>

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Fechar Ficha
          </button>
        </div>

      </div>
    </div>
  );
};
