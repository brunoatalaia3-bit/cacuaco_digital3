-- =====================================================================
-- BANCO DE DADOS: PORTAL MUNICIPAL DE CACUACO DIGITAL
-- 100% Compatível com MariaDB 10.x+, MySQL 5.7/8.0 e phpMyAdmin (InfinityFree)
-- Collation padrão: utf8mb4_unicode_ci (Compatível com todos os servidores MariaDB)
--
-- INSTRUÇÕES DE IMPORTAÇÃO NO INFINITYFREE:
-- 1. Acesse o painel da InfinityFree (Control Panel / vPanel).
-- 2. Vá em "MySQL Databases" e crie uma base de dados (ex: epiz_XXXXX_cacuaco).
-- 3. Clique em "phpMyAdmin" ao lado da base de dados criada.
-- 4. No phpMyAdmin, clique no nome do seu banco de dados na coluna esquerda.
-- 5. Clique na aba superior "Importar" ("Import").
-- 6. Selecione este ficheiro banco_de_dados.sql e clique no botão "Executar" ("Go").
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- ---------------------------------------------------------------------
-- 1. TABELA DE USUÁRIOS ADMINISTRATIVOS E PERMISSÕES (RBAC)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `usuarios_admin` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `nome` VARCHAR(150) NOT NULL,
    `email` VARCHAR(191) NOT NULL UNIQUE,
    `senha_hash` VARCHAR(255) NOT NULL,
    `cargo` VARCHAR(100) DEFAULT 'Técnico Administrativo',
    `nivel_acesso` ENUM('admin_geral', 'gestor_conteudo', 'gestor_direcao', 'atendimento', 'auditor') DEFAULT 'atendimento',
    `ativo` TINYINT(1) DEFAULT 1,
    `criado_em` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `ultimo_login` DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Credenciais de Acesso Inicial:
