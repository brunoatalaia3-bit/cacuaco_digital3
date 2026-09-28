import { ServicePageData, NewsItem, GovMember, StatisticItem, AlertItem } from '../types';

export const statisticsList: StatisticItem[] = [
  { count: "45", label: "Escolas Públicas", iconName: "GraduationCap" },
  { count: "18", label: "Postos de Saúde", iconName: "HeartPulse" },
  { count: "12", label: "Mercados Municipais", iconName: "Store" },
  { count: "350+", label: "Serviços Efetuados/Dia", iconName: "FileCheck" },
  { count: "85", label: "Projetos de Desenvolvimento", iconName: "Hammer" }
];

export const alertsList: AlertItem[] = [];

export const newsList: NewsItem[] = [
  {
    id: "noticia-oficial-1",
    title: "Administração Municipal de Cacuaco Reforça Modernização dos Serviços e Atendimento ao Munícipe",
    summary: "O Administrador Municipal Fernando Francisco João e a sua equipa avaliaram as novas medidas de atendimento, requalificação de vias e proximidade comunitária nos distritos de Cacuaco.",
    content: "O Administrador Municipal de Cacuaco, Fernando Francisco João, acompanhado pelos Administradores Adjuntos e directores municipais, realizou uma reunião de trabalho e visita técnica de acompanhamento aos serviços de atendimento ao público e infraestruturas prioritárias do município.\n\nDurante a jornada, foram avaliados os progressos nos canais de atendimento e encaminhamento de protocolos, a desburocratização de certidões e licenciamentos, bem como as intervenções em curso nas vias de acesso, iluminação pública e saneamento nos distritos urbanos de Cacuaco Sede, Kikolo e Mulenvos.\n\nA Administração Municipal de Cacuaco reafirma o compromisso com a transparência, rigor e proximidade a todos os cidadãos, incentivando o uso dos canais oficiais e digitais de informação.",
    date: "26 de Setembro de 2026",
    category: "Institucional",
    image: "/src/assets/images/adm_fernando_joao_1783077231745.webp"
  }
];

export const govMembersList: GovMember[] = [
  {
    name: "Fernando Francisco João",
    role: "Administrador Municipal de Cacuaco",
    bio: "Responsável máximo pela governação local, focado no planeamento estratégico, modernização administrativa, proximidade ao cidadão e desenvolvimento sustentável das infraestruturas de Cacuaco.",
    photo: "/fernando_francisco_joao.jpg"
  },
  {
    name: "Alcrésia dos Santos Silva Fernando Cavala",
    role: "Administradora Adjunta para a Área Política, Social e da Comunidade de Cacuaco",
    bio: "Coordena e supervisiona as políticas públicas municipais de saúde, educação, ação social, igualdade, juventude e desporto, e a relação permanente com comissões de moradores e comunidades locais de Cacuaco.",
    photo: "/alcresia_cavala.jpg"
  },
  {
    name: "Almeida José Inácio",
    role: "Administrador Adjunto para a Área Económica e Financeira de Cacuaco",
    bio: "Supervisiona a execução orçamental, gestão financeira, arrecadação de receitas municipais, fomento ao comércio, indústria, agricultura e pescas de Cacuaco.",
    photo: "/almeida_inacio.jpg"
  },
  {
    name: "Evandro Massaki Matias Paim",
    role: "Administrador Adjunto para a Área Técnica, Infra-estruturas e Serviços Comunitários de Cacuaco",
    bio: "Supervisiona o planeamento e execução de obras públicas, ordenamento urbano, projetos de saneamento e vias, iluminação pública e serviços comunitários essenciais de Cacuaco.",
    photo: "/evandro_paim.jpg"
  }
];

export const quickServicesList = [
  {
    title: "Como matricular um aluno",
    description: "Consulte o calendário escolar, documentos necessários e critérios de distribuição geográfica para as escolas do município.",
    targetId: "educacao"
  },
  {
    title: "Como pedir licença de construção",
    description: "Saiba quais são os formulários, plantas e taxas devidas para obter a autorização de obras residenciais ou comerciais.",
    targetId: "urbanismo"
  },
  {
    title: "Onde encontrar um posto de saúde",
    description: "Veja o mapa, horários e especialidades disponíveis em cada um dos nossos postos e centros de saúde municipais.",
    targetId: "saude"
  },
  {
    title: "Como abrir um pequeno negócio",
    description: "Guia passo a passo para a emissão do alvará comercial simplificado e apoio ao microempreendedorismo.",
    targetId: "comercio"
  }
];

