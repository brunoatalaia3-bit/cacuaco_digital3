import { LucideIcon } from 'lucide-react';
import { 
  Store, Utensils, Warehouse, Building2, Church, 
  Heart, Users, Home, Shield, 
  Bus, MapPin, Navigation, Compass,
  Sparkles, Trophy, Palette, Flag,
  Droplet, Zap, Gauge, Flame,
  Hammer, Trees, Factory, Construction,
  Wheat, Fish, Sprout, Tractor,
  ShieldAlert, AlertTriangle, Scale, ClipboardCheck
} from 'lucide-react';

export interface DirecaoEntidade {
  id: string;
  dirId: string;
  nome: string;
  categoria: string;
  categoriaLabel: string;
  tipoGestao: 'publica' | 'privada' | 'comparticipada' | 'comunitaria';
  distrito: string;
  bairro: string;
  rua?: string;
  responsavelNome?: string;
  responsavelCargo?: string;
  telefone?: string;
  email?: string;
  horario?: string;
  status: 'Ativo' | 'Em Funcionamento' | 'Em Obra' | 'Regularizado' | 'Em Processo' | 'Inativo' | 'Inativa';
  indicadorPrincipal: {
    valor: string | number;
    rotulo: string;
  };
  indicadorSecundario?: {
    valor: string | number;
    rotulo: string;
  };
  servicos: string[];
  infraestruturas?: string[];
  detalhesTexto?: string;
  dataRegisto?: string;
  nifOuAlvara?: string;
  responsavelFoto?: string;
  fotoUrl?: string;
  director?: {
    nome: string;
    cargo: string;
    fotoUrl?: string;
    foto?: string;
  };
  infrastructurePhotos?: string[];
  foto_url?: string;
  imagens?: string[];
}

export interface CategoriaConfig {
  id: string;
  label: string;
  singularLabel: string;
  icon?: LucideIcon;
}

export interface DirecaoConfig {
  dirId: string;
  nomeDirecao: string;
  tituloHeader: string;
  subtituloHeader: string;
  badgeHeader: string;
  btnCadastrarLabel: string;
  corTema: string; // 'amber', 'purple', 'indigo', 'sky', 'emerald', 'blue', 'rose', 'red'
  badgeBgColor: string;
  badgeTextColor: string;
  badgeBorderColor: string;
  btnBgColor: string;
  btnHoverColor: string;
  icon: LucideIcon;
  categorias: CategoriaConfig[];
  card1Label: string;
  card2Label: string;
  card3Label: string;
  card4Label: string;
  card2CategoriaFiltro: string[]; // categorias que contam para o card 2
  card3CategoriaFiltro: string[]; // categorias que contam para o card 3
  card4CategoriaFiltro: string[]; // categorias que contam para o card 4
  camposExtrasTipo?: 'comercial' | 'social' | 'transporte' | 'cultura' | 'energia' | 'infraestrutura' | 'agricultura' | 'fiscalizacao';
}

