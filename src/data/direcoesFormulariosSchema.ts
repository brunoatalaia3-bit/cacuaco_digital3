import { DirecaoEntidade } from './direcoesEntidadesData';
import { CitizenProtocol } from './municipalStore';

export interface DirecaoIdentidadeVisual {
  dirId: string;
  sigla: string;
  nomeOficial: string;
  tituloFicha: string;
  subtituloFicha: string;
  corHex: string;
  corClaroHex: string;
  corRgb: [number, number, number];
  corTextoClass: string;
  corBgClass: string;
  corBorderClass: string;
  corSoftBgClass: string;
  badgeTextClass: string;
}

export interface CampoCondicionalDef {
  chave: string;
  label: string;
  tipo: 'text' | 'number' | 'select' | 'multiselect' | 'boolean';
  obrigatorio?: boolean;
  placeholder?: string;
  opcoes?: string[];
  unidade?: string;
  ajuda?: string;
  alimentaIndicadorPrincipal?: boolean;
  rotuloIndicadorDerivado?: string;
}

export interface CategoriaSchemaCondicional {
  categoriaId: string;
  label: string;
  rotuloIndicadorPadrao: string;
  placeholderIndicadorPadrao: string;
  camposEspecificos: CampoCondicionalDef[];
  servicosSugeridos: string[];
  infraestruturasSugeridas: string[];
}

export const DIRECAO_IDENTIDADES: Record<string, DirecaoIdentidadeVisual> = {
  promocao: {
    dirId: 'promocao',
    sigla: 'DMPDEI',
    nomeOficial: 'Direção Municipal de Promoção do Desenvolvimento Económico Integrado',
    tituloFicha: 'FICHA DE REGISTO E LICENCIAMENTO COMERCIAL',
    subtituloFicha: 'Estabelecimentos Comerciais, Mercados, Lojas e Serviços Económicos',
    corHex: '#B45309',
    corClaroHex: '#FFFBEB',
    corRgb: [180, 83, 9],
    corTextoClass: 'text-amber-800',
    corBgClass: 'bg-amber-700',
    corBorderClass: 'border-amber-300',
    corSoftBgClass: 'bg-amber-50',
    badgeTextClass: 'text-amber-900'
  },
  social: {
    dirId: 'social',
    sigla: 'DMAS',
    nomeOficial: 'Direção Municipal da Ação Social',
    tituloFicha: 'FICHA DE REDE DE PROTEÇÃO E APOIO SOCIAL',
    subtituloFicha: 'Orfanatos, Lares, Centros de Apoio Comunitário e Solidariedade',
    corHex: '#6D28D9',
    corClaroHex: '#F5F3FF',
    corRgb: [109, 40, 217],
    corTextoClass: 'text-purple-800',
    corBgClass: 'bg-purple-700',
    corBorderClass: 'border-purple-300',
    corSoftBgClass: 'bg-purple-50',
    badgeTextClass: 'text-purple-900'
  },
  transportes: {
    dirId: 'transportes',
    sigla: 'DMTTM',
    nomeOficial: 'Direção Municipal dos Transportes, Tráfego e Mobilidade',
    tituloFicha: 'FICHA DE MOBILIDADE, ROTAS E OPERADORES',
    subtituloFicha: 'Terminais, Paragens Oficiais, Transportadoras e Praças de Táxi',
    corHex: '#4338CA',
    corClaroHex: '#EEF2FF',
    corRgb: [67, 56, 202],
    corTextoClass: 'text-indigo-800',
    corBgClass: 'bg-indigo-700',
    corBorderClass: 'border-indigo-300',
    corSoftBgClass: 'bg-indigo-50',
    badgeTextClass: 'text-indigo-900'
  },
  cultura: {
    dirId: 'cultura',
    sigla: 'DMCTJD',
    nomeOficial: 'Direção Municipal da Cultura, Turismo, Juventude e Desportos',
    tituloFicha: 'FICHA DE EQUIPAMENTO CULTURAL, TURÍSTICO OU DESPORTIVO',
    subtituloFicha: 'Clubes Desportivos, Centros Culturais, Associações Juvenis e Turismo',
    corHex: '#7E22CE',
    corClaroHex: '#FAF5FF',
    corRgb: [126, 34, 206],
    corTextoClass: 'text-violet-800',
    corBgClass: 'bg-violet-700',
    corBorderClass: 'border-violet-300',
    corSoftBgClass: 'bg-violet-50',
    badgeTextClass: 'text-violet-900'
  },
  energia: {
    dirId: 'energia',
    sigla: 'DMEA',
    nomeOficial: 'Direção Municipal de Energia e Águas',
    tituloFicha: 'FICHA DE PONTO DE ÁGUA E REDE DE ENERGIA',
    subtituloFicha: 'Chafarizes Comunitários, Furos, Reservatórios e Postos de Transformação',
    corHex: '#0369A1',
    corClaroHex: '#F0F9FF',
    corRgb: [3, 105, 161],
    corTextoClass: 'text-sky-800',
    corBgClass: 'bg-sky-700',
    corBorderClass: 'border-sky-300',
    corSoftBgClass: 'bg-sky-50',
    badgeTextClass: 'text-sky-900'
  },
  infraestruturas: {
    dirId: 'infraestruturas',
    sigla: 'DMIOHA',
    nomeOficial: 'Direção Municipal das Infraestruturas, Ordenamento, Habitação e Ambiente',
    tituloFicha: 'FICHA DE OBRA PÚBLICA, HABITAÇÃO E SANEAMENTO',
    subtituloFicha: 'Obras Viárias, Projetos Habitacionais, Espaços Verdes e Saneamento',
    corHex: '#047857',
    corClaroHex: '#ECFDF5',
    corRgb: [4, 120, 87],
    corTextoClass: 'text-emerald-800',
    corBgClass: 'bg-emerald-700',
    corBorderClass: 'border-emerald-300',
    corSoftBgClass: 'bg-emerald-50',
    badgeTextClass: 'text-emerald-900'
  },
  agricultura: {
    dirId: 'agricultura',
    sigla: 'DMAPP',
    nomeOficial: 'Direção Municipal da Agricultura, Pecuária e Pescas',
    tituloFicha: 'FICHA DE UNIDADE AGROPECUÁRIA E PESQUEIRA',
    subtituloFicha: 'Cooperativas Agrícolas, Fazendas, Produtores e Centros Pesqueiros',
    corHex: '#15803D',
    corClaroHex: '#F0FDF4',
    corRgb: [21, 128, 61],
    corTextoClass: 'text-green-800',
    corBgClass: 'bg-green-700',
    corBorderClass: 'border-green-300',
    corSoftBgClass: 'bg-green-50',
    badgeTextClass: 'text-green-900'
  },
  fiscalizacao: {
    dirId: 'fiscalizacao',
    sigla: 'DMFSC',
    nomeOficial: 'Direção Municipal da Fiscalização e Segurança Comunitária',
    tituloFicha: 'FICHA DE INSPEÇÃO, POSTURA E FISCALIZAÇÃO',
    subtituloFicha: 'Vistorias Comerciais, Fiscalização de Obras, Autos e Posturas Municipais',
    corHex: '#B91C1C',
    corClaroHex: '#FEF2F2',
    corRgb: [185, 28, 28],
    corTextoClass: 'text-red-800',
    corBgClass: 'bg-red-700',
    corBorderClass: 'border-red-300',
    corSoftBgClass: 'bg-red-50',
    badgeTextClass: 'text-red-900'
  },
  educacao: {
    dirId: 'educacao',
    sigla: 'DME',
    nomeOficial: 'Direção Municipal da Educação',
    tituloFicha: 'FICHA DE LICENCIAMENTO E CADASTRO ESCOLAR',
    subtituloFicha: 'Rede de Ensino Primário, Secundário e Formação Técnico-Profissional',
    corHex: '#1D4ED8',
    corClaroHex: '#EFF6FF',
    corRgb: [29, 78, 216],
    corTextoClass: 'text-blue-800',
    corBgClass: 'bg-blue-700',
    corBorderClass: 'border-blue-300',
    corSoftBgClass: 'bg-blue-50',
    badgeTextClass: 'text-blue-900'
  },
  saude: {
    dirId: 'saude',
    sigla: 'DMS',
    nomeOficial: 'Direção Municipal da Saúde',
    tituloFicha: 'FICHA DE UNIDADE SANITÁRIA E LICENCIAMENTO CLÍNICO',
    subtituloFicha: 'Hospitais, Centros de Saúde, Postos Médicos e Farmácias',
    corHex: '#0F766E',
    corClaroHex: '#F0FDFA',
    corRgb: [15, 118, 110],
    corTextoClass: 'text-teal-800',
    corBgClass: 'bg-teal-700',
    corBorderClass: 'border-teal-300',
    corSoftBgClass: 'bg-teal-50',
    badgeTextClass: 'text-teal-900'
  }
};

