# Local setup

You need Node 26 (22.12 or newer works), pnpm (`corepack enable`), and Postgres 16.

1. `pnpm install`
2. Create the database: `createdb myapp` (or `psql -c "create database myapp"`).
3. `cp .env.example .env.local` and set `BETTER_AUTH_SECRET` (`openssl rand -base64 32`). Point `DATABASE_OWNER_URL` at a superuser or the database owner, and leave `DATABASE_URL` on the app role.
4. `pnpm demo:setup`: migrates, creates the app role, seeds the demo account and checks the role.
5. `pnpm dev`, open http://localhost:3000 and sign in as `demo@example.com` / `demo-password`.

## Database roles

Two connection strings, on purpose (D-20261129-org-scoped-rls):

- `DATABASE_OWNER_URL`: the owner. Only migrations, `db:seed` and `db:app-role` use it.
- `DATABASE_URL`: `myapp_app`, a role with no superuser, no BYPASSRLS, that owns no table. Row-level security applies to it, so one organization never sees another's rows. `pnpm db:app-role` creates it from the name and password in this URL and grants it the tables, including ones later migrations add. The app refuses to query as any other kind of role.

In staging and production the app role's URL is what Hyperdrive connects with, and the owner URL is the `DATABASE_OWNER_URL` secret the deploy migrates with.

## Env vars

| Variable | Where | What |
| --- | --- | --- |
| `DATABASE_URL` | `.env.local` | App role, local Postgres |
| `DATABASE_OWNER_URL` | `.env.local`, deploy secret | Owner, for migrations and seeds |
| `TEST_DATABASE_URL`, `TEST_APP_DATABASE_URL` | shell, CI | Owner and app role for `pnpm test:db` (default to the two above) |
| `BETTER_AUTH_SECRET` | `.env.local`, Worker secret | Signs sessions and `signToken` tokens |
| `BETTER_AUTH_URL` | `.env.local`, Worker var | The site's own address |
| `ANTHROPIC_API_KEY` | `.env.local`, Worker secret | AI calls; empty turns AI routes into a 503 |
| `AI_GATEWAY_URL`, `AI_GATEWAY_TOKEN` | Worker var and secret | Optional Cloudflare AI Gateway |
| `AI_ROUTES` | Worker var | Optional per-task model overrides (JSON) |
| `SENTRY_DSN` | Worker secret | Error reports; off when empty |
| `SENTRY_ENVIRONMENT` | `wrangler.jsonc` vars | `staging` or `production` |
| `CHROMIUM_PATH` | shell | A preinstalled Chromium for `pnpm screens` and `pnpm storybook:a11y`; otherwise `pnpm exec playwright install chromium` |

The dev server reads `.env.local` into the Worker's `process.env`.
