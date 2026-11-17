export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export interface ServiceDetailCard {
  title: string;
  description: string;
  iconName: string;
  steps?: string[];
  documents?: string[];
}

export interface ServicePageData {
  id: string; // e.g., 'educacao', 'saude', 'urbanismo'
  title: string;
  description: string;
  heroImage: string;
  bannerQuote: string;
  cards: ServiceDetailCard[];
  faq: FAQItem[];
  usefulContacts: {
    name: string;
    phone: string;
    email?: string;
    address?: string;
  }[];
  gallery?: {
    image: string;
    caption: string;
  }[];
}

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  content: string;
  date: string;
  category: string;
  image: string;
}

export interface GovMember {
  name: string;
  role: string;
  bio: string;
  photo: string;
}

export interface StatisticItem {
  count: string;
  label: string;
  iconName: string;
}

export interface AlertItem {
  id: string;
  title: string;
  type: 'info' | 'warning' | 'success' | 'urgente';
  date: string;
  content: string;
}

/* 
 =========================================================================
  ARQUITETURA DE ACESSOS SIMPLIFICADA (3 CONCEITOS FUNDAMENTAIS)
  1. NÍVEL DE ACESSO (O que pode fazer)
  2. ÂMBITO (Onde pode fazer)
  3. PERMISSÕES (Quais ações pode executar)
  
  Cálculo de Acesso:
  UTILIZADOR -> NÍVEL -> ÂMBITO -> PERMISSÕES -> DADOS VISÍVEIS -> AÇÕES DISPONÍVEIS
 =========================================================================
*/

// 1. NÍVEIS DE ACESSO (Portal Municipal de Cacuaco Digital)
// Administração: Apenas 3 Níveis (Administrador Geral, Secretaria Geral, Administrador da Plataforma Digital)
// Estrutura Restante: Direções Municipais e Unidades Orgânicas
export type NivelAcesso = 
  // Administração (3 Níveis Oficiais)
  | 'admin_geral'              // Nível 1: Administrador Geral
  | 'secretaria_geral'         // Nível 2: Secretaria Geral (atendimento oficial, recepção e tramitação de documentos)
  | 'admin_plataforma'         // Nível 3: Administrador da Plataforma Digital (gestor de conteúdos, redação e portal)
  // Estrutura Setorial e Unidades
  | 'gestor_direcao'           // Direções Municipais (Gestor / Diretor Municipal)
  | 'coordenador_instituicao'  // Unidades Orgânicas (Escolas, Hospitais, Mercados, etc.)
  // Aliases e retrocompatibilidade do sistema
  | 'gestor_institucional'
  | 'atendimento_municipe'
  | 'atendente'
  | 'admin_auxiliar'
  | 'gestor_instituicao'
  | 'operador_institucional'
  | 'operador'
  | 'ponto_focal_instituicao'
  | 'director'
  | 'visualizador';

// Compatibilidade retroativa de tipos onde RoleType for utilizado
export type RoleType = NivelAcesso;

// 2. ÂMBITO (Independente do Nível)
export type AmbitoTipo = 
  | 'municipio'            // Município inteiro (Geral)
  | 'direcao'              // Uma Direção Municipal específica (Setorial)
  | 'instituicao';         // Uma única instituição atribuída

// 3. PERMISSÕES BÁSICAS DE AÇÃO
export type PermissaoAcao = 
  | 'visualizar'           // Consultar dados do âmbito
  | 'criar'                // Inserir novos registos
  | 'editar'               // Modificar registos existentes
  | 'eliminar'             // Remover registos
  | 'aprovar'              // Aprovar/publicar pendências
  | 'administrar';         // Administrar utilizadores e configurações globais

export type UserAccountStatus = 'Pendente' | 'Ativa' | 'Desativada' | 'Bloqueada' | 'Revogada';

export interface UserAccountItem {
  id: number | string;
  nome: string;
  email: string;
  senha?: string;
  cargo: string; // Título profissional ou função (ex: "Director Municipal da Educação", "Diretor do ITTTIC")
  nivel: NivelAcesso;
  ambitoTipo: AmbitoTipo;
  direcaoId?: string; // 'educacao' | 'saude' | 'transportes' | 'promocao' | 'fiscalizacao' | 'agricultura' | 'social' | 'ambiente' | 'obras' | 'energia' | 'comunicacao'
  instituicoesIds?: string[]; // Lista de IDs das instituições atribuídas (ex: ['escola-itttic'])
  permissoes: PermissaoAcao[];
  modulosAutorizados?: string[]; // Módulos específicos autorizados pelo Gestor de Direção para Visualizadores (Nível 8)
  status: UserAccountStatus;
  ultimoAcesso?: string;
  foto?: string; // Fotografia de perfil do utilizador
  // Campos auxiliares opcionais para compatibilidade
  ambito?: string;
  areaSetorial?: string;
  direcaoNome?: string;
  instituicaoDesignada?: string;
}

