import React, { useState } from 'react';
import { 
  CheckCircle2, Clock, AlertTriangle, XCircle, ArrowRight, ShieldCheck, 
  FileText, Building2, Newspaper, Eye, MessageSquare, Check, X, RotateCcw
} from 'lucide-react';
import { ApprovalStatus } from '../../types';

/*
 =========================================================================
  MÓDULO DE FLUXO DE APROVAÇÃO E REVISÃO DE CONTEÚDO (APPROVAL WORKFLOW)
  
  Hierarquia de Aprovação Oficial:
  Operador Institucional -> Gestor de Instituição -> Gestor Institucional -> Administrador Geral
  
  Estados do Conteúdo:
  - Rascunho
  - Pendente
  - Em_Revisao
  - Aprovado
  - Publicado
  - Rejeitado
  - Arquivado
  
  DOCUMENTAÇÃO FUTURA PHP E MYSQL:
  - Table: `fluxo_aprovacoes`
  - PDO SQL Query:
    SELECT a.*, u.nome AS autor_nome 
    FROM fluxo_aprovacoes a
    JOIN utilizadores u ON a.submetido_por_id = u.id
    WHERE a.approval_status = :status;
 =========================================================================
*/

export interface ItemAprovacaoMock {
  id: string;
  modulo: 'noticias' | 'instituicoes' | 'servicos' | 'eventos';
  titulo: string;
  submetidoPor: string;
  cargoAutor: string;
  dataSubmissao: string;
  approvalStatus: ApprovalStatus;
  resumoConteudo: string;
  historicoAprovacao: {
    etapa: string;
    responsavel: string;
    data: string;
    status: string;
    observacao?: string;
  }[];
}

interface AdminAprovacoesProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
  userEmail?: string;
  userDirecaoScope?: string;
}

