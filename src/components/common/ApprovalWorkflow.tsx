import React from 'react';
import { CheckCircle2, Clock, AlertCircle, FileCheck, Send, ShieldCheck, Eye } from 'lucide-react';

/**
 * COMPONENTE REUTILIZÁVEL PARA FLUXO DE APROVAÇÃO E REVISÃO
 * 
 * ESTADOS PADRONIZADOS DO FLUXO:
 * 1. Criado (Rascunho Inicial pelo Técnico)
 * 2. Pendente (Aguardando Triagem pelo Diretor de Área)
 * 3. Em Revisão (Em Análise pelo Chefe de Departamento)
 * 4. Aprovado (Aprovado pelo Administrador / Secretário)
 * 5. Publicado (Disponível Publicamente no Portal Oficial)
 * 
 * APLICAÇÃO PRÁTICA NO PORTAL:
 * - Notícias & Comunicados Oficiais
 * - Cadastro de Escolas e Centros de Saúde
 * - Documentos e Leis Municipais
 * - Banners e Campanhas Institucionais
 * - Pedidos e Respostas ao Munícipe
 * 
 * DOCUMENTAÇÃO FUTURA INTEGRAÇÃO PHP & MYSQL:
 * - PHP Endpoint: POST /api/v1/workflow/transitar.php
 * - SQL PDO:
 *   UPDATE {tabela_modulo} 
 *   SET approval_status = :novo_estado, 
 *       aprovado_por = :utilizador, 
 *       data_aprovacao = NOW() 
 *   WHERE id = :item_id;
 */

export type ApprovalStatus = 'Criado' | 'Pendente' | 'Em Revisão' | 'Aprovado' | 'Publicado';

interface ApprovalWorkflowProps {
  currentStatus: ApprovalStatus;
  onStatusChange?: (newStatus: ApprovalStatus, remarks?: string) => void;
  showTimeline?: boolean;
  canEdit?: boolean;
  itemTitle?: string;
  moduloNome?: string;
}

export const ApprovalWorkflow: React.FC<ApprovalWorkflowProps> = ({
  currentStatus = 'Criado',
  onStatusChange,
  showTimeline = true,
  canEdit = true,
  itemTitle = 'Item do Sistema',
  moduloNome = 'Geral'
}) => {
  const steps: { key: ApprovalStatus; label: string; icon: any; color: string; desc: string }[] = [
    { key: 'Criado', label: 'Criado', icon: Clock, color: 'bg-slate-100 text-slate-700 border-slate-300', desc: 'Rascunho inicial do conteúdo criado pelo técnico.' },
    { key: 'Pendente', label: 'Pendente', icon: Send, color: 'bg-amber-100 text-amber-800 border-amber-300', desc: 'Aguardando distribuição e triagem.' },
    { key: 'Em Revisão', label: 'Em Revisão', icon: Eye, color: 'bg-blue-100 text-blue-800 border-blue-300', desc: 'Análise de conformidade legal e institucional.' },
    { key: 'Aprovado', label: 'Aprovado', icon: FileCheck, color: 'bg-indigo-100 text-indigo-800 border-indigo-300', desc: 'Aprovado pelas autoridades competentes.' },
    { key: 'Publicado', label: 'Publicado', icon: ShieldCheck, color: 'bg-emerald-100 text-emerald-800 border-emerald-300', desc: 'Ativo e visível aos cidadãos no Portal Oficial.' }
  ];

  const currentIndex = steps.findIndex(s => s.key === currentStatus);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Criado':
        return <span className="bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Criado</span>;
      case 'Pendente':
        return <span className="bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Pendente</span>;
      case 'Em Revisão':
        return <span className="bg-blue-100 text-blue-800 border border-blue-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" /> Em Revisão</span>;
      case 'Aprovado':
        return <span className="bg-indigo-100 text-indigo-800 border border-indigo-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><FileCheck className="w-3.5 h-3.5" /> Aprovado</span>;
      case 'Publicado':
        return <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Publicado</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 border border-slate-300 px-2.5 py-1 rounded-full text-xs font-bold">{status}</span>;
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-4">
      {/* Target Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Fluxo de Aprovação Reutilizável ({moduloNome})
          </span>
          <h4 className="font-bold text-slate-900 text-sm">
            {itemTitle}
          </h4>
        </div>
        <div>
          {getStatusBadge(currentStatus)}
        </div>
      </div>

      {/* Stepper Timeline Visual */}
      {showTimeline && (
        <div className="relative py-2">
          {/* Progress Bar Background */}
          <div className="absolute top-1/2 left-4 right-4 h-1 bg-slate-200 -translate-y-1/2 z-0 hidden sm:block" />
          
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 relative z-10">
            {steps.map((step, idx) => {
              const isPast = idx < currentIndex;
              const isCurrent = idx === currentIndex;
              const StepIcon = step.icon;

              return (
                <div
                  key={step.key}
                  className={`flex sm:flex-col items-center gap-3 sm:gap-2 p-2 rounded-xl text-center transition-all ${
                    isCurrent
                      ? 'bg-blue-50/80 border border-blue-200 shadow-xs'
                      : 'bg-slate-50/50'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                    isCurrent
                      ? 'bg-[#1054A3] text-white ring-4 ring-blue-100'
                      : isPast
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}>
                    {isPast ? <CheckCircle2 className="w-4 h-4" /> : <StepIcon className="w-4 h-4" />}
                  </div>

                  <div className="text-left sm:text-center">
                    <p className={`text-xs font-bold ${isCurrent ? 'text-[#1054A3]' : 'text-slate-700'}`}>
                      {step.label}
                    </p>
                    <p className="text-[10px] text-slate-500 line-clamp-1">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Transição Manual / Ações do Painel */}
      {canEdit && onStatusChange && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-bold text-slate-700">
            Ações de Transição de Estado:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {steps.map((s) => (
              <button
                key={s.key}
                disabled={s.key === currentStatus}
                onClick={() => onStatusChange(s.key, `Estado alterado manualmente para ${s.key}`)}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                  s.key === currentStatus
                    ? 'bg-slate-300 text-slate-600 cursor-not-allowed opacity-60'
                    : 'bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 shadow-xs active:scale-95'
                }`}
              >
                Mudar p/ {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
