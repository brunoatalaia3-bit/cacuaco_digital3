/**
 * ============================================================================
 * ESTRUTURA DE DADOS DAS 10 DIREÇÕES MUNICIPAIS DE CACUACO
 * ============================================================================
 * 
 * Regra Geral por Direção:
 * - Informações gerais da Direção (Responsável, Contactos, Missão, Localização)
 * - Instituições / Unidades (quando existirem)
 * - Indicadores (Agregados por Direção)
 * - Atividades / Projetos
 * - Documentos (Ofícios, Editais, Regulamentos, com indicação PÚBLICO / INTERNO)
 * - Ocorrências / Necessidades (Problemas, manutenções, avarias)
 * - Atualizações recentes / Histórico
 * 
 * Separação de Visibilidade:
 * - PÚBLICO: Aparece no portal municipal destinado ao munícipe.
 * - INTERNO: Informações administrativas da Direção.
 * - OPERACIONAL: Utilizados pelos operadores e gestores institucionais.
 */

export type VisibilidadeTipo = 'publico' | 'interno' | 'operacional';

export interface IndicadorItem {
  id: string;
  label: string;
  valor: string | number;
  unidade?: string;
  variacao?: string;
  tipo: VisibilidadeTipo;
  descricao?: string;
}

export interface AtividadeProjeto {
  id: string;
  nome: string;
  descricao: string;
  responsavel: string;
  estado: 'Planeamento' | 'Em Execução' | 'Concluído' | 'Suspenso';
  dataInicio: string;
  dataFimEstimada: string;
  percentualExecucao: number;
  orcamentoKz?: string;
  visibilidade: VisibilidadeTipo;
}

export interface DocumentoDirecaoItem {
  id: string;
  titulo: string;
  categoria: 'Ofício' | 'Despacho' | 'Edital' | 'Regulamento' | 'Relatório' | 'Circular' | 'Formulário';
  autor: string;
  dataEmissao: string;
  estado: 'Rascunho' | 'Em Revisão' | 'Aprovado' | 'Publicado' | 'Arquivado';
  versao: string;
  visibilidade: VisibilidadeTipo;
  caminhoFicheiro?: string;
}

export interface OcorrenciaNecessidadeItem {
  id: string;
  titulo: string;
  descricao: string;
  localOuInstituicao: string;
  prioridade: 'Baixa' | 'Média' | 'Alta' | 'Urgente';
  estado: 'Pendente' | 'Em Análise' | 'Em Execução' | 'Resolvido';
  dataRegisto: string;
  responsavel?: string;
  visibilidade: VisibilidadeTipo;
}

// Interface Detalhada para Unidade Sanitária / Hospital
export interface UnidadeSaudeDetalhada {
  id: string;
  nome: string;
  codigo: string;
  tipo: 'Hospital Municipal' | 'Centro de Saúde de Referência' | 'Posto de Saúde' | 'Centro Materno-Infantil' | 'Clínica Municipal';
  localizacao: {
    distrito: string;
    bairro: string;
    rua: string;
  };
  contactos: {
    telefone: string;
    email: string;
    horario: string;
  };
  responsavel: {
    nome: string;
    cargo: string;
    crm?: string;
  };
  servicos: string[];
  estado: 'Ativa' | 'Em Reforma' | 'Plantão Permanente' | 'Inativa';
  visibilidade: VisibilidadeTipo;
  fotos?: string[];
  infraestrutura: {
    consultorios: number;
    salaTratamento: boolean;
    farmacia: boolean;
    laboratorio: boolean;
    agua: 'Rede Pública' | 'Tanque/Cisterna' | 'Poço Tratado';
    energia: 'Rede ENDE + Gerador' | 'Rede ENDE' | 'Gerador Exclusivo';
    internet: boolean;
    equipamentos: string[];
  };
  indicadoresAgregados: {
    atendimentosMes: number;
    consultasGerais: number;
    urgencias: number;
    vacinacaoMes: number;
    saudeMaternaPartos: number;
    saudeInfantil: number;
  };
  recursos: {
    medicos: number;
    enfermeiros: number;
    tecnicosDiagnostico: number;
    funcionariosApoio: number;
  };
  gestaoInterna: {
    necessidades: string[];
    equipamentosAvariados: string[];
    manutencoesPendentes: string[];
    insumosMedicamentosCriticos: string[];
    relatorios: string[];
  };
  approvalStatus: 'Publicado' | 'Pendente' | 'Em_Revisao';
}

// Interface Detalhada para Escola / Instituto
export interface EscolaDetalhada {
  id: string;
  nome: string;
  codigo: string;
  tipo: 'Pública' | 'Comparticipada' | 'Privada';
  niveisEnsino: string[];
  localizacao: {
    distrito: string;
    bairro: string;
    rua: string;
  };
  contactos: {
    telefone: string;
    email: string;
    horario: string;
  };
  diretor: {
    nome: string;
    cargo: string;
    foto?: string;
  };
  estado: 'Ativa' | 'Em Obras' | 'Inativa';
  visibilidade: VisibilidadeTipo;
  fotos: string[];
  infraestrutura: {
    salas: number;
    laboratorios: number;
    biblioteca: boolean;
    campoDesportivo: boolean;
    sanitarios: boolean;
    agua: 'Rede Pública' | 'Cisterna' | 'Poço';
    energia: 'Rede ENDE' | 'Rede + Gerador' | 'Sem Rede';
    internet: boolean;
    cantina: boolean;
  };
  indicadores: {
    alunos: number;
    professores: number;
    funcionarios: number;
    matriculasAtivas: number;
    vagasDisponiveis: number;
    taxaFrequencia: string;
    taxaAproveitamento: string;
    taxaAbandono: string;
  };
  gestaoInterna: {
    necessidades: string[];
    problemas: string[];
    manutencoes: string[];
    obras: string[];
    equipamentos: string[];
    relatorios: string[];
  };
  approvalStatus: 'Publicado' | 'Pendente' | 'Em_Revisao';
}

// Unidade Genérica para outras direções
export interface UnidadeGenerica {
  id: string;
  nome: string;
  categoria: string;
  distrito: string;
  localizacaoTexto: string;
  responsavel: string;
  contacto: string;
  estado: string;
  capacidadeOuTamanho?: string;
  detalhes: string;
  visibilidade: VisibilidadeTipo;
  fotoUrl?: string;
  fotos?: string[];
  director?: {
    nome: string;
    cargo: string;
    fotoUrl?: string;
    foto?: string;
  };
  camposEspecificos?: Array<{ chave: string; label: string; valor: string }>;
  servicos?: string[];
  infraestruturas?: string[];
  dirSchemaId?: string;
}

export interface DirecaoCompletaData {
  id: string;
  sigla: string;
  nome: string;
  director: string;
  directorCargo: string;
  directorEmail: string;
  directorTelefone: string;
  localizacao: string;
  status: 'Ativa' | 'Em Reestruturação' | 'Desativada';
  descricaoPublica: string;
  descricaoInterna: string;
  corHex: string;
  iconeName: string;
  indicadores: IndicadorItem[];
  projetos: AtividadeProjeto[];
  documentos: DocumentoDirecaoItem[];
  ocorrencias: OcorrenciaNecessidadeItem[];
  unidadesGenericas?: UnidadeGenerica[];
}

/**
 * BASE DE DADOS OFICIAL DAS 10 DIREÇÕES MUNICIPAIS
 */
