#!/usr/bin/env node
/**
 * FERRAMENTA CONTROLADA DE MIGRAÇÃO E RECONCILIAÇÃO — CACUACO DIGITAL (MySQL v2)
 *
 * Lê exportações JSON de:
 *   - Firestore (--firestore <ficheiro.json ou pasta>)
 *   - localStorage (--localstorage <ficheiro.json>)
 *   - IndexedDB de anexos (--indexeddb <ficheiro.json>)
 *   - SQL legado (--legacy-sql <ficheiro.sql>, opcional — apenas inventário/deteção de conflitos)
 *
 * Gera, sem modificar nem eliminar qualquer fonte original:
 *   - SQL idempotente (INSERT ... ON DUPLICATE KEY UPDATE) preservando codigo_legado e datas
 *   - Relatório de reconciliação (encontrados, migrados, ignorados + motivo, conflitos, revisão)
 *   - Inventário de anexos/ficheiros com verificação SHA-256
 *
 * Uso:
 *   node scripts/migration/migrate_to_mysql_v2.mjs \
 *     --firestore ./exports/firestore.json \
 *     --localstorage ./exports/browser_localstorage.json \
 *     --indexeddb ./exports/browser_indexeddb.json \
 *     --out ./migration_output \
 *     --dry-run
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args = process.argv.slice(2);
function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return fallback;
  return args[idx + 1];
}
const DRY_RUN = args.includes('--dry-run') || !args.includes('--emit-sql');
const FIRESTORE_PATH = getArg('--firestore');
const LOCALSTORAGE_PATH = getArg('--localstorage');
const INDEXEDDB_PATH = getArg('--indexeddb');
const LEGACY_SQL_PATH = getArg('--legacy-sql');
const OUT_DIR = getArg('--out', './migration_output');

const STATUS_PROTOCOLO_MAP = {
  'recebido': 'recebido',
  'pendente': 'recebido',
  'em análise': 'em_analise',
  'em analise': 'em_analise',
  'em_analise': 'em_analise',
  'encaminhado': 'encaminhado',
  'encaminhado para direção': 'encaminhado',
  'encaminhado secretaria geral': 'encaminhado_secretaria_geral',
  'encaminhado_secretaria_geral': 'encaminhado_secretaria_geral',
  'validado pela direção': 'validado_direcao',
  'validado_direcao': 'validado_direcao',
  'aprovado aguarda assinatura': 'aprovado_aguarda_assinatura',
  'aprovado_aguarda_assinatura': 'aprovado_aguarda_assinatura',
  'convocado para assinatura': 'convocado_assinatura',
  'convocado_assinatura': 'convocado_assinatura',
  'em atendimento': 'em_atendimento',
  'em_atendimento': 'em_atendimento',
  'respondido': 'respondido',
  'concluído': 'concluido',
  'concluido': 'concluido',
  'resolvido': 'concluido',
  'rejeitado': 'rejeitado',
  'indeferido': 'rejeitado',
  'arquivado': 'arquivado'
};

const PRIORIDADE_MAP = {
  'baixa': 'baixa',
  'normal': 'normal',
  'média': 'normal',
  'media': 'normal',
  'alta': 'alta',
  'urgente': 'urgente',
  'crítica': 'urgente',
  'critica': 'urgente'
};

const PERFIL_MAP = {
  'admin_geral': 'admin_geral',
  'admin': 'admin_geral',
  'admin_auxiliar': 'admin_tecnico',
  'admin_tecnico': 'admin_tecnico',
  'admin_adjunto': 'admin_tecnico',
  'secretaria_geral': 'secretaria_geral',
  'atendimento': 'secretaria_geral',
  'operador': 'secretaria_geral',
  'admin_plataforma': 'admin_plataforma',
  'gestor_conteudo': 'admin_plataforma',
  'gestor_direcao': 'gestor_direcao',
  'coordenador_instituicao': 'coordenador_instituicao',
  'coordenador': 'coordenador_instituicao'
};

const sqlEscape = (val) => {
  if (val === null || val === undefined || val === '') return 'NULL';
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  if (typeof val === 'boolean') return val ? '1' : '0';
  const s = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\u0000/g, '')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${s}'`;
};

const normalizeText = (v) => String(v || '').trim();
const normalizeKey = (v) => normalizeText(v).toLowerCase().replace(/[^a-z0-9]/g, '');

function slugify(text) {
  return normalizeText(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'registo';
}

function parseDateIso(raw) {
  if (!raw) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.replace('T', ' ').slice(0, 19);
    // pt-PT: dd/mm/yyyy HH:mm(:ss)
    const pt = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s*,?\s*(\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (pt) {
      return `${pt[3]}-${pt[2]}-${pt[1]} ${pt[4] || '00'}:${pt[5] || '00'}:${pt[6] || '00'}`;
    }
  }
  if (typeof raw === 'object' && raw !== null && typeof raw.seconds === 'number') {
    return new Date(raw.seconds * 1000).toISOString().replace('T', ' ').slice(0, 19);
  }
  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) return d.toISOString().replace('T', ' ').slice(0, 19);
  return null;
}

function loadJsonSafe(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function loadFirestoreCollections(inputPath) {
  if (!inputPath || !fs.existsSync(inputPath)) return {};
  const stat = fs.statSync(inputPath);
  if (stat.isFile()) {
    return loadJsonSafe(inputPath) || {};
  }
  const result = {};
  for (const entry of fs.readdirSync(inputPath)) {
    if (!entry.endsWith('.json')) continue;
    const colName = entry.replace(/\.json$/i, '');
    result[colName] = loadJsonSafe(path.join(inputPath, entry)) || [];
  }
  return result;
}

function initModuleReport() {
  return {
    encontrados: 0,
    migrados: 0,
    ignorados: [],
    conflitos: [],
    precisa_revisao: []
  };
}

const report = {
  executado_em: new Date().toISOString(),
  modo: DRY_RUN ? 'dry-run (sem escrita de SQL final; use --emit-sql para gerar .sql)' : 'emit-sql (SQL idempotente gerado)',
  fontes: {
    firestore: FIRESTORE_PATH || null,
    localstorage: LOCALSTORAGE_PATH || null,
    indexeddb: INDEXEDDB_PATH || null,
    legacy_sql: LEGACY_SQL_PATH || null
  },
  modulos: {
    utilizadores: initModuleReport(),
    protocolos: initModuleReport(),
    instituicoes: initModuleReport(),
    noticias: initModuleReport(),
    eventos: initModuleReport(),
    cadastramentos: initModuleReport(),
    comunicados: initModuleReport(),
    carrossel: initModuleReport(),
    configuracoes: initModuleReport(),
    documentos_anexos: initModuleReport(),
    legacy_sql_inventario: initModuleReport()
  },
  resumo_global: {
    encontrados: 0,
    migrados: 0,
    ignorados: 0,
    conflitos: 0,
    precisa_revisao: 0
  }
};

const sqlStatements = [
  '-- =====================================================================',
  '-- MIGRAÇÃO CONTROLADA E IDEMPOTENTE PARA MYSQL v2 — CACUACO DIGITAL',
  `-- Gerado em: ${new Date().toISOString()}`,
  '-- NÃO contém DROP, TRUNCATE ou DELETE. Revisar relatório antes de importar.',
  '-- =====================================================================',
  "SET time_zone = '+00:00';",
  'SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;',
  ''
];

const fsData = loadFirestoreCollections(FIRESTORE_PATH);
const lsData = loadJsonSafe(LOCALSTORAGE_PATH) || {};
const idbData = loadJsonSafe(INDEXEDDB_PATH) || {};

const asArray = (val) => (Array.isArray(val) ? val : val && typeof val === 'object' ? Object.values(val) : []);

// 1. Utilizadores (sem senhas em texto limpo — conta fica pendente para redefinição segura)
{
  const mod = report.modulos.utilizadores;
  const seenEmails = new Map();
  const sources = [
    ...asArray(fsData.usuarios).map((r) => ({ origem: 'firestore:usuarios', r })),
    ...asArray(lsData.cacuaco_users_prod_v1).map((r) => ({ origem: 'localStorage:cacuaco_users_prod_v1', r }))
  ];
  mod.encontrados = sources.length;

  for (const { origem, r } of sources) {
    const email = normalizeText(r.email).toLowerCase();
    const nome = normalizeText(r.nome || r.name || r.nome_completo);
    if (!email || !email.includes('@')) {
      mod.ignorados.push({ origem, id: r.id || null, motivo: 'E-mail ausente ou inválido.' });
      continue;
    }
    if (seenEmails.has(email)) {
      mod.conflitos.push({
        origem,
        chave: email,
        motivo: `Duplicação de e-mail (já visto em ${seenEmails.get(email)}). Registo preservado para revisão manual.`
      });
      continue;
    }
    seenEmails.set(email, origem);

    const rawNivel = normalizeText(r.nivel_acesso || r.nivel || 'gestor_direcao').toLowerCase();
    const perfilCodigo = PERFIL_MAP[rawNivel] || 'gestor_direcao';
    if (!PERFIL_MAP[rawNivel]) {
      mod.precisa_revisao.push({ origem, chave: email, motivo: `Perfil legado desconhecido '${rawNivel}' mapeado provisoriamente para 'gestor_direcao'.` });
    }
    if (Array.isArray(r.instituicoesIds) && r.instituicoesIds.length > 1) {
      mod.precisa_revisao.push({
        origem,
        chave: email,
        motivo: `Utilizador possui ${r.instituicoesIds.length} instituições associadas; modelo v2 exige 1:1 para coordenador_instituicao.`
      });
    }
    const senhaTempPlaceholder = '$2y$12$MIGRATION_RESET_REQUIRED_DO_NOT_USE_LOGIN_LOCKED_000000';
    mod.precisa_revisao.push({
      origem,
      chave: email,
      motivo: 'Senha legada não migrada em texto limpo: conta marcada com must_change_password = 1 e estado = pendente até redefinição segura.'
    });

    const codigoLegado = normalizeText(r.id || email);
    sqlStatements.push(
      `INSERT INTO \`utilizadores\` (\`codigo_legado\`, \`perfil_id\`, \`ambito\`, \`nome_completo\`, \`email\`, \`cargo\`, \`senha_hash\`, \`must_change_password\`, \`estado\`) ` +
      `VALUES (${sqlEscape(codigoLegado)}, (SELECT id FROM perfis_acesso WHERE codigo = ${sqlEscape(perfilCodigo)} LIMIT 1), ` +
      `${sqlEscape(r.ambitoTipo || 'municipio')}, ${sqlEscape(nome || email)}, ${sqlEscape(email)}, ${sqlEscape(r.cargo || null)}, ` +
      `${sqlEscape(senhaTempPlaceholder)}, 1, 'pendente') ` +
      `ON DUPLICATE KEY UPDATE \`nome_completo\` = VALUES(\`nome_completo\`), \`cargo\` = VALUES(\`cargo\`);`
    );
    mod.migrados++;
  }
}

// 2. Protocolos
{
  const mod = report.modulos.protocolos;
  const seenNum = new Map();
  const sources = [
    ...asArray(fsData.protocolos).map((r) => ({ origem: 'firestore:protocolos', r })),
    ...asArray(lsData.cacuaco_protocols_prod_v1).map((r) => ({ origem: 'localStorage:cacuaco_protocols_prod_v1', r }))
  ];
  mod.encontrados = sources.length;

  for (const { origem, r } of sources) {
    const num = normalizeText(r.protocolo || r.numero_protocolo || r.id);
    if (!num) {
      mod.ignorados.push({ origem, id: r.id || null, motivo: 'Número de protocolo ausente.' });
      continue;
    }
    const key = normalizeKey(num);
    if (seenNum.has(key)) {
      mod.conflitos.push({
        origem,
        chave: num,
        motivo: `Protocolo duplicado (já visto em ${seenNum.get(key)}). Não eliminado automaticamente.`
      });
      continue;
    }
    seenNum.set(key, origem);

    const rawStatus = normalizeText(r.status || r.estado || 'recebido').toLowerCase();
    const estado = STATUS_PROTOCOLO_MAP[rawStatus] || 'recebido';
    if (!STATUS_PROTOCOLO_MAP[rawStatus]) {
      mod.precisa_revisao.push({ origem, chave: num, motivo: `Estado legado '${r.status || r.estado}' mapeado para 'recebido'.` });
    }
    const rawPrio = normalizeText(r.prioridade || 'normal').toLowerCase();
    const prioridade = PRIORIDADE_MAP[rawPrio] || 'normal';
    const dataSub = parseDateIso(r.dataSubmissao || r.createdAt) || new Date().toISOString().replace('T', ' ').slice(0, 19);
    const dataResp = parseDateIso(r.dataResposta);

    sqlStatements.push(
      `INSERT INTO \`protocolos\` (\`numero_protocolo\`, \`codigo_legado\`, \`tipo_servico\`, \`categoria_assunto\`, \`assunto\`, \`descricao\`, ` +
      `\`requerente_nome\`, \`requerente_bi_nif\`, \`requerente_telefone\`, \`requerente_email\`, \`estado\`, \`prioridade\`, \`canal_origem\`, ` +
      `\`resposta_final\`, \`data_resposta\`, \`data_submissao\`, \`data_ultima_movimentacao\`) VALUES (` +
      `${sqlEscape(num.slice(0, 40))}, ${sqlEscape(r.id || num)}, ${sqlEscape((r.tipoPedido || 'Geral').slice(0, 100))}, ` +
      `${sqlEscape((r.categoria || 'Geral').slice(0, 100))}, ${sqlEscape((r.assunto || 'Requerimento').slice(0, 255))}, ` +
      `${sqlEscape(r.mensagem || r.descricao || '')}, ${sqlEscape((r.cidadaoNome || 'Munícipe').slice(0, 160))}, ` +
      `${sqlEscape(r.bi || null)}, ${sqlEscape(r.cidadaoTelefone || null)}, ${sqlEscape(r.cidadaoEmail || null)}, ` +
      `${sqlEscape(estado)}, ${sqlEscape(prioridade)}, 'migracao', ${sqlEscape(r.respostaOficial || null)}, ` +
      `${sqlEscape(dataResp)}, ${sqlEscape(dataSub)}, ${sqlEscape(dataResp || dataSub)}) ` +
      `ON DUPLICATE KEY UPDATE \`resposta_final\` = COALESCE(VALUES(\`resposta_final\`), \`resposta_final\`);`
    );

    if (Array.isArray(r.historicoTramitacao)) {
      for (const h of r.historicoTramitacao) {
        const dtH = parseDateIso(h.data) || dataSub;
        sqlStatements.push(
          `INSERT INTO \`protocolo_historico\` (\`protocolo_id\`, \`acao\`, \`nota\`, \`visivel_cidadao\`, \`criado_em\`) ` +
          `VALUES ((SELECT id FROM protocolos WHERE numero_protocolo = ${sqlEscape(num.slice(0, 40))} LIMIT 1), ` +
          `${sqlEscape((h.acao || 'tramitacao').slice(0, 60))}, ${sqlEscape(h.observacao || h.setor || h.responsavel || null)}, 1, ${sqlEscape(dtH)});`
        );
      }
    }
    mod.migrados++;
  }
}

// 3. Instituições
{
  const mod = report.modulos.instituicoes;
  const seenKey = new Map();
  const coordAssignments = new Map();
  const sources = [
    ...asArray(fsData.instituicoes).map((r) => ({ origem: 'firestore:instituicoes', r })),
    ...asArray(lsData.cacuaco_instituicoes_unificadas_v2).map((r) => ({ origem: 'localStorage:cacuaco_instituicoes_unificadas_v2', r }))
  ];
  mod.encontrados = sources.length;

  for (const { origem, r } of sources) {
    const nome = normalizeText(r.nome);
    if (!nome) {
      mod.ignorados.push({ origem, id: r.id || null, motivo: 'Nome da instituição ausente.' });
      continue;
    }
    const legId = normalizeText(r.id || slugify(nome));
    const dedup = normalizeKey(r.id || nome);
    if (seenKey.has(dedup)) {
      mod.conflitos.push({ origem, chave: nome, motivo: `Instituição duplicada (já vista em ${seenKey.get(dedup)}).` });
      continue;
    }
    seenKey.set(dedup, origem);

    if (Array.isArray(r.coordenadores) && r.coordenadores.length > 1) {
      coordAssignments.set(legId, r.coordenadores.length);
      mod.conflitos.push({
        origem,
        chave: nome,
        motivo: `${r.coordenadores.length} coordenadores encontrados; requer seleção de 1 único coordenador ativo em instituicao_coordenador_ativo.`
      });
    }

    const catCod = normalizeText(r.categoria || 'escola').toLowerCase();
    const slug = `${slugify(nome)}-${crypto.createHash('sha1').update(legId).digest('hex').slice(0, 6)}`;
    sqlStatements.push(
      `INSERT INTO \`instituicoes\` (\`codigo_legado\`, \`nome\`, \`slug\`, \`categoria_id\`, \`direcao_id\`, \`tipo_gestao\`, \`telefone\`, \`email\`, \`horario_atendimento\`, \`estado_operacional\`, \`estado_aprovacao\`) ` +
      `VALUES (${sqlEscape(legId)}, ${sqlEscape(nome.slice(0, 191))}, ${sqlEscape(slug)}, ` +
      `(SELECT id FROM categorias_instituicao WHERE LOWER(codigo) = ${sqlEscape(catCod)} LIMIT 1), ` +
      `(SELECT id FROM direcoes WHERE LOWER(codigo) LIKE CONCAT(${sqlEscape(normalizeText(r.area_setorial || 'educacao').toLowerCase().slice(0, 6))}, '%') LIMIT 1), ` +
      `${sqlEscape(r.tipo_gestao === 'privada' ? 'privada' : r.tipo_gestao === 'comparticipada' ? 'comparticipada' : 'publica')}, ` +
      `${sqlEscape(r.telefone || r.contactos?.telefone || null)}, ${sqlEscape(r.email || r.contactos?.email || null)}, ` +
      `${sqlEscape(r.horario_atendimento || r.contactos?.horario_atendimento || null)}, 'ativa', 'aprovado') ` +
      `ON DUPLICATE KEY UPDATE \`nome\` = VALUES(\`nome\`);`
    );
    mod.migrados++;
  }
}

// 4. Notícias
{
  const mod = report.modulos.noticias;
  const seen = new Map();
  const sources = [
    ...asArray(fsData.noticias).map((r) => ({ origem: 'firestore:noticias', r })),
    ...asArray(lsData.cacuaco_news_prod_v1).map((r) => ({ origem: 'localStorage:cacuaco_news_prod_v1', r }))
  ];
  mod.encontrados = sources.length;

  for (const { origem, r } of sources) {
    const titulo = normalizeText(r.title || r.titulo);
    if (!titulo) {
      mod.ignorados.push({ origem, id: r.id || null, motivo: 'Título da notícia ausente.' });
      continue;
    }
    const legId = normalizeText(r.id || slugify(titulo));
    const key = normalizeKey(titulo);
    if (seen.has(key)) {
      mod.conflitos.push({ origem, chave: titulo, motivo: `Notícia possivelmente duplicada (já vista em ${seen.get(key)}).` });
      continue;
    }
    seen.set(key, origem);
    const slug = `${slugify(titulo)}-${crypto.createHash('sha1').update(legId).digest('hex').slice(0, 6)}`;
    const dtPub = parseDateIso(r.date || r.data_publicacao) || new Date().toISOString().replace('T', ' ').slice(0, 19);

    sqlStatements.push(
      `INSERT INTO \`noticias\` (\`codigo_legado\`, \`slug\`, \`titulo\`, \`resumo\`, \`conteudo\`, \`categoria\`, \`autor_nome\`, \`destaque\`, \`estado\`, \`data_publicacao\`) ` +
      `VALUES (${sqlEscape(legId)}, ${sqlEscape(slug)}, ${sqlEscape(titulo.slice(0, 255))}, ` +
      `${sqlEscape(normalizeText(r.summary || r.resumo).slice(0, 500))}, ${sqlEscape(r.content || r.conteudo || '')}, ` +
      `${sqlEscape((r.category || r.categoria || 'Geral').slice(0, 80))}, ${sqlEscape((r.author || r.autor || 'Gabinete de Comunicação Social').slice(0, 150))}, ` +
      `${r.featured || r.destaque ? 1 : 0}, 'publicado', ${sqlEscape(dtPub)}) ` +
      `ON DUPLICATE KEY UPDATE \`titulo\` = VALUES(\`titulo\`);`
    );
    mod.migrados++;
  }
}

// 5. Eventos
{
  const mod = report.modulos.eventos;
  const sources = [
    ...asArray(fsData.eventos).map((r) => ({ origem: 'firestore:eventos', r })),
    ...asArray(lsData.cacuaco_events_prod_v1).map((r) => ({ origem: 'localStorage:cacuaco_events_prod_v1', r }))
  ];
  mod.encontrados = sources.length;
  for (const { origem, r } of sources) {
    const titulo = normalizeText(r.title || r.titulo);
    const dtEv = parseDateIso(r.date || r.data_evento);
    if (!titulo || !dtEv) {
      mod.ignorados.push({ origem, id: r.id || null, motivo: 'Título ou data do evento ausente/inválida.' });
      continue;
    }
    const legId = normalizeText(r.id || slugify(titulo));
    sqlStatements.push(
      `INSERT INTO \`eventos\` (\`codigo_legado\`, \`titulo\`, \`descricao\`, \`categoria\`, \`data_evento\`, \`local_evento\`, \`estado\`) ` +
      `VALUES (${sqlEscape(legId)}, ${sqlEscape(titulo.slice(0, 255))}, ${sqlEscape(r.description || r.descricao || '')}, ` +
      `${sqlEscape((r.category || r.categoria || 'Institucional').slice(0, 80))}, ${sqlEscape(dtEv.slice(0, 10))}, ` +
      `${sqlEscape((r.location || r.local || 'Cacuaco').slice(0, 255))}, 'publicado') ` +
      `ON DUPLICATE KEY UPDATE \`titulo\` = VALUES(\`titulo\`);`
    );
    mod.migrados++;
  }
}

// 6. Cadastramentos comerciais
{
  const mod = report.modulos.cadastramentos;
  const sources = [
    ...asArray(fsData.cadastramentos_comerciais).map((r) => ({ origem: 'firestore:cadastramentos_comerciais', r })),
    ...asArray(lsData.cacuaco_cadastramentos_v1).map((r) => ({ origem: 'localStorage:cacuaco_cadastramentos_v1', r }))
  ];
  mod.encontrados = sources.length;
  for (const { origem, r } of sources) {
    const nome = normalizeText(r.nomeFantasia || r.nome_comercial || r.razaoSocial);
    if (!nome) {
      mod.ignorados.push({ origem, id: r.id || null, motivo: 'Nome comercial ausente.' });
      continue;
    }
    const legId = normalizeText(r.id || slugify(nome));
    sqlStatements.push(
      `INSERT INTO \`cadastramentos_comerciais\` (\`codigo_legado\`, \`razao_social\`, \`nome_comercial\`, \`tipo_estabelecimento\`, \`ramo_atividade\`, \`proprietario_nome\`, \`nif\`, \`telefone\`, \`email\`, \`endereco\`, \`numero_alvara\`, \`estado_validacao\`) ` +
      `VALUES (${sqlEscape(legId)}, ${sqlEscape(r.razaoSocial || null)}, ${sqlEscape(nome.slice(0, 200))}, ` +
      `${sqlEscape((r.tipoEstabelecimento || 'loja').slice(0, 80))}, ${sqlEscape((r.ramoAtividade || 'Comércio Geral').slice(0, 120))}, ` +
      `${sqlEscape(r.responsavelNome || null)}, ${sqlEscape(r.nif || null)}, ${sqlEscape(r.telefone || null)}, ` +
      `${sqlEscape(r.email || null)}, ${sqlEscape(r.rua || r.endereco || null)}, ${sqlEscape(r.alvaraNumero || null)}, 'recebido') ` +
      `ON DUPLICATE KEY UPDATE \`nome_comercial\` = VALUES(\`nome_comercial\`);`
    );
    mod.migrados++;
  }
}

// 7. Anexos / IndexedDB (apenas inventário + checksum SHA-256 — sem gravar binários em SQL!)
{
  const mod = report.modulos.documentos_anexos;
  const anexos = asArray(idbData.anexos_documentos || idbData);
  mod.encontrados = anexos.length;
  for (const a of anexos) {
    const nome = normalizeText(a.nome);
    if (!nome) {
      mod.ignorados.push({ origem: 'indexedDB:anexos_documentos', id: a.id || null, motivo: 'Nome de ficheiro ausente.' });
      continue;
    }
    let checksum = null;
    if (typeof a.dataUrl === 'string' && a.dataUrl.includes(',')) {
      const b64 = a.dataUrl.split(',')[1];
      checksum = crypto.createHash('sha256').update(Buffer.from(b64, 'base64')).digest('hex');
    } else {
      mod.precisa_revisao.push({ origem: 'indexedDB', chave: nome, motivo: 'dataUrl ausente ou truncado — verificar ficheiro físico antes da importação.' });
    }
    const ext = path.extname(nome).replace('.', '').toLowerCase() || 'bin';
    const uuid = crypto.randomUUID();
    sqlStatements.push(
      `INSERT INTO \`documentos\` (\`uuid_publico\`, \`codigo_legado\`, \`nome_original\`, \`nome_fisico\`, \`caminho_relativo\`, \`armazenamento\`, \`extensao\`, \`mime_type\`, \`tamanho_bytes\`, \`checksum_sha256\`, \`categoria_doc\`, \`visibilidade\`, \`estado\`) ` +
      `VALUES (${sqlEscape(uuid)}, ${sqlEscape(a.id || nome)}, ${sqlEscape(nome.slice(0, 255))}, ${sqlEscape(`${uuid}.${ext}`)}, ` +
      `${sqlEscape(`migracao/${uuid}.${ext}`)}, 'privado', ${sqlEscape(ext.slice(0, 16))}, ${sqlEscape((a.tipoMime || 'application/octet-stream').slice(0, 120))}, ` +
      `${Number(a.tamanhoBytes) || 0}, ${sqlEscape(checksum)}, 'migracao', 'interno', 'ativo') ` +
      `ON DUPLICATE KEY UPDATE \`checksum_sha256\` = COALESCE(VALUES(\`checksum_sha256\`), \`checksum_sha256\`);`
    );
    mod.migrados++;
  }
}

// 8. Inventário opcional de SQL legado
if (LEGACY_SQL_PATH && fs.existsSync(LEGACY_SQL_PATH)) {
  const mod = report.modulos.legacy_sql_inventario;
  const rawSql = fs.readFileSync(LEGACY_SQL_PATH, 'utf8');
  const tableMatches = [...rawSql.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?(\w+)`?/gi)].map((m) => m[1]);
  mod.encontrados = tableMatches.length;
  mod.precisa_revisao.push({
    origem: LEGACY_SQL_PATH,
    chave: 'tabelas_legadas',
    motivo: `Tabelas legadas detetadas para conferência manual: ${tableMatches.join(', ')}`
  });
}

// Totais globais
for (const m of Object.values(report.modulos)) {
  report.resumo_global.encontrados += m.encontrados;
  report.resumo_global.migrados += m.migrados;
  report.resumo_global.ignorados += m.ignorados.length;
  report.resumo_global.conflitos += m.conflitos.length;
  report.resumo_global.precisa_revisao += m.precisa_revisao.length;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const reportJsonPath = path.join(OUT_DIR, 'reconciliacao_migracao.json');
fs.writeFileSync(reportJsonPath, JSON.stringify(report, null, 2), 'utf8');

const mdLines = [
  '# Relatório de Reconciliação da Migração — Cacuaco Digital',
  `- **Executado em:** ${report.executado_em}`,
  `- **Modo:** ${report.modo}`,
  `- **Global:** ${report.resumo_global.encontrados} encontrados | ${report.resumo_global.migrados} migrados | ${report.resumo_global.ignorados} ignorados | ${report.resumo_global.conflitos} conflitos | ${report.resumo_global.precisa_revisao} para revisão`,
  '',
  '| Módulo | Encontrados | Migrados | Ignorados | Conflitos | Revisão |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
  ...Object.entries(report.modulos).map(([k, v]) =>
    `| ${k} | ${v.encontrados} | ${v.migrados} | ${v.ignorados.length} | ${v.conflitos.length} | ${v.precisa_revisao.length} |`
  ),
  ''
];
fs.writeFileSync(path.join(OUT_DIR, 'reconciliacao_migracao.md'), mdLines.join('\n'), 'utf8');

if (!DRY_RUN) {
  fs.writeFileSync(path.join(OUT_DIR, 'migracao_mysql_v2.sql'), sqlStatements.join('\n') + '\n', 'utf8');
}

console.log(JSON.stringify(report.resumo_global, null, 2));
console.log(`Relatórios gravados em: ${OUT_DIR}`);
