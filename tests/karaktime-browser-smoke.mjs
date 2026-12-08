import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const menu = JSON.parse(await readFile(new URL('../menus/karaktime/menu.json', import.meta.url), 'utf8'));
const url = new URL(process.env.AURA_TEST_URL || 'http://127.0.0.1:8385/karaktime.html');
url.searchParams.set('src', 'qr');
url.searchParams.set('t', '6');
const proxy = process.env.AURA_TEST_PROXY ? { server: process.env.AURA_TEST_PROXY } : undefined;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, proxy, args: ['--no-sandbox'] });

try {
  const products = menu.categories.flatMap(({ items }) => items);
  assert.equal(menu.categories.length, 8);
  assert.equal(products.length, 31);
  assert.equal(new Set(products.filter(({ imageUrl }) => imageUrl).map(({ imageUrl }) => imageUrl)).size, 31);
  assert.ok(products.every(({ price }) => Number.isFinite(Number(price)) && Number(price) > 0));

  for (const viewport of [
    {width: 375, height: 812}, {width: 412, height: 915}, {width: 768, height: 1024}, {width: 1440, height: 1000},
  ]) {
    const page = await browser.newPage({ viewport, isMobile: viewport.width < 500, reducedMotion: 'reduce', ignoreHTTPSErrors: Boolean(proxy) });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://open.er-api.com/**', route => route.fulfill({ json: {} }));
    if (process.env.SCREENSHOTS && viewport.width === 1440) {
      const desktopUrl = new URL(url);
      desktopUrl.searchParams.set('lang', 'en');
      await page.goto(desktopUrl.href);
      await page.locator('.d-kor .am-title').waitFor();
      await page.locator('.am-logo-img').evaluate(img => img.decode());
      await page.locator('.am-hero-img img').evaluate(img => img.decode());
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({path: `${process.env.SCREENSHOTS}/Karak-Time-Desktop.png`});
    }
    await page.goto(url.href);
    await page.locator('.d-kor .am-item').first().waitFor();
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    assert.equal(await page.locator('.am-title').textContent(), 'كرك تايم');
    assert.equal(await page.locator('.am-cat').count(), 8);
    assert.equal(await page.locator('.am-item').count(), 31);
    assert.equal(await page.locator('.am-item .am-photo img').count(), 31);
    assert.equal(await page.locator('#cat-cold-drinks .am-item img').count(), 6);
    const themeToggle = page.locator('[data-act="mode"]');
    const productCard = page.locator('.am-item').first();
    assert.match(await productCard.evaluate(node => getComputedStyle(node).backgroundImage), /linear-gradient/);
    await themeToggle.click();
    assert.equal(await page.locator('html').getAttribute('data-mode'), 'light');
    assert.deepEqual(await productCard.evaluate(node => {
      const style = getComputedStyle(node);
      return [style.backgroundColor, style.backgroundImage, getComputedStyle(node.querySelector('.am-item-name')).color];
    }), ['rgb(255, 255, 255)', 'none', 'rgb(42, 18, 10)']);
    await themeToggle.click();
    assert.equal(await page.locator('.am-item .am-price').count(), 31);
    assert.equal(await page.locator('.am-demo-bar, [data-lang="fr"]').count(), 0);
    assert.equal(await page.locator('.am-logo-img').getAttribute('src'), menu.restaurant.logo);
    assert.deepEqual(await page.locator('.am-quick a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')).sort()),
      Object.values(menu.restaurant.links).sort());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width);
    if (process.env.SCREENSHOTS && viewport.width === 375) {
      await page.locator('.am-logo-img').evaluate(img => img.decode());
      await page.locator('.am-hero-img img').evaluate(img => img.decode());
      await page.screenshot({path: `${process.env.SCREENSHOTS}/Karak-Time-Mobile.png`});
    }
    for (const img of await page.locator('.am-item img, .am-logo-img, .am-hero-img img').all()) {
      await img.scrollIntoViewIfNeeded();
      assert.ok(await img.evaluate(node => node.decode().then(() => node.naturalWidth > 0)));
    }

    const languages = ['en', 'tr', 'ar'];
    for (const lang of languages) {
      await page.locator(`[data-lang="${lang}"]`).click();
      assert.equal(await page.locator('html').getAttribute('lang'), lang);
      assert.equal(await page.locator('html').getAttribute('dir'), lang === 'ar' ? 'rtl' : 'ltr');
      assert.deepEqual(await page.locator('.am-cat h2').allTextContents(), menu.categories.map(category => category.translations.name[lang]));
      assert.deepEqual(await page.locator('.am-item-name').allTextContents(), products.map(product => product.translations.name[lang]));
      const displayedPrices = await page.locator('.am-item .am-price').allTextContents();
      assert.equal(displayedPrices.length, 31);
      assert.ok(displayedPrices.every(price => /[0-9]/.test(price) && !/[\u0660-\u0669\u06f0-\u06f9]/.test(price)));
    }
    await page.locator('.am-item-hit').first().click();
    await page.locator('.am-sheet h2').waitFor();
    assert.equal(await page.locator('.am-sheet .am-price').count(), 1);
    await page.locator('.am-sheet-x').click();
    await page.locator('.am-sheet').waitFor({state:'detached'});
    await page.locator('[data-act="share"]').click();
    await page.locator('.am-qr svg').waitFor();
    assert.equal(await page.locator('.am-share .am-url').textContent(), url.href);
    await page.locator('.am-sheet-x').click();
    await page.locator('.am-sheet').waitFor({ state: 'detached' });
    const games = page.locator('[data-act="game"]');
    await games.click();
    await page.locator('[data-g="snake"]').click();
    await page.waitForFunction(() => Boolean(window.AuraSnake));
    await page.locator('.am-game canvas').waitFor();
    await page.locator('[data-restart]').click();
    assert.equal(await page.locator('[data-score]').textContent(), '0');
    await page.locator('.am-sheet-x').click();
    await page.locator('.am-sheet').waitFor({ state: 'detached' });
    await games.click();
    await page.locator('[data-g="chef"]').click();
    const runner = page.frameLocator('.am-chef-frame').locator('canvas');
    await runner.waitFor();
    await runner.click();
    const gameFrame = page.frames().find(frame => frame.url().includes('/chef-buddy'));
    await gameFrame.waitForFunction(() => state === 'play');
    await page.keyboard.press('Escape');
    await gameFrame.waitForFunction(() => state === 'paused' && buttons.some(button => button.id === 'menu'));
    const backToMenu = await runner.evaluate(canvas => {
      const button = buttons.find(candidate => candidate.id === 'menu');
      const { width, height } = canvas.getBoundingClientRect();
      return { x: (button.x0 + button.x1) * width / (2 * VW), y: (button.y0 + button.y1) * height / (2 * VH) };
    });
    await runner.click({ position: backToMenu });
    await page.locator('.am-sheet').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    console.log(`Kor verified at ${viewport.width} × ${viewport.height}`);
    await page.close();
  }
} finally {
  await browser.close();
}