export const DIRECOES_MUNICIPAIS_DATA: DirecaoCompletaData[] = [
  // 1. EDUCAÇÃO
  {
    id: 'dme',
    sigla: 'DME',
    nome: 'Direção Municipal da Educação',
    director: 'Dr. Afonso Ndongala',
    directorCargo: 'Director Municipal da Educação',
    directorEmail: 'educacao@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 108',
    localizacao: 'Edifício das Direções Setoriais, Vila Sede de Cacuaco',
    status: 'Ativa',
    descricaoPublica: 'Supervisão pedagógica da rede de escolas públicas e comparticipadas, exames municipais, matrículas e garantia de acesso ao ensino com qualidade e equidade.',
    descricaoInterna: 'Coordenação da rede escolar municipal, gestão do corpo docente, planeamento de necessidades de carteiras, merenda escolar e fiscalização de centros educativos.',
    corHex: '#1E40AF',
    iconeName: 'GraduationCap',
    indicadores: [
      { id: 'ind-edu-1', label: 'Total de Escolas Ativas', valor: 64, unidade: 'unidades', tipo: 'publico', descricao: 'Escolas públicas e comparticipadas cadastradas' },
      { id: 'ind-edu-2', label: 'Alunos Matriculados', valor: '82.450', unidade: 'alunos', tipo: 'publico', descricao: 'Estudantes do ensino primário, secundário e técnico' },
      { id: 'ind-edu-3', label: 'Professores em Funções', valor: '3.120', unidade: 'docentes', tipo: 'publico', descricao: 'Corpo docente em atividade letiva regular' },
      { id: 'ind-edu-4', label: 'Taxa Média de Aproveitamento', valor: '86.4%', tipo: 'publico', descricao: 'Média de aprovação no ano letivo em curso' },
      { id: 'ind-edu-5', label: 'Vagas Remanescentes', valor: '1.840', unidade: 'vagas', tipo: 'interno', descricao: 'Capacidade disponível para transferências e novas matrículas' },
      { id: 'ind-edu-6', label: 'Taxa de Abandono Escolar', valor: '2.8%', tipo: 'interno', descricao: 'Indicador monitorizado para programas de retenção' }
    ],
    projetos: [
      {
        id: 'proj-edu-1',
        nome: 'Programa Municipal de Merenda Escolar Fortificada',
        descricao: 'Distribuição diária de merenda nutritiva para 35.000 alunos do ensino primário nas escolas das zonas periurbanas e rurais.',
        responsavel: 'Dra. Luísa Kiala',
        estado: 'Em Execução',
        dataInicio: '2026-02-01',
        dataFimEstimada: '2026-12-15',
        percentualExecucao: 75,
        orcamentoKz: '85.000.000 Kz',
        visibilidade: 'publico'
      },
      {
        id: 'proj-edu-2',
        nome: 'Plano de Reabilitação de Salas de Aula e Distribuição de Carteiras',
        descricao: 'Aquisição de 4.000 novas carteiras escolares duplas e requalificação de telhados e sanitários em 12 escolas dos Mulenvos e Kikolo.',
        responsavel: 'Eng. Manuel Bento',
        estado: 'Em Execução',
        dataInicio: '2026-05-10',
        dataFimEstimada: '2026-10-30',
        percentualExecucao: 55,
        orcamentoKz: '120.000.000 Kz',
        visibilidade: 'interno'
      },
      {
        id: 'proj-edu-3',
        nome: 'Feira Municipal de Ciência, Tecnologia e Inovação Escolar',
        descricao: 'Exposição de projetos científicos elaborados por alunos dos institutos técnicos do município com foco em soluções ecológicas.',
        responsavel: 'Prof. António Sacrinor',
        estado: 'Planeamento',
        dataInicio: '2026-09-01',
        dataFimEstimada: '2026-09-25',
        percentualExecucao: 25,
        orcamentoKz: '18.000.000 Kz',
        visibilidade: 'publico'
      }
    ],
    documentos: [
      {
        id: 'doc-edu-1',
        titulo: 'Calendário Escolar Oficial do Município de Cacuaco — Ano Letivo 2026/2027',
        categoria: 'Edital',
        autor: 'Gabinete do Director Municipal',
        dataEmissao: '2026-08-01',
        estado: 'Publicado',
        versao: '1.0',
        visibilidade: 'publico'
      },
      {
        id: 'doc-edu-2',
        titulo: 'Regulamento de Distribuição de Vagas e Transferências Escolares',
        categoria: 'Regulamento',
        autor: 'Departamento Pedagógico',
        dataEmissao: '2026-07-20',
        estado: 'Publicado',
        versao: '2.1',
        visibilidade: 'publico'
      },
      {
        id: 'doc-edu-3',
        titulo: 'Relatório Trimestral Consolidado de Necessidades de Infraestrutura e Docentes',
        categoria: 'Relatório',
        autor: 'Secção de Estatística e Planeamento',
        dataEmissao: '2026-08-10',
        estado: 'Aprovado',
        versao: '1.0',
        visibilidade: 'interno'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-edu-1',
        titulo: 'Necessidade urgente de 150 carteiras na Escola Primária Nº 4012 (Kicolo)',
        descricao: 'Três salas com carência de assentos após aumento de novas matrículas no turno da tarde.',
        localOuInstituicao: 'Escola Primária Nº 4012 — Bairro Kicolo',
        prioridade: 'Alta',
        estado: 'Em Execução',
        dataRegisto: '2026-08-14',
        responsavel: 'Secção de Logística Escolar',
        visibilidade: 'interno'
      },
      {
        id: 'oco-edu-2',
        titulo: 'Avaria na bomba de água e reservatório da Escola Dom Bosco',
        descricao: 'Bomba submersível danificada devido a picos de corrente elétrica. Necessidade de substituição.',
        localOuInstituicao: 'Escola Comparticipada Dom Bosco',
        prioridade: 'Média',
        estado: 'Pendente',
        dataRegisto: '2026-08-18',
        responsavel: 'Equipa de Manutenção Municipal',
        visibilidade: 'operacional'
      }
    ]
  },

  // 2. SAÚDE
  {
    id: 'dms',
    sigla: 'DMS',
    nome: 'Direção Municipal da Saúde',
    director: 'Dra. Teresa Vunge',
    directorCargo: 'Directora Municipal da Saúde',
    directorEmail: 'saude@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 109',
    localizacao: 'Edifício da Direção de Saúde, Próximo ao Hospital Geral, Cacuaco',
    status: 'Ativa',
    descricaoPublica: 'Supervisão da rede de hospitais, centros e postos de saúde, vigilância epidemiológica, saúde materno-infantil e campanhas de vacinação em todo o município.',
    descricaoInterna: 'Gestão de recursos hospitalares, escalas de médicos e enfermeiros, controlo de stocks de medicamentos essenciais e monitorização de indicadores sanitários agregados.',
    corHex: '#0D9488',
    iconeName: 'HeartPulse',
    indicadores: [
      { id: 'ind-sau-1', label: 'Unidades Sanitárias Operacionais', valor: 28, unidade: 'unidades', tipo: 'publico', descricao: 'Hospitais, centros e postos de saúde ativos' },
      { id: 'ind-sau-2', label: 'Atendimentos Mensais (Agregado)', valor: '42.600', unidade: 'consultas/mês', tipo: 'publico', descricao: 'Consultas externas, pediatria, maternidade e urgências' },
      { id: 'ind-sau-3', label: 'Corpo Clínico em Funções', valor: 485, unidade: 'profissionais', tipo: 'publico', descricao: 'Médicos, enfermeiros e técnicos de saúde' },
      { id: 'ind-sau-4', label: 'Cobertura Vacinal Geral', valor: '91.2%', tipo: 'publico', descricao: 'Taxa agregada do Programa Alargado de Vacinação (PAV)' },
      { id: 'ind-sau-5', label: 'Partos Realizados no Mês', valor: '1.140', unidade: 'nascimentos', tipo: 'interno', descricao: 'Maternidades e centros de saúde municipais' },
      { id: 'ind-sau-6', label: 'Índice de Ruptura de Insumos Críticos', valor: '3.1%', tipo: 'interno', descricao: 'Monitorização preventiva de medicamentos essenciais' }
    ],
    projetos: [
      {
        id: 'proj-sau-1',
        nome: 'Brigadas Médicas Móveis de Saúde Comunitária',
        descricao: 'Deslocação semanal de médicos e enfermeiros para atendimento clínico gratuito e rastreio de malária e hipertensão nas zonas periféricas dos Mulenvos e Kikolo.',
        responsavel: 'Dr. Mateus Kiala',
        estado: 'Em Execução',
        dataInicio: '2026-01-15',
        dataFimEstimada: '2026-12-31',
        percentualExecucao: 68,
        orcamentoKz: '45.000.000 Kz',
        visibilidade: 'publico'
      },
      {
        id: 'proj-sau-2',
        nome: 'Modernização e Ampliação do Centro Materno-Infantil dos Mulenvos',
        descricao: 'Criação de nova enfermaria de neonatologia com 12 berços aquecidos e ecografia obstétrica dedicada.',
        responsavel: 'Dra. Maria Bento',
        estado: 'Em Execução',
        dataInicio: '2026-04-01',
        dataFimEstimada: '2026-11-15',
        percentualExecucao: 80,
        orcamentoKz: '60.000.000 Kz',
        visibilidade: 'publico'
      }
    ],
    documentos: [
      {
        id: 'doc-sau-1',
        titulo: 'Guia Oficial de Vacinação e Calendário do PAV Municipal 2026',
        categoria: 'Edital',
        autor: 'Coordenação Municipal do PAV',
        dataEmissao: '2026-07-15',
        estado: 'Publicado',
        versao: '1.2',
        visibilidade: 'publico'
      },
      {
        id: 'doc-sau-2',
        titulo: 'Plano de Contingência Municipal para Época Chuvosa e Vigilância Epidemiológica',
        categoria: 'Relatório',
        autor: 'Gabinete de Vigilância em Saúde',
        dataEmissao: '2026-08-05',
        estado: 'Aprovado',
        versao: '2.0',
        visibilidade: 'interno'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-sau-1',
        titulo: 'Manutenção preventiva do aparelho de Raio-X do Hospital Municipal',
        descricao: 'Tubo de emissão com horas de serviço atingidas. Agendada calibração técnica com fornecedor certificado.',
        localOuInstituicao: 'Hospital Municipal de Cacuaco',
        prioridade: 'Alta',
        estado: 'Em Execução',
        dataRegisto: '2026-08-15',
        responsavel: 'Engenharia Clínica',
        visibilidade: 'interno'
      },
      {
        id: 'oco-sau-2',
        titulo: 'Reforço de stock de testes rápidos de malária no Posto de Saúde dos Mulenvos',
        descricao: 'Aumento da procura sazonal. Solicitação de 500 kits adicionais ao depósito central.',
        localOuInstituicao: 'Centro de Saúde dos Mulenvos',
        prioridade: 'Média',
        estado: 'Resolvido',
        dataRegisto: '2026-08-12',
        responsavel: 'Depósito Municipal de Medicamentos',
        visibilidade: 'operacional'
      }
    ]
  },

  // 3. DESENVOLVIMENTO ECONÓMICO
  {
    id: 'dmpdei',
    sigla: 'DMPDEI',
    nome: 'Direção Municipal de Promoção do Desenvolvimento Económico Integrado',
    director: 'Dr. Domingos Francisco',
    directorCargo: 'Director Municipal de Desenvolvimento Económico',
    directorEmail: 'desenvolvimento.economico@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 110',
    localizacao: 'Edifício Principal da Administração, Cacuaco',
    status: 'Ativa',
    descricaoPublica: 'Fomento do comércio formal e informal organizado, gestão de mercados municipais, apoio ao microcrédito e atração de novos investimentos para o Cacuaco.',
    descricaoInterna: 'Organização cadastral de feirantes e empresas, supervisão das bancadas dos mercados, licenciamento de atividades económicas e arrecadação de taxas.',
    corHex: '#4F46E5',
    iconeName: 'Briefcase',
    indicadores: [
      { id: 'ind-eco-1', label: 'Mercados Municipais Ativos', valor: 6, unidade: 'mercados', tipo: 'publico', descricao: 'Mercados estruturados em funcionamento' },
      { id: 'ind-eco-2', label: 'Bancadas & Lojas Ocupadas', valor: '3.420', unidade: 'pontos de venda', tipo: 'publico', descricao: 'Comerciantes cadastrados nos mercados oficiais' },
      { id: 'ind-eco-3', label: 'Empreendedores Apoiados no Ano', valor: 420, unidade: 'microempresários', tipo: 'publico', descricao: 'Capacitações e facilitação de microcrédito' },
      { id: 'ind-eco-4', label: 'Empresas Registadas no Município', valor: '1.280', unidade: 'empresas', tipo: 'interno', descricao: 'Alvarás comerciais ativos no cadastro municipal' }
    ],
    projetos: [
      {
        id: 'proj-eco-1',
        nome: 'Requalificação do Pavilhão de Vendas do Mercado Municipal do Kicolo',
        descricao: 'Instalação de cobertura metálica, balcões higiénicos para peixe e carne e nova rede de drenagem de águas residuais.',
        responsavel: 'Dr. Domingos Francisco',
        estado: 'Em Execução',
        dataInicio: '2026-03-01',
        dataFimEstimada: '2026-10-31',
        percentualExecucao: 70,
        orcamentoKz: '95.000.000 Kz',
        visibilidade: 'publico'
      },
      {
        id: 'proj-eco-2',
        nome: 'Feira Municipal do Empreendedor e Inovação de Cacuaco',
        descricao: 'Exposição bienal de produtores locais, cooperativas artesanais e empresas industriais sediadas no município.',
        responsavel: 'Téc. Helena Santos',
        estado: 'Planeamento',
        dataInicio: '2026-09-15',
        dataFimEstimada: '2026-09-18',
        percentualExecucao: 40,
        orcamentoKz: '22.000.000 Kz',
        visibilidade: 'publico'
      }
    ],
    documentos: [
      {
        id: 'doc-eco-1',
        titulo: 'Regulamento Geral de Funcionamento dos Mercados Municipais de Cacuaco',
        categoria: 'Regulamento',
        autor: 'Gabinete Jurídico e DMPDEI',
        dataEmissao: '2026-06-01',
        estado: 'Publicado',
        versao: '1.5',
        visibilidade: 'publico'
      },
      {
        id: 'doc-eco-2',
        titulo: 'Guia do Investidor e Oportunidades de Negócio em Cacuaco 2026',
        categoria: 'Edital',
        autor: 'Secção de Atração de Investimentos',
        dataEmissao: '2026-07-10',
        estado: 'Publicado',
        versao: '2.0',
        visibilidade: 'publico'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-eco-1',
        titulo: 'Reorganização das bancadas no setor de peixe seco do Mercado da Praia',
        descricao: 'Adequação dos espaços para cumprimento de normas de higiene sanitária.',
        localOuInstituicao: 'Mercado Municipal de Peixe — Praia de Cacuaco',
        prioridade: 'Média',
        estado: 'Em Execução',
        dataRegisto: '2026-08-16',
        responsavel: 'Administração do Mercado',
        visibilidade: 'interno'
      }
    ],
    unidadesGenericas: [
      {
        id: 'unid-merc-kicolo',
        nome: 'Mercado Municipal do Kicolo',
        categoria: 'Mercado Municipal',
        distrito: 'Kicolo',
        localizacaoTexto: 'Avenida Principal do Kicolo',
        responsavel: 'Manuel Gaspar (Administrador do Mercado)',
        contacto: '+244 923 801 101',
        estado: 'Operacional com Obras Parciais',
        capacidadeOuTamanho: '1.450 Bancadas',
        detalhes: 'Principal polo de abastecimento de bens alimentares frescos e manufacturados da zona norte.',
        visibilidade: 'publico'
      },
      {
        id: 'unid-merc-mulenvos',
        nome: 'Mercado Municipal dos Mulenvos',
        categoria: 'Mercado Municipal',
        distrito: 'Mulenvos',
        localizacaoTexto: 'Bairro dos Mulenvos, Setor Comercial',
        responsavel: 'Ana Maria Lemos',
        contacto: '+244 923 801 102',
        estado: 'Operacional',
        capacidadeOuTamanho: '850 Bancadas e 40 Lojas',
        detalhes: 'Mercado organizado com bancadas padronizadas, eletricidade contínua e balcão de pesagem oficial.',
        visibilidade: 'publico'
      },
      {
        id: 'unid-merc-praia',
        nome: 'Mercado de Pescado da Praia de Cacuaco',
        categoria: 'Mercado de Pescado',
        distrito: 'Sede',
        localizacaoTexto: 'Orla Marítima da Vila Sede',
        responsavel: 'Sebastião Panzo',
        contacto: '+244 923 801 103',
        estado: 'Operacional',
        capacidadeOuTamanho: '320 Bancadas Frigoríficas',
        detalhes: 'Venda de peixe fresco capturado pelas frotas de pesca artesanal e semi-industrial de Cacuaco.',
        visibilidade: 'publico'
      }
    ]
  },

  // 4. TRANSPORTES, TRÁFEGO E MOBILIDADE
  {
    id: 'dmttm',
    sigla: 'DMTTM',
    nome: 'Direção Municipal dos Transportes, Tráfego e Mobilidade',
    director: 'Dr. João Capemba',
    directorCargo: 'Director Municipal de Transportes',
    directorEmail: 'transportes@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 101',
    localizacao: 'Central de Mobilidade Urbana, Vila Sede de Cacuaco',
    status: 'Ativa',
    descricaoPublica: 'Organização das paragens de táxis e autocarros, rotas municipais de transporte público, sinalização rodoviária e fiscalização da mobilidade urbana.',
    descricaoInterna: 'Licenciamento de frotas de táxis e mototáxis, estudos de tráfego nos nós de estrangulamento e plano de manutenção de semáforos.',
    corHex: '#2563EB',
    iconeName: 'Truck',
    indicadores: [
      { id: 'ind-tra-1', label: 'Rotas de Coletivos & Táxis', valor: 18, unidade: 'linhas', tipo: 'publico', descricao: 'Corredores municipais mapeados e autorizados' },
      { id: 'ind-tra-2', label: 'Paragens Oficiais Mapeadas', valor: 84, unidade: 'pontos', tipo: 'publico', descricao: 'Pontos de paragem com sinalização vertical' },
      { id: 'ind-tra-3', label: 'Ocorrências Viárias Resolvidas', valor: 142, unidade: 'ações/trimestre', tipo: 'interno', descricao: 'Desobstrução de faixas e pequenas reparações' },
      { id: 'ind-tra-4', label: 'Vias em Manutenção/Intervenção', valor: 5, unidade: 'troços', tipo: 'publico', descricao: 'Trechos com obras de nivelamento ou sinalização' }
    ],
    projetos: [
      {
        id: 'proj-tra-1',
        nome: 'Modernização e Abrigos nas Paragens da Estrada Nacional 100',
        descricao: 'Instalação de 20 abrigos metálicos com bancos e iluminação solar para passageiros de transportes públicos.',
        responsavel: 'Eng. Manuel Capemba',
        estado: 'Em Execução',
        dataInicio: '2026-04-10',
        dataFimEstimada: '2026-11-30',
        percentualExecucao: 65,
        orcamentoKz: '38.000.000 Kz',
        visibilidade: 'publico'
      },
      {
        id: 'proj-tra-2',
        nome: 'Reordenamento do Tráfego no Nó Rodoviário do Kicolo',
        descricao: 'Reorganização das baias de paragem e criação de faixa exclusiva para descida de passageiros no mercado.',
        responsavel: 'Téc. Bernardo Silva',
        estado: 'Em Execução',
        dataInicio: '2026-06-01',
        dataFimEstimada: '2026-09-30',
        percentualExecucao: 50,
        orcamentoKz: '25.000.000 Kz',
        visibilidade: 'interno'
      }
    ],
    documentos: [
      {
        id: 'doc-tra-1',
        titulo: 'Mapa Oficial das Rotas e Paragens Autorizadas de Táxi Coletivo 2026',
        categoria: 'Edital',
        autor: 'Gabinete de Tráfego e Mobilidade',
        dataEmissao: '2026-05-15',
        estado: 'Publicado',
        versao: '2.0',
        visibilidade: 'publico'
      },
      {
        id: 'doc-tra-2',
        titulo: 'Despacho Normativo sobre Circulação de Pesados em Horários de Pico',
        categoria: 'Despacho',
        autor: 'Director Municipal DMTTM',
        dataEmissao: '2026-07-01',
        estado: 'Publicado',
        versao: '1.0',
        visibilidade: 'publico'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-tra-1',
        titulo: 'Semáforo intermitente no cruzamento da Vila Sede com a Estrada Principal',
        descricao: 'Módulo de controlo com falha na alimentação solar. Equipa técnica em intervenção.',
        localOuInstituicao: 'Cruzamento Principal da Vila Sede',
        prioridade: 'Alta',
        estado: 'Em Execução',
        dataRegisto: '2026-08-20',
        responsavel: 'Secção de Sinalização',
        visibilidade: 'interno'
      }
    ],
    unidadesGenericas: [
      {
        id: 'unid-tra-kicolo',
        nome: 'Terminal Urbano de Passageiros do Kicolo',
        categoria: 'Terminal de Transportes',
        distrito: 'Kicolo',
        localizacaoTexto: 'Entrada Norte de Luanda, Estrada do Kicolo',
        responsavel: 'Bernardo Silva',
        contacto: '+244 923 100 101',
        estado: 'Operacional',
        capacidadeOuTamanho: 'Capacidade para 120 Viaturas em Rotação',
        detalhes: 'Terminal de conexão entre autocarros provinciais, táxis coletivos e linhas alimentadoras do Cacuaco.',
        visibilidade: 'publico'
      },
      {
        id: 'unid-tra-mulenvos',
        nome: 'Terminal Rodoviário dos Mulenvos',
        categoria: 'Terminal de Transportes',
        distrito: 'Mulenvos',
        localizacaoTexto: 'Avenida Principal dos Mulenvos, Terminal Sul',
        responsavel: 'Helena Bento',
        contacto: '+244 923 100 102',
        estado: 'Operacional',
        capacidadeOuTamanho: '60 Baias de Paragem',
        detalhes: 'Ponto de partida das linhas expressas para o centro de Luanda, Viana e Kikolo.',
        visibilidade: 'publico'
      }
    ]
  },

  // 5. AÇÃO SOCIAL, CULTURA, TURISMO, JUVENTUDE E DESPORTOS
  {
    id: 'dmasctjd',
    sigla: 'DMASCTJD',
    nome: 'Direção Municipal da Ação Social, Cultura, Turismo, Juventude e Desportos',
    director: 'Dra. Maria Bento',
    directorCargo: 'Directora Municipal de Ação Social e Cultura',
    directorEmail: 'accaosocial@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 102',
    localizacao: 'Complexo Social e Comunitário do Ndala Muleba, Cacuaco',
    status: 'Ativa',
    descricaoPublica: 'Promoção da assistência social a famílias vulneráveis, dinamização da cultura, preservação do património histórico, fomento do turismo e apoio à juventude e ao desporto.',
    descricaoInterna: 'Triagem e cadastro agregado de beneficiários de programas sociais, coordenação de campeonatos desportivos municipais e gestão dos espaços culturais.',
    corHex: '#D97706',
    iconeName: 'Users',
    indicadores: [
      { id: 'ind-soc-1', label: 'Famílias Apoiadas em Programas Sociais', valor: '6.450', unidade: 'famílias', tipo: 'publico', descricao: 'Beneficiários diretos e indiretos de programas de proteção social' },
      { id: 'ind-soc-2', label: 'Eventos Culturais e Festivais no Ano', valor: 14, unidade: 'eventos', tipo: 'publico', descricao: 'Festivais de dança, música tradicional e feiras de artesanato' },
      { id: 'ind-soc-3', label: 'Jovens Capacitados em Workshops', valor: '1.200', unidade: 'jovens', tipo: 'publico', descricao: 'Cursos breves de informática, liderança e artes' },
      { id: 'ind-soc-4', label: 'Equipamentos Desportivos Ativos', valor: 18, unidade: 'campos/polidesportivos', tipo: 'publico', descricao: 'Campos relvados sintéticos e quadras comunitárias' }
    ],
    projetos: [
      {
        id: 'proj-soc-1',
        nome: 'Torneio Municipal de Futebol Comunitário Taça Cacuaco',
        descricao: 'Competição desportiva envolvendo 32 equipas dos 6 distritos urbanos e comunas para integração juvenil.',
        responsavel: 'Prof. Garcia Pedro',
        estado: 'Em Execução',
        dataInicio: '2026-06-15',
        dataFimEstimada: '2026-09-17',
        percentualExecucao: 80,
        orcamentoKz: '15.000.000 Kz',
        visibilidade: 'publico'
      },
      {
        id: 'proj-soc-2',
        nome: 'Requalificação do Centro Cultural Municipal da Vila Sede',
        descricao: 'Reforma do auditório com 200 lugares, sala de ensaios para grupos folclóricos e biblioteca infantil.',
        responsavel: 'Dra. Maria Bento',
        estado: 'Em Execução',
        dataInicio: '2026-03-10',
        dataFimEstimada: '2026-10-15',
        percentualExecucao: 75,
        orcamentoKz: '32.000.000 Kz',
        visibilidade: 'publico'
      }
    ],
    documentos: [
      {
        id: 'doc-soc-1',
        titulo: 'Calendário Cultural, Turístico e Desportivo Municipal 2026',
        categoria: 'Edital',
        autor: 'Gabinete de Cultura e Turismo',
        dataEmissao: '2026-05-01',
        estado: 'Publicado',
        versao: '1.0',
        visibilidade: 'publico'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-soc-1',
        titulo: 'Reparação da vedação do Campo Polidesportivo Comunitário dos Mulenvos',
        descricao: 'Rede de proteção danificada atrás da baliza sul. Orçamento em aprovação.',
        localOuInstituicao: 'Polidesportivo dos Mulenvos',
        prioridade: 'Baixa',
        estado: 'Pendente',
        dataRegisto: '2026-08-10',
        responsavel: 'Secção de Desportos',
        visibilidade: 'interno'
      }
    ],
    unidadesGenericas: [
      {
        id: 'unid-soc-casacultura',
        nome: 'Casa da Cultura Municipal de Cacuaco',
        categoria: 'Espaço Cultural',
        distrito: 'Sede',
        localizacaoTexto: 'Avenida Principal da Vila Sede',
        responsavel: 'Garcia Pedro',
        contacto: '+244 923 100 102',
        estado: 'Operacional',
        detalhes: 'Espaço para exposições de arte, ensaios de teatro e formação musical de jovens.',
        visibilidade: 'publico'
      },
      {
        id: 'unid-soc-marcohist',
        nome: 'Marco Histórico de Kifangondo',
        categoria: 'Ponto Turístico / Património',
        distrito: 'Kicolo',
        localizacaoTexto: 'Colinas de Kifangondo, Estrada Nacional 100',
        responsavel: 'Secção de Património Histórico',
        contacto: '+244 923 100 102',
        estado: 'Aberto a Visitas Guiadas',
        detalhes: 'Monumento emblemático de interesse histórico nacional e ponto panorâmico sobre o Rio Bengo.',
        visibilidade: 'publico'
      }
    ]
  },

  // 6. ENERGIA E ÁGUAS
  {
    id: 'dmea',
    sigla: 'DMEA',
    nome: 'Direção Municipal de Energia e Águas',
    director: 'Eng. Manuel António',
    directorCargo: 'Director Municipal de Energia e Águas',
    directorEmail: 'energia.aguas@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 103',
    localizacao: 'Edifício Técnico Municipal, Bairro Kicolo, Cacuaco',
    status: 'Ativa',
    descricaoPublica: 'Supervisão do abastecimento de água potável, expansão e manutenção da rede de chafarizes comunitários e iluminação pública das vias municipais.',
    descricaoInterna: 'Articulação institucional com a EPAL e ENDE, registo de avarias nas condutas e postos de transformação (PTs) e fiscalização de ligações clandestinas.',
    corHex: '#0284C7',
    iconeName: 'Zap',
    indicadores: [
      { id: 'ind-ene-1', label: 'Chafarizes Comunitários Ativos', valor: 78, unidade: 'pontos', tipo: 'publico', descricao: 'Pontos públicos de água potável em funcionamento regular' },
      { id: 'ind-ene-2', label: 'Zonas com Cobertura de Iluminação Pública', valor: '74.5%', tipo: 'publico', descricao: 'Percentual de vias principais e secundárias iluminadas' },
      { id: 'ind-ene-3', label: 'Avarias Registadas & Encaminhadas', valor: 64, unidade: 'registos/mês', tipo: 'interno', descricao: 'Ocorrências de rotura de água e quebra de corrente geridas com EPAL/ENDE' },
      { id: 'ind-ene-4', label: 'Intervenções Técnicas Concluídas', valor: 52, unidade: 'intervenções', tipo: 'interno', descricao: 'Substituição de lâmpadas, reparação de torneiras e válvulas' }
    ],
    projetos: [
      {
        id: 'proj-ene-1',
        nome: 'Instalação de 15 Novos Chafarizes Comunitários em Kikolo e Mulenvos',
        descricao: 'Expansão de pontos de água seguros com torneiras de fecho rápido para atender cerca de 12.000 habitantes.',
        responsavel: 'Eng. Manuel António',
        estado: 'Em Execução',
        dataInicio: '2026-05-01',
        dataFimEstimada: '2026-11-30',
        percentualExecucao: 60,
        orcamentoKz: '40.000.000 Kz',
        visibilidade: 'publico'
      },
      {
        id: 'proj-ene-2',
        nome: 'Substituição de Luminárias Convencionais por LED Solar nas Vias de Acesso',
        descricao: 'Instalação de 450 postes com painéis solares integrados ao longo dos acessos aos bairros periféricos.',
        responsavel: 'Téc. Alberto Diniz',
        estado: 'Em Execução',
        dataInicio: '2026-06-10',
        dataFimEstimada: '2026-12-15',
        percentualExecucao: 45,
        orcamentoKz: '55.000.000 Kz',
        visibilidade: 'publico'
      }
    ],
    documentos: [
      {
        id: 'doc-ene-1',
        titulo: 'Plano Municipal de Expansão de Pontos de Água e Iluminação Solar 2026-2027',
        categoria: 'Relatório',
        autor: 'Gabinete Técnico DMEA',
        dataEmissao: '2026-06-25',
        estado: 'Publicado',
        versao: '1.2',
        visibilidade: 'publico'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-ene-1',
        titulo: 'Rotura na conduta secundária no Bairro Boa Esperança (Setor 3)',
        descricao: 'Vazamento de água junto à estrada principal. Equipa da EPAL notificada e no terreno.',
        localOuInstituicao: 'Bairro Boa Esperança, Rua 14',
        prioridade: 'Urgente',
        estado: 'Em Execução',
        dataRegisto: '2026-08-22',
        responsavel: 'Piquete de Águas',
        visibilidade: 'interno'
      },
      {
        id: 'oco-ene-2',
        titulo: 'Falha de iluminação pública no troço de acesso ao Mercado do Kicolo',
        descricao: 'Cinco postes desligados devido a disjuntor desarmado no quadro técnico.',
        localOuInstituicao: 'Acesso ao Mercado do Kicolo',
        prioridade: 'Média',
        estado: 'Resolvido',
        dataRegisto: '2026-08-19',
        responsavel: 'Piquete de Eletricidade',
        visibilidade: 'operacional'
      }
    ]
  },

  // 7. INFRAESTRUTURAS, ORDENAMENTO, HABITAÇÃO, AMBIENTE, SANEAMENTO E EQUIPAMENTO URBANO
  {
    id: 'dmitahseu',
    sigla: 'DMITAHSEU',
    nome: 'Direção Municipal de Infraestruturas, Ordenamento, Habitação, Ambiente e Saneamento',
    director: 'Eng. Miguel António',
    directorCargo: 'Director Municipal de Infraestruturas e Urbanismo',
    directorEmail: 'infraestruturas@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 104',
    localizacao: 'Edifício Central da Administração Municipal, Cacuaco',
    status: 'Ativa',
    descricaoPublica: 'Planeamento urbano e licenciamento de obras, requalificação de vias, gestão do saneamento básico, limpeza urbana, preservação de áreas verdes e equipamentos comunitários.',
    descricaoInterna: 'Vistoria e fiscalização de loteamentos, controlo físico de obras públicas municipais, plano de dragagem de valas e cadastro do equipamento urbano.',
    corHex: '#059669',
    iconeName: 'HardHat',
    indicadores: [
      { id: 'ind-inf-1', label: 'Obras Municipais em Curso', valor: 14, unidade: 'projetos ativos', tipo: 'publico', descricao: 'Vias, valas de drenagem, escolas e edifícios públicos em construção/reforma' },
      { id: 'ind-inf-2', label: 'Quilómetros de Vias Requalificadas', valor: '38.4', unidade: 'km', tipo: 'publico', descricao: 'Terraplenagem, asfaltamento e colocação de lancis no ano' },
      { id: 'ind-inf-3', label: 'Contentores de Resíduos Distribuídos', valor: '1.120', unidade: 'contentores', tipo: 'publico', descricao: 'Pontos de deposição de resíduos sólidos urbanos' },
      { id: 'ind-inf-4', label: 'Valas de Drenagem Desobstruídas', valor: 22, unidade: 'valas principais', tipo: 'interno', descricao: 'Plano preventivo de limpeza antes da época das chuvas' }
    ],
    projetos: [
      {
        id: 'proj-inf-1',
        nome: 'Plano de Desobstrução e Revestimento da Vala de Drenagem Principal do Kicolo',
        descricao: 'Limpeza de lixo e sedimentos e concretagem de 1,2 km de vala para prevenção de inundações em áreas residenciais.',
        responsavel: 'Eng. Miguel António',
        estado: 'Em Execução',
        dataInicio: '2026-04-01',
        dataFimEstimada: '2026-10-15',
        percentualExecucao: 85,
        orcamentoKz: '140.000.000 Kz',
        visibilidade: 'publico'
      },
      {
        id: 'proj-inf-2',
        nome: 'Terraplenagem e Compactação dos Eixos de Circulação dos Mulenvos Centro',
        descricao: 'Melhoria das vias de escoamento da produção agrícola ligando as cooperativas à estrada principal.',
        responsavel: 'Eng. Carlos Pedro',
        estado: 'Em Execução',
        dataInicio: '2026-05-15',
        dataFimEstimada: '2026-09-30',
        percentualExecucao: 60,
        orcamentoKz: '70.000.000 Kz',
        visibilidade: 'publico'
      }
    ],
    documentos: [
      {
        id: 'doc-inf-1',
        titulo: 'Regulamento de Licenciamento de Obras Particulares e Alinhamento Urbano',
        categoria: 'Regulamento',
        autor: 'Gabinete de Urbanismo',
        dataEmissao: '2026-04-10',
        estado: 'Publicado',
        versao: '2.0',
        visibilidade: 'publico'
      },
      {
        id: 'doc-inf-2',
        titulo: 'Mapeamento de Áreas de Risco e Pontos Críticos de Drenagem 2026',
        categoria: 'Relatório',
        autor: 'Secção de Saneamento e Proteção',
        dataEmissao: '2026-07-28',
        estado: 'Aprovado',
        versao: '1.0',
        visibilidade: 'interno'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-inf-1',
        titulo: 'Acúmulo de sedimentos na vala de passagem de águas no Bairro Vidrul',
        descricao: 'Equipa de saneamento programada para dragagem mecanizada.',
        localOuInstituicao: 'Bairro Vidrul, Vala Norte',
        prioridade: 'Alta',
        estado: 'Em Execução',
        dataRegisto: '2026-08-17',
        responsavel: 'Brigada de Saneamento',
        visibilidade: 'interno'
      }
    ]
  },

  // 8. AGRICULTURA, PECUÁRIA E PESCAS (Muito Simples)
  {
    id: 'dmapp',
    sigla: 'DMAPP',
    nome: 'Direção Municipal da Agricultura, Pecuária e Pescas',
    director: 'Eng. Francisco Kiala',
    directorCargo: 'Director Municipal de Agricultura e Pescas',
    directorEmail: 'agricultura.pescas@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 106',
    localizacao: 'Gabinete Técnico Agrícola, Cacuaco Sede',
    status: 'Ativa',
    descricaoPublica: 'Apoio técnico aos camponeses e cooperativas agrícolas dos Mulenvos, vacinação pecuária e fomento da comunidade piscatória artesanal da costa de Cacuaco.',
    descricaoInterna: 'Registo de cooperativas rurais, distribuição de sementes e fertilizantes, monitorização da pesca artesanal e controlo zootécnico.',
    corHex: '#65A30D',
    iconeName: 'Wheat',
    indicadores: [
      { id: 'ind-agr-1', label: 'Projetos & Cooperativas Apoiadas', valor: 42, unidade: 'cooperativas', tipo: 'publico', descricao: 'Associações agrícolas e núcleos de pescadores assistidos' },
      { id: 'ind-agr-2', label: 'Produtores & Pescadores Cadastrados', valor: '4.850', unidade: 'produtores', tipo: 'publico', descricao: 'Produtores nos Mulenvos e pescadores na costa da Vila Sede' },
      { id: 'ind-agr-3', label: 'Ações Técnicas e Distribuições no Ano', valor: 68, unidade: 'ações', tipo: 'publico', descricao: 'Entregas de insumos, sementes e vacinações de gado' },
      { id: 'ind-agr-4', label: 'Área Cultivada Estimada', valor: '3.200 ha', tipo: 'interno', descricao: 'Mandioca, batata-doce, hortícolas e milho' }
    ],
    projetos: [
      {
        id: 'proj-agr-1',
        nome: 'Distribuição de Kits de Sementes e Ferramentas Agrícolas às Cooperativas dos Mulenvos',
        descricao: 'Entrega de sementes certificadas de milho, feijão e hortícolas para 1.500 camponeses familiares.',
        responsavel: 'Eng. Francisco Kiala',
        estado: 'Em Execução',
        dataInicio: '2026-05-01',
        dataFimEstimada: '2026-10-30',
        percentualExecucao: 70,
        orcamentoKz: '30.000.000 Kz',
        visibilidade: 'publico'
      },
      {
        id: 'proj-agr-2',
        nome: 'Programa de Apoio à Segurança e Motores da Pesca Artesanal',
        descricao: 'Doação de coletes salva-vidas, redes e assistência técnica aos motores fora de borda dos pescadores de Cacuaco.',
        responsavel: 'Téc. Pedro Sebastião',
        estado: 'Em Execução',
        dataInicio: '2026-06-01',
        dataFimEstimada: '2026-11-15',
        percentualExecucao: 55,
        orcamentoKz: '25.000.000 Kz',
        visibilidade: 'publico'
      }
    ],
    documentos: [
      {
        id: 'doc-agr-1',
        titulo: 'Relatório Oficial da Safra Agrícola e Produção Pesqueira do Município 2026',
        categoria: 'Relatório',
        autor: 'DMAPP',
        dataEmissao: '2026-07-30',
        estado: 'Publicado',
        versao: '1.0',
        visibilidade: 'publico'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-agr-1',
        titulo: 'Pedido de apoio com trator agrícola para lavoura comunitária nos Mulenvos',
        descricao: 'Associação de produtores solicita 3 dias de trator para preparação de 40 hectares.',
        localOuInstituicao: 'Polo Agrícola dos Mulenvos',
        prioridade: 'Média',
        estado: 'Em Execução',
        dataRegisto: '2026-08-14',
        responsavel: 'Brigada Mecanizada',
        visibilidade: 'interno'
      }
    ]
  },

  // 10. FISCALIZAÇÃO (Muito Simples - Sem dados pessoais públicos)
  {
    id: 'dmf',
    sigla: 'DMF',
    nome: 'Direção Municipal de Fiscalização',
    director: 'Eng. Mateus Calunga',
    directorCargo: 'Director Municipal de Fiscalização',
    directorEmail: 'fiscalizacao@cacuaco.gov.ao',
    directorTelefone: '+244 923 100 107',
    localizacao: 'Posto de Comando da Fiscalização, Bairro Kicolo, Cacuaco',
    status: 'Ativa',
    descricaoPublica: 'Supervisão do cumprimento das posturas municipais, fiscalização de atividades comerciais, prevenção de ocupações territoriais desordenadas e segurança comunitária.',
    descricaoInterna: 'Planeamento das rondas de brigadas zonais, registo estatístico de autos de infração e acompanhamento dos processos de regularização e conformidade.',
    corHex: '#DC2626',
    iconeName: 'Shield',
    indicadores: [
      { id: 'ind-fis-1', label: 'Fiscalizações e Vistorias Realizadas', valor: 312, unidade: 'vistorias/trimestre', tipo: 'publico', descricao: 'Vistorias preventivas a estabelecimentos e construções' },
      { id: 'ind-fis-2', label: 'Processos Regularizados e Concluídos', valor: '84.6%', tipo: 'publico', descricao: 'Taxa de conformidade e regularização voluntária de infrações' },
      { id: 'ind-fis-3', label: 'Ocorrências e Autos Registados', valor: 86, unidade: 'autos', tipo: 'interno', descricao: 'Notificações de ocupação indevida e comércio irregular' },
      { id: 'ind-fis-4', label: 'Processos em Acompanhamento Técnico', valor: 18, unidade: 'processos', tipo: 'interno', descricao: 'Processos com prazo de resposta ou regularização em curso' }
    ],
    projetos: [
      {
        id: 'proj-fis-1',
        nome: 'Campanha Municipal de Conscientização de Posturas Urbanas e Salubridade',
        descricao: 'Ações pedagógicas porta a porta com comerciantes sobre o descarte correto de lixo e horários de carga e descarga.',
        responsavel: 'Eng. Mateus Calunga',
        estado: 'Em Execução',
        dataInicio: '2026-05-10',
        dataFimEstimada: '2026-10-31',
        percentualExecucao: 70,
        orcamentoKz: '12.000.000 Kz',
        visibilidade: 'publico'
      }
    ],
    documentos: [
      {
        id: 'doc-fis-1',
        titulo: 'Código Geral de Posturas Municipais de Cacuaco (Extrato Informativo ao Cidadão)',
        categoria: 'Regulamento',
        autor: 'Gabinete Jurídico e Fiscalização',
        dataEmissao: '2026-03-15',
        estado: 'Publicado',
        versao: '2.0',
        visibilidade: 'publico'
      }
    ],
    ocorrencias: [
      {
        id: 'oco-fis-1',
        titulo: 'Notificação de ocupação de passeio pedonal junto à paragem da Cimangola',
        descricao: 'Venda de materiais de construção sobre o passeio. Notificação entregue para recolha voluntária.',
        localOuInstituicao: 'Zona da Cimangola',
        prioridade: 'Média',
        estado: 'Em Execução',
        dataRegisto: '2026-08-21',
        responsavel: 'Brigada Zonal 1',
        visibilidade: 'interno'
      }
    ]
  }
];

