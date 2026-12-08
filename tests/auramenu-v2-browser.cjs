// AuraMenu 2.0 browser acceptance: 30 designs × core features, public gallery, homepage.
// Run: serve this folder on 4187, then `node tests/auramenu-v2-browser.cjs`. Optional CHROMIUM_PATH.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const base = process.env.BASE_URL || "http://127.0.0.1:4187";
global.window = {};
require("../menu-v2/designs.js");
const ids = window.AURAMENU_DESIGNS.designs.map(design => design.id);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 }, reducedMotion: "reduce" });
    const errors = []; page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    for (const id of ids) {
      for (const [width, height, lang] of [[390, 844, "ar"], [768, 1024, "fr"], [1440, 900, "en"]]) {
        await page.setViewportSize({ width, height });
        await page.goto(`${base}/menu-v2.html?design=${id}&gallery=1&lang=${lang}`, { waitUntil: "domcontentloaded" });
        const categories = page.locator("[data-category-card]");
        await categories.first().waitFor();
        assert.ok(await categories.count() >= 3, `${id}: category directory`);
        assert.equal(await page.locator(".am-item").count(), 0, `${id}: category-first`);
        assert.equal(await page.locator("html").getAttribute("dir"), lang === "ar" ? "rtl" : "ltr");
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${id}/${width}: homepage overflow`);
        const card = page.locator(".am-item [data-open]").first();
        await categories.first().click();
        await page.waitForURL("**#category/**");
        await card.click();
        await page.waitForURL("**#product/**");
        const detail = page.locator(".am-detail h1");
        const title = await detail.textContent();
        assert.ok(title);
        assert.ok(await page.locator(".am-detail .am-price").first().isVisible());
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${id}/${width}: product overflow`);
        await page.reload();
        assert.equal(await detail.textContent(), title);
        await page.goBack();
        await page.waitForURL("**#category/**");
        await card.waitFor();
        await page.goForward();
        await page.waitForURL("**#product/**");
        await detail.waitFor();
        await page.locator('[data-act="mode"]').click();
        await page.locator('[data-act="search"]').click();
        await page.locator(".am-searchbox input").fill(title);
        await page.locator(".am-item").first().waitFor();
        await page.locator(".am-searchbox input").fill("zzzz-none");
        await page.locator(".am-empty").waitFor();
      }
      console.log("PASS routes, reload, search and display modes on mobile/tablet/desktop: " + id);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${base}/menu-v2.html?design=sofra&gallery=1`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-act="game"]').click();
    await page.locator('[data-g="snake"]').click();
    await page.locator(".am-game canvas").waitFor();
    console.log("PASS snake game lazy-loads");
    for (const lang of ["tr", "en", "ar", "fr"]) {
      await page.goto(`${base}/menu-v2.html?design=noir&gallery=1&lang=${lang}`, { waitUntil: "domcontentloaded" });
      await page.locator('[data-act="game"]').click();
      await page.locator('[data-g="chef"]').click();
      const frame = page.frameLocator(".am-chef-frame");
      await frame.locator("canvas").waitFor();
      const game = page.frames().find((f) => f.url().includes("games/chef-buddy.html"));
      await game.waitForFunction(() => window.__cb && window.__cb.state === "title");
      const box = await page.locator(".am-chef-frame").boundingBox();
      const vp = page.viewportSize(); assert.ok(box.width >= vp.width - 1 && box.height >= vp.height - 1, "Chef Buddy is full screen");
      await game.evaluate(() => window.__cb.start());
      await game.waitForFunction(() => window.__cb.G.dist > 50);
      await game.evaluate(() => window.parent.postMessage({ type: "auramenu-game", event: "close" }, "*"));
      await page.locator(".am-sheet--chef").waitFor({ state: "detached" });
    }
    console.log("PASS Chef Buddy game opens full screen, plays and closes (TR/EN/AR/FR)");
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${base}/gallery.html?lang=en`, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("#grid .am-design").count(), 30);
    await page.locator('[data-f="premium"]').click(); assert.equal(await page.locator("#grid .am-design").count(), 15);
    await page.locator('[data-f="standard"]').click(); assert.equal(await page.locator("#grid .am-design").count(), 15);
    await page.locator('[data-f="all"]').click();
    await page.locator('#grid [data-open="noir"]').first().click();
    assert.equal(await page.locator("#preview").evaluate((d) => d.open), true);
    assert.match(await page.locator("#pv-frame").getAttribute("src"), /^menu-v2\.html\?design=noir/);
    assert.equal(await page.locator("#pv-choices").isVisible(), false);
    await page.locator("#pv-want").click();
    assert.match(await page.locator("#pv-self").getAttribute("href"), /^builder\.html\?template=pre-16/);
    assert.ok(page.url().includes("gallery.html"), "no redirect to Studio");
    console.log("PASS gallery: 30 designs, filters, preview, explicit selection");
    await page.setViewportSize({ width: 390, height: 844 });
    for (const l of ["tr", "en", "ar"]) { await page.goto(`${base}/index.html?lang=${l}`, { waitUntil: "domcontentloaded" }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); }
    console.log("PASS homepage mobile width TR/EN/AR");
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exitCode = 1; });
