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

The AuraMenu suite passed 40 unit tests and the AuraDigital suite passed 423. Chromium also passed the Arabic order and analytics, QR/NFC, Studio publication, and revision restoration checks. Local axe WCAG 2 A/AA and 2.1 AA checks reported zero violations for the three page types in Sofra, Noir, Orbit and Kor. Local mobile LCP ranged from 144 to 368 ms, with observed CLS below 0.002. These are local lab measurements. Hosted field Core Web Vitals are pending.

## Modified areas

- `menu-v2/engine.js`, `menu-v2/engine.css`, `menu-v2.html`, `menu.js` and `menu.html` implement guest navigation, media and pricing.
- `am2/studio.js` and `studio.html` add nested category management, category photo uploads and photo/price display controls.
- `builder.js`, `builder-plus.js` and `builder.html` keep stable identifiers for new menus and expose photo and price controls with a live preview.
- `menu-v2/data.js`, `media/template-photos/`, `media/gallery-v3/`, `am2/gallery.js` and `gallery.html` contain the sample data, image credits and updated gallery.
- `tests/auramenu-v2-browser.cjs`, `tests/edge-browser-smoke.mjs`, `tests/commercial-browser-smoke.mjs`, `tests/design-data.test.mjs` and `tests/gallery-thumbnails.mjs` cover the changed guest paths and sample data.
- The [companion AuraDigital branch](https://github.com/Dhiaeddine-mahouachi/auradigital/tree/codex/category-first-menus) updates `src/auramenu-designs.js`, `src/auramenu-orders.js`, `src/auramenu-dashboard.js`, `src/worker.js` and `test/auramenu-commercial.test.mjs`.

## Release and rollback

Both changes use the existing category data and presentation storage. No SQL migration is required. Existing menus without persisted category and product IDs use positional URLs until an owner saves them in Studio. Studio preserves the resulting identifiers during subsequent reorders.

The [staging gallery](https://auramenu-staging.dhiamahouachi2025.workers.dev/gallery.html) is live. Hosted browser checks passed for the 30-design gallery, Noir in English, Kahve in Arabic, Sofra in French, image loading, product refresh and the standalone sign-in page. The production edge configuration passed a Wrangler dry run.

| Staging Worker | Previous version | Deployed version |
| --- | --- | --- |
| AuraDigital | `671346a0-2ced-4ffc-b2de-b65d07a0b1ee` | `b580364a-1733-4b84-a43b-758e0825adec` |
| AuraMenu | `0f315038-fca9-4930-9ec9-f9b6c8a27a46` | `4863df16-65d9-416d-9d10-3666eb219ef5` |

Before a production rollout, preview the new layouts on representative published collection menus and confirm the authenticated owner upload, publish and ordering cycle on an approved staging fixture. The local suites use isolated fixtures for those workflows. Production routing has not been changed.

For production, use the approved AuraDigital deployment workflow and the AuraMenu production edge configuration documented in [release acceptance](RELEASE_ACCEPTANCE.md). Roll back the AuraMenu edge Worker first, then AuraDigital if needed, using the previously recorded Cloudflare version IDs. Existing menu records and publication history stay in the current database.

## Remaining scope

The four older standalone showcases and the historical template studio under `studio/index.html` keep their original renderers. Older published menus that still resolve to the legacy renderer retain their original browsing experience. Standalone Nai Cafe and Karak Time are separate deployments. New nested menus can be edited in the current Studio. The initial builder exposes category photo URLs and visibility for photos and prices while category nesting and direct category photo uploads are managed in Studio.