/**
 * ESCOLAS DETALHADAS OFICIAIS (DIREÇÃO DA EDUCAÇÃO)
 */
export const ESCOLAS_DETALHADAS_DATA: EscolaDetalhada[] = [
  {
    id: 'escola-itttic',
    codigo: 'ESC-DME-001',
    nome: 'Instituto Técnico de Telecomunicação e Tecnologia de Informação de Cacuaco (ITTTIC)',
    tipo: 'Pública',
    niveisEnsino: ['Ensino Médio Técnico Profissional (10ª à 13ª Classe)'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Avenida das Telecomunicações e Tecnologia, Cacuaco'
    },
    contactos: {
      telefone: '+244 923 889 001',
      email: 'geral@itttic.edu.ao',
      horario: '07:30 - 20:30 (Manhã, Tarde e Pós-Laboral)'
    },
    diretor: {
      nome: 'Custódio Martins',
      cargo: 'Director Geral',
      foto: '/IMG-20260703-WA0032.jpg'
    },
    estado: 'Ativa',
    visibilidade: 'publico',
    fotos: ['/IMG-20260703-WA0032.jpg'],
    infraestrutura: {
      salas: 16,
      laboratorios: 3,
      biblioteca: true,
      campoDesportivo: true,
      sanitarios: true,
      agua: 'Rede Pública',
      energia: 'Rede + Gerador',
      internet: true,
      cantina: true
    },
    indicadores: {
      alunos: 850,
      professores: 38,
      funcionarios: 14,
      matriculasAtivas: 850,
      vagasDisponiveis: 45,
      taxaFrequencia: '94.2%',
      taxaAproveitamento: '89.5%',
      taxaAbandono: '1.2%'
    },
    gestaoInterna: {
      necessidades: ['Aquisição de 20 novos computadores para o Laboratório 3 de Redes'],
      problemas: ['Sobrecarga pontual no gerador durante aulas práticas noturnas'],
      manutencoes: ['Calibração de equipamentos de eletrónica agendada para setembro'],
      obras: ['Pintura geral e impermeabilização da cobertura da ala sul concluída'],
      equipamentos: ['3 Roteadores Cisco industriais', '2 Kits de fibra ótica', '1 Gerador 150 kVA'],
      relatorios: ['Relatório de Desempenho Pedagógico do 1º Trimestre']
    },
    approvalStatus: 'Publicado'
  },
  {
    id: 'escola-dombosco',
    codigo: 'ESC-DME-002',
    nome: 'Escola Comparticipada Dom Bosco — Cacuaco',
    tipo: 'Comparticipada',
    niveisEnsino: ['Ensino Primário (1ª à 6ª Classe)', 'Ensino Secundário I Ciclo (7ª à 9ª Classe)'],
    localizacao: {
      distrito: 'Kicolo',
      bairro: 'Bairro Kicolo',
      rua: 'Rua das Missões Dom Bosco, Cacuaco'
    },
    contactos: {
      telefone: '+244 923 881 204',
      email: 'dombosco.cacuaco@comparticipadas.edu.ao',
      horario: '07:30 - 17:30 (Segunda a Sexta-feira)'
    },
    diretor: {
      nome: 'Irmão Mário Silva',
      cargo: 'Director Pedagógico'
    },
    estado: 'Ativa',
    visibilidade: 'publico',
    fotos: [],
    infraestrutura: {
      salas: 18,
      laboratorios: 1,
      biblioteca: true,
      campoDesportivo: true,
      sanitarios: true,
      agua: 'Rede Pública',
      energia: 'Rede + Gerador',
      internet: true,
      cantina: true
    },
    indicadores: {
      alunos: 1420,
      professores: 42,
      funcionarios: 16,
      matriculasAtivas: 1420,
      vagasDisponiveis: 20,
      taxaFrequencia: '96.1%',
      taxaAproveitamento: '91.8%',
      taxaAbandono: '0.8%'
    },
    gestaoInterna: {
      necessidades: ['Reforço de livros didáticos para a biblioteca infanto-juvenil'],
      problemas: ['Pressão baixa na rede de água no turno da tarde'],
      manutencoes: ['Revisão dos sanitários dos blocos A e B'],
      obras: [],
      equipamentos: ['Quadros interativos em 4 salas', 'Sistema de som para o pavilhão'],
      relatorios: ['Relatório de Atividades Comunitárias e Apoio Pedagógico']
    },
    approvalStatus: 'Publicado'
  },
  {
    id: 'escola-impc',
    codigo: 'ESC-DME-003',
    nome: 'Instituto Médio Politécnico de Cacuaco (IMPC)',
    tipo: 'Pública',
    niveisEnsino: ['Ensino Técnico Médio Profissional (Construção Civil, Eletricidade, Contabilidade)'],
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Rua Principal do IMPC'
    },
    contactos: {
      telefone: '+244 923 456 901',
      email: 'impcacuaco@edu.cacuaco.gov.ao',
      horario: '07:30 - 21:00 (Período Diurno e Pós-Laboral)'
    },
    diretor: {
      nome: 'Manuel Domingos',
      cargo: 'Director Geral'
    },
    estado: 'Ativa',
    visibilidade: 'publico',
    fotos: [],
    infraestrutura: {
      salas: 24,
      laboratorios: 3,
      biblioteca: true,
      campoDesportivo: true,
      sanitarios: true,
      agua: 'Rede Pública',
      energia: 'Rede + Gerador',
      internet: true,
      cantina: true
    },
    indicadores: {
      alunos: 1980,
      professores: 64,
      funcionarios: 22,
      matriculasAtivas: 1980,
      vagasDisponiveis: 60,
      taxaFrequencia: '93.5%',
      taxaAproveitamento: '87.2%',
      taxaAbandono: '2.1%'
    },
    gestaoInterna: {
      necessidades: ['Aquisição de matéria-prima para a oficina de construção civil'],
      problemas: ['Necessidade de climatização adicional em 2 salas de informática'],
      manutencoes: ['Manutenção dos quadros de disjuntores da oficina elétrica'],
      obras: ['Reforma do telhado do pavilhão técnico'],
      equipamentos: ['Tornos mecânicos', 'Bancadas elétricas didáticas'],
      relatorios: ['Relatório de Estágios Profissionais dos Finalistas']
    },
    approvalStatus: 'Publicado'
  }
];

