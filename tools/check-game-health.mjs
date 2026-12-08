import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { gameAssetPaths } from './game-assets.mjs';
import { gameVersion } from '../menu-v2/games/registry.mjs';

async function check(url) {
  const origin = new URL(url).origin;
  const response = await fetch(origin + '/menu-v2/games/manifest.json', { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, 'manifest status');
  const manifest = await response.json();
  assert.equal(manifest.version, gameVersion, 'incompatible game version');
  assert.deepEqual(Object.keys(manifest.files).sort(), gameAssetPaths.map(path => '/' + path), 'asset inventory');
  const failures = [];
  await Promise.all(Object.entries(manifest.files).map(async ([path, checksum]) => {
    try {
      const result = await fetch(origin + path, { signal: AbortSignal.timeout(15000) });
      assert.equal(result.status, 200);
      assert.equal(new URL(result.url).origin, origin, 'cross-origin redirect');
      const type = result.headers.get('content-type') || '';
      if (/\.m?js$/.test(path)) assert.match(type, /javascript/);
      if (path.endsWith('.html')) {
        assert.match(type, /text\/html/);
        const csp = result.headers.get('content-security-policy') || '';
        const policy = csp.split(';').find(part => /^\s*script-src\s/.test(part));
        if (policy) {
          assert.match(policy, /'self'/);
          assert.doesNotMatch(policy, /'unsafe-inline'/);
        }
      }
      const content = new Uint8Array(await result.arrayBuffer());
      assert.equal(createHash('sha256').update(content).digest('hex'), checksum, 'checksum mismatch');
    } catch (error) {
      failures.push({ asset: path, problem: error.message });
    }
  }));
  return { origin, version: manifest.version, games: manifest.games.map(({ id }) => id), checkedAt: new Date().toISOString(), failures };
}

if (!process.argv[2]) throw new Error('Pass one or more public menu URLs.');
for (const url of process.argv.slice(2)) {
  try {
    const health = await check(url);
    console.log(JSON.stringify(health));
    if (health.failures.length) process.exitCode = 1;
  } catch (error) {
    console.error(JSON.stringify({ origin: new URL(url).origin, problem: error.message }));
    process.exitCode = 1;
  }
}