export const DIRECAO_ESQUEMAS_CONDICIONAIS: Record<string, Record<string, CategoriaSchemaCondicional>> = {
  // 1. PROMOÇÃO ECONÓMICA E COMÉRCIO
  promocao: {
    mercado: {
      categoriaId: 'mercado',
      label: 'Praça / Mercado Municipal',
      rotuloIndicadorPadrao: 'Bancadas Ativas',
      placeholderIndicadorPadrao: 'Ex: 150',
      camposEspecificos: [
        {
          chave: 'numero_bancadas',
          label: 'Número Total de Bancadas / Lugares de Venda',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 120',
          unidade: 'Bancadas',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Bancadas Ativas'
        },
        {
          chave: 'setores_venda',
          label: 'Setores de Comercialização Predominantes',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Produtos Hortícolas e Frescos', 'Peixe e Carne', 'Cereais e Secos', 'Vestuário e Calçado', 'Artesanato e Utilidades']
        },
        {
          chave: 'tipo_imovel',
          label: 'Regime de Ocupação do Espaço',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Concessionado pela Administração', 'Próprio', 'Arrendado', 'Espaço Comunitário Autorizado']
        },
        {
          chave: 'paga_ip',
          label: 'Taxa de Mercado / Imposto Predial Regularizado',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim', 'Não', 'Em Regularização']
        },
        {
          chave: 'epal_ende_lixo',
          label: 'Serviços Públicos Ligados (Água, Energia, Limpeza)',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Água Potável (EPAL)', 'Energia Elétrica (ENDE)', 'Recolha Regular de Resíduos (ELISAL/Municipal)', 'Fossa / Saneamento Próprio']
        }
      ],
      servicosSugeridos: [
        'Venda de Produtos Perecíveis e Agrícolas',
        'Comercialização de Peixe e Proteína Animal',
        'Administração de Bancadas e Licenças Diárias',
        'Controlo de Higiene e Fiscalização Sanitária',
        'Apoio Logístico a Vendedoras Locais'
      ],
      infraestruturasSugeridas: [
        'Bancadas Padronizadas Cobertas',
        'Balneários Públicos Masculino/Feminino',
        'Zona de Carga e Descarga',
        'Contentores de Resíduos Sólidos',
        'Ponto de Água Potável / Lavagem',
        'Iluminação e Segurança Perimetral'
      ]
    },
    loja: {
      categoriaId: 'loja',
      label: 'Loja Comercial',
      rotuloIndicadorPadrao: 'Postos de Emprego',
      placeholderIndicadorPadrao: 'Ex: 12',
      camposEspecificos: [
        {
          chave: 'tipo_mercadoria',
          label: 'Tipo de Mercadoria Principal Comercializada',
          tipo: 'select',
          obrigatorio: true,
          opcoes: [
            'Produtos Alimentares e Cesta Básica',
            'Vestuário, Têxteis e Calçado',
            'Ferragens e Materiais de Construção',
            'Eletrodomésticos e Eletrónica',
            'Cosméticos, Higiene e Perfumaria',
            'Papelaria, Livraria e Informática',
            'Comércio Geral Diversificado'
          ]
        },
        {
          chave: 'postos_emprego',
          label: 'Número de Trabalhadores / Postos de Emprego',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 8',
          unidade: 'Trabalhadores',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Postos de Emprego'
        },
        {
          chave: 'area_comercial_m2',
          label: 'Área Útil de Venda (m²)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 85',
          unidade: 'm²'
        },
        {
          chave: 'tipo_imovel',
          label: 'Situação do Imóvel',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Próprio', 'Arrendado', 'Cedido / Comodato', 'Concessionado']
        },
        {
          chave: 'paga_ip',
          label: 'Imposto Predial (IP) Declarado',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim', 'Não']
        },
        {
          chave: 'servicos_basicos',
          label: 'Ligação a Redes Básicas (EPAL / ENDE / Lixo)',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Água (EPAL)', 'Energia (ENDE)', 'Recolha de Lixo Contratada']
        }
      ],
      servicosSugeridos: [
        'Venda a Retalho ao Público',
        'Atendimento Comercial e Faturação Certificada',
        'Venda por Grosso e Abastecimento Local',
        'Entregas ao Domicílio no Município'
      ],
      infraestruturasSugeridas: [
        'Balcão de Atendimento e Caixa Registadora',
        'Armazém / Stock Interno',
        'Sistema de Climatização e Iluminação',
        'Instalações Sanitárias',
        'Sistema Anti-Incêndio e Extintores',
        'Estacionamento para Clientes'
      ]
    },
    cantina: {
      categoriaId: 'cantina',
      label: 'Cantina / Minimercado',
      rotuloIndicadorPadrao: 'Utentes Diários',
      placeholderIndicadorPadrao: 'Ex: 250',
      camposEspecificos: [
        {
          chave: 'generos_comercializados',
          label: 'Géneros Alimentares e Produtos Principais',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Cesta básica, bebidas, laticínios e produtos frescos'
        },
        {
          chave: 'utentes_diarios',
          label: 'Estimativa de Utentes / Clientes Diários',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 200',
          unidade: 'Utentes/Dia',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Utentes Diários'
        },
        {
          chave: 'cadeia_frio',
          label: 'Possui Equipamento de Refrigeração / Frio?',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim — Arcas e Vitrinas Frigoríficas', 'Parcial — Apenas Arca Doméstica', 'Não Possui']
        },
        {
          chave: 'tipo_imovel',
          label: 'Regime do Imóvel',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Próprio', 'Arrendado', 'Cedido']
        },
        {
          chave: 'paga_ip',
          label: 'Imposto Predial Regularizado',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim', 'Não']
        }
      ],
      servicosSugeridos: [
        'Venda de Bens de Cesta Básica',
        'Comercialização de Produtos Refrigerados e Bebidas',
        'Padaria / Venda de Pão Diário',
        'Atendimento Comunitário de Proximidade'
      ],
      infraestruturasSugeridas: [
        'Prateleiras e Expositores Higienizados',
        'Arcas Frigoríficas / Conservação',
        'Área de Stock Seco',
        'Ponto de Água e Lavatório',
        'Energia Elétrica (ENDE) + Gerador Auxiliar'
      ]
    },
    armazem: {
      categoriaId: 'armazem',
      label: 'Armazém / Depósito',
      rotuloIndicadorPadrao: 'Área Coberta (m²)',
      placeholderIndicadorPadrao: 'Ex: 600 m²',
      camposEspecificos: [
        {
          chave: 'area_coberta_m2',
          label: 'Área Coberta Total de Armazenamento (m²)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 500',
          unidade: 'm²',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Área Coberta'
        },
        {
          chave: 'tipo_carga',
          label: 'Natureza da Mercadoria Armazenada',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Bens Alimentares Não Perecíveis', 'Produtos Perecíveis / Frigorífico', 'Materiais de Construção', 'Insumos Agrícolas / Industriais', 'Mercadoria Geral e Logística']
        },
        {
          chave: 'capacidade_docas',
          label: 'Nº de Cais / Portões de Carga e Descarga',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 3'
        },
        {
          chave: 'seguranca_incendio',
          label: 'Sistema de Segurança e Prevenção de Incêndios',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Extintores + Rede Hidráulica', 'Extintores Homologados', 'Em Adequação']
        }
      ],
      servicosSugeridos: [
        'Armazenamento Logístico e Controlo de Stocks',
        'Distribuição Grossista a Comerciantes',
        'Receção e Expedição de Cargas Pesadas'
      ],
      infraestruturasSugeridas: [
        'Nave Industrial Coberta e Pavimentada',
        'Cais / Docas de Carga e Descarga',
        'Empilhadores / Equipamento de Movimentação',
        'Escritório Administrativo e Controlo',
        'Sistema de Ventilação e Prevenção Contra Incêndio'
      ]
    },
    restaurante: {
      categoriaId: 'restaurante',
      label: 'Restaurante / Lanchonete',
      rotuloIndicadorPadrao: 'Lugares Sentados',
      placeholderIndicadorPadrao: 'Ex: 64',
      camposEspecificos: [
        {
          chave: 'lugares_sentados',
          label: 'Capacidade Máxima (Lugares Sentados)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 60',
          unidade: 'Lugares',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Lugares Sentados'
        },
        {
          chave: 'especialidade_culinaria',
          label: 'Especialidade / Tipo de Restauração',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Gastronomia Tradicional Angolana', 'Restaurante Geral e Grelhados', 'Lanchonete / Café / Pastelaria', 'Marisqueira / Cozinha Costeira', 'Take-Away e Catering']
        },
        {
          chave: 'cozinha_industrial',
          label: 'Condições Higio-Sanitárias da Cozinha',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Cozinha Revestida com Exaustão e Inox', 'Cozinha Comercial Padrão', 'Em Certificação Sanitária']
        }
      ],
      servicosSugeridos: [
        'Serviço de Refeições no Salão',
        'Serviço Take-Away e Encomendas',
        'Eventos, Almoços Corporativos e Catering'
      ],
      infraestruturasSugeridas: [
        'Salão de Refeições Climatizado / Esplanada',
        'Cozinha Higienizada com Exaustão',
        'Câmara de Frio e Despensa de Alimentos',
        'Instalações Sanitárias para Utentes e Equipa',
        'Gestão Separada de Óleos e Resíduos'
      ]
    },
    empresa: {
      categoriaId: 'empresa',
      label: 'Empresa / Prestador de Serviços',
      rotuloIndicadorPadrao: 'Colaboradores',
      placeholderIndicadorPadrao: 'Ex: 25',
      camposEspecificos: [
        {
          chave: 'ramo_prestacao',
          label: 'Ramo de Prestação de Serviços / Atividade',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Contabilidade, Manutenção, Construção, Serviços Técnicos'
        },
        {
          chave: 'numero_colaboradores',
          label: 'Número de Colaboradores Efetivos',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 18',
          unidade: 'Colaboradores',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Postos de Emprego'
        },
        {
          chave: 'tipo_imovel',
          label: 'Situação das Instalações / Sede',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Próprio', 'Arrendado', 'Escritório Partilhado']
        }
      ],
      servicosSugeridos: [
        'Atendimento Técnico e Consultoria',
        'Prestação de Serviços Empresariais',
        'Assistência ao Cliente e Pós-Venda'
      ],
      infraestruturasSugeridas: [
        'Sala de Atendimento ao Público',
        'Gabinetes Técnicos e Administrativos',
        'Equipamento Informático e Telecomunicações',
        'Instalações Sanitárias e Copa'
      ]
    },
    igreja: {
      categoriaId: 'igreja',
      label: 'Igreja / Local de Culto',
      rotuloIndicadorPadrao: 'Membros / Lotação',
      placeholderIndicadorPadrao: 'Ex: 400',
      camposEspecificos: [
        {
          chave: 'lotacao_templo',
          label: 'Lotação do Templo / Membros Ativos',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 350',
          unidade: 'Lugares',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Lotação do Templo'
        },
        {
          chave: 'confissao_religiosa',
          label: 'Denominação / Confissão Religiosa',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Igreja Católica, Metodista, Baptista...'
        },
        {
          chave: 'isolamento_acustico',
          label: 'Conformidade Acústica e Saídas de Emergência',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Totalmente Conforme', 'Com Adequação Acústica Parcial', 'Em Regularização']
        }
      ],
      servicosSugeridos: [
        'Cultos e Atividades Litúrgicas',
        'Apoio Social e Caridade Comunitária',
        'Aconselhamento Familiar e Juvenil',
        'Alfabetização e Formação Cívica'
      ],
      infraestruturasSugeridas: [
        'Nave Principal / Templo Coberto',
        'Salão Paroquial / Reuniões Comunitárias',
        'Saídas de Emergência Sinalizadas',
        'Instalações Sanitárias para Fiéis'
      ]
    },
    outro: {
      categoriaId: 'outro',
      label: 'Outro Estabelecimento Económico',
      rotuloIndicadorPadrao: 'Capacidade / Utentes',
      placeholderIndicadorPadrao: 'Ex: 40',
      camposEspecificos: [
        {
          chave: 'atividade_especifica',
          label: 'Descrição da Atividade Económica',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Oficina Mecânica, Salão de Beleza, Lavandaria...'
        },
        {
          chave: 'capacidade_operacional',
          label: 'Capacidade Operacional / Atendimento Diário',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 30',
          unidade: 'Utentes/Dia',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Capacidade Diária'
        },
        {
          chave: 'tipo_imovel',
          label: 'Regime do Imóvel',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Próprio', 'Arrendado', 'Cedido']
        }
      ],
      servicosSugeridos: [
        'Atendimento Especializado ao Munícipe',
        'Serviço Técnico Local Regularizado'
      ],
      infraestruturasSugeridas: [
        'Área Operacional Equipada',
        'Ponto de Água (EPAL) e Energia (ENDE)',
        'Instalações Sanitárias e Recolha de Resíduos'
      ]
    }
  },

  // 2. AÇÃO SOCIAL
  social: {
    orfanato: {
      categoriaId: 'orfanato',
      label: 'Centro de Acolhimento / Orfanato',
      rotuloIndicadorPadrao: 'Crianças Acolhidas',
      placeholderIndicadorPadrao: 'Ex: 65',
      camposEspecificos: [
        {
          chave: 'vulnerabilidade_atendida',
          label: 'Perfis de Vulnerabilidade Atendidos',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Crianças Órfãs', 'Crianças em Situação de Rua / Abandono', 'Vítimas de Violência Familiar', 'Acompanhamento de Recém-Nascidos']
        },
        {
          chave: 'agregados_ou_utentes',
          label: 'Nº de Crianças / Agregados Apoiados Atualmente',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 54',
          unidade: 'Crianças',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Crianças Acolhidas'
        },
        {
          chave: 'faixa_etaria',
          label: 'Faixa Etária de Acolhimento',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['0 aos 5 anos (Primeira Infância)', '6 aos 12 anos', '13 aos 17 anos (Adolescentes)', 'Todas as Idades (0 aos 17 anos)']
        },
        {
          chave: 'regime_acolhimento',
          label: 'Regime de Acolhimento',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Internato Permanente (24h)', 'Misto (Internato e Apoio Diurno)', 'Acolhimento Temporário de Emergência']
        },
        {
          chave: 'equipa_tecnica',
          label: 'Equipa Técnica Existente',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Assistentes Sociais', 'Psicólogos / Terapeutas', 'Educadores de Infância', 'Equipa de Enfermagem / Saúde']
        }
      ],
      servicosSugeridos: [
        'Acolhimento Residencial Permanente',
        'Alimentação Completa e Cuidados Nutricionais',
        'Acompanhamento Psicossocial e Escolarização',
        'Reintegração Familiar Assistida'
      ],
      infraestruturasSugeridas: [
        'Camaratas / Dormitórios Separados por Idade',
        'Refeitório e Cozinha Industrial',
        'Sala de Estudo e Lazer Infantil',
        'Posto Interno de Primeiros Socorros / Enfermaria',
        'Lavandaria e Balneários Adaptados'
      ]
    },
    lar: {
      categoriaId: 'lar',
      label: 'Lar da Terceira Idade',
      rotuloIndicadorPadrao: 'Idosos Residentes',
      placeholderIndicadorPadrao: 'Ex: 40',
      camposEspecificos: [
        {
          chave: 'vulnerabilidade_atendida',
          label: 'Tipologia de Vulnerabilidade Atendida',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Idosos sem Retaguarda Familiar', 'Idosos com Mobilidade Reduzida', 'Cuidados Geriátricos Crónicos', 'Apoio Social Diurno a Idosos']
        },
        {
          chave: 'numero_utentes_idosos',
          label: 'Nº de Idosos / Camas Ativas',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 38',
          unidade: 'Idosos',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Idosos Acolhidos'
        },
        {
          chave: 'assistencia_medica',
          label: 'Cobertura Médica e Geriátrica',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Enfermagem 24h + Médico Semanal', 'Apoio Diurno com Posto de Saúde Próximo', 'Em Parceria com DMS']
        }
      ],
      servicosSugeridos: [
        'Alojamento e Cuidados Geriátricos Diários',
        'Monitorização Médica e Medicação Assistida',
        'Alimentação Terapêutica Adaptada',
        'Terapia Ocupacional e Convívio Comunitário'
      ],
      infraestruturasSugeridas: [
        'Quartos Adaptados com Barras de Apoio',
        'Rampas de Acessibilidade para Cadeiras de Rodas',
        'Sala de Convívio e Fisioterapia',
        'Enfermaria e Farmácia Interna',
        'Jardim Exterior Seguro'
      ]
    },
    centro_apoio: {
      categoriaId: 'centro_apoio',
      label: 'Centro de Apoio Social',
      rotuloIndicadorPadrao: 'Agregados Familiares',
      placeholderIndicadorPadrao: 'Ex: 180',
      camposEspecificos: [
        {
          chave: 'vulnerabilidade_atendida',
          label: 'Tipos de Vulnerabilidade Atendidos',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Famílias em Extrema Pobreza', 'Mães Solteiras e Chefes de Família', 'Pessoas com Deficiência', 'Jovens em Risco Social', 'Desempregados em Reinserção']
        },
        {
          chave: 'agregados_familiares',
          label: 'Número de Agregados Familiares Assistidos',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 160',
          unidade: 'Agregados',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Agregados Familiares'
        },
        {
          chave: 'programas_ativos',
          label: 'Programas de Apoio em Execução',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Distribuição de Cestas Básicas', 'Capacitação Profissional / Ofícios', 'Aconselhamento Jurídico e Registo Civil', 'Reforço Alimentar Comunitário']
        }
      ],
      servicosSugeridos: [
        'Triagem Social e Cadastro de Agregados Vulneráveis',
        'Atribuição de Cestas Básicas e Kits Escolares',
        'Formação Profissional e Empoderamento Familiar',
        'Encaminhamento para Registo Civil (B.I.)'
      ],
      infraestruturasSugeridas: [
        'Gabinete de Atendimento Social Privado',
        'Salas de Formação e Alfabetização',
        'Armazém de Bens Alimentares e Donativos',
        'Cozinha Comunitária / Refeitório'
      ]
    },
    caridade: {
      categoriaId: 'caridade',
      label: 'Instituição de Caridade',
      rotuloIndicadorPadrao: 'Beneficiários Mensais',
      placeholderIndicadorPadrao: 'Ex: 300',
      camposEspecificos: [
        {
          chave: 'vulnerabilidade_atendida',
          label: 'Público-Alvo da Ação de Solidariedade',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Famílias Carenciadas', 'Pessoas Sem-Abrigo', 'Crianças e Órfãos', 'Doentes Crónicos']
        },
        {
          chave: 'beneficiarios_mensais',
          label: 'Nº de Agregados / Pessoas Beneficiadas por Mês',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 250',
          unidade: 'Beneficiários/Mês',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Beneficiários Mensais'
        },
        {
          chave: 'fonte_financiamento',
          label: 'Principal Origem de Recursos / Donativos',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Donativos Privados e Comunitários', 'Parceria com Igreja / ONG Internacional', 'Apoio Misto (Comunitário + Municipal)']
        }
      ],
      servicosSugeridos: [
        'Campanhas de Recolha e Distribuição de Alimentos',
        'Distribuição de Vestuário e Medicamentos Básicos',
        'Apoio Alimentar em Zonas Periféricas'
      ],
      infraestruturasSugeridas: [
        'Centro de Triagem e Armazenamento de Donativos',
        'Ponto de Distribuição Organizado',
        'Viatura de Apoio Comunitário'
      ]
    },
    associacao: {
      categoriaId: 'associacao',
      label: 'Associação Comunitária / Filantrópica',
      rotuloIndicadorPadrao: 'Membros / Famílias',
      placeholderIndicadorPadrao: 'Ex: 120',
      camposEspecificos: [
        {
          chave: 'vulnerabilidade_atendida',
          label: 'Áreas de Intervenção Comunitária',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Pessoas com Deficiência', 'Mulheres Empreendedoras Rurais/Urbanas', 'Idosos do Bairro', 'Alfabetização e Jovens']
        },
        {
          chave: 'numero_membros',
          label: 'Número de Membros / Agregados Associados',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 95',
          unidade: 'Agregados/Membros',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Associados Ativos'
        },
        {
          chave: 'estatuto_legal',
          label: 'Situação Jurídica / Estatutos',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Publicada em Diário da República', 'Reconhecida pela Administração Municipal', 'Em Processo de Legalização']
        }
      ],
      servicosSugeridos: [
        'Representação e Defesa dos Associados',
        'Microprojetos de Inclusão Social',
        'Oficinas de Artes e Ofícios'
      ],
      infraestruturasSugeridas: [
        'Sede Social e Sala de Assembleias',
        'Espaço de Oficinas / Formação',
        'Arquivo e Secretaria da Associação'
      ]
    },
    abrigo: {
      categoriaId: 'abrigo',
      label: 'Abrigo Temporário',
      rotuloIndicadorPadrao: 'Vagas de Abrigo',
      placeholderIndicadorPadrao: 'Ex: 50',
      camposEspecificos: [
        {
          chave: 'vulnerabilidade_atendida',
          label: 'Situações de Emergência Atendidas',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Desalojados por Chuvas / Calamidades', 'Vítimas de Violência Doméstica', 'Pessoas em Situação de Rua', 'Trânsito / Emergência Social']
        },
        {
          chave: 'vagas_disponiveis',
          label: 'Capacidade de Vagas / Camas de Emergência',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 40',
          unidade: 'Vagas',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Vagas de Emergência'
        },
        {
          chave: 'duracao_media',
          label: 'Prazo Máximo de Permanência Temporária',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Até 15 Dias (Emergência Imediata)', '1 a 3 Meses (Transição Social)', 'Até Reassentamento Definitivo']
        }
      ],
      servicosSugeridos: [
        'Alojamento de Emergência 24 Horas',
        'Alimentação Quente e Higiene Imediata',
        'Apoio Psicológico de Crise e Encaminhamento'
      ],
      infraestruturasSugeridas: [
        'Dormitórios Coletivos Separados por Género',
        'Casa de Banho e Chuveiros',
        'Cozinha de Emergência',
        'Guarita e Segurança Permanente'
      ]
    }
  },

  // 3. TRANSPORTES, TRÁFEGO E MOBILIDADE
  transportes: {
    paragem: {
      categoriaId: 'paragem',
      label: 'Paragem Oficial',
      rotuloIndicadorPadrao: 'Viaturas Simultâneas',
      placeholderIndicadorPadrao: 'Ex: 6',
      camposEspecificos: [
        {
          chave: 'via_corredor',
          label: 'Via / Corredor Rodoviário Principal',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Estrada Nacional 100 / Via Expressa Cacuaco'
        },
        {
          chave: 'capacidade_viaturas',
          label: 'Capacidade de Embarque Simultâneo (Viaturas)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 5',
          unidade: 'Viaturas',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Baías / Viaturas'
        },
        {
          chave: 'linhas_servidas',
          label: 'Principais Destinos / Linhas Atendidas',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Cacuaco Sede - São Paulo - Congolenses'
        },
        {
          chave: 'sinalizacao_abrigo',
          label: 'Sinalização e Cobertura para Passageiros',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Abrigo Coberto + Sinalização Vertical/Horizontal', 'Apenas Sinalização Vertical Oficial', 'Necessita Instalação de Abrigo']
        }
      ],
      servicosSugeridos: [
        'Embarque e Desembarque Ordenado de Passageiros',
        'Paragem de Autocarros Públicos e Táxis Licenciados',
        'Informação de Rotas e Tarifas Municipais'
      ],
      infraestruturasSugeridas: [
        'Baía de Estacionamento Fora da Faixa de Rodagem',
        'Abrigo Coberto com Bancos para Passageiros',
        'Sinalização Vertical e Passadeira Pedonal',
        'Iluminação Pública Nocturna'
      ]
    },
    terminal: {
      categoriaId: 'terminal',
      label: 'Terminal Rodoviário',
      rotuloIndicadorPadrao: 'Cais de Embarque',
      placeholderIndicadorPadrao: 'Ex: 24',
      camposEspecificos: [
        {
          chave: 'numero_cais',
          label: 'Número de Cais / Plataformas de Embarque',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 18',
          unidade: 'Plataformas',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Cais de Embarque'
        },
        {
          chave: 'destinos_abrangidos',
          label: 'Abrangência das Linhas',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Rotas Internas de Cacuaco', 'Ligação Intermunicipal Luanda', 'Transporte Interprovincial', 'Serviço de Táxis Coletivos']
        },
        {
          chave: 'fiscalizacao_permanente',
          label: 'Posto de Controlo de Tráfego e Bilheteira',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim — Operacional com Fiscais', 'Parcial — Gestão por Associação', 'Em Implementação']
        }
      ],
      servicosSugeridos: [
        'Gestão Centralizada de Partidas e Chegadas',
        'Venda de Bilhetes e Controlo de Tarifas',
        'Inspeção Rápida de Segurança de Viaturas',
        'Apoio e Segurança aos Passageiros'
      ],
      infraestruturasSugeridas: [
        'Plataformas Cobertas de Embarque',
        'Sala de Espera e Bilheteiras',
        'Instalações Sanitárias Públicas',
        'Área de Estacionamento de Reserva',
        'Guarita de Segurança e Sistema Sonoro'
      ]
    },
    rota: {
      categoriaId: 'rota',
      label: 'Rota de Transporte',
      rotuloIndicadorPadrao: 'Extensão (km)',
      placeholderIndicadorPadrao: 'Ex: 14.5 km',
      camposEspecificos: [
        {
          chave: 'origem_destino',
          label: 'Itinerário Completo (Origem — Paragens — Destino)',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Vila de Cacuaco -> Kicolo -> Vidrul -> Roque Santeiro'
        },
        {
          chave: 'extensao_km',
          label: 'Extensão Estimada do Trajeto (km)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 12',
          unidade: 'km',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Extensão (km)'
        },
        {
          chave: 'tarifa_oficial',
          label: 'Tarifa Oficial Praticada (Kz)',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: 200 Kz / 300 Kz'
        },
        {
          chave: 'frequencia_media',
          label: 'Frequência Média nos Horários de Ponta',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['A cada 5-10 minutos', 'A cada 15-20 minutos', 'A cada 30-60 minutos']
        }
      ],
      servicosSugeridos: [
        'Transporte Regular de Passageiros em Corredor Oficial',
        'Cumprimento de Tarifa Homologada',
        'Serviço Diário em Horário Alargado'
      ],
      infraestruturasSugeridas: [
        'Via Principal Transitável',
        'Paragens Sinalizadas ao Longo do Trajeto',
        'Terminais de Retorno nas Extremidades'
      ]
    },
    transportadora: {
      categoriaId: 'transportadora',
      label: 'Empresa Transportadora',
      rotuloIndicadorPadrao: 'Viaturas na Frota',
      placeholderIndicadorPadrao: 'Ex: 32',
      camposEspecificos: [
        {
          chave: 'frota_viaturas',
          label: 'Número de Viaturas Operacionais na Frota',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 20',
          unidade: 'Viaturas',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Frota Operacional'
        },
        {
          chave: 'tipologia_frota',
          label: 'Tipologia dos Veículos',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Autocarros Urbanos Grandes', 'Micro-Autocarros / Coasters', 'Carrinhas de Passageiros', 'Transporte de Mercadorias / Carga']
        },
        {
          chave: 'alvara_transporte',
          label: 'Licença / Alvará de Transportes Emitido',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Alvará Válido e Inspeção em Dia', 'Em Renovação Anual', 'Pedido Inicial de Licenciamento']
        }
      ],
      servicosSugeridos: [
        'Transporte Coletivo de Passageiros',
        'Fretamento Institucional e Escolar',
        'Logística e Transporte Regularizado'
      ],
      infraestruturasSugeridas: [
        'Parque / Garagem Privativa de Recolha',
        'Oficina Própria de Manutenção Preventiva',
        'Escritório Operacional e Despacho de Motoristas'
      ]
    },
    taxi: {
      categoriaId: 'taxi',
      label: 'Praça de Táxi / Associação',
      rotuloIndicadorPadrao: 'Táxis Cadastrados',
      placeholderIndicadorPadrao: 'Ex: 48',
      camposEspecificos: [
        {
          chave: 'numero_taxis',
          label: 'Nº de Viaturas / Motorizados Associados',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 45',
          unidade: 'Viaturas',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Táxis Associados'
        },
        {
          chave: 'modalidade_taxi',
          label: 'Modalidade Predominante',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Táxi Coletivo (Azul e Branco)', 'Táxi Personalizado / Aplicativo', 'Kupapata / Mototáxi Regulamentado', 'Misto']
        },
        {
          chave: 'corredor_atuacao',
          label: 'Zona / Corredor Principal de Atuação',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Kicolo - Cacuaco Sede - Sequele'
        }
      ],
      servicosSugeridos: [
        'Transporte Urbano Coletivo de Curta e Média Distância',
        'Organização de Fila e Embarque Seguro',
        'Controlo Interno de Condutores e Documentação'
      ],
      infraestruturasSugeridas: [
        'Área Demarcada de Estacionamento de Táxis',
        'Posto de Coordenação da Associação',
        'Sinalização de Praça Autorizada'
      ]
    }
  },

  // 4. CULTURA, TURISMO, JUVENTUDE E DESPORTOS
  cultura: {
    clube: {
      categoriaId: 'clube',
      label: 'Clube Desportivo',
      rotuloIndicadorPadrao: 'Atletas Federados',
      placeholderIndicadorPadrao: 'Ex: 140',
      camposEspecificos: [
        {
          chave: 'modalidades_desportivas',
          label: 'Modalidades Desportivas Praticadas',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Futebol / Futsal', 'Basquetebol', 'Andebol', 'Atletismo', 'Artes Marciais / Boxe', 'Voleibol']
        },
        {
          chave: 'numero_atletas',
          label: 'Número de Atletas Inscritos (Todos os Escalões)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 120',
          unidade: 'Atletas',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Atletas Inscritos'
        },
        {
          chave: 'escaloes_formacao',
          label: 'Possui Escolinha / Escalões de Formação Juvenil?',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim — Infantis, Juvenis e Juniores', 'Apenas Equipa Sénior', 'Formação Comunitária Aberta']
        }
      ],
      servicosSugeridos: [
        'Treinos Regulares e Competição Municipal/Provincial',
        'Formação Desportiva de Jovens e Crianças',
        'Torneios Comunitários e Interbairros'
      ],
      infraestruturasSugeridas: [
        'Campo / Quadra de Treinos',
        'Balneários e Vestiários',
        'Secretaria e Sala de Troféus',
        'Material Desportivo e Equipamentos'
      ]
    },
    campo: {
      categoriaId: 'campo',
      label: 'Campo / Polidesportivo',
      rotuloIndicadorPadrao: 'Lotação / Espectadores',
      placeholderIndicadorPadrao: 'Ex: 800',
      camposEspecificos: [
        {
          chave: 'lotacao_espectadores',
          label: 'Capacidade de Espectadores (Bancadas)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 500',
          unidade: 'Lugares',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Capacidade Espectadores'
        },
        {
          chave: 'tipo_piso',
          label: 'Tipo de Pavimento / Piso',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Relva Sintética', 'Cimento / Piso Polidesportivo Pintado', 'Relva Natural', 'Terra Batida Nivelada']
        },
        {
          chave: 'iluminacao_noturna',
          label: 'Iluminação para Jogos Nocturnos',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim — Torres LED Funcionais', 'Parcial', 'Não Possui (Apenas Diurno)']
        }
      ],
      servicosSugeridos: [
        'Cedência para Jogos e Campeonatos Comunitários',
        'Prática Livre de Desporto para Juventude',
        'Eventos Cívicos e Festivais Desportivos'
      ],
      infraestruturasSugeridas: [
        'Recinto Vedado com Bancadas',
        'Balneários para Equipas e Arbitragem',
        'Iluminação e Ponto de Água',
        'Posto de Primeiros Socorros'
      ]
    },
    centro_cultural: {
      categoriaId: 'centro_cultural',
      label: 'Centro Cultural / Biblioteca',
      rotuloIndicadorPadrao: 'Capacidade / Sala',
      placeholderIndicadorPadrao: 'Ex: 220',
      camposEspecificos: [
        {
          chave: 'capacidade_auditorio',
          label: 'Capacidade Total de Utentes / Auditório',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 180',
          unidade: 'Lugares',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Lugares / Capacidade'
        },
        {
          chave: 'areas_culturais',
          label: 'Áreas Culturais e Acervo Disponível',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Biblioteca e Sala de Leitura', 'Teatro e Artes Cénicas', 'Música e Dança Tradicional', 'Artes Plásticas e Exposições', 'Cinema / Audiovisual']
        }
      ],
      servicosSugeridos: [
        'Acesso Público à Leitura e Pesquisa',
        'Oficinas de Teatro, Música e Pintura',
        'Exposições Culturais e Saraus Literários'
      ],
      infraestruturasSugeridas: [
        'Auditório / Sala de Espetáculos',
        'Acervo Bibliográfico e Mesas de Estudo',
        'Galeria de Exposições',
        'Equipamento de Som e Projeção'
      ]
    },
    associacao: {
      categoriaId: 'associacao',
      label: 'Associação Juvenil / Cultural',
      rotuloIndicadorPadrao: 'Jovens Membros',
      placeholderIndicadorPadrao: 'Ex: 95',
      camposEspecificos: [
        {
          chave: 'jovens_beneficiarios',
          label: 'Número de Jovens Associados / Beneficiários',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 80',
          unidade: 'Jovens',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Jovens Membros'
        },
        {
          chave: 'eixos_atuacao',
          label: 'Principais Eixos de Atuação Juvenil',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Empreendedorismo e Emprego Jovem', 'Voluntariado e Ambiente', 'Cultura e Artes', 'Desporto Comunitário', 'Inclusão Digital']
        }
      ],
      servicosSugeridos: [
        'Programas de Liderança e Voluntariado Juvenil',
        'Workshops de Capacitação e Empreendedorismo',
        'Dinamização Cultural nos Bairros'
      ],
      infraestruturasSugeridas: [
        'Sala de Reuniões e Formação',
        'Espaço Multimédia / Acesso à Internet',
        'Material Didático e Cultural'
      ]
    },
    turismo: {
      categoriaId: 'turismo',
      label: 'Ponto Turístico / Orla / Hotelaria',
      rotuloIndicadorPadrao: 'Visitantes / Mês',
      placeholderIndicadorPadrao: 'Ex: 1200',
      camposEspecificos: [
        {
          chave: 'visitantes_estimados',
          label: 'Fluxo Estimado de Visitantes Mensais',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 800',
          unidade: 'Visitantes/Mês',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Visitantes Mensais'
        },
        {
          chave: 'atrativo_principal',
          label: 'Tipologia de Atrativo Turístico',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Orla Costeira / Praia', 'Património Histórico / Monumento', 'Unidade Hoteleira / Hospedaria', 'Parque Ecológico / Lazer']
        }
      ],
      servicosSugeridos: [
        'Receção Turística e Visitas Guiadas',
        'Lazer Familiar e Preservação Patrimonial',
        'Apoio Gastronómico e Eventos Culturais'
      ],
      infraestruturasSugeridas: [
        'Acesso Sinalizado e Parqueamento',
        'Zonas de Estadia / Miradouro',
        'Iluminação, Segurança e Instalações Sanitárias'
      ]
    },
    centro_juvenil: {
      categoriaId: 'centro_juvenil',
      label: 'Centro Comunitário Juvenil',
      rotuloIndicadorPadrao: 'Jovens Atendidos',
      placeholderIndicadorPadrao: 'Ex: 200',
      camposEspecificos: [
        {
          chave: 'capacidade_jovens',
          label: 'Capacidade de Atendimento Juvenil (Diário/Semanal)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 150',
          unidade: 'Jovens',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Jovens Atendidos'
        },
        {
          chave: 'oficinas_disponiveis',
          label: 'Oficinas e Cursos Oferecidos',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Informática Básica', 'Música e Estúdio', 'Artesanato e Costura', 'Apoio Escolar', 'Desporto e Recreação']
        }
      ],
      servicosSugeridos: [
        'Ocupação Positiva dos Tempos Livres',
        'Orientação Vocacional e Empregabilidade',
        'Eventos Juvenis e Debates Comunitários'
      ],
      infraestruturasSugeridas: [
        'Salas Multiusos de Formação',
        'Área Recreativa Exterior',
        'Mediateca / Sala de Informática'
      ]
    }
  },

  // 5. ENERGIA E ÁGUAS
  energia: {
    chafariz: {
      categoriaId: 'chafariz',
      label: 'Chafariz Comunitário',
      rotuloIndicadorPadrao: 'Famílias Servidas',
      placeholderIndicadorPadrao: 'Ex: 350',
      camposEspecificos: [
        {
          chave: 'familias_beneficiadas',
          label: 'Número Estimado de Famílias Beneficiadas',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 300',
          unidade: 'Famílias',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Famílias Servidas'
        },
        {
          chave: 'numero_torneiras',
          label: 'Número de Torneiras / Bicas Operacionais',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 6',
          unidade: 'Torneiras'
        },
        {
          chave: 'fonte_abastecimento',
          label: 'Fonte de Abastecimento e Tratamento',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Rede Pública EPAL', 'Furo Artesiano com Cloração', 'Abastecimento por Cisterna Municipal']
        }
      ],
      servicosSugeridos: [
        'Fornecimento Diário de Água Potável à Comunidade',
        'Controlo Comunitário de Gestão e Manutenção',
        'Monitorização Periódica da Qualidade da Água'
      ],
      infraestruturasSugeridas: [
        'Base em Betão com Drenagem de Águas Residuais',
        'Reservatório Elevado de Apoio',
        'Bateria de Torneiras e Contador',
        'Vedação e Torneira de Segurança'
      ]
    },
    furo: {
      categoriaId: 'furo',
      label: 'Furo Artesiano',
      rotuloIndicadorPadrao: 'Caudal (L/hora)',
      placeholderIndicadorPadrao: 'Ex: 8000 L/h',
      camposEspecificos: [
        {
          chave: 'caudal_litros_hora',
          label: 'Caudal de Extração (Litros/Hora)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 6000',
          unidade: 'L/h',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Caudal (L/h)'
        },
        {
          chave: 'profundidade_metros',
          label: 'Profundidade do Furo (metros)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 90',
          unidade: 'm'
        },
        {
          chave: 'sistema_bombagem',
          label: 'Tipo de Bombagem Instalada',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Bomba Solar Fotovoltaica', 'Bomba Elétrica (Rede ENDE)', 'Grupo Gerador Diesel']
        }
      ],
      servicosSugeridos: [
        'Captação de Água Subterrânea para Consumo Local',
        'Abastecimento a Chafarizes e Equipamentos Públicos',
        'Manutenção Eletromecânica Preventiva'
      ],
      infraestruturasSugeridas: [
        'Cabeça de Furo Protegida e Vedada',
        'Painéis Solares / Quadro Elétrico de Comando',
        'Torre com Tanque de Armazenamento'
      ]
    },
    reservatorio: {
      categoriaId: 'reservatorio',
      label: 'Reservatório / Centro de Distribuição',
      rotuloIndicadorPadrao: 'Capacidade (m³)',
      placeholderIndicadorPadrao: 'Ex: 500 m³',
      camposEspecificos: [
        {
          chave: 'capacidade_m3',
          label: 'Capacidade Total de Armazenamento (m³)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 250',
          unidade: 'm³',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Capacidade (m³)'
        },
        {
          chave: 'bairros_abastecidos',
          label: 'Bairros / Zonas Abastecidas',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Boa Esperança I e II, Vidrul'
        },
        {
          chave: 'tratamento_cloracao',
          label: 'Estação de Cloração e Controlo Ativa?',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim — Controlo Diário', 'Tratamento Semanal', 'Apenas Armazenamento Bruto']
        }
      ],
      servicosSugeridos: [
        'Regularização de Pressão e Caudal da Rede',
        'Abastecimento a Camións Cisterna e Ramais',
        'Limpeza e Desinfeção Programada'
      ],
      infraestruturasSugeridas: [
        'Tanques de Betão / Fibra de Alta Capacidade',
        'Casa de Bombas e Válvulas de Corte',
        'Vedação Perimetral e Guarita de Vigilância'
      ]
    },
    energia: {
      categoriaId: 'energia',
      label: 'Posto de Transformação (PT) / Rede Elétrica',
      rotuloIndicadorPadrao: 'Potência (kVA)',
      placeholderIndicadorPadrao: 'Ex: 630 kVA',
      camposEspecificos: [
        {
          chave: 'potencia_kva',
          label: 'Potência Nominal Instalada (kVA)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 400',
          unidade: 'kVA',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Potência (kVA)'
        },
        {
          chave: 'nivel_tensao',
          label: 'Nível de Tensão de Operação',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Média Tensão / Baixa Tensão (15kV / 400V)', 'Subestação / Alta Potência (30kV)', 'Iluminação Pública Solar / LED']
        },
        {
          chave: 'ligacoes_estimadas',
          label: 'Nº Estimado de Residências / Postes Alimentados',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 280',
          unidade: 'Ligações'
        }
      ],
      servicosSugeridos: [
        'Distribuição Estável de Energia Elétrica Domiciliar',
        'Alimentação de Iluminação Pública Municipal',
        'Inspeção de Proteções e Piquete Técnico'
      ],
      infraestruturasSugeridas: [
        'Cabine de Alvenaria / Posto Aéreo Blindado',
        'Quadros de Baixa Tensão e Disjuntores',
        'Sistema de Aterramento e Para-Raios',
        'Sinalização de Perigo Elétrico'
      ]
    }
  },

  // 6. INFRAESTRUTURAS, ORDENAMENTO, HABITAÇÃO E AMBIENTE
  infraestruturas: {
    obra: {
      categoriaId: 'obra',
      label: 'Obra de Infraestrutura / Vias',
      rotuloIndicadorPadrao: 'Execução Física',
      placeholderIndicadorPadrao: 'Ex: 65%',
      camposEspecificos: [
        {
          chave: 'percentagem_execucao',
          label: 'Grau de Execução Física Atual (%)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 60',
          unidade: '%',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Execução Física'
        },
        {
          chave: 'extensao_area_obra',
          label: 'Extensão ou Área da Intervenção (km ou m²)',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: 2.4 km de via asfaltada / 1.200 m²'
        },
        {
          chave: 'empreiteiro_fiscalizacao',
          label: 'Entidade Executora / Empreiteiro',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Construtora Cacuaco Obras, Lda'
        },
        {
          chave: 'fase_obra',
          label: 'Estado da Intervenção',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Em Curso (Terraplanagem / Fundações)', 'Em Acabamento / Pavimentação', 'Concluída (Aguarda Receção)', 'Paralisada / Em Reavaliação']
        }
      ],
      servicosSugeridos: [
        'Pavimentação, Drenagem Pluvial e Passeios',
        'Reabilitação Estrutural de Equipamentos Públicos',
        'Fiscalização Técnica de Engenharia Municipal'
      ],
      infraestruturasSugeridas: [
        'Estaleiro de Obra Sinalizado',
        'Valas de Drenagem e Lancis',
        'Sinalização Rodoviária Provisória e Definitiva'
      ]
    },
    habitacao: {
      categoriaId: 'habitacao',
      label: 'Projeto Habitacional / Loteamento',
      rotuloIndicadorPadrao: 'Fogos / Lotes',
      placeholderIndicadorPadrao: 'Ex: 120',
      camposEspecificos: [
        {
          chave: 'numero_fogos_lotes',
          label: 'Número Total de Fogos Habitacionais ou Lotes',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 80',
          unidade: 'Fogos/Lotes',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Fogos / Lotes'
        },
        {
          chave: 'tipologia_habitacional',
          label: 'Tipologia Predominante',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Habitação Social T2/T3', 'Loteamento Urbano Infraestruturado', 'Requalificação de Bairro / Autoconstrução Dirigida']
        },
        {
          chave: 'redes_infraestrutura',
          label: 'Infraestruturas Urbanísticas Previstas',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Arruamentos Arruados', 'Rede de Água e Drenagem', 'Rede Elétrica Pública', 'Reservas para Escola / Saúde']
        }
      ],
      servicosSugeridos: [
        'Ordenamento Fundiário e Demarcação de Talhões',
        'Atribuição Social de Habitação',
        'Licenciamento de Construção Dirigida'
      ],
      infraestruturasSugeridas: [
        'Arruamentos Internos e Iluminação',
        'Rede de Drenagem de Águas Pluviais',
        'Espaços Públicos e Zonas Verdes'
      ]
    },
    espaco_verde: {
      categoriaId: 'espaco_verde',
      label: 'Espaço Verde / Jardim Urbano',
      rotuloIndicadorPadrao: 'Área Verde (m²)',
      placeholderIndicadorPadrao: 'Ex: 3500 m²',
      camposEspecificos: [
        {
          chave: 'area_verde_m2',
          label: 'Área Ajardinada / Arborizada (m²)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 2400',
          unidade: 'm²',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Área Verde'
        },
        {
          chave: 'periodicidade_rega',
          label: 'Manutenção e Sistema de Rega',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Rega Diária com Equipa Municipal', 'Sistema Automático / Aspersores', 'Gestão Partilhada Comunitária']
        }
      ],
      servicosSugeridos: [
        'Lazer Comunitário e Arborização Urbana',
        'Jardinagem, Poda e Conservação Ambiental',
        'Educação Ambiental ao Ar Livre'
      ],
      infraestruturasSugeridas: [
        'Passeios Pedonais e Bancos de Jardim',
        'Parque Infantil / Circuito de Manutenção',
        'Sistema de Rega e Iluminação LED'
      ]
    },
    saneamento: {
      categoriaId: 'saneamento',
      label: 'Ponto de Saneamento / Drenagem',
      rotuloIndicadorPadrao: 'Pontos / Contentores',
      placeholderIndicadorPadrao: 'Ex: 14',
      camposEspecificos: [
        {
          chave: 'pontos_capacidade',
          label: 'Nº de Contentores / Caixas / Metros de Vala',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 12',
          unidade: 'Pontos/Unidades',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Capacidade Operacional'
        },
        {
          chave: 'tipo_saneamento',
          label: 'Tipologia da Infraestrutura Ambiental',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Estação / Contentorização de Resíduos Sólidos', 'Vala de Drenagem Pluvial e Bacia de Retenção', 'Fossa Séptica Comunitária / ETAR Local']
        },
        {
          chave: 'frequencia_limpeza',
          label: 'Frequência de Recolha / Desassoreamento',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Diária', '3 Vezes por Semana', 'Semanal / Preventiva']
        }
      ],
      servicosSugeridos: [
        'Recolha e Transferência de Resíduos Sólidos',
        'Desassoreamento de Valas e Prevenção de Inundações',
        'Desinfestação e Controlo Vetorial'
      ],
      infraestruturasSugeridas: [
        'Plataforma Impermeabilizada para Contentores',
        'Grelhas e Canalização de Águas Pluviais',
        'Sinalização de Proibição de Descarte Irregular'
      ]
    },
    equipamento_urbano: {
      categoriaId: 'equipamento_urbano',
      label: 'Equipamento Urbano / Praça Pública',
      rotuloIndicadorPadrao: 'Área Útil (m²)',
      placeholderIndicadorPadrao: 'Ex: 1800 m²',
      camposEspecificos: [
        {
          chave: 'area_praca_m2',
          label: 'Área Total do Equipamento / Praça (m²)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 1500',
          unidade: 'm²',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Área Urbana'
        },
        {
          chave: 'mobiliario_instalado',
          label: 'Mobiliário Urbano Existente',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Bancos e Papeleiras', 'Iluminação Pública', 'Quiosques Autorizados', 'Coreto / Palco Comunitário']
        }
      ],
      servicosSugeridos: [
        'Convívio Cívico e Eventos Municipais',
        'Zeladoria e Limpeza Urbana Diária'
      ],
      infraestruturasSugeridas: [
        'Pavimentação em Calçada / Betão Decorativo',
        'Iluminação e Ponto de Água',
        'Acessibilidade Universal'
      ]
    }
  },

  // 7. AGRICULTURA, PECUÁRIA E PESCAS
  agricultura: {
    cooperativa: {
      categoriaId: 'cooperativa',
      label: 'Cooperativa Agrícola',
      rotuloIndicadorPadrao: 'Hectares Cultivados',
      placeholderIndicadorPadrao: 'Ex: 120 ha',
      camposEspecificos: [
        {
          chave: 'area_hectares',
          label: 'Área Total Cultivada (Hectares)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 85',
          unidade: 'ha',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Hectares Cultivados'
        },
        {
          chave: 'principais_culturas',
          label: 'Principais Culturas Produzidas',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Mandioca e Batata-Doce', 'Milho e Feijão', 'Hortícolas (Tomate, Cebola, Couve)', 'Banana e Fruticultura']
        },
        {
          chave: 'numero_associados',
          label: 'Número de Camponeses / Famílias Associadas',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 64',
          unidade: 'Membros'
        },
        {
          chave: 'sistema_rega',
          label: 'Sistema de Irrigação Utilizado',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Canal de Rega do Bengo / Moto-Bombas', 'Gota-a-Gota / Aspersão', 'Agricultura de Sequeiro (Chuvas)']
        }
      ],
      servicosSugeridos: [
        'Produção e Escoamento de Hortícolas para Mercados',
        'Compra Coletiva de Sementes e Fertilizantes',
        'Assistência Técnica Agronómica aos Associados'
      ],
      infraestruturasSugeridas: [
        'Armazém de Insumos e Colheitas',
        'Sistema de Captação e Canais de Rega',
        'Trator / Alfaias Agrícolas Partilhadas',
        'Sede Social da Cooperativa'
      ]
    },
    fazenda: {
      categoriaId: 'fazenda',
      label: 'Fazenda Agropecuária',
      rotuloIndicadorPadrao: 'Área Produtiva (ha)',
      placeholderIndicadorPadrao: 'Ex: 250 ha',
      camposEspecificos: [
        {
          chave: 'area_hectares',
          label: 'Extensão Produtiva da Fazenda (Hectares)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 200',
          unidade: 'ha',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Área Produtiva'
        },
        {
          chave: 'cadeia_produtiva',
          label: 'Cadeias Produtivas em Operação',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Cultura Extensiva de Cereais/Tubérculos', 'Horticultura em Estufa/Campo', 'Criação Bovina/Caprina', 'Avicultura (Ovos e Carne)', 'Agroprocessamento']
        },
        {
          chave: 'mecanizacao',
          label: 'Nível de Mecanização e Emprego',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Totalmente Mecanizada', 'Semimecanizada', 'Produção Familiar Extensiva']
        }
      ],
      servicosSugeridos: [
        'Abastecimento Grossista de Alimentos',
        'Emprego Rural Local e Formação Agrária',
        'Transformação Primária e Embalamento'
      ],
      infraestruturasSugeridas: [
        'Sistema de Irrigação Permanente',
        'Silos / Armazéns e Câmara Fria',
        'Parque de Máquinas e Tratores',
        'Furo de Água e Energia Própria'
      ]
    },
    produtor: {
      categoriaId: 'produtor',
      label: 'Produtor Singular',
      rotuloIndicadorPadrao: 'Área (Hectares)',
      placeholderIndicadorPadrao: 'Ex: 8 ha',
      camposEspecificos: [
        {
          chave: 'area_hectares',
          label: 'Dimensão da Lavra / Terreno (Hectares)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 5',
          unidade: 'ha',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Área (Hectares)'
        },
        {
          chave: 'cultura_principal',
          label: 'Cultura Principal Cultivada',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Tomate, Pimento, Mandioca e Milho'
        },
        {
          chave: 'titulo_terra',
          label: 'Documento de Concessão / Posse de Terra',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Título de Concessão Agrária', 'Declaração da Administração Local', 'Em Processo de Titulação']
        }
      ],
      servicosSugeridos: [
        'Produção Agrícola Familiar Comercializada',
        'Participação em Feiras do Campo de Cacuaco'
      ],
      infraestruturasSugeridas: [
        'Parcela Cultivada Delimitada',
        'Ponto de Água / Moto-Bomba',
        'Pequeno Depósito de Ferramentas'
      ]
    },
    pesca: {
      categoriaId: 'pesca',
      label: 'Centro de Apoio à Pesca',
      rotuloIndicadorPadrao: 'Embarcações Ativas',
      placeholderIndicadorPadrao: 'Ex: 42',
      camposEspecificos: [
        {
          chave: 'numero_embarcacoes',
          label: 'Número de Embarcações / Chatas Registadas',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 35',
          unidade: 'Embarcações',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Embarcações Ativas'
        },
        {
          chave: 'especies_capturadas',
          label: 'Principais Espécies Capturadas / Comercializadas',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Cachucho e Garoupa', 'Carapau e Sardinha', 'Corvina e Linguado', 'Mariscos / Lagosta / Caranguejo']
        },
        {
          chave: 'cadeia_frio_pesca',
          label: 'Fábrica de Gelo ou Câmara de Conservação?',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Sim — Gelo e Conservação em Funcionamento', 'Apenas Arcas com Gelo Comprado', 'Necessita Apoio Técnico de Frio']
        }
      ],
      servicosSugeridos: [
        'Desembarque e Lota Comunitária de Pescado',
        'Conservação com Gelo e Escamação Higiénica',
        'Apoio e Segurança Marítima aos Pescadores'
      ],
      infraestruturasSugeridas: [
        'Rampa / Zona de Desembarque Ordenada',
        'Bancadas de Limpeza e Venda de Peixe',
        'Câmara Frigorífica / Fábrica de Gelo',
        'Depósito de Redes e Motores Fora de Borda'
      ]
    },
    pecuaria: {
      categoriaId: 'pecuaria',
      label: 'Unidade Pecuária / Criação',
      rotuloIndicadorPadrao: 'Efetivo Animal',
      placeholderIndicadorPadrao: 'Ex: 350',
      camposEspecificos: [
        {
          chave: 'efetivo_animal',
          label: 'Efetivo Animal Atual (Cabeças / Aves)',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 400',
          unidade: 'Animais',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Efetivo Animal'
        },
        {
          chave: 'especies_pecuarias',
          label: 'Espécies em Criação',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Avicultura (Frangos / Poedeiras)', 'Caprinocultura (Cabritos)', 'Suinocultura (Porcos)', 'Bovinocultura (Gado Vacum)']
        },
        {
          chave: 'assistencia_veterinaria',
          label: 'Vacinação e Controlo Veterinário',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Calendário Sanitário em Dia com Veterinário', 'Campanhas Municipais Regulares', 'Em Regularização Sanitária']
        }
      ],
      servicosSugeridos: [
        'Produção e Abastecimento de Proteína Animal / Ovos',
        'Maneio Sanitário e Controlo Zoossanitário'
      ],
      infraestruturasSugeridas: [
        'Pavilhões / Currais Ventilados',
        'Sistema de Bebedouros e Silo de Ração',
        'Fossa de Tratamento de Dejetos e Biossegurança'
      ]
    }
  },

  // 8. FISCALIZAÇÃO E SEGURANÇA COMUNITÁRIA
  fiscalizacao: {
    estabelecimento: {
      categoriaId: 'estabelecimento',
      label: 'Estabelecimento Comercial Fiscalizado',
      rotuloIndicadorPadrao: 'Licenças Verificadas',
      placeholderIndicadorPadrao: 'Ex: 4',
      camposEspecificos: [
        {
          chave: 'tipo_vistoria',
          label: 'Natureza da Inspeção / Ação Fiscal',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Vistoria de Licenciamento Inicial', 'Inspeção Higio-Sanitária e Prazos de Validade', 'Controlo de Preços e Afixação de Alvará', 'Verificação de Ocupação de Passeio / Via']
        },
        {
          chave: 'itens_verificados',
          label: 'Nº de Requisitos / Documentos Verificados',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 5',
          unidade: 'Requisitos',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Requisitos Verificados'
        },
        {
          chave: 'grau_conformidade',
          label: 'Estado de Conformidade Legal',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Conforme (Aprovado)', 'Conforme com Recomendações (Prazo 15 Dias)', 'Auto de Notificação / Embargo Parcial']
        },
        {
          chave: 'postura_aplicada',
          label: 'Postura Municipal / Regulamento Aplicado',
          tipo: 'text',
          obrigatorio: true,
          placeholder: 'Ex: Postura de Comércio e Salubridade Municipal'
        }
      ],
      servicosSugeridos: [
        'Auditoria Documental de Alvará e NIF',
        'Inspeção Sanitária e de Segurança Contra Incêndios',
        'Emissão de Auto de Vistoria ou Termo de Conformidade'
      ],
      infraestruturasSugeridas: [
        'Alvará Afixado em Local Visível',
        'Extintores e Sinalização de Emergência',
        'Condições de Armazenamento e Limpeza Conformes'
      ]
    },
    obra: {
      categoriaId: 'obra',
      label: 'Obra / Construção Fiscalizada',
      rotuloIndicadorPadrao: 'Processos / Plantas',
      placeholderIndicadorPadrao: 'Ex: 3',
      camposEspecificos: [
        {
          chave: 'tipo_vistoria_obra',
          label: 'Objetivo da Fiscalização de Obra',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Verificação de Licença de Construção', 'Alinhamento e Recuo de Via Pública', 'Embargo de Obra Clandestina / Risco', 'Vistoria Final para Licença de Habitabilidade']
        },
        {
          chave: 'unidades_inspecionadas',
          label: 'Nº de Blocos / Piso / Processos Verificados',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 2',
          unidade: 'Processos',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Processos Verificados'
        },
        {
          chave: 'grau_conformidade',
          label: 'Parecer de Fiscalização Urbanística',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Obra Licenciada e Conforme Projeto', 'Notificada para Apresentação de Licença', 'Embargada Preventivamente']
        }
      ],
      servicosSugeridos: [
        'Controlo de Alinhamento e Cota de Soleira',
        'Prevenção de Construções em Zonas de Risco',
        'Acompanhamento de Segurança no Estaleiro'
      ],
      infraestruturasSugeridas: [
        'Placa de Identificação da Obra e Licença',
        'Vedação Segura de Estaleiro e EPIs',
        'Respeito aos Passeios e Redes Públicas'
      ]
    },
    mercado: {
      categoriaId: 'mercado',
      label: 'Zona Comercial / Feira Fiscalizada',
      rotuloIndicadorPadrao: 'Bancas Fiscalizadas',
      placeholderIndicadorPadrao: 'Ex: 80',
      camposEspecificos: [
        {
          chave: 'bancas_fiscalizadas',
          label: 'Número de Bancas / Pontos de Venda Fiscalizados',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 75',
          unidade: 'Bancas',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Bancas Fiscalizadas'
        },
        {
          chave: 'foco_operacao',
          label: 'Foco Principal da Operação',
          tipo: 'multiselect',
          obrigatorio: true,
          opcoes: ['Ordenamento de Venda na Via Pública', 'Salubridade e Alimentos Perecíveis', 'Segurança Comunitária e Iluminação', 'Verificação de Taxas Municipais']
        },
        {
          chave: 'grau_conformidade',
          label: 'Resultado da Ação',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Zona Ordenada e Conforme', 'Em Ordenamento Gradual', 'Apreensão / Reencaminhamento para Mercado']
        }
      ],
      servicosSugeridos: [
        'Desobstrução de Passeios e Faixas de Rodagem',
        'Sensibilização e Encaminhamento de Vendedores',
        'Policiamento de Proximidade Comunitária'
      ],
      infraestruturasSugeridas: [
        'Perímetro Demarcado de Feira Autorizada',
        'Corredores Livres de Emergência',
        'Ponto de Recolha de Lixo e Saneamento'
      ]
    },
    processo: {
      categoriaId: 'processo',
      label: 'Processo / Auto Notificado',
      rotuloIndicadorPadrao: 'Autos Registados',
      placeholderIndicadorPadrao: 'Ex: 1',
      camposEspecificos: [
        {
          chave: 'tipo_auto',
          label: 'Classificação do Auto / Processo',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Auto de Notificação / Intimação', 'Auto de Transgressão Administrativa', 'Auto de Embargo / Interdição', 'Termo de Regularização Voluntária']
        },
        {
          chave: 'numero_autos',
          label: 'Quantidade de Autos / Infrações Envolvidas',
          tipo: 'number',
          obrigatorio: true,
          placeholder: 'Ex: 1',
          unidade: 'Autos',
          alimentaIndicadorPrincipal: true,
          rotuloIndicadorDerivado: 'Autos Registados'
        },
        {
          chave: 'prazo_regularizacao',
          label: 'Prazo Concedido para Regularização',
          tipo: 'select',
          obrigatorio: true,
          opcoes: ['Imediato (24h)', '7 Dias Úteis', '15 Dias Úteis', '30 Dias (Processo Concluído)']
        }
      ],
      servicosSugeridos: [
        'Instrução de Processo de Transgressão Municipal',
        'Notificação Formal ao Infrator / Titular',
        'Verificação de Cumprimento Pós-Prazo'
      ],
      infraestruturasSugeridas: [
        'Dossier Digital e Físico do Auto',
        'Evidência Fotográfica Georreferenciada',
        'Registo de Comparecimento no Balcão'
      ]
    }
  }
};

