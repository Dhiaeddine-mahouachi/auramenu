# Commercial stabilization checkpoint — 2026-12-01

Base: main 506ce22. Isolated branch; no production changes or real customer writes.

## Fixes
- Restrict wizard step visibility to top-level sections, so nested assistant and voice controls remain accessible.
- Restore the explicit review action for imported/edited menu details; preserve the existing automatic fill option.
- Adapt voice and assistant browser tests to the wizard, current CSV behavior, and slug field (the former builder QR widget was removed).
- Add the 30-design acceptance suite to PR CI. Bump changed asset versions.

## Verified on the Windows development machine
- 24 unit tests passed before changes; rerun at checkpoint.
- 30 designs x TR/EN/AR, guest interactions, gallery and homepage passed in Chromium-based Edge before the builder-only changes.
- Voice smoke passed after wizard fix; assistant smoke passed after review control fix.
- Live homepage, builder, Studio, signin, designs, pricing and account session all returned HTTP 200 on read-only checks.
- Live /login returns 200, not the documented desired redirect. Route ownership, real-account authentication and complete payment-to-publish acceptance remain unverified.
- No payment/provider, production database, DNS, or edge routing changes performed.
## Development checkpoint — 2026-12-03

The authoritative table contains 25 items. The directive used 24, which accounts for the reported 33.3% (eight items) and 41.7% (ten items). The reconciled starting point was 9/25 (36%), and 16/25 (64%) reached development acceptance. P-2 was already implemented in AuraDigital and was missing from the old status. Existing Sprint A publication history did not satisfy the two-step restore, retention, and audit requirements. No other commercial backlog item qualified for the earlier 10/24 report.

| Item | Acceptance and scope |
|---|---|
| D-2 | Studio shows versions with timestamps and actor labels. Selecting a version previews it. Only an owner or manager can explicitly publish it after confirmation. Tests cover stale revisions, tenant and editor access, retained images, and the audit record. Default retention is 50 versions per menu, configurable from 2 to 500 via `AURAMENU_PUBLICATION_RETENTION`. |
| P-1, P-2 | `auradigital/pricing/auramenu.js` is the canonical catalogue. The API, new billing rows, AuraDigital public catalogue, and generated AuraMenu pages use it. `node tools/sync-pricing.mjs ../auradigital` refreshes the checked-in fallback and SEO prices. Add `--check` to detect drift. Studio and AuraHub display each menu's persisted contract. Annual Standard gets Standard designs by default, with separately authorized grants through `AURAMENU_ANNUAL_PREMIUM_MENU_IDS`. No annual grants were added. |
| Q-2 | Owners submit card requests using server prices. Requests enter the existing NFC admin queue and notification outbox. The admin records payment, approval and physical fulfillment. Product totals exclude separately quoted delivery charges. Automated tests use synthetic records and exercise the outbox with delivery disabled. |
| W-1 | All 30 AuraMenu collection designs use contextual tables, dine-in/takeaway selection, variants, extras, notes and a session-persistent cart. The backend checks the current published revision, prices, availability and restaurant WhatsApp number before opening WhatsApp. Legacy templates retain their existing renderer and ordering UI. |
| N-1 | Studio reports aggregate views, sources, product interactions, WhatsApp clicks, device category, language and table activity. Owners can set 0/7/30/90-day retention. QR and NFC sources are attributed when tagged; untagged historical links can appear as direct. The analytics store has no visitor IDs or IP addresses. |
| L-1 | Builder and Studio can save French dish names and descriptions alongside existing languages. Browser acceptance exercises draft recovery, Studio save and French guest rendering. This existing item brings the actual 25-item backlog above the stated 62.5% threshold. |
| R-1 | Fresh local D1 received migrations through 0046. A synthetic scoped export was restored into a separate initialized database. Integrity and foreign-key checks passed; the Worker served the same published menu, ownership, billing and publication snapshot. See [recovery](RECOVERY.md). |
| Q-1 | Studio previews high-contrast codes with optional logo and table number. Independent JS decoding passed for the vector SVG and high-resolution PNG. Physical iOS and Android scans remain required for the backlog item. Existing printed links are accepted. |
| M-2 | Shared JPEG/PNG/WebP/AVIF validation and a private R2 mirror adapter with D1 fallback are tested locally. The optional image binding produces bounded-width AVIF/WebP responses. Pending work includes an approved AuraMenu bucket and image binding, hosted acceptance, quotas, orphan cleanup, lifecycle controls and verified migration. Legacy D1 bytes remain available. |

### Release investigation

- Cloudflare's read-only route inventory lists Worker `aurapops` for `/login*`, `/brand/*` and `/api/auramenu/*` on `auramenu.space` and `www.auramenu.space`. The dedicated staging edge candidate returns the canonical published menu and routes login to AuraMenu sign-in. Unit tests cover clean and legacy URLs, method and session forwarding, metadata escaping, unavailable upstreams and rollback. Retain the explicit legacy brand and account routes during any production canary. Move the login and AuraMenu API routes only after testing the dedicated Worker and approved backend on staging. Rollback restores the exact prior route associations. No route or DNS changes were made.
- Billing runs through the existing admin confirmation and persisted subscription state. A provider remains unselected. Any provider integration should map a signed, replay-protected and idempotent server webhook to the authorized billing service after price and currency verification. Bank transfer and manual activation remain available.
- Account, PKCE, session lifecycle, tenant role and recovery fixtures passed. Provider-backed sign-in with a real account and notification delivery still need staging acceptance. No live account, customer record, or subscription was modified.
- Cloudflare shows an existing staging D1 and no AuraMenu-specific R2 bucket. Keep proposed R2 and Images bindings on staging until the private bucket and costs have been approved. Keys are scoped as `auramenu/v1/<menu UUID>/<image UUID>`. Keep D1 bytes as a fallback while inventorying objects and validating migration. Object deletion needs reference checks against the current menu and retained revisions.
- New migrations are `0044_auramenu_restore_audit.sql`, `0045_auramenu_nfc_orders.sql`, and `0046_auramenu_analytics.sql`. The paired AuraDigital branch is based on its existing Sprint A stabilization work, at `9292821` before this update, with the commercial changes at `5cd3701`. This branch pairing preserves the existing platform and reuses the staged publication and identity infrastructure.

### Verification

- AuraMenu: 29 Node tests and the 30-design Chromium suite across Turkish, English and Arabic, plus assistant, voice, Studio publication/rollback, QR decoding and the commercial browser flow, including French dish text.
- AuraDigital: 417 Node tests, including billing, account ownership and isolation, security, publication and recovery, NFC lifecycle, WhatsApp quote validation, analytics, and media adapters.
- No physical-device QR scan, payment provider sandbox, full production D1 export, real-account identity run, or production deployment was performed.

Release sequence: finish physical QR acceptance, provision and finish R2 media lifecycle, then verify and approve the Cloudflare production cutover. Payment provider selection remains a separate prerequisite. The next milestone matching the previously requested 83.3% target is 21/25 (84%).
