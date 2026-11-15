import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Plus, MapPin, Phone, Mail, Clock, 
  CheckCircle2, X, FileText, ChevronRight,
  Sparkles, AlertCircle, Copy, Check,
  Upload, Paperclip, Trash2, FileDown,
  Camera, User, Edit3
} from 'lucide-react';
import { 
  DirecaoConfig, 
  DirecaoEntidade, 
  getStoredDirecaoEntidades, 
  saveDirecaoEntidades,
  deleteDirecaoEntidade,
  addDirecaoEntidade,
  getDefaultDirectorPhoto,
  getDefaultDirecaoPhotos
} from '../data/direcoesEntidadesData';
import { 
  addProtocolo, 
  CitizenProtocol, 
  TipoEntidadeCriacao,
  getStoredInstituicoes,
  saveInstituicoesList,
  logAuditEvent,
  addNotification
} from '../data/municipalStore';
import { InstituicaoMunicipal } from '../types';
import { descarregarPdfSeguro, converterProtocoloParaPdfOptions } from '../utils/pdfDocumentGenerator';
import { comprimirArquivoParaDataUrl } from '../utils/imageOptimizer';
import { apiData } from '../services/apiData';
import { usePagination } from '../hooks/usePagination';
import { PaginationControls } from './common/PaginationControls';

interface DirecaoExplorerPadraoProps {
  config: DirecaoConfig;
  userRole?: string;
  isReadOnly?: boolean;
  isPainelAdmin?: boolean;
  userInstituicoesIds?: string[];
  userInstituicaoDesignada?: string;
  onShowFeedback?: (msg: string) => void;
}

