import React, { useState } from 'react';
import { 
  Wheat, Edit3, Plus, Trash2, CheckCircle2, Save,
  Landmark, Phone, Mail, MapPin, Clock, Sprout,
  HelpingHand, AlertCircle, X, Check, Fish
} from 'lucide-react';
import { 
  DirecaoAgriculturaData, 
  getStoredAgricultura, 
  saveStoredAgricultura, 
  ProgramaAgriculturaItem, 
  ApoioAgriculturaItem,
  AvisoAgriculturaItem
} from '../../data/municipalStore';

interface AdminAgriculturaSectionProps {
  onShowFeedback: (msg: string) => void;
  isReadOnly?: boolean;
  userRole?: string;
}

export const AdminAgriculturaSection: React.FC<AdminAgriculturaSectionProps> = ({
  onShowFeedback,
  isReadOnly = false,
  userRole = 'admin_geral'
}) => {
  const [data, setData] = useState<DirecaoAgriculturaData>(getStoredAgricultura());
  const [activeTab, setActiveTab] = useState<'info' | 'programas' | 'apoios' | 'avisos' | 'contactos'>('info');

  // Info States
  const [editMissao, setEditMissao] = useState(data.missao);
  const [editPotencialidades, setEditPotencialidades] = useState(data.potencialidades.join('\n'));

  // Program Modal States
  const [showProgModal, setShowProgModal] = useState(false);
  const [editingProgId, setEditingProgId] = useState<string | null>(null);
  const [progTitulo, setProgTitulo] = useState('');
  const [progSetor, setProgSetor] = useState<ProgramaAgriculturaItem['setor']>('Agricultura');
  const [progPublico, setProgPublico] = useState('');
  const [progDescricao, setProgDescricao] = useState('');
  const [progEstado, setProgEstado] = useState<ProgramaAgriculturaItem['estado']>('Ativo');

  // Apoio Modal States
  const [showApoioModal, setShowApoioModal] = useState(false);
  const [editingApoioId, setEditingApoioId] = useState<string | null>(null);
  const [apoioTitulo, setApoioTitulo] = useState('');
  const [apoioTipo, setApoioTipo] = useState<ApoioAgriculturaItem['tipo']>('Insumos Agrícolas');
  const [apoioRequisitos, setApoioRequisitos] = useState('');
  const [apoioPrazo, setApoioPrazo] = useState('');
  const [apoioComoAceder, setApoioComoAceder] = useState('');

  // Aviso Modal States
  const [showAvisoModal, setShowAvisoModal] = useState(false);
  const [editingAvisoId, setEditingAvisoId] = useState<string | null>(null);
  const [avisoTitulo, setAvisoTitulo] = useState('');
  const [avisoData, setAvisoData] = useState('');
  const [avisoResumo, setAvisoResumo] = useState('');
  const [avisoDestaque, setAvisoDestaque] = useState(false);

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
    const pots = editPotencialidades.split('\n').map(s => s.trim()).filter(Boolean);
    const updated: DirecaoAgriculturaData = {
      ...data,
      missao: editMissao,
      potencialidades: pots
    };
    setData(updated);
    saveStoredAgricultura(updated);
    onShowFeedback('Informações institucionais da Agricultura e Pescas atualizadas!');
  };

  // Save Contacts
  const handleSaveContacts = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) {
      onShowFeedback('Ação restrita: Perfil em modo de leitura.');
      return;
    }
    const updated: DirecaoAgriculturaData = {
      ...data,
      telefone: editTelefone,
      email: editEmail,
      localizacao: editLocalizacao,
      horarioAtendimento: editHorario,
      responsavel: editResponsavel
    };
    setData(updated);
    saveStoredAgricultura(updated);
    onShowFeedback('Contactos da Direção de Agricultura atualizados com sucesso!');
  };

  // Open Program Modal
  const handleOpenProgModal = (prog?: ProgramaAgriculturaItem) => {
    if (prog) {
      setEditingProgId(prog.id);
      setProgTitulo(prog.titulo);
      setProgSetor(prog.setor);
      setProgPublico(prog.publicoAlvo);
      setProgDescricao(prog.descricao);
      setProgEstado(prog.estado);
    } else {
      setEditingProgId(null);
      setProgTitulo('');
      setProgSetor('Agricultura');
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
        setor: progSetor,
        publicoAlvo: progPublico,
        descricao: progDescricao,
        estado: progEstado
      } : p);
    } else {
      const novo: ProgramaAgriculturaItem = {
        id: `prog-agri-${Date.now()}`,
        titulo: progTitulo,
        setor: progSetor,
        publicoAlvo: progPublico,
        descricao: progDescricao,
        estado: progEstado
      };
      updatedProgs = [novo, ...updatedProgs];
    }
    const updated = { ...data, programas: updatedProgs };
    setData(updated);
    saveStoredAgricultura(updated);
    setShowProgModal(false);
    onShowFeedback(editingProgId ? 'Programa atualizado!' : 'Novo programa municipal registado!');
  };

  // Delete Program
  const handleDeleteProg = (id: string) => {
    if (isReadOnly) return;
    if (!confirm('Deseja eliminar este programa?')) return;
    const updatedProgs = data.programas.filter(p => p.id !== id);
    const updated = { ...data, programas: updatedProgs };
    setData(updated);
    saveStoredAgricultura(updated);
    onShowFeedback('Programa eliminado.');
  };

  // Open Apoio Modal
  const handleOpenApoioModal = (apoio?: ApoioAgriculturaItem) => {
    if (apoio) {
      setEditingApoioId(apoio.id);
      setApoioTitulo(apoio.titulo);
      setApoioTipo(apoio.tipo);
      setApoioRequisitos(apoio.requisitos);
      setApoioPrazo(apoio.prazo);
      setApoioComoAceder(apoio.comoAceder);
    } else {
      setEditingApoioId(null);
      setApoioTitulo('');
      setApoioTipo('Insumos Agrícolas');
      setApoioRequisitos('');
      setApoioPrazo('Campanha 2026');
      setApoioComoAceder('');
    }
    setShowApoioModal(true);
  };

  // Save Apoio
  const handleSaveApoio = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    let updatedApoios = [...data.apoios];
    if (editingApoioId) {
      updatedApoios = updatedApoios.map(a => a.id === editingApoioId ? {
        ...a,
        titulo: apoioTitulo,
        tipo: apoioTipo,
        requisitos: apoioRequisitos,
        prazo: apoioPrazo,
        comoAceder: apoioComoAceder
      } : a);
    } else {
      const novo: ApoioAgriculturaItem = {
        id: `apoio-${Date.now()}`,
        titulo: apoioTitulo,
        tipo: apoioTipo,
        requisitos: apoioRequisitos,
        prazo: apoioPrazo,
        comoAceder: apoioComoAceder
      };
      updatedApoios = [novo, ...updatedApoios];
    }
    const updated = { ...data, apoios: updatedApoios };
    setData(updated);
    saveStoredAgricultura(updated);
    setShowApoioModal(false);
    onShowFeedback(editingApoioId ? 'Oportunidade de apoio atualizada!' : 'Nova oportunidade publicada!');
  };

  // Delete Apoio
  const handleDeleteApoio = (id: string) => {
    if (isReadOnly) return;
    if (!confirm('Deseja eliminar esta oportunidade de apoio?')) return;
    const updatedApoios = data.apoios.filter(a => a.id !== id);
    const updated = { ...data, apoios: updatedApoios };
    setData(updated);
    saveStoredAgricultura(updated);
    onShowFeedback('Oportunidade de apoio eliminada.');
  };

  // Open Aviso Modal
  const handleOpenAvisoModal = (aviso?: AvisoAgriculturaItem) => {
    if (aviso) {
      setEditingAvisoId(aviso.id);
      setAvisoTitulo(aviso.titulo);
      setAvisoData(aviso.data);
      setAvisoResumo(aviso.resumo);
      setAvisoDestaque(aviso.destaque);
    } else {
      setEditingAvisoId(null);
      setAvisoTitulo('');
      setAvisoData(new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: 'long', year: 'numeric' }));
      setAvisoResumo('');
      setAvisoDestaque(false);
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
        data: avisoData,
        resumo: avisoResumo,
        destaque: avisoDestaque
      } : av);
    } else {
      const novo: AvisoAgriculturaItem = {
        id: `aviso-agri-${Date.now()}`,
        titulo: avisoTitulo,
        data: avisoData,
        resumo: avisoResumo,
        destaque: avisoDestaque
      };
      updatedAvisos = [novo, ...updatedAvisos];
    }
    const updated = { ...data, avisos: updatedAvisos };
    setData(updated);
    saveStoredAgricultura(updated);
    setShowAvisoModal(false);
    onShowFeedback(editingAvisoId ? 'Aviso da agricultura atualizado!' : 'Novo aviso publicado!');
  };

  // Delete Aviso
  const handleDeleteAviso = (id: string) => {
    if (isReadOnly) return;
    if (!confirm('Deseja eliminar este aviso?')) return;
    const updatedAvisos = data.avisos.filter(av => av.id !== id);
    const updated = { ...data, avisos: updatedAvisos };
    setData(updated);
    saveStoredAgricultura(updated);
    onShowFeedback('Aviso eliminado.');
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Header Institucional */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl">
            <Wheat className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Gestão Setorial
            </span>
            <h3 className="text-base font-bold text-slate-900 mt-0.5">
              Direção Municipal da Agricultura, Pecuária e Pescas
            </h3>
            <p className="text-xs text-slate-500">
              Gestão simplificada de programas de apoio à produção, distribuição de sementes e avisos para camponeses e pescadores.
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
            <Sprout className="w-3.5 h-3.5" />
            <span>Programas ({data.programas.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('apoios')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'apoios' ? 'bg-[#1054A3] text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <HelpingHand className="w-3.5 h-3.5" />
            <span>Apoios ({data.apoios.length})</span>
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
              <h4 className="text-sm font-bold text-slate-900">Missão e Potencialidades do Setor</h4>
              <p className="text-xs text-slate-500">Apresentação institucional do setor agropecuário e pesqueiro do município.</p>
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
                Missão e Visão Geral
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
                Potencialidades e Eixos Produtivos (um por linha)
              </label>
              <textarea
                value={editPotencialidades}
                onChange={(e) => setEditPotencialidades(e.target.value)}
                disabled={isReadOnly}
                rows={5}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                required
              />
            </div>
          </div>
        </form>
      )}

      {/* 2. ABA: PROGRAMAS E INICIATIVAS */}
      {activeTab === 'programas' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Programas Municipais de Fomento</h4>
              <p className="text-xs text-slate-500">Divulgue iniciativas de capacitação e fomento agro-pescatório.</p>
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
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-emerald-50 text-emerald-800 rounded">
                      {prog.setor}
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
              Nenhum programa registado.
            </div>
          )}
        </div>
      )}

      {/* 3. ABA: APOIOS E OPORTUNIDADES */}
      {activeTab === 'apoios' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Oportunidades de Apoio ao Produtor</h4>
              <p className="text-xs text-slate-500">Distribuição de insumos, crédito e assistência técnica.</p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleOpenApoioModal()}
                className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nova Oportunidade de Apoio</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.apoios.map((apoio) => (
              <div key={apoio.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-blue-50 text-[#1054A3] rounded">
                      {apoio.tipo}
                    </span>
                    <span className="text-xs text-emerald-700 font-semibold">• Prazo: {apoio.prazo}</span>
                  </div>
                  <h5 className="text-xs font-bold text-slate-900">{apoio.titulo}</h5>
                  <p className="text-xs text-slate-500 line-clamp-1">Requisitos: {apoio.requisitos}</p>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenApoioModal(apoio)}
                      className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteApoio(apoio.id)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {data.apoios.length === 0 && (
            <div className="p-8 text-center text-xs text-slate-400">
              Nenhuma oportunidade de apoio publicada.
            </div>
          )}
        </div>
      )}

      {/* 4. ABA: NOTÍCIAS & AVISOS */}
      {activeTab === 'avisos' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900">Avisos e Informações Agropecuárias</h4>
              <p className="text-xs text-slate-500">Alertas sanitários, feiras e orientações sazonais.</p>
            </div>
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleOpenAvisoModal()}
                className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Aviso / Notícia</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {data.avisos.map((aviso) => (
              <div key={aviso.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-semibold">{aviso.data}</span>
                    {aviso.destaque && (
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        Destaque
                      </span>
                    )}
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
              <h4 className="text-sm font-bold text-slate-900">Contactos do Polo de Apoio</h4>
              <p className="text-xs text-slate-500">Atualize as informações de atendimento presencial e telefónico.</p>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Telefone do Polo</label>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Localização do Polo</label>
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
              <label className="block text-xs font-bold text-slate-700 mb-1">Responsável / Diretor</label>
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

      {/* MODAL: NOVO / EDITAR PROGRAMA */}
      {showProgModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">
                {editingProgId ? 'Editar Programa' : 'Novo Programa de Fomento'}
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
                  placeholder="Ex: Programa Municipal de Fomento..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Setor</label>
                  <select
                    value={progSetor}
                    onChange={(e) => setProgSetor(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Agricultura">Agricultura</option>
                    <option value="Pecuária">Pecuária</option>
                    <option value="Pescas">Pescas</option>
                    <option value="Capacitação">Capacitação</option>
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
                    <option value="Em Inscrição">Em Inscrição</option>
                    <option value="Concluído">Concluído</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Público-Alvo</label>
                <input
                  type="text"
                  value={progPublico}
                  onChange={(e) => setProgPublico(e.target.value)}
                  placeholder="Ex: Cooperativas camponesas e pescadores artesanais"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descrição e Metas</label>
                <textarea
                  value={progDescricao}
                  onChange={(e) => setProgDescricao(e.target.value)}
                  rows={3}
                  placeholder="Explique o objetivo do programa..."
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

      {/* MODAL: NOVO / EDITAR APOIO */}
      {showApoioModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-sm font-bold text-slate-900">
                {editingApoioId ? 'Editar Oportunidade de Apoio' : 'Nova Oportunidade de Apoio'}
              </h4>
              <button onClick={() => setShowApoioModal(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveApoio} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Título do Apoio *</label>
                <input
                  type="text"
                  required
                  value={apoioTitulo}
                  onChange={(e) => setApoioTitulo(e.target.value)}
                  placeholder="Ex: Distribuição de Sementes..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tipo de Apoio</label>
                  <select
                    value={apoioTipo}
                    onChange={(e) => setApoioTipo(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  >
                    <option value="Insumos Agrícolas">Insumos Agrícolas</option>
                    <option value="Equipamentos">Equipamentos</option>
                    <option value="Crédito e Financiamento">Crédito e Financiamento</option>
                    <option value="Assistência Técnica">Assistência Técnica</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Prazo / Vigência</label>
                  <input
                    type="text"
                    value={apoioPrazo}
                    onChange={(e) => setApoioPrazo(e.target.value)}
                    placeholder="Ex: Até 30 de Março"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Requisitos para Acesso</label>
                <input
                  type="text"
                  value={apoioRequisitos}
                  onChange={(e) => setApoioRequisitos(e.target.value)}
                  placeholder="Ex: Estar registado no polo ou pertencer a cooperativa"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Como Ter Acesso / Procedimento</label>
                <textarea
                  value={apoioComoAceder}
                  onChange={(e) => setApoioComoAceder(e.target.value)}
                  rows={2}
                  placeholder="Indique onde se dirigir ou documentos a apresentar..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowApoioModal(false)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  Guardar Apoio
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
                {editingAvisoId ? 'Editar Aviso do Setor' : 'Novo Aviso / Notícia'}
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
                  placeholder="Ex: Calendário de Irrigação..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#1054A3]"
                />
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

              <div>
                <label className="block font-bold text-slate-700 mb-1">Resumo das Informações</label>
                <textarea
                  value={avisoResumo}
                  onChange={(e) => setAvisoResumo(e.target.value)}
                  rows={3}
                  placeholder="Descreva as orientações aos produtores ou pescadores..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs focus:outline-none focus:border-[#1054A3]"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="agriDestaque"
                  checked={avisoDestaque}
                  onChange={(e) => setAvisoDestaque(e.target.checked)}
                  className="rounded text-[#1054A3] focus:ring-0 cursor-pointer"
                />
                <label htmlFor="agriDestaque" className="font-semibold text-slate-700 cursor-pointer">
                  Destacar este aviso no portal público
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
