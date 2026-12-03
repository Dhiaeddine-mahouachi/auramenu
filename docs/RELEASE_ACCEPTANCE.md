# AuraMenu staging acceptance

Use the commercial staging Worker deployed for the stabilization branch. Use a synthetic restaurant and two dedicated staging identities. Keep the owners' and guests' browser profiles separate. Record date, staging Worker version, phone and OS, app/browser, language, public URL, expected and observed outcome, and pass or fail. Redact tokens and account addresses from evidence.

## Physical QR and NFC

Create a staged restaurant, add at least two categories and products, configure Turkish, English and Arabic, select a design and publish. Download a plain QR and a high-contrast logo QR in PNG and SVG, and generate a table QR for table 12. Print the codes at their intended size. Program an NFC test tag with the same staging menu URL.

| Device | Procedure and expected result |
| --- | --- |
| iPhone | Scan the print with Camera, open Safari, switch light/dark and language, open an item, scroll, go back and verify Arabic direction. Repeat with supported NFC and preserve the table number. Open the public link from a private test conversation in WhatsApp and a private test conversation in Instagram. Check on mobile data and with a weak connection. |
| Android | Scan with Camera and Google Lens. Repeat in Chrome and Samsung Internet on a compatible phone. Tap the NFC tag with NFC enabled and repeat the WhatsApp and Instagram in-app checks. Check Arabic direction, back navigation and rendering on an ordinary or low-memory device. |

1. Save the QR and NFC targets before updating the menu. Change one visible price or item, publish, and use the same print and tag to verify the new content. Record elapsed time from publishing to visibility.
2. Verify table 12 stays associated through opening, ordering preview, navigation and clean/legacy URL handling. Use a test restaurant with a verified custom URL if the staging setup supports it.
3. Record the response for unpublished, suspended, deleted and deliberately invalid menu targets. Use the synthetic fixture only. Confirm the latest menu is shown after restoring and explicitly publishing a previous version.
4. Record each device and browser combination separately. A successful software decode or browser emulation is supplemental evidence for Q-1. Physical scans from both platforms are required.

## Real-account and operations acceptance

1. Before testing, verify that staged Google OAuth and verification email point to staging-only callbacks, approved inboxes and approved sender settings. Use two dedicated accounts with different restaurant ownership and one Google test identity.
2. Register, request a duplicate registration, verify email, resend verification, and confirm expiration and single-use behavior. Sign in, reset and change the password using a dedicated account, log out, test revoked and expired sessions, and delete only a disposable account after collecting evidence.
3. Complete Google sign-in through AuraDigital and check that Studio and AuraHub resolve the same owned restaurant. Check approved callback and PKCE behavior, host-only secure cookies and logout consistency. Verify that neither owner sees the other's restaurant, images, versions, billing or team. Check owner, manager and editor actions through the supported UI.
4. Run restaurant setup, logo/cover upload, category and item CRUD, ordering, availability, preview, draft recovery, publish, unpublish and restore. Switch between templates and confirm that content survives. Verify quotas, image replacement/deletion and legacy objects on a staged gallery with large photos.
5. Verify bank-transfer activation and renewal with synthetic records. Confirm the approved price, currency, billing period and access change after admin confirmation. Confirm that duplicate initial confirmation and stale renewal attempts do not extend the period. Keep payment-provider and signed webhook acceptance as post-launch work.
6. With an approved staging alert destination configured, run a controlled failed-publication event for the synthetic fixture. Check the outbox lease, retry, delivery receipt and correlation evidence. Escalate failed delivery, increasing queue delay, widespread publish failure, auth errors, storage failures or billing inconsistencies through the designated operator.

## Evidence to attach

Record build and test logs, the phone matrix, screenshots with sensitive data redacted, the deployed Worker versions, migration and restore results, alert receipt, and the decision on each original backlog ID. Compare lab performance with field metrics only when enough real-user traffic is available. Keep outstanding checks open.

## Production edge candidate

Build the candidate with `wrangler deploy --config edge/wrangler.production.jsonc --dry-run` from the repository root. It binds to the production backend and has an empty routes list. During the approved cutover, deploy the backend first, capture the previous route associations and attach only the reviewed production routes after verifying the edge. See the release report for route rollback and D1 recovery.
