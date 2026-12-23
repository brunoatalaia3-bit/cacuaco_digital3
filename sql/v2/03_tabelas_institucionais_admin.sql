-- =====================================================================
-- CACUACO DIGITAL — ETAPA 03: TABELAS INSTITUCIONAIS E ADMINISTRATIVAS (13 TABELAS)
-- Dependência: executar após 02_tabelas_centrais.sql
-- =====================================================================

CREATE TABLE IF NOT EXISTS `distritos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_legado` VARCHAR(120) DEFAULT NULL,
  `codigo` VARCHAR(40) NOT NULL,
  `nome` VARCHAR(120) NOT NULL,
  `descricao` TEXT DEFAULT NULL,
  `populacao_estimada` INT UNSIGNED DEFAULT NULL,
  `area_km2` DECIMAL(10,2) DEFAULT NULL,
  `sede_endereco` VARCHAR(255) DEFAULT NULL,
  `telefone` VARCHAR(40) DEFAULT NULL,
  `administrador_membro_id` BIGINT UNSIGNED DEFAULT NULL,
  `imagem_doc_id` BIGINT UNSIGNED DEFAULT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `ordem` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_distritos_codigo` (`codigo`),
  UNIQUE KEY `uq_distritos_nome` (`nome`),
  UNIQUE KEY `uq_distritos_legado` (`codigo_legado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bairros` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `distrito_id` BIGINT UNSIGNED NOT NULL,
  `nome` VARCHAR(120) NOT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bairros_distrito_nome` (`distrito_id`, `nome`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `direcoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(60) NOT NULL,
  `slug` VARCHAR(80) NOT NULL,
  `nome` VARCHAR(180) NOT NULL,
  `sigla` VARCHAR(20) DEFAULT NULL,
  `descricao` TEXT DEFAULT NULL,
  `missao` TEXT DEFAULT NULL,
  `competencias` TEXT DEFAULT NULL,
  `telefone` VARCHAR(40) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `endereco` VARCHAR(255) DEFAULT NULL,
  `horario` VARCHAR(160) DEFAULT NULL,
  `imagem_capa_doc_id` BIGINT UNSIGNED DEFAULT NULL,
  `ordem` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `eliminado_em` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_direcoes_codigo` (`codigo`),
  UNIQUE KEY `uq_direcoes_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `departamentos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `direcao_id` BIGINT UNSIGNED NOT NULL,
  `codigo` VARCHAR(60) NOT NULL,
  `nome` VARCHAR(160) NOT NULL,
  `descricao` TEXT DEFAULT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_dept_dir_codigo` (`direcao_id`, `codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `membros_governo` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_legado` VARCHAR(120) DEFAULT NULL,
  `nome` VARCHAR(160) NOT NULL,
  `cargo` VARCHAR(140) NOT NULL,
  `categoria_cargo` VARCHAR(60) NOT NULL DEFAULT 'executivo',
  `biografia` TEXT DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `telefone` VARCHAR(40) DEFAULT NULL,
  `direcao_id` BIGINT UNSIGNED DEFAULT NULL,
  `utilizador_id` BIGINT UNSIGNED DEFAULT NULL,
  `foto_doc_id` BIGINT UNSIGNED DEFAULT NULL,
  `ordem` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `eliminado_em` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_membros_legado` (`codigo_legado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categorias_instituicao` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(60) NOT NULL,
  `nome` VARCHAR(120) NOT NULL,
  `grupo_setorial` VARCHAR(60) NOT NULL DEFAULT 'geral',
  `direcao_padrao_id` BIGINT UNSIGNED DEFAULT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cat_inst_codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `instituicoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_legado` VARCHAR(120) DEFAULT NULL,
  `codigo_oficial` VARCHAR(60) DEFAULT NULL,
  `nome` VARCHAR(191) NOT NULL,
  `sigla` VARCHAR(40) DEFAULT NULL,
  `tipo_gestao` ENUM('publica','comparticipada','privada','comunitaria') NOT NULL DEFAULT 'publica',
  `categoria_id` BIGINT UNSIGNED NOT NULL,
  `direcao_id` BIGINT UNSIGNED NOT NULL,
  `nivel_ensino_ou_especialidade` VARCHAR(255) DEFAULT NULL,
  `area_setorial` VARCHAR(100) DEFAULT NULL,
  `distrito_id` BIGINT UNSIGNED NOT NULL,
  `bairro_id` BIGINT UNSIGNED DEFAULT NULL,
  `endereco` VARCHAR(255) DEFAULT NULL,
  `latitude` DECIMAL(10,7) DEFAULT NULL,
  `longitude` DECIMAL(10,7) DEFAULT NULL,
  `telefone` VARCHAR(50) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `horario_funcionamento` VARCHAR(160) DEFAULT NULL,
  `nif` VARCHAR(40) DEFAULT NULL,
  `descricao` TEXT DEFAULT NULL,
  `observacoes` TEXT DEFAULT NULL,
  `director_nome` VARCHAR(150) DEFAULT NULL,
  `director_cargo` VARCHAR(100) DEFAULT NULL,
  `director_telefone` VARCHAR(40) DEFAULT NULL,
  `director_email` VARCHAR(191) DEFAULT NULL,
  `foto_fachada_doc_id` BIGINT UNSIGNED DEFAULT NULL,
  `foto_director_doc_id` BIGINT UNSIGNED DEFAULT NULL,
  `protocolo_origem_id` BIGINT UNSIGNED DEFAULT NULL,
  `estado_operacional` ENUM('operacional','parcial','suspensa','encerrada','em_obras') NOT NULL DEFAULT 'operacional',
  `estado_aprovacao` ENUM('rascunho','pendente_aprovacao','em_revisao','aprovada','publicada','rejeitada','arquivada') NOT NULL DEFAULT 'pendente_aprovacao',
  `visibilidade` ENUM('publico','interno','restrito') NOT NULL DEFAULT 'publico',
  `submetido_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `aprovado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `aprovado_em` DATETIME DEFAULT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `criado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `atualizado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `eliminado_em` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inst_legado` (`codigo_legado`),
  UNIQUE KEY `uq_inst_oficial` (`codigo_oficial`),
  UNIQUE KEY `uq_inst_nif` (`nif`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `instituicao_detalhes_educacao` (
  `instituicao_id` BIGINT UNSIGNED NOT NULL,
  `nivel_ensino` VARCHAR(80) DEFAULT NULL,
  `total_salas` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_turmas` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_alunos` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_professores` INT UNSIGNED NOT NULL DEFAULT 0,
  `turnos` VARCHAR(80) DEFAULT NULL,
  `ano_letivo` VARCHAR(20) DEFAULT NULL,
  `taxa_aprovacao_pct` DECIMAL(5,2) DEFAULT NULL,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`instituicao_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `instituicao_detalhes_saude` (
  `instituicao_id` BIGINT UNSIGNED NOT NULL,
  `tipologia_saude` VARCHAR(80) DEFAULT NULL,
  `atendimento_24h` TINYINT(1) NOT NULL DEFAULT 0,
  `tem_maternidade` TINYINT(1) NOT NULL DEFAULT 0,
  `tem_laboratorio` TINYINT(1) NOT NULL DEFAULT 0,
  `tem_urgencia` TINYINT(1) NOT NULL DEFAULT 0,
  `total_camas` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_medicos` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_enfermeiros` INT UNSIGNED NOT NULL DEFAULT 0,
  `capacidade_diaria` INT UNSIGNED NOT NULL DEFAULT 0,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`instituicao_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `instituicao_atributos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `instituicao_id` BIGINT UNSIGNED NOT NULL,
  `chave` VARCHAR(80) NOT NULL,
  `tipo_dado` ENUM('texto','numero','data','booleano') NOT NULL DEFAULT 'texto',
  `valor_texto` VARCHAR(500) DEFAULT NULL,
  `valor_numero` DECIMAL(14,4) DEFAULT NULL,
  `valor_data` DATE DEFAULT NULL,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inst_attr` (`instituicao_id`, `chave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `servicos_catalogo` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(80) NOT NULL,
  `nome` VARCHAR(160) NOT NULL,
  `categoria_id` BIGINT UNSIGNED DEFAULT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_serv_cat_codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `infraestruturas_catalogo` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(80) NOT NULL,
  `nome` VARCHAR(160) NOT NULL,
  `categoria_id` BIGINT UNSIGNED DEFAULT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_infra_cat_codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `conselhos_municipais` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(60) NOT NULL,
  `nome` VARCHAR(180) NOT NULL,
  `sigla` VARCHAR(30) DEFAULT NULL,
  `descricao` TEXT DEFAULT NULL,
  `direcao_tutela_id` BIGINT UNSIGNED DEFAULT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_conselho_codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