export function getIdentidadeDirecao(dirIdOrTexto?: string): DirecaoIdentidadeVisual {
  const raw = (dirIdOrTexto || '').toLowerCase();
  if (raw === 'promocao' || raw.includes('económ') || raw.includes('econom') || raw.includes('comérc') || raw.includes('comerc') || raw.includes('loja') || raw.includes('mercado')) {
    return DIRECAO_IDENTIDADES.promocao;
  }
  if (raw === 'social' || raw.includes('ação social') || raw.includes('acao social') || raw.includes('solidariedade') || raw.includes('orfanato')) {
    return DIRECAO_IDENTIDADES.social;
  }
  if (raw === 'transportes' || raw.includes('transport') || raw.includes('mobilidade') || raw.includes('tráfego')) {
    return DIRECAO_IDENTIDADES.transportes;
  }
  if (raw === 'cultura' || raw.includes('cultura') || raw.includes('turismo') || raw.includes('desporto') || raw.includes('juventude')) {
    return DIRECAO_IDENTIDADES.cultura;
  }
  if (raw === 'energia' || raw.includes('energia') || raw.includes('água') || raw.includes('agua') || raw.includes('chafariz')) {
    return DIRECAO_IDENTIDADES.energia;
  }
  if (raw === 'infraestruturas' || raw.includes('infraestrutura') || raw.includes('obras') || raw.includes('habitaç') || raw.includes('ambiente')) {
    return DIRECAO_IDENTIDADES.infraestruturas;
  }
  if (raw === 'agricultura' || raw.includes('agricult') || raw.includes('pecuária') || raw.includes('pecuaria') || raw.includes('pesca')) {
    return DIRECAO_IDENTIDADES.agricultura;
  }
  if (raw === 'fiscalizacao' || raw.includes('fiscaliza') || raw.includes('segurança comunitária') || raw.includes('postura')) {
    return DIRECAO_IDENTIDADES.fiscalizacao;
  }
  if (raw === 'educacao' || raw.includes('educaç') || raw.includes('escola')) {
    return DIRECAO_IDENTIDADES.educacao;
  }
  if (raw === 'saude' || raw.includes('saúd') || raw.includes('hospital') || raw.includes('clínica')) {
    return DIRECAO_IDENTIDADES.saude;
  }
  return {
    dirId: 'geral',
    sigla: 'AMC',
    nomeOficial: 'Administração Municipal de Cacuaco',
    tituloFicha: 'FICHA OFICIAL DE ATENDIMENTO AO MUNÍCIPE',
    subtituloFicha: 'Registo Único de Expediente e Serviços Municipais',
    corHex: '#1E3A8A',
    corClaroHex: '#EFF6FF',
    corRgb: [30, 58, 138],
    corTextoClass: 'text-blue-900',
    corBgClass: 'bg-blue-900',
    corBorderClass: 'border-blue-300',
    corSoftBgClass: 'bg-blue-50',
    badgeTextClass: 'text-blue-900'
  };
}

