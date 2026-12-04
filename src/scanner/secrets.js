const PATTERNS = [
  { kind: 'webhook Discord', rx: /https?:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d{15,}\/[\w-]{30,}/g },
  { kind: 'token de bot Discord', rx: /\b[MNO][A-Za-z\d_-]{23,27}\.[\w-]{6}\.[\w-]{27,40}\b/g },
  { kind: 'chaîne de connexion MySQL', rx: /mysql:\/\/[^:\s'"]+:[^@\s'"]+@[^\s'"]+/g },
  { kind: 'clé OpenAI', rx: /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/g },
  { kind: 'jeton GitHub', rx: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g },
  {
    kind: 'clé ou mot de passe',
    rx: /\b(api[_-]?key|apikey|secret(?:[_-]?key)?|access[_-]?token|auth[_-]?token|bot[_-]?token|token|password|passwd|license[_-]?key|tebex[_-]?secret)\b["']?\s*[=:]\s*["'`]([^"'`\s]{12,})["'`]/gi,
    group: 2,
  },
];

const PLACEHOLDER = /^(x+|\*+|your|change|changeme|replace|example|exemple|todo|none|null|nil|undefined|test|placeholder|<.*>|\$\{.*\}|%.*%)|^(.)\2+$/i;

export function checkSecrets(text, shipped, emit) {
  if (text.length < 20) return;
  const seen = new Set();
  for (const p of PATTERNS) {
    p.rx.lastIndex = 0;
    let m;
    while ((m = p.rx.exec(text))) {
      const value = p.group ? m[p.group] : m[0];
      if (PLACEHOLDER.test(value) || seen.has(value)) continue;
      if (/user(name)?:pass(word)?@|:password@|root:@|@localhost\/database/i.test(value)) continue;
      if (p.group && (/^[a-z_]+$/i.test(value) || /^[a-z]+(\.[a-z]+)+$/i.test(value) || /^https?:\/\//.test(value))) continue;
      seen.add(value);
      const index = m.index + (p.group ? m[0].indexOf(value) : 0);
      const line = lineAt(text, index);
      const shown = mask(value);
      emit({
        rule: shipped ? 'secret-client' : 'secret-server',
        severity: shipped ? 'critical' : 'low',
        line,
        message: `${capitalize(p.kind)} : ${shown}`,
        key: value,
        mask: { value, shown },
      });
    }
  }
}

function mask(v) {
  if (v.length <= 12) return `${v.slice(0, 3)}…`;
  return `${v.slice(0, Math.min(18, Math.floor(v.length / 3)))}…${'•'.repeat(6)}`;
}

function capitalize(s) {
  return s[0].toUpperCase() + s.slice(1);
}

function lineAt(text, index) {
  let n = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}
