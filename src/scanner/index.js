import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { parseLua } from './lua.js';
import { parseManifest, globToRegex, normalizeEntry, isGlob } from './manifest.js';
import { buildFileContext } from './context.js';
import { analyzeHandler } from './handlers.js';
import { checkSecrets } from './secrets.js';
import { RULES, SEVERITIES, SEVERITY_WEIGHT } from './rules.js';

const SKIP_DIRS = new Set(['node_modules', '.git', 'cache', '.vscode', '.idea', 'dist-ssr']);
const TEXT_EXT = new Set(['.lua', '.js', '.mjs', '.cjs', '.ts', '.html', '.htm', '.json', '.cfg', '.txt', '.env', '.yml', '.yaml', '.xml']);
const MAX_TEXT = 4 * 1024 * 1024;

const INTERNAL_EVENTS = new Set([
  'esx:playerLoaded', 'esx:onPlayerLogout', 'esx:setJob', 'esx:playerDropped', 'esx:setAccountMoney',
  'esx:addInventoryItem', 'esx:removeInventoryItem', 'esx:setGroup',
  'QBCore:Server:OnPlayerLoaded', 'QBCore:Server:OnPlayerUnload', 'QBCore:Server:SetMetaData', 'QBCore:Server:OnJobUpdate', 'QBCore:Server:PlayerLoaded',
  'ox:playerLoaded', 'ox:playerLogout', 'ox:setGroup',
  'playerDropped', 'playerConnecting', 'playerJoining', 'onResourceStart', 'onResourceStop', 'onServerResourceStart', 'onServerResourceStop',
]);