export function getSchemaCondicionalCategoria(
  dirId: string,
  categoriaId: string
): CategoriaSchemaCondicional | null {
  const dirSchemas = DIRECAO_ESQUEMAS_CONDICIONAIS[dirId];
  if (!dirSchemas) return null;
  if (dirSchemas[categoriaId]) return dirSchemas[categoriaId];
  const firstKey = Object.keys(dirSchemas)[0];
  return firstKey ? dirSchemas[firstKey] : null;
}

export interface DadosFichaNormalizados {
  identidade: DirecaoIdentidadeVisual;
  nomeEntidade: string;
  categoriaLabel: string;
  tipoGestaoLabel: string;
  codigoReferencia: string;
  status: string;
  distrito: string;
  bairro: string;
  rua?: string;
  horario?: string;
  nifOuAlvara?: string;
  dataRegisto?: string;
  indicadorPrincipal: { valor: string; rotulo: string };
  indicadorSecundario?: { valor: string; rotulo: string };
  directorNome: string;
  directorCargo: string;
  directorTelefone?: string;
  directorEmail?: string;
  directorFoto: string;
  imagensInstituicao: Array<{ slot: number; titulo: string; url: string }>;
  camposEspecificos: Array<{ chave: string; label: string; valor: string }>;
  servicos: string[];
  infraestruturas: string[];
  detalhesTexto?: string;
}

