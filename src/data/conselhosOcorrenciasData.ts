/**
 * DADOS E MODELOS PARA:
 * 1. OCORRÊNCIAS MUNICIPAIS DOS CONSELHOS (CMAC, Conselhos de Moradores dos Distritos, Comissões)
 * 2. DOSSIER DE TRANSIÇÃO E SUCESSÃO ADMINISTRATIVA (Tomada de Posse do Novo Administrador)
 * 3. REGISTO CENTRAL DE ATIVIDADES E AUDITORIA DO SITE
 */

export type PrioridadeOcorrencia = 'Urgente' | 'Alta' | 'Média' | 'Baixa';

export type EstadoOcorrencia = 
  | 'Auscultado_Conselho'
  | 'Deliberado'
  | 'Encaminhado_Tutela'
  | 'Em_Intervencao'
  | 'Resolvido';

export interface OcorrenciaConselho {
  id: string;
  codigo: string;
  data: string;
  hora: string;
  conselhoOrigem: string;
  tipoConselho: 'CMAC' | 'Conselho_Distrital' | 'Comissao_Moradores' | 'Autoridade_Tradicional';
  distrito: string;
  bairro: string;
  assunto: string;
  descricao: string;
  impactoEstimado: string;
  direcaoTutelar: string;
  direcaoSigla: string;
  prioridade: PrioridadeOcorrencia;
  estado: EstadoOcorrencia;
  deliberacaoConselho: string;
  despachoAdministrador?: string;
  dataUltimaAtualizacao: string;
  responsavelAcompanhamento: string;
  actaReuniaoNumero?: string;
}

export interface DossierTransicaoData {
  municipio: string;
  provincia: string;
  dataAtualizacao: string;
  populacaoEstimada: string;
  extensaoTerritorial: string;
  densidadePopulacional: string;
  distritosComunas: { nome: string; tipo: 'Distrito' | 'Comuna'; sede: string; populacaoAprox: string }[];
  direcoesMunicipais: { sigla: string; nome: string; titular: string; contacto: string; projetosAtivos: number }[];
  indicadoresChave: {
    totalEscolas: number;
    totalAlunos: string;
    totalProfessores: string;
    totalUnidadesSaude: number;
    atendimentosSaudeMes: string;
    ocorrenciasConselhosTotal: number;
    ocorrenciasResolvidas: number;
    processosPendentesDespacho: number;
  };
  prioridadesImediatas30Dias: string[];
  obrasEProjetosEmCurso: {
    nome: string;
    direcao: string;
    orcamento: string;
    execucaoFisica: string;
    previsaoConclusao: string;
    status: string;
  }[];
}

const STORAGE_KEY_OCORRENCIAS_CONSELHOS = 'cacuaco_conselhos_ocorrencias_v1';
const STORAGE_KEY_AUDITORIA_SISTEMA = 'cacuaco_auditoria_sistema_v2';

