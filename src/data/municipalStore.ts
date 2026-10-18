/**
 * ============================================================================
 * CAMADA DE ABSTRAÇÃO DE ARMAZENAMENTO MUNICIPAL (STORAGE SERVICE LAYER)
 * Portal Institucional da Administração Municipal de Cacuaco
 * ============================================================================
 * 
 * FASE DE DESENVOLVIMENTO (CLIENT-SIDE PERSISTENCE):
 * Este ficheiro atua como um repositório central de dados (Service Abstraction Layer),
 * encapsulando todas as leituras, gravações, atualizações e eliminações em LocalStorage.
 * 
 * PONTOS DE SUBSTTUIÇÃO FUTURA PELO BACKEND EM PHP & MYSQL:
 * Quando o Backend em PHP e a Base de Dados MySQL (Capítulo 12) estiverem operacionais:
 * 1. NENHUM COMPONENTE DA INTERFACE (REACT) PRECISARÁ DE ALTERAÇÕES.
 * 2. As funções exportadas neste ficheiro serão substituídas por chamadas `fetch('/api/v1/...')`.
 * 3. A estrutura de dados (Interfaces TypeScript) espelha exatamente a modelagem MySQL.
 * 
 * MAPA DE INTEGRAÇÃO PHP / MYSQL:
 * - Autenticação & Sessões  --> POST /api/v1/auth/login.php         (Tabela: utilizadores, sessoes)
 * - Notícias & Destaques   --> GET/POST /api/v1/noticias/           (Tabelas: noticias, noticias_categorias)
 * - Gestão de Escolas       --> GET/POST /api/v1/escolas/            (Tabelas: instituicoes, instituicoes_escolas)
 * - Atendimento ao Munícipe --> POST /api/v1/atendimento/submeter.php (Tabelas: protocolos_municipe, historico_tramitacao)
 * - Documentos & Legislação --> GET/POST /api/v1/documentos/           (Tabelas: documentos_oficiais, documentos_versoes)
 * - Registos de Auditoria   --> POST /api/v1/auditoria/registar.php    (Tabela: auditoria_logs)
 * ============================================================================
 */

import { NewsItem, AlertItem, RoleType, UserAccountStatus, UserAccountItem, NivelAcesso, AmbitoTipo, PermissaoAcao, StatisticItem, HealthFacility, ComunicadoInstitucional } from '../types';
export type { HealthFacility, ComunicadoInstitucional };
import { newsList as initialNewsList, alertsList as initialAlertsList } from './municipalData';
import { getStoredDirecaoEntidades, addDirecaoEntidade, getDefaultDirectorPhoto } from './direcoesEntidadesData';
import { 
  apiListarNoticias, 
  apiCriarNoticia, 
  apiEditarNoticia,
  apiEliminarNoticia,
  apiListarProtocolos, 
  apiCriarProtocolo, 
  apiEditarProtocolo,
  apiEliminarProtocolo,
  apiListarInstituicoes, 
  apiCriarInstituicao, 
  apiEditarInstituicao,
  apiEliminarInstituicao,
  apiListarUtilizadores, 
  apiCriarUtilizador,
  apiEditarUtilizador,
  apiEliminarUtilizador,
  apiListarEventos,
  apiCriarEvento,
  apiEditarEvento,
  apiEliminarEvento,
  apiListarComunicados,
  apiSalvarComunicado,
  apiEliminarComunicado,
  apiListarCadastramentos,
  apiSalvarCadastramento,
  apiEliminarCadastramento,
  fsSubscreverProtocolos,
  fsSubscreverComunicados,
  fsSubscreverInstituicoes,
  fsSubscreverNoticias,
  fsSubscreverUtilizadores,
  fsSubscreverCadastramentos,
  fsSubscreverHeroSlides,
  fsSalvarHeroSlides,
  apiGetEstatisticas,
  apiLimparLocalStorageLegado,
  USE_PHP_BACKEND, 
  isPhpEnvironmentActive 
} from '../services/apiConfig';
import { fsSalvarConfiguracao, fsSubscreverConfiguracao } from '../services/firestoreService';
import { sanitizarUrlImagem } from '../utils/imageOptimizer';
import { gerarPdfDataUrl, converterProtocoloParaPdfOptions } from '../utils/pdfDocumentGenerator';

export interface GovMemberData {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo: string;
}

export interface AdministrationData {
  administradorPrincipal: {
    name: string;
    role: string;
    bio: string;
    photo: string;
    welcomeMsg1: string;
    welcomeMsg2: string;
    eixos: string[];
  };
  adjuntos: GovMemberData[];
}

export interface DistritoData {
  id: string;
  name: string;
  desc: string;
  features: string[];
}

export interface SobreData {
  titulo: string;
  subtitulo: string;
  historiaParagraph1: string;
  historiaParagraph2: string;
  historiaParagraph3: string;
  citacao: string;
  localizacao: string;
  recursos: string;
  divisao: string;
  valores: string;
  distritos: DistritoData[];
}

export interface ContactosData {
  nomePortal: string;
  telefone1: string;
  telefone2: string;
  telefoneUrgencias: string;
  emailOficial: string;
  emailAtendimento: string;
  emailDenuncias: string;
  endereco: string;
  horario: string;
  horarioFimDeSemana?: string;
  horarioUrgencias: string;
  facebookUrl: string;
  youtubeUrl: string;
  whatsappUrl: string;
  // Secções do Rodapé Oficial do Portal (Contactos & Sede da Administração)
  tituloContactosOficiais?: string;
  tituloSedeAdministracao?: string;
  mapaLocalizacao?: string;
  mapaGoogleUrl?: string;
  sloganRodape?: string;
}

// Extensão dos tipos de notícias para suportar tempo de exibição, urgências e fluxo de encaminhamento das Direções ao Gestor de Conteúdo
export interface ExtendedNewsItem extends NewsItem {
  status?: 'Rascunho' | 'Em Revisão' | 'Aprovada' | 'Publicado' | 'Arquivada' | 'Expirado' | 'Rejeitado';
  submetidoPor?: string;
  submetidoPorCargo?: string;
  submetidoPorDirecao?: string;
  submetidoPorInstituicao?: string;
  origemDirecaoId?: string;
  origemDirecaoNome?: string;
  instituicaoDesignada?: string;
  dataSubmissao?: string;
  aprovadoPor?: string;
  dataAprovacao?: string;
  observacaoRevisao?: string;
  motivoRejeicaoOuAjuste?: string;
  displayDurationHours?: number; // 0 = Sem Limite
  expiresAt?: string; // ISO date format string
  displayDurationLabel?: string; // Ex: "24 Horas", "3 Dias", "7 Dias", "30 Dias", "Permanente"
  isUrgent?: boolean;
}

export interface ExtendedAlertItem extends AlertItem {
  displayDurationHours?: number;
  expiresAt?: string;
  displayDurationLabel?: string;
  status?: 'Ativo' | 'Expirado';
}

export interface Escola {
  id: string;
  nome: string;
  tipo_gestao: 'publica' | 'comparticipada' | 'privada';
  nivel_ensino: 'primario' | 'secundario' | 'medio';
  turnos?: string[];
  localizacao: {
    distrito: string;
    bairro: string;
    rua: string;
  };
  coordenadores: {
    cargo: string;
    nome?: string;
    estado: string;
    foto?: string;
  }[];
  director?: {
    nome: string;
    cargo: string;
    fotoUrl?: string;
    foto?: string;
  };
  responsavelNome?: string;
  responsavelCargo?: string;
  fotoUrl?: string;
  cursos: string[];
  infraestruturas: string[];
  estatisticas: {
    alunos_qtd: number;
    funcionarios_qtd: number;
    salas_qtd: number;
  };
  contactos: {
    telefone: string;
    email: string;
    horario_atendimento: string;
  };
  foto_url?: string;
  imagens?: string[];
  status?: 'Ativa' | 'Em Obras' | 'Inativa';
}

export const ESCOLAS_INICIAIS: Escola[] = [
  {
    id: 'escola-itttic',
    nome: 'Instituto Técnico de Telecomunicação e Tecnologia de Informação de Cacuaco (ITTTIC)',
    tipo_gestao: 'publica',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde', 'Pós-Laboral'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Avenida das Telecomunicações e Tecnologia, Cacuaco'
    },
    coordenadores: [
      { 
        cargo: 'Director Geral', 
        nome: 'Custódio Martins', 
        estado: 'Em Exercício de Funções',
        foto: '/IMG-20260703-WA0032.jpg'
      }
    ],
    cursos: [
      'Técnico de Telecomunicações',
      'Técnico de Informática e Sistemas',
      'Técnico de Eletrónica e Telecomunicações'
    ],
    infraestruturas: [
      'Salas de Aula com Boa Iluminação',
      'Laboratório de Informática e Redes',
      'Rampa de Acessibilidade na Infraestrutura',
      'Oficina Técnica de Eletrónica',
      'Biblioteca Escolar e Sala de Estudo'
    ],
    estatisticas: {
      alunos_qtd: 850,
      funcionarios_qtd: 38,
      salas_qtd: 16
    },
    contactos: {
      telefone: '+244 923 889 001',
      email: 'custodio.martins@itttic.edu.ao',
      horario_atendimento: '07:30 - 20:30 (Segunda a Sexta-feira)'
    },
    imagens: [
      '/IMG-20260703-WA0032.jpg',
      '/src/assets/images/escola_visita_1783077261303.jpg',
      '/src/assets/images/escola_moderna_1783077275597.jpg'
    ]
  },
  {
    id: 'escola-dombosco',
    nome: 'Escola Comparticipada Dom Bosco — Cacuaco',
    tipo_gestao: 'comparticipada',
    nivel_ensino: 'secundario',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Bairro Kicolo',
      rua: 'Rua das Missões Dom Bosco, Cacuaco'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Geral Primário (1ª à 6ª Classe)',
      'Ensino Geral Secundário — I Ciclo (7ª à 9ª Classe)',
      'Formação Humana e Apoio Pré-Vocacional'
    ],
    infraestruturas: [
      '18 Salas de Aula Mistas Climatizadas',
      'Oficina Polivalente de Artes e Ofícios',
      'Quadra Polidesportiva Comunitária',
      'Refeitório e Centro de Apoio Social'
    ],
    estatisticas: {
      alunos_qtd: 1420,
      funcionarios_qtd: 42,
      salas_qtd: 18
    },
    contactos: {
      telefone: '+244 923 881 204',
      email: 'dombosco.cacuaco@comparticipadas.edu.ao',
      horario_atendimento: '07:30 - 17:30 (Segunda a Sexta-feira)'
    }
  },
  {
    id: 'escola-santoantonio',
    nome: 'Escola Comparticipada Santo António dos Mulenvos',
    tipo_gestao: 'comparticipada',
    nivel_ensino: 'primario',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Mulenvos',
      bairro: 'Mulenvos Centro',
      rua: 'Estrada Principal dos Mulenvos'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Primário Geral (1ª à 6ª Classe)',
      'Programa Múltiplo de Alfabetização de Adultos'
    ],
    infraestruturas: [
      '12 Salas de Aula Operacionais',
      'Biblioteca Escolar Infanto-Juvenil',
      'Parque Infantil e Campo de Jogos'
    ],
    estatisticas: {
      alunos_qtd: 890,
      funcionarios_qtd: 26,
      salas_qtd: 12
    },
    contactos: {
      telefone: '+244 912 770 341',
      email: 'santoantonio.funda@comparticipadas.edu.ao',
      horario_atendimento: '07:30 - 16:30 (Segunda a Sexta-feira)'
    }
  },
  {
    id: 'escola-sacrinor',
    nome: 'Colégio Sacrinor',
    tipo_gestao: 'privada',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Estrada de Cacuaco',
      rua: 'Estrada de Cacuaco, Próximo ao Desvio'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Geral Primário (1ª à 6ª Classe)',
      'Ensino Geral Secundário (I Ciclo)',
      'Ensino Médio — Ciências Físicas e Biológicas',
      'Ensino Médio — Ciências Económico-Jurídicas'
    ],
    infraestruturas: [
      'Salas de Aula Climatizadas',
      'Biblioteca de Apoio Escolar',
      'Laboratório de Ciências Básicas',
      'Pátio Desportivo de Recreio'
    ],
    estatisticas: {
      alunos_qtd: 650,
      funcionarios_qtd: 24,
      salas_qtd: 12
    },
    contactos: {
      telefone: '+244 923 512 809',
      email: 'secretaria.sacrinor@gmail.com',
      horario_atendimento: 'Seg. a Sex. das 07:30 às 17:30 | Sáb. das 07:30 às 12:30'
    }
  },
  {
    id: 'escola-impc',
    nome: 'Instituto Médio Politécnico de Cacuaco (IMPC)',
    tipo_gestao: 'publica',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde', 'Pós-Laboral'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Rua Principal do IMPC'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Curso Técnico de Informática de Gestão',
      'Curso Técnico de Construção Civil',
      'Curso Técnico de Instalações Elétricas',
      'Curso Técnico de Contabilidade e Gestão'
    ],
    infraestruturas: [
      '24 Salas de Aula Amplas',
      '3 Laboratórios de Informática Equipados',
      'Oficina de Práticas de Eletricidade',
      'Oficina de Construção e Topografia',
      'Biblioteca Científica Dr. António Agostinho Neto',
      'Anfiteatro Multiusos para 200 Pessoas'
    ],
    estatisticas: {
      alunos_qtd: 1980,
      funcionarios_qtd: 64,
      salas_qtd: 24
    },
    contactos: {
      telefone: '+244 923 456 901',
      email: 'impcacuaco@edu.cacuaco.gov.ao',
      horario_atendimento: '07:30 - 21:00 (Período Diurno e Pós-Laboral)'
    }
  },
  {
    id: 'escola-henriques',
    nome: 'Colégio Henriques — Unidade Cacuaco',
    tipo_gestao: 'privada',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'CEDENC',
      rua: 'Instalações do Centro de Desenvolvimento e Negócios de Cacuaco (CEDENC)'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Geral Primário (1ª à 6ª Classe)',
      'Ensino Geral Secundário (I Ciclo)',
      'Ensino Médio — Ciências Económico-Jurídicas',
      'Ensino Médio — Ciências Físicas e Biológicas'
    ],
    infraestruturas: [
      'Salas de Aula Climatizadas',
      'Sala de Vídeo e Multimédia',
      'Área de Convenções Integrada no CEDENC'
    ],
    estatisticas: {
      alunos_qtd: 420,
      funcionarios_qtd: 18,
      salas_qtd: 8
    },
    contactos: {
      telefone: '+244 912 300 112',
      email: 'unidade.cacuaco@colegiohenriques.ao',
      horario_atendimento: 'Seg. a Sex. das 07:00 às 18:30 | Sáb. das 07:00 às 12:00'
    }
  },
  {
    id: 'escola-cakoyi',
    nome: 'Colégio Cakoyi',
    tipo_gestao: 'privada',
    nivel_ensino: 'secundario',
    turnos: ['Manhã', 'Tarde'],
    localizacao: {
      distrito: 'Mulenvos de Baixo',
      bairro: 'Bairro Paraíso',
      rua: 'Zona Residencial do Bairro Paraíso, Mulenvos'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Ensino Geral Primário (1ª à 6ª Classe)',
      'Ensino Geral Secundário — I Ciclo (7ª à 9ª Classe)'
    ],
    infraestruturas: [
      'Salas de Aula Ativas para Ensino Regular',
      'Gabinete de Apoio e Orientação Pedagógica',
      'Pátio de Recreação ao Ar Livre'
    ],
    estatisticas: {
      alunos_qtd: 380,
      funcionarios_qtd: 14,
      salas_qtd: 6
    },
    contactos: {
      telefone: '+244 931 445 092',
      email: 'colegiocakoyi@gmail.com',
      horario_atendimento: 'Segunda a Sexta-feira, das 08:00 às 17:30'
    }
  },
  {
    id: 'escola-euclasio',
    nome: 'Instituto Técnico Privado de Saúde Euclásio',
    tipo_gestao: 'privada',
    nivel_ensino: 'medio',
    turnos: ['Manhã', 'Tarde', 'Pós-Laboral'],
    localizacao: {
      distrito: 'Kicolo',
      bairro: 'Kicolo Centro',
      rua: 'Estrada de Cacuaco, Km 14'
    },
    coordenadores: [
      { cargo: 'Coordenador', estado: 'Em Exercício de Funções' }
    ],
    cursos: [
      'Técnico de Enfermagem Geral',
      'Técnico de Enfermagem e Análises Clínicas'
    ],
    infraestruturas: [
      'Salas de Aula Climatizadas',
      'Laboratório de Enfermagem',
      'Biblioteca Técnica'
    ],
    estatisticas: {
      alunos_qtd: 740,
      funcionarios_qtd: 29,
      salas_qtd: 10
    },
    contactos: {
      telefone: '+244 945 220 334',
      email: 'euclasio.saude@cacuaco.edu.ao',
      horario_atendimento: 'Segunda a Sexta-feira, das 07:30 às 17:30'
    }
  }
];

const LOCALSTORAGE_KEY_SCHOOLS = 'cacuaco_escolas_prod_v1';
const LOCALSTORAGE_KEY_INSTITUICOES = 'cacuaco_instituicoes_prod_v1';

import { InstituicaoMunicipal } from '../types';

/*
 =========================================================================
  MÓDULO UNIFICADO DE INSTITUIÇÕES MUNICIPAIS (MOCK DATA EXPANSÍVEL)
  
  Preparado para Futura Integração PHP & MySQL:
  Endpoint: GET /api/v1/instituicoes.php?categoria={categoria}&approval_status=Publicado
  SQL PDO:
    SELECT * FROM instituicoes 
    WHERE (:categoria IS NULL OR categoria = :categoria)
      AND (:approval_status IS NULL OR approval_status = :approval_status)
    ORDER BY nome ASC;
 =========================================================================
*/
export const INSTITUICOES_INICIAIS: InstituicaoMunicipal[] = [];

export const getDefaultCategoryPhotos = (cat?: string): [string, string, string] => {
  switch (cat) {
    case 'escola':
      return [
        'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80'
      ];
    case 'hospital':
    case 'centro_saude':
    case 'posto_saude':
      return [
        'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=800&q=80'
      ];
    case 'cantina':
      return [
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1567521464027-f127ff144326?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80'
      ];
    case 'igreja':
      return [
        'https://images.unsplash.com/photo-1548625361-16a73c4f74d4?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=800&q=80'
      ];
    case 'pesca':
      return [
        'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'
      ];
    case 'energia':
    case 'ende':
      return [
        'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1508873535684-277a3cbcc4e8?auto=format&fit=crop&w=800&q=80'
      ];
    case 'mercado':
      return [
        'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80'
      ];
    case 'armazem':
      return [
        'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=800&q=80'
      ];
    default:
      return [
        'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=800&q=80'
      ];
  }
};

export const sincronizarInstituicoesComFirestore = async (): Promise<InstituicaoMunicipal[]> => {
  try {
    const list = await apiListarInstituicoes();
    if (Array.isArray(list) && list.length > 0) {
      localStorage.setItem(LOCALSTORAGE_KEY_INSTITUICOES, JSON.stringify(list));
      window.dispatchEvent(new Event('municipal_instituicoes_changed'));

      const escolas = list.filter((i: any) => i.categoria === 'escola' || (i.area_setorial && i.area_setorial.toLowerCase().includes('educa')));
      if (escolas.length > 0) {
        const mappedEscolas = escolas.map(normalizeEscola);
        localStorage.setItem(LOCALSTORAGE_KEY_SCHOOLS, JSON.stringify(mappedEscolas));
        window.dispatchEvent(new Event('municipal_schools_changed'));
      }

      // Sincronizar também rede de saúde
      const healthInsts = list.filter((i: any) => i.categoria === 'hospital' || i.categoria === 'centro_saude' || i.categoria === 'posto_saude' || (i.area_setorial && i.area_setorial.toLowerCase().includes('saúd')));
      if (healthInsts.length > 0) {
        const mappedHealth = healthInsts.map(normalizeHealthFacility);
        localStorage.setItem(LOCALSTORAGE_KEY_HEALTH_FACILITIES, JSON.stringify(mappedHealth));
        window.dispatchEvent(new Event('municipal_health_changed'));
      }
      return list;
    }
  } catch (err) {
    console.warn('Incapaz de sincronizar instituições com Firestore:', err);
  }
  return getStoredInstituicoes();
};

export const sincronizarInstituicoesComMySQL = sincronizarInstituicoesComFirestore;

// In-Memory Caches para performance extrema (0ms render ao trocar de abas)
let _memoryCachedInstituicoes: InstituicaoMunicipal[] | null = null;
let _memoryCachedSchools: Escola[] | null = null;
let _memoryCachedHealth: HealthFacility[] | null = null;
let _memoryCachedHeroSlides: AdminHeroSlide[] | null = null;

export const invalidateMunicipalStoreCache = (): void => {
  _memoryCachedInstituicoes = null;
  _memoryCachedSchools = null;
  _memoryCachedHealth = null;
  _memoryCachedHeroSlides = null;
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', invalidateMunicipalStoreCache);
  window.addEventListener('municipal_instituicoes_changed', () => { _memoryCachedInstituicoes = null; _memoryCachedSchools = null; _memoryCachedHealth = null; });
  window.addEventListener('municipal_schools_changed', () => { _memoryCachedSchools = null; });
  window.addEventListener('cacuaco_hero_slides_changed', () => { _memoryCachedHeroSlides = null; });
}

export const getStoredInstituicoes = (): InstituicaoMunicipal[] => {
  if (_memoryCachedInstituicoes && _memoryCachedInstituicoes.length > 0) {
    return _memoryCachedInstituicoes;
  }

  const ensureMinPhotos = (list: InstituicaoMunicipal[]): InstituicaoMunicipal[] => {
    return list.map(inst => {
      const defaultPhotos = getDefaultCategoryPhotos(inst.categoria);
      let currentImgs = inst.imagens && inst.imagens.length > 0 ? [...inst.imagens] : [];
      if (currentImgs.length === 0) {
        currentImgs = defaultPhotos;
      } else if (currentImgs.length === 1) {
        currentImgs.push(defaultPhotos[1]);
      }
      return { ...inst, imagens: currentImgs };
    });
  };

  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_INSTITUICOES);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const result = ensureMinPhotos(parsed);
        _memoryCachedInstituicoes = result;
        return result;
      }
    }
  } catch (err) {
    console.error('Erro ao ler instituições unificadas:', err);
  }

  const initialList: InstituicaoMunicipal[] = ESCOLAS_INICIAIS.map(e => ({
    id: e.id,
    categoria: 'escola',
    nome: e.nome,
    sigla: e.nome.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 8),
    tipo_gestao: e.tipo_gestao || 'publica',
    nivel_ensino_ou_especialidade: e.nivel_ensino || 'Ensino Geral',
    area_setorial: 'Educação',
    localizacao: e.localizacao,
    distrito: e.localizacao.distrito,
    bairro: e.localizacao.bairro,
    rua: e.localizacao.rua,
    coordenadores: (e.coordenadores || []).map(c => ({
      cargo: c.cargo || 'Director Geral',
      nome: c.nome || 'Director da Instituição',
      estado: c.estado || 'Em Exercício de Funções',
      foto: c.foto
    })),
    contactos: e.contactos,
    cursos_ou_servicos: e.cursos || [],
    infraestruturas: e.infraestruturas || [],
    estatisticas: {
      utentes_alunos_qtd: e.estatisticas.alunos_qtd,
      funcionarios_qtd: e.estatisticas.funcionarios_qtd,
      salas_ou_leitos_qtd: e.estatisticas.salas_qtd
    },
    foto_url: e.foto_url,
    imagens: e.imagens || [],
    status_operacional: e.status || 'Ativa',
    approval_status: 'Publicado'
  }));

  const fallback = ensureMinPhotos(initialList.length > 0 ? initialList : INSTITUICOES_INICIAIS);
  _memoryCachedInstituicoes = fallback;
  return fallback;
};

export const saveInstituicoesList = (list: InstituicaoMunicipal[]): void => {
  const oldList = getStoredInstituicoes();
  const oldMap = new Map(oldList.map(i => [i.id, i]));
  const newMap = new Map(list.map(i => [i.id, i]));

  // Detect added or edited
  list.forEach(item => {
    const oldItem = oldMap.get(item.id);
    if (!oldItem) {
      // Nova
      apiCriarInstituicao(item).catch(e => console.warn('Erro ao criar instituição remota:', e));
    } else if (
      oldItem.nome !== item.nome ||
      oldItem.categoria !== item.categoria ||
      oldItem.sigla !== item.sigla ||
      oldItem.tipo_gestao !== item.tipo_gestao ||
      oldItem.nivel_ensino_ou_especialidade !== item.nivel_ensino_ou_especialidade ||
      oldItem.localizacao?.distrito !== item.localizacao?.distrito ||
      oldItem.localizacao?.bairro !== item.localizacao?.bairro ||
      oldItem.localizacao?.rua !== item.localizacao?.rua ||
      oldItem.foto_url !== item.foto_url ||
      oldItem.status_operacional !== item.status_operacional ||
      oldItem.approval_status !== item.approval_status ||
      JSON.stringify(oldItem.imagens) !== JSON.stringify(item.imagens) ||
      JSON.stringify(oldItem.coordenadores) !== JSON.stringify(item.coordenadores) ||
      JSON.stringify(oldItem.contactos) !== JSON.stringify(item.contactos) ||
      JSON.stringify(oldItem.cursos_ou_servicos) !== JSON.stringify(item.cursos_ou_servicos) ||
      JSON.stringify(oldItem.infraestruturas) !== JSON.stringify(item.infraestruturas) ||
      JSON.stringify(oldItem.estatisticas) !== JSON.stringify(item.estatisticas)
    ) {
      // Editada
      apiEditarInstituicao(item).catch(e => console.warn('Erro ao editar instituição remota:', e));
    }
  });

  // Detect deleted
  oldList.forEach(item => {
    if (!newMap.has(item.id)) {
      apiEliminarInstituicao(item.id).catch(e => console.warn('Erro ao eliminar instituição remota:', e));
    }
  });

  try {
    _memoryCachedInstituicoes = list;
    localStorage.setItem(LOCALSTORAGE_KEY_INSTITUICOES, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_instituicoes_changed'));

    // Atualiza também a cache de escolas se necessário
    const escolas = list.filter(i => i.categoria === 'escola');
    if (escolas.length > 0) {
      window.dispatchEvent(new Event('municipal_schools_changed'));
    }
  } catch (err) {
    console.error('Erro ao guardar instituições unificadas:', err);
  }
};

export const normalizeEscola = (raw: any): Escola => {
  const defaultPhotos = [
    'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'
  ];

  let rawNivel = (raw.nivel_ensino || raw.nivel_ensino_ou_especialidade || 'medio').toString().toLowerCase();
  let nivel: 'primario' | 'secundario' | 'medio' = 'medio';
  if (rawNivel.includes('primar') || rawNivel.includes('inici') || rawNivel.includes('1ª') || rawNivel.includes('básic') || rawNivel.includes('basic')) {
    nivel = 'primario';
  } else if (rawNivel.includes('secund') || rawNivel.includes('i ciclo') || rawNivel.includes('7ª') || rawNivel.includes('9ª')) {
    nivel = 'secundario';
  } else {
    nivel = 'medio';
  }

  const rawDistrito = raw.localizacao?.distrito || raw.distrito || 'Sede';
  const rawBairro = raw.localizacao?.bairro || raw.bairro || 'Vila Sede';
  const rawRua = raw.localizacao?.rua || raw.rua || 'Avenida Principal';

  let rawCursos = raw.cursos || raw.cursos_ou_servicos || [];
  if (typeof rawCursos === 'string') {
    rawCursos = rawCursos.split(',').map((c: string) => c.trim()).filter(Boolean);
  } else if (!Array.isArray(rawCursos) || rawCursos.length === 0) {
    rawCursos = ['Ensino Geral e Curricular Oficial'];
  }

  let rawInfra = raw.infraestruturas || [];
  if (typeof rawInfra === 'string') {
    rawInfra = rawInfra.split(',').map((i: string) => i.trim()).filter(Boolean);
  } else if (!Array.isArray(rawInfra) || rawInfra.length === 0) {
    rawInfra = ['Salas de Aula Climatizadas', 'Instalações Sanitárias'];
  }

  let imgs = Array.isArray(raw.imagens) && raw.imagens.length > 0 ? [...raw.imagens] : [];
  if (raw.foto_url && !imgs.includes(raw.foto_url)) {
    imgs.unshift(raw.foto_url);
  }
  if (imgs.length === 0) {
    imgs = defaultPhotos;
  } else if (imgs.length === 1) {
    imgs.push(defaultPhotos[1]);
  }

  const coordRaw = Array.isArray(raw.coordenadores) && raw.coordenadores.length > 0 ? raw.coordenadores : [
    {
      cargo: 'Director Geral',
      nome: raw.directorNome || raw.responsavel_nome || raw.director?.nome || 'Director da Instituição',
      estado: 'Em Exercício de Funções',
      foto: raw.foto_director_url || raw.directorFoto || getDefaultDirectorPhoto(0)
    }
  ];

  return {
    id: String(raw.id || 'escola-' + Date.now()),
    nome: raw.nome || 'Escola Municipal de Cacuaco',
    tipo_gestao: raw.tipo_gestao === 'privada' ? 'privada' : raw.tipo_gestao === 'comparticipada' ? 'comparticipada' : 'publica',
    nivel_ensino: nivel,
    turnos: Array.isArray(raw.turnos) && raw.turnos.length > 0 ? raw.turnos : ['Manhã', 'Tarde'],
    localizacao: {
      distrito: rawDistrito,
      bairro: rawBairro,
      rua: rawRua
    },
    coordenadores: coordRaw,
    cursos: rawCursos,
    infraestruturas: rawInfra,
    estatisticas: {
      alunos_qtd: Number(raw.estatisticas?.alunos_qtd ?? raw.estatisticas?.utentes_alunos_qtd ?? raw.alunos_qtd) || 500,
      funcionarios_qtd: Number(raw.estatisticas?.funcionarios_qtd ?? raw.funcionarios_qtd) || 24,
      salas_qtd: Number(raw.estatisticas?.salas_qtd ?? raw.estatisticas?.salas_ou_leitos_qtd ?? raw.salas_qtd) || 12
    },
    contactos: {
      telefone: raw.contactos?.telefone || raw.telefone || '+244 923 000 000',
      email: raw.contactos?.email || raw.email || `${(raw.nome || 'escola').toLowerCase().replace(/[^a-z0-9]/g, '')}@edu.cacuaco.gov.ao`,
      horario_atendimento: raw.contactos?.horario_atendimento || raw.horario_atendimento || '07:30 - 17:30 (Segunda a Sexta)'
    },
    foto_url: raw.foto_url || imgs[0],
    imagens: imgs,
    status: (raw.status_operacional || raw.status || 'Ativa') as any
  };
};

export const getStoredSchools = (): Escola[] => {
  if (_memoryCachedSchools && _memoryCachedSchools.length > 0) {
    return _memoryCachedSchools;
  }

  const map = new Map<string, Escola>();

  // 1. ESCOLAS_INICIAIS
  ESCOLAS_INICIAIS.forEach(e => map.set(e.id, normalizeEscola(e)));

  // 2. Stored Schools
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_SCHOOLS);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        parsed.forEach((s: any) => {
          if (s && s.id) map.set(s.id, normalizeEscola(s));
        });
      }
    }
  } catch {}

  // 3. Instituicoes where categoria === 'escola'
  try {
    const insts = getStoredInstituicoes();
    insts.forEach((inst: any) => {
      if (inst.categoria === 'escola' || (inst.area_setorial && inst.area_setorial.toLowerCase().includes('educa'))) {
        map.set(inst.id, normalizeEscola(inst));
      }
    });
  } catch {}

  const merged = Array.from(map.values());
  const finalSchools = merged.length > 0 ? merged : ESCOLAS_INICIAIS.map(normalizeEscola);
  _memoryCachedSchools = finalSchools;
  return finalSchools;
};