export const DirecaoExplorerPadrao: React.FC<DirecaoExplorerPadraoProps> = ({
  config,
  userRole = 'publico',
  isReadOnly = false,
  isPainelAdmin = false,
  userInstituicoesIds = [],
  userInstituicaoDesignada,
  onShowFeedback
}) => {
  const [entidades, setEntidades] = useState<DirecaoEntidade[]>(() => 
    getStoredDirecaoEntidades(config.dirId)
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoria, setActiveCategoria] = useState<string>('todos');
  const [selectedEntidade, setSelectedEntidade] = useState<DirecaoEntidade | null>(null);
  const [detailTab, setDetailTab] = useState<'geral' | 'localizacao' | 'servicos' | 'contatos'>('geral');

  // Modal de Cadastro / Edição e Estados de Confirmação
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEntidade, setEditingEntidade] = useState<DirecaoEntidade | null>(null);
  const [entidadeToDelete, setEntidadeToDelete] = useState<{ id: string; nome: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [protocoloGerado, setProtocoloGerado] = useState<CitizenProtocol | null>(null);
  const [protocoloCopiado, setProtocoloCopiado] = useState(false);

  // RBAC e Permissões de Gestão / Coordenação
  const isManager = isPainelAdmin && !isReadOnly && (
    userRole === 'gestor_direcao' ||
    userRole === 'gestor_institucional' ||
    userRole === 'admin_geral' ||
    userRole === 'admin_auxiliar'
  );
  const isCoordinator = isPainelAdmin && !isReadOnly && (
    userRole === 'coordenador_instituicao' ||
    userRole === 'gestor_instituicao' ||
    userRole === 'operador_institucional' ||
    userRole === 'operador' ||
    userRole === 'director'
  );

  const isAssignedToUser = (entidade: DirecaoEntidade): boolean => {
    const ids = (userInstituicoesIds || []).map(i => i.toLowerCase().trim());
    const designada = (userInstituicaoDesignada || '').toLowerCase().trim();
    const entId = entidade.id.toLowerCase().trim();
    const entNome = entidade.nome.toLowerCase().trim();
    if (ids.includes(entId) || ids.includes(entNome)) return true;
    if (designada && (entId === designada || entNome === designada || entNome.includes(designada) || designada.includes(entNome))) return true;
    return false;
  };

  const canEditEntidade = (entidade: DirecaoEntidade): boolean => {
    if (isManager) return true;
    if (isCoordinator) return isAssignedToUser(entidade);
    return false;
  };

  const canCreate = !isReadOnly && (!isPainelAdmin || isManager);

  const ctaButtonLabel = !isPainelAdmin
    ? config.btnCadastrarLabel
        .replace(/^Cadastrar /i, 'Pedir Registo de ')
        .replace(/^Registar /i, 'Pedir Registo de ')
    : config.btnCadastrarLabel;

  // Form Fields de Cadastro
  const [novoNome, setNovoNome] = useState('');
  const [novaCategoria, setNovaCategoria] = useState(
    config.categorias.find(c => c.id !== 'todos')?.id || 'outro'
  );
  const [novoTipoGestao, setNovoTipoGestao] = useState<'publica' | 'privada' | 'comparticipada' | 'comunitaria'>('privada');
  const [novoDistrito, setNovoDistrito] = useState('Cacuaco Sede');
  const [novoBairro, setNovoBairro] = useState('');
  const [novaRua, setNovaRua] = useState('');
  const [novoResponsavelNome, setNovoResponsavelNome] = useState('');
  const [novoResponsavelCargo, setNovoResponsavelCargo] = useState('Director');
  const [novoDirectorFoto, setNovoDirectorFoto] = useState('');
  const [novaInfraFoto1, setNovaInfraFoto1] = useState('');
  const [novaInfraFoto2, setNovaInfraFoto2] = useState('');
  const [novaInfraFoto3, setNovaInfraFoto3] = useState('');
  const [foto1Input, setFoto1Input] = useState('');
  const [foto2Input, setFoto2Input] = useState('');
  const [foto3Input, setFoto3Input] = useState('');
  const [novoTelefone, setNovoTelefone] = useState('');
  const [novoEmail, setNovoEmail] = useState('');
  const [novoHorario, setNovoHorario] = useState('08:00 - 17:00 (Segunda a Sexta)');
  const [novoIndicadorValor, setNovoIndicadorValor] = useState('10');
  const [novoIndicadorRotulo, setNovoIndicadorRotulo] = useState('Capacidade / Utentes');
  const [novosServicos, setNovosServicos] = useState('');
  const [novasInfraestruturas, setNovasInfraestruturas] = useState('');
  const [novoNifOuAlvara, setNovoNifOuAlvara] = useState('');
  const [novosDetalhes, setNovosDetalhes] = useState('');

  // Anexos PDF Oficiais (Opcional — suporta um ou mais ficheiros)
  const [pdfAnexos, setPdfAnexos] = useState<Array<{ id: string; nome: string; tamanho: string; dataUrl: string }>>([]);
  const [pdfErro, setPdfErro] = useState<string | null>(null);

  const handleFilePdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPdfErro(null);
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length === 0) return;

    const novosAnexos: Array<{ id: string; nome: string; tamanho: string; dataUrl: string }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setPdfErro('Apenas ficheiros no formato PDF (.pdf) são aceites.');
        continue;
      }

      if (file.size > 15 * 1024 * 1024) {
        setPdfErro(`O documento "${file.name}" excede o tamanho limite permitido de 15 MB.`);
        continue;
      }

      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (!dataUrl) continue;

      const tamanhoFormatado = file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;
      const anexoId = `dir-anx-${config.dirId}-${Date.now()}-${i}-${Math.floor(Math.random() * 10000)}`;

      novosAnexos.push({
        id: anexoId,
        nome: file.name,
        tamanho: tamanhoFormatado,
        dataUrl
      });

      try {
        const { salvarAnexoNoStorage } = await import('../utils/attachmentStorage');
        await salvarAnexoNoStorage({
          id: anexoId,
          nome: file.name,
          tamanho: tamanhoFormatado,
          tamanhoBytes: file.size,
          tipoMime: 'application/pdf',
          dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT'),
          origem: config.dirId
        });
      } catch (errStorage) {
        console.warn('Aviso ao guardar anexo na direção:', errStorage);
      }
    }

    if (novosAnexos.length > 0) {
      setPdfAnexos(prev => [...prev, ...novosAnexos]);
    }
    e.target.value = '';
  };

  // Sincronizar dados quando a direção mudar ou houver evento de alteração
  useEffect(() => {
    setEntidades(getStoredDirecaoEntidades(config.dirId));
    setActiveCategoria('todos');
    setSelectedEntidade(null);
    setShowAddModal(false);
    setProtocoloGerado(null);
    setPdfAnexos([]);
    setPdfErro(null);
  }, [config.dirId]);

  useEffect(() => {
    const handleStorageChange = (e: Event) => {
      const custom = e as CustomEvent<{ dirId: string }>;
      if (!custom.detail || custom.detail.dirId === config.dirId) {
        setEntidades(getStoredDirecaoEntidades(config.dirId));
      }
    };
    window.addEventListener('cacuaco_direcao_entidades_changed', handleStorageChange);
    return () => window.removeEventListener('cacuaco_direcao_entidades_changed', handleStorageChange);
  }, [config.dirId]);

  // Filtragem base (Público só vê entidades ativas; Coordenador vê sua instituição)
  const entidadesVisiveis = useMemo(() => {
    let base = entidades;
    if (!isPainelAdmin) {
      base = base.filter(e => e.status !== 'Inativa' && (e.status as string) !== 'Inativo');
    } else if (isCoordinator && ((userInstituicoesIds && userInstituicoesIds.length > 0) || userInstituicaoDesignada)) {
      const assigned = base.filter(isAssignedToUser);
      if (assigned.length > 0) base = assigned;
    }
    return base;
  }, [entidades, isPainelAdmin, isCoordinator, userInstituicoesIds, userInstituicaoDesignada]);

  // Cálculos do Dashboard (Quantidades e Categorias)
  const totalGeral = entidadesVisiveis.length;

  const card2Count = useMemo(() => {
    return entidadesVisiveis.filter(e => config.card2CategoriaFiltro.includes(e.categoria)).length;
  }, [entidadesVisiveis, config.card2CategoriaFiltro]);

  const card3Count = useMemo(() => {
    return entidadesVisiveis.filter(e => config.card3CategoriaFiltro.includes(e.categoria)).length;
  }, [entidadesVisiveis, config.card3CategoriaFiltro]);

  const card4Count = useMemo(() => {
    return entidadesVisiveis.filter(e => config.card4CategoriaFiltro.includes(e.categoria)).length;
  }, [entidadesVisiveis, config.card4CategoriaFiltro]);

  // Contagem por categoria
  const contagemPorCategoria = useMemo(() => {
    const map: Record<string, number> = { todos: totalGeral };
    config.categorias.forEach(cat => {
      if (cat.id !== 'todos') {
        map[cat.id] = entidadesVisiveis.filter(e => e.categoria === cat.id).length;
      }
    });
    return map;
  }, [entidadesVisiveis, config.categorias, totalGeral]);

  // Filtragem da Lista
  const filteredEntidades = useMemo(() => {
    return entidadesVisiveis.filter(entidade => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        entidade.nome.toLowerCase().includes(q) ||
        entidade.bairro.toLowerCase().includes(q) ||
        entidade.distrito.toLowerCase().includes(q) ||
        (entidade.responsavelNome && entidade.responsavelNome.toLowerCase().includes(q)) ||
        (entidade.nifOuAlvara && entidade.nifOuAlvara.toLowerCase().includes(q)) ||
        entidade.servicos.some(s => s.toLowerCase().includes(q));

      const matchesCategoria = activeCategoria === 'todos' || entidade.categoria === activeCategoria;

      return matchesSearch && matchesCategoria;
    });
  }, [entidadesVisiveis, searchQuery, activeCategoria]);

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: entidadesPaginadas,
    startIndex,
    endIndex
  } = usePagination(filteredEntidades, { initialPageSize: 8 });

  const syncToInstituicaoMunicipal = (ent: DirecaoEntidade) => {
    try {
      const insts = getStoredInstituicoes();
      const idx = insts.findIndex(i => i.id === ent.id || i.nome.toLowerCase().trim() === ent.nome.toLowerCase().trim());

      const catMap: Record<string, InstituicaoMunicipal['categoria']> = {
        promocao: (ent.categoria === 'mercado' || ent.categoria === 'cantina' || ent.categoria === 'armazem' || ent.categoria === 'loja' || ent.categoria === 'igreja') ? ent.categoria as any : 'loja',
        social: 'social',
        transportes: 'transporte',
        cultura: 'cultura',
        energia: 'energia',
        infraestruturas: 'infraestruturas',
        agricultura: ent.categoria === 'pesca' ? 'pesca' : 'cooperativa',
        fiscalizacao: 'fiscalizacao'
      };

      const areaMap: Record<string, InstituicaoMunicipal['area_setorial']> = {
        promocao: 'Serviços Municipais',
        social: 'Comunidade e Cultura',
        transportes: 'Serviços Municipais',
        cultura: 'Comunidade e Cultura',
        energia: 'Energia e Águas',
        infraestruturas: 'Infraestruturas',
        agricultura: ent.categoria === 'pesca' ? 'Pescas e Recursos Marinhos' : 'Serviços Municipais',
        fiscalizacao: 'Serviços Municipais'
      };

      const directorObj = {
        nome: ent.director?.nome || ent.responsavelNome || 'Responsável',
        cargo: ent.director?.cargo || ent.responsavelCargo || 'Director',
        fotoUrl: ent.director?.fotoUrl || ent.responsavelFoto || ent.fotoUrl,
        foto: ent.director?.foto || ent.responsavelFoto || ent.fotoUrl
      };

      const mapped: InstituicaoMunicipal = {
        ...(idx !== -1 ? insts[idx] : {}),
        id: ent.id,
        categoria: catMap[config.dirId] || 'outra',
        nome: ent.nome,
        tipo_gestao: (ent.tipoGestao as any) || 'privada',
        nivel_ensino_ou_especialidade: ent.categoriaLabel,
        area_setorial: areaMap[config.dirId] || 'Serviços Municipais',
        direcao_id: config.dirId,
        direcao_nome: config.nomeDirecao,
        localizacao: {
          distrito: ent.distrito,
          bairro: ent.bairro,
          rua: ent.rua || 'Via Principal'
        },
        coordenadores: [
          {
            cargo: directorObj.cargo,
            nome: directorObj.nome,
            estado: 'Em Exercício de Funções',
            foto: directorObj.fotoUrl
          }
        ],
        director: directorObj,
        responsavelNome: directorObj.nome,
        responsavelCargo: directorObj.cargo,
        fotoUrl: directorObj.fotoUrl,
        cursos_ou_servicos: ent.servicos || [],
        infraestruturas: ent.infraestruturas || [],
        estatisticas: {
          utentes_alunos_qtd: Number(String(ent.indicadorPrincipal?.valor || '50').replace(/\D/g, '')) || 50,
          funcionarios_qtd: 10,
          salas_ou_leitos_qtd: 4
        },
        contactos: {
          telefone: ent.telefone || '+244 923 000 000',
          email: ent.email || 'geral@cacuaco.gov.ao',
          horario_atendimento: ent.horario || '08:00 - 17:00'
        },
        foto_url: ent.imagens?.[0] || ent.foto_url || directorObj.fotoUrl,
        imagens: ent.imagens || ent.infrastructurePhotos || [],
        status_operacional: (ent.status === 'Inativa' || (ent.status as string) === 'Inativo') ? 'Inativa' : 'Ativa',
        approval_status: 'Publicado',
        data_ultima_modificacao: new Date().toLocaleString('pt-PT')
      };

      const nextList = idx !== -1
        ? insts.map((item, i) => i === idx ? mapped : item)
        : [mapped, ...insts];
      saveInstituicoesList(nextList);
      apiData.saveInstituicao(mapped).catch(() => {});
    } catch (err) {
      console.warn('Aviso na sincronização de InstituicaoMunicipal:', err);
    }
  };

  const handleInfraFotoUpload = async (slot: 1 | 2 | 3, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setFormError(null);
      const { dataUrl } = await comprimirArquivoParaDataUrl(file, 850, 550, 0.70);
      if (slot === 1) setNovaInfraFoto1(dataUrl);
      else if (slot === 2) setNovaInfraFoto2(dataUrl);
      else setNovaInfraFoto3(dataUrl);
    } catch {
      setFormError('Erro ao processar o ficheiro de imagem selecionado.');
    }
  };

  const handleApplyFotoUrl = (slot: 1 | 2 | 3) => {
    if (slot === 1 && foto1Input.trim()) {
      setNovaInfraFoto1(foto1Input.trim());
      setFoto1Input('');
    } else if (slot === 2 && foto2Input.trim()) {
      setNovaInfraFoto2(foto2Input.trim());
      setFoto2Input('');
    } else if (slot === 3 && foto3Input.trim()) {
      setNovaInfraFoto3(foto3Input.trim());
      setFoto3Input('');
    }
  };

  const handleClearFotoSlot = (slot: 1 | 2 | 3) => {
    if (slot === 1) setNovaInfraFoto1('');
    else if (slot === 2) setNovaInfraFoto2('');
    else setNovaInfraFoto3('');
  };

  const handleRestoreDefaultPhotos = () => {
    const defaultInfraPhotos = getDefaultDirecaoPhotos(novaCategoria, config.dirId);
    setNovaInfraFoto1(defaultInfraPhotos[0] || '');
    setNovaInfraFoto2(defaultInfraPhotos[1] || '');
    setNovaInfraFoto3(defaultInfraPhotos[2] || '');
  };

  const handleOpenEdit = (entidade: DirecaoEntidade, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFormError(null);
    setProtocoloGerado(null);
    setEditingEntidade(entidade);
    setNovoNome(entidade.nome || '');
    setNovaCategoria(entidade.categoria || config.categorias.find(c => c.id !== 'todos')?.id || 'outro');
    setNovoTipoGestao(entidade.tipoGestao || 'privada');
    setNovoDistrito(entidade.distrito || 'Cacuaco Sede');
    setNovoBairro(entidade.bairro || '');
    setNovaRua(entidade.rua || '');
    setNovoResponsavelNome(entidade.director?.nome || entidade.responsavelNome || '');
    setNovoResponsavelCargo(entidade.director?.cargo || entidade.responsavelCargo || 'Director');
    setNovoDirectorFoto(entidade.director?.fotoUrl || entidade.responsavelFoto || entidade.fotoUrl || '');
    const imgs = (entidade.imagens && entidade.imagens.length > 0) ? entidade.imagens : (entidade.infrastructurePhotos || []);
    setNovaInfraFoto1(imgs[0] || '');
    setNovaInfraFoto2(imgs[1] || '');
    setNovaInfraFoto3(imgs[2] || '');
    setNovoTelefone(entidade.telefone || '');
    setNovoEmail(entidade.email || '');
    setNovoHorario(entidade.horario || '08:00 - 17:00 (Segunda a Sexta)');
    setNovoIndicadorValor(String(entidade.indicadorPrincipal?.valor ?? '10'));
    setNovoIndicadorRotulo(entidade.indicadorPrincipal?.rotulo || 'Capacidade / Utentes');
    setNovosServicos((entidade.servicos || []).join('\n'));
    setNovasInfraestruturas((entidade.infraestruturas || []).join('\n'));
    setNovoNifOuAlvara(entidade.nifOuAlvara || '');
    setNovosDetalhes(entidade.detalhesTexto || '');
    setPdfAnexos([]);
    setPdfErro(null);
    setSelectedEntidade(null);
    setShowAddModal(true);
  };

  const handleDeleteEntidade = (id: string, nome: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEntidadeToDelete({ id, nome });
  };

  const confirmDeleteEntidade = async () => {
    if (!entidadeToDelete) return;
    const { id, nome } = entidadeToDelete;
    deleteDirecaoEntidade(config.dirId, id);
    const updated = entidades.filter(item => item.id !== id);
    setEntidades(updated);

    const insts = getStoredInstituicoes();
    if (insts.some(i => i.id === id)) {
      saveInstituicoesList(insts.filter(i => i.id !== id));
    }

    try {
      await apiData.deleteInstituicao(id);
    } catch (err) {
      console.warn('Erro ao eliminar instituição via apiData:', err);
    }

    logAuditEvent({
      utilizadorNome: 'Gestor da Direção',
      utilizadorEmail: 'direcao@cacuaco.gov.ao',
      cargo: config.nomeDirecao,
      acao: 'Eliminação de Instituição',
      modulo: config.nomeDirecao,
      detalhes: `Instituição "${nome}" (${id}) eliminada do catálogo da ${config.nomeDirecao}.`
    });

    if (selectedEntidade?.id === id) {
      setSelectedEntidade(null);
    }
    setEntidadeToDelete(null);
    onShowFeedback?.(`Instituição "${nome}" eliminada do catálogo municipal.`);
  };

  const handleToggleStatusEntidade = async (entidade: DirecaoEntidade, e: React.MouseEvent) => {
    e.stopPropagation();
    const isInactive = entidade.status === 'Inativa' || (entidade.status as string) === 'Inativo';
    const novoStatus = isInactive ? 'Ativo' : 'Inativa';
    const updated = entidades.map(item => item.id === entidade.id ? { ...item, status: novoStatus as any } : item);
    setEntidades(updated);
    saveDirecaoEntidades(config.dirId, updated);
    syncToInstituicaoMunicipal({ ...entidade, status: novoStatus as any });
    onShowFeedback?.(`Estado de "${entidade.nome}" atualizado para ${novoStatus}.`);
  };

  const mapCategoriaParaTipoCriacao = (): TipoEntidadeCriacao => {
    const allowed: TipoEntidadeCriacao[] = [
      'escola', 'hospital', 'centro_saude', 'mercado', 'loja', 'cantina', 'armazem',
      'restaurante', 'empresa', 'igreja', 'transporte', 'paragem', 'terminal', 'rota',
      'transportadora', 'taxi', 'cooperativa', 'fazenda', 'produtor', 'pesca', 'pecuaria',
      'social', 'orfanato', 'lar', 'centro_apoio', 'caridade', 'associacao', 'abrigo',
      'cultura', 'clube', 'campo', 'centro_cultural', 'turismo', 'centro_juvenil',
      'energia', 'chafariz', 'furo', 'reservatorio', 'infraestruturas', 'obra',
      'habitacao', 'espaco_verde', 'saneamento', 'equipamento_urbano', 'fiscalizacao',
      'estabelecimento', 'processo', 'agricultura'
    ];
    if (allowed.includes(novaCategoria as TipoEntidadeCriacao)) {
      return novaCategoria as TipoEntidadeCriacao;
    }
    if (allowed.includes(config.dirId as TipoEntidadeCriacao)) {
      return config.dirId as TipoEntidadeCriacao;
    }
    return 'outro';
  };

  // Submissão do Formulário de Registo / Edição / Pedido Público
  const handleCadastrarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!novoNome.trim()) {
      setFormError('Por favor, informe a Denominação / Nome Oficial da Entidade.');
      return;
    }

    if (!novoResponsavelNome.trim() || !novoTelefone.trim()) {
      setFormError('Por favor, informe o Nome do Responsável e o Telefone Principal.');
      return;
    }

    const catObj = config.categorias.find(c => c.id === novaCategoria);
    const catLabel = catObj ? catObj.singularLabel : novaCategoria;

    const servicosArray = novosServicos
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const infraArray = novasInfraestruturas
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const defaultDirectorImg = getDefaultDirectorPhoto(Date.now() % 6);
    const directorFotoFinal = novoDirectorFoto.trim() || defaultDirectorImg;
    const defaultInfraPhotos = getDefaultDirecaoPhotos(novaCategoria, config.dirId);
    const infraPhotosFinal = [
      novaInfraFoto1.trim() || defaultInfraPhotos[0],
      novaInfraFoto2.trim() || defaultInfraPhotos[1],
      novaInfraFoto3.trim() || defaultInfraPhotos[2] || defaultInfraPhotos[0]
    ];

    const cargoFormatado = novoResponsavelCargo.trim() || `Director de ${catLabel}`;

    // MODO EDIÇÃO (Gestor ou Coordenador autorizado)
    if (editingEntidade) {
      const atualizada: DirecaoEntidade = {
        ...editingEntidade,
        nome: novoNome.trim(),
        categoria: novaCategoria,
        categoriaLabel: catLabel,
        tipoGestao: novoTipoGestao,
        distrito: novoDistrito,
        bairro: novoBairro.trim() || 'Vila Sede',
        rua: novaRua.trim() || undefined,
        responsavelNome: novoResponsavelNome.trim(),
        responsavelCargo: cargoFormatado,
        responsavelFoto: directorFotoFinal,
        fotoUrl: directorFotoFinal,
        director: {
          nome: novoResponsavelNome.trim(),
          cargo: cargoFormatado,
          fotoUrl: directorFotoFinal,
          foto: directorFotoFinal
        },
        telefone: novoTelefone.trim(),
        email: novoEmail.trim() || undefined,
        horario: novoHorario.trim() || '08:00 - 17:00',
        indicadorPrincipal: {
          valor: novoIndicadorValor.trim() || editingEntidade.indicadorPrincipal.valor || 'Ativo',
          rotulo: novoIndicadorRotulo.trim() || editingEntidade.indicadorPrincipal.rotulo || 'Capacidade'
        },
        servicos: servicosArray.length > 0 ? servicosArray : editingEntidade.servicos,
        infraestruturas: infraArray.length > 0 ? infraArray : editingEntidade.infraestruturas,
        infrastructurePhotos: infraPhotosFinal,
        imagens: infraPhotosFinal,
        detalhesTexto: novosDetalhes.trim() || editingEntidade.detalhesTexto,
        nifOuAlvara: novoNifOuAlvara.trim() || editingEntidade.nifOuAlvara
      };

      const updated = entidades.map(item => item.id === editingEntidade.id ? atualizada : item);
      setEntidades(updated);
      saveDirecaoEntidades(config.dirId, updated);
      syncToInstituicaoMunicipal(atualizada);

      logAuditEvent({
        utilizadorNome: novoResponsavelNome.trim(),
        utilizadorEmail: novoEmail.trim() || 'direcao@cacuaco.gov.ao',
        cargo: cargoFormatado,
        acao: 'Atualização de Ficha Institucional',
        modulo: config.nomeDirecao,
        detalhes: `Ficha da entidade "${atualizada.nome}" (${atualizada.id}) atualizada na ${config.nomeDirecao}.`
      });

      onShowFeedback?.(`Ficha de "${atualizada.nome}" atualizada com sucesso.`);
      resetForm();
      return;
    }

    const anexosList = pdfAnexos.map(anx => ({
      id: anx.id,
      nomeOriginal: anx.nome,
      tamanhoFormatado: anx.tamanho,
      urlPreview: anx.dataUrl,
      tipoMime: 'application/pdf'
    }));
    const firstAnexo = pdfAnexos[0];

    // FLUXO PÚBLICO (Cidadão / Promotor): Submete APENAS Pedido de Registo e Licenciamento (Protocolo)
    // A entidade só entra no catálogo público após homologação pelo Gestor da Direção.
    if (!isPainelAdmin || userRole === 'publico') {
      const prot = addProtocolo({
        cidadaoNome: novoResponsavelNome.trim(),
        cidadaoEmail: novoEmail.trim(),
        cidadaoTelefone: novoTelefone.trim(),
        distrito: novoDistrito,
        bairro: novoBairro.trim() || 'Vila Sede',
        tipoPedido: 'Requerimento de Criação de Entidade',
        categoria: config.nomeDirecao,
        direcaoDestino: config.dirId,
        prioridade: 'Média',
        assunto: `Pedido de Registo e Licenciamento: ${novoNome.trim()} (${catLabel})`,
        mensagem: `Pedido de registo e licenciamento da entidade "${novoNome.trim()}" (${catLabel}) no Bairro ${novoBairro.trim() || 'Vila Sede'}, Distrito de ${novoDistrito}. Responsável: ${novoResponsavelNome.trim()} (${novoTelefone.trim()}). Alvará/NIF: ${novoNifOuAlvara.trim() || 'Em instrução'}.${novosDetalhes.trim() ? ' Observações: ' + novosDetalhes.trim() : ''}${pdfAnexos.length > 0 ? ' [Documento(s) PDF Anexado(s): ' + pdfAnexos.map(a => a.nome).join(', ') + ']' : ''}`,
        anexos: anexosList,
        dadosCriacaoEntidade: {
          tipoEntidade: mapCategoriaParaTipoCriacao(),
          nomeEntidade: novoNome.trim(),
          distrito: novoDistrito,
          bairro: novoBairro.trim() || 'Vila Sede',
          rua: novaRua.trim() || 'Avenida Principal',
          responsavelNome: novoResponsavelNome.trim(),
          responsavelCargo: cargoFormatado,
          telefone: novoTelefone.trim(),
          email: novoEmail.trim(),
          capacidadeQtd: parseInt(novoIndicadorValor, 10) || undefined,
          tipoGestao: novoTipoGestao === 'comunitaria' ? 'privada' : novoTipoGestao,
          nivelEnsinoOuEspecialidade: catLabel,
          turnosOuHorario: [novoHorario.trim() || '08:00 - 17:00'],
          cursosOuServicos: servicosArray.length > 0 ? servicosArray : ['Atendimento Local'],
          infraestruturas: infraArray.length > 0 ? infraArray : ['Instalações Funcionais'],
          observacoesTecnicas: novosDetalhes.trim() || undefined,
          documentoPdf: firstAnexo ? {
            id: firstAnexo.id,
            nome: firstAnexo.nome,
            tamanho: firstAnexo.tamanho,
            dataUrl: firstAnexo.dataUrl
          } : undefined
        }
      });

      setProtocoloGerado(prot);
      return;
    }

    // FLUXO ADMINISTRATIVO (Gestor da Direção / Admin): Cadastro Direto no Catálogo Municipal
    const criada = addDirecaoEntidade(config.dirId, {
      dirId: config.dirId,
      nome: novoNome.trim(),
      categoria: novaCategoria,
      categoriaLabel: catLabel,
      tipoGestao: novoTipoGestao,
      distrito: novoDistrito,
      bairro: novoBairro.trim() || 'Vila Sede',
      rua: novaRua.trim() || undefined,
      responsavelNome: novoResponsavelNome.trim(),
      responsavelCargo: cargoFormatado,
      responsavelFoto: directorFotoFinal,
      fotoUrl: directorFotoFinal,
      director: {
        nome: novoResponsavelNome.trim(),
        cargo: cargoFormatado,
        fotoUrl: directorFotoFinal,
        foto: directorFotoFinal
      },
      telefone: novoTelefone.trim(),
      email: novoEmail.trim() || undefined,
      horario: novoHorario.trim() || '08:00 - 17:00',
      status: 'Ativo',
      indicadorPrincipal: {
        valor: novoIndicadorValor.trim() || 'Cadastrado',
        rotulo: novoIndicadorRotulo.trim() || 'Capacidade'
      },
      servicos: servicosArray.length > 0 ? servicosArray : ['Atendimento Local', 'Registo Municipal Regularizado'],
      infraestruturas: infraArray.length > 0 ? infraArray : ['Instalações Funcionais', 'Acesso Pavimentado'],
      infrastructurePhotos: infraPhotosFinal,
      imagens: infraPhotosFinal,
      detalhesTexto: novosDetalhes.trim() || `Entidade cadastrada oficialmente sob tutela da ${config.nomeDirecao}.`,
      nifOuAlvara: novoNifOuAlvara.trim() || `CAD-${config.dirId.toUpperCase().slice(0, 4)}-${Date.now().toString().slice(-4)}`
    });

    syncToInstituicaoMunicipal(criada);
    logAuditEvent({
      utilizadorNome: 'Gestor da Direção',
      utilizadorEmail: 'direcao@cacuaco.gov.ao',
      cargo: config.nomeDirecao,
      acao: 'Cadastro Direto de Instituição',
      modulo: config.nomeDirecao,
      detalhes: `Entidade "${criada.nome}" (${catLabel}) cadastrada diretamente na ${config.nomeDirecao}.`
    });
    addNotification({
      titulo: `Nova Instituição em ${config.nomeDirecao}`,
      mensagem: `A entidade "${criada.nome}" foi registada e publicada no catálogo municipal.`,
      tipo: 'geral'
    });
    onShowFeedback?.(`Entidade "${criada.nome}" cadastrada com sucesso no catálogo.`);
    setEntidades(getStoredDirecaoEntidades(config.dirId));
    resetForm();
  };

  const handleCopiarProtocolo = () => {
    if (!protocoloGerado) return;
    navigator.clipboard.writeText(protocoloGerado.protocolo);
    setProtocoloCopiado(true);
    setTimeout(() => setProtocoloCopiado(false), 2500);
  };

  const resetForm = () => {
    setEditingEntidade(null);
    setFormError(null);
    setNovoNome('');
    setNovoBairro('');
    setNovaRua('');
    setNovoResponsavelNome('');
    setNovoResponsavelCargo('Director');
    setNovoDirectorFoto('');
    setNovaInfraFoto1('');
    setNovaInfraFoto2('');
    setNovaInfraFoto3('');
    setNovoTelefone('');
    setNovoEmail('');
    setNovosServicos('');
    setNovasInfraestruturas('');
    setNovoNifOuAlvara('');
    setNovosDetalhes('');
    setPdfAnexos([]);
    setPdfErro(null);
    setProtocoloGerado(null);
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6" id={`direcao-explorer-${config.dirId}`}>
      
      {/* 1. HEADER DA DIREÇÃO (Identidade, Descrição e Ação de Cadastro) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-slate-50 p-5 rounded-2xl border border-[#DEE2E6]">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-[#1054A3] tracking-tight">{config.tituloHeader}</h2>
          <p className="text-xs text-[#5C677D] font-medium leading-relaxed max-w-3xl">
            {config.subtituloHeader}
          </p>
        </div>

        {canCreate && (
          <div className="flex items-center gap-2 shrink-0 xl:self-center self-start">
            <button
              id={`btn-cadastrar-${config.dirId}`}
              onClick={() => { resetForm(); setShowAddModal(true); }}
              className={`px-4 py-2.5 ${config.btnBgColor} ${config.btnHoverColor} text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer shrink-0`}
            >
              <Plus className="w-4 h-4" />
              <span>{ctaButtonLabel}</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. DASHBOARD (MÉTRICAS / QUANTIDADES) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id={`direcao-summary-${config.dirId}`}>
        {/* Card 1: Total */}
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">{config.card1Label}</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{totalGeral}</span>
            <span className="text-[10px] text-[#777777] font-semibold">Registados</span>
          </div>
        </div>

        {/* Card 2: Categoria Principal 1 */}
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">{config.card2Label}</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{card2Count}</span>
          </div>
        </div>

        {/* Card 3: Categoria Principal 2 */}
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">{config.card3Label}</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{card3Count}</span>
          </div>
        </div>

        {/* Card 4: Categoria Principal 3 */}
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">{config.card4Label}</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{card4Count}</span>
          </div>
        </div>
      </div>

      {/* 3. CATEGORIAS & BARRA DE BUSCA (FILTROS) */}
      <div className="bg-white p-4 rounded-xl border border-[#DEE2E6] space-y-4" id={`direcao-filters-${config.dirId}`}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
          {/* Caixa de Pesquisa */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={`Pesquisar em ${config.nomeDirecao}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-[#DEE2E6] hover:border-slate-300 focus:border-[#1054A3] focus:bg-white text-xs font-semibold pl-10 pr-4 py-2.5 rounded-lg transition-all focus:outline-none"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C677D] hover:text-red-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filtros de Categoria em Pills Horizontais */}
          <div className="md:col-span-6 flex flex-wrap rounded-lg bg-slate-100 p-1 gap-1">
            {config.categorias.map((cat) => {
              const count = contagemPorCategoria[cat.id] ?? 0;
              const isActive = activeCategoria === cat.id;

              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategoria(cat.id)}
                  className={`px-2.5 py-1.5 text-center text-[10px] font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                    isActive 
                      ? 'bg-white text-[#1054A3] shadow-xs' 
                      : 'text-[#5C677D] hover:text-[#212529]'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className={`text-[9px] px-1 py-0.2 rounded-full ${isActive ? 'bg-blue-50 text-[#1054A3]' : 'bg-slate-200 text-slate-600'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. LISTA (ENTIDADES / INSTITUIÇÕES CADASTRADAS LOGO ABAIXO) */}
      <div className="space-y-3" id={`direcao-list-${config.dirId}`}>
        {entidadesPaginadas.length > 0 ? (
          entidadesPaginadas.map((entidade) => {
            const directorFoto = entidade.director?.fotoUrl || entidade.responsavelFoto || entidade.fotoUrl || getDefaultDirectorPhoto();
            const directorNome = entidade.director?.nome || entidade.responsavelNome || 'Director da Instituição';
            const directorCargo = entidade.director?.cargo || entidade.responsavelCargo || 'Director';
            const infraPhotos = (entidade.imagens && entidade.imagens.length > 0)
              ? entidade.imagens
              : (entidade.infrastructurePhotos && entidade.infrastructurePhotos.length > 0)
              ? entidade.infrastructurePhotos
              : getDefaultDirecaoPhotos(entidade.categoria, config.dirId);

            return (
              <div
                key={entidade.id}
                onClick={() => { setSelectedEntidade(entidade); setDetailTab('geral'); }}
                className="bg-white border border-[#DEE2E6] hover:border-[#1054A3]/60 hover:shadow-xs rounded-xl p-4 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-200 group animate-in fade-in-50 duration-200"
              >
                {/* Informações Principais da Entidade */}
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                      entidade.tipoGestao === 'publica' ? 'bg-blue-50 text-[#1054A3]' :
                      entidade.tipoGestao === 'privada' ? 'bg-emerald-50 text-emerald-700' :
                      'bg-amber-50 text-amber-700'
                    }`}>
                      {entidade.categoriaLabel} • {entidade.tipoGestao === 'publica' ? 'Pública' : entidade.tipoGestao === 'privada' ? 'Privada' : 'Comunitária'}
                    </span>
                  </div>

                  <h3 className="text-sm md:text-base font-black text-[#212529] group-hover:text-[#1054A3] transition-colors truncate">
                    {entidade.nome}
                  </h3>

                  <div className="flex flex-wrap items-center gap-y-1.5 gap-x-3 text-xs text-[#5C677D]">
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      Distrito de {entidade.distrito} • {entidade.bairro}
                    </span>

                    {entidade.telefone && (
                      <span className="text-slate-500 text-[11px] flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" /> {entidade.telefone}
                      </span>
                    )}
                  </div>

                  {/* Bloco Unificado: Director da Instituição */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <img 
                      src={directorFoto} 
                      alt={directorNome} 
                      className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0 shadow-2xs"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(1);
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-slate-800 truncate leading-tight">
                        <span className="text-slate-500 font-normal">Director:</span> {directorNome}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate leading-tight font-medium">
                        {directorCargo}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Centro/Direita: Mini-Galeria de Infraestrutura do Local (Mínimo 2 Fotos) */}
                <div className="flex items-center gap-2 shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-slate-100">
                  <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-lg border border-slate-200/80">
                    <div className="relative group/thumb">
                      <img 
                        src={infraPhotos[0]} 
                        alt="Infraestrutura 1" 
                        className="w-14 h-12 rounded-md object-cover border border-slate-200"
                      />
                      <span className="absolute bottom-0.5 right-0.5 bg-black/60 text-[8px] text-white px-1 rounded font-bold">1</span>
                    </div>
                    <div className="relative group/thumb">
                      <img 
                        src={infraPhotos[1] || infraPhotos[0]} 
                        alt="Infraestrutura 2" 
                        className="w-14 h-12 rounded-md object-cover border border-slate-200"
                      />
                      <span className="absolute bottom-0.5 right-0.5 bg-black/60 text-[8px] text-white px-1 rounded font-bold">2</span>
                    </div>
                  </div>

                  {/* Indicador Principal e Ação de Consulta de Detalhes */}
                  <div className="flex items-center gap-4 shrink-0 pl-2">
                    <div className="text-right hidden sm:block">
                      <span className="text-[9px] text-[#5C677D] font-bold uppercase tracking-wider block">
                        {entidade.indicadorPrincipal.rotulo}
                      </span>
                      <span className="text-sm font-black text-[#1054A3]">
                        {entidade.indicadorPrincipal.valor}
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEntidade(entidade);
                        setDetailTab('geral');
                      }}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-[#1054A3] text-slate-700 hover:text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ver Ficha</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>

                    {(canEditEntidade(entidade) || isManager) && (
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                        {canEditEntidade(entidade) && (
                          <button
                            type="button"
                            onClick={(e) => handleOpenEdit(entidade, e)}
                            className="p-1.5 bg-blue-50 hover:bg-blue-100 text-[#1054A3] rounded-lg transition-colors cursor-pointer"
                            title="Editar Ficha da Instituição"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isManager && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => handleToggleStatusEntidade(entidade, e)}
                              className={`px-2 py-1 text-[10px] font-bold rounded-lg transition-colors cursor-pointer ${
                                entidade.status === 'Inativa' || (entidade.status as string) === 'Inativo'
                                  ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800' 
                                  : 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                              }`}
                              title={entidade.status === 'Inativa' || (entidade.status as string) === 'Inativo' ? 'Reativar no Portal' : 'Desativar (Ocultar do Público)'}
                            >
                              {entidade.status === 'Inativa' || (entidade.status as string) === 'Inativo' ? 'Ativar' : 'Desativar'}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleDeleteEntidade(entidade.id, entidade.nome, e)}
                              className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                              title="Eliminar Instituição Definitivamente"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-[#DEE2E6] space-y-3">
            <h3 className="text-sm font-bold text-[#212529]">Nenhuma entidade encontrada</h3>
            <p className="text-xs text-[#5C677D] max-w-md mx-auto">
              Não foram encontrados registos correspondentes à pesquisa ou categoria selecionada.
            </p>
            {canCreate && (
              <button
                onClick={() => { resetForm(); setShowAddModal(true); }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 ${config.btnBgColor} text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer`}
              >
                {ctaButtonLabel}
              </button>
            )}
          </div>
        )}

        {filteredEntidades.length > 0 && (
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
              pageSizeOptions={[6, 8, 12, 24]}
              scrollToId={`direcao-list-${config.dirId}`}
              itemName="entidades"
            />
          </div>
        )}
      </div>

      {/* 5. DETALHES (MODAL DE FICHA TÉCNICA DA ENTIDADE) */}
      {selectedEntidade && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col my-8">
            
            {/* Header do Modal */}
            <div className="bg-gradient-to-r from-slate-900 to-[#1054A3] p-5 text-white flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-block text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                  {selectedEntidade.categoriaLabel}
                </span>
                <h2 className="text-lg font-black">{selectedEntidade.nome}</h2>
                <p className="text-xs text-blue-100 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Distrito de {selectedEntidade.distrito} • Bairro {selectedEntidade.bairro}
                </p>
              </div>
              <button
                onClick={() => setSelectedEntidade(null)}
                className="text-white/80 hover:text-white p-1 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Abas Internas da Ficha Técnica */}
            <div className="flex border-b border-slate-200 bg-slate-50 px-4 pt-2 gap-2 text-xs font-bold">
              <button
                onClick={() => setDetailTab('geral')}
                className={`py-2 px-3 border-b-2 transition-all cursor-pointer ${
                  detailTab === 'geral' ? 'border-[#1054A3] text-[#1054A3] bg-white rounded-t-lg' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Visão Geral
              </button>
              <button
                onClick={() => setDetailTab('servicos')}
                className={`py-2 px-3 border-b-2 transition-all cursor-pointer ${
                  detailTab === 'servicos' ? 'border-[#1054A3] text-[#1054A3] bg-white rounded-t-lg' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Serviços & Infraestruturas
              </button>
              <button
                onClick={() => setDetailTab('contatos')}
                className={`py-2 px-3 border-b-2 transition-all cursor-pointer ${
                  detailTab === 'contatos' ? 'border-[#1054A3] text-[#1054A3] bg-white rounded-t-lg' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Director & Contactos
              </button>
            </div>

            {/* Conteúdo da Ficha Técnica */}
            <div className="p-5 space-y-4 text-xs">
              {detailTab === 'geral' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">Regime de Gestão</span>
                      <strong className="text-slate-800 text-sm font-bold capitalize">
                        {selectedEntidade.tipoGestao}
                      </strong>
                    </div>
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        {selectedEntidade.indicadorPrincipal.rotulo}
                      </span>
                      <strong className="text-[#1054A3] text-sm font-bold">
                        {selectedEntidade.indicadorPrincipal.valor}
                      </strong>
                    </div>
                  </div>

                  {selectedEntidade.indicadorSecundario && (
                    <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100 flex items-center justify-between">
                      <span className="text-slate-600 font-medium">
                        {selectedEntidade.indicadorSecundario.rotulo}
                      </span>
                      <strong className="text-[#1054A3] font-bold">
                        {selectedEntidade.indicadorSecundario.valor}
                      </strong>
                    </div>
                  )}

                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Descrição e Enquadramento</span>
                    <p className="text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                      {selectedEntidade.detalhesTexto || 'Entidade homologada sob responsabilidade municipal.'}
                    </p>
                  </div>
                </div>
              )}

              {detailTab === 'servicos' && (
                <div className="space-y-4">
                  {/* Galeria de Fotos de Infraestrutura (mínimo 2 fotos: mercados, cantinas, igrejas, armazéns, etc.) */}
                  <div className="space-y-2">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-[#1054A3]" />
                      <span>Galeria de Infraestrutura Local (Instalações, Mercados, Espaços)</span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {((selectedEntidade.imagens && selectedEntidade.imagens.length > 0)
                        ? selectedEntidade.imagens
                        : (selectedEntidade.infrastructurePhotos && selectedEntidade.infrastructurePhotos.length > 0)
                        ? selectedEntidade.infrastructurePhotos
                        : getDefaultDirecaoPhotos(selectedEntidade.categoria, config.dirId)
                      ).map((fotoUrl, fIdx) => (
                        <div key={fIdx} className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-2xs aspect-video">
                          <img 
                            src={fotoUrl} 
                            alt={`Instalação ${fIdx + 1} - ${selectedEntidade.nome}`} 
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80" />
                          <div className="absolute bottom-2 left-2 right-2 text-white">
                            <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-blue-600/80 inline-block mb-0.5">
                              Foto {fIdx + 1} • Infraestrutura
                            </span>
                            <p className="text-[11px] font-semibold truncate">
                              {fIdx === 0 ? 'Pavilhão / Instalação Principal' : 'Área de Atendimento & Infraestrutura de Apoio'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <span className="text-[10px] text-slate-500 font-bold uppercase block">Serviços e Atividades Oficiais</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedEntidade.servicos.map((serv, idx) => (
                        <div key={idx} className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="text-slate-700 font-medium">{serv}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selectedEntidade.infraestruturas && selectedEntidade.infraestruturas.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">Recursos & Meios Físicos</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedEntidade.infraestruturas.map((inf, idx) => (
                          <div key={idx} className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                            <span className="text-slate-700 font-medium">{inf}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'contatos' && (
                <div className="space-y-4">
                  {/* Card Oficial do Director da Instituição */}
                  <div className="bg-gradient-to-br from-slate-50 to-blue-50/50 p-4 rounded-xl border border-blue-100 flex flex-col sm:flex-row items-center gap-4">
                    <img
                      src={selectedEntidade.director?.fotoUrl || selectedEntidade.responsavelFoto || selectedEntidade.fotoUrl || getDefaultDirectorPhoto()}
                      alt={selectedEntidade.director?.nome || selectedEntidade.responsavelNome || 'Director'}
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#1054A3] shadow-xs shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(0);
                      }}
                    />
                    <div className="space-y-1 text-center sm:text-left flex-1 min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-[#1054A3] text-white">
                        Director da Instituição
                      </span>
                      <h4 className="text-sm font-black text-slate-900 truncate">
                        {selectedEntidade.director?.nome || selectedEntidade.responsavelNome || 'Director Nomeado'}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium">
                        {selectedEntidade.director?.cargo || selectedEntidade.responsavelCargo || 'Director'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedEntidade.telefone && (
                      <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                        <Phone className="w-4 h-4 text-[#1054A3]" />
                        <div>
                          <span className="text-[10px] text-slate-500 block">Telefone Principal</span>
                          <strong className="text-slate-800">{selectedEntidade.telefone}</strong>
                        </div>
                      </div>
                    )}

                    {selectedEntidade.email && (
                      <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                        <Mail className="w-4 h-4 text-[#1054A3]" />
                        <div>
                          <span className="text-[10px] text-slate-500 block">Correio Eletrónico</span>
                          <strong className="text-slate-800">{selectedEntidade.email}</strong>
                        </div>
                      </div>
                    )}
                  </div>

                  {selectedEntidade.horario && (
                    <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <Clock className="w-4 h-4 text-slate-600" />
                      <div>
                        <span className="text-[10px] text-slate-500 block">Horário de Funcionamento</span>
                        <strong className="text-slate-800">{selectedEntidade.horario}</strong>
                      </div>
                    </div>
                  )}

                  {selectedEntidade.rua && (
                    <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <MapPin className="w-4 h-4 text-slate-600" />
                      <div>
                        <span className="text-[10px] text-slate-500 block">Morada / Rua</span>
                        <strong className="text-slate-800">{selectedEntidade.rua}</strong>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Rodapé do Modal */}
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex items-center justify-between gap-2">
              <div>
                {canEditEntidade(selectedEntidade) && (
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(selectedEntidade)}
                    className="px-4 py-2 bg-[#1054A3] hover:bg-blue-800 text-white font-bold rounded-lg cursor-pointer flex items-center gap-1.5 text-xs"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar Ficha da Instituição</span>
                  </button>
                )}
              </div>
              <button
                onClick={() => setSelectedEntidade(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg cursor-pointer text-xs"
              >
                Fechar Ficha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Eliminação */}
      {entidadeToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-900">Confirmar Eliminação</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tem a certeza que deseja eliminar definitivamente a instituição <strong>{entidadeToDelete.nome}</strong> do catálogo da {config.nomeDirecao}?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEntidadeToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDeleteEntidade}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Eliminar Definitivamente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. CADASTRO / EDIÇÃO / PEDIDO DE LICENCIAMENTO */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col my-8">
            
            {/* Header do Cadastro */}
            <div className="bg-[#1054A3] p-5 text-white flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded inline-block">
                  {editingEntidade ? 'Atualização de Registo Municipal' : !isPainelAdmin ? 'Requerimento Oficial ao Munícipe' : 'Registo Oficial Municipal'}
                </span>
                <h2 className="text-lg font-black">
                  {editingEntidade ? `Editar Ficha: ${editingEntidade.nome}` : ctaButtonLabel}
                </h2>
                <p className="text-xs text-blue-100">
                  {config.nomeDirecao}
                </p>
              </div>
              <button
                onClick={resetForm}
                className="text-white/80 hover:text-white p-1 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sucesso com Protocolo Emitido (Fluxo Público) */}
            {protocoloGerado ? (
              <div className="p-6 space-y-5 text-center">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-base font-black text-slate-800">Pedido de Registo e Licenciamento Submetido!</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    O seu requerimento foi registado e encaminhado para análise e homologação pela {config.nomeDirecao}.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-w-sm mx-auto space-y-2">
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase block tracking-wider">
                    Código Oficial de Protocolo
                  </span>
                  <div className="flex items-center justify-center gap-2">
                    <code className="text-base font-black text-[#1054A3] font-mono tracking-wider">
                      {protocoloGerado.protocolo}
                    </code>
                    <button
                      onClick={handleCopiarProtocolo}
                      className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-md cursor-pointer transition-colors text-slate-600"
                      title="Copiar Protocolo"
                    >
                      {protocoloCopiado ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <span className="text-[10px] text-slate-500 block">
                    Guarde este código para acompanhar o processo no Portal do Cidadão.
                  </span>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 max-w-sm mx-auto flex items-center justify-between text-left">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-emerald-700 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {`Comprovativo_Oficial_${protocoloGerado.protocolo}.pdf`}
                      </p>
                      <p className="text-[10px] text-emerald-700 font-mono">
                        Ficha Oficial Emitida (PDF)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const opts = converterProtocoloParaPdfOptions(protocoloGerado);
                      descarregarPdfSeguro(`Comprovativo_Oficial_${protocoloGerado.protocolo}.pdf`, undefined, opts);
                    }}
                    className="p-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md transition-colors cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                    title="Descarregar Ficha Oficial em PDF"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>Baixar</span>
                  </button>
                </div>

                <div className="pt-2">
                  <button
                    onClick={resetForm}
                    className="px-5 py-2.5 bg-[#1054A3] text-white font-bold text-xs rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Concluir
                  </button>
                </div>
              </div>
            ) : (
              /* Formulário de Cadastro / Edição */
              <form onSubmit={handleCadastrarSubmit} className="p-5 space-y-4 text-xs overflow-y-auto max-h-[75vh]">
                {formError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl flex items-center gap-2 text-xs font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-100 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#1054A3] shrink-0 mt-0.5" />
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    {editingEntidade
                      ? 'Atualize os dados operacionais e de contacto da instituição. As alterações serão sincronizadas no catálogo municipal.'
                      : !isPainelAdmin
                      ? 'Preencha os dados da instituição ou atividade. O seu pedido será formalizado com número de protocolo oficial e encaminhado para homologação da Direção.'
                      : 'Preencha os dados da instituição. O registo ficará visível imediatamente no catálogo oficial e alimentará os indicadores municipais.'}
                  </p>
                </div>

                {/* Nome e Categoria */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Denominação / Nome Oficial *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Armazém dos Mulenvos, Centro Social São Paulo..."
                      value={novoNome}
                      onChange={(e) => setNovoNome(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Categoria da Entidade *</label>
                    <select
                      value={novaCategoria}
                      onChange={(e) => setNovaCategoria(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    >
                      {config.categorias.filter(c => c.id !== 'todos').map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.singularLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Gestão e Localização */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Regime de Gestão</label>
                    <select
                      value={novoTipoGestao}
                      onChange={(e) => setNovoTipoGestao(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    >
                      <option value="privada">Privada</option>
                      <option value="publica">Pública</option>
                      <option value="comunitaria">Comunitária</option>
                      <option value="comparticipada">Comparticipada</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Distrito Urbano</label>
                    <select
                      value={novoDistrito}
                      onChange={(e) => setNovoDistrito(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    >
                      <option value="Cacuaco Sede">Cacuaco Sede</option>
                      <option value="Kicolo">Kicolo</option>
                      <option value="Mulenvos">Mulenvos</option>
                      <option value="Sequele">Sequele</option>
                      <option value="Funda">Funda</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Bairro</label>
                    <input
                      type="text"
                      placeholder="Ex: Bairro Belo Monte..."
                      value={novoBairro}
                      onChange={(e) => setNovoBairro(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    />
                  </div>
                </div>

                {/* Rua e Horário */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Rua / Ponto de Referência</label>
                    <input
                      type="text"
                      placeholder="Ex: Estrada Principal, junto à rotunda..."
                      value={novaRua}
                      onChange={(e) => setNovaRua(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Horário de Funcionamento</label>
                    <input
                      type="text"
                      placeholder="Ex: 08:00 - 18:00 (Segunda a Sábado)"
                      value={novoHorario}
                      onChange={(e) => setNovoHorario(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    />
                  </div>
                </div>

                {/* Director da Instituição e Contacto */}
                <div className="bg-blue-50/40 p-3.5 rounded-xl border border-blue-100 space-y-3">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#1054A3]" />
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Director da Instituição (Responsável)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Nome do Director *</label>
                      <input
                        type="text"
                        required
                        placeholder="Ex: Dr. António Manuel..."
                        value={novoResponsavelNome}
                        onChange={(e) => setNovoResponsavelNome(e.target.value)}
                        className="w-full bg-white border border-slate-300 focus:border-[#1054A3] p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Cargo do Director</label>
                      <input
                        type="text"
                        placeholder="Ex: Director Geral, Director Clínico..."
                        value={novoResponsavelCargo}
                        onChange={(e) => setNovoResponsavelCargo(e.target.value)}
                        className="w-full bg-white border border-slate-300 focus:border-[#1054A3] p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Telefone Principal *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+244 9XX XXX XXX"
                        value={novoTelefone}
                        onChange={(e) => setNovoTelefone(e.target.value)}
                        className="w-full bg-white border border-slate-300 focus:border-[#1054A3] p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">URL da Foto do Director (Opcional)</label>
                      <input
                        type="url"
                        placeholder="https://... (deixe vazio para foto oficial automática)"
                        value={novoDirectorFoto}
                        onChange={(e) => setNovoDirectorFoto(e.target.value)}
                        className="w-full bg-white border border-slate-300 focus:border-[#1054A3] p-2 rounded-lg font-medium text-xs focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">NIF ou Alvará</label>
                      <input
                        type="text"
                        placeholder="Ex: ALV-2025-01 / 5419..."
                        value={novoNifOuAlvara}
                        onChange={(e) => setNovoNifOuAlvara(e.target.value)}
                        className="w-full bg-white border border-slate-300 focus:border-[#1054A3] p-2 rounded-lg font-medium text-xs focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Fotografias da Infraestrutura do Local (1 Capa + 2 Infraestruturas) */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Camera className="w-4 h-4 text-[#1054A3]" />
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Fotografias da Instituição (1 Capa + 2 Infraestruturas)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRestoreDefaultPhotos}
                      className="text-[10px] bg-white text-[#1054A3] border border-slate-200 font-bold px-2 py-0.5 rounded cursor-pointer"
                    >
                      Restaurar Padrão
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* SLOT 1 */}
                    <div className="p-2 bg-white rounded-lg border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-[10px] text-slate-700 uppercase">Foto 1: Capa Principal</label>
                        {novaInfraFoto1 && <span className="text-[9px] text-emerald-700 font-bold">OK</span>}
                      </div>
                      {novaInfraFoto1 && (
                        <div className="relative aspect-video rounded overflow-hidden bg-slate-100 border border-slate-200 mb-1">
                          <img src={novaInfraFoto1} alt="Foto 1" className="w-full h-full object-cover object-center" />
                          <button
                            type="button"
                            onClick={() => handleClearFotoSlot(1)}
                            className="absolute top-1 right-1 p-0.5 bg-rose-600 text-white rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      <label className="w-full py-1 px-2 bg-blue-50 text-[#1054A3] border border-blue-200 rounded text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>Carregar Ficheiro</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleInfraFotoUpload(1, e)} />
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          placeholder="Ou URL da foto 1..."
                          value={foto1Input}
                          onChange={(e) => setFoto1Input(e.target.value)}
                          className="flex-1 bg-slate-50 border border-slate-200 p-1 rounded text-[10px]"
                        />
                        <button type="button" onClick={() => handleApplyFotoUrl(1)} className="px-1.5 py-0.5 bg-slate-800 text-white text-[9px] font-bold rounded">OK</button>
                      </div>
                    </div>

                    {/* SLOT 2 */}
                    <div className="p-2 bg-white rounded-lg border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-[10px] text-slate-700 uppercase">Foto 2: Infraestrutura A</label>
                        {novaInfraFoto2 && <span className="text-[9px] text-emerald-700 font-bold">OK</span>}
                      </div>
                      {novaInfraFoto2 && (
                        <div className="relative aspect-video rounded overflow-hidden bg-slate-100 border border-slate-200 mb-1">
                          <img src={novaInfraFoto2} alt="Foto 2" className="w-full h-full object-cover object-center" />
                          <button
                            type="button"
                            onClick={() => handleClearFotoSlot(2)}
                            className="absolute top-1 right-1 p-0.5 bg-rose-600 text-white rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      <label className="w-full py-1 px-2 bg-blue-50 text-[#1054A3] border border-blue-200 rounded text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>Carregar Ficheiro</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleInfraFotoUpload(2, e)} />
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          placeholder="Ou URL da foto 2..."
                          value={foto2Input}
                          onChange={(e) => setFoto2Input(e.target.value)}
                          className="flex-1 bg-slate-50 border border-slate-200 p-1 rounded text-[10px]"
                        />
                        <button type="button" onClick={() => handleApplyFotoUrl(2)} className="px-1.5 py-0.5 bg-slate-800 text-white text-[9px] font-bold rounded">OK</button>
                      </div>
                    </div>

                    {/* SLOT 3 */}
                    <div className="p-2 bg-white rounded-lg border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="font-bold text-[10px] text-slate-700 uppercase">Foto 3: Infraestrutura B</label>
                        {novaInfraFoto3 && <span className="text-[9px] text-emerald-700 font-bold">OK</span>}
                      </div>
                      {novaInfraFoto3 && (
                        <div className="relative aspect-video rounded overflow-hidden bg-slate-100 border border-slate-200 mb-1">
                          <img src={novaInfraFoto3} alt="Foto 3" className="w-full h-full object-cover object-center" />
                          <button
                            type="button"
                            onClick={() => handleClearFotoSlot(3)}
                            className="absolute top-1 right-1 p-0.5 bg-rose-600 text-white rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                      <label className="w-full py-1 px-2 bg-blue-50 text-[#1054A3] border border-blue-200 rounded text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>Carregar Ficheiro</span>
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleInfraFotoUpload(3, e)} />
                      </label>
                      <div className="flex gap-1">
                        <input
                          type="text"
                          placeholder="Ou URL da foto 3..."
                          value={foto3Input}
                          onChange={(e) => setFoto3Input(e.target.value)}
                          className="flex-1 bg-slate-50 border border-slate-200 p-1 rounded text-[10px]"
                        />
                        <button type="button" onClick={() => handleApplyFotoUrl(3)} className="px-1.5 py-0.5 bg-slate-800 text-white text-[9px] font-bold rounded">OK</button>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Indicador Principal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Valor do Indicador / Capacidade</label>
                    <input
                      type="text"
                      placeholder="Ex: 50 Utentes, 12 Bancadas, 4.5 km..."
                      value={novoIndicadorValor}
                      onChange={(e) => setNovoIndicadorValor(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Rótulo do Indicador</label>
                    <input
                      type="text"
                      placeholder="Ex: Bancadas Ativas, Utentes Diários..."
                      value={novoIndicadorRotulo}
                      onChange={(e) => setNovoIndicadorRotulo(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    />
                  </div>
                </div>

                {/* Serviços e Infraestruturas (linhas separadas) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Serviços Oferecidos (1 por linha)</label>
                    <textarea
                      rows={2}
                      placeholder="Ex: Atendimento ao Público&#10;Venda a Retalho"
                      value={novosServicos}
                      onChange={(e) => setNovosServicos(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Infraestruturas Disponíveis (1 por linha)</label>
                    <textarea
                      rows={2}
                      placeholder="Ex: Salão Coberto&#10;Gerador de Emergência"
                      value={novasInfraestruturas}
                      onChange={(e) => setNovasInfraestruturas(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                    />
                  </div>
                </div>

                {/* Documento PDF Comprovativo (Opcional) */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Paperclip className="w-3.5 h-3.5 text-[#1054A3]" />
                      <span>Documento Comprovativo Oficial (PDF)</span>
                    </label>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 tracking-wider">
                      Opcional
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Pode anexar cópia do alvará, termo ou projeto em formato PDF (tamanho máximo 15 MB). Não obrigatório.
                  </p>

                  {pdfErro && (
                    <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700">
                      {pdfErro}
                    </div>
                  )}

                  <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-white transition-all rounded-xl p-2.5 max-h-[100px] flex flex-col items-center justify-center text-center cursor-pointer group bg-white/50">
                    <input 
                      type="file" 
                      accept=".pdf,application/pdf"
                      multiple
                      onChange={handleFilePdfSelect}
                      className="hidden" 
                    />
                    <Upload className="w-4 h-4 text-slate-400 group-hover:text-[#1054A3] transition-colors mb-0.5" />
                    <span className="text-[11px] font-bold text-slate-700 group-hover:text-[#1054A3]">
                      {pdfAnexos.length > 0 ? 'Clique para adicionar mais documentos PDF' : 'Clique para anexar um ou mais ficheiros PDF (Opcional)'}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Formato PDF (.pdf) até 15 MB cada
                    </span>
                  </label>

                  {pdfAnexos.length > 0 && (
                    <div className="space-y-1.5">
                      {pdfAnexos.map((anx) => (
                        <div key={anx.id} className="bg-white border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 bg-emerald-100 text-emerald-800 rounded-lg flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4 text-emerald-700" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <p className="text-xs font-extrabold text-slate-900 truncate" title={anx.nome}>
                                  {anx.nome}
                                </p>
                                <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 shrink-0">
                                  PDF Anexado
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                                Tamanho: {anx.tamanho}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <a
                              href={anx.dataUrl}
                              download={anx.nome}
                              className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Descarregar ficheiro"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => setPdfAnexos(prev => prev.filter(item => item.id !== anx.id))}
                              className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Remover anexo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Botões do Modal */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className={`px-5 py-2 ${config.btnBgColor} ${config.btnHoverColor} text-white font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5`}
                  >
                    {editingEntidade ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    <span>
                      {editingEntidade
                        ? 'Guardar Alterações'
                        : !isPainelAdmin
                        ? 'Submeter Pedido de Registo'
                        : 'Concluir Cadastro'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
