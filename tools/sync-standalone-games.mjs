import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { gameAssetPaths, writeGameManifest } from './game-assets.mjs';

const [source, target, ...shells] = process.argv.slice(2);
if (!source || !target || shells.length === 0) {
  throw new Error('Usage: node tools/sync-standalone-games.mjs <existing assets> <new assets> <entry HTML> [entry HTML ...]');
}
const root = resolve(import.meta.dirname, '..');
const output = resolve(target);
if (output === resolve(source) || output.startsWith(resolve(source) + (process.platform === 'win32' ? '\\' : '/'))) {
  throw new Error('The stand-alone source and candidate must be separate directories.');
}

const enginePath = 'menu-v2/engine.js';
const canonical = await readFile(resolve(root, enginePath), 'utf8');
const legacy = (await readFile(resolve(source, enginePath), 'utf8')).replace(/\r\n/g, '\n');
const launcher = canonical.match(/^  \/\/ Standalone restaurant builds[\s\S]+?(?=^  \/\* ── Wiring)/m)?.[0];
const oldLauncher = /^  function openGame\(\) \{[\s\S]+?(?=^  \/\* ── Wiring)/m;
const init = '  const D = window.AURAMENU_DESIGNS;';
const oldSheet = 'function sheet(html, cls = "")';
const oldClose = 'd.dataset.closing = "1"; d.classList';
if (!launcher || !oldLauncher.test(legacy) || ![init, oldSheet, oldClose].every(marker => legacy.includes(marker))) {
  throw new Error('This standalone renderer requires review before the game adapter can be updated.');
}
const engine = legacy.replace(oldLauncher, () => launcher)
  .replace(init, canonical.split('\n').find(line => line.includes('const gameManagerUrl')) + '\n' + init)
  .replace(oldSheet, 'function sheet(html, cls = "", onClose)')
  .replace(oldClose, 'd.dataset.closing = "1"; onClose?.(); d.classList');

const engineVersion = canonical.match(/games\/game-manager\.mjs\?v=(\d+)/)?.[1];
if (!engineVersion) throw new Error('Could not read the shared game version.');
const pages = new Map();
for (const shell of shells) {
  if (!/^[\w-]+\.html$/.test(shell)) throw new Error(`Invalid menu entry: ${shell}`);
  const page = await readFile(resolve(source, shell), 'utf8');
  const script = /menu-v2\/engine\.js(?:\?v=[^"'\s]+)?/;
  if (!script.test(page)) throw new Error(`Menu engine missing from ${shell}`);
  pages.set(shell, page.replace(script, `menu-v2/engine.js?v=games-${engineVersion}`));
}

await cp(resolve(source), output, { recursive: true, force: false, errorOnExist: true });
for (const path of gameAssetPaths) {
  if (path === enginePath || /^menu-v2\/(?:engine\.css|designs\.js|data\.js|order\.js|fonts\.css)$/.test(path)) continue;
  const to = resolve(output, path);
  await mkdir(dirname(to), { recursive: true });
  await cp(resolve(root, path), to);
}
for (const [shell, page] of pages) await writeFile(resolve(output, shell), page);
await writeFile(resolve(output, enginePath), engine);
await writeGameManifest(output);