export function normalizarEntidadeParaFicha(
  entidade: DirecaoEntidade,
  dirIdOverride?: string
): DadosFichaNormalizados {
  const identidade = getIdentidadeDirecao(dirIdOverride || entidade.dirId);
  const tipoGestaoLabel =
    entidade.tipoGestao === 'publica'
      ? 'Pública'
      : entidade.tipoGestao === 'comparticipada'
        ? 'Comparticipada'
        : entidade.tipoGestao === 'comunitaria'
          ? 'Comunitária'
          : 'Privada';

  const rawImgs: string[] = [];
  if (entidade.foto_url) rawImgs.push(entidade.foto_url);
  if (Array.isArray(entidade.imagens)) {
    entidade.imagens.forEach((img) => {
      if (img && !rawImgs.includes(img)) rawImgs.push(img);
    });
  }
  if (Array.isArray(entidade.infrastructurePhotos)) {
    entidade.infrastructurePhotos.forEach((img) => {
      if (img && !rawImgs.includes(img)) rawImgs.push(img);
    });
  }
  if (entidade.fotoUrl && !rawImgs.includes(entidade.fotoUrl)) {
    rawImgs.push(entidade.fotoUrl);
  }

  const slotTitulos = [
    'Foto 1: Capa Principal (Fachada)',
    'Foto 2: Infraestrutura Interior / Operacional',
    'Foto 3: Espaço / Equipamento Complementar'
  ];

  const imagensInstituicao = rawImgs.slice(0, 3).map((url, idx) => ({
    slot: idx + 1,
    titulo: slotTitulos[idx] || `Foto ${idx + 1}: Instalação`,
    url
  }));

  const camposExtras: Array<{ chave: string; label: string; valor: string }> = Array.isArray(entidade.camposEspecificos)
    ? [...entidade.camposEspecificos]
    : [];

  if (camposExtras.length === 0) {
    if (entidade.nifOuAlvara) {
      camposExtras.push({ chave: 'nif_alvara', label: 'NIF / Alvará', valor: entidade.nifOuAlvara });
    }
    if (entidade.horario) {
      camposExtras.push({ chave: 'horario', label: 'Horário de Funcionamento', valor: entidade.horario });
    }
  }

  return {
    identidade,
    nomeEntidade: entidade.nome,
    categoriaLabel: entidade.categoriaLabel || entidade.categoria,
    tipoGestaoLabel,
    codigoReferencia: entidade.nifOuAlvara || entidade.id,
    status: entidade.status || 'Ativo',
    distrito: entidade.distrito || 'Cacuaco Sede',
    bairro: entidade.bairro || 'Vila Sede',
    rua: entidade.rua,
    horario: entidade.horario,
    nifOuAlvara: entidade.nifOuAlvara,
    dataRegisto: entidade.dataRegisto,
    indicadorPrincipal: {
      valor: String(entidade.indicadorPrincipal?.valor ?? 'Cadastrado'),
      rotulo: entidade.indicadorPrincipal?.rotulo || 'Indicador Principal'
    },
    indicadorSecundario: entidade.indicadorSecundario
      ? {
          valor: String(entidade.indicadorSecundario.valor),
          rotulo: entidade.indicadorSecundario.rotulo
        }
      : undefined,
    directorNome: entidade.director?.nome || entidade.responsavelNome || 'Responsável da Instituição',
    directorCargo: entidade.director?.cargo || entidade.responsavelCargo || 'Director / Coordenador',
    directorTelefone: entidade.telefone,
    directorEmail: entidade.email,
    directorFoto: entidade.director?.fotoUrl || entidade.director?.foto || entidade.responsavelFoto || '',
    imagensInstituicao,
    camposEspecificos: camposExtras,
    servicos: Array.isArray(entidade.servicos) ? entidade.servicos : [],
    infraestruturas: Array.isArray(entidade.infraestruturas) ? entidade.infraestruturas : [],
    detalhesTexto: entidade.detalhesTexto
  };
}