-- Senha padrão para todos os utilizadores de teste: admin123
INSERT INTO `usuarios_admin` (`nome`, `email`, `senha_hash`, `cargo`, `nivel_acesso`) 
VALUES 
('Administrador Geral', 'admin@cacuaco.gov.ao', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrador do Sistema', 'admin_geral'),
('Gestor de Conteúdo', 'conteudo@cacuaco.gov.ao', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Gabinete de Comunicação Social', 'gestor_conteudo'),
('Gestor da Educação', 'educacao@cacuaco.gov.ao', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Diretor Municipal da Educação', 'gestor_direcao'),
('Técnico de Atendimento', 'atendimento@cacuaco.gov.ao', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Atendimento ao Cidadão', 'atendimento')
ON DUPLICATE KEY UPDATE `id`=`id`;


-- ---------------------------------------------------------------------
-- 2. TABELA DE PROTOCOLOS, ATENDIMENTO E CMPC (PROTEÇÃO CIVIL)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `protocolos` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `numero_protocolo` VARCHAR(30) NOT NULL UNIQUE,
    `cidadao_nome` VARCHAR(150) NOT NULL,
    `cidadao_email` VARCHAR(150) DEFAULT NULL,
    `cidadao_telefone` VARCHAR(30) DEFAULT NULL,
    `bi` VARCHAR(30) DEFAULT NULL,
    `distrito` VARCHAR(100) NOT NULL DEFAULT 'Sede',
    `bairro` VARCHAR(100) DEFAULT 'Não especificado',
    `tipo_pedido` VARCHAR(50) NOT NULL DEFAULT 'Pedido de Informação',
    `categoria` VARCHAR(100) NOT NULL DEFAULT 'Geral',
    `prioridade` ENUM('Baixa', 'Média', 'Alta', 'Urgente') DEFAULT 'Média',
    `assunto` VARCHAR(255) NOT NULL,
    `descricao` TEXT NOT NULL,
    `estado` ENUM('Submetido', 'Em Análise', 'Em Processamento', 'Concluído', 'Arquivado') DEFAULT 'Submetido',
    `resposta_admin` TEXT DEFAULT NULL,
    `data_resposta` DATETIME DEFAULT NULL,
    `criado_em` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `atualizado_em` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_numero_protocolo` (`numero_protocolo`),
    INDEX `idx_bi` (`bi`),
    INDEX `idx_estado` (`estado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `protocolos` (`numero_protocolo`, `cidadao_nome`, `cidadao_telefone`, `bi`, `distrito`, `bairro`, `tipo_pedido`, `categoria`, `prioridade`, `assunto`, `descricao`, `estado`, `resposta_admin`) VALUES
('PROT-2026-100201', 'António Domingos', '923111222', '001234567LA032', 'Kicolo', 'Bairro Boavista', 'Pedido de Informação', 'Educação', 'Média', 'Vaga Escolar para Ensino Primário', 'Gostaria de saber o procedimento para matricular a minha filha de 7 anos na nova escola do Kicolo.', 'Concluído', 'Abertura das matrículas presenciais a partir de 15 de Agosto na secretaria da escola.'),
('CMPC-2026-900102', 'Maria Francisca', '912333444', '009876543LA042', 'Cacuaco Sede', 'Vila Sede', 'Ocorrência de Emergência', 'CMPC - Proteção Civil', 'Urgente', 'Acumulação de Água na Rua Principal', 'Solicitamos a intervenção da sucção de água pluvial após a chuva forte de ontem.', 'Em Análise', 'Equipa técnica do CMPC notificada e em deslocação ao local.');


-- ---------------------------------------------------------------------
-- 3. TABELA DE NOTÍCIAS E COMUNICADOS OFICIAIS
-- Nota: O campo `imagem` armazena exclusivamente o caminho relativo (ex: 'uploads/noticias/noticia_01.webp')
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `noticias` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `titulo` VARCHAR(255) NOT NULL,
    `resumo` VARCHAR(500) NOT NULL,
    `conteudo` MEDIUMTEXT NOT NULL,
    `categoria` VARCHAR(50) NOT NULL DEFAULT 'Geral',
    `imagem` MEDIUMTEXT DEFAULT NULL COMMENT 'Caminho relativo em uploads/ ou URL da imagem',
    `data_publicacao` DATE NOT NULL,
    `autor` VARCHAR(100) DEFAULT 'Gabinete de Comunicação Social',
    `destaque` TINYINT(1) DEFAULT 0,
    `criado_em` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_noticias_data` (`data_publicacao` DESC),
    INDEX `idx_noticias_categoria` (`categoria`),
    INDEX `idx_noticias_destaque` (`destaque`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO `noticias` (`id`, `titulo`, `resumo`, `conteudo`, `categoria`, `imagem`, `data_publicacao`, `autor`, `destaque`) VALUES
(1, 'Administração Municipal de Cacuaco Reforça Modernização dos Serviços e Atendimento ao Munícipe', 'O Administrador Municipal Fernando Francisco João e a sua equipa avaliaram as novas medidas de atendimento, requalificação de vias e proximidade comunitária nos distritos de Cacuaco.', 'O Administrador Municipal de Cacuaco, Fernando Francisco João, acompanhado pelos Administradores Adjuntos e directores municipais, realizou uma reunião de trabalho e visita técnica de acompanhamento aos serviços de atendimento ao público e infraestruturas prioritárias do município.\n\nDurante a jornada, foram avaliados os progressos nos canais de atendimento e encaminhamento de protocolos, a desburocratização de certidões e licenciamentos, bem como as intervenções em curso nas vias de acesso, iluminação pública e saneamento nos distritos urbanos de Cacuaco Sede, Kikolo e Mulenvos.\n\nA Administração Municipal de Cacuaco reafirma o compromisso com a transparência, rigor e proximidade a todos os cidadãos, incentivando o uso dos canais oficiais e digitais de informação.', 'Institucional', '/src/assets/images/adm_fernando_joao_1783077231745.webp', '2026-09-26', 'Gabinete de Comunicação Social e Imprensa', 1);


-- ---------------------------------------------------------------------
-- 4. TABELA DE CADASTRAMENTO COMERCIAL E INDUSTRIAL
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cadastramentos_comerciais` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `razao_social` VARCHAR(200) NOT NULL,
    `nome_comercial` VARCHAR(200) NOT NULL,
    `nif` VARCHAR(30) NOT NULL,
    `ramo_atividade` VARCHAR(100) NOT NULL,
    `distrito` VARCHAR(100) NOT NULL,
    `bairro` VARCHAR(100) NOT NULL,
    `endereco` TEXT NOT NULL,
    `telefone` VARCHAR(30) NOT NULL,
    `email` VARCHAR(150) DEFAULT NULL,
    `estado` ENUM('Pendente', 'Em Análise', 'Aprovado', 'Rejeitado') DEFAULT 'Pendente',
    `observacoes` TEXT DEFAULT NULL,
    `criado_em` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_cadastramento_nif` (`nif`),
    INDEX `idx_cadastramento_estado` (`estado`),
    INDEX `idx_cadastramento_criado` (`criado_em` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ---------------------------------------------------------------------
-- 5. TABELA DE AGENDAMENTOS DE ATENDIMENTO FÍSICO
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `agendamentos` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `nome_cidadao` VARCHAR(150) NOT NULL,
    `telefone` VARCHAR(30) NOT NULL,
    `email` VARCHAR(150) DEFAULT NULL,
    `bi` VARCHAR(30) NOT NULL,
    `departamento` VARCHAR(150) NOT NULL,
    `data_agendamento` DATE NOT NULL,
    `hora_agendamento` VARCHAR(20) NOT NULL,
    `assunto` TEXT NOT NULL,
    `estado` ENUM('Pendente', 'Confirmado', 'Concluído', 'Cancelado') DEFAULT 'Pendente',
    `criado_em` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_agendamentos_data` (`data_agendamento`),
    INDEX `idx_agendamentos_estado` (`estado`),
    INDEX `idx_agendamentos_bi` (`bi`),
    INDEX `idx_agendamentos_departamento` (`departamento`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ---------------------------------------------------------------------
-- 6. TABELA DE INSTITUIÇÕES E EQUIPAMENTOS MUNICIPAIS (ESCOLAS, SAÚDE, MERCADOS, ETC.)
-- Armazena a rede de instituições de Cacuaco com foto da fachada/estabelecimento (foto_url)
-- Aceita upload com conversão e otimização automática para WebP via GD
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `instituicoes` (
    `id` VARCHAR(100) NOT NULL PRIMARY KEY,
    `categoria` VARCHAR(50) NOT NULL COMMENT 'escola, hospital, centro_saude, posto_saude, cantina, mercado, armazem, loja, transporte, fiscalizacao, cooperativa, social, cultura, infraestruturas, igreja, pesca, ende, energia, outra',
    `nome` VARCHAR(255) NOT NULL,
    `sigla` VARCHAR(50) DEFAULT NULL,
    `tipo_gestao` ENUM('publica', 'comparticipada', 'privada', 'comunitaria') DEFAULT 'publica',
    `nivel_ensino_ou_especialidade` VARCHAR(255) DEFAULT NULL,
    `area_setorial` VARCHAR(100) DEFAULT NULL,
    `direcao_id` VARCHAR(50) DEFAULT NULL,
    `direcao_nome` VARCHAR(150) DEFAULT NULL,
    `protocolo_origem` VARCHAR(50) DEFAULT NULL,
    `distrito` VARCHAR(100) NOT NULL DEFAULT 'Sede',
    `bairro` VARCHAR(100) NOT NULL DEFAULT 'Vila Sede',
    `rua` VARCHAR(255) DEFAULT 'Avenida Principal',
    `responsavel_nome` VARCHAR(150) DEFAULT NULL,
    `responsavel_cargo` VARCHAR(100) DEFAULT NULL,
    `foto_director_url` MEDIUMTEXT DEFAULT NULL COMMENT 'URL ou caminho relativo da foto do Director/Responsável',
    `telefone` VARCHAR(50) DEFAULT NULL,
    `email` VARCHAR(150) DEFAULT NULL,
    `horario_atendimento` VARCHAR(150) DEFAULT NULL,
    `foto_url` MEDIUMTEXT DEFAULT NULL COMMENT 'URL, caminho relativo (/uploads/...) ou DataURL WebP da foto da fachada/instalação',
    `imagens_json` TEXT DEFAULT NULL COMMENT 'JSON array com fotos adicionais da infraestrutura',
    `cursos_servicos_json` TEXT DEFAULT NULL COMMENT 'JSON array com cursos ou serviços prestados',
    `infraestruturas_json` TEXT DEFAULT NULL COMMENT 'JSON array com salas, laboratórios, etc.',
    `capacidade_utentes` INT DEFAULT 0 COMMENT 'Capacidade prevista de alunos, utentes ou bancadas',
    `funcionarios_qtd` INT DEFAULT 0,
    `salas_leitos_qtd` INT DEFAULT 0,
    `status_operacional` ENUM('Ativa', 'Em Obras', 'Inativa') DEFAULT 'Ativa',
    `approval_status` ENUM('Rascunho', 'Pendente', 'Em_Revisao', 'Aprovado', 'Publicado', 'Rejeitado', 'Arquivado') DEFAULT 'Publicado',
    `submetido_por` VARCHAR(150) DEFAULT NULL,
    `aprovado_por` VARCHAR(150) DEFAULT NULL,
    `observacoes` TEXT DEFAULT NULL,
    `criado_em` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `atualizado_em` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_instituicoes_categoria` (`categoria`),
    INDEX `idx_instituicoes_distrito` (`distrito`),
    INDEX `idx_instituicoes_approval` (`approval_status`),
    INDEX `idx_instituicoes_direcao` (`direcao_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
