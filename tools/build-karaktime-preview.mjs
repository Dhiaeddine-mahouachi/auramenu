import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = await mkdtemp(join(tmpdir(), 'auramenu-karaktime-'));
const assets = join(output, 'assets');
const menu = JSON.parse(await readFile(join(root, 'menus/karaktime/menu.json'), 'utf8'));
const photoPaths = menu.categories.flatMap(({ items }) => items.flatMap(({ imageUrl }) => imageUrl ? [imageUrl.slice(1)] : []));
const chefBuddy = 'menu-v2/games/chef-buddy.html';
const chefBuddyHtml = await readFile(join(root, chefBuddy), 'utf8');
const gameScriptHashes = Array.from(chefBuddyHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi), ([, source]) =>
  `'sha256-${createHash('sha256').update(source).digest('base64')}'`
).join(' ');
const files = new Set([
  'menu-v2/engine.js', 'menu-v2/engine.css', 'menu-v2/designs.js', 'menu-v2/data.js',
  'menu-v2/order.js', 'menu-v2/fonts.css', 'am2/mark.svg', 'am2/vendor/qrcode-generator-2.0.4.min.js',
  chefBuddy, 'menu-v2/snake.js', 'am2/mascot-run.svg',
  'fonts/v2/baloo-2-latin-wght-normal.woff2', 'fonts/v2/baloo-2-latin-ext-wght-normal.woff2',
  'fonts/v2/baloo-bhaijaan-2-arabic-wght-normal.woff2',
  'favicon.svg', 'favicon.ico', 'apple-touch-icon.png',
  'fonts/v2/inter-latin-wght-normal.woff2', 'fonts/v2/inter-latin-ext-wght-normal.woff2',
  'fonts/v2/bebas-neue-latin-400-normal.woff2', 'fonts/v2/bebas-neue-latin-ext-400-normal.woff2',
  'fonts/v2/reem-kufi-arabic-wght-normal.woff2', 'fonts/cairo-arabic-400-1000.woff2',
  menu.restaurant.logo.slice(1), menu.restaurant.cover.slice(1), ...photoPaths,
]);
await Promise.all([...files].map(async (file) => {
  await mkdir(dirname(join(assets, file)), { recursive: true });
  await copyFile(join(root, file), join(assets, file));
}));
const shell = await readFile(join(root, 'menu-v2.html'), 'utf8');
const html = shell.replace('<html lang="tr">', '<html lang="ar" dir="rtl">')
  .replace('<title>AuraMenu</title>', '<title>KARAK TIME · AuraMenu</title>')
  .replace('<head>', '<head>\n  <base href="/">\n  <meta name="robots" content="noindex">')
  .replace('  <script defer src="menu-v2/engine.js', '  <script defer src="/karaktime-data.js"></script>\n  <script defer src="menu-v2/engine.js');
await writeFile(join(assets, 'karaktime.html'), html);
await writeFile(join(assets, 'index.html'), html);
await writeFile(join(assets, 'karaktime-data.js'), `window.AURAMENU_CUSTOMER = ${JSON.stringify(menu)};\n`);
await writeFile(join(assets, '_headers'), `/*
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; script-src 'self' ${gameScriptHashes}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://open.er-api.com; frame-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'none'
`);
await writeFile(join(output, 'wrangler.json'), JSON.stringify({
  name: 'auramenu-karaktime-staging', compatibility_date: '2026-10-30', workers_dev: true,
  routes: [{ pattern: 'karaktime.auramenu.space', custom_domain: true }],
  assets: { directory: './assets', html_handling: 'drop-trailing-slash' },
}, null, 2));
process.stdout.write(output);
