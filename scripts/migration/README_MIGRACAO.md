# Guia de Migração Controlada — Cacuaco Digital (React + PHP + MySQL v2)

## 1. Pré-requisitos e Proteção de Dados
1. Executar e validar um **backup completo recuperável** da base MySQL existente (conforme `sql/v2/README_INSTALACAO_E_BACKUP.md`) e uma exportação JSON de segurança do Firestore.
2. Importar a estrutura vazia `sql/v2/01..08` num ambiente de staging/AngoWeb e provisionar o primeiro `admin_geral` via CLI (`php api/v1/setup_admin_cli.php`).
3. Confirmar `GET /api/v1/health.php` com resposta `{ "success": true }`.

## 2. Exportar Fontes Atuais (Sem Apagar Nada)
- **Firestore:** exportar as coleções `usuarios`, `protocolos`, `instituicoes`, `noticias`, `eventos`, `cadastramentos_comerciais`, `comunicados_institucionais`, `configuracoes_site`, `hero_slides` para JSON.
- **Browser (`localStorage` + `IndexedDB`):** executar `scripts/migration/export_browser_storage.js` na consola DevTools (somente leitura; ignora tokens/sessões).
- **Anexos físicos:** guardar cópia dos ficheiros originais antes de qualquer upload para `UPLOAD_PUBLIC_DIR` / `UPLOAD_PRIVATE_DIR`.

## 3. Ensaio (`--dry-run`) e Reconciliação
```bash
node scripts/migration/migrate_to_mysql_v2.mjs \
  --firestore ./exports/firestore \
  --localstorage ./exports/browser_localstorage.json \
  --indexeddb ./exports/browser_indexeddb.json \
  --legacy-sql ./sql/banco_de_dados.sql \
  --out ./migration_output \
  --dry-run
```
Rever `reconciliacao_migracao.json` e `reconciliacao_migracao.md`:
- Resolver todos os **conflitos** (ex.: e-mails duplicados, múltiplos coordenadores na mesma instituição).
- Rever todos os itens em **precisa_revisao** (ex.: perfis/estados desconhecidos, anexos sem `dataUrl`).
- Só depois gerar o SQL idempotente com `--emit-sql`.

## 4. Transição Gradual por Módulo (Sem Corte Abrupto)
1. Catálogos (`direcoes`, `distritos`, `bairros`, `categorias_instituicao`)
2. Autenticação e utilizadores (`auth/*` — todas as contas migradas exigem redefinição segura de senha)
3. Configurações, carrossel, notícias, eventos, galeria e FAQs
4. Instituições e vínculo único 1:1 de coordenador
5. Protocolos, histórico e convocatórias
6. Cadastramentos comerciais, transportes e agendamentos
7. Comunicações internas, notificações e auditoria
8. Documentos e anexos (upload físico + validação de checksum SHA-256)

## 5. Ativar o Backend PHP no React
No build de staging/produção (`.env`):
```env
VITE_DATA_BACKEND=php
VITE_API_BASE_URL=/api/v1
```
Reconstruir com `npm run build`. Quando `VITE_DATA_BACKEND=php`:
- Nenhum listener `onSnapshot` do Firestore é aberto.
- Todas as chamadas dos módulos migrados passam por `src/services/phpApiClient.ts`.
- O login usa exclusivamente `POST /api/v1/auth/login.php` (sem fallback local inseguro).

## 6. Critérios Obrigatórios Antes de Desativar o Firebase
1. Todos os módulos migrados e validados em staging.
2. Zero componentes com dependência ativa de Firestore.
3. Zero listeners `onSnapshot` abertos em runtime.
4. Contagens e relações reconciliadas com o relatório.
5. Autenticação e RBAC confirmados no servidor PHP.
6. Ficheiros/anexos íntegros e acessíveis por UUID com verificação de permissão.
7. Testes E2E (PC e telemóvel) aprovados.
8. Backup recuperável confirmado.
9. Autorização explícita para desativar/arquivar o projeto Firebase.
