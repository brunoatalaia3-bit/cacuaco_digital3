-- =====================================================================
-- CACUACO DIGITAL — ETAPA 02: TABELAS CENTRAIS (6 TABELAS)
-- Dependência: executar após 01_criar_configurar_bd.sql
-- =====================================================================

CREATE TABLE IF NOT EXISTS `perfis_acesso` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(60) NOT NULL,
  `nome` VARCHAR(120) NOT NULL,
  `descricao` VARCHAR(255) DEFAULT NULL,
  `ambito_padrao` ENUM('municipio','direcao','instituicao') NOT NULL DEFAULT 'direcao',
  `nivel_hierarquia` TINYINT UNSIGNED NOT NULL DEFAULT 10,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_perfis_codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `modulos_sistema` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(80) NOT NULL,
  `nome` VARCHAR(120) NOT NULL,
  `grupo` VARCHAR(60) NOT NULL DEFAULT 'geral',
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_modulos_codigo` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `utilizadores` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_legado` VARCHAR(120) DEFAULT NULL,
  `perfil_id` BIGINT UNSIGNED NOT NULL,
  `ambito` ENUM('municipio','direcao','instituicao') NOT NULL,
  `direcao_id` BIGINT UNSIGNED DEFAULT NULL,
  `departamento_id` BIGINT UNSIGNED DEFAULT NULL,
  `instituicao_id` BIGINT UNSIGNED DEFAULT NULL,
  `nome_completo` VARCHAR(160) NOT NULL,
  `nome_utilizador` VARCHAR(80) DEFAULT NULL,
  `email` VARCHAR(191) NOT NULL,
  `telefone` VARCHAR(40) DEFAULT NULL,
  `cargo` VARCHAR(120) DEFAULT NULL,
  `senha_hash` VARCHAR(255) NOT NULL,
  `must_change_password` TINYINT(1) NOT NULL DEFAULT 0,
  `foto_doc_id` BIGINT UNSIGNED DEFAULT NULL,
  `estado` ENUM('pendente','ativo','suspenso','inativo') NOT NULL DEFAULT 'pendente',
  `ultimo_acesso_em` DATETIME DEFAULT NULL,
  `aprovado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `aprovado_em` DATETIME DEFAULT NULL,
  `criado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `atualizado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `eliminado_em` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_utilizadores_email` (`email`),
  UNIQUE KEY `uq_utilizadores_username` (`nome_utilizador`),
  UNIQUE KEY `uq_utilizadores_legado` (`codigo_legado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `utilizador_sessoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilizador_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `ip_origem` VARCHAR(45) DEFAULT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `expira_em` DATETIME NOT NULL,
  `revogada_em` DATETIME DEFAULT NULL,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_sessoes_token_hash` (`token_hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `documentos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `uuid_publico` CHAR(36) NOT NULL,
  `codigo_legado` VARCHAR(120) DEFAULT NULL,
  `nome_original` VARCHAR(255) NOT NULL,
  `nome_fisico` VARCHAR(191) NOT NULL,
  `caminho_relativo` VARCHAR(500) NOT NULL,
  `armazenamento` ENUM('publico','privado','externo_legado') NOT NULL DEFAULT 'privado',
  `url_externa_legada` VARCHAR(500) DEFAULT NULL,
  `extensao` VARCHAR(16) NOT NULL,
  `mime_type` VARCHAR(120) NOT NULL,
  `tamanho_bytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `checksum_sha256` CHAR(64) DEFAULT NULL,
  `categoria_doc` VARCHAR(60) NOT NULL DEFAULT 'geral',
  `visibilidade` ENUM('publico','interno','restrito') NOT NULL DEFAULT 'interno',
  `versao` SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  `substitui_documento_id` BIGINT UNSIGNED DEFAULT NULL,
  `enviado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `estado` ENUM('ativo','arquivado','eliminado') NOT NULL DEFAULT 'ativo',
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `eliminado_em` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_docs_uuid` (`uuid_publico`),
  UNIQUE KEY `uq_docs_legado` (`codigo_legado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `configuracoes_sistema` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `grupo` VARCHAR(60) NOT NULL,
  `chave` VARCHAR(80) NOT NULL,
  `valor` TEXT DEFAULT NULL,
  `tipo_valor` ENUM('texto','texto_longo','numero','booleano','url','email') NOT NULL DEFAULT 'texto',
  `publica` TINYINT(1) NOT NULL DEFAULT 0,
  `atualizado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cfg_grupo_chave` (`grupo`, `chave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