export function normalizarProtocoloParaFicha(prot: CitizenProtocol): DadosFichaNormalizados {
  const ent: any = prot.dadosCriacaoEntidade || {};
  const identidade = getIdentidadeDirecao(
    prot.direcaoDestinoId || ent.direcaoId || prot.categoria || prot.setorResponsavel || ent.tipoEntidade
  );

  const tipoGestaoLabel =
    ent.tipoGestao === 'publica'
      ? 'Pública'
      : ent.tipoGestao === 'comparticipada'
        ? 'Comparticipada'
        : ent.tipoGestao === 'comunitaria'
          ? 'Comunitária'
          : 'Privada';

  const rawImgs: string[] = [];
  if (ent.foto_url) rawImgs.push(ent.foto_url);
  if (Array.isArray(ent.imagens)) {
    ent.imagens.forEach((img: string) => {
      if (img && !rawImgs.includes(img)) rawImgs.push(img);
    });
  }
  if (prot.fotoUrl && !rawImgs.includes(prot.fotoUrl)) {
    rawImgs.push(prot.fotoUrl);
  }

  const slotTitulos = [
    'Foto 1: Capa Principal (Fachada)',
    'Foto 2: Infraestrutura Interior / Operacional',
    'Foto 3: Espaço / Equipamento Complementar'
  ];

  const imagensInstituicao = rawImgs.slice(0, 3).map((url, idx) => ({
    slot: idx + 1,
    titulo: slotTitulos[idx] || `Foto ${idx + 1}: Instalação`,
    url
  }));

  const campos: Array<{ chave: string; label: string; valor: string }> = Array.isArray(ent.camposEspecificos)
    ? [...ent.camposEspecificos]
    : [];

  // Garantir dados comerciais/fiscais caso venham de atributos planos
  if (campos.length === 0) {
    if (ent.ramoAtividade) campos.push({ chave: 'ramo', label: 'Objeto Social / Ramo', valor: ent.ramoAtividade });
    if (ent.inicioActividade) campos.push({ chave: 'inicio', label: 'Início de Actividade', valor: ent.inicioActividade });
    if (ent.tipoImovel) campos.push({ chave: 'imovel', label: 'Regime do Imóvel', valor: ent.tipoImovel });
    if (ent.pagaIp) campos.push({ chave: 'ip', label: 'Imposto Predial (IP)', valor: ent.pagaIp });
    if (ent.epal) campos.push({ chave: 'epal', label: 'Água (EPAL)', valor: ent.epal });
    if (ent.ende) campos.push({ chave: 'ende', label: 'Energia (ENDE)', valor: ent.ende });
    if (ent.recolhaLixo) {
      campos.push({
        chave: 'lixo',
        label: 'Recolha de Resíduos',
        valor: `${ent.recolhaLixo}${ent.empresaLixo ? ` (${ent.empresaLixo})` : ''}`
      });
    }
  }

  const indVal = ent.indicadorPrincipal?.valor ?? ent.capacidadeQtd ?? 'Registado';
  const indRot = ent.indicadorPrincipal?.rotulo ?? 'Capacidade / Indicador';

  return {
    identidade,
    nomeEntidade: ent.nomeEntidade || ent.nome || prot.assunto,
    categoriaLabel: ent.categoria || ent.nivelEnsinoOuEspecialidade || prot.tipoPedido,
    tipoGestaoLabel,
    codigoReferencia: prot.protocolo,
    status: prot.status,
    distrito: ent.distrito || prot.distrito || 'Cacuaco Sede',
    bairro: ent.bairro || prot.bairro || 'Vila Sede',
    rua: ent.rua,
    horario: Array.isArray(ent.turnosOuHorario) ? ent.turnosOuHorario.join(', ') : ent.horario,
    nifOuAlvara: ent.nif || prot.bi,
    dataRegisto: prot.dataSubmissao,
    indicadorPrincipal: {
      valor: String(indVal),
      rotulo: indRot
    },
    indicadorSecundario: ent.indicadorSecundario
      ? {
          valor: String(ent.indicadorSecundario.valor),
          rotulo: ent.indicadorSecundario.rotulo
        }
      : undefined,
    directorNome: ent.director?.nome || ent.responsavelNome || prot.cidadaoNome || 'Responsável',
    directorCargo: ent.director?.cargo || ent.responsavelCargo || 'Director / Coordenador',
    directorTelefone: ent.telefone || prot.cidadaoTelefone,
    directorEmail: ent.email || prot.cidadaoEmail,
    directorFoto: ent.director?.fotoUrl || ent.director?.foto || ent.responsavelFoto || '',
    imagensInstituicao,
    camposEspecificos: campos,
    servicos: Array.isArray(ent.cursosOuServicos) ? ent.cursosOuServicos : [],
    infraestruturas: Array.isArray(ent.infraestruturas) ? ent.infraestruturas : [],
    detalhesTexto: ent.observacoesTecnicas || prot.mensagem
  };
}
