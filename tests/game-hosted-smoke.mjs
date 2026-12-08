import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const urls = process.argv.slice(2);
if (!urls.length) throw new Error('Pass one or more public restaurant URLs.');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
try {
  for (const url of urls) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    page.setDefaultTimeout(12000);
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('console', msg => {
      if (msg.type() === 'error' && /content security policy|violates.*directive/i.test(msg.text())) failures.push(msg.text());
    });
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    const menuFrame = page.locator('iframe.public-template-frame');
    const scope = await menuFrame.count() || await page.locator('#public-menu, #menu-root').count()
      ? page.frameLocator('iframe.public-template-frame') : page;
    const launcher = scope.locator('[data-act=game]');
    await launcher.tap();
    await scope.locator('[data-g=chef-buddy]').tap();
    const chef = scope.frameLocator('iframe.am-chef-frame');
    const game = chef.locator('canvas');
    await game.waitFor();
    const chefFrame = page.frames().find(frame => /\/menu-v2\/games\/chef-buddy(?:\.html)?(?:[?]|$)/.test(frame.url()));
    assert.ok(chefFrame);
    await chefFrame.waitForFunction(() => window.__cb?.state === 'title');
    const bounds = await game.boundingBox();
    const viewport = await chefFrame.evaluate(() => ({ h: innerHeight, w: innerWidth }));
    const virtualHeight = Math.min(1240, Math.max(860, 540 * viewport.h / viewport.w));
    await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height * 340 / virtualHeight);
    await chefFrame.waitForFunction(() => window.__cb?.state === 'play' && window.__cb.G.score > 0);
    await scope.locator('.am-sheet--chef .am-sheet-x').tap();
    await scope.locator('.am-sheet--games').waitFor({ state: 'detached' });
    await launcher.tap();
    await scope.locator('[data-g=snake]').tap();
    await scope.locator('.am-sheet--games canvas').waitFor();
    await scope.locator('.am-sheet--games .am-sheet-x').tap();
    await launcher.waitFor();
    assert.deepEqual(failures, []);
    console.log(`${url}: Chef Buddy started and scored, Snake opened, and the restaurant menu remained available.`);
    await page.close();
  }
} finally {
  await browser.close();
}
