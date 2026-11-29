# Operations

- CI (`.github/workflows/ci.yml`): one job runs Biome, typecheck and knip (all three, so one run shows every error), then build, bundle budget, unit tests and the Postgres tests against a service container. Storybook accessibility runs as a second job only when components, styles or messages change.
- Deploys (`.github/workflows/deploy.yml`): staging after CI passes on main, once the `DEPLOY_STAGING` repository variable is `true`; production by hand from the Actions tab. Each deploy checks the Hyperdrive id and that its caching is off, migrates as the owner, checks the app role, builds, uploads source maps to Sentry when set up, and deploys.
- Logs: Workers Logs, one JSON line per request and per event (`logEvent`), ids and counts only.
- Errors: Sentry, scrubbed (D-20261129-scrubbed-sentry).
- Dependencies: Dependabot weekly, grouped by package family (`.github/dependabot.yml`).
