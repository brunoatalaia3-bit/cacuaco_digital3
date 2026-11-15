import React, { useState, useEffect } from 'react';
import { 
  Building2, Edit3, CheckCircle2, Search, Phone, Mail, User, 
  ShieldAlert, Plus, Check, MapPin, Layers, FileText, AlertCircle,
  GraduationCap, HeartPulse, Stethoscope, Hospital, Filter, X,
  Truck, Users, Zap, HardHat, FileCheck, Wheat, Shield,
  BarChart3, Archive, FolderKanban, Activity, Settings, Clock,
  ArrowRightLeft, Download, ShieldCheck, Eye, Share2, AlertTriangle,
  Send, RefreshCw, ChevronRight, FileSpreadsheet, FileDown, UserCheck,
  CheckSquare, MessageSquare, Briefcase, ExternalLink, Droplet, TrendingUp,
  Sliders, Calendar, HelpCircle, Lock, ClipboardList
} from 'lucide-react';
import { 
  DIRECOES_MUNICIPAIS_DATA,
  ESCOLAS_DETALHADAS_DATA,
  UNIDADES_SAUDE_DETALHADAS_DATA,
  DirecaoCompletaData, 
  EscolaDetalhada, 
  UnidadeSaudeDetalhada, 
  UnidadeGenerica,
  VisibilidadeTipo,
  getStoredDirecoesData,
  saveStoredDirecoesData,
  getStoredEscolasDetalhadas,
  saveStoredEscolasDetalhadas,
  getStoredSaudeDetalhadas,
  saveStoredSaudeDetalhadas
} from '../../data/direcoesData';
import { AdminEscolaDetalheModal } from './AdminEscolaDetalheModal';
import { AdminSaudeDetalheModal } from './AdminSaudeDetalheModal';
import { CondicionalCamposForm } from '../common/CondicionalCamposForm';
import { FotoSlotMatrix4 } from '../common/FotoSlotMatrix4';
import { FichaInstitucionalResponsiva } from '../common/FichaInstitucionalResponsiva';
import { ProtocoloConfirmacaoModal } from '../common/ProtocoloConfirmacaoModal';
import { 
  DIRECAO_CONFIGS,
  addDirecaoEntidade,
  getDefaultDirectorPhoto,
  getDefaultDirecaoPhotos
} from '../../data/direcoesEntidadesData';
import {
  getIdentidadeDirecao,
  getSchemaCondicionalCategoria,
  normalizarProtocoloParaFicha,
  DadosFichaNormalizados
} from '../../data/direcoesFormulariosSchema';
import { getStoredComunicadosInstitucionais, getStoredProtocols, addProtocolo, CitizenProtocol } from '../../data/municipalStore';
import { sortByArrivalOrder } from '../../utils/protocolDeduplication';
import { matchesProtocolToDirecao, isMatchingDirecaoId } from '../../utils/rbac';
import { 
  descarregarSomenteFichaOficial,
  descarregarAnexosEnviados,
  converterProtocoloParaPdfOptions,
  converterComunicadoParaPdfOptions,
  obterAnexosEnviadosProtocolo,
  obterAnexosEnviadosComunicado
} from '../../utils/pdfDocumentGenerator';

interface AdminDirecoesProps {
  onShowFeedback: (msg: string) => void;
  isReadOnly?: boolean;
  userRole?: string;
  userEmail?: string;
  userDirecaoScope?: string;
}