export const DIRECAO_CONFIGS: Record<string, DirecaoConfig> = {
  // 1. DESENVOLVIMENTO ECONÓMICO
  promocao: {
    dirId: 'promocao',
    nomeDirecao: 'Direção Municipal de Promoção do Desenvolvimento Económico Integrado',
    tituloHeader: 'Catálogo e Cadastro de Estabelecimentos e Atividades Económicas',
    subtituloHeader: 'Registo unificado de lojas, cantinas, armazéns, mercados municipais, restaurantes, empresas, igrejas e outros estabelecimentos locais em Cacuaco.',
    badgeHeader: 'Comércio, Mercados e Fomento Local',
    btnCadastrarLabel: 'Cadastrar Estabelecimento Comercial',
    corTema: 'amber',
    badgeBgColor: 'bg-amber-50',
    badgeTextColor: 'text-amber-800',
    badgeBorderColor: 'border-amber-200',
    btnBgColor: 'bg-amber-600',
    btnHoverColor: 'hover:bg-amber-700',
    icon: Store,
    categorias: [
      { id: 'todos', label: 'Todos', singularLabel: 'Todos' },
      { id: 'mercado', label: 'Mercados', singularLabel: 'Mercado Municipal', icon: Store },
      { id: 'loja', label: 'Lojas', singularLabel: 'Loja Comercial', icon: Building2 },
      { id: 'cantina', label: 'Cantinas', singularLabel: 'Cantina / Minimercado', icon: Utensils },
      { id: 'armazem', label: 'Armazéns', singularLabel: 'Armazém / Depósito', icon: Warehouse },
      { id: 'restaurante', label: 'Restaurantes', singularLabel: 'Restaurante / Lanchonete', icon: Utensils },
      { id: 'empresa', label: 'Empresas', singularLabel: 'Empresa / Prestador', icon: Building2 },
      { id: 'igreja', label: 'Igrejas', singularLabel: 'Igreja / Local de Culto', icon: Church },
      { id: 'outro', label: 'Outros', singularLabel: 'Outro Estabelecimento', icon: Store }
    ],
    card1Label: 'Total de Estabelecimentos',
    card2Label: 'Mercados e Lojas',
    card3Label: 'Cantinas e Armazéns',
    card4Label: 'Empresas e Igrejas',
    card2CategoriaFiltro: ['mercado', 'loja', 'restaurante'],
    card3CategoriaFiltro: ['cantina', 'armazem'],
    card4CategoriaFiltro: ['empresa', 'igreja', 'outro'],
    camposExtrasTipo: 'comercial'
  },

  // 2. AÇÃO SOCIAL
  social: {
    dirId: 'social',
    nomeDirecao: 'Direção Municipal da Ação Social',
    tituloHeader: 'Rede de Apoio Social, Lares e Instituições de Solidariedade',
    subtituloHeader: 'Catálogo de orfanatos, instituições de caridade, centros de apoio comunitário, lares da terceira idade, associações e abrigos temporários em Cacuaco.',
    badgeHeader: 'Ação Social e Solidariedade Comunitária',
    btnCadastrarLabel: 'Cadastrar Entidade Social',
    corTema: 'purple',
    badgeBgColor: 'bg-purple-50',
    badgeTextColor: 'text-purple-800',
    badgeBorderColor: 'border-purple-200',
    btnBgColor: 'bg-purple-600',
    btnHoverColor: 'hover:bg-purple-700',
    icon: Heart,
    categorias: [
      { id: 'todos', label: 'Todas', singularLabel: 'Todas' },
      { id: 'orfanato', label: 'Orfanatos', singularLabel: 'Centro de Acolhimento / Orfanato', icon: Home },
      { id: 'lar', label: 'Lares', singularLabel: 'Lar da Terceira Idade', icon: Heart },
      { id: 'centro_apoio', label: 'Centros de Apoio', singularLabel: 'Centro de Apoio Social', icon: Users },
      { id: 'caridade', label: 'Caridade', singularLabel: 'Instituição de Caridade', icon: Sparkles },
      { id: 'associacao', label: 'Associações', singularLabel: 'Associação Comunitária', icon: Users },
      { id: 'abrigo', label: 'Abrigos', singularLabel: 'Abrigo Temporário', icon: Shield }
    ],
    card1Label: 'Total de Entidades Sociais',
    card2Label: 'Orfanatos e Lares',
    card3Label: 'Centros de Apoio',
    card4Label: 'Associações e Abrigos',
    card2CategoriaFiltro: ['orfanato', 'lar'],
    card3CategoriaFiltro: ['centro_apoio', 'caridade'],
    card4CategoriaFiltro: ['associacao', 'abrigo'],
    camposExtrasTipo: 'social'
  },

  // 3. TRANSPORTES E MOBILIDADE
  transportes: {
    dirId: 'transportes',
    nomeDirecao: 'Direção Municipal dos Transportes, Tráfego e Mobilidade',
    tituloHeader: 'Cadastro de Operadores, Paragens e Rotas de Mobilidade Urbana',
    subtituloHeader: 'Acompanhe as transportadoras cadastradas, praças de táxis e candongueiros, paragens oficiais, terminais e rotas secundárias no município de Cacuaco.',
    badgeHeader: 'Mobilidade Urbana e Tráfego',
    btnCadastrarLabel: 'Cadastrar Operador / Paragem / Rota',
    corTema: 'indigo',
    badgeBgColor: 'bg-indigo-50',
    badgeTextColor: 'text-indigo-800',
    badgeBorderColor: 'border-indigo-200',
    btnBgColor: 'bg-indigo-600',
    btnHoverColor: 'hover:bg-indigo-700',
    icon: Bus,
    categorias: [
      { id: 'todos', label: 'Todos', singularLabel: 'Todos' },
      { id: 'paragem', label: 'Paragens', singularLabel: 'Paragem Oficial', icon: MapPin },
      { id: 'terminal', label: 'Terminais', singularLabel: 'Terminal Rodoviário', icon: Navigation },
      { id: 'rota', label: 'Rotas', singularLabel: 'Rota de Transporte', icon: Compass },
      { id: 'transportadora', label: 'Transportadoras', singularLabel: 'Empresa Transportadora', icon: Bus },
      { id: 'taxi', label: 'Táxis / Candongueiros', singularLabel: 'Praça de Táxi / Associação', icon: Bus }
    ],
    card1Label: 'Total de Elementos de Mobilidade',
    card2Label: 'Paragens e Terminais',
    card3Label: 'Rotas Licenciadas',
    card4Label: 'Operadores e Táxis',
    card2CategoriaFiltro: ['paragem', 'terminal'],
    card3CategoriaFiltro: ['rota'],
    card4CategoriaFiltro: ['transportadora', 'taxi'],
    camposExtrasTipo: 'transporte'
  },

  // 4. CULTURA, TURISMO, JUVENTUDE E DESPORTO
  cultura: {
    dirId: 'cultura',
    nomeDirecao: 'Direção Municipal da Cultura, Turismo, Juventude e Desportos',
    tituloHeader: 'Equipamentos Culturais, Clubes, Turismo e Espaços Desportivos',
    subtituloHeader: 'Catálogo de clubes desportivos, campos comunitários, centros culturais, associações juvenis e atrações turísticas de Cacuaco.',
    badgeHeader: 'Cultura, Desporto e Juventude',
    btnCadastrarLabel: 'Cadastrar Espaço / Clube Cultural',
    corTema: 'purple',
    badgeBgColor: 'bg-purple-50',
    badgeTextColor: 'text-purple-800',
    badgeBorderColor: 'border-purple-200',
    btnBgColor: 'bg-purple-600',
    btnHoverColor: 'hover:bg-purple-700',
    icon: Sparkles,
    categorias: [
      { id: 'todos', label: 'Todos', singularLabel: 'Todos' },
      { id: 'clube', label: 'Clubes', singularLabel: 'Clube Desportivo', icon: Trophy },
      { id: 'campo', label: 'Campos', singularLabel: 'Campo / Polidesportivo', icon: Flag },
      { id: 'centro_cultural', label: 'Centros Culturais', singularLabel: 'Centro Cultural / Biblioteca', icon: Palette },
      { id: 'associacao', label: 'Associações', singularLabel: 'Associação Juvenil', icon: Users },
      { id: 'turismo', label: 'Pontos Turísticos', singularLabel: 'Ponto Turístico / Orla', icon: Sparkles },
      { id: 'centro_juvenil', label: 'Centros Juvenis', singularLabel: 'Centro Comunitário Juvenil', icon: Home }
    ],
    card1Label: 'Total de Espaços e Clubes',
    card2Label: 'Clubes e Campos',
    card3Label: 'Centros Culturais',
    card4Label: 'Turismo e Juventude',
    card2CategoriaFiltro: ['clube', 'campo'],
    card3CategoriaFiltro: ['centro_cultural', 'associacao'],
    card4CategoriaFiltro: ['turismo', 'centro_juvenil'],
    camposExtrasTipo: 'cultura'
  },

  // 5. ENERGIA E ÁGUAS
  energia: {
    dirId: 'energia',
    nomeDirecao: 'Direção Municipal de Energia e Águas',
    tituloHeader: 'Rede Pública de Chafarizes, Furos e Pontos de Distribuição de Energia',
    subtituloHeader: 'Registo e monitorização de chafarizes públicos, furos artesianos, reservatórios comunitários e infraestruturas elétricas de iluminação.',
    badgeHeader: 'Água Potável e Energia Local',
    btnCadastrarLabel: 'Cadastrar Ponto de Água / Energia',
    corTema: 'sky',
    badgeBgColor: 'bg-sky-50',
    badgeTextColor: 'text-sky-800',
    badgeBorderColor: 'border-sky-200',
    btnBgColor: 'bg-sky-600',
    btnHoverColor: 'hover:bg-sky-700',
    icon: Droplet,
    categorias: [
      { id: 'todos', label: 'Todas', singularLabel: 'Todas' },
      { id: 'chafariz', label: 'Chafarizes', singularLabel: 'Chafariz Comunitário', icon: Droplet },
      { id: 'furo', label: 'Furos Artesianos', singularLabel: 'Furo de Água Subterrânea', icon: Gauge },
      { id: 'reservatorio', label: 'Reservatórios', singularLabel: 'Reservatório / Centro de Distribuição', icon: Droplet },
      { id: 'energia', label: 'Postos de Energia', singularLabel: 'Posto de Transformação / Cabine', icon: Zap }
    ],
    card1Label: 'Total de Infraestruturas',
    card2Label: 'Chafarizes Públicos',
    card3Label: 'Furos e Reservatórios',
    card4Label: 'Pontos de Energia e PTs',
    card2CategoriaFiltro: ['chafariz'],
    card3CategoriaFiltro: ['furo', 'reservatorio'],
    card4CategoriaFiltro: ['energia'],
    camposExtrasTipo: 'energia'
  },

  // 6. INFRAESTRUTURAS, ORDENAMENTO, HABITAÇÃO E AMBIENTE
  infraestruturas: {
    dirId: 'infraestruturas',
    nomeDirecao: 'Direção Municipal das Infraestruturas, Ordenamento, Habitação e Ambiente',
    tituloHeader: 'Obras Públicas, Projetos Habitacionais, Espaços Verdes e Saneamento',
    subtituloHeader: 'Registo de obras em curso, loteamentos, bairros de habitação social, parques municipais, postos de saneamento e equipamentos urbanos de Cacuaco.',
    badgeHeader: 'Infraestruturas, Habitação e Ambiente',
    btnCadastrarLabel: 'Cadastrar Obra / Equipamento Urbano',
    corTema: 'emerald',
    badgeBgColor: 'bg-emerald-50',
    badgeTextColor: 'text-emerald-800',
    badgeBorderColor: 'border-emerald-200',
    btnBgColor: 'bg-emerald-600',
    btnHoverColor: 'hover:bg-emerald-700',
    icon: Construction,
    categorias: [
      { id: 'todos', label: 'Todos', singularLabel: 'Todos' },
      { id: 'obra', label: 'Obras Públicas', singularLabel: 'Obra de Infraestrutura / Vias', icon: Construction },
      { id: 'habitacao', label: 'Habitação', singularLabel: 'Projeto Habitacional / Loteamento', icon: Home },
      { id: 'espaco_verde', label: 'Espaços Verdes', singularLabel: 'Espaço Verde / Jardim Urbano', icon: Trees },
      { id: 'saneamento', label: 'Saneamento', singularLabel: 'Ponto de Saneamento / Drenagem', icon: Factory },
      { id: 'equipamento_urbano', label: 'Equipamentos Urbanos', singularLabel: 'Equipamento Urbano / Praça', icon: Hammer }
    ],
    card1Label: 'Total de Intervenções e Espaços',
    card2Label: 'Obras Públicas em Curso',
    card3Label: 'Projetos Habitacionais',
    card4Label: 'Ambiente e Saneamento',
    card2CategoriaFiltro: ['obra'],
    card3CategoriaFiltro: ['habitacao', 'equipamento_urbano'],
    card4CategoriaFiltro: ['espaco_verde', 'saneamento'],
    camposExtrasTipo: 'infraestrutura'
  },

  // 7. AGRICULTURA, PECUÁRIA E PESCAS
  agricultura: {
    dirId: 'agricultura',
    nomeDirecao: 'Direção Municipal da Agricultura, Pecuária e Pescas',
    tituloHeader: 'Cooperativas Agrícolas, Fazendas, Produtores e Centros Pesqueiros',
    subtituloHeader: 'Catálogo de cooperativas agropecuárias, fazendas do Funda e Mulenvos, pontos de desembarque de pesca artesanal e produtores rurais.',
    badgeHeader: 'Produção Agropecuária e Pescas',
    btnCadastrarLabel: 'Cadastrar Unidade Agropecuária / Pesqueira',
    corTema: 'emerald',
    badgeBgColor: 'bg-emerald-50',
    badgeTextColor: 'text-emerald-800',
    badgeBorderColor: 'border-emerald-200',
    btnBgColor: 'bg-emerald-600',
    btnHoverColor: 'hover:bg-emerald-700',
    icon: Wheat,
    categorias: [
      { id: 'todos', label: 'Todas', singularLabel: 'Todas' },
      { id: 'cooperativa', label: 'Cooperativas', singularLabel: 'Cooperativa Agrícola', icon: Users },
      { id: 'fazenda', label: 'Fazendas', singularLabel: 'Fazenda Agropecuária', icon: Tractor },
      { id: 'produtor', label: 'Produtores', singularLabel: 'Produtor Singular', icon: Sprout },
      { id: 'pesca', label: 'Pescas', singularLabel: 'Centro de Apoio à Pesca', icon: Fish },
      { id: 'pecuaria', label: 'Pecuária', singularLabel: 'Unidade Pecuária / Criação', icon: Wheat }
    ],
    card1Label: 'Total de Unidades Produtivas',
    card2Label: 'Cooperativas e Fazendas',
    card3Label: 'Produtores Cadastrados',
    card4Label: 'Pesca e Pecuária',
    card2CategoriaFiltro: ['cooperativa', 'fazenda'],
    card3CategoriaFiltro: ['produtor'],
    card4CategoriaFiltro: ['pesca', 'pecuaria'],
    camposExtrasTipo: 'agricultura'
  },

  // 8. FISCALIZAÇÃO E SEGURANÇA COMUNITÁRIA
  fiscalizacao: {
    dirId: 'fiscalizacao',
    nomeDirecao: 'Direção Municipal da Fiscalização e Segurança Comunitária',
    tituloHeader: 'Registo de Estabelecimentos, Obras e Atividades Fiscalizadas',
    subtituloHeader: 'Monitorização e controlo de conformidade de estabelecimentos comerciais, obras particulares, posturas municipais, autos e processos de fiscalização.',
    badgeHeader: 'Fiscalização e Posturas Municipais',
    btnCadastrarLabel: 'Registar Atividade / Inspeção Fiscalizada',
    corTema: 'red',
    badgeBgColor: 'bg-red-50',
    badgeTextColor: 'text-red-800',
    badgeBorderColor: 'border-red-200',
    btnBgColor: 'bg-red-600',
    btnHoverColor: 'hover:bg-red-700',
    icon: ShieldAlert,
    categorias: [
      { id: 'todos', label: 'Todas', singularLabel: 'Todas' },
      { id: 'estabelecimento', label: 'Estabelecimentos', singularLabel: 'Estabelecimento Fiscalizado', icon: Store },
      { id: 'obra', label: 'Obras Inspecionadas', singularLabel: 'Obra / Construção Fiscalizada', icon: Construction },
      { id: 'mercado', label: 'Mercados & Feiras', singularLabel: 'Zona Comercial / Feira Fiscalizada', icon: ClipboardCheck },
      { id: 'processo', label: 'Processos & Autos', singularLabel: 'Processo / Auto Notificado', icon: Scale }
    ],
    card1Label: 'Total de Ações e Alvos Fiscalizados',
    card2Label: 'Comércios Fiscalizados',
    card3Label: 'Obras Inspecionadas',
    card4Label: 'Processos Regularizados',
    card2CategoriaFiltro: ['estabelecimento'],
    card3CategoriaFiltro: ['obra'],
    card4CategoriaFiltro: ['mercado', 'processo'],
    camposExtrasTipo: 'fiscalizacao'
  }
};

