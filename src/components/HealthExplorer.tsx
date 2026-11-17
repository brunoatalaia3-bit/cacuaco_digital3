import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  HeartPulse, 
  MapPin, 
  ArrowRight, 
  X, 
  Clock, 
  Activity, 
  Users, 
  Layers, 
  PhoneCall, 
  Stethoscope, 
  Award,
  Search,
  Plus,
  CheckCircle2,
  ShieldCheck,
  FileText,
  Copy,
  Check,
  AlertCircle,
  Upload,
  Paperclip,
  Trash2,
  FileDown,
  Star
} from 'lucide-react';
import { addProtocolo, CitizenProtocol, getStoredHealthFacilities, saveHealthFacilities, HealthFacility, sincronizarInstituicoesComFirestore, normalizeHealthFacility } from '../data/municipalStore';
import { descarregarPdfSeguro, descarregarSomenteFichaOficial, converterProtocoloParaPdfOptions } from '../utils/pdfDocumentGenerator';
import { fsSubscreverInstituicoes } from '../services/firestoreService';
import { FotoUploadField } from './common/FotoUploadField';
import { scrollToInvalidFormField } from '../utils/formValidation';
import { otimizarDataUrlImagem } from '../utils/imageOptimizer';
import { getDefaultDirectorPhoto, getDefaultDirecaoPhotos } from '../data/direcoesEntidadesData';
import { usePagination } from '../hooks/usePagination';
import { PaginationControls } from './common/PaginationControls';

const INITIAL_FACILITIES: HealthFacility[] = [
  {
    id: 'health-municipal',
    name: 'Hospital Municipal de Cacuaco',
    type: 'publica',
    category: 'Hospital Geral / Municipal',
    rating: 3.7,
    statusText: 'Aberto 24 Horas',
    location: {
      district: 'Sede',
      neighborhood: 'Vila Sede',
      street: 'Estrada de Cacuaco'
    },
    doctors: [
      { role: 'Corpo Médico Residente', count: 25 },
      { role: 'Enfermeiros Licenciados', count: 80 },
      { role: 'Técnicos de Diagnóstico', count: 18 }
    ],
    services: [
      'Serviço de Urgências 24h',
      'Pediatria e Nutrição Especializada',
      'Maternidade e Partos Urgentes',
      'Consultas de Medicina Geral',
      'Serviço de Imagiologia (Raio-X e Ecografia)',
      'Laboratório de Análises Clínicas Geral'
    ],
    infrastructures: [
      'Banco de Urgência Adulto e Infantil',
      'Bloco Operatório Funcional',
      'Sala de Partos Climatizada',
      'Farmácia Hospitalar Pública',
      'Gerador de Emergência Industrial'
    ],
    statistics: {
      bedsCount: 150,
      dailyConsultations: 300,
      doctorsCount: 25,
      nursesCount: 80
    },
    contacts: {
      phone: '+244 923 707 101',
      email: 'hm.cacuaco@minsa.gov.ao',
      hours: 'Atendimento Permanente (24 Horas / 7 Dias)'
    }
  },
  {
    id: 'health-funda',
    name: 'Centro de Saúde de Referência dos Mulenvos',
    type: 'publica',
    category: 'Centro de Saúde de Referência',
    rating: 4.2,
    statusText: 'Urgências 24h (Seg. a Sáb.)',
    location: {
      district: 'Mulenvos',
      neighborhood: 'Bairro dos Mulenvos Centro',
      street: 'Estrada Principal dos Mulenvos, Cacuaco'
    },
    doctors: [
      { role: 'Corpo de Especialistas', count: 12 },
      { role: 'Equipa de Enfermagem Geral', count: 35 },
      { role: 'Corpo Técnico Auxiliar', count: 15 }
    ],
    services: [
      'Banco de Urgências de Proximidade',
      'Medicina Geral e Enfermagem',
      'Consultas de Maternidade e Planeamento Familiar',
      'Pediatria e Vacinação Infantil',
      'Apoio ao Diagnóstico e Malária'
    ],
    infrastructures: [
      'Enfermarias Climatizadas Básicas',
      'Sala de Partos Equipada',
      'Laboratório Clínico de Proximidade'
    ],
    statistics: {
      bedsCount: 45,
      dailyConsultations: 120,
      doctorsCount: 12,
      nursesCount: 35
    },
    contacts: {
      phone: '+244 932 808 202',
      email: 'csaude.funda@minsa.gov.ao',
      hours: 'Banco de Urgência 24h | Consultas Externas Seg. a Sáb. 08:00 - 15:00'
    }
  },
  {
    id: 'health-kifangondo',
    name: 'Hospital Geral do Kifangondo',
    type: 'publica',
    category: 'Hospital de Apoio Municipal',
    rating: 5.0,
    statusText: 'Aberto Diariamente',
    location: {
      district: 'Sede',
      neighborhood: 'Kifangondo',
      street: 'Próximo ao Desvio de Kifangondo, Zona Norte'
    },
    doctors: [
      { role: 'Médicos Clínicos Gerais', count: 12 },
      { role: 'Enfermeiros de Turno', count: 35 },
      { role: 'Técnicos de Medicina', count: 10 }
    ],
    services: [
      'Medicina Geral e Preventiva',
      'Programa Alargado de Vacinação (PAV)',
      'Consultas de Pré-Natal e Saúde Materno-Infantil',
      'Urgência Médica de Baixa Complexidade',
      'Distribuição de Medicamentos Essenciais',
      'Aconselhamento e Testagem de Saúde'
    ],
    infrastructures: [
      'Gabinete de Consulta Médica',
      'Sala de Vacinação Equipada',
      'Enfermarias de Observação Temporária',
      'Farmácia de Apoio do Posto',
      'Depósito de Água Potável e Logística'
    ],
    statistics: {
      bedsCount: 60,
      dailyConsultations: 120,
      doctorsCount: 12,
      nursesCount: 35
    },
    contacts: {
      phone: '+244 911 445 103',
      email: 'h.kifangondo@minsa.gov.ao',
      hours: 'Segunda a Domingo, das 08:00 às 18:00 (Urgências sob Escala)'
    }
  },
  {
    id: 'health-cse',
    name: 'Centro Médico Cacuaco - CSE',
    type: 'privada',
    category: 'Centro de Saúde de Especialidades',
    rating: 4.7,
    statusText: 'Aberto 24 Horas',
    location: {
      district: 'Sede',
      neighborhood: 'Vila Sede Centro',
      street: 'Rua das Mangueiras'
    },
    doctors: [
      { role: 'Médicos de Especialidades', count: 15 },
      { role: 'Enfermeiros Assistentes', count: 25 },
      { role: 'Analistas e Técnicos', count: 12 }
    ],
    services: [
      'Cuidados Clínicos Imediatos 24h',
      'Consultas de Especialidade Agendadas',
      'Exames Laboratoriais de Sangue e Fluidos',
      'Ecografias Gerais, Obstétricas e Doppler',
      'Eletrocardiogramas (ECG)',
      'Fisioterapia e Recuperação Básica'
    ],
    infrastructures: [
      'Consultórios Médicos Modernos',
      'Sala de Observação e Reidratação Climatizada',
      'Laboratório de Análises Equipado com Tecnologia de Ponta',
      'Gabinete de Ecografia e Exames',
      'Recepção Confortável com Atendimento Digitalizado'
    ],
    statistics: {
      bedsCount: 20,
      dailyConsultations: 180,
      doctorsCount: 15,
      nursesCount: 25
    },
    contacts: {
      phone: '+244 945 001 002',
      email: 'contacto@csemédico.co.ao',
      hours: 'Funcionamento Permanente (24h/24h), inclusive Feriados e Domingos'
    }
  },
  {
    id: 'health-cacuaco-geral',
    name: 'Hospital de Cacuaco',
    type: 'publica',
    category: 'Unidade de Saúde Geral',
    rating: 5.0,
    statusText: 'Aberto Diariamente',
    location: {
      district: 'Sede',
      neighborhood: 'Cacuaco Centro',
      street: 'Zona Urbana Costeira'
    },
    doctors: [
      { role: 'Médicos Gerais e Estagiários', count: 8 },
      { role: 'Auxiliares de Enfermagem', count: 18 },
      { role: 'Agentes de Saúde Pública', count: 6 }
    ],
    services: [
      'Atendimento Geral e Triagem Primária',
      'Vacinação Infantil e Cuidados de Saúde Primários',
      'Acompanhamento Nutricional Comunitário',
      'Consultas de Planeamento Familiar',
      'Tratamento de Enfermagem de Rotina',
      'Sessões de Educação para a Saúde e Higiene'
    ],
    infrastructures: [
      'Salas de Consulta de Rotina',
      'Posto de Pensos e Tratamento Rápido',
      'Sala de Reuniões e Formação Comunitária',
      'Farmácia de Distribuição de Apoio'
    ],
    statistics: {
      bedsCount: 30,
      dailyConsultations: 80,
      doctorsCount: 8,
      nursesCount: 18
    },
    contacts: {
      phone: '+244 923 111 222',
      email: 'hosp.cacuaco@provincialuanda.ao',
      hours: 'Segunda a Sexta-feira, das 08:00 às 16:30'
    }
  }
];

