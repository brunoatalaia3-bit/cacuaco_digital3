const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, serverTimestamp } = require('firebase/firestore');
const config = require('../firebase-applet-config.json');

const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);

const ESCOLAS = [
  {
    id: 'escola-itttic',
    categoria: 'escola',
    nome: 'Instituto Técnico de Telecomunicação e Tecnologia de Informação de Cacuaco (ITTTIC)',
    sigla: 'ITTTIC',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Ensino Técnico Médio',
    area_setorial: 'Educação',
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
        foto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'
      }
    ],
    contactos: {
      telefone: '+244 923 889 001',
      email: 'custodio.martins@itttic.edu.ao',
      horario_atendimento: '07:30 - 20:30 (Segunda a Sexta-feira)'
    },
    cursos_ou_servicos: [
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
      utentes_alunos_qtd: 850,
      funcionarios_qtd: 38,
      salas_ou_leitos_qtd: 16
    },
    foto_url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-4002',
    categoria: 'escola',
    nome: 'Complexo Escolar Nº 4002 (Cacuaco Sede)',
    sigla: 'CE-4002',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Ensino Secundário',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Sede',
      bairro: 'Cacuaco Sede',
      rua: 'Rua Principal da Sede'
    },
    coordenadores: [
      {
        cargo: 'Director Geral',
        nome: 'Makaya Lucanni',
        estado: 'Em Exercício de Funções',
        foto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'
      }
    ],
    contactos: {
      telefone: '+244 923 000 402',
      email: 'secretaria.4002@edu.cacuaco.gov.ao',
      horario_atendimento: '07:30 - 17:30 (Segunda a Sexta-feira)'
    },
    cursos_ou_servicos: [
      'Ensino Primário (1ª à 6ª Classe)',
      'Ensino Secundário Iº Ciclo (7ª à 9ª Classe)'
    ],
    infraestruturas: [
      '18 Salas de Aula Climatizadas',
      'Pátio Desportivo Polivalente',
      'Sala de Professores e Secretaria'
    ],
    estatisticas: {
      utentes_alunos_qtd: 450,
      funcionarios_qtd: 18,
      salas_ou_leitos_qtd: 12
    },
    foto_url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-5012',
    categoria: 'escola',
    nome: 'Complexo Escolar Nº 5012 (Kikolo)',
    sigla: 'CE-5012',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Ensino Primário e Iº Ciclo',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Kikolo',
      bairro: 'Kikolo Centro',
      rua: 'Estrada de Cacuaco, Kikolo'
    },
    coordenadores: [
      {
        cargo: 'Director Geral',
        nome: 'Prof. António Mateus',
        estado: 'Em Exercício de Funções'
      }
    ],
    contactos: {
      telefone: '+244 923 501 200',
      email: 'escola5012@edu.cacuaco.gov.ao',
      horario_atendimento: '07:30 - 17:30 (Segunda a Sexta)'
    },
    cursos_ou_servicos: [
      'Ensino Geral Primário',
      'Ensino Secundário Iº Ciclo'
    ],
    infraestruturas: [
      '20 Salas de Aula',
      'Pátio Recreativo',
      'Secretaria Escolar Informatizada'
    ],
    estatisticas: {
      utentes_alunos_qtd: 1100,
      funcionarios_qtd: 34,
      salas_ou_leitos_qtd: 20
    },
    foto_url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-5001',
    categoria: 'escola',
    nome: 'Escola Primária Nº 5001 (Ndala Muleba)',
    sigla: 'EP-5001',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Ensino Primário',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Kikolo',
      bairro: 'Ndala Muleba',
      rua: 'Rua Principal de Ndala Muleba'
    },
    coordenadores: [
      {
        cargo: 'Director',
        nome: 'Domingos Simão',
        estado: 'Em Exercício de Funções'
      }
    ],
    contactos: {
      telefone: '+244 912 500 100',
      email: 'ep5001@edu.cacuaco.gov.ao',
      horario_atendimento: '07:30 - 17:00'
    },
    cursos_ou_servicos: [
      'Ensino Primário da 1ª à 6ª Classe'
    ],
    infraestruturas: [
      '14 Salas de Aula',
      'Campo Desportivo'
    ],
    estatisticas: {
      utentes_alunos_qtd: 920,
      funcionarios_qtd: 28,
      salas_ou_leitos_qtd: 14
    },
    foto_url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-dombosco',
    categoria: 'escola',
    nome: 'Instituto Politécnico Dom Bosco',
    sigla: 'IPDB',
    tipo_gestao: 'comparticipada',
    nivel_ensino_ou_especialidade: 'Ensino Técnico-Profissional',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Sede',
      bairro: 'Bairro Kicolo',
      rua: 'Rua das Missões Dom Bosco, Cacuaco'
    },
    coordenadores: [
      {
        cargo: 'Coordenador Pedagógico',
        nome: 'Padre Victorino',
        estado: 'Em Exercício de Funções'
      }
    ],
    contactos: {
      telefone: '+244 923 881 204',
      email: 'dombosco.cacuaco@comparticipadas.edu.ao',
      horario_atendimento: '07:30 - 17:30'
    },
    cursos_ou_servicos: [
      'Ensino Geral Primário e Secundário',
      'Formação Humana e Técnico-Profissional'
    ],
    infraestruturas: [
      '18 Salas Climatizadas',
      'Oficina Polivalente',
      'Quadra Polidesportiva'
    ],
    estatisticas: {
      utentes_alunos_qtd: 1420,
      funcionarios_qtd: 42,
      salas_ou_leitos_qtd: 18
    },
    foto_url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-impc',
    categoria: 'escola',
    nome: 'Instituto Médio Politécnico de Cacuaco (IMPC)',
    sigla: 'IMPC',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Ensino Politécnico',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Rua Principal do IMPC'
    },
    coordenadores: [
      {
        cargo: 'Director Geral',
        nome: 'Dr. Afonso Viana',
        estado: 'Em Exercício de Funções'
      }
    ],
    contactos: {
      telefone: '+244 923 456 901',
      email: 'impcacuaco@edu.cacuaco.gov.ao',
      horario_atendimento: '07:30 - 21:00'
    },
    cursos_ou_servicos: [
      'Informática de Gestão',
      'Construção Civil',
      'Instalações Elétricas',
      'Contabilidade e Gestão'
    ],
    infraestruturas: [
      '24 Salas de Aula Amplas',
      '3 Laboratórios de Informática',
      'Biblioteca Científica Dr. Agostinho Neto'
    ],
    estatisticas: {
      utentes_alunos_qtd: 1980,
      funcionarios_qtd: 64,
      salas_ou_leitos_qtd: 24
    },
    foto_url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-liceu-4010',
    categoria: 'escola',
    nome: 'Liceu de Cacuaco Nº 4010',
    sigla: 'LICEU-4010',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Ensino Secundário Geral',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Avenida 4 de Fevereiro'
    },
    coordenadores: [
      {
        cargo: 'Directora',
        nome: 'Maria da Conceição',
        estado: 'Em Exercício de Funções'
      }
    ],
    contactos: {
      telefone: '+244 923 401 000',
      email: 'liceu4010@edu.cacuaco.gov.ao',
      horario_atendimento: '07:30 - 18:00'
    },
    cursos_ou_servicos: [
      'Ciências Físicas e Biológicas',
      'Ciências Económico-Jurídicas',
      'Ciências Humanas'
    ],
    infraestruturas: [
      '16 Salas de Aula',
      'Laboratório de Física e Química',
      'Quadra Desportiva'
    ],
    estatisticas: {
      utentes_alunos_qtd: 1250,
      funcionarios_qtd: 45,
      salas_ou_leitos_qtd: 16
    },
    foto_url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-santoantonio',
    categoria: 'escola',
    nome: 'Escola Comparticipada Santo António dos Mulenvos',
    sigla: 'ECSA',
    tipo_gestao: 'comparticipada',
    nivel_ensino_ou_especialidade: 'Ensino Primário',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Mulenvos',
      bairro: 'Mulenvos Centro',
      rua: 'Estrada Principal dos Mulenvos'
    },
    coordenadores: [
      { cargo: 'Coordenador', nome: 'Irmão Lucas', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 912 770 341',
      email: 'santoantonio@comparticipadas.edu.ao',
      horario_atendimento: '07:30 - 16:30'
    },
    cursos_ou_servicos: ['Ensino Primário Geral (1ª à 6ª Classe)'],
    infraestruturas: ['12 Salas de Aula', 'Biblioteca Escolar'],
    estatisticas: { utentes_alunos_qtd: 890, funcionarios_qtd: 26, salas_ou_leitos_qtd: 12 },
    foto_url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-sacrinor',
    categoria: 'escola',
    nome: 'Colégio Sacrinor',
    sigla: 'SACRINOR',
    tipo_gestao: 'privada',
    nivel_ensino_ou_especialidade: 'Ensino Médio',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Sede',
      bairro: 'Estrada de Cacuaco',
      rua: 'Estrada de Cacuaco, Próximo ao Desvio'
    },
    coordenadores: [
      { cargo: 'Director Pedagógico', nome: 'Dr. Valdemar Costa', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 923 512 809',
      email: 'secretaria.sacrinor@gmail.com',
      horario_atendimento: '07:30 - 17:30'
    },
    cursos_ou_servicos: ['Ensino Primário', 'Ensino Secundário', 'Ciências Físicas e Biológicas'],
    infraestruturas: ['Salas Climatizadas', 'Laboratório de Ciências Básicas'],
    estatisticas: { utentes_alunos_qtd: 650, funcionarios_qtd: 24, salas_ou_leitos_qtd: 12 },
    foto_url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-henriques',
    categoria: 'escola',
    nome: 'Colégio Henriques — Unidade Cacuaco',
    sigla: 'HENRIQUES',
    tipo_gestao: 'privada',
    nivel_ensino_ou_especialidade: 'Ensino Médio',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Sede',
      bairro: 'CEDENC',
      rua: 'Instalações do Centro de Desenvolvimento e Negócios de Cacuaco'
    },
    coordenadores: [
      { cargo: 'Director', nome: 'Manuel Henriques', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 912 300 112',
      email: 'unidade.cacuaco@colegiohenriques.ao',
      horario_atendimento: '07:00 - 18:30'
    },
    cursos_ou_servicos: ['Ensino Primário e Secundário', 'Ciências Económico-Jurídicas'],
    infraestruturas: ['Salas Climatizadas', 'Sala de Multimédia'],
    estatisticas: { utentes_alunos_qtd: 420, funcionarios_qtd: 18, salas_ou_leitos_qtd: 8 },
    foto_url: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-cakoyi',
    categoria: 'escola',
    nome: 'Colégio Cakoyi',
    sigla: 'CAKOYI',
    tipo_gestao: 'privada',
    nivel_ensino_ou_especialidade: 'Ensino Secundário',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Mulenvos de Baixo',
      bairro: 'Bairro Paraíso',
      rua: 'Zona Residencial do Bairro Paraíso, Mulenvos'
    },
    coordenadores: [
      { cargo: 'Coordenadora', nome: 'Dona Teresa Cakoyi', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 931 445 092',
      email: 'colegiocakoyi@gmail.com',
      horario_atendimento: '08:00 - 17:30'
    },
    cursos_ou_servicos: ['Ensino Geral Primário', 'Ensino Secundário Iº Ciclo'],
    infraestruturas: ['Salas de Aula Ativas', 'Pátio de Recreação'],
    estatisticas: { utentes_alunos_qtd: 380, funcionarios_qtd: 14, salas_ou_leitos_qtd: 6 },
    foto_url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'escola-euclasio',
    categoria: 'escola',
    nome: 'Instituto Técnico Privado de Saúde Euclásio',
    sigla: 'EUCLÁSIO',
    tipo_gestao: 'privada',
    nivel_ensino_ou_especialidade: 'Ensino Médio de Saúde',
    area_setorial: 'Educação',
    localizacao: {
      distrito: 'Kikolo',
      bairro: 'Kikolo Centro',
      rua: 'Estrada de Cacuaco, Km 14'
    },
    coordenadores: [
      { cargo: 'Director Clínico-Pedagógico', nome: 'Dr. Euclásio Fernandes', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 945 220 334',
      email: 'euclasio.saude@cacuaco.edu.ao',
      horario_atendimento: '07:30 - 17:30'
    },
    cursos_ou_servicos: ['Técnico de Enfermagem Geral', 'Técnico de Análises Clínicas', 'Técnico de Farmácia'],
    infraestruturas: ['Salas Climatizadas', 'Laboratório de Especialidades de Enfermagem', 'Laboratório de Biologia'],
    estatisticas: { utentes_alunos_qtd: 740, funcionarios_qtd: 29, salas_ou_leitos_qtd: 10 },
    foto_url: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  }
];

