import { walk, isCall, callArgs, calleeName, lastSegment, identifiersIn, rootIdentifier } from './lua.js';

const VALUE_SINKS = {
  money: ['addmoney', 'addaccountmoney', 'setaccountmoney', 'setmoney', 'addcash', 'addbank', 'givemoney', 'addbalance', 'addblackmoney', 'giveaccountmoney', 'addplayermoney'],
  item: ['additem', 'addinventoryitem', 'giveitem', 'setitem', 'addplayeritem'],
  weapon: ['addweapon', 'giveweapon', 'giveweapontoplayer'],
  perm: ['setjob', 'setgroup', 'addgroup', 'setgrade', 'setpermission', 'setpermissions', 'addpermission', 'setadmin', 'setrank', 'setgang'],
};
const SINK_LABEL = { money: "de l'argent", item: 'un objet', weapon: 'une arme', perm: 'un métier ou des droits' };

const TARGET_SINKS = ['removemoney', 'removeaccountmoney', 'removeitem', 'removeinventoryitem', 'removeweapon', 'dropplayer', 'setentitycoords', 'setentityhealth', 'kick', 'ban', 'banplayer', 'kickplayer'];
const ENTITY_SINKS = ['deleteentity', 'setentitycoords', 'freezeentityposition', 'setvehicledoorslocked', 'setentityrotation'];
const PLAYER_LOOKUP = /(GetPlayerFromId|GetPlayer|getPlayer|GetCharacter|GetPlayerPed|GetPlayerData|Player)$/;
const ENTITY_LOOKUP = /^(NetworkGetEntityFromNetworkId|NetToVeh|NetToPed|NetToObj|NetToEnt)$/;
const CODE_SINKS = ['load', 'loadstring', 'dofile', 'os.execute', 'io.popen', 'io.open', 'io.lines'];
const SQL_CALL = /^(MySQL\.|exports\.(oxmysql|ghmattimysql|mysql-async)[:.])/;
const YIELD_CALL = /(^|\.)(Wait|Await|await)$|Await$|^lib\.callback\.await$|^PerformHttpRequestAwait$|^Citizen\.Await$/;

const AUTH_NAME = /perm|admin|staff|ace|allow|authori|whitelist|job|grade|group|rank|owner|owns|dist|near|zone|cooldown|rate|access|duty|licen|police|^can[A-Z_]|^has[A-Z_]|^is[A-Z_]|verify|check|getmoney|getaccount|count|search|remove|pay|take|consume|getitem/i;
const AUTH_FIELD = /^(job|grade|group|gang|permission|permissions|rank|admin|onduty|duty)$/i;
const BOUND_NAME = /valid|sanit|clamp|bound|limit|check|min$|max$/i;

