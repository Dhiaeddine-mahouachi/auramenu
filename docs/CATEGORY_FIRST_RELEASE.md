# AuraMenu category-first release

The 30 designs in the current public gallery and current Studio use the same category, subcategory and product routes. The existing design registry still controls the visual presentation. Published collection menus use the restaurant's existing URL with a fragment such as `#category/drinks` or `#product/drinks/espresso`. QR and NFC entry URLs and table parameters are retained.

| Design | Tier | Categories | Sample products with a photo and price | Browser route checks |
| --- | --- | ---: | ---: | --- |
| Sofra | Standard | 4 | 9/9 | Pass |
| Simit | Standard | 3 | 7/7 | Pass |
| Kahve | Standard | 3 | 9/9 | Pass |
| Pazar | Standard | 4 | 10/10 | Pass |
| Smash Club | Standard | 4 | 10/10 | Pass |
| Bahçe | Standard | 3 | 7/7 | Pass |
| Medina | Standard | 3 | 7/7 | Pass |
| Lokanta | Standard | 4 | 9/9 | Pass |
| Tatlı | Standard | 3 | 7/7 | Pass |
| Taş Fırın | Standard | 3 | 6/6 | Pass |
| Bistro | Standard | 3 | 7/7 | Pass |
| Taze Lab | Standard | 3 | 7/7 | Pass |
| Meyhane | Standard | 3 | 7/7 | Pass |
| Kantin | Standard | 3 | 6/6 | Pass |
| Aura Classic | Standard | 3 | 7/7 | Pass |
| Noir | Premium | 3 | 6/6 | Pass |
| Kor | Premium | 4 | 9/9 | Pass |
| Lumière | Premium | 3 | 7/7 | Pass |
| Orbit | Premium | 3 | 6/6 | Pass |
| Neon | Premium | 3 | 7/7 | Pass |
| Saray | Premium | 4 | 9/9 | Pass |
| Katman | Premium | 4 | 10/10 | Pass |
| Riviera | Premium | 3 | 7/7 | Pass |
| Atelier | Premium | 3 | 6/6 | Pass |
| Karnaval | Premium | 3 | 7/7 | Pass |
| Mermer | Premium | 3 | 8/8 | Pass |
| Velvet | Premium | 3 | 6/6 | Pass |
| Boğaziçi | Premium | 3 | 7/7 | Pass |
| Kuro | Premium | 3 | 6/6 | Pass |
| Ivory | Premium | 3 | 8/8 | Pass |

The 224 gallery product placements use 90 sample entries across 12 datasets. Thirteen missing photographs were filled with licensed images and credited in the sample menus. All 30 gallery thumbnails were refreshed. Browser checks cover representative product paths in each template at 390, 768 and 1440 pixels, French and Arabic RTL, global search, page reload, browser Back and Forward, and theme switching. Separate edge checks cover nested categories and product URLs inside published menu frames, decimal and missing prices, and content security policy. Snake and Chef Buddy still pass their browser checks.

## Modified areas

- `menu-v2/engine.js`, `menu-v2/engine.css`, `menu-v2.html`, `menu.js` and `menu.html` implement guest navigation, media and pricing.
- `am2/studio.js` and `studio.html` add nested category management, category photo uploads and photo/price display controls.
- `builder.js`, `builder-plus.js` and `builder.html` keep stable identifiers for new menus and expose photo and price controls with a live preview.
- `menu-v2/data.js`, `media/template-photos/`, `media/gallery-v3/`, `am2/gallery.js` and `gallery.html` contain the sample data, image credits and updated gallery.
- `tests/auramenu-v2-browser.cjs`, `tests/edge-browser-smoke.mjs`, `tests/design-data.test.mjs` and `tests/gallery-thumbnails.mjs` cover the changed guest paths and sample data.
- The [companion AuraDigital branch](https://github.com/Dhiaeddine-mahouachi/auradigital/tree/codex/category-first-menus) updates `src/auramenu-designs.js`, `src/auramenu-orders.js`, `src/auramenu-dashboard.js`, `src/worker.js` and `test/auramenu-commercial.test.mjs`.

## Release and rollback

Both changes use the existing category data and presentation storage. No SQL migration is required. Existing menus without persisted category and product IDs use positional URLs until an owner saves them in Studio. Studio preserves the resulting identifiers during subsequent reorders.

Run the staging rollout with the AuraDigital companion branch first, followed by the AuraMenu edge branch. Record the previous Worker versions for each application. Before production, preview the new layouts on representative published collection menus and confirm the owner upload, publish and ordering cycle on an approved staging fixture. Measure Core Web Vitals on the final edge configuration before making a performance claim.

For production, use the approved AuraDigital deployment workflow and the AuraMenu production edge configuration documented in [release acceptance](RELEASE_ACCEPTANCE.md). Roll back the AuraMenu edge Worker first, then AuraDigital if needed, using the previously recorded Cloudflare version IDs. Existing menu records and publication history stay in the current database.

## Remaining scope

The older `modern`, `orbit`, `maison` and `taste3d` template keys still use their original renderer. The historical template studio under `studio/index.html` also has its own renderer. Standalone Nai Cafe and Karak Time are separate deployments. New nested menus can be edited in the current Studio. The initial builder exposes category photo URLs and visibility for photos and prices while category nesting and direct category photo uploads are managed in Studio.