export const AdminAprovacoes: React.FC<AdminAprovacoesProps> = ({
  onShowFeedback,
  userRole = 'admin_geral',
  userEmail = 'admin.geral@cacuaco.gov.ao',
  userDirecaoScope
}) => {
  const [itensAprovacao, setItensAprovacao] = useState<ItemAprovacaoMock[]>(() => {
    try {
      const stored = localStorage.getItem('cacuaco_aprovacoes_prod_v2');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [filtroModulo, setFiltroModulo] = useState<string>('todos');

  const handleAprovar = (id: string, titulo: string) => {
    /* 
     * PHP & MySQL Integration Point:
     * POST /api/v1/aprovacoes/aprovar.php
     * SQL: UPDATE fluxo_aprovacoes SET approval_status = 'Publicado', aprovado_por = :userEmail WHERE id = :id
     */
    setItensAprovacao(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          approvalStatus: 'Publicado' as ApprovalStatus,
          historicoAprovacao: [
            ...item.historicoAprovacao,
            { etapa: 'Aprovação Final', responsavel: userEmail, data: new Date().toLocaleString(), status: 'Publicado' }
          ]
        };
      }
      return item;
    }));
    onShowFeedback(`Sucesso! O item "${titulo}" foi aprovado e publicado com sucesso no portal.`);
  };

  const handleRejeitar = (id: string, titulo: string) => {
    const obs = prompt(`Indique a razão para devolver/rejeitar "${titulo}":`);
    if (obs !== null) {
      setItensAprovacao(prev => prev.map(item => {
        if (item.id === id) {
          return {
            ...item,
            approvalStatus: 'Rejeitado' as ApprovalStatus,
            historicoAprovacao: [
              ...item.historicoAprovacao,
              { etapa: 'Revisão / Rejeição', responsavel: userEmail, data: new Date().toLocaleString(), status: 'Rejeitado', observacao: obs }
            ]
          };
        }
        return item;
      }));
      onShowFeedback(`Item "${titulo}" devolvido para revisão do autor com observação.`);
    }
  };

  const filtered = itensAprovacao.filter(item => {
    if (userDirecaoScope && (userRole === 'gestor_institucional' || userRole === 'gestor_direcao' || userRole === 'gestor_instituicao' || userRole === 'operador_institucional' || userRole === 'operador')) {
      if (userDirecaoScope === 'educacao') {
        const isEducacao = item.modulo === 'instituicoes' || item.titulo.toLowerCase().includes('docente') || item.titulo.toLowerCase().includes('itttic') || item.titulo.toLowerCase().includes('escola');
        if (!isEducacao) return false;
      } else if (userDirecaoScope === 'saude') {
        const isSaude = item.modulo === 'instituicoes' || item.titulo.toLowerCase().includes('vacina') || item.titulo.toLowerCase().includes('saúde') || item.titulo.toLowerCase().includes('hospital');
        if (!isSaude) return false;
      }
    }
    return filtroModulo === 'todos' || item.modulo === filtroModulo;
  });

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      
      {/* CABEÇALHO COM FLUXO DE GOVERNANÇA */}
      <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#1054A3]" />
              <h3 className="text-sm font-extrabold text-[#1054A3] uppercase tracking-wide">
                Aprovações & Controlo de Governação Municipal
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Fila de pedidos aguardando validação ({filtered.length})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-slate-600">Filtrar por:</label>
            <select 
              value={filtroModulo}
              onChange={(e) => setFiltroModulo(e.target.value)}
              className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
            >
              <option value="todos">Todos os Módulos</option>
              <option value="instituicoes">Instituições & Escolas</option>
              <option value="noticias">Notícias & Comunicados</option>
              <option value="servicos">Serviços Municipais</option>
            </select>
          </div>
        </div>

        {/* Quadro Esquemático de Governação */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 space-y-1">
            <div className="font-extrabold text-[#1054A3] flex items-center gap-1.5 text-[11px] uppercase">
              <Building2 className="w-3.5 h-3.5" />
              <span>1. Ações Operacionais & Institucionais</span>
            </div>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              Matrículas, turmas, escalas e cadastros de unidades: 
              <strong className="text-slate-800"> Operador → Gestor de Instituição (Diretor) / Gestor de Direção</strong> (Decisão & Autorização).
            </p>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-1">
            <div className="font-extrabold text-emerald-800 flex items-center gap-1.5 text-[11px] uppercase">
              <Newspaper className="w-3.5 h-3.5" />
              <span>2. Publicações & Mídia do Portal</span>
            </div>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              Notícias, Eventos e Fotos da Galeria: 
              <strong className="text-slate-800"> Operador → Administrador da Plataforma Digital</strong> (sem necessidade de aprovação do Diretor da Escola/Unidade).
            </p>
          </div>
        </div>
      </div>

      {/* CARD DE ITENS NA FILA */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-3 shadow-xs">
            <div className="w-12 h-12 bg-blue-50 text-blue-700 rounded-2xl flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-800">Fila de Aprovações Vazia</h4>
              <p className="text-xs text-slate-500 max-w-md">
                Não existem pedidos pendentes de aprovação neste momento. Novos conteúdos submetidos por operadores ou cidadãos aparecerão aqui para validação.
              </p>
            </div>
          </div>
        ) : (
          filtered.map((item) => (
            <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-blue-300 transition-all space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[9px] px-2 py-0.5 rounded font-black uppercase bg-blue-100 text-blue-800">
                    {item.modulo}
                  </span>
                  <h4 className="text-sm font-extrabold text-slate-900 mt-1">{item.titulo}</h4>
                </div>

                <span className={`px-2.5 py-1 rounded-lg text-xs font-black inline-flex items-center gap-1 ${
                  item.approvalStatus === 'Publicado' 
                    ? 'bg-emerald-100 text-emerald-800' 
                    : item.approvalStatus === 'Rejeitado'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-900'
                }`}>
                  <Clock className="w-3.5 h-3.5" />
                  <span>{item.approvalStatus}</span>
                </span>
              </div>

              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                {item.resumoConteudo}
              </p>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs">
                <div className="text-[11px] text-slate-500">
                  <span>Submetido por: <strong>{item.submetidoPor}</strong> ({item.cargoAutor}) — {item.dataSubmissao}</span>
                </div>

                {['admin_geral', 'admin_auxiliar', 'gestor_institucional'].includes(userRole) && item.approvalStatus !== 'Publicado' && (
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => handleAprovar(item.id, item.titulo)}
                      className="flex-1 sm:flex-initial px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Aprovar & Publicar
                    </button>

                    <button
                      onClick={() => handleRejeitar(item.id, item.titulo)}
                      className="flex-1 sm:flex-initial px-3 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Devolver / Rejeitar
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
};
