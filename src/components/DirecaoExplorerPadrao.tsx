import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Plus, MapPin, Phone, Mail, Clock, 
  CheckCircle2, X, FileText, ChevronRight,
  Sparkles, AlertCircle, Copy, Check,
  Upload, Paperclip, Trash2, FileDown,
  Camera, Image as ImageIcon, User, Building2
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
import { addProtocolo, CitizenProtocol } from '../data/municipalStore';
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
}

export const DirecaoExplorerPadrao: React.FC<DirecaoExplorerPadraoProps> = ({
  config,
  userRole = 'publico',
  isReadOnly = false,
  isPainelAdmin = false
}) => {
  const [entidades, setEntidades] = useState<DirecaoEntidade[]>(() => 
    getStoredDirecaoEntidades(config.dirId)
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoria, setActiveCategoria] = useState<string>('todos');
  const [selectedEntidade, setSelectedEntidade] = useState<DirecaoEntidade | null>(null);
  const [detailTab, setDetailTab] = useState<'geral' | 'localizacao' | 'servicos' | 'contatos'>('geral');

  // Modal de Cadastro
  const [showAddModal, setShowAddModal] = useState(false);
  const [protocoloGerado, setProtocoloGerado] = useState<CitizenProtocol | null>(null);
  const [protocoloCopiado, setProtocoloCopiado] = useState(false);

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

  // Anexo PDF Oficial (Opcional)
  const [pdfAnexo, setPdfAnexo] = useState<{ nome: string; tamanho: string; dataUrl: string } | null>(null);
  const [pdfErro, setPdfErro] = useState<string | null>(null);

  const handleFilePdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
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
      const tamanhoFormatado = file.size > 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(1)} KB`;

      setPdfAnexo({
        nome: file.name,
        tamanho: tamanhoFormatado,
        dataUrl
      });

      try {
        const { salvarAnexoNoStorage } = await import('../utils/attachmentStorage');
        await salvarAnexoNoStorage({
          id: `dir-anx-${config.dirId}-${Date.now()}`,
          nome: file.name,
          tamanho: tamanhoFormatado,
          tamanhoBytes: file.size,
          tipoMime: 'application/pdf',
          dataUrl,
          dataUpload: new Date().toLocaleDateString('pt-PT'),
          origem: config.dirId
        });
      } catch (e) {
        console.warn('Aviso ao guardar anexo na direção:', e);
      }
    };
    reader.readAsDataURL(file);
  };

  // Sincronizar dados quando a direção mudar ou houver evento de alteração
  useEffect(() => {
    setEntidades(getStoredDirecaoEntidades(config.dirId));
    setActiveCategoria('todos');
    setSelectedEntidade(null);
    setShowAddModal(false);
    setProtocoloGerado(null);
    setPdfAnexo(null);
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

  // Cálculos do Dashboard (Quantidades e Categorias)
  const totalGeral = entidades.length;

  const card2Count = useMemo(() => {
    return entidades.filter(e => config.card2CategoriaFiltro.includes(e.categoria)).length;
  }, [entidades, config.card2CategoriaFiltro]);

  const card3Count = useMemo(() => {
    return entidades.filter(e => config.card3CategoriaFiltro.includes(e.categoria)).length;
  }, [entidades, config.card3CategoriaFiltro]);

  const card4Count = useMemo(() => {
    return entidades.filter(e => config.card4CategoriaFiltro.includes(e.categoria)).length;
  }, [entidades, config.card4CategoriaFiltro]);

  // Contagem por categoria
  const contagemPorCategoria = useMemo(() => {
    const map: Record<string, number> = { todos: totalGeral };
    config.categorias.forEach(cat => {
      if (cat.id !== 'todos') {
        map[cat.id] = entidades.filter(e => e.categoria === cat.id).length;
      }
    });
    return map;
  }, [entidades, config.categorias, totalGeral]);

  // Filtragem da Lista
  const filteredEntidades = useMemo(() => {
    return entidades.filter(entidade => {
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
  }, [entidades, searchQuery, activeCategoria]);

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

  const handleInfraFotoUpload = async (slot: 1 | 2 | 3, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { dataUrl } = await comprimirArquivoParaDataUrl(file, 850, 550, 0.70);
      if (slot === 1) setNovaInfraFoto1(dataUrl);
      else if (slot === 2) setNovaInfraFoto2(dataUrl);
      else setNovaInfraFoto3(dataUrl);
    } catch {
      alert('Erro ao processar ficheiro de imagem.');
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

  const handleDeleteEntidade = async (id: string, nome: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Tem a certeza que deseja eliminar definitivamente a instituição "${nome}"?`)) {
      deleteDirecaoEntidade(config.dirId, id);
      const updated = entidades.filter(item => item.id !== id);
      setEntidades(updated);
      try {
        await apiData.deleteInstituicao(id);
      } catch (err) {
        console.warn('Erro ao eliminar instituição via apiData:', err);
      }
      if (selectedEntidade?.id === id) {
        setSelectedEntidade(null);
      }
    }
  };

  const handleToggleStatusEntidade = async (entidade: DirecaoEntidade, e: React.MouseEvent) => {
    e.stopPropagation();
    const isInactive = entidade.status === 'Inativa' || (entidade.status as string) === 'Inativo';
    const novoStatus = isInactive ? 'Ativo' : 'Inativo';
    const updated = entidades.map(item => item.id === entidade.id ? { ...item, status: novoStatus as any } : item);
    setEntidades(updated);
    saveDirecaoEntidades(config.dirId, updated);
    try {
      await apiData.saveInstituicao({
        id: entidade.id,
        nome: entidade.nome,
        categoria: entidade.categoria as any,
        status_operacional: novoStatus as any,
      } as any);
    } catch (err) {
      console.warn('Erro ao atualizar status via apiData:', err);
    }
  };

  // Submissão do Formulário de Cadastro
  const handleCadastrarSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!novoNome.trim()) {
      alert('Por favor, informe a Denominação / Nome Oficial da Entidade.');
      return;
    }

    if (!novoResponsavelNome.trim() || !novoTelefone.trim()) {
      alert('Por favor, informe o Nome do Responsável e o Contacto Telefónico.');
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

    // Salvar entidade na Direção com objeto Director e Fotos de Infraestrutura
    const defaultDirectorImg = getDefaultDirectorPhoto(Date.now() % 6);
    const directorFotoFinal = novoDirectorFoto.trim() || defaultDirectorImg;
    const defaultInfraPhotos = getDefaultDirecaoPhotos(novaCategoria, config.dirId);
    const infraPhotosFinal = [
      novaInfraFoto1.trim() || defaultInfraPhotos[0],
      novaInfraFoto2.trim() || defaultInfraPhotos[1],
      novaInfraFoto3.trim() || defaultInfraPhotos[2] || defaultInfraPhotos[0]
    ];

    const cargoFormatado = novoResponsavelCargo.trim().toLowerCase().startsWith('director')
      ? novoResponsavelCargo.trim()
      : `Director de ${catLabel}`;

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

    const anexosList = pdfAnexo ? [{
      id: 'anexo-' + Date.now(),
      nomeOriginal: pdfAnexo.nome,
      tamanhoFormatado: pdfAnexo.tamanho,
      urlPreview: pdfAnexo.dataUrl,
      tipoMime: 'application/pdf'
    }] : [];

    // Registar protocolo oficial no sistema municipal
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
      assunto: `Registo / Cadastro Oficial: ${criada.nome}`,
      mensagem: `Cadastro oficial da entidade "${criada.nome}" (${catLabel}) no Bairro ${criada.bairro}, Distrito de ${criada.distrito}. Director: ${criada.director?.nome || criada.responsavelNome} (${criada.telefone}). Alvará/NIF: ${criada.nifOuAlvara || 'N/A'}.${pdfAnexo ? ' [Documento PDF Anexado: ' + pdfAnexo.nome + ']' : ''}`,
      anexos: anexosList,
      dadosCriacaoEntidade: {
        tipoEntidade: config.dirId === 'transportes' ? 'transporte' : config.dirId === 'obras' ? 'armazem' : 'outro',
        nomeEntidade: criada.nome,
        distrito: criada.distrito,
        bairro: criada.bairro,
        responsavelNome: criada.director?.nome || criada.responsavelNome,
        telefone: criada.telefone,
        email: criada.email,
        documentoPdf: pdfAnexo ? {
          nome: pdfAnexo.nome,
          tamanho: pdfAnexo.tamanho,
          dataUrl: pdfAnexo.dataUrl
        } : undefined
      }
    });

    setProtocoloGerado(prot);
    setEntidades(getStoredDirecaoEntidades(config.dirId));
  };

  const handleCopiarProtocolo = () => {
    if (!protocoloGerado) return;
    navigator.clipboard.writeText(protocoloGerado.protocolo);
    setProtocoloCopiado(true);
    setTimeout(() => setProtocoloCopiado(false), 2500);
  };

  const resetForm = () => {
    setNovoNome('');
    setNovoBairro('');
    setNovaRua('');
    setNovoResponsavelNome('');
    setNovoResponsavelCargo('Director');
    setNovoDirectorFoto('');
    setNovaInfraFoto1('');
    setNovaInfraFoto2('');
    setNovoTelefone('');
    setNovoEmail('');
    setNovosServicos('');
    setNovasInfraestruturas('');
    setNovoNifOuAlvara('');
    setNovosDetalhes('');
    setPdfAnexo(null);
    setPdfErro(null);
    setProtocoloGerado(null);
    setShowAddModal(false);
  };

  const IconComp = config.icon;

  return (
    <div className="space-y-6" id={`direcao-explorer-${config.dirId}`}>
      
      {/* 1. HEADER DA DIREÇÃO (Identidade, Descrição e Ação de Cadastro) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-slate-50 p-5 rounded-2xl border border-[#DEE2E6]">
        <div className="space-y-1">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 ${config.badgeBgColor} ${config.badgeTextColor} border ${config.badgeBorderColor} rounded-full text-[10px] font-extrabold uppercase tracking-wider`}>
            <IconComp className="w-3.5 h-3.5" /> {config.badgeHeader}
          </span>
          <h2 className="text-lg font-black text-[#1054A3] tracking-tight">{config.tituloHeader}</h2>
          <p className="text-xs text-[#5C677D] font-medium leading-relaxed max-w-3xl">
            {config.subtituloHeader}
          </p>
        </div>

        {!isReadOnly && (
          <div className="flex items-center gap-2 shrink-0 xl:self-center self-start">
            <button
              id={`btn-cadastrar-${config.dirId}`}
              onClick={() => { resetForm(); setShowAddModal(true); }}
              className={`px-4 py-2.5 ${config.btnBgColor} ${config.btnHoverColor} text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer shrink-0`}
            >
              <Plus className="w-4 h-4 text-amber-300" /> 
              <span>{config.btnCadastrarLabel}</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. DASHBOARD (MÉTRICAS / QUANTIDADES) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id={`direcao-summary-${config.dirId}`}>
        {/* Card 1: Total */}
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-[10px] text-[#5C677D] font-bold uppercase tracking-wider block">{config.card1Label}</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1054A3]">{totalGeral}</span>
            <span className="text-[10px] text-slate-500 font-semibold">Registados</span>
          </div>
        </div>

        {/* Card 2: Categoria Principal 1 */}
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-[10px] text-amber-800 font-bold uppercase tracking-wider block">{config.card2Label}</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-amber-700">{card2Count}</span>
            <span className="text-[10px] text-amber-700 font-semibold">
              {Math.round((card2Count / (totalGeral || 1)) * 100)}% do total
            </span>
          </div>
        </div>

        {/* Card 3: Categoria Principal 2 */}
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider block">{config.card3Label}</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-700">{card3Count}</span>
            <span className="text-[10px] text-emerald-700 font-semibold">
              {Math.round((card3Count / (totalGeral || 1)) * 100)}% do total
            </span>
          </div>
        </div>

        {/* Card 4: Categoria Principal 3 */}
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 shadow-2xs space-y-1">
          <span className="text-[10px] text-indigo-800 font-bold uppercase tracking-wider block">{config.card4Label}</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-indigo-700">{card4Count}</span>
            <span className="text-[10px] text-indigo-700 font-semibold">
              {Math.round((card4Count / (totalGeral || 1)) * 100)}% do total
            </span>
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

                    {(isPainelAdmin && !isReadOnly && (userRole === 'gestor_direcao' || userRole === 'gestor_institucional')) && (
                      <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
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
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-[#DEE2E6] space-y-3">
            <IconComp className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-[#212529]">Nenhuma entidade encontrada</h3>
            <p className="text-xs text-[#5C677D] max-w-md mx-auto">
              Não foram encontrados registos correspondentes à pesquisa ou categoria selecionada.
            </p>
            {!isReadOnly && (
              <button
                onClick={() => { resetForm(); setShowAddModal(true); }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 ${config.btnBgColor} text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer`}
              >
                <Plus className="w-3.5 h-3.5" /> {config.btnCadastrarLabel}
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
                          <span className="text-[10px] text-slate-500 block">Telefone Directo</span>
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
            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setSelectedEntidade(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg cursor-pointer"
              >
                Fechar Ficha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. CADASTRO (MODAL DE CADASTRAMENTO DA DIREÇÃO) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-xl overflow-hidden flex flex-col my-8">
            
            {/* Header do Cadastro */}
            <div className="bg-[#1054A3] p-5 text-white flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded inline-block">
                  Registo Oficial Municipal
                </span>
                <h2 className="text-lg font-black">{config.btnCadastrarLabel}</h2>
                <p className="text-xs text-blue-100">
                  {config.nomeDirecao}
                </p>
              </div>
              <button
                onClick={() => { setShowAddModal(false); setProtocoloGerado(null); }}
                className="text-white/80 hover:text-white p-1 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sucesso com Protocolo Emitido */}
            {protocoloGerado ? (
              <div className="p-6 space-y-5 text-center">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-base font-black text-slate-800">Entidade Registada com Sucesso!</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    O registo foi integrado no catálogo municipal e um processo formal foi encaminhado para a {config.nomeDirecao}.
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
                        {protocoloGerado.documentoPdf?.nome || `Ficha_Oficial_${protocoloGerado.protocolo}.pdf`}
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
                      const nome = protocoloGerado.dadosCriacaoEntidade?.documentoPdf?.nome || protocoloGerado.documentoPdf?.nome || `Ficha_Oficial_${protocoloGerado.protocolo}.pdf`;
                      const dataUrl = protocoloGerado.dadosCriacaoEntidade?.documentoPdf?.dataUrl || protocoloGerado.documentoPdf?.dataUrl;
                      descarregarPdfSeguro(nome, dataUrl, opts);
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
                    onClick={() => { setShowAddModal(false); setProtocoloGerado(null); }}
                    className="px-5 py-2.5 bg-[#1054A3] text-white font-bold text-xs rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                  >
                    Concluir e Ver no Catálogo
                  </button>
                </div>
              </div>
            ) : (
              /* Formulário de Cadastro */
              <form onSubmit={handleCadastrarSubmit} className="p-5 space-y-4 text-xs overflow-y-auto max-h-[75vh]">
                <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-100 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#1054A3] shrink-0 mt-0.5" />
                  <p className="text-slate-600 text-[11px] leading-relaxed">
                    Preencha os dados do estabelecimento ou instituição. O registo ficará visível imediatamente na lista e alimentará o painel estatístico oficial de Cacuaco.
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
                      <label className="font-bold text-slate-700">Telefone Directo *</label>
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

                  {!pdfAnexo ? (
                    <label className="border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-white transition-all rounded-xl p-3 flex flex-col items-center justify-center text-center cursor-pointer group bg-white/50">
                      <input 
                        type="file" 
                        accept=".pdf,application/pdf"
                        onChange={handleFilePdfSelect}
                        className="hidden" 
                      />
                      <Upload className="w-5 h-5 text-slate-400 group-hover:text-[#1054A3] transition-colors mb-1" />
                      <span className="text-xs font-bold text-slate-700 group-hover:text-[#1054A3]">
                        Clique para anexar ficheiro PDF (Opcional)
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        Apenas formato PDF (.pdf) até 15 MB
                      </span>
                    </label>
                  ) : (
                    <div className="bg-white border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 bg-emerald-100 text-emerald-800 rounded-lg flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4 text-emerald-700" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-xs font-extrabold text-slate-900 truncate" title={pdfAnexo.nome}>
                              {pdfAnexo.nome}
                            </p>
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 shrink-0">
                              PDF Anexado
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                            Tamanho: {pdfAnexo.tamanho}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={pdfAnexo.dataUrl}
                          download={pdfAnexo.nome}
                          className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Descarregar ficheiro"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setPdfAnexo(null)}
                          className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Remover anexo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Botões do Modal */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-bold rounded-lg hover:bg-slate-100 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className={`px-5 py-2 ${config.btnBgColor} ${config.btnHoverColor} text-white font-bold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Concluir Cadastro</span>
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
