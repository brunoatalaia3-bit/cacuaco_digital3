import React, { useState } from 'react';
import { 
  ShieldAlert, Edit3, Plus, Trash2, CheckCircle2, Save,
  Landmark, Phone, Mail, MapPin, Clock, AlertTriangle, 
  Calendar, Shield, AlertCircle, X, Check
} from 'lucide-react';
import { 
  DirecaoFiscalizacaoData, 
  getStoredFiscalizacao, 
  saveStoredFiscalizacao, 
  AcaoFiscalizacaoItem, 
  AvisoFiscalizacaoItem 
} from '../../data/municipalStore';

interface AdminFiscalizacaoSectionProps {
  onShowFeedback: (msg: string) => void;
  isReadOnly?: boolean;
  userRole?: string;
}

export const AdminFiscalizacaoSection: React.FC<AdminFiscalizacaoSectionProps> = ({
  onShowFeedback,
  isReadOnly = false,
  userRole = 'admin_geral'
}) => {
  const [data, setData] = useState<DirecaoFiscalizacaoData>(getStoredFiscalizacao());
  const [activeTab, setActiveTab] = useState<'info' | 'acoes' | 'avisos' | 'contactos'>('info');

  // Edit Info States
  const [editMissao, setEditMissao] = useState(data.missao);
  const [editCompetencias, setEditCompetencias] = useState(data.competencias.join('\n'));

  // Ação Modal States
  const [showAcaoModal, setShowAcaoModal] = useState(false);
  const [editingAcaoId, setEditingAcaoId] = useState<string | null>(null);
  const [acaoTitulo, setAcaoTitulo] = useState('');
  const [acaoDistrito, setAcaoDistrito] = useState('Kicolo');
  const [acaoData, setAcaoData] = useState('');
  const [acaoResumo, setAcaoResumo] = useState('');
  const [acaoTipo, setAcaoTipo] = useState<AcaoFiscalizacaoItem['tipo']>('Comércio');
  const [acaoEstado, setAcaoEstado] = useState<AcaoFiscalizacaoItem['estado']>('Em Curso');

  // Aviso Modal States
  const [showAvisoModal, setShowAvisoModal] = useState(false);
  const [editingAvisoId, setEditingAvisoId] = useState<string | null>(null);
  const [avisoTitulo, setAvisoTitulo] = useState('');
  const [avisoCategoria, setAvisoCategoria] = useState<AvisoFiscalizacaoItem['categoria']>('Aviso Oficial');
  const [avisoData, setAvisoData] = useState('');
  const [avisoConteudo, setAvisoConteudo] = useState('');
  const [avisoUrgente, setAvisoUrgente] = useState(false);

  // Contacts States
  const [editTelefone, setEditTelefone] = useState(data.telefone);
  const [editDenuncias, setEditDenuncias] = useState(data.telefoneDenuncias);
  const [editEmail, setEditEmail] = useState(data.email);
  const [editLocalizacao, setEditLocalizacao] = useState(data.localizacao);
  const [editHorario, setEditHorario] = useState(data.horarioAtendimento);
  const [editResponsavel, setEditResponsavel] = useState(data.responsavel);

  // Save General Info
  const handleSaveInfo = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      onShowFeedback('Ação restrita: Perfil em modo de leitura.');
      return;
    }
    const comps = editCompetencias.split('\n').map(s => s.trim()).filter(Boolean);
    const updated: DirecaoFiscalizacaoData = {
      ...data,
      missao: editMissao,
      competencias: comps
    };
    setData(updated);
    saveStoredFiscalizacao(updated);
    onShowFeedback('Informações institucionais da Fiscalização atualizadas com sucesso!');
  };

  // Save Contacts
  const handleSaveContacts = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      onShowFeedback('Ação restrita: Perfil em modo de leitura.');
      return;
    }
    const updated: DirecaoFiscalizacaoData = {
      ...data,
      telefone: editTelefone,
      telefoneDenuncias: editDenuncias,
      email: editEmail,
      localizacao: editLocalizacao,
      horarioAtendimento: editHorario,
      responsavel: editResponsavel
    };
    setData(updated);
    saveStoredFiscalizacao(updated);
    onShowFeedback('Contactos da Direção de Fiscalização atualizados com sucesso!');
  };

  // Open Ação Modal
  const handleOpenAcaoModal = (acao?: AcaoFiscalizacaoItem) => {
    if (acao) {
      setEditingAcaoId(acao.id);
      setAcaoTitulo(acao.titulo);
      setAcaoDistrito(acao.distrito);
      setAcaoData(acao.data);
      setAcaoResumo(acao.resumo);
      setAcaoTipo(acao.tipo);
      setAcaoEstado(acao.estado);
    } else {
      setEditingAcaoId(null);
      setAcaoTitulo('');
      setAcaoDistrito('Kicolo');
      setAcaoData(new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }));
      setAcaoResumo('');
      setAcaoTipo('Comércio');
      setAcaoEstado('Em Curso');
    }
    setShowAcaoModal(true);
  };

  // Save Ação
  const handleSaveAcao = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      onShowFeedback('Ação restrita: Perfil em modo de leitura.');
      return;
    }
    let updatedAcoes = [...data.acoes];
    if (editingAcaoId) {
      updatedAcoes = updatedAcoes.map(a => a.id === editingAcaoId ? {
        ...a,
        titulo: acaoTitulo,
        distrito: acaoDistrito,
        data: acaoData,
        resumo: acaoResumo,
        tipo: acaoTipo,
        estado: acaoEstado
      } : a);
    } else {
      const nova: AcaoFiscalizacaoItem = {
        id: `acao-${Date.now()}`,
        titulo: acaoTitulo,
        distrito: acaoDistrito,
        data: acaoData,
        resumo: acaoResumo,
        tipo: acaoTipo,
        estado: acaoEstado
      };
      updatedAcoes = [nova, ...updatedAcoes];
    }
    const updated: DirecaoFiscalizacaoData = { ...data, acoes: updatedAcoes };
    setData(updated);
    saveStoredFiscalizacao(updated);
    setShowAcaoModal(false);
    onShowFeedback(editingAcaoId ? 'Ação de fiscalização atualizada!' : 'Nova ação de fiscalização registada!');
  };

  // Delete Ação
  const handleDeleteAcao = (id: string) => {
    if (isReadOnly) return;
    if (!confirm('Deseja eliminar esta ação de fiscalização?')) return;
    const updatedAcoes = data.acoes.filter(a => a.id !== id);
    const updated = { ...data, acoes: updatedAcoes };
    setData(updated);
    saveStoredFiscalizacao(updated);
    onShowFeedback('Ação de fiscalização removida.');
  };

  // Open Aviso Modal
  const handleOpenAvisoModal = (aviso?: AvisoFiscalizacaoItem) => {
    if (aviso) {
      setEditingAvisoId(aviso.id);
      setAvisoTitulo(aviso.titulo);
      setAvisoCategoria(aviso.categoria);
      setAvisoData(aviso.data);
      setAvisoConteudo(aviso.conteudo);
      setAvisoUrgente(aviso.urgente);
    } else {
      setEditingAvisoId(null);
      setAvisoTitulo('');
      setAvisoCategoria('Aviso Oficial');
      setAvisoData(new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }));
      setAvisoConteudo('');
      setAvisoUrgente(false);
    }
    setShowAvisoModal(true);
  };

  // Save Aviso
  const handleSaveAviso = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      onShowFeedback('Ação restrita: Perfil em modo de leitura.');
      return;
    }
    let updatedAvisos = [...data.avisos];
    if (editingAvisoId) {
      updatedAvisos = updatedAvisos.map(av => av.id === editingAvisoId ? {
        ...av,
        titulo: avisoTitulo,
        categoria: avisoCategoria,
        data: avisoData,
        conteudo: avisoConteudo,
        urgente: avisoUrgente
      } : av);
    } else {
      const novo: AvisoFiscalizacaoItem = {
        id: `aviso-${Date.now()}`,
        titulo: avisoTitulo,
        categoria: avisoCategoria,
        data: avisoData,
        conteudo: avisoConteudo,
        urgente: avisoUrgente
      };
      updatedAvisos = [novo, ...updatedAvisos];
    }
    const updated = { ...data, avisos: updatedAvisos };
    setData(updated);
    saveStoredFiscalizacao(updated);
    setShowAvisoModal(false);
    onShowFeedback(editingAvisoId ? 'Aviso atualizado!' : 'Novo aviso publicado com sucesso!');
  };

  // Delete Aviso
  const handleDeleteAviso = (id: string) => {
    if (isReadOnly) return;
    if (!confirm('Deseja eliminar este aviso?')) return;
    const updatedAvisos = data.avisos.filter(av => av.id !== id);
    const updated = { ...data, avisos: updatedAvisos };
    setData(updated);
    saveStoredFiscalizacao(updated);
    onShowFeedback('Aviso eliminado.');
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header Institucional da Direção */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-100 text-red-700 rounded-xl">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
              Gestão Setorial
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              Direção Municipal da Fiscalização e Segurança Comunitária
            </h3>
            <p className="text-xs text-slate-500">
              Área simplificada de administração de ações, editais municipais e canais de atendimento.
            </p>
          </div>
        </div>

        {/* Sub-navegação */}
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab('info')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'info' ? 'bg-[#1054A3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Landmark className="w-3.5 h-3.5" />
            <span>Informações</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('acoes')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'acoes' ? 'bg-[#1054A3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Ações ({data.acoes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('avisos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'avisos' ? 'bg-[#1054A3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Avisos ({data.avisos.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contactos')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'contactos' ? 'bg-[#1054A3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Contactos</span>
          </button>
        </div>
      </div>

      {/* 1. ABA: INFORMAÇÕES */}
      {activeTab === 'info' && (
        <form onSubmit={handleSaveInfo} className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Missão e Competências da Fiscalização</h4>
              <p className="text-xs text-slate-500">Estas informações são exibidas aos cidadãos no portal oficial.</p>
            </div>
            {!isReadOnly && (
              <button
                type="submit"
                className="px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar Alterações</span>
              </button>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Missão Institucional
              </label>
              <textarea
                value={editMissao}
                onChange={(e) => setEditMissao(e.target.value)}
                disabled={isReadOnly}
                rows={3}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Competências Regulamentares (uma por linha)
              </label>
              <textarea
                value={editCompetencias}
                onChange={(e) => setEditCompetencias(e.target.value)}
                disabled={isReadOnly}
                rows={5}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>
          </div>
        </form>
      )}

      {/* 2. ABA: AÇÕES DE FISCALIZAÇÃO */}
      {activeTab === 'acoes' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Ações de Fiscalização Operacional</h4>
              <p className="text-xs text-slate-500">Registe e divulgue as ações de ordenamento realizadas no município.</p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleOpenAcaoModal()}
                className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Ação de Fiscalização</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.acoes.map((acao) => (
              <div key={acao.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-blue-50 text-[#1054A3] rounded">
                      {acao.tipo}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">• {acao.distrito} • {acao.data}</span>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      acao.estado === 'Concluída' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {acao.estado}
                    </span>
                  </div>
                  <h5 className="text-xs font-bold text-slate-900">{acao.titulo}</h5>
                  <p className="text-xs text-slate-500 line-clamp-1">{acao.resumo}</p>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAcaoModal(acao)}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      title="Editar ação"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAcao(acao.id)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      title="Eliminar ação"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {data.acoes.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              Nenhuma ação de fiscalização cadastrada.
            </div>
          )}
        </div>
      )}

      {/* 3. ABA: AVISOS E EDITAIS */}
      {activeTab === 'avisos' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Avisos, Prazos & Editais Oficiais</h4>
              <p className="text-xs text-slate-500">Publique comunicados e orientações de cumprimento de posturas para os munícipes.</p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleOpenAvisoModal()}
                className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publicar Novo Aviso</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.avisos.map((aviso) => (
              <div key={aviso.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                      {aviso.categoria}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">• {aviso.data}</span>
                    {aviso.urgente && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">
                        Urgente
                      </span>
                    )}
                  </div>
                  <h5 className="text-xs font-bold text-slate-900">{aviso.titulo}</h5>
                  <p className="text-xs text-slate-500 line-clamp-1">{aviso.conteudo}</p>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAvisoModal(aviso)}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAviso(aviso.id)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {data.avisos.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              Nenhum aviso ou edital publicado.
            </div>
          )}
        </div>
      )}

      {/* 4. ABA: CONTACTOS */}
      {activeTab === 'contactos' && (
        <form onSubmit={handleSaveContacts} className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Contactos e Atendimento da Fiscalização</h4>
              <p className="text-xs text-slate-500">Mantenha os canais e linhas de denúncia atualizados para a população.</p>
            </div>
            {!isReadOnly && (
              <button
                type="submit"
                className="px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Atualizar Contactos</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Telefone Geral</label>
              <input
                type="text"
                value={editTelefone}
                onChange={(e) => setEditTelefone(e.target.value)}
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Linha Direta de Denúncias</label>
              <input
                type="text"
                value={editDenuncias}
                onChange={(e) => setEditDenuncias(e.target.value)}
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">E-mail Oficial</label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Responsável / Cargo</label>
              <input
                type="text"
                value={editResponsavel}
                onChange={(e) => setEditResponsavel(e.target.value)}
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Localização do Gabinete</label>
              <input
                type="text"
                value={editLocalizacao}
                onChange={(e) => setEditLocalizacao(e.target.value)}
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Horário de Atendimento</label>
              <input
                type="text"
                value={editHorario}
                onChange={(e) => setEditHorario(e.target.value)}
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>
          </div>
        </form>
      )}

      {/* MODAL: NOVA / EDITAR AÇÃO */}
      {showAcaoModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">
                {editingAcaoId ? 'Editar Ação de Fiscalização' : 'Nova Ação de Fiscalização'}
              </h4>
              <button
                onClick={() => setShowAcaoModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAcao} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Título da Ação *</label>
                <input
                  type="text"
                  required
                  value={acaoTitulo}
                  onChange={(e) => setAcaoTitulo(e.target.value)}
                  placeholder="Ex: Operação Ordenamento no Mercado..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Distrito Urbano</label>
                  <select
                    value={acaoDistrito}
                    onChange={(e) => setAcaoDistrito(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Cacuaco Sede">Cacuaco Sede</option>
                    <option value="Kikolo">Kikolo</option>
                    <option value="Mulenvos">Mulenvos</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Data da Operação</label>
                  <input
                    type="text"
                    value={acaoData}
                    onChange={(e) => setAcaoData(e.target.value)}
                    placeholder="Ex: 20 de Fevereiro de 2026"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de Fiscalização</label>
                  <select
                    value={acaoTipo}
                    onChange={(e) => setAcaoTipo(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Comércio">Comércio</option>
                    <option value="Obras e Urbanismo">Obras e Urbanismo</option>
                    <option value="Saneamento e Espaço Público">Saneamento</option>
                    <option value="Segurança Comunitária">Segurança Comunitária</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estado</label>
                  <select
                    value={acaoEstado}
                    onChange={(e) => setAcaoEstado(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Concluída">Concluída</option>
                    <option value="Em Curso">Em Curso</option>
                    <option value="Programada">Programada</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Resumo dos Objetivos / Resultados</label>
                <textarea
                  value={acaoResumo}
                  onChange={(e) => setAcaoResumo(e.target.value)}
                  rows={3}
                  placeholder="Descreva resumidamente a operação e impacto comunitário..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAcaoModal(false)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Guardar Ação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVO / EDITAR AVISO */}
      {showAvisoModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">
                {editingAvisoId ? 'Editar Aviso da Fiscalização' : 'Publicar Novo Aviso'}
              </h4>
              <button
                onClick={() => setShowAvisoModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAviso} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Título do Aviso / Edital *</label>
                <input
                  type="text"
                  required
                  value={avisoTitulo}
                  onChange={(e) => setAvisoTitulo(e.target.value)}
                  placeholder="Ex: Prazo para Regularização..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Categoria</label>
                  <select
                    value={avisoCategoria}
                    onChange={(e) => setAvisoCategoria(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Edital">Edital</option>
                    <option value="Aviso Oficial">Aviso Oficial</option>
                    <option value="Recomendação">Recomendação</option>
                    <option value="Alerta">Alerta</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Data</label>
                  <input
                    type="text"
                    value={avisoData}
                    onChange={(e) => setAvisoData(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Conteúdo do Aviso</label>
                <textarea
                  value={avisoConteudo}
                  onChange={(e) => setAvisoConteudo(e.target.value)}
                  rows={3}
                  placeholder="Escreva as instruções e orientações aos munícipes..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="urgenteCheck"
                  checked={avisoUrgente}
                  onChange={(e) => setAvisoUrgente(e.target.checked)}
                  className="rounded text-[#1054A3] focus:ring-0 cursor-pointer"
                />
                <label htmlFor="urgenteCheck" className="font-semibold text-slate-700 cursor-pointer">
                  Marcar como Urgente / Prazo Ativo
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAvisoModal(false)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Publicar Aviso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