// DADOS INICIAIS PRE-SEMINADOS POR DIREÇÃO (Ricos, realistas e específicos para Cacuaco)
export const INITIAL_DIRECAO_ENTIDADES: Record<string, DirecaoEntidade[]> = {
  // 1. DESENVOLVIMENTO ECONÓMICO
  promocao: [
    {
      id: 'prom-1',
      dirId: 'promocao',
      nome: 'Mercado Municipal do Kicolo',
      categoria: 'mercado',
      categoriaLabel: 'Mercado Municipal',
      tipoGestao: 'publica',
      distrito: 'Kicolo',
      bairro: 'Kicolo Comercial',
      rua: 'Estrada de Cacuaco / Kicolo',
      responsavelNome: 'Mateus Francisco',
      responsavelCargo: 'Administrador do Mercado',
      telefone: '+244 923 100 400',
      email: 'mercado.kicolo@cacuaco.gov.ao',
      horario: '06:00 - 18:00 (Terça a Domingo)',
      status: 'Ativo',
      indicadorPrincipal: { valor: 1200, rotulo: 'Bancadas Ativas' },
      indicadorSecundario: { valor: 45, rotulo: 'Fiscais / Operadores' },
      servicos: ['Venda de Produtos Perecíveis', 'Vestuário e Calçados', 'Fiscalização Sanitária', 'Bancadas Padronizadas'],
      infraestruturas: ['1200 Bancadas Cobertas', 'Balneários Públicos', 'Câmara Frigorífica', 'Parque de Cargas'],
      detalhesTexto: 'Principal entreposto de abastecimento hortícola e bens alimentares de Cacuaco, servindo milhares de famílias diariamente.',
      nifOuAlvara: 'ALV-MERC-2024-001'
    },
    {
      id: 'prom-2',
      dirId: 'promocao',
      nome: 'Cantina e Refeitório Comunitário da Sede',
      categoria: 'cantina',
      categoriaLabel: 'Cantina / Refeitório',
      tipoGestao: 'comparticipada',
      distrito: 'Cacuaco Sede',
      bairro: 'Vila Sede',
      rua: 'Rua do Refeitório Municipal',
      responsavelNome: 'Filomena Cardoso',
      responsavelCargo: 'Gerente da Cantina',
      telefone: '+244 912 334 500',
      email: 'cantina.sede@cacuaco.gov.ao',
      horario: '08:00 - 19:00',
      status: 'Ativo',
      indicadorPrincipal: { valor: 450, rotulo: 'Utentes Diários' },
      indicadorSecundario: { valor: 12, rotulo: 'Trabalhadores' },
      servicos: ['Venda de Alimentos de Cesta Básica', 'Refeições Económicas', 'Atendimento Comunitário'],
      infraestruturas: ['Cozinha Industrial', 'Refeitório com 180 Lugares', 'Depósito Climatizado'],
      detalhesTexto: 'Estabelecimento focado em bens de consumo essencial a preços tabelados para apoio às famílias locais.',
      nifOuAlvara: 'NIF-5419082312'
    },
    {
      id: 'prom-3',
      dirId: 'promocao',
      nome: 'Armazém Logístico de Insumos dos Mulenvos',
      categoria: 'armazem',
      categoriaLabel: 'Armazém / Depósito',
      tipoGestao: 'publica',
      distrito: 'Mulenvos',
      bairro: 'Mulenvos Centro',
      rua: 'Estrada das Oficinas, Km 14',
      responsavelNome: 'Joaquim Neto',
      responsavelCargo: 'Chefe de Logística',
      telefone: '+244 923 881 990',
      email: 'armazem.mulenvos@cacuaco.gov.ao',
      horario: '07:30 - 16:30',
      status: 'Ativo',
      indicadorPrincipal: { valor: '800 m²', rotulo: 'Área Coberta' },
      indicadorSecundario: { valor: 8, rotulo: 'Operadores de Carga' },
      servicos: ['Armazenamento de Bens Alimentares', 'Distribuição a Comerciantes', 'Controlo de Stocks Locais'],
      infraestruturas: ['Nave Industrial Coberta', 'Docas de Carga e Descarga', 'Câmaras Frias'],
      detalhesTexto: 'Armazém regulador de apoio ao comércio retalhista e cantinas nos distritos dos Mulenvos e Sequele.',
      nifOuAlvara: 'ALV-ARM-2025-089'
    },
    {
      id: 'prom-4',
      dirId: 'promocao',
      nome: 'Hipermercado e Lojas Candando Cacuaco',
      categoria: 'loja',
      categoriaLabel: 'Loja / Supermercado',
      tipoGestao: 'privada',
      distrito: 'Cacuaco Sede',
      bairro: 'Bairro dos Pescadores',
      rua: 'Estrada Nacional 100',
      responsavelNome: 'Eng. Nelson Costa',
      responsavelCargo: 'Diretor de Loja',
      telefone: '+244 944 552 110',
      email: 'contacto@candando-cacuaco.ao',
      horario: '08:00 - 21:00 (Todos os dias)',
      status: 'Ativo',
      indicadorPrincipal: { valor: 85, rotulo: 'Postos de Emprego' },
      indicadorSecundario: { valor: '2.500 m²', rotulo: 'Área Comercial' },
      servicos: ['Supermercado Geral', 'Padaria e Pastelaria', 'Talho e Peixaria', 'Eletrodomésticos'],
      infraestruturas: ['Estacionamento com 150 Lugares', 'Caixas Rápidas', 'Gerador de Emergência 500kVA'],
      detalhesTexto: 'Grande superfície retalhista com alvará comercial regularizado e fornecimento de produtos nacionais.',
      nifOuAlvara: 'ALV-COM-99820-2023'
    },
    {
      id: 'prom-5',
      dirId: 'promocao',
      nome: 'Paróquia São João Baptista de Cacuaco',
      categoria: 'igreja',
      categoriaLabel: 'Igreja / Local de Culto',
      tipoGestao: 'comunitaria',
      distrito: 'Cacuaco Sede',
      bairro: 'Vila Sede',
      rua: 'Largo da Igreja Católica',
      responsavelNome: 'Padre Adelino Gomes',
      responsavelCargo: 'Pároco',
      telefone: '+244 923 440 210',
      email: 'paroquia.cacuaco@dioceseluanda.ao',
      horario: 'Secretaria: 08:30 - 15:30',
      status: 'Ativo',
      indicadorPrincipal: { valor: 1800, rotulo: 'Membros Comunitários' },
      indicadorSecundario: { valor: 4, rotulo: 'Projetos Sociais' },
      servicos: ['Cultos Religiosos e Sacramentos', 'Apoio Social à Família', 'Alfabetização de Adultos', 'Distribuição de Alimentos'],
      infraestruturas: ['Templo Paroquial (800 lugares)', 'Salão Comunitário', 'Centro Social Paroquial'],
      detalhesTexto: 'Instituição religiosa histórica em Cacuaco com amplo envolvimento nas ações comunitárias e apoio aos jovens.',
      nifOuAlvara: 'REG-REL-CAC-1972'
    },
    {
      id: 'prom-6',
      dirId: 'promocao',
      nome: 'Restaurante e Esplanada Mar e Sol',
      categoria: 'restaurante',
      categoriaLabel: 'Restaurante / Lanchonete',
      tipoGestao: 'privada',
      distrito: 'Cacuaco Sede',
      bairro: 'Orla Costeira',
      rua: 'Marginal da Praia de Cacuaco',
      responsavelNome: 'Dra. Isabel Quaresma',
      responsavelCargo: 'Proprietária',
      telefone: '+244 912 600 788',
      email: 'reservas@maresol-cacuaco.ao',
      horario: '11:00 - 23:00 (Terça a Domingo)',
      status: 'Ativo',
      indicadorPrincipal: { valor: 120, rotulo: 'Lugares Sentados' },
      indicadorSecundario: { valor: 16, rotulo: 'Funcionários' },
      servicos: ['Gastronomia Típica Angolana', 'Peixe Fresco da Baía', 'Eventos e Confraternizações'],
      infraestruturas: ['Esplanada Vista-Mar', 'Cozinha Homologada', 'Parque de Estacionamento'],
      detalhesTexto: 'Restaurante tradicional de gastronomia costeira, promovendo a cultura e turismo gastronómico de Cacuaco.',
      nifOuAlvara: 'ALV-REST-2024-041'
    }
  ],

  // 2. AÇÃO SOCIAL
  social: [
    {
      id: 'soc-1',
      dirId: 'social',
      nome: 'Centro de Acolhimento e Orfanato Lar da Esperança',
      categoria: 'orfanato',
      categoriaLabel: 'Orfanato / Centro de Acolhimento',
      tipoGestao: 'comparticipada',
      distrito: 'Cacuaco Sede',
      bairro: 'Bairro Belo Monte',
      rua: 'Rua da Fraternidade, nº 42',
      responsavelNome: 'Madre Margarida de Sousa',
      responsavelCargo: 'Diretora do Lar',
      telefone: '+244 923 112 334',
      email: 'orfanato.esperanca@cacuaco.gov.ao',
      horario: 'Permanente 24h',
      status: 'Ativo',
      indicadorPrincipal: { valor: 85, rotulo: 'Crianças Acolhidas' },
      indicadorSecundario: { valor: 18, rotulo: 'Educadores / Monitores' },
      servicos: ['Acolhimento Residencial', 'Alimentação e Nutrição', 'Acompanhamento Escolar', 'Apoio Psicológico'],
      infraestruturas: ['4 Dormitórios Climatizados', 'Refeitório Comunitário', 'Biblioteca Infantil', 'Campo de Recreio'],
      detalhesTexto: 'Instituição que acolhe crianças em situação de vulnerabilidade e orfandade com apoio da Administração Municipal.',
      nifOuAlvara: 'REG-MAS-2023-019'
    },
    {
      id: 'soc-2',
      dirId: 'social',
      nome: 'Lar de Apoio à Terceira Idade Viver com Dignidade',
      categoria: 'lar',
      categoriaLabel: 'Lar da Terceira Idade',
      tipoGestao: 'publica',
      distrito: 'Mulenvos',
      bairro: 'Mulenvos de Baixo',
      rua: 'Rua dos Anciãos',
      responsavelNome: 'Dra. Celeste Muondo',
      responsavelCargo: 'Coordenadora Social',
      telefone: '+244 912 770 889',
      email: 'lar.idosos@cacuaco.gov.ao',
      horario: 'Permanente 24h',
      status: 'Ativo',
      indicadorPrincipal: { valor: 45, rotulo: 'Idosos Residentes' },
      indicadorSecundario: { valor: 14, rotulo: 'Cuidadores de Saúde' },
      servicos: ['Alojamento e Alimentação Adaptada', 'Acompanhamento Geriátrico', 'Atividades Ocupacionais e Fisioterapia'],
      infraestruturas: ['Enfermaria de Suporte', 'Sala de Convívio com TV', 'Jardim de Lazer Terapêutico'],
      detalhesTexto: 'Unidade pública dedicada à proteção integral e dignidade dos cidadãos seniores desprovidos de suporte familiar.',
      nifOuAlvara: 'PUB-SOC-2024-002'
    },
    {
      id: 'soc-3',
      dirId: 'social',
      nome: 'Centro de Apoio à Família e Mulher Vulnerável do Kicolo',
      categoria: 'centro_apoio',
      categoriaLabel: 'Centro de Apoio Social',
      tipoGestao: 'publica',
      distrito: 'Kicolo',
      bairro: 'Kicolo Centro',
      rua: 'Travessa da Cidadania',
      responsavelNome: 'Dr. Bento Candimba',
      responsavelCargo: 'Assistente Social Chefe',
      telefone: '+244 931 445 660',
      email: 'apoio.familia@cacuaco.gov.ao',
      horario: '08:00 - 16:00',
      status: 'Ativo',
      indicadorPrincipal: { valor: 320, rotulo: 'Famílias Acompanhadas' },
      indicadorSecundario: { valor: 6, rotulo: 'Assistentes Sociais' },
      servicos: ['Encaminhamento para Programas Sociais (Kwenda)', 'Mediação Familiar', 'Formação em Artes e Ofícios'],
      infraestruturas: ['Gabinete de Atendimento Confidencial', 'Sala de Formação de Costura', 'Espaço Criança'],
      detalhesTexto: 'Espaço de escuta ativa e inclusão produtiva de chefes de família no município de Cacuaco.',
      nifOuAlvara: 'PUB-SOC-2023-011'
    }
  ],

  // 3. TRANSPORTES E MOBILIDADE
  transportes: [
    {
      id: 'trans-1',
      dirId: 'transportes',
      nome: 'Terminal Rodoviário Intermunicipal de Cacuaco Sede',
      categoria: 'terminal',
      categoriaLabel: 'Terminal Rodoviário',
      tipoGestao: 'publica',
      distrito: 'Cacuaco Sede',
      bairro: 'Vila Sede',
      rua: 'Largo da Estação Rodoviária',
      responsavelNome: 'Inspetor Carlos Panzo',
      responsavelCargo: 'Diretor do Terminal',
      telefone: '+244 923 700 810',
      email: 'terminal.sede@cacuaco.gov.ao',
      horario: '05:00 - 22:00',
      status: 'Ativo',
      indicadorPrincipal: { valor: 24, rotulo: 'Cais de Embarque' },
      indicadorSecundario: { valor: 180, rotulo: 'Viagens Diárias' },
      servicos: ['Embarque e Desembarque Coletivo', 'Bilheteira Integrada', 'Fiscalização de Tacógrafos e Lotação'],
      infraestruturas: ['Plataformas Cobertas', 'Sala de Espera Climatizada', 'Posto Policial Municipal', 'Sanitários Públicos'],
      detalhesTexto: 'Nó central de mobilidade ligando Cacuaco a Luanda, Viana, Cazenga e províncias a norte.',
      nifOuAlvara: 'TERM-MUN-2024-01'
    },
    {
      id: 'trans-2',
      dirId: 'transportes',
      nome: 'Praça Central de Táxis dos Mulenvos',
      categoria: 'taxi',
      categoriaLabel: 'Praça de Táxi / Candongueiro',
      tipoGestao: 'comparticipada',
      distrito: 'Mulenvos',
      bairro: 'Mulenvos de Baixo',
      rua: 'Rotunda dos Mulenvos',
      responsavelNome: 'Sr. António Domingos (Té-Té)',
      responsavelCargo: 'Delegado da Associação de Táxis',
      telefone: '+244 912 400 900',
      email: 'praca.mulenvos@cacuaco.gov.ao',
      horario: '05:30 - 21:00',
      status: 'Ativo',
      indicadorPrincipal: { valor: 140, rotulo: 'Viaturas Cadastradas' },
      indicadorSecundario: { valor: 5, rotulo: 'Linhas Ativas' },
      servicos: ['Embarque Ordenado de Passageiros', 'Controlo de Tarifas Tabeladas', 'Inspeção Visual de Segurança'],
      infraestruturas: ['Baias de Paragem Pintadas', 'Abrigo para Passageiros', 'Posto de Apoio ao Condutor'],
      detalhesTexto: 'Praça devidamente legalizada pela Direção dos Transportes para evitar congestionamentos na via principal.',
      nifOuAlvara: 'PRAC-TAX-2024-08'
    },
    {
      id: 'trans-3',
      dirId: 'transportes',
      nome: 'Paragem Regulada do Desvio da Cimangola',
      categoria: 'paragem',
      categoriaLabel: 'Paragem Oficial',
      tipoGestao: 'publica',
      distrito: 'Kicolo',
      bairro: 'Cimangola',
      rua: 'Estrada de Cacuaco, Km 9',
      responsavelNome: 'Fiscal Pedro Manuel',
      responsavelCargo: 'Fiscal de Paragem',
      telefone: '+244 933 211 445',
      horario: '05:00 - 22:30',
      status: 'Ativo',
      indicadorPrincipal: { valor: 8500, rotulo: 'Passageiros / Dia' },
      indicadorSecundario: { valor: 12, rotulo: 'Rotas Concorrentes' },
      servicos: ['Paragem Segura para Autocarros TCUL e Macom', 'Apeadeiro de Candongueiros', 'Passadeira de Peões'],
      infraestruturas: ['Pala Coberta Metálica', 'Bancos de Betão', 'Iluminação LED com Painel Solar'],
      detalhesTexto: 'Ponto neurálgico de trânsito pedonal e troca de transportes de alta afluência comunitária.',
      nifOuAlvara: 'PAR-REG-2025-03'
    }
  ],

  // 4. CULTURA, TURISMO, JUVENTUDE E DESPORTOS
  cultura: [
    {
      id: 'cul-1',
      dirId: 'cultura',
      nome: 'Centro Cultural Municipal e Biblioteca Agostinho Neto',
      categoria: 'centro_cultural',
      categoriaLabel: 'Centro Cultural / Biblioteca',
      tipoGestao: 'publica',
      distrito: 'Cacuaco Sede',
      bairro: 'Vila Sede',
      rua: 'Avenida da Cultura',
      responsavelNome: 'Prof. Garcia Sebastião',
      responsavelCargo: 'Diretor do Centro',
      telefone: '+244 923 889 001',
      email: 'cultura.biblioteca@cacuaco.gov.ao',
      horario: '08:00 - 17:30',
      status: 'Ativo',
      indicadorPrincipal: { valor: 350, rotulo: 'Lugares no Auditório' },
      indicadorSecundario: { valor: 5200, rotulo: 'Livros Catalogados' },
      servicos: ['Espetáculos de Teatro e Dança Tradicional', 'Sala de Leitura e Computadores', 'Exposições de Artes Plásticas'],
      infraestruturas: ['Auditório com Som e Luz', 'Sala de Estudos Infanto-Juvenil', 'Galeria de Arte Municipal'],
      detalhesTexto: 'Polo agregador da vida artística e cultural dos jovens e coletividades artísticas de Cacuaco.',
      nifOuAlvara: 'CUL-PUB-2023-01'
    },
    {
      id: 'cul-2',
      dirId: 'cultura',
      nome: 'Campo Polidesportivo e Clube dos Jovens do Sequele',
      categoria: 'campo',
      categoriaLabel: 'Campo / Polidesportivo',
      tipoGestao: 'publica',
      distrito: 'Sequele',
      bairro: 'Centralidade do Sequele',
      rua: 'Zona Desportiva dos Blocos B',
      responsavelNome: 'Técnico Daniel Cambuta',
      responsavelCargo: 'Gestor do Polidesportivo',
      telefone: '+244 912 550 440',
      email: 'desporto.sequele@cacuaco.gov.ao',
      horario: '06:00 - 21:00',
      status: 'Ativo',
      indicadorPrincipal: { valor: 600, rotulo: 'Atletas Semanais' },
      indicadorSecundario: { valor: 8, rotulo: 'Escalões de Formação' },
      servicos: ['Futebol de Salão e Basquetebol', 'Ginástica Comunitária para Idosos', 'Torneios Interbairros'],
      infraestruturas: ['Piso Sintético com Marcação Oficial', 'Tabelas de Basquetebol', 'Balneários com Água Quente', 'Bancada para 400 espetadores'],
      detalhesTexto: 'Espaço de fomento à saúde física, inclusão de jovens e prevenção do sedentarismo.',
      nifOuAlvara: 'DESP-POL-2024-12'
    },
    {
      id: 'cul-3',
      dirId: 'cultura',
      nome: 'Complexo Histórico e Miradouro da Praia de Cacuaco',
      categoria: 'turismo',
      categoriaLabel: 'Espaço Turístico',
      tipoGestao: 'publica',
      distrito: 'Cacuaco Sede',
      bairro: 'Bairro dos Pescadores',
      rua: 'Marginal Histórica',
      responsavelNome: 'Dra. Luísa Matamba',
      responsavelCargo: 'Curadora Turística',
      telefone: '+244 923 102 998',
      email: 'turismo@cacuaco.gov.ao',
      horario: 'Aberto ao público 24h',
      status: 'Ativo',
      indicadorPrincipal: { valor: '1.2 km', rotulo: 'Extensão da Orla' },
      indicadorSecundario: { valor: 3, rotulo: 'Monumentos Históricos' },
      servicos: ['Passeios Turísticos e Fotografia', 'Visitas Guiadas a Escolas', 'Feira de Artesanato aos Sábados'],
      infraestruturas: ['Passadiço em Madeira', 'Posto de Informação Turística', 'Iluminação Cénica Noturna'],
      detalhesTexto: 'Local de elevado valor histórico marítimo e pesqueiro, ponto de atração de visitantes a Cacuaco.',
      nifOuAlvara: 'TUR-MON-2023-04'
    }
  ],

  // 5. ENERGIA E ÁGUAS
  energia: [
    {
      id: 'ene-1',
      dirId: 'energia',
      nome: 'Chafariz Comunitário Modelo nº 14 dos Mulenvos',
      categoria: 'chafariz',
      categoriaLabel: 'Chafariz Público',
      tipoGestao: 'publica',
      distrito: 'Mulenvos',
      bairro: 'Mulenvos de Cima',
      rua: 'Rua do Tanque de Água',
      responsavelNome: 'Operador Ambrósio Dinis',
      responsavelCargo: 'Zelador do Chafariz',
      telefone: '+244 923 661 229',
      horario: '06:30 - 11:30 | 15:00 - 18:30',
      status: 'Ativo',
      indicadorPrincipal: { valor: 8, rotulo: 'Torneiras de Abastecimento' },
      indicadorSecundario: { valor: 450, rotulo: 'Famílias Beneficiadas' },
      servicos: ['Distribuição de Água Tratada', 'Controlo de Higienização de Recipientes', 'Registo de Consumo Diário'],
      infraestruturas: ['Tanque de Acumulação 20.000 Litros', 'Sistema Clorador Automático', 'Pavimento Cimentado com Escoamento'],
      detalhesTexto: 'Ponto vital de abastecimento regular de água canalizada supervisionado em conjunto com a EPAL.',
      nifOuAlvara: 'AGU-CHAF-2024-014'
    },
    {
      id: 'ene-2',
      dirId: 'energia',
      nome: 'Furo Artesiano e Centro de Distribuição da Funda',
      categoria: 'furo',
      categoriaLabel: 'Furo de Água / Sistema Isolado',
      tipoGestao: 'publica',
      distrito: 'Funda',
      bairro: 'Funda Sede',
      rua: 'Estrada do Quilómetro 30',
      responsavelNome: 'Eng. Maurício Ginga',
      responsavelCargo: 'Técnico de Recursos Hídricos',
      telefone: '+244 912 880 771',
      email: 'funda.aguas@cacuaco.gov.ao',
      horario: '06:00 - 18:00',
      status: 'Ativo',
      indicadorPrincipal: { valor: '65 m³/h', rotulo: 'Caudal de Extração' },
      indicadorSecundario: { valor: 120, rotulo: 'Profundidade do Furo (m)' },
      servicos: ['Captação de Água Subterrânea Doce', 'Tratamento por Filtros de Areia', 'Abastecimento a Camiões Cisterna e Chafarizes'],
      infraestruturas: ['Bomba Submersível Trifásica', 'Gerador Auxiliar de 60kVA', 'Reservatório Metálico Elevado 50.000L'],
      detalhesTexto: 'Infraestrutura estratégica para garantir água limpa à zona rural e aos agricultores da Funda.',
      nifOuAlvara: 'AGU-FUR-2023-08'
    },
    {
      id: 'ene-3',
      dirId: 'energia',
      nome: 'Posto de Transformação e Iluminação da Via Expressa (PT-08)',
      categoria: 'energia',
      categoriaLabel: 'Posto de Energia / Iluminação',
      tipoGestao: 'publica',
      distrito: 'Cacuaco Sede',
      bairro: 'Belo Monte Sul',
      rua: 'Corredor da Via Expressa Cacuaco-Viana',
      responsavelNome: 'Eng. Alberto Simão',
      responsavelCargo: 'Chefe de Manutenção Elétrica',
      telefone: '+244 931 990 112',
      email: 'iluminacao@cacuaco.gov.ao',
      horario: 'Monitorização Contínua 24h',
      status: 'Ativo',
      indicadorPrincipal: { valor: '630 kVA', rotulo: 'Capacidade do PT' },
      indicadorSecundario: { valor: 120, rotulo: 'Candeeiros LED Alimentados' },
      servicos: ['Iluminação Pública Noturna', 'Redução de Acidentes e Aumento de Segurança', 'Alimentação a Bairros Próximos'],
      infraestruturas: ['Transformador Trifásico a Óleo', 'Quadro Geral de Baixa Tensão', 'Disjuntores Diferenciais Automáticos'],
      detalhesTexto: 'Ponto elétrico articulado com a ENDE para garantia de circulação noturna segura dos munícipes.',
      nifOuAlvara: 'ENE-PT-2024-88'
    }
  ],

  // 6. INFRAESTRUTURAS, ORDENAMENTO, HABITAÇÃO E AMBIENTE
  infraestruturas: [
    {
      id: 'inf-1',
      dirId: 'infraestruturas',
      nome: 'Obra de Asfaltamento e Drenagem da Estrada do Kicolo',
      categoria: 'obra',
      categoriaLabel: 'Obra Pública em Curso',
      tipoGestao: 'publica',
      distrito: 'Kicolo',
      bairro: 'Kicolo Norte',
      rua: 'Eixo Viário Kicolo - Cacuaco Sede',
      responsavelNome: 'Eng. Manuel Domingos',
      responsavelCargo: 'Fiscal de Obra',
      telefone: '+244 923 554 112',
      email: 'obras.kicolo@cacuaco.gov.ao',
      horario: '07:00 - 17:00 (Segunda a Sábado)',
      status: 'Em Obra',
      indicadorPrincipal: { valor: '4.8 km', rotulo: 'Extensão Viária' },
      indicadorSecundario: { valor: '75%', rotulo: 'Execução Física' },
      servicos: ['Terraplanagem e Pavimentação Asfáltica', 'Construção de Valas de Drenagem Cobertas', 'Passeios e Sinalização Horizontal'],
      infraestruturas: ['Canteiro de Obras Ativo', 'Laboratório de Controlo de Solos', 'Sinalização Provisória de Desvios'],
      detalhesTexto: 'Intervenção estruturante para eliminar inundações e facilitar a circulação de veículos de transporte coletivo.',
      nifOuAlvara: 'OBR-PUB-2024-003'
    },
    {
      id: 'inf-2',
      dirId: 'infraestruturas',
      nome: 'Parque Ecológico Urbano e Zona Verde da Centralidade do Sequele',
      categoria: 'espaco_verde',
      categoriaLabel: 'Espaço Verde / Jardim',
      tipoGestao: 'publica',
      distrito: 'Sequele',
      bairro: 'Setor Verde do Sequele',
      rua: 'Largo das Acácias',
      responsavelNome: 'Engª. Paula Cassoma',
      responsavelCargo: 'Gestora do Parque',
      telefone: '+244 912 660 332',
      email: 'ambiente.sequele@cacuaco.gov.ao',
      horario: '06:00 - 20:00 (Diário)',
      status: 'Ativo',
      indicadorPrincipal: { valor: '15.000 m²', rotulo: 'Área Verde Preservada' },
      indicadorSecundario: { valor: 850, rotulo: 'Árvores Nativas Plantadas' },
      servicos: ['Lazer e Recreação Familiar', 'Caminhadas ao Ar Livre', 'Educação Ambiental para Escolas'],
      infraestruturas: ['Circuito Pedonal em Calçada', 'Bancos de Jardim', 'Papeleiras de Separação Seletiva', 'Sistema de Rega'],
      detalhesTexto: 'Espaço verde pioneiro para promoção da qualidade do ar e convívio saudável da comunidade de Cacuaco.',
      nifOuAlvara: 'AMB-PARQ-2023-01'
    },
    {
      id: 'inf-3',
      dirId: 'infraestruturas',
      nome: 'Estação de Transbordo e Triagem de Resíduos Sólidos da Sede',
      categoria: 'saneamento',
      categoriaLabel: 'Estação de Saneamento',
      tipoGestao: 'publica',
      distrito: 'Cacuaco Sede',
      bairro: 'Zona de Expansão Norte',
      rua: 'Acesso à Antiga Lixeira',
      responsavelNome: 'Sr. Fernando Kituxi',
      responsavelCargo: 'Superintendente de Limpeza Urbana',
      telefone: '+244 933 441 229',
      email: 'saneamento@cacuaco.gov.ao',
      horario: 'Operacional 24h',
      status: 'Ativo',
      indicadorPrincipal: { valor: '180 Ton/Dia', rotulo: 'Capacidade de Tratamento' },
      indicadorSecundario: { valor: 24, rotulo: 'Camiões Compactadores' },
      servicos: ['Triagem de Materiais Recicláveis (Plástico e Metal)', 'Compactação para Aterro Sanitário', 'Lavagem e Desinfeção de Contentores'],
      infraestruturas: ['Balança Rodoviária Eletrónica', 'Prensa Industrial de Resíduos', 'Tanque de Retenção de Chorume'],
      detalhesTexto: 'Unidade essencial para erradicar focos de lixo nos bairros e garantir a salubridade pública.',
      nifOuAlvara: 'SAN-EST-2024-05'
    }
  ],

  // 7. AGRICULTURA, PECUÁRIA E PESCAS
  agricultura: [
    {
      id: 'agr-1',
      dirId: 'agricultura',
      nome: 'Cooperativa Agropecuária União dos Camponeses da Funda',
      categoria: 'cooperativa',
      categoriaLabel: 'Cooperativa Agrícola',
      tipoGestao: 'comunitaria',
      distrito: 'Funda',
      bairro: 'Funda Vale Verde',
      rua: 'Estrada das Hortas Comunitárias',
      responsavelNome: 'Soba Miguel Kassanje',
      responsavelCargo: 'Presidente da Cooperativa',
      telefone: '+244 923 998 776',
      email: 'coop.funda@cacuaco.gov.ao',
      horario: '06:00 - 16:30',
      status: 'Ativo',
      indicadorPrincipal: { valor: 220, rotulo: 'Camponeses Associados' },
      indicadorSecundario: { valor: '180 ha', rotulo: 'Área Cultivada' },
      servicos: ['Cultivo de Hortícolas (Tomate, Couve, Mandioca e Cebola)', 'Partilha de Tratores e Alfaias Agrícolas', 'Venda Direta aos Mercados de Luanda'],
      infraestruturas: ['2 Tratores Agrícolas Comunitários', 'Armazém de Conservação de Sementes', 'Canal de Irrigação a partir do Rio Bengo'],
      detalhesTexto: 'Maior polo cooperativo agrícola de Cacuaco, fornecedor vital de alimentos frescos ao mercado do Kicolo.',
      nifOuAlvara: 'AGR-COOP-2023-004'
    },
    {
      id: 'agr-2',
      dirId: 'agricultura',
      nome: 'Centro de Apoio à Pesca Artesanal da Baía de Cacuaco',
      categoria: 'pesca',
      categoriaLabel: 'Centro Pesqueiro / Desembarque',
      tipoGestao: 'publica',
      distrito: 'Cacuaco Sede',
      bairro: 'Bairro dos Pescadores',
      rua: 'Praia do Porto de Pesca',
      responsavelNome: 'Mestre Pescador José Kimbamba',
      responsavelCargo: 'Coordenador da Brigada Pesqueira',
      telefone: '+244 912 110 558',
      email: 'pescas.cacuaco@cacuaco.gov.ao',
      horario: '04:30 - 17:00 (Todos os dias)',
      status: 'Ativo',
      indicadorPrincipal: { valor: 95, rotulo: 'Embarcações Cadastradas' },
      indicadorSecundario: { valor: '8.5 Ton/Sem', rotulo: 'Pescado Desembarcado' },
      servicos: ['Desembarque e Inspeção de Pescado', 'Fornecimento de Gelo Escamado', 'Apoio na Manutenção de Motores Fora-de-Borda'],
      infraestruturas: ['Rampa de Varagem de Barcos', 'Fábrica de Gelo de 5 Ton/dia', 'Bancadas de Salga e Secagem'],
      detalhesTexto: 'Ponto histórico e económico onde centenas de famílias tiram o seu sustento da faina marítima.',
      nifOuAlvara: 'PESC-AP-2023-01'
    },
    {
      id: 'agr-3',
      dirId: 'agricultura',
      nome: 'Fazenda Agroindustrial Kifangondo Verde',
      categoria: 'fazenda',
      categoriaLabel: 'Fazenda Agropecuária',
      tipoGestao: 'privada',
      distrito: 'Kicolo',
      bairro: 'Kifangondo Agrícola',
      rua: 'Estrada do Desvio do Rio Bengo',
      responsavelNome: 'Dr. Rui Alentejano',
      responsavelCargo: 'Diretor de Produção',
      telefone: '+244 931 772 001',
      email: 'kifangondo.verde@fazendas.ao',
      horario: '07:00 - 17:00',
      status: 'Ativo',
      indicadorPrincipal: { valor: '95 ha', rotulo: 'Área com Pivot de Rega' },
      indicadorSecundario: { valor: 450, rotulo: 'Cabras e Ovelhas' },
      servicos: ['Produção de Frutícolas (Banana e Papaia)', 'Criação de Pequenos Ruminantes', 'Distribuição a Redes de Hipermercados'],
      infraestruturas: ['Pivots Centrais de Rega', 'Aprisco Climatizado', 'Câmara de Maturação de Banana'],
      detalhesTexto: 'Unidade moderna agropecuária com alvará e boas práticas ambientais junto às margens do Bengo.',
      nifOuAlvara: 'AGR-FAZ-2024-09'
    }
  ],

  // 8. FISCALIZAÇÃO E SEGURANÇA COMUNITÁRIA
  fiscalizacao: [
    {
      id: 'fisc-1',
      dirId: 'fiscalizacao',
      nome: 'Brigada de Fiscalização Comercial do Mercado do Kicolo',
      categoria: 'estabelecimento',
      categoriaLabel: 'Estabelecimentos / Atividade Comercial',
      tipoGestao: 'publica',
      distrito: 'Kicolo',
      bairro: 'Kicolo Comercial',
      rua: 'Perímetro do Mercado Municipal',
      responsavelNome: 'Subinspetor David Kanza',
      responsavelCargo: 'Chefe de Brigada',
      telefone: '+244 923 440 998',
      email: 'fisc.kicolo@cacuaco.gov.ao',
      horario: '06:00 - 19:00',
      status: 'Regularizado',
      indicadorPrincipal: { valor: 380, rotulo: 'Comércios Vistoriados' },
      indicadorSecundario: { valor: '92%', rotulo: 'Taxa de Conformidade' },
      servicos: ['Verificação de Alvarás Comerciais e NIF', 'Controlo Sanitário de Alimentos Perecíveis', 'Combate a Venda Desordenada fora dos Mercados'],
      infraestruturas: ['Viatura de Patrulhamento Operacional', 'Terminais de Registo Digital de Infrações'],
      detalhesTexto: 'Fiscalização diária para assegurar que comerciantes operam em ambiente ordenado e limpo.',
      nifOuAlvara: 'FISC-OP-2025-01'
    },
    {
      id: 'fisc-2',
      dirId: 'fiscalizacao',
      nome: 'Gabinete de Controlo de Obras e Urbanismo dos Mulenvos',
      categoria: 'obra',
      categoriaLabel: 'Obra / Construção Fiscalizada',
      tipoGestao: 'publica',
      distrito: 'Mulenvos',
      bairro: 'Mulenvos de Cima',
      rua: 'Zona de Loteamento Urbano',
      responsavelNome: 'Eng. Arquiteto Paulo Zau',
      responsavelCargo: 'Fiscal de Construções Urbanas',
      telefone: '+244 912 601 447',
      email: 'fisc.obras@cacuaco.gov.ao',
      horario: '08:00 - 16:30',
      status: 'Regularizado',
      indicadorPrincipal: { valor: 145, rotulo: 'Obras Auditadas' },
      indicadorSecundario: { valor: 18, rotulo: 'Embargos Notificados' },
      servicos: ['Inspeção de Licenças de Construção', 'Prevenção de Invasões e Ocupações Ilegais de Terrenos', 'Verificação de Alinhamentos e Recuos Obrigatórios'],
      infraestruturas: ['Equipamento de Georreferenciação GPS', 'Arquivo de Licenças de Obra'],
      detalhesTexto: 'Garante o respeito pelas normas do Plano Diretor Municipal e a segurança estrutural das habitações.',
      nifOuAlvara: 'URB-FISC-2024-34'
    },
    {
      id: 'fisc-3',
      dirId: 'fiscalizacao',
      nome: 'Núcleo Central de Tramitação de Processos e Posturas Municipais',
      categoria: 'processo',
      categoriaLabel: 'Processo / Auto Notificado',
      tipoGestao: 'publica',
      distrito: 'Cacuaco Sede',
      bairro: 'Vila Sede',
      rua: 'Gabinete de Fiscalização Municipal',
      responsavelNome: 'Dr. Justino Bengue',
      responsavelCargo: 'Instrutor de Processos Contravencionais',
      telefone: '+244 931 112 559',
      email: 'posturas@cacuaco.gov.ao',
      horario: '08:00 - 15:30',
      status: 'Ativo',
      indicadorPrincipal: { valor: 85, rotulo: 'Processos Tramitados' },
      indicadorSecundario: { valor: '88%', rotulo: 'Taxa de Regularização Voluntária' },
      servicos: ['Audiência de Cidadãos Notificados', 'Instrução de Autos de Contravenção', 'Emissão de Guias de Pagamento de Coimas RUPE'],
      infraestruturas: ['Gabinete de Mediação e Atendimento', 'Arquivo Geral de Autos Notificados'],
      detalhesTexto: 'Canal transparente para cidadãos regularizarem pendências administrativas e licenças camarárias.',
      nifOuAlvara: 'PROC-FISC-2025-09'
    }
  ]
};