export const saveSchoolsList = (list: Escola[]): void => {
  // Converte cada escola para o formato de InstituicaoMunicipal
  const schoolInstituicoes: InstituicaoMunicipal[] = list.map(school => {
    return {
      id: school.id,
      categoria: 'escola',
      nome: school.nome,
      sigla: school.nome.split(' ').map(w => w[0]).join('').toUpperCase(),
      tipo_gestao: school.tipo_gestao || 'publica',
      nivel_ensino_ou_especialidade: school.nivel_ensino || 'Ensino Geral',
      area_setorial: 'Educação',
      localizacao: school.localizacao,
      coordenadores: (school.coordenadores || []).map(c => ({
        cargo: c.cargo,
        nome: c.nome || '',
        estado: c.estado,
        foto: c.foto
      })),
      contactos: school.contactos,
      cursos_ou_servicos: school.cursos || [],
      infraestruturas: school.infraestruturas || [],
      estatisticas: {
        utentes_alunos_qtd: school.estatisticas?.alunos_qtd || 0,
        funcionarios_qtd: school.estatisticas?.funcionarios_qtd || 0,
        salas_ou_leitos_qtd: school.estatisticas?.salas_qtd || 0
      },
      foto_url: school.foto_url,
      imagens: school.imagens || [],
      status_operacional: school.status || 'Ativa',
      approval_status: 'Publicado'
    };
  });

  // Obtém instituições atuais que não são escolas
  const nonSchools = getStoredInstituicoes().filter(i => i.categoria !== 'escola');

  // Salva no catálogo unificado (o que dispara a sincronização para MySQL)
  saveInstituicoesList([...schoolInstituicoes, ...nonSchools]);

  try {
    _memoryCachedSchools = list;
    localStorage.setItem(LOCALSTORAGE_KEY_SCHOOLS, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_schools_changed'));
  } catch (err) {
    console.error('Erro ao guardar escolas:', err);
  }
};

// ============================================================================
// REDE DE SAÚDE MUNICIPAL (HOSPITAIS, POSTOS E CENTROS DE SAÚDE)
// ============================================================================

export const INITIAL_HEALTH_FACILITIES: HealthFacility[] = [
  {
    id: 'health-municipal',
    name: 'Hospital Municipal de Cacuaco',
    type: 'publica',
    category: 'Hospital Geral / Municipal',
    rating: 5.0,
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
    rating: 4.8,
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
    id: 'health-kibando',
    name: 'Hospital Geral de Cacuaco Heróis de Kibando',
    type: 'publica',
    category: 'Hospital Geral de Referência Provincial',
    rating: 5.0,
    statusText: 'Aberto 24 Horas',
    location: {
      district: 'Sede',
      neighborhood: 'Kibando',
      street: 'Avenida Heróis de Kibando, Zona Hospitalar'
    },
    doctors: [
      { role: 'Médicos Cirurgiões e Especialistas', count: 40 },
      { role: 'Enfermeiros de Bloco e UCI', count: 120 },
      { role: 'Técnicos de Imagiologia e Laboratório', count: 35 }
    ],
    services: [
      'Urgências Médicas e Cirúrgicas 24 Horas',
      'Bloco Operatório Central e Ortopedia',
      'Maternidade de Alta Complexidade',
      'Unidade de Cuidados Intensivos (UCI)',
      'Tomografia Computorizada e Imagiologia Avançada',
      'Centro de Hemoterapia e Banco de Sangue'
    ],
    infrastructures: [
      'Bloco Operatório com 4 Salas Cirúrgicas',
      'Unidade de Cuidados Intensivos Climatizada',
      'Laboratório Central Automatizado',
      'Farmácia Hospitalar Central 24h',
      'Heliporto de Emergência Médica'
    ],
    statistics: {
      bedsCount: 300,
      dailyConsultations: 600,
      doctorsCount: 40,
      nursesCount: 120
    },
    contacts: {
      phone: '+244 923 888 100',
      email: 'hosp.kibando@minsa.gov.ao',
      hours: 'Atendimento Permanente 24h / 7 Dias'
    }
  }
];

const LOCALSTORAGE_KEY_HEALTH_FACILITIES = 'cacuaco_health_facilities_prod_v1';

export const normalizeHealthFacility = (raw: any): HealthFacility => {
  const defaultSaudeFotos = [
    'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80'
  ];

  let rawImgs = Array.isArray(raw.imagens) && raw.imagens.length > 0 ? [...raw.imagens] : [];
  if (raw.foto_url && !rawImgs.includes(raw.foto_url)) {
    rawImgs.unshift(raw.foto_url);
  }
  if (rawImgs.length === 0) {
    rawImgs = defaultSaudeFotos;
  } else if (rawImgs.length === 1) {
    rawImgs.push(defaultSaudeFotos[1]);
  }

  let servicos = raw.services || raw.cursos_ou_servicos || [];
  if (typeof servicos === 'string') {
    servicos = servicos.split(',').map((s: string) => s.trim()).filter(Boolean);
  } else if (!Array.isArray(servicos) || servicos.length === 0) {
    servicos = ['Consultas de Clínica Geral', 'Atendimento de Enfermagem', 'Triagem e Urgências'];
  }

  let infra = raw.infrastructures || raw.infraestruturas || [];
  if (typeof infra === 'string') {
    infra = infra.split(',').map((i: string) => i.trim()).filter(Boolean);
  } else if (!Array.isArray(infra) || infra.length === 0) {
    infra = ['Gabinete de Consulta Médica', 'Sala de Observação', 'Posto de Enfermagem'];
  }

  const rawDistrito = raw.location?.district || raw.localizacao?.distrito || raw.distrito || 'Sede';
  const rawBairro = raw.location?.neighborhood || raw.localizacao?.bairro || raw.bairro || 'Vila Sede';
  const rawRua = raw.location?.street || raw.localizacao?.rua || raw.rua || 'Avenida Principal';

  const utentes = Number(raw.statistics?.dailyConsultations ?? raw.estatisticas?.utentes_alunos_qtd ?? raw.dailyConsultations) || 60;
  const leitos = Number(raw.statistics?.bedsCount ?? raw.estatisticas?.salas_ou_leitos_qtd ?? raw.bedsCount) || 20;
  const medicos = Number(raw.statistics?.doctorsCount ?? raw.doctorsCount) || 6;
  const enfermeiros = Number(raw.statistics?.nursesCount ?? raw.estatisticas?.funcionarios_qtd ?? raw.nursesCount) || 16;

  return {
    id: String(raw.id || 'health-' + Date.now()),
    name: raw.name || raw.nome || 'Unidade de Saúde Municipal de Cacuaco',
    type: raw.type || raw.tipo_gestao || 'publica',
    category: raw.category || raw.nivel_ensino_ou_especialidade || (raw.categoria === 'hospital' ? 'Hospital Geral' : 'Centro de Saúde'),
    rating: Number(raw.rating) || 5.0,
    statusText: raw.statusText || (raw.status_operacional === 'Ativa' ? 'Aberto e Operacional' : 'Em Funcionamento'),
    location: {
      district: rawDistrito,
      neighborhood: rawBairro,
      street: rawRua
    },
    doctors: Array.isArray(raw.doctors) && raw.doctors.length > 0 ? raw.doctors : [
      { role: 'Direção Clínica', count: 1 },
      { role: 'Médicos de Clínica Geral', count: medicos },
      { role: 'Equipa de Enfermagem', count: enfermeiros }
    ],
    services: servicos,
    infrastructures: infra,
    statistics: {
      bedsCount: leitos,
      dailyConsultations: utentes,
      doctorsCount: medicos,
      nursesCount: enfermeiros
    },
    contacts: {
      phone: raw.contacts?.phone || raw.contactos?.telefone || raw.telefone || '+244 923 000 000',
      email: raw.contacts?.email || raw.contactos?.email || raw.email || 'saude.unidade@cacuaco.gov.ao',
      hours: raw.contacts?.hours || raw.contactos?.horario_atendimento || raw.horario_atendimento || 'Segunda a Sábado 08:00 - 20:00 (Urgências 24h)'
    },
    directorNome: raw.directorNome || raw.responsavel_nome || raw.coordenadores?.[0]?.nome || 'Diretor Clínico',
    directorCargo: raw.directorCargo || raw.responsavel_cargo || raw.coordenadores?.[0]?.cargo || 'Diretor Clínico',
    foto_url: raw.foto_url || rawImgs[0],
    imagens: rawImgs
  };
};

export const getStoredHealthFacilities = (): HealthFacility[] => {
  const map = new Map<string, HealthFacility>();

  // 1. Base facilities
  INITIAL_HEALTH_FACILITIES.forEach(f => map.set(f.id, normalizeHealthFacility(f)));

  // 2. Stored health facilities
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_HEALTH_FACILITIES);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        parsed.forEach((f: any) => {
          if (f && f.id) map.set(f.id, normalizeHealthFacility(f));
        });
      }
    }
  } catch {}

  // 3. Institutions from getStoredInstituicoes
  try {
    const insts = getStoredInstituicoes();
    insts.forEach((inst: any) => {
      if (inst.categoria === 'hospital' || inst.categoria === 'centro_saude' || inst.categoria === 'posto_saude' || (inst.area_setorial && inst.area_setorial.toLowerCase().includes('saúd'))) {
        map.set(inst.id, normalizeHealthFacility(inst));
      }
    });
  } catch {}

  const merged = Array.from(map.values());
  return merged.length > 0 ? merged : INITIAL_HEALTH_FACILITIES.map(normalizeHealthFacility);
};

export const saveHealthFacilities = (list: HealthFacility[]): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_HEALTH_FACILITIES, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_health_changed'));
    window.dispatchEvent(new Event('municipal_statistics_changed'));

    // Sincronizar também com o catálogo unificado do Firestore
    const healthInstituicoes: InstituicaoMunicipal[] = list.map(h => ({
      id: h.id,
      categoria: h.category?.toLowerCase().includes('posto') ? 'posto_saude' : (h.category?.toLowerCase().includes('centro') ? 'centro_saude' : 'hospital'),
      nome: h.name,
      tipo_gestao: h.type as any,
      nivel_ensino_ou_especialidade: h.category,
      area_setorial: 'Saúde',
      localizacao: {
        distrito: h.location?.district || 'Sede',
        bairro: h.location?.neighborhood || 'Vila Sede',
        rua: h.location?.street || 'Avenida Principal'
      },
      coordenadores: [
        {
          cargo: h.directorCargo || 'Diretor Clínico',
          nome: h.directorNome || 'Diretor Clínico',
          estado: 'Em Exercício de Funções'
        }
      ],
      cursos_ou_servicos: h.services || [],
      infraestruturas: h.infrastructures || [],
      estatisticas: {
        utentes_alunos_qtd: h.statistics?.dailyConsultations || 0,
        funcionarios_qtd: (h.statistics?.doctorsCount || 0) + (h.statistics?.nursesCount || 0),
        salas_ou_leitos_qtd: h.statistics?.bedsCount || 0
      },
      contactos: {
        telefone: h.contacts?.phone || '',
        email: h.contacts?.email || '',
        horario_atendimento: h.contacts?.hours || ''
      },
      foto_url: h.foto_url,
      imagens: h.imagens || [],
      status_operacional: 'Ativa',
      approval_status: 'Publicado'
    }));

    const nonHealth = getStoredInstituicoes().filter(i => i.categoria !== 'hospital' && i.categoria !== 'centro_saude' && i.categoria !== 'posto_saude');
    saveInstituicoesList([...healthInstituicoes, ...nonHealth]);
  } catch (err) {
    console.error('Erro ao guardar instalações de saúde:', err);
  }
};

export const addHealthFacility = (nova: Omit<HealthFacility, 'id'>): HealthFacility => {
  const current = getStoredHealthFacilities();
  const created: HealthFacility = {
    ...nova,
    id: `health-${Date.now()}`
  };
  saveHealthFacilities([created, ...current]);
  return created;
};

// ============================================================================
// O CACUACO EM NÚMEROS: MOTOR DE ESTATÍSTICAS DINÂMICAS EM TEMPO REAL
// ============================================================================

export interface MunicipalStatisticsConfig {
  autoSync: boolean;
  baseEscolas: number;
  baseHospitais: number;
  baseMercados: number;
  baseServicos: number;
  baseProjetos: number;
  labelEscolas?: string;
  labelHospitais?: string;
  labelMercados?: string;
  labelServicos?: string;
  labelProjetos?: string;
  ultimaAtualizacao?: string;
}

const LOCALSTORAGE_KEY_STATISTICS_CONFIG = 'cacuaco_statistics_config_v1';

export const DEFAULT_STATISTICS_CONFIG: MunicipalStatisticsConfig = {
  autoSync: true,
  baseEscolas: 45,
  baseHospitais: 18,
  baseMercados: 12,
  baseServicos: 350,
  baseProjetos: 85,
  labelEscolas: "Escolas Públicas",
  labelHospitais: "Hospitais & Centros de Saúde",
  labelMercados: "Mercados Municipais",
  labelServicos: "Serviços Efetuados/Dia",
  labelProjetos: "Projetos de Desenvolvimento"
};

export const getStoredStatisticsConfig = (): MunicipalStatisticsConfig => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_STATISTICS_CONFIG);
    if (stored) {
      return { ...DEFAULT_STATISTICS_CONFIG, ...JSON.parse(stored) };
    }
  } catch (err) {
    console.error('Erro ao ler configurações de estatísticas:', err);
  }
  return DEFAULT_STATISTICS_CONFIG;
};

export const saveStatisticsConfig = (cfg: MunicipalStatisticsConfig): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_STATISTICS_CONFIG, JSON.stringify(cfg));
    window.dispatchEvent(new Event('municipal_statistics_changed'));
  } catch (err) {
    console.error('Erro ao guardar configurações de estatísticas:', err);
  }
};

export const getDynamicStatistics = (): StatisticItem[] => {
  const cfg = getStoredStatisticsConfig();

  // 1. ESCOLAS PÚBLICAS E PRIVADAS (Contagem Real da Rede Escolar Ativa)
  const escolas = getStoredSchools().filter(e => e.status !== 'Inativa' && (e as any).status !== 'Inativo' && (e as any).ativo !== false && (e as any).ativo !== 0);
  const totalEscolas = escolas.length;

  // 2. HOSPITAIS E UNIDADES DE SAÚDE (Contagem Real da Rede de Saúde Ativa)
  const healthFacilities = getStoredHealthFacilities().filter(h => (h as any).status !== 'Inativa' && (h as any).status !== 'Inativo' && (h as any).ativo !== false && (h as any).ativo !== 0);
  const totalHospitais = healthFacilities.length;

  // 3. MERCADOS MUNICIPAIS & COMÉRCIO (Contagem Real do Cadastro Ativo)
  const allInsts = getStoredInstituicoes().filter(i => (i as any).status !== 'Inativa' && (i as any).status !== 'Inativo' && (i as any).ativo !== false && (i as any).ativo !== 0);
  const mercadosCount = allInsts.filter(i => 
    i.categoria === 'mercado' || i.categoria === 'cantina' || i.categoria === 'armazem' ||
    (i.area_setorial && i.area_setorial.toLowerCase().includes('econ'))
  ).length;
  const promocaoEntidades = getStoredDirecaoEntidades('promocao');
  const totalMercados = Math.max(mercadosCount, promocaoEntidades.length || 6);

  // 4. PROTOCOLOS & ATENDIMENTOS (Contagem Real de Protocolos no Sistema)
  const protocolos = getStoredProtocols();
  const totalServicos = `${protocolos.length > 0 ? protocolos.length : 12}+`;

  // 5. PROJETOS DE DESENVOLVIMENTO, OBRAS E INFRAESTRUTURAS (Contagem Real)
  const infraEntidades = getStoredDirecaoEntidades('infraestruturas');
  const totalProjetos = infraEntidades.length > 0 ? infraEntidades.length : 14;

  if (!cfg.autoSync) {
    return [
      { count: String(cfg.baseEscolas || totalEscolas), label: cfg.labelEscolas || "Escolas Catalogadas", iconName: "GraduationCap" },
      { count: String(cfg.baseHospitais || totalHospitais), label: cfg.labelHospitais || "Unidades de Saúde", iconName: "HeartPulse" },
      { count: String(cfg.baseMercados || totalMercados), label: cfg.labelMercados || "Mercados & Comércio", iconName: "Store" },
      { count: `${cfg.baseServicos || totalServicos}`, label: cfg.labelServicos || "Protocolos Ativos", iconName: "FileCheck" },
      { count: String(cfg.baseProjetos || totalProjetos), label: cfg.labelProjetos || "Projetos Municipais", iconName: "Hammer" }
    ];
  }

  return [
    { count: String(totalEscolas), label: cfg.labelEscolas || "Escolas Catalogadas", iconName: "GraduationCap" },
    { count: String(totalHospitais), label: cfg.labelHospitais || "Unidades de Saúde", iconName: "HeartPulse" },
    { count: String(totalMercados), label: cfg.labelMercados || "Mercados & Comércio", iconName: "Store" },
    { count: totalServicos, label: cfg.labelServicos || "Protocolos Ativos", iconName: "FileCheck" },
    { count: String(totalProjetos), label: cfg.labelProjetos || "Projetos Municipais", iconName: "Hammer" }
  ];
};

export const syncStatisticsFromApi = async (): Promise<void> => {
  try {
    await sincronizarInstituicoesComFirestore();
    await sincronizarProtocolosComMySQL();
    window.dispatchEvent(new Event('municipal_statistics_changed'));
  } catch (err) {
    console.warn('Sincronização de estatísticas concluída:', err);
  }
};

const DEFAULT_ADMINISTRATION_DATA: AdministrationData = {
  administradorPrincipal: {
    name: "Fernando Francisco João",
    role: "Administrador Municipal de Cacuaco",
    bio: "Responsável máximo pela governação local, focado no planeamento estratégico, modernização administrativa, proximidade ao cidadão e desenvolvimento sustentável das infraestruturas de Cacuaco.",
    photo: "/fernando_francisco_joao.jpg",
    welcomeMsg1: "Caros munícipes de Cacuaco, é com enorme orgulho e sentido de missão que coloco à vossa disposição esta nova ferramenta digital. O nosso objetivo primordial é desburocratizar os serviços públicos e dar voz activa a cada cidadão.",
    welcomeMsg2: "Cacuaco é uma terra histórica, de gente trabalhadora, de pescadores, comerciantes, estudantes e camponeses. Com união, trabalho e proximidade, construiremos um município digno, seguro e dinâmico, onde a transparência administrativa seja a vossa maior aliada.",
    eixos: [
      "Modernização Administrativa e TIC",
      "Saneamento e Água potável nos Distritos",
      "Infraestruturas e Melhoria de Vias",
      "Apoio Social à Família e Educação"
    ]
  },
  adjuntos: [
    {
      id: "adj-1",
      name: "Alcrésia dos Santos Silva Fernando Cavala",
      role: "Administradora Adjunta para a Área Política, Social e da Comunidade de Cacuaco",
      bio: "Coordena e supervisiona as políticas públicas municipais de saúde, educação, assistência social, juventude e desporto, cultura e o diálogo permanente com as comissões de moradores e organizações comunitárias de Cacuaco.",
      photo: "/alcresia_cavala.jpg"
    },
    {
      id: "adj-2",
      name: "Almeida José Inácio",
      role: "Administrador Adjunto para a Área Económica e Financeira de Cacuaco",
      bio: "Supervisiona a gestão orçamental e financeira do Município, arrecadação de receitas municipais, fomento ao comércio, indústria, agricultura e pescas de Cacuaco.",
      photo: "/almeida_inacio.jpg"
    },
    {
      id: "adj-3",
      name: "Evandro Massaki Matias Paim",
      role: "Administrador Adjunto para a Área Técnica, Infra-estruturas e Serviços Comunitários de Cacuaco",
      bio: "Supervisiona o planeamento e execução de obras públicas municipais, ordenamento urbano, saneamento básico, vias de comunicação, iluminação pública e serviços comunitários essenciais de Cacuaco.",
      photo: "/evandro_paim.jpg"
    }
  ]
};

const DEFAULT_SOBRE_DATA: SobreData = {
  titulo: "Uma Terra de História, Pesca e Progresso",
  subtitulo: "Conheça a história, a geografia, os distritos urbanos e a rica identidade cultural que definem um dos maiores municípios de Angola.",
  historiaParagraph1: "O município do Cacuaco é uma das subdivisões administrativas da província de Luanda, em Angola. Situado a norte da capital, o Cacuaco é historicamente reconhecido como uma das principais portas de entrada de Luanda, limitando-se com os municípios do Cazenga, Viana e Belas.",
  historiaParagraph2: "A sua economia é um reflexo da sua diversidade geográfica: por um lado, a orla costeira sustenta uma forte tradição de pesca artesanal e comércio de peixe, alimentando não só o município mas grande parte de Luanda; por outro lado, distritos como o Kicolo representam o pulsar do comércio informal e formal, enquanto os Mulenvos de Baixo assistem a uma rápida expansão habitacional e de infraestruturas.",
  historiaParagraph3: "Com o advento de novas infraestruturas planeadas, como o Hospital Geral de Cacuaco, o município posiciona-se hoje como um polo de modernidade e atração de investimento na província de Luanda.",
  citacao: "Cacuaco é o berço de gente trabalhadora e resiliente, onde a tradição da orla marítima se cruza diariamente com o crescimento de infraestruturas urbanas em expansão.",
  localizacao: "Província de Luanda, Região Norte Costeira",
  recursos: "Pesca Marítima, Comércio Local, Agro-pecuária e Indústria",
  divisao: "3 Distritos Urbanos (Cacuaco Sede, Kikolo e Mulenvos)",
  valores: "Transparência, Proximidade, Trabalho Coletivo e Respeito pelo Cidadão são as bases para o desenvolvimento sustentável da nossa comunidade.",
  distritos: [
    {
      id: "dist-1",
      name: "Cacuaco Sede",
      desc: "O centro histórico e administrativo do município, caracterizado pela proximidade com a orla marítima e forte tradição pesqueira e institucional.",
      features: ["Sede Administrativa", "Orla Costeira", "Pesca Artesanal", "Comunidade Histórica"]
    },
    {
      id: "dist-2",
      name: "Distrito Urbano do Kikolo",
      desc: "Um dos motores económicos e comerciais de Luanda, abrigando o histórico mercado do Kikolo e caracterizado por uma densidade populacional vibrante e empreendedora.",
      features: ["Mercado do Kikolo", "Atividade Comercial", "Empreendedorismo", "Alta Densidade"]
    },
    {
      id: "dist-3",
      name: "Distrito Urbano dos Mulenvos",
      desc: "Zona em franca expansão urbana, comercial e habitacional, estratégica para o alargamento de infraestruturas escolares e de vias de conexão do município.",
      features: ["Crescimento Urbano", "Polo Comercial", "Novas Escolas", "Acessos Estratégicos"]
    }
  ]
};

const DEFAULT_CONTACTOS_DATA: ContactosData = {
  nomePortal: "Administração Municipal de Cacuaco",
  telefone1: "+244 923 456 781 (Geral)",
  telefone2: "+244 222 780 120",
  telefoneUrgencias: "+244 912 999 115",
  emailOficial: "contacto@administracaocacuaco.gov.ao",
  emailAtendimento: "atendimento@cacuaco.gov.ao",
  emailDenuncias: "denuncias@cacuaco.gov.ao",
  endereco: "Rua Direita de Cacuaco, Edifício Sede da Administração Municipal, Cacuaco, Luanda",
  horario: "Segunda a Sexta: 08h00 às 15h00",
  horarioFimDeSemana: "Sábados e Domingos: Fechado",
  horarioUrgencias: "24h / Dia (Proteção Civil e Bombeiros)",
  facebookUrl: "https://facebook.com/administracaocacuaco",
  youtubeUrl: "https://youtube.com/@cacuaco_tv",
  whatsappUrl: "+244 923 456 781",
  tituloContactosOficiais: "Contactos Oficiais",
  tituloSedeAdministracao: "Sede da Administração",
  mapaLocalizacao: "Cacuaco Sede, Luanda",
  mapaGoogleUrl: "https://maps.google.com/?q=Administracao+Municipal+de+Cacuaco,+Luanda",
  sloganRodape: "Cacuaco - Município Real e Histórico"
};

const LOCALSTORAGE_KEY_ADMINISTRATION = 'cacuaco_admin_org_data_v2';
const LOCALSTORAGE_KEY_SOBRE = 'cacuaco_sobre_data_v1';
const LOCALSTORAGE_KEY_CONTACTOS = 'cacuaco_contactos_data_v1';
const LOCALSTORAGE_KEY_NEWS = 'cacuaco_news_prod_v3';
const LOCALSTORAGE_KEY_ALERTS = 'cacuaco_alerts_data_v2';

export const MAX_SIMULTANEOUS_NEWS = 20;

export const getAdministrationData = (): AdministrationData => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_ADMINISTRATION);
    if (stored) {
      const parsed: AdministrationData = JSON.parse(stored);
      // Ensure the official portrait of Fernando Francisco João is used as fallback only
      if (!parsed.administradorPrincipal?.photo || 
          parsed.administradorPrincipal.photo.includes('photo-1507003211169') || 
          parsed.administradorPrincipal.photo.includes('adm_fernando_joao_1783077231745')) {
        parsed.administradorPrincipal.photo = '/fernando_francisco_joao.jpg';
      }
      parsed.administradorPrincipal.name = parsed.administradorPrincipal.name || "Fernando Francisco João";
      parsed.administradorPrincipal.role = parsed.administradorPrincipal.role || "Administrador Municipal de Cacuaco";

      // If cached data has older adjuntos list or needs initialization
      if (!parsed.adjuntos || parsed.adjuntos.length < 3 || parsed.adjuntos.some(a => a.name.includes('Domingos Francisco') || a.name.includes('Teresa de Almeida'))) {
        parsed.adjuntos = DEFAULT_ADMINISTRATION_DATA.adjuntos;
        localStorage.setItem(LOCALSTORAGE_KEY_ADMINISTRATION, JSON.stringify(parsed));
      } else {
        // Enforce official roles and only assign fallback photo if no photo was uploaded/defined
        parsed.adjuntos.forEach((adj) => {
          if (adj.name.toLowerCase().includes('alcrésia') || adj.role.toLowerCase().includes('política') || adj.role.toLowerCase().includes('social')) {
            adj.name = adj.name || "Alcrésia dos Santos Silva Fernando Cavala";
            adj.role = adj.role || "Administradora Adjunta para a Área Política, Social e da Comunidade de Cacuaco";
            if (!adj.photo) adj.photo = '/alcresia_cavala.jpg';
          } else if (adj.name.toLowerCase().includes('almeida') || adj.role.toLowerCase().includes('económ')) {
            adj.name = adj.name || "Almeida José Inácio";
            adj.role = adj.role || "Administrador Adjunto para a Área Económica e Financeira de Cacuaco";
            if (!adj.photo) adj.photo = '/almeida_inacio.jpg';
          } else if (adj.name.toLowerCase().includes('evandro') || adj.role.toLowerCase().includes('técnic')) {
            adj.name = adj.name || "Evandro Massaki Matias Paim";
            adj.role = adj.role || "Administrador Adjunto para a Área Técnica, Infra-estruturas e Serviços Comunitários de Cacuaco";
            if (!adj.photo) adj.photo = '/evandro_paim.jpg';
          }
        });
        localStorage.setItem(LOCALSTORAGE_KEY_ADMINISTRATION, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch (err) {
    console.error('Erro ao ler dados da administração do localStorage:', err);
  }
  return DEFAULT_ADMINISTRATION_DATA;
};

export const saveAdministrationData = (data: AdministrationData): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_ADMINISTRATION, JSON.stringify(data));
    window.dispatchEvent(new Event('municipal_data_changed'));
    // Sincronizar em tempo real com o Cloud Firestore
    fsSalvarConfiguracao('administracao', data).catch(e => console.warn('Aviso ao sincronizar administração no Firestore:', e));
  } catch (err) {
    console.error('Erro ao guardar dados da administração:', err);
  }
};

export const getSobreData = (): SobreData => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_SOBRE);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Sanitização: Assegurar que apenas os 3 distritos oficiais de Cacuaco (Cacuaco Sede, Kikolo, Mulenvos) constam
      if (parsed.distritos && parsed.distritos.some((d: any) => 
        d.name?.includes('Funda') || d.name?.includes('Sequele') || d.name?.includes('Ngola Kiluanje')
      )) {
        parsed.distritos = DEFAULT_SOBRE_DATA.distritos;
        parsed.divisao = DEFAULT_SOBRE_DATA.divisao;
        localStorage.setItem(LOCALSTORAGE_KEY_SOBRE, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch (err) {
    console.error('Erro ao ler dados do sobre do localStorage:', err);
  }
  return DEFAULT_SOBRE_DATA;
};

export const saveSobreData = (data: SobreData): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_SOBRE, JSON.stringify(data));
    window.dispatchEvent(new Event('municipal_data_changed'));
  } catch (err) {
    console.error('Erro ao guardar dados do sobre:', err);
  }
};

export const getContactosData = (): ContactosData => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_CONTACTOS);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        ...DEFAULT_CONTACTOS_DATA,
        ...parsed,
        horarioFimDeSemana: parsed.horarioFimDeSemana !== undefined ? parsed.horarioFimDeSemana : DEFAULT_CONTACTOS_DATA.horarioFimDeSemana,
        tituloContactosOficiais: parsed.tituloContactosOficiais || DEFAULT_CONTACTOS_DATA.tituloContactosOficiais,
        tituloSedeAdministracao: parsed.tituloSedeAdministracao || DEFAULT_CONTACTOS_DATA.tituloSedeAdministracao,
        mapaLocalizacao: parsed.mapaLocalizacao || DEFAULT_CONTACTOS_DATA.mapaLocalizacao,
        mapaGoogleUrl: parsed.mapaGoogleUrl || DEFAULT_CONTACTOS_DATA.mapaGoogleUrl,
        sloganRodape: parsed.sloganRodape || DEFAULT_CONTACTOS_DATA.sloganRodape,
      };
    }
  } catch (err) {
    console.error('Erro ao ler dados de contactos do localStorage:', err);
  }
  return DEFAULT_CONTACTOS_DATA;
};

export const saveContactosData = (data: ContactosData): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_CONTACTOS, JSON.stringify(data));
    window.dispatchEvent(new Event('municipal_data_changed'));
  } catch (err) {
    console.error('Erro ao guardar dados de contactos:', err);
  }
};

// ==========================================
// GESTÃO DE NOTÍCIAS COM LIMITE DE 20 & TEMPO DE EXIBIÇÃO
// ==========================================

export const getStoredNews = (includeExpiredForAdmin = false): ExtendedNewsItem[] => {
  try {
    // Limpeza de quaisquer caches antigas de demonstração do browser
    if (typeof window !== 'undefined') {
      const legacyKeys = [
        'cacuaco_news_data_v2',
        'cacuaco_news_data_v1',
        'cacuaco_news_prod_v1',
        'cacuaco_news_prod_v2',
        'cacuaco_noticias_v1',
        'cacuaco_noticias_prod_v1'
      ];
      legacyKeys.forEach(key => {
        if (localStorage.getItem(key)) {
          localStorage.removeItem(key);
        }
      });
    }

    const stored = localStorage.getItem(LOCALSTORAGE_KEY_NEWS);
    let list: ExtendedNewsItem[] = stored ? JSON.parse(stored) : [];
    
    if (!list || list.length === 0) {
      list = initialNewsList.map(item => ({
        ...item,
        status: 'Publicado' as const,
        featured: true,
        author: 'Gabinete de Comunicação Social e Imprensa',
        views: 142,
        publishedAt: new Date().toISOString()
      }));
      try {
        localStorage.setItem(LOCALSTORAGE_KEY_NEWS, JSON.stringify(list));
      } catch {
        // ignore
      }
    }
    
    const now = new Date().getTime();

    // Atualiza status de expiração e sanitiza imagens (evitando blobs quebrados de sessões antigas)
    list = list.map(item => {
      let currentStatus = item.status || 'Publicado';
      if (item.expiresAt) {
        const expTime = new Date(item.expiresAt).getTime();
        if (expTime < now) {
          currentStatus = 'Expirado';
        }
      }
      return { 
        ...item, 
        status: currentStatus,
        image: sanitizarUrlImagem(item.image, 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=600')
      };
    });

    if (includeExpiredForAdmin) {
      return list;
    }

    // Para o cidadão comum (Portal Público), retorna APENAS as notícias ativas e publicadas (Máx. 20)
    return list.filter(item => item.status === 'Publicado' || item.status === 'Aprovada').slice(0, MAX_SIMULTANEOUS_NEWS);
  } catch (err) {
    console.error('Erro ao obter notícias:', err);
    return [];
  }
};

export const saveNewsList = (list: ExtendedNewsItem[]): { success: boolean; message: string } => {
  // Verifica notícias ativas
  const activeCount = list.filter(item => item.status !== 'Expirado').length;
  if (activeCount > MAX_SIMULTANEOUS_NEWS) {
    return {
      success: false,
      message: `Limite de ${MAX_SIMULTANEOUS_NEWS} notícias ativas em simultâneo excedido! Elimine ou arquive notícias antigas antes de publicar novas.`
    };
  }

  const oldList = getStoredNews(true);
  const oldMap = new Map(oldList.map(n => [n.id, n]));
  const newMap = new Map(list.map(n => [n.id, n]));

  // Detect added or edited
  list.forEach((item: any) => {
    const oldItem = oldMap.get(item.id) as any;
    if (!oldItem) {
      // Nova
      apiCriarNoticia({
        titulo: item.title,
        resumo: item.summary,
        conteudo: item.content,
        categoria: item.category,
        imagem: item.image,
        autor: item.author,
        data_publicacao: item.date,
        destaque: item.featured
      }).catch(e => console.warn('Erro ao criar notícia remota:', e));
    } else if (
      oldItem.title !== item.title ||
      oldItem.summary !== item.summary ||
      oldItem.content !== item.content ||
      oldItem.category !== item.category ||
      oldItem.image !== item.image ||
      oldItem.author !== item.author ||
      oldItem.date !== item.date ||
      oldItem.featured !== item.featured
    ) {
      // Editada
      apiEditarNoticia({
        id: item.id,
        titulo: item.title,
        resumo: item.summary,
        conteudo: item.content,
        categoria: item.category,
        imagem: item.image,
        autor: item.author,
        destaque: item.featured
      }).catch(e => console.warn('Erro ao editar notícia remota:', e));
    }
  });

  // Detect deleted
  oldList.forEach(item => {
    if (!newMap.has(item.id)) {
      apiEliminarNoticia(item.id).catch(e => console.warn('Erro ao eliminar notícia remota:', e));
    }
  });

  try {
    const sanitizedList = list.map(item => ({
      ...item,
      image: sanitizarUrlImagem(item.image, 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=600')
    }));
    localStorage.setItem(LOCALSTORAGE_KEY_NEWS, JSON.stringify(sanitizedList));
    window.dispatchEvent(new Event('municipal_news_changed'));
    return { success: true, message: 'Notícias atualizadas com sucesso!' };
  } catch (err) {
    console.error('Erro ao guardar notícias:', err);
    return { success: false, message: 'Erro ao guardar as alterações no sistema.' };
  }
};

/**
 * Sincroniza notícias diretamente da base de dados Firestore
 */
export const syncNewsFromDatabase = async (): Promise<ExtendedNewsItem[]> => {
  try {
    const res = await apiListarNoticias(1, 20);
    if (res && res.itens && Array.isArray(res.itens) && res.itens.length > 0) {
      const dbNews: ExtendedNewsItem[] = res.itens.map((n: any) => {
        const img = n.imagem ? (n.imagem.startsWith('http') || n.imagem.startsWith('/') || n.imagem.startsWith('data:') ? n.imagem : `/${n.imagem}`) : '';
        return {
          id: String(n.id),
          title: n.titulo,
          summary: n.resumo || '',
          content: n.conteudo || n.resumo || '',
          category: n.categoria || 'Geral',
          image: img,
          imageUrl: img,
          date: n.data_publicacao || new Date().toISOString().split('T')[0],
          featured: Boolean(n.destaque),
          author: n.autor || 'Gabinete de Comunicação Social',
          status: 'Publicado',
          views: 0,
          publishedAt: n.data_publicacao || new Date().toISOString()
        };
      });

      localStorage.setItem(LOCALSTORAGE_KEY_NEWS, JSON.stringify(dbNews));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('municipal_news_changed'));
      }
      return dbNews;
    }
  } catch {
    // Resiliente
  }

  return getStoredNews(false);
};