export const OCORRENCIAS_CONSELHOS_INICIAIS: OcorrenciaConselho[] = [
  {
    id: 'oc-001',
    codigo: 'OC-CMAC-2026-001',
    data: '02/09/2026',
    hora: '10:30',
    conselhoOrigem: 'Conselho Municipal de Auscultação da Comunidade (CMAC)',
    tipoConselho: 'CMAC',
    distrito: 'Kikolo',
    bairro: 'Paraíso - Sector 4',
    assunto: 'Infiltração de águas pluviais e sobrecarga no Posto de Transformação (PT) elétrico',
    descricao: 'Durante a sessão plenária do CMAC, os líderes comunitários relataram que o PT de 630 kVA sofre constantes oscilações e alagamentos, deixando cerca de 18.000 moradores sem fornecimento contínuo de energia e abastecimento de água subterrânea.',
    impactoEstimado: '~18.000 moradores e 140 pequenos comércios',
    direcaoTutelar: 'Direção Municipal de Energia e Águas',
    direcaoSigla: 'DMEA',
    prioridade: 'Urgente',
    estado: 'Em_Intervencao',
    deliberacaoConselho: 'Recomendada intervenção de emergência conjunta com a ENDE e equipa técnica municipal para elevação da cabine de distribuição.',
    despachoAdministrador: 'Despacho nº 412/GADM/2026: Autorizada deslocação da brigada técnica e alocação de motobombas.',
    dataUltimaAtualizacao: '04/09/2026 14:15',
    responsavelAcompanhamento: 'Eng. Manuel Faustino (Chefe de Brigada DMEA)',
    actaReuniaoNumero: 'Acta CMAC Plenário nº 08/2026'
  },
  {
    id: 'oc-002',
    codigo: 'OC-DIST-2026-014',
    data: '28/08/2026',
    hora: '15:00',
    conselhoOrigem: 'Conselho de Moradores do Distrito dos Mulenvos',
    tipoConselho: 'Conselho_Distrital',
    distrito: 'Mulenvos',
    bairro: 'Polo de Mulenvos de Baixo / Linha Férrea',
    assunto: 'Assoreamento da vala de drenagem e risco de isolamento comunitário',
    descricao: 'A comissão de moradores e comerciantes locais solicitou dragagem imediata da vala mestra antes do pico da época chuvosa, evitando inundações de habitações e garantindo a circulação de viaturas na via estruturante.',
    impactoEstimado: '~8.500 moradores e circulação de transportes locais',
    direcaoTutelar: 'Direção Municipal de Infraestruturas, Urbanismo e Habitação',
    direcaoSigla: 'DMIUH',
    prioridade: 'Alta',
    estado: 'Deliberado',
    deliberacaoConselho: 'Parecer favorável à contratação de retroescavadora e mobilização comunitária para desobstrução.',
    despachoAdministrador: 'Encaminhado à DMIUH e Direção do Ambiente para vistoria conjunta.',
    dataUltimaAtualizacao: '01/09/2026 11:00',
    responsavelAcompanhamento: 'Director Municipal de Infraestruturas',
    actaReuniaoNumero: 'Acta nº 03/Conselho Distrital Mulenvos'
  },
  {
    id: 'oc-003',
    codigo: 'OC-SEDE-2026-033',
    data: '25/08/2026',
    hora: '09:45',
    conselhoOrigem: 'Conselho de Moradores de Cacuaco Sede',
    tipoConselho: 'Conselho_Distrital',
    distrito: 'Cacuaco Sede',
    bairro: 'Bairro Boa Esperança (Zona Escolar)',
    assunto: 'Reforço de rondas policiais e iluminação pública junto à zona escolar de Cacuaco Sede',
    descricao: 'Moradores manifestaram preocupação com focos de escuridão no período nocturno nas imediações do complexo escolar, solicitando substituição de luminárias LED e intensificação das patrulhas da Polícia Nacional.',
    impactoEstimado: '~4.200 estudantes do turno da tarde/noite',
    direcaoTutelar: 'Direção Municipal de Fiscalização e Segurança Comunitária',
    direcaoSigla: 'DMF',
    prioridade: 'Média',
    estado: 'Resolvido',
    deliberacaoConselho: 'Acordado reforço de patrulhamento conjunto entre a Polícia Nacional e o piquete de fiscalização municipal.',
    despachoAdministrador: 'Despacho nº 389/GADM/2026: Alocadas 45 novas lâmpadas LED e estabelecido posto fixo nos horários de saída de aulas.',
    dataUltimaAtualizacao: '30/08/2026 18:30',
    responsavelAcompanhamento: 'Comandante da Fiscalização Municipal',
    actaReuniaoNumero: 'Acta Cacuaco Sede nº 11/2026'
  },
  {
    id: 'oc-004',
    codigo: 'OC-CMAC-2026-005',
    data: '20/08/2026',
    hora: '11:15',
    conselhoOrigem: 'Conselho Municipal de Auscultação da Comunidade (CMAC)',
    tipoConselho: 'CMAC',
    distrito: 'Cacuaco Sede',
    bairro: 'Bairro dos Pescadores / Praia de Cacuaco',
    assunto: 'Degradação da rampa de desembarque de pescado e necessidade de contentorização reforçada',
    descricao: 'Associações de pescadores artesanais apresentaram no CMAC o pedido de melhoria no ponto de amarração das chalanas e instalação de contentores herméticos de 1.100 litros para evitar proliferação de resíduos junto à praia.',
    impactoEstimado: '~800 pescadores artesanais e mais de 2.000 vendedoras de peixe seco e fresco',
    direcaoTutelar: 'Direção Municipal do Ambiente, Gestão de Resíduos e Saneamento',
    direcaoSigla: 'DMAGRS',
    prioridade: 'Alta',
    estado: 'Encaminhado_Tutela',
    deliberacaoConselho: 'Aprovada a inclusão da requalificação da rampa no plano de investimentos prioritários do município.',
    despachoAdministrador: 'Despacho nº 355/GADM/2026: DMAGRS notificada para instalar 4 novos contentores de recolha diária.',
    dataUltimaAtualizacao: '24/08/2026 16:00',
    responsavelAcompanhamento: 'Dra. Luísa Banga (Chefe de Saneamento)',
    actaReuniaoNumero: 'Acta CMAC Plenário nº 07/2026'
  },
  {
    id: 'oc-005',
    codigo: 'OC-KIK-2026-019',
    data: '15/08/2026',
    hora: '14:20',
    conselhoOrigem: 'Conselho de Moradores do Distrito do Kikolo',
    tipoConselho: 'Conselho_Distrital',
    distrito: 'Kikolo',
    bairro: 'Bairro Paraíso / Rua Direita do Kikolo',
    assunto: 'Insuficiência de reagentes no Centro de Saúde e necessidade de vacinas antitetânicas e antirrábicas',
    descricao: 'Reunião do conselho distrital identificou rutura temporária de vacinas antirrábicas decorrente do aumento de animais errantes e solicitou reforço do aprovisionamento e brigada de vacinação animal.',
    impactoEstimado: '~35.000 habitantes na área de influência da unidade sanitária',
    direcaoTutelar: 'Direção Municipal da Saúde',
    direcaoSigla: 'DMS',
    prioridade: 'Urgente',
    estado: 'Resolvido',
    deliberacaoConselho: 'Recomendação de envio imediato de lotes de vacinas através do depósito municipal de medicamentos.',
    despachoAdministrador: 'Despacho de Urgência: Transferência de 1.200 doses a partir do Hospital Municipal de Cacuaco.',
    dataUltimaAtualizacao: '18/08/2026 09:00',
    responsavelAcompanhamento: 'Diretor Municipal da Saúde',
    actaReuniaoNumero: 'Acta Distrital Kikolo nº 05/2026'
  },
  {
    id: 'oc-006',
    codigo: 'OC-MUL-2026-008',
    data: '10/08/2026',
    hora: '16:00',
    conselhoOrigem: 'Comissão de Moradores dos Mulenvos',
    tipoConselho: 'Comissao_Moradores',
    distrito: 'Mulenvos',
    bairro: 'Sector Ngola Mbandi',
    assunto: 'Necessidade de abertura de vala de drenagem e regularização do piso para acesso do transporte escolar',
    descricao: 'As carrinhas de transporte e transportes escolares encontram dificuldade de trânsito em período de precipitação, forçando crianças a caminharem mais de 3 km.',
    impactoEstimado: '~2.800 crianças e jovens em idade escolar',
    direcaoTutelar: 'Direção Municipal de Transportes, Tráfego e Mobilidade',
    direcaoSigla: 'DMTTM',
    prioridade: 'Alta',
    estado: 'Auscultado_Conselho',
    deliberacaoConselho: 'Inclusão na ronda semanal da motoniveladora municipal.',
    despachoAdministrador: 'Aguardando agendamento pela DMIUH/DMTTM.',
    dataUltimaAtualizacao: '12/08/2026 10:30',
    responsavelAcompanhamento: 'Administrador Distrital Adjunto dos Mulenvos',
    actaReuniaoNumero: 'Acta Comissão Moradores Mulenvos nº 09/2026'
  }
];

