import React, { useState } from 'react';
import { 
  GraduationCap, MapPin, Phone, Mail, Clock, User, CheckCircle2, 
  AlertTriangle, Building, BookOpen, Layers, ShieldCheck, Edit3, 
  Plus, X, Check, Save, FileText, Wrench, Shield, Eye, Image as ImageIcon
} from 'lucide-react';
import { EscolaDetalhada, VisibilidadeTipo } from '../../data/direcoesData';
import { getDefaultCategoryPhotos } from '../../data/municipalStore';
import { getDefaultDirectorPhoto } from '../../data/direcoesEntidadesData';
import { FotoUploadField } from '../common/FotoUploadField';

interface AdminEscolaDetalheModalProps {
  escola: EscolaDetalhada;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedEscola: EscolaDetalhada) => void;
  userRole?: string;
  userEmail?: string;
  isReadOnly?: boolean;
  onShowFeedback: (msg: string) => void;
}

export const AdminEscolaDetalheModal: React.FC<AdminEscolaDetalheModalProps> = ({
  escola,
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
  const [currentEscola, setCurrentEscola] = useState<EscolaDetalhada>({ ...escola });
  const [isEditing, setIsEditing] = useState(false);

  // Form states for inline editing
  const [nome, setNome] = useState(escola.nome);
  const [tipo, setTipo] = useState(escola.tipo);
  const [distrito, setDistrito] = useState(escola.localizacao.distrito);
  const [bairro, setBairro] = useState(escola.localizacao.bairro);
  const [rua, setRua] = useState(escola.localizacao.rua);
  const [telefone, setTelefone] = useState(escola.contactos.telefone);
  const [email, setEmail] = useState(escola.contactos.email);
  const [horario, setHorario] = useState(escola.contactos.horario);
  const [diretorNome, setDiretorNome] = useState(escola.diretor.nome);
  const [diretorFoto, setDiretorFoto] = useState((escola as any).director?.fotoUrl || (escola as any).diretor?.foto || (escola as any).fotoUrl || '');
  const [estado, setEstado] = useState(escola.estado);
  const [visibilidade, setVisibilidade] = useState<VisibilidadeTipo>(escola.visibilidade);

  // Indicators
  const [alunos, setAlunos] = useState(escola.indicadores.alunos);
  const [professores, setProfessores] = useState(escola.indicadores.professores);
  const [funcionarios, setFuncionarios] = useState(escola.indicadores.funcionarios);
  const [vagasDisponiveis, setVagasDisponiveis] = useState(escola.indicadores.vagasDisponiveis);
  const [taxaFrequencia, setTaxaFrequencia] = useState(escola.indicadores.taxaFrequencia);
  const [taxaAproveitamento, setTaxaAproveitamento] = useState(escola.indicadores.taxaAproveitamento);
  const [taxaAbandono, setTaxaAbandono] = useState(escola.indicadores.taxaAbandono);

  // Infraestrutura
  const [salas, setSalas] = useState(escola.infraestrutura.salas);
  const [laboratorios, setLaboratorios] = useState(escola.infraestrutura.laboratorios);
  const [biblioteca, setBiblioteca] = useState(escola.infraestrutura.biblioteca);
  const [campoDesportivo, setCampoDesportivo] = useState(escola.infraestrutura.campoDesportivo);
  const [sanitarios, setSanitarios] = useState(escola.infraestrutura.sanitarios);
  const [agua, setAgua] = useState(escola.infraestrutura.agua);
  const [energia, setEnergia] = useState(escola.infraestrutura.energia);
  const [internet, setInternet] = useState(escola.infraestrutura.internet);
  const [cantina, setCantina] = useState(escola.infraestrutura.cantina);

  // Gestão Interna: novas entradas
  const [novaNecessidade, setNovaNecessidade] = useState('');
  const [novoProblema, setNovoProblema] = useState('');
  const [novaManutencao, setNovaManutencao] = useState('');
  const [novoEquipamento, setNovoEquipamento] = useState('');

  if (!isOpen) return null;

  const isOperator = userRole === 'operador_institucional' || userRole === 'operador';
  const isGestorInst = userRole === 'gestor_instituicao' || userRole === 'coordenador_instituicao';
  const isGestorDir = userRole === 'gestor_institucional' || userRole === 'gestor_direcao';
  const isAdmin = userRole === 'admin_geral' || userRole === 'admin' || userRole === 'admin_auxiliar';

  const handleSalvarAlteracoes = () => {
    const updated: EscolaDetalhada = {
      ...currentEscola,
      nome,
      tipo,
      localizacao: { distrito, bairro, rua },
      contactos: { telefone, email, horario },
      diretor: { ...currentEscola.diretor, nome: diretorNome, foto: diretorFoto },
      estado,
      visibilidade,
      infraestrutura: {
        salas,
        laboratorios,
        biblioteca,
        campoDesportivo,
        sanitarios,
        agua,
        energia,
        internet,
        cantina
      },
      indicadores: {
        ...currentEscola.indicadores,
        alunos,
        professores,
        funcionarios,
        matriculasAtivas: alunos,
        vagasDisponiveis,
        taxaFrequencia,
        taxaAproveitamento,
        taxaAbandono
      },
      approvalStatus: isOperator ? 'Pendente' : currentEscola.approvalStatus
    };

    setCurrentEscola(updated);
    onSave(updated);
    setIsEditing(false);

    if (isOperator) {
      onShowFeedback('Alterações submetidas com sucesso! Aguardando aprovação do Gestor Institucional.');
    } else {
      onShowFeedback('Dados da escola atualizados com sucesso!');
    }
  };

  const handleAprovarPeloGestor = () => {
    const updated: EscolaDetalhada = {
      ...currentEscola,
      approvalStatus: 'Publicado'
    };
    setCurrentEscola(updated);
    onSave(updated);
    onShowFeedback('Alterações da escola aprovadas e publicadas com sucesso!');
  };

  const handleAdicionarNecessidade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaNecessidade.trim()) return;
    const updated = {
      ...currentEscola,
      gestaoInterna: {
        ...currentEscola.gestaoInterna,
        necessidades: [novaNecessidade.trim(), ...currentEscola.gestaoInterna.necessidades]
      }
    };
    setCurrentEscola(updated);
    onSave(updated);
    setNovaNecessidade('');
    onShowFeedback('Necessidade interna registada com sucesso!');
  };

  const handleAdicionarProblema = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoProblema.trim()) return;
    const updated = {
      ...currentEscola,
      gestaoInterna: {
        ...currentEscola.gestaoInterna,
        problemas: [novoProblema.trim(), ...currentEscola.gestaoInterna.problemas]
      }
    };
    setCurrentEscola(updated);
    onSave(updated);
    setNovoProblema('');
    onShowFeedback('Ocorrência/Problema registado com sucesso!');
  };

  const handleAdicionarManutencao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaManutencao.trim()) return;
    const updated = {
      ...currentEscola,
      gestaoInterna: {
        ...currentEscola.gestaoInterna,
        manutencoes: [novaManutencao.trim(), ...currentEscola.gestaoInterna.manutencoes]
      }
    };
    setCurrentEscola(updated);
    onSave(updated);
    setNovaManutencao('');
    onShowFeedback('Manutenção/Obra registada com sucesso!');
  };

  const handleAdicionarEquipamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoEquipamento.trim()) return;
    const updated = {
      ...currentEscola,
      gestaoInterna: {
        ...currentEscola.gestaoInterna,
        equipamentos: [novoEquipamento.trim(), ...currentEscola.gestaoInterna.equipamentos]
      }
    };
    setCurrentEscola(updated);
    onSave(updated);
    setNovoEquipamento('');
    onShowFeedback('Equipamento inventariado com sucesso!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-150">
        
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-900 to-blue-800 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 bg-blue-700/80 text-blue-100 rounded text-[10px] font-bold uppercase tracking-wider">
                {currentEscola.codigo}
              </span>
              <span className="px-2 py-0.5 bg-white/20 text-white rounded text-[10px] font-semibold">
                Ensino {currentEscola.tipo}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                currentEscola.visibilidade === 'publico' ? 'bg-emerald-500/80 text-white' : 'bg-amber-400 text-slate-900'
              }`}>
                {currentEscola.visibilidade === 'publico' ? 'PÚBLICO' : 'INTERNO'}
              </span>
              {currentEscola.approvalStatus === 'Pendente' && (
                <span className="px-2 py-0.5 bg-amber-500 text-white rounded text-[10px] font-bold animate-pulse">
                  Pendente de Aprovação
                </span>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
              {currentEscola.nome}
            </h3>
            <p className="text-xs text-blue-100 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>{currentEscola.localizacao.distrito} — {currentEscola.localizacao.bairro}, {currentEscola.localizacao.rua}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isGestorInst && !isEffectiveReadOnly && currentEscola.approvalStatus === 'Pendente' && (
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
                <span>{isOperator ? 'Editar Ficha' : 'Editar Dados'}</span>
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
                <strong>Visão Global & Somente Leitura:</strong> Consulta integral das informações concedidas à escola. Alterações e validações são reservadas aos gestores institucionais.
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
            { id: 'dados_gerais', label: 'Dados Gerais & Identificação', icon: Building },
            { id: 'indicadores', label: 'Indicadores Pedagógicos', icon: Layers },
            { id: 'infraestrutura', label: 'Infraestrutura & Serviços', icon: BookOpen },
            { id: 'gestao_interna', label: 'Gestão Interna & Necessidades', icon: Wrench },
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
                    ? 'bg-white text-blue-900 border-t border-x border-slate-200 shadow-xs' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-700' : 'text-slate-500'}`} />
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
              <div className="flex items-center justify-between bg-blue-50/60 p-3 rounded-xl border border-blue-100">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800">
                    Visibilidade no Portal Municipal
                  </span>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                    visibilidade === 'publico' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {visibilidade === 'publico' ? 'PÚBLICO (Visível a todos os Munícipes)' : 'INTERNO (Apenas Direção)'}
                  </span>
                </div>
                {isEditing && (
                  <select
                    value={visibilidade}
                    onChange={(e) => setVisibilidade(e.target.value as any)}
                    className="bg-white border border-blue-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-blue-900"
                  >
                    <option value="publico">Público</option>
                    <option value="interno">Interno</option>
                  </select>
                )}
              </div>

              {isEditing ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nome Oficial da Escola</label>
                    <input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Tipo de Gestão</label>
                    <select
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    >
                      <option value="Pública">Pública</option>
                      <option value="Comparticipada">Comparticipada</option>
                      <option value="Privada">Privada</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Estado Operacional</label>
                    <select
                      value={estado}
                      onChange={(e) => setEstado(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    >
                      <option value="Ativa">Ativa</option>
                      <option value="Em Obras">Em Obras</option>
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
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Diretor(a) / Responsável</label>
                    <input
                      type="text"
                      value={diretorNome}
                      onChange={(e) => setDiretorNome(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                    <FotoUploadField
                      label="Fotografia Oficial do Director da Escola"
                      sublabel="Upload a partir do seu dispositivo (WebP automático) ou link URL"
                      fotoUrl={diretorFoto}
                      onChange={(url) => setDiretorFoto(url)}
                      preset="perfil"
                      variant="avatar"
                      placeholderPhoto={getDefaultDirectorPhoto(0)}
                    />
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
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Email Institucional</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Horário de Funcionamento</label>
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
                      <Building className="w-3.5 h-3.5 text-blue-700" />
                      <span>Identificação e Localização</span>
                    </h4>
                    <div className="space-y-1.5 text-slate-600">
                      <div><strong className="text-slate-800">Código:</strong> {currentEscola.codigo}</div>
                      <div><strong className="text-slate-800">Tipo de Ensino:</strong> {currentEscola.tipo}</div>
                      <div><strong className="text-slate-800">Níveis:</strong> {currentEscola.niveisEnsino.join(', ')}</div>
                      <div><strong className="text-slate-800">Distrito / Bairro:</strong> {currentEscola.localizacao.distrito} — {currentEscola.localizacao.bairro}</div>
                      <div><strong className="text-slate-800">Endereço:</strong> {currentEscola.localizacao.rua}</div>
                      <div><strong className="text-slate-800">Estado:</strong> <span className="font-semibold text-emerald-700">{currentEscola.estado}</span></div>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-blue-700" />
                      <span>Director da Instituição & Contactos</span>
                    </h4>

                    {/* Card do Director */}
                    <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200/80 shadow-2xs">
                      <img 
                        src={(currentEscola as any).director?.fotoUrl || (currentEscola as any).diretor?.foto || getDefaultDirectorPhoto(0)}
                        alt="Director"
                        className="w-12 h-12 rounded-full object-cover border-2 border-blue-600 shrink-0 shadow-xs"
                        onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                      />
                      <div className="min-w-0">
                        <span className="text-[9px] font-black uppercase text-blue-700 block">Director da Instituição</span>
                        <p className="font-bold text-slate-900 text-xs truncate">{currentEscola.diretor.nome}</p>
                        <p className="text-[11px] text-slate-500 font-medium truncate">{currentEscola.diretor.cargo || 'Director Geral'}</p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-slate-600">
                      <div><strong className="text-slate-800">Telefone:</strong> {currentEscola.contactos.telefone}</div>
                      <div><strong className="text-slate-800">Email:</strong> {currentEscola.contactos.email}</div>
                      <div><strong className="text-slate-800">Horário:</strong> {currentEscola.contactos.horario}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: INDICADORES */}
          {activeTab === 'indicadores' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-xs">
                  Indicadores Pedagógicos e Rendimento Escolar
                </h4>
                <span className="text-[10px] bg-blue-50 text-blue-800 px-2 py-0.5 rounded font-semibold">
                  Ano Letivo 2026/2027
                </span>
              </div>

              {isEditing ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Total Alunos</label>
                    <input
                      type="number"
                      value={alunos}
                      onChange={(e) => setAlunos(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Professores</label>
                    <input
                      type="number"
                      value={professores}
                      onChange={(e) => setProfessores(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Funcionários</label>
                    <input
                      type="number"
                      value={funcionarios}
                      onChange={(e) => setFuncionarios(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Vagas Livres</label>
                    <input
                      type="number"
                      value={vagasDisponiveis}
                      onChange={(e) => setVagasDisponiveis(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Taxa Frequência</label>
                    <input
                      type="text"
                      value={taxaFrequencia}
                      onChange={(e) => setTaxaFrequencia(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Aproveitamento</label>
                    <input
                      type="text"
                      value={taxaAproveitamento}
                      onChange={(e) => setTaxaAproveitamento(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Taxa Abandono</label>
                    <input
                      type="text"
                      value={taxaAbandono}
                      onChange={(e) => setTaxaAbandono(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-blue-50/70 p-3 rounded-xl border border-blue-200/80">
                    <span className="text-[10px] font-bold text-blue-700 uppercase">Alunos Matriculados</span>
                    <p className="text-lg font-extrabold text-blue-950 mt-0.5">{currentEscola.indicadores.alunos}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Corpo Docente</span>
                    <p className="text-lg font-extrabold text-slate-900 mt-0.5">{currentEscola.indicadores.professores}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Funcionários</span>
                    <p className="text-lg font-extrabold text-slate-900 mt-0.5">{currentEscola.indicadores.funcionarios}</p>
                  </div>
                  <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">Vagas Disponíveis</span>
                    <p className="text-lg font-extrabold text-emerald-950 mt-0.5">{currentEscola.indicadores.vagasDisponiveis}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Frequência Média</span>
                    <p className="text-base font-bold text-slate-900 mt-0.5">{currentEscola.indicadores.taxaFrequencia}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Aproveitamento</span>
                    <p className="text-base font-bold text-emerald-700 mt-0.5">{currentEscola.indicadores.taxaAproveitamento}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Abandono Escolar</span>
                    <p className="text-base font-bold text-amber-700 mt-0.5">{currentEscola.indicadores.taxaAbandono}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: INFRAESTRUTURA */}
          {activeTab === 'infraestrutura' && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs">
                Condições Físicas, Salas e Equipamentos Básicos
              </h4>

              {isEditing ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Salas de Aula</label>
                    <input
                      type="number"
                      value={salas}
                      onChange={(e) => setSalas(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Laboratórios</label>
                    <input
                      type="number"
                      value={laboratorios}
                      onChange={(e) => setLaboratorios(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Fonte de Água</label>
                    <select
                      value={agua}
                      onChange={(e) => setAgua(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <option value="Rede Pública">Rede Pública</option>
                      <option value="Cisterna">Cisterna</option>
                      <option value="Poço">Poço</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Energia Elétrica</label>
                    <select
                      value={energia}
                      onChange={(e) => setEnergia(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <option value="Rede ENDE">Rede ENDE</option>
                      <option value="Rede + Gerador">Rede + Gerador</option>
                      <option value="Sem Rede">Sem Rede</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input
                      type="checkbox"
                      id="bib"
                      checked={biblioteca}
                      onChange={(e) => setBiblioteca(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="bib" className="font-semibold text-slate-700">Biblioteca</label>
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input
                      type="checkbox"
                      id="campo"
                      checked={campoDesportivo}
                      onChange={(e) => setCampoDesportivo(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="campo" className="font-semibold text-slate-700">Campo Desportivo</label>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="net"
                      checked={internet}
                      onChange={(e) => setInternet(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="net" className="font-semibold text-slate-700">Internet Conectada</label>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="cant"
                      checked={cantina}
                      onChange={(e) => setCantina(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="cant" className="font-semibold text-slate-700">Cantina / Refeitório</label>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <input
                      type="checkbox"
                      id="san"
                      checked={sanitarios}
                      onChange={(e) => setSanitarios(e.target.checked)}
                      className="rounded"
                    />
                    <label htmlFor="san" className="font-semibold text-slate-700">Sanitários Funcionais</label>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Salas de Aula</span>
                    <p className="text-base font-bold text-slate-900 mt-0.5">{currentEscola.infraestrutura.salas} salas ativas</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Laboratórios</span>
                    <p className="text-base font-bold text-slate-900 mt-0.5">{currentEscola.infraestrutura.laboratorios} equipados</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Abastecimento de Água</span>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{currentEscola.infraestrutura.agua}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Rede Elétrica</span>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{currentEscola.infraestrutura.energia}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Biblioteca:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${currentEscola.infraestrutura.biblioteca ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {currentEscola.infraestrutura.biblioteca ? 'Sim' : 'Não'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Campo Desportivo:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${currentEscola.infraestrutura.campoDesportivo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {currentEscola.infraestrutura.campoDesportivo ? 'Sim' : 'Não'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Internet / Wi-Fi:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${currentEscola.infraestrutura.internet ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {currentEscola.infraestrutura.internet ? 'Sim' : 'Não'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Cantina / Merenda:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${currentEscola.infraestrutura.cantina ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {currentEscola.infraestrutura.cantina ? 'Sim' : 'Não'}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">Sanitários:</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${currentEscola.infraestrutura.sanitarios ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                      {currentEscola.infraestrutura.sanitarios ? 'Operacionais' : 'Inoperacionais'}
                    </span>
                  </div>
                </div>
              )}

              {/* Fotografias da Infraestrutura (Mínimo 2 Fotos) */}
              <div className="space-y-2 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-700" />
                    <span>Fotografias da Infraestrutura (Mínimo 2 Fotos)</span>
                  </h5>
                  <span className="text-[10px] text-slate-500 font-semibold">
                    Instalações Oficiais
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {((currentEscola as any).imagens && (currentEscola as any).imagens.length >= 2 
                    ? (currentEscola as any).imagens.slice(0, 2) 
                    : getDefaultCategoryPhotos('escola')
                  ).map((imgUrl: string, idx: number) => (
                    <div key={idx} className="h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shadow-2xs">
                      <img 
                        src={imgUrl} 
                        alt={`Infraestrutura ${idx + 1}`} 
                        className="w-full h-full object-cover" 
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GESTÃO INTERNA & NECESSIDADES */}
          {activeTab === 'gestao_interna' && (
            <div className="space-y-5">
              <div className="bg-amber-50/70 border border-amber-200 p-3.5 rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <p className="text-xs text-amber-900 font-medium">
                  <strong>Área Interna da Escola e Direção:</strong> As necessidades e problemas registados aqui auxiliam o planeamento pedagógico, obras municipais e distribuição de equipamentos.
                </p>
              </div>

              {/* Necessidades e Problemas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span>Necessidades & Pedidos de Material</span>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-full font-bold">
                      {currentEscola.gestaoInterna.necessidades.length}
                    </span>
                  </h4>
                  <ul className="space-y-1.5">
                    {currentEscola.gestaoInterna.necessidades.map((nec, idx) => (
                      <li key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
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
                        placeholder="Adicionar necessidade..."
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-lg cursor-pointer"
                      >
                        +
                      </button>
                    </form>
                  )}
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span>Problemas & Ocorrências</span>
                    <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded-full font-bold">
                      {currentEscola.gestaoInterna.problemas.length}
                    </span>
                  </h4>
                  <ul className="space-y-1.5">
                    {currentEscola.gestaoInterna.problemas.map((prob, idx) => (
                      <li key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                        <span>{prob}</span>
                      </li>
                    ))}
                  </ul>

                  {(isOperator || isGestorInst) && !isEffectiveReadOnly && (
                    <form onSubmit={handleAdicionarProblema} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={novoProblema}
                        onChange={(e) => setNovoProblema(e.target.value)}
                        placeholder="Registar problema/avaria..."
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
              </div>

              {/* Manutenções, Obras e Equipamentos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5">
                    Manutenções & Obras
                  </h4>
                  <ul className="space-y-1.5">
                    {currentEscola.gestaoInterna.manutencoes.concat(currentEscola.gestaoInterna.obras).map((m, idx) => (
                      <li key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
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
                        placeholder="Adicionar manutenção/obra..."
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

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs border-b border-slate-200 pb-1.5">
                    Equipamentos e Inventário
                  </h4>
                  <ul className="space-y-1.5">
                    {currentEscola.gestaoInterna.equipamentos.map((eq, idx) => (
                      <li key={idx} className="p-2 bg-white rounded-lg border border-slate-200 text-slate-700 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                        <span>{eq}</span>
                      </li>
                    ))}
                  </ul>

                  {(isOperator || isGestorInst) && !isEffectiveReadOnly && (
                    <form onSubmit={handleAdicionarEquipamento} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={novoEquipamento}
                        onChange={(e) => setNovoEquipamento(e.target.value)}
                        placeholder="Adicionar equipamento..."
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg cursor-pointer"
                      >
                        +
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DOCUMENTOS */}
          {activeTab === 'documentos' && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 text-xs">
                Relatórios Oficiais e Atas da Escola
              </h4>
              <div className="space-y-2">
                {currentEscola.gestaoInterna.relatorios.map((rel, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-700" />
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
            Portal Municipal de Cacuaco • Direção da Educação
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
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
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
