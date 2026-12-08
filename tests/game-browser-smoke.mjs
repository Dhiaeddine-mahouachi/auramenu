import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { chromium, devices } from 'playwright';
import { protectAuraMenu } from '../edge/security-headers.mjs';

const root = resolve(process.env.GAME_TEST_ASSETS || new URL('..', import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp' };
let serveOldWorker = false;
const strictCsp = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; base-uri 'self'; form-action 'none'";
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const file = resolve(root, '.' + url.pathname);
    if (!file.startsWith(root + sep)) throw new Error('Invalid request path');
    const source = serveOldWorker && url.pathname === '/menu-sw.js'
      ? Buffer.from(`self.addEventListener('install', event => event.waitUntil(
        caches.open('auramenu-offline-v2').then(cache => cache.put('/retained-menu', new Response('previous menu')))
      )); self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));`)
      : await readFile(file);
    const result = await protectAuraMenu(new Response(source, {
      headers: { 'Content-Type': types[extname(file)] || 'application/octet-stream' },
    }), new Request(url), {});
    const headers = Object.fromEntries(result.headers);
    if (file.endsWith('chef-buddy.html')) headers['content-security-policy'] = strictCsp;
    response.writeHead(200, headers);
    response.end(source);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
function captureErrors(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && /content security policy|violates.*directive/i.test(message.text())) errors.push(message.text());
  });
}
const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' });
captureErrors(page);
const chefSelector = '[data-g=chef-buddy]';
const launcher = '[data-act=game]';
const dialog = 'dialog.am-sheet--games';
const canvas = 'iframe.am-chef-frame';
const play = async (target, selector) => {
  await target.locator(launcher).click();
  await target.locator(selector).click();
};
const ready = async target => {
  await target.locator('dialog.am-sheet--chef').waitFor();
  const frame = target.frames().find(frame => new URL(frame.url()).pathname.endsWith('/chef-buddy.html'));
  assert.ok(frame);
  await frame.waitForFunction(() => window.__cb?.state === 'title');
  return frame;
};