const HOSPITAIS = [
  {
    id: 'hosp-geral',
    categoria: 'hospital',
    nome: 'Hospital Municipal de Cacuaco (Sede)',
    sigla: 'HMC',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Hospital Geral / Municipal',
    area_setorial: 'Saúde',
    localizacao: {
      distrito: 'Sede',
      bairro: 'Vila Sede',
      rua: 'Estrada Nacional Luanda-Cacuaco, Km 16'
    },
    coordenadores: [
      {
        cargo: 'Director Clínico',
        nome: 'Dr. João Sebastião',
        estado: 'Em Exercício de Funções'
      }
    ],
    contactos: {
      telefone: '+244 923 111 222',
      email: 'hospital.sede@cacuaco.gov.ao',
      horario_atendimento: 'Aberto 24 Horas / Urgências'
    },
    cursos_ou_servicos: [
      'Urgências Médicas 24h',
      'Maternidade e Pediatria',
      'Cirurgia Geral',
      'Medicina Interna e Farmácia'
    ],
    infraestruturas: [
      'Bloco Operatório Moderno',
      'Laboratório de Análises Clínicas',
      'Banco de Sangue e Hemoterapia',
      'Enfermarias de Internamento com 120 Camas'
    ],
    estatisticas: {
      utentes_alunos_qtd: 450,
      funcionarios_qtd: 120,
      salas_ou_leitos_qtd: 120
    },
    foto_url: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'cs-kicolo',
    categoria: 'centro_saude',
    nome: 'Centro de Saúde Materno-Infantil do Kikolo',
    sigla: 'CSMI-KIKOLO',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Materno-Infantil',
    area_setorial: 'Saúde',
    localizacao: {
      distrito: 'Kikolo',
      bairro: 'Kikolo Centro',
      rua: 'Rua do Mercado do Kikolo'
    },
    coordenadores: [
      {
        cargo: 'Chefe de Posto',
        nome: 'Dra. Maria Lukoki',
        estado: 'Em Exercício de Funções'
      }
    ],
    contactos: {
      telefone: '+244 924 333 444',
      email: 'saude.kikolo@cacuaco.gov.ao',
      horario_atendimento: '07:30 - 20:00 (Urgências 24h)'
    },
    cursos_ou_servicos: [
      'Consultas Pré-Natais e Pós-Parto',
      'Vacinação e Puericultura',
      'Planeamento Familiar'
    ],
    infraestruturas: [
      'Sala de Partos',
      'Farmácia Social',
      'Posto de Vacinação'
    ],
    estatisticas: {
      utentes_alunos_qtd: 280,
      funcionarios_qtd: 45,
      salas_ou_leitos_qtd: 35
    },
    foto_url: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
    imagens: [
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80'
    ],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'cs-mulenvos',
    categoria: 'centro_saude',
    nome: 'Centro de Saúde dos Mulenvos de Baixo',
    sigla: 'CS-MULENVOS',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Centro de Saúde Comunitário',
    area_setorial: 'Saúde',
    localizacao: {
      distrito: 'Mulenvos',
      bairro: 'Mulenvos de Baixo',
      rua: 'Avenida Principal dos Mulenvos'
    },
    coordenadores: [
      { cargo: 'Responsável Clínico', nome: 'Dr. Pedro Capita', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 931 555 666',
      email: 'saude.mulenvos@cacuaco.gov.ao',
      horario_atendimento: '08:00 - 18:00'
    },
    cursos_ou_servicos: ['Clínica Geral', 'Pediatria Básica', 'Enfermagem e Curativos'],
    infraestruturas: ['Consultórios Médicos', 'Sala de Observação'],
    estatisticas: { utentes_alunos_qtd: 190, funcionarios_qtd: 28, salas_ou_leitos_qtd: 20 },
    foto_url: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'cm-sequele',
    categoria: 'centro_saude',
    nome: 'Centro Médico da Cidade do Sequele',
    sigla: 'CM-SEQUELE',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Centro Médico Especializado',
    area_setorial: 'Saúde',
    localizacao: {
      distrito: 'Sequele',
      bairro: 'Cidade do Sequele',
      rua: 'Rua Principal do Bloco 4'
    },
    coordenadores: [
      { cargo: 'Directora', nome: 'Dra. Beatriz Santos', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 923 777 888',
      email: 'saude.sequele@cacuaco.gov.ao',
      horario_atendimento: '24 Horas'
    },
    cursos_ou_servicos: ['Urgências', 'Estomatologia', 'Ginecologia', 'Pediatria'],
    infraestruturas: ['Bloco de Observações', 'Gabinete de Estomatologia', 'Laboratório'],
    estatisticas: { utentes_alunos_qtd: 320, funcionarios_qtd: 52, salas_ou_leitos_qtd: 40 },
    foto_url: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'ps-ceramica',
    categoria: 'posto_saude',
    nome: 'Posto de Saúde da Cerâmica',
    sigla: 'PS-CERAMICA',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Posto de Saúde Primário',
    area_setorial: 'Saúde',
    localizacao: {
      distrito: 'Sede',
      bairro: 'Bairro Cerâmica',
      rua: 'Rua dos Oleiros'
    },
    coordenadores: [
      { cargo: 'Enfermeiro Chefe', nome: 'Mateus Afonso', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 912 999 000',
      email: 'ps.ceramica@cacuaco.gov.ao',
      horario_atendimento: '08:00 - 16:30'
    },
    cursos_ou_servicos: ['Cuidados Primários de Saúde', 'Curativos', 'Distribuição de Medicamentos'],
    infraestruturas: ['Gabinete de Triagem', 'Sala de Curativos'],
    estatisticas: { utentes_alunos_qtd: 110, funcionarios_qtd: 12, salas_ou_leitos_qtd: 8 },
    foto_url: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'ps-boa-esperanca',
    categoria: 'posto_saude',
    nome: 'Posto de Saúde Comunitário Boa Esperança',
    sigla: 'PS-BOA-ESPERANCA',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Posto de Saúde',
    area_setorial: 'Saúde',
    localizacao: {
      distrito: 'Kikolo',
      bairro: 'Boa Esperança II',
      rua: 'Rua Direita da Boa Esperança'
    },
    coordenadores: [
      { cargo: 'Enfermeira Chefe', nome: 'Dona Teresa Silva', estado: 'Em Exercício de Funções' }
    ],
    contactos: {
      telefone: '+244 945 111 222',
      email: 'ps.boaesperanca@cacuaco.gov.ao',
      horario_atendimento: '08:00 - 16:00'
    },
    cursos_ou_servicos: ['Triagem de Malária', 'Vacinação Infantil', 'Primeiros Socorros'],
    infraestruturas: ['Posto de Enfermagem', 'Sala de Hidratação'],
    estatisticas: { utentes_alunos_qtd: 95, funcionarios_qtd: 10, salas_ou_leitos_qtd: 6 },
    foto_url: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  }
];

const OUTRAS_INSTITUICOES = [
  {
    id: 'mercado-kicolo',
    categoria: 'mercado',
    nome: 'Mercado Municipal do Kikolo (Feira Grande)',
    sigla: 'MM-KIKOLO',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Mercado Municipal de Abastecimento',
    area_setorial: 'Promoção Económica e Desenvolvimento',
    localizacao: { distrito: 'Kikolo', bairro: 'Kikolo Feira', rua: 'Estrada do Kikolo' },
    contactos: { telefone: '+244 923 222 333', email: 'mercado.kikolo@cacuaco.gov.ao', horario_atendimento: '06:00 - 18:00' },
    cursos_ou_servicos: ['Venda a Retalho e Grosso', 'Bancadas de Alimentação', 'Pescado e Hortícolas'],
    infraestruturas: ['Armazéns', 'Bancadas Cobertas', 'Parque de Cargas'],
    estatisticas: { utentes_alunos_qtd: 4500, funcionarios_qtd: 80, salas_ou_leitos_qtd: 1200 },
    foto_url: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'mercado-mulenvos',
    categoria: 'mercado',
    nome: 'Mercado Municipal dos Mulenvos',
    sigla: 'MM-MULENVOS',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Mercado Municipal',
    area_setorial: 'Promoção Económica e Desenvolvimento',
    localizacao: { distrito: 'Mulenvos', bairro: 'Mulenvos Centro', rua: 'Estrada dos Mulenvos' },
    contactos: { telefone: '+244 923 222 334', email: 'mercado.mulenvos@cacuaco.gov.ao', horario_atendimento: '06:30 - 17:30' },
    cursos_ou_servicos: ['Comércio Geral', 'Produtos Agrícolas Frescos'],
    infraestruturas: ['Bancadas Cobertas', 'Instalações Sanitárias'],
    estatisticas: { utentes_alunos_qtd: 1800, funcionarios_qtd: 35, salas_ou_leitos_qtd: 450 },
    foto_url: 'https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1533900298318-6b8da08a523e?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  },
  {
    id: 'terminal-cacuaco',
    categoria: 'terminal',
    nome: 'Terminal Rodoviário Intermunicipal de Cacuaco',
    sigla: 'TRIC',
    tipo_gestao: 'publica',
    nivel_ensino_ou_especialidade: 'Terminal Rodoviário de Passageiros',
    area_setorial: 'Transportes e Mobilidade Urbana',
    localizacao: { distrito: 'Sede', bairro: 'Vila Sede', rua: 'Estrada de Cacuaco, Km 15' },
    contactos: { telefone: '+244 923 777 001', email: 'transportes@cacuaco.gov.ao', horario_atendimento: '05:00 - 22:00' },
    cursos_ou_servicos: ['Linhas Intermunicipais de Autocarros', 'Táxis Coletivos Regulamentados'],
    infraestruturas: ['Plataformas de Embarque', 'Bilheteiras', 'Gabinete de Fiscalização de Tráfego'],
    estatisticas: { utentes_alunos_qtd: 8500, funcionarios_qtd: 40, salas_ou_leitos_qtd: 12 },
    foto_url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80',
    imagens: ['https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80'],
    status_operacional: 'Ativa',
    approval_status: 'Publicado'
  }
];

const UTILIZADORES = [
  {
    id: '1',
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
    id: '2',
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
    id: '3',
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
    id: '4',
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
    id: '5',
    nome: 'Dra. Esperança Panzo',
    email: 'gestor.saude@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretora Municipal da Saúde',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'saude',
    areaSetorial: 'Saúde',
    direcaoNome: 'Saúde',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['saude', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: '6',
    nome: 'Eng. Mateus Domingos',
    email: 'gestor.transportes@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretor Municipal dos Transportes',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'transportes',
    areaSetorial: 'Transportes',
    direcaoNome: 'Transportes e Mobilidade Urbana',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['transportes', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  },
  {
    id: '7',
    nome: 'Lic. Teresa Garcia',
    email: 'gestor.promocao@cacuaco.gov.ao',
    senha: 'admin',
    cargo: 'Diretora Municipal de Promoção Económica',
    nivel: 'gestor_direcao',
    ambitoTipo: 'direcao',
    direcaoId: 'promocao',
    areaSetorial: 'Promoção Económica',
    direcaoNome: 'Promoção Económica e Desenvolvimento',
    permissoes: ['visualizar', 'criar', 'editar', 'eliminar', 'aprovar'],
    modulosAutorizados: ['promocao', 'protocolos'],
    status: 'Ativa',
    ultimoAcesso: 'Ativo agora'
  }
];

const PROTOCOLOS_INICIAIS = [
  {
    id: 'PROT-2026-482109',
    protocolo: 'PROT-2026-482109',
    cidadaoNome: 'António Sebastião Pedro',
    cidadaoEmail: 'antonio.pedro@gmail.com',
    cidadaoTelefone: '+244 923 456 789',
    bi: '005489123LA042',
    distrito: 'Sede',
    bairro: 'Vila Sede',
    tipoPedido: 'Requerimento de Licenciamento & Abertura de Instituição Escolar',
    categoria: 'Educação',
    prioridade: 'Alta',
    assunto: 'Requerimento de Abertura de Colégio de Ensino Primário',
    mensagem: 'Submissão de requerimento formal para o licenciamento e vistoria técnica prévia de instalações escolares.',
    setorResponsavel: 'Direção Municipal da Educação',
    status: 'Recebido',
    dataSubmissao: '29/09/2026 10:15',
    historicoTramitacao: [
      {
        data: '29/09/2026 10:15',
        acao: 'Requerimento Submetido no Balcão Digital',
        responsavel: 'António Sebastião Pedro',
        setor: 'Balcão de Atendimento Digital',
        observacao: 'Documentação remetida para a Direção Municipal da Educação.'
      }
    ]
  },
  {
    id: 'PROT-2026-100001',
    protocolo: 'PROT-2026-100001',
    cidadaoNome: 'Maria Joaquina Manuel',
    cidadaoEmail: 'maria.manuel@gmail.com',
    cidadaoTelefone: '+244 912 345 678',
    bi: '006789456LA033',
    distrito: 'Kikolo',
    bairro: 'Bairro Boa Esperança',
    tipoPedido: 'Pedido de Informação & Certidão Municipal',
    categoria: 'Atendimento Geral',
    prioridade: 'Média',
    assunto: 'Certidão de Residência e Comprovativo de Morada',
    mensagem: 'Solicitação de emissão de certidão de residência para efeitos bancários e profissionais.',
    setorResponsavel: 'Atendimento Geral ao Munícipe',
    status: 'Concluído',
    respostaOficial: 'Certidão emitida e disponível para levantamento no balcão da Administração Municipal.',
    respondidoPor: 'Técnico de Atendimento - Gabinete Geral',
    dataResposta: '29/09/2026 14:30',
    dataSubmissao: '28/09/2026 09:20',
    historicoTramitacao: [
      {
        data: '28/09/2026 09:20',
        acao: 'Submissão no Portal',
        responsavel: 'Maria Joaquina Manuel',
        setor: 'Balcão Digital'
      },
      {
        data: '29/09/2026 14:30',
        acao: 'Despacho e Conclusão',
        responsavel: 'Técnico de Atendimento',
        setor: 'Atendimento Geral ao Munícipe',
        observacao: 'Certidão pronta para levantamento.'
      }
    ]
  }
];

async function seed() {
  console.log('--- A INICIAR SEED NO CLOUD FIRESTORE ---');
  console.log('Database ID:', config.firestoreDatabaseId);

  // 1. Gravar Escolas
  console.log('\n1. Gravando escolas no Firestore...');
  for (const esc of ESCOLAS) {
    const docRef = doc(db, 'instituicoes', esc.id);
    await setDoc(docRef, { ...esc, updatedAt: serverTimestamp() }, { merge: true });
    console.log(` -> Escola gravada: ${esc.nome} (${esc.id})`);
  }

  // 2. Gravar Hospitais
  console.log('\n2. Gravando hospitais e unidades de saúde no Firestore...');
  for (const hosp of HOSPITAIS) {
    const docRef = doc(db, 'instituicoes', hosp.id);
    await setDoc(docRef, { ...hosp, updatedAt: serverTimestamp() }, { merge: true });
    console.log(` -> Unidade de Saúde gravada: ${hosp.nome} (${hosp.id})`);
  }

  // 3. Gravar Mercados e Terminais
  console.log('\n3. Gravando mercados e terminais no Firestore...');
  for (const inst of OUTRAS_INSTITUICOES) {
    const docRef = doc(db, 'instituicoes', inst.id);
    await setDoc(docRef, { ...inst, updatedAt: serverTimestamp() }, { merge: true });
    console.log(` -> Instituição gravada: ${inst.nome} (${inst.id})`);
  }

  // 4. Gravar Utilizadores
  console.log('\n4. Gravando utilizadores municipais no Firestore...');
  for (const u of UTILIZADORES) {
    const docRef = doc(db, 'usuarios', u.id);
    await setDoc(docRef, { ...u, updatedAt: serverTimestamp() }, { merge: true });
    console.log(` -> Utilizador gravado: ${u.nome} <${u.email}> (${u.nivel})`);
  }

  // 5. Gravar Protocolos
  console.log('\n5. Gravando protocolos do munícipe no Firestore...');
  for (const p of PROTOCOLOS_INICIAIS) {
    const docRef = doc(db, 'protocolos', p.id);
    await setDoc(docRef, { ...p, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
    console.log(` -> Protocolo gravado: ${p.protocolo} - ${p.cidadaoNome}`);
  }

  console.log('\n=== SEED CONCLUÍDO COM SUCESSO TOTAL NO FIRESTORE! ===');
  process.exit(0);
}

seed().catch(err => {
  console.error('ERRO AO FAZER SEED:', err);
  process.exit(1);
});
