import fs from 'node:fs/promises';
import path from 'node:path';

export const DATA_DIR = path.join(process.env.APPDATA || path.join(process.env.USERPROFILE || '.', 'AppData', 'Roaming'), 'Vigie');
const FILE = path.join(DATA_DIR, 'state.json');

export async function loadState() {
  try {
    const raw = JSON.parse((await fs.readFile(FILE, 'utf8')).replace(/^﻿/, ''));
    return { recent: raw.recent || [], ignored: raw.ignored || {}, lastPath: raw.lastPath || null };
  } catch {
    return { recent: [], ignored: {}, lastPath: null };
  }
}

export async function saveState(state) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2));
  await fs.rename(tmp, FILE);
}