export const DOSSIER_TRANSICAO_PADRAO: DossierTransicaoData = {
  municipio: 'Cacuaco',
  provincia: 'Luanda',
  dataAtualizacao: 'Setembro de 2026',
  populacaoEstimada: '1.350.000 habitantes',
  extensaoTerritorial: '571,3 km²',
  densidadePopulacional: '2.363 hab/km²',
  distritosComunas: [
    { nome: 'Cacuaco Sede', tipo: 'Distrito', sede: 'Palácio Municipal / Zona Histórica', populacaoAprox: '480.000' },
    { nome: 'Kikolo', tipo: 'Distrito', sede: 'Bairro Kikolo / Av. Deolinda Rodrigues', populacaoAprox: '520.000' },
    { nome: 'Mulenvos', tipo: 'Distrito', sede: 'Mulenvos de Baixo / Estrada de Catete', populacaoAprox: '350.000' }
  ],
  direcoesMunicipais: [
    { sigla: 'DME', nome: 'Direção Municipal da Educação', titular: 'Director Municipal de Educação', contacto: 'educacao@cacuaco.gov.ao', projetosAtivos: 6 },
    { sigla: 'DMS', nome: 'Direção Municipal da Saúde', titular: 'Director Municipal de Saúde', contacto: 'saude@cacuaco.gov.ao', projetosAtivos: 4 },
    { sigla: 'DMTTM', nome: 'Direção Municipal de Transportes, Tráfego e Mobilidade', titular: 'Director Municipal de Transportes', contacto: 'transportes@cacuaco.gov.ao', projetosAtivos: 3 },
    { sigla: 'DMIUH', nome: 'Direção de Infraestruturas, Urbanismo e Habitação', titular: 'Director Municipal de Infraestruturas', contacto: 'obras@cacuaco.gov.ao', projetosAtivos: 8 },
    { sigla: 'DMAGRS', nome: 'Direção do Ambiente, Gestão de Resíduos e Saneamento', titular: 'Director Municipal do Ambiente', contacto: 'ambiente@cacuaco.gov.ao', projetosAtivos: 5 },
    { sigla: 'DMEA', nome: 'Direção de Energia e Águas', titular: 'Director Municipal de Energia e Águas', contacto: 'energia.aguas@cacuaco.gov.ao', projetosAtivos: 4 },
    { sigla: 'DMPDEI', nome: 'Direção de Promoção Económica e Desenvolvimento', titular: 'Director de Promoção Económica', contacto: 'comercio@cacuaco.gov.ao', projetosAtivos: 3 },
    { sigla: 'DMAPP', nome: 'Direção da Agricultura, Pecuária e Pescas', titular: 'Director da Agricultura e Pescas', contacto: 'agricultura@cacuaco.gov.ao', projetosAtivos: 4 },
    { sigla: 'DMF', nome: 'Direção de Fiscalização e Segurança Comunitária', titular: 'Comandante da Fiscalização', contacto: 'fiscalizacao@cacuaco.gov.ao', projetosAtivos: 3 },
    { sigla: 'DMASCTJD', nome: 'Direção de Ação Social, Cultura e Juventude', titular: 'Director de Ação Social', contacto: 'social@cacuaco.gov.ao', projetosAtivos: 5 }
  ],
  indicadoresChave: {
    totalEscolas: 154,
    totalAlunos: '182.400 inscritos',
    totalProfessores: '4.820 docentes',
    totalUnidadesSaude: 42,
    atendimentosSaudeMes: '78.500 consultas',
    ocorrenciasConselhosTotal: 68,
    ocorrenciasResolvidas: 51,
    processosPendentesDespacho: 14
  },
  prioridadesImediatas30Dias: [
    'Supervisão da transição operacional das equipas nas 10 Direcções Municipais sem interrupção dos serviços públicos ao cidadão.',
    'Acompanhamento do Plano de Contingência para a época chuvosa (desassoreamento de valas de drenagem no Kikolo, Mulenvos e Cacuaco Sede).',
    'Convocação extraordinária do Conselho Municipal de Auscultação da Comunidade (CMAC) para validação do relatório de passagem de pastas.',
    'Revisão dos contratos de recolha e saneamento de resíduos sólidos urbanos com as operadoras municipais.',
    'Validação dos lotes de medicamentos de emergência nos postos sanitários periféricos dos distritos.',
    'Homologação dos protocolos e expedientes prioritários de loteamentos e posturas pendentes de assinatura executiva.'
  ],
  obrasEProjetosEmCurso: [
    {
      nome: 'Reabilitação e Asfaltamento da Via Principal do Kicolo (Troço Vidrul – Kicolo Mercado)',
      direcao: 'DMIUH',
      orcamento: '450.000.000 Kz',
      execucaoFisica: '68%',
      previsaoConclusao: 'Novembro 2026',
      status: 'Em Execução Normal'
    },
    {
      nome: 'Construção do Novo Complexo Escolar de 24 Salas no Bairro Boa Esperança',
      direcao: 'DME / DMIUH',
      orcamento: '380.000.000 Kz',
      execucaoFisica: '82%',
      previsaoConclusao: 'Outubro 2026',
      status: 'Acabamentos Finais'
    },
    {
      nome: 'Expansão da Rede de Iluminação Pública LED (Fase 3 - Kikolo e Mulenvos)',
      direcao: 'DMEA',
      orcamento: '120.000.000 Kz',
      execucaoFisica: '74%',
      previsaoConclusao: 'Dezembro 2026',
      status: 'Em Instalação'
    },
    {
      nome: 'Dragagem e Regularização dos Eixos Estruturantes de Drenagem dos Mulenvos',
      direcao: 'DMAPP / DMIUH',
      orcamento: '85.000.000 Kz',
      execucaoFisica: '55%',
      previsaoConclusao: 'Outubro 2026',
      status: 'Em Curso'
    },
    {
      nome: 'Requalificação do Centro de Saúde Materno-Infantil de Cacuaco Sede',
      direcao: 'DMS / DMIUH',
      orcamento: '195.000.000 Kz',
      execucaoFisica: '40%',
      previsaoConclusao: 'Janeiro 2027',
      status: 'Alvenarias e Redes Técnicas'
    }
  ]
};

