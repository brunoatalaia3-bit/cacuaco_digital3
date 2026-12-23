import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  GraduationCap, HeartPulse, FileSignature, 
  Sparkles, Droplet, Store, ShieldAlert, Wheat, Landmark, 
  ChevronDown, ChevronUp, Search, CheckCircle2, FileCheck, 
  Mail, ArrowRight, Send, Users,
  Scale, BarChart3, Radio, FileSpreadsheet, UserCheck,
  Phone, MapPin, Briefcase, Calendar, Info, User, HeartHandshake,
  ExternalLink, Zap, Copy, Check, Clock, AlertCircle, RefreshCw, FileQuestion,
  Construction, Heart, MessagesSquare
} from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { SectionTitle } from '../components/SectionTitle';
import { SchoolsExplorer } from '../components/SchoolsExplorer';
import { HealthExplorer } from '../components/HealthExplorer';
import { CadastramentoComercialForm } from '../components/CadastramentoComercialForm';
import { DirecaoExplorerPadrao } from '../components/DirecaoExplorerPadrao';
import { DIRECAO_CONFIGS } from '../data/direcoesEntidadesData';
import { TransportesPublicSection } from '../components/TransportesPublicSection';
import { FiscalizacaoPublicSection } from '../components/FiscalizacaoPublicSection';
import { AgriculturaPublicSection } from '../components/AgriculturaPublicSection';
import { AcaoSocialPublicSection } from '../components/AcaoSocialPublicSection';
import { govMembersList } from '../data/municipalData';
import { 
  createNewProtocol, 
  getStoredProtocols, 
  getAdministrationData,
  AdministrationData,
  CitizenProtocol 
} from '../data/municipalStore';
import { fsSubscreverConfiguracao } from '../services/firestoreService';