export async function scan(root, onProgress = () => {}) {
  const started = Date.now();
  root = path.resolve(root);
  const st = await fs.stat(root).catch(() => null);
  if (!st || !st.isDirectory()) throw new Error("Ce dossier n'existe pas.");

  onProgress({ phase: 'discover', done: 0, total: 0 });
  const resources = [];
  await discover(root, resources, 0);
  if (!resources.length) throw new Error("Aucune ressource FiveM trouvée (pas de fxmanifest.lua dans ce dossier).");
  const resourceNames = new Set(resources.map((r) => r.name));
  const externalRefs = new Set();
  for (const res of resources) {
    res.manifestText = await fs.readFile(path.join(res.path, res.manifestFile), 'utf8');
    res.manifest = parseManifest(res.manifestText);
    if (res.manifest.props.provide) resourceNames.add(res.manifest.props.provide.value);
    for (const bucket of ['client', 'server', 'shared', 'files']) {
      for (const e of res.manifest[bucket]) {
        const v = normalizeEntry(e.value);
        if (v.startsWith('@')) externalRefs.add(v.slice(1).toLowerCase());
      }
    }
  }

  const totalFiles = resources.reduce((n, r) => n + r.allFiles.filter((f) => TEXT_EXT.has(path.extname(f).toLowerCase())).length, 0);
  let done = 0;
  const findings = [];
  const fileCache = new Map();

  const emit = (f) => {
    const meta = RULES[f.rule];
    const text = f.fileText ?? '';
    const lines = text.split(/\r?\n/);
    const line = f.line ?? 1;
    const endLine = Math.max(line, f.endLine ?? line);
    const from = Math.max(1, line - 3);
    const to = Math.min(lines.length, Math.max(endLine, line) + 3, from + 16);
    let snippet = lines.slice(from - 1, to).map((t) => t.replace(/\t/g, '    '));
    if (f.mask) snippet = snippet.map((t) => t.split(f.mask.value).join(f.mask.shown));
    const keyLine = (lines[line - 1] || '').trim();
    const fingerprint = crypto
      .createHash('sha1')
      .update([f.rule, f.resource, f.file, f.event ?? '', f.key ?? keyLine].join('|'))
      .digest('hex')
      .slice(0, 16);
    findings.push({
      id: fingerprint,
      rule: f.rule,
      severity: f.severity,
      category: meta.category,
      title: meta.title,
      why: meta.why,
      fix: meta.fix,
      message: f.message,
      resource: f.resource,
      file: f.file,
      absPath: f.absPath,
      line,
      endLine,
      column: f.column ?? 0,
      event: f.event ?? null,
      snippet: { start: from, lines: snippet },
    });
  };

  const graph = { net: [], callbacks: [], toServer: [], toServerPrefixes: [], local: new Set(), callbackCalls: new Set(), callbackPrefixes: [], jsServer: new Set() };
  const eventsTable = [];
  let lineCount = 0;
  let handlerCount = 0;

  for (const res of resources) {
    const manifestPath = path.join(res.path, res.manifestFile);
    const manifestText = res.manifestText;
    const manifest = res.manifest;
    const relManifest = rel(root, manifestPath);
    const mEmit = (rule, severity, line, message, key) =>
      emit({ rule, severity, resource: res.name, file: relManifest, absPath: manifestPath, line, message, fileText: manifestText, key });

    if (!manifest.props.fx_version && res.manifestFile === 'fxmanifest.lua') mEmit('manifest-no-fx-version', 'low', 1, `${res.name} n'indique pas de fx_version.`);
    if (!manifest.props.lua54 && res.luaFiles.length) mEmit('manifest-no-lua54', 'info', 1, `${res.name} tourne encore en Lua 5.3.`);

    const sides = new Map();
    const mark = (f, side) => {
      if (!sides.has(f)) sides.set(f, new Set());
      sides.get(f).add(side);
    };
    const exec = new Map();
    const run = (f, side) => {
      if (!exec.has(f)) exec.set(f, new Set());
      const set = exec.get(f);
      if (set.has(side)) return false;
      set.add(side);
      return true;
    };
    const buckets = { client: 'client', server: 'server', shared: 'shared', files: 'files', ui_page: 'files', loadscreen: 'files' };
    for (const [bucket, side] of Object.entries(buckets)) {
      for (const entry of manifest[bucket]) {
        const value = normalizeEntry(entry.value);
        if (/^https?:/.test(value) || /^nui:/.test(value)) continue;
        if (value.startsWith('@')) {
          const other = value.slice(1).split('/')[0];
          if (resources.length >= 5 && !resourceNames.has(other)) {
            mEmit('manifest-missing-dependency', 'medium', entry.line, `${res.name} charge « ${value} » mais la ressource ${other} est introuvable.`, value);
          }
          continue;
        }
        if (isGlob(value)) {
          const rx = globToRegex(value);
          const hits = res.allFiles.filter((f) => rx.test(f));
          hits.forEach((f) => mark(f, side));
          if (!hits.length && side !== 'files') mEmit('manifest-missing-file', 'medium', entry.line, `Le motif « ${value} » ne correspond à aucun fichier.`, value);
        } else {
          const hit = res.allFiles.find((f) => f.toLowerCase() === value.toLowerCase());
          if (hit) mark(hit, side);
          else mEmit('manifest-missing-file', bucket === 'files' ? 'low' : 'high', entry.line, `« ${value} » est déclaré dans ${entry.key} mais n'existe pas.`, value);
        }
      }
    }
    for (const dep of manifest.dependencies) {
      const name = dep.value;
      if (name.startsWith('/')) continue;
      if (resources.length >= 5 && !resourceNames.has(name)) mEmit('manifest-missing-dependency', 'medium', dep.line, `${res.name} dépend de ${name}, introuvable dans le dossier analysé.`, name);
    }

    const parsed = [];
    for (const relFile of res.luaFiles) {
      const abs = path.join(res.path, relFile);
      const text = await fs.readFile(abs, 'utf8');
      fileCache.set(abs, text);
      lineCount += countLines(text);
      const { ast, error } = parseLua(text);
      const file = { rel: relFile, abs, text, ast, error };
      file.ctx = buildFileContext(file, res.name);
      parsed.push(file);
      done++;
      if (done % 8 === 0) {
        onProgress({ phase: 'parse', done, total: totalFiles, current: `${res.name}/${relFile}` });
        await new Promise((r) => setImmediate(r));
      }
      if (error) {
        emit({ rule: 'syntax-error', severity: 'high', resource: res.name, file: rel(root, abs), absPath: abs, line: error.line, column: error.column, message: `Ligne ${error.line} : ${error.message}`, fileText: text });
      }
    }

    const dynamic = parsed.some((f) => f.ctx.dynamicRequire);
    for (const [f, set] of sides) {
      if (set.has('client') || set.has('shared')) run(f, 'client');
      if (set.has('server') || set.has('shared')) run(f, 'server');
    }
    const reported = new Set();
    let changed = true;
    while (changed) {
      changed = false;
      for (const f of parsed) {
        const from = exec.get(f.rel);
        if (!from) continue;
        for (const req of f.ctx.requires) {
          if (req.module.startsWith('@')) continue;
          const target = moduleToFile(req.module, res.allFiles);
          if (!target) continue;
          const guess = guessSide(target);
          for (const side of from) {
            if ((guess === 'server' && side === 'client') || (guess === 'client' && side === 'server')) continue;
            if (run(target, side)) changed = true;
            const declared = sides.get(target);
            if (side === 'client' && !(declared && (declared.has('files') || declared.has('client') || declared.has('shared'))) && !reported.has(target)) {
              reported.add(target);
              emit({ rule: 'manifest-missing-module', severity: 'medium', resource: res.name, file: rel(root, f.abs), absPath: f.abs, line: req.loc.start.line, message: `« ${req.module} » est chargé côté client mais ${target} n'est pas dans files.`, fileText: f.text, key: req.module });
            }
          }
        }
      }
    }

    for (const f of parsed) {
      const declared = sides.get(f.rel);
      const runs = exec.get(f.rel);
      const guess = guessSide(f.rel);
      if (runs && runs.size) {
        f.server = runs.has('server');
        f.client = runs.has('client');
      } else {
        f.server = guess !== 'client';
        f.client = guess !== 'server';
        f.guessed = true;
        const external = externalRefs.has(`${res.name}/${f.rel}`.toLowerCase());
        if (!declared && !dynamic && !external && !/(^|\/)(locales?|lang|languages?|config|types?|annotations?|meta|test|tests|spec|docs?)(\/|\.lua$)/i.test(f.rel)) {
          emit({ rule: 'file-unused', severity: 'info', resource: res.name, file: rel(root, f.abs), absPath: f.abs, line: 1, message: `${f.rel} n'est chargé ni par le manifeste ni par require.`, fileText: f.text, key: 'unused' });
        }
      }
      f.shipped = !!declared && (declared.has('client') || declared.has('shared') || declared.has('files'));
      if (f.shipped && f.server && guess === 'server') {
        emit({ rule: 'server-code-shipped', severity: 'low', resource: res.name, file: rel(root, f.abs), absPath: f.abs, line: 1, message: `${f.rel} tourne côté serveur mais il est aussi envoyé aux joueurs.`, fileText: f.text, key: 'shipped' });
      }
    }

    res.parsed = parsed;
    res.sides = sides;
    res.lines = parsed.reduce((n, f) => n + countLines(f.text), 0);

    const netNames = new Set();
    for (const f of parsed) if (f.server) for (const r of f.ctx.registrations) if (r.kind === 'net' && r.name?.exact) netNames.add(r.name.exact);

    for (const f of parsed) {
      const absRel = rel(root, f.abs);
      for (const t of f.ctx.triggers) {
        if (!t.name) continue;
        const entry = { ...t.name, resource: res.name, file: absRel, absPath: f.abs, line: t.loc.start.line, text: f.text };
        if (t.kind === 'toServer' && f.client) {
          if (t.name.exact !== undefined) graph.toServer.push(entry);
          else graph.toServerPrefixes.push(t.name.prefix);
        }
        if (t.kind === 'callback' && f.client) {
          if (t.name.exact !== undefined) graph.callbackCalls.add(t.name.exact);
          else graph.callbackPrefixes.push(t.name.prefix);
        }
        if (t.kind === 'local' && f.server && t.name.exact !== undefined) graph.local.add(t.name.exact);
      }
      if (!f.server) continue;

      for (const reg of f.ctx.registrations) {
        const isNetHandler = reg.kind === 'net' || reg.kind === 'callback' || (reg.kind === 'local' && reg.name?.exact && netNames.has(reg.name.exact));
        if (!isNetHandler) continue;
        if (reg.kind === 'net' || reg.kind === 'callback') {
          const list = reg.kind === 'net' ? graph.net : graph.callbacks;
          if (reg.name?.exact) list.push({ name: reg.name.exact, resource: res.name, file: absRel, absPath: f.abs, line: reg.loc.start.line, text: f.text, reg, f });
        }
        if (!reg.fn) continue;
        handlerCount++;
        const summary = analyzeHandler(reg, f, f.ctx, (x) => {
          emit({ ...x, resource: res.name, file: absRel, absPath: f.abs, line: x.node.loc.start.line, endLine: x.node.loc.end.line, column: x.node.loc.start.column, fileText: f.text, key: `${x.event}|${(f.text.split(/\r?\n/)[x.node.loc.start.line - 1] || '').trim()}` });
        });
        if (reg.name?.exact) {
          const existing = eventsTable.find((e) => e.name === reg.name.exact && e.resource === res.name && e.kind === (reg.kind === 'callback' ? 'callback' : 'net'));
          if (existing) Object.assign(existing, { auth: existing.auth || summary.auth, sinks: existing.sinks + summary.sinks, params: Math.max(existing.params, summary.params), file: absRel, absPath: f.abs, line: reg.fn.loc.start.line });
          else eventsTable.push({ name: reg.name.exact, kind: reg.kind === 'callback' ? 'callback' : 'net', resource: res.name, file: absRel, absPath: f.abs, line: reg.loc.start.line, auth: summary.auth, sinks: summary.sinks, params: summary.params });
        }
      }
    }

    for (const relFile of res.allFiles) {
      const ext = path.extname(relFile).toLowerCase();
      if (!TEXT_EXT.has(ext)) continue;
      const abs = path.join(res.path, relFile);
      if (ext !== '.lua') {
        done++;
        const stat = await fs.stat(abs);
        if (stat.size > MAX_TEXT) continue;
      }
      const text = fileCache.get(abs) ?? (await fs.readFile(abs, 'utf8'));
      const s = res.sides.get(relFile);
      const shipped = s ? s.has('client') || s.has('shared') || s.has('files') : /(^|\/)(html|ui|web|nui|client)\//i.test(relFile);
      if (shipped && (ext === '.js' || ext === '.ts' || ext === '.mjs')) {
        const rx = /\b(?:emitNet|TriggerServerEvent)\s*\(\s*['"`]([^'"`]+)['"`]/g;
        let m;
        while ((m = rx.exec(text))) graph.toServer.push({ exact: m[1], resource: res.name, file: rel(root, abs), absPath: abs, line: lineAt(text, m.index), text, js: true });
      }
      if (ext === '.js' || ext === '.ts' || ext === '.mjs') {
        const rx = /\b(?:onNet|RegisterNetEvent)\s*\(\s*['"`]([^'"`]+)['"`]/g;
        let m;
        while ((m = rx.exec(text))) graph.jsServer.add(m[1]);
      }
      checkSecrets(text, shipped, (x) => emit({ ...x, resource: res.name, file: rel(root, abs), absPath: abs, fileText: text }));
    }
    onProgress({ phase: 'analyze', done, total: totalFiles, current: res.name });
  }

  const toServerNames = new Set(graph.toServer.map((t) => t.exact));
  const prefixHit = (name, prefixes) => prefixes.some((p) => p && name.startsWith(p));
  const seenNet = new Set();
  for (const n of graph.net) {
    const key = `${n.resource}|${n.name}`;
    if (seenNet.has(key)) continue;
    seenNet.add(key);
    const base = { resource: n.resource, file: n.file, absPath: n.absPath, line: n.line, fileText: n.text, event: n.name, key: n.name };
    const fromClient = toServerNames.has(n.name) || prefixHit(n.name, graph.toServerPrefixes);
    if (INTERNAL_EVENTS.has(n.name) || /^txAdmin:events:/.test(n.name)) {
      emit({ ...base, rule: 'internal-event-net', severity: 'critical', message: `« ${n.name} » est déclaré avec ${n.reg.via} côté serveur.` });
    } else if (!fromClient && graph.local.has(n.name)) {
      emit({ ...base, rule: 'server-only-event-net', severity: 'high', message: `« ${n.name} » n'est déclenché que par TriggerEvent côté serveur.` });
    } else if (!fromClient) {
      emit({ ...base, rule: 'net-event-unused', severity: 'low', message: `Aucun TriggerServerEvent ne vise « ${n.name} ».` });
    }
    const row = eventsTable.find((e) => e.name === n.name && e.resource === n.resource && e.kind === 'net');
    if (row) row.triggers = graph.toServer.filter((t) => t.exact === n.name).length;
  }
  for (const c of graph.callbacks) {
    const row = eventsTable.find((e) => e.name === c.name && e.resource === c.resource && e.kind === 'callback');
    if (row) row.triggers = graph.callbackCalls.has(c.name) || prefixHit(c.name, graph.callbackPrefixes) ? 1 : 0;
  }
  const allServerNames = new Set([...graph.net.map((n) => n.name), ...graph.jsServer]);
  const serverPrefixes = [];
  for (const res of resources) for (const f of res.parsed) if (f.server) for (const r of f.ctx.registrations) if (r.name?.prefix) serverPrefixes.push(r.name.prefix);
  const seenOrphan = new Set();
  for (const t of graph.toServer) {
    if (allServerNames.has(t.exact) || prefixHit(t.exact, serverPrefixes)) continue;
    const key = `${t.file}|${t.exact}`;
    if (seenOrphan.has(key)) continue;
    seenOrphan.add(key);
    emit({ rule: 'client-event-orphan', severity: 'info', resource: t.resource, file: t.file, absPath: t.absPath, line: t.line, fileText: t.text, event: t.exact, key: t.exact, message: `« ${t.exact} » est envoyé au serveur, mais aucun RegisterNetEvent ne l'écoute.` });
  }

  const order = Object.fromEntries(SEVERITIES.map((s, i) => [s, i]));
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.resource.localeCompare(b.resource) || a.file.localeCompare(b.file) || a.line - b.line);

  const unique = [];
  const ids = new Set();
  for (const f of findings) {
    if (ids.has(f.id)) continue;
    ids.add(f.id);
    unique.push(f);
  }

  const resourceRows = resources.map((r) => {
    const own = unique.filter((f) => f.resource === r.name);
    return {
      name: r.name,
      path: rel(root, r.path) || '.',
      group: r.group,
      luaFiles: r.luaFiles.length,
      files: r.allFiles.length,
      lines: r.lines,
      handlers: eventsTable.filter((e) => e.resource === r.name).length,
      counts: countBy(own),
      score: scoreOf(own),
      version: r.manifest.props.version?.value ?? null,
      author: r.manifest.props.author?.value ?? null,
      description: r.manifest.props.description?.value ?? null,
    };
  });

  onProgress({ phase: 'done', done: totalFiles, total: totalFiles });
  return {
    root,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - started,
    stats: {
      resources: resources.length,
      luaFiles: resources.reduce((n, r) => n + r.luaFiles.length, 0),
      files: totalFiles,
      lines: lineCount,
      handlers: handlerCount,
      netEvents: eventsTable.filter((e) => e.kind === 'net').length,
      callbacks: eventsTable.filter((e) => e.kind === 'callback').length,
    },
    score: scoreOf(unique),
    counts: countBy(unique),
    resources: resourceRows,
    events: eventsTable.sort((a, b) => a.resource.localeCompare(b.resource) || a.name.localeCompare(b.name)),
    findings: unique,
  };
}

export function scoreOf(findings) {
  const penalty = findings.reduce((n, f) => n + (f.ignored ? 0 : SEVERITY_WEIGHT[f.severity]), 0);
  return Math.round(100 * Math.exp(-penalty / 60));
}

function countBy(findings) {
  const c = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  for (const f of findings) c[f.severity]++;
  return c;
}

async function discover(dir, out, depth) {
  if (depth > 8) return;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  const manifest = entries.find((e) => e.isFile() && (e.name === 'fxmanifest.lua' || e.name === '__resource.lua'));
  if (manifest) {
    const allFiles = [];
    await listFiles(dir, '', allFiles);
    out.push({
      name: path.basename(dir),
      path: dir,
      group: (path.basename(path.dirname(dir)).match(/^\[.*\]$/) || [null])[0],
      manifestFile: manifest.name,
      allFiles,
      luaFiles: allFiles.filter((f) => f.toLowerCase().endsWith('.lua') && f !== manifest.name),
    });
    return;
  }
  for (const e of entries) {
    if (e.isDirectory() && !SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) await discover(path.join(dir, e.name), out, depth + 1);
  }
}

async function listFiles(dir, prefix, out) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    const relPath = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) await listFiles(path.join(dir, e.name), relPath, out);
    } else if (e.isFile()) out.push(relPath);
  }
}

function moduleToFile(mod, files) {
  const base = mod.replace(/\./g, '/');
  const lower = files.map((f) => f.toLowerCase());
  for (const cand of [`${base}.lua`, `${base}/init.lua`]) {
    const i = lower.indexOf(cand.toLowerCase());
    if (i >= 0) return files[i];
  }
  return null;
}

function guessSide(relFile) {
  const p = relFile.toLowerCase();
  if (/(^|\/|_)(server|sv)(\/|_|\.lua$)|(^|\/)sv_|server\.lua$/.test(p)) return 'server';
  if (/(^|\/|_)(client|cl)(\/|_|\.lua$)|(^|\/)cl_|client\.lua$/.test(p)) return 'client';
  return 'shared';
}

function rel(root, abs) {
  return path.relative(root, abs).split(path.sep).join('/');
}

function countLines(text) {
  let n = 1;
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

function lineAt(text, index) {
  let n = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}
