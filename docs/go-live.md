# Going live: staging and production

Do these once per environment (`staging`, then `production`). Commands use `pnpm exec wrangler`.

## 1. Cloudflare account

Sign in with `pnpm exec wrangler login`. Make an API token with **Workers Scripts: Edit**, **Hyperdrive: Edit** and **Account Settings: Read**, and note the account id.

## 2. Neon

Create a project in the region `placement` names in `wrangler.jsonc` (default AWS us-east-1), with one database per environment (or one Neon project each). Note the owner connection string; that is `DATABASE_OWNER_URL`. Run, against it, `DATABASE_OWNER_URL=… DATABASE_URL=postgres://myapp_app:<new password>@<host>/<db> pnpm db:migrate && pnpm db:app-role`, then `pnpm db:check` with the app-role `DATABASE_URL`.

## 3. Hyperdrive, caching off

`pnpm exec wrangler hyperdrive create myapp-staging --connection-string "<app-role URL>" --caching-disabled true`

Put the id in `env.staging.hyperdrive[0].id` in `wrangler.jsonc` (production: `env.production`). Caching must stay off (D-20261129-hyperdrive-caching-off); the deploy refuses otherwise. To fix an existing one: `pnpm exec wrangler hyperdrive update <id> --caching-disabled true`.

## 4. Address and Cloudflare Access

Until you own a domain, staging is `myapp-staging.<account>.workers.dev` (D-20261129-workers-dev-until-a-domain). After the first deploy, in the Cloudflare dashboard open the Worker, **Settings → Domains & Routes**, and turn on **Cloudflare Access** for the workers.dev address; add a policy for the testers' emails (one-time PIN). For CI's smoke checks, add a service token with a **Service Auth** policy.

With a domain: add `"routes": [{ "pattern": "staging.example.com", "custom_domain": true }]` to the environment, set `workers_dev: false`, put an Access application on the hostname, and set `BETTER_AUTH_URL` to it.

## 5. Worker secrets

For each environment: `pnpm exec wrangler secret put BETTER_AUTH_SECRET --env staging`, then `BETTER_AUTH_URL` (as a var or secret), `ANTHROPIC_API_KEY`, and optionally `SENTRY_DSN`, `AI_GATEWAY_URL`, `AI_GATEWAY_TOKEN`.

## 6. GitHub

- Environments `staging` and `production` (Settings → Environments), each with secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DATABASE_OWNER_URL`, `DATABASE_APP_URL` (the app-role URL, for `db:check`). Add required reviewers on `production`.
- Optional Sentry source maps: secret `SENTRY_AUTH_TOKEN`, variables `SENTRY_ORG` and `SENTRY_PROJECT`.
- Repository variable `DEPLOY_STAGING=true` once staging works: from then on every merge to main deploys staging after CI passes.
- Branch protection on main: require the **Lint, typecheck, test, build** check.

## Sentry

Create a project (platform: Cloudflare Workers), copy its DSN into the `SENTRY_DSN` secret. Alert rules match on the event name, which is the message of every error `logEvent` sends (for example `api.error`, `http.unhandled`, `ai.failed`).
