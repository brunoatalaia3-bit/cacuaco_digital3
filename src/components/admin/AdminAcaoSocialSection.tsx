import React, { useState } from 'react';
import { 
  Heart, Edit3, Plus, Trash2, CheckCircle2, Save,
  Landmark, Phone, Mail, MapPin, Clock, Sparkles,
  Calendar, AlertCircle, X, Check, Trophy, Users, Palette
} from 'lucide-react';
import { 
  DirecaoAcaoSocialData, 
  getStoredAcaoSocial, 
  saveStoredAcaoSocial, 
  ProgramaSocialItem, 
  AtividadeSocialItem,
  AvisoSocialItem
} from '../../data/municipalStore';

interface AdminAcaoSocialSectionProps {
  onShowFeedback: (msg: string) => void;
  isReadOnly?: boolean;
  userRole?: string;
}

export const AdminAcaoSocialSection: React.FC<AdminAcaoSocialSectionProps> = ({
  onShowFeedback,
  isReadOnly = false,
  userRole = 'admin_geral'
}) => {
  const [data, setData] = useState<DirecaoAcaoSocialData>(getStoredAcaoSocial());
  const [activeTab, setActiveTab] = useState<'info' | 'programas' | 'atividades' | 'avisos' | 'contactos'>('info');

  // Info States
  const [editMissao, setEditMissao] = useState(data.missao);
  const [editEixos, setEditEixos] = useState(data.eixos.join('\n'));

  // Program Modal States
  const [showProgModal, setShowProgModal] = useState(false);
  const [editingProgId, setEditingProgId] = useState<string | null>(null);
  const [progTitulo, setProgTitulo] = useState('');
  const [progArea, setProgArea] = useState<ProgramaSocialItem['area']>('Ação Social');
  const [progPublico, setProgPublico] = useState('');
  const [progDescricao, setProgDescricao] = useState('');
  const [progEstado, setProgEstado] = useState<ProgramaSocialItem['estado']>('Ativo');

  // Activity Modal States
  const [showAtivModal, setShowAtivModal] = useState(false);
  const [editingAtivId, setEditingAtivId] = useState<string | null>(null);
  const [ativTitulo, setAtivTitulo] = useState('');
  const [ativArea, setAtivArea] = useState<AtividadeSocialItem['area']>('Desporto');
  const [ativData, setAtivData] = useState('');
  const [ativLocal, setAtivLocal] = useState('');
  const [ativDescricao, setAtivDescricao] = useState('');

  // Aviso Modal States
  const [showAvisoModal, setShowAvisoModal] = useState(false);
  const [editingAvisoId, setEditingAvisoId] = useState<string | null>(null);
  const [avisoTitulo, setAvisoTitulo] = useState('');
  const [avisoTipo, setAvisoTipo] = useState<AvisoSocialItem['tipo']>('Inscrições');
  const [avisoData, setAvisoData] = useState('');
  const [avisoResumo, setAvisoResumo] = useState('');

  // Contact States
  const [editTelefone, setEditTelefone] = useState(data.telefone);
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
    const eixosArray = editEixos.split('\n').map(s => s.trim()).filter(Boolean);
    const updated: DirecaoAcaoSocialData = {
      ...data,
      missao: editMissao,
      eixos: eixosArray
    };
    setData(updated);
    saveStoredAcaoSocial(updated);
    onShowFeedback('Informações institucionais da Ação Social atualizadas!');
  };

  // Save Contacts
  const handleSaveContacts = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      onShowFeedback('Ação restrita: Perfil em modo de leitura.');
      return;
    }
    const updated: DirecaoAcaoSocialData = {
      ...data,
      telefone: editTelefone,
      email: editEmail,
      localizacao: editLocalizacao,
      horarioAtendimento: editHorario,
      responsavel: editResponsavel
    };
    setData(updated);
    saveStoredAcaoSocial(updated);
    onShowFeedback('Contactos da Ação Social atualizados com sucesso!');
  };

  // Open Program Modal
  const handleOpenProgModal = (prog?: ProgramaSocialItem) => {
    if (prog) {
      setEditingProgId(prog.id);
      setProgTitulo(prog.titulo);
      setProgArea(prog.area);
      setProgPublico(prog.publicoAlvo);
      setProgDescricao(prog.descricao);
      setProgEstado(prog.estado);
    } else {
      setEditingProgId(null);
      setProgTitulo('');
      setProgArea('Ação Social');
      setProgPublico('');
      setProgDescricao('');
      setProgEstado('Ativo');
    }
    setShowProgModal(true);
  };

  // Save Program
  const handleSaveProg = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    let updatedProgs = [...data.programas];
    if (editingProgId) {
      updatedProgs = updatedProgs.map(p => p.id === editingProgId ? {
        ...p,
        titulo: progTitulo,
        area: progArea,
        publicoAlvo: progPublico,
        descricao: progDescricao,
        estado: progEstado
      } : p);
    } else {
      const novo: ProgramaSocialItem = {
        id: `prog-soc-${Date.now()}`,
        titulo: progTitulo,
        area: progArea,
        publicoAlvo: progPublico,
        descricao: progDescricao,
        estado: progEstado
      };
      updatedProgs = [novo, ...updatedProgs];
    }
    const updated = { ...data, programas: updatedProgs };
    setData(updated);
    saveStoredAcaoSocial(updated);
    setShowProgModal(false);
    onShowFeedback(editingProgId ? 'Programa atualizado!' : 'Novo programa comunitário registado!');
  };

  // Delete Program
  const handleDeleteProg = (id: string) => {
    if (isReadOnly) return;
    if (!confirm('Deseja eliminar este programa?')) return;
    const updatedProgs = data.programas.filter(p => p.id !== id);
    const updated = { ...data, programas: updatedProgs };
    setData(updated);
    saveStoredAcaoSocial(updated);
    onShowFeedback('Programa eliminado.');
  };

  // Open Activity Modal
  const handleOpenAtivModal = (ativ?: AtividadeSocialItem) => {
    if (ativ) {
      setEditingAtivId(ativ.id);
      setAtivTitulo(ativ.titulo);
      setAtivArea(ativ.area);
      setAtivData(ativ.data);
      setAtivLocal(ativ.local);
      setAtivDescricao(ativ.descricao);
    } else {
      setEditingAtivId(null);
      setAtivTitulo('');
      setAtivArea('Desporto');
      setAtivData(new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }));
      setAtivLocal('Complexo Comunitário do Ndala Muleba');
      setAtivDescricao('');
    }
    setShowAtivModal(true);
  };

  // Save Activity
  const handleSaveAtiv = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    let updatedAtivs = [...data.atividades];
    if (editingAtivId) {
      updatedAtivs = updatedAtivs.map(a => a.id === editingAtivId ? {
        ...a,
        titulo: ativTitulo,
        area: ativArea,
        data: ativData,
        local: ativLocal,
        descricao: ativDescricao
      } : a);
    } else {
      const nova: AtividadeSocialItem = {
        id: `ativ-soc-${Date.now()}`,
        titulo: ativTitulo,
        area: ativArea,
        data: ativData,
        local: ativLocal,
        descricao: ativDescricao
      };
      updatedAtivs = [nova, ...updatedAtivs];
    }
    const updated = { ...data, atividades: updatedAtivs };
    setData(updated);
    saveStoredAcaoSocial(updated);
    setShowAtivModal(false);
    onShowFeedback(editingAtivId ? 'Atividade atualizada!' : 'Nova atividade comunitária registada!');
  };

  // Delete Activity
  const handleDeleteAtiv = (id: string) => {
    if (isReadOnly) return;
    if (!confirm('Deseja eliminar esta atividade?')) return;
    const updatedAtivs = data.atividades.filter(a => a.id !== id);
    const updated = { ...data, atividades: updatedAtivs };
    setData(updated);
    saveStoredAcaoSocial(updated);
    onShowFeedback('Atividade eliminada.');
  };

  // Open Aviso Modal
  const handleOpenAvisoModal = (aviso?: AvisoSocialItem) => {
    if (aviso) {
      setEditingAvisoId(aviso.id);
      setAvisoTitulo(aviso.titulo);
      setAvisoTipo(aviso.tipo);
      setAvisoData(aviso.data);
      setAvisoResumo(aviso.resumo);
    } else {
      setEditingAvisoId(null);
      setAvisoTitulo('');
      setAvisoTipo('Inscrições');
      setAvisoData(new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }));
      setAvisoResumo('');
    }
    setShowAvisoModal(true);
  };

  // Save Aviso
  const handleSaveAviso = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    let updatedAvisos = [...data.avisos];
    if (editingAvisoId) {
      updatedAvisos = updatedAvisos.map(av => av.id === editingAvisoId ? {
        ...av,
        titulo: avisoTitulo,
        tipo: avisoTipo,
        data: avisoData,
        resumo: avisoResumo
      } : av);
    } else {
      const novo: AvisoSocialItem = {
        id: `aviso-soc-${Date.now()}`,
        titulo: avisoTitulo,
        tipo: avisoTipo,
        data: avisoData,
        resumo: avisoResumo
      };
      updatedAvisos = [novo, ...updatedAvisos];
    }
    const updated = { ...data, avisos: updatedAvisos };
    setData(updated);
    saveStoredAcaoSocial(updated);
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
    saveStoredAcaoSocial(updated);
    onShowFeedback('Aviso eliminado.');
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header Institucional */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-purple-100 text-purple-800 rounded-xl">
            <Heart className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
              Gestão Setorial
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              Direção Municipal da Ação Social, Cultura, Turismo, Juventude e Desportos
            </h3>
            <p className="text-xs text-slate-500">
              Gestão simples de projetos comunitários, atividades desportivas e culturais, editais e contactos.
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
            onClick={() => setActiveTab('programas')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'programas' ? 'bg-[#1054A3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Programas ({data.programas.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('atividades')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'atividades' ? 'bg-[#1054A3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Atividades ({data.atividades.length})</span>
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
              <h4 className="text-sm font-bold text-slate-900">Missão e Eixos de Intervenção</h4>
              <p className="text-xs text-slate-500">Apresentação pública da área social, cultural e desportiva.</p>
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
                Eixos de Intervenção Comunitária (um por linha)
              </label>
              <textarea
                value={editEixos}
                onChange={(e) => setEditEixos(e.target.value)}
                disabled={isReadOnly}
                rows={5}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>
          </div>
        </form>
      )}

      {/* 2. ABA: PROGRAMAS */}
      {activeTab === 'programas' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Programas Comunitários & Inclusão</h4>
              <p className="text-xs text-slate-500">Projetos contínuos de apoio social, juventude e desporto de formação.</p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleOpenProgModal()}
                className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Programa</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.programas.map((prog) => (
              <div key={prog.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-purple-50 text-purple-800 rounded">
                      {prog.area}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">• Público: {prog.publicoAlvo}</span>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      prog.estado === 'Ativo' ? 'bg-blue-50 text-[#1054A3]' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {prog.estado}
                    </span>
                  </div>
                  <h5 className="text-xs font-bold text-slate-900">{prog.titulo}</h5>
                  <p className="text-xs text-slate-500 line-clamp-1">{prog.descricao}</p>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenProgModal(prog)}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProg(prog.id)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {data.programas.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              Nenhum programa social registado.
            </div>
          )}
        </div>
      )}

      {/* 3. ABA: ATIVIDADES & EVENTOS */}
      {activeTab === 'atividades' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Atividades e Eventos Comunitários</h4>
              <p className="text-xs text-slate-500">Agende iniciativas culturais, torneios desportivos e feiras tradicionais.</p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleOpenAtivModal()}
                className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Atividade</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.atividades.map((ativ) => (
              <div key={ativ.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-blue-50 text-[#1054A3] rounded">
                      {ativ.area}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">• {ativ.data} • {ativ.local}</span>
                  </div>
                  <h5 className="text-xs font-bold text-slate-900">{ativ.titulo}</h5>
                  <p className="text-xs text-slate-500 line-clamp-1">{ativ.descricao}</p>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenAtivModal(ativ)}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAtiv(ativ.id)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {data.atividades.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              Nenhuma atividade agendada.
            </div>
          )}
        </div>
      )}

      {/* 4. ABA: AVISOS & OPORTUNIDADES */}
      {activeTab === 'avisos' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Avisos, Inscrições e Oportunidades</h4>
              <p className="text-xs text-slate-500">Publique convites, editais de cursos e orientações aos munícipes.</p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleOpenAvisoModal()}
                className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Aviso</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.avisos.map((aviso) => (
              <div key={aviso.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-purple-50 text-purple-800 rounded">
                      {aviso.tipo}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">• {aviso.data}</span>
                  </div>
                  <h5 className="text-xs font-bold text-slate-900">{aviso.titulo}</h5>
                  <p className="text-xs text-slate-500 line-clamp-1">{aviso.resumo}</p>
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
              Nenhum aviso registado.
            </div>
          )}
        </div>
      )}

      {/* 5. ABA: CONTACTOS */}
      {activeTab === 'contactos' && (
        <form onSubmit={handleSaveContacts} className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Contactos do Complexo Social</h4>
              <p className="text-xs text-slate-500">Mantenha os contactos do balcão de apoio e núcleos comunitários atualizados.</p>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Localização do Complexo</label>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Responsável / Diretora</label>
              <input
                type="text"
                value={editResponsavel}
                onChange={(e) => setEditResponsavel(e.target.value)}
                disabled={isReadOnly}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Horário de Funcionamento</label>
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

      {/* MODAL: NOVO / EDITAR PROGRAMA */}
      {showProgModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">
                {editingProgId ? 'Editar Programa Social' : 'Novo Programa Comunitário'}
              </h4>
              <button onClick={() => setShowProgModal(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProg} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Título do Programa *</label>
                <input
                  type="text"
                  required
                  value={progTitulo}
                  onChange={(e) => setProgTitulo(e.target.value)}
                  placeholder="Ex: Programa de Apoio à Terceira Idade..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Área</label>
                  <select
                    value={progArea}
                    onChange={(e) => setProgArea(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Ação Social">Ação Social</option>
                    <option value="Juventude">Juventude</option>
                    <option value="Desporto">Desporto</option>
                    <option value="Cultura">Cultura</option>
                    <option value="Turismo">Turismo</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estado</label>
                  <select
                    value={progEstado}
                    onChange={(e) => setProgEstado(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Em Andamento">Em Andamento</option>
                    <option value="Em Planeamento">Em Planeamento</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Público-Alvo</label>
                <input
                  type="text"
                  value={progPublico}
                  onChange={(e) => setProgPublico(e.target.value)}
                  placeholder="Ex: Idosos e famílias vulneráveis"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descrição</label>
                <textarea
                  value={progDescricao}
                  onChange={(e) => setProgDescricao(e.target.value)}
                  rows={3}
                  placeholder="Explique o impacto social e as ações realizadas..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowProgModal(false)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Guardar Programa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NOVA / EDITAR ATIVIDADE */}
      {showAtivModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">
                {editingAtivId ? 'Editar Atividade' : 'Nova Atividade / Evento'}
              </h4>
              <button onClick={() => setShowAtivModal(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAtiv} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Título da Atividade *</label>
                <input
                  type="text"
                  required
                  value={ativTitulo}
                  onChange={(e) => setAtivTitulo(e.target.value)}
                  placeholder="Ex: Torneio de Futsal..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Área</label>
                  <select
                    value={ativArea}
                    onChange={(e) => setAtivArea(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Desporto">Desporto</option>
                    <option value="Cultura">Cultura</option>
                    <option value="Juventude">Juventude</option>
                    <option value="Ação Social">Ação Social</option>
                    <option value="Turismo">Turismo</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Data</label>
                  <input
                    type="text"
                    value={ativData}
                    onChange={(e) => setAtivData(e.target.value)}
                    placeholder="Ex: 28 de Fevereiro de 2026"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Local do Evento</label>
                <input
                  type="text"
                  value={ativLocal}
                  onChange={(e) => setAtivLocal(e.target.value)}
                  placeholder="Ex: Campo Polidesportivo dos Mulenvos"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descrição</label>
                <textarea
                  value={ativDescricao}
                  onChange={(e) => setAtivDescricao(e.target.value)}
                  rows={3}
                  placeholder="Descreva a atividade..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAtivModal(false)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Guardar Atividade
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
                {editingAvisoId ? 'Editar Aviso Comunitário' : 'Novo Aviso / Oportunidade'}
              </h4>
              <button onClick={() => setShowAvisoModal(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAviso} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Título do Aviso *</label>
                <input
                  type="text"
                  required
                  value={avisoTitulo}
                  onChange={(e) => setAvisoTitulo(e.target.value)}
                  placeholder="Ex: Abertura de Inscrições para Cursos..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo</label>
                  <select
                    value={avisoTipo}
                    onChange={(e) => setAvisoTipo(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Inscrições">Inscrições</option>
                    <option value="Apoio Social">Apoio Social</option>
                    <option value="Convocatória">Convocatória</option>
                    <option value="Informativo">Informativo</option>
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
                <label className="block font-bold text-slate-700 mb-1">Resumo das Informações</label>
                <textarea
                  value={avisoResumo}
                  onChange={(e) => setAvisoResumo(e.target.value)}
                  rows={3}
                  placeholder="Explique os requisitos e prazos aos munícipes..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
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
