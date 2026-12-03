# AuraMenu database recovery

A synthetic, isolated D1 recovery was completed on 2026-12-03. The Worker served the same public slug, dish price, version and annual subscription after restore. The account owner link was present and both SQLite integrity and foreign-key checks passed. The lifecycle integration test in AuraDigital's `test/auramenu-owner.test.mjs` also reopens a separate backup and checks image bytes, roles and revision history.

## Backup and recovery options

- Use D1 Time Travel for in-place incident recovery when the exact database and bookmark are known. Cloudflare retains 7 days on Workers Free and 30 days on Workers Paid. Record the current bookmark and the target bookmark before making any change. Rehearse on isolated staging first.
- For a transferable AuraMenu backup, use a scoped SQL export. Wrangler's full export failed on the shared database's FTS5 virtual tables during the drill. Do not treat a failed or empty export as a backup.
- Confirm the source environment and database before export. Keep SQL dumps encrypted and outside Git because they can contain customer and staff data.

## Scoped drill

1. Export AuraMenu data with Wrangler's `d1 export --table ... --no-schema` from the designated source. Include requests, design settings, billing, edit access, images, owners, team members, publication history and restore audits, cloud drafts, NFC orders and their parent NFC requests, analytics and retention settings. Include the corresponding identity and verified-email rows if the restore environment lacks them. Review each table before exporting real data.
2. Initialize a separate database with the same Worker revision and migrations. Load the application and ensure its lazy AuraMenu billing and team schemas exist before importing data.
3. Restore the exported SQL inside a transaction with deferred foreign keys. The local rehearsal used a fresh Wrangler persistence root and SQLite's transactional import. Use a destination authorized for the data being restored.
4. Run integrity and foreign-key checks, compare counts and check a representative public URL, ownership, plan, publication history and retained image. Record source version, export scope, destination, and results.
5. If R2 has been enabled, verify the independently backed-up image objects and reconcile them with the source records before switching traffic.

Production restoration requires incident authorization. The isolated drill used local synthetic records and left the production and hosted staging databases untouched.

- [Cloudflare D1 Time Travel and backups](https://developers.cloudflare.com/d1/reference/time-travel/)
- [Cloudflare D1 Wrangler commands](https://developers.cloudflare.com/d1/wrangler-commands/)
