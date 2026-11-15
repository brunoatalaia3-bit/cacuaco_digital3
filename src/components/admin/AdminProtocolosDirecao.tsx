import React, { useState, useEffect } from 'react';
import {
  FileText, CheckCircle2, Clock, Share2, Building2, GraduationCap, Cross,
  Store, Utensils, Warehouse, Truck, Users, Search, Filter, Plus, Eye,
  AlertTriangle, Check, X, ArrowRight, ShieldCheck, Phone, Mail, MapPin,
  Calendar, Layers, Sparkles, MessageSquare, ChevronRight, Award, ExternalLink,
  Paperclip, FileDown, Smartphone, CalendarCheck, Send
} from 'lucide-react';
import { 
  CitizenProtocol, 
  ProtocoloCriacaoEntidade, 
  TipoEntidadeCriacao,
  getStoredProtocols, 
  saveStoredProtocols, 
  cadastrarEntidadePorProtocolo,
  convocarCidadaoParaAssinatura,
  addComunicadoInstitucional,
  logAuditEvent,
  addNotification
} from '../../data/municipalStore';
import { apiEditarProtocolo } from '../../services/apiConfig';
import { filterProtocolsByScope, LISTA_DIRECOES_MUNICIPAIS, isMatchingDirecaoId, normalizeDirecaoId } from '../../utils/rbac';
import { NivelAcesso, AmbitoTipo } from '../../types';
import { 
  converterProtocoloParaPdfOptions, 
  descarregarSomenteFichaOficial,
  descarregarAnexosEnviados,
  obterAnexosEnviadosProtocolo,
  PdfAttachmentInput
} from '../../utils/pdfDocumentGenerator';

interface AdminProtocolosDirecaoProps {
  onShowFeedback: (msg: string) => void;
  userRole?: string;
  userEmail?: string;
  userName?: string;
  userDirecaoId?: string;
  userCargo?: string;
  userAmbitoTipo?: AmbitoTipo;
  onNavigateToModule?: (moduleKey: string) => void;
  onNavigateToEntidade?: () => void;
}

