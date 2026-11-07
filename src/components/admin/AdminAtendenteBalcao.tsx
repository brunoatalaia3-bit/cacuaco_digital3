import React, { useState, useEffect, useMemo } from 'react';
import { 
  ClipboardList, 
  Mail, 
  Send, 
  CheckCircle2, 
  Clock, 
  Search, 
  FileText, 
  Phone, 
  MapPin, 
  User, 
  ChevronDown, 
  ChevronUp, 
  Download, 
  X, 
  Filter, 
  ShieldCheck, 
  RefreshCw,
  Smartphone,
  Calendar,
  FileDown,
  Eye,
  Image as ImageIcon
} from 'lucide-react';
import { 
  getStoredProtocols, 
  saveStoredProtocols, 
  CitizenProtocol, 
  getStoredComunicadosInstitucionais, 
  saveStoredComunicadosInstitucionais,
  addComunicadoInstitucional,
  sincronizarProtocolosComFirestore,
  sincronizarComunicadosComFirestore,
  markAllSmsAsRead,
  logAuditEvent,
  addNotification
} from '../../data/municipalStore';
import { LISTA_DIRECOES_MUNICIPAIS, matchesProtocolToDirecao } from '../../utils/rbac';
import { descarregarPdfSeguro, converterProtocoloParaPdfOptions } from '../../utils/pdfDocumentGenerator';
import { ComunicadoInstitucional } from '../../types';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { apiEditarProtocolo, apiReencaminharProtocoloTransacional } from '../../services/apiConfig';
import { deduplicateProtocols, sortByArrivalOrder } from '../../utils/protocolDeduplication';

interface AdminAtendenteBalcaoProps {
  userRole?: string;
  userEmail?: string;
  userNome?: string;
  userCargo?: string;
  direcaoId?: string;
  direcaoNome?: string;
  ambitoTipo?: string;
  onShowFeedback?: (msg: string) => void;
}