interface HealthExplorerProps {
  userRole?: string;
  isReadOnly?: boolean;
  userDirecaoScope?: string;
  userInstituicoesIds?: string[];
  userInstituicaoDesignada?: string;
  onShowFeedback?: (msg: string) => void;
}

export const HealthExplorer: React.FC<HealthExplorerProps> = ({
  userRole = 'publico',
  isReadOnly = false,
  userDirecaoScope,
  userInstituicoesIds,
  userInstituicaoDesignada,
  onShowFeedback
}) => {
  const isGestorInstituicao = userRole === 'gestor_instituicao';
  const isOperador = userRole === 'operador_institucional' || userRole === 'operador';
  const isGestorDirecaoSaude = userRole === 'gestor_direcao' || (userRole === 'gestor_institucional' && userDirecaoScope === 'saude');
  const isAdmin = userRole === 'admin_geral' || userRole === 'admin_auxiliar';

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Regra de Permissões:
  // - Cadastro exclusivo do Gestor de Direção de Saúde
  // - Administrador Geral em modo leitura
  const canRegisterHealth = isGestorDirecaoSaude && !isReadOnly && !isAdmin;
  const canRectifyHealth = !isAdmin && !isReadOnly && (isOperador || userRole === 'ponto_focal_instituicao');

  const [facilities, setFacilities] = useState<HealthFacility[]>(() => getStoredHealthFacilities());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeType, setActiveType] = useState<'todos' | 'hospitais' | 'centros' | 'publica' | 'privada'>('todos');
  const [selectedFacility, setSelectedFacility] = useState<HealthFacility | null>(null);
  const [activeTab, setActiveTab] = useState<'loc' | 'ser' | 'med' | 'cap' | 'est' | 'con'>('loc');
  const handledInstParamRef = useRef<string | null>(null);

  useEffect(() => {
    const instIdParam = searchParams.get('instId');
    const qParam = searchParams.get('q');
    const key = `${instIdParam || ''}|${qParam || ''}`;
    if ((!instIdParam && !qParam) || handledInstParamRef.current === key) return;
    handledInstParamRef.current = key;

    if (qParam) {
      setSearchQuery(qParam);
    }
    if (instIdParam) {
      const found = facilities.find(f => f.id === instIdParam) ||
        (qParam ? facilities.find(f => f.name.toLowerCase() === qParam.toLowerCase()) : undefined);
      if (found) {
        setSelectedFacility(found);
        setActiveTab('loc');
      }
    }
  }, [searchParams, facilities]);

  useEffect(() => {
    const handleHealthChanged = () => {
      setFacilities(getStoredHealthFacilities());
    };

    window.addEventListener('municipal_health_changed', handleHealthChanged);
    window.addEventListener('municipal_instituicoes_changed', handleHealthChanged);
    return () => {
      window.removeEventListener('municipal_health_changed', handleHealthChanged);
      window.removeEventListener('municipal_instituicoes_changed', handleHealthChanged);
    };
  }, []);

  // Estado do Modal de Requerimento de Abertura / Registo
  const [showAddModal, setShowAddModal] = useState(false);
  const healthFormRef = useRef<HTMLFormElement | null>(null);
  const [formErro, setFormErro] = useState<string | null>(null);
  const [invalidFieldKey, setInvalidFieldKey] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [protocoloGerado, setProtocoloGerado] = useState<CitizenProtocol | null>(null);
  const [protocoloCopiado, setProtocoloCopiado] = useState(false);

  // Form states do Requerimento Oficial
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<'publica' | 'privada'>('privada');
  const [newCategory, setNewCategory] = useState('Centro Médico com Maternidade');
  const [newStatusText, setNewStatusText] = useState('Em Processo de Licenciamento');
  const [newDistrict, setNewDistrict] = useState('Cacuaco Sede');
  const [newNeighborhood, setNewNeighborhood] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [promotorNome, setPromotorNome] = useState('');
  const [directorCargo, setDirectorCargo] = useState('Director Clínico / Coordenador');
  const [directorFoto, setDirectorFoto] = useState('');
  const [promotorTelefone, setPromotorTelefone] = useState('');
  const [promotorEmail, setPromotorEmail] = useState('');
  const [promotorDoc, setPromotorDoc] = useState('');
  const [newServices, setNewServices] = useState('');
  const [newInfrastructures, setNewInfrastructures] = useState('');
  const [newBedsCount, setNewBedsCount] = useState(25);
  const [newDailyConsultations, setNewDailyConsultations] = useState(80);
  const [newDoctorsCount, setNewDoctorsCount] = useState(6);
  const [newNursesCount, setNewNursesCount] = useState(15);
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newHours, setNewHours] = useState('Segunda a Sábado, das 08:00 às 20:00 (Urgências 24h)');
  const [observacoesRequerimento, setObservacoesRequerimento] = useState('');
  const [fotoFachadaSaude, setFotoFachadaSaude] = useState('');
  const [fotoInfra1Saude, setFotoInfra1Saude] = useState('');
  const [fotoInfra2Saude, setFotoInfra2Saude] = useState('');

  // Anexos PDF (Opcional — suporta um ou mais ficheiros)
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
      const anexoId = `saude-anx-${Date.now()}-${i}-${Math.floor(Math.random() * 10000)}`;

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
          origem: 'saude_explorer'
        });
      } catch (errStorage) {
        console.warn('Aviso ao armazenar anexo de saúde:', errStorage);
      }
    }

    if (novosAnexos.length > 0) {
      setPdfAnexos(prev => [...prev, ...novosAnexos]);
    }
    e.target.value = '';
  };

  const handleSubmitRequerimentoSaude = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormErro(null);
    setInvalidFieldKey(undefined);

    const failValidation = (fieldKey: string, message: string) => {
      setInvalidFieldKey(fieldKey);
      setFormErro(message);
      scrollToInvalidFormField(healthFormRef.current, fieldKey);
    };

    if (!newName.trim()) {
      failValidation('nome', 'Por favor, informe o Nome Oficial da Unidade de Saúde.');
      return;
    }

    if (!newNeighborhood.trim()) {
      failValidation('bairro', 'Por favor, informe o Bairro da Unidade de Saúde.');
      return;
    }

    if (!promotorNome.trim()) {
      failValidation('promotorNome', 'Por favor, informe o Nome Completo do Promotor / Diretor Clínico.');
      return;
    }

    if (!promotorTelefone.trim()) {
      failValidation('promotorTelefone', 'Por favor, informe o Telefone de Contacto do Promotor.');
      return;
    }

    setIsSubmitting(true);
    try {
      const [directorFotoOpt, fachadaOpt, infra1Opt, infra2Opt] = await Promise.all([
        directorFoto.trim() ? otimizarDataUrlImagem(directorFoto.trim()) : Promise.resolve(''),
        fotoFachadaSaude.trim() ? otimizarDataUrlImagem(fotoFachadaSaude.trim()) : Promise.resolve(''),
        fotoInfra1Saude.trim() ? otimizarDataUrlImagem(fotoInfra1Saude.trim()) : Promise.resolve(''),
        fotoInfra2Saude.trim() ? otimizarDataUrlImagem(fotoInfra2Saude.trim()) : Promise.resolve('')
      ]);

      const anexosList = pdfAnexos.map(anx => ({
        id: anx.id,
        nomeOriginal: anx.nome,
        tamanhoFormatado: anx.tamanho,
        urlPreview: anx.dataUrl,
        tipoMime: 'application/pdf'
      }));
      const firstAnexo = pdfAnexos[0];
      const imagensUnidade = [fachadaOpt, infra1Opt, infra2Opt]
        .map(s => s.trim())
        .filter(Boolean);

      // Criar o Protocolo Oficial na base municipal
      const novoProt = addProtocolo({
        cidadaoNome: promotorNome.trim(),
        cidadaoEmail: promotorEmail.trim(),
        cidadaoTelefone: promotorTelefone.trim(),
        bi: promotorDoc.trim(),
        distrito: newDistrict,
        bairro: newNeighborhood.trim() || 'Vila Sede',
        tipoPedido: 'Requerimento de Criação de Entidade',
        categoria: 'Saúde',
        direcaoDestino: 'saude',
        prioridade: 'Média',
        assunto: `Requerimento para Licenciamento e Abertura: ${newName.trim()}`,
        mensagem: `Solicitação formal de abertura e licenciamento da unidade de saúde "${newName.trim()}" (${newCategory}, regime ${newType === 'publica' ? 'Público' : 'Privado'}), no Bairro ${newNeighborhood.trim() || 'Vila Sede'}, Distrito de ${newDistrict}. Promotor responsável: ${promotorNome.trim()} (${promotorTelefone.trim()}). ${observacoesRequerimento ? 'Observações: ' + observacoesRequerimento : ''}${pdfAnexos.length > 0 ? ' [Documento(s) PDF Anexado(s): ' + pdfAnexos.map(a => a.nome).join(', ') + ']' : ''}`,
        anexos: anexosList,
        dadosCriacaoEntidade: {
          tipoEntidade: newCategory.toLowerCase().includes('posto') ? 'centro_saude' : newCategory.toLowerCase().includes('centro') ? 'centro_saude' : 'hospital',
          nomeEntidade: newName.trim(),
          distrito: newDistrict,
          bairro: newNeighborhood.trim() || 'Vila Sede',
          rua: newStreet.trim() || 'Rua Principal',
          responsavelNome: promotorNome.trim(),
          responsavelCargo: directorCargo.trim() || 'Director Clínico / Promotor',
          responsavelFoto: directorFotoOpt || undefined,
          director: {
            nome: promotorNome.trim(),
            cargo: directorCargo.trim() || 'Director Clínico / Promotor',
            fotoUrl: directorFotoOpt || undefined,
            foto: directorFotoOpt || undefined
          },
          telefone: promotorTelefone.trim(),
          email: promotorEmail.trim(),
          tipoGestao: newType,
          nivelEnsinoOuEspecialidade: newCategory,
          capacidadeQtd: Number(newBedsCount) || 25,
          cursosOuServicos: newServices ? newServices.split(',').map(s => s.trim()) : ['Consultas de Clínica Geral', 'Atendimento de Enfermagem', 'Urgências'],
          infraestruturas: newInfrastructures ? newInfrastructures.split(',').map(i => i.trim()) : ['Gabinete de Consulta', 'Sala de Observação', 'Posto de Enfermagem'],
          turnosOuHorario: [newHours || '08:00 - 20:00'],
          foto_url: imagensUnidade[0] || undefined,
          imagens: imagensUnidade.length > 0 ? imagensUnidade : undefined,
          observacoes: observacoesRequerimento,
          documentoPdf: firstAnexo ? {
            id: firstAnexo.id,
            nome: firstAnexo.nome,
            tamanho: firstAnexo.tamanho,
            dataUrl: firstAnexo.dataUrl
          } : undefined
        }
      });

      const novaFacility: HealthFacility = {
        id: `health-${Date.now()}`,
        name: newName.trim(),
        type: newType,
        category: newCategory,
        rating: 5.0,
        directorNome: promotorNome.trim(),
        directorCargo: directorCargo.trim() || 'Director Clínico',
        foto_director_url: directorFotoOpt || undefined,
        foto_url: imagensUnidade[0] || undefined,
        imagens: imagensUnidade.length > 0 ? imagensUnidade : undefined,
        statusText: canRectifyHealth ? 'Aberto e Em Funcionamento' : 'Em Processo de Licenciamento',
        location: {
          district: newDistrict,
          neighborhood: newNeighborhood.trim() || 'Vila Sede',
          street: newStreet.trim() || 'Rua Principal'
        },
        doctors: [
          { role: 'Direção Médica / Especialistas', count: Number(newDoctorsCount) || 4 },
          { role: 'Equipa de Enfermagem', count: Number(newNursesCount) || 10 },
          { role: 'Técnicos Auxiliares', count: 4 }
        ],
        services: newServices ? newServices.split(',').map(s => s.trim()) : ['Consultas de Clínica Geral', 'Atendimento de Enfermagem', 'Urgências'],
        infrastructures: newInfrastructures ? newInfrastructures.split(',').map(i => i.trim()) : ['Gabinete de Consulta', 'Sala de Observação', 'Posto de Enfermagem'],
        statistics: {
          bedsCount: Number(newBedsCount) || 25,
          dailyConsultations: Number(newDailyConsultations) || 80,
          doctorsCount: Number(newDoctorsCount) || 6,
          nursesCount: Number(newNursesCount) || 15
        },
        contacts: {
          phone: newPhone || promotorTelefone || '+244 923 000 000',
          email: newEmail || promotorEmail || 'saude.unidade@cacuaco.gov.ao',
          hours: newHours || 'Segunda a Sábado 08:00 - 20:00'
        }
      };

      const updatedFacilities = [novaFacility, ...facilities];
      setFacilities(updatedFacilities);
      saveHealthFacilities(updatedFacilities);

      setProtocoloGerado(novoProt);
      setShowAddModal(false);

      // Limpar estados
      setPdfAnexos([]);
      setPdfErro(null);
      setFormErro(null);
      setInvalidFieldKey(undefined);

      // Reset Form
      setNewName('');
      setPromotorNome('');
      setDirectorCargo('Director Clínico / Coordenador');
      setDirectorFoto('');
      setPromotorTelefone('');
      setPromotorEmail('');
      setPromotorDoc('');
      setNewNeighborhood('');
      setNewStreet('');
      setNewServices('');
      setNewInfrastructures('');
      setFotoFachadaSaude('');
      setFotoInfra1Saude('');
      setFotoInfra2Saude('');
      setObservacoesRequerimento('');
    } catch (err) {
      console.error('Erro ao submeter requerimento de saúde:', err);
      setFormErro('Não foi possível submeter o requerimento de saúde. Verifique os anexos e tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopiarProtocolo = (numero: string) => {
    navigator.clipboard.writeText(numero);
    setProtocoloCopiado(true);
    setTimeout(() => setProtocoloCopiado(false), 2500);
  };

  const filteredFacilities = facilities.filter(facility => {
    // Excluir instalações inativas ou desativadas
    if ((facility as any).status === 'Inativa' || (facility as any).status === 'Inativo' || (facility as any).ativo === false || (facility as any).ativo === 0) {
      return false;
    }

    // Filtro por escopo de instituição se atribuído
    if (userInstituicoesIds && userInstituicoesIds.length > 0) {
      const matchInst = userInstituicoesIds.some(id => facility.id.toLowerCase().includes(id.toLowerCase()) || id.toLowerCase().includes(facility.id.toLowerCase()));
      if (!matchInst && isGestorInstituicao) {
        // se for gestor de instituição e tiver ID, filtra
      }
    }

    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = !q ||
      (facility.name || '').toLowerCase().includes(q) ||
      (facility.location?.neighborhood || '').toLowerCase().includes(q) ||
      (facility.location?.district || '').toLowerCase().includes(q) ||
      (facility.location?.street || '').toLowerCase().includes(q) ||
      (facility.services || []).some(s => (s || '').toLowerCase().includes(q)) ||
      (facility.directorNome || '').toLowerCase().includes(q);
    
    const matchesType = 
      activeType === 'todos' ? true :
      activeType === 'hospitais' ? (facility.category.toLowerCase().includes('hospital') || facility.name.toLowerCase().includes('hospital')) :
      activeType === 'centros' ? (facility.category.toLowerCase().includes('centro') || facility.name.toLowerCase().includes('centro')) :
      facility.type === activeType;

    return matchesSearch && matchesType;
  });

  const {
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems: facilitiesPaginadas,
    startIndex,
    endIndex
  } = usePagination(filteredFacilities, { initialPageSize: 8 });

  // Estatísticas globais da rede de saúde (Dashboard) - Apenas unidades ativas
  const activeFacilities = facilities.filter(f => (f as any).status !== 'Inativa' && (f as any).status !== 'Inativo' && (f as any).ativo !== false && (f as any).ativo !== 0);
  const totalFacilities = activeFacilities.length;
  const hospitaisQtd = activeFacilities.filter(f => 
    f.category.toLowerCase().includes('hospital') || 
    f.name.toLowerCase().includes('hospital')
  ).length;
  const centrosQtd = activeFacilities.filter(f => 
    f.category.toLowerCase().includes('centro') || 
    f.name.toLowerCase().includes('centro')
  ).length;
  const publicasQtd = activeFacilities.filter(f => f.type === 'publica').length;
  const privadasQtd = activeFacilities.filter(f => f.type === 'privada').length;

  // Se for Gestor de Instituição Hospitalar (Nível 4), apresenta a Visão Consolidada Direta da sua Unidade
  if (isGestorInstituicao) {
    const minhaUnidade = filteredFacilities[0] || facilities.find(f => f.id === 'health-municipal') || facilities[0];

    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Banner de Identificação da Unidade Hospitalar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  {minhaUnidade.type ? minhaUnidade.type.toUpperCase() : 'PÚBLICA (MINSA)'} • {minhaUnidade.category.toUpperCase()}
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span>{minhaUnidade.statusText || 'Em Funcionamento Permanente 24h'}</span>
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {minhaUnidade.name || userInstituicaoDesignada || 'Hospital Municipal de Cacuaco'}
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {minhaUnidade.location.district} — Bairro {minhaUnidade.location.neighborhood} ({minhaUnidade.location.street})
                </span>
              </p>
            </div>

            <div className="bg-rose-50/60 border border-rose-200/80 rounded-xl p-3 sm:px-4 text-xs space-y-0.5 shrink-0">
              <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">
                Direção Clínica & Geral
              </span>
              <p className="font-extrabold text-slate-900 text-sm">
                Dr. André Gaspar
              </p>
              <p className="text-[11px] text-emerald-700 font-semibold">
                Diretor Geral em Exercício
              </p>
            </div>
          </div>

          {/* 4 Indicadores Essenciais da Unidade */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
            <div className="bg-white border border-[#DEE2E6] rounded-xl p-4">
              <div className="mb-1">
                <span className="text-[10px] font-bold text-[#777777] uppercase tracking-wider">Camas Hospitalares</span>
              </div>
              <p className="text-2xl font-black text-[#1a1a1a] tracking-tight tabular-nums">
                {minhaUnidade.statistics.bedsCount}
              </p>
              <p className="text-[11px] text-[#777777] mt-0.5 font-medium">Internamento e berçários</p>
            </div>

            <div className="bg-white border border-[#DEE2E6] rounded-xl p-4">
              <div className="mb-1">
                <span className="text-[10px] font-bold text-[#777777] uppercase tracking-wider">Consultas / Dia</span>
              </div>
              <p className="text-2xl font-black text-[#1a1a1a] tracking-tight tabular-nums">
                ~{minhaUnidade.statistics.dailyConsultations}
              </p>
              <p className="text-[11px] text-[#777777] mt-0.5 font-medium">Atendimentos médicos e triagem</p>
            </div>

            <div className="bg-white border border-[#DEE2E6] rounded-xl p-4">
              <div className="mb-1">
                <span className="text-[10px] font-bold text-[#777777] uppercase tracking-wider">Corpo Clínico (Médicos)</span>
              </div>
              <p className="text-2xl font-black text-[#1a1a1a] tracking-tight tabular-nums">
                {minhaUnidade.statistics.doctorsCount}
              </p>
              <p className="text-[11px] text-[#777777] mt-0.5 font-medium">Especialistas e residentes</p>
            </div>

            <div className="bg-white border border-[#DEE2E6] rounded-xl p-4">
              <div className="mb-1">
                <span className="text-[10px] font-bold text-[#777777] uppercase tracking-wider">Equipa de Enfermagem</span>
              </div>
              <p className="text-2xl font-black text-[#1a1a1a] tracking-tight tabular-nums">
                {minhaUnidade.statistics.nursesCount}
              </p>
              <p className="text-[11px] text-[#777777] mt-0.5 font-medium">Enfermeiros e auxiliares</p>
            </div>
          </div>
        </div>

        {/* Blocos de Informação Estruturada da Unidade */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Serviços Clínicos Disponíveis */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Stethoscope className="w-4 h-4 text-rose-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Serviços Clínicos & Especialidades Médicas
              </h4>
            </div>
            <div className="space-y-2">
              {minhaUnidade.services.map((servico, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs font-semibold text-slate-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{servico}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Infraestruturas & Suporte de Emergência */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Layers className="w-4 h-4 text-rose-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Infraestruturas & Blocos Técnicos
              </h4>
            </div>
            <div className="space-y-2">
              {minhaUnidade.infrastructures.map((infra, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs font-semibold text-slate-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span>{infra}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Linhas de Urgência e Contactos */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <PhoneCall className="w-4 h-4 text-rose-600" />
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Linhas de Urgência & Recepção Hospitalar
              </h4>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Telefone de Emergência:</span>
                <span className="font-bold text-slate-900">{minhaUnidade.contacts.phone}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Correio Eletrónico Oficial:</span>
                <span className="font-bold text-rose-700">{minhaUnidade.contacts.email}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-slate-500 font-medium">Escala de Funcionamento:</span>
                <span className="font-bold text-slate-900">{minhaUnidade.contacts.hours}</span>
              </div>
            </div>
          </div>

          {/* Módulo de Supervisão & Decisão das Ações do Operador Hospitalar (Permitir / Negar) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-rose-50 text-rose-700 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Supervisão & Autorizações da Triagem / Operador
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    O Diretor Clínico autoriza ou nega relatórios de triagem e pedidos da equipa de saúde.
                  </p>
                </div>
              </div>
            </div>

            {/* Lista de Ações do Operador com Permitir / Negar */}
            <div className="space-y-3">
              <div className="p-3.5 bg-slate-50/90 border border-slate-200/80 rounded-xl space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                        Pendente de Autorização
                      </span>
                      <span className="text-[11px] font-bold text-slate-900">
                        Registo do Lote Diário de Triagem de Urgência (42 Atendimentos)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      Operador: <span className="font-semibold text-slate-800">Enf. Marcos Silva (Banco de Urgência)</span> • Submetido hoje às 10:15
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Consolidação de pacientes atendidos na triagem com encaminhamento para pediatria e medicina interna.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-200/60">
                  <button
                    type="button"
                    onClick={() => onShowFeedback?.('Registo de triagem NEGADO para revisão pelo Diretor Clínico.')}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Negar Ação</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onShowFeedback?.('Registo de triagem PERMITIDO e Homologado pelo Diretor Clínico!')}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Permitir Ação</span>
                  </button>
                </div>
              </div>

              <div className="p-3 bg-emerald-50/50 border border-emerald-200/70 rounded-xl space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      Permitido pelo Diretor Clínico
                    </span>
                    <span className="text-xs font-bold text-slate-900">
                      Escala Extraordinária de Plantão Médico (Fim de Semana)
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-700 font-semibold">Ontem às 18:00</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Operador: Maria Fernandes • Homologado e ativado no sistema de escalas hospitalares.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="health-explorer-root">
      
      {/* SECTION HEADER */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-slate-50 p-5 rounded-2xl border border-[#DEE2E6]">
        <div className="space-y-1">
          <h2 className="text-lg font-black text-[#1054A3] tracking-tight">Catálogo Geográfico de Hospitais e Unidades Clínicas</h2>
          <p className="text-xs text-[#5C677D] font-medium leading-relaxed max-w-3xl">
            Explore a rede local de hospitais públicos e centros médicos privados, com detalhe de serviços clínicos, escala de atendimento e infraestruturas.
          </p>
        </div>

        {!isReadOnly && (
          <div className="flex items-center gap-2 shrink-0 xl:self-center self-start">
            <button
              id="btn-register-health"
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-all flex items-center gap-2 shadow-xs cursor-pointer shrink-0"
            >
              <span>Pedir Registo de Hospital / Unidade de Saúde</span>
            </button>
          </div>
        )}
      </div>

      {/* DASHBOARD SUMMARY COUNTERS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="health-summary-counters">
        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">Total de Unidades</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{totalFacilities}</span>
            <span className="text-[10px] text-[#777777] font-semibold">Catalogadas</span>
          </div>
        </div>

        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">Número de Hospitais</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{hospitaisQtd}</span>
          </div>
        </div>

        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">Centros de Saúde</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{centrosQtd}</span>
          </div>
        </div>

        <div className="bg-white border border-[#DEE2E6] rounded-xl p-4 space-y-1">
          <span className="text-[10px] text-[#777777] font-bold uppercase tracking-wider block">Rede Privada & Outros</span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-[#1a1a1a] tabular-nums">{privadasQtd}</span>
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="bg-white p-4 rounded-xl border border-[#DEE2E6] space-y-4" id="health-filters-panel">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
          {/* Search box */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Pesquisar por nome do hospital, especialidade ou bairro..."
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

          {/* Type filters */}
          <div className="md:col-span-6 flex flex-wrap rounded-lg bg-slate-100 p-0.5 gap-0.5">
            <button
              onClick={() => setActiveType('todos')}
              className={`flex-1 min-w-[65px] py-1.5 px-2 text-center text-[10px] font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer ${
                activeType === 'todos' ? 'bg-white text-[#1054A3] shadow-xs' : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Todos ({facilities.length})
            </button>
            <button
              onClick={() => setActiveType('hospitais')}
              className={`flex-1 min-w-[75px] py-1.5 px-2 text-center text-[10px] font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer ${
                activeType === 'hospitais' ? 'bg-rose-600 text-white shadow-xs' : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Hospitais ({hospitaisQtd})
            </button>
            <button
              onClick={() => setActiveType('centros')}
              className={`flex-1 min-w-[70px] py-1.5 px-2 text-center text-[10px] font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer ${
                activeType === 'centros' ? 'bg-emerald-700 text-white shadow-xs' : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Centros ({centrosQtd})
            </button>
            <button
              onClick={() => setActiveType('publica')}
              className={`flex-1 min-w-[65px] py-1.5 px-2 text-center text-[10px] font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer ${
                activeType === 'publica' ? 'bg-white text-[#1054A3] shadow-xs' : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Públicos
            </button>
            <button
              onClick={() => setActiveType('privada')}
              className={`flex-1 min-w-[65px] py-1.5 px-2 text-center text-[10px] font-bold rounded-md uppercase tracking-wider transition-all cursor-pointer ${
                activeType === 'privada' ? 'bg-white text-[#1054A3] shadow-xs' : 'text-[#5C677D] hover:text-[#212529]'
              }`}
            >
              Privados
            </button>
          </div>
        </div>
      </div>

      {/* FACILITIES LIST (LIST LAYOUT AS REQUESTED) */}
      <div className="space-y-3" id="facilities-list-container">
        {facilitiesPaginadas.length > 0 ? (
          facilitiesPaginadas.map((facility) => (
            <div
              key={facility.id}
              onClick={() => { setSelectedFacility(facility); setActiveTab('loc'); }}
              className="bg-white border border-[#DEE2E6] hover:border-rose-500/50 hover:shadow-xs rounded-xl p-4 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-200 group animate-in fade-in-50 duration-200"
            >
              {/* Left Column: Icon & Basic Information */}
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-rose-50/60 border border-rose-100 shrink-0 relative flex items-center justify-center shadow-2xs">
                  {facility.foto_url || (facility.imagens && facility.imagens[0]) ? (
                    <img 
                      src={facility.foto_url || facility.imagens![0]} 
                      alt={facility.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-rose-50 to-red-100 flex flex-col items-center justify-center text-rose-600 p-1 text-center">
                      <HeartPulse className="w-6 h-6 text-rose-600" />
                      <span className="text-[8px] font-bold text-rose-700 uppercase mt-0.5">
                        {facility.category.toLowerCase().includes('hospital') ? 'Hospital' : 'Unidade'}
                      </span>
                    </div>
                  )}
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-sans font-bold text-[#1054A3] text-sm md:text-base tracking-tight truncate group-hover:text-rose-700 transition-colors">
                      {facility.name}
                    </h3>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${
                        facility.type === 'publica' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : 'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {facility.type === 'publica' ? 'Pública' : 'Privada'}
                      </span>
                      <span className="bg-rose-50 text-rose-700 border border-rose-100 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                        {facility.category}
                      </span>
                      <span className="bg-amber-50 text-amber-700 border border-amber-100 px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5">
                        <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                        <span>{facility.rating.toFixed(1)}</span>
                      </span>
                    </div>
                  </div>
                  
                  {/* Location info */}
                  <div className="flex items-center gap-1.5 text-xs text-[#5C677D] font-medium">
                    <MapPin className="w-3.5 h-3.5 text-[#5C677D] shrink-0" />
                    <span className="truncate">{facility.location?.district || 'Sede'} — Bairro {facility.location?.neighborhood || 'Vila Sede'}</span>
                  </div>

                  {/* Director da Instituição Badge */}
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100 text-xs">
                    <div className="w-5 h-5 rounded-full overflow-hidden bg-rose-100 shrink-0 border border-rose-200">
                      <img 
                        src={facility.foto_director_url || facility.foto_url || getDefaultDirectorPhoto(1)} 
                        alt="Director da Unidade Hospitalar" 
                        className="w-full h-full object-cover" 
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-700">
                      Director: <span className="font-semibold text-slate-600">{facility.directorNome || 'Dr. Simão Sebastião'}</span>
                      <span className="text-[10px] text-rose-700 font-medium ml-1">({facility.directorCargo || 'Director Geral'})</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Inline Stats & Action */}
              <div className="flex flex-wrap items-center gap-4 md:gap-6 justify-between md:justify-end border-t md:border-t-0 border-slate-100 pt-3 md:pt-0 shrink-0">
                {/* Status Indicator */}
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>{facility.statusText}</span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  {isOperador ? (
                    <span className="text-[10px] text-rose-700 font-extrabold tracking-wide uppercase inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors shrink-0 border border-rose-200">
                      Preencher Dados Clínicos <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="text-[10px] text-rose-600 group-hover:text-rose-800 font-extrabold tracking-wide uppercase inline-flex items-center gap-1 bg-rose-50 group-hover:bg-rose-100 px-2.5 py-1.5 rounded-lg transition-colors shrink-0">
                      Ver Ficha <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="bg-slate-50 border border-[#DEE2E6] border-dashed rounded-xl p-12 text-center space-y-3">
            <div className="inline-flex p-3 bg-rose-50 rounded-full text-rose-600">
              <HeartPulse className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-[#1054A3]">Nenhuma Unidade de Saúde Encontrada</h3>
            <p className="text-xs text-[#5C677D] max-w-sm mx-auto">
              Experimente ajustar o termo de pesquisa ou filtre por rede pública / privada.
            </p>
          </div>
        )}

        {filteredFacilities.length > 0 && (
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
              scrollToId="facilities-list-container"
              itemName="unidades de saúde"
            />
          </div>
        )}
      </div>

      {/* DETAIL MODAL FOR MEDICAL INFORMATION */}
      {selectedFacility && (
        <div id="health-detail-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
          {/* Backdrop */}
          <div className="fixed inset-0" onClick={() => setSelectedFacility(null)}></div>

          {/* Modal Container */}
          <div className="relative bg-white rounded-xl shadow-2xl border border-[#DEE2E6] w-full max-w-3xl overflow-hidden z-10 animate-in zoom-in-95 duration-150 flex flex-col my-auto max-h-[92vh]">
            
            {/* Header */}
            <div className="bg-rose-700 text-white p-4 sm:p-5 flex items-start justify-between shrink-0">
              <div className="space-y-1.5 pr-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[8px] font-extrabold uppercase tracking-wider ${
                    selectedFacility.type === 'publica' ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                  }`}>
                    {selectedFacility.type === 'publica' ? 'Pública' : 'Privada'}
                  </span>
                  <span className="bg-white/20 text-white px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider">
                    {selectedFacility.category}
                  </span>
                  <span className="bg-white/20 text-white px-2 py-0.5 rounded-full text-[8px] font-bold flex items-center gap-0.5">
                    <Star className="w-2.5 h-2.5 fill-white text-white" />
                    <span>{selectedFacility.rating.toFixed(1)}</span>
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight leading-snug font-sans text-white">
                  {selectedFacility.name}
                </h3>
              </div>
              <button
                onClick={() => setSelectedFacility(null)}
                className="p-1.5 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Foto da Fachada / Instalações compacta para maximizar área de conteúdo útil */}
            {(selectedFacility.foto_url || (selectedFacility.imagens && selectedFacility.imagens[0])) && (
              <div className="w-full h-24 sm:h-32 bg-slate-900 relative overflow-hidden shrink-0 border-b border-slate-200">
                <img
                  src={selectedFacility.foto_url || selectedFacility.imagens![0]}
                  alt={selectedFacility.name}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-2.5 sm:p-3">
                  <span className="text-[10px] font-bold text-white bg-black/50 px-2 py-0.5 rounded backdrop-blur-xs">
                    Fotografia Oficial da Fachada / Instalações de Saúde
                  </span>
                </div>
              </div>
            )}

            {/* TAB SELECTOR */}
            <div className="bg-slate-50 border-b border-[#DEE2E6] px-4 flex overflow-x-auto whitespace-nowrap scrollbar-none shrink-0">
              <button
                onClick={() => setActiveTab('loc')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'loc' ? 'border-rose-700 text-rose-700' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                A) Localização e Endereço
              </button>
              <button
                onClick={() => setActiveTab('ser')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'ser' ? 'border-rose-700 text-rose-700' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                B) Serviços Clínicos
              </button>
              <button
                onClick={() => setActiveTab('med')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'med' ? 'border-rose-700 text-rose-700' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                C) Director da Instituição
              </button>
              <button
                onClick={() => setActiveTab('cap')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'cap' ? 'border-rose-700 text-rose-700' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                D) Infraestruturas (Galeria)
              </button>
              <button
                onClick={() => setActiveTab('est')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'est' ? 'border-rose-700 text-rose-700' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                E) Estatísticas Gerais
              </button>
              <button
                onClick={() => setActiveTab('con')}
                className={`py-3 px-3.5 border-b-2 text-xs font-bold transition-all cursor-pointer ${
                  activeTab === 'con' ? 'border-rose-700 text-rose-700' : 'border-transparent text-[#5C677D] hover:text-[#212529]'
                }`}
              >
                F) Contactos e Escalas
              </button>
            </div>

            {/* TAB CONTENT */}
            <div className="flex-grow overflow-y-auto p-6 space-y-6">
              
              {/* TAB A: LOCALIZAÇÃO */}
              {activeTab === 'loc' && (
                <div className="space-y-4 animate-in fade-in duration-100" id="health-tab-content-loc">
                  <div className="flex items-start gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <MapPin className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-rose-700 uppercase tracking-wider">Coordenadas e Localização Geográfica</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                        <div>
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Distrito Urbano</span>
                          <span className="text-xs font-bold text-slate-800">{selectedFacility.location.district}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Bairro</span>
                          <span className="text-xs font-bold text-slate-800">{selectedFacility.location.neighborhood}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Estrada de Referência</span>
                          <span className="text-xs font-bold text-slate-800">{selectedFacility.location.street}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-4 text-xs font-semibold text-slate-700 leading-relaxed">
                    <p className="text-rose-700 font-bold mb-1">Enquadramento Hospitalar</p>
                    Esta infraestrutura médica é um polo fulcral da rede de saúde pública/privada de Luanda, garantindo a assistência a todos os munícipes de Cacuaco e zonas adjacentes.
                  </div>
                </div>
              )}

              {/* TAB B: SERVIÇOS CLÍNICOS */}
              {activeTab === 'ser' && (
                <div className="space-y-3 animate-in fade-in duration-100" id="health-tab-content-ser">
                  <p className="text-xs text-[#5C677D] font-medium">
                    Serviços clínicos ativos prestados por equipas médicas experientes no município de Cacuaco:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {selectedFacility.services.map((service, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 bg-slate-50 border border-slate-100 p-3 rounded-lg text-xs font-bold text-slate-800">
                        <Stethoscope className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>{service}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB C: DIRECTOR DA INSTITUIÇÃO */}
              {activeTab === 'med' && (
                <div className="space-y-4 animate-in fade-in duration-100 font-sans" id="health-tab-content-med">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-rose-700" />
                      Director da Unidade Hospitalar / Instituição
                    </p>
                    <p className="text-xs text-[#5C677D] font-medium">
                      Direção clínica e administrativa responsável pela gestão médica e operacional:
                    </p>
                  </div>

                  {/* Cartão do Director */}
                  <div className="bg-white border border-[#DEE2E6] p-5 rounded-xl flex flex-col sm:flex-row items-center gap-4 shadow-xs">
                    <img 
                      src={selectedFacility.foto_director_url || selectedFacility.foto_url || getDefaultDirectorPhoto(1)} 
                      alt={selectedFacility.directorNome || 'Director da Unidade'} 
                      className="w-20 h-20 rounded-xl object-cover border-2 border-rose-600/20 shadow-xs shrink-0"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = getDefaultDirectorPhoto(1);
                      }}
                    />
                    <div className="space-y-1.5 text-center sm:text-left flex-1">
                      <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">
                        {selectedFacility.directorCargo || 'Director Geral e Clínico'}
                      </span>
                      <p className="text-base font-extrabold text-slate-800">
                        {selectedFacility.directorNome || 'Dr. Simão Sebastião'}
                      </p>
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 font-extrabold uppercase px-2.5 py-0.5 rounded border border-emerald-100 inline-block">
                        Em Exercício de Funções
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-[#5C677D] font-medium pt-2">
                    Corpo médico e de enfermagem regulamentado na unidade:
                  </p>
                  <div className="space-y-2.5">
                    {selectedFacility.doctors.map((docGroup, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-slate-50 border border-slate-100 p-3.5 rounded-lg">
                        <div className="flex items-center gap-2.5">
                          <div className="w-2.5 h-2.5 rounded-full bg-rose-500"></div>
                          <span className="text-xs font-bold text-slate-800">{docGroup.role}</span>
                        </div>
                        <span className="text-xs font-extrabold text-rose-700 bg-rose-50 border border-rose-100 px-2.5 py-0.5 rounded-full">
                          {docGroup.count} Profissionais Activos
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB D: INFRAESTRUTURAS & GALERIA */}
              {activeTab === 'cap' && (
                <div className="space-y-4 animate-in fade-in duration-100" id="health-tab-content-cap">
                  <div>
                    <p className="text-xs font-bold text-rose-700 uppercase tracking-wider mb-1">
                      Infraestruturas Físicas & Instalações
                    </p>
                    <p className="text-xs text-[#5C677D] font-medium">
                      Infraestruturas físicas e apoio logístico de emergência disponíveis para suporte das operações diárias:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {selectedFacility.infrastructures.map((infra, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 bg-slate-50 border border-slate-100 p-3 rounded-lg text-xs font-bold text-slate-800">
                        <Layers className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>{infra}</span>
                      </div>
                    ))}
                  </div>

                  {/* Galeria de Fotos de Infraestrutura (mínimo 2 fotos obrigatórias) */}
                  {(() => {
                    const defaultImgs = getDefaultDirecaoPhotos('hospital', 'saude');
                    let fotosInfra = (selectedFacility.imagens && selectedFacility.imagens.length > 0) ? [...selectedFacility.imagens] : [];
                    if (fotosInfra.length === 0) {
                      fotosInfra = [selectedFacility.foto_url || defaultImgs[0], defaultImgs[1]];
                    } else if (fotosInfra.length === 1) {
                      fotosInfra.push(defaultImgs[1]);
                    }
                    return (
                      <div className="pt-2 border-t border-slate-100">
                        <p className="text-xs font-bold text-rose-700 uppercase tracking-wider mb-2">
                          Registo Fotográfico da Infraestrutura (Mínimo 2 Fotos Oficiais)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {fotosInfra.map((imgSrc, imgIdx) => (
                            <div key={imgIdx} className="border border-[#DEE2E6] rounded-xl overflow-hidden bg-slate-900 group shadow-xs">
                              <img 
                                src={imgSrc} 
                                alt={`Infraestrutura da unidade ${selectedFacility.name} - Registo ${imgIdx + 1}`} 
                                className="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = defaultImgs[imgIdx % 2];
                                }}
                              />
                              <div className="p-2.5 bg-white border-t border-slate-100 flex items-center justify-between">
                                <span className="text-[10px] font-bold text-rose-700 uppercase block truncate">
                                  {imgIdx === 0 ? 'Fachada Principal / Entrada de Urgência' : 'Instalações Internas / Triagem e Enfermarias'}
                                </span>
                                <span className="text-[9px] font-mono text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded font-bold">
                                  Foto {imgIdx + 1}/2+
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* TAB E: ESTATÍSTICAS */}
              {activeTab === 'est' && (
                <div className="space-y-5 animate-in fade-in duration-100" id="health-tab-content-est">
                  <p className="text-xs text-[#5C677D] font-medium">
                    Indicadores operacionais de capacidade hospitalar e fluxo diário médio de assistência médica:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center space-y-1">
                      <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Camas Globais</span>
                      <span className="text-lg font-black text-[#1054A3]">{selectedFacility.statistics.bedsCount}</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center space-y-1">
                      <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Consultas / Dia</span>
                      <span className="text-lg font-black text-rose-700">~{selectedFacility.statistics.dailyConsultations}</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center space-y-1">
                      <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Total Médicos</span>
                      <span className="text-lg font-black text-[#1054A3]">{selectedFacility.statistics.doctorsCount}</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-center space-y-1">
                      <span className="text-[10px] text-[#5C677D] block font-bold uppercase">Total Enfermeiros</span>
                      <span className="text-lg font-black text-[#1054A3]">{selectedFacility.statistics.nursesCount}</span>
                    </div>
                  </div>

                  <div className="bg-rose-50 border border-rose-100 p-3.5 rounded-lg flex items-start gap-2.5">
                    <Award className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-rose-900 leading-normal font-semibold">
                      <span className="block font-bold">Relatório Municipal de Saúde</span>
                      Os dados operacionais apresentados provêm do balanço demográfico e do censo de saúde municipal. Esta unidade cumpre as directrizes de assistência previstas pelo Ministério da Saúde.
                    </div>
                  </div>
                </div>
              )}

              {/* TAB F: CONTACTOS */}
              {activeTab === 'con' && (
                <div className="space-y-4 animate-in fade-in duration-100" id="health-tab-content-con">
                  <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-3.5">
                    <div className="flex items-center gap-3">
                      <PhoneCall className="w-4 h-4 text-rose-600 shrink-0" />
                      <div>
                        <span className="text-[9px] text-[#5C677D] block font-bold uppercase">Linha Telefónica Direta</span>
                        <span className="text-xs font-extrabold text-slate-800">{selectedFacility.contacts.phone}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Activity className="w-4 h-4 text-rose-600 shrink-0" />
                      <div>
                        <span className="text-[9px] text-[#5C677D] block font-bold uppercase">Endereço de Correio Eletrónico</span>
                        <span className="text-xs font-extrabold text-slate-800">{selectedFacility.contacts.email}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Clock className="w-4 h-4 text-rose-600 shrink-0" />
                      <div>
                        <span className="text-[9px] text-[#5C677D] block font-bold uppercase">Escala de Turno e Atendimento</span>
                        <span className="text-xs font-extrabold text-slate-800">{selectedFacility.contacts.hours}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-[#5C677D] font-bold text-center leading-normal">
                    Nota: Em caso de emergências médicas de extrema gravidade na via pública ou domicílio, ligue diretamente para o número municipal de emergências médicas de Angola.
                  </p>
                </div>
              )}

            </div>

            {/* Footer */}
            <div className="bg-slate-50 border-t border-[#DEE2E6] px-6 py-4 flex items-center justify-end shrink-0">
              <button
                onClick={() => setSelectedFacility(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded-lg transition-colors cursor-pointer"
              >
                Fechar Ficha
              </button>
            </div>

          </div>
        </div>
      )}

      {/* REGISTER HEALTH FACILITY MODAL */}
      {showAddModal && (
        <div id="add-health-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
          {/* Backdrop */}
          <div className="fixed inset-0" onClick={() => setShowAddModal(false)}></div>

          {/* Modal Container */}
          <div className="relative bg-white rounded-xl shadow-2xl border border-[#DEE2E6] w-full max-w-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-150 flex flex-col my-8 max-h-[90vh]">
            
            {/* Header */}
            <div className="bg-rose-700 text-white p-5 flex items-center justify-between">
              <div className="space-y-1">
                <span className="inline-block px-2.5 py-0.5 bg-rose-800 text-[10px] text-rose-200 font-extrabold uppercase rounded-full tracking-wider">
                  Direção Municipal da Saúde
                </span>
                <h3 className="text-base sm:text-lg font-bold tracking-tight leading-none text-white flex items-center gap-2">
                  <HeartPulse className="w-5 h-5 text-rose-200" />
                  Requerimento de Licenciamento & Abertura de Unidade de Saúde
                </h3>
              </div>
              <button
                type="button"
                onClick={() => { setFormErro(null); setInvalidFieldKey(undefined); setShowAddModal(false); }}
                className="p-1.5 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form ref={healthFormRef} onSubmit={handleSubmitRequerimentoSaude} noValidate className="flex-grow overflow-y-auto p-6 space-y-6 text-left">
              
              {/* Informative notice */}
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900 leading-relaxed font-medium flex items-start gap-2.5">
                <FileText className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Aviso Oficial:</strong> O registo de unidades de saúde obedece ao protocolo oficial de vistoria e parecer da Direção Municipal da Saúde. Ao submeter este requerimento, será emitido um <strong>Número de Protocolo</strong> para acompanhamento do processo até à homologação final pelo Diretor Municipal.
                </span>
              </div>

              {formErro && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs font-bold text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formErro}</span>
                </div>
              )}

              {/* Section 1: Identificação */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider border-b pb-1.5">1. Identificação da Unidade</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2" data-field-key="nome">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nome Oficial da Unidade *</label>
                    <input
                      type="text"
                      placeholder="Ex: Centro de Saúde Dr. António Agostinho Neto ou Hospital Geral do Cacuaco"
                      value={newName}
                      onChange={(e) => {
                        setNewName(e.target.value);
                        if (invalidFieldKey === 'nome') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'nome' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Rede de Atendimento *</label>
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as 'publica' | 'privada')}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    >
                      <option value="publica">Pública (MINSA / Estatal)</option>
                      <option value="privada">Privada (Clínica / Particular)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Categoria de Serviço *</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    >
                      <option value="Hospital Geral">Hospital Geral</option>
                      <option value="Centro de Saúde">Centro de Saúde</option>
                      <option value="Posto de Saúde">Posto de Saúde Comunitário</option>
                      <option value="Clínica de Especialidades">Clínica de Especialidades</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Localização */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider border-b pb-1.5">2. Localização Geográfica</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Distrito Urbano *</label>
                    <select
                      value={newDistrict}
                      onChange={(e) => setNewDistrict(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    >
                      <option value="Cacuaco Sede">Cacuaco Sede</option>
                      <option value="Kikolo">Kikolo</option>
                      <option value="Mulenvos">Mulenvos</option>
                    </select>
                  </div>
                  <div data-field-key="bairro">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Bairro *</label>
                    <input
                      type="text"
                      placeholder="Ex: Vila Sede, Paraíso, Kicolo Centro"
                      value={newNeighborhood}
                      onChange={(e) => {
                        setNewNeighborhood(e.target.value);
                        if (invalidFieldKey === 'bairro') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'bairro' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Rua / Estrada / Ponto de Referência</label>
                    <input
                      type="text"
                      placeholder="Ex: Estrada Nacional 100, ao lado do Mercado da Sede"
                      value={newStreet}
                      onChange={(e) => setNewStreet(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Identificação do Promotor / Requerente */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider border-b pb-1.5 flex items-center gap-1.5">
                  <span>3. Identificação do Promotor / Requerente</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2" data-field-key="promotorNome">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nome Completo do Promotor / Diretor Clínico *</label>
                    <input
                      type="text"
                      placeholder="Ex: Dr. Manuel António Domingos"
                      value={promotorNome}
                      onChange={(e) => {
                        setPromotorNome(e.target.value);
                        if (invalidFieldKey === 'promotorNome') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'promotorNome' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div data-field-key="promotorTelefone">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Telefone de Contacto *</label>
                    <input
                      type="tel"
                      placeholder="Ex: +244 923 456 789"
                      value={promotorTelefone}
                      onChange={(e) => {
                        setPromotorTelefone(e.target.value);
                        if (invalidFieldKey === 'promotorTelefone') {
                          setInvalidFieldKey(undefined);
                          setFormErro(null);
                        }
                      }}
                      className={`w-full bg-slate-50 border focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800 ${
                        invalidFieldKey === 'promotorTelefone' ? 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/40' : 'border-[#DEE2E6]'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Nº do B.I. ou NIF do Promotor</label>
                    <input
                      type="text"
                      placeholder="Ex: 004589234LA042"
                      value={promotorDoc}
                      onChange={(e) => setPromotorDoc(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Correio Eletrónico do Promotor</label>
                    <input
                      type="email"
                      placeholder="Ex: promotor@clinica.co.ao"
                      value={promotorEmail}
                      onChange={(e) => setPromotorEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Serviços Clínicos & Recursos Previstos */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider border-b pb-1.5 flex items-center gap-1.5">
                  <span>4. Serviços Clínicos & Recursos Previstos</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Serviços Propostos (Separados por vírgula)</label>
                    <input
                      type="text"
                      placeholder="Ex: Urgências 24h, Pediatria, Maternidade, Análises Clínicas, Ecografia"
                      value={newServices}
                      onChange={(e) => setNewServices(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Instalações Físicas Previstas</label>
                    <input
                      type="text"
                      placeholder="Ex: Bloco Operatório, Sala de Partos, Laboratório Clínico, Farmácia"
                      value={newInfrastructures}
                      onChange={(e) => setNewInfrastructures(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-rose-700 focus:bg-white text-xs font-semibold p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Previsão de Leitos / Camas</label>
                    <input
                      type="number"
                      min="0"
                      value={newBedsCount}
                      onChange={(e) => setNewBedsCount(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-bold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#5C677D] uppercase mb-1">Horário Previsto de Atendimento</label>
                    <input
                      type="text"
                      value={newHours}
                      onChange={(e) => setNewHours(e.target.value)}
                      className="w-full bg-slate-50 border border-[#DEE2E6] text-xs font-semibold p-2.5 rounded-lg focus:outline-none text-slate-800"
                    />
                  </div>
                </div>
              </div>

              {formErro && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formErro}</span>
                </div>
              )}

              {/* Section 5: Registo Fotográfico (4 Fotos: Director + 3 Instalações) */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-rose-700 uppercase tracking-wider border-b pb-1.5">
                  5. Registo Fotográfico (Director + 3 Fotos da Unidade de Saúde)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FotoUploadField
                    id="foto-director-saude"
                    label="Foto do Director Clínico / Coordenador"
                    sublabel="Carregue do dispositivo ou cole o URL da fotografia do director"
                    fotoUrl={directorFoto}
                    onChange={setDirectorFoto}
                  />
                  <FotoUploadField
                    id="foto-upload-saude"
                    label="Foto 1 — Fachada Principal da Unidade"
                    sublabel="Carregue ou cole o URL da foto frontal da clínica ou hospital"
                    fotoUrl={fotoFachadaSaude}
                    onChange={setFotoFachadaSaude}
                  />
                  <FotoUploadField
                    id="foto-infra1-saude"
                    label="Foto 2 — Área Clínica / Consultórios"
                    sublabel="Imagem interna das instalações clínicas (Upload ou URL)"
                    fotoUrl={fotoInfra1Saude}
                    onChange={setFotoInfra1Saude}
                  />
                  <FotoUploadField
                    id="foto-infra2-saude"
                    label="Foto 3 — Urgências / Equipamentos"
                    sublabel="Terceira foto complementar da unidade (Upload ou URL)"
                    fotoUrl={fotoInfra2Saude}
                    onChange={setFotoInfra2Saude}
                  />
                </div>
              </div>

              {/* Section 6: Observações / Justificativa */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-[#5C677D] uppercase">Observações / Justificativa do Pedido</label>
                <textarea
                  rows={3}
                  placeholder="Informações adicionais relevantes para a vistoria técnica e parecer da Direção Municipal da Saúde..."
                  value={observacoesRequerimento}
                  onChange={(e) => setObservacoesRequerimento(e.target.value)}
                  className="w-full bg-slate-50 border border-[#DEE2E6] focus:border-rose-700 focus:bg-white text-xs font-medium p-2.5 rounded-lg focus:outline-none transition-colors text-slate-800"
                />
              </div>

              {/* Seção 6: Documento Anexo em PDF (Opcional) */}
              <div className="border border-slate-200 bg-slate-50/80 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-rose-100 text-rose-700 rounded-lg">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide">
                        Documento Comprovativo em PDF
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Termo de responsabilidade técnica, parecer da Ordem dos Médicos/Enfermeiros ou planta (Formato .PDF, até 15 MB).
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

                <label className="border-2 border-dashed border-slate-300 hover:border-rose-600 hover:bg-white transition-all rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer group bg-white/60">
                  <input 
                    type="file" 
                    accept=".pdf,application/pdf"
                    multiple
                    onChange={handleFilePdfSelect}
                    className="hidden" 
                  />
                  <Upload className="w-6 h-6 text-slate-400 group-hover:text-rose-600 transition-colors mb-1.5" />
                  <span className="text-xs font-bold text-slate-700 group-hover:text-rose-600">
                    {pdfAnexos.length > 0 ? 'Clique para adicionar mais documentos PDF' : 'Clique para selecionar um ou mais documentos PDF'}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-0.5">
                    Submissão opcional — Pode anexar mais de um documento (.PDF, até 15 MB cada).
                  </span>
                </label>

                {pdfAnexos.length > 0 && (
                  <div className="space-y-2">
                    {pdfAnexos.map((anx) => (
                      <div key={anx.id} className="bg-white border border-emerald-200 rounded-xl p-3 flex items-center justify-between gap-3 shadow-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 bg-emerald-100 text-emerald-800 rounded-lg flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-emerald-700" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-extrabold text-slate-900 truncate" title={anx.nome}>
                                {anx.nome}
                              </p>
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 shrink-0">
                                PDF Anexado
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                              Tamanho: {anx.tamanho}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={anx.dataUrl}
                            download={anx.nome}
                            className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Ver / Descarregar documento"
                          >
                            <FileDown className="w-4 h-4" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setPdfAnexos(prev => prev.filter(item => item.id !== anx.id))}
                            className="p-1.5 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Remover ficheiro PDF"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {formErro && (
                <div className="p-3 bg-rose-50 border border-rose-300 rounded-lg text-xs font-bold text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formErro}</span>
                </div>
              )}

              {/* Submit triggers */}
              <div className="border-t border-[#DEE2E6] pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => { setFormErro(null); setInvalidFieldKey(undefined); setShowAddModal(false); }}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 disabled:opacity-50 text-slate-800 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors shadow-sm cursor-pointer flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4 text-rose-200" />
                  <span>{isSubmitting ? 'A processar e otimizar anexos...' : 'Submeter Requerimento & Gerar Protocolo'}</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* COMPROVATIVO OFICIAL DE PROTOCOLO GERADO */}
      {protocoloGerado && (
        <div id="protocolo-saude-comprovativo-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
          {/* Backdrop */}
          <div className="fixed inset-0" onClick={() => setProtocoloGerado(null)}></div>
          
          {/* Modal Container */}
          <div className="relative bg-white rounded-2xl shadow-2xl border border-[#DEE2E6] w-full max-w-xl overflow-hidden z-10 animate-in zoom-in-95 duration-150 flex flex-col my-8">
            
            {/* Header */}
            <div className="bg-[#0c4028] text-white p-5 flex items-center justify-between">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-800/80 text-[10px] text-emerald-200 font-extrabold uppercase rounded-full tracking-wider">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  Requerimento Registado com Sucesso
                </span>
                <h3 className="text-base sm:text-lg font-bold tracking-tight leading-none text-white">
                  Comprovativo Oficial de Protocolo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setProtocoloGerado(null)}
                className="p-1.5 hover:bg-white/10 rounded-full text-white/80 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-5 text-left">
              {/* Protocol Highlight Box */}
              <div className="bg-emerald-50 border-2 border-emerald-300 rounded-xl p-5 text-center space-y-2">
                <span className="text-[11px] font-extrabold text-emerald-900 uppercase tracking-wider block">
                  Número de Protocolo Oficial do Processo
                </span>
                <div className="flex items-center justify-center gap-2">
                  <span className="text-2xl sm:text-3xl font-black font-mono tracking-wider text-emerald-950 select-all">
                    {protocoloGerado.protocolo}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopiarProtocolo(protocoloGerado.protocolo)}
                    className="p-2 bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-bold"
                    title="Copiar Número de Protocolo"
                  >
                    {protocoloCopiado ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span className="text-[11px] text-emerald-700">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-emerald-700" />
                        <span className="text-[11px]">Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-emerald-800 font-medium">
                  Guarde este número para acompanhar o andamento da vistoria e homologação municipal.
                </p>
              </div>

              {/* Process Summary Details */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3 text-xs">
                <div className="font-bold text-slate-800 border-b pb-2 flex items-center justify-between">
                  <span>Resumo do Requerimento</span>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full uppercase">
                    Aguardando Vistoria Técnica
                  </span>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <span className="text-[#5C677D] block text-[10px] font-bold uppercase">Unidade Proposta:</span>
                    <strong className="text-slate-900">{protocoloGerado.dadosCriacaoEntidade?.nomeEntidade}</strong>
                  </div>
                  <div>
                    <span className="text-[#5C677D] block text-[10px] font-bold uppercase">Promotor Responsável:</span>
                    <strong className="text-slate-900">{protocoloGerado.cidadaoNome}</strong>
                  </div>
                  <div>
                    <span className="text-[#5C677D] block text-[10px] font-bold uppercase">Localização:</span>
                    <span>Distrito {protocoloGerado.distrito} — Bairro {protocoloGerado.bairro}</span>
                  </div>
                  <div>
                    <span className="text-[#5C677D] block text-[10px] font-bold uppercase">Destinatário:</span>
                    <span className="text-rose-700 font-bold">Direção Municipal da Saúde</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[#5C677D] block text-[10px] font-bold uppercase">Data de Entrada:</span>
                    <span>{protocoloGerado.dataSubmissao}</span>
                  </div>
                  {(protocoloGerado.fichaOficialPdf || protocoloGerado.documentoPdf) && (
                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between border-t border-slate-200 pt-2 bg-emerald-50/80 -mx-4 px-4 py-2 rounded-b-lg gap-2">
                      <span className="text-emerald-800 font-bold flex items-center gap-1.5 text-xs">
                        <Paperclip className="w-3.5 h-3.5 text-emerald-700" />
                        Ficha Oficial de Licenciamento Sanitário (PDF):
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const opts = converterProtocoloParaPdfOptions(protocoloGerado);
                          descarregarSomenteFichaOficial(opts, `Ficha_Oficial_${protocoloGerado.protocolo}.pdf`);
                        }}
                        className="font-bold text-white bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-lg flex items-center gap-1 text-xs cursor-pointer shadow-xs transition-colors"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        Descarregar Ficha Oficial (PDF)
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Informative Step Box */}
              <div className="p-4 bg-slate-100 rounded-xl border border-slate-200 text-xs text-slate-700 space-y-2">
                <strong className="font-bold text-slate-900 block flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-600" />
                  Próximos Passos do Processo:
                </strong>
                <ol className="list-decimal pl-4 space-y-1 text-[11px] leading-relaxed text-slate-600">
                  <li>A Direção Municipal da Saúde procederá à análise da documentação submetida.</li>
                  <li>A equipa de fiscalização sanitária agendará uma vistoria técnica às instalações declaradas.</li>
                  <li>Após emissão do parecer favorável e despacho de homologação do Diretor Municipal, a unidade entrará automaticamente no catálogo oficial de saúde do município.</li>
                </ol>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-[#DEE2E6] p-4 bg-slate-50 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const codigo = protocoloGerado.protocolo;
                  setProtocoloGerado(null);
                  navigate(`/contactos?tab=protocolo&codigo=${encodeURIComponent(codigo)}`);
                }}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-xs inline-flex items-center gap-1.5"
              >
                <Search className="w-4 h-4" />
                <span>Acompanhar Andamento</span>
              </button>
              <button
                type="button"
                onClick={() => setProtocoloGerado(null)}
                className="px-6 py-2.5 bg-[#0c4028] hover:bg-[#082a1a] text-white text-xs font-bold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-xs"
              >
                Concluir & Fechar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