export const servicePagesData: Record<string, ServicePageData> = {
  "educacao": {
    id: "educacao",
    title: "Escolas e Educação",
    description: "Gerir e desenvolver o sistema de ensino básico e secundário no Cacuaco, garantindo o acesso universal, a qualidade pedagógica e a manutenção das instalações escolares.",
    heroImage: "/src/assets/images/escola_moderna_1783077275597.jpg",
    bannerQuote: "A educação é a ferramenta mais poderosa para transformar a nossa comunidade e garantir o progresso social de Cacuaco.",
    cards: [
      {
        title: "Rede de Escolas Públicas",
        description: "Consulta do catálogo de escolas no município, abrangendo o ensino primário, I e II ciclos.",
        iconName: "GraduationCap",
        steps: [
          "Consulte o nosso guia de escolas por distrito urbano (Cacuaco Sede, Kikolo, Mulenvos).",
          "Verifique as vagas e períodos escolares disponíveis (manhã, tarde ou pós-laboral)."
        ]
      },
      {
        title: "Apoio e Ação Social Escolar",
        description: "Programas de merenda escolar, atribuição de material didático gratuito e bolsas para alunos carenciados.",
        iconName: "Users",
        steps: [
          "Identificação de vulnerabilidade social pelo conselho de pais e liderança comunitária.",
          "Inscrição nos postos de atendimento social da Administração."
        ]
      }
    ],
    faq: [
      {
        id: "faq-ed-1",
        question: "Quando começam as matrículas para o novo ano letivo?",
        answer: "As matrículas oficiais seguem o calendário definido pelo Ministério da Educação de Angola, normalmente iniciando entre Julho e Agosto. Avisos específicos de Cacuaco são publicados na secção de Notícias."
      },
      {
        id: "faq-ed-2",
        question: "Existem propinas nas escolas públicas do primário?",
        answer: "Não. O ensino primário público em Angola é gratuito e isento de taxas de matrícula ou propinas mensais. Qualquer cobrança indevida deve ser denunciada."
      }
    ],
    usefulContacts: [
      { name: "Direção Municipal da Educação de Cacuaco", phone: "+244 923 456 781", email: "educacao@administracaocacuaco.gov.ao", address: "Rua Direita de Cacuaco, Edifício Administrativo" }
    ],
    gallery: [
      { image: "/src/assets/images/escola_ndala_muleba_1783077246437.jpg", caption: "Escola do Ensino Primário Nº 4002 - Ndala Muleba (Infraestrutura antiga a ser reabilitada)" },
      { image: "/src/assets/images/escola_visita_1783077261303.jpg", caption: "Visita de fiscalização técnica e acompanhamento às novas infraestruturas escolares" },
      { image: "/src/assets/images/escola_moderna_1783077275597.jpg", caption: "Novo complexo escolar secundário de Cacuaco construído recentemente" }
    ]
  },
  "saude": {
    id: "saude",
    title: "Postos e Centros de Saúde",
    description: "Cuidar da saúde da nossa população através de uma rede de centros de atendimento primário, campanhas de imunização preventiva, consultas materno-infantis e distribuição de medicamentos essenciais.",
    heroImage: "/src/assets/images/hospital_geral_cacuaco_1783077288761.jpg",
    bannerQuote: "Uma comunidade saudável é a base para o desenvolvimento económico e o bem-estar social de todas as famílias de Cacuaco.",
    cards: [
      {
        title: "Atendimento Médico Geral",
        description: "Consultas de clínica geral, urgências básicas e acompanhamento ambulatorial para todos os munícipes.",
        iconName: "Stethoscope",
        steps: [
          "Dirija-se ao Centro de Saúde mais próximo com o Cartão de Vacinas ou Documento de Identificação.",
          "Faça a triagem inicial com a equipa de enfermagem.",
          "Aguarde pela consulta médica agendada no próprio dia."
        ]
      },
      {
        title: "Programa Materno-Infantil",
        description: "Acompanhamento pré-natal, consultas de planeamento familiar, pediatria e vacinação programada de recém-nascidos.",
        iconName: "Baby",
        documents: [
          "Boletim de Saúde da Mulher / Cartão Pré-natal",
          "Cartão de Vacinas da Criança",
          "Bilhete de Identidade ou Cédula"
        ]
      },
      {
        title: "Combate à Malária e Doenças Infeciosas",
        description: "Testes rápidos gratuitos, distribuição de mosquiteiros impregnados e medicação protocolada contra a malária e outras endemias.",
        iconName: "ShieldAlert",
        steps: [
          "Perante sintomas de febre, dores de cabeça ou calafrios, evite a automedicação.",
          "Visite imediatamente a área de triagem de febres no posto médico."
        ]
      }
    ],
    faq: [
      {
        id: "faq-sa-1",
        question: "Quais são as especialidades disponíveis no Hospital Geral de Cacuaco?",
        answer: "O Hospital Geral oferece serviços de Pediatria, Ginecologia e Obstetrícia, Medicina Geral, Cirurgia, Ortopedia e Urgências 24 horas."
      },
      {
        id: "faq-sa-2",
        question: "Como funciona a distribuição de medicamentos?",
        answer: "Os medicamentos prescritos durante as consultas são distribuídos gratuitamente nas farmácias internas dos centros de saúde municipais, mediante a disponibilidade de stock público."
      }
    ],
    usefulContacts: [
      { name: "Repartição Municipal de Saúde de Cacuaco", phone: "+244 923 456 782", email: "saude@administracaocacuaco.gov.ao" },
      { name: "Hospital Geral de Cacuaco Heróis de Kibando", phone: "+244 912 345 678", address: "Vila Sede, Cacuaco" }
    ],
    gallery: [
      { image: "/src/assets/images/hospital_geral_cacuaco_1783077288761.jpg", caption: "Hospital Geral de Cacuaco Heróis de Kibando - Nova unidade hospitalar de alta tecnologia no município" }
    ]
  },
  "acao-social": {
    id: "acao-social",
    title: "Apoio e Ação Social",
    description: "Proteger e integrar os cidadãos e famílias em situação de vulnerabilidade extrema, através de programas de inclusão produtiva, apoio à terceira idade, infância e distribuição de recursos de emergência social.",
    heroImage: "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "Nenhum cidadão de Cacuaco deve ser deixado para trás. A solidariedade e a justiça social guiam o nosso trabalho diário.",
    cards: [
      {
        title: "Programa de Combate à Pobreza",
        description: "Distribuição de cestas de apoio alimentar básico para agregados familiares identificados em situação de extrema carência.",
        iconName: "Heart",
        steps: [
          "Registo da família vulnerável no Gabinete de Ação Social pelo Coordenador de Bairro.",
          "Visita de assistentes sociais para validação das condições habitacionais.",
          "Inclusão no plano de distribuição bimestral."
        ]
      },
      {
        title: "Apoio à Terceira Idade e Pessoas com Deficiência",
        description: "Atendimento especializado, incentivo a atividades de lazer comunitário e fornecimento de ajudas técnicas (cadeiras de rodas, muletas).",
        iconName: "Accessibility"
      }
    ],
    faq: [
      {
        id: "faq-as-1",
        question: "Como posso inscrever a minha família num programa de apoio social?",
        answer: "As inscrições devem ser feitas presencialmente no Gabinete de Ação Social da Administração Municipal ou através da comissão de moradores do seu bairro, que submete os processos validados."
      }
    ],
    usefulContacts: [
      { name: "Gabinete de Ação Social e Comunidades", phone: "+244 923 456 783", email: "acaosocial@administracaocacuaco.gov.ao" }
    ]
  },
  "urbanismo": {
    id: "urbanismo",
    title: "Urbanismo e Licenciamento",
    description: "Planear o ordenamento territorial, fiscalizar as normas de construção civil e instruir os processos de concessão de licenças para fins habitacionais, industriais e comerciais.",
    heroImage: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "Edificar com ordem, segurança e respeito pelo plano diretor municipal garante um Cacuaco estruturado para o futuro.",
    cards: [
      {
        title: "Licença de Construção Habitacional",
        description: "Processo obrigatório para iniciar qualquer obra de construção, ampliação ou reabilitação de imóveis residenciais.",
        iconName: "FileSpreadsheet",
        steps: [
          "Adquira e preencha o formulário de requerimento no Guichet Único da Administração.",
          "Apresente o croquis de localização e o projeto de arquitetura (se aplicável).",
          "Aguarde pela vistoria técnica do terreno por fiscais municipais.",
          "Efetue o pagamento do Documento de Arrecadação de Receitas Locais e levante a licença."
        ],
        documents: [
          "Requerimento dirigido ao Administrador Municipal",
          "Título de propriedade ou direito de superfície do terreno",
          "Croquis de localização geográfica",
          "Projeto básico de arquitetura",
          "Cópia do Bilhete de Identidade do requerente"
        ]
      },
      {
        title: "Fiscalização Territorial",
        description: "Vistorias periódicas para garantir que as edificações cumprem as normas de segurança, alinhamento rodoviário e preservação de zonas públicas.",
        iconName: "Eye"
      }
    ],
    faq: [
      {
        id: "faq-ur-1",
        question: "O que acontece se eu construir sem licença?",
        answer: "A construção sem licença prévia constitui uma infração grave. Está sujeita à aplicação de multas, embargo imediato da obra e, em casos de risco ou ocupação de vias públicas, à demolição forçada da estrutura."
      },
      {
        id: "faq-ur-2",
        question: "Qual o prazo médio de emissão de uma licença residencial simples?",
        answer: "O prazo médio de análise e deferimento situa-se entre 15 a 30 dias úteis, dependendo da conformidade dos documentos apresentados e da vistoria do local."
      }
    ],
    usefulContacts: [
      { name: "Direção Municipal de Planeamento Urbano e Habitação", phone: "+244 923 456 784", email: "urbanismo@administracaocacuaco.gov.ao" }
    ]
  },
  "infraestruturas": {
    id: "infraestruturas",
    title: "Vias e Infraestruturas",
    description: "Coordenar a manutenção de estradas vicinais, terraplenagem, expansão das redes de iluminação pública e requalificação dos espaços urbanos degradados nos distritos.",
    heroImage: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "Melhorar a mobilidade urbana e as infraestruturas de apoio é abrir as portas para o progresso económico e a qualidade de vida.",
    cards: [
      {
        title: "Conservação de Vias e Terraplenagem",
        description: "Trabalhos contínuos de reparação asfáltica, nivelamento de vias de terra batida para assegurar a circulação de viaturas.",
        iconName: "Truck",
        steps: [
          "Mapeamento das áreas críticas com o auxílio das administrações de distrito.",
          "Intervenção prioritária nas rotas de transportes públicos."
        ]
      },
      {
        title: "Iluminação Pública",
        description: "Manutenção de postes de iluminação, substituição de lâmpadas LED e eletrificação de novos aglomerados habitacionais.",
        iconName: "Lightbulb"
      }
    ],
    faq: [
      {
        id: "faq-in-1",
        question: "Como solicitar a reparação de lâmpadas da minha rua?",
        answer: "Pode submeter um pedido indicando a rua exata e referências do local através da página de Contactos ou diretamente na Administração do seu Distrito Urbano."
      }
    ],
    usefulContacts: [
      { name: "Repartição de Obras Públicas e Infraestruturas", phone: "+244 923 456 785", email: "infraestruturas@administracaocacuaco.gov.ao" }
    ]
  },
  "agua-energia": {
    id: "agua-energia",
    title: "Água e Energia",
    description: "Acompanhar e expandir a distribuição de eletricidade e água potável, gerindo chafarizes públicos nas zonas periurbanas e coordenando redes com a EPAL e a ENDE.",
    heroImage: "https://images.unsplash.com/photo-1542013936693-8848e574047e?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "Água potável nas torneiras e energia estável nas casas são dignidade e direitos fundamentais da nossa população.",
    cards: [
      {
        title: "Rede de Chafarizes Municipais",
        description: "Gestão e abastecimento de pontos de água comunitária em áreas sem ligação direta à rede domiciliária.",
        iconName: "Droplet",
        steps: [
          "Identificação de bairros carentes e planeamento de furos artesianos comunitários.",
          "Gestão partilhada com comités locais de água."
        ]
      },
      {
        title: "Ligações de Energia e Eletrificação",
        description: "Articulação com a ENDE para facilitar o cadastramento de novos clientes domiciliários e instalação de contadores pré-pagos.",
        iconName: "Zap"
      }
    ],
    faq: [
      {
        id: "faq-ae-1",
        question: "A quem reportar roturas de canos na via pública?",
        answer: "Qualquer rotura de água ou fuga de energia na via pública deve ser comunicada de imediato ao serviço de piquete da EPAL/ENDE ou reportada na secção de Denúncias do nosso portal."
      }
    ],
    usefulContacts: [
      { name: "Gabinete de Apoio Técnico ao Abastecimento de Água e Energia", phone: "+244 923 456 786", email: "energia.agua@administracaocacuaco.gov.ao" }
    ]
  },
  "ambiente": {
    id: "ambiente",
    title: "Saneamento e Ambiente",
    description: "Proteger a biodiversidade local, gerir o plano de recolha e tratamento de resíduos urbanos, preservar a zona costeira de Cacuaco e promover a arborização pública.",
    heroImage: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "Preservar o nosso ecossistema e manter as nossas ruas limpas é garantir um futuro sustentável para as próximas gerações.",
    cards: [
      {
        title: "Recolha de Resíduos Sólidos",
        description: "Calendário, pontos de deposição ecológica e coordenação com operadoras de limpeza licenciadas.",
        iconName: "Trash2",
        steps: [
          "Deposite os resíduos domésticos devidamente ensacados apenas nos contentores autorizados.",
          "Respeite o horário de deposição recomendado (das 18h às 21h) para evitar acumulações."
        ]
      },
      {
        title: "Preservação da Orla Costeira",
        description: "Projetos de limpeza de praias, proteção dos mangais e fiscalização de descargas industriais poluentes.",
        iconName: "Leaf"
      }
    ],
    faq: [
      {
        id: "faq-am-1",
        question: "Qual o horário correto para colocar o lixo nos contentores?",
        answer: "Para manter o município limpo e evitar a dispersão de resíduos, os munícipes devem depositar o lixo apenas entre as 18:00 e as 21:00 horas."
      }
    ],
    usefulContacts: [
      { name: "Direção Municipal do Ambiente, Saneamento e Serviços Comunitários", phone: "+244 923 456 787", email: "ambiente@administracaocacuaco.gov.ao" }
    ]
  },
  "agricultura": {
    id: "agricultura",
    title: "Agricultura e Pescas",
    description: "Promover a autossuficiência alimentar através do apoio às cooperativas agrícolas locais, distribuição de insumos e assistência técnica aos pescadores artesanais da orla marítima.",
    heroImage: "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "A terra e o mar de Cacuaco sustentam milhares de famílias e alimentam a província de Luanda com dedicação e brio.",
    cards: [
      {
        title: "Apoio a Cooperativas Agrícolas",
        description: "Fornecimento de sementes, fertilizantes e assistência técnica de agrónomos para lavradores familiares no cinturão verde.",
        iconName: "Sprout",
        steps: [
          "Organize-se numa associação de produtores ou cooperativa registada.",
          "Submeta a ficha cadastral na Repartição de Agricultura para beneficiar de insumos e formação técnica."
        ]
      },
      {
        title: "Fomento da Pesca Artesanal",
        description: "Programas de segurança marítima, reabilitação de portos de pescas e facilidades para a aquisição de motores e redes.",
        iconName: "Ship"
      }
    ],
    faq: [
      {
        id: "faq-ag-1",
        question: "Como a minha cooperativa pode receber sementes gratuitas?",
        answer: "Deve estar oficialmente registada no município e apresentar o plano anual de cultivo na Direção de Agricultura durante os meses que antecedem a época das chuvas."
      }
    ],
    usefulContacts: [
      { name: "Direção Municipal de Agricultura, Pescas e Desenvolvimento Rural", phone: "+244 923 456 788", email: "agricultura@administracaocacuaco.gov.ao" }
    ]
  },
  "comercio": {
    id: "comercio",
    title: "Comércio e Licenciamento Comercial",
    description: "Fomentar a atividade comercial organizada, facilitar a emissão do Alvará Comercial e garantir o bom funcionamento dos mercados municipais, combatendo a venda desordenada.",
    heroImage: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "Apoiar os empreendedores locais e formalizar o comércio fortalece a economia interna e gera empregos dignos no Cacuaco.",
    cards: [
      {
        title: "Alvará Comercial Simplificado",
        description: "Documento oficial necessário para o exercício legal de atividades de comércio a retalho e prestação de serviços.",
        iconName: "Store",
        steps: [
          "Requisite a emissão da guia de taxas no Balcão Único de Empreendimento (BUE) ou Balcão Único do Cidadão (BUC).",
          "Apresente os comprovativos de registo comercial da empresa.",
          "Agende a vistoria sanitária e comercial das instalações da sua loja.",
          "Levante o seu Alvará Comercial após a aprovação."
        ],
        documents: [
          "Certidão do Registo Comercial da Empresa",
          "Bilhete de Identidade do Promotor / Sócio Gerente",
          "Número de Identificação Fiscal (NIF) da empresa",
          "Planta ou croquis das instalações comerciais",
          "Atestado de Condições Higiénicas e de Segurança"
        ]
      },
      {
        title: "Integração nos Mercados Municipais",
        description: "Atribuição de bancadas e espaços para feirantes nos mercados oficiais (como o Mercado do Kicolo ou da Sede), reduzindo a venda desordenada nas ruas.",
        iconName: "Briefcase"
      }
    ],
    faq: [
      {
        id: "faq-co-1",
        question: "Onde fica o Balcão Único do Cidadão (BUC) para tratar do comércio?",
        answer: "O BUC está localizado no Edifício Sede da Administração Municipal de Cacuaco, funcionando de segunda a sexta-feira das 08h00 às 15h00."
      }
    ],
    usefulContacts: [
      { name: "Repartição de Desenvolvimento Económico Local e Comércio", phone: "+244 923 456 789", email: "comercio@administracaocacuaco.gov.ao" }
    ]
  },
  "turismo": {
    id: "turismo",
    title: "Turismo e Património Local",
    description: "Divulgar as potencialidades turísticas de Cacuaco, desde as nossas praias ao património histórico e cultural, promovendo o município como destino acolhedor e dinâmico.",
    heroImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "Cacuaco tem encantos naturais e um património rico esperando para ser descoberto por visitantes nacionais e internacionais.",
    cards: [
      {
        title: "Pontos Turísticos de Destaque",
        description: "Visite locais como a Praia de Cacuaco, o Miradouro da Lua local, zonas de restauração de peixe fresco e monumentos históricos.",
        iconName: "Compass",
        steps: [
          "Consulte o mapa cultural e turístico disponibilizado na receção municipal.",
          "Contacte guias licenciados para visitas históricas guiadas de segurança."
        ]
      },
      {
        title: "Licenciamento de Empreendimentos Turísticos",
        description: "Apoio e emissão de pareceres para a abertura de hotéis, pensões, estalagens e restaurantes no município.",
        iconName: "Hotel"
      }
    ],
    faq: [
      {
        id: "faq-tu-1",
        question: "É seguro frequentar a Praia de Cacuaco para banhos?",
        answer: "Sim, existem áreas concessionadas seguras. Recomendamos frequentar as zonas sinalizadas com nadadores-salvadores da Proteção Civil nos fins de semana."
      }
    ],
    usefulContacts: [
      { name: "Gabinete Municipal de Cultura, Turismo e Desporto", phone: "+244 923 456 790", email: "turismo@administracaocacuaco.gov.ao" }
    ]
  },
  "cultura": {
    id: "cultura",
    title: "Cultura e Desporto",
    description: "Preservar a identidade sociocultural de Cacuaco, dinamizar o carnaval municipal, apoiar criadores artísticos e incentivar o desporto amador e de formação.",
    heroImage: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "A arte, o ritmo e o desporto unem os cidadãos de Cacuaco e celebram a riqueza da nossa alma e juventude.",
    cards: [
      {
        title: "Apoio aos Grupos Carnavalescos",
        description: "Subsídios e apoio logístico aos grupos de dança que elevam o nome de Cacuaco no desfile nacional e municipal.",
        iconName: "Music",
        steps: [
          "Cadastramento do grupo cultural no Gabinete de Cultura.",
          "Apresentação da ficha técnica, tema e ensaios programados."
        ]
      },
      {
        title: "Torneios Desportivos Comunitários",
        description: "Promoção de campeonatos interbairros de futebol de salão, basquetebol e atletismo para jovens.",
        iconName: "Trophy"
      }
    ],
    faq: [
      {
        id: "faq-cu-1",
        question: "Como inscrever um clube juvenil em torneios municipais?",
        answer: "As inscrições abrem anualmente nas semanas anteriores aos festejos do município. Os representantes dos clubes devem dirigir-se ao pelouro do Desporto com a lista de atletas inscritos."
      }
    ],
    usefulContacts: [
      { name: "Direção de Educação, Cultura, Juventude e Desportos", phone: "+244 923 456 791", email: "cultura.desporto@administracaocacuaco.gov.ao" }
    ]
  },
  "juventude": {
    id: "juventude",
    title: "Juventude e Empreendedorismo",
    description: "Incentivar a inserção de jovens na vida ativa, apoiar iniciativas de formação profissionalizante e promover eventos de inovação e desenvolvimento juvenil.",
    heroImage: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "A juventude de Cacuaco é o motor da inovação e o agente principal para o desenvolvimento sustentável da nossa pátria.",
    cards: [
      {
        title: "Formação Profissional Simplificada",
        description: "Cursos curtos em serralharia, eletricidade domiciliar, culinária, costura e informática, em parceria com o INEFOP.",
        iconName: "Laptop",
        steps: [
          "Consulte os cursos disponíveis nos Centros de Formação da Sede e Kicolo.",
          "Efetue a inscrição munido de cópia do BI e comprovativo de habilitações literárias."
        ]
      },
      {
        title: "Fórum da Juventude e Empreendedorismo",
        description: "Espaço de networking anual, partilha de ideias de negócios, acesso a investidores locais e incubação de ideias.",
        iconName: "Lightbulb"
      }
    ],
    faq: [
      {
        id: "faq-ju-1",
        question: "Os cursos de formação profissional têm algum custo?",
        answer: "Não. A maioria dos cursos financiados pela Administração em parceria com o INEFOP são totalmente gratuitos para munícipes até aos 35 anos de idade."
      }
    ],
    usefulContacts: [
      { name: "Repartição Municipal da Juventude", phone: "+244 923 456 792", email: "juventude@administracaocacuaco.gov.ao" }
    ]
  },
  "protecao-civil": {
    id: "protecao-civil",
    title: "Bombeiros e Proteção Civil",
    description: "Garantir a prevenção de riscos coletivos, mitigar os efeitos de calamidades ou inundações e prestar socorro imediato a incêndios e acidentes rodoviários ou marítimos.",
    heroImage: "https://images.unsplash.com/photo-1599733589046-10c005739ef9?auto=format&fit=crop&q=80&w=1200",
    bannerQuote: "Prevenir e socorrer com bravura e rapidez para proteger as vidas e os bens de cada cidadão de Cacuaco.",
    cards: [
      {
        title: "Prevenção de Inundações e Riscos",
        description: "Limpeza de valas de drenagem antes da época pluvial e mapeamento de habitações em linhas de água.",
        iconName: "ShieldAlert",
        steps: [
          "Se reside numa área baixa ou próxima a valas, evite colocar resíduos que obstruam o escoamento.",
          "Em caso de chuvas intensas, siga as orientações dos coordenadores de proteção civil local."
        ]
      },
      {
        title: "Serviço de Emergência e Salvamento",
        description: "Linhas diretas de piquete prontas para intervir em focos de incêndio, afogamentos ou acidentes.",
        iconName: "Flame"
      }
    ],
    faq: [
      {
        id: "faq-pc-1",
        question: "Qual o número direto dos bombeiros de Cacuaco?",
        answer: "O número nacional de emergência é o 115, mas a nível municipal pode contactar o nosso piquete direto pelo terminal telefónico indicado nos contactos úteis."
      }
    ],
    usefulContacts: [
      { name: "Comando Municipal dos Bombeiros de Cacuaco", phone: "+244 912 999 115", address: "Estrada Nacional 100, Bairro Sede" },
      { name: "Serviço Municipal de Proteção Civil", phone: "+244 923 456 793", email: "protecaocivil@administracaocacuaco.gov.ao" }
    ]
  }
};