export function analyzeHandler(reg, file, ctx, emit) {
  const fn = reg.fn;
  const params = fn.parameters || [];
  const kind = reg.kind === 'callback' ? 'callback' : 'event';
  const tainted = new Set();
  let varargTainted = false;
  const playerVars = new Set();

  params.forEach((p, i) => {
    if (p.type === 'VarargLiteral') {
      varargTainted = true;
      return;
    }
    if (kind === 'callback') {
      if (i === reg.cb.sourceIndex) playerVars.add(p.name);
      else if (i >= reg.cb.firstTainted) tainted.add(p.name);
    } else tainted.add(p.name);
  });
  const shadowsSource = params.some((p) => p.name === 'source');
  if (kind === 'event' && !shadowsSource) playerVars.add('source');

  const assignments = [];
  const calls = [];
  const ifs = [];
  const forLoops = [];
  walk(fn.body ? { type: 'Chunk', body: fn.body } : fn, (n) => {
    if (n.type === 'LocalStatement' || n.type === 'AssignmentStatement') assignments.push(n);
    else if (n.type === 'ForGenericStatement') forLoops.push(n);
    else if (n.type === 'IfStatement') ifs.push(n);
    if (isCall(n)) calls.push(n);
  });

  const collectTaint = (expr, ids) => {
    if (!expr) return;
    switch (expr.type) {
      case 'Identifier':
        if (tainted.has(expr.name) && !/^(to|from)?slot(id)?$/i.test(expr.name)) ids.add(expr.name);
        return;
      case 'VarargLiteral':
        if (varargTainted) ids.add('...');
        return;
      case 'IndexExpression':
      case 'MemberExpression':
        collectTaint(expr.base, ids);
        return;
      case 'CallExpression':
      case 'StringCallExpression':
      case 'TableCallExpression':
        if (expr.base.type === 'MemberExpression' && expr.base.indexer === ':') collectTaint(expr.base.base, ids);
        for (const a of callArgs(expr)) collectTaint(a, ids);
        return;
      case 'BinaryExpression':
      case 'LogicalExpression':
        collectTaint(expr.left, ids);
        collectTaint(expr.right, ids);
        return;
      case 'UnaryExpression':
        collectTaint(expr.argument, ids);
        return;
      case 'TableConstructorExpression':
        for (const f of expr.fields) collectTaint(f.value, ids);
        return;
      default:
    }
  };
  const isTaintedExpr = (expr) => {
    const ids = new Set();
    collectTaint(expr, ids);
    return ids.size > 0;
  };

  const targetVars = new Set();
  const entityVars = new Set();
  const sanitized = new Set();
  for (let pass = 0; pass < 2; pass++) {
    for (const a of assignments) {
      a.variables.forEach((v, i) => {
        const init = a.init[i] ?? a.init[a.init.length - 1];
        if (!init || v.type !== 'Identifier') return;
        if (init.type === 'Identifier' && playerVars.has(init.name)) playerVars.add(v.name);
        if (init.type === 'Identifier' && init.name === 'source' && kind === 'event' && !shadowsSource) playerVars.add(v.name);
        if (isTaintedExpr(init)) {
          tainted.add(v.name);
          if (isCall(init)) {
            const cname = calleeName(init);
            if (PLAYER_LOOKUP.test(cname)) targetVars.add(v.name);
            if (ENTITY_LOOKUP.test(lastSegment(cname))) entityVars.add(v.name);
            if (isBoundCall(cname, ctx)) sanitized.add(v.name);
          }
          if (init.type === 'Identifier' && targetVars.has(init.name)) targetVars.add(v.name);
          if (init.type === 'Identifier' && entityVars.has(init.name)) entityVars.add(v.name);
        } else if (isCall(init) && PLAYER_LOOKUP.test(calleeName(init))) {
          const arg = callArgs(init)[0];
          if (arg && arg.type === 'Identifier' && targetVars.has(arg.name)) targetVars.add(v.name);
        }
      });
    }
    for (const f of forLoops) {
      if (f.iterators.some(isTaintedExpr)) f.variables.forEach((v) => tainted.add(v.name));
    }
  }

  const conditionInfo = (cond) => {
    let auth = false;
    const bounded = new Set();
    walk(cond, (n) => {
      if (isCall(n)) {
        const cname = calleeName(n);
        const short = lastSegment(cname);
        if (AUTH_NAME.test(short) || isAuthFunction(short, ctx)) auth = true;
        if (isBoundCall(cname, ctx)) for (const a of callArgs(n)) identifiersIn(a, bounded);
      }
      if ((n.type === 'MemberExpression' && AUTH_FIELD.test(n.identifier.name)) || (n.type === 'IndexExpression' && n.index.type === 'StringLiteral' && AUTH_FIELD.test(n.index.raw.slice(1, -1)))) auth = true;
      if (n.type === 'UnaryExpression' && n.operator === '#' && n.argument.type === 'BinaryExpression' && n.argument.operator === '-') auth = true;
      if (n.type === 'BinaryExpression' && ['<', '>', '<=', '>=', '==', '~='].includes(n.operator)) {
        const isNil = (x) => x.type === 'NilLiteral';
        const isLiteral = (x) => /Literal$/.test(x.type);
        if (!isNil(n.left) && !isNil(n.right)) {
          identifiersIn(n.left, bounded);
          identifiersIn(n.right, bounded);
          const lt = isTaintedExpr(n.left);
          const rt = isTaintedExpr(n.right);
          if ((n.operator === '==' || n.operator === '~=') && lt !== rt && !isLiteral(lt ? n.right : n.left)) auth = true;
          const stateful = (x) => x.type === 'MemberExpression' || x.type === 'IndexExpression' || isCall(x);
          if (!['==', '~='].includes(n.operator) && !lt && !rt && (stateful(n.left) || stateful(n.right))) auth = true;
        }
      }
    });
    return { auth, bounded };
  };

  const guardsFor = (node) => {
    const start = node.range[0];
    let auth = false;
    const bounded = new Set(sanitized);
    for (const g of ifs) {
      let applies = false;
      let upto = g.clauses.length;
      if (g.range[1] <= start) {
        applies = g.clauses.some((c) => c.body.some((s) => s.type === 'ReturnStatement' || s.type === 'BreakStatement' || (s.type === 'CallStatement' && /^(CancelEvent|DropPlayer)$/.test(lastSegment(calleeName(s.expression))))));
      } else if (g.range[0] <= start && g.range[1] >= node.range[1]) {
        const idx = g.clauses.findIndex((c) => c.body.some((s) => s.range[0] <= start && s.range[1] >= node.range[1]));
        if (idx >= 0) {
          applies = true;
          upto = idx + 1;
        }
      }
      if (!applies) continue;
      for (const c of g.clauses.slice(0, upto)) {
        if (!c.condition) continue;
        const info = conditionInfo(c.condition);
        if (info.auth) auth = true;
        for (const b of info.bounded) bounded.add(b);
      }
    }
    for (const c of calls) {
      if (c.range[1] > start) continue;
      const cname = calleeName(c);
      if (/^(assert|lib\.assert)$/.test(cname)) {
        const info = conditionInfo(c);
        if (info.auth) auth = true;
        for (const b of info.bounded) bounded.add(b);
      }
    }
    return { auth, bounded };
  };

  const taintedIdsIn = (args) => {
    const ids = new Set();
    for (const a of args) collectTaint(a, ids);
    return ids;
  };

  const label = reg.name?.exact ? `« ${reg.name.exact} »` : 'ce gestionnaire';
  const base = { event: reg.name?.exact ?? reg.name?.prefix ?? null, handlerKind: kind };

  for (const call of calls) {
    const cname = calleeName(call);
    const short = lastSegment(cname).toLowerCase();
    const args = callArgs(call);
    if (call.base.type === 'Identifier' && ctx.localFunctions.has(call.base.name)) continue;

    const valueCat = Object.keys(VALUE_SINKS).find((k) => VALUE_SINKS[k].includes(short));
    if (valueCat) {
      const g = guardsFor(call);
      const ids = taintedIdsIn(args);
      const owner = rootIdentifier(call.base);
      const ownerTarget = owner && targetVars.has(owner);
      if (ownerTarget) ids.add(owner);
      const unbounded = [...ids].filter((id) => !g.bounded.has(id) && !playerVars.has(id));
      let rule = null;
      if (!g.auth) {
        if (ids.size === 0 && !ownerTarget) rule = 'value-fixed-open';
        else if (unbounded.length === ids.size && ids.size > 0) rule = 'value-tainted-open';
        else rule = 'value-tainted-bounded';
      } else if (ids.size > 0 && unbounded.length === ids.size) rule = 'value-tainted-authed';
      if (rule) {
        const sev = { 'value-tainted-open': 'critical', 'value-tainted-bounded': 'high', 'value-fixed-open': 'high', 'value-tainted-authed': 'low' }[rule];
        const detail = ids.size ? ` Valeur(s) venant du client : ${[...ids].join(', ')}.` : '';
        emit({ ...base, rule, severity: sev, node: call, message: `${label} donne ${SINK_LABEL[valueCat]} via ${cname}().${detail}` });
      }
      continue;
    }

    if (TARGET_SINKS.includes(short)) {
      const owner = rootIdentifier(call.base);
      const ids = taintedIdsIn(args);
      const onTarget = (owner && targetVars.has(owner)) || (short === 'dropplayer' && ids.size > 0) || (args[0] && isCall(args[0]) && PLAYER_LOOKUP.test(calleeName(args[0])) && isTaintedExpr(args[0])) || (args[0] && args[0].type === 'Identifier' && targetVars.has(args[0].name));
      if (onTarget) {
        const g = guardsFor(call);
        if (!g.auth) emit({ ...base, rule: 'target-open', severity: 'high', node: call, message: `${label} appelle ${cname}() sur un joueur dont l'identifiant vient du client.` });
        continue;
      }
    }

    if (ENTITY_SINKS.includes(short)) {
      const a0 = args[0];
      const fromClient = a0 && ((a0.type === 'Identifier' && entityVars.has(a0.name)) || (isCall(a0) && ENTITY_LOOKUP.test(lastSegment(calleeName(a0))) && isTaintedExpr(a0)));
      if (fromClient && !guardsFor(call).auth) {
        emit({ ...base, rule: 'entity-open', severity: 'high', node: call, message: `${label} appelle ${cname}() sur une entité désignée par le client.` });
      }
      continue;
    }

    if (CODE_SINKS.includes(cname) && taintedIdsIn(args).size > 0) {
      emit({ ...base, rule: 'code-exec', severity: 'critical', node: call, message: `${label} passe une valeur du client à ${cname}().` });
      continue;
    }

    if (short === 'executecommand') {
      const g = guardsFor(call);
      const ids = taintedIdsIn(args);
      if (ids.size > 0) emit({ ...base, rule: 'command-tainted', severity: g.auth ? 'medium' : 'critical', node: call, message: `${label} construit une commande avec : ${[...ids].join(', ')}.` });
      else if (!g.auth) emit({ ...base, rule: 'command-open', severity: 'medium', node: call, message: `${label} lance une commande console sans vérification.` });
      continue;
    }

    if (SQL_CALL.test(cname) && args[0]) {
      const q = args[0];
      const concat = q.type === 'BinaryExpression' && q.operator === '..';
      const formatted = isCall(q) && /format$/.test(calleeName(q));
      if ((concat || formatted) && isTaintedExpr(q)) {
        emit({ ...base, rule: 'sql-injection', severity: guardsFor(call).auth ? 'high' : 'critical', node: call, message: `${label} assemble une requête SQL avec une valeur du client.` });
      }
      continue;
    }

    if ((short === 'triggerclientevent' || short === 'triggerlatentclientevent') && args[1]) {
      const all = args[1].type === 'UnaryExpression' && args[1].operator === '-' && args[1].argument.raw === '1';
      if (all && taintedIdsIn(args.slice(2)).size > 0 && !guardsFor(call).auth) {
        emit({ ...base, rule: 'broadcast-open', severity: 'low', node: call, message: `${label} renvoie à tous les joueurs des données reçues du client.` });
      }
    }
  }

  let sinkCount = 0;
  for (const call of calls) {
    const short = lastSegment(calleeName(call)).toLowerCase();
    if (Object.values(VALUE_SINKS).some((l) => l.includes(short)) || TARGET_SINKS.includes(short) || ENTITY_SINKS.includes(short) || short === 'executecommand') sinkCount++;
  }
  const summary = {
    auth: ifs.some((g) => g.clauses.some((c) => c.condition && conditionInfo(c.condition).auth)),
    sinks: sinkCount,
    params: kind === 'callback' ? Math.max(0, params.length - reg.cb.firstTainted) : params.length,
  };

  if (kind === 'event' && !shadowsSource) {
    const firstYield = calls.filter((c) => YIELD_CALL.test(calleeName(c))).sort((a, b) => a.range[0] - b.range[0])[0];
    if (firstYield) {
      let late = null;
      walk({ type: 'Chunk', body: fn.body }, (n) => {
        if (late) return false;
        if (n.type === 'Identifier' && n.name === 'source' && n.range[0] > firstYield.range[1]) late = n;
      });
      if (late) emit({ ...base, rule: 'source-after-wait', severity: 'medium', node: late, message: `${label} lit source après ${calleeName(firstYield)}() (ligne ${firstYield.loc.start.line}).` });
    }
  }
  return summary;
}

function isBoundCall(cname, ctx) {
  if (/^(math\.(min|max|floor|ceil)|lib\.math\.clamp|math\.clamp|tonumber|type)$/.test(cname)) return cname !== 'tonumber' && cname !== 'math.floor' && cname !== 'math.ceil';
  const short = lastSegment(cname);
  return BOUND_NAME.test(short) && ctx.localFunctions.has(short);
}

const authCache = new WeakMap();
function isAuthFunction(name, ctx) {
  const fn = ctx.localFunctions.get(name);
  if (!fn) return false;
  if (authCache.has(fn)) return authCache.get(fn);
  authCache.set(fn, false);
  let hit = false;
  walk({ type: 'Chunk', body: fn.body }, (n) => {
    if (hit) return false;
    if (isCall(n)) {
      const short = lastSegment(calleeName(n));
      if (/IsPlayerAceAllowed|perm|admin|staff|whitelist|job|grade|group/i.test(short)) hit = true;
    }
    if (n.type === 'MemberExpression' && AUTH_FIELD.test(n.identifier.name)) hit = true;
  });
  authCache.set(fn, hit);
  return hit;
}
