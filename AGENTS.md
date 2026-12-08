# AuraMenu engineering rules

Any modification to menu designs, navigation, game assets or deployment infrastructure must preserve the shared game system and pass mandatory game regression tests before production deployment.

Use the shared registry and launcher for guest menus. Validate the packaged assets and both games on staging before promoting a Worker. See [AuraMenu games](docs/GAMES.md) for testing and rollback.