/*
 =========================================================================
  ESTADOS DO FLUXO DE APROVAÇÃO (APPROVAL WORKFLOW)
  Fluxo: Operador Institucional (N5) -> Gestor Institucional (N4) -> Gestor de Direção (N3)
 =========================================================================
*/
export type ApprovalStatus = 
  | 'Rascunho'      // Rascunho do operador
  | 'Pendente'      // Submetido para aprovação
  | 'Em_Revisao'    // Em análise pelo gestor
  | 'Aprovado'      // Aprovado internamente
  | 'Publicado'     // Visível no portal público
  | 'Rejeitado'     // Devolvido com observação
  | 'Arquivado';    // Historico/obsoleto

/*
 =========================================================================
  CATEGORIAS MÓDULO UNIFICADO "INSTITUIÇÕES"
 =========================================================================
*/
export type CategoriaInstituicao = 
  | 'escola' 
  | 'hospital' 
  | 'centro_saude' 
  | 'posto_saude'
  | 'cantina' 
  | 'mercado' 
  | 'armazem' 
  | 'loja'
  | 'transporte'
  | 'fiscalizacao'
  | 'cooperativa'
  | 'social'
  | 'cultura'
  | 'infraestruturas'
  | 'igreja'
  | 'pesca'
  | 'ende'
  | 'energia'
  | 'outra';

export interface DocumentoPdfAnexo {
  id?: string;
  nome: string;
  tamanho: string;
  dataUrl?: string;
  dataUpload?: string;
}

export interface InstituicaoMunicipal {
  id: string;
  categoria: CategoriaInstituicao;
  nome: string;
  sigla?: string;
  tipo_gestao: 'publica' | 'comparticipada' | 'privada' | 'comunitaria';
  nivel_ensino_ou_especialidade?: string;
  area_setorial?: 'Educação' | 'Saúde' | 'Infraestruturas' | 'Serviços Municipais' | 'Ambiente' | 'Proteção Civil' | 'Comunidade e Cultura' | 'Pescas e Recursos Marinhos' | 'Energia e Águas';
  direcao_id?: string;
  direcao_nome?: string;
  protocolo_origem?: string;
  turnos_ou_horario?: string[];
  localizacao: {
    distrito: string;
    bairro: string;
    rua: string;
  };
  coordenadores: {
    cargo: string;
    nome: string;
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
  proprietarioNome?: string;
  fotoUrl?: string;
  cursos_ou_servicos: string[];
  infraestruturas: string[];
  estatisticas: {
    utentes_alunos_qtd: number;
    funcionarios_qtd: number;
    salas_ou_leitos_qtd: number;
  };
  contactos: {
    telefone: string;
    email: string;
    horario_atendimento: string;
  };
  foto_url?: string;
  imagens?: string[];
  documento_pdf?: DocumentoPdfAnexo;
  status_operacional: 'Ativa' | 'Em Obras' | 'Inativa';
  approval_status: ApprovalStatus;
  submetido_por?: string;
  aprovado_por?: string;
  observacoes_revisao?: string;
  data_ultima_modificacao?: string;
}

export interface HealthFacility {
  id: string;
  name: string;
  type: 'publica' | 'privada' | 'comparticipada';
  category: string;
  rating: number;
  statusText: string;
  location: {
    district: string;
    neighborhood: string;
    street: string;
  };
  doctors: { role: string; count: number }[];
  services: string[];
  infrastructures: string[];
  statistics: {
    bedsCount: number;
    dailyConsultations: number;
    doctorsCount: number;
    nursesCount: number;
  };
  contacts: {
    phone: string;
    email: string;
    hours: string;
  };
  directorNome?: string;
  directorCargo?: string;
  proprietarioNome?: string;
  foto_url?: string;
  foto_director_url?: string;
  imagens?: string[];
  fotos_infraestrutura?: string[];
}

export type FluxoComunicacao = 
  | 'direcao_para_escola' 
  | 'direcao_para_admin' 
  | 'admin_para_direcao' 
  | 'admin_para_escola' 
  | 'escola_para_direcao' 
  | 'escola_para_admin'
  | 'instituicao_para_direcao'
  | 'direcao_para_instituicao'
  | 'direcao_para_direcao'
  | 'atendente_para_admin'
  | 'interno';

export type CanalComunicacao = 'sms' | 'oficio_pdf' | 'circular_geral' | 'convocatoria_urgente';

export interface ComunicadoInstitucional {
  id: string;
  numeroOficio: string;
  protocolo?: string;
  dataEnvio: string;
  horaEnvio?: string;
  fluxo?: FluxoComunicacao;
  canal?: CanalComunicacao;