/**
 * UNIDADES DE SAÚDE DETALHADAS OFICIAIS (DIREÇÃO DA SAÚDE)
 */
export const UNIDADES_SAUDE_DETALHADAS_DATA: UnidadeSaudeDetalhada[] = [
  {
    id: 'health-municipal',
    codigo: 'US-DMS-001',
    nome: 'Hospital Municipal de Cacuaco',
    tipo: 'Hospital Municipal',
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Estrada de Cacuaco, Próximo ao Centro Administrativo'
    },
    contactos: {
      telefone: '+244 923 707 101',
      email: 'hm.cacuaco@minsa.gov.ao',
      horario: 'Atendimento Permanente 24 Horas / 7 Dias'
    },
    responsavel: {
      nome: 'Dr. Afonso Kiala',
      cargo: 'Director Clínico Geral',
      crm: 'Ordem dos Médicos Nº 1420'
    },
    servicos: [
      'Banco de Urgência Geral (Adulto e Pediátrico 24h)',
      'Maternidade e Bloco de Partos',
      'Consultas de Medicina Geral e Especialidades',
      'Pediatria e Nutrição Clínica',
      'Imagiologia (Raio-X Digital e Ecografia)',
      'Laboratório Geral de Análises Clínicas',
      'Farmácia Hospitalar Pública'
    ],
    estado: 'Plantão Permanente',
    visibilidade: 'publico',
    infraestrutura: {
      consultorios: 18,
      salaTratamento: true,
      farmacia: true,
      laboratorio: true,
      agua: 'Rede Pública',
      energia: 'Rede ENDE + Gerador',
      internet: true,
      equipamentos: [
        'Raio-X Fixo Digital',
        '2 Aparelhos de Ecografia Obstétrica/Geral',
        'Autoclave Hospitalar Industrial',
        '6 Incubadoras Neonatais',
        'Gerador de Emergência 250 kVA'
      ]
    },
    indicadoresAgregados: {
      atendimentosMes: 18500,
      consultasGerais: 9200,
      urgencias: 5400,
      vacinacaoMes: 2100,
      saudeMaternaPartos: 680,
      saudeInfantil: 3100
    },
    recursos: {
      medicos: 28,
      enfermeiros: 92,
      tecnicosDiagnostico: 22,
      funcionariosApoio: 35
    },
    gestaoInterna: {
      necessidades: ['Aquisição de 4 novos monitores multiparâmetros para a sala de emergência'],
      equipamentosAvariados: ['Ecógrafo portátil do banco de urgência aguardando placa de vídeo'],
      manutencoesPendentes: ['Revisão semestral do sistema de gases medicinais e oxigénio'],
      insumosMedicamentosCriticos: ['Kits de soro fisiológico e antimaláricos com stock seguro para 60 dias'],
      relatorios: ['Relatório Mensal de Produtividade Hospitalar e Cirurgias']
    },
    approvalStatus: 'Publicado'
  },
  {
    id: 'health-kikolo-ref',
    codigo: 'US-DMS-002',
    nome: 'Centro de Saúde de Referência de Kikolo',
    tipo: 'Centro de Saúde de Referência',
    localizacao: {
      distrito: 'Kikolo',
      bairro: 'Kikolo Centro',
      rua: 'Estrada Principal de Kikolo'
    },
    contactos: {
      telefone: '+244 923 707 102',
      email: 'cs.kikolo@minsa.gov.ao',
      horario: 'Segunda a Sábado das 07:30 às 20:00 (Piquete de Urgência Noturno)'
    },
    responsavel: {
      nome: 'Dra. Isabel Lemos',
      cargo: 'Chefe de Centro Sanitário'
    },
    servicos: [
      'Consultas Médicas de Clínica Geral e Pré-Natal',
      'Programa Alargado de Vacinação (PAV Infantil)',
      'Sala de Partos de Baixo Risco',
      'Tratamento Ambulatório e Curativos',
      'Testagem Rápida e Dispensação de Medicamentos'
    ],
    estado: 'Ativa',
    visibilidade: 'publico',
    infraestrutura: {
      consultorios: 8,
      salaTratamento: true,
      farmacia: true,
      laboratorio: true,
      agua: 'Tanque/Cisterna',
      energia: 'Rede ENDE + Gerador',
      internet: true,
      equipamentos: ['Aparelho de Ecografia Básica', 'Microscópio Laboratorial', 'Gerador 80 kVA']
    },
    indicadoresAgregados: {
      atendimentosMes: 8400,
      consultasGerais: 4100,
      urgencias: 1800,
      vacinacaoMes: 1450,
      saudeMaternaPartos: 210,
      saudeInfantil: 1600
    },
    recursos: {
      medicos: 8,
      enfermeiros: 26,
      tecnicosDiagnostico: 6,
      funcionariosApoio: 12
    },
    gestaoInterna: {
      necessidades: ['Ligação definitiva à nova conduta de água potável da EPAL'],
      equipamentosAvariados: [],
      manutencoesPendentes: ['Substituição de filtros do sistema de purificação'],
      insumosMedicamentosCriticos: ['Vacinas do PAV com cadeia de frio 100% monitorizada'],
      relatorios: ['Relatório de Cobertura Vacinal Rural e Saúde Materna']
    },
    approvalStatus: 'Publicado'
  },
  {
    id: 'health-mulenvos',
    codigo: 'US-DMS-003',
    nome: 'Centro Materno-Infantil dos Mulenvos',
    tipo: 'Centro Materno-Infantil',
    localizacao: {
      distrito: 'Mulenvos',
      bairro: 'Mulenvos Centro',
      rua: 'Avenida Principal dos Mulenvos, Setor Sanitário'
    },
    contactos: {
      telefone: '+244 923 707 103',
      email: 'cmi.mulenvos@minsa.gov.ao',
      horario: 'Atendimento Permanente 24 Horas'
    },
    responsavel: {
      nome: 'Dra. Maria Bento',
      cargo: 'Directora Técnica de Saúde Materna'
    },
    servicos: [
      'Ginecologia e Obstetrícia Especializada',
      'Maternidade e Salas de Parto Humanizado',
      'Pediatria Geral e Acompanhamento de Desenvolvimento',
      'Nutrição Materno-Infantil',
      'Posto Fixo de Vacinação PAV'
    ],
    estado: 'Plantão Permanente',
    visibilidade: 'publico',
    infraestrutura: {
      consultorios: 12,
      salaTratamento: true,
      farmacia: true,
      laboratorio: true,
      agua: 'Rede Pública',
      energia: 'Rede ENDE + Gerador',
      internet: true,
      equipamentos: ['Cardiotocógrafo', 'Incubadoras de Transporte', 'Ecógrafo 4D Obstétrico']
    },
    indicadoresAgregados: {
      atendimentosMes: 11200,
      consultasGerais: 5600,
      urgencias: 2200,
      vacinacaoMes: 2800,
      saudeMaternaPartos: 490,
      saudeInfantil: 2400
    },
    recursos: {
      medicos: 14,
      enfermeiros: 45,
      tecnicosDiagnostico: 10,
      funcionariosApoio: 18
    },
    gestaoInterna: {
      necessidades: ['Aquisição de mais 2 fototerapias para tratamento de icterícia neonatal'],
      equipamentosAvariados: [],
      manutencoesPendentes: ['Revisão dos aparelhos de ar condicionado da maternidade'],
      insumosMedicamentosCriticos: ['Suplementos vitamínicos e vacinas de nascimento em dia'],
      relatorios: ['Boletim Trimestral de Saúde Materna e Neonatal']
    },
    approvalStatus: 'Publicado'
  }
];