export const AdminProtocolosDirecao: React.FC<AdminProtocolosDirecaoProps> = ({
  onShowFeedback,
  userRole = 'gestor_direcao',
  userEmail = 'gestor.direcao@cacuaco.gov.ao',
  userName = 'Director Municipal',
  userDirecaoId = 'educacao',
  userCargo = 'Director Municipal da Educação',
  userAmbitoTipo = 'direcao',
  onNavigateToModule,
  onNavigateToEntidade
}) => {
  const [protocols, setProtocols] = useState<CitizenProtocol[]>([]);
  const [activeTab, setActiveTab] = useState<'requerimentos' | 'todos' | 'cadastrados'>('requerimentos');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [filtroDistrito, setFiltroDistrito] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modals state
  const [selectedProtocol, setSelectedProtocol] = useState<CitizenProtocol | null>(null);
  const [showViewModal, setShowViewModal] = useState<boolean>(false);
  const [showDispatchModal, setShowDispatchModal] = useState<boolean>(false);
  const [showConvocarModal, setShowConvocarModal] = useState<boolean>(false);
  const [showRegisterModal, setShowRegisterModal] = useState<boolean>(false);
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [lastCreatedEntityId, setLastCreatedEntityId] = useState<string>('');
  const [modalError, setModalError] = useState<string | null>(null);

  // Autonomia da Direção: Encaminhar para Secretaria Geral ou Apagar
  const [protocoloParaEncaminhar, setProtocoloParaEncaminhar] = useState<CitizenProtocol | null>(null);
  const [notaEncaminhamento, setNotaEncaminhamento] = useState<string>('');
  const [protocoloParaApagar, setProtocoloParaApagar] = useState<CitizenProtocol | null>(null);

  // Convocatória para Assinatura & Notificação por SMS e E-mail State
  const [convData, setConvData] = useState<string>('');
  const [convHorario, setConvHorario] = useState<string>('09:30');
  const [convLocal, setConvLocal] = useState<string>('Gabinete de Atendimento e Licenciamento – Edifício Sede da Administração Municipal de Cacuaco');
  const [convDocs, setConvDocs] = useState<string>('Bilhete de Identidade original do requerente, Cópia do NIF, Parecer técnico de vistoria, 2 Fotografias tipo passe');
  const [convParecer, setConvParecer] = useState<string>('Processo de licenciamento analisado e deferido com parecer favorável. O munícipe deve comparecer com os originais para assinatura presencial do termo e levantamento da licença.');
  const [convEnviarSms, setConvEnviarSms] = useState<boolean>(true);
  const [convEnviarEmail, setConvEnviarEmail] = useState<boolean>(true);
  const [convEmail, setConvEmail] = useState<string>('');

  // Dispatch Form State
  const [despachoTexto, setDespachoTexto] = useState<string>('');
  const [novoStatusDespacho, setNovoStatusDespacho] = useState<'Em análise' | 'Em atendimento' | 'Respondido' | 'Concluído' | 'Arquivado' | 'Convocado para Assinatura'>('Em análise');

  // Entity Registration Form State
  const [regTipoEntidade, setRegTipoEntidade] = useState<TipoEntidadeCriacao>('escola');
  const [regNomeEntidade, setRegNomeEntidade] = useState<string>('');
  const [regSigla, setRegSigla] = useState<string>('');
  const [regTipoGestao, setRegTipoGestao] = useState<'publica' | 'privada' | 'comparticipada'>('privada');
  const [regDistrito, setRegDistrito] = useState<string>('Sede');
  const [regBairro, setRegBairro] = useState<string>('');
  const [regRua, setRegRua] = useState<string>('');
  const [regResponsavelNome, setRegResponsavelNome] = useState<string>('');
  const [regResponsavelCargo, setRegResponsavelCargo] = useState<string>('Director Geral / Responsável');
  const [regTelefone, setRegTelefone] = useState<string>('');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regCapacidade, setRegCapacidade] = useState<number>(500);
  const [regEspecialidade, setRegEspecialidade] = useState<string>('');
  const [regTurnos, setRegTurnos] = useState<string>('Manhã, Tarde');
  const [regCursosServicos, setRegCursosServicos] = useState<string>('');
  const [regInfraestruturas, setRegInfraestruturas] = useState<string>('');
  const [regObservacoes, setRegObservacoes] = useState<string>('');

  // Identificação da Direção Atual
  const canonicalUserDirId = normalizeDirecaoId(userDirecaoId);
  const currentDirecaoObj = LISTA_DIRECOES_MUNICIPAIS.find(d => isMatchingDirecaoId(d.id, userDirecaoId)) || {
    id: canonicalUserDirId || 'educacao',
    nome: userCargo.replace('Director Municipal da ', '').replace('Director Municipal de ', '').replace('Director Municipal do ', '') || 'Direção Municipal',
    descricao: 'Gestão de protocolos e licenciamento setorial'
  };

  const loadData = () => {
    const all = getStoredProtocols();
    const userScope = {
      nivel: userRole as NivelAcesso,
      ambitoTipo: userAmbitoTipo as AmbitoTipo,
      direcaoId: userDirecaoId
    };
    const scoped = filterProtocolsByScope(userScope, all);
    setProtocols(scoped);
  };

  useEffect(() => {
    loadData();

    const handleProtocolChange = () => {
      loadData();
    };

    window.addEventListener('municipal_protocols_changed', handleProtocolChange);
    return () => {
      window.removeEventListener('municipal_protocols_changed', handleProtocolChange);
    };
  }, [userRole, userDirecaoId, userAmbitoTipo]);

  // Contadores KPI
  const totalRecebidos = protocols.length;
  const requerimentosCriacao = protocols.filter(p => p.dadosCriacaoEntidade || p.tipoPedido === 'Requerimento de Criação de Entidade');
  const pendentesAnalise = requerimentosCriacao.filter(p => p.status === 'Encaminhado' || p.status === 'Recebido' || p.status === 'Em análise').length;
  const emVistoria = protocols.filter(p => p.status === 'Em atendimento').length;
  const cadastradosNoSistema = requerimentosCriacao.filter(p => p.status === 'Concluído' && p.dadosCriacaoEntidade?.entidadeCriadaId).length;

  // Filtragem
  const filteredProtocols = protocols.filter(prot => {
    const isRequerimento = prot.dadosCriacaoEntidade || prot.tipoPedido === 'Requerimento de Criação de Entidade';
    
    // Tab filter
    if (activeTab === 'requerimentos' && !isRequerimento) return false;
    if (activeTab === 'cadastrados' && (!isRequerimento || !prot.dadosCriacaoEntidade?.entidadeCriadaId)) return false;

    // Status filter
    if (filtroStatus !== 'todos' && prot.status !== filtroStatus) return false;

    // Distrito filter
    if (filtroDistrito !== 'todos' && prot.distrito !== filtroDistrito) return false;

    // Search filter
    if (searchTerm.trim() !== '') {
      const s = searchTerm.toLowerCase();
      const matchNum = prot.protocolo.toLowerCase().includes(s);
      const matchNome = prot.cidadaoNome.toLowerCase().includes(s);
      const matchAssunto = prot.assunto.toLowerCase().includes(s);
      const matchEntidade = prot.dadosCriacaoEntidade?.nomeEntidade.toLowerCase().includes(s);
      if (!matchNum && !matchNome && !matchAssunto && !matchEntidade) return false;
    }

    return true;
  });

  const getEntityIcon = (tipo?: TipoEntidadeCriacao) => {
    switch (tipo) {
      case 'escola':
        return <GraduationCap className="w-5 h-5 text-indigo-600" />;
      case 'hospital':
      case 'centro_saude':
        return <Cross className="w-5 h-5 text-rose-600" />;
      case 'mercado':
      case 'empresa':
        return <Store className="w-5 h-5 text-emerald-600" />;
      case 'cantina':
      case 'loja':
      case 'restaurante':
        return <Utensils className="w-5 h-5 text-amber-600" />;
      case 'armazem':
        return <Warehouse className="w-5 h-5 text-purple-600" />;
      case 'transporte':
      case 'paragem':
      case 'terminal':
      case 'rota':
      case 'transportadora':
      case 'taxi':
        return <Truck className="w-5 h-5 text-blue-600" />;
      case 'cooperativa':
      case 'fazenda':
      case 'produtor':
      case 'pesca':
      case 'pecuaria':
      case 'agricultura':
        return <Users className="w-5 h-5 text-lime-600" />;
      default:
        return <Building2 className="w-5 h-5 text-slate-600" />;
    }
  };

  const getEntityTypeName = (tipo?: TipoEntidadeCriacao) => {
    switch (tipo) {
      case 'escola': return 'Escola / Colégio / Instituto';
      case 'hospital': return 'Hospital Municipal / Geral';
      case 'centro_saude': return 'Centro de Saúde / Clínica Médica';
      case 'mercado': return 'Mercado Municipal / Feira';
      case 'cantina': return 'Cantina Comercial / Restaurante';
      case 'loja': return 'Loja Comercial / Estabelecimento';
      case 'armazem': return 'Armazém / Centro Logístico';
      case 'restaurante': return 'Restaurante / Lanchonete';
      case 'empresa': return 'Empresa / Prestador';
      case 'igreja': return 'Igreja / Local de Culto';
      case 'transporte':
      case 'transportadora':
      case 'paragem':
      case 'terminal':
      case 'rota':
      case 'taxi':
        return 'Operador / Infraestrutura de Transportes';
      case 'cooperativa':
      case 'fazenda':
      case 'produtor':
      case 'pesca':
      case 'pecuaria':
      case 'agricultura':
        return 'Unidade Agropecuária / Pesqueira / Cooperativa';
      case 'social':
      case 'orfanato':
      case 'lar':
      case 'centro_apoio':
      case 'caridade':
      case 'associacao':
      case 'abrigo':
        return 'Instituição de Ação Social e Solidariedade';
      case 'cultura':
      case 'clube':
      case 'campo':
      case 'centro_cultural':
      case 'turismo':
      case 'centro_juvenil':
        return 'Espaço Cultural, Clube Desportivo ou Turístico';
      case 'energia':
      case 'chafariz':
      case 'furo':
      case 'reservatorio':
        return 'Ponto de Abastecimento de Água ou Energia';
      case 'infraestruturas':
      case 'obra':
      case 'habitacao':
      case 'espaco_verde':
      case 'saneamento':
      case 'equipamento_urbano':
        return 'Obra Pública / Habitação / Equipamento Urbano';
      case 'fiscalizacao':
      case 'estabelecimento':
      case 'processo':
        return 'Alvo / Estabelecimento Fiscalizado';
      default: return 'Instituição / Instalação Municipal';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Encaminhado':
        return (
          <span className="px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-300 rounded-full text-[11px] font-bold flex items-center gap-1">
            <Share2 className="w-3 h-3 text-amber-600" />
            Encaminhado ao Gestor
          </span>
        );
      case 'Recebido':
        return (
          <span className="px-2.5 py-1 bg-blue-50 text-blue-800 border border-blue-200 rounded-full text-[11px] font-bold flex items-center gap-1">
            <Clock className="w-3 h-3 text-blue-600" />
            Recebido no Balcão
          </span>
        );
      case 'Em análise':
        return (
          <span className="px-2.5 py-1 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-full text-[11px] font-bold flex items-center gap-1">
            <Clock className="w-3 h-3 text-indigo-600" />
            Em Análise Técnica
          </span>
        );
      case 'Em atendimento':
        return (
          <span className="px-2.5 py-1 bg-purple-50 text-purple-800 border border-purple-200 rounded-full text-[11px] font-bold flex items-center gap-1">
            <Layers className="w-3 h-3 text-purple-600" />
            Em Vistoria / Trâmite
          </span>
        );
      case 'Concluído':
        return (
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-full text-[11px] font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            Cadastrado no Sistema
          </span>
        );
      case 'Respondido':
        return (
          <span className="px-2.5 py-1 bg-teal-50 text-teal-800 border border-teal-200 rounded-full text-[11px] font-bold flex items-center gap-1">
            <MessageSquare className="w-3 h-3 text-teal-600" />
            Respondido
          </span>
        );
      case 'Convocado para Assinatura':
        return (
          <span className="px-2.5 py-1 bg-emerald-100 text-emerald-950 border border-emerald-300 rounded-full text-[11px] font-black flex items-center gap-1 shadow-xs">
            <CalendarCheck className="w-3.5 h-3.5 text-emerald-700" />
            Convocado p/ Assinatura (SMS)
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-[11px] font-bold">
            {status}
          </span>
        );
    }
  };

  // Abrir Modal de Convocatória Presencial & Notificação por SMS e E-mail
  const handleOpenConvocarModal = (prot: CitizenProtocol) => {
    setSelectedProtocol(prot);
    // Data padrão sugerida: daqui a 3 dias úteis
    const d = new Date();
    d.setDate(d.getDate() + 3);
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    setConvData(`${dia}/${mes}/${ano}`);
    setConvHorario('09:30');
    setConvLocal('Gabinete de Atendimento e Licenciamento – Edifício Sede da Administração Municipal de Cacuaco');
    setConvDocs('Bilhete de Identidade original do requerente, Cópia do NIF, Parecer técnico de vistoria, 2 Fotografias tipo passe');
    setConvParecer(`Processo de licenciamento analisado e deferido favoravelmente pela ${currentDirecaoObj.nome}. O requerente deve comparecer com os originais para assinatura do termo e recolha da licença.`);
    setConvEmail(prot.cidadaoEmail || '');
    setConvEnviarSms(true);
    setConvEnviarEmail(Boolean(prot.cidadaoEmail));
    setShowConvocarModal(true);
  };

  // Confirmar Convocatória Oficial e Disparo de Notificações
  const handleConfirmConvocar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProtocol || !convData.trim()) return;

    const res = convocarCidadaoParaAssinatura(
      {
        protocoloId: selectedProtocol.id,
        dataComparência: convData.trim(),
        horario: convHorario.trim(),
        localGabinete: convLocal.trim(),
        documentosNecessarios: convDocs.trim(),
        parecerDespacho: convParecer.trim(),
        enviarSms: convEnviarSms,
        enviarEmail: convEnviarEmail,
        emailDestino: convEmail.trim()
      },
      userName,
      userCargo,
      userEmail
    );

    if (res.success) {
      setModalError(null);
      setShowConvocarModal(false);
      loadData();
      onShowFeedback(res.message);
    } else {
      setModalError(res.message);
      onShowFeedback(`Erro: ${res.message}`);
    }
  };

  // Download exclusivo da Ficha Oficial timbrada (somente os dados do formulário, sem anexos)
  const handleDownloadProtocolPdf = (prot: CitizenProtocol) => {
    const pdfOpts = converterProtocoloParaPdfOptions(prot);
    const numLimpo = (prot.protocolo || 'PROT').replace(/[^a-zA-Z0-9_-]/g, '_');
    const pdfNome = `Ficha_Oficial_${numLimpo}.pdf`;
    descarregarSomenteFichaOficial(pdfOpts, pdfNome);
    onShowFeedback(`A descarregar Ficha Oficial em PDF do processo ${prot.protocolo}...`);
  };

  // Obter todos os anexos reais submetidos pelo munícipe
  const getAnexosCidadao = (prot: CitizenProtocol): PdfAttachmentInput[] => {
    return obterAnexosEnviadosProtocolo(prot);
  };

  // Download exclusivo do(s) documento(s) original(is) anexado(s) pelo munícipe
  const handleDownloadAnexoCidadao = async (prot: CitizenProtocol, specificAnexo?: PdfAttachmentInput) => {
    const anexos = specificAnexo ? [specificAnexo] : getAnexosCidadao(prot);
    if (anexos.length === 0) {
      onShowFeedback('Nenhum documento anexo foi encontrado neste processo.');
      return;
    }

    const res = await descarregarAnexosEnviados(anexos);
    if (res.baixados > 0) {
      onShowFeedback(
        res.baixados === 1
          ? `A descarregar documento enviado pelo munícipe: ${res.nomes[0]}...`
          : `A descarregar ${res.baixados} documentos anexados: ${res.nomes.join(', ')}...`
      );
    } else {
      onShowFeedback(`Aviso: o documento "${anexos[0]?.nome || 'anexo'}" não possui conteúdo disponível nesta sessão.`);
    }
  };

  // Abrir Modal de Cadastro de Entidade Pre-preenchido
  const handleOpenRegisterModal = (prot: CitizenProtocol) => {
    setModalError(null);
    setSelectedProtocol(prot);
    const d = prot.dadosCriacaoEntidade;

    // Determina tipo de entidade padrão com base na direção ou dados
    let defaultTipo: TipoEntidadeCriacao = 'outro';
    if (canonicalUserDirId === 'educacao') defaultTipo = 'escola';
    else if (canonicalUserDirId === 'saude') defaultTipo = 'centro_saude';
    else if (canonicalUserDirId === 'promocao') defaultTipo = 'mercado';
    else if (canonicalUserDirId === 'transportes') defaultTipo = 'transporte';
    else if (canonicalUserDirId === 'agricultura') defaultTipo = 'cooperativa';
    else if (canonicalUserDirId === 'social') defaultTipo = 'centro_apoio';
    else if (canonicalUserDirId === 'cultura') defaultTipo = 'centro_cultural';
    else if (canonicalUserDirId === 'energia') defaultTipo = 'chafariz';
    else if (canonicalUserDirId === 'infraestruturas' || canonicalUserDirId === 'obras') defaultTipo = 'obra';
    else if (canonicalUserDirId === 'fiscalizacao') defaultTipo = 'estabelecimento';

    setRegTipoEntidade(d?.tipoEntidade || defaultTipo);
    setRegNomeEntidade(
      d?.nomeEntidade ||
      prot.assunto
        .replace(/^Pedido de Registo e Licenciamento:\s*/i, '')
        .replace(/^Requerimento para Abertura e Licenciamento d[aeo]?\s*/i, '')
        .replace(/^Requerimento de Licenciamento d[aeo]?\s*/i, '')
        .trim()
    );
    setRegSigla(d?.sigla || '');
    setRegTipoGestao(d?.tipoGestao || 'privada');
    setRegDistrito(d?.distrito || prot.distrito || 'Sede');
    setRegBairro(d?.bairro || prot.bairro || '');
    setRegRua(d?.rua || '');
    setRegResponsavelNome(d?.responsavelNome || prot.cidadaoNome);
    setRegResponsavelCargo(d?.responsavelCargo || 'Director Geral / Responsável');
    setRegTelefone(d?.telefone || prot.cidadaoTelefone || '');
    setRegEmail(d?.email || prot.cidadaoEmail || '');
    setRegCapacidade(d?.capacidadeQtd || 100);
    setRegEspecialidade(d?.nivelEnsinoOuEspecialidade || (defaultTipo === 'escola' ? 'Ensino Médio Técnico' : 'Atendimento Geral'));
    setRegTurnos(d?.turnosOuHorario ? d.turnosOuHorario.join(', ') : 'Manhã, Tarde');
    setRegCursosServicos(d?.cursosOuServicos ? d.cursosOuServicos.join('\n') : 'Atendimento e Serviços Licenciados');
    setRegInfraestruturas(d?.infraestruturas ? d.infraestruturas.join('\n') : 'Instalações Funcionais, Gabinetes de Atendimento');
    setRegObservacoes(d?.observacoesTecnicas || `Aprovado pelo Gestor de Direção ${userName} em conformidade com o processo ${prot.protocolo}.`);

    setShowRegisterModal(true);
  };

  // Submeter Registo Oficial da Entidade
  const handleConfirmRegistration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProtocol) return;

    const payload: ProtocoloCriacaoEntidade = {
      tipoEntidade: regTipoEntidade,
      nomeEntidade: regNomeEntidade.trim(),
      sigla: regSigla.trim(),
      tipoGestao: regTipoGestao,
      distrito: regDistrito,
      bairro: regBairro.trim(),
      rua: regRua.trim(),
      responsavelNome: regResponsavelNome.trim(),
      responsavelCargo: regResponsavelCargo.trim(),
      telefone: regTelefone.trim(),
      email: regEmail.trim(),
      capacidadeQtd: Number(regCapacidade) || 100,
      nivelEnsinoOuEspecialidade: regEspecialidade.trim(),
      turnosOuHorario: regTurnos.split(',').map(t => t.trim()).filter(Boolean),
      cursosOuServicos: regCursosServicos.split('\n').map(s => s.trim()).filter(Boolean),
      infraestruturas: regInfraestruturas.split('\n').map(i => i.trim()).filter(Boolean),
      observacoesTecnicas: regObservacoes.trim(),
      documentoPdf: selectedProtocol.dadosCriacaoEntidade?.documentoPdf || (selectedProtocol.anexos?.[0] ? {
        nome: selectedProtocol.anexos[0].nomeOriginal,
        tamanho: selectedProtocol.anexos[0].tamanhoFormatado,
        dataUrl: selectedProtocol.anexos[0].urlPreview
      } : undefined)
    };

    const res = cadastrarEntidadePorProtocolo(
      selectedProtocol.id,
      payload,
      userName,
      userCargo,
      userEmail
    );

    if (res.success) {
      setModalError(null);
      setLastCreatedEntityId(res.entityId);
      setShowRegisterModal(false);
      setShowSuccessModal(true);
      loadData();
      onShowFeedback(`Entidade "${regNomeEntidade}" registada com sucesso no sistema sob o ID: ${res.entityId}!`);
      onNavigateToEntidade?.();
    } else {
      setModalError(res.message);
      onShowFeedback(`Erro: ${res.message}`);
    }
  };

  // Emitir Despacho / Parecer do Diretor
  const handleDespachoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProtocol || !despachoTexto.trim()) return;

    const allProtocols = getStoredProtocols();
    const idx = allProtocols.findIndex(p => p.id === selectedProtocol.id);
    if (idx === -1) return;

    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    const prot = allProtocols[idx];

    prot.status = novoStatusDespacho;
    prot.respostaOficial = despachoTexto.trim();
    prot.respondidoPor = `${userName} (${userCargo})`;
    prot.dataResposta = nowStr;

    prot.historicoTramitacao.push({
      data: nowStr,
      acao: `Despacho do Gestor de Direção: ${novoStatusDespacho}`,
      responsavel: `${userName} (${userCargo})`,
      setor: prot.setorResponsavel,
      observacao: despachoTexto.trim()
    });

    allProtocols[idx] = prot;
    saveStoredProtocols(allProtocols);

    // Sincronizar com Firestore / Backend
    apiEditarProtocolo({
      protocolo: prot.protocolo,
      status: prot.status,
      respostaOficial: prot.respostaOficial,
      respondidoPor: prot.respondidoPor,
      historicoTramitacao: prot.historicoTramitacao
    }).catch(err => console.warn('Aviso ao sincronizar despacho no Firestore:', err));

    // Enviar notificação oficial por SMS para o munícipe
    try {
      const smsTexto = `ADM. MUNICIPAL DE CACUACO: Prezado(a) ${prot.cidadaoNome}, o seu processo (${prot.protocolo}) recebeu despacho da ${currentDirecaoObj.nome}: "${despachoTexto.trim()}". Estado atual: ${novoStatusDespacho}.`;
      addComunicadoInstitucional({
        protocolo: prot.protocolo,
        fluxo: 'direcao_para_admin',
        canal: 'sms',
        urgencia: 'Normal',
        remetenteNome: userName,
        remetenteCargo: userCargo,
        remetenteEmail: userEmail,
        destinatarioTipo: 'todos',
        destinatarioNome: `${prot.cidadaoNome} (Munícipe)`,
        destinatarioTelefone: prot.cidadaoTelefone,
        direcaoDestinoId: prot.setorResponsavel || userDirecaoId || 'administracao',
        direcaoDestinoNome: currentDirecaoObj.nome || 'Direção Municipal',
        tipoComunicado: 'SMS de Notificação de Protocolo',
        assunto: `DESPACHO: ${prot.protocolo} - ${prot.assunto}`,
        mensagem: smsTexto,
        documentoPdf: prot.documentoPdf,
        cidadaoNome: prot.cidadaoNome,
        cidadaoTelefone: prot.cidadaoTelefone,
        cidadaoBairro: prot.bairro,
        protocoloOriginal: prot.protocolo,
        smsEntregue: true,
        smsOperadora: 'Unitel',
        smsNumeroDestino: prot.cidadaoTelefone,
        status: 'Enviado por SMS',
        despachoOficial: {
          texto: despachoTexto.trim(),
          responsavel: userName,
          cargoDespachante: userCargo,
          data: new Date().toLocaleDateString('pt-PT')
        }
      });
    } catch (e) {
      console.warn('Aviso ao registar SMS do despacho:', e);
    }

    logAuditEvent({
      utilizadorNome: userName,
      utilizadorEmail: userEmail,
      cargo: userCargo,
      acao: 'Emissão de Despacho de Direção em Protocolo',
      modulo: 'Gestão de Protocolos & Entidades',
      detalhes: `Despacho emitido no protocolo ${prot.protocolo} com estado ${novoStatusDespacho}: "${despachoTexto.substring(0, 80)}..."`
    });

    addNotification({
      titulo: `Despacho Emitido: ${prot.protocolo}`,
      mensagem: `${userName} emitiu parecer técnico no protocolo de ${prot.cidadaoNome}.`,
      tipo: 'protocolo'
    });

    setShowDispatchModal(false);
    setDespachoTexto('');
    loadData();
    onShowFeedback(`Despacho oficial registado com sucesso para o protocolo ${prot.protocolo}.`);
  };

  // 1. AÇÃO DA DIREÇÃO: Validar / Deferir Documento
  const handleValidarProtocolo = (prot: CitizenProtocol) => {
    const all = getStoredProtocols();
    const idx = all.findIndex(p => p.id === prot.id || p.protocolo === prot.protocolo);
    if (idx === -1) return;

    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    const p = { ...all[idx] };
    p.status = 'Validado pela Direção';
    p.respostaOficial = `Processo analisado e deferido favoravelmente pela ${currentDirecaoObj.nome}.`;
    p.respondidoPor = `${userName} (${userCargo})`;
    p.dataResposta = nowStr;

    p.historicoTramitacao = [
      ...(p.historicoTramitacao || []),
      {
        data: nowStr,
        acao: `Validação Oficial pela ${currentDirecaoObj.nome}`,
        responsavel: `${userName} (${userCargo})`,
        setor: currentDirecaoObj.nome,
        observacao: `Documento validado e homologado com parecer favorável pela Direção competente.`
      }
    ];

    all[idx] = p;
    saveStoredProtocols(all);

    apiEditarProtocolo({
      protocolo: p.protocolo,
      status: p.status,
      respostaOficial: p.respostaOficial,
      respondidoPor: p.respondidoPor,
      historicoTramitacao: p.historicoTramitacao
    }).catch(err => console.warn('Aviso ao sincronizar validação no Firestore:', err));

    logAuditEvent({
      utilizadorNome: userName,
      utilizadorEmail: userEmail,
      cargo: userCargo,
      acao: 'Validação de Protocolo pela Direção',
      modulo: 'Gestão de Protocolos & Entidades',
      detalhes: `Protocolo ${p.protocolo} validado pela ${currentDirecaoObj.nome}`
    });

    loadData();
    onShowFeedback(`Documento ${p.protocolo} validado com sucesso pela Direção!`);
  };

  // 2. AÇÃO DA DIREÇÃO: Encaminhar para Secretaria Geral
  const handleConfirmEncaminharSecretariaGeral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!protocoloParaEncaminhar) return;

    const all = getStoredProtocols();
    const idx = all.findIndex(p => p.id === protocoloParaEncaminhar.id || p.protocolo === protocoloParaEncaminhar.protocolo);
    if (idx === -1) return;

    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    const p = { ...all[idx] };
    p.status = 'Encaminhado para Secretaria Geral';
    p.setorResponsavel = 'Secretaria Geral';
    (p as any).direcaoDestinoId = 'secretaria_geral';
    p.encaminhadoPorAtendente = true;

    const despachoNota = notaEncaminhamento.trim() || `Encaminhado à Secretaria Geral por despacho da ${currentDirecaoObj.nome} para tramitação oficial.`;

    p.historicoTramitacao = [
      ...(p.historicoTramitacao || []),
      {
        data: nowStr,
        acao: `Encaminhamento para Secretaria Geral`,
        responsavel: `${userName} (${userCargo})`,
        setor: 'Secretaria Geral',
        observacao: despachoNota
      }
    ];

    all[idx] = p;
    saveStoredProtocols(all);

    apiEditarProtocolo({
      protocolo: p.protocolo,
      status: p.status,
      setorResponsavel: p.setorResponsavel,
      direcaoDestinoId: 'secretaria_geral',
      historicoTramitacao: p.historicoTramitacao
    }).catch(err => console.warn('Aviso ao sincronizar reencaminhamento no Firestore:', err));

    logAuditEvent({
      utilizadorNome: userName,
      utilizadorEmail: userEmail,
      cargo: userCargo,
      acao: 'Encaminhamento de Protocolo à Secretaria Geral',
      modulo: 'Gestão de Protocolos & Entidades',
      detalhes: `Protocolo ${p.protocolo} encaminhado à Secretaria Geral por ${userName}`
    });

    setProtocoloParaEncaminhar(null);
    setNotaEncaminhamento('');
    loadData();
    onShowFeedback(`Documento ${p.protocolo} encaminhado com sucesso para a Secretaria Geral.`);
  };

  // 3. AÇÃO DA DIREÇÃO: Apagar da Direção
  const handleConfirmApagarProtocolo = () => {
    if (!protocoloParaApagar) return;

    const all = getStoredProtocols();
    const filtrados = all.filter(p => p.id !== protocoloParaApagar.id && p.protocolo !== protocoloParaApagar.protocolo);
    saveStoredProtocols(filtrados);

    logAuditEvent({
      utilizadorNome: userName,
      utilizadorEmail: userEmail,
      cargo: userCargo,
      acao: 'Eliminação de Protocolo da Direção',
      modulo: 'Gestão de Protocolos & Entidades',
      detalhes: `Protocolo ${protocoloParaApagar.protocolo} eliminado da pasta da ${currentDirecaoObj.nome}`
    });

    onShowFeedback(`Documento ${protocoloParaApagar.protocolo} eliminado com sucesso da Direção.`);
    setProtocoloParaApagar(null);
    loadData();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* 1. CABEÇALHO DA JURISDIÇÃO DA DIREÇÃO MUNICIPAL */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 rounded-2xl p-6 text-white shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-amber-400/20 text-amber-300 border border-amber-400/40 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                Jurisdição Setorial Oficial
              </span>
              <span className="text-xs text-slate-400 font-medium">Nível 3 • Gestor de Direção</span>
            </div>
            
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
              <FileText className="w-7 h-7 text-indigo-400" />
              Protocolos & Requerimentos da {currentDirecaoObj.nome}
            </h2>
            <p className="text-xs md:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Receba requerimentos de cidadãos encaminhados pelos atendentes do Balcão Único, analise pedidos de abertura e licenciamento de novas entidades (escolas, hospitais, mercados, lojas, cantinas e transportes) e <strong>cadastre-as oficialmente no sistema municipal</strong>.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-center">
            <div className="bg-slate-800/80 backdrop-blur-xs px-4 py-3 rounded-xl border border-slate-700 text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Gestor em Funções</span>
              <p className="text-xs font-bold text-amber-300">{userName}</p>
              <p className="text-[11px] text-slate-300">{userCargo}</p>
            </div>
          </div>
        </div>

        {/* CARDS DE INDICADORES KPI */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-700/60">
          <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">Total Recebidos</span>
              <FileText className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-2xl font-black text-white mt-1">{totalRecebidos}</p>
            <span className="text-[10px] text-slate-400">Todos os protocolos no setor</span>
          </div>

          <div className="bg-amber-950/40 p-3.5 rounded-xl border border-amber-600/40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-200 uppercase tracking-wider">Criar Entidade Pendente</span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            </div>
            <p className="text-2xl font-black text-amber-300 mt-1">{pendentesAnalise}</p>
            <span className="text-[10px] text-amber-300/80">Aguardando registo/análise</span>
          </div>

          <div className="bg-purple-950/40 p-3.5 rounded-xl border border-purple-600/40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-purple-200 uppercase tracking-wider">Em Vistoria</span>
              <Clock className="w-4 h-4 text-purple-400" />
            </div>
            <p className="text-2xl font-black text-purple-300 mt-1">{emVistoria}</p>
            <span className="text-[10px] text-purple-300/80">Em inspeção técnica no terreno</span>
          </div>

          <div className="bg-emerald-950/40 p-3.5 rounded-xl border border-emerald-600/40">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-200 uppercase tracking-wider">Cadastrados no Sistema</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-emerald-300 mt-1">{cadastradosNoSistema}</p>
            <span className="text-[10px] text-emerald-300/80">Homologados oficialmente</span>
          </div>
        </div>
      </div>

      {/* 2. TABS & BARRA DE FILTROS */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-4">
        {/* TAB BUTTONS */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 w-full sm:w-auto">
            <button
              onClick={() => setActiveTab('requerimentos')}
              className={`w-full sm:w-auto px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between sm:justify-start gap-2 cursor-pointer ${
                activeTab === 'requerimentos'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="truncate">Requerimentos de Criação</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${activeTab === 'requerimentos' ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-800'}`}>
                {requerimentosCriacao.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('todos')}
              className={`w-full sm:w-auto px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between sm:justify-start gap-2 cursor-pointer ${
                activeTab === 'todos'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <FileText className="w-4 h-4 shrink-0" />
                <span className="truncate">Todos os Protocolos</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${activeTab === 'todos' ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-800'}`}>
                {protocols.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('cadastrados')}
              className={`w-full sm:w-auto px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-between sm:justify-start gap-2 cursor-pointer ${
                activeTab === 'cadastrados'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="truncate">Entidades Cadastradas</span>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${activeTab === 'cadastrados' ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-800'}`}>
                {cadastradosNoSistema}
              </span>
            </button>
          </div>

          <div className="text-xs text-slate-500 font-medium">
            Mostrando <strong>{filteredProtocols.length}</strong> de {protocols.length} processos
          </div>
        </div>

        {/* INPUTS DE FILTRO */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquisar por nº protocolo, requerente, entidade..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-indigo-600 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-600"
            >
              <option value="todos">Todos os Estados</option>
              <option value="Encaminhado">Encaminhado pelo Atendente</option>
              <option value="Em análise">Em Análise Técnica</option>
              <option value="Em atendimento">Em Vistoria / Atendimento</option>
              <option value="Concluído">Concluído / Cadastrado</option>
              <option value="Respondido">Respondido</option>
            </select>
          </div>

          <div>
            <select
              value={filtroDistrito}
              onChange={(e) => setFiltroDistrito(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-600"
            >
              <option value="todos">Todos os Distritos</option>
              <option value="Cacuaco Sede">Cacuaco Sede</option>
              <option value="Kikolo">Kikolo</option>
              <option value="Mulenvos">Mulenvos</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {filteredProtocols.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
            <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mx-auto">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800">Nenhum protocolo encontrado</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Não existem requerimentos com os filtros selecionados para a {currentDirecaoObj.nome}. Quando os atendentes encaminharem requerimentos de criação de entidades, eles aparecerão aqui.
            </p>
          </div>
        ) : (
          filteredProtocols.map((prot) => {
            const isRequerimento = !!prot.dadosCriacaoEntidade;
            const entidadeData = prot.dadosCriacaoEntidade;
            const isCadastrado = prot.status === 'Concluído' && !!entidadeData?.entidadeCriadaId;

            return (
              <div 
                key={prot.id} 
                className={`bg-white rounded-2xl p-5 border transition-all duration-200 hover:shadow-md ${
                  isCadastrado 
                    ? 'border-emerald-200 bg-emerald-50/10' 
                    : isRequerimento 
                      ? 'border-indigo-200/90 shadow-xs' 
                      : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Informações Principais */}
                  <div className="space-y-2.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg border border-slate-200">
                        {prot.protocolo}
                      </span>
                      
                      {getStatusBadge(prot.status)}

                      {isRequerimento && (
                        <span className="px-2.5 py-1 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-full text-[11px] font-extrabold flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-indigo-600" />
                          Requerimento de Nova Entidade
                        </span>
                      )}

                      <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                        <Calendar className="w-3.5 h-3.5" />
                        {prot.dataSubmissao}
                      </span>
                    </div>

                    {/* Assunto do Protocolo */}
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {prot.assunto}
                    </h3>

                    {/* Bloco de Destaque da Entidade Solicitada (Se for Requerimento) */}
                    {isRequerimento && entidadeData && (
                      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 text-xs grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        <div className="flex items-start gap-2.5">
                          <div className="p-2 bg-white rounded-lg border border-slate-200 shrink-0 mt-0.5">
                            {getEntityIcon(entidadeData.tipoEntidade)}
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                              {getEntityTypeName(entidadeData.tipoEntidade)}
                            </span>
                            <strong className="text-slate-900 font-bold text-xs">{entidadeData.nomeEntidade}</strong>
                            {entidadeData.sigla && <span className="text-slate-500 ml-1">({entidadeData.sigla})</span>}
                          </div>
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Localização & Tipo</span>
                          <p className="text-slate-700 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <strong>{entidadeData.distrito}</strong> • {entidadeData.bairro}
                          </p>
                          <span className="text-[11px] text-slate-500 font-medium capitalize">
                            Gestão {entidadeData.tipoGestao || 'Privada'} • {entidadeData.capacidadeQtd || 100} Lugares/Alunos
                          </span>
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Responsável / Promotor</span>
                          <p className="text-slate-800 font-bold mt-0.5">{entidadeData.responsavelNome}</p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {entidadeData.telefone || prot.cidadaoTelefone}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Resumo do Pedido do Cidadão & Despacho do Atendente */}
                    <div className="text-xs text-slate-600 bg-slate-50/70 p-3 rounded-xl border border-slate-200/60 space-y-1">
                      <p className="italic">
                        "{prot.mensagem.length > 180 ? `${prot.mensagem.substring(0, 180)}...` : prot.mensagem}"
                      </p>
                      <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/40">
                        <span>Requerente: <strong>{prot.cidadaoNome}</strong> (BI: {prot.bi || 'Apresentado'})</span>
                        <span className="text-amber-700 font-semibold">Encaminhado pelo Atendente do Balcão Único</span>
                      </div>
                    </div>

                    {/* Documento(s) Anexado(s) pelo Munícipe (Se existir) */}
                    {(() => {
                      const anexosProt = obterAnexosEnviadosProtocolo(prot);
                      if (anexosProt.length === 0) return null;
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="p-1 bg-emerald-200/80 text-emerald-800 rounded-md">
                              <Paperclip className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-extrabold uppercase text-[10px] tracking-wider text-emerald-800 shrink-0">
                              {anexosProt.length > 1 ? `Documentos Enviados (${anexosProt.length}):` : 'Documento PDF Anexo:'}
                            </span>
                            <span className="font-bold truncate max-w-[200px] sm:max-w-xs text-slate-900">
                              {anexosProt.map(a => a.nome).join(', ')}
                            </span>
                            {anexosProt.length === 1 && anexosProt[0]?.tamanho && (
                              <span className="text-[10px] text-emerald-700 font-mono">
                                ({anexosProt[0].tamanho})
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDownloadAnexoCidadao(prot)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-[11px] transition-colors shadow-xs cursor-pointer"
                            title="Descarregar ficheiro(s) anexado(s) pelo munícipe"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            {anexosProt.length > 1 ? `Descarregar Anexos (${anexosProt.length})` : 'Descarregar Anexo'}
                          </button>
                        </div>
                      );
                    })()}

                    {/* Se já foi cadastrado no sistema */}
                    {isCadastrado && (
                      <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 text-xs flex items-center justify-between text-emerald-900">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <strong>Entidade Oficialmente Registada no Sistema!</strong>
                            <span className="block text-[11px] text-emerald-700">
                              Código Oficial: <span className="font-mono font-bold">{entidadeData?.entidadeCriadaId}</span> • Registado por {entidadeData?.cadastradoPor} em {entidadeData?.dataCadastroSistema}
                            </span>
                          </div>
                        </div>
                        {onNavigateToModule && (
                          <button
                            onClick={() => {
                              if (entidadeData?.tipoEntidade === 'escola') onNavigateToModule('escolas');
                              else if (entidadeData?.tipoEntidade === 'hospital' || entidadeData?.tipoEntidade === 'centro_saude') onNavigateToModule('hospitais');
                              else if (entidadeData?.tipoEntidade === 'transporte') onNavigateToModule('transportes');
                              else if (entidadeData?.tipoEntidade === 'cooperativa') onNavigateToModule('agricultura');
                              else onNavigateToModule('promocao');
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                          >
                            Ver na Lista de Entidades
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Banner de Convocatória para Assinatura Presencial (Se convocado) */}
                    {prot.dadosConvocatoria?.dataComparência && (
                      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-emerald-50/90 border-2 border-emerald-400 rounded-xl text-xs text-emerald-950 shadow-xs">
                        <div className="flex items-start gap-2.5">
                          <div className="p-1.5 bg-emerald-200 text-emerald-900 rounded-lg shrink-0 mt-0.5">
                            <CalendarCheck className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-black uppercase text-[10px] tracking-wider text-emerald-800 block">
                              Convocatória Oficial Emitida para Assinatura Presencial:
                            </span>
                            <p className="font-bold text-slate-900 mt-0.5">
                              Data Marcada: <span className="text-emerald-800 font-extrabold">{prot.dadosConvocatoria.dataComparência}</span> às <span className="text-emerald-800 font-extrabold">{prot.dadosConvocatoria.horario}</span> • Local: {prot.dadosConvocatoria.localGabinete}
                            </p>
                            <p className="text-[11px] text-slate-600 mt-0.5">
                              Documentos requeridos: <strong className="text-slate-800">{prot.dadosConvocatoria.documentosNecessarios}</strong>
                            </p>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full mt-1">
                              <Smartphone className="w-3 h-3" />
                              Notificação SMS expedida para {prot.dadosConvocatoria.smsTelefone || prot.cidadaoTelefone}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownloadProtocolPdf(prot)}
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                          title="Descarregar PDF Oficial com Convocatória e Carimbo"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          Descarregar Convocatória (PDF)
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Ações com Autonomia Total do Gestor de Direção */}
                  <div className="flex lg:flex-col items-center justify-end gap-1.5 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 pt-3 lg:pt-0 lg:pl-4 min-w-[210px]">
                    {/* Ação 1: Validar */}
                    <button
                      onClick={() => handleValidarProtocolo(prot)}
                      className="w-full px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                      title="Validar e homologar formalmente este documento na Direção"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Validar Documento
                    </button>

                    {/* Ação 2: Encaminhar para Secretaria Geral */}
                    <button
                      onClick={() => {
                        setProtocoloParaEncaminhar(prot);
                        setNotaEncaminhamento('');
                      }}
                      className="w-full px-3 py-1.5 bg-[#1054A3] hover:bg-blue-800 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                      title="Encaminhar este documento para a Secretaria Geral"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Encaminhar p/ Secretaria Geral
                    </button>

                    {/* Ação 3: Apagar */}
                    <button
                      onClick={() => setProtocoloParaApagar(prot)}
                      className="w-full px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      title="Eliminar este documento da alçada da Direção"
                    >
                      <X className="w-3.5 h-3.5" />
                      Apagar da Direção
                    </button>

                    {/* Botão Convocar para Assinatura (SMS) */}
                    <button
                      onClick={() => handleOpenConvocarModal(prot)}
                      className="w-full px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      title="Convocar cidadão por SMS para assinatura presencial com documentos"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-slate-700" />
                      Convocar p/ Assinatura (SMS)
                    </button>

                    {/* Botão Emitir Despacho / Parecer */}
                    <button
                      onClick={() => {
                        setSelectedProtocol(prot);
                        setNovoStatusDespacho(prot.status as any);
                        setShowDispatchModal(true);
                      }}
                      className="w-full px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
                      Emitir Parecer
                    </button>

                    {/* Botão Descarregar Ficha em PDF */}
                    <button
                      onClick={() => handleDownloadProtocolPdf(prot)}
                      className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      title="Descarregar Ficha Oficial do Processo em PDF"
                    >
                      <FileDown className="w-3.5 h-3.5 text-slate-600" />
                      Ficha Oficial PDF
                    </button>

                    {/* Botão Documento(s) Anexo(s) do Munícipe (quando existir) */}
                    {(() => {
                      const anexosProt = getAnexosCidadao(prot);
                      if (anexosProt.length === 0) return null;
                      return (
                        <button
                          onClick={() => handleDownloadAnexoCidadao(prot)}
                          className="w-full px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                          title={`Descarregar documento(s) anexado(s): ${anexosProt.map(a => a.nome).join(', ')}`}
                        >
                          <Paperclip className="w-3.5 h-3.5 text-amber-700" />
                          {anexosProt.length > 1 ? `Docs. Anexos (${anexosProt.length})` : 'Doc. Anexo'}
                        </button>
                      );
                    })()}

                    {/* Botão Ver Detalhes */}
                    <button
                      onClick={() => {
                        setSelectedProtocol(prot);
                        setShowViewModal(true);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      Ver Dossier
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 4. MODAL DETALHADO: DOSSIER DO PROTOCOLO */}
      {showViewModal && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-5 flex items-center justify-between border-b border-slate-800">
              <div>
                <span className="text-[10px] font-mono text-amber-400 font-bold block uppercase tracking-wider">
                  Dossier Completo do Protocolo
                </span>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  {selectedProtocol.protocolo}
                  {getStatusBadge(selectedProtocol.status)}
                </h3>
              </div>

              <button
                onClick={() => setShowViewModal(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Informações do Promotor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Cidadão / Promotor</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedProtocol.cidadaoNome}</p>
                  <p className="text-slate-600">Telefone: {selectedProtocol.cidadaoTelefone}</p>
                  {selectedProtocol.cidadaoEmail && <p className="text-slate-600">Email: {selectedProtocol.cidadaoEmail}</p>}
                  {selectedProtocol.bi && <p className="font-mono text-slate-600">BI: {selectedProtocol.bi}</p>}
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Localização do Pedido</span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedProtocol.distrito}</p>
                  <p className="text-slate-600">Bairro: {selectedProtocol.bairro}</p>
                  <p className="text-slate-600">Setor: {selectedProtocol.setorResponsavel}</p>
                </div>
              </div>

              {/* Dados da Entidade Proposta */}
              {selectedProtocol.dadosCriacaoEntidade && (
                <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-4 space-y-3 text-xs">
                  <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600" />
                    Ficha Técnica da Entidade Proposta
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700">
                    <div>
                      <strong>Nome Proposto:</strong> {selectedProtocol.dadosCriacaoEntidade.nomeEntidade}
                      {selectedProtocol.dadosCriacaoEntidade.sigla && ` (${selectedProtocol.dadosCriacaoEntidade.sigla})`}
                    </div>
                    <div>
                      <strong>Tipo de Entidade:</strong> {getEntityTypeName(selectedProtocol.dadosCriacaoEntidade.tipoEntidade)}
                    </div>
                    <div>
                      <strong>Responsável Indicado:</strong> {selectedProtocol.dadosCriacaoEntidade.responsavelNome} ({selectedProtocol.dadosCriacaoEntidade.responsavelCargo})
                    </div>
                    <div>
                      <strong>Capacidade Prevista:</strong> {selectedProtocol.dadosCriacaoEntidade.capacidadeQtd} utentes/alunos
                    </div>
                    <div className="sm:col-span-2">
                      <strong>Endereço:</strong> {selectedProtocol.dadosCriacaoEntidade.distrito}, {selectedProtocol.dadosCriacaoEntidade.bairro}, {selectedProtocol.dadosCriacaoEntidade.rua}
                    </div>
                  </div>

                  {selectedProtocol.dadosCriacaoEntidade.cursosOuServicos && selectedProtocol.dadosCriacaoEntidade.cursosOuServicos.length > 0 && (
                    <div>
                      <strong className="block text-[11px] text-indigo-900 font-bold mb-1">Cursos / Serviços Propostos:</strong>
                      <ul className="list-disc list-inside space-y-0.5 text-slate-600">
                        {selectedProtocol.dadosCriacaoEntidade.cursosOuServicos.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Mensagem e Assunto */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Descrição do Pedido do Munícipe
                </span>
                <p className="text-xs text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200 leading-relaxed italic">
                  "{selectedProtocol.mensagem}"
                </p>
              </div>

              {/* Convocatória Emitida (Se houver) */}
              {selectedProtocol.dadosConvocatoria?.dataComparência && (
                <div className="p-4 bg-emerald-50 border-2 border-emerald-400 rounded-xl space-y-2 text-xs text-emerald-950">
                  <div className="flex items-center gap-2 font-black text-emerald-900 uppercase tracking-wider text-[11px]">
                    <CalendarCheck className="w-4 h-4 text-emerald-700" />
                    Convocatória Oficial para Assinatura Presencial
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-500 font-medium">Data Marcada:</span> <strong className="text-emerald-900">{selectedProtocol.dadosConvocatoria.dataComparência}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-medium">Horário:</span> <strong className="text-emerald-900">{selectedProtocol.dadosConvocatoria.horario}</strong>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500 font-medium">Local / Gabinete:</span> <strong>{selectedProtocol.dadosConvocatoria.localGabinete}</strong>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-slate-500 font-medium">Documentos a Apresentar:</span> <strong>{selectedProtocol.dadosConvocatoria.documentosNecessarios}</strong>
                    </div>
                    {selectedProtocol.dadosConvocatoria.smsEnviada && (
                      <div className="sm:col-span-2 text-[11px] text-emerald-700 font-semibold bg-emerald-100/70 p-2 rounded-lg flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5" />
                        Notificação SMS expedida para {selectedProtocol.dadosConvocatoria.smsTelefone || selectedProtocol.cidadaoTelefone} ({selectedProtocol.dadosConvocatoria.dataEnvioSms})
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Documento PDF Comprovativo Submetido */}
              <div className="p-3.5 bg-emerald-50/90 border border-emerald-300 rounded-xl space-y-2.5 text-xs">
                <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-emerald-700" />
                  Ficha Oficial & Documento Anexado do Processo
                </span>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 bg-emerald-100 text-emerald-800 rounded-lg flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 text-emerald-700" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {`Ficha_Oficial_${selectedProtocol.protocolo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`}
                      </p>
                      <span className="text-[10px] text-slate-500 font-mono">
                        Gerado eletronicamente com Insígnia da República e selo digital
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadProtocolPdf(selectedProtocol)}
                    className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold flex items-center gap-1.5 text-xs shadow-xs transition-colors cursor-pointer"
                    title="Descarregar Ficha Oficial em PDF"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Descarregar Ficha Oficial
                  </button>
                </div>

                {getAnexosCidadao(selectedProtocol).map((anx, idx) => (
                  <div key={`${selectedProtocol.id}-anx-${idx}`} className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-emerald-200/80">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 bg-amber-100 text-amber-800 rounded-lg flex items-center justify-center shrink-0">
                        <Paperclip className="w-4 h-4 text-amber-700" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {anx.nome || `Documento_Anexo_${idx + 1}.pdf`}
                        </p>
                        <span className="text-[10px] text-amber-800 font-mono">
                          Documento enviado pelo munícipe {anx.tamanho ? `(${anx.tamanho})` : ''}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadAnexoCidadao(selectedProtocol, anx)}
                      className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold flex items-center gap-1.5 text-xs shadow-xs transition-colors cursor-pointer"
                      title="Descarregar documento original anexado pelo munícipe"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Baixar Doc. Anexo
                    </button>
                  </div>
                ))}
              </div>

              {/* Histórico Completo de Tramitação */}
              <div className="space-y-3 pt-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                  Histórico de Encaminhamento & Tramitação
                </span>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedProtocol.historicoTramitacao?.map((h, i) => (
                    <div key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{h.acao}</span>
                        <span className="font-mono text-[10px] text-slate-400">{h.data}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Responsável: <strong>{h.responsavel}</strong> ({h.setor})
                      </p>
                      {h.observacao && <p className="text-[11px] text-slate-500 italic">{h.observacao}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-slate-100 p-4 border-t border-slate-200 flex justify-end items-center">
              <button
                onClick={() => setShowViewModal(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MODAL: EMITIR DESPACHO / PARECER DO DIRETOR */}
      {showDispatchModal && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleDespachoSubmit} className="bg-white rounded-2xl max-w-xl w-full shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="bg-indigo-900 text-white p-4 flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                Emitir Parecer / Despacho — {selectedProtocol.protocolo}
              </h3>
              <button type="button" onClick={() => setShowDispatchModal(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border text-xs text-slate-700">
                <strong>Requerente:</strong> {selectedProtocol.cidadaoNome}<br/>
                <strong>Assunto:</strong> {selectedProtocol.assunto}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Atualizar Estado do Processo *
                </label>
                <select
                  value={novoStatusDespacho}
                  onChange={(e) => setNovoStatusDespacho(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-600"
                >
                  <option value="Em análise">Em Análise Técnica (Aguardando Vistoria)</option>
                  <option value="Em atendimento">Em Atendimento / Vistoria Agendada no Local</option>
                  <option value="Respondido">Respondido (Esclarecimento Emitido)</option>
                  <option value="Concluído">Concluído / Aprovado</option>
                  <option value="Arquivado">Arquivado / Indeferido</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Parecer Técnico / Despacho do Diretor Municipal *
                </label>
                <textarea
                  required
                  rows={4}
                  value={despachoTexto}
                  onChange={(e) => setDespachoTexto(e.target.value)}
                  placeholder="Escreva aqui a orientação técnica, data prevista para vistoria sanitária/pedagógica ou despacho de deferimento..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-indigo-600"
                />
              </div>
            </div>

            <div className="bg-slate-100 p-4 border-t flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDispatchModal(false)}
                className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md"
              >
                Registar Despacho Oficial
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5.1 MODAL PRINCIPAL: CONVOCATÓRIA OFICIAL PARA ASSINATURA & DISPARO DE SMS */}
      {showConvocarModal && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleConfirmConvocar} className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl animate-in zoom-in-95 duration-200 overflow-hidden my-4">
            <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-5 flex items-center justify-between border-b border-emerald-700/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-emerald-300" />
                </div>
                <div>
                  <span className="text-[10px] font-mono text-emerald-300 font-bold uppercase tracking-wider block">
                    Tratamento Oficial de Licenciamento • Notificação por SMS
                  </span>
                  <h3 className="font-extrabold text-base flex items-center gap-2">
                    Convocatória para Assinatura Presencial — {selectedProtocol.protocolo}
                  </h3>
                </div>
              </div>
              <button 
                type="button" 
                onClick={() => setShowConvocarModal(false)} 
                className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Ficha Resumida do Munícipe */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2 mb-1">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Requerente / Promotor:</span>
                    <strong className="text-slate-900 text-sm">{selectedProtocol.cidadaoNome}</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Contacto Telefónico (SMS):</span>
                    <span className="font-mono font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {selectedProtocol.cidadaoTelefone}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-400 font-medium">B.I. / NIF:</span> <strong>{selectedProtocol.bi || 'Apresentado'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Localização:</span> <strong>Distrito {selectedProtocol.distrito}, Bairro {selectedProtocol.bairro}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-400 font-medium">Objeto / Assunto:</span> <strong>{selectedProtocol.assunto}</strong>
                  </div>
                </div>
              </div>

              {/* Data e Horário da Convocatória */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center justify-between">
                    <span>Data Marcada para Comparecência *</span>
                    <span className="text-[10px] text-emerald-700 font-normal">Ex: 15/10/2026</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={convData}
                    onChange={(e) => setConvData(e.target.value)}
                    placeholder="DD/MM/AAAA"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                  {/* Atalhos Rápidos de Data */}
                  <div className="flex gap-1.5 mt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 1);
                        setConvData(`${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`);
                      }}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded"
                    >
                      Amanhã
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 3);
                        setConvData(`${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`);
                      }}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded"
                    >
                      +3 Dias
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + 7);
                        setConvData(`${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`);
                      }}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded"
                    >
                      +1 Semana
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Horário de Atendimento *
                  </label>
                  <input
                    type="text"
                    required
                    value={convHorario}
                    onChange={(e) => setConvHorario(e.target.value)}
                    placeholder="Ex: 09:30 ou 14:00"
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:bg-white"
                  />
                  <div className="flex gap-1.5 mt-1.5">
                    <button
                      type="button"
                      onClick={() => setConvHorario('09:00')}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded"
                    >
                      09:00
                    </button>
                    <button
                      type="button"
                      onClick={() => setConvHorario('10:30')}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded"
                    >
                      10:30
                    </button>
                    <button
                      type="button"
                      onClick={() => setConvHorario('14:00')}
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded"
                    >
                      14:00
                    </button>
                  </div>
                </div>
              </div>

              {/* Local / Gabinete */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Local / Gabinete de Comparecência *
                </label>
                <input
                  type="text"
                  required
                  value={convLocal}
                  onChange={(e) => setConvLocal(e.target.value)}
                  placeholder="Ex: Gabinete de Atendimento e Licenciamento – Edifício Sede da Administração"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:bg-white font-medium"
                />
              </div>

              {/* Documentos Necessários para Assinatura */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center justify-between">
                  <span>Documentos Originais a Apresentar para Assinatura *</span>
                  <span className="text-[10px] text-slate-500 font-normal">Serão inseridos no SMS e no PDF</span>
                </label>
                <textarea
                  required
                  rows={2}
                  value={convDocs}
                  onChange={(e) => setConvDocs(e.target.value)}
                  placeholder="Ex: Bilhete de Identidade original, Cópia do NIF, Parecer técnico de vistoria, 2 Fotos tipo passe..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:bg-white font-medium"
                />
              </div>

              {/* Parecer Técnico do Diretor */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Parecer / Despacho Oficial do Diretor Municipal *
                </label>
                <textarea
                  required
                  rows={2}
                  value={convParecer}
                  onChange={(e) => setConvParecer(e.target.value)}
                  placeholder="Despacho de deferimento e orientações técnicas..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:bg-white font-medium"
                />
              </div>

              {/* Opções de Notificação ao Munícipe (E-mail & SMS) */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider block">
                  Canais de Notificação ao Munícipe
                </span>

                {/* Opção E-mail */}
                <div className="space-y-1.5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={convEnviarEmail}
                      onChange={(e) => setConvEnviarEmail(e.target.checked)}
                      className="w-4 h-4 text-[#1054A3] rounded focus:ring-[#1054A3]"
                    />
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#1054A3]" />
                      Enviar Convocatória por E-mail
                    </span>
                  </label>

                  {convEnviarEmail && (
                    <div className="pl-6 pt-1">
                      <input
                        type="email"
                        required={convEnviarEmail}
                        placeholder="exemplo@gmail.com ou email.do.municipe@gmail.com"
                        value={convEmail}
                        onChange={(e) => setConvEmail(e.target.value)}
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg text-slate-800 text-xs focus:outline-none focus:border-[#1054A3]"
                      />
                    </div>
                  )}
                </div>

                {/* Opção SMS */}
                <div className="pt-2 border-t border-slate-200/80">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={convEnviarSms}
                      onChange={(e) => setConvEnviarSms(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                    />
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-emerald-700" />
                      Enviar Notificação por SMS para o telefone registado
                    </span>
                  </label>
                  <p className="text-[10px] text-slate-500 pl-6 mt-0.5">
                    Contacto: {selectedProtocol.cidadaoTelefone}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-100 p-4 border-t flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                O PDF oficial será automaticamente atualizado com a faixa de convocatória e selo digital.
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowConvocarModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Emitir Convocatória & Enviar SMS
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 6. MODAL CRÍTICO: EFETIVAR REGISTO DA ENTIDADE NO SISTEMA MUNICIPAL */}
      {showRegisterModal && selectedProtocol && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-200">
            <form onSubmit={handleConfirmRegistration}>
              <div className="bg-gradient-to-r from-indigo-900 to-emerald-900 text-white p-5 flex items-center justify-between border-b border-indigo-800">
                <div>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold block uppercase tracking-wider">
                    Homologação & Registo Oficial no Sistema
                  </span>
                  <h3 className="text-lg font-extrabold flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-400" />
                    Cadastrar Nova Entidade via Protocolo {selectedProtocol.protocolo}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="p-1 hover:bg-white/10 rounded-lg text-white/80 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-5">
                {modalError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-xl text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="bg-indigo-50 p-3 rounded-xl border border-indigo-200 text-xs text-indigo-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Os dados abaixo foram extraídos do protocolo submetido por <strong>{selectedProtocol.cidadaoNome}</strong> e triado pelo Atendente. Como <strong>{userCargo}</strong>, confirme e ajuste as especificações para homologação oficial.
                  </span>
                </div>

                {/* 1. Identificação Geral */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nome Oficial da Instituição / Entidade *
                    </label>
                    <input
                      type="text"
                      required
                      value={regNomeEntidade}
                      onChange={(e) => setRegNomeEntidade(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-indigo-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Sigla / Abreviatura
                    </label>
                    <input
                      type="text"
                      value={regSigla}
                      onChange={(e) => setRegSigla(e.target.value)}
                      placeholder="Ex: CPFC, CMMBE"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 uppercase"
                    />
                  </div>
                </div>

                {/* 2. Categoria e Gestão */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Categoria da Entidade *
                    </label>
                    <select
                      value={regTipoEntidade}
                      onChange={(e) => setRegTipoEntidade(e.target.value as any)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    >
                      <option value="escola">Escola / Colégio / Instituto</option>
                      <option value="hospital">Hospital Municipal / Geral</option>
                      <option value="centro_saude">Centro de Saúde / Clínica</option>
                      <option value="mercado">Mercado Municipal / Feira</option>
                      <option value="cantina">Cantina Comercial</option>
                      <option value="loja">Loja / Estabelecimento Comercial</option>
                      <option value="armazem">Armazém / Centro de Abastecimento</option>
                      <option value="restaurante">Restaurante / Lanchonete</option>
                      <option value="empresa">Empresa / Prestador</option>
                      <option value="igreja">Igreja / Local de Culto</option>
                      <option value="transporte">Operador / Frota de Transportes</option>
                      <option value="paragem">Paragem Oficial / Terminal</option>
                      <option value="rota">Rota / Linha Municipal</option>
                      <option value="cooperativa">Cooperativa Agropecuária</option>
                      <option value="fazenda">Fazenda / Unidade Produtiva</option>
                      <option value="pesca">Centro de Apoio à Pesca</option>
                      <option value="centro_apoio">Centro de Apoio Social / Caridade</option>
                      <option value="orfanato">Orfanato / Centro de Acolhimento</option>
                      <option value="lar">Lar da Terceira Idade / Abrigo</option>
                      <option value="associacao">Associação Comunitária / Juvenil</option>
                      <option value="centro_cultural">Centro Cultural / Biblioteca</option>
                      <option value="clube">Clube Desportivo / Campo</option>
                      <option value="turismo">Ponto Turístico</option>
                      <option value="chafariz">Chafariz / Furo / Reservatório</option>
                      <option value="energia">Posto de Transformação / Energia</option>
                      <option value="obra">Obra Pública / Infraestrutura</option>
                      <option value="habitacao">Projeto Habitacional / Loteamento</option>
                      <option value="espaco_verde">Espaço Verde / Saneamento</option>
                      <option value="estabelecimento">Estabelecimento / Processo Fiscalizado</option>
                      <option value="outro">Outra Instalação</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tipo de Gestão *
                    </label>
                    <select
                      value={regTipoGestao}
                      onChange={(e) => setRegTipoGestao(e.target.value as any)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    >
                      <option value="privada">Privada (Iniciativa Particular)</option>
                      <option value="publica">Pública (Administração Municipal)</option>
                      <option value="comparticipada">Comparticipada / Comunitária</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Capacidade Prevista (Utentes/Alunos/Bancadas)
                    </label>
                    <input
                      type="number"
                      value={regCapacidade}
                      onChange={(e) => setRegCapacidade(Number(e.target.value))}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    />
                  </div>
                </div>

                {/* 3. Localização */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Distrito Urbano *
                    </label>
                    <select
                      value={regDistrito}
                      onChange={(e) => setRegDistrito(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    >
                      <option value="Cacuaco Sede">Cacuaco Sede</option>
                      <option value="Kikolo">Kikolo</option>
                      <option value="Mulenvos">Mulenvos</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Bairro *
                    </label>
                    <input
                      type="text"
                      required
                      value={regBairro}
                      onChange={(e) => setRegBairro(e.target.value)}
                      placeholder="Ex: Bairro Paraíso, Bloco 8"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Rua / Avenida
                    </label>
                    <input
                      type="text"
                      value={regRua}
                      onChange={(e) => setRegRua(e.target.value)}
                      placeholder="Ex: Avenida Principal, Rua 4"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>

                {/* 4. Quadro Diretivo & Contactos */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nome do Director / Responsável Oficial *
                    </label>
                    <input
                      type="text"
                      required
                      value={regResponsavelNome}
                      onChange={(e) => setRegResponsavelNome(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cargo do Responsável
                    </label>
                    <input
                      type="text"
                      value={regResponsavelCargo}
                      onChange={(e) => setRegResponsavelCargo(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Telefone Oficial de Contacto
                    </label>
                    <input
                      type="text"
                      value={regTelefone}
                      onChange={(e) => setRegTelefone(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      E-mail Institucional
                    </label>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>

                {/* 5. Cursos / Serviços & Infraestruturas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Cursos, Especialidades ou Serviços Oferecidos (1 por linha)
                    </label>
                    <textarea
                      rows={3}
                      value={regCursosServicos}
                      onChange={(e) => setRegCursosServicos(e.target.value)}
                      placeholder="Ex: Técnico de Informática&#10;Consultas de Pediatria&#10;Venda de Pescado"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Infraestruturas e Instalações (1 por linha)
                    </label>
                    <textarea
                      rows={3}
                      value={regInfraestruturas}
                      onChange={(e) => setRegInfraestruturas(e.target.value)}
                      placeholder="Ex: 12 Salas de Aula Climatizadas&#10;Gerador Automático&#10;Laboratório Equipado"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-100 p-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[10px] text-slate-500">
                  O protocolo será marcado como "Concluído" e a entidade será publicada imediatamente.
                </span>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRegisterModal(false)}
                    className="px-4 py-2 bg-slate-200 text-slate-700 font-bold rounded-xl text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl text-xs shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Confirmar e Efetivar Registo Oficial
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. MODAL DE CELEBRAÇÃO / SUCESSO DO REGISTO */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900">Entidade Registada com Sucesso!</h3>
              <p className="text-xs text-slate-600">
                A nova entidade foi homologada oficialmente pelo Gestor de Direção e já está inserida no catálogo municipal de Cacuaco.
              </p>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs text-left space-y-1 font-mono">
              <div className="text-slate-500 text-[10px]">CÓDIGO DE REGISTO MUNICIPAL:</div>
              <div className="font-bold text-slate-900 text-sm text-indigo-700">{lastCreatedEntityId}</div>
              <div className="text-slate-600 text-[11px] pt-1">Homologado por: {userName} ({userCargo})</div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              {onNavigateToModule && (
                <button
                  onClick={() => {
                    setShowSuccessModal(false);
                    if (regTipoEntidade === 'escola') onNavigateToModule('escolas');
                    else if (regTipoEntidade === 'hospital' || regTipoEntidade === 'centro_saude') onNavigateToModule('hospitais');
                    else if (regTipoEntidade === 'transporte') onNavigateToModule('transportes');
                    else if (regTipoEntidade === 'cooperativa') onNavigateToModule('agricultura');
                    else onNavigateToModule('promocao');
                  }}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Ir para o Módulo da Entidade
                </button>
              )}

              <button
                onClick={() => setShowSuccessModal(false)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs cursor-pointer"
              >
                Voltar à Lista de Protocolos
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: ENCAMINHAR PARA SECRETARIA GERAL */}
      {protocoloParaEncaminhar && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-blue-50/50">
              <div className="flex items-center gap-2">
                <Share2 className="w-5 h-5 text-[#1054A3]" />
                <h4 className="font-bold text-sm text-slate-900">Encaminhar para Secretaria Geral</h4>
              </div>
              <button 
                type="button"
                onClick={() => setProtocoloParaEncaminhar(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmEncaminharSecretariaGeral} className="p-5 space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="text-slate-500 text-[10px] uppercase font-bold">Processo / Protocolo:</div>
                <div className="font-bold text-slate-900">{protocoloParaEncaminhar.protocolo}</div>
                <div className="text-slate-600 text-[11px] truncate">{protocoloParaEncaminhar.assunto}</div>
                <div className="text-slate-500 text-[10px]">Requerente: {protocoloParaEncaminhar.cidadaoNome}</div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nota de Despacho / Encaminhamento (Opcional):
                </label>
                <textarea
                  rows={3}
                  value={notaEncaminhamento}
                  onChange={(e) => setNotaEncaminhamento(e.target.value)}
                  placeholder="Ex: Processo analisado na Direção. Encaminhado à Secretaria Geral para tramitação administrativa e arquivamento formal."
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:border-[#1054A3] focus:bg-white focus:outline-none text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setProtocoloParaEncaminhar(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#1054A3] hover:bg-blue-800 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors shadow-xs"
                >
                  Confirmar Encaminhamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRMAR APAGAR DA DIREÇÃO */}
      {protocoloParaApagar && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-rose-50/50">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
                <h4 className="font-bold text-sm text-slate-900">Eliminar da Direção</h4>
              </div>
              <button 
                type="button"
                onClick={() => setProtocoloParaApagar(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-700 leading-relaxed">
                Tem a certeza que deseja eliminar o documento <strong>{protocoloParaApagar.protocolo}</strong> ({protocoloParaApagar.assunto}) da pasta da {currentDirecaoObj.nome}?
              </p>
              <div className="p-3 bg-rose-50 rounded-xl border border-rose-200 text-[11px] text-rose-800">
                Esta ação remove o documento da alçada desta Direção Municipal.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setProtocoloParaApagar(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmApagarProtocolo}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer transition-colors shadow-xs"
                >
                  Eliminar da Direção
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
