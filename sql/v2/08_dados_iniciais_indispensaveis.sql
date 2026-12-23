-- =====================================================================
-- CACUACO DIGITAL — ETAPA 08: DADOS INICIAIS INDISPENSÁVEIS (IDEMPOTENTE)
-- Sem credenciais de demonstração / sem senhas fixas.
-- Provisionar o primeiro admin_geral via: php api/v1/setup_admin_cli.php
-- =====================================================================

INSERT INTO `perfis_acesso` (`codigo`, `nome`, `descricao`, `ambito_padrao`, `nivel_hierarquia`) VALUES
  ('admin_geral',             'Administrador Geral',         'Controlo integral do sistema, RBAC e auditoria',               'municipio',   1),
  ('admin_tecnico',           'Administrador Técnico',       'Suporte técnico e manutenção cadastral',                       'municipio',   2),
  ('secretaria_geral',        'Secretaria Geral',            'Receção, triagem, despacho e expedição de protocolos e SMS',   'municipio',   2),
  ('admin_plataforma',        'Administrador da Plataforma', 'Gestão e publicação de conteúdos do portal',                   'municipio',   3),
  ('gestor_direcao',          'Gestor de Direção',           'Gestão dos dados, protocolos e instituições da sua direção',   'direcao',     4),
  ('coordenador_instituicao', 'Coordenador de Instituição',  'Responsável único pela gestão e comunicação da sua instituição','instituicao', 5)
ON DUPLICATE KEY UPDATE
  `nome` = VALUES(`nome`),
  `descricao` = VALUES(`descricao`),
  `ambito_padrao` = VALUES(`ambito_padrao`),
  `nivel_hierarquia` = VALUES(`nivel_hierarquia`);

INSERT INTO `modulos_sistema` (`codigo`, `nome`, `grupo`) VALUES
  ('protocolos',     'Protocolos e Atendimento',    'atendimento'),
  ('cadastramentos', 'Cadastramento Comercial',     'economia'),
  ('transportes',    'Pedidos de Transporte',       'transportes'),
  ('instituicoes',   'Instituições e Equipamentos', 'estrutura'),
  ('direcoes',       'Direções Municipais',         'estrutura'),
  ('comunicacoes',   'Comunicações e SMS Internas', 'comunicacao'),
  ('noticias',       'Notícias Oficiais',           'portal'),
  ('eventos',        'Eventos e Agenda',            'portal'),
  ('galeria',        'Galeria Municipal',           'portal'),
  ('configuracoes',  'Configurações e Portal',      'sistema'),
  ('utilizadores',   'Utilizadores e Permissões',   'sistema'),
  ('auditoria',      'Auditoria e Registos',        'sistema'),
  ('documentos',     'Documentos e Anexos',         'sistema')
ON DUPLICATE KEY UPDATE
  `nome` = VALUES(`nome`),
  `grupo` = VALUES(`grupo`);

-- Exatas 12 direções de LISTA_DIRECOES_MUNICIPAIS (src/utils/rbac.ts)
INSERT INTO `direcoes` (`codigo`, `slug`, `nome`, `descricao`, `ordem`) VALUES
  ('educacao',      'educacao',        'Educação',                                  'Ensino primário, secundário, técnico e rede escolar', 1),
  ('saude',         'saude',           'Saúde',                                     'Hospitais, centros de saúde e vigilância sanitária', 2),
  ('transportes',   'transportes',     'Transportes, Tráfego e Mobilidade',         'Trânsito, transportes públicos e táxis', 3),
  ('promocao',      'promocao',        'Promoção Económica e Desenvolvimento',      'Comércio, mercados e feiras municipais', 4),
  ('fiscalizacao',  'fiscalizacao',    'Fiscalização e Segurança Comunitária',      'Posturas municipais, fiscalização comercial e de obras', 5),
  ('agricultura',   'agricultura',     'Agricultura, Pecuária e Pescas',            'Fomento agrícola, pecuário e extensão rural', 6),
  ('social',        'social',          'Ação Social e Solidariedade',               'Orfanatos, lares, apoio comunitário e assistência social', 7),
  ('cultura',       'cultura',         'Cultura, Turismo, Juventude e Desportos',   'Clubes desportivos, centros culturais, turismo e juventude', 8),
  ('ambiente',      'ambiente',        'Ambiente, Gestão de Resíduos e Saneamento', 'Limpeza urbana e saneamento básico', 9),
  ('obras',         'infraestruturas', 'Infraestruturas, Urbanismo e Habitação',    'Obras públicas, loteamentos e ordenamento', 10),
  ('energia',       'energia',         'Energia e Águas',                           'Articulação de redes de energia e abastecimento de água', 11),
  ('comunicacao',   'comunicacao',     'Comunicação Social e Imprensa',             'Portal municipal, notícias e relações públicas', 12)
ON DUPLICATE KEY UPDATE
  `nome` = VALUES(`nome`),
  `descricao` = VALUES(`descricao`),
  `ordem` = VALUES(`ordem`);

