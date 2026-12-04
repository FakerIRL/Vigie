import { parseLua, isCall, callArgs, strValue } from './lua.js';

const LIST_KEYS = {
  client_script: 'client',
  client_scripts: 'client',
  server_script: 'server',
  server_scripts: 'server',
  shared_script: 'shared',
  shared_scripts: 'shared',
  file: 'files',
  files: 'files',
  dependency: 'dependencies',
  dependencies: 'dependencies',
  ui_page: 'ui_page',
  loadscreen: 'loadscreen',
  data_file: null,
};

export function parseManifest(src) {
  const { ast, error } = parseLua(src);
  const m = {
    props: {},
    client: [],
    server: [],
    shared: [],
    files: [],
    dependencies: [],
    ui_page: [],
    loadscreen: [],
    error,
  };
  if (!ast) return m;

  const collect = (node, acc) => {
    if (!node) return;
    if (node.type === 'StringLiteral') {
      const v = strValue(node);
      if (v !== null) acc.push({ value: v, line: node.loc.start.line });
    } else if (node.type === 'TableConstructorExpression') {
      for (const f of node.fields) collect(f.value, acc);
    }
  };

  for (const st of ast.body) {
    if (st.type !== 'CallStatement') continue;
    let call = st.expression;
    const chain = [];
    while (isCall(call)) {
      chain.unshift(call);
      call = call.base;
    }
    if (call.type !== 'Identifier') continue;
    const key = call.name;
    const values = [];
    for (const c of chain) for (const a of callArgs(c)) collect(a, values);
    if (key in LIST_KEYS) {
      const bucket = LIST_KEYS[key];
      if (bucket === 'files' && key === 'data_file') continue;
      if (bucket) {
        const target = bucket === 'files' && key === 'data_file' ? null : m[bucket];
        if (target) {
          if (bucket === 'files' || bucket === 'client' || bucket === 'server' || bucket === 'shared' || bucket === 'dependencies' || bucket === 'ui_page' || bucket === 'loadscreen') {
            target.push(...values.map((v) => ({ ...v, key })));
          }
        }
      }
    } else if (values.length) {
      m.props[key] = { value: values[0].value, line: values[0].line };
    } else {
      m.props[key] = { value: true, line: call.loc.start.line };
    }
  }
  return m;
}

const globCache = new Map();

export function globToRegex(pattern) {
  if (globCache.has(pattern)) return globCache.get(pattern);
  let re = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '*') {
      if (pattern[i + 1] === '*') {
        if (pattern[i + 2] === '/') {
          re += '(?:.*/)?';
          i += 2;
        } else {
          re += '.*';
          i += 1;
        }
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  const rx = new RegExp(`^${re}$`, 'i');
  globCache.set(pattern, rx);
  return rx;
}

export function normalizeEntry(value) {
  return value.replace(/\\/g, '/').replace(/^\.\//, '');
}

export function isGlob(value) {
  return /[*?]/.test(value);
}
