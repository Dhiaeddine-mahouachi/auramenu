# AuraMenu backlog

Source of truth for AuraMenu work. Read this first each session; update status, commit.
Status: `todo` · `doing` · `done` · `blocked`. Findings reference `HEALTH_AUDIT.md`.

Commercial branch checkpoint, 2026-12-03: **16/25 complete (64%)** for development acceptance. The directive cited 24 tasks, while this table contains 25. Starting documentation showed eight complete. Server-side design entitlement (P-2) was already implemented and independently verified, bringing the reconciled baseline to 9/25 (36%). Publication history on the separate Sprint A branch was incomplete under the current acceptance criteria. The earlier 10/24 report could not be substantiated on the commercial branch. See [the engineering report](COMMERCIAL_STABILIZATION_20261201.md) for evidence and remaining release gates.

Next development milestone started at **16/25 (64%)**. Five accepted additions bring the verified count to **21/25 (84%)**. Production route changes and physical QR scans remain release gates. The owner selected bank transfer and manual activation for launch, so P-4 is deferred. The original 25-item backlog count is unchanged.

## Blockers (need a decision, credentials or access)

| ID | Blocker | Owner | Unblocks |
|---|---|---|---|
| BLK-1 | Resolved 2026-11-27: AuraDigital account only. Old AuraPops-only users are not migrated (Dhia will reset the data). Previously open: AuraMenu moves to AuraDigital `/api/customer` identity. What happens to users who only have AuraPops accounts (migrate by verified email? ask them to sign in with Google/AuraDigital?). AuraPops is a separate product — do not change it without approval. | Dhia | A-1…A-4 |
| BLK-2 | (2026-11-28: the same unknown worker also intercepts `POST /api/auramenu/requests` on auramenu.space and demands an AuraPops email code; the builder now uses `/api/auramenu/register`. Retire that worker route.) Read-only route inventory identified the `aurapops` Worker on apex and www for login, brand and AuraMenu API paths. The dedicated staging edge Worker passed hosted clean and legacy routes, QR/NFC query preservation and /login redirection. Production Worker route changes still need approval. | Dhia | S-1, S-2 |
| BLK-3 | ~~Confirm pricing~~ Resolved 2026-11-27: Annual 2,500 TL/year. Annual includes standard designs only (premium stays a separate grant). | Dhia | P-2 |
| BLK-4 | Launch payment policy approved 2026-12-03: bank transfer and manual activation by admin. Online checkout and automatic renewals are deferred until a provider is selected. | Dhia | P-4 (post-launch) |
| BLK-5 | The local isolated database recovery drill passed. Production database export and recovery operations require an authorized operator. | Dhia | R-1, R-2 |

## Backlog

