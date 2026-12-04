import luaparse from 'luaparse';

const COMPOUND = ['..=', '<<=', '>>=', '//=', '+=', '-=', '*=', '/=', '%=', '^=', '&=', '|='];

export function normalizeCfx(src) {
  const out = src.split('');
  const n = src.length;
  let i = 0;
  const blank = (a, b) => {
    for (let k = a; k < b; k++) if (out[k] !== '\n' && out[k] !== '\r') out[k] = ' ';
  };
  const longBracket = (pos) => {
    if (src[pos] !== '[') return -1;
    let j = pos + 1;
    while (src[j] === '=') j++;
    return src[j] === '[' ? j - pos - 1 : -1;
  };
  const skipLong = (pos, level) => {
    const close = ']' + '='.repeat(level) + ']';
    const end = src.indexOf(close, pos);
    return end === -1 ? n : end + close.length;
  };

  while (i < n) {
    const c = src[i];
    if (c === '-' && src[i + 1] === '-') {
      const level = longBracket(i + 2);
      if (level >= 0) i = skipLong(i + 2, level);
      else {
        const nl = src.indexOf('\n', i);
        i = nl === -1 ? n : nl;
      }
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      blank(i, stop);
      i = stop;
      continue;
    }
    if (c === '[') {
      const level = longBracket(i);
      if (level >= 0) {
        i = skipLong(i, level);
        continue;
      }
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      i = j + 1;
      continue;
    }
    if (c === '`') {
      const end = src.indexOf('`', i + 1);
      if (end !== -1) {
        const body = src.slice(i + 1, end);
        const q = body.includes('"') ? "'" : '"';
        out[i] = q;
        out[end] = q;
        i = end + 1;
        continue;
      }
    }
    if (c === '!' && src[i + 1] === '=') {
      out[i] = '~';
      i += 2;
      continue;
    }
    if (c === '?' && (src[i + 1] === '.' || src[i + 1] === '[')) {
      out[i] = ' ';
      i++;
      continue;
    }
    if (c === '<' && src.startsWith('<const>', i)) {
      blank(i, i + 7);
      i += 7;
      continue;
    }
    if (c === '<' && src.startsWith('<close>', i)) {
      blank(i, i + 7);
      i += 7;
      continue;
    }
    const op = COMPOUND.find((o) => src.startsWith(o, i));
    if (op && !(op === '..=' && src[i - 1] === '.')) {
      blank(i, i + op.length - 1);
      i += op.length;
      continue;
    }
    i++;
  }
  return out.join('');
}

export function parseLua(src) {
  const code = normalizeCfx(src);
  try {
    const ast = luaparse.parse(code, {
      luaVersion: '5.3',
      locations: true,
      ranges: true,
      comments: false,
      scope: false,
      encodingMode: 'none',
    });
    return { ast, error: null };
  } catch (e) {
    return { ast: null, error: { message: cleanParseMessage(e.message), line: e.line || 1, column: e.column || 0 } };
  }
}

function cleanParseMessage(msg) {
  return msg.replace(/^\[\d+:\d+\]\s*/, '');
}

export function walk(node, visit, parent = null) {
  if (!node || typeof node !== 'object') return;
  if (visit(node, parent) === false) return;
  for (const key in node) {
    if (key === 'loc' || key === 'range') continue;
    const v = node[key];
    if (Array.isArray(v)) {
      for (const child of v) if (child && typeof child.type === 'string') walk(child, visit, node);
    } else if (v && typeof v.type === 'string') walk(v, visit, node);
  }
}

export function isCall(node) {
  return node && (node.type === 'CallExpression' || node.type === 'StringCallExpression' || node.type === 'TableCallExpression');
}

export function callArgs(node) {
  if (node.type === 'CallExpression') return node.arguments;
  if (node.type === 'StringCallExpression') return [node.argument];
  if (node.type === 'TableCallExpression') return [node.arguments];
  return [];
}

export function exprName(node) {
  if (!node) return '';
  switch (node.type) {
    case 'Identifier':
      return node.name;
    case 'MemberExpression':
      return `${exprName(node.base)}${node.indexer}${node.identifier.name}`;
    case 'IndexExpression': {
      const key = strValue(node.index);
      return key !== null ? `${exprName(node.base)}.${key}` : `${exprName(node.base)}[]`;
    }
    case 'CallExpression':
    case 'StringCallExpression':
    case 'TableCallExpression':
      return `${exprName(node.base)}()`;
    default:
      return '';
  }
}

export function calleeName(call) {
  return exprName(call.base);
}

export function lastSegment(name) {
  const m = name.match(/([A-Za-z_][A-Za-z0-9_]*)$/);
  return m ? m[1] : name;
}

export function strValue(node) {
  if (!node || node.type !== 'StringLiteral') return null;
  const raw = node.raw;
  if (raw.startsWith('[')) {
    const m = raw.match(/^\[(=*)\[\n?([\s\S]*)\]\1\]$/);
    return m ? m[2] : null;
  }
  const body = raw.slice(1, -1);
  return body.replace(/\\(n|t|r|\\|"|'|\n)/g, (_, ch) => ({ n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'", '\n': '\n' })[ch]);
}

export function identifiersIn(node, acc = new Set()) {
  walk(node, (n) => {
    if (n.type === 'Identifier') acc.add(n.name);
    if (n.type === 'FunctionDeclaration' && n !== node) return false;
  });
  return acc;
}

export function rootIdentifier(node) {
  let cur = node;
  while (cur) {
    if (cur.type === 'Identifier') return cur.name;
    if (cur.type === 'MemberExpression' || cur.type === 'IndexExpression') cur = cur.base;
    else if (isCall(cur)) cur = cur.base;
    else return null;
  }
  return null;
}