  // Remetente
  remetenteNome: string;
  remetenteCargo: string;
  remetenteEmail?: string;
  remetenteTelefone?: string;
  instituicaoOrigemNome?: string;
  instituicaoOrigemId?: string;
  direcaoOrigemId?: string;
  direcaoOrigemNome?: string;

  // Destinatário
  destinatarioTipo?: 'escola' | 'todas_escolas' | 'admin_geral' | 'admin_adjunto' | 'admin_ambos' | 'direcao' | 'direcao_setorial' | 'todas_direcoes' | 'atendente' | 'balcao_unico' | 'admin_plataforma' | 'todos';
  destinatarioNome: string;
  destinatarioTelefone?: string;
  destinatarioEmail?: string;
  direcaoDestinoId: string; // 'educacao', 'saude', 'transportes', 'obras', 'promocao', 'ambiente', 'fiscalizacao', 'admin_geral', 'admin_adjunto', 'todas', etc.
  direcaoDestinoNome: string;

  tipoComunicado: 'Relatório Periódico' | 'Ofício de Solicitação' | 'Comunicação Técnica' | 'Balanço de Efetividade' | 'Prestação de Contas' | 'SMS de Alerta' | 'Circular Convocatória' | 'Ordem de Serviço' | 'SMS Munícipe Redirecionada' | 'Reencaminhamento de Protocolo' | 'SMS de Solicitação' | 'SMS de Notícia' | 'SMS de Notificação de Protocolo' | 'SMS de Cadastramento Comercial' | 'SMS de Homologação de Entidade' | 'SMS Reencaminhada na Íntegra' | 'Comunicação Oficial' | 'Outro';
  assunto: string;
  mensagem?: string; // Caixa de mensagem / texto do SMS
  urgencia?: 'Normal' | 'Prioritária' | 'Urgente (Alerta SMS Imediato)';

  // Campos específicos de SMS de Munícipe redirecionada pelo Atendente
  cidadaoNome?: string;
  cidadaoTelefone?: string;
  cidadaoBairro?: string;
  protocoloOriginal?: string;
  atendenteOrigemNome?: string;

  // Telemetria SMS
  smsEntregue?: boolean;
  smsOperadora?: 'Unitel' | 'Africell' | 'Movicel';
  smsNumeroDestino?: string;
  smsDataEntrega?: string;

  // Anexo de ficheiro PDF (obrigatório para ofícios formais, opcional para alertas SMS)
  documentoPdf?: {
    id?: string;
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };

  // Lista completa de documentos enviados (suporta múltiplos anexos)
  anexos?: {
    id: string;
    nomeOriginal: string;
    tamanhoFormatado: string;
    urlPreview: string;
    tipoMime: string;
  }[];

  // Documento específico enviado pelo munícipe
  documentoAnexo?: {
    id?: string;
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };

  // Ficha Oficial em PDF gerada pelo sistema
  fichaOficialPdf?: {
    id?: string;
    nome: string;
    tamanho: string;
    dataUrl?: string;
    dataUpload?: string;
  };

  // Fotografia da fachada / estabelecimento ou imagem do anexo
  fotoUrl?: string;

  status: 'Recebido' | 'Em Análise' | 'Despachado' | 'Arquivado' | 'Enviado por SMS';
  lido?: boolean;
  visivelAtendenteGeral?: boolean;
  analisadoPor?: string;
  analisadoEm?: string;
  despachoOficial?: {
    data?: string;
    responsavel?: string;
    texto?: string;
    dataDespacho?: string;
    despachadoPor?: string;
    cargoDespachante?: string;
    despachoTexto?: string;
  };
}

