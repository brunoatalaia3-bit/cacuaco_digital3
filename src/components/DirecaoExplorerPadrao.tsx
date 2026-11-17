import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Search, Plus, MapPin, Phone, 
  CheckCircle2, X, FileText, ChevronRight,
  AlertCircle, Copy, Check,
  Upload, Paperclip, Trash2, FileDown,
  Edit3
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
import { 
  descarregarSomenteFichaOficial, 
  converterProtocoloParaPdfOptions,
  converterEntidadeParaPdfOptions
} from '../utils/pdfDocumentGenerator';
import {
  getIdentidadeDirecao,
  getSchemaCondicionalCategoria,
  normalizarEntidadeParaFicha,
  normalizarProtocoloParaFicha
} from '../data/direcoesFormulariosSchema';
import { apiData } from '../services/apiData';
import { usePagination } from '../hooks/usePagination';
import { PaginationControls } from './common/PaginationControls';
import { CondicionalCamposForm } from './common/CondicionalCamposForm';
import { FotoSlotMatrix4 } from './common/FotoSlotMatrix4';
import { FichaInstitucionalResponsiva } from './common/FichaInstitucionalResponsiva';
import { ProtocoloConfirmacaoModal } from './common/ProtocoloConfirmacaoModal';
import { scrollToInvalidFormField } from '../utils/formValidation';
import { otimizarDataUrlImagem } from '../utils/imageOptimizer';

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

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const handledInstParamRef = useRef<string | null>(null);

  useEffect(() => {
    const instIdParam = searchParams.get('instId');
    const qParam = searchParams.get('q');
    const key = `${config.dirId}|${instIdParam || ''}|${qParam || ''}`;
    if ((!instIdParam && !qParam) || handledInstParamRef.current === key) return;
    handledInstParamRef.current = key;

    if (qParam) {
      setSearchQuery(qParam);
    }
    if (instIdParam) {
      const found = entidades.find(e => e.id === instIdParam) ||
        (qParam ? entidades.find(e => e.nome.toLowerCase() === qParam.toLowerCase()) : undefined);
      if (found) {
        setSelectedEntidade(found);
      }
    }
  }, [searchParams, entidades, config.dirId]);

  // Modal de Cadastro / Edição e Estados de Confirmação
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEntidade, setEditingEntidade] = useState<DirecaoEntidade | null>(null);
  const [entidadeToDelete, setEntidadeToDelete] = useState<{ id: string; nome: string } | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [invalidFieldKey, setInvalidFieldKey] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fotoErroValidacao, setFotoErroValidacao] = useState(false);
  const [protocoloGerado, setProtocoloGerado] = useState<CitizenProtocol | null>(null);
  const [protocoloCadastroDireto, setProtocoloCadastroDireto] = useState<CitizenProtocol | null>(null);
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

  const identidade = useMemo(() => getIdentidadeDirecao(config.dirId), [config.dirId]);
  const defaultCategoriaId = config.categorias.find(c => c.id !== 'todos')?.id || 'outro';

  // Form Fields de Cadastro
  const [novoNome, setNovoNome] = useState('');
  const [novaCategoria, setNovaCategoria] = useState(defaultCategoriaId);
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
  const [novoTelefone, setNovoTelefone] = useState('');
  const [novoEmail, setNovoEmail] = useState('');
  const [novoHorario, setNovoHorario] = useState('08:00 - 17:00 (Segunda a Sexta)');
  const [novoIndicadorValor, setNovoIndicadorValor] = useState('');
  const [novoIndicadorRotulo, setNovoIndicadorRotulo] = useState(
    () => getSchemaCondicionalCategoria(config.dirId, defaultCategoriaId)?.rotuloIndicadorPadrao || 'Capacidade / Utentes'
  );
  const [camposValores, setCamposValores] = useState<Record<string, any>>({});
  const [servicosSelecionados, setServicosSelecionados] = useState<string[]>([]);
  const [infraSelecionadas, setInfraSelecionadas] = useState<string[]>([]);
  const [novoNifOuAlvara, setNovoNifOuAlvara] = useState('');
  const [novosDetalhes, setNovosDetalhes] = useState('');

  const schemaCondicional = useMemo(
    () => getSchemaCondicionalCategoria(config.dirId, novaCategoria),
    [config.dirId, novaCategoria]
  );

  const handleAlterarCategoriaForm = (catId: string) => {
    setNovaCategoria(catId);
    const sch = getSchemaCondicionalCategoria(config.dirId, catId);
    setCamposValores({});
    setServicosSelecionados([]);
    setInfraSelecionadas([]);
    setNovoIndicadorValor('');
    setNovoIndicadorRotulo(sch?.rotuloIndicadorPadrao || 'Capacidade / Utentes');
  };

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
    const firstCat = config.categorias.find(c => c.id !== 'todos')?.id || 'outro';
    const sch = getSchemaCondicionalCategoria(config.dirId, firstCat);
    setEntidades(getStoredDirecaoEntidades(config.dirId));
    setActiveCategoria('todos');
    setSelectedEntidade(null);
    setShowAddModal(false);
    setEditingEntidade(null);
    setFormError(null);
    setFotoErroValidacao(false);
    setInvalidFieldKey(undefined);
    setIsSubmitting(false);
    setProtocoloGerado(null);
    setPdfAnexos([]);
    setPdfErro(null);
    setNovoNome('');
    setNovoBairro('');
    setNovaRua('');
    setNovoResponsavelNome('');
    setNovoResponsavelCargo('Director');
    setNovoTelefone('');
    setNovoEmail('');
    setNovoDirectorFoto('');
    setNovaInfraFoto1('');
    setNovaInfraFoto2('');
    setNovaInfraFoto3('');
    setNovoNifOuAlvara('');
    setNovosDetalhes('');
    setNovaCategoria(firstCat);
    setCamposValores({});
    setServicosSelecionados([]);
    setInfraSelecionadas([]);
    setNovoIndicadorValor('');
    setNovoIndicadorRotulo(sch?.rotuloIndicadorPadrao || 'Capacidade / Utentes');
  }, [config.dirId, config.categorias]);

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

  const handleRestoreDefaultPhotos = () => {
    const defaultInfraPhotos = getDefaultDirecaoPhotos(novaCategoria, config.dirId);
    setNovaInfraFoto1(defaultInfraPhotos[0] || '');
    setNovaInfraFoto2(defaultInfraPhotos[1] || '');
    setNovaInfraFoto3(defaultInfraPhotos[2] || defaultInfraPhotos[0] || '');
    if (!novoDirectorFoto) {
      setNovoDirectorFoto(getDefaultDirectorPhoto(0));
    }
    setFotoErroValidacao(false);
  };

  const handleOpenEdit = (entidade: DirecaoEntidade, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFormError(null);
    setFotoErroValidacao(false);
    setProtocoloGerado(null);
    setEditingEntidade(entidade);
    const catEdit = entidade.categoria || defaultCategoriaId;
    const schEdit = getSchemaCondicionalCategoria(config.dirId, catEdit);
    setNovoNome(entidade.nome || '');
    setNovaCategoria(catEdit);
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
    setNovoIndicadorValor(String(entidade.indicadorPrincipal?.valor ?? ''));
    setNovoIndicadorRotulo(entidade.indicadorPrincipal?.rotulo || schEdit?.rotuloIndicadorPadrao || 'Capacidade / Utentes');

    const mapCampos: Record<string, any> = {};
    if (Array.isArray(entidade.camposEspecificos)) {
      entidade.camposEspecificos.forEach((ce) => {
        const def = schEdit?.camposEspecificos.find((d) => d.chave === ce.chave);
        if (def?.tipo === 'multiselect') {
          mapCampos[ce.chave] = ce.valor.split(',').map((s) => s.trim()).filter(Boolean);
        } else if (def?.tipo === 'number' && def.unidade) {
          mapCampos[ce.chave] = ce.valor.replace(new RegExp(`\\s*${def.unidade}$`, 'i'), '').trim();
        } else {
          mapCampos[ce.chave] = ce.valor;
        }
      });
    }
    setCamposValores(mapCampos);
    setServicosSelecionados(Array.isArray(entidade.servicos) ? [...entidade.servicos] : []);
    setInfraSelecionadas(Array.isArray(entidade.infraestruturas) ? [...entidade.infraestruturas] : []);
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
  const handleCadastrarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);
    setInvalidFieldKey(undefined);
    setFotoErroValidacao(false);

    const failValidation = (fieldKey: string, message: string) => {
      setInvalidFieldKey(fieldKey);
      setFormError(message);
      scrollToInvalidFormField(formRef.current, fieldKey);
    };

    if (!novoNome.trim()) {
      failValidation('nome', 'Por favor, informe a Denominação / Nome Oficial da Entidade.');
      return;
    }

    if (!novoBairro.trim()) {
      failValidation('bairro', 'Por favor, informe o Bairro / Localidade da Entidade.');
      return;
    }

    if (!novoResponsavelNome.trim()) {
      failValidation('responsavelNome', 'Por favor, informe o Nome do Director / Responsável.');
      return;
    }

    if (!novoTelefone.trim()) {
      failValidation('telefone', 'Por favor, informe o Telefone Principal de contacto.');
      return;
    }

    // Validação rigorosa dos campos condicionais do setor
    if (schemaCondicional) {
      for (const campo of schemaCondicional.camposEspecificos) {
        if (!campo.obrigatorio) continue;
        const val = camposValores[campo.chave];
        const vazio = Array.isArray(val) ? val.length === 0 : !String(val ?? '').trim();
        if (vazio) {
          failValidation(`campo-${campo.chave}`, `Preencha o campo obrigatório da categoria (${schemaCondicional.label}): "${campo.label}".`);
          return;
        }
      }
    }

    if (!novoIndicadorValor.trim()) {
      failValidation('indicadorValor', 'Informe o Valor do Indicador Principal da Ficha Institucional.');
      return;
    }

    if (!novoIndicadorRotulo.trim()) {
      failValidation('indicadorRotulo', 'Informe o Rótulo do Indicador Principal da Ficha Institucional.');
      return;
    }

    if (servicosSelecionados.length === 0) {
      failValidation('servicos', 'Selecione ou adicione pelo menos 1 Serviço Oferecido para preencher a Ficha Institucional.');
      return;
    }

    if (infraSelecionadas.length === 0) {
      failValidation('infraestruturas', 'Selecione ou adicione pelo menos 1 Infraestrutura Disponível para preencher a Ficha Institucional.');
      return;
    }

    // Validação bloqueante das 4 fotografias obrigatórias
    if (!novoDirectorFoto.trim() || !novaInfraFoto1.trim() || !novaInfraFoto2.trim() || !novaInfraFoto3.trim()) {
      setFotoErroValidacao(true);
      failValidation('fotos', 'Todas as 4 fotografias são obrigatórias (Foto do Director, Foto 1 Capa Principal, Foto 2 Infraestrutura e Foto 3 Espaço Complementar).');
      return;
    }

    setIsSubmitting(true);
    try {
      const catObj = config.categorias.find(c => c.id === novaCategoria);
      const catLabel = catObj ? catObj.singularLabel : novaCategoria;

      const servicosArray = servicosSelecionados.map(s => s.trim()).filter(Boolean);
      const infraArray = infraSelecionadas.map(i => i.trim()).filter(Boolean);

      const camposEspecificosSerializados: Array<{ chave: string; label: string; valor: string }> = [];
      if (schemaCondicional) {
        schemaCondicional.camposEspecificos.forEach((campo) => {
          const raw = camposValores[campo.chave];
          const valStr = Array.isArray(raw) ? raw.join(', ') : String(raw ?? '').trim();
          if (!valStr) return;
          const valorFormatado =
            campo.unidade && !valStr.toLowerCase().includes(campo.unidade.toLowerCase())
              ? `${valStr} ${campo.unidade}`
              : valStr;
          camposEspecificosSerializados.push({
            chave: campo.chave,
            label: campo.label,
            valor: valorFormatado
          });
        });
      }
      if (novoNifOuAlvara.trim()) {
        camposEspecificosSerializados.push({
          chave: 'nif_alvara',
          label: 'NIF / Alvará Municipal',
          valor: novoNifOuAlvara.trim()
        });
      }

      const [directorFotoFinal, infra1Opt, infra2Opt, infra3Opt] = await Promise.all([
        otimizarDataUrlImagem(novoDirectorFoto.trim()),
        otimizarDataUrlImagem(novaInfraFoto1.trim()),
        otimizarDataUrlImagem(novaInfraFoto2.trim()),
        otimizarDataUrlImagem(novaInfraFoto3.trim())
      ]);
      const infraPhotosFinal = [infra1Opt, infra2Opt, infra3Opt];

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
          bairro: novoBairro.trim(),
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
            valor: novoIndicadorValor.trim(),
            rotulo: novoIndicadorRotulo.trim()
          },
          camposEspecificos: camposEspecificosSerializados,
          servicos: servicosArray,
          infraestruturas: infraArray,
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

      const resumoCamposTexto = camposEspecificosSerializados
        .map(c => `• ${c.label}: ${c.valor}`)
        .join('\n');

      // FLUXO PÚBLICO (Cidadão / Promotor): Submete APENAS Pedido de Registo e Licenciamento (Protocolo)
      if (!isPainelAdmin || userRole === 'publico') {
        const prot = addProtocolo({
          cidadaoNome: novoResponsavelNome.trim(),
          cidadaoEmail: novoEmail.trim(),
          cidadaoTelefone: novoTelefone.trim(),
          distrito: novoDistrito,
          bairro: novoBairro.trim(),
          tipoPedido: 'Requerimento de Criação de Entidade',
          categoria: config.nomeDirecao,
          direcaoDestino: config.dirId,
          prioridade: 'Média',
          assunto: `Pedido de Registo e Licenciamento: ${novoNome.trim()} (${catLabel})`,
          mensagem: `Pedido de registo e licenciamento da entidade "${novoNome.trim()}" (${catLabel}) no Distrito de ${novoDistrito}, Bairro ${novoBairro.trim()}.\nDirector/Responsável: ${novoResponsavelNome.trim()} (${novoTelefone.trim()}).\nIndicador Principal: ${novoIndicadorRotulo.trim()} = ${novoIndicadorValor.trim()}.\n${resumoCamposTexto}${novosDetalhes.trim() ? '\nObservações: ' + novosDetalhes.trim() : ''}${pdfAnexos.length > 0 ? '\n[Documento(s) PDF Anexado(s): ' + pdfAnexos.map(a => a.nome).join(', ') + ']' : ''}`,
          anexos: anexosList,
          dadosCriacaoEntidade: {
            direcaoId: config.dirId,
            tipoEntidade: mapCategoriaParaTipoCriacao(),
            categoria: catLabel,
            nomeEntidade: novoNome.trim(),
            nif: novoNifOuAlvara.trim() || undefined,
            distrito: novoDistrito,
            bairro: novoBairro.trim(),
            rua: novaRua.trim() || 'Avenida Principal',
            responsavelNome: novoResponsavelNome.trim(),
            responsavelCargo: cargoFormatado,
            responsavelFoto: directorFotoFinal,
            director: {
              nome: novoResponsavelNome.trim(),
              cargo: cargoFormatado,
              fotoUrl: directorFotoFinal,
              foto: directorFotoFinal
            },
            telefone: novoTelefone.trim(),
            email: novoEmail.trim(),
            capacidadeQtd: parseInt(novoIndicadorValor.replace(/\D/g, ''), 10) || undefined,
            indicadorPrincipal: {
              valor: novoIndicadorValor.trim(),
              rotulo: novoIndicadorRotulo.trim()
            },
            camposEspecificos: camposEspecificosSerializados,
            tipoGestao: novoTipoGestao === 'comunitaria' ? 'privada' : novoTipoGestao,
            nivelEnsinoOuEspecialidade: catLabel,
            turnosOuHorario: [novoHorario.trim() || '08:00 - 17:00'],
            cursosOuServicos: servicosArray,
            infraestruturas: infraArray,
            foto_url: infraPhotosFinal[0],
            imagens: infraPhotosFinal,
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
        bairro: novoBairro.trim(),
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
          valor: novoIndicadorValor.trim(),
          rotulo: novoIndicadorRotulo.trim()
        },
        camposEspecificos: camposEspecificosSerializados,
        servicos: servicosArray,
        infraestruturas: infraArray,
        infrastructurePhotos: infraPhotosFinal,
        imagens: infraPhotosFinal,
        detalhesTexto: novosDetalhes.trim() || `Entidade cadastrada oficialmente sob tutela da ${config.nomeDirecao}.`,
        nifOuAlvara: novoNifOuAlvara.trim() || `CAD-${config.dirId.toUpperCase().slice(0, 4)}-${Date.now().toString().slice(-4)}`
      });

      syncToInstituicaoMunicipal(criada);

      // Emitir número de protocolo oficial imediatamente também no cadastro direto
      const protDireto = addProtocolo({
        cidadaoNome: novoResponsavelNome.trim(),
        cidadaoEmail: novoEmail.trim(),
        cidadaoTelefone: novoTelefone.trim(),
        distrito: novoDistrito,
        bairro: novoBairro.trim(),
        tipoPedido: 'Requerimento de Criação de Entidade',
        categoria: config.nomeDirecao,
        direcaoDestino: config.dirId,
        prioridade: 'Média',
        statusInicial: 'Concluído',
        skipComunicado: true,
        assunto: `Cadastro Direto Registado: ${novoNome.trim()} (${catLabel})`,
        mensagem: `Cadastro oficial realizado em ${config.nomeDirecao} para "${novoNome.trim()}" (${catLabel}). Director/Responsável: ${novoResponsavelNome.trim()}.\n${resumoCamposTexto}`,
        anexos: anexosList,
        dadosCriacaoEntidade: {
          direcaoId: config.dirId,
          tipoEntidade: mapCategoriaParaTipoCriacao(),
          categoria: catLabel,
          nomeEntidade: novoNome.trim(),
          nif: novoNifOuAlvara.trim() || undefined,
          distrito: novoDistrito,
          bairro: novoBairro.trim(),
          rua: novaRua.trim() || 'Avenida Principal',
          responsavelNome: novoResponsavelNome.trim(),
          responsavelCargo: cargoFormatado,
          responsavelFoto: directorFotoFinal,
          director: {
            nome: novoResponsavelNome.trim(),
            cargo: cargoFormatado,
            fotoUrl: directorFotoFinal,
            foto: directorFotoFinal
          },
          telefone: novoTelefone.trim(),
          email: novoEmail.trim(),
          capacidadeQtd: parseInt(novoIndicadorValor.replace(/\D/g, ''), 10) || undefined,
          indicadorPrincipal: {
            valor: novoIndicadorValor.trim(),
            rotulo: novoIndicadorRotulo.trim()
          },
          camposEspecificos: camposEspecificosSerializados,
          tipoGestao: novoTipoGestao === 'comunitaria' ? 'privada' : novoTipoGestao,
          nivelEnsinoOuEspecialidade: catLabel,
          turnosOuHorario: [novoHorario.trim() || '08:00 - 17:00'],
          cursosOuServicos: servicosArray,
          infraestruturas: infraArray,
          foto_url: infraPhotosFinal[0],
          imagens: infraPhotosFinal,
          observacoesTecnicas: novosDetalhes.trim() || undefined,
          documentoPdf: firstAnexo ? {
            id: firstAnexo.id,
            nome: firstAnexo.nome,
            tamanho: firstAnexo.tamanho,
            dataUrl: firstAnexo.dataUrl
          } : undefined
        }
      });

      logAuditEvent({
        utilizadorNome: 'Gestor da Direção',
        utilizadorEmail: 'direcao@cacuaco.gov.ao',
        cargo: config.nomeDirecao,
        acao: 'Cadastro Direto de Instituição',
        modulo: config.nomeDirecao,
        detalhes: `Entidade "${criada.nome}" (${catLabel}) cadastrada diretamente na ${config.nomeDirecao} sob protocolo ${protDireto.protocolo}.`
      });
      addNotification({
        titulo: `Nova Instituição em ${config.nomeDirecao}`,
        mensagem: `A entidade "${criada.nome}" foi registada (${protDireto.protocolo}) e publicada no catálogo municipal.`,
        tipo: 'geral'
      });
      onShowFeedback?.(`Entidade "${criada.nome}" cadastrada com protocolo ${protDireto.protocolo}.`);
      setEntidades(getStoredDirecaoEntidades(config.dirId));
      resetForm();
      setProtocoloCadastroDireto(protDireto);
    } catch (err) {
      console.error('Erro ao submeter registo na direção:', err);
      setFormError('Ocorreu um erro inesperado ao processar o pedido. Verifique os campos e fotografias e tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopiarProtocolo = () => {
    if (!protocoloGerado) return;
    navigator.clipboard.writeText(protocoloGerado.protocolo);
    setProtocoloCopiado(true);
    setTimeout(() => setProtocoloCopiado(false), 2500);
  };

  const resetForm = () => {
    const sch = getSchemaCondicionalCategoria(config.dirId, defaultCategoriaId);
    setEditingEntidade(null);
    setFormError(null);
    setInvalidFieldKey(undefined);
    setIsSubmitting(false);
    setFotoErroValidacao(false);
    setNovoNome('');
    setNovaCategoria(defaultCategoriaId);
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
    setCamposValores({});
    setServicosSelecionados([]);
    setInfraSelecionadas([]);
    setNovoIndicadorValor('');
    setNovoIndicadorRotulo(sch?.rotuloIndicadorPadrao || 'Capacidade / Utentes');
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
                onClick={() => setSelectedEntidade(entidade)}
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

      {/* 5. DETALHES (FICHA INSTITUCIONAL RESPONSIVA COM IDENTIDADE DA DIREÇÃO) */}
      {selectedEntidade && (
        <div
          onClick={() => setSelectedEntidade(null)}
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl my-4 sm:my-8 max-h-[92vh] overflow-y-auto rounded-2xl"
          >
            <FichaInstitucionalResponsiva
              dados={normalizarEntidadeParaFicha(selectedEntidade, config.dirId)}
              canEdit={canEditEntidade(selectedEntidade)}
              onEdit={() => handleOpenEdit(selectedEntidade)}
              onClose={() => setSelectedEntidade(null)}
              onDownloadPdf={() => {
                const opts = converterEntidadeParaPdfOptions(selectedEntidade, config.dirId);
                const cleanName = selectedEntidade.nome.replace(/[^a-zA-Z0-9_-]/g, '_');
                descarregarSomenteFichaOficial(opts, `Ficha_Oficial_${identidade.sigla}_${cleanName}.pdf`);
              }}
            />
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
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col my-6">
            
            {/* Header do Cadastro com Identidade Visual da Direção */}
            <div
              className="p-5 text-white flex items-start justify-between gap-4"
              style={{ backgroundColor: identidade.corHex }}
            >
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded inline-block">
                  {editingEntidade ? 'Atualização de Registo Municipal' : !isPainelAdmin ? 'Requerimento Oficial ao Munícipe' : 'Registo Oficial Municipal'} · {identidade.sigla}
                </span>
                <h2 className="text-lg font-black">
                  {editingEntidade ? `Editar Ficha: ${editingEntidade.nome}` : ctaButtonLabel}
                </h2>
                <p className="text-xs text-white/90">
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

            {/* Sucesso com Protocolo Emitido e Ficha Institucional Pré-Visualizada */}
            {protocoloGerado ? (
              <div className="p-5 sm:p-6 space-y-5 overflow-y-auto max-h-[80vh]">
                <div className="text-center space-y-3">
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

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const opts = converterProtocoloParaPdfOptions(protocoloGerado);
                        descarregarSomenteFichaOficial(opts, `Ficha_Oficial_${protocoloGerado.protocolo}.pdf`);
                      }}
                      className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <FileDown className="w-4 h-4" />
                      <span>Descarregar Ficha Oficial (PDF)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const codigo = protocoloGerado.protocolo;
                        resetForm();
                        navigate(`/contactos?tab=protocolo&codigo=${encodeURIComponent(codigo)}`);
                      }}
                      className="px-4 py-2.5 bg-[#1054A3] text-white font-bold text-xs rounded-lg hover:bg-blue-700 transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>Acompanhar Andamento</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="px-4 py-2.5 bg-slate-100 text-slate-800 font-bold text-xs rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      Concluir
                    </button>
                  </div>
                </div>

                {/* Ficha Institucional Completa Gerada a partir dos Dados Submetidos */}
                <div className="pt-3 border-t border-slate-200">
                  <FichaInstitucionalResponsiva
                    dados={normalizarProtocoloParaFicha(protocoloGerado)}
                    embedded
                  />
                </div>
              </div>
            ) : (
              /* Formulário de Cadastro / Edição */
              <form ref={formRef} onSubmit={handleCadastrarSubmit} noValidate className="p-5 space-y-5 text-xs overflow-y-auto max-h-[80vh]">
                {formError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl flex items-center gap-2 text-xs font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Nome e Categoria (Funil Condicional) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Categoria da Entidade (Define os Campos) *</label>
                    <select
                      value={novaCategoria}
                      onChange={(e) => handleAlterarCategoriaForm(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-bold text-xs focus:outline-none cursor-pointer"
                    >
                      {config.categorias.filter(c => c.id !== 'todos').map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.singularLabel}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div data-field-key="nome" className="space-y-1">
                    <label className="font-bold text-slate-700">Denominação / Nome Oficial *</label>
                    <input
                      type="text"
                      placeholder="Ex: Mercado do Kicolo, Centro Social São Paulo..."
                      value={novoNome}
                      onChange={(e) => setNovoNome(e.target.value)}
                      className={`w-full bg-slate-50 border p-2.5 rounded-lg font-medium text-xs focus:outline-none ${
                        invalidFieldKey === 'nome' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300 focus:border-[#1054A3] focus:bg-white'
                      }`}
                    />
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

                  <div data-field-key="bairro" className="space-y-1">
                    <label className="font-bold text-slate-700">Bairro *</label>
                    <input
                      type="text"
                      placeholder="Ex: Bairro Belo Monte..."
                      value={novoBairro}
                      onChange={(e) => setNovoBairro(e.target.value)}
                      className={`w-full bg-slate-50 border p-2.5 rounded-lg font-medium text-xs focus:outline-none ${
                        invalidFieldKey === 'bairro' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300 focus:border-[#1054A3] focus:bg-white'
                      }`}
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
                <div className="pt-4 border-t border-slate-200 space-y-3">
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                    Director da Instituição (Responsável)
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div data-field-key="responsavelNome" className="space-y-1">
                      <label className="font-bold text-slate-700">Nome do Director *</label>
                      <input
                        type="text"
                        placeholder="Ex: Dr. António Manuel..."
                        value={novoResponsavelNome}
                        onChange={(e) => setNovoResponsavelNome(e.target.value)}
                        className={`w-full bg-white border p-2.5 rounded-lg font-medium text-xs focus:outline-none ${
                          invalidFieldKey === 'responsavelNome' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300 focus:border-[#1054A3]'
                        }`}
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

                    <div data-field-key="telefone" className="space-y-1">
                      <label className="font-bold text-slate-700">Telefone Principal *</label>
                      <input
                        type="tel"
                        placeholder="+244 9XX XXX XXX"
                        value={novoTelefone}
                        onChange={(e) => setNovoTelefone(e.target.value)}
                        className={`w-full bg-white border p-2.5 rounded-lg font-medium text-xs focus:outline-none ${
                          invalidFieldKey === 'telefone' ? 'border-rose-500 ring-1 ring-rose-300 bg-rose-50/40' : 'border-slate-300 focus:border-[#1054A3]'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">E-mail de Contacto</label>
                      <input
                        type="email"
                        placeholder="Ex: geral@entidade.ao"
                        value={novoEmail}
                        onChange={(e) => setNovoEmail(e.target.value)}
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

                {/* Campos Condicionais 1:1 da Categoria + Indicador + Serviços & Infraestruturas */}
                {schemaCondicional && (
                  <CondicionalCamposForm
                    schema={schemaCondicional}
                    valoresCampos={camposValores}
                    onCampoChange={(chave, val) =>
                      setCamposValores(prev => ({ ...prev, [chave]: val }))
                    }
                    servicosSelecionados={servicosSelecionados}
                    onServicosChange={setServicosSelecionados}
                    infraestruturasSelecionadas={infraSelecionadas}
                    onInfraestruturasChange={setInfraSelecionadas}
                    indicadorValor={novoIndicadorValor}
                    onIndicadorValorChange={setNovoIndicadorValor}
                    indicadorRotulo={novoIndicadorRotulo}
                    onIndicadorRotuloChange={setNovoIndicadorRotulo}
                    corHex={identidade.corHex}
                    invalidFieldKey={invalidFieldKey}
                  />
                )}

                {/* Observações Técnicas Complementares */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Observações / Notas Complementares (Opcional)</label>
                  <textarea
                    rows={2}
                    placeholder="Informações adicionais relevantes para a equipa técnica..."
                    value={novosDetalhes}
                    onChange={(e) => setNovosDetalhes(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 focus:border-[#1054A3] focus:bg-white p-2.5 rounded-lg font-medium text-xs focus:outline-none"
                  />
                </div>

                {/* Gestão Obrigatória das 4 Fotografias */}
                <div data-field-key="fotos">
                  <FotoSlotMatrix4
                    directorFoto={novoDirectorFoto}
                    onDirectorFotoChange={setNovoDirectorFoto}
                    foto1={novaInfraFoto1}
                    onFoto1Change={setNovaInfraFoto1}
                    foto2={novaInfraFoto2}
                    onFoto2Change={setNovaInfraFoto2}
                    foto3={novaInfraFoto3}
                    onFoto3Change={setNovaInfraFoto3}
                    directorNomePreview={novoResponsavelNome}
                    directorCargoPreview={novoResponsavelCargo}
                    instituicaoNomePreview={novoNome}
                    corHex={identidade.corHex}
                    erroValidacao={fotoErroValidacao}
                    onRestoreDefaults={handleRestoreDefaultPhotos}
                  />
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

                {formError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl flex items-center gap-2 text-xs font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Botões do Modal */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={isSubmitting}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-lg hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`px-5 py-2 ${config.btnBgColor} ${config.btnHoverColor} text-white font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50`}
                  >
                    {editingEntidade ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    <span>
                      {isSubmitting
                        ? 'A Submeter...'
                        : editingEntidade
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

      {/* Modal de Protocolo Oficial após Cadastro Direto Administrativo */}
      <ProtocoloConfirmacaoModal
        protocolo={protocoloCadastroDireto}
        titulo="Instituição Registada com Sucesso!"
        subtitulo="O cadastro oficial foi concluído e protocolado. Guarde o código para controlo e consulta."
        onClose={() => setProtocoloCadastroDireto(null)}
      />
    </div>
  );
};
