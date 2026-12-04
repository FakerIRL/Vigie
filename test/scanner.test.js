import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { scan } from '../src/scanner/index.js';
import { normalizeCfx, parseLua } from '../src/scanner/lua.js';

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'server');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'vigie-test-'));
fs.cpSync(fixtures, root, { recursive: true });
const shop = path.join(root, 'resources', 'vuln_shop');
const fakeWebhook = ['https://discord.com/api/', 'webhooks/', '1'.repeat(18), '/', 'Ab'.repeat(20), '_fake'].join('');
const fakeKey = ['sk', 'proj', 'x'.repeat(40)].join('-');
fs.appendFileSync(path.join(shop, 'config.lua'), `Config.Webhook = '${fakeWebhook}'\n`);
fs.mkdirSync(path.join(shop, 'html'));
fs.writeFileSync(path.join(shop, 'html', 'index.html'), `<script>const token = "${fakeKey}";</script>\n`);
fs.appendFileSync(path.join(shop, 'fxmanifest.lua'), "ui_page 'html/index.html'\nfiles { 'html/*' }\n");
const result = await scan(root);
process.on('exit', () => fs.rmSync(root, { recursive: true, force: true }));
const find = (rule, resource, line) => result.findings.filter((f) => f.rule === rule && f.resource === resource && (line === undefined || f.line === line));

test('syntaxe CfxLua acceptée', () => {
  assert.equal(parseLua('local a = 1\na += 2\nlocal h = `adder`\nif a != 3 then end').error, null);
  assert.equal(normalizeCfx('a += 1').length, 'a += 1'.length);
});

test('valeur du client non vérifiée', () => {
  assert.equal(find('value-tainted-open', 'vuln_shop', 3)[0]?.severity, 'critical');
});

test('valeur bornée sans droit', () => {
  assert.equal(find('value-tainted-bounded', 'vuln_shop', 10).length, 1);
});

test('récompense sans condition', () => {
  assert.equal(find('value-fixed-open', 'vuln_shop', 15).length, 1);
});

test('injection de commande, SQL et code', () => {
  assert.equal(find('command-tainted', 'vuln_shop')[0]?.severity, 'critical');
  assert.equal(find('sql-injection', 'vuln_shop')[0]?.severity, 'critical');
  assert.equal(find('code-exec', 'vuln_shop')[0]?.severity, 'critical');
});

test('cible et entité choisies par le client', () => {
  assert.equal(find('target-open', 'vuln_shop').length, 2);
  assert.equal(find('entity-open', 'vuln_shop').length, 1);
});

test('événements internes exposés', () => {
  assert.equal(find('internal-event-net', 'vuln_shop')[0]?.event, 'esx:playerLoaded');
  assert.equal(find('server-only-event-net', 'vuln_shop')[0]?.event, 'vuln_shop:internal');
});

test('source après une attente', () => {
  assert.equal(find('source-after-wait', 'vuln_shop').length, 1);
});

test('secrets côté client masqués', () => {
  const secrets = find('secret-client', 'vuln_shop');
  assert.equal(secrets.length, 2);
  for (const s of secrets) {
    const shown = s.snippet.lines.join('\n');
    assert.ok(!shown.includes(fakeWebhook) && !shown.includes(fakeKey));
  }
});

test('événements orphelins', () => {
  const names = find('client-event-orphan', 'vuln_shop').map((f) => f.event).sort();
  assert.deepEqual(names, ['vuln_shop:sell', 'vuln_shop:typo']);
});

test('structure du manifeste', () => {
  assert.equal(find('manifest-missing-file', 'broken').length, 1);
  assert.equal(find('syntax-error', 'broken').length, 1);
  assert.equal(find('file-unused', 'broken').length, 1);
  assert.equal(find('manifest-no-fx-version', 'broken').length, 1);
});

test('ressource sécurisée sans alerte', () => {
  assert.deepEqual(result.findings.filter((f) => f.resource === 'safe_shop'), []);
});
