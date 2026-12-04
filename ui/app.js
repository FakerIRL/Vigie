const TOKEN = document.querySelector('meta[name="vigie-token"]').content;

const ICONS = {
  shield: 'M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z',
  shieldCheck: 'M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z M8.5 12l2.5 2.5 4.5-5',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  triangle: 'M12 4 2.8 19.5h18.4z M12 10v4 M12 16.8v.2',
  bolt: 'M13 3 5 13.5h6L10 21l8-10.5h-6z',
  cube: 'M12 3 4 7.5v9L12 21l8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9',
  folder: 'M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z',
  refresh: 'M20 12a8 8 0 1 1-2.4-5.7 M20 4.5V9h-4.5',
  share: 'M12 3.5v11 M8 7.5l4-4 4 4 M6 11.5H5.5A1.5 1.5 0 0 0 4 13v6a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-6a1.5 1.5 0 0 0-1.5-1.5H18',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M20 20l-4.8-4.8',
  x: 'M6 6l12 12 M18 6 6 18',
  chevron: 'M9 5l7 7-7 7',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z',
  eyeOff: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z M4 4l16 16',
  copy: 'M9 9h10.5v11.5H9z M15 9V4.5H4.5V15H9',
  bulb: 'M9.5 18h5 M10.5 21h3 M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z',
  question: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.6 M12 16.8v.2',
  octagon: 'M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3z M9.5 9.5l5 5 M14.5 9.5l-5 5',
  excl: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7.8v5.4 M12 16.2v.2',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 11v5.5 M12 7.8v.2',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  lock: 'M6 11h12v9.5H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  wrench: 'M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.6 2.6-2.4-.4-.4-2.4z',
  bug: 'M8.5 9.5a3.5 3.5 0 0 1 7 0V14a3.5 3.5 0 0 1-7 0z M4 13h4.5 M15.5 13H20 M5 8l3.5 2 M19 8l-3.5 2 M5 19l3.5-2.2 M19 19l-3.5-2.2 M12 10v7.5 M9.5 5.5 8 4 M14.5 5.5 16 4',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3.2 2',
  doc: 'M7 3h7l5 5v13H7z M14 3v5h5',
  open: 'M14 4h6v6 M20 4l-9 9 M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10',
  radar: 'M12 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z M8 16a5.6 5.6 0 0 1 0-8 M16 8a5.6 5.6 0 0 1 0 8 M5.2 18.8a9.6 9.6 0 0 1 0-13.6 M18.8 5.2a9.6 9.6 0 0 1 0 13.6',
  swap: 'M7 7.5h13 M16.5 4l3.5 3.5-3.5 3.5 M17 16.5H4 M7.5 13 4 16.5 7.5 20',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2.5v2 M12 19.5v2 M4.6 4.6 6 6 M18 18l1.4 1.4 M2.5 12h2 M19.5 12h2 M4.6 19.4 6 18 M18 6l1.4-1.4',
  terminal: 'M4 5h16v14H4z M7.5 9.5 10 12l-2.5 2.5 M12 15h4',
  sparkle: 'M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z',
};

const SEV = {
  critical: { label: 'Critique', plural: 'Critiques', color: 'var(--critical)', icon: 'octagon' },
  high: { label: 'Élevé', plural: 'Élevés', color: 'var(--high)', icon: 'triangle' },
  medium: { label: 'Moyen', plural: 'Moyens', color: 'var(--medium)', icon: 'excl', ink: '#1d1d1f' },
  low: { label: 'Faible', plural: 'Faibles', color: 'var(--low)', icon: 'info' },
  info: { label: 'Info', plural: 'Infos', color: 'var(--info)', icon: 'bulb' },
};
const SEV_KEYS = Object.keys(SEV);
const CAT = {
  security: { label: 'Sécurité', icon: 'shield' },
  events: { label: 'Événements', icon: 'bolt' },
  secrets: { label: 'Secrets', icon: 'lock' },
  bugs: { label: 'Bugs', icon: 'bug' },
  structure: { label: 'Structure', icon: 'wrench' },
};

const store = {
  view: 'boot',
  page: 'overview',
  result: null,
  recent: [],
  editor: true,
  lastPath: null,
  progress: { done: 0, total: 0, current: '', phase: 'discover' },
  filter: { severity: 'all', query: '', resource: null, category: null, showIgnored: false },
  events: { mode: 'all', query: '' },
  selectedId: null,
  scanning: false,
  watch: localStorage.getItem('vigie.watch') === '1',
  theme: localStorage.getItem('vigie.theme') || 'auto',
};

let watchSource = null;
let scanSource = null;
let islandTimer = null;

const $ = (sel, root = document) => root.querySelector(sel);
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);
const plural = (n, one, many) => `${fmt(n)} ${n > 1 ? many : one}`;