// Funções de Leitura e Persistência no LocalStorage
const getStorageKey = (dirId: string) => `cacuaco_direcao_entidades_${dirId}`;

export const getDefaultDirectorPhoto = (index = 0): string => {
  const directorPhotos = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80'
  ];
  const safeIdx = Math.abs(Math.floor(index)) % directorPhotos.length;
  return directorPhotos[safeIdx];
};

export const getDefaultDirecaoPhotos = (categoria: string, dirId?: string): [string, string, string] => {
  const cat = (categoria || '').toLowerCase();
  const dir = (dirId || '').toLowerCase();

  if (cat.includes('escola') || cat.includes('colegio') || cat.includes('instituto') || dir.includes('educacao')) {
    return [
      'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80'
    ];
  }
  if (cat.includes('saude') || cat.includes('hospital') || cat.includes('posto') || cat.includes('centro_saude') || dir.includes('saude')) {
    return [
      'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=800&q=80'
    ];
  }
  if (cat.includes('cantina') || cat.includes('refeitorio') || cat.includes('restaurante')) {
    return [
      'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1567521464027-f127ff144326?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=800&q=80'
    ];
  }
  if (cat.includes('igreja') || cat.includes('paroquia') || cat.includes('templo') || cat.includes('culto')) {
    return [
      'https://images.unsplash.com/photo-1548625361-16a73c4f74d4?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1438232992991-995b7058bbb3?auto=format&fit=crop&w=800&q=80'
    ];
  }
  if (cat.includes('pesca') || cat.includes('peixe') || cat.includes('porto') || cat.includes('lota') || dir.includes('agricultura') || dir.includes('pescas')) {
    return [
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1516253593875-bd7ba052fbc5?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80'
    ];
  }
  if (cat.includes('ende') || cat.includes('energia') || cat.includes('eletricidade') || cat.includes('iluminacao') || dir.includes('energia')) {
    return [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1508873535684-277a3cbcc4e8?auto=format&fit=crop&w=800&q=80'
    ];
  }
  if (cat.includes('mercado') || cat.includes('feira') || cat.includes('comercio') || dir.includes('promocao')) {
    return [
      'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80'
    ];
  }
  if (cat.includes('armazem') || cat.includes('deposito') || cat.includes('logistica')) {
    return [
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=800&q=80'
    ];
  }
  return [
    'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=800&q=80'
  ];
};