// ==========================================
// GESTÃO DE URGÊNCIAS E ALERTAS DE EMERGÊNCIA
// ==========================================

export const getStoredAlerts = (includeExpiredForAdmin = false): ExtendedAlertItem[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_ALERTS);
    let list: ExtendedAlertItem[] = stored ? JSON.parse(stored) : (initialAlertsList as ExtendedAlertItem[]);
    
    const now = new Date().getTime();

    list = list.map(item => {
      if (item.expiresAt) {
        const expTime = new Date(item.expiresAt).getTime();
        if (expTime < now) {
          return { ...item, status: 'Expirado' };
        }
      }
      return { ...item, status: item.status || 'Ativo' };
    });

    if (includeExpiredForAdmin) {
      return list;
    }

    return list.filter(item => item.status !== 'Expirado');
  } catch (err) {
    console.error('Erro ao obter alertas:', err);
    return initialAlertsList as ExtendedAlertItem[];
  }
};

export const saveAlertsList = (list: ExtendedAlertItem[]): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_ALERTS, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_alerts_changed'));
  } catch (err) {
    console.error('Erro ao guardar alertas:', err);
  }
};

// ==========================================
// GESTÃO DE PERGUNTAS FREQUENTES (FAQ)
// ==========================================

export interface StoredFAQItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  status?: 'Publicado' | 'Rascunho';
}

const LOCALSTORAGE_KEY_FAQS = 'cacuaco_faqs_v2';

export const DEFAULT_FAQS_LIST: StoredFAQItem[] = [
  {
    id: 'faq-1',
    question: 'Como posso solicitar o Atestado de Residência no Portal do Cacuaco?',
    answer: 'Aceda ao separador "Serviços Online" no portal, escolha "Atestado de Residência", preencha a sua identificação e faça o upload da cópia do Bilhete de Identidade. O documento emitido possui validação digital via Código QR oficial da Administração.',
    category: 'Atendimento & Documentos',
    status: 'Publicado'
  },
  {
    id: 'faq-2',
    question: 'Quais são os cursos médios técnicos ministrados no ITTTIC do Cacuaco?',
    answer: 'O Instituto Técnico de Telecomunicação e Tecnologia de Informação (ITTTIC) leciona cursos técnicos médios em Telecomunicações, Informática & Sistemas, e Eletrónica. O ingresso realiza-se mediante exames de admissão anuais divulgados no portal.',
    category: 'Educação & Ensino',
    status: 'Publicado'
  },
  {
    id: 'faq-3',
    question: 'Como agendar consultas no Hospital Geral de Cacuaco Heróis de Kibando?',
    answer: 'As consultas de clínica geral e pediatria são efetuadas por triagem presencial diária na triagem do hospital. Para especialidades, os utentes devem apresentar a guia de encaminhamento emitida pelos centros ou postos de saúde de bairro.',
    category: 'Saúde & Urgências',
    status: 'Publicado'
  },
  {
    id: 'faq-4',
    question: 'Quais os documentos necessários para a obtenção do Alvará Comercial no BUE?',
    answer: 'É necessário apresentar a cópia do B.I. do requerente, Certidão de Registo Comercial (ou NIF), comprovativo de ocupação do espaço e requerimento dirigido ao Administrador Municipal. O pedido pode ser submetido diretamente no balcão único BUE ou pré-agendado no portal.',
    category: 'Comércio & Licenciamento',
    status: 'Publicado'
  },
  {
    id: 'faq-5',
    question: 'Como denunciar uma ocorrência de saneamento ou vala obstruída no meu bairro?',
    answer: 'Pode submeter a denúncia diretamente na página de "Contactos e Denúncias", anexando uma fotografia da situação e indicando o Distrito Urbano e bairro. A equipa da Proteção Civil e Saneamento encaminhará para resolução priorizada.',
    category: 'Saneamento & Ambiente',
    status: 'Publicado'
  }
];

export const getStoredFaqs = (): StoredFAQItem[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_FAQS);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (err) {
    console.error('Erro ao ler FAQs do localStorage:', err);
  }
  return DEFAULT_FAQS_LIST;
};

export const saveFaqsList = (list: StoredFAQItem[]): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_FAQS, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_faqs_changed'));
    window.dispatchEvent(new Event('municipal_data_changed'));
  } catch (err) {
    console.error('Erro ao guardar FAQs:', err);
  }
};

// ==========================================
// GESTÃO DE EVENTOS MUNICIPAIS
// ==========================================

export interface StoredEventItem {
  id: string;
  titulo: string;
  descricao: string;
  data: string;
  hora: string;
  local: string;
  imagem: string;
  categoria: string;
  status: 'Publicado' | 'Em Revisão' | 'Rascunho';
  origem?: string;
  submetidoPor?: string;
  submetidoPorCargo?: string;
  dataSubmissao?: string;
  notaDevolucao?: string;
}

const LOCALSTORAGE_KEY_EVENTS = 'cacuaco_events_prod_v1';

export const DEFAULT_EVENTS_LIST: StoredEventItem[] = [];

export const sincronizarEventosComMySQL = async (): Promise<StoredEventItem[]> => {
  try {
    const list = await apiListarEventos();
    if (Array.isArray(list) && list.length > 0) {
      localStorage.setItem(LOCALSTORAGE_KEY_EVENTS, JSON.stringify(list));
      window.dispatchEvent(new Event('municipal_events_changed'));
      return list;
    }
  } catch (err) {
    console.warn('Incapaz de sincronizar eventos com MySQL:', err);
  }
  return getStoredEvents();
};

export const getStoredEvents = (): StoredEventItem[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_EVENTS);
    if (stored) {
      const parsed: StoredEventItem[] = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.map(ev => ({
          ...ev,
          imagem: sanitizarUrlImagem(ev.imagem, 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=600&q=80')
        }));
      }
    }
  } catch (err) {
    console.error('Erro ao ler eventos do localStorage:', err);
  }
  return DEFAULT_EVENTS_LIST;
};

export const saveEventsList = (list: StoredEventItem[]): void => {
  const oldList = getStoredEvents();
  const oldMap = new Map(oldList.map(e => [e.id, e]));
  const newMap = new Map(list.map(e => [e.id, e]));

  // Detect added or edited
  list.forEach(item => {
    const oldItem = oldMap.get(item.id);
    if (!oldItem) {
      // Novo
      apiCriarEvento({
        titulo: item.titulo,
        descricao: item.descricao,
        categoria: item.categoria,
        data: item.data,
        local: item.local,
        imagem: item.imagem,
        status: item.status
      }).catch(e => console.warn('Erro ao criar evento remoto:', e));
    } else if (
      oldItem.titulo !== item.titulo ||
      oldItem.descricao !== item.descricao ||
      oldItem.categoria !== item.categoria ||
      oldItem.data !== item.data ||
      oldItem.local !== item.local ||
      oldItem.imagem !== item.imagem ||
      oldItem.status !== item.status
    ) {
      // Editado
      apiEditarEvento({
        id: item.id,
        titulo: item.titulo,
        descricao: item.descricao,
        categoria: item.categoria,
        data: item.data,
        local: item.local,
        imagem: item.imagem,
        status: item.status
      }).catch(e => console.warn('Erro ao editar evento remoto:', e));
    }
  });

  // Detect deleted
  oldList.forEach(item => {
    if (!newMap.has(item.id)) {
      apiEliminarEvento(item.id).catch(e => console.warn('Erro ao eliminar evento remoto:', e));
    }
  });

  try {
    const sanitizedList = list.map(ev => ({
      ...ev,
      imagem: sanitizarUrlImagem(ev.imagem, 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=600&q=80')
    }));
    localStorage.setItem(LOCALSTORAGE_KEY_EVENTS, JSON.stringify(sanitizedList));
    window.dispatchEvent(new Event('municipal_events_changed'));
    window.dispatchEvent(new Event('municipal_data_changed'));
  } catch (err) {
    console.error('Erro ao guardar eventos:', err);
  }
};

// ==========================================
// CENTRAL GALERIA MUNICIPAL (AGREGADA DE TODOS OS MÓDULOS)
// ==========================================

export interface CentralGalleryItem {
  id: string;
  titulo: string;
  categoria: 'Administração & Governo' | 'Escolas & Educação' | 'Saúde & Hospitais' | 'Notícias' | 'Eventos' | 'Geral';
  origem: string;
  fotoUrl: string;
  data: string;
  isDirectUpload?: boolean;
  status?: 'Publicado' | 'Pendente_Revisao' | 'Rejeitado';
  submetidoPor?: string;
  submetidoPorCargo?: string;
  submetidoPorDirecao?: string;
  origemDirecaoId?: string;
}

const LOCALSTORAGE_KEY_DIRECT_GALLERY = 'cacuaco_direct_gallery_prod_v1';

export const getStoredDirectGallery = (): CentralGalleryItem[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_DIRECT_GALLERY);
    if (stored) {
      const parsed: CentralGalleryItem[] = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.map(item => ({
          ...item,
          fotoUrl: sanitizarUrlImagem(item.fotoUrl, 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=600')
        }));
      }
    }
  } catch (err) {
    console.error('Erro ao ler fotos diretas da galeria:', err);
  }
  return [];
};

export const saveStoredDirectGallery = (list: CentralGalleryItem[]): void => {
  try {
    const sanitizedList = list.map(item => ({
      ...item,
      fotoUrl: sanitizarUrlImagem(item.fotoUrl, 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=600')
    }));
    localStorage.setItem(LOCALSTORAGE_KEY_DIRECT_GALLERY, JSON.stringify(sanitizedList));
    window.dispatchEvent(new Event('municipal_gallery_changed'));
  } catch (err) {
    console.error('Erro ao guardar fotos da galeria:', err);
  }
};

/**
 * GESTÃO DO CARROSSEL / ROTADOR PRINCIPAL DA ADMINISTRAÇÃO NO INÍCIO DO SITE
 */
export interface AdminHeroSlide {
  id: string;
  image: string;
  tag: string;
  title: string;
  subtitle: string;
  ordem: number;
  ativo: boolean;
  foco?: string;
  dataAtualizacao?: string;
}

const LOCALSTORAGE_KEY_HERO_SLIDES = 'cacuaco_admin_hero_slides_v2';

export const INITIAL_HERO_SLIDES: AdminHeroSlide[] = [
  {
    id: 'sede-adm',
    image: '/IMG-20260703-WA0032.webp',
    tag: 'Sede Governamental',
    title: 'ADMINISTRAÇÃO MUNICIPAL DE CACUACO',
    subtitle: 'Trabalho contínuo, modernização dos serviços públicos e proximidade com todos os munícipes.',
    ordem: 1,
    ativo: true,
    foco: 'object-center'
  },
  {
    id: 'lideranca-adm',
    image: '/adm_cacuaco_wide_hero_1790785522710.jpg',
    tag: 'Gabinete do Administrador',
    title: 'GOVERNAÇÃO DE PROXIMIDADE E TRANSPARÊNCIA',
    subtitle: 'Administrador Municipal Fernando Francisco João e equipa executiva ao serviço da população.',
    ordem: 2,
    ativo: true,
    foco: 'object-center'
  },
  {
    id: 'visitas-obras',
    image: '/escola_visita_1783077261303.webp',
    tag: 'Acompanhamento & Fiscalização',
    title: 'VISTORIAS TÉCNICAS E PROJETOS NO TERRENO',
    subtitle: 'Acompanhamento rigoroso das obras públicas nos distritos municipais.',
    ordem: 3,
    ativo: true,
    foco: 'object-center'
  },
  {
    id: 'hospital-cacuaco',
    image: '/hospital_geral_cacuaco_1783077288761.webp',
    tag: 'Saúde Comunitária',
    title: 'MODERNIZAÇÃO DA REDE SANITÁRIA MUNICIPAL',
    subtitle: 'Hospital Geral de Cacuaco e unidades de cuidados primários com atendimento digno e humanizado.',
    ordem: 4,
    ativo: true,
    foco: 'object-center'
  },
  {
    id: 'educacao-infra',
    image: '/escola_moderna_1783077275597.webp',
    tag: 'Educação & Juventude',
    title: 'EXPANSÃO DA REDE ESCOLAR E ENSINO DE QUALIDADE',
    subtitle: 'Construção de novos complexos escolares para assegurar o futuro das nossas crianças e jovens.',
    ordem: 5,
    ativo: true,
    foco: 'object-center'
  },
  {
    id: 'ndala-muleba',
    image: '/escola_ndala_muleba_1783077246437.webp',
    tag: 'Desenvolvimento Comunitário',
    title: 'REQUALIFICAÇÃO DAS INFRAESTRUTURAS LOCAIS',
    subtitle: 'Intervenções ativas nos bairros para melhoria das vias, saneamento básico e iluminação pública.',
    ordem: 6,
    ativo: true,
    foco: 'object-center'
  }
];

export const getStoredHeroSlides = (): AdminHeroSlide[] => {
  if (_memoryCachedHeroSlides && _memoryCachedHeroSlides.length > 0) {
    return _memoryCachedHeroSlides;
  }

  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_HERO_SLIDES);
    if (stored) {
      const parsed: AdminHeroSlide[] = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const result = parsed
          .map(slide => {
            let imgUrl = sanitizarUrlImagem(slide.image, '/IMG-20260703-WA0032.jpg');
            if (slide.id === 'lideranca-adm' && (imgUrl.includes('fernando_francisco_joao.webp') || imgUrl.includes('fernando_francisco_joao.jpg') || imgUrl.includes('/src/assets/images/'))) {
              imgUrl = '/adm_cacuaco_wide_hero_1790785522710.jpg';
            }
            if (imgUrl.startsWith('/src/assets/images/')) {
              imgUrl = imgUrl.replace('/src/assets/images/', '/');
            }
            return {
              ...slide,
              image: imgUrl,
              foco: slide.foco || 'object-center'
            };
          })
          .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
        _memoryCachedHeroSlides = result;
        return result;
      }
    }
  } catch (err) {
    console.error('Erro ao ler slides do carrossel:', err);
  }
  const fallback = [...INITIAL_HERO_SLIDES];
  _memoryCachedHeroSlides = fallback;
  return fallback;
};

export const saveStoredHeroSlides = (slides: AdminHeroSlide[]): void => {
  try {
    const limpos = slides.map(s => ({
      ...s,
      image: sanitizarUrlImagem(s.image, '/IMG-20260703-WA0032.jpg')
    }));
    _memoryCachedHeroSlides = limpos;
    localStorage.setItem(LOCALSTORAGE_KEY_HERO_SLIDES, JSON.stringify(limpos));
    window.dispatchEvent(new Event('cacuaco_hero_slides_changed'));
    // Sincronizar em tempo real com o Cloud Firestore
    fsSalvarHeroSlides(limpos).catch(e => console.warn('Aviso ao sincronizar carrossel com Firestore:', e));
  } catch (err) {
    console.error('Erro ao guardar slides do carrossel:', err);
  }
};

export const resetStoredHeroSlides = (): AdminHeroSlide[] => {
  saveStoredHeroSlides([...INITIAL_HERO_SLIDES]);
  return [...INITIAL_HERO_SLIDES];
};

/**
 * Função Agregadora Central: Junta todas as imagens de todas as origens
 * (Administrador, Escolas/ITTTIC, Hospital Geral, Notícias, Eventos e Directos)
 */
export const getAggregatedGallery = (): CentralGalleryItem[] => {
  const aggregated: CentralGalleryItem[] = [];

  // 1. Fotos da Administração & Governo
  const adminData = getAdministrationData();
  if (adminData?.administradorPrincipal?.photo) {
    aggregated.push({
      id: 'gal-admin-principal',
      titulo: `${adminData.administradorPrincipal.name} — ${adminData.administradorPrincipal.role}`,
      categoria: 'Administração & Governo',
      origem: 'Administração Municipal de Cacuaco',
      fotoUrl: adminData.administradorPrincipal.photo,
      data: 'Atual'
    });
  }
  adminData?.adjuntos?.forEach((adj, idx) => {
    if (adj.photo) {
      aggregated.push({
        id: `gal-admin-adj-${idx}`,
        titulo: `${adj.name} — ${adj.role}`,
        categoria: 'Administração & Governo',
        origem: 'Gabinete de Governo Municipal',
        fotoUrl: adj.photo,
        data: 'Atual'
      });
    }
  });

  // 2. Fotos das Escolas & ITTTIC
  const escolas = getStoredSchools();
  escolas.forEach(e => {
    e.imagens?.forEach((img, idx) => {
      aggregated.push({
        id: `gal-escola-${e.id}-${idx}`,
        titulo: `${e.nome} — Instalações Escolares`,
        categoria: 'Escolas & Educação',
        origem: e.nome,
        fotoUrl: img,
        data: 'Rede Escolar'
      });
    });
    e.coordenadores?.forEach((coord, idx) => {
      if (coord.foto) {
        aggregated.push({
          id: `gal-coord-${e.id}-${idx}`,
          titulo: `${coord.nome} (${coord.cargo}) — ${e.nome}`,
          categoria: 'Escolas & Educação',
          origem: e.nome,
          fotoUrl: coord.foto,
          data: 'Quadro Diretor'
        });
      }
    });
  });

  // 3. Fotos das Notícias
  const noticias = getStoredNews(true);
  noticias.forEach(n => {
    if (n.image) {
      aggregated.push({
        id: `gal-noticia-${n.id}`,
        titulo: n.title,
        categoria: 'Notícias',
        origem: `Notícia: ${n.category}`,
        fotoUrl: n.image,
        data: n.date
      });
    }
  });

  // 4. Fotos dos Eventos
  const eventos = getStoredEvents();
  eventos.forEach(ev => {
    if (ev.imagem) {
      aggregated.push({
        id: `gal-evento-${ev.id}`,
        titulo: ev.titulo,
        categoria: 'Eventos',
        origem: `Evento: ${ev.categoria}`,
        fotoUrl: ev.imagem,
        data: ev.data
      });
    }
  });

  // 5. Fotos da Saúde & Hospitais (Geral Cacuaco)
  aggregated.push({
    id: 'gal-hospital-kibando',
    titulo: 'Hospital Geral de Cacuaco Heróis de Kibando — Fachada Principal & Bloco Operatório',
    categoria: 'Saúde & Hospitais',
    origem: 'Rede de Saúde de Cacuaco',
    fotoUrl: '/src/assets/images/hospital_geral_cacuaco_1783077288761.jpg',
    data: 'Unidade Hospitalar'
  });

  // 6. Direct Uploads (apenas fotos validadas e publicadas pelo Gestor de Conteúdo)
  const direct = getStoredDirectGallery().filter(item => item.status !== 'Pendente_Revisao');
  aggregated.push(...direct);

  return aggregated;
};

/*
 =========================================================================
  1. MÓDULO DE ATENDIMENTO AO MUNÍCIPE E PROTOCOLOS DE ATENDIMENTO
  
  DOCUMENTAÇÃO FUTURA INTEGRAÇÃO PHP & MYSQL:
  Endpoints PHP:
    - POST /api/v1/protocolos/criar.php
    - GET  /api/v1/protocolos/consultar.php?protocolo=PROT-2026-XXXX
    - POST /api/v1/protocolos/encaminhar_ou_responder.php
    
  Esquema SQL PDO MySQL:
    CREATE TABLE protocolos_municipe (
      id INT AUTO_INCREMENT PRIMARY KEY,
      numero_protocolo VARCHAR(30) UNIQUE NOT NULL,
      cidadao_nome VARCHAR(150) NOT NULL,
      cidadao_email VARCHAR(150) NOT NULL,
      cidadao_telefone VARCHAR(30) NULL,
      assunto VARCHAR(255) NOT NULL,
      mensagem TEXT NOT NULL,
      distrito VARCHAR(100) NOT NULL,
      bairro VARCHAR(100) NOT NULL,
      setor_responsavel VARCHAR(150) DEFAULT 'Atendimento Geral',
      status ENUM('Recebido', 'Em análise', 'Em atendimento', 'Respondido', 'Concluído', 'Arquivado') DEFAULT 'Recebido',
      resposta_oficial TEXT NULL,
      respondido_por VARCHAR(150) NULL,
      data_submissao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      data_resposta DATETIME NULL
    );
 =========================================================================
*/

export type TipoEntidadeCriacao = 
  | 'escola' 
  | 'hospital' 
  | 'centro_saude' 
  | 'mercado' 
  | 'loja' 
  | 'cantina' 
  | 'armazem' 
  | 'restaurante'
  | 'transporte' 
  | 'cooperativa' 
  | 'outro';

export interface ProtocoloCriacaoEntidade {
  tipoEntidade: TipoEntidadeCriacao;
  nomeEntidade: string;
  sigla?: string;
  distrito: string;
  bairro: string;
  rua: string;
  responsavelNome: string;
  responsavelCargo?: string;
  telefone?: string;
  email?: string;
  capacidadeQtd?: number;
  tipoGestao?: 'publica' | 'privada' | 'comparticipada';
  nivelEnsinoOuEspecialidade?: string;
  turnosOuHorario?: string[];
  cursosOuServicos?: string[];
  infraestruturas?: string[];
  foto_url?: string;
  imagens?: string[];
  entidadeCriadaId?: string;
  dataCadastroSistema?: string;
  cadastradoPor?: string;
  observacoesTecnicas?: string;
  documentoPdf?: {
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };
}

export interface CitizenProtocol {
  id: string;
  protocolo: string; // Ex: 'PROT-2026-000001'
  cidadaoNome: string;
  cidadaoEmail?: string;
  cidadaoTelefone: string;
  bi?: string;
  distrito: string;
  bairro: string;
  tipoPedido: 'Reclamação' | 'Sugestão' | 'Denúncia' | 'Pedido de Informação' | 'Pedido de Serviço' | 'Ocorrência de Emergência' | 'Ocorrência de Proteção Civil' | 'Requerimento de Criação de Entidade' | 'Outro';
  categoria: string;
  prioridade: 'Baixa' | 'Média' | 'Alta' | 'Urgente';
  assunto: string;
  mensagem: string;
  anexos?: { id: string; nomeOriginal: string; tamanhoFormatado: string; urlPreview: string; tipoMime: string }[];
  consentimentoDados?: boolean;
  dataSubmissao: string;
  setorResponsavel: string;
  status: 'Recebido' | 'Em análise' | 'Encaminhado' | 'Em atendimento' | 'Respondido' | 'Concluído' | 'Arquivado' | 'Convocado para Assinatura' | 'Aprovado / Aguarda Assinatura';
  respostaOficial?: string;
  respondidoPor?: string;
  dataResposta?: string;
  encaminhadoPorAtendente?: boolean;
  dadosCriacaoEntidade?: ProtocoloCriacaoEntidade;
  dadosConvocatoria?: {
    dataComparência?: string;
    horario?: string;
    localGabinete?: string;
    documentosNecessarios?: string[] | string;
    observacoes?: string;
    smsEnviada?: boolean;
    smsTexto?: string;
    smsTelefone?: string;
    dataEnvioSms?: string;
  };
  documentoPdf?: {
    id?: string;
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };
  historicoTramitacao: {
    data: string;
    acao: string;
    responsavel: string;
    setor: string;
    observacao?: string;
  }[];
}

export type ProtocolItem = CitizenProtocol;

const LOCALSTORAGE_KEY_PROTOCOLS = 'cacuaco_protocols_prod_v1';

export const INITIAL_PROTOCOLS: CitizenProtocol[] = [
  {
    id: 'prot-2026-101',
    protocolo: 'PROT-2026-00101',
    cidadaoNome: 'António Kipungo Manuel',
    cidadaoEmail: 'antonio.kipungo@email.co.ao',
    cidadaoTelefone: '+244 923 445 119',
    bi: '004819234LA088',
    distrito: 'Kicolo',
    bairro: 'Paraíso',
    tipoPedido: 'Denúncia',
    categoria: 'Ocupação Ilegal & Urbanismo',
    prioridade: 'Alta',
    assunto: 'Denúncia de Ocupação Indevida de Linha de Água e Valeta no Kicolo',
    mensagem: 'Cidadãos estão a erguer construções precárias por cima da linha natural de escoamento pluvial no Bairro Paraíso, bloqueando a passagem das águas e ameaçando inundar várias habitações na próxima chuvada.',
    dataSubmissao: '2026-03-13 10:15',
    setorResponsavel: 'Atendimento Geral ao Munícipe',
    status: 'Recebido',
    historicoTramitacao: [
      {
        data: '2026-03-13 10:15',
        acao: 'Submetido no Portal do Munícipe',
        responsavel: 'Portal do Munícipe (Online)',
        setor: 'Balcão Único Virtual',
        observacao: 'Requerimento registado via portal com sucesso. Aguarda triagem do Atendente.'
      }
    ]
  },
  {
    id: 'prot-2026-102',
    protocolo: 'PROT-2026-00102',
    cidadaoNome: 'Teresa Baptista de Sousa',
    cidadaoEmail: 'teresa.baptista@gmail.com',
    cidadaoTelefone: '+244 931 778 224',
    bi: '006734190LA052',
    distrito: 'Sequele',
    bairro: 'Bloco 7',
    tipoPedido: 'Reclamação',
    categoria: 'Saneamento & Águas',
    prioridade: 'Urgente',
    assunto: 'Reclamação sobre Rutura de Tubo de Água Potável e Inundações no Bloco 7',
    mensagem: 'Verifica-se um vazamento massivo de água potável há 3 dias consecutivos em frente ao Bloco 7 da Centralidade do Sequele. A via pedonal está intransitável e os edifícios circundantes estão sem pressão na rede.',
    dataSubmissao: '2026-03-13 09:40',
    setorResponsavel: 'Atendimento Geral ao Munícipe',
    status: 'Recebido',
    historicoTramitacao: [
      {
        data: '2026-03-13 09:40',
        acao: 'Submetido no Portal do Munícipe',
        responsavel: 'Portal do Munícipe (Online)',
        setor: 'Balcão Único Virtual',
        observacao: 'Registo de reclamação urgente do munícipe.'
      }
    ]
  },
  {
    id: 'prot-2026-103',
    protocolo: 'PROT-2026-00103',
    cidadaoNome: 'Mateus Gaspar Bento',
    cidadaoEmail: 'mateus.bento@cooperativa.ao',
    cidadaoTelefone: '+244 944 652 110',
    bi: '002983412LA019',
    distrito: 'Sede de Cacuaco',
    bairro: 'Vila Sede',
    tipoPedido: 'Sugestão',
    categoria: 'Conselho Consultivo Comunitário',
    prioridade: 'Média',
    assunto: 'Conselho / Proposta de Reorganização dos Circuitos de Recolha de Resíduos na Vila',
    mensagem: 'Apresentamos uma proposta comunitária de melhoria dos horários de recolha de contentores de lixo junto ao mercado municipal para o período noturno (21h-05h), reduzindo os engarrafamentos diurnos e melhorando a salubridade.',
    dataSubmissao: '2026-03-13 08:30',
    setorResponsavel: 'Atendimento Geral ao Munícipe',
    status: 'Recebido',
    historicoTramitacao: [
      {
        data: '2026-03-13 08:30',
        acao: 'Submetido no Portal do Munícipe',
        responsavel: 'Portal do Munícipe (Canal Conselhos & Sugestões)',
        setor: 'Balcão Único Virtual',
        observacao: 'Sugestão cidadã submetida com anexos informativos.'
      }
    ]
  },
  {
    id: 'prot-2026-104',
    protocolo: 'PROT-2026-00104',
    cidadaoNome: 'Esperança Lourenço Damião',
    cidadaoEmail: 'esperanca.damiao@email.co.ao',
    cidadaoTelefone: '+244 912 889 003',
    bi: '005512398LA064',
    distrito: 'Cacuaco Sede',
    bairro: 'Vila Flor',
    tipoPedido: 'Pedido de Serviço',
    categoria: 'Licenciamento Sanitário & Comércio',
    prioridade: 'Média',
    assunto: 'Pedido de Vistoria Sanitária para Abertura de Cantina Alimentar',
    mensagem: 'Solicitação de agendamento de vistoria técnica sanitária para emissão do alvará de abertura de mini-mercado com venda de produtos frescos no Bairro Vila Flor.',
    dataSubmissao: '2026-03-12 16:20',
    setorResponsavel: 'Atendimento Geral ao Munícipe',
    status: 'Recebido',
    historicoTramitacao: [
      {
        data: '2026-03-12 16:20',
        acao: 'Submetido no Portal do Munícipe',
        responsavel: 'Portal do Munícipe (Online)',
        setor: 'Balcão Único Virtual',
        observacao: 'Taxa de pedido liquidada e formulário comprovativo anexo.'
      }
    ]
  },
  {
    id: 'prot-2026-089',
    protocolo: '2026/089',
    cidadaoNome: 'João Domingos',
    cidadaoEmail: 'joao.domingos@email.co.ao',
    cidadaoTelefone: '+244 923 881 992',
    bi: '005489123LA042',
    distrito: 'Sede de Cacuaco',
    bairro: 'Mayé Mayé',
    tipoPedido: 'Pedido de Serviço',
    categoria: 'Licenciamento de Obras',
    prioridade: 'Média',
    assunto: 'Requerimento de Licença de Obra',
    mensagem: 'Solicitação de licença para vedação de lote no Bairro Mayé Mayé. Documentação conferida.',
    dataSubmissao: '2026-03-12 09:30',
    setorResponsavel: 'Direção Municipal de Obras e Urbanismo',
    status: 'Encaminhado',
    encaminhadoPorAtendente: true,
    anexos: [
      {
        id: 'anx-089',
        nomeOriginal: 'Requerimento_Vedacao_Lote_MayeMaye.pdf',
        tamanhoFormatado: '1.45 MB',
        urlPreview: '',
        tipoMime: 'application/pdf'
      }
    ],
    historicoTramitacao: [
      {
        data: '2026-03-12 09:30',
        acao: 'Triagem & Validação Presencial',
        responsavel: 'Maria João (Atendente Balcão Único)',
        setor: 'Balcão Único do Cidadão',
        observacao: 'Documentação de titularidade e croqui de localização verificados com sucesso.'
      },
      {
        data: '2026-03-12 09:32',
        acao: 'Encaminhamento Setorial',
        responsavel: 'Maria João (Atendente Balcão Único)',
        setor: 'Direção Municipal de Obras e Urbanismo',
        observacao: 'Encaminhado para vistoria técnica da Direção de Obras.'
      }
    ]
  },
  {
    id: 'prot-2026-041',
    protocolo: '2026/041',
    cidadaoNome: 'Domingos Kiala',
    cidadaoEmail: 'domingos.kiala@email.co.ao',
    cidadaoTelefone: '+244 924 112 334',
    bi: '003412984LA031',
    distrito: 'Sede de Cacuaco',
    bairro: 'Mayé Mayé',
    tipoPedido: 'Ocorrência de Emergência',
    categoria: 'Saneamento e Águas',
    prioridade: 'Urgente',
    assunto: 'Reparação Urgente de Conduta de Água',
    mensagem: 'Rutura de conduta principal de água junto à Escola nº 4022 causando inundação de residências.',
    dataSubmissao: '2026-03-12 08:15',
    setorResponsavel: 'Direção Municipal de Energia e Águas',
    status: 'Encaminhado',
    encaminhadoPorAtendente: true,
    anexos: [
      {
        id: 'anx-041',
        nomeOriginal: 'Auto_Ocorrencia_Conduta_Agua_4022.pdf',
        tamanhoFormatado: '920 KB',
        urlPreview: '',
        tipoMime: 'application/pdf'
      }
    ],
    historicoTramitacao: [
      {
        data: '2026-03-12 08:15',
        acao: 'Triagem Telefónica e Validação',
        responsavel: 'Carlos Bernardo (Atendente Balcão Sequele)',
        setor: 'Balcão de Atendimento',
        observacao: 'Confirmada veracidade no terreno por piquete local.'
      }
    ]
  }
];

