import React, { useState, useEffect } from 'react';
import { 
  Building2, GraduationCap, Cross, Store, Utensils, Warehouse, Plus, Edit3, Trash2, 
  CheckCircle2, Clock, AlertTriangle, Eye, Search, Filter, ShieldCheck, FileText, 
  Phone, Mail, MapPin, Users, Check, X, Send, Award, Church, Fish, Zap, Image as ImageIcon, Upload,
  Paperclip, FileDown, Power, PowerOff
} from 'lucide-react';
import { InstituicaoMunicipal, CategoriaInstituicao, ApprovalStatus, DocumentoPdfAnexo } from '../../types';
import { getStoredInstituicoes, saveInstituicoesList, getDefaultCategoryPhotos, addProtocolo, CitizenProtocol } from '../../data/municipalStore';
import { apiListarInstituicoes, apiCriarInstituicao } from '../../services/apiConfig';
import { apiData } from '../../services/apiData';
import { ModalEnviarComunicado } from './ModalEnviarComunicado';
import { comprimirArquivoParaDataUrl } from '../../utils/imageOptimizer';
import { getDefaultDirectorPhoto } from '../../data/direcoesEntidadesData';
import { FotoUploadField } from '../common/FotoUploadField';
import { ProtocoloConfirmacaoModal } from '../common/ProtocoloConfirmacaoModal';
import { CursoSelectorField, isNivelComCursos } from '../CursoSelectorField';
import { usePagination } from '../../hooks/usePagination';
import { PaginationControls } from '../common/PaginationControls';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { isPhpBackendActive } from '../../services/phpApiClient';

/*
 =========================================================================
  MÓDULO UNIFICADO: GESTÃO DE INSTITUIÇÕES MUNICIPAIS
  
  Suporta todas as categorias de instituições da Administração Municipal:
  - Escolas (Ativas com cadastro detalhado)
  - Hospitais & Centros de Saúde
  - Cantinas
  - Mercados
  - Armazéns
  - Outras Instalações
  
  POLÍTICA DE APROVAÇÃO (WORKFLOW):
  Operador / Gestor de Instituição -> Submete com status "Pendente" ou "Em_Revisao"
  Gestor Institucional / Administrador -> Aprova e publica ("Publicado")
  
  DOCUMENTAÇÃO DE INTEGRAÇÃO FUTURA COM PHP E MYSQL:
  - Endpoint GET:  /api/v1/instituicoes.php
  - Endpoint POST: /api/v1/instituicoes/salvar.php
  - Endpoint PUT:  /api/v1/instituicoes/aprovar.php
 =========================================================================
*/

interface AdminInstituicoesProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
  userEmail?: string;
  userDirecaoId?: string;
  userAreaSetorial?: string;
  userInstituicoesIds?: string[];
  userInstituicaoDesignada?: string;
}

