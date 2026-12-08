# AuraMenu games

The collection engine loads the same game manager for all 30 registered menu designs and Studio previews. Chef Buddy uses a same-origin frame with external CSS and JavaScript. The parent checks the frame, origin and protocol version before accepting messages. Snake runs in the menu dialog and releases its interval and listeners when the dialog closes. A game that fails to start shows localized retry and return controls. Public menus retain their current route when a game closes.

## Adding or changing a game

Register the game and its same-origin dependencies in `menu-v2/games/registry.mjs`. An iframe game sends a versioned ready message only after it can render. It also signals close and unrecoverable errors. Test keyboard and touch controls. Update the registry, the launcher reference and the game asset URLs together when changing the release version. Keep the preceding service-worker cache available for readers who are offline. Keep existing asset paths available for menu documents still using them.

## Release

Run `node --test tests/*.test.mjs` and `node tests/game-browser-smoke.mjs`. The latter uses Playwright Chromium and accepts `CHROMIUM_PATH` for an installed Chromium browser. GitHub Pages runs these before deployment. The Worker build verifies the assets it actually bundles and writes `menu-v2/games/manifest.json`. The manifest identifies the version and contains SHA-256 checksums. `node tools/check-game-health.mjs <url> ...` validates the inventory and asset responses after deployment. `node tests/game-hosted-smoke.mjs <menu-url> ...` starts both games on the hosted target.

Custom deployments with independent renderers use `node tools/sync-standalone-games.mjs <current-assets> <new-assets> <entry.html> [other-entry.html ...]`. The tool copies existing files into a separate candidate directory, updates the shared launcher interface and packages the game assets. Use the existing Worker configuration against that candidate directory with the same Worker name and route. Verify that each candidate still matches the active menu's data, branding and custom navigation. Use a staging Worker or version preview for browser smoke tests. Record the previous deployed version before promoting each Worker and verify each live hostname independently.

If a live smoke check fails, use the same Worker’s previous version ID with Wrangler rollback, and rerun the live checks. For Pages, revert the release commit and run the Pages workflow. Rollback operates on the deployment version and requires no database changes.

## Coverage

The browser suite uses the site’s edge headers and a Chef Buddy frame served with a same-origin-only script policy. Use a physical iPhone and a Samsung or other Android device for Safari and Samsung Internet behavior. Check Firefox and Edge before claiming desktop-browser coverage.