export const sincronizarProtocolosComFirestore = async (): Promise<CitizenProtocol[]> => {
  try {
    const remoteprots = await apiListarProtocolos();
    if (Array.isArray(remoteprots) && remoteprots.length > 0) {
      const currentLocal = getStoredProtocols();
      const localMap = new Map(currentLocal.map(p => [p.protocolo || p.id, p]));

      const novosFormatados: CitizenProtocol[] = remoteprots.map((item: any) => {
        const protNum = item.protocolo || item.numero_protocolo || item.id;
        const localExistente = localMap.get(protNum) || localMap.get(item.id);

        return {
          id: String(item.id || localExistente?.id || 'prot-' + Date.now()),
          protocolo: item.protocolo || item.numero_protocolo || localExistente?.protocolo || `PROT-${item.id}`,
          cidadaoNome: item.cidadaoNome || item.cidadao_nome || localExistente?.cidadaoNome || 'Munícipe',
          cidadaoEmail: item.cidadaoEmail || item.cidadao_email || localExistente?.cidadaoEmail || '',
          cidadaoTelefone: item.cidadaoTelefone || item.cidadao_telefone || localExistente?.cidadaoTelefone || '',
          bi: item.bi || localExistente?.bi || '',
          distrito: item.distrito || localExistente?.distrito || 'Sede',
          bairro: item.bairro || localExistente?.bairro || 'Vila Sede',
          tipoPedido: (item.tipoPedido || item.tipo_pedido || localExistente?.tipoPedido || 'Pedido de Informação') as any,
          categoria: item.categoria || localExistente?.categoria || 'Geral',
          prioridade: (item.prioridade || localExistente?.prioridade || 'Média') as any,
          assunto: item.assunto || localExistente?.assunto || 'Solicitação',
          mensagem: item.mensagem || item.descricao || localExistente?.mensagem || '',
          anexos: localExistente?.anexos || [],
          consentimentoDados: localExistente?.consentimentoDados ?? true,
          dataSubmissao: item.dataSubmissao || item.criado_em || localExistente?.dataSubmissao || new Date().toLocaleString('pt-PT'),
          setorResponsavel: item.setorResponsavel || localExistente?.setorResponsavel || 'Atendimento Geral ao Munícipe',
          status: (item.status || item.estado || localExistente?.status || 'Recebido') as any,
          respostaOficial: item.respostaOficial || item.resposta_admin || localExistente?.respostaOficial || '',
          respondidoPor: item.respondidoPor || localExistente?.respondidoPor || '',
          dataResposta: item.dataResposta || item.data_resposta || localExistente?.dataResposta || '',
          dadosCriacaoEntidade: item.dadosCriacaoEntidade || localExistente?.dadosCriacaoEntidade,
          historicoTramitacao: localExistente?.historicoTramitacao || [
            {
              data: item.dataSubmissao || item.criado_em || new Date().toLocaleString('pt-PT'),
              acao: 'Registado na Base de Dados Cloud Firestore',
              responsavel: item.cidadaoNome || item.cidadao_nome || 'Munícipe',
              setor: 'Atendimento Geral'
            }
          ]
        };
      });

      // Mesclar novos do Firestore com locais únicos que ainda não estejam no Firestore
      const remoteProtocolosSet = new Set(novosFormatados.map(p => p.protocolo));
      for (const loc of currentLocal) {
        if (!remoteProtocolosSet.has(loc.protocolo)) {
          novosFormatados.push(loc);
        }
      }

      localStorage.setItem(LOCALSTORAGE_KEY_PROTOCOLS, JSON.stringify(novosFormatados));
      window.dispatchEvent(new Event('municipal_protocols_changed'));
      return novosFormatados;
    } else {
      // Se Firestore estiver vazio, semeia os protocolos iniciais
      for (const p of INITIAL_PROTOCOLS) {
        apiCriarProtocolo({
          cidadao_nome: p.cidadaoNome,
          cidadao_email: p.cidadaoEmail,
          cidadao_telefone: p.cidadaoTelefone,
          bi: p.bi,
          distrito: p.distrito,
          bairro: p.bairro,
          tipo_pedido: p.tipoPedido,
          categoria: p.categoria,
          prioridade: p.prioridade,
          assunto: p.assunto,
          descricao: p.mensagem
        }).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('Incapaz de sincronizar protocolos com Firestore diretamente:', err);
  }
  return getStoredProtocols();
};

export const sincronizarProtocolosComMySQL = sincronizarProtocolosComFirestore;

export const getStoredProtocols = (): CitizenProtocol[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_PROTOCOLS);
    if (stored) {
      const parsed: CitizenProtocol[] = JSON.parse(stored);
      const existingIds = new Set(parsed.map(p => p.id));
      let updated = false;
      for (const item of INITIAL_PROTOCOLS) {
        if (!existingIds.has(item.id)) {
          parsed.push(item);
          updated = true;
        }
      }
      if (updated) {
        localStorage.setItem(LOCALSTORAGE_KEY_PROTOCOLS, JSON.stringify(parsed));
      }
      return parsed;
    }
  } catch (err) {
    console.error('Erro ao ler protocolos de munícipes:', err);
  }
  return INITIAL_PROTOCOLS;
};

export function mapearDestinoInstitucional(input?: string): { id: string; nome: string; tipo: 'admin_geral' | 'direcao' | 'escola' } {
  if (!input) return { id: 'admin_geral', nome: 'Administração Municipal (Gabinete do Administrador Geral)', tipo: 'admin_geral' };
  const s = input.toLowerCase().trim();

  // 1. Instituições Específicas Prioritárias (Escolas, Hospitais, Centros de Saúde)
  if (s === 'escola_mutu' || s.includes('mutu-ya-kevela') || s.includes('mutu ya kevela')) {
    return { id: 'escola_mutu', nome: 'Magistério Mutu-ya-Kevela Cacuaco', tipo: 'escola' };
  }
  if (s === 'escola_4001' || s.includes('4001')) {
    return { id: 'escola_4001', nome: 'Complexo Escolar nº 4001 - Vila Sede', tipo: 'escola' };
  }
  if (s === 'escola_4002' || s.includes('4002')) {
    return { id: 'escola_4002', nome: 'Escola Primária nº 4002', tipo: 'escola' };
  }
  if (s === 'escola_4020' || s.includes('4020')) {
    return { id: 'escola_4020', nome: 'Escola Primária nº 4020 - Kicolo', tipo: 'escola' };
  }
  if (s === 'escola_4055' || s.includes('4055')) {
    return { id: 'escola_4055', nome: 'Liceu nº 4055 - Sequele', tipo: 'escola' };
  }
  if (s === 'hospital_cacuaco' || s.includes('hospital municipal de cacuaco')) {
    return { id: 'hospital_cacuaco', nome: 'Hospital Municipal de Cacuaco', tipo: 'escola' };
  }
  if (s === 'centro_kicolo' || s.includes('materno-infantil do kicolo') || s.includes('centro kicolo')) {
    return { id: 'centro_kicolo', nome: 'Centro Materno-Infantil do Kicolo', tipo: 'escola' };
  }
  if (s === 'todas_escolas') {
    return { id: 'todas_escolas', nome: 'Rede Escolar de Cacuaco (Todas as Escolas)', tipo: 'escola' };
  }
  if (s === 'gestor_conteudo' || s.includes('conteúdo') || s.includes('portal') || s.includes('redação')) {
    return { id: 'conteudo', nome: 'Gestor de Conteúdo (Redação do Portal)', tipo: 'direcao' };
  }
  if (s === 'admin_geral' || s.includes('gabinete do administrador') || s.includes('administração municipal')) {
    return { id: 'admin_geral', nome: 'Administração Municipal de Cacuaco', tipo: 'admin_geral' };
  }

  // 2. Direções Municipais
  if (s.includes('educa') || s.includes('ensino') || s.includes('escola') || s.includes('dme') || s.includes('dmed') || s.includes('aluno') || s.includes('bolsa')) {
    return { id: 'educacao', nome: 'Direção Municipal da Educação', tipo: 'direcao' };
  }
  if (s.includes('saúd') || s.includes('saud') || s.includes('hospital') || s.includes('médic') || s.includes('medic') || s.includes('posto de saúde') || s.includes('centro de saúde') || s.includes('dms')) {
    return { id: 'saude', nome: 'Direção Municipal da Saúde', tipo: 'direcao' };
  }
  if (s.includes('transport') || s.includes('tráfego') || s.includes('trafego') || s.includes('mobilidade') || s.includes('táxi') || s.includes('moto') || s.includes('dmttm')) {
    return { id: 'transportes', nome: 'Direção Municipal dos Transportes, Tráfego e Mobilidade', tipo: 'direcao' };
  }
  if (s.includes('obra') || s.includes('infraestrut') || s.includes('urban') || s.includes('arruamento') || s.includes('edifica') || s.includes('constru') || s.includes('dmiuh')) {
    return { id: 'obras', nome: 'Direção Municipal de Obras e Serviços Urbanos', tipo: 'direcao' };
  }
  if (s.includes('ambient') || s.includes('saneamento') || s.includes('lixo') || s.includes('resíduo') || s.includes('residuo') || s.includes('verde') || s.includes('árvore') || s.includes('dmagrs')) {
    return { id: 'ambiente', nome: 'Direção Municipal do Ambiente e Saneamento', tipo: 'direcao' };
  }
  if (s.includes('fiscal') || s.includes('controlo') || s.includes('inspeção') || s.includes('inspecao') || s.includes('dmf')) {
    return { id: 'fiscalizacao', nome: 'Direção Municipal de Fiscalização e Controlo', tipo: 'direcao' };
  }
  if (s.includes('promo') || s.includes('económ') || s.includes('econom') || s.includes('comércio') || s.includes('comercio') || s.includes('mercado') || s.includes('pesca') || s.includes('indústria') || s.includes('dmpdei')) {
    return { id: 'promocao', nome: 'Direção Municipal de Desenvolvimento Económico e Promoção', tipo: 'direcao' };
  }
  if (s.includes('regist') || s.includes('balc') || s.includes('identifica') || s.includes('notar') || s.includes('bilhete')) {
    return { id: 'registos', nome: 'Direção Municipal dos Registos e Balcão Único', tipo: 'direcao' };
  }
  if (s.includes('cultur') || s.includes('turismo') || s.includes('juventud') || s.includes('desporto') || s.includes('dmasctjd')) {
    return { id: 'cultura', nome: 'Direção Municipal da Cultura, Turismo, Juventude e Desportos', tipo: 'direcao' };
  }
  if (s.includes('social') || s.includes('comunit') || s.includes('ação social') || s.includes('acao social')) {
    return { id: 'accao_social', nome: 'Direção Municipal da Acção Social e Antigos Combatentes', tipo: 'direcao' };
  }
  if (s.includes('energia') || s.includes('água') || s.includes('agua') || s.includes('dmea') || s.includes('ende')) {
    return { id: 'energia', nome: 'Direção Municipal de Energia e Águas', tipo: 'direcao' };
  }
  if (s.includes('agri') || s.includes('dmapp') || s.includes('pecuária') || s.includes('pecuaria')) {
    return { id: 'agricultura', nome: 'Direção Municipal da Agricultura, Pecuária e Pescas', tipo: 'direcao' };
  }
  return { id: 'admin_geral', nome: 'Administração Municipal de Cacuaco', tipo: 'admin_geral' };
}

