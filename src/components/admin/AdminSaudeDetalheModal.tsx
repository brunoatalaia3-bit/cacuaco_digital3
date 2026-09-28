import React, { useState } from 'react';
import { 
  HeartPulse, MapPin, Phone, Mail, Clock, User, CheckCircle2, 
  AlertTriangle, Building, Stethoscope, Layers, ShieldCheck, Edit3, 
  Plus, X, Check, Save, FileText, Wrench, Shield, Eye, Droplet, Zap, Users, Image as ImageIcon
} from 'lucide-react';
import { UnidadeSaudeDetalhada, VisibilidadeTipo } from '../../data/direcoesData';
import { getDefaultCategoryPhotos } from '../../data/municipalStore';
import { getDefaultDirectorPhoto } from '../../data/direcoesEntidadesData';

interface AdminSaudeDetalheModalProps {
  unidade: UnidadeSaudeDetalhada;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedUnidade: UnidadeSaudeDetalhada) => void;
  userRole?: string;
  userEmail?: string;
  isReadOnly?: boolean;
  onShowFeedback: (msg: string) => void;
}

export const AdminSaudeDetalheModal: React.FC<AdminSaudeDetalheModalProps> = ({
  unidade,
  isOpen,
  onClose,
  onSave,
  userRole = 'admin_geral',
  userEmail = '',
  isReadOnly = false,
  onShowFeedback
}) => {
  const isEffectiveReadOnly = isReadOnly || userRole === 'admin_geral' || userRole === 'admin_auxiliar' || userRole === 'visualizador';
  const [activeTab, setActiveTab] = useState<'dados_gerais' | 'indicadores' | 'infraestrutura' | 'recursos' | 'gestao_interna' | 'documentos'>('dados_gerais');
  const [currentUnidade, setCurrentUnidade] = useState<UnidadeSaudeDetalhada>({ ...unidade });
  const [isEditing, setIsEditing] = useState(false);

  // Form states
  const [nome, setNome] = useState(unidade.nome);
  const [tipo, setTipo] = useState(unidade.tipo);
  const [distrito, setDistrito] = useState(unidade.localizacao.distrito);
  const [bairro, setBairro] = useState(unidade.localizacao.bairro);
  const [rua, setRua] = useState(unidade.localizacao.rua);
  const [telefone, setTelefone] = useState(unidade.contactos.telefone);
  const [email, setEmail] = useState(unidade.contactos.email);
  const [horario, setHorario] = useState(unidade.contactos.horario);
  const [responsavelNome, setResponsavelNome] = useState(unidade.responsavel.nome);
  const [responsavelCargo, setResponsavelCargo] = useState(unidade.responsavel.cargo);
  const [responsavelFoto, setResponsavelFoto] = useState((unidade as any).director?.fotoUrl || (unidade as any).director?.foto || (unidade.responsavel as any).foto || (unidade.responsavel as any).fotoUrl || '');
  const [estado, setEstado] = useState(unidade.estado);
  const [visibilidade, setVisibilidade] = useState<VisibilidadeTipo>(unidade.visibilidade);

  // Indicators (Aggregate statistics only - No individual patient data)
  const [atendimentosMes, setAtendimentosMes] = useState(unidade.indicadoresAgregados.atendimentosMes);
  const [consultasGerais, setConsultasGerais] = useState(unidade.indicadoresAgregados.consultasGerais);
  const [urgencias, setUrgencias] = useState(unidade.indicadoresAgregados.urgencias);
  const [vacinacaoMes, setVacinacaoMes] = useState(unidade.indicadoresAgregados.vacinacaoMes);
  const [saudeMaternaPartos, setSaudeMaternaPartos] = useState(unidade.indicadoresAgregados.saudeMaternaPartos);
  const [saudeInfantil, setSaudeInfantil] = useState(unidade.indicadoresAgregados.saudeInfantil);

  // Recursos
  const [medicos, setMedicos] = useState(unidade.recursos.medicos);
  const [enfermeiros, setEnfermeiros] = useState(unidade.recursos.enfermeiros);
  const [tecnicosDiagnostico, setTecnicosDiagnostico] = useState(unidade.recursos.tecnicosDiagnostico);
  const [funcionariosApoio, setFuncionariosApoio] = useState(unidade.recursos.funcionariosApoio);

  // Infraestrutura
  const [consultorios, setConsultorios] = useState(unidade.infraestrutura.consultorios);
  const [salaTratamento, setSalaTratamento] = useState(unidade.infraestrutura.salaTratamento);
  const [farmacia, setFarmacia] = useState(unidade.infraestrutura.farmacia);
  const [laboratorio, setLaboratorio] = useState(unidade.infraestrutura.laboratorio);
  const [agua, setAgua] = useState(unidade.infraestrutura.agua);
  const [energia, setEnergia] = useState(unidade.infraestrutura.energia);
  const [internet, setInternet] = useState(unidade.infraestrutura.internet);

  // Gestão Interna: novas entradas
  const [novaNecessidade, setNovaNecessidade] = useState('');
  const [novoEquipamentoAvariado, setNovoEquipamentoAvariado] = useState('');
  const [novaManutencao, setNovaManutencao] = useState('');
  const [novoInsumoCritico, setNovoInsumoCritico] = useState('');

  if (!isOpen) return null;

  const isOperator = userRole === 'operador_institucional' || userRole === 'operador';
  const isGestorInst = userRole === 'gestor_instituicao';
  const isGestorDir = userRole === 'gestor_institucional' || userRole === 'gestor_direcao';
  const isAdmin = userRole === 'admin_geral' || userRole === 'admin' || userRole === 'admin_auxiliar';

  const handleSalvarAlteracoes = () => {
    const updated: UnidadeSaudeDetalhada = {
      ...currentUnidade,
      nome,
      tipo,
      localizacao: { distrito, bairro, rua },
      contactos: { telefone, email, horario },
      responsavel: { 
        ...currentUnidade.responsavel, 
        nome: responsavelNome, 
        cargo: responsavelCargo,
        ...(responsavelFoto ? { foto: responsavelFoto, fotoUrl: responsavelFoto } : {})
      },
      ...((currentUnidade as any).director ? {
        director: {
          nome: responsavelNome,
          cargo: responsavelCargo,
          fotoUrl: responsavelFoto || (currentUnidade as any).director?.fotoUrl
        }
      } : {
        director: {
          nome: responsavelNome,
          cargo: responsavelCargo,
          fotoUrl: responsavelFoto
        }
      }),
      estado,
      visibilidade,
      infraestrutura: {
        ...currentUnidade.infraestrutura,
        consultorios,
        salaTratamento,
        farmacia,
        laboratorio,
        agua,
        energia,
        internet
      },
      indicadoresAgregados: {
        atendimentosMes,
        consultasGerais,
        urgencias,
        vacinacaoMes,
        saudeMaternaPartos,
        saudeInfantil
      },
      recursos: {
        medicos,
        enfermeiros,
        tecnicosDiagnostico,
        funcionariosApoio
      },
      approvalStatus: isOperator ? 'Pendente' : currentUnidade.approvalStatus
    };

    setCurrentUnidade(updated);
    onSave(updated);
    setIsEditing(false);

    if (isOperator) {
      onShowFeedback('Ficha sanitária submetida com sucesso! Aguardando aprovação do Gestor da Unidade.');
    } else {
      onShowFeedback('Dados da unidade sanitária atualizados com sucesso!');
    }
  };

  const handleAprovarPeloGestor = () => {
    const updated: UnidadeSaudeDetalhada = {
      ...currentUnidade,
      approvalStatus: 'Publicado'
    };
    setCurrentUnidade(updated);
    onSave(updated);
    onShowFeedback('Alterações da unidade de saúde aprovadas e publicadas com sucesso!');
  };

  const handleAdicionarNecessidade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaNecessidade.trim()) return;
    const updated = {
      ...currentUnidade,
      gestaoInterna: {
        ...currentUnidade.gestaoInterna,
        necessidades: [novaNecessidade.trim(), ...currentUnidade.gestaoInterna.necessidades]
      }
    };
    setCurrentUnidade(updated);
    onSave(updated);
    setNovaNecessidade('');
    onShowFeedback('Necessidade da unidade sanitária registada!');
  };

  const handleAdicionarEquipamentoAvariado = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoEquipamentoAvariado.trim()) return;
    const updated = {
      ...currentUnidade,
      gestaoInterna: {
        ...currentUnidade.gestaoInterna,
        equipamentosAvariados: [novoEquipamentoAvariado.trim(), ...currentUnidade.gestaoInterna.equipamentosAvariados]
      }
    };
    setCurrentUnidade(updated);
    onSave(updated);
    setNovoEquipamentoAvariado('');
    onShowFeedback('Equipamento com avaria registado no sistema!');
  };

  const handleAdicionarManutencao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaManutencao.trim()) return;
    const updated = {
      ...currentUnidade,
      gestaoInterna: {
        ...currentUnidade.gestaoInterna,
        manutencoesPendentes: [novaManutencao.trim(), ...currentUnidade.gestaoInterna.manutencoesPendentes]
      }
    };
    setCurrentUnidade(updated);
    onSave(updated);
    setNovaManutencao('');
    onShowFeedback('Manutenção preventiva/corretiva registada!');
  };

  const handleAdicionarInsumo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoInsumoCritico.trim()) return;
    const updated = {
      ...currentUnidade,
      gestaoInterna: {
        ...currentUnidade.gestaoInterna,
        insumosMedicamentosCriticos: [novoInsumoCritico.trim(), ...currentUnidade.gestaoInterna.insumosMedicamentosCriticos]
      }
    };
    setCurrentUnidade(updated);
    onSave(updated);
    setNovoInsumoCritico('');
    onShowFeedback('Insumo/medicamento em monitorização registado!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150">
        
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-teal-900 to-teal-800 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 bg-teal-700/80 text-teal-100 rounded text-[10px] font-bold uppercase tracking-wider">
                {currentUnidade.codigo}
              </span>
              <span className="px-2 py-0.5 bg-white/20 text-white rounded text-[10px] font-semibold">
                {currentUnidade.tipo}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                currentUnidade.visibilidade === 'publico' ? 'bg-emerald-500/80 text-white' : 'bg-amber-400 text-slate-900'
              }`}>
                {currentUnidade.visibilidade === 'publico' ? 'PÚBLICO' : 'INTERNO'}
              </span>
              {currentUnidade.approvalStatus === 'Pendente' && (
                <span className="px-2 py-0.5 bg-amber-500 text-white rounded text-[10px] font-bold animate-pulse">
                  Pendente de Aprovação
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
              {currentUnidade.nome}
            </h3>
            <p className="text-xs text-teal-100 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>{currentUnidade.localizacao.distrito} — {currentUnidade.localizacao.bairro}, {currentUnidade.localizacao.rua}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isGestorInst && !isEffectiveReadOnly && currentUnidade.approvalStatus === 'Pendente' && (
              <button
                onClick={handleAprovarPeloGestor}
                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Aprovar Alterações</span>
              </button>
            )}

            {(isOperator || isGestorInst) && !isEffectiveReadOnly && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-white/20"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isOperator ? 'Atualizar Ficha' : 'Editar Unidade'}</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MODO SOMENTE LEITURA BANNER */}
        {isEffectiveReadOnly && (
          <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 flex items-center justify-between text-xs text-[#1054A3]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1054A3] shrink-0" />
              <span className="font-semibold">
                <strong>Visão Global & Somente Leitura:</strong> Consulta integral das informações concedidas à unidade de saúde. Alterações e validações são reservadas aos gestores institucionais.
              </span>
            </div>
            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-white border border-blue-200 shrink-0">
              {userRole.replace('_', ' ')}
            </span>
          </div>
        )}

        {/* SUB-TABS NAVIGATION */}
        <div className="bg-slate-100 px-4 pt-2 border-b border-slate-200 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'dados_gerais', label: 'Dados Gerais & Serviços', icon: Building },
            { id: 'indicadores', label: 'Indicadores Agregados', icon: Layers },
            { id: 'infraestrutura', label: 'Infraestrutura & Instalações', icon: Droplet },
            { id: 'recursos', label: 'Recursos Humanos & Corpo Clínico', icon: Users },
            { id: 'gestao_interna', label: 'Gestão Interna & Insumos', icon: Wrench },
            { id: 'documentos', label: 'Documentos & Relatórios', icon: FileText }
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-2 text-xs font-bold rounded-t-lg transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  isActive 
                    ? 'bg-white text-teal-900 border-t border-x border-slate-200 shadow-xs' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-teal-700' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* MODAL BODY */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5 text-slate-800 text-xs">
          
          {/* TAB 1: DADOS GERAIS */}
          {activeTab === 'dados_gerais' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-teal-50/60 p-3 rounded-xl border border-teal-100">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800">
                    Visibilidade no Portal Municipal
                  </span>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                    visibilidade === 'publico' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {visibilidade === 'publico' ? 'PÚBLICO (Visível a todos os Munícipes)' : 'INTERNO (Apenas Direção de Saúde)'}
                  </span>
                </div>
                {isEditing && (
                  <select
                    value={visibilidade}
                    onChange={(e) => setVisibilidade(e.target.value as any)}
                    className="bg-white border border-teal-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-teal-900"
                  >
                    <option value="publico">Público</option>
                    <option value="interno">Interno</option>
                  </select>
                )}
              </div>

              {isEditing ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nome Oficial da Unidade</label>
                    <input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo de Unidade Sanitária</label>
                    <select
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    >
                      <option value="Hospital Municipal">Hospital Municipal</option>
                      <option value="Centro de Saúde de Referência">Centro de Saúde de Referência</option>
                      <option value="Posto de Saúde">Posto de Saúde</option>
                      <option value="Centro Materno-Infantil">Centro Materno-Infantil</option>
                      <option value="Clínica Municipal">Clínica Municipal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Estado de Funcionamento</label>
                    <select
                      value={estado}
                      onChange={(e) => setEstado(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    >
                      <option value="Plantão Permanente">Plantão Permanente (24h)</option>
                      <option value="Ativa">Ativa (Turno Regular)</option>
                      <option value="Em Reforma">Em Reforma</option>
                      <option value="Inativa">Inativa</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Distrito Urbano / Comuna</label>
                    <input
                      type="text"
                      value={distrito}
                      onChange={(e) => setDistrito(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Bairro</label>
                    <input
                      type="text"
                      value={bairro}
                      onChange={(e) => setBairro(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Rua / Endereço Completo</label>
                    <input
                      type="text"
                      value={rua}
                      onChange={(e) => setRua(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Director da Unidade (Nome) *</label>
                    <input
                      type="text"
                      value={responsavelNome}
                      onChange={(e) => setResponsavelNome(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Cargo Oficial do Director *</label>
                    <input
                      type="text"
                      value={responsavelCargo}
                      onChange={(e) => setResponsavelCargo(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Foto Oficial do Director (fotoUrl)</label>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-200 border border-slate-300 shrink-0">
                        <img 
                          src={responsavelFoto || getDefaultDirectorPhoto(0)} 
                          alt="Director" 
                          className="w-full h-full object-cover" 
                          onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                        />
                      </div>
                      <input 
                        type="text"
                        value={responsavelFoto}
                        onChange={(e) => setResponsavelFoto(e.target.value)}
                        placeholder="URL da foto do Director"
                        className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg focus:border-teal-600 focus:outline-none font-medium"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Telefone de Contacto</label>
                    <input
                      type="text"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Horário de Atendimento</label>
                    <input
                      type="text"
                      value={horario}
                      onChange={(e) => setHorario(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2.5">
                    <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5 text-teal-700" />
                      <span>Identificação e Localização</span>
                    </h4>
                    <div className="space-y-1.5 text-slate-600">
                      <div><strong className="text-slate-800">Código:</strong> {currentUnidade.codigo}</div>
                      <div><strong className="text-slate-800">Tipo:</strong> {currentUnidade.tipo}</div>
                      <div><strong className="text-slate-800">Distrito / Bairro:</strong> {currentUnidade.localizacao.distrito} — {currentUnidade.localizacao.bairro}</div>
                      <div><strong className="text-slate-800">Endereço:</strong> {currentUnidade.localizacao.rua}</div>
                      <div><strong className="text-slate-800">Estado:</strong> <span className="font-semibold text-teal-700">{currentUnidade.estado}</span></div>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-teal-700" />
                      <span>Director da Unidade & Contactos</span>
                    </h4>

                    {/* Card do Director */}
                    <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
                      <img 
                        src={(currentUnidade as any).director?.fotoUrl || (currentUnidade as any).director?.foto || (currentUnidade as any).responsavel?.fotoUrl || (currentUnidade as any).responsavel?.foto || (currentUnidade as any).fotoUrl || getDefaultDirectorPhoto(0)}
                        alt="Director"
                        className="w-12 h-12 rounded-full object-cover border-2 border-teal-600 shrink-0 shadow-xs"
                        onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                      />
                      <div className="min-w-0">
                        <span className="text-[9px] font-black uppercase text-teal-700 block">Director da Instituição</span>
                        <p className="font-bold text-slate-900 text-xs truncate">{(currentUnidade as any).director?.nome || currentUnidade.responsavel.nome}</p>
                        <p className="text-[11px] text-slate-500 font-medium truncate">{(currentUnidade as any).director?.cargo || currentUnidade.responsavel.cargo || 'Director Clínico'}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-slate-600">
                      <div><strong className="text-slate-800">Telefone:</strong> {currentUnidade.contactos.telefone}</div>
                      <div><strong className="text-slate-800">Email:</strong> {currentUnidade.contactos.email}</div>
                      <div><strong className="text-slate-800">Horário:</strong> {currentUnidade.contactos.horario}</div>
                    </div>
                  </div>

                  <div className="sm:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                    <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                      <Stethoscope className="w-3.5 h-3.5 text-teal-700" />
                      <span>Serviços Médicos e Valências Disponíveis</span>
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {currentUnidade.servicos.map((srv, idx) => (
                        <span key={idx} className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium text-[11px]">
                          ✓ {srv}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: INDICADORES AGREGADOS */}
          {activeTab === 'indicadores' && (
            <div className="space-y-4">
              <div className="bg-blue-50/70 border border-blue-200 p-3 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800">
                    Dados Estatísticos & Administrativos Agregados
                  </span>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Conforme diretrizes municipais, não é mantido cadastro nominal de pacientes neste nível. Apenas estatísticas sanitárias consolidadas.
                  </p>
                </div>
                <span className="text-[10px] bg-blue-100 text-blue-900 px-2 py-0.5 rounded font-bold">
                  Mês Corrente
                </span>
              </div>

              {isEditing ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Atendimentos Totais/Mês</label>
                    <input
                      type="number"
                      value={atendimentosMes}
                      onChange={(e) => setAtendimentosMes(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Consultas Gerais</label>
                    <input
                      type="number"
                      value={consultasGerais}
                      onChange={(e) => setConsultasGerais(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Urgências Atendidas</label>
                    <input
                      type="number"
                      value={urgencias}
                      onChange={(e) => setUrgencias(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Vacinas Administradas</label>
                    <input
                      type="number"
                      value={vacinacaoMes}
                      onChange={(e) => setVacinacaoMes(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Saúde Materna / Partos</label>
                    <input
                      type="number"
                      value={saudeMaternaPartos}
                      onChange={(e) => setSaudeMaternaPartos(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Saúde Infantil / Pediátrico</label>
                    <input
                      type="number"
                      value={saudeInfantil}
                      onChange={(e) => setSaudeInfantil(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="bg-teal-50/70 p-3.5 rounded-xl border border-teal-200/80">
                    <span className="text-[10px] font-bold text-teal-800 uppercase">Atendimentos no Mês</span>
                    <p className="text-xl font-extrabold text-teal-950 mt-0.5">{currentUnidade.indicadoresAgregados.atendimentosMes.toLocaleString('pt-AO')}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Consultas Clínicas</span>
                    <p className="text-xl font-extrabold text-slate-900 mt-0.5">{currentUnidade.indicadoresAgregados.consultasGerais.toLocaleString('pt-AO')}</p>
                  </div>
                  <div className="bg-rose-50 p-3.5 rounded-xl border border-rose-200">
                    <span className="text-[10px] font-bold text-rose-700 uppercase">Urgências Atendidas</span>
                    <p className="text-xl font-extrabold text-rose-950 mt-0.5">{currentUnidade.indicadoresAgregados.urgencias.toLocaleString('pt-AO')}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Vacinas Aplicadas (PAV)</span>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">{currentUnidade.indicadoresAgregados.vacinacaoMes.toLocaleString('pt-AO')}</p>
                  </div>
                  <div className="bg-purple-50 p-3.5 rounded-xl border border-purple-200">
                    <span className="text-[10px] font-bold text-purple-700 uppercase">Saúde Materna & Partos</span>
                    <p className="text-lg font-bold text-purple-950 mt-0.5">{currentUnidade.indicadoresAgregados.saudeMaternaPartos.toLocaleString('pt-AO')}</p>
                  </div>
                  <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">Acompanhamento Infantil</span>
                    <p className="text-lg font-bold text-emerald-950 mt-0.5">{currentUnidade.indicadoresAgregados.saudeInfantil.toLocaleString('pt-AO')}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: INFRAESTRUTURA */}
          {activeTab === 'infraestrutura' && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs">
                Infraestrutura Sanitária, Salas de Tratamento e Equipamentos
              </h4>

              {isEditing ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Consultórios Médicos</label>
                    <input
                      type="number"
                      value={consultorios}
                      onChange={(e) => setConsultorios(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Abastecimento de Água</label>
                    <select
                      value={agua}
                      onChange={(e) => setAgua(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <option value="Rede Pública">Rede Pública</option>
                      <option value="Tanque/Cisterna">Tanque / Cisterna</option>
                      <option value="Poço Tratado">Poço Tratado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Alimentação Elétrica</label>
                    <select
                      value={energia}
                      onChange={(e) => setEnergia(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <option value="Rede ENDE + Gerador">Rede ENDE + Gerador</option>
                      <option value="Rede ENDE">Rede ENDE</option>
                      <option value="Gerador Exclusivo">Gerador Exclusivo</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2 pt-4">
                    <input
                      type="checkbox"
                      id="st"
                      checked={salaTratamento}
                      onChange={(e) => setSalaTratamento(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="st" className="font-semibold text-slate-700">Sala de Tratamento</label>
                  </div>
                  <div className="flex items-center gap-2 pt-4">
                    <input
                      type="checkbox"
                      id="farm"
                      checked={farmacia}
                      onChange={(e) => setFarmacia(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="farm" className="font-semibold text-slate-700">Farmácia Hospitalar</label>
                  </div>
                  <div className="flex items-center gap-2 pt-4">
                    <input
                      type="checkbox"
                      id="lab"
                      checked={laboratorio}
                      onChange={(e) => setLaboratorio(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="lab" className="font-semibold text-slate-700">Laboratório Clínico</label>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Consultórios Médicos</span>
                      <p className="text-base font-bold text-slate-900 mt-0.5">{currentUnidade.infraestrutura.consultorios} operacionais</p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Rede de Água</span>
                      <p className="text-xs font-bold text-slate-800 mt-0.5">{currentUnidade.infraestrutura.agua}</p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Energia & Backup</span>
                      <p className="text-xs font-bold text-slate-800 mt-0.5">{currentUnidade.infraestrutura.energia}</p>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Sala de Tratamento:</span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">Sim</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Farmácia Interna:</span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">Sim</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">Laboratório Análises:</span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">Sim</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                    <h5 className="font-bold text-slate-800 text-xs">Equipamentos Clínicos & Hospitalares Instalados</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {currentUnidade.infraestrutura.equipamentos.map((eq, idx) => (
                        <div key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span>{eq}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Fotografias da Infraestrutura (Mínimo 2 Fotos) */}
                  {(() => {
                    const defaultPhotos = getDefaultCategoryPhotos('hospital');
                    const infraFotos = (currentUnidade.fotos && currentUnidade.fotos.length >= 2)
                      ? currentUnidade.fotos
                      : (currentUnidade.fotos && currentUnidade.fotos.length === 1)
                        ? [currentUnidade.fotos[0], defaultPhotos[1] || defaultPhotos[0]]
                        : [defaultPhotos[0] || 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&auto=format&fit=crop&q=80', defaultPhotos[1] || 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=800&auto=format&fit=crop&q=80'];

                    return (
                      <div className="space-y-2 pt-2 border-t border-slate-200">
                        <div className="flex items-center justify-between">
                          <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-teal-700" />
                            <span>Fotografias da Infraestrutura (Mínimo 2 Fotos)</span>
                          </h5>
                          <span className="text-[10px] text-slate-500 font-semibold">
                            {infraFotos.length} registadas
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {infraFotos.slice(0, 2).map((f, i) => (
                            <div key={i} className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-40 relative group">
                              <img 
                                src={f} 
                                alt={`Infraestrutura ${i + 1}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => { (e.target as HTMLImageElement).src = defaultPhotos[i] || defaultPhotos[0]; }}
                              />
                              <span className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold rounded">
                                Foto {i + 1}: {i === 0 ? 'Fachada Externa' : 'Instalações / Bloco Clínico'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: RECURSOS HUMANOS */}
          {activeTab === 'recursos' && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs">
                Quadro de Pessoal e Recursos Clínicos
              </h4>

              {isEditing ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Médicos Residentes</label>
                    <input
                      type="number"
                      value={medicos}
                      onChange={(e) => setMedicos(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Enfermeiros</label>
                    <input
                      type="number"
                      value={enfermeiros}
                      onChange={(e) => setEnfermeiros(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Técnicos Diagnóstico</label>
                    <input
                      type="number"
                      value={tecnicosDiagnostico}
                      onChange={(e) => setTecnicosDiagnostico(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Funcionários Apoio</label>
                    <input
                      type="number"
                      value={funcionariosApoio}
                      onChange={(e) => setFuncionariosApoio(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-teal-50 p-3.5 rounded-xl border border-teal-200">
                    <span className="text-[10px] font-bold text-teal-800 uppercase">Corpo Médico</span>
                    <p className="text-xl font-extrabold text-teal-950 mt-0.5">{currentUnidade.recursos.medicos}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Enfermeiros</span>
                    <p className="text-xl font-extrabold text-slate-900 mt-0.5">{currentUnidade.recursos.enfermeiros}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Técnicos Diagnóstico</span>
                    <p className="text-xl font-extrabold text-slate-900 mt-0.5">{currentUnidade.recursos.tecnicosDiagnostico}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Apoio Administrativo</span>
                    <p className="text-xl font-extrabold text-slate-900 mt-0.5">{currentUnidade.recursos.funcionariosApoio}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: GESTÃO INTERNA & INSUMOS */}
          {activeTab === 'gestao_interna' && (
            <div className="space-y-5">
              <div className="bg-amber-50/70 border border-amber-200 p-3.5 rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <p className="text-xs text-amber-900 font-medium">
                  <strong>Gestão Interna e Abastecimento Sanitário:</strong> Registo de necessidades, avarias e controlo de insumos para articulação com a Direção Municipal da Saúde e o Ministério da Saúde.
                </p>
              </div>

              {/* Necessidades e Equipamentos Avariados */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5">
                    Necessidades da Unidade Sanitária
                  </h4>
                  <ul className="space-y-1.5">
                    {currentUnidade.gestaoInterna.necessidades.map((nec, idx) => (
                      <li key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-600 mt-1.5 shrink-0" />
                        <span>{nec}</span>
                      </li>
                    ))}
                  </ul>

                  {(isOperator || isGestorInst) && !isEffectiveReadOnly && (
                    <form onSubmit={handleAdicionarNecessidade} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={novaNecessidade}
                        onChange={(e) => setNovaNecessidade(e.target.value)}
                        placeholder="Registar necessidade..."
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-lg cursor-pointer"
                      >
                        +
                      </button>
                    </form>
                  )}
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5">
                    Equipamentos Avariados / Em Manutenção
                  </h4>
                  <ul className="space-y-1.5">
                    {currentUnidade.gestaoInterna.equipamentosAvariados.length === 0 ? (
                      <p className="text-xs text-slate-500 italic p-2 bg-white rounded-lg border border-slate-200">
                        Nenhum equipamento avariado no momento.
                      </p>
                    ) : (
                      currentUnidade.gestaoInterna.equipamentosAvariados.map((eq, idx) => (
                        <li key={idx} className="p-2 bg-white rounded-lg border border-rose-200 text-rose-900 flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                          <span>{eq}</span>
                        </li>
                      ))
                    )}
                  </ul>

                  {(isOperator || isGestorInst) && !isEffectiveReadOnly && (
                    <form onSubmit={handleAdicionarEquipamentoAvariado} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={novoEquipamentoAvariado}
                        onChange={(e) => setNovoEquipamentoAvariado(e.target.value)}
                        placeholder="Registar avaria de equipamento..."
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg cursor-pointer"
                      >
                        +
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Manutenções e Insumos Críticos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5">
                    Manutenções Preventivas & Instalações
                  </h4>
                  <ul className="space-y-1.5">
                    {currentUnidade.gestaoInterna.manutencoesPendentes.map((m, idx) => (
                      <li key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>

                  {(isOperator || isGestorInst) && !isEffectiveReadOnly && (
                    <form onSubmit={handleAdicionarManutencao} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={novaManutencao}
                        onChange={(e) => setNovaManutencao(e.target.value)}
                        placeholder="Adicionar manutenção..."
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg cursor-pointer"
                      >
                        +
                      </button>
                    </form>
                  )}
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5">
                    Insumos & Medicamentos Essenciais
                  </h4>
                  <ul className="space-y-1.5">
                    {currentUnidade.gestaoInterna.insumosMedicamentosCriticos.map((ins, idx) => (
                      <li key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                        <span>{ins}</span>
                      </li>
                    ))}
                  </ul>

                  {(isOperator || isGestorInst) && !isEffectiveReadOnly && (
                    <form onSubmit={handleAdicionarInsumo} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={novoInsumoCritico}
                        onChange={(e) => setNovoInsumoCritico(e.target.value)}
                        placeholder="Registar estado de insumo..."
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                      >
                        +
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: DOCUMENTOS */}
          {activeTab === 'documentos' && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs">
                Relatórios Sanitários e Boletins Técnicos
              </h4>
              <div className="space-y-2">
                {currentUnidade.gestaoInterna.relatorios.map((rel, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-teal-700" />
                      <span className="font-bold text-slate-800">{rel}</span>
                    </div>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-semibold">
                      Arquivo Interno
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500 font-medium">
            Portal Municipal de Cacuaco • Direção Municipal da Saúde
          </span>

          <div className="flex items-center gap-2">
            {isEditing && (
              <>
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-lg text-xs transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSalvarAlteracoes}
                  className="px-4 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isOperator ? 'Submeter Alterações' : 'Guardar Dados'}</span>
                </button>
              </>
            )}

            {!isEditing && (
              <button
                onClick={onClose}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg text-xs transition-colors cursor-pointer"
              >
                Fechar
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
