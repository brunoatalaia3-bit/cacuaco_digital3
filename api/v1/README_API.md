# API PHP v1 — Cacuaco Digital (Arquitetura MySQL v2)

Camada oficial de acesso a dados em PHP + PDO (MySQL/MariaDB, `InnoDB`, `utf8mb4_unicode_ci`, `ERRMODE_EXCEPTION`, `EMULATE_PREPARES = false`).

> **Nota de transição:** Nesta etapa (Parte III — Primeira Metade), a API `/api/v1/` encontra-se preparada de forma isolada. O frontend React continua temporariamente ligado ao Firebase até autorização expressa para a Segunda Metade da Parte III.

## 1. Configuração e Segurança

- Variáveis lidas por `api/v1/config.php` via ambiente (`.env` / servidor) ou ficheiro local ignorado `api/v1/config.local.php`:
  - `APP_ENV`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `CORS_ALLOWED_ORIGINS`, `UPLOAD_PUBLIC_DIR`, `UPLOAD_PRIVATE_DIR`.
- Sem driver simulado (`ResilientMockPDO` removido).
- Sem credenciais fixas ou senhas de demonstração.
- Provisionamento inicial do primeiro `admin_geral` exclusivamente via CLI:
  ```bash
  php api/v1/setup_admin_cli.php
  ```
- CORS estrito por lista branca (`CORS_ALLOWED_ORIGINS`), sem wildcard `*`.
- Sessões persistidas em `utilizador_sessoes` com hash SHA-256 do token Bearer (`Authorization: Bearer <token>`).
- Regra de teto de permissões: `utilizador_permissoes_override` apenas revoga (`permitido = 0`), nunca concede acima de `perfil_permissoes`.
- Todas as datas e horas são armazenadas e devolvidas em **UTC**.

## 2. Formato Uniforme de Resposta

```json
{
  "success": true,
  "message": "Mensagem descritiva.",
  "data": {},
  "timestamp": "2026-12-22T22:00:00+00:00",
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 120
  }
}
```

Códigos HTTP principais: `200`, `201`, `400`, `401`, `403`, `404`, `405`, `409`, `413`, `415`, `422`, `500`.

## 3. Catálogo de Endpoints

### Sistema
| Endpoint | Método | Permissão | Descrição |
| --- | --- | --- | --- |
| `/api/v1/health.php` | `GET` | Público | Verifica disponibilidade da API e ligação PDO real à base de dados. |
| `/api/v1/setup_admin_cli.php` | CLI | Apenas CLI (HTTP 403) | Cria o primeiro `admin_geral` se ainda não existir nenhum. |

### Autenticação e Utilizadores
| Endpoint | Método | Permissão | Parâmetros principais | Descrição |
| --- | --- | --- | --- | --- |
| `/api/v1/auth/login.php` | `POST` | Público | `email` ou `username`, `senha` | Valida `password_verify`, cria sessão SHA-256 em `utilizador_sessoes`. |
| `/api/v1/auth/logout.php` | `POST` | Autenticado | Bearer token | Revoga a sessão atual. |
| `/api/v1/auth/me.php` | `GET` | Autenticado | Bearer token | Devolve utilizador atual, âmbito, instituição coordenada e matriz efetiva de permissões. |
| `/api/v1/auth/alterar_senha.php` | `POST` | Autenticado | `senha_atual`, `nova_senha` | Atualiza hash, limpa `must_change_password` e revoga outras sessões. |
| `/api/v1/auth/listar.php` | `GET` | `utilizadores:visualizar` | `page`, `limit`, `search`, `perfil`, `estado` | Lista utilizadores sem expor `senha_hash`. |
| `/api/v1/auth/criar.php` | `POST` | `utilizadores:criar` | `nome_completo`, `email`, `perfil_codigo`, `senha` (mín. 10 chars), âmbito | Cria utilizador com validação de perfil/âmbito e auditoria. |
| `/api/v1/auth/editar.php` | `POST`/`PUT`/`PATCH` | `utilizadores:editar` | `id`, campos editáveis, `estado` | Atualiza perfil, âmbito, estado e revoga sessões se suspenso/inativo. |
| `/api/v1/auth/eliminar.php` | `POST`/`DELETE` | `utilizadores:eliminar` | `id` | Soft delete (`eliminado_em`) e revogação de sessões. |

