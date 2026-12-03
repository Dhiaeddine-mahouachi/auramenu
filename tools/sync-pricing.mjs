import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const args = process.argv.slice(2);
const backend = args.find(arg => arg !== '--check') || process.env.AURADIGITAL_REPO || '../auradigital';
const { AURAMENU_CURRENCY, AURAMENU_NFC_PRODUCTS, OFFERED_MENU_PLANS } =
  await import(pathToFileURL(resolve(backend, 'pricing/auramenu.js')));
const plans = Object.fromEntries(OFFERED_MENU_PLANS.map(plan => [plan.id, plan]));

const format = (amount, locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount);
const amountPattern = '[0-9٠-٩][0-9٠-٩.,٬]*';
const localizedDescriptions = [
  ['tr-TR', /Standard aylık [^"<>]+?(?="|<)/g],
  ['en-US', /Standard is [^"<>]+?(?="|<)/g],
  ['ar-u-nu-arab', /Standard بـ [^"<>]+?(?="|<)/g],
];
const sources = (await readdir(root)).filter(file => file.endsWith('.html'));
const changed = [];

async function update(file, transform) {
  const url = new URL(file, root);
  const before = await readFile(url, 'utf8');
  const after = transform(before);
  if (before === after) return;
  changed.push(file);
  if (!args.includes('--check')) await writeFile(url, after);
}

await update('config.js', text => text.replace(
  /  \/\/ BEGIN GENERATED AURAMENU PRICING[\s\S]*?  \/\/ END GENERATED AURAMENU PRICING/,
  [
    '  // BEGIN GENERATED AURAMENU PRICING',
    `  selfBuildPrice: ${plans.starter.amount},`,
    `  plans: ${JSON.stringify(OFFERED_MENU_PLANS)},`,
    `  nfcProducts: ${JSON.stringify(AURAMENU_NFC_PRODUCTS)},`,
    `  currency: ${JSON.stringify(AURAMENU_CURRENCY)},`,
    '  // END GENERATED AURAMENU PRICING',
  ].join('\n')
));

for (const file of sources) {
  await update(file, text => {
    let next = text.replace(/<script type="application\/ld\+json">([^<]+)<\/script>/g, (tag, value) => {
      const data = JSON.parse(value);
      if (data['@type'] !== 'SoftwareApplication' || !Array.isArray(data.offers)) return tag;
      data.offers = OFFERED_MENU_PLANS.map(plan => ({
        '@type': 'Offer', name: plan.name, price: String(plan.amount), priceCurrency: AURAMENU_CURRENCY,
      }));
      return '<script type="application/ld+json">' + JSON.stringify(data) + '</script>';
    });
    if (file === 'faq.html' || file === 'qr-menu.html') {
      for (const [locale, description] of localizedDescriptions) {
        next = next.replace(description, copy => {
          let index = 0;
          return copy.replace(new RegExp(`${amountPattern}(?= (?:TL|ليرة))`, 'g'), original => {
            const plan = OFFERED_MENU_PLANS[index++];
            return plan ? format(plan.amount, locale) : original;
          });
        });
      }
    }
    if (file === 'index.html') {
      next = next.replace(/(data-plan="(starter|pro|annual)">)[^<]+/g,
        (_, prefix, id) => prefix + format(plans[id].amount, 'tr-TR') + ' TL');
    }
    if (file === 'builder.html') {
      next = next.replace(/(data-plan-price>)[^<]+/, (_, prefix) => prefix + format(plans.starter.amount, 'en-US') + ' TL / month');
      next = next.replace(/(<option value="(starter|pro|annual)">)[^<]+/g, (_, prefix, id) => {
        const plan = plans[id];
        return `${prefix}${plan.name} — ${format(plan.amount, 'en-US')} TL / ${plan.interval === 'yearly' ? 'year' : 'month'}`;
      });
    }
    return next;
  });
}

if (args.includes('--check') && changed.length) {
  console.error('Regenerate AuraMenu pricing in: ' + changed.join(', '));
  process.exitCode = 1;
}