export const Administration: React.FC = () => {
  const [searchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'direcao';

  // Dynamic administration leadership data
  const [adminData, setAdminData] = useState<AdministrationData>(() => getAdministrationData());

  useEffect(() => {
    const handleDataChanged = () => {
      setAdminData(getAdministrationData());
    };
    window.addEventListener('municipal_data_changed', handleDataChanged);

    // Subscrição em tempo real ao Firestore para o Órgão de Direção
    const unsub = fsSubscreverConfiguracao('administracao', (dados) => {
      if (dados && dados.administradorPrincipal && dados.adjuntos) {
        localStorage.setItem('cacuaco_admin_org_data_v2', JSON.stringify(dados));
        setAdminData(dados);
      }
    });

    return () => {
      window.removeEventListener('municipal_data_changed', handleDataChanged);
      unsub();
    };
  }, []);

  // Refs para ancoragem e prevenção de quebra de scroll / salto para o rodapé
  const formResultRef = useRef<HTMLDivElement>(null);
  const consultarResultRef = useRef<HTMLDivElement>(null);

  // Determine active primary tab: 'direcao' | 'tecnico' | 'desconcentrados'
  const getInitialPrimaryTab = (param: string): 'direcao' | 'tecnico' | 'desconcentrados' => {
    if (
      param === 'desconcentrados' ||
      param === 'direcoes' ||
      param === 'educacao' ||
      param === 'saude' ||
      param === 'promocao' ||
      param === 'transportes' ||
      param === 'transporte' ||
      param === 'comercio' ||
      param === 'cadastramento' ||
      param === 'energia' ||
      param === 'fiscalizacao' ||
      param === 'agricultura' ||
      param === 'social' ||
      param === 'cultura' ||
      param === 'infraestruturas'
    ) {
      return 'desconcentrados';
    }
    if (param === 'tecnico' || param === 'gepe' || param === 'juridico' || param === 'imprensa' || param === 'secretaria') {
      return 'tecnico';
    }
    return 'direcao';
  };

  const [activeTab, setActiveTab] = useState<'direcao' | 'tecnico' | 'desconcentrados'>(() => getInitialPrimaryTab(rawTab));

  // Accordions states - closed by default
  const [openLeaderId, setOpenLeaderId] = useState<string | null>(null);
  const [openSupportId, setOpenSupportId] = useState<string | null>(null);
  const [openDirecaoId, setOpenDirecaoId] = useState<string | null>(null);
  
  // Sub-states
  const [direcaoSearch, setDirecaoSearch] = useState('');
  const [supportSearch, setSupportSearch] = useState('');
  const [promocaoSubTab, setPromocaoSubTab] = useState<'ficha' | 'info'>('ficha');
  const [checkedDocs, setCheckedDocs] = useState<Record<string, string[]>>({});

  // Estado de aviso para Janela Única de Serviços Públicos
  const [janelaUnicaNotice, setJanelaUnicaNotice] = useState(false);

  useEffect(() => {
    const matchedTab = getInitialPrimaryTab(rawTab);
    setActiveTab(matchedTab);

    let targetDir: string | null = null;
    if (rawTab === 'cadastramento' || rawTab === 'comercio' || rawTab === 'promocao') {
      targetDir = 'promocao';
      setPromocaoSubTab('ficha');
    } else if (rawTab === 'transportes' || rawTab === 'transporte') {
      targetDir = 'transportes';
    } else if (
      ['educacao', 'saude', 'fiscalizacao', 'agricultura', 'social', 'cultura', 'energia', 'infraestruturas'].includes(rawTab)
    ) {
      targetDir = rawTab;
    } else if (rawTab === 'gepe' || rawTab === 'juridico' || rawTab === 'imprensa' || rawTab === 'secretaria') {
      setOpenSupportId(rawTab);
    }

    if (targetDir) {
      setOpenDirecaoId(targetDir);
      setTimeout(() => {
        document.getElementById(`direcao-card-${targetDir}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  }, [rawTab]);



  const handleToggleDirecao = (id: string, currentlyOpen: boolean, e: React.MouseEvent) => {
    e.preventDefault();
    const cardElem = (e.currentTarget as HTMLElement).closest('.direcao-card-item');
    if (currentlyOpen) {
      setOpenDirecaoId(null);
      setTimeout(() => {
        cardElem?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 40);
    } else {
      setOpenDirecaoId(id);
      setTimeout(() => {
        cardElem?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 40);
    }
  };



  // 1. ÓRGÃOS DE DIREÇÃO (Sincronizado dinamicamente com adminData)
  const admPrincipal = adminData.administradorPrincipal || ({} as any);
  const adjSoc = adminData.adjuntos?.find(a => a.role.toLowerCase().includes('política') || a.role.toLowerCase().includes('social')) || adminData.adjuntos?.[0];
  const adjEcon = adminData.adjuntos?.find(a => a.role.toLowerCase().includes('económ') || a.role.toLowerCase().includes('finan')) || adminData.adjuntos?.[1];
  const adjTec = adminData.adjuntos?.find(a => a.role.toLowerCase().includes('técnic') || a.role.toLowerCase().includes('infra')) || adminData.adjuntos?.[2];

  const leadershipMembers = [
    {
      id: 'adm-principal',
      name: admPrincipal.name || 'Fernando Francisco João',
      role: admPrincipal.role || 'Administrador Municipal de Cacuaco',
      badge: 'Chefe do Executivo Municipal',
      photo: admPrincipal.photo || '/fernando_francisco_joao.jpg',
      bio: admPrincipal.bio || 'Responsável máximo pela governação local, focado no planeamento estratégico, modernização administrativa, proximidade ao cidadão e desenvolvimento sustentável das infraestruturas de Cacuaco.',
      competencias: [
        'Representar o Estado e o Executivo Municipal no território de Cacuaco;',
        'Dirigir, coordenar e fiscalizar a atividade de todos os órgãos e serviços da Administração Municipal;',
        'Elaborar e submeter à aprovação o Plano de Desenvolvimento Municipal (PDM) e o Orçamento Anual;',
        'Zelar pelo cumprimento das leis, regulamentos e decisões dos órgãos de soberania;',
        'Garantir a segurança pública, ordem interna e a salvaguarda do património público.'
      ],
      gabinetesDiretos: ['Gabinete do Administrador', 'Secretaria-Geral', 'Gabinete de Comunicação', 'Gabinete de Estudos e Planeamento'],
      atendimento: 'Segunda a Sexta-feira, das 08h00 às 15h00 (Edifício Sede da Administração Municipal).'
    },
    {
      id: adjSoc?.id || 'adm-adj-soc',
      name: adjSoc?.name || 'Alcrésia dos Santos Silva Fernando Cavala',
      role: adjSoc?.role || 'Administradora Adjunta para Área Política, Social e da Comunidade',
      badge: 'Pelouro Político, Social & Comunitário',
      photo: adjSoc?.photo || '/alcresia_cavala.jpg',
      bio: adjSoc?.bio || 'Coordena e supervisiona as políticas públicas municipais de saúde, educação, assistência social, juventude e desporto, cultura e o diálogo permanente com as comissões de moradores e organizações comunitárias de Cacuaco.',
      competencias: [
        'Supervisionar as políticas públicas municipais de Educação e Saúde primária;',
        'Coordenar ações de assistência social, igualdade de género, juventude e infância;',
        'Articular o diálogo permanente com autoridades tradicionais, comissões de moradores e igrejas;',
        'Fomentar programas culturais, festivais cívicos e desporto comunitário.'
      ],
      gabinetesDiretos: ['Direção da Educação', 'Direção da Saúde', 'Direção de Ação Social e Cultura'],
      atendimento: 'Segundas e Sextas-feiras, das 09h00 às 13h00.'
    },
    {
      id: adjEcon?.id || 'adm-adj-econ',
      name: adjEcon?.name || 'Almeida José Inácio',
      role: adjEcon?.role || 'Administrador Adjunto para Área Económica e Financeira',
      badge: 'Pelouro Económico & Financeiro',
      photo: adjEcon?.photo || '/almeida_inacio.jpg',
      bio: adjEcon?.bio || 'Supervisiona a gestão orçamental e financeira do Município, arrecadação de receitas municipais, fomento ao comércio, indústria, agricultura e pescas de Cacuaco.',
      competencias: [
        'Supervisionar a execução orçamental, financeira e patrimonial do Município;',
        'Coordenar o fomento ao comércio, indústria, agricultura e pescas;',
        'Supervisionar a arrecadação de receitas comunitárias e taxas municipais;',
        'Acompanhar a implementação de investimentos públicos (PIIM) e parcerias público-privadas;'
      ],
      gabinetesDiretos: ['Direção de Promoção Económica', 'Direção de Agricultura e Pescas', 'Repartição de Finanças'],
      atendimento: 'Terças e Quintas-feiras, das 09h00 às 13h00.'
    },
    {
      id: adjTec?.id || 'adm-adj-tec',
      name: adjTec?.name || 'Evandro Massaki Matias Paim',
      role: adjTec?.role || 'Administrador Adjunto para Área Técnica, Infra-estruturas e Serviços Comunitários',
      badge: 'Pelouro Técnico & Infra-estruturas',
      photo: adjTec?.photo || '/evandro_paim.jpg',
      bio: adjTec?.bio || 'Supervisiona o planeamento e execução de obras públicas municipais, ordenamento urbano, saneamento básico, vias de comunicação, iluminação pública e serviços comunitários essenciais de Cacuaco.',
      competencias: [
        'Supervisionar os projetos de obras públicas, reabilitação de vias e iluminação;',
        'Coordenar os planos de saneamento básico, drenagem pluvial e recolha de resíduos;',
        'Acompanhar a fiscalização técnica de infraestruturas e ordenamento do território;',
        'Gerir a manutenção e expansão dos equipamentos comunitários municipais.'
      ],
      gabinetesDiretos: ['Direção de Infra-estruturas e Obras', 'Direção de Saneamento e Ambiente', 'Gabinete Técnico'],
      atendimento: 'Segundas e Quartas-feiras, das 09h00 às 13h00.'
    }
  ];

  // 2. SERVIÇOS DE APOIO TÉCNICO E INSTRUMENTAL
  const supportServices = [
    {
      id: 'gepe',
      name: 'Gabinete de Estudos, Planeamento e Estatística',
      icon: BarChart3,
      responsibilities: 'Responsável pelo planeamento estratégico e territorial, acompanhamento do Plano Integrado de Intervenção nos Municípios (PIIM), compilação do banco de dados estatísticos socioeconómicos e monitorização das metas governamentais de Cacuaco.',
      services: [
        'Monitorização de Projetos do PIIM e PIP',
        'Elaboração do Plano de Desenvolvimento Municipal (PDM)',
        'Anuário Estatístico Municipal e Censos Setoriais',
        'Avaliação de Indicadores de Desempenho e Impacto Social'
      ],
      contact: 'gepe@cacuaco.gov.ao | Piso 1, Edifício Administrativo'
    },
    {
      id: 'juridico',
      name: 'Gabinete Jurídico e de Intercâmbio',
      icon: Scale,
      responsibilities: 'Presta consultoria e assessoria técnico-jurídica a todos os atos da Administração Municipal, emite pareceres de legalidade, redige editais e posturas municipais, trata do contencioso administrativo e fomenta o intercâmbio institucional.',
      services: [
        'Emissão de Pareceres Técnico-Jurídicos',
        'Instrução de Processos Contenciosos e Administrativos',
        'Apoio na Elaboração de Posturas e Editais Municipais',
        'Acordos de Geminação e Intercâmbio Descentralizado'
      ],
      contact: 'juridico@cacuaco.gov.ao | Piso 1, Gabinete 14'
    },
    {
      id: 'imprensa',
      name: 'Gabinete de Comunicação Social e Imprensa',
      icon: Radio,
      responsibilities: 'Assegura a cobertura mediática e a divulgação oficial das atividades do Governo Municipal, relações institucionais com os órgãos de comunicação social, gestão do Portal Oficial de Cacuaco, redes sociais e apoio na transparência da governação.',
      services: [
        'Credenciamento de Órgãos de Comunicação Social',
        'Emissão de Comunicados e Notas de Imprensa Oficiais',
        'Gestão de Conteúdos do Portal Municipal e Mídias Digitais',
        'Campanhas de Esclarecimento e Cidadania Ativa'
      ],
      contact: 'imprensa@cacuaco.gov.ao | Piso 2, Ala de Comunicação'
    },
    {
      id: 'secretaria',
      name: 'Secretaria-Geral (Recursos Humanos, Expediente e Finanças)',
      icon: FileSpreadsheet,
      responsibilities: 'Gere os serviços de suporte administrativo e patrimonial da administração, gestão de carreiras e recursos humanos da função pública local, processamento de expediente geral e arquivo documental central.',
      services: [
        'Gestão do Quadro de Pessoal e Concursos Públicos',
        'Recepção e Tramitação de Expediente Geral',
        'Arquivo Central e Certificação de Documentos',
        'Manutenção e Gestão do Património Mobiliário e Imobiliário'
      ],
      contact: 'secretaria.geral@cacuaco.gov.ao | Piso Térreo, Atendimento Geral'
    },
    {
      id: 'gabinete-adm',
      name: 'Gabinete do Administrador Municipal',
      icon: Users,
      responsibilities: 'Presta apoio direto, secretariado executivo, assessoria política e protocolo de Estado ao Administrador Municipal no exercício das suas funções executivas e representativas.',
      services: [
        'Canal de Apoio Instrumental & Audiências',
        'Protocolo de Estado e Cerimonial Oficial',
        'Acompanhamento de Petições e Solicitações de Munícipes',
        'Articulação Interinstitucional de Alto Nível'
      ],
      contact: 'gabinete.administrador@cacuaco.gov.ao | Piso 2, Presidência'
    }
  ];

  // 3. SERVIÇOS EXECUTIVOS DESCONCENTRADOS (DIREÇÕES MUNICIPAIS)
  const direcoes = [
    {
      id: 'educacao',
      name: 'Direção Municipal da Educação',
      icon: GraduationCap,
      color: 'border-blue-200 bg-blue-50/10 text-blue-700',
      responsibilities: 'Responsável pela gestão da rede escolar primária e secundária pública e privada do município de Cacuaco, formação continuada de docentes, distribuição de merenda escolar e inspeção pedagógica.',
      services: ['Matrículas e Transferências Escolares', 'Inspeção Pedagógica e Acreditação', 'Distribuição de Merenda Escolar'],
      contact: 'educacao@cacuaco.gov.ao | Bairro Sede'
    },
    {
      id: 'saude',
      name: 'Direção Municipal da Saúde',
      icon: HeartPulse,
      color: 'border-rose-200 bg-rose-50/10 text-rose-700',
      responsibilities: 'Responsável pela gestão da rede de hospitais, centros e postos de saúde do município de Cacuaco, programas de imunização e vacinação, consultas materno-infantis e fornecimento de medicamentos essenciais.',
      services: ['Atendimento Primário e Urgências', 'Programa Materno-Infantil e Vacinação', 'Distribuição de Medicamentos Essenciais'],
      contact: 'saude@cacuaco.gov.ao | Bairro Sede'
    },
    {
      id: 'promocao',
      name: 'Direção Municipal de Promoção do Desenvolvimento Económico Integrado',
      icon: Store,
      color: 'border-amber-200 bg-amber-50/10 text-amber-700',
      responsibilities: 'Foca-se no licenciamento de atividades comerciais, mercados municipais, registo e cadastramento de cantinas, lojas, armazéns, empresas, restaurantes e igrejas em Cacuaco.',
      services: ['Ficha de Cadastramento Comercial', 'Emissão de Alvarás Comerciais', 'Atribuição de Bancadas nos Mercados', 'Fomento ao Microcrédito'],
      contact: 'economia@cacuaco.gov.ao | Bairro Kicolo'
    },
    {
      id: 'social',
      name: 'Direção Municipal da Ação Social',
      icon: Heart,
      color: 'border-purple-200 bg-purple-50/10 text-purple-700',
      responsibilities: 'Coordenação e catálogo de orfanatos, lares da terceira idade, instituições de caridade, centros de apoio comunitário e integração social de famílias vulneráveis.',
      services: ['Registo de Entidades Sociais e Lares', 'Apoio à Família e Infância', 'Distribuição de Bens e Cesta Básica'],
      contact: 'social@cacuaco.gov.ao | Bairro Sede'
    },
    {
      id: 'transportes',
      name: 'Direção Municipal dos Transportes, Tráfego e Mobilidade',
      icon: FileSignature,
      color: 'border-indigo-200 bg-indigo-50/10 text-indigo-700',
      responsibilities: 'Gere a mobilidade urbana, paragens oficiais, terminais rodoviários, rotas e licenciamento de operadoras de transporte e táxis coletivos no município.',
      services: ['Cadastro de Operadores e Rotas', 'Licenciamento de Táxis e Candongueiros', 'Sinalização e Segurança Rodoviária'],
      contact: 'transportes@cacuaco.gov.ao | Bairro Mulenvos'
    },
    {
      id: 'cultura',
      name: 'Direção Municipal da Cultura, Turismo, Juventude e Desportos',
      icon: Sparkles,
      color: 'border-purple-200 bg-purple-50/10 text-purple-700',
      responsibilities: 'Promove o catálogo de clubes desportivos, campos comunitários, centros culturais, associações juvenis e espaços de atração turística de Cacuaco.',
      services: ['Cadastro de Clubes e Centros Culturais', 'Promoção de Festivais de Cultura', 'Apoio ao Desporto Comunitário'],
      contact: 'cultura@cacuaco.gov.ao | Bairro Sede'
    },
    {
      id: 'energia',
      name: 'Direção Municipal de Energia e Águas',
      icon: Droplet,
      color: 'border-sky-200 bg-sky-50/10 text-sky-700',
      responsibilities: 'Mapeamento e monitorização de chafarizes públicos, furos de captação de água, reservatórios e postos de energia e iluminação pública.',
      services: ['Cadastro de Chafarizes e Furos', 'Iluminação Pública de Proximidade', 'Monitorização do Abastecimento'],
      contact: 'energia.aguas@cacuaco.gov.ao | Distrito Sede'
    },
    {
      id: 'infraestruturas',
      name: 'Direção Municipal das Infraestruturas, Ordenamento, Habitação e Ambiente',
      icon: Construction,
      color: 'border-emerald-200 bg-emerald-50/10 text-emerald-700',
      responsibilities: 'Acompanhamento de obras públicas, loteamentos habitacionais, manutenção de espaços verdes, estações de saneamento e equipamentos urbanos.',
      services: ['Cadastro de Obras e Projetos Habitacionais', 'Gestão de Espaços Verdes e Praças', 'Saneamento e Drenagem'],
      contact: 'infraestruturas@cacuaco.gov.ao | Bairro Sede'
    },
    {
      id: 'agricultura',
      name: 'Direção Municipal da Agricultura, Pecuária e Pescas',
      icon: Wheat,
      color: 'border-emerald-200 bg-emerald-50/10 text-emerald-700',
      responsibilities: 'Presta assistência técnica e cadastro a cooperativas de camponeses, fazendas agrícolas, produtores rurais e unidades de pesca artesanal.',
      services: ['Cadastro de Cooperativas e Produtores', 'Apoio aos Centros Pesqueiros', 'Vacinação e Sanidade Pecuária'],
      contact: 'agricultura@cacuaco.gov.ao | Cacuaco Sede'
    },
    {
      id: 'fiscalizacao',
      name: 'Direção Municipal da Fiscalização e Segurança Comunitária',
      icon: ShieldAlert,
      color: 'border-red-200 bg-red-50/10 text-red-700',
      responsibilities: 'Monitorização de conformidade de estabelecimentos comerciais, obras particulares fiscalizadas, posturas municipais e tramitação de autos e processos.',
      services: ['Registo de Atividades Fiscalizadas', 'Inspeção Sanitária e Comercial', 'Regularização de Processos e Posturas'],
      contact: 'fiscalizacao@cacuaco.gov.ao | Distrito Kicolo'
    }
  ];

  const toggleDoc = (dirId: string, docId: string) => {
    setCheckedDocs(prev => {
      const current = prev[dirId] || [];
      if (current.includes(docId)) {
        return { ...prev, [dirId]: current.filter(id => id !== docId) };
      } else {
        return { ...prev, [dirId]: [...current, docId] };
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-8 animate-in fade-in duration-300">
      <Breadcrumb 
        items={[
          { label: 'Administração', path: '/administracao' },
          ...(activeTab === 'direcao'
            ? [{ label: '1. Órgãos de Direção' }]
            : activeTab === 'tecnico'
            ? [{ label: '2. Serviços de Apoio Técnico' }]
            : [{ label: '3. Serviços Executivos Desconcentrados' }])
        ]} 
      />

      {/* Header / Title da Administração Municipal */}
      <SectionTitle 
        title="Administração Municipal de Cacuaco"
        subtitle="Estrutura orgânica executiva, serviços de apoio técnico e serviços executivos desconcentrados ao serviço dos munícipes."
      />

      {/* ============================================================ */}
      {/* ABA 1: ÓRGÃOS DE DIREÇÃO */}
      {/* ============================================================ */}
      {activeTab === 'direcao' && (
        <div className="space-y-8 animate-in fade-in duration-200">
          {/* CARD DO TITULAR DO EXECUTIVO / ADMINISTRADOR MUNICIPAL */}
          <div className="bg-white border border-[#DEE2E6] rounded-xl p-6 md:p-8 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Fotografia Oficial do Administrador Municipal */}
          <div className="md:col-span-4 lg:col-span-3">
            <div className="relative w-full h-72 rounded-xl overflow-hidden shadow-md border-2 border-slate-200 bg-slate-100 group">
              <img 
                src={adminData.administradorPrincipal.photo || '/fernando_francisco_joao.jpg'} 
                alt={adminData.administradorPrincipal.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes('fernando_francisco_joao')) {
                    target.src = '/fernando_francisco_joao.jpg';
                  }
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"></div>
              <div className="absolute bottom-3 left-3 right-3 text-white">
                <span className="inline-block px-2 py-0.5 bg-[#1054A3] text-[9px] font-extrabold uppercase rounded tracking-wider shadow-xs mb-1">
                  Chefe do Executivo
                </span>
                <p className="text-xs font-bold leading-tight line-clamp-1">
                  {adminData.administradorPrincipal.name}
                </p>
              </div>
            </div>
          </div>

          {/* Informações e Ação */}
          <div className="md:col-span-8 lg:col-span-9 space-y-3">
            <div>
              <span className="inline-block px-3 py-1 bg-blue-50 text-[#1054A3] text-[10px] font-bold uppercase rounded-md tracking-wider">
                {adminData.administradorPrincipal.role || 'ADMINISTRADOR MUNICIPAL'}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-[#212529] mt-2 tracking-tight">
                {adminData.administradorPrincipal.name}
              </h3>
              <p className="text-xs font-semibold text-[#5C677D]">
                Titular do Executivo da Administração Municipal de Cacuaco
              </p>
            </div>

            <p className="text-xs text-[#5C677D] leading-relaxed font-medium">
              {adminData.administradorPrincipal.bio}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <a
                href="https://www.facebook.com/share/1HmfqMaUyN/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-5 py-2.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <MessagesSquare className="w-4 h-4 text-white shrink-0" />
                <span>Canal de Apoio Instrumental & Audiências</span>
                <ExternalLink className="w-3.5 h-3.5 text-white/80" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Card Mensagem de Boas-Vindas aos Munícipes */}
      <div className="bg-white border border-[#DEE2E6] rounded-xl p-6 md:p-8 shadow-xs space-y-5">
        <h3 className="text-xs sm:text-sm font-bold text-[#1054A3] uppercase tracking-wider">
          MENSAGEM DE BOAS-VINDAS AOS MUNÍCIPES
        </h3>

        <div className="text-xs text-[#5C677D] leading-relaxed space-y-3 font-medium">
          {adminData.administradorPrincipal.welcomeMsg1 && (
            adminData.administradorPrincipal.welcomeMsg1
              .split(/\n\s*\n/)
              .filter(p => p.trim().length > 0)
              .map((paragrafo, idx) => (
                <p key={idx}>
                  "{paragrafo.trim()}"
                </p>
              ))
          )}
          {adminData.administradorPrincipal.welcomeMsg2 && (
            <p>
              "{adminData.administradorPrincipal.welcomeMsg2}"
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-3">
          <h4 className="text-[11px] font-bold text-[#1054A3] uppercase tracking-wider">
            EIXOS DE GOVERNAÇÃO ESTRATÉGICA:
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {adminData.administradorPrincipal.eixos.map((eixo, idx) => (
              <div key={idx} className="flex items-center gap-2.5 text-xs font-semibold text-[#212529]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{eixo}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Divisor de Secção dos Administradores Adjuntos */}
      <div className="relative py-2 flex items-center justify-center">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[#DEE2E6]"></div>
        </div>
        <span className="relative bg-[#F8F9FA] px-4 text-xs font-bold text-[#1054A3] uppercase tracking-wider rounded">
          ADMINISTRADORES MUNICIPAIS-ADJUNTOS
        </span>
      </div>

      {/* Grid de Administradores Municipais-Adjuntos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {adminData.adjuntos.map((adj, index) => {
          const isPoliticaSocial = adj.role.toLowerCase().includes('política') || adj.role.toLowerCase().includes('social') || adj.role.toLowerCase().includes('comunidade');
          const isEconomica = adj.role.toLowerCase().includes('económ') || adj.role.toLowerCase().includes('finan');
          const isTecnica = adj.role.toLowerCase().includes('técnic') || adj.role.toLowerCase().includes('infra') || adj.role.toLowerCase().includes('serviços');

          let badgeColor = 'bg-blue-50 text-blue-700';
          let badgeText = 'Pelouro Municipal';
          let supervisionText = 'Coordenação e fiscalização das áreas executivas municipais delegadas pelo Administrador.';

          if (isPoliticaSocial) {
            badgeColor = 'bg-purple-50 text-purple-700';
            badgeText = 'Pelouro Político, Social & Comunitário';
            supervisionText = 'Educação, Saúde Primária, Ação Social, Juventude e Desportos, Promoção Cultural e Articulação com Comissões de Moradores.';
          } else if (isEconomica) {
            badgeColor = 'bg-emerald-50 text-emerald-700';
            badgeText = 'Pelouro Económico & Financeiro';
            supervisionText = 'Execução Orçamental, Finanças Municipais, Arrecadação de Receitas, Património, Comércio, Indústria, Agricultura e Pescas.';
          } else if (isTecnica) {
            badgeColor = 'bg-amber-50 text-amber-800';
            badgeText = 'Pelouro Técnico & Infra-estruturas';
            supervisionText = 'Obras Públicas, Saneamento Básico, Ordenamento do Território, Vias e Tráfego, Iluminação Pública e Serviços Comunitários.';
          }

          return (
            <div 
              key={adj.id || `adj-${index}`} 
              className="bg-white border border-[#DEE2E6] rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4 hover:border-blue-200 transition-all"
            >
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3.5 items-start">
                  {/* Fotografia Oficial do Administrador Adjunto */}
                  <div className="w-full sm:w-28 h-44 sm:h-36 rounded-xl overflow-hidden shrink-0 shadow-xs border border-slate-200 bg-slate-100 relative group">
                    <img 
                      src={adj.photo || (isPoliticaSocial ? '/alcresia_cavala.jpg' : isEconomica ? '/almeida_inacio.jpg' : '/evandro_paim.jpg')} 
                      alt={adj.name} 
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        const target = e.currentTarget;
                        target.onerror = null;
                        if (isPoliticaSocial) {
                          target.src = '/alcresia_cavala.jpg';
                        } else if (isEconomica) {
                          target.src = '/almeida_inacio.jpg';
                        } else {
                          target.src = '/evandro_paim.jpg';
                        }
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
                  </div>

                  <div className="space-y-1 min-w-0 flex-1">
                    <span className={`inline-block px-2 py-0.5 text-[9px] font-bold uppercase rounded tracking-wider ${badgeColor}`}>
                      {badgeText}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-[#212529] tracking-tight leading-snug">
                      {adj.name}
                    </h3>
                    <p className="text-[11px] font-semibold text-[#5C677D] leading-tight">
                      {adj.role}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#5C677D] leading-relaxed font-medium line-clamp-4">
                  {adj.bio}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-[11px] font-semibold leading-snug text-slate-700">
                  <span className="font-bold text-[#1054A3]">Supervisão:</span>{' '}
                  {supervisionText}
                </p>
              </div>
            </div>
          );
        })}
      </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* ABA 2: SERVIÇOS DE APOIO TÉCNICO */}
      {/* ============================================================ */}
      {activeTab === 'tecnico' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Enquadramento da Secretaria Geral */}
          <div className="bg-white border border-[#DEE2E6] rounded-xl p-5 md:p-6 shadow-xs">
            <h2 className="text-xs sm:text-sm font-bold text-[#1054A3] uppercase tracking-wide">
              2. SERVIÇOS DE APOIO TÉCNICO — SECRETARIA GERAL
            </h2>
            <p className="text-xs text-[#5C677D] mt-1.5 leading-relaxed font-medium">
              Coordenação das tarefas de expediente geral, emissão de licenças, cadastramento de moradores e atendimento público via Secretaria Geral do Município de Cacuaco.
            </p>
          </div>

          {/* Card: Serviços digitais */}
          <div className="bg-white border border-[#DEE2E6] rounded-xl p-5 md:p-6 shadow-xs space-y-5">
            <div className="pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                Serviços digitais
              </h3>
              <p className="text-xs text-[#5C677D]">
                Portais e balcões públicos digitais disponíveis para o munícipe na área da Secretaria Geral.
              </p>
            </div>

            {/* Aviso para Janela Única */}
            {janelaUnicaNotice && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3 text-xs text-amber-900 animate-in fade-in duration-150">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>Janela Única de Serviços Públicos:</strong> O link direto estará disponível brevemente após a conclusão da integração com a Secretaria Geral.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setJanelaUnicaNotice(false)}
                  className="text-[11px] font-bold text-amber-900 hover:text-black px-2 py-1 bg-amber-200/80 hover:bg-amber-200 rounded-md transition-colors cursor-pointer shrink-0"
                >
                  Fechar
                </button>
              </div>
            )}

            {/* Grelha organizada com os serviços digitais da Secretaria Geral */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {/* Portal do Munícipe */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    Portal do Munícipe
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Atestados de residência, fichas de morador e taxas municipais.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://municipal.minfin.gov.ao/PortalMunicipal/#!/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>Portal do munícipe</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>

              {/* Janela Única de Serviços Públicos */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    Janela Única de Serviços Públicos
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Balcão unificado de atendimento e simplificação administrativa.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setJanelaUnicaNotice(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-colors cursor-pointer"
                  >
                    <span>Janela única de serviços públicos</span>
                  </button>
                </div>
              </div>

              {/* Sepe */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    Sepe
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Serviços Públicos Electrónicos (emissão de NIF e agendamentos).
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://sepe.gov.ao/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>Sepe</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>

              {/* Gué */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    Gué
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Guiché Único da Empresa para constituição e registo empresarial.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://gue.gov.ao/portal/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>Gué</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>

              {/* Agt */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    Agt
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Portal da Administração Geral Tributária, formulários e serviços fiscais oficiais.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://agt.minfin.gov.ao/PortalAGT/#!/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>Agt</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>

              {/* SILAC — Licenciamento Comercial */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    SILAC
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Serviço digital de licenciamento comercial.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://silac.gov.ao/entrar"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>SILAC</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>

              {/* Brigadista Virtual */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    Brigadista Virtual
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Novo serviço digital de inscrição e atendimento.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://chatbeep.app/c/inscreve-ja"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>Brigadista virtual</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>

              {/* SME — Tratamento de Passaporte */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    SME — Passaporte
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Serviço de Migração e Estrangeiros para tratamento de passaporte.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://www.sme.gov.ao/ao/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>SME</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>

              {/* Portal do Governo de Angola */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    Portal do Governo
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Repositório oficial para consulta de decretos presidenciais, legislação, comunicados, formulários e informações sobre os órgãos executivos.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://governo.gov.ao/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>Governo de Angola</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>

              {/* INFOSI */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-colors flex flex-col justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-800 leading-tight">
                    INFOSI
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Plataforma do Instituto Nacional de Fomento da Sociedade de Informação que gere o registo de domínios .ao, homologação de software e serviços tecnológicos do Estado.
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                  <a
                    href="https://infosi.gov.ao/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1054A3] hover:bg-[#0D4485] text-white text-xs font-semibold rounded-lg shadow-2xs transition-colors"
                  >
                    <span>INFOSI</span>
                    <ExternalLink className="w-3 h-3 text-blue-200" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* ABA 3: SERVIÇOS EXECUTIVOS DESCONCENTRADOS */}
      {/* ============================================================ */}
      {(activeTab === 'desconcentrados' || (activeTab as any) === 'direcoes') && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Pesquisa de Direções */}
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">3. Serviços Executivos Desconcentrados — Direções Municipais</h2>
              <p className="text-xs text-slate-600 mt-0.5">Consulte as competências institucionais, requisitos documentais e aceda aos módulos dedicados.</p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={direcaoSearch}
                onChange={(e) => setDirecaoSearch(e.target.value)}
                placeholder="Pesquisar Direção ou Serviço..."
                className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-[#0F52BA] focus:outline-none"
              />
            </div>
          </div>

          {/* Lista Accordion de Direções */}
          <div className="space-y-4">
            {direcoes
              .filter(dir => {
                const q = direcaoSearch.toLowerCase();
                return (
                  dir.name.toLowerCase().includes(q) ||
                  dir.responsibilities.toLowerCase().includes(q) ||
                  dir.services.some(s => s.toLowerCase().includes(q))
                );
              })
              .map((dir) => {
                const isExpanded = openDirecaoId === dir.id;
                
                const docRequirements: Record<string, { id: string, label: string }[]> = {
                  promocao: [
                    { id: 'bi', label: 'Cópia do Bilhete de Identidade (BI)' },
                    { id: 'nif', label: 'Cartão de Contribuinte (NIF) do Proponente' },
                    { id: 'croqui', label: 'Croqui de Localização da Atividade' },
                    { id: 'cert', label: 'Certidão de Registo Comercial Oficial' }
                  ],
                  transportes: [
                    { id: 'bi', label: 'Bilhete de Identidade do Proprietário' },
                    { id: 'livrete', label: 'Livrete do Veículo homologado' },
                    { id: 'insp', label: 'Certificado de Inspeção Periódica ativa' }
                  ]
                };

                const dirDocs = docRequirements[dir.id] || [];
                const checkedForDir = checkedDocs[dir.id] || [];
                const readinessPercentage = dirDocs.length > 0 
                  ? Math.round((checkedForDir.length / dirDocs.length) * 100) 
                  : 0;

                return (
                  <div 
                    key={dir.id}
                    id={`direcao-card-${dir.id}`}
                    className={`direcao-card-item scroll-mt-24 bg-white border rounded-xl overflow-hidden transition-all shadow-2xs ${
                      isExpanded ? 'border-[#0F52BA] ring-1 ring-[#0F52BA]/20' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Accordion Header */}
                    <button
                      type="button"
                      onClick={(e) => handleToggleDirecao(dir.id, isExpanded, e)}
                      className="w-full text-left p-4 flex items-center justify-between gap-4 bg-white hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Órgão Executivo Municipal
                        </p>
                        <h3 className="text-sm font-bold text-slate-900 tracking-tight truncate mt-0.5">
                          {dir.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full transition-colors hidden sm:inline-block ${
                          isExpanded ? 'bg-[#0F52BA] text-white' : 'bg-slate-100 text-slate-700'
                        }`}>
                          {isExpanded 
                            ? 'Minimizar' 
                            : dir.id === 'educacao' 
                            ? 'Ver Escolas e Educação' 
                            : dir.id === 'saude' 
                            ? 'Ver Hospitais e Saúde' 
                            : dir.id === 'promocao'
                            ? 'Ver Estabelecimentos Comerciais'
                            : dir.id === 'transportes' 
                            ? 'Ver Transportadoras e Terminais' 
                            : dir.id === 'fiscalizacao'
                            ? 'Ver Estabelecimentos e Fiscalização'
                            : dir.id === 'agricultura'
                            ? 'Ver Cooperativas e Pescas'
                            : dir.id === 'social'
                            ? 'Ver Lares e Ação Social'
                            : dir.id === 'cultura'
                            ? 'Ver Clubes e Cultura'
                            : dir.id === 'energia'
                            ? 'Ver Pontos de Água e Energia'
                            : dir.id === 'infraestruturas'
                            ? 'Ver Obras e Habitação'
                            : 'Ver Detalhes e Cadastro'}
                        </span>
                        <div className={`p-1.5 rounded-full ${isExpanded ? 'bg-blue-50 text-[#0F52BA]' : 'text-slate-400'}`}>
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </div>
                    </button>

                    {/* Accordion Content */}
                    {isExpanded && (
                      <div className="p-4 md:p-6 border-t border-slate-100 bg-white animate-in fade-in duration-200">
                        {dir.id === 'educacao' ? (
                          <SchoolsExplorer />
                        ) : dir.id === 'saude' ? (
                          <HealthExplorer />
                        ) : DIRECAO_CONFIGS[dir.id] ? (
                          <div className="space-y-6 animate-in fade-in duration-200">
                            {/* Componente Padronizado: DASHBOARD → CATEGORIAS → QUANTIDADES → LISTA → DETALHES → PEDIDO DE REGISTO */}
                            <DirecaoExplorerPadrao config={DIRECAO_CONFIGS[dir.id]} isReadOnly={false} userRole="publico" />

                            {/* Na Direção de Promoção do Desenvolvimento Económico, manter também acessível a Ficha Cadastral Avançada */}
                            {dir.id === 'promocao' && (
                              <div className="pt-5 border-t border-slate-200">
                                <details className="group">
                                  <summary className="text-xs font-bold text-[#1054A3] hover:underline cursor-pointer flex items-center gap-2 select-none">
                                    <FileSignature className="w-4 h-4 text-[#1054A3]" />
                                    <span>Ficha Cadastral Completa Avançada (Imposto Predial, EPAL, ENDE e Recolha de Lixo)</span>
                                  </summary>
                                  <div className="mt-4 pt-4 border-t border-slate-100 animate-in fade-in duration-200">
                                    <CadastramentoComercialForm />
                                  </div>
                                </details>
                              </div>
                            )}

                            {/* Na Direção de Energia e Águas, manter também os canais oficiais EPAL e ENDE */}
                            {dir.id === 'energia' && (
                              <div className="pt-6 border-t border-slate-200 space-y-4">
                                <div className="flex items-center gap-2">
                                  <Landmark className="w-4 h-4 text-[#1054A3]" />
                                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                                    Canais Oficiais de Atendimento EPAL e ENDE
                                  </h4>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                                    <div>
                                      <span className="text-[9px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded">
                                        EPAL — Água
                                      </span>
                                      <p className="text-xs text-slate-600 mt-1">
                                        Faturação, ligações domiciliares e avarias de água na via pública.
                                      </p>
                                    </div>
                                    <a
                                      href="https://www.epal.co.ao/"
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="py-1.5 px-3 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
                                    >
                                      <span>Portal Oficial EPAL</span>
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  </div>

                                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                                    <div>
                                      <span className="text-[9px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                                        ENDE — Eletricidade
                                      </span>
                                      <p className="text-xs text-slate-600 mt-1">
                                        Carregamentos pré-pago, novas ligações e apoio ao cliente.
                                      </p>
                                    </div>
                                    <a
                                      href="https://www.ende.co.ao/"
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="py-1.5 px-3 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 shadow-2xs transition-colors"
                                    >
                                      <span>Portal Oficial ENDE</span>
                                      <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <p className="text-xs text-slate-600">{dir.responsibilities}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};
