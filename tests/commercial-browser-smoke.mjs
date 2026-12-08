import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = process.env.AURA_TEST_ORIGIN || "http://127.0.0.1:4173";
const id = "38b3c5cf-6536-4ef9-a974-64871ebb42f0";
const menu = { id, slug: "test-bistro", businessName: "Test Bistro", templateId: "std-01", menuLanguage: "ar",
  status: "approved", paymentStatus: "paid", billing: { active: true }, editAccess: { active: true }, revision: 5, role: "owner",
  whatsapp: "905555555555", currency: "TRY", categories: [{ name: "Food", items: [
    { name: "Soup", price: "90", translations: { name: { fr: "Soupe métier" } }, variants: [{ name: { ar: "كبير", en: "Large" }, price: "110" }],
      extras: [{ name: { ar: "خبز", en: "Bread" }, price: "12.50" }] },
  ] }] };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: "block" });
  const errors = [], events = [], orderQuotes = [], nfcOrders = [], statsQueries = [];
  let auriConfirmed = false;
  page.on("pageerror", error => errors.push(error.message));
  const dashboard = `/api/auramenu/dashboard/${id}`, accountMenu = `/api/auramenu/account/menus/${id}`;
  await page.route("**/*", async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === "wa.me") return route.fulfill({ status: 200, body: "WhatsApp fixture" });
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/auramenu/sites/test-bistro") return route.fulfill({ json: { menu } });
    if (url.pathname.endsWith("/test-bistro/analytics")) {
      events.push(req.postDataJSON());
      return route.fulfill({ status: 204 });
    }
    if (url.pathname.endsWith("/order-quote")) {
      orderQuotes.push(req.postDataJSON());
      return route.fulfill({ json: { url: "https://wa.me/905555555555?text=fixture" } });
    }
    if (url.pathname === "/api/auramenu/account/session") return route.fulfill({ json: { user: { emailVerified: true } } });
    if (url.pathname === "/api/auramenu/account/menus") return route.fulfill({ json: { menus: [menu] } });
    if (url.pathname === dashboard && req.method() === "PATCH") {
      menu.categories = req.postDataJSON().categories;
      return route.fulfill({ json: { menu } });
    }
    if ([dashboard, dashboard + "/claim"].includes(url.pathname)) return route.fulfill({ json: { menu } });
    if (url.pathname === accountMenu + "/auri/preview") {
      assert.equal(req.postDataJSON().value, "125");
      return route.fulfill({ json: { token: "fixture", change: { product: "Soup", previous: "90", next: "125" } } });
    }
    if (url.pathname === accountMenu + "/auri/confirm") {
      assert.deepEqual(req.postDataJSON(), { token: "fixture", confirm: true });
      auriConfirmed = true;
      menu.categories[0].items[0].price = "125";
      menu.revision += 1;
      return route.fulfill({ json: { revision: menu.revision } });
    }
    if (url.pathname === accountMenu + "/nfc") {
      if (req.method() === "POST") {
        const order = { ...req.postDataJSON(), fulfillment: "requested", total: 3000 };
        nfcOrders.push(order);
        return route.fulfill({ status: 201, json: { order } });
      }
      return route.fulfill({ json: { orders: nfcOrders } });
    }
    if (url.pathname === accountMenu + "/analytics") {
      statsQueries.push(url.search);
      return route.fulfill({ json: { today: "2026-12-03", from: url.searchParams.get("from") || "2026-11-27",
        to: url.searchParams.get("to") || "2026-12-03", summary: [{ label: "view", count: 2 }],
        series: [{ label: "2026-12-03", count: 2 }], source: [], language: [], device: [], table: [], items: [],
        retentionDays: 90, canSetRetention: true } });
    }
    return route.continue();
  });
  await page.goto(`${origin}/menu.html?slug=test-bistro&src=qr&t=12`);
  const frame = page.frameLocator("iframe");
  await frame.locator("[data-category-card]").first().click();
  await frame.locator("[data-open]").first().click();
  assert.equal(await frame.locator("html").getAttribute("dir"), "rtl");
  await frame.locator("[data-order-variant]").selectOption("0");
  await frame.locator("[data-order-extra]").check();
  await frame.locator("[data-addq]").click();
  await frame.locator(".am-cartbar.is-on").waitFor();
  await page.reload();
  await frame.locator(".am-cartbar.is-on").click();
  assert.equal(await frame.locator("[data-table-number]").inputValue(), "12");
  await frame.locator("[data-order-mode]").selectOption("takeaway");
  assert.ok(await frame.locator("[data-table-number]").isHidden());
  await frame.locator("[data-order-mode]").selectOption("dine-in");
  await frame.locator("[data-order-notes]").fill("بلا ملح");
  await frame.locator("[data-send]").click();
  await page.waitForURL("https://wa.me/**");
  assert.deepEqual(orderQuotes[0], { revision: 5, language: "ar", mode: "dine-in", table: "12", notes: "بلا ملح",
    lines: [{ id: "c0-0", quantity: 1, variant: 0, extras: [0] }] });
  assert.ok(events.some(event => event.event === "view" && event.table === "12" && event.source === "qr"));
  assert.ok(events.some(event => event.event === "product" && event.item === "c0-0"));
  assert.ok(events.some(event => event.event === "whatsapp"));

  for (const lang of ["tr", "en", "ar"]) {
    await page.goto(`${origin}/studio.html?id=${id}&lang=${lang}`);
    await page.locator("#bizName").filter({ hasText: "Test Bistro" }).waitFor();
    if (await page.locator("#burger").isVisible()) await page.locator("#burger").click();
    await page.locator("[data-tab=qr]").click();
    assert.equal(await page.locator("html").getAttribute("dir"), lang === "ar" ? "rtl" : "ltr");
    await page.locator("#studioNfc [name=productId]").selectOption("table-pack");
    if (lang === "en") {
      const form = page.locator("#studioNfc form");
      for (const [name, data] of Object.entries({
        quantity: "2", tableStart: "12", contactName: "Owner", phone: "555 555 5555", city: "Istanbul", address: "Test Street",
      })) await form.locator(`[name=${name}]`).fill(data);
      assert.match(await form.locator("output").textContent(), /3,000 TL/);
      await form.locator("[type=submit]").click();
      await page.getByText("NFC request received.").waitFor();
      assert.equal(nfcOrders[0].expectedTotal, 3000);
    }
    if (await page.locator("#burger").isVisible()) await page.locator("#burger").click();
    await page.locator("[data-tab=analytics]").click();
    await page.locator("[data-analytics-output] meter").waitFor();
    await page.locator("[name=range]").selectOption("30");
    await page.waitForFunction(() => document.querySelector("[data-csv]")?.href.includes("from=2026-11-04"));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  }
  await page.goto(`${origin}/builder.html?lang=en&step=menu`);
  await page.locator("#addCategory").click();
  await page.locator("[data-add-product]").click();
  await page.locator('[data-item-field=name]').fill("Soup");
  await page.locator('[data-item-field=price]').fill("90");
  await page.locator(".am-dish-translations summary").click();
  await page.locator('[data-fr-field=name]').fill("Soupe du jour");
  await page.locator('[data-fr-field=description]').fill("Servie avec du pain");
  const preview = page.frameLocator("#templatePreview");
  await preview.locator("[data-category-card]").first().click();
  await preview.locator('[data-lang=fr]').click();
  await preview.getByText("Soupe du jour", { exact: true }).first().waitFor();
  await page.reload();
  await page.locator(".am-dish-translations summary").click();
  assert.equal(await page.locator('[data-fr-field=description]').inputValue(), "Servie avec du pain");

  await page.goto(`${origin}/studio.html?id=${id}&lang=en`);
  await page.locator("#bizName").filter({ hasText: "Test Bistro" }).waitFor();
  if (await page.locator("#burger").isVisible()) await page.locator("#burger").click();
  await page.locator("[data-tab=menu]").click();
  await page.locator(".am-dish-translations summary").click();
  assert.equal(await page.locator('[data-fr-field=name]').inputValue(), "Soupe métier");
  await page.locator('[data-fr-field=name]').fill("Soupe de légumes");
  await page.locator("#save").click();
  await page.waitForFunction(() => !document.querySelector("#save").classList.contains("is-dirty"));
  assert.equal(menu.categories[0].items[0].translations.name.fr, "Soupe de légumes");
  const tools = page.locator("#studioAuri");
  await tools.locator("[name=price]").fill("125");
  await tools.getByRole("button", { name: "Preview change" }).click();
  await tools.getByRole("button", { name: "Confirm change" }).waitFor();
  assert.equal(auriConfirmed, false);
  await tools.getByRole("button", { name: "Confirm change" }).click();
  await page.waitForFunction(() => document.querySelector('[data-ik="price"]')?.value === "125");
  assert.equal(auriConfirmed, true);
  await page.goto(`${origin}/menu.html?slug=test-bistro`);
  await page.frameLocator("iframe").locator("[data-category-card]").first().click();
  await page.frameLocator("iframe").locator('[data-lang=fr]').click();
  await page.frameLocator("iframe").getByText("Soupe de légumes", { exact: true }).first().waitFor();
  assert.ok(statsQueries.some(query => query.includes("from=2026-11-04")));
  assert.deepEqual(errors, []);
  console.log("PASS Arabic persisted cart and quote, QR analytics, NFC request and analytics Studio in TR/EN/AR");
} finally {
  await browser.close();
}