-- Matriz base de permissões por perfil (idempotente via UNIQUE perfil_id, modulo_id, acao)
-- admin_geral: todas as ações em todos os módulos
INSERT INTO `perfil_permissoes` (`perfil_id`, `modulo_id`, `acao`, `permitido`)
SELECT p.id, m.id, a.acao, 1
FROM `perfis_acesso` p
CROSS JOIN `modulos_sistema` m
CROSS JOIN (
  SELECT 'visualizar' AS acao UNION ALL SELECT 'criar' UNION ALL SELECT 'editar'
  UNION ALL SELECT 'eliminar' UNION ALL SELECT 'aprovar' UNION ALL SELECT 'administrar'
  UNION ALL SELECT 'despachar'
) a
WHERE p.codigo = 'admin_geral'
ON DUPLICATE KEY UPDATE `permitido` = VALUES(`permitido`);

-- admin_tecnico: visualizar/criar/editar nos módulos operacionais e estrutura
INSERT INTO `perfil_permissoes` (`perfil_id`, `modulo_id`, `acao`, `permitido`)
SELECT p.id, m.id, a.acao, 1
FROM `perfis_acesso` p
JOIN `modulos_sistema` m ON m.codigo IN ('protocolos','cadastramentos','transportes','instituicoes','direcoes','comunicacoes','documentos','auditoria')
CROSS JOIN (SELECT 'visualizar' AS acao UNION ALL SELECT 'criar' UNION ALL SELECT 'editar') a
WHERE p.codigo = 'admin_tecnico'
ON DUPLICATE KEY UPDATE `permitido` = VALUES(`permitido`);

-- secretaria_geral: protocolos, comunicacoes, documentos, instituicoes (consulta), cadastramentos, transportes
INSERT INTO `perfil_permissoes` (`perfil_id`, `modulo_id`, `acao`, `permitido`)
SELECT p.id, m.id, a.acao, 1
FROM `perfis_acesso` p
JOIN `modulos_sistema` m ON m.codigo IN ('protocolos','comunicacoes','documentos','cadastramentos','transportes')
CROSS JOIN (SELECT 'visualizar' AS acao UNION ALL SELECT 'criar' UNION ALL SELECT 'editar' UNION ALL SELECT 'despachar') a
WHERE p.codigo = 'secretaria_geral'
ON DUPLICATE KEY UPDATE `permitido` = VALUES(`permitido`);

INSERT INTO `perfil_permissoes` (`perfil_id`, `modulo_id`, `acao`, `permitido`)
SELECT p.id, m.id, 'visualizar', 1
FROM `perfis_acesso` p
JOIN `modulos_sistema` m ON m.codigo IN ('instituicoes','direcoes')
WHERE p.codigo = 'secretaria_geral'
ON DUPLICATE KEY UPDATE `permitido` = VALUES(`permitido`);

-- admin_plataforma: portal público e moderação editorial
INSERT INTO `perfil_permissoes` (`perfil_id`, `modulo_id`, `acao`, `permitido`)
SELECT p.id, m.id, a.acao, 1
FROM `perfis_acesso` p
JOIN `modulos_sistema` m ON m.codigo IN ('noticias','eventos','galeria','configuracoes','documentos')
CROSS JOIN (SELECT 'visualizar' AS acao UNION ALL SELECT 'criar' UNION ALL SELECT 'editar' UNION ALL SELECT 'eliminar' UNION ALL SELECT 'aprovar') a
WHERE p.codigo = 'admin_plataforma'
ON DUPLICATE KEY UPDATE `permitido` = VALUES(`permitido`);

-- gestor_direcao: gestão da sua direção (âmbito aplicado pelo backend PHP)
INSERT INTO `perfil_permissoes` (`perfil_id`, `modulo_id`, `acao`, `permitido`)
SELECT p.id, m.id, a.acao, 1
FROM `perfis_acesso` p
JOIN `modulos_sistema` m ON m.codigo IN ('protocolos','instituicoes','comunicacoes','cadastramentos','transportes','documentos','noticias','eventos','galeria')
CROSS JOIN (SELECT 'visualizar' AS acao UNION ALL SELECT 'criar' UNION ALL SELECT 'editar' UNION ALL SELECT 'despachar' UNION ALL SELECT 'aprovar') a
WHERE p.codigo = 'gestor_direcao'
ON DUPLICATE KEY UPDATE `permitido` = VALUES(`permitido`);

-- coordenador_instituicao: gestão e comunicação da sua única instituição (âmbito aplicado pelo backend PHP)
INSERT INTO `perfil_permissoes` (`perfil_id`, `modulo_id`, `acao`, `permitido`)
SELECT p.id, m.id, a.acao, 1
FROM `perfis_acesso` p
JOIN `modulos_sistema` m ON m.codigo IN ('protocolos','instituicoes','comunicacoes','documentos','eventos','galeria')
CROSS JOIN (SELECT 'visualizar' AS acao UNION ALL SELECT 'criar' UNION ALL SELECT 'editar') a
WHERE p.codigo = 'coordenador_instituicao'
ON DUPLICATE KEY UPDATE `permitido` = VALUES(`permitido`);
