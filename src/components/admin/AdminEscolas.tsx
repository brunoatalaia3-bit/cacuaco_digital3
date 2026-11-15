import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, Plus, Edit, Trash2, MapPin, Users, BookOpen, 
  Phone, Mail, Clock, CheckCircle2, AlertTriangle, Building2, 
  Search, ShieldCheck, Image as ImageIcon, Save, X, Eye, Upload, Check
} from 'lucide-react';
import { 
  Escola, 
  getStoredSchools, 
  saveSchoolsList, 
  ESCOLAS_INICIAIS,
  getDefaultCategoryPhotos,
  sincronizarInstituicoesComFirestore,
  addProtocolo,
  CitizenProtocol
} from '../../data/municipalStore';
import { getDefaultDirectorPhoto } from '../../data/direcoesEntidadesData';
import { apiCriarInstituicao, apiEditarInstituicao, apiEliminarInstituicao } from '../../services/apiConfig';
import { apiData } from '../../services/apiData';
import { FotoUploadField } from '../common/FotoUploadField';
import { ProtocoloConfirmacaoModal } from '../common/ProtocoloConfirmacaoModal';
import { CursoSelectorField, isNivelComCursos } from '../CursoSelectorField';
import { comprimirArquivoParaDataUrl } from '../../utils/imageOptimizer';
import { usePagination } from '../../hooks/usePagination';
import { PaginationControls } from '../common/PaginationControls';

interface AdminEscolasProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
  isReadOnly?: boolean;
  userInstituicoesIds?: string[];
  userInstituicaoDesignada?: string;
  onNavigateToNoticias?: () => void;
}

