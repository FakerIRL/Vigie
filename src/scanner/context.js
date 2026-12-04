import { walk, isCall, callArgs, calleeName, lastSegment, strValue, exprName } from './lua.js';

const CALLBACK_REGISTER = [
  { re: /^lib\.callback\.register$/, sourceIndex: 0, firstTainted: 1 },
  { re: /(^|\.)RegisterServerCallback$/, sourceIndex: 0, firstTainted: 2 },
  { re: /(^|\.)CreateCallback$/, sourceIndex: 0, firstTainted: 2 },
  { re: /(^|[.:])RegisterCallback$/, sourceIndex: 0, firstTainted: 2 },
];

const CLIENT_CALLBACK_CALL = /^(lib\.callback|lib\.callback\.await|.*\.TriggerServerCallback|.*\.TriggerCallback)$/;

export function buildFileContext(file, resourceName) {
  const ctx = {
    localFunctions: new Map(),
    constants: new Map(),
    registrations: [],
    netNames: [],
    handlers: [],
    triggers: [],
    requires: [],
    dynamicRequire: false,
  };
  const { ast } = file;
  if (!ast) return ctx;

  for (const st of ast.body) {
    if (st.type === 'LocalStatement') {
      st.variables.forEach((v, i) => {
        const init = st.init[i];
        if (!init) return;
        if (init.type === 'StringLiteral') ctx.constants.set(v.name, strValue(init));
        if (init.type === 'FunctionDeclaration') ctx.localFunctions.set(v.name, init);
      });
    }
  }
  walk(ast, (node) => {
    if (node.type === 'FunctionDeclaration' && node.identifier) {
      const name = exprName(node.identifier);
      if (name) ctx.localFunctions.set(lastSegment(name), node);
    }
  });

  const resolve = (node) => resolveString(node, ctx, resourceName);

  walk(ast, (node) => {
    if (!isCall(node)) return;
    const name = calleeName(node);
    const args = callArgs(node);
    const short = lastSegment(name);
    const loc = node.loc;

    if (short === 'RegisterNetEvent' || short === 'RegisterServerEvent') {
      const ev = resolve(args[0]);
      const fn = resolveFunction(args[1], ctx);
      ctx.registrations.push({ kind: 'net', name: ev, fn, node, loc, via: short });
      return;
    }
    if (short === 'AddEventHandler' || name === 'on' || name === 'onNet') {
      const ev = resolve(args[0]);
      const fn = resolveFunction(args[1], ctx);
      ctx.registrations.push({ kind: 'local', name: ev, fn, node, loc, via: short });
      return;
    }
    const cb = CALLBACK_REGISTER.find((c) => c.re.test(name));
    if (cb) {
      const ev = resolve(args[0]);
      const fn = resolveFunction(args[1], ctx);
      ctx.registrations.push({ kind: 'callback', name: ev, fn, node, loc, via: name, cb });
      return;
    }
    if (short === 'TriggerServerEvent' || short === 'TriggerLatentServerEvent') {
      ctx.triggers.push({ kind: 'toServer', name: resolve(args[0]), loc });
      return;
    }
    if (CLIENT_CALLBACK_CALL.test(name)) {
      ctx.triggers.push({ kind: 'callback', name: resolve(args[0]), loc });
      return;
    }
    if (short === 'TriggerEvent') {
      ctx.triggers.push({ kind: 'local', name: resolve(args[0]), loc });
      return;
    }
    if (short === 'TriggerClientEvent' || short === 'TriggerLatentClientEvent') {
      ctx.triggers.push({ kind: 'toClient', name: resolve(args[0]), loc });
      return;
    }
    if (short === 'require' && (name === 'require' || name === 'lib.require')) {
      const target = resolve(args[0]);
      if (target && target.exact !== undefined) ctx.requires.push({ module: target.exact, loc });
      else ctx.dynamicRequire = true;
      return;
    }
    if (name === 'lib.load' || name === 'LoadResourceFile') ctx.dynamicRequire = true;
  });

  return ctx;
}

function resolveFunction(node, ctx) {
  if (!node) return null;
  if (node.type === 'FunctionDeclaration') return node;
  if (node.type === 'Identifier') return ctx.localFunctions.get(node.name) || null;
  if (node.type === 'MemberExpression') return ctx.localFunctions.get(node.identifier.name) || null;
  return null;
}

export function resolveString(node, ctx, resourceName) {
  if (!node) return null;
  switch (node.type) {
    case 'StringLiteral': {
      const v = strValue(node);
      return v === null ? null : { exact: v };
    }
    case 'Identifier':
      return ctx.constants.has(node.name) ? { exact: ctx.constants.get(node.name) } : null;
    case 'BinaryExpression': {
      if (node.operator !== '..') return null;
      const left = resolveString(node.left, ctx, resourceName);
      if (!left) return null;
      if (left.prefix !== undefined) return left;
      const right = resolveString(node.right, ctx, resourceName);
      if (right && right.exact !== undefined) return { exact: left.exact + right.exact };
      if (right && right.prefix !== undefined) return { prefix: left.exact + right.prefix };
      return { prefix: left.exact };
    }
    case 'CallExpression':
    case 'StringCallExpression': {
      const name = calleeName(node);
      if (name === 'GetCurrentResourceName') return { exact: resourceName };
      if (node.base.type === 'MemberExpression' && node.base.identifier.name === 'format') {
        let tpl = resolveString(node.base.base, ctx, resourceName);
        if (!tpl && node.base.base.type === 'ParenthesisExpression') tpl = resolveString(node.base.base.expression, ctx, resourceName);
        if (!tpl || tpl.exact === undefined) return null;
        const args = callArgs(node);
        let i = 0;
        let out = '';
        const s = tpl.exact;
        for (let k = 0; k < s.length; k++) {
          if (s[k] === '%' && s[k + 1] === 's') {
            const r = resolveString(args[i++], ctx, resourceName);
            if (!r || r.exact === undefined) return { prefix: out + (r && r.prefix !== undefined ? r.prefix : '') };
            out += r.exact;
            k++;
          } else out += s[k];
        }
        return { exact: out };
      }
      return null;
    }
    case 'ParenthesisExpression':
      return resolveString(node.expression, ctx, resourceName);
    default:
      return null;
  }
}
