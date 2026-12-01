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