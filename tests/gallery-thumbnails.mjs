import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const origin = process.env.AURA_TEST_ORIGIN || 'http://127.0.0.1:4173';
const output = process.env.THUMBNAIL_OUTPUT || 'test-output/gallery-thumbnails';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 420, height: 840 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
  await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
  await page.goto(origin + '/gallery.html?lang=en');
  const designs = await page.locator('#grid [data-open]').evaluateAll(cards => cards.map(card => card.dataset.open));
  assert.equal(new Set(designs).size, 30);
  await mkdir(output, { recursive: true });
  for (const id of designs) {
    await page.goto(`${origin}/menu-v2.html?design=${encodeURIComponent(id)}&gallery=1&lang=en`, { waitUntil: 'load' });
    const french = page.locator('button[data-lang="fr"]');
    await french.waitFor();
    assert.equal(await french.isEnabled(), true, id);
    await page.locator('[data-category-card]').first().waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      const images = [...document.images].filter(image => image.getBoundingClientRect().top < innerHeight);
      await Promise.allSettled(images.map(image => image.decode()));
    });
    await page.screenshot({ path: `${output}/${id}.png`, animations: 'disabled' });
  }
  console.log('Captured 30 designs with the French language selector enabled.');
} finally {
  await browser.close();
}