### Protocolos
| Endpoint | Método | Permissão | Parâmetros principais | Descrição |
| --- | --- | --- | --- | --- |
| `/api/v1/protocolos/listar.php` | `GET` | `protocolos:visualizar` | `page`, `limit`, `estado`, `direcao_id`, `search` | Listagem paginada respeitando âmbito (município/direção/instituição). |
| `/api/v1/protocolos/detalhe.php` | `GET` | Público (com verificação) ou `protocolos:visualizar` | Autenticado: `id`/`numero`; Público: `numero` + `bi`/`telefone` | Consulta detalhe e histórico visível ao cidadão sem expor dados privados. |
| `/api/v1/protocolos/criar.php` | `POST` | Público (portal) ou autenticado | `tipo_servico`, `assunto`, `descricao`, `requerente_nome`, contacto, território | Cria protocolo no estado canónico `recebido`, grava histórico inicial e notifica Secretaria Geral. |
| `/api/v1/protocolos/editar.php` | `POST`/`PUT`/`PATCH` | `protocolos:editar` / `despachar` | `id`, `estado`, `direcao_atual_id`, `nota`, `resposta_final` | Valida matriz de transições, grava `protocolo_historico`, auditoria e notificação. |
| `/api/v1/protocolos/eliminar.php` | `POST`/`DELETE` | `protocolos:eliminar` | `id` | Soft delete (`eliminado_em`) com registo em auditoria. |

### Instituições
| Endpoint | Método | Permissão | Parâmetros principais | Descrição |
| --- | --- | --- | --- | --- |
| `/api/v1/instituicoes/listar.php` | `GET` | Público (apenas aprovadas/ativas) ou autenticado | `page`, `limit`, `direcao_id`, `distrito_id`, `search` | Lista instituições com detalhes de educação/saúde e coordenador ativo. |
| `/api/v1/instituicoes/criar.php` | `POST` | `instituicoes:criar` | `nome`, `direcao_id`, `categoria_id`, território, detalhes | Valida território e exige aprovação para perfis sem `instituicoes:aprovar`. |
| `/api/v1/instituicoes/editar.php` | `POST`/`PUT`/`PATCH` | `instituicoes:editar` | `id`, campos editáveis | Atualiza dados respeitando âmbito da direção/instituição. |
| `/api/v1/instituicoes/eliminar.php` | `POST`/`DELETE` | `instituicoes:eliminar` | `id` | Soft delete e limpeza atómica de `instituicao_coordenador_ativo`. |
| `/api/v1/instituicoes/atribuir_coordenador.php` | `POST` | `instituicoes:administrar` ou `aprovar` | `instituicao_id`, `utilizador_id` | Garante relação 1:1 atómica em `instituicao_coordenador_ativo`. |

### Notícias e Eventos
| Endpoint | Método | Permissão | Parâmetros principais | Descrição |
| --- | --- | --- | --- | --- |
| `/api/v1/noticias/listar.php` | `GET` | Público (publicadas) ou autenticado | `page`, `limit`, `categoria`, `estado`, `search` | Lista notícias. |
| `/api/v1/noticias/criar.php` | `POST` | `noticias:criar` | `titulo`, `resumo`, `conteudo`, `categoria`, `estado` | Cria notícia com slug único; publicação direta exige `noticias:aprovar`. |
| `/api/v1/noticias/editar.php` | `POST`/`PUT`/`PATCH` | `noticias:editar` | `id`, campos editáveis | Atualiza notícia respeitando fluxo editorial. |
| `/api/v1/noticias/eliminar.php` | `POST`/`DELETE` | `noticias:eliminar` | `id` | Soft delete (`eliminado_em`). |
| `/api/v1/eventos/listar.php` | `GET` | Público (publicados) ou autenticado | `page`, `limit`, `categoria`, `estado` | Lista eventos municipais. |
| `/api/v1/eventos/criar.php` | `POST` | `eventos:criar` | `titulo`, `descricao`, `data_evento`, `local_evento` | Cria evento; publicação direta exige `eventos:aprovar`. |
| `/api/v1/eventos/editar.php` | `POST`/`PUT`/`PATCH` | `eventos:editar` | `id`, campos editáveis | Atualiza evento. |
| `/api/v1/eventos/eliminar.php` | `POST`/`DELETE` | `eventos:eliminar` | `id` | Soft delete (`eliminado_em`). |

### Comunicações Internas
| Endpoint | Método | Permissão | Parâmetros principais | Descrição |
| --- | --- | --- | --- | --- |
| `/api/v1/comunicados/listar.php` | `GET` | `comunicacoes:visualizar` | `page`, `limit`, `caixa` | Lista comunicados remetidos ou destinados ao utilizador/direção/instituição. |
| `/api/v1/comunicados/criar.php` | `POST` | `comunicacoes:criar` | `assunto`, `mensagem`, `destinatarios[]` | Cria comunicado e respetivos registos em `comunicado_destinatarios` + notificações. |
| `/api/v1/comunicados/marcar_lido.php` | `POST`/`PATCH` | `comunicacoes:visualizar` | `destinatario_id`, `estado_leitura` (`lido`/`arquivado`) | Marca leitura ou arquivamento no vínculo do destinatário. |

