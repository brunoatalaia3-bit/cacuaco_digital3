-- =====================================================================
-- CACUACO DIGITAL — ETAPA 05: TABELAS DE RELACIONAMENTO (8 TABELAS)
-- Dependência: executar após 04_tabelas_modulos_municipais.sql
-- =====================================================================

CREATE TABLE IF NOT EXISTS `perfil_permissoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `perfil_id` BIGINT UNSIGNED NOT NULL,
  `modulo_id` BIGINT UNSIGNED NOT NULL,
  `acao` ENUM('visualizar','criar','editar','eliminar','aprovar','administrar','despachar') NOT NULL,
  `permitido` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_perfil_modulo_acao` (`perfil_id`, `modulo_id`, `acao`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `utilizador_permissoes_override` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilizador_id` BIGINT UNSIGNED NOT NULL,
  `modulo_id` BIGINT UNSIGNED NOT NULL,
  `acao` ENUM('visualizar','criar','editar','eliminar','aprovar','administrar','despachar') NOT NULL,
  `permitido` TINYINT(1) NOT NULL DEFAULT 0,
  `motivo` VARCHAR(255) DEFAULT NULL,
  `definido_por_id` BIGINT UNSIGNED NOT NULL,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `atualizado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_override_usr_mod_acao` (`utilizador_id`, `modulo_id`, `acao`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Garante 1 coordenador ativo por instituição e 1 instituição ativa por coordenador em puro InnoDB
CREATE TABLE IF NOT EXISTS `instituicao_coordenador_ativo` (
  `instituicao_id` BIGINT UNSIGNED NOT NULL,
  `utilizador_id` BIGINT UNSIGNED NOT NULL,
  `atribuido_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `atribuido_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`instituicao_id`),
  UNIQUE KEY `uq_coord_ativo_utilizador` (`utilizador_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `instituicao_servicos` (
  `instituicao_id` BIGINT UNSIGNED NOT NULL,
  `servico_id` BIGINT UNSIGNED NOT NULL,
  `observacao` VARCHAR(255) DEFAULT NULL,
  `ativo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`instituicao_id`, `servico_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `instituicao_infraestruturas` (
  `instituicao_id` BIGINT UNSIGNED NOT NULL,
  `infraestrutura_id` BIGINT UNSIGNED NOT NULL,
  `quantidade` INT UNSIGNED NOT NULL DEFAULT 1,
  `estado_conservacao` ENUM('bom','razoavel','degradado','inoperacional') NOT NULL DEFAULT 'bom',
  `observacao` VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`instituicao_id`, `infraestrutura_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `documento_vinculos` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `documento_id` BIGINT UNSIGNED NOT NULL,
  `entidade_tipo` VARCHAR(60) NOT NULL,
  `entidade_id` BIGINT UNSIGNED NOT NULL,
  `papel_anexo` VARCHAR(60) NOT NULL DEFAULT 'anexo',
  `legenda` VARCHAR(255) DEFAULT NULL,
  `ordem` SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  `vinculado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_doc_vinculo` (`documento_id`, `entidade_tipo`, `entidade_id`, `papel_anexo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `comunicado_destinatarios` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `comunicado_id` BIGINT UNSIGNED NOT NULL,
  `tipo_destino` ENUM('utilizador','direcao','instituicao','todos') NOT NULL,
  `utilizador_id` BIGINT UNSIGNED DEFAULT NULL,
  `direcao_id` BIGINT UNSIGNED DEFAULT NULL,
  `instituicao_id` BIGINT UNSIGNED DEFAULT NULL,
  `estado_leitura` ENUM('nao_lido','lido','arquivado') NOT NULL DEFAULT 'nao_lido',
  `lido_em` DATETIME DEFAULT NULL,
  `arquivado_em` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `fluxo_aprovacoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `entidade_tipo` ENUM('noticia','evento','galeria_item','instituicao','protocolo_entidade','aviso_setorial') NOT NULL,
  `entidade_id` BIGINT UNSIGNED NOT NULL,
  `estado` ENUM('pendente','aprovado','devolvido','rejeitado') NOT NULL DEFAULT 'pendente',
  `submetido_por_id` BIGINT UNSIGNED NOT NULL,
  `direcao_origem_id` BIGINT UNSIGNED DEFAULT NULL,
  `revisado_por_id` BIGINT UNSIGNED DEFAULT NULL,
  `nota_revisao` TEXT DEFAULT NULL,
  `comunicado_id` BIGINT UNSIGNED DEFAULT NULL,
  `submetido_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `revisado_em` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
