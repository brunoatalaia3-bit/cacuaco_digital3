-- =====================================================================
-- CACUACO DIGITAL — ETAPA 06: HISTÓRICO, AUDITORIA E NOTIFICAÇÕES (3 TABELAS)
-- Dependência: executar após 05_tabelas_relacionamento.sql
-- =====================================================================

CREATE TABLE IF NOT EXISTS `protocolo_historico` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `protocolo_id` BIGINT UNSIGNED NOT NULL,
  `acao` VARCHAR(60) NOT NULL,
  `estado_anterior` VARCHAR(40) DEFAULT NULL,
  `estado_novo` VARCHAR(40) DEFAULT NULL,
  `direcao_origem_id` BIGINT UNSIGNED DEFAULT NULL,
  `direcao_destino_id` BIGINT UNSIGNED DEFAULT NULL,
  `utilizador_id` BIGINT UNSIGNED DEFAULT NULL,
  `nota` TEXT DEFAULT NULL,
  `visivel_cidadao` TINYINT(1) NOT NULL DEFAULT 0,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auditoria_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilizador_id` BIGINT UNSIGNED DEFAULT NULL,
  `acao` VARCHAR(80) NOT NULL,
  `modulo` VARCHAR(80) NOT NULL,
  `entidade_tipo` VARCHAR(80) DEFAULT NULL,
  `entidade_id` BIGINT UNSIGNED DEFAULT NULL,
  `resumo` VARCHAR(500) NOT NULL,
  `detalhe_anterior` LONGTEXT DEFAULT NULL,
  `detalhe_novo` LONGTEXT DEFAULT NULL,
  `ip_origem` VARCHAR(45) DEFAULT NULL,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notificacoes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `utilizador_id` BIGINT UNSIGNED DEFAULT NULL,
  `direcao_id` BIGINT UNSIGNED DEFAULT NULL,
  `perfil_id` BIGINT UNSIGNED DEFAULT NULL,
  `titulo` VARCHAR(160) NOT NULL,
  `mensagem` VARCHAR(500) NOT NULL,
  `nivel` ENUM('info','sucesso','aviso','critico') NOT NULL DEFAULT 'info',
  `entidade_tipo` VARCHAR(60) DEFAULT NULL,
  `entidade_id` BIGINT UNSIGNED DEFAULT NULL,
  `lida` TINYINT(1) NOT NULL DEFAULT 0,
  `lida_em` DATETIME DEFAULT NULL,
  `criado_em` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