| ID | P | Task | Depends | Acceptance criteria | Status |
|---|---|---|---|---|---|
| S0-1 | P0 | Technical audit + docs (this set) | — | All Sprint 0 docs exist and reflect real code | done |
| S-1 | P0 | Serve `/<slug>` with HTTP 200, title, description, Open Graph and Restaurant JSON-LD | BLK-2 | `curl -I auramenu.space/<slug>` → 200; WhatsApp preview shows name | blocked |
| S-2 | P1 | Fix or retire `/login` on auramenu.space (redirect to `/signin.html`) | BLK-2 | `/login` → 301 `/signin.html` | blocked |
| S-3 | P1 | Security headers for site pages (CSP, HSTS, XFO, Referrer-Policy) | BLK-2 or Cloudflare Transform Rule | Independent hosted header scan ≥ A, no console CSP errors | done — MDN Observatory A+ (115, 12/12) on isolated staging and browser compatibility verified |
| S-4 | P1 | Remove unused pages — audit corrected: legacy design pages are live dependencies; only `legacy-index.html` retired | — | Old menus still render | done |
| S-5 | P2 | Regenerate gallery thumbnails with French enabled | — | No greyed "FR" in thumbnails | done — 30 menu captures verified with French enabled |
| A-1 | P0 | AuraMenu sign-in on AuraDigital customer identity (one-time code + PKCE; separate host-only `__Host-auramenu_customer` session; no shared cookies). Older AuraPops sign-in kept as secondary until migration is decided | — | One login works on both; Google sign-in same account | done — needs one real-account test by Dhia |
| A-2 | P0 | Bind menus to the AuraDigital account (`auramenu_menu_owners`); token + signed-in account links an unowned menu; token still works | A-1 | Owner opens menu on a new device after sign-in | done (account level; workspace binding comes with A-3) |
| A-3 | P1 | Roles owner/manager/editor per menu (`auramenu_menu_members`), Team tab in Studio. Hub workspace seats were not reused: they need a paid seat subscription that is blocked until a payment provider exists | A-2 | Editor cannot change plan; isolation test passes | done |
| A-4 | P1 | "My menus" in Studio + AuraHub page `/hub/auramenu` | A-2 | Same data from both entry points | done |
| D-1 | P1 | Builder cloud draft (`/api/auramenu/account/drafts/builder`), autosave every 4 s, save indicator, conflict prompt | A-2 | Refresh/new device keeps draft | done |
| D-2 | P2 | Version history + restore published version | D-1 | Restore previous version works | done — revision audit, private preview, explicit publish, retention and stale-write tests |
| M-1 | P1 | Edge-cache public menu API (short TTL) + purge on publish | — | Second scan served from cache; edit visible ≤ 60 s | done (verify live `X-Menu-Cache`) |
| M-2 | P1 | Move menu images to R2 | Staging R2 and Images available | Uploads in R2, old images still load | done — hosted upload and verified legacy migration, responsive formats, quota and orphan cleanup covered |
| Q-1 | P2 | Studio QR: colours (contrast-checked), logo, PNG+SVG, table QR (`?t=12`) | — | Downloads scan on iOS + Android | doing — QR assets decode in automated SVG/PNG tests; iOS and Android physical scans pending |
| Q-2 | P2 | NFC product requests in Studio at approved prices (600 / 200 / 1,500 TL) | — | Request reaches admin with menu id | done — owner requests, admin fulfillment and notification outbox covered |
| W-1 | P2 | WhatsApp: dine-in/takeaway switch, variants/extras in message, price re-validation, `?t=` table id | — | Message lists variant, extra, table | done — 30 collection designs, verified quote and persistent cart |
| N-1 | P2 | Privacy-conscious analytics (views, scans, clicks) + Studio charts | A-2 | Counts match a scripted test visit | done — tenant aggregates, date presets/CSV and retention tested |
| AU-1 | P2 | Auri AuraMenu tools with confirmation + audit log | A-3 | Auri cannot touch another workspace | done — authenticated Studio actions, explicit confirmation, scoped roles and atomic audit |
| P-1 | P0 | Centralized Standard/Premium/Annual and NFC pricing for website, builder, Studio, AuraHub and Worker | — | One config; site text generated from it | done — Worker and generated site catalogue with consistency tests |
| P-2 | P1 | Server-side premium entitlement from billing plan (replace env list) | BLK-3 | Standard plan cannot publish pre-* | done — server billing entitlements and approved grants verified |
| P-4 | P2 | Payment provider + webhooks | BLK-4 | Signed webhook verified in test | deferred — outside the bank-transfer launch scope |
| L-1 | P2 | French dish-text editor in builder/Studio | — | `fr` saved and shown | done — builder draft recovery, Studio save and French guest rendering tested |
| R-1 | P1 | Documented + tested D1 backup/restore into an isolated DB | BLK-5 | Restore test report | done — scoped synthetic D1 export and separate restore, with application verification |
| R-2 | P2 | Health checks + failed-publish alerts | — | Alert fires in test | done — readiness and operational status with tested queued alert delivery |