// Funções de Leitura e Armazenamento Local
const STORAGE_KEY_DIRECOES_COMPLETA = 'cacuaco_direcoes_reorganizadas_v1';
const STORAGE_KEY_ESCOLAS_DETALHADAS = 'cacuaco_escolas_detalhadas_v1';
const STORAGE_KEY_SAUDE_DETALHADAS = 'cacuaco_saude_detalhadas_v1';

export function getStoredDirecoesData(): DirecaoCompletaData[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_DIRECOES_COMPLETA);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Erro ao ler Direções do LocalStorage', e);
  }
  return DIRECOES_MUNICIPAIS_DATA;
}

export function saveStoredDirecoesData(data: DirecaoCompletaData[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_DIRECOES_COMPLETA, JSON.stringify(data));
  } catch (e) {
    console.error('Erro ao salvar Direções no LocalStorage', e);
  }
}

const defaultEscolaFotos = [
  '/escola_moderna_1783077275597.jpg',
  '/escola_ndala_muleba_1783077246437.jpg'
];

const defaultSaudeFotos = [
  '/hospital_geral_cacuaco_1783077288761.jpg',
  '/hospital_geral_cacuaco_1783077288761.jpg'
];

export function getStoredEscolasDetalhadas(): EscolaDetalhada[] {
  const sanitize = (list: EscolaDetalhada[]): EscolaDetalhada[] => {
    return list.map(item => {
      let fotos = item.fotos && item.fotos.length > 0 ? [...item.fotos] : [];
      fotos = fotos.map(f => {
        if (!f || f.includes('unsplash.com') || f.startsWith('blob:') || f.includes('/src/assets/images/')) {
          return '/escola_moderna_1783077275597.jpg';
        }
        return f;
      });
      if (fotos.length === 0) {
        fotos = [...defaultEscolaFotos];
      } else if (fotos.length === 1) {
        fotos.push(defaultEscolaFotos[1]);
      }
      return { ...item, fotos };
    });
  };

  try {
    const saved = localStorage.getItem(STORAGE_KEY_ESCOLAS_DETALHADAS);
    if (saved) {
      return sanitize(JSON.parse(saved));
    }
  } catch (e) {
    console.error('Erro ao ler Escolas do LocalStorage', e);
  }
  return sanitize(ESCOLAS_DETALHADAS_DATA);
}