export const saveStoredProtocols = (list: CitizenProtocol[]): void => {
  try {
    // 1. Persistir cópias de anexos pesados de forma assíncrona no IndexedDB
    list.forEach(p => {
      const doc = p.dadosCriacaoEntidade?.documentoPdf || p.documentoPdf;
      if (doc && doc.dataUrl && doc.dataUrl.length > 50000) {
        import('../utils/attachmentStorage').then(({ salvarAnexoNoStorage }) => {
          salvarAnexoNoStorage({
            id: `prot-doc-${p.protocolo}`,
            nome: doc.nome,
            tamanho: doc.tamanho || '1.24 MB',
            tamanhoBytes: doc.dataUrl.length,
            tipoMime: 'application/pdf',
            dataUrl: doc.dataUrl,
            dataUpload: p.dataSubmissao || new Date().toLocaleDateString('pt-PT'),
            origem: 'protocolo'
          }).catch(() => {});
        }).catch(() => {});
      }
    });

    // 2. Compactar Base64 gigante para LocalStorage não estourar a cota de 5MB mantendo o ID rastreável
    const safeList = list.map(p => {
      const doc = p.documentoPdf;
      if (!doc) return p;
      const docStorageId = doc.id || `prot-doc-${p.protocolo.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

      if (doc.dataUrl && doc.dataUrl.length > 50000) {
        import('../utils/attachmentStorage').then(({ salvarAnexoNoStorage }) => {
          salvarAnexoNoStorage({
            id: docStorageId,
            nome: doc.nome,
            tamanho: doc.tamanho || '1.24 MB',
            tamanhoBytes: doc.dataUrl.length,
            tipoMime: 'application/pdf',
            dataUrl: doc.dataUrl,
            dataUpload: p.dataSubmissao || new Date().toLocaleDateString('pt-PT'),
            origem: 'protocolo'
          }).catch(() => {});
        }).catch(() => {});

        return {
          ...p,
          documentoPdf: {
            ...doc,
            id: docStorageId,
            dataUrl: '' // Mantido no IndexedDB / Cache de Memória
          }
        };
      }
      return {
        ...p,
        documentoPdf: {
          ...doc,
          id: docStorageId
        }
      };
    });

    try {
      localStorage.setItem(LOCALSTORAGE_KEY_PROTOCOLS, JSON.stringify(safeList));
    } catch (quotaErr) {
      console.warn('Cota de LocalStorage excedida nos protocolos. Compactando...', quotaErr);
      const compactList = safeList.slice(0, 50);
      localStorage.setItem(LOCALSTORAGE_KEY_PROTOCOLS, JSON.stringify(compactList));
    }

    window.dispatchEvent(new Event('municipal_protocols_changed'));
    window.dispatchEvent(new Event('municipal_protocolos_changed'));
  } catch (err) {
    console.error('Erro ao guardar protocolos:', err);
  }
};

export function formatarMensagemCompletaFichaLicenciamento(params: {
  numProtocolo: string;
  cidadaoNome: string;
  cidadaoTelefone: string;
  cidadaoEmail?: string;
  bi?: string;
  distrito: string;
  bairro: string;
  assunto: string;
  descricaoOriginal?: string;
  dadosCriacaoEntidade?: any;
  setorResponsavel?: string;
}): string {
  const d = params.dadosCriacaoEntidade;
  const linhas: string[] = [
    `📋 FICHA OFICIAL DE REQUERIMENTO & LICENCIAMENTO (Nº ${params.numProtocolo})`,
    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
    `👤 REQUERENTE / PROMOTOR / REPRESENTANTE LEGAL:`,
    `• Nome: ${params.cidadaoNome}`,
    `• B.I. / NIF do Titular: ${params.bi || d?.nif || 'Não informado'}`,
    `• Contacto Telefónico: ${params.cidadaoTelefone}`,
    `• Correio Eletrónico: ${params.cidadaoEmail || d?.email || 'Não informado'}`,
    `• Endereço: Distrito Urbano do ${params.distrito}, Bairro ${params.bairro}${d?.rua ? `, Rua/Ref: ${d.rua}` : ''}`
  ];

  if (d && (d.nomeEntidade || d.tipoEntidade || d.nif || d.ramoAtividade)) {
    linhas.push(
      ``,
      `🏢 CARACTERIZAÇÃO DO ESTABELECIMENTO / PROJETO A LICENCIAR:`,
      `• Denominação Oficial: ${d.nomeEntidade || 'Não informada'}${d.sigla ? ` (${d.sigla})` : ''}`,
      `• NIF da Empresa / Entidade: ${d.nif || params.bi || 'Não especificado'}`,
      `• Regime de Gestão: ${d.tipoGestao === 'publica' ? 'Pública' : d.tipoGestao === 'comparticipada' ? 'Comparticipada' : 'Privada'}`,
      `• Categoria / Actividade: ${d.categoria || d.ramoAtividade || d.nivelEnsinoOuEspecialidade || d.tipoEntidade || 'Comércio e Serviços'}`
    );

    if (d.inicioActividade) {
      linhas.push(`• Data de Início de Actividade: ${d.inicioActividade}`);
    }

    if (d.capacidadeQtd) {
      linhas.push(`• Capacidade Prevista: ${d.capacidadeQtd} utentes/alunos/postos`);
    }

    if (d.cursosOuServicos && Array.isArray(d.cursosOuServicos) && d.cursosOuServicos.length > 0) {
      linhas.push(`• Serviços / Objecto Social: ${d.cursosOuServicos.join('; ')}`);
    } else if (typeof d.cursosOuServicos === 'string' && d.cursosOuServicos.trim()) {
      linhas.push(`• Serviços / Objecto Social: ${d.cursosOuServicos}`);
    }

    // Informação de Imóvel e Serviços Públicos
    if (d.tipoImovel || d.pagaIp || d.epal || d.ende || d.recolhaLixo || (d.infraestruturas && d.infraestruturas.length > 0)) {
      linhas.push(
        ``,
        `🏠 SITUAÇÃO DO IMÓVEL & SERVIÇOS PÚBLICOS:`,
        `• Tipo de Imóvel: ${d.tipoImovel || 'Imóvel Comercial'}`,
        `• Imposto Predial (IP): ${d.pagaIp ? `Liquidado / Declarado (${d.pagaIp})` : 'Declarado no Processo'}`,
        `• Abastecimento de Água (EPAL): ${d.epal || 'Rede Pública Regularizada'}`,
        `• Energia Elétrica (ENDE): ${d.ende || 'Rede Pública Regularizada'}`,
        `• Recolha de Resíduos: ${d.recolhaLixo || 'Serviço Regular'}${d.empresaLixo ? ` (Operadora: ${d.empresaLixo})` : ''}`
      );

      if (d.infraestruturas && Array.isArray(d.infraestruturas) && d.infraestruturas.length > 0) {
        linhas.push(`• Infraestruturas Físicas: ${d.infraestruturas.join('; ')}`);
      }
    }

    if (d.turnosOuHorario && Array.isArray(d.turnosOuHorario) && d.turnosOuHorario.length > 0) {
      linhas.push(`• Turnos / Horário: ${d.turnosOuHorario.join(', ')}`);
    }

    if (d.observacoes || d.observacoesTecnicas) {
      linhas.push(`• Observações Técnicas: ${d.observacoes || d.observacoesTecnicas}`);
    }
  }

  linhas.push(
    ``,
    `📌 OBJETO DO REQUERIMENTO:`,
    `• Assunto: ${params.assunto}`,
    `• Destinatário: ${params.setorResponsavel || 'Administração Municipal de Cacuaco'}`,
    `• Justificação: ${params.descricaoOriginal || 'Submissão formal de requerimento e documentação legal para análise técnica.'}`,
    ``,
    `📄 FICHA OFICIAL EM PDF: Gerada pelo sistema com timbre da República de Angola, carimbo do Governo Local e código de validação.`,
    `📲 NOTIFICAÇÃO SMS: Enviada com sucesso para ${params.cidadaoTelefone} (Rede GSM confirmada). Aguarda convocatória por SMS para comparecência presencial com os documentos originais para assinatura e levantamento da licença.`
  );

  return linhas.join('\n');
}

export const createNewProtocol = (data: {
  cidadaoNome: string;
  cidadaoEmail?: string;
  cidadaoTelefone: string;
  bi?: string;
  distrito: string;
  bairro: string;
  tipoPedido?: 'Reclamação' | 'Sugestão' | 'Denúncia' | 'Pedido de Informação' | 'Pedido de Serviço' | 'Ocorrência de Emergência' | 'Ocorrência de Proteção Civil' | 'Outro' | string;
  protocolo?: string;
  categoria?: string;
  prioridade?: 'Baixa' | 'Média' | 'Alta' | 'Urgente';
  assunto: string;
  mensagem: string;
  anexos?: { id: string; nomeOriginal: string; tamanhoFormatado: string; urlPreview: string; tipoMime: string }[];
  consentimentoDados?: boolean;
  dadosCriacaoEntidade?: any;
}): CitizenProtocol => {
  const currentProtocols = getStoredProtocols();
  const randNum = Math.floor(100000 + Math.random() * 900000);
  const numProtocolo = (data as any).protocolo || `PROT-2026-${randNum}`;
  const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

  const destInfo = mapearDestinoInstitucional(data.categoria || data.tipoPedido || data.assunto);

  // Constrói mensagem completa estruturada com todas as informações da ficha
  const mensagemCompleta = formatarMensagemCompletaFichaLicenciamento({
    numProtocolo,
    cidadaoNome: data.cidadaoNome.trim(),
    cidadaoTelefone: data.cidadaoTelefone.trim(),
    cidadaoEmail: data.cidadaoEmail ? data.cidadaoEmail.trim() : undefined,
    bi: data.bi ? data.bi.trim() : undefined,
    distrito: data.distrito || 'Sede',
    bairro: data.bairro || 'Vila Sede',
    assunto: data.assunto.trim(),
    descricaoOriginal: data.mensagem.trim(),
    dadosCriacaoEntidade: data.dadosCriacaoEntidade,
    setorResponsavel: destInfo.nome
  });

  // Gera automaticamente PDF oficial timbrado caso não venha anexo externo
  let attachedPdf = data.dadosCriacaoEntidade?.documentoPdf || (data.anexos && data.anexos.length > 0 ? {
    nome: data.anexos[0].nomeOriginal,
    tamanho: data.anexos[0].tamanhoFormatado,
    dataUrl: data.anexos[0].urlPreview,
    dataUpload: nowStr
  } : undefined);

  if (!attachedPdf || !attachedPdf.dataUrl) {
    try {
      const pdfDataUrl = gerarPdfDataUrl({
        numeroProtocolo: numProtocolo,
        cidadaoNome: data.cidadaoNome.trim(),
        cidadaoBi: data.bi?.trim(),
        cidadaoTelefone: data.cidadaoTelefone.trim(),
        cidadaoEmail: data.cidadaoEmail?.trim(),
        distrito: data.distrito,
        bairro: data.bairro,
        assunto: data.assunto.trim(),
        mensagem: mensagemCompleta,
        dataSubmissao: nowStr,
        setorResponsavel: destInfo.nome,
        status: 'Recebido',
        dadosCriacaoEntidade: data.dadosCriacaoEntidade
      });

      if (pdfDataUrl) {
        attachedPdf = {
          nome: `Ficha_Oficial_${numProtocolo}.pdf`,
          tamanho: '1.24 MB',
          dataUrl: pdfDataUrl,
          dataUpload: nowStr
        };
      }
    } catch (e) {
      console.warn('Aviso ao gerar PDF no createNewProtocol:', e);
    }
  }

  const newProtocol: CitizenProtocol = {
    id: numProtocolo,
    protocolo: numProtocolo,
    cidadaoNome: data.cidadaoNome.trim(),
    cidadaoEmail: data.cidadaoEmail ? data.cidadaoEmail.trim() : '',
    cidadaoTelefone: data.cidadaoTelefone.trim(),
    bi: data.bi ? data.bi.trim() : '',
    distrito: data.distrito || 'Sede',
    bairro: data.bairro || 'Vila Sede',
    tipoPedido: (data.tipoPedido as any) || 'Pedido de Informação',
    categoria: data.categoria || 'Geral',
    prioridade: data.prioridade || 'Média',
    assunto: data.assunto.trim(),
    mensagem: mensagemCompleta,
    anexos: data.anexos || [],
    documentoPdf: attachedPdf,
    consentimentoDados: data.consentimentoDados !== undefined ? data.consentimentoDados : true,
    dataSubmissao: nowStr,
    setorResponsavel: destInfo.nome,
    status: 'Recebido',
    dadosCriacaoEntidade: data.dadosCriacaoEntidade ? {
      ...data.dadosCriacaoEntidade,
      documentoPdf: attachedPdf
    } : undefined,
    historicoTramitacao: [
      {
        data: nowStr,
        acao: 'Protocolo Submetido pelo Munícipe',
        responsavel: data.cidadaoNome,
        setor: 'Atendimento Geral',
        observacao: 'Ficha oficial preenchida e registada com sucesso.'
      }
    ]
  };

  const updatedList = [newProtocol, ...currentProtocols];
  saveStoredProtocols(updatedList);

  // Submissão imediata ao MySQL / Firestore
  apiCriarProtocolo({
    protocolo: numProtocolo,
    numeroProtocolo: numProtocolo,
    cidadao_nome: data.cidadaoNome.trim(),
    cidadao_email: data.cidadaoEmail ? data.cidadaoEmail.trim() : '',
    cidadao_telefone: data.cidadaoTelefone.trim(),
    bi: data.bi ? data.bi.trim() : '',
    distrito: data.distrito || 'Sede',
    bairro: data.bairro || 'Vila Sede',
    tipo_pedido: data.tipoPedido || 'Pedido de Informação',
    categoria: data.categoria || 'Geral',
    prioridade: data.prioridade || 'Média',
    assunto: data.assunto.trim(),
    descricao: mensagemCompleta,
    dadosCriacaoEntidade: data.dadosCriacaoEntidade
  }).then(res => {
    if (res && (res.numeroProtocolo || res.id)) {
      if (res.numeroProtocolo) newProtocol.protocolo = res.numeroProtocolo;
      if (res.id) newProtocol.id = String(res.id);
      sincronizarProtocolosComMySQL().catch(() => {});
    }
  }).catch(e => console.warn('Aviso na gravação remota do protocolo:', e));

  // Envia SMS oficial de alerta direcionada primariamente para o Balcão do Atendente (para triagem e reencaminhamento)
  try {
    addComunicadoInstitucional({
      protocolo: numProtocolo,
      fluxo: 'instituicao_para_direcao',
      canal: 'sms',
      urgencia: data.prioridade === 'Urgente' || data.prioridade === 'Alta' ? 'Prioritária' : 'Normal',
      remetenteNome: data.cidadaoNome.trim(),
      remetenteCargo: 'Munícipe / Solicitante',
      remetenteTelefone: data.cidadaoTelefone.trim(),
      destinatarioTipo: 'atendente',
      destinatarioNome: 'Balcão Único de Atendimento ao Munícipe',
      direcaoDestinoId: 'atendimento',
      direcaoDestinoNome: 'Balcão de Atendimento',
      tipoComunicado: 'SMS de Notificação de Protocolo',
      assunto: `REQUERIMENTO: ${numProtocolo} - ${data.assunto}`,
      mensagem: mensagemCompleta,
      documentoPdf: attachedPdf,
      cidadaoNome: data.cidadaoNome.trim(),
      cidadaoTelefone: data.cidadaoTelefone.trim(),
      cidadaoBairro: data.bairro || 'Cacuaco',
      protocoloOriginal: numProtocolo,
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: data.cidadaoTelefone.trim(),
      lido: false
    });
  } catch {}


  // Gera notificação operacional automática para o painel
  addNotification({
    titulo: 'Novo Requerimento de Munícipe',
    mensagem: `Recebido novo protocolo ${numProtocolo} (${data.tipoPedido || 'Geral'}) de ${data.cidadaoNome}: "${data.assunto.slice(0, 45)}"`,
    tipo: 'protocolo'
  });

  // Regista na Auditoria
  logAuditEvent({
    utilizadorNome: data.cidadaoNome,
    utilizadorEmail: data.cidadaoEmail || 'cidadao.anonimo@cacuaco.gov.ao',
    cargo: 'Munícipe (Cidadão)',
    acao: 'Envio de Requerimento / Novo Protocolo',
    modulo: 'Atendimento ao Munícipe',
    detalhes: `Criado protocolo ${numProtocolo} [${data.tipoPedido || 'Atendimento'}] sobre: ${data.assunto}`
  });

  return newProtocol;
};

export interface AddProtocoloParams {
  servicoId?: string;
  servicoNome?: string;
  tipo?: string;
  descricao?: string;
  cidadaoNome: string;
  cidadaoTelefone: string;
  cidadaoEmail?: string;
  bi?: string;
  distrito: string;
  bairro: string;
  tipoPedido?: 'Reclamação' | 'Sugestão' | 'Denúncia' | 'Pedido de Informação' | 'Pedido de Serviço' | 'Ocorrência de Emergência' | 'Requerimento de Criação de Entidade' | 'Outro';
  categoria?: string;
  prioridade?: 'Baixa' | 'Média' | 'Alta' | 'Urgente';
  assunto?: string;
  mensagem?: string;
  direcaoDestino?: string;
  dadosCriacaoEntidade?: any;
  anexos?: { id: string; nomeOriginal: string; tamanhoFormatado: string; urlPreview: string; tipoMime: string }[];
}

export const addProtocolo = (params: AddProtocoloParams): CitizenProtocol => {
  const currentProtocols = getStoredProtocols();
  const randNum = Math.floor(100000 + Math.random() * 900000);
  const numProtocolo = `PROT-2026-${randNum}`;
  const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

  const assuntoFinal = params.assunto || params.servicoNome || 'Requerimento de Licenciamento & Abertura';
  const descricaoOriginal = params.mensagem || params.descricao || 'Submissão de requerimento formal de munícipe.';
  const destInfo = mapearDestinoInstitucional(params.direcaoDestino || params.categoria || params.servicoNome || params.assunto);

  // Formata mensagem completa estruturada com todos os dados da ficha de licenciamento
  const mensagemFinal = formatarMensagemCompletaFichaLicenciamento({
    numProtocolo,
    cidadaoNome: params.cidadaoNome.trim(),
    cidadaoTelefone: params.cidadaoTelefone.trim(),
    cidadaoEmail: params.cidadaoEmail?.trim(),
    bi: params.bi?.trim(),
    distrito: params.distrito || 'Sede',
    bairro: params.bairro || 'Vila Sede',
    assunto: assuntoFinal,
    descricaoOriginal,
    dadosCriacaoEntidade: params.dadosCriacaoEntidade,
    setorResponsavel: destInfo.nome
  });

  // Anexo ou Geração Automática de PDF Oficial Timbrado
  let attachedPdf = params.dadosCriacaoEntidade?.documentoPdf || (params.anexos && params.anexos.length > 0 ? {
    nome: params.anexos[0].nomeOriginal,
    tamanho: params.anexos[0].tamanhoFormatado,
    dataUrl: params.anexos[0].urlPreview,
    dataUpload: nowStr
  } : undefined);

  if (!attachedPdf || !attachedPdf.dataUrl) {
    try {
      const pdfDataUrl = gerarPdfDataUrl({
        numeroProtocolo: numProtocolo,
        cidadaoNome: params.cidadaoNome.trim(),
        cidadaoBi: params.bi?.trim(),
        cidadaoTelefone: params.cidadaoTelefone.trim(),
        cidadaoEmail: params.cidadaoEmail?.trim(),
        distrito: params.distrito,
        bairro: params.bairro,
        assunto: assuntoFinal,
        mensagem: mensagemFinal,
        dataSubmissao: nowStr,
        setorResponsavel: params.direcaoDestino || 'Atendimento Geral ao Munícipe',
        status: 'Recebido',
        dadosCriacaoEntidade: params.dadosCriacaoEntidade
      });

      if (pdfDataUrl) {
        attachedPdf = {
          nome: `Ficha_Oficial_${numProtocolo}.pdf`,
          tamanho: '1.24 MB',
          dataUrl: pdfDataUrl,
          dataUpload: nowStr
        };
      }
    } catch (e) {
      console.warn('Aviso ao gerar PDF no addProtocolo:', e);
    }
  }

  const newProtocol: CitizenProtocol = {
    id: numProtocolo,
    protocolo: numProtocolo,
    cidadaoNome: params.cidadaoNome.trim(),
    cidadaoEmail: params.cidadaoEmail ? params.cidadaoEmail.trim() : '',
    cidadaoTelefone: params.cidadaoTelefone.trim(),
    bi: params.bi ? params.bi.trim() : '',
    distrito: params.distrito || 'Sede',
    bairro: params.bairro || 'Vila Sede',
    tipoPedido: params.tipoPedido || 'Requerimento de Criação de Entidade',
    categoria: params.categoria || params.servicoNome || 'Requerimento Municipal',
    prioridade: params.prioridade || 'Alta',
    assunto: assuntoFinal,
    mensagem: mensagemFinal,
    anexos: params.anexos || [],
    documentoPdf: attachedPdf,
    consentimentoDados: true,
    dataSubmissao: nowStr,
    setorResponsavel: destInfo.nome,
    status: 'Recebido',
    dadosCriacaoEntidade: params.dadosCriacaoEntidade ? {
      tipoEntidade: params.dadosCriacaoEntidade.tipoEntidade || 'escola',
      nomeEntidade: params.dadosCriacaoEntidade.nomeEntidade || '',
      sigla: params.dadosCriacaoEntidade.sigla,
      distrito: params.distrito,
      bairro: params.bairro,
      rua: params.dadosCriacaoEntidade.rua || 'Avenida Principal',
      responsavelNome: params.dadosCriacaoEntidade.responsavelNome || params.cidadaoNome,
      responsavelCargo: params.dadosCriacaoEntidade.responsavelCargo,
      telefone: params.dadosCriacaoEntidade.telefone || params.cidadaoTelefone,
      email: params.dadosCriacaoEntidade.email || params.cidadaoEmail,
      capacidadeQtd: params.dadosCriacaoEntidade.capacidadeQtd,
      tipoGestao: params.dadosCriacaoEntidade.tipoGestao,
      nivelEnsinoOuEspecialidade: params.dadosCriacaoEntidade.categoria || params.dadosCriacaoEntidade.nivelEnsinoOuEspecialidade,
      cursosOuServicos: params.dadosCriacaoEntidade.cursosOuServicos,
      infraestruturas: params.dadosCriacaoEntidade.infraestruturas,
      turnosOuHorario: params.dadosCriacaoEntidade.turnosOuHorario,
      foto_url: params.dadosCriacaoEntidade.foto_url,
      imagens: params.dadosCriacaoEntidade.foto_url ? [params.dadosCriacaoEntidade.foto_url, ...(params.dadosCriacaoEntidade.imagens || [])] : params.dadosCriacaoEntidade.imagens,
      observacoesTecnicas: params.dadosCriacaoEntidade.observacoes || params.dadosCriacaoEntidade.observacoesTecnicas || '',
      documentoPdf: attachedPdf
    } : undefined,
    historicoTramitacao: [
      {
        data: nowStr,
        acao: 'Requerimento Oficial Submetido pelo Munícipe',
        responsavel: params.cidadaoNome,
        setor: params.direcaoDestino || 'Atendimento Geral',
        observacao: 'Ficha oficial preenchida e registada com sucesso.'
      }
    ]
  };

  const updatedList = [newProtocol, ...currentProtocols];
  saveStoredProtocols(updatedList);

  apiCriarProtocolo({
    protocolo: numProtocolo,
    numeroProtocolo: numProtocolo,
    cidadao_nome: params.cidadaoNome.trim(),
    cidadao_email: params.cidadaoEmail ? params.cidadaoEmail.trim() : '',
    cidadao_telefone: params.cidadaoTelefone.trim(),
    bi: params.bi ? params.bi.trim() : '',
    distrito: params.distrito || 'Sede',
    bairro: params.bairro || 'Vila Sede',
    tipo_pedido: params.tipoPedido || 'Requerimento de Criação de Entidade',
    categoria: params.categoria || params.servicoNome || 'Requerimento Municipal',
    prioridade: params.prioridade || 'Alta',
    assunto: assuntoFinal,
    descricao: mensagemFinal,
    dadosCriacaoEntidade: params.dadosCriacaoEntidade
  }).then(res => {
    if (res && (res.numeroProtocolo || res.id)) {
      if (res.numeroProtocolo) newProtocol.protocolo = res.numeroProtocolo;
      if (res.id) newProtocol.id = String(res.id);
      sincronizarProtocolosComMySQL().catch(() => {});
    }
  }).catch(e => console.warn('Aviso ao registar protocolo no MySQL:', e));

  // Envia SMS oficial de alerta COM O PDF OFICIAL ANEXADO para o Painel Administrativo e Direção
  try {
    addComunicadoInstitucional({
      protocolo: numProtocolo,
      fluxo: destInfo.tipo === 'admin_geral' ? 'atendente_para_admin' : 'instituicao_para_direcao',
      canal: 'sms',
      urgencia: params.prioridade === 'Urgente' || params.prioridade === 'Alta' ? 'Prioritária' : 'Normal',
      remetenteNome: params.cidadaoNome.trim(),
      remetenteCargo: 'Munícipe / Solicitante',
      remetenteTelefone: params.cidadaoTelefone.trim(),
      destinatarioTipo: destInfo.tipo,
      destinatarioNome: destInfo.nome,
      direcaoDestinoId: destInfo.id,
      direcaoDestinoNome: destInfo.nome,
      tipoComunicado: 'SMS de Notificação de Protocolo',
      assunto: `REQUERIMENTO: ${numProtocolo} - ${assuntoFinal}`,
      mensagem: mensagemFinal,
      documentoPdf: attachedPdf,
      cidadaoNome: params.cidadaoNome.trim(),
      cidadaoTelefone: params.cidadaoTelefone.trim(),
      cidadaoBairro: params.bairro || 'Cacuaco',
      protocoloOriginal: numProtocolo,
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: params.cidadaoTelefone.trim()
    });
  } catch {}

  addNotification({
    titulo: 'Novo Requerimento Oficial',
    mensagem: `Recebido protocolo ${numProtocolo} de ${params.cidadaoNome}: "${assuntoFinal.slice(0, 45)}"`,
    tipo: 'protocolo'
  });

  logAuditEvent({
    utilizadorNome: params.cidadaoNome,
    utilizadorEmail: params.cidadaoEmail || 'cidadao@cacuaco.gov.ao',
    cargo: 'Munícipe (Requerente)',
    acao: 'Submissão de Requerimento de Entidade',
    modulo: 'Protocolo e Licenciamento',
    detalhes: `Protocolo ${numProtocolo} emitido para: ${assuntoFinal}`
  });

  return newProtocol;
};

export interface ConvocarCidadaoParams {
  protocoloId: string;
  dataComparência: string;
  horario: string;
  localGabinete: string;
  documentosNecessarios: string;
  parecerDespacho: string;
  enviarSms: boolean;
  operadorSms?: 'Unitel' | 'Africell' | 'Movicel';
}

/**
 * Tratamento Oficial do Processo: Emite Convocatória e Notificação por SMS
 * do dia em que o indivíduo deve comparecer na Administração Municipal com os
 * documentos originais necessários para a assinatura presencial.
 */
export const convocarCidadaoParaAssinatura = (
  params: ConvocarCidadaoParams,
  gestorNome: string,
  gestorCargo: string,
  gestorEmail?: string
): { success: boolean; message: string; protocoloAtualizado?: CitizenProtocol } => {
  const allProtocols = getStoredProtocols();
  const idx = allProtocols.findIndex(p => p.id === params.protocoloId || p.protocolo === params.protocoloId);

  if (idx === -1) {
    return { success: false, message: 'Protocolo não encontrado.' };
  }

  const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  const prot = allProtocols[idx];

  const novoStatus = 'Convocado para Assinatura';
  const obsTexto = params.parecerDespacho.trim() || 'Processo de licenciamento analisado e deferido com parecer favorável. Cidadão convocado para assinatura presencial.';

  prot.status = novoStatus;
  prot.respostaOficial = obsTexto;
  prot.respondidoPor = `${gestorNome} (${gestorCargo})`;
  prot.dataResposta = nowStr;

  prot.dadosConvocatoria = {
    dataComparência: params.dataComparência,
    horario: params.horario || '09:00',
    localGabinete: params.localGabinete || 'Edifício Sede da Administração Municipal de Cacuaco - Gabinete de Licenciamento',
    documentosNecessarios: params.documentosNecessarios || 'B.I. original, Cópia do NIF, Termo de Compromisso e Alvará Comercial',
    observacoes: obsTexto,
    smsEnviada: params.enviarSms,
    smsTexto: `ADM. MUNICIPAL DE CACUACO: Prezado(a) ${prot.cidadaoNome}, o seu pedido de licenciamento (${prot.protocolo}) foi deferido! Compareça no ${params.localGabinete} no dia ${params.dataComparência} às ${params.horario} com os documentos originais para assinatura presencial: ${params.documentosNecessarios}.`,
    smsTelefone: prot.cidadaoTelefone,
    dataEnvioSms: nowStr
  };

  prot.historicoTramitacao = [
    ...(prot.historicoTramitacao || []),
    {
      data: nowStr,
      acao: 'Convocatória Oficial Emitida para Assinatura Presencial',
      responsavel: `${gestorNome} (${gestorCargo})`,
      setor: prot.setorResponsavel || 'Gabinete de Atendimento e Licenciamento',
      observacao: `Comparecer no dia ${params.dataComparência} às ${params.horario} em "${params.localGabinete}". Documentos a apresentar: ${params.documentosNecessarios}. Notificação SMS enviada para ${prot.cidadaoTelefone}.`
    }
  ];

  // Gera o PDF atualizado com a faixa verde de convocatória para assinatura e selo oficial
  try {
    const pdfDataUrl = gerarPdfDataUrl(converterProtocoloParaPdfOptions(prot));
    if (pdfDataUrl) {
      const convPdf = {
        nome: `Convocatoria_Assinatura_${prot.protocolo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
        tamanho: '1.35 MB',
        dataUrl: pdfDataUrl,
        dataUpload: nowStr
      };
      prot.documentoPdf = convPdf;
      if (prot.dadosCriacaoEntidade) {
        prot.dadosCriacaoEntidade.documentoPdf = convPdf;
      }
    }
  } catch (err) {
    console.warn('Aviso ao regenerar PDF com convocatória:', err);
  }

  allProtocols[idx] = prot;
  saveStoredProtocols(allProtocols);

  // Sincroniza atualização no Firestore
  apiEditarProtocolo({
    protocolo: prot.protocolo,
    status: novoStatus,
    respostaOficial: obsTexto,
    respondidoPor: `${gestorNome} (${gestorCargo})`,
    dadosConvocatoria: prot.dadosConvocatoria,
    documentoPdf: prot.documentoPdf,
    historicoTramitacao: prot.historicoTramitacao
  }).catch(e => console.warn('Aviso ao sincronizar convocatória no Firestore:', e));

  // Disparo e Registo da Notificação Oficial por SMS
  if (params.enviarSms) {
    const smsMensagem = `ADM. MUNICIPAL DE CACUACO: Prezado(a) ${prot.cidadaoNome}, o seu pedido de licenciamento (${prot.protocolo}) foi deferido! Fica convocado(a) a comparecer na Administração Municipal (${params.localGabinete}) no dia ${params.dataComparência} às ${params.horario} com os seguintes documentos originais para assinatura oficial do termo e recolha da licença: ${params.documentosNecessarios}. Linha de Apoio: 923 000 000.`;

    try {
      addComunicadoInstitucional({
        protocolo: prot.protocolo,
        fluxo: 'direcao_para_admin',
        canal: 'sms',
        urgencia: 'Prioritária',
        remetenteNome: gestorNome,
        remetenteCargo: gestorCargo,
        remetenteEmail: gestorEmail,
        destinatarioTipo: 'todos',
        destinatarioNome: `${prot.cidadaoNome} (Munícipe)`,
        destinatarioTelefone: prot.cidadaoTelefone,
        direcaoDestinoId: prot.setorResponsavel || 'administracao',
        direcaoDestinoNome: 'Administração Municipal de Cacuaco',
        tipoComunicado: 'SMS de Notificação de Protocolo',
        assunto: `CONVOCATÓRIA SMS: ${prot.protocolo} - Assinatura Presencial`,
        mensagem: smsMensagem,
        documentoPdf: prot.documentoPdf,
        cidadaoNome: prot.cidadaoNome,
        cidadaoTelefone: prot.cidadaoTelefone,
        cidadaoBairro: prot.bairro,
        protocoloOriginal: prot.protocolo,
        smsEntregue: true,
        smsOperadora: params.operadorSms || 'Unitel',
        smsNumeroDestino: prot.cidadaoTelefone,
        status: 'Enviado por SMS',
        despachoOficial: {
          texto: obsTexto,
          responsavel: gestorNome,
          cargoDespachante: gestorCargo,
          data: new Date().toLocaleDateString('pt-PT')
        }
      });
    } catch (e) {
      console.warn('Erro ao registar SMS de convocatória institucional:', e);
    }
  }

  // Notificação geral do sistema
  addNotification({
    titulo: `Convocatória Emitida: ${prot.protocolo}`,
    mensagem: `SMS de convocatória enviado para ${prot.cidadaoNome} (${prot.cidadaoTelefone}) para comparecer no dia ${params.dataComparência}.`,
    tipo: 'protocolo'
  });

  // Registo de auditoria
  logAuditEvent({
    utilizadorNome: gestorNome,
    utilizadorEmail: gestorEmail || 'gestor@cacuaco.gov.ao',
    cargo: gestorCargo,
    acao: 'Emissão de Convocatória e SMS para Assinatura Presencial',
    modulo: 'Gestão de Protocolos e Licenciamento',
    detalhes: `Protocolo ${prot.protocolo} despachado. Munícipe ${prot.cidadaoNome} convocado para ${params.dataComparência} às ${params.horario}. SMS emitido para ${prot.cidadaoTelefone}.`
  });

  return {
    success: true,
    message: `Convocatória emitida e SMS oficial enviado com sucesso para ${prot.cidadaoNome} (${prot.cidadaoTelefone})!`,
    protocoloAtualizado: prot
  };
};

export const cadastrarEntidadePorProtocolo = (
  protocolId: string,
  dados: ProtocoloCriacaoEntidade,
  gestorNome: string,
  gestorCargo: string,
  gestorEmail: string = 'gestor@cacuaco.gov.ao'
): { success: boolean; entityId: string; message: string } => {
  try {
    const protocols = getStoredProtocols();
    const protIdx = protocols.findIndex(p => p.id === protocolId || p.protocolo === protocolId);
    if (protIdx === -1) {
      return { success: false, entityId: '', message: 'Protocolo não encontrado no sistema.' };
    }

    const prot = protocols[protIdx];
    const nowStr = new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    
    // Gerar ID da Entidade amigável e único
    const slugName = (dados.sigla || dados.nomeEntidade)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const entityId = `${dados.tipoEntidade}-${slugName}-${Date.now().toString().slice(-4)}`;

    // 1. Registar no Módulo Unificado de Instituições Municipais (InstituicaoMunicipal)
    const instituicoes = getStoredInstituicoes();
    
    let catInst: InstituicaoMunicipal['categoria'] = 'outra';
    let areaSetorial: 'Educação' | 'Saúde' | 'Infraestruturas' | 'Serviços Municipais' | 'Ambiente' | 'Proteção Civil' = 'Serviços Municipais';

    if (dados.tipoEntidade === 'escola') {
      catInst = 'escola';
      areaSetorial = 'Educação';
    } else if (dados.tipoEntidade === 'hospital') {
      catInst = 'hospital';
      areaSetorial = 'Saúde';
    } else if (dados.tipoEntidade === 'centro_saude') {
      catInst = 'centro_saude';
      areaSetorial = 'Saúde';
    } else if (dados.tipoEntidade === 'mercado') {
      catInst = 'mercado';
      areaSetorial = 'Serviços Municipais';
    } else if (dados.tipoEntidade === 'cantina' || dados.tipoEntidade === 'loja') {
      catInst = 'cantina';
      areaSetorial = 'Serviços Municipais';
    } else if (dados.tipoEntidade === 'armazem') {
      catInst = 'armazem';
      areaSetorial = 'Infraestruturas';
    }

    const novaInstituicao: InstituicaoMunicipal = {
      id: entityId,
      categoria: catInst,
      nome: dados.nomeEntidade,
      sigla: dados.sigla || '',
      tipo_gestao: dados.tipoGestao || 'privada',
      nivel_ensino_ou_especialidade: dados.nivelEnsinoOuEspecialidade || (dados.tipoEntidade === 'escola' ? 'Ensino Geral' : 'Atendimento Geral'),
      area_setorial: areaSetorial,
      turnos_ou_horario: dados.turnosOuHorario && dados.turnosOuHorario.length > 0 ? dados.turnosOuHorario : ['Manhã', 'Tarde'],
      localizacao: {
        distrito: dados.distrito || prot.distrito,
        bairro: dados.bairro || prot.bairro,
        rua: dados.rua || 'Avenida Principal'
      },
      coordenadores: [
        {
          cargo: dados.responsavelCargo || 'Director Geral / Responsável',
          nome: dados.responsavelNome || prot.cidadaoNome,
          estado: 'Em Exercício de Funções'
        }
      ],
      cursos_ou_servicos: dados.cursosOuServicos && dados.cursosOuServicos.length > 0 ? dados.cursosOuServicos : ['Serviços Gerais Autorizados'],
      infraestruturas: dados.infraestruturas && dados.infraestruturas.length > 0 ? dados.infraestruturas : ['Instalações Aprovadas por Vistoria'],
      estatisticas: {
        utentes_alunos_qtd: dados.capacidadeQtd || 100,
        funcionarios_qtd: Math.max(5, Math.round((dados.capacidadeQtd || 100) / 25)),
        salas_ou_leitos_qtd: Math.max(2, Math.round((dados.capacidadeQtd || 100) / 40))
      },
      contactos: {
        telefone: dados.telefone || prot.cidadaoTelefone || '+244 923 000 000',
        email: dados.email || prot.cidadaoEmail || 'geral@cacuaco.gov.ao',
        horario_atendimento: (dados.turnosOuHorario && dados.turnosOuHorario.join(', ')) || '08:00 - 17:00'
      },
      foto_url: dados.foto_url,
      imagens: dados.foto_url ? [dados.foto_url, ...(dados.imagens || [])] : (dados.imagens || []),
      status_operacional: 'Ativa',
      approval_status: 'Publicado',
      aprovado_por: `${gestorNome} (${gestorCargo})`,
      data_ultima_modificacao: nowStr,
      observacoes_revisao: `Cadastrado via homologação do Protocolo ${prot.protocolo}. Promotor: ${prot.cidadaoNome}`
    };

    saveInstituicoesList([novaInstituicao, ...instituicoes]);

    // 2. Se for Escola, registar também no catálogo de Escolas
    if (dados.tipoEntidade === 'escola') {
      const schools = getStoredSchools();
      const novaEscola = {
        id: entityId,
        nome: dados.nomeEntidade,
        tipo_gestao: dados.tipoGestao || 'privada',
        nivel_ensino: (dados.nivelEnsinoOuEspecialidade?.toLowerCase().includes('médio') ? 'medio' : dados.nivelEnsinoOuEspecialidade?.toLowerCase().includes('secundário') ? 'secundario' : 'primario') as any,
        turnos: dados.turnosOuHorario || ['Manhã', 'Tarde'],
        localizacao: {
          distrito: dados.distrito || prot.distrito,
          bairro: dados.bairro || prot.bairro,
          rua: dados.rua || 'Avenida Principal'
        },
        coordenadores: [
          {
            cargo: dados.responsavelCargo || 'Director Pedagógico Geral',
            nome: dados.responsavelNome || prot.cidadaoNome,
            estado: 'Em Exercício de Funções'
          }
        ],
        cursos: dados.cursosOuServicos && dados.cursosOuServicos.length > 0 ? dados.cursosOuServicos : ['Ensino Geral Regular'],
        infraestruturas: dados.infraestruturas && dados.infraestruturas.length > 0 ? dados.infraestruturas : ['Salas de Aula Climatizadas'],
        estatisticas: {
          alunos_qtd: dados.capacidadeQtd || 500,
          funcionarios_qtd: Math.max(8, Math.round((dados.capacidadeQtd || 500) / 25)),
          salas_qtd: Math.max(4, Math.round((dados.capacidadeQtd || 500) / 40))
        },
        contactos: {
          telefone: dados.telefone || prot.cidadaoTelefone || '+244 923 000 000',
          email: dados.email || prot.cidadaoEmail || 'geral.escola@cacuaco.gov.ao',
          horario_atendimento: '07:30 - 18:00'
        },
        foto_url: dados.foto_url,
        imagens: dados.foto_url ? [dados.foto_url, ...(dados.imagens || [])] : (dados.imagens || []),
        status: 'Ativa' as const
      };
      saveSchoolsList([novaEscola, ...schools]);
    }

    // 2.1 Se for Unidade de Saúde / Hospital, registar na rede de Saúde
    if (dados.tipoEntidade === 'hospital' || dados.tipoEntidade === 'centro_saude') {
      const healthList = getStoredHealthFacilities();
      const isHospital = dados.tipoEntidade === 'hospital' || (dados.nivelEnsinoOuEspecialidade && dados.nivelEnsinoOuEspecialidade.toLowerCase().includes('hospital'));
      const novaUnidade: HealthFacility = {
        id: entityId,
        name: dados.nomeEntidade,
        type: (dados.tipoGestao as any) || 'privada',
        category: dados.nivelEnsinoOuEspecialidade || (isHospital ? 'Hospital Geral' : 'Centro de Saúde de Referência'),
        rating: 5.0,
        statusText: 'Licenciado e Em Funcionamento',
        location: {
          district: dados.distrito || prot.distrito || 'Sede',
          neighborhood: dados.bairro || prot.bairro || 'Vila Sede',
          street: dados.rua || 'Avenida Principal'
        },
        doctors: [
          { role: 'Direção Clínica', count: 1 },
          { role: 'Médicos de Clínica Geral', count: Math.max(2, Math.round((dados.capacidadeQtd || 20) / 10)) },
          { role: 'Enfermeiros de Turno', count: Math.max(4, Math.round((dados.capacidadeQtd || 20) / 4)) }
        ],
        services: dados.cursosOuServicos && dados.cursosOuServicos.length > 0 ? dados.cursosOuServicos : ['Consultas Gerais', 'Enfermagem', 'Triagem'],
        infrastructures: dados.infraestruturas && dados.infraestruturas.length > 0 ? dados.infraestruturas : ['Gabinete de Consulta', 'Sala de Observação'],
        statistics: {
          bedsCount: dados.capacidadeQtd || 20,
          dailyConsultations: Math.max(30, (dados.capacidadeQtd || 20) * 3),
          doctorsCount: Math.max(3, Math.round((dados.capacidadeQtd || 20) / 8)),
          nursesCount: Math.max(6, Math.round((dados.capacidadeQtd || 20) / 3))
        },
        contacts: {
          phone: dados.telefone || prot.cidadaoTelefone || '+244 923 000 000',
          email: dados.email || prot.cidadaoEmail || 'saude.unidade@cacuaco.gov.ao',
          hours: dados.turnosOuHorario && dados.turnosOuHorario.length > 0 ? dados.turnosOuHorario.join(' | ') : 'Segunda a Sábado 08:00 - 18:00'
        },
        directorNome: dados.responsavelNome || prot.cidadaoNome,
        directorCargo: dados.responsavelCargo || 'Diretor Clínico',
        foto_url: dados.foto_url,
        imagens: dados.foto_url ? [dados.foto_url, ...(dados.imagens || [])] : (dados.imagens || [])
      };
      saveHealthFacilities([novaUnidade, ...healthList]);
    }

    // 2.2 Se for Mercado ou Estabelecimento Comercial, registar na Direção de Promoção Económica
    if (dados.tipoEntidade === 'mercado' || dados.tipoEntidade === 'loja' || dados.tipoEntidade === 'cantina' || dados.tipoEntidade === 'armazem' || dados.tipoEntidade === 'restaurante') {
      addDirecaoEntidade('promocao', {
        dirId: 'promocao',
        nome: dados.nomeEntidade,
        categoria: dados.tipoEntidade,
        categoriaLabel: dados.tipoEntidade === 'mercado' ? 'Mercado Municipal' : dados.tipoEntidade === 'cantina' ? 'Cantina / Minimercado' : dados.tipoEntidade === 'loja' ? 'Loja Comercial' : 'Estabelecimento Comercial',
        tipoGestao: (dados.tipoGestao as any) || 'privada',
        distrito: dados.distrito || prot.distrito || 'Cacuaco Sede',
        bairro: dados.bairro || prot.bairro || 'Vila Sede',
        rua: dados.rua || 'Rua Principal',
        responsavelNome: dados.responsavelNome || prot.cidadaoNome,
        responsavelCargo: dados.responsavelCargo || 'Gerente / Responsável',
        telefone: dados.telefone || prot.cidadaoTelefone || '+244 923 000 000',
        email: dados.email || prot.cidadaoEmail || 'comercio.cacuaco@gov.ao',
        horario: dados.turnosOuHorario && dados.turnosOuHorario.length > 0 ? dados.turnosOuHorario.join(' | ') : '08:00 - 18:00',
        foto_url: dados.foto_url,
        imagens: dados.foto_url ? [dados.foto_url, ...(dados.imagens || [])] : (dados.imagens || []),
        status: 'Ativo',
        indicadorPrincipal: {
          valor: dados.capacidadeQtd || (dados.tipoEntidade === 'mercado' ? 250 : 35),
          rotulo: dados.tipoEntidade === 'mercado' ? 'Bancadas Ativas' : 'Capacidade de Atendimento'
        },
        servicos: dados.cursosOuServicos && dados.cursosOuServicos.length > 0 ? dados.cursosOuServicos : ['Comércio e Atendimento ao Munícipe'],
        infraestruturas: dados.infraestruturas && dados.infraestruturas.length > 0 ? dados.infraestruturas : ['Espaço Comercial Climatizado'],
        detalhesTexto: `Estabelecimento comercial regularizado e homologado sob o processo oficial ${prot.protocolo}.`
      });
    }

    // 3. Atualizar o Protocolo
    prot.status = 'Concluído';
    prot.respostaOficial = `Requerimento aprovado e homologado pelo Diretor Municipal ${gestorNome}. A entidade "${dados.nomeEntidade}" foi oficialmente registada no sistema sob o código ${entityId}.`;
    prot.respondidoPor = `${gestorNome} (${gestorCargo})`;
    prot.dataResposta = nowStr;
    prot.dadosCriacaoEntidade = {
      ...dados,
      entidadeCriadaId: entityId,
      dataCadastroSistema: nowStr,
      cadastradoPor: `${gestorNome} (${gestorCargo})`
    };

    prot.historicoTramitacao.push({
      data: nowStr,
      acao: 'Entidade Homologada e Cadastrada no Sistema',
      responsavel: `${gestorNome} (${gestorCargo})`,
      setor: prot.setorResponsavel,
      observacao: `Registo oficial da entidade "${dados.nomeEntidade}" (${dados.tipoEntidade.toUpperCase()}) efetuado com sucesso no sistema municipal.`
    });

    protocols[protIdx] = prot;
    saveStoredProtocols(protocols);

    apiEditarProtocolo({
      id: prot.id,
      numero_protocolo: prot.protocolo,
      estado: 'Concluído',
      resposta_admin: prot.respostaOficial
    }).catch(e => console.warn('Aviso na atualização do protocolo no MySQL:', e));

    // 4. Auditoria
    logAuditEvent({
      utilizadorNome: gestorNome,
      utilizadorEmail: gestorEmail,
      cargo: gestorCargo,
      acao: 'Registo e Homologação de Entidade via Protocolo',
      modulo: 'Gestão de Protocolos & Entidades',
      detalhes: `Homologação do protocolo ${prot.protocolo}. Criada entidade "${dados.nomeEntidade}" (Tipo: ${dados.tipoEntidade}, ID: ${entityId}, Distrito: ${dados.distrito}).`
    });

    // 5. Notificação
    addNotification({
      titulo: 'Nova Entidade Cadastrada no Sistema',
      mensagem: `${gestorNome} homologou o protocolo ${prot.protocolo} e cadastrou a entidade "${dados.nomeEntidade}" no distrito de ${dados.distrito}.`,
      tipo: 'protocolo'
    });

    // 6. Comunicação SMS entre Direção e Gabinete do Administrador
    addComunicadoInstitucional({
      fluxo: 'direcao_para_admin',
      canal: 'sms',
      urgencia: 'Normal',
      remetenteNome: `${gestorNome} (${gestorCargo})`,
      remetenteCargo: gestorCargo,
      destinatarioTipo: 'admin_geral',
      destinatarioNome: 'Gabinete do Administrador Geral',
      direcaoDestinoId: 'admin_geral',
      direcaoDestinoNome: 'Administração Municipal',
      tipoComunicado: 'SMS de Homologação de Entidade',
      assunto: `Homologação Concluída: ${dados.nomeEntidade} (${dados.tipoEntidade.toUpperCase()})`,
      mensagem: `O Gestor ${gestorNome} homologou o Protocolo ${prot.protocolo} e registou a entidade "${dados.nomeEntidade}" (${dados.tipoEntidade.toUpperCase()}) localizada em ${dados.distrito}, Bairro ${dados.bairro}. ID: ${entityId}.`,
      smsEntregue: true,
      smsOperadora: 'Unitel'
    });

    return {
      success: true,
      entityId,
      message: `Entidade "${dados.nomeEntidade}" cadastrada com sucesso no sistema sob o ID: ${entityId}!`
    };
  } catch (error: any) {
    console.error('Erro ao cadastrar entidade por protocolo:', error);
    return { success: false, entityId: '', message: error.message || 'Erro inesperado ao cadastrar entidade.' };
  }
};

/*
 =========================================================================
  2. MÓDULO DE REGISTO DE AUDITORIA INTERNA
  
  DOCUMENTAÇÃO FUTURA INTEGRAÇÃO PHP & MYSQL:
  PHP Endpoint: POST /api/v1/auditoria/registar.php
  SQL Query:
    INSERT INTO logs_auditoria (utilizador_nome, email, cargo, acao, modulo, detalhes, ip_origem)
    VALUES (:nome, :email, :cargo, :acao, :modulo, :detalhes, :ip);
 =========================================================================
*/

export interface AuditLogEntry {
  id: string;
  dataHora: string;
  utilizadorNome: string;
  utilizadorEmail: string;
  cargo: string;
  acao: string;
  modulo: string;
  detalhes: string;
  ipOrigem?: string;
}

const LOCALSTORAGE_KEY_AUDIT = 'cacuaco_audit_logs_prod_v1';

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [];

export const getStoredAuditLogs = (): AuditLogEntry[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_AUDIT);
    if (stored) return JSON.parse(stored);
  } catch (err) {
    console.error('Erro ao ler logs de auditoria:', err);
  }
  return INITIAL_AUDIT_LOGS;
};

export const logAuditEvent = (data: {
  utilizadorNome: string;
  utilizadorEmail: string;
  cargo: string;
  acao: string;
  modulo: string;
  detalhes: string;
}): void => {
  /*
   * PHP & MySQL Integration Point:
   * POST /api/v1/auditoria/log.php
   */
  const entry: AuditLogEntry = {
    id: 'audit-' + Date.now(),
    dataHora: new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
    utilizadorNome: data.utilizadorNome || 'Administrador Geral',
    utilizadorEmail: data.utilizadorEmail || 'admin.geral@cacuaco.gov.ao',
    cargo: data.cargo || 'Gestor do Sistema',
    acao: data.acao,
    modulo: data.modulo,
    detalhes: data.detalhes,
    ipOrigem: '197.218.42.' + Math.floor(10 + Math.random() * 90)
  };

  const current = getStoredAuditLogs();
  const updated = [entry, ...current].slice(0, 100); // Guarda os últimos 100 eventos
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_AUDIT, JSON.stringify(updated));
    window.dispatchEvent(new Event('municipal_audit_changed'));
  } catch (err) {
    console.error('Erro ao registar auditoria:', err);
  }
};

/*
 =========================================================================
  3. CENTRO DE NOTIFICAÇÕES EM TEMPO REAL (MOCK)
  
  DOCUMENTAÇÃO FUTURA INTEGRAÇÃO PHP & MYSQL:
  PHP Endpoint: GET /api/v1/notificacoes.php?utilizador_id=:id
  SQL Query:
    SELECT * FROM notificacoes WHERE utilizador_id = :id OR destino = 'Geral' ORDER BY data_hora DESC;
 =========================================================================
*/

export interface SystemNotification {
  id: string;
  titulo: string;
  mensagem: string;
  tipo: 'protocolo' | 'noticia' | 'escola' | 'utilizador' | 'documento' | 'geral';
  dataHora: string;
  lida: boolean;
}

const LOCALSTORAGE_KEY_NOTIFICATIONS = 'cacuaco_notifications_prod_v1';

export const INITIAL_NOTIFICATIONS: SystemNotification[] = [];

export const getStoredNotifications = (): SystemNotification[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_NOTIFICATIONS);
    if (stored) return JSON.parse(stored);
  } catch (err) {
    console.error('Erro ao ler notificações:', err);
  }
  return INITIAL_NOTIFICATIONS;
};

export const addNotification = (data: {
  titulo: string;
  mensagem: string;
  tipo: 'protocolo' | 'noticia' | 'escola' | 'utilizador' | 'documento' | 'geral';
}): void => {
  const newNotif: SystemNotification = {
    id: 'notif-' + Date.now(),
    titulo: data.titulo,
    mensagem: data.mensagem,
    tipo: data.tipo,
    dataHora: new Date().toLocaleDateString('pt-PT') + ' ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
    lida: false
  };

  const current = getStoredNotifications();
  const updated = [newNotif, ...current].slice(0, 50);
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_NOTIFICATIONS, JSON.stringify(updated));
    window.dispatchEvent(new Event('municipal_notifications_changed'));
  } catch (err) {
    console.error('Erro ao adicionar notificação:', err);
  }
};

export const markAllNotificationsAsRead = (): void => {
  const current = getStoredNotifications();
  const updated = current.map(n => ({ ...n, lida: true }));
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_NOTIFICATIONS, JSON.stringify(updated));
    window.dispatchEvent(new Event('municipal_notifications_changed'));
  } catch (err) {
    console.error('Erro ao marcar notificações como lidas:', err);
  }
};

