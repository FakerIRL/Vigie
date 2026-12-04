import { spawn, execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const UNSAFE = /["%^&|<>!\r\n]/;

export function pickFolder(initial) {
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-File', path.join(here, 'pick-folder.ps1'), '-Initial', initial || ''],
      { windowsHide: true, encoding: 'utf8', timeout: 10 * 60 * 1000 },
      (err, stdout) => resolve(err ? null : stdout.trim() || null),
    );
  });
}

function findCode() {
  const candidates = [
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Microsoft VS Code', 'bin', 'code.cmd'),
    path.join(process.env.ProgramFiles || '', 'Microsoft VS Code', 'bin', 'code.cmd'),
  ];
  return candidates.find((c) => fs.existsSync(c)) || null;
}

export function hasEditor() {
  return !!findCode();
}

export function openInEditor(file, line, column = 0) {
  const code = findCode();
  if (UNSAFE.test(file)) return false;
  if (!code) {
    spawn('explorer.exe', [file], { detached: true, stdio: 'ignore' }).unref();
    return true;
  }
  const target = `${file}:${line}:${column + 1}`;
  spawn('cmd.exe', ['/d', '/s', '/c', `""${code}" -g "${target}""`], { windowsHide: true, windowsVerbatimArguments: true, detached: true, stdio: 'ignore' }).unref();
  return true;
}

export function revealInExplorer(file) {
  spawn('explorer.exe', [`/select,${file}`], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref();
}

function findEdge() {
  const candidates = [
    path.join(process.env['ProgramFiles(x86)'] || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.ProgramFiles || '', 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(process.env.ProgramFiles || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ];
  return candidates.find((c) => fs.existsSync(c)) || null;
}

export function openAppWindow(url, profileDir, onClose) {
  const browser = findEdge();
  if (!browser) {
    spawn('cmd.exe', ['/c', 'start', '', url], { windowsHide: true, detached: true, stdio: 'ignore' }).unref();
    return null;
  }
  fs.mkdirSync(profileDir, { recursive: true });
  const child = spawn(
    browser,
    [
      `--app=${url}`,
      `--user-data-dir=${profileDir}`,
      '--window-size=1440,920',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-sync',
      '--disable-features=msEdgeSidebarV2,msHubApps,msImplicitSignin,Translate',
    ],
    { stdio: 'ignore' },
  );
  child.on('exit', () => onClose?.());
  return child;
}