try {
  const headers = await page.request.get(origin + '/menu-v2/games/chef-buddy.html');
  assert.equal(headers.headers()['content-security-policy'], strictCsp);
  for (const [path, type] of [['chef-buddy.html', /text\/html/], ['chef-buddy.js', /javascript/], ['chef-buddy.css', /text\/css/], ['registry.mjs', /javascript/]]) {
    const asset = await page.request.get(origin + '/menu-v2/games/' + path);
    assert.equal(asset.status(), 200);
    assert.match(asset.headers()['content-type'], type);
  }

  await page.goto(origin + '/menu-v2.html?lang=en');
  const designs = await page.evaluate(() => window.AURAMENU_DESIGNS.designs.map(design => design.id));
  assert.equal(new Set(designs).size, 30);
  for (const [index, design] of designs.entries()) {
    await page.goto(`${origin}/menu-v2.html?design=${design}&gallery=1&lang=${['en','ar','tr','fr'][index % 4]}`);
    await play(page, chefSelector);
    const frame = await ready(page);
    assert.equal(await frame.locator('html').getAttribute('dir'), index % 4 === 1 ? 'rtl' : 'ltr');
    await page.locator('dialog .am-sheet-x').click();
    await page.locator(dialog).waitFor({ state: 'detached' });
    await play(page, '[data-g=snake]');
    await page.locator('dialog canvas').waitFor();
    await page.locator('dialog .am-sheet-x').click();
    await page.locator(dialog).waitFor({ state: 'detached' });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + '/menu-v2.html?lang=ar');
  await page.locator('[data-category-card]').first().click();
  const productLink = page.locator('a[href*="#product/"]').first();
  await productLink.click();
  const productUrl = page.url();
  await play(page, chefSelector);
  const frame = await ready(page);
  const bounds = await frame.locator('canvas').boundingBox();
  const virtualHeight = Math.min(1240, Math.max(860, 540 * 844 / 390));
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height * 340 / virtualHeight);
  await frame.waitForFunction(() => window.__cb.state === 'play');
  await page.keyboard.press('ArrowUp');
  await frame.waitForFunction(() => window.__cb.G.jumps > 0);
  await frame.waitForFunction(() => window.__cb.G.onGround);
  await page.keyboard.press('ArrowDown');
  await frame.waitForFunction(() => window.__cb.G.slide > 0);
  await frame.waitForFunction(() => window.__cb.G.score > 0);
  await page.keyboard.press('KeyP');
  await frame.waitForFunction(() => window.__cb.state === 'paused');
  await page.keyboard.press('Space');
  await frame.waitForFunction(() => window.__cb.state === 'countdown');
  await frame.waitForFunction(() => window.__cb.state === 'play');
  // Inject one obstacle to make the collision reproducible; the real animation loop processes the impact.
  await frame.evaluate(() => {
    const game = window.__cb.G;
    game.lives = 1;
    game.hitCD = 0;
    game.obs.unshift({ k: 'tomato', x: 190, w: 54, h: 52, swing: 0 });
  });
  await frame.waitForFunction(() => window.__cb.state === 'over');
  assert.ok(await frame.evaluate(() => Number(localStorage.getItem('cb_best')) > 0));
  await frame.waitForFunction(() => window.__cb.G.caughtT > .9);
  await page.keyboard.press('Space');
  await frame.waitForFunction(() => window.__cb.state === 'play');
  await page.evaluate(() => window.postMessage({ type: 'auramenu-game', version: 1, event: 'close' }, location.origin));
  assert.equal(await page.locator(canvas).count(), 1);
  await page.locator('dialog .am-sheet-x').click();
  await page.locator(dialog).waitFor({ state: 'detached' });
  assert.equal(page.url(), productUrl);

  await play(page, '[data-g=snake]');
  await page.locator('dialog canvas').waitFor();
  const pause = page.locator('dialog button').filter({ hasText: 'إيقاف مؤقت' });
  await pause.click();
  await page.getByRole('button', { name: 'متابعة' }).click();
  await page.locator('dialog [data-restart]').click();
  await page.locator('dialog .am-sheet-x').click();
  await page.locator(dialog).waitFor({ state: 'detached' });

  await page.route('**/chef-buddy.js?*', route => route.fulfill({ status: 404, body: '' }));
  await play(page, chefSelector);
  await page.getByRole('alert').filter({ hasText: 'تعذّر تحميل اللعبة' }).waitFor({ timeout: 15000 });
  await page.unroute('**/chef-buddy.js?*');
  await page.getByRole('button', { name: 'أعد المحاولة' }).click();
  await ready(page);
  await page.locator('dialog .am-sheet-x').click();
  await page.locator(dialog).waitFor({ state: 'detached' });

  const phone = await browser.newPage({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  captureErrors(phone);
  await phone.goto(origin + '/menu-v2.html?lang=fr');
  await phone.locator(launcher).tap();
  await phone.locator(chefSelector).tap();
  await ready(phone);
  await phone.close();

  for (const legacy of ['c', 'b', 'a', 'd']) {
    await page.goto(origin + '/menu-v2.html');
    await page.evaluate(async file => {
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:1000';
      frame.src = '/' + file + '.html?embedded=1';
      document.body.append(frame);
      await new Promise(resolve => frame.onload = resolve);
      frame.contentWindow.postMessage({ type: 'auramenu:render', menu: {
        businessName: 'Legacy fixture', menuLanguage: 'fr',
        categories: [{ name: 'Food', items: [{ name: 'Toast', price: 20 }] }],
      } }, location.origin);
    }, legacy);
    const scope = page.frameLocator('iframe');
    await play(scope, chefSelector);
    await scope.frameLocator(canvas).locator('canvas').waitFor();
    await scope.getByRole('button', { name: 'Retour au menu' }).click();
    await play(scope, '[data-g=snake]');
    await scope.locator('dialog canvas').waitFor();
  }
  await page.addInitScript(() => { window.AURAMENU_CUSTOMER = {
    businessName: 'Games disabled', gameEnabled: false, categories: [{ name: 'Food', items: [{ name: 'Toast', price: 25 }] }],
  }; });
  await page.goto(origin + '/menu-v2.html?lang=en');
  await page.getByText('Games disabled', { exact: true }).first().waitFor({ state: 'attached' });
  assert.equal(await page.locator(launcher).count(), 0);
  assert.deepEqual(errors, []);

  const offline = await browser.newContext();
  const offlinePage = await offline.newPage();
  serveOldWorker = true;
  await offlinePage.goto(origin + '/menu-v2.html?lang=en');
  await offlinePage.evaluate(async () => {
    await navigator.serviceWorker.register('/menu-sw.js');
    await navigator.serviceWorker.ready;
  });
  serveOldWorker = false;
  await offlinePage.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration.update();
  });
  await offlinePage.waitForFunction(async () => !(await navigator.serviceWorker.getRegistration()).installing);
  await play(offlinePage, chefSelector);
  await ready(offlinePage);
  await offlinePage.locator('dialog .am-sheet-x').click();
  await offlinePage.locator(dialog).waitFor({ state: 'detached' });
  assert.equal(await offlinePage.evaluate(async () => {
    const previous = await caches.match('/retained-menu', { cacheName: 'auramenu-offline-v2' });
    return previous?.text();
  }), 'previous menu');
  await offline.setOffline(true);
  await play(offlinePage, chefSelector);
  await ready(offlinePage);
  await offline.close();
  console.log(`Chef Buddy and Snake initialized on ${designs.length} registered designs and 4 legacy renderers. Strict CSP, locale rotation, mobile touch, product navigation, invalid messages, recovery, muted menus and an offline service-worker upgrade passed.`);
} finally {
  await browser.close();
  server.close();
}
