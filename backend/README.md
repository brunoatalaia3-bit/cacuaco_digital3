# Portal Oficial da Administração Municipal de Cacuaco (PHP + MySQL)

Este repositório contém a versão completa em **PHP Nativo + MySQL**, pronta para ser hospedada diretamente no **InfinityFree**, **AlwaysData**, **cPanel**, **Hostinger** ou qualquer servidor Apache/LiteSpeed com suporte a PHP 8.x e MySQL/MariaDB.

---

## 📁 Estrutura de Ficheiros Pronta para Hospedagem (htdocs)

```text
/ (Carregar para a pasta htdocs do InfinityFree)
├── index.php                 # Página Inicial (Destaques, Notícias, Pesquisa Rápida)
├── sobre.php                 # História e Divisão Territorial (Kicolo, Sede, Funda, Sequele, Mulenvos)
├── administracao.php         # Estrutura Orgânica e Direções Municipais
├── contactos.php             # Submissão de Protocolos, Consulta por BI/Código e Agendamentos
├── cmpc.php                  # Proteção Civil (Alertas de Cheias e Envio de Ocorrências)
├── servicos.php              # Catálogo de Serviços e Cadastramento Comercial
├── noticias.php              # Lista Geral de Notícias por Categoria
├── noticia_detalhe.php       # Leitura da Notícia em Detalhe
├── .htaccess                 # Configuração de UTF-8 e Segurança Apache
│
├── config/
│   └── database.php          # Configuração PDO de Conexão à Base de Dados MySQL
│
├── includes/
│   ├── auth.php              # Gerenciador de Sessões e Permissões (RBAC)
│   ├── header.php            # Cabeçalho Unificado e Barra Superior de Governo
│   └── footer.php            # Rodapé Institucional
│
├── admin/                    # Área Restrita / Painel Administrativo
│   ├── login.php             # Autenticação de Funcionários
│   ├── logout.php            # Encerramento de Sessão
│   ├── index.php             # Dashboard com Estatísticas Municipais
│   ├── protocolos.php        # Gestão e Resposta de Protocolos e Alertas CMPC
│   ├── noticias.php          # Publicar, Editar e Apagar Notícias
│   ├── agendamentos.php      # Confirmar e Gerir Atendimentos Presenciais
│   ├── cadastramentos.php    # Análise e Aprovação de Negócios/NIF
│   └── usuarios.php          # Gestão de Utilizadores e Níveis de Permissão
│
└── sql/
    └── banco_de_dados.sql    # Script SQL Completo para Importação no phpMyAdmin
```

---

## 🚀 Passo a Passo para Hospedar no InfinityFree

### 1. Criar a Base de Dados no InfinityFree
1. Aceda ao painel de controlo do **InfinityFree** (Control Panel / VistaPanel).
2. Clique em **MySQL Databases**.
3. Crie uma nova base de dados (exemplo: `if0_12345678_cacuaco`).
4. Anote os dados gerados:
   - **MySQL Hostname** (exemplo: `sql123.infinityfree.com`)
   - **MySQL Username** (exemplo: `if0_12345678`)
   - **MySQL Password** (A sua palavra-passe da conta de hospedagem)
   - **MySQL Database Name** (exemplo: `if0_12345678_cacuaco`)

---

### 2. Importar as Tabelas no phpMyAdmin
1. No painel do InfinityFree, clique em **phpMyAdmin** ao lado da base de dados criada.
2. Clique na aba **Importar** (Import).
3. Selecione o ficheiro `sql/banco_de_dados.sql` deste projeto.
4. Clique em **Executar** (Go).

---

### 3. Configurar a Conexão no Ficheiro `config/database.php`
Abra o ficheiro `config/database.php` e atualize as linhas das credenciais com os dados anotados no Passo 1:

```php
define('DB_HOST', 'sql123.infinityfree.com'); // O seu MySQL Hostname
define('DB_NAME', 'if0_12345678_cacuaco');      // O nome da sua DB
define('DB_USER', 'if0_12345678');           // O seu MySQL Username
define('DB_PASS', 'SuaSenhaAqui');           // A sua palavra-passe
```

---

### 4. Enviar os Ficheiros via FTP / File Manager
1. Abra o **Online File Manager** do InfinityFree ou utilize o **FileZilla**.
2. Abra a pasta `htdocs`.
3. Envie todos os ficheiros PHP, a pasta `config`, `includes`, `admin` e o ficheiro `.htaccess` para dentro da pasta `htdocs`.

---

## 🔐 Credenciais Padrão da Área Restrita / Painel Admin

- **URL de Acesso:** `http://seu-dominio.infinityfreeapp.com/admin/login.php`
- **E-mail:** `admin@cacuaco.gov.ao`
- **Palavra-passe Inicial:** `admin123`
- **Nível de Acesso:** `admin_geral` (Permissão Total para criar outros utilizadores, responder a protocolos e publicar notícias).

---

## 🔑 Níveis de Acesso e Permissões (RBAC)

1. **admin_geral**: Acesso irrestrito a todas as áreas, incluindo a gestão de contas de utilizadores e atribuição de permissões.
2. **gestor_direcao**: Pode gerir Notícias, Agendamentos e Cadastramentos Comerciais.
3. **atendimento**: Pode visualizar e dar resposta aos Protocolos dos cidadãos e Alertas do CMPC.
4. **auditor**: Acesso de leitura para fiscalização de registos e relatórios.

---

## 🛡️ Permissões de Ficheiros no Servidor (CHMOD)
No InfinityFree / Apache:
- **Pastas/Diretórios:** `755`
- **Ficheiros PHP:** `644`
