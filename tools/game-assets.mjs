import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { games, gameVersion, sharedGameAssets } from '../menu-v2/games/registry.mjs';

export const gameAssetPaths = [...new Set(sharedGameAssets.concat(games.flatMap(game => [
  game.entry, ...game.assets, ...(game.thumbnail.startsWith('/') ? [game.thumbnail] : []),
])))].map(path => path.slice(1)).sort();

export async function writeGameManifest(root) {
  const assets = new Map();
  for (const path of gameAssetPaths) {
    try {
      const bytes = await readFile(resolve(root, path));
      if (!bytes.length) throw new Error('Empty file');
      assets.set('/' + path, bytes);
    } catch (error) {
      throw new Error(`Required game asset missing or unreadable: ${path}`, { cause: error });
    }
  }
  const ids = new Set();
  for (const game of games) {
    if (ids.has(game.id) || game.version !== gameVersion || !Object.hasOwn(game.labels, 'en')) {
      throw new Error(`Invalid or incompatible game registration: ${game.id}`);
    }
    ids.add(game.id);
    for (const path of [game.entry, ...game.assets]) {
      if (!path.startsWith('/') || posix.normalize(path) !== path) throw new Error(`Invalid game asset path: ${path}`);
      const bytes = assets.get(path);
      if (!/\.(?:html|css)$/.test(path)) continue;
      const source = bytes.toString();
      if (path.endsWith('.html') && (/<script\b(?![^>]*\bsrc\s*=)|\son\w+\s*=|javascript:/i.test(source))) {
        throw new Error(`Inline JavaScript in game document: ${path}`);
      }
      const refs = source.matchAll(/(?:\b(?:src|href)=["']([^"']+)|url\(['"]?([^)'"]+))/gi);
      for (const [, attribute, url] of refs) {
        const reference = new URL(attribute || url, 'https://assets.invalid' + path);
        if (reference.origin !== 'https://assets.invalid' || !assets.has(reference.pathname)) {
          throw new Error(`Undeclared game resource: ${path} → ${reference.href}`);
        }
      }
    }
  }
  await writeFile(resolve(root, 'menu-v2/games/manifest.json'), JSON.stringify({
    version: gameVersion,
    games: games.map(({ id, entry, available }) => ({ id, entry, available })),
    files: Object.fromEntries([...assets].map(([path, bytes]) => [path, createHash('sha256').update(bytes).digest('hex')])),
  }, null, 2) + '\n');
  console.log(`Validated ${assets.size} game assets for release ${gameVersion}.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('Pass the directory containing the built site.');
  await writeGameManifest(resolve(process.argv[2]));
}