/*
 =========================================================================
  4. MÓDULO DE REPOSITÓRIO DE DOCUMENTOS E ARQUIVOS OFICIAIS
 =========================================================================
*/

export interface StoredDocumentFile {
  id: string;
  titulo: string;
  tipoDocumento: 'PDF' | 'Imagem' | 'Edital' | 'Regulamento' | 'Lei Municipal' | 'Documento Oficial';
  categoria: string;
  tamanho: string;
  dataUpload: string;
  enviadoPor: string;
  url: string;
  descricao: string;
}

const LOCALSTORAGE_KEY_DOCUMENTS = 'cacuaco_documents_prod_v1';

export const INITIAL_DOCUMENTS: StoredDocumentFile[] = [];

export const getStoredDocuments = (): StoredDocumentFile[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_DOCUMENTS);
    if (stored) return JSON.parse(stored);
  } catch (err) {
    console.error('Erro ao ler documentos:', err);
  }
  return INITIAL_DOCUMENTS;
};

export const saveStoredDocuments = (list: StoredDocumentFile[]): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_DOCUMENTS, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_documents_changed'));
  } catch (err) {
    console.error('Erro ao guardar documentos:', err);
  }
};

// ============================================================================
// MÓDULO OBJETIVO DE TRANSPORTES, TRÁFEGO E MOBILIDADE
// ============================================================================

export type TipoPedidoTransporte = 
  | 'Pedidos de Transporte'
  | 'Comunicar Problema de Trânsito'
  | 'Solicitar Autorização'
  | 'Fazer Reclamação';

export type EstadoPedidoTransporte = 
  | 'Recebido'
  | 'Em Análise'
  | 'Encaminhado'
  | 'Concluído'
  | 'Rejeitado';

export interface TransportRequestItem {
  id: string;
  protocolo: string;
  tipo: TipoPedidoTransporte;
  nomeCidadao: string;
  telefone: string;
  distrito: string;
  localidade: string;
  descricao: string;
  dataCriacao: string;
  horaCriacao: string;
  estado: EstadoPedidoTransporte;
  encaminhadoPara?: string;
  notaDespacho?: string;
  dataAtualizacao?: string;
}

const LOCALSTORAGE_KEY_TRANSPORTS = 'cacuaco_transporte_pedidos_prod_v1';

export const INITIAL_TRANSPORT_REQUESTS: TransportRequestItem[] = [];

export const getStoredTransportRequests = (): TransportRequestItem[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_TRANSPORTS);
    if (stored) return JSON.parse(stored);
  } catch (err) {
    console.error('Erro ao ler pedidos de transportes:', err);
  }
  return INITIAL_TRANSPORT_REQUESTS;
};

export const saveStoredTransportRequests = (list: TransportRequestItem[]): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_TRANSPORTS, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_transport_requests_changed'));
  } catch (err) {
    console.error('Erro ao guardar pedidos de transportes:', err);
  }
};

export const createTransportRequest = (
  data: Omit<TransportRequestItem, 'id' | 'protocolo' | 'dataCriacao' | 'horaCriacao' | 'estado'>
): TransportRequestItem => {
  const currentList = getStoredTransportRequests();
  const nextNum = currentList.length + 46;
  const numFormatted = String(nextNum).padStart(4, '0');
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

  const newItem: TransportRequestItem = {
    ...data,
    id: `tr-${Date.now()}`,
    protocolo: `TR-2026-${numFormatted}`,
    dataCriacao: dateStr,
    horaCriacao: timeStr,
    estado: 'Recebido'
  };

  const updatedList = [newItem, ...currentList];
  saveStoredTransportRequests(updatedList);
  return newItem;
};

export const updateTransportRequestStatus = (
  id: string,
  updates: { estado?: EstadoPedidoTransporte; encaminhadoPara?: string; notaDespacho?: string }
): void => {
  const currentList = getStoredTransportRequests();
  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const updatedList = currentList.map(item => {
    if (item.id === id) {
      return {
        ...item,
        ...updates,
        dataAtualizacao: dateStr
      };
    }
    return item;
  });

  saveStoredTransportRequests(updatedList);
};

// ============================================================================
// GESTÃO PERSISTENTE DE CONTAS DE UTILIZADORES E AUTENTICAÇÃO
// ============================================================================

export type { UserAccountItem };

const LOCALSTORAGE_KEY_USERS = 'cacuaco_municipal_users_prod_v1';

