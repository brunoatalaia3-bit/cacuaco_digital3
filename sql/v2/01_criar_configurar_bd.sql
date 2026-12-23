-- =====================================================================
-- CACUACO DIGITAL — ETAPA 01: CRIAÇÃO E CONFIGURAÇÃO DA BASE DE DADOS
-- Compatível com MySQL 5.7+ / MySQL 8.0+ / MariaDB 10.2+ (InnoDB)
--
-- ATENÇÃO (alojamentos partilhados AngoWeb / cPanel / InfinityFree):
-- Se o utilizador MySQL não possuir privilégio CREATE DATABASE,
-- crie a base pelo painel de controlo e execute apenas USE + SET.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `cacuaco_digital`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `cacuaco_digital`;

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET time_zone = '+00:00';
SET sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';