const DISTRITOS_VALIDOS = ['Cacuaco Sede', 'Kikolo', 'Mulenvos'];

export const getStoredOcorrenciasConselhos = (): OcorrenciaConselho[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OCORRENCIAS_CONSELHOS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_OCORRENCIAS_CONSELHOS, JSON.stringify(OCORRENCIAS_CONSELHOS_INICIAIS));
      return OCORRENCIAS_CONSELHOS_INICIAIS;
    }
    const parsed: OcorrenciaConselho[] = JSON.parse(raw);
    // Sanitize any previous data containing obsolete districts (Sequele, Funda, Ngola Kiluanje)
    const hasInvalid = parsed.some(item => !DISTRITOS_VALIDOS.includes(item.distrito));
    if (hasInvalid) {
      localStorage.setItem(STORAGE_KEY_OCORRENCIAS_CONSELHOS, JSON.stringify(OCORRENCIAS_CONSELHOS_INICIAIS));
      return OCORRENCIAS_CONSELHOS_INICIAIS;
    }
    return parsed;
  } catch (e) {
    console.error('Erro ao ler ocorrencias dos conselhos:', e);
    return OCORRENCIAS_CONSELHOS_INICIAIS;
  }
};

export const saveStoredOcorrenciasConselhos = (data: OcorrenciaConselho[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY_OCORRENCIAS_CONSELHOS, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent('cacuaco_conselhos_changed', { detail: data }));
  } catch (e) {
    console.error('Erro ao salvar ocorrencias dos conselhos:', e);
  }
};

export const getStoredDossierTransicao = (): DossierTransicaoData => {
  return DOSSIER_TRANSICAO_PADRAO;
};
