import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import worker from '../edge/worker.mjs';

const root = resolve(import.meta.dirname, '..');
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.woff2':'font/woff2', '.json':'application/json' };
const menu = { slug:'staged-cafe', businessName:'Staged Café', templateId:'std-01', menuLanguage:'ar', revision:1,
  status:'approved', categories:[{name:'Food',items:[],subcategories:[{name:'Breakfast',items:[{name:'Toast',price:'80.50'},{name:'Special',price:''}]}]}] };
const env = {
  STAGING:'true', CANONICAL_ORIGIN:'https://auramenu.space',
  ASSETS:{ async fetch(request) {
    let path = decodeURIComponent(new URL(request.url).pathname);
    if (path === '/') path = '/index.html';
    const file = resolve(root, '.' + path);
    if (!file.startsWith(root + sep)) return new Response(null, { status:404 });
    try {
      const bytes = await readFile(file);
      return new Response(request.method === 'HEAD' ? null : bytes,
        { headers:{ 'Content-Type': types[extname(file)] || 'application/octet-stream' } });
    } catch { return new Response(null, { status:404 }); }
  } },
  AURADIGITAL:{ async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === '/api/auramenu/sites/staged-cafe') return Response.json({ menu });
    if (path.endsWith('/analytics')) return new Response(null, { status:204 });
    return Response.json({ error:'Fixture' }, { status:404 });
  } },
};
const server = createServer(async (incoming, outgoing) => {
  try {
    const options = { method:incoming.method, headers:incoming.headers };
    if (incoming.method === 'POST') {
      const chunks = [];
      for await (const chunk of incoming) chunks.push(chunk);
      options.body = Buffer.concat(chunks);
    }
    const req = new Request(`http://127.0.0.1:${server.address().port}${incoming.url}`, options);
    const result = await worker.fetch(req, env);
    outgoing.writeHead(result.status, Object.fromEntries(result.headers));
    outgoing.end(Buffer.from(await result.arrayBuffer()));
  } catch (error) {
    outgoing.writeHead(500);
    outgoing.end(error.message);
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH, args:['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport:{ width:390, height:844 }, serviceWorkers:'block', reducedMotion:'reduce' });
  const blocked = [];
  page.on('console', message => {
    if (message.type() === 'error' && /Content Security Policy|violates.*directive/i.test(message.text())) blocked.push(message.text());
  });
  await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
  const login = await page.request.get(origin + '/login?lang=ar&next=studio.html', { maxRedirects:0 });
  assert.equal(login.status(), 301);
  assert.equal(login.headers().location, '/signin.html?lang=ar&next=studio.html');
  for (const path of ['/staged-cafe?src=qr&t=12', '/staged-cafe?src=nfc&table=12', '/menu.html?slug=staged-cafe&src=nfc&t=12']) {
    const response = await page.goto(origin + path);
    assert.equal(response.status(), 200);
    assert.equal(response.headers()['x-frame-options'], 'SAMEORIGIN');
    assert.match(response.headers()['content-security-policy'], /frame-ancestors 'self'/);
    assert.match(response.headers()['strict-transport-security'], /max-age=31536000/);
    assert.match(response.headers()['x-robots-tag'], /noindex/);
    assert.equal(response.headers()['referrer-policy'], 'strict-origin-when-cross-origin');
    assert.match(await page.title(), /Staged Café/);
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), 'Staged Café — AuraMenu');
    const frame = page.frameLocator('iframe');
    await frame.getByRole('link', { name: /Food/ }).click();
    await frame.getByRole('link', { name: /Breakfast/ }).click();
    await frame.getByRole('link', { name: 'Toast' }).click();
    await page.waitForURL('**#product/0/0/0');
    assert.equal(new URL(page.url()).search, new URL(path, origin).search);
    assert.match(await frame.locator('.am-detail .am-price').innerText(), /80[.,]5/);
    assert.equal(await frame.locator('.am-detail h1').innerText(), 'Toast');
    await page.reload();
    await frame.getByRole('heading', { name:'Toast' }).waitFor();
    await page.goBack();
    await page.waitForURL('**#category/0/0');
    await frame.getByRole('link', { name:'Special' }).click();
    assert.equal(await frame.locator('.am-detail .am-price').innerText(), 'اسأل الموظفين عن السعر');
    assert.equal(await frame.locator('.am-allergens, [data-addq]').count(), 0);
    assert.match(await page.locator('iframe').getAttribute('src'), /[?&]t=12/);
  }
  await page.goto(origin + '/gallery.html?lang=en');
  await page.locator('#grid [data-open]').first().waitFor();
  const designs = await page.locator('#grid [data-open]').evaluateAll(cards => cards.map(card => card.dataset.open));
  assert.equal(new Set(designs).size, 30);
  for (const id of designs) {
    await page.goto(`${origin}/menu-v2.html?design=${id}&gallery=1&lang=ar`);
    await page.locator('[data-category-card]').first().waitFor();
    assert.equal(await page.locator('[data-lang=fr]').isEnabled(), true);
  }
  for (const path of ['/builder.html?step=menu','/studio.html?demo=1','/signin.html','/1.html','/2.html','/3.html','/4.html','/a.html','/b.html','/c.html','/d.html']) {
    await page.goto(origin + path);
    assert.deepEqual(blocked, [], path);
  }
  assert.deepEqual(blocked, []);
  console.log('PASS edge routing, legacy QR/NFC URLs and CSP across 30 collection designs and Studio, Builder and legacy pages.');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
