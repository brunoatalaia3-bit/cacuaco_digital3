# Guia de Backup, Restauração e Instalação — MySQL v2 (Cacuaco Digital)

> **Regra obrigatória:** execute primeiro numa base de dados de **teste/staging**. Nunca sobrescreva a base de produção nem execute `DROP`/`TRUNCATE`.

## 1. Plano de Backup (Antes de qualquer operação real)

### Via CLI (`mysqldump`)
```bash
# Backup completo da base atual (estrutura + dados + rotinas)
mysqldump --single-transaction --routines --triggers --default-character-set=utf8mb4 \
  -h "$DB_HOST" -u "$DB_USER" -p "$DB_NAME" > "backup_cacuaco_$(date +%Y%m%d_%H%M%S).sql"

# Validar ficheiro gerado (não vazio e contém dump completo)
tail -n 5 backup_cacuaco_*.sql
```

### Via phpMyAdmin (AngoWeb / cPanel)
1. Aceda ao phpMyAdmin → selecione a base atual.
2. Separador **Exportar** → Método **Personalizado** → formato **SQL**, UTF-8, incluir estrutura e dados, adicionar `CREATE TABLE IF NOT EXISTS`.
3. Guarde o ficheiro `.sql` fora da pasta pública do servidor e numa cópia offline.

### Teste de Restauração (obrigatório antes da produção)
1. Crie uma base temporária `cacuaco_restore_test`.
2. Importe o backup para essa base temporária.
3. Confirme contagem de registos por tabela:
   ```sql
   SELECT table_name, table_rows
   FROM information_schema.tables
   WHERE table_schema = 'cacuaco_restore_test';
   ```

## 2. Ordem de Instalação dos Scripts SQL v2 (base nova/vazia)

1. `01_criar_configurar_bd.sql` *(em alojamento partilhado, crie a BD pelo painel e execute `USE` + `SET`)*
2. `02_tabelas_centrais.sql` (6 tabelas)
3. `03_tabelas_institucionais_admin.sql` (13 tabelas)
4. `04_tabelas_modulos_municipais.sql` (18 tabelas)
5. `05_tabelas_relacionamento.sql` (8 tabelas)
6. `06_tabelas_historico_auditoria_notificacoes.sql` (3 tabelas)
7. `07_indices_restricoes_fks.sql` (índices + FKs sem desligar `FOREIGN_KEY_CHECKS`)
8. `08_dados_iniciais_indispensaveis.sql` (6 perfis, 13 módulos, 12 direções e matriz `perfil_permissoes`)

## 3. Criação do Primeiro Administrador (Sem Senha Fixa)

Execute exclusivamente por linha de comando (SSH/terminal):
```bash
php api/v1/setup_admin_cli.php
```
O script recusa execução via HTTP e grava a palavra-passe apenas como hash seguro (`password_hash`).