async function api(path, body) {
  const res = await fetch(path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-Vigie-Token': TOKEN },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

function applyTheme() {
  const dark = store.theme === 'dark' || (store.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

function island(text, kind = 'info', ms = 2600, ico) {
  const el = $('#island');
  const glyph = ico || { ok: 'check', warn: 'triangle', err: 'x', info: 'sparkle', busy: 'refresh' }[kind];
  el.className = `island ${kind}`;
  el.innerHTML = `<span class="dot">${icon(glyph, kind === 'busy' ? 'spin' : '')}</span><span>${h(text)}</span>`;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(islandTimer);
  if (ms) islandTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function scoreColor(s) {
  if (s >= 85) return ['#34c759', '#7ee0a0'];
  if (s >= 65) return ['#ffb800', '#ffe066'];
  if (s >= 40) return ['#ff9500', '#ffc266'];
  return ['#ff3b30', '#ff8a80'];
}

function grade(result) {
  const s = result.score;
  const c = activeCounts(result);
  if (c.critical > 0) return s >= 30 ? ['Risqué', "Des failles exploitables existent. Commence par les problèmes critiques : ce sont ceux qu'un tricheur trouve en premier."] : ['Critique', 'Le serveur est exposé. Corrige les problèmes critiques avant toute mise en production.'];
  if (s >= 90) return ['Excellent', 'Aucune faille sérieuse détectée. Les remarques restantes sont du rangement.'];
  if (s >= 75) return ['Solide', 'Quelques points à regarder quand tu as le temps, rien d’urgent.'];
  if (s >= 55) return ['À surveiller', 'Plusieurs problèmes méritent ton attention avant la prochaine mise en production.'];
  return ['Risqué', 'Beaucoup de points ouverts. Traite les problèmes élevés en priorité.'];
}

let ringId = 0;
function ring(score, size, stroke, animate = true) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [a, b] = scoreColor(score);
  const id = `rg${ringId++}`;
  const offset = c * (1 - score / 100);
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs>
    <circle class="track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/>
    <circle class="bar" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="${stroke}" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${animate ? c : offset}" data-offset="${offset}"/>
  </svg>`;
}

function animateRings(root = document) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.querySelectorAll('.ring .bar[data-offset]').forEach((el) => {
      el.style.strokeDashoffset = el.dataset.offset;
    });
  }));
}

function sevIco(sev, size = '') {
  const s = SEV[sev];
  return `<span class="sev-ico ${size}" style="background:${s.color};color:${s.ink || '#fff'}">${icon(s.icon)}</span>`;
}

function activeFindings(result = store.result) {
  return result ? result.findings.filter((f) => !f.ignored) : [];
}

function activeCounts(result = store.result) {
  const c = Object.fromEntries(SEV_KEYS.map((k) => [k, 0]));
  for (const f of activeFindings(result)) c[f.severity]++;
  return c;
}

function relTime(iso) {
  const diff = (Date.parse(iso) - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return 'à l’instant';
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
}

function shortPath(p) {
  const parts = p.split(/[\\/]/);
  return parts.length > 3 ? `…\\${parts.slice(-3).join('\\')}` : p;
}

function folderName(p) {
  const parts = p.split(/[\\/]/).filter(Boolean);
  const last = parts[parts.length - 1] || p;
  if (/^(resources|server-data|txData)$/i.test(last) && parts.length > 1) return `${parts[parts.length - 2]} / ${last}`;
  return last;
}

function render() {
  applyTheme();
  const app = $('#app');
  if (store.view === 'boot') {
    app.innerHTML = '';
    return;
  }
  if (store.view === 'welcome') {
    app.innerHTML = renderWelcome();
    animateRings(app);
    return;
  }
  if (store.view === 'scanning') {
    app.innerHTML = renderScanning();
    return;
  }
  app.innerHTML = `<div class="shell">
    <aside class="sidebar glass" id="sidebar">${renderSidebar()}</aside>
    <main class="main glass" id="main"></main>
  </div>`;
  renderMain();
}

function renderWelcome() {
  const recent = store.recent.length
    ? `<div class="recent"><h3>Récents</h3>${store.recent
        .map(
          (r) => `<div class="recent-item" role="button" tabindex="0" data-action="scan-path" data-path="${h(r.path)}">
            <div class="mini-ring">${ring(r.score, 44, 5)}<b>${r.score}</b></div>
            <div class="meta"><b>${h(folderName(r.path))}</b><span>${h(r.path)}</span></div>
            <span class="chip">${plural(r.resources, 'ressource', 'ressources')} · ${relTime(r.at)}</span>
            <button class="x" data-action="forget" data-path="${h(r.path)}" title="Retirer de la liste">${icon('x')}</button>
          </div>`,
        )
        .join('')}</div>`
    : '';
  return `<div class="welcome"><div class="welcome-card glass">
    <img class="app-icon" src="/icon.svg" alt="">
    <h1>Vigie</h1>
    <p class="lead">Analyse tes ressources FiveM et trouve les failles avant les tricheurs. Tout reste sur ton PC, rien n’est envoyé en ligne.</p>
    <div class="features">
      <div class="feature">${icon('shieldCheck')}<b>Événements réseau</b><span>Argent, objets et métiers donnés sans vérification.</span></div>
      <div class="feature">${icon('lock')}<b>Secrets exposés</b><span>Webhooks et clés téléchargeables par les joueurs.</span></div>
      <div class="feature">${icon('wrench')}<b>Manifestes</b><span>Fichiers manquants, erreurs de syntaxe, code mort.</span></div>
    </div>
    <button class="btn primary large" data-action="pick">${icon('folder')} Choisir le dossier du serveur</button>
    ${recent}
    <div class="welcome-foot">Astuce : choisis server-data ou resources, Vigie trouve toutes les ressources dedans.</div>
  </div></div>`;
}

function renderScanning() {
  const p = store.progress;
  const pct = p.total ? Math.min(100, Math.round((p.done / p.total) * 100)) : 0;
  const size = 150;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const label = { discover: 'Recherche des ressources…', parse: 'Lecture du code Lua…', analyze: 'Analyse des événements…', done: 'Finalisation…' }[p.phase] || 'Analyse…';
  return `<div class="scanning"><div class="scan-card glass">
    <div class="ring-wrap">
      <svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
        <defs><linearGradient id="scanGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5e8bff"/><stop offset="1" stop-color="#7b3ff2"/></linearGradient></defs>
        <circle class="track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/>
        <circle id="scanBar" class="bar" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#scanGrad)" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct / 100)}" style="transition: stroke-dashoffset .4s var(--spring)"/>
      </svg>
      <div class="pct" id="scanPct">${pct}%</div>
    </div>
    <h2 id="scanLabel">${label}</h2>
    <div class="current" id="scanCurrent">${h(p.current || ' ')}</div>
  </div></div>`;
}

function updateScanning() {
  if (store.view !== 'scanning') return;
  const p = store.progress;
  const pct = p.total ? Math.min(100, Math.round((p.done / p.total) * 100)) : 0;
  const bar = $('#scanBar');
  if (!bar) return render();
  const c = Number(bar.getAttribute('stroke-dasharray'));
  bar.style.strokeDashoffset = c * (1 - pct / 100);
  $('#scanPct').textContent = `${pct}%`;
  $('#scanLabel').textContent = { discover: 'Recherche des ressources…', parse: 'Lecture du code Lua…', analyze: 'Analyse des événements…', done: 'Finalisation…' }[p.phase] || 'Analyse…';
  $('#scanCurrent').textContent = p.current || ' ';
}

function renderSidebar() {
  const r = store.result;
  const counts = activeCounts();
  const total = SEV_KEYS.reduce((n, k) => n + counts[k], 0);
  const nav = [
    ['overview', 'grid', 'Vue d’ensemble', ''],
    ['problems', 'triangle', 'Problèmes', total],
    ['events', 'bolt', 'Événements', r.events.length],
    ['resources', 'cube', 'Ressources', r.resources.length],
  ];
  const resources = [...r.resources].sort((a, b) => a.name.localeCompare(b.name));
  const worst = (name) => {
    const own = activeFindings().filter((f) => f.resource === name);
    const sev = SEV_KEYS.find((k) => own.some((f) => f.severity === k && k !== 'info'));
    return { color: sev ? SEV[sev].color : 'var(--green)', n: own.filter((f) => f.severity !== 'info').length };
  };
  return `
    <div class="brand"><img src="/icon.svg" alt=""><div><h1>Vigie</h1><small>Sécurité FiveM</small></div></div>
    <nav class="nav">${nav
      .map(([id, ico, label, n]) => `<button class="nav-item ${store.page === id && !(id === 'problems' && store.filter.resource) ? 'active' : ''}" data-action="page" data-page="${id}">${icon(ico)}<span>${label}</span><span class="count">${n === '' ? '' : fmt(n)}</span></button>`)
      .join('')}</nav>
    <div class="side-title">Ressources</div>
    <div class="res-list">${resources
      .map((res) => {
        const w = worst(res.name);
        const active = store.page === 'problems' && store.filter.resource === res.name;
        return `<button class="res-item ${active ? 'active' : ''}" data-action="resource" data-name="${h(res.name)}" title="${h(res.path)}"><span class="dot" style="background:${w.color}"></span><span class="name">${h(res.name)}</span><span class="num">${w.n || ''}</span></button>`;
      })
      .join('')}</div>
    <div class="folder-card">
      <div class="path">${icon('folder')}<span title="${h(r.root)}">${h(shortPath(r.root))}</span></div>
      <div class="row"><span>Surveillance en direct</span><button class="toggle ${store.watch ? 'on' : ''}" data-action="watch" aria-pressed="${store.watch}" title="Relance l’analyse à chaque modification d’un fichier"></button></div>
      <div class="theme-switch">${[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, l]) => `<button class="${store.theme === k ? 'on' : ''}" data-action="theme" data-theme="${k}">${l}</button>`).join('')}</div>
      <button class="btn" data-action="pick">${icon('swap')} Changer de dossier</button>
    </div>`;
}

function refreshSidebar() {
  const el = $('#sidebar');
  if (!el) return;
  const scroll = $('.res-list', el)?.scrollTop || 0;
  el.innerHTML = renderSidebar();
  const list = $('.res-list', el);
  if (list) list.scrollTop = scroll;
}

function toolbar(title, sub, extra = '') {
  return `<div class="toolbar">
    <div><h2>${title}</h2>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
    <div class="spacer"></div>
    ${extra}
    <button class="btn glassy icon-only" data-action="rescan" title="Analyser à nouveau (Ctrl+R)">${icon('refresh', store.scanning ? 'spin' : '')}</button>
    <button class="btn glassy" data-action="export" title="Exporter le rapport en Markdown">${icon('share')} Exporter</button>
  </div>`;
}

function renderMain() {
  const main = $('#main');
  if (!main) return;
  const pages = { overview: renderOverview, problems: renderProblems, events: renderEvents, resources: renderResources };
  main.innerHTML = pages[store.page]();
  if (store.page === 'problems') renderList();
  if (store.page === 'events') renderEventRows();
  renderInspector();
  syncSegments(main);
  animateRings(main);
}

function renderOverview() {
  const r = store.result;
  const counts = activeCounts();
  const [g, desc] = grade(r);
  const sub = `Analysé ${relTime(r.scannedAt)} en ${fmt(r.durationMs)} ms`;
  const tiles = SEV_KEYS.map(
    (k, i) => `<button class="tile" style="animation-delay:${60 + i * 35}ms" data-action="filter-sev" data-sev="${k}">
      <div class="top"><span class="badge-ico" style="background:${SEV[k].color};color:${SEV[k].ink || '#fff'}">${icon(SEV[k].icon)}</span>${icon('chevron', 'chev')}</div>
      <b>${fmt(counts[k])}</b><span>${counts[k] > 1 ? SEV[k].plural : SEV[k].label}</span>
    </button>`,
  ).join('');

  const hot = [...r.resources].filter((x) => x.score < 100).sort((a, b) => a.score - b.score).slice(0, 6);
  const hotHtml = hot.length
    ? hot
        .map((res) => {
          const own = activeFindings().filter((f) => f.resource === res.name);
          const mini = SEV_KEYS.filter((k) => k !== 'info')
            .map((k) => {
              const n = own.filter((f) => f.severity === k).length;
              return n ? `<i style="background:${SEV[k].color};color:${SEV[k].ink || '#fff'}">${n}</i>` : '';
            })
            .join('');
          return `<button class="row-btn" data-action="resource" data-name="${h(res.name)}">
            <div class="mini-ring">${ring(res.score, 40, 4.5)}<b style="font-size:12px">${res.score}</b></div>
            <div class="meta"><b>${h(res.name)}</b><span>${res.group ? `${h(res.group)} · ` : ''}${plural(res.luaFiles, 'fichier', 'fichiers')} · ${plural(res.lines, 'ligne', 'lignes')}</span></div>
            <div class="mini-counts">${mini}</div>${icon('chevron', 'chev')}
          </button>`;
        })
        .join('')
    : `<div class="empty" style="padding:30px 10px"><div class="big">${icon('check')}</div><h3>Rien à signaler</h3>Toutes les ressources ont un score parfait.</div>`;

  const byCat = Object.keys(CAT).map((k) => {
    const list = activeFindings().filter((f) => f.category === k);
    return { k, list };
  });
  const maxCat = Math.max(1, ...byCat.map((c) => c.list.length));
  const bars = byCat
    .map(({ k, list }) => {
      const segs = SEV_KEYS.map((s) => {
        const n = list.filter((f) => f.severity === s).length;
        return n ? `<i style="width:${(n / maxCat) * 100}%;background:${SEV[s].color}"></i>` : '';
      }).join('');
      return `<div class="bar-row" role="button" data-action="filter-cat" data-cat="${k}"><div class="lbl"><b style="font-weight:600;display:flex;align-items:center;gap:6px">${icon(CAT[k].icon)}${CAT[k].label}</b><span>${fmt(list.length)}</span></div><div class="bar-track">${segs}</div></div>`;
    })
    .join('');

  const s = r.stats;
  return `${toolbar('Vue d’ensemble', h(sub))}
  <div class="scroll"><div class="grid">
    <div class="card hero">
      <div class="ring-box">${ring(r.score, 168, 16)}<div class="val"><b>${r.score}</b><span>sur 100</span></div></div>
      <div>
        <h2 class="grade">${g}</h2>
        <p>${desc}</p>
        <div class="facts">
          <span class="chip">${icon('cube')}<b>${fmt(s.resources)}</b> ${s.resources > 1 ? 'ressources' : 'ressource'}</span>
          <span class="chip">${icon('bolt')}<b>${fmt(s.netEvents)}</b> ${s.netEvents > 1 ? 'événements réseau' : 'événement réseau'}</span>
          <span class="chip">${icon('swap')}<b>${fmt(s.callbacks)}</b> ${s.callbacks > 1 ? 'callbacks' : 'callback'}</span>
          <span class="chip">${icon('doc')}<b>${fmt(s.lines)}</b> ${s.lines > 1 ? 'lignes de Lua' : 'ligne de Lua'}</span>
        </div>
      </div>
    </div>
    <div class="grid tiles">${tiles}</div>
    <div class="grid two">
      <div class="card" style="animation-delay:120ms"><h3>${icon('triangle')}Points chauds<button class="more" data-action="page" data-page="resources">Tout voir</button></h3><div class="rows">${hotHtml}</div></div>
      <div class="grid" style="align-content:start">
        <div class="card" style="animation-delay:160ms"><h3>${icon('grid')}Par catégorie</h3><div class="bars">${bars}</div></div>
        <div class="card" style="animation-delay:200ms"><h3>${icon('clock')}Dernière analyse</h3>
          <div class="grid stats">
            <div class="stat"><b>${fmt(s.luaFiles)}</b><span>fichiers Lua</span></div>
            <div class="stat"><b>${fmt(s.handlers)}</b><span>gestionnaires</span></div>
            <div class="stat"><b>${fmt(r.durationMs)}<small style="font-size:13px;font-weight:600"> ms</small></b><span>durée</span></div>
          </div>
        </div>
      </div>
    </div>
  </div></div>`;
}

function segmented(name, options, value) {
  return `<div class="segmented" data-seg="${name}"><span class="thumb"></span>${options
    .map(([v, label, extra = '']) => `<button class="${v === value ? 'on' : ''}" data-action="seg" data-seg="${name}" data-value="${v}">${extra}${label}</button>`)
    .join('')}</div>`;
}

function syncSegments(root = document) {
  root.querySelectorAll('.segmented').forEach((seg) => {
    const on = seg.querySelector('button.on');
    const thumb = seg.querySelector('.thumb');
    if (!on || !thumb) return;
    thumb.style.left = `${on.offsetLeft}px`;
    thumb.style.width = `${on.offsetWidth}px`;
  });
}

function filteredFindings() {
  const f = store.filter;
  const q = f.query.trim().toLowerCase();
  return store.result.findings.filter((x) => {
    if (!f.showIgnored && x.ignored) return false;
    if (f.severity !== 'all' && x.severity !== f.severity) return false;
    if (f.resource && x.resource !== f.resource) return false;
    if (f.category && x.category !== f.category) return false;
    if (q && !`${x.title} ${x.message} ${x.file} ${x.event || ''} ${x.resource}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function renderProblems() {
  const f = store.filter;
  const base = store.result.findings.filter((x) => (f.showIgnored || !x.ignored) && (!f.resource || x.resource === f.resource) && (!f.category || x.category === f.category));
  const n = (k) => base.filter((x) => x.severity === k).length;
  const opts = [['all', 'Tous', `<span class="n">${base.length}</span>`]].concat(
    SEV_KEYS.map((k) => [k, `${SEV[k].label} <span class="n">${n(k)}</span>`, `<span class="pip" style="background:${SEV[k].color}"></span>`]),
  );
  const chips = [];
  if (f.resource) chips.push(`<button class="pill accent" data-action="clear-resource" style="border:0;cursor:default">${icon('cube')} ${h(f.resource)} ${icon('x')}</button>`);
  if (f.category) chips.push(`<button class="pill accent" data-action="clear-cat" style="border:0;cursor:default">${icon(CAT[f.category].icon)} ${CAT[f.category].label} ${icon('x')}</button>`);
  const ignoredCount = store.result.findings.filter((x) => x.ignored).length;
  const title = f.resource ? h(f.resource) : 'Problèmes';
  const res = f.resource ? store.result.resources.find((r) => r.name === f.resource) : null;
  const sub = res ? `${res.description ? `${h(res.description)} · ` : ''}${h(res.path)}` : `${plural(activeFindings().length, 'problème actif', 'problèmes actifs')}${ignoredCount ? ` · ${plural(ignoredCount, 'ignoré', 'ignorés')}` : ''}`;
  return `${toolbar(title, sub)}
  <div class="toolbar" style="padding-top:0">
    ${segmented('severity', opts, f.severity)}
    ${chips.join('')}
    <div class="spacer"></div>
    ${ignoredCount ? `<button class="btn ${f.showIgnored ? 'primary' : ''}" data-action="toggle-ignored">${icon(f.showIgnored ? 'eye' : 'eyeOff')} Ignorés</button>` : ''}
    <label class="search">${icon('search')}<input id="q" type="text" placeholder="Rechercher" value="${h(f.query)}" spellcheck="false"><kbd>Ctrl F</kbd></label>
  </div>
  <div class="scroll" id="list"></div>`;
}

function renderList() {
  const el = $('#list');
  if (!el) return;
  const items = filteredFindings();
  if (!items.length) {
    const nothing = !activeFindings().length;
    el.innerHTML = `<div class="empty"><div class="big">${icon(nothing ? 'shieldCheck' : 'search')}</div><h3>${nothing ? 'Aucun problème' : 'Aucun résultat'}</h3>${nothing ? 'Vigie n’a rien trouvé à redire. Beau travail.' : 'Essaie un autre filtre ou une autre recherche.'}</div>`;
    return;
  }
  const groups = new Map();
  for (const f of items) {
    if (!groups.has(f.resource)) groups.set(f.resource, []);
    groups.get(f.resource).push(f);
  }
  const order = [...groups.entries()].sort((a, b) => worstIndex(a[1]) - worstIndex(b[1]) || a[0].localeCompare(b[0]));
  el.innerHTML = order
    .map(([name, list], gi) => {
      const res = store.result.resources.find((r) => r.name === name);
      return `<section class="group" style="animation-delay:${Math.min(gi, 8) * 30}ms">
        <div class="group-head">${icon('cube')}${h(name)}${res?.group ? `<span class="tag">${h(res.group)}</span>` : ''}<span class="n">${list.length}</span></div>
        <div class="list">${list
          .map(
            (f) => `<button class="item ${f.id === store.selectedId ? 'selected' : ''} ${f.ignored ? 'ignored' : ''}" data-action="select" data-id="${f.id}">
              ${sevIco(f.severity)}
              <div style="min-width:0"><div class="t">${h(f.title)}</div><div class="m">${h(f.message)}</div></div>
              <div class="loc" title="${h(f.file)}:${f.line}">&lrm;${h(f.file.replace(/^.*?resources\//, ''))}:${f.line}&lrm;</div>
            </button>`,
          )
          .join('')}</div>
      </section>`;
    })
    .join('');
}

function worstIndex(list) {
  return Math.min(...list.map((f) => SEV_KEYS.indexOf(f.severity)));
}

const LUA_KW = new Set(['and', 'break', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'goto', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while']);
function highlight(line, file) {
  if (!/\.lua$/i.test(file)) return h(line);
  const re = /(--.*$)|("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'?|`[^`]*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(\s*\()?|([\s\S])/g;
  let out = '';
  let m;
  while ((m = re.exec(line))) {
    if (m[1]) out += `<span class="tok-com">${h(m[1])}</span>`;
    else if (m[2]) out += `<span class="tok-str">${h(m[2])}</span>`;
    else if (m[3]) out += `<span class="tok-num">${h(m[3])}</span>`;
    else if (m[4]) {
      if (LUA_KW.has(m[4])) out += `<span class="tok-kw">${m[4]}</span>`;
      else if (m[5]) out += `<span class="tok-fn">${m[4]}</span>`;
      else out += m[4];
      if (m[5]) out += h(m[5]);
    } else out += h(m[6]);
  }
  return out;
}

function renderInspector() {
  const main = $('#main');
  if (!main) return;
  main.querySelector('.inspector')?.remove();
  main.querySelector('.scrim')?.remove();
  const f = store.result?.findings.find((x) => x.id === store.selectedId);
  if (!f || store.page !== 'problems') return;
  const s = SEV[f.severity];
  const code = f.snippet.lines
    .map((l, i) => {
      const no = f.snippet.start + i;
      const hl = no >= f.line && no <= f.endLine;
      return `<div class="ln ${hl ? 'hl' : ''}"><span class="no">${no}</span><span class="src">${highlight(l, f.file) || ' '}</span></div>`;
    })
    .join('');
  const panel = document.createElement('div');
  panel.innerHTML = `<div class="scrim" data-action="close"></div><aside class="inspector" aria-label="Détail du problème">
    <div class="head">
      ${sevIco(f.severity)}
      <div style="min-width:0"><h3>${h(f.title)}</h3><div class="where">${h(f.resource)} · ${CAT[f.category].label}</div></div>
      <button class="close" data-action="close" title="Fermer (Échap)">${icon('x')}</button>
    </div>
    <div class="body">
      <div class="tags">
        <span class="pill" style="background:color-mix(in srgb, ${s.color} 18%, transparent);color:${f.severity === 'medium' ? 'var(--medium-ink)' : s.color}">${icon(s.icon)} ${s.label}</span>
        ${f.event ? `<span class="pill neutral" style="font-family:var(--mono);font-weight:500">${h(f.event)}</span>` : ''}
        ${f.ignored ? `<span class="pill neutral">${icon('eyeOff')} Ignoré</span>` : ''}
      </div>
      <p class="msg">${h(f.message)}</p>
      <div class="code">${code}</div>
      <div style="font-family:var(--mono);font-size:11.5px;color:var(--label-3);margin-top:6px">${h(f.file)}:${f.line}</div>
      <div class="section"><h4 style="color:var(--high)">${icon('question')}Pourquoi c’est un problème</h4><p>${h(f.why)}</p></div>
      <div class="section"><h4 style="color:var(--green)">${icon('bulb')}Comment corriger</h4><p>${h(f.fix)}</p></div>
    </div>
    <div class="actions">
      <button class="btn primary" data-action="open" data-id="${f.id}">${icon('open')} ${store.editor ? 'Ouvrir dans VS Code' : 'Ouvrir le fichier'}</button>
      <button class="btn icon-only" data-action="reveal" data-id="${f.id}" title="Afficher dans l’Explorateur">${icon('folder')}</button>
      <button class="btn icon-only" data-action="copy" data-id="${f.id}" title="Copier l’emplacement">${icon('copy')}</button>
      <button class="btn" data-action="ignore" data-id="${f.id}">${icon(f.ignored ? 'eye' : 'eyeOff')} ${f.ignored ? 'Ne plus ignorer' : 'Ignorer'}</button>
    </div>
  </aside>`;
  main.append(...panel.children);
}

function closeInspector() {
  const el = $('.inspector');
  if (!el) return;
  store.selectedId = null;
  el.classList.add('closing');
  $('.scrim')?.remove();
  $('.item.selected')?.classList.remove('selected');
  setTimeout(() => el.remove(), 260);
}

function isRisky(e) {
  return activeFindings().some((f) => f.event === e.name && f.resource === e.resource && f.severity !== 'info') || (!e.auth && e.sinks > 0);
}

function renderEvents() {
  const ev = store.result.events;
  const open = ev.filter(isRisky).length;
  const opts = [
    ['all', `Tous <span class="n">${ev.length}</span>`],
    ['net', `Événements <span class="n">${ev.filter((e) => e.kind === 'net').length}</span>`],
    ['callback', `Callbacks <span class="n">${ev.filter((e) => e.kind === 'callback').length}</span>`],
    ['open', `À risque <span class="n">${open}</span>`],
  ];
  return `${toolbar('Événements', 'Tout ce qu’un client peut déclencher sur ton serveur')}
  <div class="toolbar" style="padding-top:0">
    ${segmented('events', opts, store.events.mode)}
    <div class="spacer"></div>
    <label class="search">${icon('search')}<input id="qe" type="text" placeholder="Rechercher un événement" value="${h(store.events.query)}" spellcheck="false"><kbd>Ctrl F</kbd></label>
  </div>
  <div class="scroll" id="eventList"></div>`;
}

function renderEventRows() {
  const el = $('#eventList');
  if (!el) return;
  const q = store.events.query.trim().toLowerCase();
  const mode = store.events.mode;
  const rows = store.result.events.filter((e) => {
    if (mode === 'net' && e.kind !== 'net') return false;
    if (mode === 'callback' && e.kind !== 'callback') return false;
    if (mode === 'open' && !isRisky(e)) return false;
    if (q && !`${e.name} ${e.resource}`.toLowerCase().includes(q)) return false;
    return true;
  });
  if (!rows.length) {
    el.innerHTML = `<div class="empty"><div class="big">${icon('bolt')}</div><h3>Aucun événement</h3>Rien ne correspond à ce filtre.</div>`;
    return;
  }
  const alerts = (e) => activeFindings().filter((f) => f.event === e.name && f.resource === e.resource && f.severity !== 'info').length;
  el.innerHTML = `<div class="list" style="animation:rise .45s var(--spring) both"><table class="table">
    <thead><tr><th>Nom</th><th>Type</th><th>Ressource</th><th class="num">Paramètres</th><th class="num">Appels client</th><th>Contrôle</th><th class="num">Alertes</th></tr></thead>
    <tbody>${rows
      .map((e) => {
        const n = alerts(e);
        const status = n ? `<span class="pill warn">${icon('triangle')} À corriger</span>` : e.auth ? `<span class="pill ok">${icon('check')} Vérifié</span>` : e.sinks > 0 ? `<span class="pill warn">${icon('triangle')} Sans contrôle</span>` : `<span class="pill neutral">Aucune action sensible</span>`;
        return `<tr data-action="event-row" data-name="${h(e.name)}" data-resource="${h(e.resource)}" title="${h(e.file)}:${e.line}">
          <td class="mono">${h(e.name)}</td>
          <td>${e.kind === 'net' ? '<span class="pill accent">Événement</span>' : '<span class="pill neutral">Callback</span>'}</td>
          <td class="muted">${h(e.resource)}</td>
          <td class="num">${e.params}</td>
          <td class="num">${e.triggers === undefined ? '–' : e.triggers}</td>
          <td>${status}</td>
          <td class="num">${n ? `<span class="pill" style="background:color-mix(in srgb, var(--critical) 14%, transparent);color:var(--critical)">${n}</span>` : '<span class="muted">0</span>'}</td>
        </tr>`;
      })
      .join('')}</tbody></table></div>`;
}

function renderResources() {
  const list = [...store.result.resources].sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
  return `${toolbar('Ressources', `${plural(list.length, 'ressource analysée', 'ressources analysées')}`)}
  <div class="scroll"><div class="grid res-grid">${list
    .map((r, i) => {
      const own = activeFindings().filter((f) => f.resource === r.name);
      const mini = SEV_KEYS.filter((k) => k !== 'info')
        .map((k) => {
          const n = own.filter((f) => f.severity === k).length;
          return n ? `<i style="background:${SEV[k].color};color:${SEV[k].ink || '#fff'}">${n}</i>` : '';
        })
        .join('');
      return `<button class="res-card" style="animation-delay:${Math.min(i, 14) * 25}ms" data-action="resource" data-name="${h(r.name)}">
        <div class="head"><div class="mini-ring">${ring(r.score, 44, 5)}<b>${r.score}</b></div><div class="meta"><b>${h(r.name)}</b><span>${h(r.group || 'Sans catégorie')}${r.version ? ` · v${h(r.version)}` : ''}</span></div></div>
        <div class="desc">${h(r.description || (r.author ? `Par ${r.author}` : 'Aucune description dans le manifeste.'))}</div>
        <div class="foot"><span>${plural(r.luaFiles, 'fichier', 'fichiers')} · ${plural(r.handlers, 'événement', 'événements')}</span><div class="mini-counts">${mini || `<span class="pill ok">${icon('check')} OK</span>`}</div></div>
      </button>`;
    })
    .join('')}</div></div>`;
}

function exportMarkdown() {
  const r = store.result;
  const lines = [];
  const date = new Date(r.scannedAt);
  lines.push(`# Rapport Vigie`, '', `- Dossier : \`${r.root}\``, `- Date : ${date.toLocaleString('fr-FR')}`, `- Score : **${r.score}/100**`, `- ${r.stats.resources} ressources, ${r.stats.luaFiles} fichiers Lua, ${r.stats.netEvents} événements réseau, ${r.stats.callbacks} callbacks`, '');
  const counts = activeCounts();
  lines.push(`| ${SEV_KEYS.map((k) => SEV[k].label).join(' | ')} |`, `|${SEV_KEYS.map(() => '---').join('|')}|`, `| ${SEV_KEYS.map((k) => counts[k]).join(' | ')} |`, '');
  for (const k of SEV_KEYS) {
    const list = activeFindings().filter((f) => f.severity === k);
    if (!list.length) continue;
    lines.push(`## ${SEV[k].plural} (${list.length})`, '');
    for (const f of list) {
      lines.push(`### ${f.title}`, '', `\`${f.file}:${f.line}\` — ${f.resource}`, '', f.message, '', `**Pourquoi :** ${f.why}`, '', `**Correction :** ${f.fix}`, '');
    }
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vigie-${folderName(r.root).replace(/[^\w-]+/g, '-').toLowerCase()}-${date.toISOString().slice(0, 10)}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  island('Rapport exporté dans Téléchargements', 'ok');
}

function startScan(path, { quiet = false } = {}) {
  if (!path || store.scanning) return;
  store.scanning = true;
  const previous = store.result;
  if (!quiet || !previous) {
    store.view = 'scanning';
    store.progress = { done: 0, total: 0, current: '', phase: 'discover' };
    render();
  } else {
    island('Analyse en cours…', 'busy', 0);
    $('[data-action="rescan"] .ico')?.classList.add('spin');
  }
  scanSource?.close();
  const es = new EventSource(`/api/scan?token=${TOKEN}&path=${encodeURIComponent(path)}`);
  scanSource = es;
  es.addEventListener('progress', (e) => {
    store.progress = JSON.parse(e.data);
    updateScanning();
  });
  es.addEventListener('result', (e) => {
    es.close();
    const result = JSON.parse(e.data);
    store.scanning = false;
    const changedRoot = !previous || previous.root !== result.root;
    store.result = result;
    store.lastPath = result.root;
    if (changedRoot) {
      store.page = 'overview';
      store.filter = { severity: 'all', query: '', resource: null, category: null, showIgnored: false };
      store.selectedId = null;
    } else if (store.selectedId && !result.findings.some((f) => f.id === store.selectedId)) store.selectedId = null;
    store.view = 'app';
    render();
    const n = activeFindings().length;
    if (previous && !changedRoot) {
      const before = new Set(previous.findings.filter((f) => !f.ignored).map((f) => f.id));
      const after = new Set(activeFindings().map((f) => f.id));
      const added = [...after].filter((id) => !before.has(id)).length;
      const removed = [...before].filter((id) => !after.has(id)).length;
      if (added || removed) island(`${added ? `${added} nouveau${added > 1 ? 'x' : ''}` : ''}${added && removed ? ' · ' : ''}${removed ? `${removed} corrigé${removed > 1 ? 's' : ''}` : ''}`, added ? 'warn' : 'ok', 3200);
      else island(`Analyse terminée · aucun changement`, 'ok');
    } else {
      island(`Analyse terminée · ${plural(n, 'problème', 'problèmes')}`, counts().critical ? 'warn' : 'ok', 3000);
    }
    if (store.watch) startWatch();
  });
  es.addEventListener('failure', (e) => {
    es.close();
    store.scanning = false;
    const { message } = JSON.parse(e.data);
    store.view = store.result ? 'app' : 'welcome';
    render();
    island(message, 'err', 5000);
  });
  es.onerror = () => {
    if (es.readyState === EventSource.CLOSED || !store.scanning) return;
    es.close();
    store.scanning = false;
    store.view = store.result ? 'app' : 'welcome';
    render();
    island('La connexion avec Vigie a été perdue', 'err', 5000);
  };
}

function counts() {
  return activeCounts();
}

function startWatch() {
  stopWatch();
  if (!store.result) return;
  watchSource = new EventSource(`/api/watch?token=${TOKEN}&path=${encodeURIComponent(store.result.root)}`);
  watchSource.addEventListener('change', (e) => {
    if (store.scanning) return;
    const { file } = JSON.parse(e.data);
    island(`Modifié : ${file.split('/').pop()}`, 'busy', 0);
    setTimeout(() => startScan(store.result.root, { quiet: true }), 250);
  });
}

function stopWatch() {
  watchSource?.close();
  watchSource = null;
}

async function pick() {
  island('Sélection du dossier…', 'info', 1800, 'folder');
  const { path } = await api('/api/pick', { initial: store.lastPath });
  $('#island').classList.remove('show');
  if (path) startScan(path);
}

function goPage(page) {
  store.page = page;
  if (page === 'problems') {
    store.filter.resource = null;
  }
  store.selectedId = null;
  refreshSidebar();
  renderMain();
  $('#main .scroll')?.scrollTo({ top: 0 });
}

async function handleAction(el, ev) {
  const a = el.dataset.action;
  const r = store.result;
  const find = () => r.findings.find((f) => f.id === el.dataset.id);
  switch (a) {
    case 'pick':
      return pick();
    case 'scan-path':
      return startScan(el.dataset.path);
    case 'forget': {
      ev.stopPropagation();
      const res = await api('/api/recent/remove', { path: el.dataset.path });
      store.recent = res.recent;
      return render();
    }
    case 'rescan':
      return startScan(r.root, { quiet: true });
    case 'export':
      return exportMarkdown();
    case 'page':
      return goPage(el.dataset.page);
    case 'resource':
      store.page = 'problems';
      store.filter = { ...store.filter, resource: el.dataset.name, severity: 'all', category: null };
      store.selectedId = null;
      refreshSidebar();
      return renderMain();
    case 'filter-sev':
      store.page = 'problems';
      store.filter = { ...store.filter, severity: el.dataset.sev, resource: null, category: null };
      refreshSidebar();
      return renderMain();
    case 'filter-cat':
      store.page = 'problems';
      store.filter = { ...store.filter, category: el.dataset.cat, severity: 'all', resource: null };
      refreshSidebar();
      return renderMain();
    case 'clear-resource':
      store.filter.resource = null;
      refreshSidebar();
      return renderMain();
    case 'clear-cat':
      store.filter.category = null;
      return renderMain();
    case 'toggle-ignored':
      store.filter.showIgnored = !store.filter.showIgnored;
      return renderMain();
    case 'seg': {
      const seg = el.dataset.seg;
      el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
      syncSegments(el.parentElement.parentElement);
      if (seg === 'severity') {
        store.filter.severity = el.dataset.value;
        renderList();
      } else if (seg === 'events') {
        store.events.mode = el.dataset.value;
        renderEventRows();
      }
      return;
    }
    case 'select': {
      store.selectedId = el.dataset.id;
      document.querySelectorAll('.item.selected').forEach((x) => x.classList.remove('selected'));
      el.classList.add('selected');
      return renderInspector();
    }
    case 'close':
      return closeInspector();
    case 'open': {
      const f = find();
      const res = await api('/api/open', { absPath: f.absPath, line: f.line, column: f.column });
      return res.ok ? island(store.editor ? 'Ouvert dans VS Code' : 'Fichier ouvert', 'ok', 1800, 'open') : island(res.error || 'Impossible d’ouvrir le fichier', 'err');
    }
    case 'reveal': {
      const f = find();
      await api('/api/reveal', { absPath: f.absPath });
      return;
    }
    case 'copy': {
      const f = find();
      await navigator.clipboard.writeText(`${f.absPath}:${f.line}`);
      return island('Emplacement copié', 'ok', 1600, 'copy');
    }
    case 'ignore': {
      const f = find();
      const ignored = !f.ignored;
      const res = await api('/api/ignore', { id: f.id, ignored });
      f.ignored = ignored;
      if (res.score !== null) {
        r.score = res.score;
        for (const x of res.resources || []) {
          const row = r.resources.find((y) => y.name === x.name);
          if (row) row.score = x.score;
        }
      }
      if (ignored && !store.filter.showIgnored) store.selectedId = null;
      refreshSidebar();
      renderMain();
      return island(ignored ? 'Problème ignoré' : 'Problème réactivé', 'ok', 1600, ignored ? 'eyeOff' : 'eye');
    }
    case 'watch':
      store.watch = !store.watch;
      localStorage.setItem('vigie.watch', store.watch ? '1' : '0');
      el.classList.toggle('on', store.watch);
      if (store.watch) {
        startWatch();
        island('Surveillance activée', 'ok', 1800, 'radar');
      } else {
        stopWatch();
        island('Surveillance désactivée', 'info', 1600, 'radar');
      }
      return;
    case 'theme':
      store.theme = el.dataset.theme;
      localStorage.setItem('vigie.theme', store.theme);
      applyTheme();
      el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
      return;
    case 'event-row': {
      const name = el.dataset.name;
      const resource = el.dataset.resource;
      const hit = activeFindings().find((f) => f.event === name && f.resource === resource);
      if (hit) {
        store.page = 'problems';
        store.filter = { severity: 'all', query: '', resource: null, category: null, showIgnored: false };
        store.selectedId = hit.id;
        refreshSidebar();
        renderMain();
        $('.item.selected')?.scrollIntoView({ block: 'center' });
        return;
      }
      const e = r.events.find((x) => x.name === name && x.resource === resource);
      const res = await api('/api/open', { absPath: e.absPath, line: e.line });
      if (res.ok) island('Ouvert dans VS Code', 'ok', 1600, 'open');
      return;
    }
    default:
  }
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  handleAction(el, ev);
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'q') {
    store.filter.query = ev.target.value;
    renderList();
  } else if (ev.target.id === 'qe') {
    store.events.query = ev.target.value;
    renderEventRows();
  }
});

document.addEventListener('keydown', (ev) => {
  const ctrl = ev.ctrlKey || ev.metaKey;
  if (ctrl && ev.key.toLowerCase() === 'r') {
    ev.preventDefault();
    if (store.result && !store.scanning) startScan(store.result.root, { quiet: true });
    return;
  }
  if (ctrl && ev.key.toLowerCase() === 'f') {
    const input = $('#q') || $('#qe');
    if (input) {
      ev.preventDefault();
      input.focus();
      input.select();
    }
    return;
  }
  if (ev.key === 'Escape') {
    if (document.activeElement?.tagName === 'INPUT' && document.activeElement.value) {
      document.activeElement.value = '';
      document.activeElement.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    closeInspector();
    return;
  }
  if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && store.page === 'problems' && store.view === 'app') {
    const items = [...document.querySelectorAll('.item')];
    if (!items.length) return;
    ev.preventDefault();
    const i = items.findIndex((x) => x.dataset.id === store.selectedId);
    const next = items[Math.max(0, Math.min(items.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))] || items[0];
    handleAction(next, ev);
    next.scrollIntoView({ block: 'nearest' });
    return;
  }
  if (ev.key === 'Enter' && ev.target.matches?.('.recent-item')) handleAction(ev.target, ev);
});

window.addEventListener('resize', () => syncSegments());
setInterval(() => api('/api/ping', {}).catch(() => {}), 20000);

async function boot() {
  applyTheme();
  const state = await api('/api/state');
  store.recent = state.recent || [];
  store.editor = state.editor;
  store.lastPath = state.lastPath;
  store.view = 'welcome';
  render();
}

boot();
