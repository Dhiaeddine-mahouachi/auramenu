import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const root = new URL('../', import.meta.url);
test('builder, home and indexed prices match the generated AuraMenu catalogue', async () => {
  const configSource = await readFile(new URL('config.js', root), 'utf8');
  const window = {};
  runInNewContext(configSource.split('\n(() => {')[0], { window });
  const config = window.AURA_MENU_CONFIG;
  const { plans, nfcProducts } = config;
  assert.equal(config.currency, 'TRY');
  assert.equal(config.selfBuildPrice, plans[0].amount);
  assert.equal(config.formatPrice(plans[2].amount, 'en'), '2,500 TL');
  assert.equal(config.formatPrice(plans[2].amount, 'tr'), '2.500 TL');
  assert.match(config.formatPrice(plans[2].amount, 'ar'), /٢٬٥٠٠/);
  assert.equal(JSON.stringify(nfcProducts.map(p => p.amount)), '[600,200,1500]');
  assert.equal(JSON.stringify(plans.map(p => [p.id, p.amount, p.designTier])),
    '[["starter",399,"standard"],["pro",599,"premium"],["annual",2500,"standard"]]');
  let indexed = 0;
  for (const file of (await readdir(root)).filter(path => path.endsWith('.html'))) {
    const html = await readFile(new URL(file, root), 'utf8');
    if (file === 'index.html' || file === 'builder.html') {
      for (const plan of plans) {
        const price = config.formatPrice(plan.amount, file === 'index.html' ? 'tr' : 'en');
        assert.ok(html.includes(price), file + ' missing ' + plan.id);
      }
    }
    for (const entry of html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)) {
      const payload = JSON.parse(entry[1]);
      if (payload['@type'] !== 'SoftwareApplication') continue;
      assert.equal(JSON.stringify(payload.offers.map(offer => [offer.name, +offer.price, offer.priceCurrency])),
        JSON.stringify(plans.map(plan => [plan.name, plan.amount, config.currency])), file);
      indexed++;
    }
  }
  assert.ok(indexed >= 10);
});