export const AdminInstituicoes: React.FC<AdminInstituicoesProps> = ({ 
  onShowFeedback, 
  userRole = 'admin_geral',
  userEmail = 'admin.geral@cacuaco.gov.ao',
  userDirecaoId,
  userAreaSetorial,
  userInstituicoesIds,
  userInstituicaoDesignada
}) => {
  const isCoordinator = userRole === 'coordenador_instituicao' || userRole === 'gestor_instituicao' || userRole === 'operador_institucional' || userRole === 'operador' || userRole === 'ponto_focal_instituicao' || userRole === 'director';
  // Administrador Geral e Administrador-Adjunto têm visão global e somente leitura de Direcções e Instituições (Os admin, só mexem com os users)
  const isEffectiveReadOnly = (userRole === 'admin_geral' || userRole === 'admin_auxiliar' || userRole === 'visualizador') && !isCoordinator;
  const canRegisterInstituicao = !isEffectiveReadOnly && (userRole === 'gestor_direcao' || userRole === 'gestor_institucional');
  const isGestorDirecao = !isEffectiveReadOnly && (userRole === 'gestor_direcao' || userRole === 'gestor_institucional');
  const [protocoloGerado, setProtocoloGerado] = useState<CitizenProtocol | null>(null);

  // Regra Estrita de Autorização Municipal:
  // - Coordenador de Instituição (Coordenador, Gestor de Instituição e Operador - Tudo em Um):
  //   Responsável por uma ÚNICA instituição atribuída e não mais. Altera todos os dados (fotos, infra, contactos, etc.).
  //   NÃO pode desativar ou eliminar instituições!
  // - Gestor de Direção:
  //   Tem poder de tutela sobre TODA a Direção. É o ÚNICO que pode desativar ou reativar todas as instituições da Direção!
  const canModifyThisInst = (inst: InstituicaoMunicipal): boolean => {
    if (isEffectiveReadOnly) return false;
    if (userRole === 'admin_geral' || userRole === 'admin_auxiliar' || userRole === 'visualizador') return false;

    if (isCoordinator) {
      if (userInstituicoesIds && userInstituicoesIds.length > 0) {
        return userInstituicoesIds.some(assignedId => {
          const aClean = assignedId.toLowerCase().trim();
          const itemId = (inst.id || '').toLowerCase().trim();
          const itemNome = (inst.nome || '').toLowerCase().trim();
          return itemId === aClean || itemNome === aClean || itemNome.includes(aClean) || aClean.includes(itemId);
        });
      }
      if (userInstituicaoDesignada) {
        const aClean = userInstituicaoDesignada.toLowerCase().trim();
        const itemId = (inst.id || '').toLowerCase().trim();
        const itemNome = (inst.nome || '').toLowerCase().trim();
        return itemId === aClean || itemNome === aClean || itemNome.includes(aClean) || aClean.includes(itemId);
      }
      return false;
    }

    if (isGestorDirecao && userDirecaoId) {
      const dir = userDirecaoId.toLowerCase().trim();
      const instDir = (inst.direcao_id || '').toLowerCase().trim();
      const instCat = (inst.categoria || '').toLowerCase().trim();
      const instArea = (inst.area_setorial || '').toLowerCase().trim();

      if (instDir) {
        return instDir === dir || (dir === 'educacao' && (instDir === 'dme' || instDir === 'dmed')) || (dir === 'saude' && instDir === 'dms');
      }
      if ((dir === 'educacao' || dir === 'dme' || dir === 'dmed') && (instCat === 'escola' || instArea.includes('educa'))) return true;
      if ((dir === 'saude' || dir === 'dms') && (instCat === 'hospital' || instCat === 'centro_saude' || instCat === 'posto_saude' || instArea.includes('saúd') || instArea.includes('saud'))) return true;
      if ((dir === 'transportes' || dir === 'dmttm') && (instCat === 'transporte' || instArea.includes('transp') || instArea.includes('serviço'))) return true;
      if ((dir === 'promocao' || dir === 'dmpdei') && (instCat === 'mercado' || instCat === 'cantina' || instCat === 'armazem' || instCat === 'loja' || instArea.includes('comérc') || instArea.includes('comerc'))) return true;
      if ((dir === 'fiscalizacao' || dir === 'dmf') && (instCat === 'fiscalizacao' || instArea.includes('proteç') || instArea.includes('protec'))) return true;
      if ((dir === 'agricultura' || dir === 'dmapp') && (instCat === 'cooperativa' || instCat === 'pesca' || instArea.includes('agri') || instArea.includes('pesca'))) return true;
      if ((dir === 'social' || dir === 'dmasctjd') && (instCat === 'social' || instCat === 'cultura' || instArea.includes('comunid') || instArea.includes('cultur'))) return true;
      if ((dir === 'obras' || dir === 'dmiuh') && (instCat === 'infraestruturas' || instArea.includes('infra'))) return true;
      if ((dir === 'energia' || dir === 'dmea') && (instCat === 'ende' || instCat === 'energia' || instArea.includes('energia') || instArea.includes('água') || instArea.includes('agua'))) return true;
      return false;
    }

    return false;
  };

  // Competência Exclusiva: "o unico que pode desativar todas as instituicao é gestor da tal direccao, que tem poder sobre tal direccao!!!"
  const canDeactivateInst = (inst: InstituicaoMunicipal): boolean => {
    if (isEffectiveReadOnly) return false;
    if (isCoordinator) return false; // Coordenador NÃO pode desativar instituições
    return isGestorDirecao && canModifyThisInst(inst);
  };

  const canDeleteInst = (inst: InstituicaoMunicipal): boolean => {
    if (isEffectiveReadOnly) return false;
    if (isCoordinator) return false; // Coordenador NÃO pode eliminar instituições
    return isGestorDirecao && canModifyThisInst(inst);
  };

  const [instituicoes, setInstituicoes] = useState<InstituicaoMunicipal[]>([]);
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>('todas');
  const [filtroStatusApproval, setFiltroStatusApproval] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modal / Form state
  const [showModalForm, setShowModalForm] = useState<boolean>(false);
  const [isModalViewOnly, setIsModalViewOnly] = useState<boolean>(false);
  const [showModalComunicado, setShowModalComunicado] = useState<boolean>(false);
  const [editingInst, setEditingInst] = useState<InstituicaoMunicipal | null>(null);

  // Form Fields
  const [nome, setNome] = useState('');
  const [sigla, setSigla] = useState('');
  const [categoria, setCategoria] = useState<CategoriaInstituicao>('escola');
  const [tipoGestao, setTipoGestao] = useState<'publica' | 'comparticipada' | 'privada' | 'comunitaria'>('publica');
  const [especialidade, setEspecialidade] = useState('');
  const [areaSetorial, setAreaSetorial] = useState<'Educação' | 'Saúde' | 'Infraestruturas' | 'Serviços Municipais' | 'Ambiente' | 'Proteção Civil' | 'Comunidade e Cultura' | 'Pescas e Recursos Marinhos' | 'Energia e Águas'>('Educação');
  const [distrito, setDistrito] = useState('Sede');
  const [bairro, setBairro] = useState('');
  const [rua, setRua] = useState('');
  const [directorNome, setDirectorNome] = useState('');
  const [directorCargo, setDirectorCargo] = useState('Director Geral');
  const [directorFoto, setDirectorFoto] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [horario, setHorario] = useState('');
  const [utentesQtd, setUtentesQtd] = useState<number>(500);
  const [funcionariosQtd, setFuncionariosQtd] = useState<number>(30);
  const [salasQtd, setSalasQtd] = useState<number>(12);
  const [servicosStr, setServicosStr] = useState('');
  const [infraestruturasStr, setInfraestruturasStr] = useState('');
  // 3 Fotografias Oficiais (1 Principal e 2 de Infraestrutura)
  const [foto1, setFoto1] = useState('');
  const [foto2, setFoto2] = useState('');
  const [foto3, setFoto3] = useState('');
  const [foto1Input, setFoto1Input] = useState('');
  const [foto2Input, setFoto2Input] = useState('');
  const [foto3Input, setFoto3Input] = useState('');

  // Anexo PDF Oficial (Opcional)
  const [pdfAnexo, setPdfAnexo] = useState<DocumentoPdfAnexo | null>(null);
  const [pdfErro, setPdfErro] = useState<string | null>(null);

  const loadInstituicoes = async () => {
    try {
      const data = await apiListarInstituicoes();
      if (Array.isArray(data) && data.length > 0) {
        setInstituicoes(data);
        return;
      }
    } catch (err) {
      console.warn('Erro ao consultar /instituicoes.php:', err);
    }
    setInstituicoes(getStoredInstituicoes());
  };

  useEffect(() => {
    loadInstituicoes();

    let unsub = () => {};
    if (!isPhpBackendActive()) {
      try {
        unsub = onSnapshot(collection(db, 'instituicoes'), (snapshot) => {
          if (!snapshot.empty) {
            const remoteList = snapshot.docs.map(docSnap => ({
              id: docSnap.id,
              ...docSnap.data()
            } as InstituicaoMunicipal));

            const localList = getStoredInstituicoes();
            const map = new Map<string, InstituicaoMunicipal>();
            remoteList.forEach(i => map.set(i.id, i));
            localList.forEach(i => {
              if (!map.has(i.id)) map.set(i.id, i);
            });
            const merged = Array.from(map.values());
            setInstituicoes(merged);
            saveInstituicoesList(merged);
          }
        }, (err) => console.warn('Erro ao escutar instituições em tempo real:', err));
      } catch {}
    }

    const handleInstChange = () => {
      setInstituicoes(getStoredInstituicoes());
    };
    window.addEventListener('municipal_instituicoes_changed', handleInstChange);

    return () => {
      unsub();
      window.removeEventListener('municipal_instituicoes_changed', handleInstChange);
    };
  }, []);

  const handleOpenNew = () => {
    setEditingInst(null);
    setNome('');
    setSigla('');
    
    // Configura valores padrão consoante a Direção Municipal atribuída ao Gestor
    let defaultCat: CategoriaInstituicao = 'escola';
    let defaultArea: 'Educação' | 'Saúde' | 'Infraestruturas' | 'Serviços Municipais' | 'Ambiente' | 'Proteção Civil' | 'Comunidade e Cultura' | 'Pescas e Recursos Marinhos' | 'Energia e Águas' = 'Educação';
    let defaultEspecialidade = 'Ensino Geral';

    const dir = (userDirecaoId || '').toLowerCase().trim();
    if (dir === 'educacao' || dir === 'dmed' || dir === 'dme') {
      defaultCat = 'escola';
      defaultArea = 'Educação';
      defaultEspecialidade = 'Ensino Primário';
    } else if (dir === 'saude' || dir === 'dms') {
      defaultCat = 'hospital';
      defaultArea = 'Saúde';
      defaultEspecialidade = 'Atenção Sanitária & Geral';
    } else if (dir === 'transportes' || dir === 'dmttm') {
      defaultCat = 'transporte';
      defaultArea = 'Serviços Municipais';
      defaultEspecialidade = 'Transporte Urbano & Mobilidade';
    } else if (dir === 'promocao' || dir === 'dmpdei') {
      defaultCat = 'mercado';
      defaultArea = 'Serviços Municipais';
      defaultEspecialidade = 'Comércio & Mercados Municipais';
    } else if (dir === 'fiscalizacao' || dir === 'dmf') {
      defaultCat = 'fiscalizacao';
      defaultArea = 'Proteção Civil';
      defaultEspecialidade = 'Fiscalização & Posturas Municipais';
    } else if (dir === 'agricultura' || dir === 'dmapp') {
      defaultCat = 'cooperativa';
      defaultArea = 'Ambiente';
      defaultEspecialidade = 'Fomento Agrícola & Pescas';
    } else if (dir === 'social' || dir === 'dmasctjd') {
      defaultCat = 'social';
      defaultArea = 'Comunidade e Cultura';
      defaultEspecialidade = 'Ação Social, Juventude & Cultura';
    } else if (dir === 'obras' || dir === 'dmiuh') {
      defaultCat = 'infraestruturas';
      defaultArea = 'Infraestruturas';
      defaultEspecialidade = 'Infraestruturas & Obras';
    } else if (dir === 'energia' || dir === 'dmea') {
      defaultCat = 'ende';
      defaultArea = 'Energia e Águas';
      defaultEspecialidade = 'Redes de Energia e Abastecimento de Água';
    }

    setCategoria(defaultCat);
    setTipoGestao('publica');
    setEspecialidade(defaultEspecialidade);
    setAreaSetorial(defaultArea);
    setDistrito('Sede');
    setBairro('');
    setRua('');
    setDirectorNome('');
    setDirectorCargo('Director Geral');
    setDirectorFoto(getDefaultDirectorPhoto(0));
    setTelefone('+244 923 000 000');
    setEmail('contato@cacuaco.gov.ao');
    setHorario('07:30 - 15:30');
    setUtentesQtd(500);
    setFuncionariosQtd(25);
    setSalasQtd(10);
    setServicosStr('Serviços Administrativos, Atendimento ao Público');
    setInfraestruturasStr('Salas Climatizadas, Rampa de Acessibilidade, Recepção');
    const defaultPhotos = getDefaultCategoryPhotos(defaultCat);
    setFoto1(defaultPhotos[0] || '');
    setFoto2(defaultPhotos[1] || '');
    setFoto3(defaultPhotos[2] || '');
    setFoto1Input('');
    setFoto2Input('');
    setFoto3Input('');
    setPdfAnexo(null);
    setPdfErro(null);
    setIsModalViewOnly(false);
    setShowModalForm(true);
  };

  const handleOpenEdit = (inst: InstituicaoMunicipal) => {
    setEditingInst(inst);
    setIsModalViewOnly(!canModifyThisInst(inst));
    setNome(inst.nome);
    setSigla(inst.sigla || '');
    setCategoria(inst.categoria);
    setTipoGestao(inst.tipo_gestao);
    setEspecialidade(inst.nivel_ensino_ou_especialidade || '');
    setAreaSetorial(inst.area_setorial || 'Educação');
    setDistrito(inst.localizacao.distrito);
    setBairro(inst.localizacao.bairro);
    setRua(inst.localizacao.rua);
    setDirectorNome(inst.coordenadores[0]?.nome || '');
    setDirectorCargo(inst.coordenadores[0]?.cargo || 'Director');
    setDirectorFoto(inst.coordenadores[0]?.foto || getDefaultDirectorPhoto(0));
    setTelefone(inst.contactos.telefone);
    setEmail(inst.contactos.email);
    setHorario(inst.contactos.horario_atendimento);
    setUtentesQtd(inst.estatisticas.utentes_alunos_qtd);
    setFuncionariosQtd(inst.estatisticas.funcionarios_qtd);
    setSalasQtd(inst.estatisticas.salas_ou_leitos_qtd);
    setServicosStr(inst.cursos_ou_servicos.join(', '));
    setInfraestruturasStr(inst.infraestruturas.join(', '));
    const defPhotos = getDefaultCategoryPhotos(inst.categoria);
    const existingPhotos = inst.imagens && inst.imagens.length >= 3 
      ? inst.imagens 
      : inst.imagens && inst.imagens.length === 2 
      ? [inst.imagens[0], inst.imagens[1], defPhotos[2]] 
      : defPhotos;
    setFoto1(existingPhotos[0] || '');
    setFoto2(existingPhotos[1] || '');
    setFoto3(existingPhotos[2] || '');
    setFoto1Input('');
    setFoto2Input('');
    setFoto3Input('');
    setPdfAnexo(inst.documento_pdf || null);
    setPdfErro(null);
    setShowModalForm(true);
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPdfErro(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setPdfErro('Apenas ficheiros no formato PDF (.pdf) são aceites.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setPdfErro('O documento excede o tamanho limite permitido de 15 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      const tamanho = file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;
      const docId = `inst-doc-${Date.now()}`;
      setPdfAnexo({
        id: docId,
        nome: file.name,
        tamanho,
        dataUrl
      });

      try {
        const { salvarAnexoNoStorage } = await import('../../utils/attachmentStorage');
        await salvarAnexoNoStorage({
          id: docId,
          nome: file.name,
          tamanho,
          tamanhoBytes: file.size,
          tipoMime: 'application/pdf',
          dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT'),
          origem: 'admin_instituicoes'
        });
      } catch (e) {
        console.warn('Aviso ao persistir anexo em instituicoes:', e);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFotoSlotUpload = async (slot: 1 | 2 | 3, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      // Otimização e compressão para WebP leve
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
    const defaultPhotos = getDefaultCategoryPhotos(categoria);
    setFoto1(defaultPhotos[0] || '');
    setFoto2(defaultPhotos[1] || '');
    setFoto3(defaultPhotos[2] || '');
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;

    if (!editingInst && !canRegisterInstituicao) {
      onShowFeedback('Ação Bloqueada: O cadastro de novas instituições municipais é de competência exclusiva do Gestor de Direção e Administradores.');
      return;
    }

    // Fotografias de infraestrutura (1 principal + 2 de infraestrutura)
    const defaultPhotos = getDefaultCategoryPhotos(categoria);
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

    const directorFotoFinal = directorFoto.trim() || getDefaultDirectorPhoto(0);
    const directorNomeFinal = directorNome.trim() || 'Director da Instituição';
    const directorCargoFinal = directorCargo.trim() || 'Director Geral';

    // Coordenador de Instituição tem plena competência para manter atualizada a ficha, fotos e dados da instituição que lhe foi atribuída
    const isApprovalRequired = ['operador_institucional', 'operador'].includes(userRole);
    const initialApprovalStatus: ApprovalStatus = isApprovalRequired ? 'Pendente' : 'Publicado';

    const novaInst: InstituicaoMunicipal = {
      id: editingInst ? editingInst.id : `inst-${categoria}-${Date.now()}`,
      categoria,
      nome,
      sigla,
      tipo_gestao: tipoGestao,
      nivel_ensino_ou_especialidade: especialidade,
      area_setorial: areaSetorial,
      direcao_id: userDirecaoId || editingInst?.direcao_id,
      direcao_nome: userAreaSetorial || editingInst?.direcao_nome,
      localizacao: {
        distrito,
        bairro,
        rua
      },
      director: {
        nome: directorNomeFinal,
        cargo: directorCargoFinal,
        fotoUrl: directorFotoFinal,
        foto: directorFotoFinal
      },
      responsavelNome: directorNomeFinal,
      responsavelCargo: directorCargoFinal,
      fotoUrl: directorFotoFinal,
      coordenadores: [
        {
          cargo: directorCargoFinal,
          nome: directorNomeFinal,
          foto: directorFotoFinal,
          estado: 'Em Exercício de Funções'
        }
      ],
      cursos_ou_servicos: servicosStr.split(',').map(s => s.trim()).filter(Boolean),
      infraestruturas: infraestruturasStr.split(',').map(s => s.trim()).filter(Boolean),
      estatisticas: {
        utentes_alunos_qtd: Number(utentesQtd),
        funcionarios_qtd: Number(funcionariosQtd),
        salas_ou_leitos_qtd: Number(salasQtd)
      },
      contactos: {
        telefone,
        email,
        horario_atendimento: horario
      },
      imagens: fotosFinais,
      documento_pdf: pdfAnexo || undefined,
      status_operacional: editingInst ? editingInst.status_operacional : 'Ativa',
      approval_status: editingInst ? (editingInst.approval_status === 'Publicado' ? 'Publicado' : (isApprovalRequired ? 'Pendente' : 'Publicado')) : initialApprovalStatus,
      submetido_por: userEmail,
      aprovado_por: isApprovalRequired ? undefined : 'Administrador/Gestor Setorial',
      data_ultima_modificacao: new Date().toISOString().split('T')[0]
    };

    let updatedList: InstituicaoMunicipal[];
    if (editingInst) {
      updatedList = instituicoes.map(item => item.id === editingInst.id ? novaInst : item);
    } else {
      updatedList = [novaInst, ...instituicoes];
    }

    setInstituicoes(updatedList);
    saveInstituicoesList(updatedList);
    apiData.saveInstituicao(novaInst).then(() => {
      loadInstituicoes();
    }).catch(e => console.warn('Erro ao guardar instituição via apiData:', e));

    if (!editingInst) {
      const prot = addProtocolo({
        servicoId: 'cadastro-instituicao',
        servicoNome: `Registo de Instituição (${categoria})`,
        tipo: 'cadastro_direto',
        categoria: areaSetorial || userAreaSetorial || 'Administração Geral',
        direcaoDestino: userDirecaoId || 'educacao',
        statusInicial: isApprovalRequired ? 'Em análise' : 'Concluído',
        skipComunicado: !isApprovalRequired,
        cidadaoNome: directorNomeFinal,
        cidadaoTelefone: telefone || '+244 923 000 000',
        cidadaoEmail: email || userEmail,
        distrito: distrito || 'Cacuaco Sede',
        bairro: bairro || 'Vila Sede',
        assunto: `Cadastro de Instituição: ${nome}`,
        mensagem: `Registo de instituição "${nome}" (${categoria}) sob responsabilidade de ${directorNomeFinal}.`,
        dadosCriacaoEntidade: {
          tipoEntidade: (categoria as any) || 'outra',
          nomeEntidade: nome,
          sigla: sigla || undefined,
          tipoGestao: tipoGestao === 'comunitaria' ? 'privada' : tipoGestao,
          categoria: especialidade || categoria,
          distrito: distrito || 'Cacuaco Sede',
          bairro: bairro || 'Vila Sede',
          rua: rua || 'Via Principal',
          responsavelNome: directorNomeFinal,
          responsavelCargo: directorCargoFinal,
          responsavelFoto: directorFotoFinal,
          director: {
            nome: directorNomeFinal,
            cargo: directorCargoFinal,
            fotoUrl: directorFotoFinal,
            foto: directorFotoFinal
          },
          telefone: telefone || '+244 923 000 000',
          email: email || userEmail,
          capacidadeQtd: Number(utentesQtd) || 0,
          cursosOuServicos: novaInst.cursos_ou_servicos,
          infraestruturas: novaInst.infraestruturas,
          turnosOuHorario: horario ? [horario] : undefined,
          foto_url: fotosFinais[0],
          imagens: fotosFinais,
          documentoPdf: pdfAnexo ? {
            id: pdfAnexo.id,
            nome: pdfAnexo.nome,
            tamanho: pdfAnexo.tamanho,
            dataUrl: pdfAnexo.dataUrl
          } : undefined
        }
      });
      setProtocoloGerado(prot);
    }

    setShowModalForm(false);

    if (isApprovalRequired) {
      onShowFeedback(`Submetido com sucesso! A alteração em "${nome}" aguarda aprovação pelo Gestor Institucional.`);
    } else {
      onShowFeedback(`Instituição "${nome}" guardada e publicada com sucesso!`);
    }
  };

  const handleApprove = (id: string, nomeInst: string) => {
    const updated = instituicoes.map(item => {
      if (item.id === id) {
        return {
          ...item,
          approval_status: 'Publicado' as ApprovalStatus,
          aprovado_por: userEmail,
          data_ultima_modificacao: new Date().toISOString().split('T')[0]
        };
      }
      return item;
    });
    setInstituicoes(updated);
    saveInstituicoesList(updated);
    const target = updated.find(i => i.id === id);
    if (target) {
      apiData.saveInstituicao(target).catch(e => console.warn('Erro ao aprovar via apiData:', e));
    }
    onShowFeedback(`Aprovação efetuada! "${nomeInst}" encontra-se agora PUBLICADA no portal público.`);
  };

  const handleReject = (id: string, nomeInst: string) => {
    const obs = prompt(`Indique o motivo da rejeição/devolução de "${nomeInst}":`);
    if (obs !== null) {
      const updated = instituicoes.map(item => {
        if (item.id === id) {
          return {
            ...item,
            approval_status: 'Rejeitado' as ApprovalStatus,
            observacoes_revisao: obs,
            data_ultima_modificacao: new Date().toISOString().split('T')[0]
          };
        }
        return item;
      });
      setInstituicoes(updated);
      saveInstituicoesList(updated);
      const target = updated.find(i => i.id === id);
      if (target) {
        apiData.saveInstituicao(target).catch(e => console.warn('Erro ao rejeitar via apiData:', e));
      }
      onShowFeedback(`Registo de "${nomeInst}" rejeitado/devolvido para revisão com observação.`);
    }
  };

  const handleDelete = (id: string, nomeInst: string) => {
    if (isCoordinator) {
      alert('AÇÃO BLOQUEADA: O Coordenador de Instituição não possui permissão para eliminar instituições. Apenas o Gestor de Direção tem esta competência.');
      return;
    }
    if (confirm(`Tem a certeza que deseja remover/eliminar definitivamente a instituição "${nomeInst}"?`)) {
      const updated = instituicoes.filter(i => i.id !== id);
      setInstituicoes(updated);
      saveInstituicoesList(updated);
      apiData.deleteInstituicao(id)
        .then(() => onShowFeedback(`Instituição "${nomeInst}" removida com sucesso.`))
        .catch(e => console.warn('Erro ao eliminar via apiData:', e));
    }
  };

  const handleToggleStatus = (inst: InstituicaoMunicipal) => {
    if (isCoordinator) {
      alert('AÇÃO BLOQUEADA: O Coordenador de Instituição não tem poder para desativar ou ativar instituições. O único que pode desativar ou reativar as instituições da Direção é o respetivo Gestor de Direção.');
      return;
    }
    const novoStatus = inst.status_operacional === 'Inativa' ? 'Ativa' : 'Inativa';
    const updated = instituicoes.map(i => i.id === inst.id ? { ...i, status_operacional: novoStatus as any } : i);
    setInstituicoes(updated);
    saveInstituicoesList(updated);
    const target = updated.find(i => i.id === inst.id);
    if (target) {
      apiData.saveInstituicao(target)
        .then(() => onShowFeedback(`Estado da instituição "${inst.nome}" alterado para ${novoStatus}.`))
        .catch(e => console.warn('Erro ao atualizar status via apiData:', e));
    }
  };

  // Poder exclusivo do Gestor de Direção: Desativar ou Ativar TODAS as instituições da Direção
  const handleToggleAllDirecaoStatus = (novoStatus: 'Ativa' | 'Inativa') => {
    if (!isGestorDirecao) {
      alert('AÇÃO BLOQUEADA: Apenas o Gestor de Direção possui poder para desativar ou reativar todas as instituições da sua tutela.');
      return;
    }
    const acaoTexto = novoStatus === 'Inativa' ? 'DESATIVAR TODAS' : 'ATIVAR TODAS';
    const confirmMsg = novoStatus === 'Inativa'
      ? `PODER DE TUTELA DA DIREÇÃO MUNICIPAL:\n\nDeseja realmente DESATIVAR todas as instituições subordinadas à sua Direção Municipal no portal?\n\nElas ficarão com status Inativo e não estarão visíveis como ativas no portal para os munícipes.`
      : `PODER DE TUTELA DA DIREÇÃO MUNICIPAL:\n\nDeseja ATIVAR todas as instituições subordinadas à sua Direção Municipal no portal?`;

    if (!confirm(confirmMsg)) return;

    const idsAfetados: string[] = [];
    const updated = instituicoes.map(item => {
      if (canModifyThisInst(item)) {
        idsAfetados.push(item.id);
        return {
          ...item,
          status_operacional: novoStatus as any,
          data_ultima_modificacao: new Date().toISOString().split('T')[0]
        };
      }
      return item;
    });

    setInstituicoes(updated);
    saveInstituicoesList(updated);

    idsAfetados.forEach(id => {
      const target = updated.find(i => i.id === id);
      if (target) {
        apiData.saveInstituicao(target).catch(() => {});
      }
    });

    onShowFeedback(`Operação concluída! ${idsAfetados.length} instituições da sua Direção foram ${novoStatus === 'Inativa' ? 'DESATIVADAS' : 'ATIVADAS'} com sucesso.`);
  };

  // Filtros
  const filteredList = instituicoes.filter(item => {
    // Se for Coordenador de Instituição, filtra exclusivamente as suas instituições atribuídas ou da sua Direção
    if (isCoordinator) {
      if (userInstituicoesIds && userInstituicoesIds.length > 0) {
        const isAssigned = userInstituicoesIds.some(assignedId => {
          const aClean = assignedId.toLowerCase().trim();
          const itemId = (item.id || '').toLowerCase().trim();
          const itemNome = (item.nome || '').toLowerCase().trim();
          return itemId === aClean || itemNome === aClean || itemNome.includes(aClean) || aClean.includes(itemId);
        });
        if (!isAssigned) return false;
      } else if (userInstituicaoDesignada) {
        const aClean = userInstituicaoDesignada.toLowerCase().trim();
        const itemId = (item.id || '').toLowerCase().trim();
        const itemNome = (item.nome || '').toLowerCase().trim();
        const isAssigned = itemId === aClean || itemNome === aClean || itemNome.includes(aClean) || aClean.includes(itemId);
        if (!isAssigned) return false;
      } else if (userDirecaoId) {
        const dir = userDirecaoId.toLowerCase().trim();
        const instDir = (item.direcao_id || '').toLowerCase().trim();
        const instCat = (item.categoria || '').toLowerCase().trim();
        const instArea = (item.area_setorial || '').toLowerCase().trim();

        let isMatchDirection = false;
        if (instDir) {
          isMatchDirection = instDir === dir || (dir === 'educacao' && (instDir === 'dme' || instDir === 'dmed')) || (dir === 'saude' && instDir === 'dms');
        }
        if (!isMatchDirection) {
          if ((dir === 'educacao' || dir === 'dme' || dir === 'dmed') && (instCat === 'escola' || instArea.includes('educa'))) isMatchDirection = true;
          else if ((dir === 'saude' || dir === 'dms') && (instCat === 'hospital' || instCat === 'centro_saude' || instCat === 'posto_saude' || instArea.includes('saúd') || instArea.includes('saud'))) isMatchDirection = true;
          else if ((dir === 'transportes' || dir === 'dmttm') && (instCat === 'transporte' || instArea.includes('transp') || instArea.includes('serviço'))) isMatchDirection = true;
          else if ((dir === 'promocao' || dir === 'dmpdei') && (instCat === 'mercado' || instCat === 'cantina' || instCat === 'armazem' || instCat === 'loja' || instArea.includes('comérc') || instArea.includes('comerc'))) isMatchDirection = true;
          else if ((dir === 'fiscalizacao' || dir === 'dmf') && (instCat === 'fiscalizacao' || instArea.includes('proteç') || instArea.includes('protec'))) isMatchDirection = true;
          else if ((dir === 'agricultura' || dir === 'dmapp') && (instCat === 'cooperativa' || instCat === 'pesca' || instArea.includes('agri') || instArea.includes('pesca'))) isMatchDirection = true;
          else if ((dir === 'social' || dir === 'dmasctjd') && (instCat === 'social' || instCat === 'cultura' || instArea.includes('comunid') || instArea.includes('cultur'))) isMatchDirection = true;
          else if ((dir === 'obras' || dir === 'dmiuh') && (instCat === 'infraestruturas' || instArea.includes('infra'))) isMatchDirection = true;
          else if ((dir === 'energia' || dir === 'dmea') && (instCat === 'ende' || instCat === 'energia' || instArea.includes('energia') || instArea.includes('água') || instArea.includes('agua'))) isMatchDirection = true;
        }
        if (!isMatchDirection) return false;
      }
    }

    // Se for Gestor de Direção com direção atribuída e estiver na aba "Todas as Categorias", filtra as instituições da sua direção
    if (isGestorDirecao && userDirecaoId && categoriaAtiva === 'todas') {
      const dir = userDirecaoId.toLowerCase().trim();
      const instDir = (item.direcao_id || '').toLowerCase().trim();
      const instCat = (item.categoria || '').toLowerCase().trim();
      const instArea = (item.area_setorial || '').toLowerCase().trim();

      let isMatchDirection = false;
      if (instDir) {
        isMatchDirection = instDir === dir || (dir === 'educacao' && (instDir === 'dme' || instDir === 'dmed')) || (dir === 'saude' && instDir === 'dms');
      }
      if (!isMatchDirection) {
        if ((dir === 'educacao' || dir === 'dme' || dir === 'dmed') && (instCat === 'escola' || instArea.includes('educa'))) isMatchDirection = true;
        else if ((dir === 'saude' || dir === 'dms') && (instCat === 'hospital' || instCat === 'centro_saude' || instCat === 'posto_saude' || instArea.includes('saúd') || instArea.includes('saud'))) isMatchDirection = true;
        else if ((dir === 'transportes' || dir === 'dmttm') && (instCat === 'transporte' || instArea.includes('transp') || instArea.includes('serviço'))) isMatchDirection = true;
        else if ((dir === 'promocao' || dir === 'dmpdei') && (instCat === 'mercado' || instCat === 'cantina' || instCat === 'armazem' || instCat === 'loja' || instArea.includes('comérc') || instArea.includes('comerc'))) isMatchDirection = true;
        else if ((dir === 'fiscalizacao' || dir === 'dmf') && (instCat === 'fiscalizacao' || instArea.includes('proteç') || instArea.includes('protec'))) isMatchDirection = true;
        else if ((dir === 'agricultura' || dir === 'dmapp') && (instCat === 'cooperativa' || instCat === 'pesca' || instArea.includes('agri') || instArea.includes('pesca'))) isMatchDirection = true;
        else if ((dir === 'social' || dir === 'dmasctjd') && (instCat === 'social' || instCat === 'cultura' || instArea.includes('comunid') || instArea.includes('cultur'))) isMatchDirection = true;
        else if ((dir === 'obras' || dir === 'dmiuh') && (instCat === 'infraestruturas' || instArea.includes('infra'))) isMatchDirection = true;
        else if ((dir === 'energia' || dir === 'dmea') && (instCat === 'ende' || instCat === 'energia' || instArea.includes('energia') || instArea.includes('água') || instArea.includes('agua'))) isMatchDirection = true;
      }
      if (!isMatchDirection) return false;
    }

    const matchesCat = categoriaAtiva === 'todas' || item.categoria === categoriaAtiva;
    const matchesApproval = filtroStatusApproval === 'todos' || item.approval_status === filtroStatusApproval;
    const matchesSearch = item.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.localizacao.distrito.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (item.coordenadores[0]?.nome || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesApproval && matchesSearch;
  });

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: instituicoesPaginadas,
    startIndex,
    endIndex
  } = usePagination(filteredList, { initialPageSize: 9 });

  const getCategoriaIcon = (cat: CategoriaInstituicao) => {
    switch (cat) {
      case 'escola': return <GraduationCap className="w-4 h-4 text-blue-600" />;
      case 'hospital': case 'centro_saude': case 'posto_saude': return <Cross className="w-4 h-4 text-emerald-600" />;
      case 'mercado': return <Store className="w-4 h-4 text-amber-600" />;
      case 'cantina': return <Utensils className="w-4 h-4 text-purple-600" />;
      case 'armazem': return <Warehouse className="w-4 h-4 text-slate-600" />;
      case 'igreja': return <Church className="w-4 h-4 text-indigo-600" />;
      case 'pesca': return <Fish className="w-4 h-4 text-cyan-600" />;
      case 'ende': case 'energia': return <Zap className="w-4 h-4 text-amber-500" />;
      default: return <Building2 className="w-4 h-4 text-blue-600" />;
    }
  };

  const getApprovalBadge = (status: ApprovalStatus) => {
    switch (status) {
      case 'Publicado':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">Publicado</span>;
      case 'Pendente':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-200 flex items-center gap-1"><Clock className="w-3 h-3" /> Pendente de Aprovação</span>;
      case 'Em_Revisao':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-200">Em Revisão</span>;
      case 'Rejeitado':
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">Devolvido / Rejeitado</span>;
      default:
        return <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-100 text-slate-700">Rascunho</span>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* HEADER DO MÓDULO INSTITUIÇÕES */}
      {/* HEADER DO MÓDULO INSTITUIÇÕES RESPONSIVO */}
      <div className="bg-gradient-to-r from-[#0A2540] to-slate-900 border-l-4 border-amber-400 p-4 sm:p-5 rounded-2xl text-white shadow-md flex flex-col xl:flex-row xl:items-center justify-between gap-4 overflow-hidden">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 sm:w-6 sm:h-6 text-amber-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-black uppercase tracking-wide text-white truncate">
              Módulo Unificado de Instituições Municipais
            </h2>
          </div>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Arquitetura centralizada para gestão de Escolas, Hospitais, Centros de Saúde, Mercados, Cantinas e Armazéns de Cacuaco.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
          <button
            type="button"
            onClick={() => setShowModalComunicado(true)}
            className="px-3.5 py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all shrink-0"
            title="Enviar relatório ou ofício em PDF para a Direção Municipal"
          >
            <Send className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="truncate">Enviar Relatório (PDF)</span>
          </button>

          {canRegisterInstituicao && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="px-3.5 sm:px-4 py-2.5 bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="truncate">Cadastrar Nova Instituição</span>
            </button>
          )}

          {isGestorDirecao && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleToggleAllDirecaoStatus('Inativa')}
                className="px-3 py-2 bg-rose-600/90 hover:bg-rose-700 active:scale-[0.98] text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all border border-rose-400/30 shrink-0"
                title="Desativar todas as instituições da Direção (Poder exclusivo do Gestor de Direção)"
              >
                <PowerOff className="w-3.5 h-3.5 text-rose-200 shrink-0" />
                <span>Desativar Todas</span>
              </button>

              <button
                type="button"
                onClick={() => handleToggleAllDirecaoStatus('Ativa')}
                className="px-3 py-2 bg-emerald-600/90 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all border border-emerald-400/30 shrink-0"
                title="Ativar todas as instituições da Direção (Poder exclusivo do Gestor de Direção)"
              >
                <Power className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                <span>Ativar Todas</span>
              </button>

              <span className="text-[10px] sm:text-[11px] font-bold text-amber-300 bg-white/10 border border-white/20 px-2.5 sm:px-3 py-2 rounded-xl flex items-center gap-1.5 shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Poder de Tutela</span>
              </span>
            </div>
          )}

          {!canRegisterInstituicao && (
            <span className="text-[11px] font-bold text-slate-300 bg-white/10 border border-white/20 px-3 py-2 rounded-xl flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Modo Consulta</span>
            </span>
          )}
        </div>
      </div>

      {/* SELEÇÃO DE CATEGORIAS DE INSTITUIÇÕES */}
      <div className="bg-white p-3 border border-slate-200 rounded-2xl shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 border-b border-slate-100 pb-2">
          <span className="uppercase text-[11px] text-slate-500 font-extrabold flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-600" /> Categoria Institucional
          </span>
          <span className="text-[10px] text-slate-500 font-mono">Total: {filteredList.length} cadastros</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'todas', label: 'Todas as Categorias', count: instituicoes.length, icon: Building2 },
            { id: 'escola', label: 'Escolas & Institutos', count: instituicoes.filter(i => i.categoria === 'escola').length, icon: GraduationCap },
            { id: 'hospital', label: 'Hospitais', count: instituicoes.filter(i => i.categoria === 'hospital').length, icon: Cross },
            { id: 'centro_saude', label: 'Centros de Saúde', count: instituicoes.filter(i => i.categoria === 'centro_saude').length, icon: Cross },
            { id: 'mercado', label: 'Mercados', count: instituicoes.filter(i => i.categoria === 'mercado').length, icon: Store },
            { id: 'cantina', label: 'Cantinas & Refeitórios', count: instituicoes.filter(i => i.categoria === 'cantina').length, icon: Utensils },
            { id: 'armazem', label: 'Armazéns', count: instituicoes.filter(i => i.categoria === 'armazem').length, icon: Warehouse },
            { id: 'igreja', label: 'Igrejas', count: instituicoes.filter(i => i.categoria === 'igreja').length, icon: Church },
            { id: 'pesca', label: 'Sector da Pesca', count: instituicoes.filter(i => i.categoria === 'pesca').length, icon: Fish },
            { id: 'ende', label: 'Agentes ENDE / Energia', count: instituicoes.filter(i => i.categoria === 'ende' || (i as any).categoria === 'energia').length, icon: Zap },
          ].map((cat) => {
            const Icon = cat.icon;
            const isSelected = categoriaAtiva === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategoriaAtiva(cat.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  isSelected 
                    ? 'bg-[#1054A3] text-white shadow-xs' 
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-300' : 'text-slate-500'}`} />
                <span>{cat.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-200 text-slate-700'}`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* BARRA DE PESQUISA E FILTRO DE APROVAÇÃO WORKFLOW */}
      <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-96">
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar instituição, distrito ou responsável..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-600 focus:bg-white"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-[11px] font-extrabold uppercase text-slate-600 whitespace-nowrap">Status Aprovação:</span>
          <select 
            value={filtroStatusApproval}
            onChange={(e) => setFiltroStatusApproval(e.target.value)}
            className="text-xs p-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none"
          >
            <option value="todos">Todos os Estados</option>
            <option value="Publicado">Publicados</option>
            <option value="Pendente">Pendentes de Aprovação</option>
            <option value="Em_Revisao">Em Revisão</option>
            <option value="Rejeitado">Devolvidos / Rejeitados</option>
          </select>
        </div>
      </div>

      {/* FORMULÁRIO MODAL DE CADASTRO/EDIÇÃO RESPONSIVO */}
      {showModalForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[92vh] sm:max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
            <div className="flex justify-between items-center px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-white shrink-0 sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#1054A3]" />
                <h3 className="text-xs sm:text-sm font-black text-[#1054A3] uppercase tracking-wide">
                  {(isModalViewOnly || isEffectiveReadOnly)
                    ? `Consultar Ficha: ${editingInst?.nome || 'Instituição'}`
                    : editingInst 
                      ? `Editar / Retificar Registo: ${editingInst.nome}` 
                      : 'Cadastrar Nova Instituição Municipal'}
                </h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowModalForm(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="flex flex-col flex-1 overflow-hidden min-h-0">
              <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Nome Oficial da Instituição *</label>
              <input 
                type="text" 
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Instituto Técnico Médio / Hospital Municipal..."
                required
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Designação Curta / Identificador</label>
              <input 
                type="text" 
                value={sigla}
                onChange={(e) => setSigla(e.target.value)}
                placeholder="Ex: Dom Bosco, Kibando..."
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Categoria de Instituição *</label>
              <select 
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as CategoriaInstituicao)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
              >
                <option value="escola">Escola / Instituto</option>
                <option value="hospital">Hospital</option>
                <option value="centro_saude">Centro de Saúde</option>
                <option value="mercado">Mercado Municipal</option>
                <option value="cantina">Cantina / Refeitório</option>
                <option value="armazem">Armazém Municipal</option>
                <option value="outra">Outra Instalação</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Tipo de Gestão *</label>
              <select 
                value={tipoGestao}
                onChange={(e) => setTipoGestao(e.target.value as any)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
              >
                <option value="publica">Pública Estatal</option>
                <option value="comparticipada">Comparticipada</option>
                <option value="privada">Privada Autorizada</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Área Setorial de Tutela *</label>
              <select 
                value={areaSetorial}
                onChange={(e) => setAreaSetorial(e.target.value as any)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
              >
                <option value="Educação">Educação</option>
                <option value="Saúde">Saúde</option>
                <option value="Infraestruturas">Infraestruturas & Obras</option>
                <option value="Serviços Municipais">Serviços Municipais & Comércio</option>
                <option value="Ambiente">Ambiente & Agricultura</option>
                <option value="Proteção Civil">Proteção Civil & Segurança</option>
              </select>
            </div>

            {categoria === 'escola' && (
              <div className="sm:col-span-3 bg-blue-50/70 p-3 rounded-xl border border-blue-200">
                <label className="block text-[10px] font-extrabold text-[#1054A3] uppercase mb-1">
                  Nível de Ensino da Escola / Instituição *
                </label>
                <select
                  value={especialidade || 'Ensino Primário'}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEspecialidade(val);
                    if (!isNivelComCursos(val)) {
                      setServicosStr('');
                    }
                  }}
                  className="w-full text-xs p-2 bg-white border border-blue-300 rounded-lg font-bold text-slate-800"
                >
                  <option value="Ensino Primário">Ensino Primário (1ª à 6ª Classe)</option>
                  <option value="Ensino Secundário - I Ciclo">Ensino Secundário - I Ciclo (7ª à 9ª Classe)</option>
                  <option value="Ensino Médio / Técnico">Ensino Médio / Técnico-Profissional (10ª à 13ª Classe)</option>
                  <option value="Ensino Superior">Ensino Superior / Licenciatura (Graduação)</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  Cursos habilitados apenas para Ensino Médio ou Superior.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Distrito Urbano *</label>
              <input 
                type="text" 
                value={distrito}
                onChange={(e) => setDistrito(e.target.value)}
                placeholder="Ex: Cacuaco Sede, Kikolo, Mulenvos"
                required
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Bairro *</label>
              <input 
                type="text" 
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                placeholder="Ex: Vila Sede, Bairro Kicolo..."
                required
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Rua / Endereço Completo</label>
              <input 
                type="text" 
                value={rua}
                onChange={(e) => setRua(e.target.value)}
                placeholder="Ex: Avenida Principal, s/n"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-slate-100 pt-3">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Director da Instituição (Nome)</label>
              <input 
                type="text" 
                value={directorNome}
                onChange={(e) => setDirectorNome(e.target.value)}
                placeholder="Ex: Custódio Martins"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Cargo Oficial (Denominação)</label>
              <input 
                type="text" 
                value={directorCargo}
                onChange={(e) => setDirectorCargo(e.target.value)}
                placeholder="Ex: Director da Escola, Director do Hospital"
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <FotoUploadField
              label="Fotografia Oficial do Director / Gestor de Direcção"
              sublabel="Faça upload da fotografia a partir do seu dispositivo (WebP automático) ou insira link URL"
              fotoUrl={directorFoto}
              onChange={(url) => setDirectorFoto(url)}
              preset="perfil"
              variant="avatar"
              placeholderPhoto={getDefaultDirectorPhoto(0)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Telefone Institucional</label>
              <input 
                type="text" 
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">E-mail de Contacto</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Horário de Atendimento</label>
              <input 
                type="text" 
                value={horario}
                onChange={(e) => setHorario(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Qtd Utentes/Alunos</label>
              <input 
                type="number" 
                value={utentesQtd}
                onChange={(e) => setUtentesQtd(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Qtd Funcionários</label>
              <input 
                type="number" 
                value={funcionariosQtd}
                onChange={(e) => setFuncionariosQtd(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Qtd Salas/Leitos/Postos</label>
              <input 
                type="number" 
                value={salasQtd}
                onChange={(e) => setSalasQtd(Number(e.target.value))}
                className="w-full text-xs p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900"
              />
            </div>
          </div>

          <CursoSelectorField
            cursosStr={servicosStr}
            onChange={(val) => setServicosStr(val)}
            nivelEnsino={especialidade || areaSetorial}
            label="Serviços / Cursos e Oferta Formativa"
            sublabel="Para escolas e instituições de ensino, adicione ou selecione os cursos leccionados."
          />

          <div>
            <label className="block text-[10px] font-extrabold text-slate-700 uppercase mb-1">Infraestruturas Disponíveis (Separadas por vírgula)</label>
            <input 
              type="text" 
              value={infraestruturasStr}
              onChange={(e) => setInfraestruturasStr(e.target.value)}
              placeholder="Ex: Laboratório de Informática, Rampa de Acessibilidade, Refeitório..."
              className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl"
            />
          </div>

          {/* FOTOGRAFIAS DA INSTITUIÇÃO (3 FOTOS: 1 PRINCIPAL + 2 DE INFRAESTRUTURA) */}
          <div className="border border-slate-200 bg-slate-50/80 p-4 rounded-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="text-xs font-black text-slate-800 uppercase flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#1054A3]" />
                  <span>Fotografias da Instituição (1 Principal + 2 de Infraestrutura)</span>
                </label>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Permite carregar exatamente 3 fotografias: 1 Principal (Fachada/Exterior) e 2 de Infraestrutura (Pátio, Salas ou Instalações). Faça upload direto do dispositivo ou cole o link.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase flex items-center gap-1 ${
                  foto1 && foto2 && foto3 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                    : foto1 || foto2 || foto3
                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                    : 'bg-slate-200 text-slate-700 border border-slate-300'
                }`}>
                  {foto1 && foto2 && foto3 ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                  <span>{foto1 && foto2 && foto3 ? '3 Fotos Configuradas' : foto1 || foto2 || foto3 ? 'Parcialmente Preenchido' : 'Fotos Padrão (Opcional)'}</span>
                </span>

                <button
                  type="button"
                  onClick={handleRestoreDefaultPhotos}
                  className="text-[10px] font-bold text-[#1054A3] hover:underline bg-white px-2.5 py-1 rounded border border-slate-200 cursor-pointer"
                  title="Preencher com fotos modelo da categoria selecionada"
                >
                  Restaurar Padrão
                </button>
              </div>
            </div>

            {/* Grid dos 3 Slots Dedicados */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* SLOT 1: FOTO PRINCIPAL / FACHADA */}
              <div className={`p-3.5 rounded-xl border transition-all ${
                foto1 ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#1054A3] text-white flex items-center justify-center text-[10px] font-bold">1</span>
                    <span>Foto 1: Principal (Fachada)</span>
                  </span>
                  {foto1 ? (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <Check className="w-3 h-3" /> OK
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                      Opcional
                    </span>
                  )}
                </div>

                <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center mb-2.5">
                  {foto1 ? (
                    <>
                      <img 
                        src={foto1} 
                        alt="Foto Principal" 
                        className="w-full h-full object-cover object-center"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                      <button
                        type="button"
                        onClick={() => handleClearFotoSlot(1)}
                        className="absolute top-2 right-2 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md shadow-md cursor-pointer transition-colors"
                        title="Remover"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center p-3">
                      <ImageIcon className="w-7 h-7 text-slate-300 mx-auto mb-1" />
                      <p className="text-[10px] text-slate-500 font-medium">Sem foto principal</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="w-full py-1.5 px-2.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] border border-blue-200 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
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
                      type="url" 
                      placeholder="Ou URL da foto 1..." 
                      value={foto1Input}
                      onChange={(e) => setFoto1Input(e.target.value)}
                      className="flex-1 text-[10px] p-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyFotoUrl(1)}
                      disabled={!foto1Input.trim()}
                      className="px-2 py-1.5 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              </div>

              {/* SLOT 2: FOTO INFRAESTRUTURA 1 */}
              <div className={`p-3.5 rounded-xl border transition-all ${
                foto2 ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#1054A3] text-white flex items-center justify-center text-[10px] font-bold">2</span>
                    <span>Foto 2: Infraestrutura A</span>
                  </span>
                  {foto2 ? (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <Check className="w-3 h-3" /> OK
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                      Opcional
                    </span>
                  )}
                </div>

                <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center mb-2.5">
                  {foto2 ? (
                    <>
                      <img 
                        src={foto2} 
                        alt="Infraestrutura 1" 
                        className="w-full h-full object-cover object-center"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                      <button
                        type="button"
                        onClick={() => handleClearFotoSlot(2)}
                        className="absolute top-2 right-2 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md shadow-md cursor-pointer transition-colors"
                        title="Remover"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center p-3">
                      <ImageIcon className="w-7 h-7 text-slate-300 mx-auto mb-1" />
                      <p className="text-[10px] text-slate-500 font-medium">Sem foto infra 1</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="w-full py-1.5 px-2.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] border border-blue-200 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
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
                      type="url" 
                      placeholder="Ou URL da foto 2..." 
                      value={foto2Input}
                      onChange={(e) => setFoto2Input(e.target.value)}
                      className="flex-1 text-[10px] p-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyFotoUrl(2)}
                      disabled={!foto2Input.trim()}
                      className="px-2 py-1.5 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              </div>

              {/* SLOT 3: FOTO INFRAESTRUTURA 2 */}
              <div className={`p-3.5 rounded-xl border transition-all ${
                foto3 ? 'bg-white border-slate-200 shadow-xs' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full bg-[#1054A3] text-white flex items-center justify-center text-[10px] font-bold">3</span>
                    <span>Foto 3: Infraestrutura B</span>
                  </span>
                  {foto3 ? (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <Check className="w-3 h-3" /> OK
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600">
                      Opcional
                    </span>
                  )}
                </div>

                <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center mb-2.5">
                  {foto3 ? (
                    <>
                      <img 
                        src={foto3} 
                        alt="Infraestrutura 2" 
                        className="w-full h-full object-cover object-center"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                      <button
                        type="button"
                        onClick={() => handleClearFotoSlot(3)}
                        className="absolute top-2 right-2 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md shadow-md cursor-pointer transition-colors"
                        title="Remover"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center p-3">
                      <ImageIcon className="w-7 h-7 text-slate-300 mx-auto mb-1" />
                      <p className="text-[10px] text-slate-500 font-medium">Sem foto infra 2</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="w-full py-1.5 px-2.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] border border-blue-200 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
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
                      type="url" 
                      placeholder="Ou URL da foto 3..." 
                      value={foto3Input}
                      onChange={(e) => setFoto3Input(e.target.value)}
                      className="flex-1 text-[10px] p-1.5 bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyFotoUrl(3)}
                      disabled={!foto3Input.trim()}
                      className="px-2 py-1.5 bg-slate-800 hover:bg-slate-900 disabled:opacity-40 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                    >
                      Aplicar
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* DOCUMENTO OFICIAL EM PDF (OPCIONAL) */}
          <div className="border border-slate-200 bg-slate-50/70 p-4 rounded-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-100 text-[#1054A3] rounded-lg">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                    Documento Oficial em PDF
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    Alvará, termo de vistoria, certidão ou licença institucional (Formato .PDF, até 15 MB).
                  </p>
                </div>
              </div>
              <span className="self-start sm:self-auto text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 tracking-wider">
                Opcional
              </span>
            </div>

            {pdfErro && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700">
                {pdfErro}
              </div>
            )}

            {!pdfAnexo ? (
              <label className="border-2 border-dashed border-slate-300 hover:border-blue-600 hover:bg-white transition-all rounded-xl p-3 flex flex-col items-center justify-center text-center cursor-pointer group bg-white/60">
                <input 
                  type="file" 
                  accept=".pdf,application/pdf"
                  onChange={handlePdfUpload}
                  className="hidden" 
                />
                <Upload className="w-5 h-5 text-slate-400 group-hover:text-[#1054A3] transition-colors mb-1" />
                <span className="text-xs font-bold text-slate-700 group-hover:text-[#1054A3]">
                  Clique para anexar documento PDF (Opcional)
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5">
                  Não obrigatório — A instituição pode ser salva sem ficheiro PDF.
                </span>
              </label>
            ) : (
              <div className="bg-white border border-emerald-200 rounded-xl p-3 flex items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 bg-emerald-100 text-emerald-800 rounded-lg flex items-center justify-center shrink-0">
                    <FileText className="w-4 h-4 text-emerald-700" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-extrabold text-slate-900 truncate" title={pdfAnexo.nome}>
                        {pdfAnexo.nome}
                      </p>
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 shrink-0">
                        PDF Anexado
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                      Tamanho: {pdfAnexo.tamanho}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={pdfAnexo.dataUrl}
                    download={pdfAnexo.nome}
                    className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
                    title="Descarregar documento PDF"
                  >
                    <FileDown className="w-4 h-4" />
                  </a>
                  {!isEffectiveReadOnly && (
                    <button
                      type="button"
                      onClick={() => setPdfAnexo(null)}
                      className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Remover ficheiro PDF"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

              </div>

              {/* Sticky Footer */}
              <div className="flex items-center justify-end gap-2 px-4 sm:px-6 py-3 border-t border-slate-200 bg-slate-50 shrink-0 sticky bottom-0 z-10">
                <button 
                  type="button" 
                  onClick={() => setShowModalForm(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-xl cursor-pointer"
                >
                  {(isEffectiveReadOnly || isModalViewOnly) ? 'Fechar' : 'Cancelar'}
                </button>
                {!isEffectiveReadOnly && !isModalViewOnly && (
                  <button 
                    type="submit" 
                    className="px-5 py-2 bg-[#1054A3] hover:bg-blue-700 text-white font-bold text-xs rounded-xl cursor-pointer shadow-xs"
                  >
                    Guardar e Processar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LISTAGEM DE INSTITUIÇÕES: CARDS NO CELULAR + TABELA NO DESKTOP */}
      
      {/* 1. VISÃO EM CARTÕES PARA CELULARES (block md:hidden) */}
      <div className="block md:hidden space-y-3">
        {instituicoesPaginadas.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-slate-500 shadow-2xs">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-700 text-xs">Nenhuma instituição cadastrada</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Não foram encontradas instituições municipais com os filtros aplicados.
            </p>
          </div>
        ) : (
          instituicoesPaginadas.map((inst) => {
            const dirNome = inst.director?.nome || inst.responsavelNome || inst.coordenadores?.[0]?.nome || 'Director Nomeado';
            const dirCargo = inst.director?.cargo || inst.responsavelCargo || inst.coordenadores?.[0]?.cargo || 'Director da Instituição';
            const dirFoto = inst.director?.fotoUrl || inst.director?.foto || inst.fotoUrl || inst.coordenadores?.[0]?.foto || getDefaultDirectorPhoto(0);

            return (
              <div key={`m-${inst.id}`} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5 shadow-2xs">
                {/* Header: Imagens e Nome */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="flex -space-x-2 shrink-0 mt-0.5">
                      {(inst.imagens && inst.imagens.length > 0 ? inst.imagens.slice(0, 2) : getDefaultCategoryPhotos(inst.categoria)).map((imgUrl, fIdx) => (
                        <div key={fIdx} className="w-9 h-9 rounded-lg overflow-hidden border-2 border-white shadow-xs bg-slate-200 shrink-0">
                          <img 
                            src={imgUrl} 
                            alt="" 
                            className="w-full h-full object-cover" 
                            onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 leading-snug truncate text-xs">{inst.nome}</h4>
                      <p className="text-[10px] text-slate-500 truncate">{inst.localizacao.distrito} — {inst.localizacao.bairro}</p>
                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-[9px] px-1.5 py-0.2 bg-blue-50 text-blue-800 rounded font-bold uppercase">
                          {inst.tipo_gestao}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded font-bold">
                          {inst.categoria.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {getApprovalBadge(inst.approval_status)}
                    <span className={`block mt-1 text-[9px] font-bold px-1.5 py-0.2 rounded border text-center ${
                      inst.status_operacional === 'Inativa' 
                        ? 'bg-rose-50 text-rose-700 border-rose-200' 
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}>
                      {inst.status_operacional || 'Ativa'}
                    </span>
                  </div>
                </div>

                {/* Director & Estatísticas */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <img src={dirFoto} alt="Director" className="w-7 h-7 rounded-full object-cover border border-slate-300 shrink-0" />
                    <div className="min-w-0">
                      <span className="text-[9px] text-slate-400 font-bold block uppercase truncate">Responsável</span>
                      <p className="font-bold text-slate-800 text-[11px] truncate">{dirNome}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] text-slate-400 font-bold block uppercase">Estatísticas</span>
                    <p className="font-bold text-[#1054A3] text-[11px]">{inst.estatisticas.utentes_alunos_qtd} utentes</p>
                  </div>
                </div>

                {/* Ações no Celular */}
                <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-100 flex-wrap">
                  {canModifyThisInst(inst) ? (
                    <>
                      <button
                        onClick={() => handleOpenEdit(inst)}
                        className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-[#1054A3] rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Editar
                      </button>

                      {canDeactivateInst(inst) && (
                        <button
                          onClick={() => handleToggleStatus(inst)}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-lg cursor-pointer transition-colors ${
                            inst.status_operacional === 'Inativa' 
                              ? 'bg-emerald-100 text-emerald-800' 
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {inst.status_operacional === 'Inativa' ? 'Ativar' : 'Desativar'}
                        </button>
                      )}

                      {canDeleteInst(inst) && (
                        <button
                          onClick={() => handleDelete(inst.id, inst.nome)}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      onClick={() => handleOpenEdit(inst)}
                      className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 rounded-lg text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5 text-blue-700" /> Consultar
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 2. LISTAGEM EM TABELA DE INSTITUIÇÕES PARA COMPUTADORES & TABLETS (hidden md:block) */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl overflow-x-auto shadow-xs w-full max-w-full">
        <table className="w-full text-left border-collapse text-xs min-w-[800px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="p-3">Instituição / Categoria</th>
              <th className="p-3">Localização</th>
              <th className="p-3">Director (Foto & Dados)</th>
              <th className="p-3">Estatísticas</th>
              <th className="p-3">Estado Aprovação</th>
              <th className="p-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {instituicoesPaginadas.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 px-4 text-center">
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Building2 className="w-10 h-10 text-slate-300" />
                    <p className="font-bold text-slate-700 text-sm">Nenhuma instituição cadastrada</p>
                    <p className="text-xs text-slate-500 max-w-sm">
                      Não foram encontradas instituições municipais com os filtros aplicados. Utilize o botão "+ Nova Instituição" para adicionar um novo registo.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              instituicoesPaginadas.map((inst) => (
              <tr key={inst.id} className="hover:bg-slate-50 transition-colors">
                <td className="p-3">
                  <div className="flex items-start gap-2.5">
                    {/* Miniatura de Fotos da Instituição (Mínimo 2 fotos) */}
                    <div className="flex -space-x-2 shrink-0 mt-0.5">
                      {(inst.imagens && inst.imagens.length > 0 ? inst.imagens.slice(0, 2) : getDefaultCategoryPhotos(inst.categoria)).map((imgUrl, fIdx) => (
                        <div key={fIdx} className="w-8 h-8 rounded-lg overflow-hidden border-2 border-white shadow-xs bg-slate-200 shrink-0">
                          <img 
                            src={imgUrl} 
                            alt="" 
                            className="w-full h-full object-cover" 
                            onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                          />
                        </div>
                      ))}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 leading-snug">{inst.nome}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-mono text-slate-500 uppercase font-bold flex items-center gap-1">
                          {getCategoriaIcon(inst.categoria)}
                          <span>{inst.categoria.replace('_', ' ')}</span>
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 bg-blue-50 text-blue-800 rounded font-bold uppercase">
                          {inst.tipo_gestao}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.2 bg-slate-100 text-slate-600 rounded font-bold">
                          {(inst.imagens?.length || 2)} fotos
                        </span>
                        {inst.documento_pdf && (
                          <a
                            href={inst.documento_pdf.dataUrl}
                            download={inst.documento_pdf.nome}
                            className="text-[9px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 rounded font-bold flex items-center gap-1 transition-colors"
                            title={`Descarregar PDF: ${inst.documento_pdf.nome}`}
                          >
                            <FileDown className="w-2.5 h-2.5" />
                            PDF Oficial
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </td>

                <td className="p-3">
                  <p className="font-bold text-slate-800">{inst.localizacao.distrito}</p>
                  <p className="text-[10px] text-slate-500">{inst.localizacao.bairro}</p>
                </td>

                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-200 shrink-0 border border-slate-300">
                      <img 
                        src={inst.director?.fotoUrl || inst.director?.foto || inst.fotoUrl || inst.coordenadores[0]?.foto || getDefaultDirectorPhoto(0)} 
                        alt="Director" 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 leading-tight">{inst.director?.nome || inst.responsavelNome || inst.coordenadores[0]?.nome || 'Director Nomeado'}</p>
                      <p className="text-[10px] text-[#1054A3] font-bold">{inst.director?.cargo || inst.responsavelCargo || inst.coordenadores[0]?.cargo || 'Director da Instituição'}</p>
                    </div>
                  </div>
                </td>

                <td className="p-3 text-[11px]">
                  <p className="font-extrabold text-blue-900">{inst.estatisticas.utentes_alunos_qtd} Utentes/Alunos</p>
                  <p className="text-slate-500 text-[10px]">{inst.estatisticas.funcionarios_qtd} Funcionários</p>
                </td>

                <td className="p-3">
                  {getApprovalBadge(inst.approval_status)}
                  {inst.observacoes_revisao && (
                    <p className="text-[9px] text-rose-700 mt-1 italic max-w-xs truncate" title={inst.observacoes_revisao}>
                      Obs: {inst.observacoes_revisao}
                    </p>
                  )}
                </td>

                <td className="p-3 text-right space-x-1 whitespace-nowrap">
                  {/* Aprovação/Rejeição reservada a Gestores Institucionais (Admins atuam em modo somente leitura nas instituições) */}
                  {!isEffectiveReadOnly && inst.approval_status === 'Pendente' && userRole === 'gestor_institucional' && (
                    <button
                      onClick={() => handleApprove(inst.id, inst.nome)}
                      className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 shadow-xs"
                      title="Aprovar e Publicar"
                    >
                      <Check className="w-3 h-3" /> Aprovar
                    </button>
                  )}

                  {!isEffectiveReadOnly && inst.approval_status === 'Pendente' && userRole === 'gestor_institucional' && (
                    <button
                      onClick={() => handleReject(inst.id, inst.nome)}
                      className="px-2 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                      title="Rejeitar ou Devolver"
                    >
                      <X className="w-3 h-3" /> Devolver
                    </button>
                  )}

                  {canModifyThisInst(inst) ? (
                    <>
                      <button
                        onClick={() => handleOpenEdit(inst)}
                        className="p-1.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] rounded-lg transition-colors cursor-pointer"
                        title="Editar / Retificar Registo da Instituição (Fotos, Informações e Contactos)"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {canDeactivateInst(inst) && (
                        <button
                          onClick={() => handleToggleStatus(inst)}
                          className={`px-2 py-1 text-[10px] font-bold rounded-lg cursor-pointer transition-colors ${
                            inst.status_operacional === 'Inativa' 
                              ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800' 
                              : 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                          }`}
                          title={inst.status_operacional === 'Inativa' ? 'Reativar no Portal (Exclusivo do Gestor de Direção)' : 'Desativar no Portal (Exclusivo do Gestor de Direção)'}
                        >
                          {inst.status_operacional === 'Inativa' ? 'Ativar' : 'Desativar'}
                        </button>
                      )}

                      {canDeleteInst(inst) && (
                        <button
                          onClick={() => handleDelete(inst.id, inst.nome)}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                          title="Eliminar Instituição Definitivamente (Exclusivo do Gestor de Direção)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      onClick={() => handleOpenEdit(inst)}
                      className="px-2 py-1 bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 rounded-lg text-[10px] font-bold cursor-pointer inline-flex items-center gap-1 transition-colors"
                      title="Consultar Ficha da Instituição"
                    >
                      <Eye className="w-3 h-3 text-blue-600" />
                      <span>Consultar Ficha</span>
                    </button>
                  )}
                </td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>

      {filteredList.length > 0 && (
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
            scrollToId="admin-instituicoes-container"
            itemName="instituições"
          />
        </div>
      )}

      {/* Modal de Envio de Comunicado à Direção Municipal com PDF */}
      <ModalEnviarComunicado
        isOpen={showModalComunicado}
        onClose={() => setShowModalComunicado(false)}
        userNome={directorNome || 'Gestor Institucional'}
        userCargo={directorCargo || 'Director da Instituição'}
        userEmail={userEmail}
        userInstituicaoDesignada={nome || ''}
        defaultDirecaoId={
          categoria === 'escola' ? 'educacao' :
          ['hospital', 'centro_saude', 'posto_saude'].includes(categoria) ? 'saude' :
          ['mercado', 'cantina', 'armazem'].includes(categoria) ? 'promocao' :
          categoria === 'pesca' ? 'promocao' :
          'educacao'
        }
        onSuccess={(comunicado) => {
          onShowFeedback(`Relatório/Comunicado "${comunicado.assunto}" com PDF anexado foi enviado com sucesso à ${comunicado.direcaoDestinoNome}!`);
        }}
      />

      <ProtocoloConfirmacaoModal
        protocolo={protocoloGerado}
        titulo="Instituição Registada com Sucesso!"
        subtitulo="O número de protocolo foi emitido imediatamente para acompanhamento e controlo do processo."
        onClose={() => setProtocoloGerado(null)}
      />

    </div>
  );
};
