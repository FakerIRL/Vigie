import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { scan, scoreOf } from './scanner/index.js';
import { pickFolder, openInEditor, revealInExplorer, hasEditor } from './native/index.js';
import { loadState, saveState } from './state.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const UI_DIR = path.join(here, '..', 'ui');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

export async function startServer({ port = 0 } = {}) {
  const token = crypto.randomBytes(24).toString('hex');
  const state = await loadState();
  let lastRoot = null;
  let lastResult = null;
  let lastSeen = Date.now();

  const server = http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || '';
      if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) return send(res, 403, { error: 'Hôte refusé.' });
      const url = new URL(req.url, `http://${host}`);
      lastSeen = Date.now();

      if (!url.pathname.startsWith('/api/')) return serveStatic(url.pathname, res, token);

      const auth = req.headers['x-vigie-token'] || url.searchParams.get('token');
      if (auth !== token) return send(res, 401, { error: 'Jeton invalide.' });

      const body = req.method === 'POST' ? await readJson(req) : {};

      switch (`${req.method} ${url.pathname}`) {
        case 'GET /api/state':
          return send(res, 200, { recent: state.recent, lastPath: state.lastPath, editor: hasEditor(), version: '1.0.0' });

        case 'POST /api/pick': {
          const picked = await pickFolder(body.initial || state.lastPath || '');
          return send(res, 200, { path: picked });
        }

        case 'GET /api/scan': {
          const target = url.searchParams.get('path');
          sse(res);
          try {
            const result = await scan(target, (p) => event(res, 'progress', p));
            lastRoot = result.root;
            applyIgnored(result, state);
            lastResult = result;
            state.lastPath = result.root;
            state.recent = [{ path: result.root, score: result.score, at: result.scannedAt, resources: result.stats.resources }, ...state.recent.filter((r) => r.path.toLowerCase() !== result.root.toLowerCase())].slice(0, 6);
            await saveState(state);
            event(res, 'result', result);
          } catch (e) {
            event(res, 'failure', { message: e.message });
          }
          return res.end();
        }

        case 'POST /api/ignore': {
          if (!body.id) return send(res, 400, { error: 'id manquant' });
          if (body.ignored) state.ignored[body.id] = { at: new Date().toISOString() };
          else delete state.ignored[body.id];
          await saveState(state);
          let score = null;
          if (lastResult) {
            applyIgnored(lastResult, state);
            score = lastResult.score;
          }
          return send(res, 200, { ok: true, score, resources: lastResult?.resources.map((r) => ({ name: r.name, score: r.score })) });
        }

        case 'POST /api/open': {
          if (!insideRoot(body.absPath, lastRoot)) return send(res, 400, { error: 'Fichier hors du dossier analysé.' });
          const ok = openInEditor(body.absPath, Number(body.line) || 1, Number(body.column) || 0);
          return send(res, ok ? 200 : 400, { ok });
        }

        case 'POST /api/reveal': {
          if (!insideRoot(body.absPath, lastRoot)) return send(res, 400, { error: 'Fichier hors du dossier analysé.' });
          revealInExplorer(body.absPath);
          return send(res, 200, { ok: true });
        }

        case 'POST /api/recent/remove': {
          state.recent = state.recent.filter((r) => r.path !== body.path);
          await saveState(state);
          return send(res, 200, { recent: state.recent });
        }

        case 'GET /api/watch': {
          const target = url.searchParams.get('path');
          if (!target || !fs.existsSync(target)) return send(res, 400, { error: 'Dossier introuvable.' });
          sse(res);
          let timer = null;
          let watcher;
          try {
            watcher = fs.watch(target, { recursive: true }, (_, file) => {
              if (!file || /(^|[\\/])(\.git|cache|node_modules)([\\/]|$)/.test(file)) return;
              clearTimeout(timer);
              timer = setTimeout(() => event(res, 'change', { file: file.split(path.sep).join('/') }), 700);
            });
          } catch (e) {
            event(res, 'failure', { message: e.message });
            return res.end();
          }
          const ping = setInterval(() => res.write(': ping\n\n'), 15000);
          req.on('close', () => {
            clearInterval(ping);
            clearTimeout(timer);
            watcher.close();
          });
          return;
        }

        case 'POST /api/ping':
          return send(res, 200, { ok: true });

        default:
          return send(res, 404, { error: 'Introuvable.' });
      }
    } catch (e) {
      if (!res.headersSent) send(res, 500, { error: e.message });
      else res.end();
    }
  });

  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  const actualPort = server.address().port;
  return { server, port: actualPort, token, url: `http://127.0.0.1:${actualPort}/`, idleSince: () => lastSeen };
}

function applyIgnored(result, state) {
  for (const f of result.findings) f.ignored = !!state.ignored[f.id];
  result.score = scoreOf(result.findings);
  for (const r of result.resources) r.score = scoreOf(result.findings.filter((f) => f.resource === r.name));
}

function insideRoot(file, root) {
  if (!file || !root) return false;
  const relPath = path.relative(root, path.resolve(file));
  return relPath && !relPath.startsWith('..') && !path.isAbsolute(relPath) && fs.existsSync(file);
}

async function serveStatic(pathname, res, token) {
  const clean = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
  const file = path.join(UI_DIR, path.normalize(clean).replace(/^([\\/])+/, ''));
  if (!file.startsWith(UI_DIR)) return send(res, 403, { error: 'Refusé.' });
  try {
    let data = await fsp.readFile(file);
    if (file.endsWith('index.html')) data = Buffer.from(data.toString('utf8').replace('%TOKEN%', token));
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(data);
  } catch {
    send(res, 404, { error: 'Introuvable.' });
  }
}

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function sse(res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
  res.write(': ok\n\n');
}

function event(res, name, data) {
  res.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
}

function readJson(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 1e6) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}