export const getStoredDirecaoEntidades = (dirId: string): DirecaoEntidade[] => {
  const ensureMinPhotos = (list: DirecaoEntidade[]): DirecaoEntidade[] => {
    return list.map(entidade => {
      const defaultPhotos = getDefaultDirecaoPhotos(entidade.categoria, dirId);
      let currentImgs = entidade.imagens && entidade.imagens.length > 0 ? [...entidade.imagens] : [];
      if (currentImgs.length === 0) {
        currentImgs = defaultPhotos;
      } else if (currentImgs.length === 1) {
        currentImgs.push(defaultPhotos[1]);
      }
      return { ...entidade, imagens: currentImgs };
    });
  };

  try {
    const raw = localStorage.getItem(getStorageKey(dirId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return ensureMinPhotos(parsed);
      }
    }
  } catch (err) {
    console.error(`Erro ao carregar entidades para a direção ${dirId}:`, err);
  }
  return ensureMinPhotos(INITIAL_DIRECAO_ENTIDADES[dirId] || []);
};

export const saveDirecaoEntidades = (dirId: string, entidades: DirecaoEntidade[]): void => {
  try {
    localStorage.setItem(getStorageKey(dirId), JSON.stringify(entidades));
    window.dispatchEvent(new CustomEvent('cacuaco_direcao_entidades_changed', { detail: { dirId } }));
  } catch (err) {
    console.error(`Erro ao guardar entidades para a direção ${dirId}:`, err);
  }
};

export const deleteDirecaoEntidade = (dirId: string, id: string): void => {
  const list = getStoredDirecaoEntidades(dirId);
  const updated = list.filter(item => item.id !== id);
  saveDirecaoEntidades(dirId, updated);
};

export const addDirecaoEntidade = (
  dirId: string, 
  novaEntidade: Omit<DirecaoEntidade, 'id' | 'dataRegisto'>
): DirecaoEntidade => {
  const list = getStoredDirecaoEntidades(dirId);
  const defaultPhotos = getDefaultDirecaoPhotos(novaEntidade.categoria, dirId);
  let imgs = novaEntidade.imagens && novaEntidade.imagens.length > 0 ? [...novaEntidade.imagens] : [];
  if (imgs.length === 0) {
    imgs = defaultPhotos;
  } else if (imgs.length === 1) {
    imgs.push(defaultPhotos[1]);
  }

  const criada: DirecaoEntidade = {
    ...novaEntidade,
    id: `${dirId}-${Date.now()}`,
    dataRegisto: new Date().toISOString().split('T')[0],
    imagens: imgs
  };
  const updated = [criada, ...list];
  saveDirecaoEntidades(dirId, updated);
  return criada;
};