export const AdminAtendenteBalcao: React.FC<AdminAtendenteBalcaoProps> = ({
  userRole = 'atendimento_municipe',
  userEmail = 'atendimento@cacuaco.gov.ao',
  userNome = 'Maria João (Balcão Único)',
  userCargo = 'Técnico de Atendimento ao Munícipe',
  direcaoId,
  direcaoNome,
  ambitoTipo,
  onShowFeedback
}) => {
  // Divisão Estrita por 4 Abas solicitadas:
  // 1. Contactos Gerais
  // 2. CMPC – Proteção Civil
  // 3. Conselhos Municipais
  // 4. Comunicações Internas (Documentos & SMS Diretos)
  type AtendenteTab = 'contactos_gerais' | 'cmpc' | 'conselhos' | 'documentos_sms';
  const [activeTab, setActiveTab] = useState<AtendenteTab>('contactos_gerais');

  // Determina se este operador é Atendente Setorial de uma Direção ou Atendente Geral do Balcão Central
  // Regra Municipal:
  // - Atendente Geral: recebe protocolos gerais, contactos gerais, conselhos municipais e despachos centrais.
  // - Atendentes Setoriais: só recebem o que provém / pertence à sua respetiva Direção Municipal.
  const isSectoral = Boolean(direcaoId && direcaoId !== 'geral' && direcaoId !== 'todos');

  // Função auxiliar de filtragem de protocolos para o atendente
  // Conforme regra municipal expressa: submissões do canal de denúncia, conselhos municipais e contactos gerais
  // caem SOMENTE para a Atendente Geral (Balcão Central). O Atendente Setorial só recebe o que foi formalmente
  // validado e encaminhado pelo Balcão Central para a sua Direção respetiva.
  const filterProtocolsForAttendant = (list: CitizenProtocol[]): CitizenProtocol[] => {
    if (isSectoral && direcaoId) {
      return list.filter(p => {
        const isEncaminhado = p.status === 'Encaminhado' || p.encaminhadoPorAtendente === true;
        if (!isEncaminhado) return false;
        return (p as any).direcaoDestinoId === direcaoId || matchesProtocolToDirecao(p, direcaoId);
      });
    }
    return list;
  };

  // Função auxiliar de filtragem de comunicados / SMS para o atendente
  const filterComunicadosForAttendant = (allComunicados: ComunicadoInstitucional[]): ComunicadoInstitucional[] => {
    if (isSectoral && direcaoId) {
      return allComunicados.filter(c => {
        const matchDir = c.direcaoDestinoId === direcaoId || c.direcaoOrigemId === direcaoId;
        const matchAtendente = c.destinatarioTipo === 'atendente' && (
          c.destinatarioNome?.toLowerCase().includes(direcaoId.toLowerCase()) ||
          (direcaoNome && c.destinatarioNome?.toLowerCase().includes(direcaoNome.toLowerCase())) ||
          c.direcaoDestinoId === direcaoId
        );
        const matchDirectUser = (userEmail && ((c as any).destinatarioEmail?.toLowerCase() === userEmail.toLowerCase() || c.remetenteEmail?.toLowerCase() === userEmail.toLowerCase())) ||
          (userNome && c.destinatarioNome?.toLowerCase().includes(userNome.toLowerCase()));
        return matchDir || matchAtendente || matchDirectUser;
      });
    }

    // Atendente Geral:
    return allComunicados.filter(c => {
      const isAtendenteGeral = c.destinatarioTipo === 'atendente' || 
                               c.destinatarioTipo === 'balcao_unico' ||
                               c.destinatarioTipo === 'todos' ||
                               c.direcaoDestinoId === 'atendimento' ||
                               c.direcaoDestinoId === 'todos' ||
                               c.destinatarioNome?.toLowerCase().includes('atend') ||
                               c.destinatarioNome?.toLowerCase().includes('balc') ||
                               (userNome && c.destinatarioNome?.toLowerCase().includes(userNome.toLowerCase())) ||
                               (userEmail && ((c as any).destinatarioEmail?.toLowerCase() === userEmail.toLowerCase() || c.remetenteEmail?.toLowerCase() === userEmail.toLowerCase())) ||
                               c.canal === 'sms' ||
                               Boolean(c.smsEntregue) ||
                               c.tipoComunicado?.toLowerCase().includes('sms') ||
                               c.canal === 'circular_geral' ||
                               c.tipoComunicado === 'Ordem de Serviço';
      return isAtendenteGeral;
    });
  };

  // Estado dos Protocolos
  const [protocolos, setProtocolos] = useState<CitizenProtocol[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'pendente' | 'encaminhado'>('pendente');
  const [selectedDestinoMap, setSelectedDestinoMap] = useState<Record<string, string>>({});
  const [expandedDescMap, setExpandedDescMap] = useState<Record<string, boolean>>({});
  const [observacaoMap, setObservacaoMap] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  // Estado dos Documentos & SMS Diretos (Aba 2)
  const [documentosSms, setDocumentosSms] = useState<ComunicadoInstitucional[]>([]);
  const [searchTermDocs, setSearchTermDocs] = useState('');
  const [selectedPdfModal, setSelectedPdfModal] = useState<{ nome: string; dataUrl: string } | null>(null);
  const [selectedPhotoModal, setSelectedPhotoModal] = useState<{ url: string; titulo: string } | null>(null);
  const [expandedDocsMap, setExpandedDocsMap] = useState<Record<string, boolean>>({});
  const [replyingDocId, setReplyingDocId] = useState<string | null>(null);
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

  // Carregar dados
  const loadData = () => {
    // Carregar protocolos
    const allProtocols = getStoredProtocols();
    setProtocolos(filterProtocolsForAttendant(allProtocols));

    // Carregar comunicados e filtrar conforme as regras do atendente
    const allComunicados = getStoredComunicadosInstitucionais();
    let directToAtendimento = filterComunicadosForAttendant(allComunicados);

    if (directToAtendimento.length === 0 && !isSectoral && allComunicados.length > 0) {
      directToAtendimento = allComunicados.slice(0, 10);
    }
    setDocumentosSms(directToAtendimento);
  };

  useEffect(() => {
    loadData();

    // Sincronização remota inicial
    sincronizarProtocolosComFirestore().then(prots => {
      if (Array.isArray(prots) && prots.length > 0) {
        setProtocolos(filterProtocolsForAttendant(prots));
      }
    }).catch(() => {});

    sincronizarComunicadosComFirestore().then(() => {
      loadData();
    }).catch(() => {});

    // Escuta em tempo real do Cloud Firestore: protocolos (recebe de outros dispositivos e do portal público)
    let unsubProtocolos = () => {};
    try {
      unsubProtocolos = onSnapshot(collection(db, 'protocolos'), (snapshot) => {
        if (!snapshot.empty) {
          const remoteList = snapshot.docs.map(docSnap => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              protocolo: d.protocolo || docSnap.id,
              cidadaoNome: d.cidadaoNome || d.cidadao_nome || 'Munícipe',
              cidadaoEmail: d.cidadaoEmail || d.cidadao_email || '',
              cidadaoTelefone: d.cidadaoTelefone || d.cidadao_telefone || '',
              bi: d.bi || '',
              distrito: d.distrito || 'Sede',
              bairro: d.bairro || 'Vila Sede',
              tipoPedido: d.tipoPedido || d.tipo_pedido || 'Pedido de Informação',
              categoria: d.categoria || 'Geral',
              prioridade: d.prioridade || 'Média',
              assunto: d.assunto || 'Solicitação',
              mensagem: d.mensagem || d.descricao || '',
              documentoPdf: d.documentoPdf,
              status: d.status || d.estado || 'Recebido',
              dataSubmissao: d.dataSubmissao || new Date().toLocaleDateString('pt-PT'),
              setorResponsavel: d.setorResponsavel || 'Atendimento Geral',
              encaminhadoPorAtendente: d.encaminhadoPorAtendente || d.status === 'Encaminhado',
              direcaoDestinoId: d.direcaoDestinoId,
              dadosCriacaoEntidade: d.dadosCriacaoEntidade,
              dadosConvocatoria: d.dadosConvocatoria,
              historicoTramitacao: Array.isArray(d.historicoTramitacao) ? d.historicoTramitacao : []
            } as CitizenProtocol;
          });

          const localList = getStoredProtocols();
          const merged = deduplicateProtocols([...remoteList, ...localList]);
          saveStoredProtocols(merged);
          setProtocolos(filterProtocolsForAttendant(merged));
        } else {
          saveStoredProtocols([]);
          setProtocolos([]);
        }
      }, (err) => console.warn('Erro ao escutar protocolos em tempo real:', err));
    } catch {}

    // Escuta em tempo real do Cloud Firestore: comunicados e SMS
    let unsubComunicados = () => {};
    try {
      unsubComunicados = onSnapshot(collection(db, 'comunicados_institucionais'), (snapshot) => {
        if (!snapshot.empty) {
          const coms = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as ComunicadoInstitucional));
          const direct = filterComunicadosForAttendant(coms);
          setDocumentosSms(direct);
          saveStoredComunicadosInstitucionais(coms);
        } else {
          saveStoredComunicadosInstitucionais([]);
          setDocumentosSms([]);
        }
      }, (err) => console.warn('Erro ao escutar comunicados em tempo real:', err));
    } catch {}

    const handleProtocolChange = () => {
      setProtocolos(filterProtocolsForAttendant(getStoredProtocols()));
    };

    const handleComunicadoChange = () => {
      const allComunicados = getStoredComunicadosInstitucionais();
      let direct = filterComunicadosForAttendant(allComunicados);
      if (direct.length === 0 && !isSectoral && allComunicados.length > 0) {
        direct = allComunicados.slice(0, 10);
      }
      setDocumentosSms(direct);
    };

    window.addEventListener('municipal_protocols_changed', handleProtocolChange);
    window.addEventListener('municipal_protocolos_changed', handleProtocolChange);
    window.addEventListener('cacuaco_comunicados_changed', handleComunicadoChange);
    window.addEventListener('municipal_data_changed', handleProtocolChange);

    return () => {
      unsubProtocolos();
      unsubComunicados();
      window.removeEventListener('municipal_protocols_changed', handleProtocolChange);
      window.removeEventListener('municipal_protocolos_changed', handleProtocolChange);
      window.removeEventListener('cacuaco_comunicados_changed', handleComunicadoChange);
      window.removeEventListener('municipal_data_changed', handleProtocolChange);
    };
  }, [direcaoId, direcaoNome, userEmail, userNome, isSectoral]);

  // Quando o atendente abre a aba de SMS/Documentos ou entra no Balcão, marca mensagens como lidas
  useEffect(() => {
    if (activeTab === 'documentos_sms') {
      markAllSmsAsRead();
    }
  }, [activeTab]);


  // Classificação oficial por canal de origem
  const isCmpcProtocol = (p: CitizenProtocol) => {
    if (p.canalOrigem === 'cmpc') return true;
    if (p.protocolo && p.protocolo.startsWith('CMPC-')) return true;
    const str = ((p.tipoPedido || '') + ' ' + (p.categoria || '') + ' ' + (p.assunto || '')).toLowerCase();
    return str.includes('cmpc') || str.includes('proteção civil') || str.includes('protecao civil') || str.includes('denúncia') || str.includes('denuncia') || str.includes('desabamento') || str.includes('ravina') || str.includes('inundação') || str.includes('inundacao') || str.includes('risco');
  };

  const isConselhoProtocol = (p: CitizenProtocol) => {
    if (isCmpcProtocol(p)) return false;
    if (p.canalOrigem === 'conselhos') return true;
    if (p.conselhoAlvo || (p as any).nomeConselhoAlvo || (p as any).organizacaoRepresentada) return true;
    const str = ((p.tipoPedido || '') + ' ' + (p.categoria || '') + ' ' + (p.assunto || '')).toLowerCase();
    return str.includes('conselh') || str.includes('auscultação') || str.includes('auscultacao') || str.includes('juventude') || str.includes('acção social') || str.includes('accao social');
  };

  const isContactoGeralProtocol = (p: CitizenProtocol) => {
    return !isCmpcProtocol(p) && !isConselhoProtocol(p);
  };

  // Separação oficial das listas de protocolos por aba
  const cmpcList = useMemo(() => protocolos.filter(isCmpcProtocol), [protocolos]);
  const conselhosList = useMemo(() => protocolos.filter(isConselhoProtocol), [protocolos]);
  const contactosGeraisList = useMemo(() => protocolos.filter(isContactoGeralProtocol), [protocolos]);

  // Contagens por aba
  const cmpcPendingCount = useMemo(() => cmpcList.filter(p => p.status === 'Recebido' || p.status === 'Em análise' || !p.encaminhadoPorAtendente).length, [cmpcList]);
  const cmpcForwardedCount = useMemo(() => cmpcList.filter(p => p.status === 'Encaminhado' || p.encaminhadoPorAtendente).length, [cmpcList]);

  const conselhosPendingCount = useMemo(() => conselhosList.filter(p => p.status === 'Recebido' || p.status === 'Em análise' || !p.encaminhadoPorAtendente).length, [conselhosList]);
  const conselhosForwardedCount = useMemo(() => conselhosList.filter(p => p.status === 'Encaminhado' || p.encaminhadoPorAtendente).length, [conselhosList]);

  const contactosGeraisPendingCount = useMemo(() => contactosGeraisList.filter(p => p.status === 'Recebido' || p.status === 'Em análise' || !p.encaminhadoPorAtendente).length, [contactosGeraisList]);
  const contactosGeraisForwardedCount = useMemo(() => contactosGeraisList.filter(p => p.status === 'Encaminhado' || p.encaminhadoPorAtendente).length, [contactosGeraisList]);

  // Pre-computar contagens e sugestões padrão de destino
  const pendingProtocolsCount = useMemo(() => {
    return protocolos.filter(p => p.status === 'Recebido' || p.status === 'Em análise' || !p.encaminhadoPorAtendente).length;
  }, [protocolos]);

  const forwardedProtocolsCount = useMemo(() => {
    return protocolos.filter(p => p.status === 'Encaminhado' || p.encaminhadoPorAtendente).length;
  }, [protocolos]);

  // Determinar sugestão de destino com base nas regras municipais:
  const getDefaultDestino = (protocol: CitizenProtocol): string => {
    if (isCmpcProtocol(protocol) || isConselhoProtocol(protocol)) {
      return 'admin_geral';
    }
    const tipo = (protocol.tipoPedido || '').toLowerCase();
    const cat = (protocol.categoria || '').toLowerCase();
    const txt = (protocol.assunto + ' ' + protocol.mensagem).toLowerCase();

    if (tipo.includes('denún') || tipo.includes('denun') || tipo.includes('conselh') || tipo.includes('sugest')) {
      return 'admin_geral';
    }
    if (cat.includes('água') || cat.includes('agua') || cat.includes('energia') || txt.includes('conduta') || txt.includes('tubagem')) {
      return 'energia';
    }
    if (cat.includes('obra') || cat.includes('urban') || txt.includes('lote') || txt.includes('constru')) {
      return 'obras';
    }
    if (cat.includes('saúde') || cat.includes('saude') || txt.includes('hospital') || txt.includes('vacina')) {
      return 'saude';
    }
    if (cat.includes('educa') || txt.includes('escola') || txt.includes('aluno') || txt.includes('professor')) {
      return 'educacao';
    }
    if (cat.includes('fiscal') || txt.includes('fiscal')) {
      return 'fiscalizacao';
    }
    if (cat.includes('transp') || txt.includes('táxi') || txt.includes('tráfego')) {
      return 'transportes';
    }
    return 'admin_geral';
  };

  // Mapear nome legível do destino (sem emojis)
  const getDestinoLabel = (destinoId: string): string => {
    if (destinoId === 'admin_geral') return 'Administração (Gabinete do Administrador Geral)';
    if (destinoId === 'obras') return 'Direção de Obras (Infraestruturas e Habitação)';
    if (destinoId === 'saude') return 'Direção de Saúde';
    if (destinoId === 'educacao') return 'Direção de Educação';
    const dir = LISTA_DIRECOES_MUNICIPAIS.find(d => d.id === destinoId);
    if (dir) return `Direção Municipal de ${dir.nome}`;
    if (destinoId === 'inst-escola-1') return 'Complexo Escolar nº 4022 - Vila Flor';
    if (destinoId === 'inst-escola-2') return 'Escola Primária nº 4015 - Sequele';
    if (destinoId === 'inst-hosp-1') return 'Hospital Municipal de Cacuaco';
    if (destinoId === 'inst-cs-1') return 'Centro de Saúde do Sequele';
    return destinoId;
  };

  // Handler para alterar estado do protocolo dinamicamente a qualquer momento
  const handleAlterarStatus = async (protocol: CitizenProtocol, novoStatus: CitizenProtocol['status']) => {
    const nowStr = new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    const novoHistorico = [
      ...(protocol.historicoTramitacao || []),
      {
        data: nowStr,
        acao: `Estado alterado para "${novoStatus}" pelo Atendente`,
        responsavel: `${userNome}`,
        setor: protocol.setorResponsavel || 'Balcão de Atendimento',
        observacao: `Atualização de estado no Balcão Único de Atendimento ao Munícipe.`
      }
    ];

    const updatedList = protocolos.map(p => {
      if (p.id === protocol.id) {
        return {
          ...p,
          status: novoStatus,
          historicoTramitacao: novoHistorico
        };
      }
      return p;
    });

    saveStoredProtocols(updatedList);
    setProtocolos(updatedList);

    try {
      await apiEditarProtocolo({
        id: protocol.id,
        protocolo: protocol.protocolo,
        status: novoStatus,
        historicoTramitacao: novoHistorico
      });
    } catch (e) {
      console.warn('Erro ao atualizar estado no Firestore:', e);
    }

    logAuditEvent({
      utilizadorNome: userNome || 'Atendente Balcão',
      utilizadorEmail: userEmail || 'atendente@cacuaco.gov.ao',
      cargo: 'Atendente Balcão Único',
      acao: 'ALTERACAO_ESTADO_PROTOCOLO',
      modulo: 'atendimento',
      detalhes: `Estado do protocolo ${protocol.protocolo} alterado para ${novoStatus}`
    });

    if (onShowFeedback) {
      onShowFeedback(`Estado do protocolo ${protocol.protocolo} atualizado para "${novoStatus}"!`);
    }
  };

  // Handler para submeter Encaminhamento de Protocolo com Transação Atómica no Firestore
  const handleValidarEncaminhar = (protocol: CitizenProtocol) => {
    const destinoId = selectedDestinoMap[protocol.id] || getDefaultDestino(protocol);
    const destinoNome = getDestinoLabel(destinoId);
    const obs = observacaoMap[protocol.id]?.trim() || '';

    setSubmittingId(protocol.id);

    setTimeout(async () => {
      const nowStr = new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
      const isReencaminhamento = protocol.status === 'Encaminhado' || protocol.encaminhadoPorAtendente;
      
      const novoHistorico = [
        ...(protocol.historicoTramitacao || []),
        {
          data: nowStr,
          acao: isReencaminhamento ? 'Reencaminhado pelo Atendente' : 'Validado & Encaminhado pelo Atendente',
          responsavel: `${userNome}`,
          setor: destinoNome,
          observacao: obs || (isReencaminhamento ? `Protocolo reencaminhado pelo atendente para ${destinoNome}.` : `Protocolo triado no Balcão Único e encaminhado formalmente para ${destinoNome}.`)
        }
      ];

      // Atualizar lista local de protocolos
      const updatedList = protocolos.map(p => {
        if (p.id === protocol.id || p.protocolo === protocol.protocolo) {
          return {
            ...p,
            direcaoDestinoId: destinoId,
            setorResponsavel: destinoNome,
            status: 'Encaminhado' as const,
            encaminhadoPorAtendente: true,
            historicoTramitacao: novoHistorico
          };
        }
        return p;
      });

      saveStoredProtocols(updatedList);
      setProtocolos(updatedList);

      // 1. Execução da Lógica Transacional Atómica no Firestore (ACID)
      // Garante atomicidade, impede duplicação e fixa o documento estritamente no destino correto
      let dispatchId = `despacho_${(protocol.protocolo || protocol.id).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      try {
        const txResult = await apiReencaminharProtocoloTransacional({
          protocoloId: protocol.id,
          protocoloCodigo: protocol.protocolo,
          destinoId,
          destinoNome,
          operadorNome: userNome || 'Atendente Balcão',
          operadorCargo: userCargo || 'Atendente Balcão Único',
          observacao: obs,
          prioridade: protocol.prioridade,
          tipoPedido: protocol.tipoPedido,
          assunto: `[${(protocol.tipoPedido || 'Requerimento').toUpperCase()}] ${protocol.assunto}`,
          mensagem: `Encaminhamento de requerimento do munícipe ${protocol.cidadaoNome} (${protocol.cidadaoTelefone}) do Bairro ${protocol.bairro || 'Cacuaco'}. Obs: ${obs || 'Sem observações adicionais.'}`,
          cidadaoNome: protocol.cidadaoNome,
          cidadaoTelefone: protocol.cidadaoTelefone,
          cidadaoBairro: protocol.bairro || 'Cacuaco',
          documentoPdf: protocol.dadosCriacaoEntidade?.documentoPdf || protocol.documentoPdf
        });

        if (txResult.dispatchId) {
          dispatchId = txResult.dispatchId;
        }
      } catch (err) {
        console.warn('Erro ao executar transação de reencaminhamento no Firestore:', err);
      }

      // 2. Atualizar o armazenamento local de comunicados de forma determinística e sem duplicados
      try {
        const destTipo = destinoId === 'admin_geral' ? 'admin_geral' : 'direcao';
        const comsAtuais = getStoredComunicadosInstitucionais();
        const cleanProt = protocol.protocolo.trim();

        // Remove quaisquer comunicados legados duplicados deste protocolo
        const comsSemDuplicados = comsAtuais.filter(c => 
          c.id !== dispatchId && 
          c.protocoloOriginal !== cleanProt && 
          c.protocolo !== cleanProt
        );

        const agora = new Date();
        const dataEnvio = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
        const horaEnvio = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;

        const novoDespachoComunicado: ComunicadoInstitucional = {
          id: dispatchId,
          numeroOficio: `OF-${destinoId.toUpperCase().slice(0, 3)}-${agora.getFullYear()}/${cleanProt.slice(-4) || '001'}`,
          protocolo: protocol.protocolo,
          protocoloOriginal: protocol.protocolo,
          dataEnvio,
          horaEnvio,
          fluxo: 'atendente_para_admin',
          canal: 'sms',
          urgencia: protocol.prioridade === 'Urgente' ? 'Urgente (Alerta SMS Imediato)' : 'Prioritária',
          remetenteNome: `${userNome}`,
          remetenteCargo: `${userCargo}`,
          remetenteTelefone: '+244 923 000 771',
          destinatarioTipo: destTipo,
          destinatarioNome: destinoNome,
          destinatarioTelefone: '+244 923 112 233',
          direcaoDestinoId: destinoId, // Fixado estritamente na nova entidade
          direcaoDestinoNome: destinoNome,
          tipoComunicado: isReencaminhamento ? 'Reencaminhamento de Protocolo' : 'SMS Munícipe Redirecionada',
          assunto: `[${(protocol.tipoPedido || 'Requerimento').toUpperCase()}] ${protocol.assunto}`,
          mensagem: `Encaminhamento de requerimento do munícipe ${protocol.cidadaoNome} (${protocol.cidadaoTelefone}) do Bairro ${protocol.bairro || 'Cacuaco'}. Obs: ${obs || 'Sem observações adicionais.'}`,
          cidadaoNome: protocol.cidadaoNome,
          cidadaoTelefone: protocol.cidadaoTelefone,
          cidadaoBairro: protocol.bairro || 'Cacuaco',
          atendenteOrigemNome: userNome,
          documentoPdf: protocol.dadosCriacaoEntidade?.documentoPdf || protocol.documentoPdf,
          smsEntregue: true,
          smsOperadora: 'Unitel',
          smsNumeroDestino: '+244 923 112 233',
          smsDataEntrega: nowStr,
          status: 'Recebido',
          lido: false
        };

        saveStoredComunicadosInstitucionais([novoDespachoComunicado, ...comsSemDuplicados]);
      } catch (e) {
        console.error('Falha ao atualizar despacho nos comunicados locais:', e);
      }

      // Registar auditoria
      logAuditEvent({
        utilizadorNome: userNome || 'Atendente Balcão',
        utilizadorEmail: 'atendente@cacuaco.gov.ao',
        cargo: 'Atendente Balcão Único',
        acao: isReencaminhamento ? 'REENCAMINHAMENTO_PROTOCOLO' : 'VALIDACAO_ENCAMINHAMENTO_PROTOCOLO',
        modulo: 'atendimento',
        detalhes: `Atendente encaminhou o protocolo ${protocol.protocolo} para ${destinoNome}`
      });

      // Notificação
      addNotification({
        titulo: isReencaminhamento ? 'Protocolo Reencaminhado' : 'Protocolo Encaminhado',
        mensagem: `Protocolo ${protocol.protocolo} de ${protocol.cidadaoNome} encaminhado para ${destinoNome}.`,
        tipo: 'protocolo'
      });

      setSubmittingId(null);
      if (onShowFeedback) {
        onShowFeedback(`Protocolo ${protocol.protocolo} ${isReencaminhamento ? 'reencaminhado' : 'validado e encaminhado'} com sucesso para ${destinoNome}!`);
      }
    }, 200);
  };

  // Enviar resposta rápida para SMS / Comunicado direto
  const handleSendDocReply = (doc: ComunicadoInstitucional) => {
    const text = (replyTextMap[doc.id] || '').trim();
    if (!text) {
      if (onShowFeedback) onShowFeedback('Por favor, escreva uma mensagem de resposta.');
      return;
    }

    logAuditEvent({
      utilizadorNome: userNome || 'Atendente Balcão',
      utilizadorEmail: userEmail || 'atendente@cacuaco.gov.ao',
      cargo: userCargo || 'Atendente Balcão Único',
      acao: 'RESPOSTA_COMUNICADO_DIRETO',
      modulo: 'atendimento',
      detalhes: `Atendente respondeu ao comunicado ${doc.numeroOficio || doc.assunto}: "${text}"`
    });

    addNotification({
      titulo: 'Resposta Enviada',
      mensagem: `Resposta enviada para ${doc.remetenteNome} referente a "${doc.assunto}".`,
      tipo: 'documento'
    });

    setReplyTextMap(prev => ({ ...prev, [doc.id]: '' }));
    setReplyingDocId(null);
    if (onShowFeedback) {
      onShowFeedback(`Resposta enviada com sucesso para ${doc.remetenteNome}!`);
    }
  };

  // Lista base conforme a aba ativa do atendente
  const currentTabBaseProtocols = useMemo(() => {
    if (activeTab === 'cmpc') return cmpcList;
    if (activeTab === 'conselhos') return conselhosList;
    if (activeTab === 'contactos_gerais') return contactosGeraisList;
    return [];
  }, [activeTab, cmpcList, conselhosList, contactosGeraisList]);

  // Contagens para os botões de estado da aba ativa
  const currentTabPendingCount = useMemo(() => {
    if (activeTab === 'cmpc') return cmpcPendingCount;
    if (activeTab === 'conselhos') return conselhosPendingCount;
    if (activeTab === 'contactos_gerais') return contactosGeraisPendingCount;
    return 0;
  }, [activeTab, cmpcPendingCount, conselhosPendingCount, contactosGeraisPendingCount]);

  const currentTabForwardedCount = useMemo(() => {
    if (activeTab === 'cmpc') return cmpcForwardedCount;
    if (activeTab === 'conselhos') return conselhosForwardedCount;
    if (activeTab === 'contactos_gerais') return contactosGeraisForwardedCount;
    return 0;
  }, [activeTab, cmpcForwardedCount, conselhosForwardedCount, contactosGeraisForwardedCount]);

  const currentTabTotalCount = useMemo(() => {
    if (activeTab === 'cmpc') return cmpcList.length;
    if (activeTab === 'conselhos') return conselhosList.length;
    if (activeTab === 'contactos_gerais') return contactosGeraisList.length;
    return 0;
  }, [activeTab, cmpcList.length, conselhosList.length, contactosGeraisList.length]);

  // Filtragem dos Protocolos da aba ativa
  const filteredProtocols = useMemo(() => {
    const filtered = currentTabBaseProtocols.filter(p => {
      // Busca Global e Multi-Campo
      if (searchTerm.trim()) {
        const qRaw = searchTerm.toLowerCase().trim();
        const qClean = qRaw.replace(/[^a-z0-9]/g, '');
        const pNum = (p.protocolo || '').toLowerCase();
        const pNumClean = pNum.replace(/[^a-z0-9]/g, '');
        const pNome = (p.cidadaoNome || '').toLowerCase();
        const pBi = (p.bi || '').toLowerCase();
        const pBiClean = pBi.replace(/[^a-z0-9]/g, '');
        const pTel = (p.cidadaoTelefone || '').toLowerCase().replace(/[^0-9]/g, '');
        const pAssunto = (p.assunto || '').toLowerCase();
        const pMsg = (p.mensagem || '').toLowerCase();
        const pBairro = (p.bairro || '').toLowerCase();
        const pDistrito = (p.distrito || '').toLowerCase();
        const pTipo = (p.tipoPedido || '').toLowerCase();
        const pCat = (p.categoria || '').toLowerCase();
        const pSetor = (p.setorResponsavel || '').toLowerCase();
        const pConselho = ((p as any).nomeConselhoAlvo || '').toLowerCase();
        const pOrg = ((p as any).organizacaoRepresentada || '').toLowerCase();

        const match =
          pNum.includes(qRaw) ||
          (qClean.length >= 3 && pNumClean.includes(qClean)) ||
          pNome.includes(qRaw) ||
          pBi.includes(qRaw) ||
          (qClean.length >= 4 && pBiClean.includes(qClean)) ||
          (qClean.length >= 4 && pTel.includes(qClean)) ||
          pAssunto.includes(qRaw) ||
          pMsg.includes(qRaw) ||
          pBairro.includes(qRaw) ||
          pDistrito.includes(qRaw) ||
          pTipo.includes(qRaw) ||
          pCat.includes(qRaw) ||
          pSetor.includes(qRaw) ||
          pConselho.includes(qRaw) ||
          pOrg.includes(qRaw);

        if (!match) return false;
      }

      // Filtro de Status
      if (!searchTerm.trim()) {
        if (filterStatus === 'pendente') {
          return p.status === 'Recebido' || p.status === 'Em análise' || !p.encaminhadoPorAtendente;
        }
        if (filterStatus === 'encaminhado') {
          return p.status === 'Encaminhado' || p.encaminhadoPorAtendente;
        }
      }

      return true;
    });

    // Deduplicação estrita final e ordenação cronológica decrescente (ordem de chegada - mais recentes primeiro)
    const unique = deduplicateProtocols(filtered);
    return sortByArrivalOrder(unique, p => p.dataSubmissao, undefined, true);
  }, [currentTabBaseProtocols, searchTerm, filterStatus]);

  // Filtragem dos Documentos & SMS Diretos (Aba 2) com ordenação por ordem de chegada
  const filteredDocumentosSms = useMemo(() => {
    const filtered = documentosSms.filter(d => {
      if (!searchTermDocs.trim()) return true;
      const q = searchTermDocs.toLowerCase().trim();
      return (
        d.assunto?.toLowerCase().includes(q) ||
        d.remetenteNome?.toLowerCase().includes(q) ||
        d.mensagem?.toLowerCase().includes(q) ||
        d.numeroOficio?.toLowerCase().includes(q)
      );
    });

    return sortByArrivalOrder(filtered, d => d.dataEnvio, d => d.horaEnvio, true);
  }, [documentosSms, searchTermDocs]);

  // Cores de tipo de protocolo (neutras com borda sutil)
  const getBadgeStyle = (tipo: string) => {
    const t = tipo.toLowerCase();
    if (t.includes('denún') || t.includes('denun')) {
      return 'bg-slate-100 text-slate-800 border-slate-200';
    }
    if (t.includes('reclam')) {
      return 'bg-slate-100 text-slate-800 border-slate-200';
    }
    if (t.includes('conselh') || t.includes('sugest')) {
      return 'bg-slate-100 text-slate-800 border-slate-200';
    }
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      
      {/* 1. CABEÇALHO DO BALCÃO ÚNICO */}
      <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
                {isSectoral 
                  ? `BALCÃO DE ATENDIMENTO SETORIAL - ${(direcaoNome || direcaoId || '').toUpperCase()}`
                  : 'BALCÃO ÚNICO DE ATENDIMENTO AO MUNÍCIPE (CENTRAL)'}
              </h1>
              {isSectoral ? (
                <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-md">
                  Âmbito Setorial
                </span>
              ) : (
                <span className="text-[10px] font-mono font-bold bg-blue-100 text-[#1054A3] border border-blue-200 px-2 py-0.5 rounded-md">
                  Balcão Central
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {isSectoral
                ? 'Triagem especializada: protocolos e expedientes restritos à respetiva Direção Municipal.'
                : 'Triagem central: requerimentos gerais, contactos de munícipes, conselhos municipais e despachos centrais.'}
            </p>
          </div>

          {/* Operador Ativo */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
              <User className="w-4 h-4 text-slate-500" />
              <div className="text-left text-xs">
                <span className="font-semibold text-slate-800">{userNome}</span>
                <span className="text-[10px] text-slate-500 ml-1.5">• Atendente</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CARTÕES DE ESTATÍSTICA (NÚMEROS) - TOTALMENTE RESPONSIVO EM CELULAR */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5">
        <div 
          onClick={() => { setActiveTab('contactos_gerais'); setSearchTerm(''); }}
          className={`p-2.5 sm:px-3 sm:py-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 shadow-2xs cursor-pointer transition-all min-w-0 ${
            activeTab === 'contactos_gerais' ? 'bg-blue-50/70 border-[#1054A3]' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <ClipboardList className="w-4 h-4 text-slate-500 shrink-0" />
            <div className="text-left min-w-0">
              <span className="text-[11px] font-bold text-slate-800 block truncate">Contactos</span>
              <span className="text-[10px] text-slate-400 block truncate">{contactosGeraisPendingCount} pendentes</span>
            </div>
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-800 self-end sm:self-auto shrink-0">{contactosGeraisList.length}</span>
        </div>

        <div 
          onClick={() => { setActiveTab('cmpc'); setSearchTerm(''); }}
          className={`p-2.5 sm:px-3 sm:py-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 shadow-2xs cursor-pointer transition-all min-w-0 ${
            activeTab === 'cmpc' ? 'bg-red-50/70 border-red-400' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <ShieldCheck className="w-4 h-4 text-red-600 shrink-0" />
            <div className="text-left min-w-0">
              <span className="text-[11px] font-bold text-slate-800 block truncate">CMPC (Civil)</span>
              <span className="text-[10px] text-slate-400 block truncate">{cmpcPendingCount} pendentes</span>
            </div>
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-800 self-end sm:self-auto shrink-0">{cmpcList.length}</span>
        </div>

        <div 
          onClick={() => { setActiveTab('conselhos'); setSearchTerm(''); }}
          className={`p-2.5 sm:px-3 sm:py-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 shadow-2xs cursor-pointer transition-all min-w-0 ${
            activeTab === 'conselhos' ? 'bg-blue-50/70 border-blue-400' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#1054A3] shrink-0" />
            <div className="text-left min-w-0">
              <span className="text-[11px] font-bold text-slate-800 block truncate">Conselhos</span>
              <span className="text-[10px] text-slate-400 block truncate">{conselhosPendingCount} pendentes</span>
            </div>
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-800 self-end sm:self-auto shrink-0">{conselhosList.length}</span>
        </div>

        <div 
          onClick={() => { setActiveTab('documentos_sms'); setSearchTerm(''); }}
          className={`p-2.5 sm:px-3 sm:py-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 shadow-2xs cursor-pointer transition-all min-w-0 ${
            activeTab === 'documentos_sms' ? 'bg-slate-100 border-slate-400' : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <Mail className="w-4 h-4 text-slate-500 shrink-0" />
            <div className="text-left min-w-0">
              <span className="text-[11px] font-bold text-slate-800 block truncate">Comunicações</span>
              <span className="text-[10px] text-slate-400 block truncate">Ofícios e SMS</span>
            </div>
          </div>
          <span className="text-xs sm:text-sm font-bold text-slate-800 self-end sm:self-auto shrink-0">{documentosSms.length}</span>
        </div>
      </div>

      {/* 3. AS 4 ABAS DA SECRETARIA DIGITAL / ATENDENTE (SEM EMOJIS, TOTALMENTE RESPONSIVO) */}
      <div className="bg-white p-1.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full">
          {/* ABA 1: CONTACTOS GERAIS */}
          <button
            type="button"
            onClick={() => { setActiveTab('contactos_gerais'); setSearchTerm(''); }}
            className={`w-full sm:w-auto px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer text-center ${
              activeTab === 'contactos_gerais'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-slate-50 sm:bg-transparent'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Contactos ({contactosGeraisPendingCount > 0 ? contactosGeraisPendingCount : contactosGeraisList.length})</span>
          </button>

          {/* ABA 2: CMPC – PROTEÇÃO CIVIL */}
          <button
            type="button"
            onClick={() => { setActiveTab('cmpc'); setSearchTerm(''); }}
            className={`w-full sm:w-auto px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer text-center ${
              activeTab === 'cmpc'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-slate-50 sm:bg-transparent'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">CMPC ({cmpcPendingCount > 0 ? cmpcPendingCount : cmpcList.length})</span>
          </button>

          {/* ABA 3: CONSELHOS MUNICIPAIS */}
          <button
            type="button"
            onClick={() => { setActiveTab('conselhos'); setSearchTerm(''); }}
            className={`w-full sm:w-auto px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer text-center ${
              activeTab === 'conselhos'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-slate-50 sm:bg-transparent'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Conselhos ({conselhosPendingCount > 0 ? conselhosPendingCount : conselhosList.length})</span>
          </button>

          {/* ABA 4: COMUNICAÇÕES INTERNAS */}
          <button
            type="button"
            onClick={() => { setActiveTab('documentos_sms'); setSearchTerm(''); }}
            className={`w-full sm:w-auto px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer text-center ${
              activeTab === 'documentos_sms'
                ? 'bg-[#1054A3] text-white shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 bg-slate-50 sm:bg-transparent'
            }`}
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Interno ({documentosSms.length})</span>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* CONTEÚDO DAS ABAS DE PROTOCOLOS (CONTACTOS GERAIS, CMPC, CONSELHOS)    */}
      {/* ===================================================================== */}
      {activeTab !== 'documentos_sms' && (
        <div className="space-y-3 animate-in fade-in duration-150">
          
          {/* Barra de Filtros e Pesquisa */}
          <div className="bg-white p-2.5 sm:p-3 rounded-xl border border-slate-200 shadow-2xs">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
              {/* Campo de Pesquisa */}
              <div className="relative flex-1 w-full min-w-0">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Pesquisar por protocolo, munícipe, telefone, assunto..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Filtro de Estado (Pendente vs Encaminhado vs Todos) - Grid 3 cols em celular */}
              <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-slate-100 p-1 rounded-lg w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setFilterStatus('pendente')}
                  className={`w-full sm:w-auto px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[10px] sm:text-xs font-semibold cursor-pointer transition-all text-center truncate ${
                    filterStatus === 'pendente'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pendentes ({currentTabPendingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('encaminhado')}
                  className={`w-full sm:w-auto px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[10px] sm:text-xs font-semibold cursor-pointer transition-all text-center truncate ${
                    filterStatus === 'encaminhado'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Encam. ({currentTabForwardedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus('todos')}
                  className={`w-full sm:w-auto px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-[10px] sm:text-xs font-semibold cursor-pointer transition-all text-center truncate ${
                    filterStatus === 'todos'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todos ({currentTabTotalCount})
                </button>
              </div>
            </div>
          </div>

          {/* Diretriz Operacional para o Atendente (sem emojis, contextualizada) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-700 flex items-center gap-2 shadow-2xs">
            <FileText className="w-4 h-4 text-slate-500 shrink-0" />
            <p className="text-[11px] leading-relaxed">
              <strong>Procedimento Oficial:</strong>{' '}
              {activeTab === 'cmpc' && 'Ocorrências e denúncias de proteção civil e riscos comunitários. Imprima a ficha timbrada interna e encaminhe com prioridade para o Gabinete do Administrador Geral, Fiscalização ou Infraestruturas.'}
              {activeTab === 'conselhos' && 'Propostas comunitárias e pedidos de audiência para os Conselhos Municipais. Imprima a ficha de submissão e encaminhe formalmente para o Gabinete do Administrador Geral ou Direção competente.'}
              {activeTab === 'contactos_gerais' && 'Sugestões, reclamações e requerimentos gerais dos munícipes. Verifique os dados, imprima a ficha oficial e proceda ao encaminhamento setorial.'}
            </p>
          </div>

          {/* Lista de Cartões de Protocolo */}
          {filteredProtocols.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-xs font-bold text-slate-700">Nenhum registo encontrado nesta secção</div>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                {searchTerm 
                  ? 'Não existem registos que correspondam aos termos da pesquisa.' 
                  : 'Não há novos registos pendentes nesta categoria.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredProtocols.map((protocol) => {
                const isExpanded = expandedDescMap[protocol.id] || false;
                const isSubmitting = submittingId === protocol.id;
                const isForwarded = protocol.status === 'Encaminhado' || protocol.encaminhadoPorAtendente;
                const currentSelectedDestino = selectedDestinoMap[protocol.id] || getDefaultDestino(protocol);
                const hasLongText = (protocol.mensagem || '').length > 150;
                const fotoEstabelecimento = protocol.fotoUrl || protocol.dadosCriacaoEntidade?.foto_url || protocol.dadosCriacaoEntidade?.imagens?.[0];
                const docEnviado = protocol.documentoAnexo || (protocol.anexos && protocol.anexos.length > 0 ? {
                  nome: protocol.anexos[0].nomeOriginal,
                  tamanho: protocol.anexos[0].tamanhoFormatado,
                  dataUrl: protocol.anexos[0].urlPreview
                } : (protocol.documentoPdf && !protocol.documentoPdf.nome.toLowerCase().includes('ficha_oficial') ? protocol.documentoPdf : null));
                const temDocEnviado = Boolean(docEnviado && (docEnviado.dataUrl || docEnviado.nome));

                return (
                  <div
                    key={protocol.id}
                    className={`bg-white rounded-xl border transition-all p-4 space-y-3 shadow-2xs hover:border-slate-300 ${
                      isForwarded 
                        ? 'border-slate-200 bg-slate-50/30' 
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    {/* Linha Superior: Código, Data, Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                          {protocol.protocolo}
                        </span>
                        <span className="text-[11px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-4 h-4 text-slate-400" />
                          {protocol.dataSubmissao}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Tipo / Origem de Requerimento */}
                        {isCmpcProtocol(protocol) ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-800 border border-red-200">
                            CMPC – Proteção Civil
                          </span>
                        ) : isConselhoProtocol(protocol) ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-[#1054A3] border border-blue-200">
                            Conselhos Municipais
                          </span>
                        ) : (
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${getBadgeStyle(protocol.tipoPedido)}`}>
                            {protocol.tipoPedido || 'Contacto Geral'}
                          </span>
                        )}

                        {/* Prioridade */}
                        {protocol.prioridade === 'Urgente' ? (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                            Urgente
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            {protocol.prioridade}
                          </span>
                        )}

                        {/* Seletor Dinâmico de Estado do Protocolo (Sempre sujeito a alteração e sincronizado no Firestore) */}
                        <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-300 px-2 py-0.5 rounded-lg shadow-2xs">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Estado:</span>
                          <select
                            value={protocol.status || 'Recebido'}
                            onChange={(e) => handleAlterarStatus(protocol, e.target.value as any)}
                            title="Alterar estado do protocolo em tempo real (multi-dispositivo)"
                            className="bg-transparent text-[11px] font-bold text-slate-900 focus:outline-none cursor-pointer"
                          >
                            <option value="Recebido">Recebido</option>
                            <option value="Em análise">Em análise</option>
                            <option value="Encaminhado">Encaminhado</option>
                            <option value="Em atendimento">Em atendimento</option>
                            <option value="Respondido">Respondido</option>
                            <option value="Concluído">Concluído</option>
                            <option value="Arquivado">Arquivado</option>
                          </select>
                        </div>

                        {/* Indicador de Convocatória se houver */}
                        {(protocol.status === 'Convocado para Assinatura' || protocol.dadosConvocatoria?.dataComparência) && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                            Convocado p/ Assinatura
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Faixa de Origem Específica: Conselhos Municipais ou CMPC */}
                    {isConselhoProtocol(protocol) && (
                      <div className="bg-blue-50/70 border border-blue-200/80 px-3 py-2 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-slate-700">Conselho Alvo:</span>
                          <span className="font-bold text-[#1054A3] truncate">
                            {(protocol as any).nomeConselhoAlvo || (protocol as any).conselhoAlvo || 'Conselho Municipal de Auscultação da Comunidade'}
                          </span>
                        </div>
                        {(protocol as any).organizacaoRepresentada && (
                          <div className="text-[11px] text-slate-600">
                            <span className="font-semibold text-slate-700">Organização:</span> {(protocol as any).organizacaoRepresentada}
                          </div>
                        )}
                      </div>
                    )}

                    {isCmpcProtocol(protocol) && (
                      <div className="bg-red-50/70 border border-red-200/80 px-3 py-2 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-red-900">Canal de Origem:</span>
                          <span className="font-bold text-red-800">
                            Comissão Municipal de Proteção Civil (CMPC) • Canal de Denúncias e Emergências
                          </span>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-red-700 bg-white px-2 py-0.5 rounded border border-red-200">
                          Triagem Central do Balcão
                        </span>
                      </div>
                    )}

                    {/* Dados do Munícipe (Linha Limpa e Direta) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <User className="w-4 h-4 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Munícipe</div>
                          <div className="font-semibold text-slate-800 truncate" title={protocol.cidadaoNome}>
                            {protocol.cidadaoNome}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Telefone</div>
                          <a 
                            href={`tel:${protocol.cidadaoTelefone}`}
                            className="font-medium text-slate-700 hover:text-[#1054A3] transition-colors truncate"
                          >
                            {protocol.cidadaoTelefone}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Localização</div>
                          <div className="font-medium text-slate-700 truncate" title={`${protocol.bairro || 'Vila'}, ${protocol.distrito}`}>
                            {protocol.bairro ? `${protocol.bairro}, ` : ''}{protocol.distrito}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Assunto & Descrição do Problema */}
                    <div className="space-y-1">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {protocol.assunto}
                      </h3>
                      <div className="text-xs text-slate-600 leading-relaxed">
                        {isExpanded || !hasLongText ? (
                          <p>{protocol.mensagem}</p>
                        ) : (
                          <p>{protocol.mensagem.slice(0, 140)}...</p>
                        )}
                        {hasLongText && (
                          <button
                            type="button"
                            onClick={() => setExpandedDescMap(prev => ({ ...prev, [protocol.id]: !prev[protocol.id] }))}
                            className="text-[11px] font-semibold text-[#1054A3] hover:underline mt-1 cursor-pointer inline-flex items-center gap-0.5"
                          >
                            {isExpanded ? 'Ver menos' : 'Ver descrição completa'}
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Fotografia do Estabelecimento / Fachada (se anexada no cadastro) */}
                    {fotoEstabelecimento && (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={fotoEstabelecimento}
                            alt="Fotografia do Estabelecimento"
                            onClick={() => setSelectedPhotoModal({ url: fotoEstabelecimento, titulo: protocol.dadosCriacaoEntidade?.nomeEntidade || protocol.dadosCriacaoEntidade?.nome || protocol.assunto })}
                            className="w-16 h-14 sm:w-20 sm:h-16 object-cover rounded-md border border-slate-300 shadow-2xs cursor-pointer hover:opacity-85 transition-opacity shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Fotografia da Fachada / Estabelecimento</span>
                            <span className="text-xs font-semibold text-slate-800 truncate block">{protocol.dadosCriacaoEntidade?.nomeEntidade || protocol.dadosCriacaoEntidade?.nome || 'Estabelecimento Cadastrado'}</span>
                            <button
                              type="button"
                              onClick={() => setSelectedPhotoModal({ url: fotoEstabelecimento, titulo: protocol.dadosCriacaoEntidade?.nomeEntidade || protocol.dadosCriacaoEntidade?.nome || protocol.assunto })}
                              className="text-[11px] text-[#1054A3] hover:underline font-semibold mt-0.5 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Ver Fotografia Ampliada</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Download de Documentos (Dois Botões Claros: Ficha Oficial e Documento Enviado) */}
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/80 p-2 rounded-lg border border-slate-200/70">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-[#1054A3] shrink-0" />
                          <div className="min-w-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Ficha Oficial Municipal</span>
                            <span className="text-xs font-semibold text-slate-800 truncate block">Ficha Cadastral Timbrada ({protocol.protocolo})</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const opts = converterProtocoloParaPdfOptions(protocol);
                            const nome = protocol.fichaOficialPdf?.nome || `Ficha_Oficial_${protocol.protocolo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
                            const dataUrl = protocol.fichaOficialPdf?.dataUrl;
                            descarregarPdfSeguro(nome, dataUrl, opts);
                            if (onShowFeedback) onShowFeedback('A descarregar Ficha Oficial Municipal...');
                          }}
                          className="px-3 py-1.5 text-xs font-bold text-white bg-[#1054A3] hover:bg-[#0D4485] rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
                          title="Descarregar Ficha Oficial do Município de Cacuaco em PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Baixar Ficha Oficial</span>
                        </button>
                      </div>

                      {temDocEnviado && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-amber-50/60 p-2 rounded-lg border border-amber-200/80">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileDown className="w-4 h-4 text-amber-700 shrink-0" />
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">Documento Anexado pelo Munícipe</span>
                              <span className="text-xs font-semibold text-slate-800 truncate block">
                                {docEnviado!.nome} {docEnviado!.tamanho ? `(${docEnviado!.tamanho})` : ''}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const nome = docEnviado!.nome || `Documento_Anexo_${protocol.protocolo}.pdf`;
                              const dataUrl = docEnviado!.dataUrl;
                              descarregarPdfSeguro(nome, dataUrl);
                              if (onShowFeedback) onShowFeedback(`A descarregar documento "${nome}"...`);
                            }}
                            className="px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs shrink-0"
                            title="Descarregar documento original enviado pelo munícipe"
                          >
                            <Download className="w-3.5 h-3.5 text-amber-800" />
                            <span>Baixar Doc. Enviado</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* BANNER DE CONVOCATÓRIA PARA ASSINATURA (SE EMITIDA) */}
                    {(protocol.dadosConvocatoria?.dataComparência || protocol.status === 'Convocado para Assinatura') && (
                      <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2.5 text-xs text-emerald-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
                        <div className="flex items-center gap-2">
                          <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
                          <div>
                            <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                              <span>Convocado p/ Assinatura Presencial (SMS Emitida)</span>
                            </div>
                            <div className="text-[11px] text-emerald-800 mt-0.5">
                              Comparecer em: <strong>{protocol.dadosConvocatoria?.dataComparência || 'Data marcada'} às {protocol.dadosConvocatoria?.horario || '09:30'}</strong> em <em>{protocol.dadosConvocatoria?.localGabinete || 'Administração Municipal'}</em>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const opts = converterProtocoloParaPdfOptions(protocol);
                            const nome = `Convocatoria_${protocol.protocolo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
                            const dataUrl = protocol.dadosCriacaoEntidade?.documentoPdf?.dataUrl || protocol.documentoPdf?.dataUrl;
                            descarregarPdfSeguro(nome, dataUrl, opts);
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-2xs"
                        >
                          <Download className="w-3 h-3 text-white" />
                          <span>PDF Convocatória</span>
                        </button>
                      </div>
                    )}

                    {/* Painel de Encaminhamento / Reencaminhamento */}
                    <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                      {isForwarded && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900">Encaminhado para:</span>{' '}
                              <span className="font-semibold text-[#1054A3] break-words">{protocol.setorResponsavel}</span>
                              {protocol.historicoTramitacao && protocol.historicoTramitacao.length > 0 && (
                                <div className="text-[10px] text-slate-500 mt-0.5 truncate">
                                  {protocol.historicoTramitacao[protocol.historicoTramitacao.length - 1].acao} ({protocol.historicoTramitacao[protocol.historicoTramitacao.length - 1].data})
                                </div>
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded border border-emerald-200 self-start sm:self-auto shrink-0">
                            Reencaminhamento Disponível
                          </span>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <div className="flex-1 min-w-0">
                          <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                            {isForwarded ? 'Reencaminhar para Novo Destino / Direção *' : 'Selecionar Destino Competente *'}
                          </label>
                          <select
                            value={currentSelectedDestino}
                            onChange={(e) => setSelectedDestinoMap(prev => ({ ...prev, [protocol.id]: e.target.value }))}
                            className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all cursor-pointer"
                          >
                            <optgroup label="Destinos Principais Solicitados">
                              <option value="admin_geral">Administração (Gabinete do Administrador Geral)</option>
                              <option value="obras">Direção de Obras (Infraestruturas e Habitação)</option>
                              <option value="saude">Direção de Saúde</option>
                              <option value="educacao">Direção de Educação</option>
                            </optgroup>
                            <optgroup label="Outras Direções Municipais">
                              <option value="energia">Direção de Energia e Águas</option>
                              <option value="transportes">Direção de Transportes e Mobilidade</option>
                              <option value="promocao">Direção de Promoção Económica</option>
                              <option value="fiscalizacao">Direção de Fiscalização</option>
                              <option value="agricultura">Direção da Agricultura e Pescas</option>
                              <option value="social">Direção da Ação Social</option>
                              <option value="ambiente">Direção do Ambiente e Saneamento</option>
                              <option value="comunicacao">Direção de Comunicação Social</option>
                            </optgroup>
                            <optgroup label="Instituições e Equipamentos Públicos">
                              <option value="inst-escola-1">Complexo Escolar nº 4022 - Vila Flor</option>
                              <option value="inst-escola-2">Escola Primária nº 4015 - Sequele</option>
                              <option value="inst-hosp-1">Hospital Municipal de Cacuaco</option>
                              <option value="inst-cs-1">Centro de Saúde do Sequele</option>
                            </optgroup>
                          </select>
                        </div>

                        <div className="sm:self-end">
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleValidarEncaminhar(protocol)}
                            className="w-full sm:w-auto px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition-all disabled:opacity-50"
                          >
                            {isSubmitting ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                <span>A Encaminhar...</span>
                              </>
                            ) : (
                              <>
                                <Send className="w-4 h-4 text-blue-200" />
                                <span>{isForwarded ? 'Reencaminhar' : 'Validar & Encaminhar'}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <input
                          type="text"
                          placeholder={isForwarded ? "Observação opcional de reencaminhamento..." : "Observação opcional para despacho..."}
                          value={observacaoMap[protocol.id] || ''}
                          onChange={(e) => setObservacaoMap(prev => ({ ...prev, [protocol.id]: e.target.value }))}
                          className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all"
                        />
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* CONTEÚDO DA ABA 2: DOCUMENTOS & SMS DIRETOS (SEM EMOJIS, COMPACTO EM 2 LINHAS) */}
      {/* ===================================================================== */}
      {activeTab === 'documentos_sms' && (
        <div className="space-y-3 animate-in fade-in duration-150">
          
          {/* Barra Informativa e Pesquisa */}
          <div className="bg-white p-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-600" />
                <span>COMUNICADOS, ORDENS & SMS DIRETOS AO BALCÃO</span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Mensagens normativas e avisos internos dirigidos à equipa de atendimento.
              </p>
            </div>

            {/* Pesquisa de Documentos */}
            <div className="relative w-full sm:w-72 shrink-0">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filtrar por assunto ou remetente..."
                value={searchTermDocs}
                onChange={(e) => setSearchTermDocs(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-[#1054A3] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Lista de Documentos e SMS Diretos */}
          {filteredDocumentosSms.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2">
              <Mail className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-xs font-bold text-slate-700">Nenhum documento ou aviso direto registado</div>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                Não existem comunicados ou SMS diretos no momento.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredDocumentosSms.map((doc) => {
                const isExpanded = !!expandedDocsMap[doc.id];
                const isReplying = replyingDocId === doc.id;
                const destNome = doc.destinatarioNome || userNome || 'Bruno Atalaia';
                const horaPart = doc.horaEnvio ? `, ${doc.horaEnvio}` : '';

                return (
                  <div
                    key={doc.id}
                    className="bg-white rounded-xl border border-slate-200 p-3 hover:border-slate-300 transition-all shadow-2xs space-y-1.5"
                  >
                    {/* Linha 1: Assunto e Badge de Tipo */}
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {doc.assunto}
                      </h3>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 shrink-0">
                        {doc.canal === 'sms' ? 'SMS Direto' : 'Ofício / Circular'}
                      </span>
                    </div>

                    {/* Linha 2: Metadados (De, Para, Data) + Botões PDF e Ver Conteúdo */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex items-center gap-1 text-[11px] truncate">
                        <span>De: <strong className="text-slate-700 font-semibold">{doc.remetenteNome}</strong></span>
                        <span>•</span>
                        <span>Para: <strong className="text-slate-700 font-semibold">{destNome}</strong></span>
                        <span>•</span>
                        <span>{doc.dataEnvio}{horaPart}</span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {doc.documentoPdf && (
                          <button
                            type="button"
                            onClick={() => setSelectedPdfModal({
                              nome: doc.documentoPdf?.nome || 'Documento_Oficial.pdf',
                              dataUrl: doc.documentoPdf?.dataUrl || ''
                            })}
                            className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <FileText className="w-4 h-4 text-slate-600" />
                            <span>PDF</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setExpandedDocsMap(prev => ({ ...prev, [doc.id]: !prev[doc.id] }))}
                          className="px-2 py-0.5 rounded text-[11px] font-semibold text-[#1054A3] hover:bg-blue-50 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>{isExpanded ? 'Ocultar' : 'Ver Conteúdo'}</span>
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* EXPANDIDO (Ao clicar em "Ver Conteúdo") */}
                    {isExpanded && (
                      <div className="pt-2.5 mt-2 border-t border-slate-100 space-y-2.5">
                        <p className="text-xs text-slate-700 leading-relaxed italic bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                          "{doc.mensagem}"
                        </p>

                        <div className="flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => setReplyingDocId(isReplying ? null : doc.id)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Send className="w-4 h-4 text-slate-500" />
                            <span>Responder</span>
                          </button>
                        </div>

                        {/* Formulário Inline de Resposta */}
                        {isReplying && (
                          <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-2 mt-2">
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              Resposta ao remetente ({doc.remetenteNome})
                            </label>
                            <textarea
                              rows={2}
                              placeholder="Escreva a resposta ou confirmação de receção..."
                              value={replyTextMap[doc.id] || ''}
                              onChange={(e) => setReplyTextMap(prev => ({ ...prev, [doc.id]: e.target.value }))}
                              className="w-full p-2 bg-white border border-slate-200 rounded text-xs text-slate-800 focus:outline-none focus:border-[#1054A3]"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setReplyingDocId(null)}
                                className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSendDocReply(doc)}
                                className="px-3 py-1 text-xs font-bold bg-[#1054A3] text-white rounded hover:bg-[#0D4485] transition-colors cursor-pointer"
                              >
                                Enviar Resposta
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          )}

        </div>
      )}

      {/* MODAL DE VISUALIZAÇÃO DE DOCUMENTO PDF */}
      {selectedPdfModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-5 space-y-4 shadow-xl border border-slate-200 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#1054A3] shrink-0" />
                <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                  {selectedPdfModal.nome}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPdfModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-center py-6 bg-slate-50 rounded-xl border border-slate-100 p-3">
              <FileText className="w-10 h-10 text-[#1054A3] mx-auto opacity-80" />
              <div>
                <p className="text-xs font-bold text-slate-800 break-all">{selectedPdfModal.nome}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">Documento emitido pelos Serviços Municipais de Cacuaco</p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => descarregarPdfSeguro(selectedPdfModal.nome, selectedPdfModal.dataUrl)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-bold rounded-lg transition-colors shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Descarregar Ficheiro PDF</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedPdfModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE VISUALIZAÇÃO DE FOTOGRAFIA DO ESTABELECIMENTO */}
      {selectedPhotoModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-5 space-y-4 shadow-2xl border border-slate-200 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fotografia da Fachada / Estabelecimento</span>
                <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                  {selectedPhotoModal.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPhotoModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center max-h-[70vh]">
              <img
                src={selectedPhotoModal.url}
                alt={selectedPhotoModal.titulo}
                className="max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setSelectedPhotoModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
};
