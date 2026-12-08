import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { getTemplate,registry } from '../standard/registry.mjs';
import { imageUrl,money,normalize,theme,contrast,webUrl,appearanceColors,premiumSurfaces } from '../standard/data.mjs';
import { fixture } from '../studio/fixtures.mjs';

test('all thirty records resolve distinct production modules',async () => {
  assert.equal(registry.length,30);
  assert.equal(getTemplate('std-16'),undefined);
  const definitions = await Promise.all(registry.map(async entry => (await entry.load()).default));
  assert.equal(new Set(registry.map(entry => entry.stylesheet)).size,30);
  assert.ok(registry.every((entry,index) => entry.tier === (index<15 ? 'standard' : 'premium') && definitions[index].key === entry.key));
});
test('normalizes legacy amounts, currency overrides, and RTL data without guessing missing prices',() => {
  assert.equal(money('', 'TRY','en'),'');
  assert.equal(money('ask', 'TRY','en'),'ask');
  assert.equal(money('۱۲٫۵۰','USD','en'),money(12.5,'USD','en'));
  assert.equal(money('١٢,٥٠','TRY','tr'),money(12.5,'TRY','tr'));
  const menu = normalize(fixture('arabic'),'ar');
  assert.equal(menu.dir,'rtl');
  assert.equal(menu.name,'مطبخ زيتونة');
  assert.equal(menu.sections.at(-1).parent,'لفائف ومشروبات');
  assert.equal(normalize(fixture('large'),'en').sections.flatMap(value => value.items).length,320);
});
test('validates assets and ensures readable custom text',async () => {
  assert.equal(webUrl('javascript:alert(1)'), '');
  assert.equal(webUrl('https://guest:pw@example.com'), '');
  assert.equal(webUrl('//example.com/image.jpg','https://auramenu.space'), '');
  assert.equal(webUrl('/menu.webp','https://auramenu.space'),'https://auramenu.space/menu.webp');
  assert.equal(imageUrl('data:image/svg+xml;base64,AAAA'),'');
  const {default:classic} = await registry[0].load();
  const tokens = theme(classic.defaults,{background:'#ffffff',text:'#ffffff',radius:999,heading:'injected',play:false});
  assert.ok(contrast(tokens.background,tokens.text)>=4.5);
  assert.equal(tokens.adjusted,true);
  assert.equal(tokens.radius,32);
  assert.equal(tokens.heading,classic.defaults.heading);
  assert.equal(tokens.play,false);
});

test('Light and Dark palettes keep the foreground and accents readable across designs',async () => {
  for (const entry of registry) {
    const {default:template} = await entry.load();
    const defaults = theme(template.defaults);
    for (const mode of ['light','dark']) {
      const colors = appearanceColors(defaults,mode,entry.key);
      const {surface,muted} = premiumSurfaces(colors);
      assert.notEqual(colors.background,'#ffffff');
      assert.ok(contrast(mode === 'light' ? '#17191b' : '#f4f4f3',colors.background)>=7);
      for (const foreground of [colors.text,colors.primary,colors.accent,muted]) {
        for (const background of [colors.background,surface]) {
          assert.ok(contrast(foreground,background)>=4.5,entry.id + ' ' + mode);
        }
      }
    }
  }
});

test('every current gallery template has priced sample products with local photos', async () => {
  const window = {};
  for (const file of ['data.js', 'designs.js']) {
    runInNewContext(await readFile(new URL('../menu-v2/' + file, import.meta.url), 'utf8'), { window });
  }
  const { sets } = window.AURAMENU_DEMO;
  const usedPhotos = new Set();
  for (const design of window.AURAMENU_DESIGNS.designs) {
    assert.ok(sets[design.set]?.length, design.name);
    for (const category of sets[design.set]) {
      assert.ok(category.items.length, category.id);
      for (const item of category.items) {
        assert.ok(Number.isFinite(item.price) && item.price >= 0, item.name.en);
        assert.match(item.img, /^media\/template-photos\/.+\.webp$/);
        usedPhotos.add(item.img);
      }
    }
  }
  await Promise.all([...usedPhotos].map(async path => {
    const bytes = await readFile(new URL('../' + path, import.meta.url));
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', path);
  }));
});