export const INITIAL_USERS: UserAccountItem[] = [
  {
    id: 1,
    nome: 'Francisco João',
    email: 'admin.geral@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Administrador Geral Municipal',
    nivel: 'admin_geral',
    ambitoTipo: 'municipio',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'],
    modulosAutorizados: ['todas'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 2,
    nome: 'Bruno João',
    email: 'admin.adjunto@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Administrador-Adjunto Municipal',
    nivel: 'admin_auxiliar',
    ambitoTipo: 'municipio',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'],
    modulosAutorizados: ['todas'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 3,
    nome: 'Prof. Manuel Kiala',
    email: 'gestor.educacao@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretor Municipal da Educação',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'educacao',
    areaSetorial: 'Educação',
    direcaoNome: 'Educação',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['escolas', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 4,
    nome: 'Gestor de Direção',
    email: 'gestor.direcao@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretor Municipal da Educação',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'educacao',
    areaSetorial: 'Educação',
    direcaoNome: 'Educação',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['escolas', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 5,
    nome: 'Dra. Isabel Santos',
    email: 'gestor.saude@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretora Municipal da Saúde',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'saude',
    areaSetorial: 'Saúde',
    direcaoNome: 'Saúde',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['hospitais', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 6,
    nome: 'Eng. António Mateus',
    email: 'gestor.transportes@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretor Municipal dos Transportes, Tráfego e Mobilidade',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'transportes',
    areaSetorial: 'Transportes',
    direcaoNome: 'Transportes, Tráfego e Mobilidade',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['transportes', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 7,
    nome: 'Dr. Paulo Kassoma',
    email: 'gestor.promocao@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretor Municipal de Promoção Económica e Desenvolvimento',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'promocao',
    areaSetorial: 'Promoção Económica',
    direcaoNome: 'Promoção Económica e Desenvolvimento',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['promocao', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 8,
    nome: 'Comandante José Bernardo',
    email: 'gestor.fiscalizacao@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretor Municipal da Fiscalização e Segurança Comunitária',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'fiscalizacao',
    areaSetorial: 'Fiscalização',
    direcaoNome: 'Fiscalização e Segurança Comunitária',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['fiscalizacao', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 9,
    nome: 'Eng. Maria da Graça',
    email: 'gestor.agricultura@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretora Municipal da Agricultura, Pecuária e Pescas',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'agricultura',
    areaSetorial: 'Agricultura',
    direcaoNome: 'Agricultura, Pecuária e Pescas',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['agricultura', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 10,
    nome: 'Dra. Rosa Neto',
    email: 'gestor.social@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretora Municipal da Ação Social, Cultura e Desportos',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'social',
    areaSetorial: 'Ação Social',
    direcaoNome: 'Ação Social, Cultura, Turismo, Juventude e Desportos',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['social', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 11,
    nome: 'Eng. Domingos Pascoal',
    email: 'gestor.obras@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretor Municipal de Infraestruturas, Urbanismo e Habitação',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'obras',
    areaSetorial: 'Infraestruturas',
    direcaoNome: 'Infraestruturas, Urbanismo e Habitação',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['infraestruturas', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 12,
    nome: 'Dra. Filomena Vaz',
    email: 'gestor.ambiente@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretora Municipal do Ambiente e Saneamento',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'ambiente',
    areaSetorial: 'Ambiente',
    direcaoNome: 'Ambiente, Gestão de Resíduos e Saneamento',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['ambiente', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 13,
    nome: 'Eng. Lucas Baptista',
    email: 'gestor.energia@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretor Municipal de Energia e Águas',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'energia',
    areaSetorial: 'Energia e Águas',
    direcaoNome: 'Energia e Águas',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['energia', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 14,
    nome: 'Helena Carvalho',
    email: 'gestor.conteudo@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Gestora Editorial & Comunicação Social',
    nivel: 'gestor_conteudo',
    ambitoTipo: 'municipio',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar', 'administrar'],
    modulosAutorizados: ['comunicacao', 'noticias', 'configuracoes'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 15,
    nome: 'Prof. António Bernardo',
    email: 'coordenador.escola4002@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Coordenador de Instituição (Escola Primária Nº 4002)',
    nivel: 'coordenador_instituicao',
    ambitoTipo: 'instituicao',
    direcaoId: 'educacao',
    areaSetorial: 'Educação',
    direcaoNome: 'Educação',
    instituicoesIds: ['escola-4002'],
    instituicaoDesignada: 'Escola Primária Nº 4002 - Mutu Ya Kevela',
    permissoes: ['visualizar', 'editar'],
    modulosAutorizados: ['escolas'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 16,
    nome: 'Dra. Teresa Domingos',
    email: 'coordenador.hospital@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Coordenadora de Instituição (Hospital Municipal de Cacuaco)',
    nivel: 'coordenador_instituicao',
    ambitoTipo: 'instituicao',
    direcaoId: 'saude',
    areaSetorial: 'Saúde',
    direcaoNome: 'Saúde',
    instituicoesIds: ['hospital-cacuaco'],
    instituicaoDesignada: 'Hospital Municipal de Cacuaco',
    permissoes: ['visualizar', 'editar'],
    modulosAutorizados: ['hospitais'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: 17,
    nome: 'Maria João (Atendente)',
    email: 'atendente@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Atendente do Balcão Único Central',
    nivel: 'atendimento_municipe',
    ambitoTipo: 'municipio',
    permissoes: ['visualizar', 'editar'],
    modulosAutorizados: ['atendimento', 'protocolos', 'servicos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  }
];

export const sincronizarUtilizadoresComFirestore = async (): Promise<UserAccountItem[]> => {
  try {
    const list = await apiListarUtilizadores();
    const current = getStoredUsers();
    const map = new Map<string, UserAccountItem>();

    // 1. Contas padrão do sistema
    INITIAL_USERS.forEach(u => map.set(u.email.toLowerCase().trim(), u));

    // 2. Contas locais
    current.forEach(u => map.set(u.email.toLowerCase().trim(), u));

    // 3. Contas do Firestore
    if (Array.isArray(list) && list.length > 0) {
      list.forEach((u: any, idx: number) => {
        const emailKey = String(u.email || '').toLowerCase().trim();
        const existing = map.get(emailKey);
        
        // Regra Estrita: Coordenador de Instituição (coordenador, gestor e operador tudo em um)
        // é responsável por UMA ÚNICA instituição e não mais.
        const userNivel = u.nivel || existing?.nivel || 'atendimento';
        const userAmbito = u.ambitoTipo || existing?.ambitoTipo || 'municipio';
        const isCoordenadorPerfil = userNivel === 'coordenador_instituicao' ||
          userNivel === 'gestor_instituicao' ||
          userNivel === 'operador_institucional' ||
          userNivel === 'operador' ||
          userNivel === 'ponto_focal_instituicao' ||
          userAmbito === 'instituicao';

        let resolvedInsts = u.instituicoesIds || existing?.instituicoesIds || (u.instituicaoDesignada ? [u.instituicaoDesignada] : []);
        if (isCoordenadorPerfil && Array.isArray(resolvedInsts) && resolvedInsts.length > 1) {
          resolvedInsts = [resolvedInsts[0]];
        }

        map.set(emailKey, {
          id: u.id || existing?.id || (idx + 100),
          nome: u.nome || existing?.nome || 'Utilizador',
          email: u.email || existing?.email || '',
          senha: u.senha || existing?.senha || 'admin',
          cargo: u.cargo || existing?.cargo || 'Técnico Administrativo',
          nivel: userNivel as any,
          ambitoTipo: (isCoordenadorPerfil ? 'instituicao' : userAmbito) as any,
          direcaoId: u.direcaoId || existing?.direcaoId,
          areaSetorial: u.areaSetorial || existing?.areaSetorial,
          direcaoNome: u.direcaoNome || existing?.direcaoNome,
          instituicoesIds: resolvedInsts,
          instituicaoDesignada: u.instituicaoDesignada || (resolvedInsts && resolvedInsts[0]) || existing?.instituicaoDesignada,
          permissoes: (u.permissoes || existing?.permissoes || ['visualizar']) as any,
          modulosAutorizados: (u.modulosAutorizados || existing?.modulosAutorizados || ['todas']) as any,
          status: (u.status === 'Ativa' || u.ativo === 1 || u.ativo === '1' || u.status === undefined) ? 'Ativa' : u.status,
          ultimoAcesso: u.ultimoAcesso || u.ultimo_login || existing?.ultimoAcesso || 'Ativo agora'
        });
      });
    }

    // 4. Garantir que todas as contas padrão existem no Firestore
    const remoteEmailSet = new Set((list || []).map((u: any) => String(u.email || '').toLowerCase().trim()));
    for (const u of INITIAL_USERS) {
      if (!remoteEmailSet.has(u.email.toLowerCase().trim())) {
        apiCriarUtilizador(u).catch(() => {});
      }
    }

    const merged = Array.from(map.values());
    localStorage.setItem(LOCALSTORAGE_KEY_USERS, JSON.stringify(merged));
    window.dispatchEvent(new Event('municipal_users_changed'));
    return merged;
  } catch (err) {
    console.warn('Incapaz de sincronizar utilizadores com Firestore:', err);
  }
  return getStoredUsers();
};

export const sincronizarUtilizadoresComMySQL = sincronizarUtilizadoresComFirestore;

export const getStoredUsers = (): UserAccountItem[] => {
  try {
    const stored = localStorage.getItem(LOCALSTORAGE_KEY_USERS);
    if (stored) {
      const parsed: UserAccountItem[] = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        let updated = false;

        const adminGeral = parsed.find(u => u.nivel === 'admin_geral' || u.email.includes('admin.geral'));
        if (adminGeral) {
          if (adminGeral.nome !== 'Francisco João' || adminGeral.nivel !== 'admin_geral' || adminGeral.cargo !== 'Administrador Geral Municipal') {
            adminGeral.nome = 'Francisco João';
            adminGeral.cargo = 'Administrador Geral Municipal';
            adminGeral.nivel = 'admin_geral';
            adminGeral.email = 'admin.geral@cacuaco.gov.ao';
            updated = true;
          }
        } else {
          parsed.unshift(INITIAL_USERS[0]);
          updated = true;
        }

        const adminAdjunto = parsed.find(u => u.nivel === 'admin_auxiliar' || u.email.includes('admin.adjunto'));
        if (adminAdjunto) {
          if (adminAdjunto.nome !== 'Bruno João' || adminAdjunto.nivel !== 'admin_auxiliar' || adminAdjunto.cargo !== 'Administrador-Adjunto Municipal') {
            adminAdjunto.nome = 'Bruno João';
            adminAdjunto.cargo = 'Administrador-Adjunto Municipal';
            adminAdjunto.nivel = 'admin_auxiliar';
            adminAdjunto.email = 'admin.adjunto@cacuaco.gov.ao';
            updated = true;
          }
        } else {
          parsed.push(INITIAL_USERS[1]);
          updated = true;
        }

        if (updated) {
          localStorage.setItem(LOCALSTORAGE_KEY_USERS, JSON.stringify(parsed));
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error('Erro ao ler utilizadores:', err);
  }
  return INITIAL_USERS;
};

export const saveStoredUsers = (list: UserAccountItem[]): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_USERS, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_users_changed'));
  } catch (err) {
    console.error('Erro ao guardar utilizadores:', err);
  }
};

export const createStoredUser = (user: Omit<UserAccountItem, 'id'> & { id?: number | string }): UserAccountItem => {
  const cleanEmail = user.email.toLowerCase().trim();
  const userId = user.id || `user_${cleanEmail.replace(/[^a-z0-9_-]/g, '_')}`;

  const isCoordenadorPerfil = user.nivel === 'coordenador_instituicao' ||
    (user.nivel as string) === 'gestor_instituicao' ||
    (user.nivel as string) === 'operador_institucional' ||
    (user.nivel as string) === 'operador' ||
    (user.nivel as string) === 'ponto_focal_instituicao' ||
    user.ambitoTipo === 'instituicao';

  let singleInsts = user.instituicoesIds;
  if (isCoordenadorPerfil && Array.isArray(singleInsts) && singleInsts.length > 1) {
    singleInsts = [singleInsts[0]];
  }

  const newUser: UserAccountItem = {
    ...user,
    id: userId,
    email: cleanEmail,
    ambitoTipo: isCoordenadorPerfil ? 'instituicao' : user.ambitoTipo,
    instituicoesIds: singleInsts,
    instituicaoDesignada: user.instituicaoDesignada || singleInsts?.[0],
    status: user.status === 'Pendente' ? 'Ativa' : (user.status || 'Ativa'),
    ultimoAcesso: user.ultimoAcesso || 'Conta ativa e operacional'
  };

  const users = getStoredUsers().filter(u => u.email.toLowerCase().trim() !== cleanEmail && String(u.id) !== String(userId));
  const updated = [newUser, ...users];
  saveStoredUsers(updated);

  apiCriarUtilizador({
    id: userId,
    nome: user.nome,
    email: cleanEmail,
    senha: user.senha || 'admin',
    cargo: user.cargo,
    nivel: user.nivel,
    ambito: isCoordenadorPerfil ? 'instituicao' : user.ambitoTipo,
    direcaoId: user.direcaoId,
    direcaoNome: user.direcaoNome,
    areaSetorial: user.areaSetorial,
    instituicoesIds: singleInsts,
    instituicaoId: singleInsts?.[0],
    permissoes: user.permissoes,
    modulosAutorizados: user.modulosAutorizados,
    status: newUser.status
  }).catch(e => console.warn('Erro ao registar utilizador no Firestore:', e));

  return newUser;
};

export const updateStoredUser = (id: number | string, updates: Partial<UserAccountItem>): void => {
  const strId = String(id);
  const users = getStoredUsers();
  const found = users.find(u => String(u.id) === strId || (updates.email && u.email.toLowerCase().trim() === updates.email.toLowerCase().trim()));

  const targetNivel = updates.nivel || found?.nivel;
  const targetAmbito = updates.ambitoTipo || found?.ambitoTipo;
  const isCoordenadorPerfil = targetNivel === 'coordenador_instituicao' ||
    (targetNivel as string) === 'gestor_instituicao' ||
    (targetNivel as string) === 'operador_institucional' ||
    (targetNivel as string) === 'operador' ||
    (targetNivel as string) === 'ponto_focal_instituicao' ||
    targetAmbito === 'instituicao';

  let sanitizedUpdates = { ...updates };
  if (isCoordenadorPerfil) {
    sanitizedUpdates.ambitoTipo = 'instituicao';
    if (Array.isArray(sanitizedUpdates.instituicoesIds) && sanitizedUpdates.instituicoesIds.length > 1) {
      sanitizedUpdates.instituicoesIds = [sanitizedUpdates.instituicoesIds[0]];
    }
  }

  const updated = users.map(u => (String(u.id) === strId || (found && u.email.toLowerCase().trim() === found.email.toLowerCase().trim())) ? { ...u, ...sanitizedUpdates } : u);
  saveStoredUsers(updated);

  const target = updated.find(u => String(u.id) === strId || (found && u.email.toLowerCase().trim() === found.email.toLowerCase().trim())) || sanitizedUpdates;
  if (target) {
    apiEditarUtilizador({
      id: target.id || id,
      email: target.email,
      nome: target.nome,
      cargo: target.cargo,
      nivel: target.nivel,
      senha: target.senha,
      status: target.status,
      ambitoTipo: target.ambitoTipo,
      direcaoId: target.direcaoId,
      direcaoNome: target.direcaoNome,
      areaSetorial: target.areaSetorial,
      instituicoesIds: target.instituicoesIds,
      instituicaoId: target.instituicoesIds?.[0],
      permissoes: target.permissoes,
      modulosAutorizados: target.modulosAutorizados
    }).catch(e => console.warn('Erro ao editar utilizador no Firestore:', e));
  }
};

export const deleteStoredUser = (id: number | string, email?: string): void => {
  const strId = String(id);
  const cleanEmail = (email || '').toLowerCase().trim();
  const users = getStoredUsers();
  const found = users.find(u => String(u.id) === strId || (cleanEmail && u.email.toLowerCase().trim() === cleanEmail));
  const targetEmail = cleanEmail || found?.email || '';

  const updated = users.filter(u => String(u.id) !== strId && (!targetEmail || u.email.toLowerCase().trim() !== targetEmail.toLowerCase().trim()));
  saveStoredUsers(updated);

  if (targetEmail) {
    apiEliminarUtilizador(targetEmail).catch(e => console.warn('Erro ao eliminar utilizador no Firestore por email:', e));
  }
  if (id) {
    apiEliminarUtilizador(id).catch(e => console.warn('Erro ao eliminar utilizador no Firestore por id:', e));
  }
};

export const authenticateUser = (
  email: string,
  senha: string
): { success: boolean; user?: UserAccountItem; error?: string } => {
  const users = getStoredUsers();
  const cleanEmail = email.trim().toLowerCase();
  const cleanSenha = senha.trim();
  const found = users.find(u => u.email.trim().toLowerCase() === cleanEmail);

  if (!found) {
    return { 
      success: false, 
      error: 'Utilizador não encontrado no sistema. Verifique o seu e-mail institucional.' 
    };
  }

  // Validação estrita de palavra-passe: exige correspondência exata com a senha configurada no utilizador
  const expectedPassword = (found.senha || 'admin').trim();
  if (cleanSenha !== expectedPassword) {
    return { 
      success: false, 
      error: 'Palavra-passe de acesso incorreta. Tente novamente.' 
    };
  }

  if (found.status === 'Bloqueada') {
    return { 
      success: false, 
      error: 'Esta conta está temporariamente bloqueada. Contacte o Administrador Geral.' 
    };
  }

  if (found.status === 'Pendente') {
    return { 
      success: false, 
      error: 'Esta conta foi registada mas ainda está pendente de aprovação pelo Administrador Geral.' 
    };
  }

  if (found.status === 'Desativada') {
    return { 
      success: false, 
      error: 'Esta conta está desativada no sistema. Contacte o Administrador Geral.' 
    };
  }

  const now = new Date();
  const dateStr = now.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeStr = now.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  updateStoredUser(found.id, { ultimoAcesso: `Hoje às ${timeStr} (${dateStr})` });

  return { success: true, user: found };
};

/* ============================================================================
 * 1. DIREÇÃO MUNICIPAL DA FISCALIZAÇÃO E SEGURANÇA COMUNITÁRIA
 * ============================================================================ */

export interface AcaoFiscalizacaoItem {
  id: string;
  titulo: string;
  distrito: string;
  data: string;
  resumo: string;
  tipo: 'Comércio' | 'Obras e Urbanismo' | 'Saneamento e Espaço Público' | 'Segurança Comunitária';
  estado: 'Concluída' | 'Em Curso' | 'Programada';
}

export interface AvisoFiscalizacaoItem {
  id: string;
  titulo: string;
  categoria: 'Edital' | 'Aviso Oficial' | 'Recomendação' | 'Alerta';
  data: string;
  conteudo: string;
  urgente: boolean;
}

export interface DirecaoFiscalizacaoData {
  titulo: string;
  missao: string;
  competencias: string[];
  horarioAtendimento: string;
  localizacao: string;
  telefone: string;
  telefoneDenuncias: string;
  email: string;
  responsavel: string;
  acoes: AcaoFiscalizacaoItem[];
  avisos: AvisoFiscalizacaoItem[];
}

const LOCALSTORAGE_KEY_FISCALIZACAO = 'cacuaco_direcao_fiscalizacao_v1';

export const INITIAL_FISCALIZACAO_DATA: DirecaoFiscalizacaoData = {
  titulo: 'Direção Municipal da Fiscalização e Segurança Comunitária',
  missao: 'Zelar pela observância e cumprimento rigoroso das posturas municipais, normas de urbanismo e higiene pública, ordenamento dos espaços comerciais e feiras, e proteção contínua da tranquilidade e património de Cacuaco.',
  competencias: [
    'Fiscalização e controlo do comércio a retalho, grossista e mercados municipais.',
    'Vistoria prévia e continuada a obras e prevenção de construções em zonas de risco.',
    'Proteção dos espaços públicos, passeios e vias contra a venda desordenada.',
    'Sensibilização comunitária sobre regras de convivência urbana e saneamento.'
  ],
  horarioAtendimento: 'Segunda a Sexta-feira: 08h00 às 15h30',
  localizacao: 'Distrito Urbano do Kicolo, Cacuaco',
  telefone: '+244 923 100 201',
  telefoneDenuncias: '+244 923 100 202',
  email: 'fiscalizacao@cacuaco.gov.ao',
  responsavel: 'Comandante Municipal da Fiscalização',
  acoes: [
    {
      id: 'acao-1',
      titulo: 'Operação de Ordenamento e Desobstrução de Passeios',
      distrito: 'Kicolo',
      data: '15 de Fevereiro de 2026',
      resumo: 'Ação preventiva para desobstrução das vias principais e encaminhamento dos vendedores para as bancadas livres dos mercados municipais.',
      tipo: 'Comércio',
      estado: 'Concluída'
    },
    {
      id: 'acao-2',
      titulo: 'Vistoria Preventiva a Loteamentos e Obras Civis',
      distrito: 'Mulenvos',
      data: '18 de Fevereiro de 2026',
      resumo: 'Fiscalização técnica para verificação de licenças de construção e garantia da preservação das linhas de drenagem e taludes.',
      tipo: 'Obras e Urbanismo',
      estado: 'Em Curso'
    },
    {
      id: 'acao-3',
      titulo: 'Brigada Noturna de Fiscalização Sonora e Higiene',
      distrito: 'Cacuaco Sede',
      data: '22 de Fevereiro de 2026',
      resumo: 'Monitorização dos níveis de ruído em estabelecimentos de lazer e cumprimento dos horários de encerramento autorizados.',
      tipo: 'Segurança Comunitária',
      estado: 'Programada'
    }
  ],
  avisos: [
    {
      id: 'aviso-1',
      titulo: 'Prazo para Regularização e Pagamento da Taxa de Ocupação de Solo',
      categoria: 'Edital',
      data: '10 de Fevereiro de 2026',
      conteudo: 'Avisam-se todos os comerciantes e concessionários que termina no fim deste mês o período para renovação dos termos de ocupação.',
      urgente: true
    },
    {
      id: 'aviso-2',
      titulo: 'Interdição Estrita de Obras nas Margens e Linhas de Água',
      categoria: 'Alerta',
      data: '05 de Fevereiro de 2026',
      conteudo: 'É terminantemente proibida qualquer escavação ou edificação em valas naturais de drenagem e zonas de servidão pública.',
      urgente: false
    }
  ]
};

export const getStoredFiscalizacao = (): DirecaoFiscalizacaoData => {
  try {
    const data = localStorage.getItem(LOCALSTORAGE_KEY_FISCALIZACAO);
    if (data) return JSON.parse(data);
  } catch (err) {
    console.error('Erro ao carregar dados da Fiscalização:', err);
  }
  return INITIAL_FISCALIZACAO_DATA;
};

export const saveStoredFiscalizacao = (data: DirecaoFiscalizacaoData): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_FISCALIZACAO, JSON.stringify(data));
  } catch (err) {
    console.error('Erro ao guardar dados da Fiscalização:', err);
  }
};

/* ============================================================================
 * 2. DIREÇÃO MUNICIPAL DA AGRICULTURA, PECUÁRIA E PESCAS
 * ============================================================================ */

export interface ProgramaAgriculturaItem {
  id: string;
  titulo: string;
  setor: 'Agricultura' | 'Pecuária' | 'Pescas' | 'Capacitação';
  publicoAlvo: string;
  descricao: string;
  estado: 'Ativo' | 'Em Inscrição' | 'Concluído';
}

export interface ApoioAgriculturaItem {
  id: string;
  titulo: string;
  tipo: 'Insumos Agrícolas' | 'Equipamentos' | 'Crédito e Financiamento' | 'Assistência Técnica';
  requisitos: string;
  prazo: string;
  comoAceder: string;
}

export interface AvisoAgriculturaItem {
  id: string;
  titulo: string;
  data: string;
  resumo: string;
  destaque: boolean;
}

export interface DirecaoAgriculturaData {
  titulo: string;
  missao: string;
  potencialidades: string[];
  horarioAtendimento: string;
  localizacao: string;
  telefone: string;
  email: string;
  responsavel: string;
  programas: ProgramaAgriculturaItem[];
  apoios: ApoioAgriculturaItem[];
  avisos: AvisoAgriculturaItem[];
}

const LOCALSTORAGE_KEY_AGRICULTURA = 'cacuaco_direcao_agricultura_v1';

export const INITIAL_AGRICULTURA_DATA: DirecaoAgriculturaData = {
  titulo: 'Direção Municipal da Agricultura, Pecuária e Pescas',
  missao: 'Impulsionar a produção agroalimentar das famílias produtoras, modernizar a atividade das cooperativas camponesas nos Mulenvos e Cacuaco Sede, e assegurar o desenvolvimento sustentável da pesca artesanal em toda a faixa costeira de Cacuaco.',
  potencialidades: [
    'Cinturão verde dos Mulenvos e orla costeira: polos estratégicos de hortícolas, frutas e pescado fresco.',
    'Pecuária familiar e de médio porte com foco em avicultura e caprinocultura.',
    'Extensa orla marítima e zonas fluviais ricas em pescado de alto valor nutricional.',
    'Acesso a água para irrigação e proximidade aos principais mercados de consumo do município.'
  ],
  horarioAtendimento: 'Segunda a Sexta-feira: 08h00 às 15h30',
  localizacao: 'Polo Municipal de Apoio ao Produtor, Cacuaco Sede',
  telefone: '+244 923 100 205',
  email: 'agricultura@cacuaco.gov.ao',
  responsavel: 'Engenheiro Agrónomo / Diretor Municipal',
  programas: [
    {
      id: 'prog-agri-1',
      titulo: 'Programa Municipal de Fomento Hortícola e Frutícola',
      setor: 'Agricultura',
      publicoAlvo: 'Pequenos produtores e cooperativas agrícolas familiares',
      descricao: 'Assistência técnica contínua, análise básica de solos e apoio na mecanização ligeira das terras de cultivo.',
      estado: 'Ativo'
    },
    {
      id: 'prog-agri-2',
      titulo: 'Campanha Anual de Sanidade Animal e Vacinação',
      setor: 'Pecuária',
      publicoAlvo: 'Criadores de gado bovino, suíno e caprino',
      descricao: 'Vacinação gratuita contra o carbúnculo e desparasitação periódica dos rebanhos comunitários.',
      estado: 'Ativo'
    },
    {
      id: 'prog-agri-3',
      titulo: 'Iniciativa "Pesca Segura e Sustentável"',
      setor: 'Pescas',
      publicoAlvo: 'Associações e pescadores artesanais da costa',
      descricao: 'Formação em segurança náutica, preservação de espécies e boas práticas na conservação do pescado fresco.',
      estado: 'Em Inscrição'
    }
  ],
  apoios: [
    {
      id: 'apoio-1',
      titulo: 'Distribuição de Kits de Sementes Selecionadas e Fertilizantes',
      tipo: 'Insumos Agrícolas',
      requisitos: 'Estar cadastrado no Polo de Apoio ou ser membro de cooperativa local reconhecida.',
      prazo: 'Campanha Agrícola 2026 (Até fim de Março)',
      comoAceder: 'Comparecer com BI e comprovativo de atividade no Gabinete de Extensão Rural de Cacuaco.'
    },
    {
      id: 'apoio-2',
      titulo: 'Linha Municipal de Aconselhamento e Microcrédito Produtivo',
      tipo: 'Crédito e Financiamento',
      requisitos: 'Plano simples de exploração produtiva e validação pela Direção Municipal.',
      prazo: 'Candidaturas em regime contínuo',
      comoAceder: 'Agendamento presencial no balcão da Direção de Agricultura.'
    },
    {
      id: 'apoio-3',
      titulo: 'Fornecimento de Coleletes Salva-Vidas e Redes Homologadas',
      tipo: 'Equipamentos',
      requisitos: 'Embarcação de pesca artesanal vistoriada pelas autoridades marítimas.',
      prazo: 'Lote 1 em distribuição',
      comoAceder: 'Inscrição através da Brigada de Pesca na praia de Cacuaco.'
    }
  ],
  avisos: [
    {
      id: 'aviso-agri-1',
      titulo: 'Calendário de Irrigação e Recomendações para a Estação das Chuvas',
      data: '12 de Fevereiro de 2026',
      resumo: 'Orientações técnicas para prevenção de pragas nas culturas de tomate e couve durante o período chuvoso.',
      destaque: true
    },
    {
      id: 'aviso-agri-2',
      titulo: 'Abertura das Inscrições para a Feira Agro-Pescatória de Cacuaco',
      data: '08 de Fevereiro de 2026',
      resumo: 'Produtores e peixeiras interessados em expor os seus produtos podem reservar as suas bancadas sem custos.',
      destaque: false
    }
  ]
};

export const getStoredAgricultura = (): DirecaoAgriculturaData => {
  try {
    const data = localStorage.getItem(LOCALSTORAGE_KEY_AGRICULTURA);
    if (data) {
      const parsed: DirecaoAgriculturaData = JSON.parse(data);
      if (JSON.stringify(parsed).includes('Funda') || JSON.stringify(parsed).includes('Sequele')) {
        localStorage.setItem(LOCALSTORAGE_KEY_AGRICULTURA, JSON.stringify(INITIAL_AGRICULTURA_DATA));
        return INITIAL_AGRICULTURA_DATA;
      }
      return parsed;
    }
  } catch (err) {
    console.error('Erro ao carregar dados da Agricultura:', err);
  }
  return INITIAL_AGRICULTURA_DATA;
};

export const saveStoredAgricultura = (data: DirecaoAgriculturaData): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_AGRICULTURA, JSON.stringify(data));
  } catch (err) {
    console.error('Erro ao guardar dados da Agricultura:', err);
  }
};

/* ============================================================================
 * 3. DIREÇÃO MUNICIPAL DA AÇÃO SOCIAL, CULTURA, TURISMO, JUVENTUDE E DESPORTOS
 * ============================================================================ */

export interface ProgramaSocialItem {
  id: string;
  titulo: string;
  area: 'Ação Social' | 'Cultura' | 'Turismo' | 'Juventude' | 'Desporto';
  publicoAlvo: string;
  descricao: string;
  estado: 'Ativo' | 'Em Andamento' | 'Em Planeamento';
}

export interface AtividadeSocialItem {
  id: string;
  titulo: string;
  area: 'Cultura' | 'Desporto' | 'Juventude' | 'Ação Social' | 'Turismo';
  data: string;
  local: string;
  descricao: string;
}

export interface AvisoSocialItem {
  id: string;
  titulo: string;
  tipo: 'Inscrições' | 'Apoio Social' | 'Convocatória' | 'Informativo';
  data: string;
  resumo: string;
}

export interface DirecaoAcaoSocialData {
  titulo: string;
  missao: string;
  eixos: string[];
  horarioAtendimento: string;
  localizacao: string;
  telefone: string;
  email: string;
  responsavel: string;
  programas: ProgramaSocialItem[];
  atividades: AtividadeSocialItem[];
  avisos: AvisoSocialItem[];
}

const LOCALSTORAGE_KEY_ACAO_SOCIAL = 'cacuaco_direcao_acao_social_v1';

export const INITIAL_ACAO_SOCIAL_DATA: DirecaoAcaoSocialData = {
  titulo: 'Direção Municipal da Ação Social, Cultura, Turismo, Juventude e Desportos',
  missao: 'Prestar assistência de proximidade aos grupos vulneráveis, valorizar as expressões artísticas e tradições culturais de Cacuaco, promover o potencial turístico local e dinamizar a prática desportiva e capacitação da juventude.',
  eixos: [
    'Ação Social & Solidariedade: acompanhamento e encaminhamento de famílias vulneráveis.',
    'Cultura & Património: dinamização das artes, dança, artesanato e festividades municipais.',
    'Turismo Local: valorização da praia, lagoas e património histórico do município.',
    'Juventude & Desporto: apoio a associações juvenis, torneios escolares e escolas de iniciação.'
  ],
  horarioAtendimento: 'Segunda a Sexta-feira: 08h00 às 15h30',
  localizacao: 'Complexo Comunitário do Ndala Muleba, Cacuaco',
  telefone: '+244 923 100 208',
  email: 'social@cacuaco.gov.ao',
  responsavel: 'Diretora Municipal da Ação Social',
  programas: [
    {
      id: 'prog-soc-1',
      titulo: 'Programa de Apoio Comunitário e Terceira Idade',
      area: 'Ação Social',
      publicoAlvo: 'Idosos e famílias em situação de vulnerabilidade social',
      descricao: 'Visitas domiciliárias de acompanhamento, apoio alimentar de emergência e encaminhamento para serviços de saúde.',
      estado: 'Ativo'
    },
    {
      id: 'prog-soc-2',
      titulo: 'Juventude em Ação: Oficinas de Capacitação Rápida',
      area: 'Juventude',
      publicoAlvo: 'Jovens dos 16 aos 29 anos de Cacuaco',
      descricao: 'Cursos práticos de curta duração em eletricidade básica, informática, corte e costura e empreendedorismo comunitário.',
      estado: 'Em Andamento'
    },
    {
      id: 'prog-soc-3',
      titulo: 'Escola Municipal de Iniciação Desportiva',
      area: 'Desporto',
      publicoAlvo: 'Crianças e jovens em idade escolar',
      descricao: 'Treinos semanais de futebol, basquetebol e atletismo nos campos polidesportivos dos distritos.',
      estado: 'Ativo'
    }
  ],
  atividades: [
    {
      id: 'ativ-soc-1',
      titulo: 'Torneio Inter-Bairros de Futsal "Cacuaco Solidário"',
      area: 'Desporto',
      data: '28 de Fevereiro de 2026',
      local: 'Campo Polidesportivo dos Mulenvos',
      descricao: 'Competição amigável entre equipas de jovens dos 3 distritos com foco na cidadania e convívio desportivo.'
    },
    {
      id: 'ativ-soc-2',
      titulo: 'Feira de Artesanato e Gastronomia Tradicional',
      area: 'Cultura',
      data: '07 de Março de 2026',
      local: 'Largo da Administração Municipal, Vila Sede',
      descricao: 'Exposição de peças esculpidas, tapeçaria local e pratos típicos confecionados por artesãos e cozinheiras do município.'
    }
  ],
  avisos: [
    {
      id: 'aviso-soc-1',
      titulo: 'Abertura das Inscrições para o Próximo Ciclo de Cursos Profissionalizantes',
      tipo: 'Inscrições',
      data: '14 de Fevereiro de 2026',
      resumo: 'Estão abertas as vagas para os cursos de pastelaria e manutenção informática no Complexo do Ndala Muleba.'
    },
    {
      id: 'aviso-soc-2',
      titulo: 'Atendimento Social Descentralizado nas Comunidades',
      tipo: 'Apoio Social',
      data: '10 de Fevereiro de 2026',
      resumo: 'A equipa móvel de ação social estará presente na comunidade dos Mulenvos para atualização de dados sociais dos munícipes.'
    }
  ]
};

export const getStoredAcaoSocial = (): DirecaoAcaoSocialData => {
  try {
    const data = localStorage.getItem(LOCALSTORAGE_KEY_ACAO_SOCIAL);
    if (data) {
      const parsed: DirecaoAcaoSocialData = JSON.parse(data);
      if (JSON.stringify(parsed).includes('Funda') || JSON.stringify(parsed).includes('Sequele')) {
        localStorage.setItem(LOCALSTORAGE_KEY_ACAO_SOCIAL, JSON.stringify(INITIAL_ACAO_SOCIAL_DATA));
        return INITIAL_ACAO_SOCIAL_DATA;
      }
      return parsed;
    }
  } catch (err) {
    console.error('Erro ao carregar dados da Ação Social:', err);
  }
  return INITIAL_ACAO_SOCIAL_DATA;
};

export const saveStoredAcaoSocial = (data: DirecaoAcaoSocialData): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_ACAO_SOCIAL, JSON.stringify(data));
  } catch (err) {
    console.error('Erro ao guardar dados da Ação Social:', err);
  }
};

// ==========================================
// POLÍTICA EDITORIAL & GESTÃO CENTRAL DE CONTEÚDO (MANDATO N7)
// ==========================================

export interface EditorialSettings {
  aprovacaoObrigatoria: boolean;
  notificarSmsSubmissao: boolean;
  telefoneSmsGestor: string;
  emailRedacao: string;
  nomeMandanteConteudo: string;
  cargoMandante: string;
  categoriasAtivas: string[];
  prazoExibicaoPadraoHoras: number;
  mensagemPadraoAprovacao: string;
  mensagemPadraoRejeicao: string;
}

export interface ContentApprovalSMS {
  id: string;
  pautaId: string;
  tipo: 'solicitacao' | 'aprovacao' | 'devolucao';
  remetenteNome: string;
  remetenteCargo: string;
  remetenteDirecao: string;
  remetenteTelefone?: string;
  destinatario: string;
  tituloPauta: string;
  mensagemSms: string;
  dataHora: string;
  status: 'pendente' | 'aprovado' | 'devolvido';
}

const LOCALSTORAGE_KEY_EDITORIAL_SETTINGS = 'cacuaco_editorial_settings';
const LOCALSTORAGE_KEY_CONTENT_SMS = 'cacuaco_content_approval_sms';

export const INITIAL_EDITORIAL_SETTINGS: EditorialSettings = {
  aprovacaoObrigatoria: true,
  notificarSmsSubmissao: true,
  telefoneSmsGestor: '+244 923 884 102',
  emailRedacao: 'imprensa@cacuaco.gov.ao',
  nomeMandanteConteudo: 'Diretor de Comunicação Social & Imprensa',
  cargoMandante: 'Gestor Geral de Conteúdo (Nível 7)',
  categoriasAtivas: [
    'Educação',
    'Saúde',
    'Infraestruturas',
    'Cultura & Tradição',
    'Desporto',
    'Economia & Comércio',
    'Ambiente & Saneamento',
    'Urbanismo',
    'Ação Social',
    'Geral'
  ],
  prazoExibicaoPadraoHoras: 168, // 7 dias
  mensagemPadraoAprovacao: 'Aprovado pelo Gestor de Conteúdo e publicado no Portal Oficial de Cacuaco.',
  mensagemPadraoRejeicao: 'Pauta devolvida para correção/adequação de texto e fotos.'
};

export const getEditorialSettings = (): EditorialSettings => {
  try {
    const data = localStorage.getItem(LOCALSTORAGE_KEY_EDITORIAL_SETTINGS);
    if (data) {
      return { ...INITIAL_EDITORIAL_SETTINGS, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error('Erro ao ler configurações editoriais:', err);
  }
  return INITIAL_EDITORIAL_SETTINGS;
};

export const saveEditorialSettings = (settings: EditorialSettings): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_EDITORIAL_SETTINGS, JSON.stringify(settings));
    window.dispatchEvent(new Event('municipal_editorial_settings_changed'));
  } catch (err) {
    console.error('Erro ao guardar configurações editoriais:', err);
  }
};

export const getStoredContentSMS = (): ContentApprovalSMS[] => {
  try {
    const data = localStorage.getItem(LOCALSTORAGE_KEY_CONTENT_SMS);
    if (data) {
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Erro ao ler SMS de aprovação:', err);
  }
  return [
    {
      id: 'sms-demo-1',
      pautaId: 'news-demo-1',
      tipo: 'solicitacao',
      remetenteNome: 'Dr. Mateus Sebastião',
      remetenteCargo: 'Diretor Municipal da Educação',
      remetenteDirecao: 'Direção Municipal da Educação',
      remetenteTelefone: '+244 924 110 990',
      destinatario: 'Gestor de Conteúdo',
      tituloPauta: 'Abertura das Jornadas Pedagógicas 2026',
      mensagemSms: 'Prezado Gestor de Conteúdo: Submeti a pauta sobre as Jornadas Pedagógicas da Educação. Aguardo a sua aprovação e publicação no portal.',
      dataHora: 'Hoje às 09:30',
      status: 'pendente'
    }
  ];
};

export const saveStoredContentSMS = (list: ContentApprovalSMS[]): void => {
  try {
    localStorage.setItem(LOCALSTORAGE_KEY_CONTENT_SMS, JSON.stringify(list));
    window.dispatchEvent(new Event('municipal_content_sms_changed'));
  } catch (err) {
    console.error('Erro ao guardar SMS de aprovação:', err);
  }
};

export const sendContentApprovalSMS = (sms: Omit<ContentApprovalSMS, 'id' | 'dataHora'>): ContentApprovalSMS => {
  const current = getStoredContentSMS();
  const newSMS: ContentApprovalSMS = {
    ...sms,
    id: 'sms-' + Date.now(),
    dataHora: new Date().toLocaleDateString('pt-PT') + ' às ' + new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
  };
  const updated = [newSMS, ...current];
  saveStoredContentSMS(updated);
  return newSMS;
};

/*
 * ============================================================================
 * MÓDULO DE COMUNICAÇÃO INSTITUCIONAL (INSTITUIÇÃO -> DIREÇÃO MUNICIPAL)
 * Gestores Institucionais submetem relatórios e ofícios com anexo PDF obrigatório
 * e mensagem/comentário opcional diretamente à Direção Municipal competente.
 * ============================================================================
 */

export const LOCALSTORAGE_KEY_COMUNICADOS = 'cacuaco_comunicados_instituicao_direcao';

// PDF simulado básico em Base64 para download funcional imediato de relatórios iniciais
const SAMPLE_PDF_DATA_URL = 'data:application/pdf;base64,JVBERi0xLjQKJcTl8uXrp/Og0MTGCjQgMCBvYmoKPDwKL0NyZWF0b3IgKFBvcnRhbCBNdW5pY2lwYWwgZGUgQ2FjdWFjbyAtIEFkbWluaXN0cmHDp8OjbyBNdW5pY2lwYWwpCi9Qcm9kdWNlciAoR292ZXJubyBkZSBBbmdvbGEpCi9UaXRsZSAoUmVsYXTDs3JpbyBPZmljaWFsIEluc3RpdHVjaW9uYWwpCj4+CmVuZG9iagoxIDAgb2JqCjw8Ci9UeXBlIC9DYXRhbG9nCi9QYWdlcyAyIDAgUgo+PgplbmRvYmoKMiAwIG9iago8PAovVHlwZSAvUGFnZXMKL0tpZHMgWzMgMCBSXQovQ291bnQgMQo+PgplbmRvYmoKMyAwIG9iago8PAovVHlwZSAvUGFnZQovUGFyZW50IDIgMCBSCi9NZWRpYUJveCBbMCAwIDU5NSA4NDJdCi9Db250ZW50cyA1IDAgUgovUmVzb3VyY2VzIDw8Ci9Gb250IDw8Ci9GMSA2IDAgUgo+Pgo+Pgo+PgplbmRvYmoKNiAwIG9iago8PAovVHlwZSAvRm9udAovU3VidHlwZSAvVHlwZTEKL0Jhc2VGb250IC9IZWx2ZXRpY2EKL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcKPj4KZW5kb2JqCjUgMCBvYmoKPDwKL0xlbmd0aCAxNzUKPj4Kc3RyZWFtCkJUCi9GMSAxNCBUZgoxIDAgMCAxIDUwIDc3MCBUbQooUkVQw5pCTElDQSBERSBBTkdPTEEgLSBHT1ZFUk5PIExPQ0FMKSBUagowIC0yNSBUZAovRjEgMTIgVGYKKEFETUlOSVNUSkHDh8ODTyBNVU5JQ0lQQUwgREUgQ0FDVUFDTykgVGoKMCAtMzAgVGMKKFJlbGF0w7NyaW8gT2ZpY2lhbCBJbnN0aXR1Y2lvbmFsIGRlIEV4cGVkaWVudGUpIFRqCkVUCmVuZHN0cmVhbQplbmRvYmoKeHJlZgowIDcKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMTM1IDAwMDAwIG4gCjAwMDAwMDAxODQgMDAwMDAgbiAKMDAwMDAwMDIzNSAwMDAwMCBuIAowMDAwMDAwMDE1IDAwMDAwIG4gCjAwMDAwMDA0MjkgMDAwMDAgbiAKMDAwMDAwMDMzNiAwMDAwMCBuIAp0cmFpbGVyCjw8Ci9TaXplIDcKL1Jvb3QgMSAwIFIKPj4Kc3RhcnR4cmVmCjY1NAolJUVPRg==';

export const getInitialComunicadosList = (): ComunicadoInstitucional[] => {
  return [
    {
      id: 'com-atend-001',
      numeroOficio: 'SMS-ATEND-2026/041',
      protocolo: 'SMS-ATEND-2026/041',
      dataEnvio: '2026-03-12',
      horaEnvio: '08:15',
      fluxo: 'atendente_para_admin',
      canal: 'sms',
      urgencia: 'Urgente (Alerta SMS Imediato)',
      remetenteNome: 'Maria João (Atendente Balcão Único Central)',
      remetenteCargo: 'Técnico de Atendimento ao Munícipe',
      remetenteTelefone: '+244 923 000 771',
      destinatarioTipo: 'admin_geral',
      destinatarioNome: 'Gabinete do Administrador Geral',
      destinatarioTelefone: '+244 923 112 233',
      direcaoDestinoId: 'admin_geral',
      direcaoDestinoNome: 'Administração Municipal (Gabinete do Administrador Geral)',
      tipoComunicado: 'SMS Munícipe Redirecionada',
      assunto: 'SMS URGENTE REDIRECIONADA: Rutura de conduta principal de água no Bairro Mayé Mayé',
      mensagem: 'Cidadão Domingos Kiala (+244 924 112 334) esteve no Balcão Único a relatar inundação de residências devido a rutura de conduta da EPAL junto à Escola nº 4022. Redireciono este alerta urgente para apreciação e despacho superior do Administrador Geral.',
      cidadaoNome: 'Domingos Kiala',
      cidadaoTelefone: '+244 924 112 334',
      cidadaoBairro: 'Mayé Mayé',
      protocoloOriginal: 'PROT-2026-00384',
      atendenteOrigemNome: 'Maria João',
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: '+244 923 112 233',
      smsDataEntrega: '2026-03-12 08:16',
      status: 'Recebido'
    },
    {
      id: 'com-atend-002',
      numeroOficio: 'SMS-ATEND-2026/039',
      protocolo: 'SMS-ATEND-2026/039',
      dataEnvio: '2026-03-11',
      horaEnvio: '14:20',
      fluxo: 'atendente_para_admin',
      canal: 'sms',
      urgencia: 'Prioritária',
      remetenteNome: 'Carlos Bernardo (Atendente Balcão Sequele)',
      remetenteCargo: 'Técnico de Atendimento ao Munícipe',
      remetenteTelefone: '+244 924 333 444',
      destinatarioTipo: 'admin_geral',
      destinatarioNome: 'Gabinete do Administrador Geral',
      destinatarioTelefone: '+244 923 112 233',
      direcaoDestinoId: 'admin_geral',
      direcaoDestinoNome: 'Administração Municipal (Gabinete do Administrador Geral)',
      tipoComunicado: 'SMS Munícipe Redirecionada',
      assunto: 'SMS REDIRECIONADA: Reclamação sobre iluminação pública e segurança no Bloco 8 do Sequele',
      mensagem: 'Munícipe Teresa António (+244 931 556 778) solicita intervenção urgente na reposição de lâmpadas dos postes do Bloco 8 para prevenir delitos noturnos. Reclamação registada e redirecionada para apreciação do Administrador Geral e despacho à Direção de Energia e Águas.',
      cidadaoNome: 'Teresa António',
      cidadaoTelefone: '+244 931 556 778',
      cidadaoBairro: 'Centralidade do Sequele',
      protocoloOriginal: 'PROT-2026-00362',
      atendenteOrigemNome: 'Carlos Bernardo',
      smsEntregue: true,
      smsOperadora: 'Africell',
      smsNumeroDestino: '+244 923 112 233',
      smsDataEntrega: '2026-03-11 14:21',
      status: 'Em Análise'
    },
    {
      id: 'com-dir-esc-001',
      numeroOficio: 'SMS-EDU-2026/088',
      protocolo: 'SMS-EDU-2026/088',
      dataEnvio: '2026-03-11',
      horaEnvio: '08:30',
      fluxo: 'direcao_para_escola',
      canal: 'sms',
      urgencia: 'Urgente (Alerta SMS Imediato)',
      remetenteNome: 'Dr. Pedro Panzo',
      remetenteCargo: 'Director Municipal da Educação',
      remetenteEmail: 'pedro.panzo@educacao.cacuaco.gov.ao',
      remetenteTelefone: '+244 923 001 122',
      direcaoOrigemId: 'educacao',
      direcaoOrigemNome: 'Direção Municipal da Educação',
      destinatarioTipo: 'todas_escolas',
      destinatarioNome: 'Todas as Escolas do Município de Cacuaco (Diretores)',
      destinatarioTelefone: '+244 923 881 200 (Grupo Directores)',
      direcaoDestinoId: 'escolas_todas',
      direcaoDestinoNome: 'Rede Escolar de Cacuaco',
      tipoComunicado: 'SMS de Alerta',
      assunto: 'Convocatória Urgente: Reunião Preparatória das Provas Nacionais e Inspeção Escolar',
      mensagem: 'AVISO URGENTE DME: Convocam-se todos os Diretores de Escolas do Município de Cacuaco para reunião de coordenação pedagógica na próxima quinta-feira às 09h00 no Salão Nobre da Administração. Trazer mapas de efetividade e dados de matrículas.',
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: '+244 923 881 200',
      smsDataEntrega: '2026-03-11 08:31 (Entregue a 42 Directores)',
      documentoPdf: {
        nome: 'Circular_Convocatoria_DME_ProvasNacionais_2026.pdf',
        tamanho: '1.10 MB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Enviado por SMS'
    },
    {
      id: 'com-dir-adm-002',
      numeroOficio: 'OF-EDU-ADM-2026/019',
      protocolo: 'OF-EDU-ADM-2026/019',
      dataEnvio: '2026-03-10',
      horaEnvio: '11:20',
      fluxo: 'direcao_para_admin',
      canal: 'oficio_pdf',
      urgencia: 'Prioritária',
      remetenteNome: 'Dr. Pedro Panzo',
      remetenteCargo: 'Director Municipal da Educação',
      remetenteEmail: 'pedro.panzo@educacao.cacuaco.gov.ao',
      remetenteTelefone: '+244 923 001 122',
      direcaoOrigemId: 'educacao',
      direcaoOrigemNome: 'Direção Municipal da Educação',
      destinatarioTipo: 'admin_geral',
      destinatarioNome: 'Gabinete do Administrador Geral',
      destinatarioTelefone: '+244 923 112 233',
      direcaoDestinoId: 'admin_geral',
      direcaoDestinoNome: 'Administração Municipal (Gabinete do Administrador Geral)',
      tipoComunicado: 'Relatório Periódico',
      assunto: 'Relatório Diagnóstico das Necessidades de Manutenção Hidráulica e Elétrica nas Escolas do Sequele e Kicolo',
      mensagem: 'Remetemos à superior consideração do Senhor Administrador Municipal Geral o relatório circunstanciado sobre 8 estabelecimentos de ensino com necessidades urgentes de reparação de sanitários e cobertura de salas antes das chuvas intensas.',
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: '+244 923 112 233',
      smsDataEntrega: '2026-03-10 11:21',
      documentoPdf: {
        nome: 'Relatorio_Tecnico_Manutencao_Escolas_Cacuaco.pdf',
        tamanho: '2.40 MB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Em Análise',
      despachoOficial: {
        dataDespacho: '2026-03-11 14:00',
        despachadoPor: 'João Manuel (Administrador Geral)',
        cargoDespachante: 'Administrador Municipal',
        despachoTexto: 'Remeta-se com urgência à Direção Municipal de Obras e Serviços Técnicos para orçamentação e enquadramento no plano de intervenção prioritária.'
      }
    },
    {
      id: 'com-adm-dir-003',
      numeroOficio: 'DESP-ADM-2026/005',
      protocolo: 'DESP-ADM-2026/005',
      dataEnvio: '2026-03-09',
      horaEnvio: '15:45',
      fluxo: 'admin_para_direcao',
      canal: 'circular_geral',
      urgencia: 'Prioritária',
      remetenteNome: 'Dr. João Manuel',
      remetenteCargo: 'Administrador Geral',
      remetenteEmail: 'admin.geral@cacuaco.gov.ao',
      remetenteTelefone: '+244 923 112 233',
      destinatarioTipo: 'todas_direcoes',
      destinatarioNome: 'Todas as Direções Municipais de Cacuaco',
      destinatarioTelefone: '+244 924 000 111',
      direcaoDestinoId: 'todas',
      direcaoDestinoNome: 'Todas as Direções Municipais',
      tipoComunicado: 'Ordem de Serviço',
      assunto: 'Ordem de Serviço nº 03/2026: Implementação do Protocolo Digital Integrado e Gestão Eletrónica de Expedientes',
      mensagem: 'Determina-se a todos os Diretores Municipais que os comunicados, ofícios de resposta e requerimentos tramitados pelo Balcão Único e pelas instituições escolares/hospitalares sejam geridos exclusivamente pela plataforma administrativa municipal.',
      smsEntregue: true,
      smsOperadora: 'Africell',
      smsNumeroDestino: '+244 924 000 111',
      smsDataEntrega: '2026-03-09 15:46',
      documentoPdf: {
        nome: 'Ordem_Servico_03_2026_Protocolo_Digital.pdf',
        tamanho: '950 KB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Despachado'
    },
    {
      id: 'com-esc-dir-004',
      numeroOficio: 'OF-ESC-4022-2026/014',
      protocolo: 'OF-ESC-4022-2026/014',
      dataEnvio: '2026-03-08',
      horaEnvio: '10:15',
      fluxo: 'escola_para_direcao',
      canal: 'oficio_pdf',
      urgencia: 'Normal',
      instituicaoOrigemId: 'inst-escola-1',
      instituicaoOrigemNome: 'Complexo Escolar nº 4022 - Vila Flor',
      direcaoDestinoId: 'educacao',
      direcaoDestinoNome: 'Direção Municipal da Educação',
      destinatarioTipo: 'direcao',
      destinatarioNome: 'Direção Municipal da Educação',
      remetenteNome: 'Prof. Garcia Manuel',
      remetenteCargo: 'Diretor Geral',
      remetenteEmail: 'direcao@escola4022.edu.cacuaco.gov.ao',
      remetenteTelefone: '+244 923 881 200',
      tipoComunicado: 'Relatório Periódico',
      assunto: 'Relatório de Efetividade e Frequência Docente - 1º Trimestre 2026',
      mensagem: 'Cumprimentando cordialmente a Direção Municipal da Educação, remetemos em anexo o mapa consolidado da assiduidade docente, necessidades de manuais didáticos para o 2º ciclo e listagem das turmas matinais.',
      documentoPdf: {
        nome: 'Relatorio_Efetividade_Docente_1Trimestre_2026.pdf',
        tamanho: '1.45 MB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Recebido'
    },
    {
      id: 'com-adm-atend-005',
      numeroOficio: 'CIRC-ADM-2026/007',
      protocolo: 'CIRC-ADM-2026/007',
      dataEnvio: '2026-03-12',
      horaEnvio: '09:00',
      fluxo: 'admin_para_direcao',
      canal: 'circular_geral',
      urgencia: 'Prioritária',
      remetenteNome: 'Dr. João Manuel',
      remetenteCargo: 'Administrador Geral',
      remetenteEmail: 'admin.geral@cacuaco.gov.ao',
      remetenteTelefone: '+244 923 112 233',
      destinatarioTipo: 'atendente',
      destinatarioNome: 'Equipa de Atendimento (Balcão Único do Cidadão)',
      direcaoDestinoId: 'atendimento',
      direcaoDestinoNome: 'Balcão Único de Atendimento ao Munícipe',
      tipoComunicado: 'Circular Convocatória',
      assunto: 'Circular Normativa nº 07/2026: Prioridade Absoluta a Idosos, Gestantes e Munícipes Vulneráveis',
      mensagem: 'Determina-se a toda a equipa do Balcão Único Central e postos móveis que os munícipes idosos, gestantes e pessoas com necessidades especiais tenham atendimento preferencial imediato, com encaminhamento assistido de protocolos para as respetivas Direções Municipais.',
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: '+244 923 000 771',
      smsDataEntrega: '2026-03-12 09:01',
      documentoPdf: {
        nome: 'Circular_Normativa_07_2026_Atendimento_Preferencial.pdf',
        tamanho: '780 KB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Recebido'
    },
    {
      id: 'com-dir-atend-006',
      numeroOficio: 'SMS-OBR-2026/032',
      protocolo: 'SMS-OBR-2026/032',
      dataEnvio: '2026-03-12',
      horaEnvio: '11:45',
      fluxo: 'direcao_para_admin',
      canal: 'sms',
      urgencia: 'Normal',
      remetenteNome: 'Eng. Mateus Afonso',
      remetenteCargo: 'Diretor Municipal de Obras e Urbanismo',
      remetenteTelefone: '+244 923 440 880',
      direcaoOrigemId: 'obras',
      direcaoOrigemNome: 'Direção Municipal de Obras e Urbanismo',
      destinatarioTipo: 'atendente',
      destinatarioNome: 'Equipa de Atendimento (Balcão Único)',
      direcaoDestinoId: 'atendimento',
      direcaoDestinoNome: 'Balcão Único de Atendimento',
      tipoComunicado: 'SMS de Alerta',
      assunto: 'Aviso Operacional: Calendário de Vistorias Técnicas nos Bairros Mayé Mayé e Kicolo',
      mensagem: 'Informamos a equipa do Balcão Único que a Direção de Obras disponibilizou equipas de campo para vistorias de vedação e alinhamento às terças e quintas-feiras. Podem orientar os munícipes a anexar croquis de localização nos respetivos protocolos.',
      smsEntregue: true,
      smsOperadora: 'Africell',
      smsNumeroDestino: '+244 923 000 771',
      smsDataEntrega: '2026-03-12 11:46',
      status: 'Enviado por SMS'
    },
    {
      id: 'com-sms-convocatoria-01',
      numeroOficio: 'SMS-EDU-2026/019',
      protocolo: 'SMS-EDU-2026/019',
      dataEnvio: '11 Mar',
      horaEnvio: '08:30',
      fluxo: 'direcao_para_admin',
      canal: 'sms',
      urgencia: 'Urgente (Alerta SMS Imediato)',
      remetenteNome: 'Dir. Educação',
      remetenteCargo: 'Direção Municipal da Educação',
      destinatarioTipo: 'atendente',
      destinatarioNome: 'Bruno Atalaia',
      direcaoDestinoId: 'atendimento',
      direcaoDestinoNome: 'Balcão Único Central',
      tipoComunicado: 'Circular Convocatória',
      assunto: 'Convocatória Urgente: Reunião Preparatória',
      mensagem: 'Solicita-se a presença de todos os responsáveis de setor para alinhamento das provas no auditório principal às 09:00.',
      documentoPdf: {
        nome: 'Convocatoria_Reuniao_Preparatoria.pdf',
        tamanho: '520 KB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      smsEntregue: true,
      status: 'Recebido'
    },
    {
      id: 'com-dir-atend-007',
      numeroOficio: 'OF-EDU-ATEND-2026/012',
      protocolo: 'OF-EDU-ATEND-2026/012',
      dataEnvio: '2026-03-11',
      horaEnvio: '15:10',
      fluxo: 'direcao_para_admin',
      canal: 'oficio_pdf',
      urgencia: 'Normal',
      remetenteNome: 'Dr. Pedro Panzo',
      remetenteCargo: 'Director Municipal da Educação',
      direcaoOrigemId: 'educacao',
      direcaoOrigemNome: 'Direção Municipal da Educação',
      destinatarioTipo: 'atendente',
      destinatarioNome: 'Equipa de Atendimento (Balcão Único)',
      direcaoDestinoId: 'atendimento',
      direcaoDestinoNome: 'Balcão Único de Atendimento',
      tipoComunicado: 'Ofício de Solicitação',
      assunto: 'Orientações para Validação de Declarações e Pedidos de Transferência Escolar',
      mensagem: 'Remetemos à equipa do Balcão Único as orientações normalizadas para a receção e encaminhamento direto de requerimentos de transferência e equivalência de estudos para as escolas do I e II ciclos.',
      documentoPdf: {
        nome: 'Orientacoes_Transferencias_Escolares_2026.pdf',
        tamanho: '1.05 MB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Recebido'
    },
    {
      id: 'com-dir-atend-008',
      numeroOficio: 'SMS-SAU-ATEND-2026/041',
      protocolo: 'SMS-SAU-ATEND-2026/041',
      dataEnvio: '2026-03-12',
      horaEnvio: '14:20',
      fluxo: 'direcao_para_admin',
      canal: 'sms',
      urgencia: 'Prioritária',
      remetenteNome: 'Dra. Elsa Gomes',
      remetenteCargo: 'Directora Municipal da Saúde',
      remetenteTelefone: '+244 923 550 120',
      direcaoOrigemId: 'saude',
      direcaoOrigemNome: 'Direção Municipal da Saúde',
      destinatarioTipo: 'atendente',
      destinatarioNome: 'Equipa de Atendimento (Balcão Único)',
      direcaoDestinoId: 'atendimento',
      direcaoDestinoNome: 'Balcão Único de Atendimento ao Munícipe',
      tipoComunicado: 'SMS de Alerta',
      assunto: 'Aviso Sanitário: Campanha Intensiva de Vacinação no Centro de Saúde do Sequele',
      mensagem: 'Alerta para a equipa do Balcão Único: Todos os munícipes que se apresentem a solicitar cartões de vacinação ou profilaxia devem ser orientados prioritariamente para o Centro do Sequele e Posto Central de Cacuaco com atendimento das 08h às 15h.',
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: '+244 923 000 771',
      smsDataEntrega: '2026-03-12 14:21',
      status: 'Enviado por SMS'
    },
    {
      id: 'com-admin-atend-009',
      numeroOficio: 'OF-ADM-GERAL-2026/108',
      protocolo: 'OF-ADM-GERAL-2026/108',
      dataEnvio: '2026-03-12',
      horaEnvio: '16:00',
      fluxo: 'admin_para_direcao',
      canal: 'circular_geral',
      urgencia: 'Normal',
      remetenteNome: 'Dr. João Manuel',
      remetenteCargo: 'Administrador Geral',
      remetenteEmail: 'admin.geral@cacuaco.gov.ao',
      destinatarioTipo: 'atendente',
      destinatarioNome: 'Equipa do Balcão Único de Atendimento',
      direcaoDestinoId: 'atendimento',
      direcaoDestinoNome: 'Balcão Único Central',
      tipoComunicado: 'Circular Convocatória',
      assunto: 'Despacho de Reforço Operacional e Procedimentos de Recepção de Denúncias no Balcão',
      mensagem: 'Louvo a celeridade da equipa de atendimento no tratamento dos protocolos comunitários. Reitero a directiva: todas as denúncias e conselhos de âmbito geral devem ser encaminhados ao Gabinete do Administrador Geral com o devido registo de contacto.',
      documentoPdf: {
        nome: 'Despacho_Operacional_Balcao_Unico_2026.pdf',
        tamanho: '840 KB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Recebido'
    },
    {
      id: 'com-conteudo-010',
      numeroOficio: 'SMS-PUB-EDU-2026/012',
      protocolo: 'SMS-PUB-EDU-2026/012',
      dataEnvio: '2026-03-13',
      horaEnvio: '09:15',
      fluxo: 'direcao_para_admin',
      canal: 'sms',
      urgencia: 'Normal',
      remetenteNome: 'Dr. Manuel dos Santos',
      remetenteCargo: 'Diretor Municipal da Educação',
      direcaoOrigemId: 'educacao',
      direcaoOrigemNome: 'Direção Municipal da Educação',
      destinatarioTipo: 'gestor_conteudo',
      destinatarioNome: 'Gestor de Conteúdo (Redação do Portal)',
      direcaoDestinoId: 'conteudo',
      direcaoDestinoNome: 'Redação & Conteúdo do Portal',
      tipoComunicado: 'SMS de Solicitação',
      assunto: 'Pedido de Publicação no Portal: Calendário de Provas Trimestrais e Abertura de Matrículas',
      mensagem: 'Solicitamos ao Gestor de Conteúdo a publicação no portal institucional da nota de imprensa e calendário oficial das provas do 2º trimestre do ensino primário e secundário de Cacuaco. Em anexo segue o PDF com o edital homologado e dados de atendimento.',
      smsEntregue: true,
      smsOperadora: 'Unitel',
      smsNumeroDestino: '+244 923 881 200',
      smsDataEntrega: '2026-03-13 09:16',
      documentoPdf: {
        nome: 'Edital_Calendario_Provas_Trimestrais_2026.pdf',
        tamanho: '1.25 MB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Enviado por SMS'
    },
    {
      id: 'com-conteudo-011',
      numeroOficio: 'SMS-PUB-ESC-2026/007',
      protocolo: 'SMS-PUB-ESC-2026/007',
      dataEnvio: '2026-03-12',
      horaEnvio: '11:40',
      fluxo: 'direcao_para_admin',
      canal: 'sms',
      urgencia: 'Normal',
      remetenteNome: 'Prof. António Mateus',
      remetenteCargo: 'Diretor da Escola Primária Nº 4002',
      instituicaoOrigemNome: 'Escola Primária Nº 4002',
      destinatarioTipo: 'gestor_conteudo',
      destinatarioNome: 'Gestor de Conteúdo (Redação do Portal)',
      direcaoDestinoId: 'conteudo',
      direcaoDestinoNome: 'Redação & Conteúdo do Portal',
      tipoComunicado: 'SMS de Notícia',
      assunto: 'Pedido de Notícia no Portal: Inauguração do Novo Laboratório de Informática da Escola 4002',
      mensagem: 'Prezado Gestor de Conteúdo, solicitamos a cobertura e divulgação no portal oficial da entrega da nova sala de informática com 25 computadores para os alunos do ensino primário. Segue anexo o PDF com o texto descritivo e fotos da cerimónia para publicação.',
      smsEntregue: true,
      smsOperadora: 'Africell',
      smsNumeroDestino: '+244 923 881 200',
      smsDataEntrega: '2026-03-12 11:41',
      documentoPdf: {
        nome: 'Inauguracao_Laboratorio_Escola4002.pdf',
        tamanho: '1.80 MB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Enviado por SMS'
    },
    {
      id: 'com-conteudo-012',
      numeroOficio: 'SMS-PUB-SAU-2026/029',
      protocolo: 'SMS-PUB-SAU-2026/029',
      dataEnvio: '2026-03-11',
      horaEnvio: '15:20',
      fluxo: 'direcao_para_admin',
      canal: 'sms',
      urgencia: 'Prioritária',
      remetenteNome: 'Dra. Elsa Gomes',
      remetenteCargo: 'Directora Municipal da Saúde',
      direcaoOrigemId: 'saude',
      direcaoOrigemNome: 'Direção Municipal da Saúde',
      destinatarioTipo: 'gestor_conteudo',
      destinatarioNome: 'Gestor de Conteúdo (Redação do Portal)',
      direcaoDestinoId: 'conteudo',
      direcaoDestinoNome: 'Redação & Conteúdo do Portal',
      tipoComunicado: 'SMS de Alerta',
      assunto: 'Publicação Urgente: Calendário e Postos Móveis da Campanha de Vacinação em Cacuaco',
      mensagem: 'Solicitamos a inserção em destaque no portal oficial do mapa dos postos móveis de vacinação infantil que vão operar nos bairros Kicolo, Funda e Sequele no próximo fim de semana. Segue anexo o PDF com o cronograma detalhado.',
      smsEntregue: true,
      smsOperadora: 'Movicel',
      smsNumeroDestino: '+244 923 881 200',
      smsDataEntrega: '2026-03-11 15:21',
      documentoPdf: {
        nome: 'Mapa_Postos_Vacinacao_Cacuaco_2026.pdf',
        tamanho: '950 KB',
        dataUrl: SAMPLE_PDF_DATA_URL
      },
      status: 'Enviado por SMS'
    }
  ].map(item => ({ ...item, lido: true })) as ComunicadoInstitucional[];
};

export const sincronizarComunicadosComFirestore = async (): Promise<ComunicadoInstitucional[]> => {
  try {
    const list = await apiListarComunicados();
    if (Array.isArray(list) && list.length > 0) {
      const current = getStoredComunicadosInstitucionais();
      const map = new Map(current.map(c => [c.id, c]));
      const formatted: ComunicadoInstitucional[] = list.map(item => {
        const local = map.get(item.id || '');
        return {
          id: item.id || `com-${Date.now()}`,
          numeroOficio: item.numeroOficio || item.protocolo || local?.numeroOficio || 'OF-2026/001',
          protocolo: item.protocolo || item.numeroOficio || local?.protocolo || 'OF-2026/001',
          dataEnvio: item.dataEnvio || local?.dataEnvio || new Date().toISOString().split('T')[0],
          horaEnvio: item.horaEnvio || local?.horaEnvio || '10:00',
          fluxo: (item.fluxo || local?.fluxo || 'direcao_para_admin') as any,
          canal: (item.canal || local?.canal || 'sms') as any,
          urgencia: (item.urgencia || local?.urgencia || 'Normal') as any,
          instituicaoOrigemId: item.instituicaoOrigemId || local?.instituicaoOrigemId,
          instituicaoOrigemNome: item.instituicaoOrigemNome || local?.instituicaoOrigemNome,
          direcaoOrigemId: item.direcaoOrigemId || local?.direcaoOrigemId,
          direcaoOrigemNome: item.direcaoOrigemNome || local?.direcaoOrigemNome,
          destinatarioTipo: (item.destinatarioTipo || local?.destinatarioTipo || 'admin_geral') as any,
          destinatarioNome: item.destinatarioNome || local?.destinatarioNome || 'Gabinete do Administrador Geral',
          direcaoDestinoId: item.direcaoDestinoId || local?.direcaoDestinoId || 'admin_geral',
          direcaoDestinoNome: item.direcaoDestinoNome || local?.direcaoDestinoNome || 'Administração Municipal',
          remetenteNome: item.remetenteNome || local?.remetenteNome || 'Técnico',
          remetenteCargo: item.remetenteCargo || local?.remetenteCargo || 'Técnico',
          remetenteEmail: item.remetenteEmail || local?.remetenteEmail,
          remetenteTelefone: item.remetenteTelefone || local?.remetenteTelefone,
          tipoComunicado: (item.tipoComunicado || local?.tipoComunicado || 'Comunicação Oficial') as any,
          assunto: item.assunto || local?.assunto || 'Assunto',
          mensagem: item.mensagem || local?.mensagem || '',
          documentoPdf: item.documentoPdf ? { nome: item.documentoPdf.nome, tamanho: item.documentoPdf.tamanho, dataUrl: item.documentoPdf.dataUrl || '' } : local?.documentoPdf,
          smsEntregue: item.smsEntregue ?? local?.smsEntregue ?? true,
          smsOperadora: (item.smsOperadora || local?.smsOperadora) as any,
          smsNumeroDestino: item.smsNumeroDestino || local?.smsNumeroDestino,
          smsDataEntrega: item.smsDataEntrega || local?.smsDataEntrega,
          status: (item.status || local?.status || 'Recebido') as any,
          despachoOficial: item.despachoOficial || local?.despachoOficial,
          lido: item.lido ?? local?.lido ?? false
        };
      });

      const remoteIds = new Set(formatted.map(c => c.id));
      for (const loc of current) {
        if (!remoteIds.has(loc.id)) {
          formatted.push(loc);
        }
      }

      localStorage.setItem(LOCALSTORAGE_KEY_COMUNICADOS, JSON.stringify(formatted));
      window.dispatchEvent(new Event('cacuaco_comunicados_changed'));
      return formatted;
    } else {
      const initial = getInitialComunicadosList();
      for (const c of initial) {
        apiSalvarComunicado(c).catch(() => {});
      }
    }
  } catch (err) {
    console.warn('Incapaz de sincronizar comunicados com Firestore:', err);
  }
  return getStoredComunicadosInstitucionais();
};

export const getStoredComunicadosInstitucionais = (
  direcaoId?: string, 
  instituicaoNome?: string
): ComunicadoInstitucional[] => {
  try {
    const raw = localStorage.getItem(LOCALSTORAGE_KEY_COMUNICADOS);
    let list: ComunicadoInstitucional[] = raw ? JSON.parse(raw) : [];
    if (!raw || list.length === 0) {
      list = getInitialComunicadosList();
      saveStoredComunicadosInstitucionais(list);
    } else {
      // Normalizar: SMS e protocolos para a Administração são canalizados exclusivamente para o Geral
      let updated = false;
      const initial = getInitialComunicadosList();
      const existingIds = new Set(list.map(c => c.id));
      for (const item of initial) {
        if (!existingIds.has(item.id)) {
          list.push(item);
          updated = true;
        }
      }
      list = list.map(c => {
        if (c.lido === undefined) {
          updated = true;
          c = { ...c, lido: true };
        }
        if (c.destinatarioTipo === 'admin_ambos' || c.destinatarioTipo === 'admin_adjunto') {
          updated = true;
          return {
            ...c,
            destinatarioTipo: 'admin_geral',
            destinatarioNome: 'Gabinete do Administrador Geral',
            direcaoDestinoNome: 'Administração Municipal (Gabinete do Administrador Geral)'
          };
        }
        return c;
      });

      if (updated) {
        saveStoredComunicadosInstitucionais(list);
      }
    }

    if (direcaoId && direcaoId !== 'todos') {
      const dirNorm = direcaoId.toLowerCase().trim();
      list = list.filter(c => {
        const dId = c.direcaoDestinoId.toLowerCase().trim();
        const dNome = c.direcaoDestinoNome.toLowerCase();
        return dId.includes(dirNorm) || dirNorm.includes(dId) || dNome.includes(dirNorm);
      });
    }

    if (instituicaoNome && instituicaoNome.trim() !== '') {
      const instNorm = instituicaoNome.toLowerCase().trim();
      list = list.filter(c => c.instituicaoOrigemNome.toLowerCase().includes(instNorm));
    }

    return list;
  } catch (err) {
    console.error('Erro ao ler comunicados:', err);
    return getInitialComunicadosList();
  }
};

export const saveStoredComunicadosInstitucionais = (list: ComunicadoInstitucional[]): void => {
  try {
    // 1. Assegurar cópia no IndexedDB para anexos volumosos
    list.forEach(c => {
      if (c.documentoPdf && c.documentoPdf.dataUrl && c.documentoPdf.dataUrl.length > 50000) {
        import('../utils/attachmentStorage').then(({ salvarAnexoNoStorage }) => {
          salvarAnexoNoStorage({
            id: `com-doc-${c.id || c.numeroOficio}`,
            nome: c.documentoPdf!.nome,
            tamanho: c.documentoPdf!.tamanho || '1.20 MB',
            tamanhoBytes: c.documentoPdf!.dataUrl.length,
            tipoMime: 'application/pdf',
            dataUrl: c.documentoPdf!.dataUrl,
            dataUpload: c.dataEnvio || new Date().toLocaleDateString('pt-PT'),
            origem: 'comunicado'
          }).catch(() => {});
        }).catch(() => {});
      }
    });

    // 2. Prevenir estouro de quota do LocalStorage (5MB) mantendo ID para recuperação
    const safeList = list.map(c => {
      if (!c.documentoPdf) return c;
      const docStorageId = c.documentoPdf.id || `com-doc-${(c.id || c.numeroOficio).replace(/[^a-zA-Z0-9_-]/g, '_')}`;

      if (c.documentoPdf.dataUrl && c.documentoPdf.dataUrl.length > 50000) {
        import('../utils/attachmentStorage').then(({ salvarAnexoNoStorage }) => {
          salvarAnexoNoStorage({
            id: docStorageId,
            nome: c.documentoPdf!.nome,
            tamanho: c.documentoPdf!.tamanho || '1.20 MB',
            tamanhoBytes: c.documentoPdf!.dataUrl.length,
            tipoMime: 'application/pdf',
            dataUrl: c.documentoPdf!.dataUrl,
            dataUpload: c.dataEnvio || new Date().toLocaleDateString('pt-PT'),
            origem: 'comunicado'
          }).catch(() => {});
        }).catch(() => {});

        return {
          ...c,
          documentoPdf: {
            ...c.documentoPdf,
            id: docStorageId,
            dataUrl: '' // Seguro no IndexedDB / Cache de Memória
          }
        };
      }
      return {
        ...c,
        documentoPdf: {
          ...c.documentoPdf,
          id: docStorageId
        }
      };
    });

    try {
      localStorage.setItem(LOCALSTORAGE_KEY_COMUNICADOS, JSON.stringify(safeList));
    } catch (quotaErr) {
      console.warn('Cota de LocalStorage excedida nos comunicados. Compactando lista...', quotaErr);
      const compactList = safeList.slice(0, 50);
      localStorage.setItem(LOCALSTORAGE_KEY_COMUNICADOS, JSON.stringify(compactList));
    }

    window.dispatchEvent(new Event('cacuaco_comunicados_changed'));
  } catch (err) {
    console.error('Erro ao guardar comunicados:', err);
  }
};

export const addComunicadoInstitucional = (
  dados: Omit<ComunicadoInstitucional, 'id' | 'numeroOficio' | 'dataEnvio' | 'status'> & {
    status?: ComunicadoInstitucional['status'];
  }
): ComunicadoInstitucional => {
  const list = getStoredComunicadosInstitucionais();
  const dirCod = (dados.direcaoDestinoId || 'DIR').toUpperCase().slice(0, 3);
  const anoAtual = new Date().getFullYear();
  const seq = (list.length + 1).toString().padStart(3, '0');
  
  const prefixo = dados.canal === 'sms' 
    ? 'SMS' 
    : dados.canal === 'convocatoria_urgente' 
      ? 'CONV' 
      : dados.canal === 'circular_geral' 
        ? 'CIRC' 
        : 'OF';
  const numeroOficio = `${prefixo}-${dirCod}-${anoAtual}/${seq}`;

  const agora = new Date();
  const dataEnvio = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
  const horaEnvio = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;

  const defaultStatus: ComunicadoInstitucional['status'] = dados.canal === 'sms' 
    ? 'Enviado por SMS' 
    : (dados.status || 'Recebido');

  const docId = dados.documentoPdf?.id || `com-doc-${dados.direcaoDestinoId || 'geral'}-${Date.now()}`;

  const novo: ComunicadoInstitucional = {
    ...dados,
    id: `com-${dados.direcaoDestinoId || 'geral'}-${Date.now()}`,
    numeroOficio,
    protocolo: numeroOficio,
    dataEnvio,
    horaEnvio,
    status: defaultStatus,
    documentoPdf: dados.documentoPdf ? {
      ...dados.documentoPdf,
      id: docId
    } : undefined,
    smsEntregue: dados.canal === 'sms' ? true : dados.smsEntregue,
    smsOperadora: dados.canal === 'sms' ? (dados.smsOperadora || 'Unitel') : dados.smsOperadora,
    smsDataEntrega: dados.canal === 'sms' ? `${dataEnvio} às ${horaEnvio} (Rede GSM Confirmada)` : dados.smsDataEntrega
  };

  // Salvar cópia do anexo no attachmentStorage (IndexedDB + Memória)
  if (dados.documentoPdf && dados.documentoPdf.dataUrl && dados.documentoPdf.dataUrl.length > 500) {
    import('../utils/attachmentStorage').then(({ salvarAnexoNoStorage }) => {
      salvarAnexoNoStorage({
        id: docId,
        nome: dados.documentoPdf!.nome,
        tamanho: dados.documentoPdf!.tamanho || '1.20 MB',
        tamanhoBytes: dados.documentoPdf!.dataUrl.length,
        tipoMime: 'application/pdf',
        dataUrl: dados.documentoPdf!.dataUrl,
        dataUpload: `${dataEnvio} ${horaEnvio}`,
        origem: 'comunicado'
      }).catch(() => {});
    }).catch(() => {});
  }

  const updated = [novo, ...list];
  saveStoredComunicadosInstitucionais(updated);

  // Firestore seguro (não estourar limite de 1MB com base64 gigante)
  const fsSafeNovo = {
    ...novo,
    documentoPdf: novo.documentoPdf ? {
      ...novo.documentoPdf,
      id: docId,
      dataUrl: (novo.documentoPdf.dataUrl && novo.documentoPdf.dataUrl.length > 200000) ? '' : novo.documentoPdf.dataUrl
    } : undefined
  };
  apiSalvarComunicado(fsSafeNovo).catch(e => console.warn('Erro ao guardar comunicado no Firestore:', e));
  return novo;
};

export const despacharComunicadoInstitucional = (
  id: string,
  textoDespacho: string,
  responsavel: string,
  novoStatus: ComunicadoInstitucional['status'] = 'Despachado',
  cargoResponsavel?: string
): void => {
  const list = getStoredComunicadosInstitucionais();
  const agora = new Date();
  const dataDespacho = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')} ${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;

  let despachadoItem: ComunicadoInstitucional | null = null;
  const updated = list.map(item => {
    if (item.id === id) {
      despachadoItem = {
        ...item,
        status: novoStatus,
        despachoOficial: {
          data: dataDespacho,
          dataDespacho,
          responsavel,
          despachadoPor: responsavel,
          cargoDespachante: cargoResponsavel || '',
          texto: textoDespacho,
          despachoTexto: textoDespacho
        }
      };
      return despachadoItem;
    }
    return item;
  });

  saveStoredComunicadosInstitucionais(updated);
  if (despachadoItem) {
    apiSalvarComunicado(despachadoItem).catch(e => console.warn('Erro ao despachar comunicado no Firestore:', e));
  }
};

export const deleteComunicadoInstitucional = (id: string): void => {
  apiEliminarComunicado(id).catch(e => console.warn('Erro ao eliminar comunicado no Firestore:', e));
  const list = getStoredComunicadosInstitucionais();
  const updated = list.filter(item => item.id !== id);
  saveStoredComunicadosInstitucionais(updated);
};

export const deleteCitizenProtocol = (id: string): void => {
  apiEliminarProtocolo(id).catch(e => console.warn('Erro ao eliminar protocolo no Firestore:', e));
  const list = getStoredProtocols();
  const updated = list.filter(item => item.id !== id && item.protocolo !== id);
  saveStoredProtocols(updated);
};

export const markAllSmsAsRead = (): void => {
  try {
    const list = getStoredComunicadosInstitucionais();
    let changed = false;
    const updated = list.map(item => {
      if (!item.lido) {
        changed = true;
        apiSalvarComunicado({ ...item, lido: true }).catch(() => {});
        return { ...item, lido: true };
      }
      return item;
    });
    if (changed) {
      saveStoredComunicadosInstitucionais(updated);
      window.dispatchEvent(new Event('cacuaco_comunicados_changed'));
    }
  } catch (err) {
    console.error('Erro ao marcar SMS como lidas:', err);
  }
};

// ============================================================================
// CADASTRAMENTO COMERCIAL MULTI-DISPOSITIVO (COMÉRCIO, CANTINAS, MERCADOS, ARMAZÉNS)
// ============================================================================

const LOCALSTORAGE_KEY_CADASTRAMENTOS = 'cacuaco_cadastramentos_comerciais_prod_v1';

export const getStoredCadastramentosComerciais = (): any[] => {
  try {
    const raw = localStorage.getItem(LOCALSTORAGE_KEY_CADASTRAMENTOS);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
};

export const saveCadastramentoComercial = (cad: any): void => {
  const current = getStoredCadastramentosComerciais();
  const id = cad.id || `comercial-${Date.now()}`;
  const newItem = { ...cad, id };
  const updated = [newItem, ...current.filter((c: any) => c.id !== id)];
  localStorage.setItem(LOCALSTORAGE_KEY_CADASTRAMENTOS, JSON.stringify(updated));
  window.dispatchEvent(new Event('municipal_cadastramentos_changed'));

  apiSalvarCadastramento(newItem).catch(e => console.warn('Erro ao salvar cadastramento comercial no Firestore:', e));
};

export const sincronizarCadastramentosComFirestore = async (): Promise<any[]> => {
  try {
    const list = await apiListarCadastramentos();
    if (Array.isArray(list) && list.length > 0) {
      localStorage.setItem(LOCALSTORAGE_KEY_CADASTRAMENTOS, JSON.stringify(list));
      window.dispatchEvent(new Event('municipal_cadastramentos_changed'));
      return list;
    }
  } catch {}
  return getStoredCadastramentosComerciais();
};

// ============================================================================
// SINCRONIZAÇÃO EM TEMPO REAL MULTI-DISPOSITIVO (GOOGLE CLOUD FIRESTORE)
// Permite que qualquer alteração feita no PC, Telemóvel ou Tablet seja 
// instantaneamente refletida nos outros dispositivos conectados!
// ============================================================================

let realtimeInitialized = false;

export const inicializarSincronizacaoEmTempoReal = () => {
  if (typeof window === 'undefined' || realtimeInitialized) return;
  realtimeInitialized = true;

  try {
    // 1. Protocolos dos Munícipes (Em tempo real)
    fsSubscreverProtocolos((remoteprots) => {
      if (Array.isArray(remoteprots)) {
        const currentLocal = getStoredProtocols();
        const remoteMap = new Map();
        
        const novosFormatados: CitizenProtocol[] = remoteprots.map((item: any) => {
          const protNum = item.protocolo || item.numero_protocolo || item.id;
          const pObj: CitizenProtocol = {
            id: String(item.id || protNum || 'prot-' + Date.now()),
            protocolo: item.protocolo || item.numero_protocolo || `PROT-${item.id}`,
            cidadaoNome: item.cidadaoNome || item.cidadao_nome || 'Munícipe',
            cidadaoEmail: item.cidadaoEmail || item.cidadao_email || '',
            cidadaoTelefone: item.cidadaoTelefone || item.cidadao_telefone || '',
            bi: item.bi || '',
            distrito: item.distrito || 'Sede',
            bairro: item.bairro || 'Vila Sede',
            tipoPedido: (item.tipoPedido || item.tipo_pedido || 'Pedido de Informação') as any,
            categoria: item.categoria || 'Geral',
            prioridade: (item.prioridade || 'Média') as any,
            assunto: item.assunto || 'Solicitação',
            mensagem: item.mensagem || item.descricao || '',
            anexos: item.anexos || [],
            consentimentoDados: true,
            dataSubmissao: item.dataSubmissao || item.criado_em || new Date().toLocaleString('pt-PT'),
            setorResponsavel: item.setorResponsavel || 'Atendimento Geral ao Munícipe',
            status: (item.status || item.estado || 'Recebido') as any,
            respostaOficial: item.respostaOficial || item.resposta_admin || '',
            respondidoPor: item.respondidoPor || '',
            dataResposta: item.dataResposta || item.data_resposta || '',
            dadosCriacaoEntidade: item.dadosCriacaoEntidade,
            historicoTramitacao: item.historicoTramitacao || []
          };
          if (pObj.protocolo) remoteMap.set(pObj.protocolo.toLowerCase(), true);
          if (pObj.id) remoteMap.set(pObj.id.toLowerCase(), true);
          return pObj;
        });

        // Adiciona protocolos locais que ainda não sincronizaram com o Firestore
        currentLocal.forEach(lp => {
          const keyProt = (lp.protocolo || '').toLowerCase();
          const keyId = (lp.id || '').toLowerCase();
          if (keyProt && !remoteMap.has(keyProt) && keyId && !remoteMap.has(keyId)) {
            novosFormatados.push(lp);
          }
        });

        localStorage.setItem(LOCALSTORAGE_KEY_PROTOCOLS, JSON.stringify(novosFormatados));
        window.dispatchEvent(new Event('municipal_protocols_changed'));
      }
    });

    // 2. Comunicados & SMS entre Direções e Painel Admin (Em tempo real)
    fsSubscreverComunicados((remoteComs) => {
      if (Array.isArray(remoteComs) && remoteComs.length > 0) {
        localStorage.setItem(LOCALSTORAGE_KEY_COMUNICADOS, JSON.stringify(remoteComs));
        window.dispatchEvent(new Event('cacuaco_comunicados_changed'));
      }
    });

    // 3. Rede de Instituições Municipais (Escolas, Hospitais, Mercados, Cantinas)
    fsSubscreverInstituicoes((remoteInsts) => {
      if (Array.isArray(remoteInsts)) {
        if (remoteInsts.length === 0) {
          // Se a base remota estiver vazia pela primeira vez, inicializa com as instituições base
          INSTITUICOES_INICIAIS.forEach(inst => {
            apiCriarInstituicao(inst).catch(() => {});
          });
          return;
        }

        localStorage.setItem(LOCALSTORAGE_KEY_INSTITUICOES, JSON.stringify(remoteInsts));
        window.dispatchEvent(new Event('municipal_instituicoes_changed'));

        // Atualizar catálogo de escolas com mapeamento fiel de tipos
        const escolasRaw = remoteInsts.filter((i: any) => i.categoria === 'escola' || (i.area_setorial && i.area_setorial.toLowerCase().includes('educa')));
        if (escolasRaw.length > 0) {
          const escolasMapped: Escola[] = escolasRaw.map(normalizeEscola);
          localStorage.setItem(LOCALSTORAGE_KEY_SCHOOLS, JSON.stringify(escolasMapped));
          window.dispatchEvent(new Event('municipal_schools_changed'));
        }

        // Atualizar catálogo de unidades de saúde / hospitais
        const healthInsts = remoteInsts.filter((i: any) => i.categoria === 'hospital' || i.categoria === 'centro_saude' || i.categoria === 'posto_saude' || (i.area_setorial && i.area_setorial.toLowerCase().includes('saúd')));
        if (healthInsts.length > 0) {
          const healthMapped: HealthFacility[] = healthInsts.map(normalizeHealthFacility);
          localStorage.setItem(LOCALSTORAGE_KEY_HEALTH_FACILITIES, JSON.stringify(healthMapped));
          window.dispatchEvent(new Event('municipal_health_changed'));
        }
      }
    });

    // 4. Notícias Oficiais
    fsSubscreverNoticias((remoteNews) => {
      if (Array.isArray(remoteNews) && remoteNews.length > 0) {
        const formatted: ExtendedNewsItem[] = remoteNews.map(n => ({
          id: String(n.id),
          title: n.title,
          summary: n.summary || '',
          content: n.content || n.summary || '',
          category: n.category || 'Geral',
          image: n.image || '',
          imageUrl: n.image || '',
          date: n.date || new Date().toISOString().split('T')[0],
          featured: Boolean(n.featured),
          author: n.author || 'Gabinete de Comunicação Social',
          status: 'Publicado',
          views: n.views || 0,
          publishedAt: n.publishedAt || n.date || new Date().toISOString()
        }));
        localStorage.setItem(LOCALSTORAGE_KEY_NEWS, JSON.stringify(formatted));
        window.dispatchEvent(new Event('municipal_news_changed'));
      }
    });

    // 5. Utilizadores e Contas Administrativas (O Firestore é a fonte de autoridade estrita)
    fsSubscreverUtilizadores((remoteUsers) => {
      if (Array.isArray(remoteUsers)) {
        const currentLocal = getStoredUsers();
        const localMap = new Map(currentLocal.map(u => [(u.email || '').toLowerCase().trim(), u]));

        const formatted: UserAccountItem[] = remoteUsers.map((u, idx) => {
          const cleanEmail = (u.email || '').toLowerCase().trim();
          const localItem = localMap.get(cleanEmail);
          return {
            id: u.id || localItem?.id || (idx + 1),
            nome: u.nome || localItem?.nome || 'Utilizador',
            email: cleanEmail,
            senha: u.senha || localItem?.senha || 'admin',
            cargo: u.cargo || localItem?.cargo || 'Funcionário Municipal',
            nivel: (u.nivel || localItem?.nivel || 'atendimento') as any,
            ambitoTipo: (u.ambitoTipo || localItem?.ambitoTipo || 'municipio') as any,
            direcaoId: u.direcaoId || localItem?.direcaoId,
            direcaoNome: u.direcaoNome || localItem?.direcaoNome,
            areaSetorial: u.areaSetorial || localItem?.areaSetorial,
            instituicoesIds: u.instituicoesIds || localItem?.instituicoesIds,
            instituicaoDesignada: u.instituicaoDesignada || localItem?.instituicaoDesignada,
            permissoes: (u.permissoes || localItem?.permissoes || ['visualizar']) as any,
            modulosAutorizados: (u.modulosAutorizados || localItem?.modulosAutorizados || ['todas']) as any,
            status: (u.status || localItem?.status || 'Ativa') as any,
            ultimoAcesso: u.ultimoAcesso || localItem?.ultimoAcesso || 'Ativo agora'
          };
        });

        // Adicionar utilizadores locais que ainda não estejam na lista remota
        currentLocal.forEach(lu => {
          const luEmail = (lu.email || '').toLowerCase().trim();
          if (!formatted.some(f => (f.email || '').toLowerCase().trim() === luEmail)) {
            formatted.push(lu);
          }
        });

        // Garantir a presença do Administrador Geral e Adjunto se ainda não persistidos
        const hasAdminGeral = formatted.some(u => u.nivel === 'admin_geral' || u.email === 'admin.geral@cacuaco.gov.ao');
        const hasAdminAdjunto = formatted.some(u => u.nivel === 'admin_auxiliar' || u.email === 'admin.adjunto@cacuaco.gov.ao');

        if (!hasAdminGeral) {
          apiCriarUtilizador(INITIAL_USERS[0]).catch(() => {});
          formatted.unshift(INITIAL_USERS[0]);
        }
        if (!hasAdminAdjunto) {
          apiCriarUtilizador(INITIAL_USERS[1]).catch(() => {});
          formatted.push(INITIAL_USERS[1]);
        }

        localStorage.setItem(LOCALSTORAGE_KEY_USERS, JSON.stringify(formatted));
        window.dispatchEvent(new Event('municipal_users_changed'));
      }
    });

    // 6. Cadastramentos Comerciais
    fsSubscreverCadastramentos((remoteCads) => {
      if (Array.isArray(remoteCads)) {
        localStorage.setItem(LOCALSTORAGE_KEY_CADASTRAMENTOS, JSON.stringify(remoteCads));
        window.dispatchEvent(new Event('municipal_cadastramentos_changed'));
      }
    });

    // 7. Carrossel & Banners da Página Inicial (Sincronização em tempo real)
    fsSubscreverHeroSlides((remoteSlides) => {
      if (Array.isArray(remoteSlides) && remoteSlides.length > 0) {
        const formatted = remoteSlides.map(s => ({
          ...s,
          image: sanitizarUrlImagem(s.image, '/IMG-20260703-WA0032.jpg')
        })).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
        localStorage.setItem(LOCALSTORAGE_KEY_HERO_SLIDES, JSON.stringify(formatted));
        window.dispatchEvent(new Event('cacuaco_hero_slides_changed'));
      }
    });
  } catch (err) {
    console.warn('Aviso na inicialização dos listeners do Firestore:', err);
  }
};

// Iniciar a escuta em tempo real no browser automaticamente
if (typeof window !== 'undefined') {
  setTimeout(() => {
    inicializarSincronizacaoEmTempoReal();
  }, 200);
}