### Cadastramento Comercial
| Endpoint | Método | Permissão | Parâmetros principais | Descrição |
| --- | --- | --- | --- | --- |
| `/api/v1/cadastramentos/listar.php` | `GET` | `cadastramentos:visualizar` | `page`, `limit`, `search` | Lista cadastramentos comerciais ativos com distrito e bairro. |
| `/api/v1/cadastramentos/criar.php` | `POST` | `cadastramentos:criar` | `nome_comercial`, `tipo_estabelecimento`, `ramo_atividade`, território | Cria registo de cadastramento comercial. |
| `/api/v1/cadastramentos/editar.php` | `POST`/`PUT`/`PATCH` | `cadastramentos:editar` | `id`, campos, `alvara_status`, `estado_validacao`, `taxa_mensal_kz` | Atualiza e valida alvará/processo com auditoria. |
| `/api/v1/cadastramentos/eliminar.php` | `POST`/`DELETE` | `cadastramentos:eliminar` | `id` | Soft delete (`eliminado_em`) com auditoria. |

### Documentos e Anexos
| Endpoint | Método | Permissão | Parâmetros principais | Descrição |
| --- | --- | --- | --- | --- |
| `/api/v1/documentos/listar.php` | `GET` | `documentos:visualizar` | `categoria_doc`, `visibilidade`, `entidade_tipo`, `entidade_id` | Lista metadados e URLs de download respeitando visibilidade. |
| `/api/v1/documentos/upload.php` | `POST` (multipart) | `documentos:criar` | `ficheiro`, `visibilidade`, `categoria_doc`, `entidade_tipo`, `entidade_id` | Valida MIME real (`finfo`), tamanho, renomeia com UUID, confina caminho e grava metadados + vínculo opcional. |
| `/api/v1/documentos/download.php` | `GET` | Público (se `visibilidade=publico`) ou `documentos:visualizar` | `uuid` | Verifica permissão e confinamento de caminho antes de servir o ficheiro com `nosniff`. |

### Configurações, Notificações e Auditoria
| Endpoint | Método | Permissão | Parâmetros principais | Descrição |
| --- | --- | --- | --- | --- |
| `/api/v1/configuracoes/listar.php` | `GET` | Público (apenas `publica=1`) ou `configuracoes:visualizar` | `grupo` | Lista definições do sistema/portal. |
| `/api/v1/configuracoes/salvar.php` | `POST`/`PUT` | `configuracoes:administrar` | `grupo`, `chave`, `valor`, `tipo_valor`, `publica` | Cria ou atualiza configuração com validação de tipo e auditoria. |
| `/api/v1/notificacoes/listar.php` | `GET` | Autenticado | `page`, `limit`, `nao_lidas` | Lista notificações do utilizador/direção/perfil e total de não lidas. |
| `/api/v1/notificacoes/marcar_lida.php` | `POST`/`PATCH` | Autenticado | `id` ou `marcar_todas: true` | Marca notificação(ões) do próprio âmbito como lida(s). |
| `/api/v1/auditoria/listar.php` | `GET` | `auditoria:visualizar` | `page`, `limit`, `modulo`, `acao`, `utilizador_id`, `data_inicio`, `data_fim` | Consulta paginada e somente leitura de `auditoria_logs`. |

### Catálogos, Estatísticas, Carrossel, Agenda, Transportes, Galeria e FAQs
| Endpoint | Método | Permissão | Descrição |
| --- | --- | --- | --- |
| `/api/v1/estatisticas.php` | `GET` | Público (métricas extra se autenticado) | Contadores agregados reais do MySQL v2. |
| `/api/v1/direcoes/listar.php` | `GET` | Público | Lista 12 direções, categorias de instituição, distritos e bairros ativos. |
| `/api/v1/carrossel/listar.php` | `GET` | Público (ativos) ou autenticado | Lista slides do carrossel principal. |
| `/api/v1/carrossel/salvar.php` | `POST`/`PUT` | `configuracoes:criar`/`editar` | Cria ou atualiza slide do carrossel com auditoria. |
| `/api/v1/carrossel/eliminar.php` | `POST`/`DELETE` | `configuracoes:editar`/`eliminar` | Desativa logicamente o slide (`ativo = 0`). |
| `/api/v1/comunicados/eliminar.php` | `POST`/`DELETE` | `comunicacoes:eliminar` | Soft delete de comunicado interno. |
| `/api/v1/agendamentos/listar.php` | `GET` | `protocolos:visualizar` | Lista agendamentos respeitando âmbito da direção. |
| `/api/v1/agendamentos/criar.php` | `POST` | Público | Regista agendamento presencial e notifica direção. |
| `/api/v1/transportes/listar.php` | `GET` | `transportes:visualizar` | Lista pedidos de transporte. |
| `/api/v1/transportes/criar.php` | `POST` | Público ou autenticado | Cria pedido de transporte (`TRN-YYYY-XXXXXX`). |
| `/api/v1/galeria/listar.php` | `GET` | Público (publicados) ou `galeria:visualizar` | Lista itens da galeria municipal. |
| `/api/v1/faqs/listar.php` | `GET` | Público (publicadas) ou `configuracoes:visualizar` | Lista perguntas frequentes ordenadas. |