export const AdminDirecoes: React.FC<AdminDirecoesProps> = ({ 
  onShowFeedback, 
  isReadOnly = false, 
  userRole = 'admin_geral',
  userEmail = '',
  userDirecaoScope
}) => {
  // Master Direções List loaded from centralized structured data
  const [direcoes, setDirecoes] = useState<DirecaoCompletaData[]>([]);
  const [escolas, setEscolas] = useState<EscolaDetalhada[]>([]);
  const [unidadesSaude, setUnidadesSaude] = useState<UnidadeSaudeDetalhada[]>([]);
  
  // Selected Directorate state (null means overview dashboard list)
  const [selectedDirecaoId, setSelectedDirecaoId] = useState<string | null>(userDirecaoScope || null);
  
  // Sub-tabs within selected Directorate
  const [activeSubTab, setActiveSubTab] = useState<'resumo' | 'instituicoes' | 'indicadores' | 'atividades' | 'documentos' | 'ocorrencias'>('resumo');
  
  // Filter and search
  const [searchTerm, setSearchTerm] = useState('');

  // Selected School, Health Unit or Generic Unit for Deep Dive Modal
  const [selectedEscola, setSelectedEscola] = useState<EscolaDetalhada | null>(null);
  const [selectedSaude, setSelectedSaude] = useState<UnidadeSaudeDetalhada | null>(null);
  const [selectedGenerica, setSelectedGenerica] = useState<UnidadeGenerica | null>(null);

  // Modal for registering new institution under a directorate
  const [isNewInstModalOpen, setIsNewInstModalOpen] = useState(false);
  const [newInstNome, setNewInstNome] = useState('');
  const [newInstTipo, setNewInstTipo] = useState('');
  const [newInstDistrito, setNewInstDistrito] = useState('Vila Sede');
  const [newInstBairro, setNewInstBairro] = useState('');
  const [newInstResponsavel, setNewInstResponsavel] = useState('');
  const [newInstTelefone, setNewInstTelefone] = useState('');
  const [newInstVisibilidade, setNewInstVisibilidade] = useState<VisibilidadeTipo>('publico');
  const [newInstDirectorFoto, setNewInstDirectorFoto] = useState('');
  const [newInstEdificioFoto, setNewInstEdificioFoto] = useState('');
  const [newInstEdificioFoto2, setNewInstEdificioFoto2] = useState('');
  const [newInstEdificioFoto3, setNewInstEdificioFoto3] = useState('');
  const [newInstCamposValores, setNewInstCamposValores] = useState<Record<string, any>>({});
  const [newInstServicos, setNewInstServicos] = useState<string[]>([]);
  const [newInstInfra, setNewInstInfra] = useState<string[]>([]);
  const [newInstIndicadorValor, setNewInstIndicadorValor] = useState('');
  const [newInstIndicadorRotulo, setNewInstIndicadorRotulo] = useState('');
  const [newInstErro, setNewInstErro] = useState('');
  const [protocoloGerado, setProtocoloGerado] = useState<CitizenProtocol | null>(null);
  const [selectedFichaProtocolo, setSelectedFichaProtocolo] = useState<CitizenProtocol | null>(null);

  // Modal for registering new project
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [newProjectNome, setNewProjectNome] = useState('');
  const [newProjectDescricao, setNewProjectDescricao] = useState('');
  const [newProjectOrcamento, setNewProjectOrcamento] = useState('');
  const [newProjectResponsavel, setNewProjectResponsavel] = useState('');

  // Modal for registering new occurrence
  const [isNewOcorrenciaModalOpen, setIsNewOcorrenciaModalOpen] = useState(false);
  const [newOcorrenciaTitulo, setNewOcorrenciaTitulo] = useState('');
  const [newOcorrenciaDescricao, setNewOcorrenciaDescricao] = useState('');
  const [newOcorrenciaLocal, setNewOcorrenciaLocal] = useState('');
  const [newOcorrenciaPrioridade, setNewOcorrenciaPrioridade] = useState<'Baixa' | 'Média' | 'Alta' | 'Urgente'>('Média');

  // Modal para Editar Dados da Direção (Exclusivo do Gestor Titular desta Direção)
  const [isEditDirModalOpen, setIsEditDirModalOpen] = useState(false);
  const [editDirDirector, setEditDirDirector] = useState('');
  const [editDirCargo, setEditDirCargo] = useState('');
  const [editDirTelefone, setEditDirTelefone] = useState('');
  const [editDirEmail, setEditDirEmail] = useState('');
  const [editDirLocalizacao, setEditDirLocalizacao] = useState('');
  const [editDirDescPublica, setEditDirDescPublica] = useState('');
  const [editDirDescInterna, setEditDirDescInterna] = useState('');

  useEffect(() => {
    setDirecoes(getStoredDirecoesData());
    setEscolas(getStoredEscolasDetalhadas());
    setUnidadesSaude(getStoredSaudeDetalhadas());
  }, []);

  // Role permissions checks: Administrador Geral e Adjunto têm visão global e somente leitura de Direcções e Instituições
  const isAdmin = userRole === 'admin_geral' || userRole === 'admin' || userRole === 'admin_auxiliar';
  const isEffectiveReadOnly = isReadOnly || userRole === 'admin_geral' || userRole === 'admin_auxiliar' || userRole === 'visualizador';

  // Sincronizar e bloquear no escopo da Direção do Gestor
  useEffect(() => {
    if (userDirecaoScope && direcoes.length > 0) {
      const matched = direcoes.find(d => isMatchingDirecaoId(d.id, userDirecaoScope));
      if (matched) {
        setSelectedDirecaoId(matched.id);
      }
    }
  }, [userDirecaoScope, direcoes]);

  // Obter Direção ativa
  const activeDirecao = direcoes.find(d => {
    if (selectedDirecaoId) return d.id === selectedDirecaoId;
    if (userDirecaoScope) {
      return isMatchingDirecaoId(d.id, userDirecaoScope);
    }
    return true;
  }) || direcoes[0];

  // Regra Estrita: SOMENTE o Gestor de Direção atribuído a ESTA direção pode editar os seus dados
  const isGestorDestaDirecao = !isEffectiveReadOnly && (userRole === 'gestor_direcao' || userRole === 'gestor_institucional') && Boolean(
    userDirecaoScope && activeDirecao && isMatchingDirecaoId(activeDirecao.id, userDirecaoScope)
  );

  const isGestorDirecao = isGestorDestaDirecao;
  const isOperator = !isEffectiveReadOnly && (userRole === 'operador' || userRole === 'operador_institucional');

  // Helper for directorate icon
  const getDirecaoIcon = (iconeName: string) => {
    switch (iconeName) {
      case 'GraduationCap': return GraduationCap;
      case 'HeartPulse': return HeartPulse;
      case 'Briefcase': return Briefcase;
      case 'Truck': return Truck;
      case 'Users': return Users;
      case 'Zap': return Zap;
      case 'HardHat': return HardHat;
      case 'FileCheck': return FileCheck;
      case 'Wheat': return Wheat;
      case 'Shield': return Shield;
      default: return Building2;
    }
  };

  // Filtered Direções list
  const filteredDirecoes = direcoes.filter(d => {
    if (userDirecaoScope) {
      if (!isMatchingDirecaoId(d.id, userDirecaoScope)) return false;
    }
    const matchesSearch = d.nome.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          d.sigla.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          d.director.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  // Handle Save Escola update
  const handleSaveEscola = (updatedEscola: EscolaDetalhada) => {
    const newEscolas = escolas.map(esc => esc.id === updatedEscola.id ? updatedEscola : esc);
    setEscolas(newEscolas);
    saveStoredEscolasDetalhadas(newEscolas);
  };

  // Handle Save Saúde update
  const handleSaveSaude = (updatedSaude: UnidadeSaudeDetalhada) => {
    const newSaude = unidadesSaude.map(u => u.id === updatedSaude.id ? updatedSaude : u);
    setUnidadesSaude(newSaude);
    saveStoredSaudeDetalhadas(newSaude);
  };

  // Mapear IDs de direcoesData (dme/dms/dmpdei...) para chaves de direcoesFormulariosSchema
  const mapAdminDirToSchemaId = (dirId?: string): string | null => {
    switch (dirId) {
      case 'dmpdei': return 'promocao';
      case 'dmttm': return 'transportes';
      case 'dmasctjd': return 'social';
      case 'dmea': return 'energia';
      case 'dmitahseu': return 'infraestruturas';
      case 'dmapp': return 'agricultura';
      case 'dmf': return 'fiscalizacao';
      default: return null;
    }
  };

  const getCategoriasParaDirecaoAtiva = (dirId?: string) => {
    if (!dirId || dirId === 'dme' || dirId === 'dms') return [];
    if (dirId === 'dmasctjd') {
      return [
        ...(DIRECAO_CONFIGS.social?.categorias || [])
          .filter(c => c.id !== 'todos')
          .map(c => ({ ...c, schemaDirId: 'social' })),
        ...(DIRECAO_CONFIGS.cultura?.categorias || [])
          .filter(c => c.id !== 'todos')
          .map(c => ({ ...c, schemaDirId: 'cultura' }))
      ];
    }
    const mapped = mapAdminDirToSchemaId(dirId);
    if (!mapped || !DIRECAO_CONFIGS[mapped]) return [];
    return DIRECAO_CONFIGS[mapped].categorias
      .filter(c => c.id !== 'todos')
      .map(c => ({ ...c, schemaDirId: mapped }));
  };

  const categoriasModalAtivas = getCategoriasParaDirecaoAtiva(activeDirecao?.id);
  const categoriaModalSelecionada = categoriasModalAtivas.find(c => c.id === newInstTipo) || categoriasModalAtivas[0];
  const schemaDirModalAtivo = categoriaModalSelecionada?.schemaDirId || mapAdminDirToSchemaId(activeDirecao?.id) || 'promocao';
  const schemaCondicionalAtivo =
    activeDirecao && activeDirecao.id !== 'dme' && activeDirecao.id !== 'dms'
      ? getSchemaCondicionalCategoria(schemaDirModalAtivo, categoriaModalSelecionada?.id || newInstTipo)
      : null;

  const abrirModalNovaInstituicao = () => {
    const cats = getCategoriasParaDirecaoAtiva(activeDirecao?.id);
    const firstCat = cats[0];
    setNewInstNome('');
    setNewInstTipo(firstCat ? firstCat.id : '');
    setNewInstBairro('');
    setNewInstResponsavel('');
    setNewInstTelefone('');
    setNewInstDirectorFoto('');
    setNewInstEdificioFoto('');
    setNewInstEdificioFoto2('');
    setNewInstEdificioFoto3('');
    setNewInstCamposValores({});
    setNewInstServicos([]);
    setNewInstInfra([]);
    setNewInstIndicadorValor('');
    const firstSchema = firstCat ? getSchemaCondicionalCategoria(firstCat.schemaDirId, firstCat.id) : null;
    setNewInstIndicadorRotulo(firstSchema?.rotuloIndicadorPadrao || '');
    setNewInstErro('');
    setIsNewInstModalOpen(true);
  };

  const handleTipoCategoriaModalChange = (novoTipoId: string) => {
    setNewInstTipo(novoTipoId);
    setNewInstCamposValores({});
    setNewInstServicos([]);
    setNewInstInfra([]);
    setNewInstIndicadorValor('');
    const catMatch = categoriasModalAtivas.find(c => c.id === novoTipoId);
    const sch = catMatch ? getSchemaCondicionalCategoria(catMatch.schemaDirId, catMatch.id) : null;
    setNewInstIndicadorRotulo(sch?.rotuloIndicadorPadrao || '');
    setNewInstErro('');
  };

  const handleCampoCondicionalModalChange = (chave: string, valor: any) => {
    setNewInstCamposValores(prev => ({ ...prev, [chave]: valor }));
    if (schemaCondicionalAtivo) {
      const def = schemaCondicionalAtivo.camposEspecificos.find(c => c.chave === chave);
      if (def?.alimentaIndicadorPrincipal) {
        setNewInstIndicadorValor(String(valor ?? ''));
        if (def.rotuloIndicadorDerivado) {
          setNewInstIndicadorRotulo(def.rotuloIndicadorDerivado);
        }
      }
    }
    if (newInstErro) setNewInstErro('');
  };

  // Handle Register New Institution
  const handleCadastrarInstituicao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInstNome.trim() || !activeDirecao) {
      setNewInstErro('Preencha o Nome Oficial da Unidade antes de continuar.');
      return;
    }

    const dirFotoLimpa = newInstDirectorFoto.trim();
    const f1 = newInstEdificioFoto.trim();
    const f2 = newInstEdificioFoto2.trim();
    const f3 = newInstEdificioFoto3.trim();

    if (!dirFotoLimpa || !f1 || !f2 || !f3) {
      setNewInstErro('As 4 fotografias são obrigatórias (Foto do Director/Coordenador + Foto 1 Capa + Foto 2 Infraestrutura + Foto 3 Espaço Complementar).');
      return;
    }

    const fotosInstituicao = [f1, f2, f3];

    let camposEspecificosLista: Array<{ chave: string; label: string; valor: string }> = [];
    let catLabelFinal = newInstTipo || activeDirecao.nome;
    let indPrincipalValor = newInstIndicadorValor.trim() || 'Registado';
    let indPrincipalRotulo = newInstIndicadorRotulo.trim() || 'Capacidade / Indicador';

    if (activeDirecao.id !== 'dme' && activeDirecao.id !== 'dms' && schemaCondicionalAtivo) {
      for (const campo of schemaCondicionalAtivo.camposEspecificos) {
        if (!campo.obrigatorio) continue;
        const val = newInstCamposValores[campo.chave];
        const vazio = Array.isArray(val) ? val.length === 0 : !String(val ?? '').trim();
        if (vazio) {
          setNewInstErro(`O campo específico "${campo.label}" é obrigatório para ${schemaCondicionalAtivo.label}.`);
          return;
        }
      }

      if (newInstServicos.length === 0) {
        setNewInstErro('Selecione ou adicione pelo menos 1 serviço oferecido para preencher a Ficha Institucional.');
        return;
      }

      if (newInstInfra.length === 0) {
        setNewInstErro('Selecione ou adicione pelo menos 1 infraestrutura disponível para preencher a Ficha Institucional.');
        return;
      }

      camposEspecificosLista = schemaCondicionalAtivo.camposEspecificos
        .map((campo) => {
          const raw = newInstCamposValores[campo.chave];
          const valStr = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '').trim();
          if (!valStr) return null;
          const comUnidade =
            campo.unidade && !valStr.toLowerCase().includes(campo.unidade.toLowerCase())
              ? `${valStr} ${campo.unidade}`
              : valStr;
          return { chave: campo.chave, label: campo.label, valor: comUnidade };
        })
        .filter((x): x is { chave: string; label: string; valor: string } => Boolean(x));

      catLabelFinal = categoriaModalSelecionada?.singularLabel || schemaCondicionalAtivo.label;
      if (!newInstIndicadorRotulo.trim()) {
        indPrincipalRotulo = schemaCondicionalAtivo.rotuloIndicadorPadrao;
      }
    }

    if (activeDirecao.id === 'dme') {
      const novaEscola: EscolaDetalhada = {
        id: `esc-${Date.now()}`,
        nome: newInstNome.trim(),
        codigo: `ESC-${Math.floor(1000 + Math.random() * 9000)}`,
        tipo: (newInstTipo as any) || 'Pública',
        niveisEnsino: ['Primário', 'Iº Ciclo'],
        localizacao: {
          distrito: newInstDistrito,
          bairro: newInstBairro || 'Bairro Central',
          rua: 'Avenida Principal'
        },
        contactos: {
          telefone: newInstTelefone || '+244 923 000 000',
          email: `${newInstNome.toLowerCase().replace(/\s+/g, '')}@cacuaco.gov.ao`,
          horario: '07h30 - 17h30'
        },
        diretor: {
          nome: newInstResponsavel || 'A Designar',
          cargo: 'Director(a) da Escola',
          foto: dirFotoLimpa
        },
        estado: 'Ativa',
        visibilidade: newInstVisibilidade,
        fotos: fotosInstituicao,
        infraestrutura: {
          salas: 12,
          laboratorios: 1,
          biblioteca: true,
          campoDesportivo: true,
          sanitarios: true,
          agua: 'Rede Pública',
          energia: 'Rede ENDE',
          internet: false,
          cantina: true
        },
        indicadores: {
          alunos: 650,
          professores: 24,
          funcionarios: 8,
          matriculasAtivas: 650,
          vagasDisponiveis: 50,
          taxaFrequencia: '92%',
          taxaAproveitamento: '86%',
          taxaAbandono: '2.5%'
        },
        gestaoInterna: {
          necessidades: ['Kits escolares suplementares', 'Carteiras adicionais'],
          problemas: [],
          manutencoes: [],
          obras: [],
          equipamentos: ['Quadro interativo', 'Computador de secretaria'],
          relatorios: ['Termo de Criação e Registo Municipal']
        },
        approvalStatus: 'Publicado'
      };

      const updated = [novaEscola, ...escolas];
      setEscolas(updated);
      saveStoredEscolasDetalhadas(updated);

    } else if (activeDirecao.id === 'dms') {
      const novaUnidade: UnidadeSaudeDetalhada = {
        id: `sau-${Date.now()}`,
        nome: newInstNome.trim(),
        codigo: `CS-${Math.floor(100 + Math.random() * 900)}`,
        tipo: (newInstTipo as any) || 'Posto de Saúde',
        localizacao: {
          distrito: newInstDistrito,
          bairro: newInstBairro || 'Bairro Central',
          rua: 'Rua Principal'
        },
        contactos: {
          telefone: newInstTelefone || '+244 923 000 000',
          email: `${newInstNome.toLowerCase().replace(/\s+/g, '')}@cacuaco.gov.ao`,
          horario: '08h00 - 16h00'
        },
        responsavel: {
          nome: newInstResponsavel || 'A Designar',
          cargo: 'Responsável Sanitário'
        },
        servicos: ['Consultas Gerais', 'Vacinação', 'Planeamento Familiar'],
        estado: 'Ativa',
        visibilidade: newInstVisibilidade,
        fotos: fotosInstituicao,
        infraestrutura: {
          consultorios: 4,
          salaTratamento: true,
          farmacia: true,
          laboratorio: false,
          agua: 'Rede Pública',
          energia: 'Rede ENDE',
          internet: false,
          equipamentos: ['Esterilizador', 'Balança pediátrica', 'Tensiómetros']
        },
        indicadoresAgregados: {
          atendimentosMes: 850,
          consultasGerais: 520,
          urgencias: 90,
          vacinacaoMes: 240,
          saudeMaternaPartos: 0,
          saudeInfantil: 210
        },
        recursos: {
          medicos: 1,
          enfermeiros: 6,
          tecnicosDiagnostico: 1,
          funcionariosApoio: 4
        },
        gestaoInterna: {
          necessidades: ['Kits de vacinação adicionais', 'Termómetros digitais'],
          equipamentosAvariados: [],
          manutencoesPendentes: [],
          insumosMedicamentosCriticos: ['Paracetamol pediátrico', 'Soro fisiológico'],
          relatorios: ['Certificado de Abertura Sanitária Municipal']
        },
        approvalStatus: 'Publicado'
      };

      const updated = [novaUnidade, ...unidadesSaude];
      setUnidadesSaude(updated);
      saveStoredSaudeDetalhadas(updated);

    } else {
      const resumoCampos = camposEspecificosLista.map(c => `${c.label}: ${c.valor}`).join(' | ');
      const novaUnidadeGeral: UnidadeGenerica = {
        id: `inst-${Date.now()}`,
        nome: newInstNome.trim(),
        categoria: catLabelFinal,
        distrito: newInstDistrito,
        localizacaoTexto: `${newInstDistrito} - ${newInstBairro || 'Centro'}`,
        responsavel: newInstResponsavel || 'Encarregado',
        contacto: newInstTelefone || '+244 923 000 000',
        estado: 'Ativa',
        capacidadeOuTamanho: `${indPrincipalValor} (${indPrincipalRotulo})`,
        detalhes: resumoCampos || 'Unidade sob gestão direta da Direção Municipal.',
        visibilidade: newInstVisibilidade,
        fotoUrl: fotosInstituicao[0],
        fotos: fotosInstituicao,
        director: {
          nome: newInstResponsavel || 'Responsável da Unidade',
          cargo: 'Director / Coordenador',
          fotoUrl: dirFotoLimpa,
          foto: dirFotoLimpa
        },
        camposEspecificos: camposEspecificosLista,
        servicos: newInstServicos,
        infraestruturas: newInstInfra,
        dirSchemaId: schemaDirModalAtivo
      };

      const updatedDirs = direcoes.map(dir => {
        if (dir.id === activeDirecao.id) {
          return {
            ...dir,
            unidadesGenericas: [novaUnidadeGeral, ...(dir.unidadesGenericas || [])]
          };
        }
        return dir;
      });
      setDirecoes(updatedDirs);
      saveStoredDirecoesData(updatedDirs);

      // Sincronizar também com o catálogo unificado da Direção
      if (schemaDirModalAtivo) {
        addDirecaoEntidade(schemaDirModalAtivo, {
          dirId: schemaDirModalAtivo,
          nome: newInstNome.trim(),
          categoria: categoriaModalSelecionada?.id || newInstTipo || 'outro',
          categoriaLabel: catLabelFinal,
          tipoGestao: 'publica',
          distrito: newInstDistrito,
          bairro: newInstBairro || 'Vila Sede',
          responsavelNome: newInstResponsavel || 'Responsável da Unidade',
          responsavelCargo: 'Director / Coordenador',
          responsavelFoto: dirFotoLimpa,
          director: {
            nome: newInstResponsavel || 'Responsável da Unidade',
            cargo: 'Director / Coordenador',
            fotoUrl: dirFotoLimpa,
            foto: dirFotoLimpa
          },
          telefone: newInstTelefone || '+244 923 000 000',
          status: 'Ativo',
          indicadorPrincipal: {
            valor: indPrincipalValor,
            rotulo: indPrincipalRotulo
          },
          servicos: newInstServicos,
          infraestruturas: newInstInfra,
          camposEspecificos: camposEspecificosLista,
          detalhesTexto: resumoCampos || undefined,
          foto_url: fotosInstituicao[0],
          imagens: fotosInstituicao,
          infrastructurePhotos: fotosInstituicao
        });
      }
    }

    const prot = addProtocolo({
      servicoId: `cadastro-dir-${activeDirecao.id}`,
      servicoNome: `Registo de Unidade — ${activeDirecao.nome}`,
      tipo: 'cadastro_direto',
      categoria: activeDirecao.nome,
      direcaoDestino: activeDirecao.id,
      statusInicial: 'Concluído',
      skipComunicado: true,
      cidadaoNome: newInstResponsavel || 'Responsável da Unidade',
      cidadaoTelefone: newInstTelefone || '+244 923 000 000',
      cidadaoEmail: userEmail || activeDirecao.directorEmail,
      distrito: newInstDistrito,
      bairro: newInstBairro || 'Vila Sede',
      assunto: `Cadastro de Unidade: ${newInstNome.trim()}`,
      mensagem: `Unidade "${newInstNome.trim()}" (${catLabelFinal}) registada diretamente sob a ${activeDirecao.nome}.`,
      dadosCriacaoEntidade: {
        tipoEntidade: activeDirecao.id === 'dme' ? 'escola' : activeDirecao.id === 'dms' ? 'hospital' : 'outra',
        direcaoId: activeDirecao.id === 'dme' ? 'educacao' : activeDirecao.id === 'dms' ? 'saude' : schemaDirModalAtivo,
        nomeEntidade: newInstNome.trim(),
        categoria: catLabelFinal,
        distrito: newInstDistrito,
        bairro: newInstBairro || 'Vila Sede',
        responsavelNome: newInstResponsavel || 'Responsável da Unidade',
        responsavelCargo: 'Director / Responsável',
        responsavelFoto: dirFotoLimpa,
        director: {
          nome: newInstResponsavel || 'Responsável da Unidade',
          cargo: 'Director / Responsável',
          fotoUrl: dirFotoLimpa,
          foto: dirFotoLimpa
        },
        telefone: newInstTelefone || '+244 923 000 000',
        indicadorPrincipal: {
          valor: indPrincipalValor,
          rotulo: indPrincipalRotulo
        },
        camposEspecificos: camposEspecificosLista,
        cursosOuServicos: newInstServicos,
        infraestruturas: newInstInfra,
        foto_url: fotosInstituicao[0],
        imagens: fotosInstituicao
      }
    });

    setProtocoloGerado(prot);
    setIsNewInstModalOpen(false);
    setNewInstNome('');
    setNewInstTipo('');
    setNewInstBairro('');
    setNewInstResponsavel('');
    setNewInstTelefone('');
    setNewInstDirectorFoto('');
    setNewInstEdificioFoto('');
    setNewInstEdificioFoto2('');
    setNewInstEdificioFoto3('');
    setNewInstCamposValores({});
    setNewInstServicos([]);
    setNewInstInfra([]);
    setNewInstIndicadorValor('');
    setNewInstIndicadorRotulo('');
    setNewInstErro('');
    onShowFeedback(`Nova instituição cadastrada com protocolo ${prot.protocolo} sob ${activeDirecao.sigla}!`);
  };

  // Handle Add Project
  const handleCadastrarProjeto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectNome.trim() || !activeDirecao) return;

    const novoProj = {
      id: `proj-${Date.now()}`,
      nome: newProjectNome.trim(),
      descricao: newProjectDescricao.trim() || 'Projeto estratégico municipal sob execução técnica.',
      estado: 'Em Execução' as const,
      percentualExecucao: 10,
      orcamentoKz: newProjectOrcamento.trim() || 'Sob Alocação Orçamental',
      dataInicio: '2026-03-01',
      dataFimEstimada: '2026-12-31',
      responsavel: newProjectResponsavel.trim() || activeDirecao.director,
      visibilidade: 'publico' as VisibilidadeTipo
    };

    const updatedDirs = direcoes.map(dir => {
      if (dir.id === activeDirecao.id) {
        return {
          ...dir,
          projetos: [novoProj, ...dir.projetos]
        };
      }
      return dir;
    });

    setDirecoes(updatedDirs);
    saveStoredDirecoesData(updatedDirs);

    setIsNewProjectModalOpen(false);
    setNewProjectNome('');
    setNewProjectDescricao('');
    setNewProjectOrcamento('');
    setNewProjectResponsavel('');
    onShowFeedback('Atividade/Projeto registado com sucesso na Direção!');
  };

  // Handle Add Occurrence
  const handleCadastrarOcorrencia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOcorrenciaTitulo.trim() || !activeDirecao) return;

    const novaOcorr = {
      id: `ocorr-${Date.now()}`,
      titulo: newOcorrenciaTitulo.trim(),
      descricao: newOcorrenciaDescricao.trim(),
      localOuInstituicao: newOcorrenciaLocal.trim() || 'Município de Cacuaco',
      dataRegisto: new Date().toISOString().split('T')[0],
      prioridade: newOcorrenciaPrioridade,
      estado: 'Pendente' as const,
      visibilidade: 'interno' as VisibilidadeTipo
    };

    const updatedDirs = direcoes.map(dir => {
      if (dir.id === activeDirecao.id) {
        return {
          ...dir,
          ocorrencias: [novaOcorr, ...dir.ocorrencias]
        };
      }
      return dir;
    });

    setDirecoes(updatedDirs);
    saveStoredDirecoesData(updatedDirs);

    setIsNewOcorrenciaModalOpen(false);
    setNewOcorrenciaTitulo('');
    setNewOcorrenciaDescricao('');
    setNewOcorrenciaLocal('');
    onShowFeedback('Ocorrência / Necessidade registada internamente!');
  };

  // Handle Save Direção (Exclusivo do Gestor de Direção)
  const handleSalvarDirecao = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isGestorDestaDirecao || !activeDirecao) {
      onShowFeedback('AÇÃO BLOQUEADA: Apenas o Gestor de Direção atribuído a esta pasta tem autorização para alterar estes dados.');
      return;
    }

    const updatedDirs = direcoes.map(dir => {
      if (dir.id === activeDirecao.id) {
        return {
          ...dir,
          director: editDirDirector.trim() || dir.director,
          directorCargo: editDirCargo.trim() || dir.directorCargo,
          directorTelefone: editDirTelefone.trim() || dir.directorTelefone,
          directorEmail: editDirEmail.trim() || dir.directorEmail,
          localizacao: editDirLocalizacao.trim() || dir.localizacao,
          descricaoPublica: editDirDescPublica.trim() || dir.descricaoPublica,
          descricaoInterna: editDirDescInterna.trim() || dir.descricaoInterna
        };
      }
      return dir;
    });

    setDirecoes(updatedDirs);
    saveStoredDirecoesData(updatedDirs);
    setIsEditDirModalOpen(false);
    onShowFeedback(`Dados da "${activeDirecao.nome}" atualizados com sucesso pelo Gestor de Direção!`);
  };

  // Get total units count for this directorate
  const getInstituicoesCount = (dirId: string) => {
    if (dirId === 'dme') return escolas.length;
    if (dirId === 'dms') return unidadesSaude.length;
    const d = direcoes.find(x => x.id === dirId);
    return (d?.unidadesGenericas || []).length;
  };

  return (
    <div className="space-y-6">
      
      {/* TOP DIRECTORY BAR */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center px-2.5 py-1 bg-blue-50 text-[#1054A3] border border-blue-200/70 rounded-lg text-xs font-bold uppercase tracking-wider whitespace-nowrap">
                Administração Municipal de Cacuaco
              </span>
              <span className="inline-flex items-center px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold whitespace-nowrap">
                10 Direções Municipais
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Painel das Direções Municipais
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed">
              Gestão institucional, indicadores municipais, infraestruturas, projetos e documentos oficiais com separação clara de dados públicos, internos e operacionais.
            </p>
          </div>

          {/* Quick Directorate Selector Dropdown */}
          {userDirecaoScope ? (
            <div className="flex items-center gap-2.5 bg-blue-50 p-2 sm:p-2.5 rounded-xl border border-blue-200/80 shrink-0 self-start xl:self-center">
              <Building2 className="w-4 h-4 text-[#1054A3]" />
              <div className="text-left">
                <span className="text-[10px] font-extrabold text-[#1054A3] uppercase block tracking-wider">Direção Atribuída</span>
                <span className="text-xs font-extrabold text-slate-900">{activeDirecao?.sigla} — {activeDirecao?.nome}</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 bg-slate-50 p-2 sm:p-2.5 rounded-xl border border-slate-200/80 shrink-0 self-start xl:self-center w-full sm:w-auto">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 whitespace-nowrap shrink-0">
                <Building2 className="w-4 h-4 text-[#1054A3]" />
                <span>Direção:</span>
              </div>
              <select
                value={selectedDirecaoId || ''}
                onChange={(e) => {
                  setSelectedDirecaoId(e.target.value || null);
                  setActiveSubTab('resumo');
                }}
                className="w-full sm:w-64 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 shadow-2xs"
              >
                <option value="">Visão Geral (Todas as 10 Direções)</option>
                {direcoes.map(dir => (
                  <option key={dir.id} value={dir.id}>
                    {dir.sigla} — {dir.nome.replace('Direção Municipal ', '')}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* SEARCH BAR (Visible in Overview Mode) */}
        {!selectedDirecaoId && !userDirecaoScope && (
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar por direção, sigla ou diretor..."
                className="w-full pl-9 pr-8 py-2 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500 shadow-2xs transition-colors"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 transition-colors"
                  title="Limpar pesquisa"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 self-end sm:self-auto">
              <span>A exibir: <strong className="text-slate-900">{filteredDirecoes.length}</strong> de 10 Direções</span>
            </div>
          </div>
        )}
      </div>

      {/* VIEW MODE 1: ALL 10 DIRECTORATES OVERVIEW GRID (when no specific direcao is selected) */}
      {!selectedDirecaoId && (
        <div className="space-y-5">

          {/* 10 DIRECTORATES CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDirecoes.map((dir) => {
              const IconComponent = getDirecaoIcon(dir.iconeName);
              const unitsCount = getInstituicoesCount(dir.id);
              return (
                <div
                  key={dir.id}
                  onClick={() => {
                    setSelectedDirecaoId(dir.id);
                    setActiveSubTab('resumo');
                  }}
                  className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div 
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-xs"
                        style={{ backgroundColor: dir.corHex }}
                      >
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-[11px] font-extrabold uppercase tracking-wider group-hover:bg-blue-50 group-hover:text-blue-700 transition-colors">
                        {dir.sigla}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-900 text-sm group-hover:text-blue-700 transition-colors line-clamp-2 leading-snug">
                        {dir.nome}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {dir.descricaoPublica}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate font-medium">{dir.director}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate text-slate-500">{dir.localizacao}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-500">
                      <span>{unitsCount} Unidades</span>
                      <span>•</span>
                      <span>{dir.projetos.length} Projetos</span>
                    </div>
                    <span className="text-xs font-bold text-blue-700 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      <span>Aceder</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW MODE 2: SINGLE DIRECTORATE DEEP DIVE (Resumo, Instituições, Indicadores, Atividades, Documentos, Ocorrências) */}
      {selectedDirecaoId && activeDirecao && (
        <div className="space-y-5">
          
          {/* TOP BREADCRUMB & BACK BUTTON */}
          <div className="flex items-center justify-between">
            {!userDirecaoScope ? (
              <button
                onClick={() => setSelectedDirecaoId(null)}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <ChevronRight className="w-3.5 h-3.5 rotate-180" />
                <span>Voltar para as 10 Direções</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-[#1054A3]">
                <Building2 className="w-3.5 h-3.5" />
                <span>Painel da Sua Direção Atribuída</span>
              </div>
            )}
          </div>

          {/* DIRECTORATE HEADER HERO CARD */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-xs relative overflow-hidden">
            <div 
              className="absolute top-0 left-0 right-0 h-2" 
              style={{ backgroundColor: activeDirecao.corHex }}
            />

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pt-2">
              <div className="flex items-start gap-4">
                <div 
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md"
                  style={{ backgroundColor: activeDirecao.corHex }}
                >
                  {React.createElement(getDirecaoIcon(activeDirecao.iconeName), { className: "w-7 h-7" })}
                </div>
                
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-slate-100 text-slate-800 rounded-md text-xs font-extrabold tracking-wider uppercase">
                      {activeDirecao.sigla}
                    </span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-xs font-bold">
                      {activeDirecao.status}
                    </span>
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded-md text-xs font-semibold">
                      Atendimento das 08h00 às 15h30
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 leading-tight">
                    {activeDirecao.nome}
                  </h2>
                  
                  <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">
                    {activeDirecao.descricaoPublica}
                  </p>
                </div>
              </div>

              {/* DIRECTOR & CONTACT QUICK INFO */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 shrink-0 lg:w-72">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {activeDirecao.directorCargo}
                </div>
                <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-700" />
                  <span>{activeDirecao.director}</span>
                </div>
                <div className="text-slate-600 text-[11px] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-slate-400" />
                    <span>{activeDirecao.directorTelefone}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-slate-400" />
                    <span className="truncate">{activeDirecao.directorEmail}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span className="truncate">{activeDirecao.localizacao}</span>
                  </div>
                </div>

                {isGestorDestaDirecao ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditDirDirector(activeDirecao.director);
                      setEditDirCargo(activeDirecao.directorCargo);
                      setEditDirTelefone(activeDirecao.directorTelefone);
                      setEditDirEmail(activeDirecao.directorEmail);
                      setEditDirLocalizacao(activeDirecao.localizacao);
                      setEditDirDescPublica(activeDirecao.descricaoPublica);
                      setEditDirDescInterna(activeDirecao.descricaoInterna);
                      setIsEditDirModalOpen(true);
                    }}
                    className="w-full mt-2 py-1.5 px-3 bg-[#1054A3] hover:bg-blue-800 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar Dados da Direção</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* SUB-TABS NAVIGATION (6 CLEAR SECTIONS) */}
          <div className="bg-white rounded-xl p-1.5 border border-slate-200 shadow-xs flex items-center gap-1 overflow-x-auto no-scrollbar">
            {[
              { id: 'resumo', label: '1. Resumo & Visão Geral', icon: Building2 },
              { id: 'instituicoes', label: `2. Instituições / Unidades (${getInstituicoesCount(activeDirecao.id)})`, icon: Layers },
              { id: 'indicadores', label: `3. Indicadores (${activeDirecao.indicadores.length})`, icon: BarChart3 },
              { id: 'atividades', label: `4. Atividades & Projetos (${activeDirecao.projetos.length})`, icon: FolderKanban },
              { id: 'documentos', label: `5. Documentos Oficiais (${activeDirecao.documentos.length})`, icon: FileText },
              { id: 'ocorrencias', label: `6. Ocorrências & Necessidades (${activeDirecao.ocorrencias.length})`, icon: AlertTriangle }
            ].map(tab => {
              const TabIcon = tab.icon;
              const isActive = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id as any)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
                    isActive 
                      ? 'bg-blue-800 text-white shadow-xs' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <TabIcon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: RESUMO & VISÃO GERAL */}
          {activeSubTab === 'resumo' && (
            <div className="space-y-5">
              
              {/* PUBLIC / INTERNAL / OPERATIONAL VISIBILITY EXPLANATION BANNER */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="bg-emerald-50/80 p-3.5 rounded-xl border border-emerald-200">
                  <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs uppercase tracking-wider">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Dados Públicos (Munícipe)</span>
                  </div>
                  <p className="text-xs text-emerald-900 mt-1">
                    Contactos, serviços aos cidadãos, localização, escolas e postos de saúde de acesso livre.
                  </p>
                </div>

                <div className="bg-blue-50/80 p-3.5 rounded-xl border border-blue-200">
                  <div className="flex items-center gap-1.5 text-blue-800 font-bold text-xs uppercase tracking-wider">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Dados Internos (Administração)</span>
                  </div>
                  <p className="text-xs text-blue-900 mt-1">
                    Indicadores estratégicos, projetos, relatórios municipais e orçamento em execução.
                  </p>
                </div>

                <div className="bg-amber-50/80 p-3.5 rounded-xl border border-amber-200">
                  <div className="flex items-center gap-1.5 text-amber-800 font-bold text-xs uppercase tracking-wider">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Dados Operacionais (Gestores)</span>
                  </div>
                  <p className="text-xs text-amber-900 mt-1">
                    Gestão de faltas, avarias de equipamentos, insumos críticos e necessidades diárias.
                  </p>
                </div>
              </div>

              {/* DESCRIÇÃO PÚBLICA VS INTERNA */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                
                {/* Descrição Pública */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Eye className="w-4 h-4 text-emerald-700" />
                    <span>Missão e Escopo Público da Direção</span>
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed bg-emerald-50/40 p-3 rounded-xl border border-emerald-100">
                    {activeDirecao.descricaoPublica}
                  </p>
                </div>

                {/* Descrição Interna */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-700" />
                    <span>Atribuições Administrativas & Internas</span>
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed bg-blue-50/40 p-3 rounded-xl border border-blue-100">
                    {activeDirecao.descricaoInterna}
                  </p>
                </div>

              </div>

              {/* METRICAS SINTETICAS DA DIREÇÃO */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  Resumo de Indicadores da Direção
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {activeDirecao.indicadores.map(ind => (
                    <div key={ind.id} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-500 uppercase line-clamp-1">{ind.label}</span>
                      <p className="text-lg font-extrabold text-slate-900 mt-1">{ind.valor}</p>
                      <span className="text-[10px] text-slate-400 font-medium">{ind.unidade || ind.tipo}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* SUB-TAB 2: INSTITUIÇÕES / UNIDADES */}
          {activeSubTab === 'instituicoes' && (
            <div className="space-y-4">
              
              {/* ACTIONS HEADER */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    {activeDirecao.id === 'dme' ? 'Escolas e Estabelecimentos de Ensino' :
                     activeDirecao.id === 'dms' ? 'Hospitais, Centros e Postos de Saúde' :
                     'Unidades, Polos e Equipamentos sob Gestão'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeDirecao.id === 'dme' || activeDirecao.id === 'dms' 
                      ? 'Clique numa unidade para abrir a ficha completa, gerir indicadores, infraestruturas e relatórios.'
                      : 'Equipamentos e unidades municipais subordinadas à direção.'}
                  </p>
                </div>

                {isGestorDirecao && (
                  <button
                    type="button"
                    onClick={abrirModalNovaInstituicao}
                    className="px-3.5 py-2 bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Cadastrar Nova Instituição</span>
                  </button>
                )}
              </div>

              {/* SPECIFIC VIEW FOR EDUCAÇÃO (ESCOLAS) */}
              {activeDirecao.id === 'dme' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {escolas.map(escola => (
                    <div
                      key={escola.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-900 rounded text-[10px] font-bold">
                            {escola.codigo}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            escola.visibilidade === 'publico' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {escola.visibilidade.toUpperCase()}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-bold text-slate-900 text-sm leading-snug">
                            {escola.nome}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span>{escola.localizacao.distrito} — {escola.localizacao.bairro}</span>
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center">
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase font-bold">Alunos</span>
                            <p className="text-xs font-bold text-slate-800">{escola.indicadores.alunos}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase font-bold">Professores</span>
                            <p className="text-xs font-bold text-slate-800">{escola.indicadores.professores}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase font-bold">Salas</span>
                            <p className="text-xs font-bold text-slate-800">{escola.infraestrutura.salas}</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-600 font-medium truncate">Dir.: {escola.diretor.nome}</span>
                        <button
                          onClick={() => setSelectedEscola(escola)}
                          className="px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                        >
                          <span>Ver Ficha Completa</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* SPECIFIC VIEW FOR SAÚDE (UNIDADES DE SAÚDE) */}
              {activeDirecao.id === 'dms' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {unidadesSaude.map(unidade => (
                    <div
                      key={unidade.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-teal-300 transition-all flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <span className="px-2 py-0.5 bg-teal-100 text-teal-900 rounded text-[10px] font-bold">
                            {unidade.codigo}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            unidade.visibilidade === 'publico' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {unidade.visibilidade.toUpperCase()}
                          </span>
                        </div>

                        <div>
                          <h4 className="font-bold text-slate-900 text-sm leading-snug">
                            {unidade.nome}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            <span>{unidade.localizacao.distrito} — {unidade.localizacao.bairro}</span>
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center">
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase font-bold">Atendimentos/Mês</span>
                            <p className="text-xs font-bold text-slate-800">{unidade.indicadoresAgregados.atendimentosMes}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase font-bold">Médicos</span>
                            <p className="text-xs font-bold text-slate-800">{unidade.recursos.medicos}</p>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-500 uppercase font-bold">Enfermeiros</span>
                            <p className="text-xs font-bold text-slate-800">{unidade.recursos.enfermeiros}</p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-600 font-medium truncate">Resp.: {unidade.responsavel.nome}</span>
                        <button
                          onClick={() => setSelectedSaude(unidade)}
                          className="px-3 py-1 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                        >
                          <span>Ver Ficha Completa</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* GENERAL VIEW FOR OTHER 8 DIRECTORATES */}
              {activeDirecao.id !== 'dme' && activeDirecao.id !== 'dms' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(activeDirecao.unidadesGenericas || []).map(unidade => (
                    <div
                      key={unidade.id}
                      className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-800 rounded text-[10px] font-bold">
                          {unidade.categoria}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          unidade.visibilidade === 'publico' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {unidade.visibilidade.toUpperCase()}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-slate-900 text-sm leading-snug">
                          {unidade.nome}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          <span>{unidade.localizacaoTexto}</span>
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                        <div><strong>Responsável:</strong> {unidade.responsavel}</div>
                        <div><strong>Contacto:</strong> {unidade.contacto}</div>
                        <div><strong>Estado:</strong> <span className="text-emerald-700 font-semibold">{unidade.estado}</span></div>
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">Unidade Municipal</span>
                        <button
                          type="button"
                          onClick={() => setSelectedGenerica(unidade)}
                          className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <span>Ver Ficha Completa</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}

          {/* SUB-TAB 3: INDICADORES ESPECÍFICOS */}
          {activeSubTab === 'indicadores' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    Indicadores de Desempenho e Metas Municipais
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Métricas estratégicas para monitorização contínua do Plano de Desenvolvimento Municipal.
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-blue-50 text-blue-800 rounded-lg text-xs font-bold">
                  Ano 2026
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeDirecao.indicadores.map(ind => (
                  <div key={ind.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        {ind.unidade || 'Indicador'}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        ind.tipo === 'publico' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {ind.tipo.toUpperCase()}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {ind.label}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {ind.descricao || 'Métrica oficial da Direção'}
                      </p>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase">Valor Atual</span>
                        <p className="text-lg font-extrabold text-blue-900">{ind.valor}</p>
                      </div>
                      {ind.variacao && (
                        <div className="text-right">
                          <span className="text-[10px] text-slate-500 font-bold uppercase">Tendência</span>
                          <p className="text-xs font-bold text-emerald-700">{ind.variacao}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-TAB 4: ATIVIDADES & PROJETOS */}
          {activeSubTab === 'atividades' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    Projetos e Atividades em Execução
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Acompanhamento físico e financeiro de obras, programas e intervenções da Direção.
                  </p>
                </div>

                {isGestorDirecao && (
                  <button
                    onClick={() => setIsNewProjectModalOpen(true)}
                    className="px-3.5 py-2 bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Registar Novo Projeto</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeDirecao.projetos.map(proj => (
                  <div key={proj.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        proj.estado === 'Concluído' ? 'bg-emerald-100 text-emerald-800' :
                        proj.estado === 'Em Execução' ? 'bg-blue-100 text-blue-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {proj.estado}
                      </span>
                      <span className="text-xs font-bold text-slate-700">
                        {proj.percentualExecucao}% executado
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-blue-600 h-full rounded-full transition-all duration-300"
                        style={{ width: `${proj.percentualExecucao}%` }}
                      />
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {proj.nome}
                      </h4>
                      <p className="text-xs text-slate-600 mt-1">
                        {proj.descricao}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs text-slate-600">
                      <div><strong>Orçamento:</strong> {proj.orcamentoKz || 'Sob dotação'}</div>
                      <div><strong>Responsável:</strong> {proj.responsavel}</div>
                      <div><strong>Início:</strong> {proj.dataInicio}</div>
                      <div><strong>Conclusão:</strong> {proj.dataFimEstimada}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-TAB 5: DOCUMENTOS OFICIAIS & EXPEDIENTE RECEBIDO */}
          {activeSubTab === 'documentos' && (() => {
            const allComunicados = getStoredComunicadosInstitucionais();
            const allProtocols = getStoredProtocols();
            const dirId = activeDirecao.id.toLowerCase().trim();
            const dirNome = activeDirecao.nome.toLowerCase().trim();

            const isDirMatch = (idTarget?: string, nameTarget?: string) => {
              if (!idTarget && !nameTarget) return false;
              const a = (idTarget || '').toLowerCase().trim();
              const b = (nameTarget || '').toLowerCase().trim();
              if (a === dirId || b === dirId || a.includes(dirId) || b.includes(dirId)) return true;
              if (dirNome && (a.includes(dirNome) || b.includes(dirNome))) return true;
              if ((dirId === 'educacao' || dirId === 'dme' || dirId === 'dmed') && (a.includes('educa') || b.includes('educa'))) return true;
              if ((dirId === 'saude' || dirId === 'dms') && (a.includes('saud') || b.includes('saúd') || b.includes('saude'))) return true;
              if ((dirId === 'transportes' || dirId === 'dmttm') && (a.includes('transp') || b.includes('transp'))) return true;
              if ((dirId === 'obras' || dirId === 'dmiuh') && (a.includes('obra') || b.includes('obra') || a.includes('infra') || b.includes('infra'))) return true;
              return false;
            };

            // Documentos/Ofícios recebidos por esta Direção
            const comunicadosDirecao = allComunicados.filter(c => 
              isDirMatch(c.direcaoDestinoId, c.direcaoDestinoNome) ||
              isDirMatch(undefined, c.destinatarioNome)
            );

            // Protocolos encaminhados a esta Direção
            const protocolosDirecao = allProtocols.filter(p => {
              const isEncaminhado = p.status === 'Encaminhado' || p.encaminhadoPorAtendente;
              if (!isEncaminhado) return false;
              return isDirMatch(p.direcaoDestinoId, p.setorResponsavel) || matchesProtocolToDirecao(p, dirId);
            });

            // Ordenados por ordem de chegada (mais recentes primeiro)
            const comunicadosSorted = sortByArrivalOrder(comunicadosDirecao, c => c.dataEnvio, c => c.horaEnvio, true);
            const protocolosSorted = sortByArrivalOrder(protocolosDirecao, p => p.dataSubmissao, undefined, true);

            return (
              <div className="space-y-6">
                {/* 1. DOCUMENTOS & OFÍCIOS RECEBIDOS / EXPEDIDOS */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                        <h3 className="font-extrabold text-slate-900 text-sm">
                          Expediente & Documentos Recebidos da Direção
                        </h3>
                        <span className="px-2 py-0.5 bg-blue-50 text-[#1054A3] border border-blue-200 rounded-md text-[10px] font-mono font-bold">
                          {comunicadosSorted.length} ofícios
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Organizado por <strong>ordem de chegada</strong> (mais recentes primeiro). Ofícios e relatórios enviados das escolas, unidades e balcão.</span>
                      </p>
                    </div>
                  </div>

                  {comunicadosSorted.length === 0 ? (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                      Nenhum ofício ou relatório recebido recentemente para esta Direção.
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100">
                      {comunicadosSorted.map(c => (
                        <div key={c.id} className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="p-2 bg-blue-50 text-[#1054A3] rounded-xl mt-0.5 shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                  {c.protocolo || c.numeroOficio}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  {c.status || 'Recebido'}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {c.dataEnvio}{c.horaEnvio ? `, ${c.horaEnvio}` : ''}
                                </span>
                              </div>
                              <h4 className="font-bold text-slate-900 text-xs sm:text-sm mt-1 truncate">
                                {c.assunto}
                              </h4>
                              <div className="text-[11px] text-slate-600 mt-0.5">
                                <span className="font-semibold text-slate-700">De:</span> {c.remetenteNome} • <span className="font-semibold text-slate-700">Para:</span> {c.direcaoDestinoNome || c.destinatarioNome}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                            {(() => {
                              const anexosCom = obterAnexosEnviadosComunicado(c);
                              if (anexosCom.length === 0) return null;
                              return (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await descarregarAnexosEnviados(anexosCom);
                                    onShowFeedback(
                                      ok
                                        ? `A descarregar ${anexosCom.length > 1 ? `${anexosCom.length} documentos enviados` : `documento enviado (${anexosCom[0].nome})`}.`
                                        : 'Não foi possível localizar o ficheiro enviado pelo remetente.'
                                    );
                                  }}
                                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                  title="Descarregar exclusivamente o(s) documento(s) anexado(s)"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>{anexosCom.length > 1 ? `Docs. Enviados (${anexosCom.length})` : 'Doc. Enviado'}</span>
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => {
                                const num = c.protocolo || c.numeroOficio || c.id;
                                const nome = `Ficha_Oficial_${num.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
                                const opts = converterComunicadoParaPdfOptions(c, activeDirecao.nome || 'Direção Municipal');
                                descarregarSomenteFichaOficial(opts, nome);
                                onShowFeedback(`A descarregar Ficha Oficial (${nome})`);
                              }}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                              title="Descarregar exclusivamente a Ficha Oficial timbrada"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Ficha Oficial</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. PROTOCOLOS E PROCESSOS DE MUNÍCIPES ENCAMINHADOS */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                        <h3 className="font-extrabold text-slate-900 text-sm">
                          Protocolos & Processos de Utentes Encaminhados
                        </h3>
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-md text-[10px] font-mono font-bold">
                          {protocolosSorted.length} processos
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Processos validados no Balcão Único e formalmente tramitados para o despacho desta Direção.</span>
                      </p>
                    </div>
                  </div>

                  {protocolosSorted.length === 0 ? (
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
                      Nenhum protocolo ou processo de munícipe pendente de despacho nesta Direção.
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100">
                      {protocolosSorted.map(p => (
                        <div key={p.id} className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl mt-0.5 shrink-0">
                              <ClipboardList className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded">
                                  {p.protocolo}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-[#1054A3] border border-blue-200">
                                  {p.status}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  {p.dataSubmissao}
                                </span>
                              </div>
                              <h4 className="font-bold text-slate-900 text-xs sm:text-sm mt-1 truncate">
                                {p.assunto}
                              </h4>
                              <div className="text-[11px] text-slate-600 mt-0.5">
                                <span className="font-semibold text-slate-700">Requerente:</span> {p.cidadaoNome} ({p.cidadaoTelefone}) • <span className="font-semibold text-slate-700">Localização:</span> {p.bairro}, {p.distrito}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                            {p.dadosCriacaoEntidade && (
                              <button
                                type="button"
                                onClick={() => setSelectedFichaProtocolo(p)}
                                className="px-3 py-1.5 bg-[#1054A3] hover:bg-blue-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                title="Abrir Ficha Institucional responsiva completa"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Ver Ficha</span>
                              </button>
                            )}
                            {(() => {
                              const anexosProt = obterAnexosEnviadosProtocolo(p);
                              if (anexosProt.length === 0) return null;
                              return (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await descarregarAnexosEnviados(anexosProt);
                                    onShowFeedback(
                                      ok
                                        ? `A descarregar ${anexosProt.length > 1 ? `${anexosProt.length} documentos anexados pelo utente` : `documento anexado (${anexosProt[0].nome})`}.`
                                        : 'Nenhum ficheiro original anexado foi encontrado para este protocolo.'
                                    );
                                  }}
                                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                                  title="Descarregar exclusivamente o(s) documento(s) anexado(s) pelo requerente"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  <span>{anexosProt.length > 1 ? `Docs. Anexos (${anexosProt.length})` : 'Doc. Anexo'}</span>
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => {
                                const opts = converterProtocoloParaPdfOptions(p);
                                const nome = `Ficha_Oficial_${p.protocolo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
                                descarregarSomenteFichaOficial(opts, nome);
                                onShowFeedback(`A descarregar Ficha Oficial do protocolo ${p.protocolo}`);
                              }}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                              title="Descarregar exclusivamente a Ficha Oficial timbrada"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Ficha Oficial</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. ARQUIVO E DOCUMENTOS REGULAMENTARES DA DIREÇÃO */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-sm">
                        Arquivo e Documentos Regulamentares da Direção
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Decretos municipais, ofícios, circulares, editais e regulamentos setoriais.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="divide-y divide-slate-100">
                      {activeDirecao.documentos.map(doc => (
                        <div key={doc.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className="p-2 bg-blue-50 text-blue-700 rounded-xl mt-0.5">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold">
                                  {doc.categoria}
                                </span>
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  doc.visibilidade === 'publico' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {doc.visibilidade.toUpperCase()}
                                </span>
                              </div>
                              <h4 className="font-bold text-slate-900 text-xs sm:text-sm mt-1">
                                {doc.titulo}
                              </h4>
                              <span className="text-[11px] text-slate-500">Emitido em: {doc.dataEmissao} por {doc.autor}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onShowFeedback(`A descarregar documento oficial: ${doc.titulo}`)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Descarregar</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* SUB-TAB 6: OCORRÊNCIAS & NECESSIDADES */}
          {activeSubTab === 'ocorrencias' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    Registo de Ocorrências, Avarias & Necessidades Operacionais
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Registo interno de suporte técnico, manutenção e alertas da Direção.
                  </p>
                </div>

                {isGestorDestaDirecao && (
                  <button
                    onClick={() => setIsNewOcorrenciaModalOpen(true)}
                    className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Registar Ocorrência</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeDirecao.ocorrencias.map(ocorr => (
                  <div key={ocorr.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        ocorr.prioridade === 'Urgente' ? 'bg-rose-100 text-rose-800' :
                        ocorr.prioridade === 'Alta' ? 'bg-amber-100 text-amber-800' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        Prioridade: {ocorr.prioridade}
                      </span>
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded text-[10px] font-bold">
                        {ocorr.estado}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        {ocorr.titulo}
                      </h4>
                      <p className="text-xs text-slate-600 mt-1">
                        {ocorr.descricao}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>Local: {ocorr.localOuInstituicao}</span>
                      <span>Data: {ocorr.dataRegisto}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      )}

      {/* MODAL 1: ESCOLA DETALHE MODAL (EDUCAÇÃO) */}
      {selectedEscola && (
        <AdminEscolaDetalheModal
          escola={selectedEscola}
          isOpen={Boolean(selectedEscola)}
          onClose={() => setSelectedEscola(null)}
          onSave={handleSaveEscola}
          userRole={userRole}
          userEmail={userEmail}
          onShowFeedback={onShowFeedback}
        />
      )}

      {/* MODAL 2: SAÚDE DETALHE MODAL (SAÚDE) */}
      {selectedSaude && (
        <AdminSaudeDetalheModal
          unidade={selectedSaude}
          isOpen={Boolean(selectedSaude)}
          onClose={() => setSelectedSaude(null)}
          onSave={handleSaveSaude}
          userRole={userRole}
          userEmail={userEmail}
          onShowFeedback={onShowFeedback}
        />
      )}

      {/* MODAL 3: CADASTRAR NOVA INSTITUIÇÃO */}
      {isNewInstModalOpen && activeDirecao && (() => {
        const schemaDir = schemaDirModalAtivo || mapAdminDirToSchemaId(activeDirecao.id) || (activeDirecao.id === 'dme' ? 'educacao' : activeDirecao.id === 'dms' ? 'saude' : 'promocao');
        const identidadeModal = getIdentidadeDirecao(schemaDir);
        const usaFunilCondicional = activeDirecao.id !== 'dme' && activeDirecao.id !== 'dms' && categoriasModalAtivas.length > 0;

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
              <div
                className="p-4 sm:p-5 text-white flex items-center justify-between shrink-0"
                style={{ backgroundColor: identidadeModal.corHex }}
              >
                <div>
                  <span className="text-[10px] text-white/80 font-bold uppercase tracking-wider">
                    {activeDirecao.sigla} · {activeDirecao.nome}
                  </span>
                  <h3 className="font-bold text-sm sm:text-base">
                    Cadastrar Nova Instituição / Unidade
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNewInstModalOpen(false)}
                  className="p-1.5 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCadastrarInstituicao} className="p-5 space-y-5 text-xs text-slate-800 overflow-y-auto flex-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-700 mb-1">Nome Oficial da Unidade *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Mercado Municipal do Kicolo / Centro de Apoio / Loja"
                      value={newInstNome}
                      onChange={(e) => setNewInstNome(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-[#1054A3]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      {usaFunilCondicional ? 'Categoria da Unidade (Funil Específico) *' : 'Tipo / Categoria'}
                    </label>
                    {usaFunilCondicional ? (
                      <select
                        value={categoriaModalSelecionada?.id || newInstTipo}
                        onChange={(e) => handleTipoCategoriaModalChange(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold focus:bg-white focus:outline-none focus:border-[#1054A3]"
                      >
                        {categoriasModalAtivas.map((c) => (
                          <option key={`${c.schemaDirId}-${c.id}`} value={c.id}>
                            {c.singularLabel}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Ex: Pública / Comparticipada / Posto"
                        value={newInstTipo}
                        onChange={(e) => setNewInstTipo(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-[#1054A3]"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Distrito Urbano</label>
                    <select
                      value={newInstDistrito}
                      onChange={(e) => setNewInstDistrito(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-[#1054A3]"
                    >
                      <option value="Cacuaco Sede">Cacuaco Sede</option>
                      <option value="Kikolo">Kikolo</option>
                      <option value="Mulenvos">Mulenvos</option>
                      <option value="Sequele">Sequele</option>
                      <option value="Funda">Funda</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Bairro</label>
                    <input
                      type="text"
                      placeholder="Ex: Vidrul / Boa Esperança"
                      value={newInstBairro}
                      onChange={(e) => setNewInstBairro(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-[#1054A3]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Responsável / Director(a)</label>
                    <input
                      type="text"
                      placeholder="Nome do Director / Chefe"
                      value={newInstResponsavel}
                      onChange={(e) => setNewInstResponsavel(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-[#1054A3]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Telefone de Contacto</label>
                    <input
                      type="text"
                      placeholder="+244 923 000 000"
                      value={newInstTelefone}
                      onChange={(e) => setNewInstTelefone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs focus:bg-white focus:outline-none focus:border-[#1054A3]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Visibilidade no Portal</label>
                    <select
                      value={newInstVisibilidade}
                      onChange={(e) => setNewInstVisibilidade(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold focus:bg-white focus:outline-none focus:border-[#1054A3]"
                    >
                      <option value="publico">Público (Munícipes)</option>
                      <option value="interno">Interno (Apenas Direção)</option>
                    </select>
                  </div>
                </div>

                {/* Campos Condicionais Específicos para as 8 Direções Executivas */}
                {usaFunilCondicional && schemaCondicionalAtivo && (
                  <CondicionalCamposForm
                    schema={schemaCondicionalAtivo}
                    valoresCampos={newInstCamposValores}
                    onCampoChange={handleCampoCondicionalModalChange}
                    servicosSelecionados={newInstServicos}
                    onServicosChange={setNewInstServicos}
                    infraestruturasSelecionadas={newInstInfra}
                    onInfraestruturasChange={setNewInstInfra}
                    indicadorValor={newInstIndicadorValor}
                    onIndicadorValorChange={setNewInstIndicadorValor}
                    indicadorRotulo={newInstIndicadorRotulo}
                    onIndicadorRotuloChange={setNewInstIndicadorRotulo}
                    corHex={identidadeModal.corHex}
                  />
                )}

                {/* Matriz Obrigatória das 4 Fotografias + Pré-visualização ao vivo na Ficha */}
                <FotoSlotMatrix4
                  directorFoto={newInstDirectorFoto}
                  onDirectorFotoChange={(url) => {
                    setNewInstDirectorFoto(url);
                    if (newInstErro) setNewInstErro('');
                  }}
                  foto1={newInstEdificioFoto}
                  onFoto1Change={(url) => {
                    setNewInstEdificioFoto(url);
                    if (newInstErro) setNewInstErro('');
                  }}
                  foto2={newInstEdificioFoto2}
                  onFoto2Change={(url) => {
                    setNewInstEdificioFoto2(url);
                    if (newInstErro) setNewInstErro('');
                  }}
                  foto3={newInstEdificioFoto3}
                  onFoto3Change={(url) => {
                    setNewInstEdificioFoto3(url);
                    if (newInstErro) setNewInstErro('');
                  }}
                  directorNomePreview={newInstResponsavel || 'Director / Responsável'}
                  directorCargoPreview="Director / Coordenador da Unidade"
                  instituicaoNomePreview={newInstNome || 'Nova Instituição / Unidade'}
                  corHex={identidadeModal.corHex}
                  erroValidacao={Boolean(newInstErro)}
                  onRestoreDefaults={() => {
                    const defaults = getDefaultDirecaoPhotos(schemaDir);
                    setNewInstDirectorFoto(getDefaultDirectorPhoto(0));
                    setNewInstEdificioFoto(defaults[0] || '/IMG-20260703-WA0032.jpg');
                    setNewInstEdificioFoto2(defaults[1] || '/cacuaco_sede_banner_1790785538665.jpg');
                    setNewInstEdificioFoto3(defaults[2] || defaults[0] || '/IMG-20260703-WA0032.jpg');
                    setNewInstErro('');
                  }}
                />

                {newInstErro && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-xs font-medium">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span>{newInstErro}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewInstModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
                    style={{ backgroundColor: identidadeModal.corHex }}
                  >
                    Cadastrar Unidade e Gerar Protocolo
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL 4: REGISTAR NOVO PROJETO */}
      {isNewProjectModalOpen && activeDirecao && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{activeDirecao.sigla}</span>
                <h3 className="font-bold text-sm">Registar Atividade / Projeto da Direção</h3>
              </div>
              <button 
                onClick={() => setIsNewProjectModalOpen(false)}
                className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCadastrarProjeto} className="p-5 space-y-3.5 text-xs text-slate-800">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Título do Projeto</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Programa de Expansão da Iluminação Pública"
                  value={newProjectNome}
                  onChange={(e) => setNewProjectNome(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Descrição / Objetivo</label>
                <textarea
                  rows={3}
                  placeholder="Descreva o escopo e os resultados esperados..."
                  value={newProjectDescricao}
                  onChange={(e) => setNewProjectDescricao(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Orçamento Estimado</label>
                  <input
                    type="text"
                    placeholder="Ex: 45.000.000 Kz"
                    value={newProjectOrcamento}
                    onChange={(e) => setNewProjectOrcamento(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Técnico Responsável</label>
                  <input
                    type="text"
                    placeholder="Ex: Eng. Manuel"
                    value={newProjectResponsavel}
                    onChange={(e) => setNewProjectResponsavel(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewProjectModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-200 text-slate-700 font-bold rounded-lg text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-800 text-white font-bold rounded-lg text-xs"
                >
                  Registar Projeto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: REGISTAR NOVA OCORRÊNCIA */}
      {isNewOcorrenciaModalOpen && activeDirecao && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{activeDirecao.sigla}</span>
                <h3 className="font-bold text-sm">Registar Ocorrência / Necessidade</h3>
              </div>
              <button 
                onClick={() => setIsNewOcorrenciaModalOpen(false)}
                className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCadastrarOcorrencia} className="p-5 space-y-3.5 text-xs text-slate-800">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Título da Ocorrência / Avaria</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Interrupção no PT de distribuição / Avaria de gerador"
                  value={newOcorrenciaTitulo}
                  onChange={(e) => setNewOcorrenciaTitulo(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Detalhes e Gravidade</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Descreva a situação observada e medidas necessárias..."
                  value={newOcorrenciaDescricao}
                  onChange={(e) => setNewOcorrenciaDescricao(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Local / Bairro</label>
                  <input
                    type="text"
                    placeholder="Ex: Kicolo, Sector 4"
                    value={newOcorrenciaLocal}
                    onChange={(e) => setNewOcorrenciaLocal(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Prioridade</label>
                  <select
                    value={newOcorrenciaPrioridade}
                    onChange={(e) => setNewOcorrenciaPrioridade(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Baixa">Baixa</option>
                    <option value="Média">Média</option>
                    <option value="Alta">Alta</option>
                    <option value="Urgente">Urgente</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewOcorrenciaModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-200 text-slate-700 font-bold rounded-lg text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-amber-600 text-white font-bold rounded-lg text-xs"
                >
                  Registar no Sistema
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETALHE DE ESCOLA (DIRECÇÃO -> INSTITUIÇÕES -> ESCOLA) */}
      {selectedEscola && (
        <AdminEscolaDetalheModal
          escola={selectedEscola}
          isOpen={!!selectedEscola}
          onClose={() => setSelectedEscola(null)}
          onSave={(updated) => {
            const newEscolas = escolas.map(e => e.id === updated.id ? updated : e);
            setEscolas(newEscolas);
            saveStoredEscolasDetalhadas(newEscolas);
            onShowFeedback('Ficha da escola atualizada com sucesso!');
          }}
          userRole={userRole}
          userEmail={userEmail}
          isReadOnly={isEffectiveReadOnly}
          onShowFeedback={onShowFeedback}
        />
      )}

      {/* MODAL DETALHE DE UNIDADE DE SAÚDE (DIRECÇÃO -> INSTITUIÇÕES -> UNIDADE SANITÁRIA) */}
      {selectedSaude && (
        <AdminSaudeDetalheModal
          unidade={selectedSaude}
          isOpen={!!selectedSaude}
          onClose={() => setSelectedSaude(null)}
          onSave={(updated) => {
            const newSaude = unidadesSaude.map(u => u.id === updated.id ? updated : u);
            setUnidadesSaude(newSaude);
            saveStoredSaudeDetalhadas(newSaude);
            onShowFeedback('Ficha da unidade de saúde atualizada com sucesso!');
          }}
          userRole={userRole}
          userEmail={userEmail}
          isReadOnly={isEffectiveReadOnly}
          onShowFeedback={onShowFeedback}
        />
      )}

      {/* MODAL DETALHE DE UNIDADE GENÉRICA COM FICHA INSTITUCIONAL RESPONSIVA */}
      {selectedGenerica && (() => {
        const schemaDir = selectedGenerica.dirSchemaId || mapAdminDirToSchemaId(activeDirecao?.id) || 'promocao';
        const identidade = getIdentidadeDirecao(schemaDir);
        const fotosUnidade = (selectedGenerica.fotos && selectedGenerica.fotos.length > 0
          ? selectedGenerica.fotos
          : selectedGenerica.fotoUrl
            ? [selectedGenerica.fotoUrl]
            : []
        );
        const slotTitulos = [
          'Foto 1: Capa Principal (Fachada)',
          'Foto 2: Infraestrutura Interior / Operacional',
          'Foto 3: Espaço / Equipamento Complementar'
        ];
        const dadosNormalizados: DadosFichaNormalizados = {
          identidade,
          nomeEntidade: selectedGenerica.nome,
          categoriaLabel: selectedGenerica.categoria,
          tipoGestaoLabel: selectedGenerica.visibilidade === 'publico' ? 'Pública' : 'Interna',
          codigoReferencia: selectedGenerica.id.toUpperCase(),
          status: selectedGenerica.estado || 'Ativa',
          distrito: selectedGenerica.distrito || 'Cacuaco Sede',
          bairro: selectedGenerica.localizacaoTexto || 'Vila Sede',
          indicadorPrincipal: {
            valor: selectedGenerica.capacidadeOuTamanho || 'Registada',
            rotulo: 'Capacidade / Indicador'
          },
          directorNome: selectedGenerica.director?.nome || selectedGenerica.responsavel || 'Responsável',
          directorCargo: selectedGenerica.director?.cargo || 'Director / Responsável',
          directorTelefone: selectedGenerica.contacto,
          directorFoto: selectedGenerica.director?.fotoUrl || selectedGenerica.director?.foto || getDefaultDirectorPhoto(0),
          imagensInstituicao: fotosUnidade.slice(0, 3).map((url, idx) => ({
            slot: idx + 1,
            titulo: slotTitulos[idx] || `Foto ${idx + 1}: Instalação`,
            url
          })),
          camposEspecificos: selectedGenerica.camposEspecificos || [],
          servicos: selectedGenerica.servicos || [],
          infraestruturas: selectedGenerica.infraestruturas || [],
          detalhesTexto: selectedGenerica.detalhes
        };

        return (
          <div
            onClick={() => setSelectedGenerica(null)}
            className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl my-auto max-h-[92vh] overflow-y-auto rounded-2xl animate-in zoom-in-95 duration-150"
            >
              <FichaInstitucionalResponsiva
                dados={dadosNormalizados}
                onClose={() => setSelectedGenerica(null)}
                onDownloadPdf={() => {
                  const fileName = `Ficha_Oficial_${selectedGenerica.nome.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
                  descarregarSomenteFichaOficial(
                    {
                      titulo: identidade.tituloFicha,
                      numeroProtocolo: selectedGenerica.id.toUpperCase(),
                      cidadaoNome: dadosNormalizados.directorNome,
                      cidadaoTelefone: selectedGenerica.contacto,
                      distrito: selectedGenerica.distrito,
                      bairro: selectedGenerica.localizacaoTexto,
                      assunto: `${identidade.sigla} — ${selectedGenerica.nome}`,
                      mensagem: selectedGenerica.detalhes,
                      dataSubmissao: new Date().toLocaleDateString('pt-PT'),
                      setorResponsavel: identidade.nomeOficial,
                      direcaoId: schemaDir,
                      status: selectedGenerica.estado,
                      dadosCriacaoEntidade: {
                        nomeEntidade: selectedGenerica.nome,
                        categoria: selectedGenerica.categoria,
                        tipoGestao: dadosNormalizados.tipoGestaoLabel,
                        distrito: selectedGenerica.distrito,
                        bairro: selectedGenerica.localizacaoTexto,
                        responsavelNome: dadosNormalizados.directorNome,
                        responsavelCargo: dadosNormalizados.directorCargo,
                        responsavelFoto: dadosNormalizados.directorFoto,
                        telefone: selectedGenerica.contacto,
                        indicadorPrincipal: dadosNormalizados.indicadorPrincipal,
                        camposEspecificos: dadosNormalizados.camposEspecificos,
                        cursosOuServicos: dadosNormalizados.servicos,
                        infraestruturas: dadosNormalizados.infraestruturas,
                        foto_url: fotosUnidade[0],
                        imagens: fotosUnidade
                      }
                    },
                    fileName
                  );
                  onShowFeedback(`A descarregar Ficha Oficial (${fileName})`);
                }}
              />
            </div>
          </div>
        );
      })()}

      {/* MODAL DA FICHA INSTITUCIONAL DE PROTOCOLO RECEBIDO */}
      {selectedFichaProtocolo && (
        <div
          onClick={() => setSelectedFichaProtocolo(null)}
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl my-auto max-h-[92vh] overflow-y-auto rounded-2xl animate-in zoom-in-95 duration-150"
          >
            <FichaInstitucionalResponsiva
              dados={normalizarProtocoloParaFicha(selectedFichaProtocolo)}
              onClose={() => setSelectedFichaProtocolo(null)}
              onDownloadPdf={() => {
                const opts = converterProtocoloParaPdfOptions(selectedFichaProtocolo);
                const cleanNum = (selectedFichaProtocolo.protocolo || 'PROC').replace(/[^a-zA-Z0-9_-]/g, '_');
                descarregarSomenteFichaOficial(opts, `Ficha_Oficial_${cleanNum}.pdf`);
                onShowFeedback(`A descarregar Ficha Oficial (${selectedFichaProtocolo.protocolo})`);
              }}
            />
          </div>
        </div>
      )}

      {/* MODAL: EDITAR DADOS DA DIREÇÃO (EXCLUSIVO DO GESTOR TITULAR) */}
      {isEditDirModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-blue-400" />
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">
                    Editar Dados da Direção Municipal
                  </h3>
                  <p className="text-[11px] text-slate-300">
                    {activeDirecao.nome}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditDirModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarDirecao} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-xs">
                <strong>Competência Exclusiva do Gestor de Direção:</strong> As alterações realizadas aqui refletem na ficha institucional da Direção no portal e nos documentos oficiais.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Nome do(a) Director(a) *</label>
                  <input
                    type="text"
                    required
                    value={editDirDirector}
                    onChange={(e) => setEditDirDirector(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Cargo Oficial *</label>
                  <input
                    type="text"
                    required
                    value={editDirCargo}
                    onChange={(e) => setEditDirCargo(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Telefone de Contacto *</label>
                  <input
                    type="text"
                    required
                    value={editDirTelefone}
                    onChange={(e) => setEditDirTelefone(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">E-mail Institucional *</label>
                  <input
                    type="email"
                    required
                    value={editDirEmail}
                    onChange={(e) => setEditDirEmail(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Localização Física / Edifício *</label>
                <input
                  type="text"
                  required
                  value={editDirLocalizacao}
                  onChange={(e) => setEditDirLocalizacao(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Descrição Pública (Missão para os Munícipes)</label>
                <textarea
                  rows={3}
                  value={editDirDescPublica}
                  onChange={(e) => setEditDirDescPublica(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Atribuições Administrativas & Internas</label>
                <textarea
                  rows={3}
                  value={editDirDescInterna}
                  onChange={(e) => setEditDirDescInterna(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditDirModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1054A3] hover:bg-blue-800 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  Guardar Alterações da Direção
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ProtocoloConfirmacaoModal
        protocolo={protocoloGerado}
        titulo="Unidade Registada com Sucesso!"
        subtitulo="O código de protocolo oficial foi gerado para rastreamento e gestão na Administração."
        onClose={() => setProtocoloGerado(null)}
      />

    </div>
  );
};
