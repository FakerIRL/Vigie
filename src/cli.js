#!/usr/bin/env node
import path from 'node:path';
import { scan } from './scanner/index.js';
import { SEVERITIES } from './scanner/rules.js';
import { loadState, DATA_DIR } from './state.js';

const args = process.argv.slice(2);

if (args[0] === 'scan') await runCli(args.slice(1));
else await runApp();

async function runApp() {
  const { startServer } = await import('./server.js');
  const { openAppWindow } = await import('./native/index.js');
  const app = await startServer();
  const openedAt = Date.now();
  let windowOpen = true;
  openAppWindow(app.url, path.join(DATA_DIR, 'fenetre'), () => {
    if (Date.now() - openedAt > 4000) process.exit(0);
    windowOpen = false;
  });
  setInterval(() => {
    if (!windowOpen && Date.now() - app.idleSince() > 60000) process.exit(0);
  }, 10000).unref();
  console.log(`Vigie : ${app.url}`);
}

async function runCli(rest) {
  const json = rest.includes('--json');
  const minArg = rest.find((a) => a.startsWith('--min='));
  const min = minArg ? minArg.slice(6) : 'low';
  const target = rest.find((a) => !a.startsWith('--')) || process.cwd();
  if (!SEVERITIES.includes(min)) {
    console.error(`Niveau inconnu : ${min} (${SEVERITIES.join(', ')})`);
    process.exit(2);
  }

  let result;
  try {
    result = await scan(target);
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
  const state = await loadState();
  const keep = SEVERITIES.slice(0, SEVERITIES.indexOf(min) + 1);
  const findings = result.findings.filter((f) => !state.ignored[f.id] && keep.includes(f.severity));
  if (!json) findings.sort((a, b) => a.resource.localeCompare(b.resource) || SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || a.line - b.line);
  const blocking = findings.filter((f) => f.severity === 'critical' || f.severity === 'high').length;

  if (json) {
    process.stdout.write(JSON.stringify({ ...result, findings }, null, 2));
    process.exit(blocking ? 1 : 0);
  }

  const color = process.stdout.isTTY && !process.env.NO_COLOR;
  const c = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
  const SEV = {
    critical: ['1;31', 'CRITIQUE'],
    high: ['33', 'ÉLEVÉ   '],
    medium: ['93', 'MOYEN   '],
    low: ['36', 'FAIBLE  '],
    info: ['90', 'INFO    '],
  };

  console.log('');
  console.log(`  ${c('1', 'Vigie')}  ${c('90', result.root)}`);
  console.log(`  ${result.stats.resources} ressources · ${result.stats.luaFiles} fichiers Lua · ${result.stats.handlers} gestionnaires réseau · ${result.durationMs} ms`);
  console.log('');

  let current = null;
  for (const f of findings) {
    if (f.resource !== current) {
      current = f.resource;
      console.log(`  ${c('1', current)}`);
    }
    const [code, label] = SEV[f.severity];
    console.log(`    ${c(code, label)} ${f.title}`);
    console.log(`             ${c('90', `${f.file}:${f.line}`)}`);
    console.log(`             ${f.message}`);
  }
  if (!findings.length) console.log(`  ${c('32', 'Aucun problème à ce niveau.')}`);

  console.log('');
  const counts = SEVERITIES.map((s) => `${result.counts[s]} ${SEV[s][1].trim().toLowerCase()}`).join(' · ');
  console.log(`  Score ${c('1', String(result.score))}/100  ${c('90', counts)}`);
  console.log('');
  process.exit(blocking ? 1 : 0);
}