export function saveStoredEscolasDetalhadas(data: EscolaDetalhada[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ESCOLAS_DETALHADAS, JSON.stringify(data));
  } catch (e) {
    console.error('Erro ao salvar Escolas no LocalStorage', e);
  }
}

export function getStoredSaudeDetalhadas(): UnidadeSaudeDetalhada[] {
  const sanitize = (list: UnidadeSaudeDetalhada[]): UnidadeSaudeDetalhada[] => {
    return list.map(item => {
      let fotos = item.fotos && item.fotos.length > 0 ? [...item.fotos] : [];
      fotos = fotos.map(f => {
        if (!f || f.includes('unsplash.com') || f.startsWith('blob:') || f.includes('/src/assets/images/')) {
          return '/hospital_geral_cacuaco_1783077288761.jpg';
        }
        return f;
      });
      if (fotos.length === 0) {
        fotos = [...defaultSaudeFotos];
      } else if (fotos.length === 1) {
        fotos.push(defaultSaudeFotos[1]);
      }
      return { ...item, fotos };
    });
  };

  try {
    const saved = localStorage.getItem(STORAGE_KEY_SAUDE_DETALHADAS);
    if (saved) {
      return sanitize(JSON.parse(saved));
    }
  } catch (e) {
    console.error('Erro ao ler Saúde do LocalStorage', e);
  }
  return sanitize(UNIDADES_SAUDE_DETALHADAS_DATA);
}

export function saveStoredSaudeDetalhadas(data: UnidadeSaudeDetalhada[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SAUDE_DETALHADAS, JSON.stringify(data));
  } catch (e) {
    console.error('Erro ao salvar Saúde no LocalStorage', e);
  }
}