export const AdminEscolas: React.FC<AdminEscolasProps> = ({ 
  onShowFeedback, 
  userRole = 'admin_geral', 
  isReadOnly,
  userInstituicoesIds,
  userInstituicaoDesignada,
  onNavigateToNoticias
}) => {
  const isGestorInstituicao = userRole === 'gestor_instituicao' || userRole === 'coordenador_instituicao';
  const isOperador = userRole === 'operador_institucional' || userRole === 'operador';
  const isGestorDirecaoEducacao = userRole === 'gestor_direcao';
  const isAdmin = userRole === 'admin_geral' || userRole === 'admin_auxiliar';

  // Regra de Permissões: 
  // - Cadastro de escolas é permissão exclusiva do Gestor da Direção de Educação
  // - Administrador Geral atua estritamente em modo de LEITURA (Read-Only)
  const canRegisterSchool = !isAdmin && !isReadOnly && (userRole === 'gestor_direcao' || (userRole === 'gestor_institucional' && (!userInstituicoesIds || userInstituicoesIds.length === 0)));
  const canDeleteSchool = !isAdmin && !isReadOnly && (userRole === 'gestor_direcao' || userRole === 'gestor_institucional');
  const canRectifySchool = !isAdmin && !isReadOnly && (isOperador || userRole === 'ponto_focal_instituicao');

  const [escolas, setEscolas] = useState<Escola[]>([]);
  const [termo, setTermo] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'publica' | 'comparticipada' | 'privada'>('todos');

  // Modal Estado
  const [showModal, setShowModal] = useState(false);
  const [viewingSchool, setViewingSchool] = useState<Escola | null>(null);
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [protocoloGerado, setProtocoloGerado] = useState<CitizenProtocol | null>(null);

  // Formulário Estruturado - Todos os Campos de Ficha Escolar
  const [nome, setNome] = useState('');
  const [tipoGestao, setTipoGestao] = useState<'publica' | 'comparticipada' | 'privada'>('publica');
  const [nivelEnsino, setNivelEnsino] = useState<'primario' | 'secundario' | 'medio' | 'superior'>('primario');
  const [turnos, setTurnos] = useState<string[]>(['Manhã', 'Tarde']);
  
  const [distrito, setDistrito] = useState('Cacuaco Sede');
  const [bairro, setBairro] = useState('');
  const [rua, setRua] = useState('');

  const [directorNome, setDirectorNome] = useState('');
  const [directorCargo, setDirectorCargo] = useState('Director Geral');
  const [directorEstado, setDirectorEstado] = useState('Em Exercício de Funções');
  const [directorFoto, setDirectorFoto] = useState('');
  const [proprietarioNome, setProprietarioNome] = useState('');
  const [schoolToDelete, setSchoolToDelete] = useState<{ id: string; nome: string } | null>(null);

  const [cursos, setCursos] = useState('');
  const [infraestruturas, setInfraestruturas] = useState('');

  const [alunosQtd, setAlunosQtd] = useState<number>(500);
  const [funcionariosQtd, setFuncionariosQtd] = useState<number>(20);
  const [salasQtd, setSalasQtd] = useState<number>(12);

  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [horario, setHorario] = useState('07:30 - 17:30 (Segunda a Sexta-feira)');

  const [foto1, setFoto1] = useState('');
  const [foto2, setFoto2] = useState('');
  const [foto3, setFoto3] = useState('');
  const [foto1Input, setFoto1Input] = useState('');
  const [foto2Input, setFoto2Input] = useState('');
  const [foto3Input, setFoto3Input] = useState('');
  const [imagemCapa, setImagemCapa] = useState('');
  const [statusEstado, setStatusEstado] = useState<'Ativa' | 'Em Obras' | 'Inativa'>('Ativa');

  const loadData = () => {
    setEscolas(getStoredSchools());
  };

  useEffect(() => {
    loadData();
    sincronizarInstituicoesComFirestore().then(() => loadData()).catch(() => {});
    window.addEventListener('municipal_schools_changed', loadData);
    window.addEventListener('municipal_instituicoes_changed', loadData);
    return () => {
      window.removeEventListener('municipal_schools_changed', loadData);
      window.removeEventListener('municipal_instituicoes_changed', loadData);
    };
  }, []);

  // Abrir Modal para Criar Nova Escola
  const handleOpenCreateModal = () => {
    setEditingSchoolId(null);
    setNome('');
    setTipoGestao('publica');
    setNivelEnsino('primario');
    setTurnos(['Manhã', 'Tarde']);
    setDistrito('Cacuaco Sede');
    setBairro('');
    setRua('');
    setDirectorNome('');
    setDirectorCargo('Director Geral');
    setDirectorEstado('Em Exercício de Funções');
    setDirectorFoto(getDefaultDirectorPhoto(0));
    setProprietarioNome('');
    const defaultPhotos = getDefaultCategoryPhotos('escola');
    setFoto1(defaultPhotos[0] || '');
    setFoto2(defaultPhotos[1] || '');
    setFoto3(defaultPhotos[2] || '');
    setFoto1Input('');
    setFoto2Input('');
    setFoto3Input('');
    setCursos('');
    setInfraestruturas('Salas de Aula Climatizadas, Gabinete de Coordenação, Instalações Sanitárias');
    setAlunosQtd(450);
    setFuncionariosQtd(18);
    setSalasQtd(10);
    setTelefone('+244 923 000 000');
    setEmail('');
    setHorario('07:30 - 17:30 (Segunda a Sexta-feira)');
    setImagemCapa('/escola_visita_1783077261303.jpg');
    setStatusEstado('Ativa');
    setShowModal(true);
  };

  // Abrir Modal para Retificar/Editar Escola Existente
  const handleOpenEditModal = (escola: Escola) => {
    setEditingSchoolId(escola.id);
    setNome(escola.nome);
    setTipoGestao(escola.tipo_gestao);
    setNivelEnsino(escola.nivel_ensino);
    setTurnos(escola.turnos || ['Manhã', 'Tarde']);
    setDistrito(escola.localizacao.distrito);
    setBairro(escola.localizacao.bairro);
    setRua(escola.localizacao.rua);

    const dir = escola.coordenadores?.[0];
    setDirectorNome(escola.director?.nome || escola.responsavelNome || dir?.nome || '');
    setDirectorCargo(escola.director?.cargo || escola.responsavelCargo || dir?.cargo || 'Director Geral');
    setDirectorEstado(dir?.estado || 'Em Exercício de Funções');
    setDirectorFoto(escola.director?.fotoUrl || escola.director?.foto || escola.fotoUrl || dir?.foto || getDefaultDirectorPhoto(0));
    setProprietarioNome(escola.proprietarioNome || '');

    const defaultPhotos = getDefaultCategoryPhotos('escola');
    const existingPhotos = escola.imagens && escola.imagens.length >= 3 
      ? escola.imagens 
      : escola.imagens && escola.imagens.length === 2 
      ? [escola.imagens[0], escola.imagens[1], defaultPhotos[2]] 
      : defaultPhotos;
    setFoto1(existingPhotos[0] || '');
    setFoto2(existingPhotos[1] || '');
    setFoto3(existingPhotos[2] || '');
    setFoto1Input('');
    setFoto2Input('');
    setFoto3Input('');

    setCursos(escola.cursos ? escola.cursos.join(', ') : '');
    setInfraestruturas(escola.infraestruturas ? escola.infraestruturas.join(', ') : '');

    setAlunosQtd(escola.estatisticas.alunos_qtd || 0);
    setFuncionariosQtd(escola.estatisticas.funcionarios_qtd || 0);
    setSalasQtd(escola.estatisticas.salas_qtd || 0);

    setTelefone(escola.contactos.telefone || '');
    setEmail(escola.contactos.email || '');
    setHorario(escola.contactos.horario_atendimento || '');

    setImagemCapa(escola.imagens?.[0] || '');
    setStatusEstado((escola as any).status || 'Ativa');

    setShowModal(true);
  };

  const handleFotoSlotUpload = async (slot: 1 | 2 | 3, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl, reducaoPercentual } = await comprimirArquivoParaDataUrl(file, 850, 550, 0.70);
      if (slot === 1) setFoto1(dataUrl);
      else if (slot === 2) setFoto2(dataUrl);
      else setFoto3(dataUrl);
      onShowFeedback(`Fotografia ${slot} otimizada em WebP (${reducaoPercentual}% menor)!`);
    } catch {
      onShowFeedback('Erro ao processar imagem. Tente outro formato.');
    }
  };

  const handleApplyFotoUrl = (slot: 1 | 2 | 3) => {
    if (slot === 1 && foto1Input.trim()) {
      setFoto1(foto1Input.trim());
      setFoto1Input('');
    } else if (slot === 2 && foto2Input.trim()) {
      setFoto2(foto2Input.trim());
      setFoto2Input('');
    } else if (slot === 3 && foto3Input.trim()) {
      setFoto3(foto3Input.trim());
      setFoto3Input('');
    }
  };

  const handleClearFotoSlot = (slot: 1 | 2 | 3) => {
    if (slot === 1) setFoto1('');
    else if (slot === 2) setFoto2('');
    else setFoto3('');
  };

  const handleRestoreDefaultPhotos = () => {
    const defaultPhotos = getDefaultCategoryPhotos('escola');
    setFoto1(defaultPhotos[0] || '');
    setFoto2(defaultPhotos[1] || '');
    setFoto3(defaultPhotos[2] || '');
  };

  // Guardar Alterações (Criar ou Atualizar)
  const handleSaveSchool = (e: React.FormEvent) => {
    e.preventDefault();

    if (userRole === 'visualizador' || isReadOnly) {
      onShowFeedback('Ação Bloqueada: O perfil de Visualizador não tem permissão para alterar escolas.');
      return;
    }

    if (!editingSchoolId && !canRegisterSchool) {
      onShowFeedback('Ação Bloqueada: O cadastro de novas instituições escolares é de competência exclusiva do Gestor de Direção da Educação.');
      return;
    }

    if (!nome.trim()) {
      onShowFeedback('Por favor introduza o nome da escola.');
      return;
    }

    const defaultPhotos = getDefaultCategoryPhotos('escola');
    const fotosFinais: string[] = [];
    if (foto1.trim()) fotosFinais.push(foto1.trim());
    if (foto2.trim()) fotosFinais.push(foto2.trim());
    if (foto3.trim()) fotosFinais.push(foto3.trim());

    if (fotosFinais.length === 0) {
      fotosFinais.push(defaultPhotos[0], defaultPhotos[1], defaultPhotos[2]);
    } else if (fotosFinais.length === 1) {
      fotosFinais.push(defaultPhotos[1], defaultPhotos[2]);
    } else if (fotosFinais.length === 2) {
      fotosFinais.push(defaultPhotos[2]);
    }

    const cursosArray = cursos.split(',').map(c => c.trim()).filter(Boolean);
    const infraArray = infraestruturas.split(',').map(i => i.trim()).filter(Boolean);

    const directorFotoFinal = directorFoto.trim() || getDefaultDirectorPhoto(0);
    const directorNomeFinal = directorNome.trim() || 'Director da Escola';
    const directorCargoFinal = directorCargo.trim() || 'Director Geral';

    const schoolObject: Escola = {
      id: editingSchoolId || `escola-${Date.now()}`,
      nome: nome.trim(),
      tipo_gestao: tipoGestao,
      nivel_ensino: nivelEnsino,
      turnos,
      localizacao: {
        distrito,
        bairro: bairro.trim() || 'Sede',
        rua: rua.trim() || 'Rua Principal'
      },
      director: {
        nome: directorNomeFinal,
        cargo: directorCargoFinal,
        fotoUrl: directorFotoFinal,
        foto: directorFotoFinal
      },
      responsavelNome: directorNomeFinal,
      responsavelCargo: directorCargoFinal,
      proprietarioNome: proprietarioNome.trim() || undefined,
      fotoUrl: directorFotoFinal,
      coordenadores: [
        {
          cargo: directorCargoFinal,
          nome: directorNomeFinal,
          estado: directorEstado.trim() || 'Em Exercício de Funções',
          foto: directorFotoFinal
        }
      ],
      cursos: cursosArray,
      infraestruturas: infraArray,
      estatisticas: {
        alunos_qtd: Number(alunosQtd) || 0,
        funcionarios_qtd: Number(funcionariosQtd) || 0,
        salas_qtd: Number(salasQtd) || 0
      },
      contactos: {
        telefone: telefone.trim() || '+244 923 000 000',
        email: email.trim() || `${nome.toLowerCase().replace(/[^a-z0-9]/g, '')}@edu.cacuaco.gov.ao`,
        horario_atendimento: horario.trim() || '07:30 - 17:30 (Segunda a Sexta)'
      },
      imagens: fotosFinais,
      ...( { status: statusEstado } as any)
    };

    let updatedList: Escola[] = [];
    if (editingSchoolId) {
      updatedList = escolas.map(s => s.id === editingSchoolId ? schoolObject : s);
      onShowFeedback(`Informações da escola "${nome}" atualizadas com sucesso!`);
    } else {
      updatedList = [schoolObject, ...escolas];
      onShowFeedback(`Nova escola "${nome}" registada no sistema municipal!`);
    }

    saveSchoolsList(updatedList);

    // Persistência direta e imediata no Firestore para sincronização multi-dispositivo
    const schoolInst = {
      id: schoolObject.id,
      categoria: 'escola',
      nome: schoolObject.nome,
      tipo_gestao: schoolObject.tipo_gestao || 'publica',
      nivel_ensino_ou_especialidade: schoolObject.nivel_ensino || 'Ensino Geral',
      area_setorial: 'Educação',
      localizacao: schoolObject.localizacao,
      distrito: schoolObject.localizacao.distrito,
      bairro: schoolObject.localizacao.bairro,
      rua: schoolObject.localizacao.rua,
      foto_url: schoolObject.foto_url,
      imagens: schoolObject.imagens,
      status_operacional: schoolObject.status || 'Ativa',
      approval_status: 'Publicado',
      coordenadores: schoolObject.coordenadores,
      contactos: schoolObject.contactos,
      cursos_ou_servicos: schoolObject.cursos,
      infraestruturas: schoolObject.infraestruturas,
      estatisticas: {
        utentes_alunos_qtd: schoolObject.estatisticas?.alunos_qtd || 0,
        funcionarios_qtd: schoolObject.estatisticas?.funcionarios_qtd || 0,
        salas_ou_leitos_qtd: schoolObject.estatisticas?.salas_qtd || 0
      }
    };

    // Gravar centralizado no Firestore e atualizar estado global
    apiData.saveSchool(schoolObject)
      .then(() => onShowFeedback(editingSchoolId ? `Escola "${nome.trim()}" atualizada na base de dados.` : `Escola "${nome.trim()}" criada e publicada com sucesso.`))
      .catch(err => console.warn('Erro ao salvar escola via apiData:', err));

    if (!editingSchoolId) {
      const novoProt = addProtocolo({
        servicoId: 'cadastro-escola',
        servicoNome: 'Cadastro Direto de Instituição Escolar',
        tipo: 'cadastro_direto',
        categoria: 'Educação',
        direcaoDestino: 'educacao',
        statusInicial: 'Concluído',
        skipComunicado: true,
        cidadaoNome: directorNomeFinal,
        cidadaoTelefone: schoolObject.contactos.telefone,
        cidadaoEmail: schoolObject.contactos.email,
        distrito: schoolObject.localizacao.distrito,
        bairro: schoolObject.localizacao.bairro,
        assunto: `Cadastro Escolar Registado: ${schoolObject.nome}`,
        mensagem: `Registo direto da instituição escolar "${schoolObject.nome}" no catálogo municipal pela Direção Municipal da Educação.`,
        dadosCriacaoEntidade: {
          tipoEntidade: 'escola',
          nomeEntidade: schoolObject.nome,
          tipoGestao: schoolObject.tipo_gestao,
          categoria: schoolObject.nivel_ensino,
          distrito: schoolObject.localizacao.distrito,
          bairro: schoolObject.localizacao.bairro,
          rua: schoolObject.localizacao.rua,
          responsavelNome: directorNomeFinal,
          responsavelCargo: directorCargoFinal,
          responsavelFoto: directorFotoFinal,
          director: {
            nome: directorNomeFinal,
            cargo: directorCargoFinal,
            fotoUrl: directorFotoFinal,
            foto: directorFotoFinal
          },
          telefone: schoolObject.contactos.telefone,
          email: schoolObject.contactos.email,
          capacidadeQtd: schoolObject.estatisticas.alunos_qtd,
          cursosOuServicos: schoolObject.cursos,
          infraestruturas: schoolObject.infraestruturas,
          turnosOuHorario: schoolObject.turnos,
          foto_url: fotosFinais[0],
          imagens: fotosFinais
        }
      });
      setProtocoloGerado(novoProt);
    }

    setShowModal(false);
  };

  // Desativar ou Reativar Escola (Oculta do Explorer Público)
  const handleDesativarSchool = (id: string, nomeEscola: string, statusAtual: string) => {
    if (userRole === 'visualizador') {
      onShowFeedback('Ação Bloqueada: O perfil de Visualizador não pode alterar o estado de instituições.');
      return;
    }
    const novoStatus = statusAtual === 'Inativa' ? 'Ativa' : 'Inativa';
    const updated = escolas.map(s => s.id === id ? { ...s, status: novoStatus as any } : s);
    saveSchoolsList(updated);
    const target = updated.find(s => s.id === id);
    if (target) {
      apiData.saveSchool(target)
        .then(() => onShowFeedback(`Estado da escola "${nomeEscola}" alterado para "${novoStatus}". ${novoStatus === 'Inativa' ? 'A escola foi desativada e ocultada do explorador público.' : 'A escola foi reativada e exibida no explorador público.'}`))
        .catch(err => console.warn('Erro ao atualizar estado da escola:', err));
    }
  };

  // Restaurar Lista Padrão
  const handleResetDefault = () => {
    if (userRole === 'visualizador') return;
    if (window.confirm('Deseja repor a lista inicial de escolas municipais de Cacuaco?')) {
      saveSchoolsList(ESCOLAS_INICIAIS);
      onShowFeedback('Rede escolar reposta para a lista oficial padrão.');
    }
  };

  const escolasFiltradas = escolas.filter(e => {
    // Isolamento estrito de instituição (Nível 4 ou 5)
    if (userInstituicoesIds && userInstituicoesIds.length > 0) {
      const matchInst = userInstituicoesIds.some(id => 
        e.id === id || e.id.toLowerCase().includes(id.toLowerCase()) || id.toLowerCase().includes(e.id.toLowerCase()) ||
        e.nome.toLowerCase().includes(id.toLowerCase())
      );
      if (!matchInst) return false;
    } else if (userInstituicaoDesignada && (userRole === 'gestor_instituicao' || userRole === 'coordenador_instituicao' || userRole === 'operador_institucional' || userRole === 'operador')) {
      const matchInst = e.nome.toLowerCase().includes(userInstituicaoDesignada.toLowerCase()) ||
                        userInstituicaoDesignada.toLowerCase().includes(e.nome.toLowerCase());
      if (!matchInst) return false;
    }

    const matchTermo = e.nome.toLowerCase().includes(termo.toLowerCase()) ||
                       e.localizacao.distrito.toLowerCase().includes(termo.toLowerCase()) ||
                       e.localizacao.bairro.toLowerCase().includes(termo.toLowerCase()) ||
                       (e.coordenadores?.[0]?.nome || '').toLowerCase().includes(termo.toLowerCase());
    const matchTipo = filtroTipo === 'todos' || e.tipo_gestao === filtroTipo;
    return matchTermo && matchTipo;
  });

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: escolasPaginadas,
    startIndex,
    endIndex
  } = usePagination(escolasFiltradas, { initialPageSize: 9 });

  // Se for Gestor de Instituição (Nível 4) ou Operador (Nível 5), apresenta a Visão Consolidada Direta da Instituição que cuida
  if (isGestorInstituicao || isOperador) {
    const minhaEscola = escolasFiltradas[0] || escolas.find(e => e.id === 'escola-itttic') || escolas[0];
    const dir = minhaEscola?.coordenadores?.[0];

    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Banner de Identificação da Instituição */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1054A3] border border-blue-200">
                  {minhaEscola?.tipo_gestao ? minhaEscola.tipo_gestao.toUpperCase() : 'PÚBLICA'} • {minhaEscola?.nivel_ensino ? minhaEscola.nivel_ensino.toUpperCase() : 'MÉDIO'}
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>{(minhaEscola as any)?.status || 'Ativa e Regularizada'}</span>
                </span>
                {isOperador && (
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#1054A3]" />
                    <span>Instituição sob sua Gestão Operacional</span>
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {minhaEscola?.nome || userInstituicaoDesignada || 'Instituto Técnico de Telecomunicação (ITTTIC)'}
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {minhaEscola?.localizacao?.distrito || 'Sede'} — {minhaEscola?.localizacao?.bairro || 'Vila Sede'} ({minhaEscola?.localizacao?.rua || 'Avenida Principal'})
                </span>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Direção Geral
                </span>
                <p className="font-extrabold text-slate-900 text-sm">
                  {dir?.nome || 'Custódio Martins'}
                </p>
                <p className="text-[11px] text-emerald-700 font-semibold">
                  {dir?.estado || 'Em Exercício de Funções'}
                </p>
              </div>

              {(!isAdmin && !isReadOnly) && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(minhaEscola)}
                    className="px-3.5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Configurar Conteúdo & Retificar Dados</span>
                  </button>

                  {onNavigateToNoticias && (
                    <button
                      type="button"
                      onClick={onNavigateToNoticias}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4 text-[#1054A3]" />
                      <span>Propor Notícia</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 4 Indicadores Essenciais da Escola */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
            <div className="bg-white border border-[#DEE2E6] rounded-xl p-4">
              <div className="mb-1">
                <span className="text-[10px] font-bold text-[#777777] uppercase tracking-wider">Alunos Matriculados</span>
              </div>
              <p className="text-2xl font-black text-[#1a1a1a] tracking-tight tabular-nums">
                {minhaEscola?.estatisticas?.alunos_qtd || 850}
              </p>
              <p className="text-[11px] text-[#777777] mt-0.5 font-medium">Capacidade ativa e utentes</p>
            </div>

            <div className="bg-white border border-[#DEE2E6] rounded-xl p-4">
              <div className="mb-1">
                <span className="text-[10px] font-bold text-[#777777] uppercase tracking-wider">Corpo Docente & Técnico</span>
              </div>
              <p className="text-2xl font-black text-[#1a1a1a] tracking-tight tabular-nums">
                {minhaEscola?.estatisticas?.funcionarios_qtd || 38}
              </p>
              <p className="text-[11px] text-[#777777] mt-0.5 font-medium">Professores e funcionários</p>
            </div>

            <div className="bg-white border border-[#DEE2E6] rounded-xl p-4">
              <div className="mb-1">
                <span className="text-[10px] font-bold text-[#777777] uppercase tracking-wider">Salas de Aula & Labs</span>
              </div>
              <p className="text-2xl font-black text-[#1a1a1a] tracking-tight tabular-nums">
                {minhaEscola?.estatisticas?.salas_qtd || 16}
              </p>
              <p className="text-[11px] text-[#777777] mt-0.5 font-medium">Salas ativas e oficinas</p>
            </div>

            <div className="bg-white border border-[#DEE2E6] rounded-xl p-4">
              <div className="mb-1">
                <span className="text-[10px] font-bold text-[#777777] uppercase tracking-wider">Turnos Ativos</span>
              </div>
              <p className="text-xs font-bold text-[#1a1a1a] mt-1 truncate">
                {minhaEscola?.turnos?.join(' • ') || 'Manhã • Tarde • Noite'}
              </p>
              <p className="text-[11px] text-[#777777] mt-0.5 font-medium truncate">{minhaEscola?.contactos?.horario_atendimento || '07:30 - 20:30'}</p>
            </div>
          </div>
        </div>

        {/* Blocos de Informação Estruturada da Escola */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Oferta Formativa */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1054A3]" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Oferta Formativa & Cursos Ministrados
                </h4>
              </div>
              {(!isAdmin && !isReadOnly) && (
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(minhaEscola)}
                  className="text-[11px] font-bold text-[#1054A3] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit className="w-3 h-3" />
                  <span>Editar</span>
                </button>
              )}
            </div>
            <div className="space-y-2">
              {minhaEscola?.cursos && minhaEscola.cursos.length > 0 ? (
                minhaEscola.cursos.map((curso, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs font-semibold text-slate-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{curso}</span>
                  </div>
                ))
              ) : (
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs text-slate-600">
                  Ensino Técnico Médio Profissional (Telecomunicações, Redes e Informática)
                </div>
              )}
            </div>
          </div>

          {/* Instalações e Infraestruturas */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#1054A3]" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Instalações & Infraestruturas
                </h4>
              </div>
              {(!isAdmin && !isReadOnly) && (
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(minhaEscola)}
                  className="text-[11px] font-bold text-[#1054A3] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit className="w-3 h-3" />
                  <span>Editar</span>
                </button>
              )}
            </div>
            <div className="space-y-2">
              {minhaEscola?.infraestruturas && minhaEscola.infraestruturas.length > 0 ? (
                minhaEscola.infraestruturas.map((infra, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs font-semibold text-slate-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>{infra}</span>
                  </div>
                ))
              ) : (
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs text-slate-600">
                  Salas de aula climatizadas, Laboratórios técnicos, Biblioteca e Instalações sanitárias
                </div>
              )}
            </div>
          </div>

          {/* Contactos e Informações Institucionais */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#1054A3]" />
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Contactos & Secretaria Oficial
                </h4>
              </div>
              {isOperador && (
                <button
                  type="button"
                  onClick={() => handleOpenEditModal(minhaEscola)}
                  className="text-[11px] font-bold text-[#1054A3] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Edit className="w-3 h-3" />
                  <span>Editar</span>
                </button>
              )}
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Telefone da Secretaria:</span>
                <span className="font-bold text-slate-900">{minhaEscola?.contactos?.telefone || '+244 923 889 001'}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">E-mail Institucional:</span>
                <span className="font-bold text-blue-700">{minhaEscola?.contactos?.email || 'geral@itttic.edu.ao'}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Horário de Atendimento:</span>
                <span className="font-bold text-slate-900">{minhaEscola?.contactos?.horario_atendimento || '07:30 - 20:30 (Segunda a Sexta-feira)'}</span>
              </div>
            </div>
          </div>

          {/* Módulo de Supervisão para Gestor ou Painel de Operações da Secretaria para o Operador */}
          {isGestorInstituicao ? (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-blue-50 text-[#1054A3] rounded-lg">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Supervisão & Autorizações do Operador
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      O Diretor autoriza ou nega os registos e pedidos efetuados pela Secretaria / Operador.
                    </p>
                  </div>
                </div>
              </div>

              {/* Lista de Ações do Operador com Permitir / Negar */}
              <div className="space-y-3">
                {/* Item 1 */}
                <div className="p-3.5 bg-slate-50/90 border border-slate-200/80 rounded-xl space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          Pendente de Autorização
                        </span>
                        <span className="text-[11px] font-bold text-slate-900">
                          Submissão de 14 Novas Matrículas (Ano Letivo 2026/2027)
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Operador: <span className="font-semibold text-slate-800">Sara Bernardo (Secretaria)</span> • Submetido hoje às 09:30
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Lote de estudantes para a 10ª classe nos cursos de Telecomunicações e Informática.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-200/60">
                    <button
                      type="button"
                      onClick={() => onShowFeedback('Ação do Operador NEGADA pelo Diretor. Notificação enviada à secretaria.')}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Negar Ação</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onShowFeedback('Ação do Operador PERMITIDA e Homologada pelo Diretor com sucesso!')}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Permitir Ação</span>
                    </button>
                  </div>
                </div>

                {/* Item 2 */}
                <div className="p-3.5 bg-slate-50/90 border border-slate-200/80 rounded-xl space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          Pendente de Autorização
                        </span>
                        <span className="text-[11px] font-bold text-slate-900">
                          Proposta de Ajuste na Escala do 2º Turno (Tarde)
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Operador: <span className="font-semibold text-slate-800">Sara Bernardo (Secretaria)</span> • Submetido ontem às 16:15
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Remanejamento de 3 turmas para os Laboratórios 1 e 2 durante o período da tarde.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-200/60">
                    <button
                      type="button"
                      onClick={() => onShowFeedback('Proposta de ajuste NEGADA pelo Diretor.')}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Negar Ação</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onShowFeedback('Proposta de ajuste PERMITIDA pelo Diretor!')}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Permitir Ação</span>
                    </button>
                  </div>
                </div>

                {/* Item 3 (Permitido Anteriormente) */}
                <div className="p-3 bg-emerald-50/50 border border-emerald-200/70 rounded-xl space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        Permitido pelo Diretor
                      </span>
                      <span className="text-xs font-bold text-slate-900">
                        Relatório Trimestral de Frequência e Aproveitamento
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-700 font-semibold">Hoje às 11:20</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Operador: Sara Bernardo • Validado pelo Diretor Geral e arquivado na ficha institucional.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Painel Operacional da Secretaria
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Ações imediatas de atualização e submissão à Direção Geral
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-900">Atualização Cadastral & Ficha Técnica</span>
                    <p className="text-[11px] text-slate-500">Altere turmas, cursos, coordenadores e horários</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(minhaEscola)}
                    className="px-3 py-1.5 bg-[#1054A3] text-white rounded-lg font-bold text-xs hover:bg-[#0D4485] cursor-pointer"
                  >
                    Retificar Agora
                  </button>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-900">Comunicação Oficial & Notícias</span>
                    <p className="text-[11px] text-slate-500">Encaminhe pautas e comunicados da escola ao Administrador da Plataforma Digital</p>
                  </div>
                  {onNavigateToNoticias && (
                    <button
                      type="button"
                      onClick={onNavigateToNoticias}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg font-bold text-xs cursor-pointer"
                    >
                      Nova Notícia
                    </button>
                  )}
                </div>

                <div className="p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl flex items-center gap-2.5 text-xs text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Todos os dados operacionais estão sincronizados com a Direção Municipal da Educação.</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal de Retificação / Edição de Escola */}
        {showModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-blue-50 text-[#1054A3] rounded-xl">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">
                      Retificar Informações da Instituição
                    </h3>
                    <p className="text-xs text-slate-500">
                      Atualize estatísticas, cursos, infraestruturas e contactos oficiais da entidade.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveSchool} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Nome Oficial da Escola *</label>
                    <input
                      type="text"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:border-[#1054A3] outline-hidden font-medium"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Tipo de Gestão</label>
                    <select
                      value={tipoGestao}
                      onChange={(e) => setTipoGestao(e.target.value as any)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] focus:border-[#1054A3] outline-hidden"
                    >
                      <option value="publica">Pública</option>
                      <option value="comparticipada">Comparticipada</option>
                      <option value="privada">Privada</option>
                    </select>
                  </div>
                </div>

                {/* Estatísticas Numéricas */}
                <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Alunos Matriculados</label>
                    <input
                      type="number"
                      value={alunosQtd}
                      onChange={(e) => setAlunosQtd(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Docentes / Técnicos</label>
                    <input
                      type="number"
                      value={funcionariosQtd}
                      onChange={(e) => setFuncionariosQtd(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Salas de Aula / Labs</label>
                    <input
                      type="number"
                      value={salasQtd}
                      onChange={(e) => setSalasQtd(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                    />
                  </div>
                </div>

                {/* Cursos e Infraestruturas */}
                <div className="space-y-3">
                  <CursoSelectorField
                    cursosStr={cursos}
                    onChange={(val) => setCursos(val)}
                    nivelEnsino={nivelEnsino}
                    label="Cursos e Oferta Formativa (Ensino Médio / Técnico)"
                  />

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Infraestruturas e Instalações (separadas por vírgula)</label>
                    <textarea
                      value={infraestruturas}
                      onChange={(e) => setInfraestruturas(e.target.value)}
                      rows={2}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1054A3] outline-hidden"
                    />
                  </div>
                </div>

                {/* Contactos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Telefone da Secretaria</label>
                    <input
                      type="text"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">E-mail Institucional</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {/* Director da Instituição */}
                <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <h5 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#1054A3]" />
                    <span>Director da Instituição (Foto & Dados)</span>
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Nome do Director</label>
                      <input 
                        type="text" 
                        value={directorNome}
                        onChange={(e) => setDirectorNome(e.target.value)}
                        placeholder="Nome do Director"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Cargo Oficial</label>
                      <input 
                        type="text" 
                        value={directorCargo}
                        onChange={(e) => setDirectorCargo(e.target.value)}
                        placeholder="Director Geral"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200">
                    <FotoUploadField
                      label="Fotografia Oficial do Director da Escola"
                      sublabel="Upload a partir do seu dispositivo (WebP automático) ou link URL"
                      fotoUrl={directorFoto}
                      onChange={(url) => setDirectorFoto(url)}
                      preset="perfil"
                      variant="avatar"
                      placeholderPhoto={getDefaultDirectorPhoto(0)}
                    />
                  </div>
                </div>

                {/* Fotografias da Infraestrutura (3 Fotos + Foto do Director = 4 Fotos) */}
                <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-[#1054A3]" />
                      <span>Fotografias da Infraestrutura Escolar (3 Imagens)</span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                      Upload ou URL
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <FotoUploadField
                      label="Foto 1: Fachada Principal"
                      fotoUrl={foto1}
                      onChange={(url) => setFoto1(url)}
                      preset="instituicao"
                      variant="card"
                      previewShape="video"
                    />
                    <FotoUploadField
                      label="Foto 2: Salas de Aula"
                      fotoUrl={foto2}
                      onChange={(url) => setFoto2(url)}
                      preset="instituicao"
                      variant="card"
                      previewShape="video"
                    />
                    <FotoUploadField
                      label="Foto 3: Pátio / Infraestrutura"
                      fotoUrl={foto3}
                      onChange={(url) => setFoto3(url)}
                      preset="instituicao"
                      variant="card"
                      previewShape="video"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white rounded-xl font-bold flex items-center gap-2 shadow-xs cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Guardar Alterações</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Cabeçalho */}
      <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#1054A3]" />
              <h3 className="text-base font-extrabold text-[#1054A3] uppercase tracking-wide">
                {userRole === 'admin_geral' 
                  ? 'Supervisão Executiva da Rede Escolar' 
                  : userRole === 'gestor_direcao'
                  ? 'Supervisão da Rede Escolar (Direção da Educação)'
                  : 'Gestão da Rede Escolar e Institutos'}
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {userRole === 'admin_geral' 
                ? 'Visão consolidada de todas as instituições de ensino do município (Consulta estruturada e dados oficiais).'
                : userRole === 'gestor_direcao'
                ? 'Supervisão das instituições da Direção e cadastro de novas unidades. Os dados internos são geridos pelos Gestores e Operadores Institucionais.'
                : 'Consulte e retifique todas as informações estruturadas das escolas públicas, comparticipadas e privadas de Cacuaco.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {canRegisterSchool && (
              <>
                {isAdmin && (
                  <button
                    onClick={handleResetDefault}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                    title="Repor Lista Oficial Inicial"
                  >
                    Repor Dados Padrão
                  </button>
                )}
                <button
                  onClick={handleOpenCreateModal}
                  className="px-4 py-2 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                >
                  <Plus className="w-4 h-4 text-amber-400" />
                  <span>Registar Nova Escola</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Barra de Filtro e Pesquisa */}
        <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-slate-100">
          <div className="relative flex-1">
            <input 
              type="text"
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Pesquisar escola, director, bairro ou distrito..."
              className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-600 focus:outline-none"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Gestão:</span>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value as any)}
              className="text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium"
            >
              <option value="todos">Todas as Gestões ({escolas.length})</option>
              <option value="publica">Públicas</option>
              <option value="comparticipada">Comparticipadas</option>
              <option value="privada">Privadas</option>
            </select>
          </div>
        </div>
      </div>

      {/* MODAL DE EDIÇÃO/RETIFICAÇÃO TOTAL E ESTRUTURADA */}
      {showModal && (
        <form onSubmit={handleSaveSchool} className="bg-white border-2 border-[#1054A3] rounded-2xl p-6 shadow-2xl space-y-6 animate-in slide-in-from-top-2">
          
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#1054A3]" />
              <h4 className="text-sm font-extrabold text-[#1054A3] uppercase tracking-wide">
                {editingSchoolId ? 'Retificar Ficha da Escola' : 'Registar Nova Instituição Escolar'}
              </h4>
            </div>
            <button 
              type="button"
              onClick={() => setShowModal(false)}
              className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* SECÇÃO 1: INFORMAÇÃO GERAL */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h5 className="text-xs font-extrabold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-amber-500" />
              <span>1. Informação Geral da Instituição</span>
            </h5>

            <div>
              <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Nome Oficial da Escola *</label>
              <input 
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Escola Primária N.º 3004 dos Mulenvos"
                required
                className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none font-bold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Tipo de Gestão *</label>
                <select
                  value={tipoGestao}
                  onChange={(e) => setTipoGestao(e.target.value as any)}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                >
                  <option value="publica">Pública</option>
                  <option value="comparticipada">Comparticipada</option>
                  <option value="privada">Privada</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Nível de Ensino *</label>
                <select
                  value={nivelEnsino}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setNivelEnsino(val);
                    if (!isNivelComCursos(val)) {
                      setCursos('');
                    }
                  }}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
                >
                  <option value="primario">Ensino Primário (1ª à 6ª Classe)</option>
                  <option value="secundario">Ensino Secundário (I Ciclo - 7ª à 9ª)</option>
                  <option value="medio">Ensino Médio / Técnico (10ª à 13ª)</option>
                  <option value="superior">Ensino Superior / Politécnico (Graduação)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Estado da Escola</label>
                <select
                  value={statusEstado}
                  onChange={(e) => setStatusEstado(e.target.value as any)}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg font-bold text-emerald-800"
                >
                  <option value="Ativa">Ativa em Funcionamento</option>
                  <option value="Em Obras">Em Obras / Reabilitação</option>
                  <option value="Inativa">Inativa / Encerrada</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECÇÃO 2: DIRECÇÃO E RESPONSÁVEL */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h5 className="text-xs font-extrabold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-amber-500" />
              <span>2. Director, Dono / Promotor ou Coordenador da Escola</span>
            </h5>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Nome do Director / Coordenador *</label>
                <input 
                  type="text"
                  value={directorNome}
                  onChange={(e) => setDirectorNome(e.target.value)}
                  placeholder="Ex: Pedro António Quiala"
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Cargo Oficial *</label>
                <input 
                  type="text"
                  value={directorCargo}
                  onChange={(e) => setDirectorCargo(e.target.value)}
                  placeholder="Ex: Director Geral / Coordenador"
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Dono / Promotor (se Privada/Comparticipada)</label>
                <input 
                  type="text"
                  value={proprietarioNome}
                  onChange={(e) => setProprietarioNome(e.target.value)}
                  placeholder="Nome do proprietário ou entidade promotora"
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>

              <div className="sm:col-span-3 pt-2 border-t border-slate-200">
                <FotoUploadField
                  label="Foto Oficial do Director / Responsável"
                  sublabel="Upload local do ficheiro ou URL"
                  fotoUrl={directorFoto}
                  onChange={(url) => setDirectorFoto(url)}
                  preset="perfil"
                  variant="avatar"
                  placeholderPhoto={getDefaultDirectorPhoto(0)}
                />
              </div>
            </div>
          </div>

          {/* SECÇÃO 3: LOCALIZAÇÃO FÍSICA */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h5 className="text-xs font-extrabold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-amber-500" />
              <span>3. Endereço e Localização Urbana</span>
            </h5>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Distrito Urbano *</label>
                <select
                  value={distrito}
                  onChange={(e) => setDistrito(e.target.value)}
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg font-medium"
                >
                  <option value="Cacuaco Sede">Cacuaco Sede</option>
                  <option value="Kikolo">Kikolo</option>
                  <option value="Mulenvos">Mulenvos</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Bairro *</label>
                <input 
                  type="text"
                  value={bairro}
                  onChange={(e) => setBairro(e.target.value)}
                  placeholder="Ex: Bairro Kicolo Centro"
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Rua / Ponto de Referência</label>
                <input 
                  type="text"
                  value={rua}
                  onChange={(e) => setRua(e.target.value)}
                  placeholder="Ex: Estrada Principal do Kicolo, Km 12"
                  className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none font-medium"
                />
              </div>
            </div>
          </div>

          {/* SECÇÃO 4: CURSOS E INFRAESTRUTURAS */}
          <div className="space-y-4">
            <CursoSelectorField
              cursosStr={cursos}
              onChange={(val) => setCursos(val)}
              nivelEnsino={nivelEnsino}
              label="4. Cursos e Oferta Formativa (Ensino Médio / Técnico)"
              sublabel="Especifique os cursos oficiais e cursos técnicos ministrados nesta escola."
            />

            <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <label className="block text-xs font-extrabold text-[#1054A3] uppercase flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-amber-500" />
                <span>Infraestruturas e Instalações (Separados por vírgula)</span>
              </label>
              <textarea 
                rows={2}
                value={infraestruturas}
                onChange={(e) => setInfraestruturas(e.target.value)}
                placeholder="Ex: 12 Salas Climatizadas, Laboratório de Informática, Quadra Desportiva..."
                className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none font-medium text-slate-800"
              />
            </div>
          </div>

          {/* SECÇÃO 5: ESTATÍSTICAS E CONTACTOS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <h5 className="text-xs font-extrabold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-500" />
                <span>Estatísticas de Alunos e Salas</span>
              </h5>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[9px] font-bold text-slate-600 uppercase">Qtd. Alunos</label>
                  <input 
                    type="number"
                    value={alunosQtd}
                    onChange={(e) => setAlunosQtd(Number(e.target.value))}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-600 uppercase">Professores</label>
                  <input 
                    type="number"
                    value={funcionariosQtd}
                    onChange={(e) => setFuncionariosQtd(Number(e.target.value))}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-600 uppercase">Salas Aula</label>
                  <input 
                    type="number"
                    value={salasQtd}
                    onChange={(e) => setSalasQtd(Number(e.target.value))}
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <h5 className="text-xs font-extrabold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-amber-500" />
                <span>Contactos e Atendimento</span>
              </h5>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-bold text-slate-600 uppercase">Telefone</label>
                  <input 
                    type="text"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="+244 923 000 000"
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-600 uppercase">E-mail Institucional</label>
                  <input 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="escola@edu.cacuaco.gov.ao"
                    className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-medium"
                  />
                </div>
              </div>
            </div>

          </div>

          {/* SECÇÃO 6: FOTOGRAFIAS DA INSTITUIÇÃO (1 CAPA PRINCIPAL + 2 INFRAESTRUTURAS) */}
          <div className="space-y-4 bg-slate-50/90 p-4 rounded-2xl border border-slate-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h5 className="text-xs font-extrabold text-[#1054A3] uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-amber-500" />
                  <span>6. Fotografias da Instituição (1 Capa Principal + 2 Infraestruturas)</span>
                </h5>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Carregue ficheiros de imagem diretamente do seu dispositivo ou insira o link da foto. Se não carregar imagens, o sistema utiliza automaticamente as imagens padrão.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase flex items-center gap-1 ${
                  foto1 && foto2 && foto3 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                    : foto1 || foto2 || foto3
                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                    : 'bg-slate-200 text-slate-700 border border-slate-300'
                }`}>
                  {foto1 && foto2 && foto3 ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                  <span>{foto1 && foto2 && foto3 ? '3 Fotos Carregadas' : foto1 || foto2 || foto3 ? 'Parcialmente Carregado' : 'Fotos Padrão (Opcional)'}</span>
                </span>

                <button
                  type="button"
                  onClick={handleRestoreDefaultPhotos}
                  className="text-[10px] font-bold text-[#1054A3] hover:underline bg-white px-2.5 py-1 rounded border border-slate-200 cursor-pointer"
                  title="Restaurar fotografias padrão da rede escolar"
                >
                  Restaurar Padrão
                </button>
              </div>
            </div>

            {/* Grid dos 3 Slots de Fotografia */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              
              {/* SLOT 1: CAPA PRINCIPAL / FACHADA */}
              <div className={`p-3 rounded-xl border transition-all ${
                foto1 ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-1">
                    <span className="w-4 h-4 rounded-full bg-[#1054A3] text-white flex items-center justify-center text-[9px] font-bold">1</span>
                    <span>Foto 1: Capa Principal</span>
                  </span>
                  {foto1 ? (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> OK
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-600">
                      Opcional
                    </span>
                  )}
                </div>

                <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center mb-2">
                  {foto1 ? (
                    <>
                      <img 
                        src={foto1} 
                        alt="Capa Principal" 
                        className="w-full h-full object-cover object-center"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                      <button
                        type="button"
                        onClick={() => handleClearFotoSlot(1)}
                        className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded shadow-xs cursor-pointer transition-colors"
                        title="Remover"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center p-2">
                      <ImageIcon className="w-6 h-6 text-slate-300 mx-auto mb-0.5" />
                      <p className="text-[10px] text-slate-500 font-medium">Sem foto de capa</p>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="w-full py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-[#1054A3] border border-blue-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{foto1 ? 'Substituir Ficheiro' : 'Carregar Ficheiro'}</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={(e) => handleFotoSlotUpload(1, e)} 
                    />
                  </label>

                  <div className="flex gap-1">
                    <input 
                      type="text" 
                      placeholder="Ou URL da foto 1..." 
                      value={foto1Input}
                      onChange={(e) => setFoto1Input(e.target.value)}
                      className="flex-1 text-[10px] p-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyFotoUrl(1)}
                      disabled={!foto1Input.trim()}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              </div>

              {/* SLOT 2: INFRAESTRUTURA A (PÁTIO / SALAS) */}
              <div className={`p-3 rounded-xl border transition-all ${
                foto2 ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-1">
                    <span className="w-4 h-4 rounded-full bg-[#1054A3] text-white flex items-center justify-center text-[9px] font-bold">2</span>
                    <span>Foto 2: Infraestrutura A</span>
                  </span>
                  {foto2 ? (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> OK
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-600">
                      Opcional
                    </span>
                  )}
                </div>

                <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center mb-2">
                  {foto2 ? (
                    <>
                      <img 
                        src={foto2} 
                        alt="Infraestrutura A" 
                        className="w-full h-full object-cover object-center"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                      <button
                        type="button"
                        onClick={() => handleClearFotoSlot(2)}
                        className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded shadow-xs cursor-pointer transition-colors"
                        title="Remover"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center p-2">
                      <ImageIcon className="w-6 h-6 text-slate-300 mx-auto mb-0.5" />
                      <p className="text-[10px] text-slate-500 font-medium">Sem foto de infra 1</p>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="w-full py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-[#1054A3] border border-blue-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{foto2 ? 'Substituir Ficheiro' : 'Carregar Ficheiro'}</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={(e) => handleFotoSlotUpload(2, e)} 
                    />
                  </label>

                  <div className="flex gap-1">
                    <input 
                      type="text" 
                      placeholder="Ou URL da foto 2..." 
                      value={foto2Input}
                      onChange={(e) => setFoto2Input(e.target.value)}
                      className="flex-1 text-[10px] p-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyFotoUrl(2)}
                      disabled={!foto2Input.trim()}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              </div>

              {/* SLOT 3: INFRAESTRUTURA B (LABORATÓRIOS / QUADRA / INTERIOR) */}
              <div className={`p-3 rounded-xl border transition-all ${
                foto3 ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-1">
                    <span className="w-4 h-4 rounded-full bg-[#1054A3] text-white flex items-center justify-center text-[9px] font-bold">3</span>
                    <span>Foto 3: Infraestrutura B</span>
                  </span>
                  {foto3 ? (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 flex items-center gap-0.5">
                      <Check className="w-3 h-3" /> OK
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-600">
                      Opcional
                    </span>
                  )}
                </div>

                <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center mb-2">
                  {foto3 ? (
                    <>
                      <img 
                        src={foto3} 
                        alt="Infraestrutura B" 
                        className="w-full h-full object-cover object-center"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                      <button
                        type="button"
                        onClick={() => handleClearFotoSlot(3)}
                        className="absolute top-1.5 right-1.5 p-1 bg-rose-600 hover:bg-rose-700 text-white rounded shadow-xs cursor-pointer transition-colors"
                        title="Remover"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center p-2">
                      <ImageIcon className="w-6 h-6 text-slate-300 mx-auto mb-0.5" />
                      <p className="text-[10px] text-slate-500 font-medium">Sem foto de infra 2</p>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="w-full py-1.5 px-2 bg-blue-50 hover:bg-blue-100 text-[#1054A3] border border-blue-200 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{foto3 ? 'Substituir Ficheiro' : 'Carregar Ficheiro'}</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={(e) => handleFotoSlotUpload(3, e)} 
                    />
                  </label>

                  <div className="flex gap-1">
                    <input 
                      type="text" 
                      placeholder="Ou URL da foto 3..." 
                      value={foto3Input}
                      onChange={(e) => setFoto3Input(e.target.value)}
                      className="flex-1 text-[10px] p-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyFotoUrl(3)}
                      disabled={!foto3Input.trim()}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#1054A3] hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider rounded-xl cursor-pointer shadow-md flex items-center gap-2"
            >
              <Save className="w-4 h-4 text-amber-400" />
              <span>Guardar Ficha e Atualizar Portal</span>
            </button>
          </div>

        </form>
      )}

      {/* TABELA DE EXIBIÇÃO DAS ESCOLAS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" id="admin-escolas-grid">
        {escolasPaginadas.length === 0 ? (
          <div className="col-span-full py-12 px-4 bg-white border border-slate-200 rounded-2xl text-center space-y-2">
            <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700 text-sm">Nenhuma escola cadastrada</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Não foram encontradas escolas no sistema. Utilize o botão "+ Registar Nova Escola" para adicionar uma nova instituição de ensino.
            </p>
          </div>
        ) : (
          escolasFiltradas.map((esc) => {
          const dir = esc.coordenadores?.[0];
          return (
            <div key={esc.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 hover:border-blue-300 transition-all flex flex-col justify-between">
              
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded ${
                    esc.tipo_gestao === 'publica' 
                      ? 'bg-blue-50 text-[#1054A3] border border-blue-200' 
                      : esc.tipo_gestao === 'comparticipada'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}>
                    {esc.tipo_gestao.toUpperCase()} • {esc.nivel_ensino.toUpperCase()}
                  </span>

                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {(esc as any).status || 'Ativa'}
                  </span>
                </div>

                <div>
                  <h4 className="font-extrabold text-sm text-slate-900 leading-snug">{esc.nome}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{esc.localizacao.distrito} — {esc.localizacao.bairro}</span>
                  </p>
                </div>

                {/* Director da Instituição */}
                <div className="flex items-center gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                  <img 
                    src={esc.director?.fotoUrl || esc.director?.foto || esc.fotoUrl || dir?.foto || getDefaultDirectorPhoto(0)} 
                    alt="Director" 
                    className="w-9 h-9 rounded-full object-cover border border-slate-300 shrink-0 shadow-2xs"
                    onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                  />
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] uppercase font-bold text-slate-500 block leading-tight">Director / Responsável:</span>
                    <p className="font-bold text-slate-900 text-xs truncate leading-tight">
                      {esc.director?.nome || esc.responsavelNome || dir?.nome || 'Director Nomeado'}
                    </p>
                    <p className="text-[10px] text-[#1054A3] font-semibold truncate leading-tight">
                      {esc.director?.cargo || esc.responsavelCargo || dir?.cargo || 'Director Geral'}
                    </p>
                    {esc.proprietarioNome && esc.proprietarioNome !== (esc.director?.nome || esc.responsavelNome) && (
                      <p className="text-[10px] text-slate-600 truncate leading-tight mt-0.5">
                        Dono / Promotor: {esc.proprietarioNome}
                      </p>
                    )}
                  </div>
                </div>

                {/* Mini-Galeria de Infraestrutura (Mínimo 2 Fotos) */}
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  {(esc.imagens && esc.imagens.length >= 2 ? esc.imagens.slice(0, 2) : getDefaultCategoryPhotos('escola')).map((img, iIdx) => (
                    <div key={iIdx} className="h-16 rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                      <img src={img} alt={`Infraestrutura ${iIdx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>

                <div className="bg-slate-50 p-2.5 rounded-lg text-xs space-y-1 text-slate-700 font-medium">
                  <p className="flex items-center justify-between">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Total Alunos:</span>
                    <span className="font-bold text-[#1054A3]">{esc.estatisticas.alunos_qtd} inscritos</span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span className="text-slate-500 text-[10px] uppercase font-bold">Instalações:</span>
                    <span className="font-bold text-slate-800">{esc.estatisticas.salas_qtd} salas de aula</span>
                  </p>
                </div>

                {esc.cursos && esc.cursos.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-slate-500 uppercase">Oferta Formativa:</p>
                    <div className="flex flex-wrap gap-1">
                      {esc.cursos.slice(0, 3).map((c, i) => (
                        <span key={i} className="text-[9px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-medium">
                          {c}
                        </span>
                      ))}
                      {esc.cursos.length > 3 && (
                        <span className="text-[9px] text-slate-400 font-bold">+{esc.cursos.length - 3} mais</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => setViewingSchool(esc)}
                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Detalhes</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleOpenEditModal(esc)}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                    title="Editar"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>

                  <button
                    onClick={() => handleDesativarSchool(esc.id, esc.nome, esc.status || 'Ativa')}
                    className={`px-2.5 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                      esc.status === 'Inativa' 
                        ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800' 
                        : 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                    }`}
                    title={esc.status === 'Inativa' ? 'Reativar no Explorer Público' : 'Desativar (Ocultar do Público)'}
                  >
                    <span>{esc.status === 'Inativa' ? 'Ativar' : 'Desativar'}</span>
                  </button>

                  <button
                    onClick={() => setSchoolToDelete({ id: esc.id, nome: esc.nome })}
                    className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                    title="Eliminar"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          );
        }))}
      </div>

      {escolasFiltradas.length > 0 && (
        <div className="pt-2">
          <PaginationControls
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            startIndex={startIndex}
            endIndex={endIndex}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[6, 9, 18, 36]}
            scrollToId="admin-escolas-grid"
            itemName="escolas"
          />
        </div>
      )}

      {/* MODAL DE VISUALIZAÇÃO ESTRUTURADA DE DADOS (ADMIN GERAL E FISCALIZAÇÃO) */}
      {viewingSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-2xl w-full space-y-6 animate-in zoom-in-95 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#1054A3]" />
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{viewingSchool.nome}</h4>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                    {viewingSchool.tipo_gestao} • {viewingSchool.nivel_ensino}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setViewingSchool(null)}
                className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Alunos Inscritos</span>
                  <span className="text-lg font-bold text-[#1054A3]">{viewingSchool.estatisticas.alunos_qtd}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Corpo Docente / Técnico</span>
                  <span className="text-lg font-bold text-slate-900">{viewingSchool.estatisticas.funcionarios_qtd}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Salas de Aula</span>
                  <span className="text-lg font-bold text-slate-900">{viewingSchool.estatisticas.salas_qtd}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                <h5 className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                  <MapPin className="w-4 h-4 text-slate-500" />
                  <span>Localização e Distrito</span>
                </h5>
                <p className="text-slate-700 font-medium">
                  {viewingSchool.localizacao.distrito} — {viewingSchool.localizacao.bairro}
                  {viewingSchool.localizacao.rua && `, ${viewingSchool.localizacao.rua}`}
                </p>
              </div>

              {/* Fotografias da Infraestrutura (Mínimo 2 Fotos) */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Fotografias da Infraestrutura</span>
                <div className="grid grid-cols-2 gap-2">
                  {(viewingSchool.imagens && viewingSchool.imagens.length >= 2 ? viewingSchool.imagens.slice(0, 2) : getDefaultCategoryPhotos('escola')).map((img, idx) => (
                    <div key={idx} className="h-28 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                      <img src={img} alt={`Infraestrutura ${idx + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Director da Escola */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 flex items-center gap-3">
                <img 
                  src={viewingSchool.director?.fotoUrl || viewingSchool.director?.foto || viewingSchool.fotoUrl || viewingSchool.coordenadores?.[0]?.foto || getDefaultDirectorPhoto(0)} 
                  alt="Director" 
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#1054A3] shrink-0 shadow-xs"
                  onError={(e) => { (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0); }}
                />
                <div className="min-w-0 flex-1">
                  <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#1054A3] text-white inline-block mb-0.5">
                    Director / Dono / Coordenador
                  </span>
                  <p className="font-bold text-slate-900 text-sm truncate">
                    {viewingSchool.director?.nome || viewingSchool.responsavelNome || viewingSchool.coordenadores?.[0]?.nome || 'Director Nomeado'}
                  </p>
                  <p className="text-[11px] text-[#1054A3] font-semibold truncate">
                    {viewingSchool.director?.cargo || viewingSchool.responsavelCargo || viewingSchool.coordenadores?.[0]?.cargo || 'Director Geral'}
                  </p>
                  {viewingSchool.proprietarioNome && (
                    <p className="text-[11px] text-slate-600 truncate mt-0.5">
                      <span className="font-semibold">Dono / Promotor:</span> {viewingSchool.proprietarioNome}
                    </p>
                  )}
                </div>
              </div>

              {viewingSchool.contactos && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-2">
                  <h5 className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <Phone className="w-4 h-4 text-slate-500" />
                    <span>Contactos e Horário de Atendimento</span>
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <p><span className="font-semibold text-slate-500">Telefone:</span> {viewingSchool.contactos.telefone || 'N/D'}</p>
                    <p><span className="font-semibold text-slate-500">Email:</span> {viewingSchool.contactos.email || 'N/D'}</p>
                    <p className="sm:col-span-2"><span className="font-semibold text-slate-500">Horário:</span> {viewingSchool.contactos.horario_atendimento || 'N/D'}</p>
                  </div>
                </div>
              )}

              <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl flex items-center gap-2 text-[11px] text-[#1054A3]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Dados oficiais validados pela Direção Municipal da Educação e integrados na base de dados municipal.</span>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setViewingSchool(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer text-xs"
              >
                Fechar Visualização
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE ELIMINAÇÃO DE ESCOLA */}
      {schoolToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-md w-full space-y-4 animate-in zoom-in-95">
            <h4 className="text-sm font-bold text-slate-900">Confirmar Eliminação</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tem a certeza que deseja eliminar a escola <strong>{schoolToDelete.nome}</strong> do catálogo municipal?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSchoolToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = schoolToDelete;
                  setSchoolToDelete(null);
                  const nextList = escolas.filter(e => e.id !== target.id);
                  setEscolas(nextList);
                  saveSchoolsList(nextList);
                  apiData.deleteSchool(target.id)
                    .then(() => onShowFeedback(`Escola "${target.nome}" eliminada com sucesso.`))
                    .catch(e => console.warn('Erro ao eliminar:', e));
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Eliminar Escola
              </button>
            </div>
          </div>
        </div>
      )}

      <ProtocoloConfirmacaoModal
        protocolo={protocoloGerado}
        titulo="Escola Registada com Sucesso!"
        subtitulo="A instituição escolar foi registada com número de protocolo oficial para controlo e consulta."
        onClose={() => setProtocoloGerado(null)}
      />

    </div>
  );
};
