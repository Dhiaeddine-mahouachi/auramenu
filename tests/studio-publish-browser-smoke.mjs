import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const jsQR = require(process.env.JSQR_MODULE || "jsqr");

const origin = process.env.AURA_TEST_ORIGIN || "http://127.0.0.1:4173";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const id = "ddee74bd-3b1c-4784-b44c-68352314dd28";
const menu = {
  id, templateId: "std-01", businessName: "Test Café", slug: "test-cafe",
  status: "pending", paymentStatus: "paid", billing: { planId: "starter", active: true },
  editAccess: { active: true }, designAccess: { standard: true }, role: "owner", canPublish: true, revision: 1,
  categories: [{ name: "Food", items: [{ name: "Toast", price: "95" }] }],
};
let calls = 0, restorations = 0;

try {
  const page = await browser.newPage();
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/api/auramenu/account/session") {
      return route.fulfill({ json: { user: { emailVerified: true } } });
    }
    if (url.pathname === "/api/auramenu/account/menus") return route.fulfill({ json: { menus: [menu] } });
    if (url.pathname === `/api/auramenu/dashboard/${id}/claim`) {
      assert.equal(route.request().postDataJSON().existingToken, "", "cached token must not be used across accounts");
      return route.fulfill({ json: { menu } });
    }
    if (url.pathname === `/api/auramenu/dashboard/${id}`) {
      return route.fulfill({ json: { menu } });
    }
    if (url.pathname === `/api/auramenu/dashboard/${id}/publish`) {
      assert.equal(route.request().method(), "POST");
      calls += 1;
      return route.fulfill({ json: { menu: { ...menu, status: "approved", canPublish: false, revision: 2 } } });
    }
    if (url.pathname === `/api/auramenu/dashboard/${id}/revisions`) {
      return route.fulfill({ json: { revisions: [{ revision: 1, publishedAt: "2026-11-28T00:00:00Z" }] } });
    }
    if (url.pathname === `/api/auramenu/dashboard/${id}/revisions/1`) {
      const history = { ...menu, businessName: "Earlier Café", canPublish: false, status: "approved" };
      if (route.request().method() === "POST") {
        assert.deepEqual(route.request().postDataJSON(), { expectedRevision: 2, publish: true });
        restorations += 1;
        return route.fulfill({ json: { menu: { ...history, revision: 3 } } });
      }
      return route.fulfill({ json: { menu: history } });
    }
    return route.continue();
  });
  await page.addInitScript(id => localStorage.setItem(`auraMenuDashboardToken:${id}`, "a".repeat(64)), id);
  await page.goto(`${origin}/studio.html?lang=en&id=${id}`);
  const publish = page.getByRole("button", { name: "Publish menu" });
  await publish.waitFor();
  assert.equal(await page.locator("#statusBadge").getAttribute("data-s"), "pending");
  await publish.click();
  await publish.waitFor({ state: "detached" });
  assert.equal(await page.locator("#statusBadge").getAttribute("data-s"), "live");
  assert.equal(calls, 1);
  await page.getByRole("button", { name: "Published versions" }).click();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page.frameLocator("#preview").getByRole("heading", { name: "Earlier Café" }).waitFor();
  assert.equal(await page.locator("#bizName").textContent(), "Test Café");
  await page.getByRole("button", { name: "Restore", exact: true }).click();
  const restore = page.getByRole("button", { name: "Publish this version" });
  await restore.waitFor();
  assert.equal(restorations, 0);
  await restore.click(); // Playwright dismisses dialogs without a handler.
  assert.equal(restorations, 0);
  assert.equal(await page.locator("#bizName").textContent(), "Test Café");
  page.once("dialog", dialog => dialog.accept());
  await restore.click();
  await page.waitForFunction(() => document.querySelector("#bizName")?.textContent === "Earlier Café");
  assert.equal(restorations, 1);
  await page.locator('[data-tab="qr"]').click();
  await page.locator("#qrBox svg").waitFor();
  await page.locator('[name="foreground"]').fill("#c0c0c0");
  assert.equal(await page.locator("[data-png]").isDisabled(), true);
  await page.locator('[name="foreground"]').fill("#24191e");
  await page.locator('[name="table"]').fill("12");
  const pngFile = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 24;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#6e2037";
    ctx.fillRect(0, 0, 24, 24);
    return c.toDataURL().split(",")[1];
  });
  await page.locator('[name="logo"]').setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from(pngFile, "base64") });
  await page.locator("#qrBox svg image").waitFor();
  const expected = "https://auramenu.space/test-cafe?src=qr&t=12";
  async function assertExport(selector, extension) {
    const [download] = await Promise.all([page.waitForEvent("download"), page.locator(selector).click()]);
    assert.equal(download.suggestedFilename(), "test-cafe-table-12-qr." + extension);
    const bytes = [];
    for await (const chunk of await download.createReadStream()) bytes.push(chunk);
    const dataUrl = `data:image/${extension === "png" ? "png" : "svg+xml"};base64,${Buffer.concat(bytes).toString("base64")}`;
    const pixels = await page.evaluate(async source => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const c = document.createElement("canvas");
      c.width = c.height = image.naturalWidth;
      const ctx = c.getContext("2d");
      ctx.drawImage(image, 0, 0);
      return { width: c.width, data: Array.from(ctx.getImageData(0, 0, c.width, c.height).data) };
    }, dataUrl);
    if (extension === "png") assert.ok(pixels.width >= 1200);
    assert.equal(jsQR(Uint8ClampedArray.from(pixels.data), pixels.width, pixels.width)?.data, expected);
  }
  await assertExport("[data-svg]", "svg");
  await assertExport("[data-png]", "png");
  console.log("PASS account-scoped menu access, payment gate, publication, private preview and restoration");
} finally {
  await browser.close();
}
