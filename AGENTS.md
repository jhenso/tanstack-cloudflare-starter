# Agent notes

These rules apply to every coding agent (Codex reads this file; Claude Code reads it through `CLAUDE.md`). Edit rules here, not in `CLAUDE.md`.

<!-- Replace this paragraph with one or two sentences on what the product is and who uses it. -->
myapp is a web app on TanStack Start and Cloudflare Workers with Postgres. Read `docs/architecture.md` before making structural changes; it holds the decisions in force and links one file per area in `docs/architecture/`. `docs/README.md` maps the other internal docs.

## Commands

- `pnpm dev`: dev server on port 3000
- `pnpm typecheck`: `tsc --noEmit` (compiles the messages first)
- `pnpm exec biome check .`: lint and format (`--write` to fix); CI uses `biome ci . --error-on-warnings`, so a warning fails it too
- `pnpm test`: Vitest once; single file: `pnpm exec vitest run <path>`. Without a test database it leaves out the Postgres tests and says so at the end
- `pnpm test:db [vitest args]`: the Postgres tests (`*.integration.test.ts`, `*.rls.test.ts`) against your local database; run it when changing queries, row-level security or migrations
- `pnpm knip`: unused files, dependencies and exports (config in `knip.jsonc`). Delete what it finds rather than ignoring it; a file used without an import goes in `knip.jsonc` with a comment saying why
- `pnpm build`: production build; `pnpm bundle:budget` after it checks the browser bundle sizes (D-20261129-bundle-budget)
- `pnpm storybook` / `pnpm storybook:build`: the design system (port 6006); `pnpm storybook:a11y` checks every story with axe, light and dark, after `storybook:build` (D-20261129-storybook-a11y-fails)
- `pnpm deploy:staging` / `pnpm deploy:prod`: build and deploy by hand; CI deploys staging on every merge to main (`docs/go-live.md`)
- `pnpm cf-typegen`: regenerate `worker-configuration.d.ts` after editing `wrangler.jsonc`
- `pnpm i18n:compile`: regenerate `src/paraglide` from `messages/*.json` (dev, build, typecheck and tests do it themselves)
- `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:seed`: Drizzle migrations and seed data (`docs/migrations.md`)
- `pnpm db:app-role`: create or update the non-owner role the app connects as; `pnpm db:check`: check that `DATABASE_URL` is a role row-level security applies to, with all migrations applied
- `pnpm demo:setup`: migrate, create the app role and seed the demo account (`demo@example.com` / `demo-password`). Use it for any local app run
- `pnpm screens --label before|after`: screenshots of the pages in `src/tools/screens/run.ts`, signed in as the demo account, into `.cache/screens/<label>/` (`docs/screenshots.md`)
- `pnpm starter:drift`: what changed upstream since this repo last synced its conventions (`docs/staying-current.md`)

Before pushing, run `pnpm typecheck`, `pnpm exec biome check . --error-on-warnings`, `pnpm knip`, `pnpm test` and `pnpm build`. Do not push with any of them failing.

## Conventions

- Biome: tabs for indentation, double quotes. Do not hand-format against Biome.
- Import with the `#/` alias (`#/server/core/...`), not relative paths that climb out of a folder.
- A new or changed UI component in `src/components/` ships with its `*.stories.tsx` beside it, covering its variants and states; the first line links its design system page (`docs/design-system.md`).
- Tests live next to the code as `*.test.ts` / `*.test.tsx`.
- Bindings: `import { env } from "cloudflare:workers"`. Types come from `worker-configuration.d.ts`; do not edit generated files (`worker-configuration.d.ts`, `src/routeTree.gen.ts`, `src/paraglide`).
- Every tenant table has `org_id` and a row-level security policy. Every query runs in `withOrgs()` with the authenticated session's orgs, never a model- or client-supplied ID (D-20261129-org-scoped-rls).
- A new error written for people extends `AppError` (`src/lib/app-error.ts`), and API routes use `onError(apiErrorHandler())`; do not add `instanceof` status mapping. A new signed token uses `signToken`/`verifyToken` in `src/server/core/signed-token.ts` with its own domain.
- AI calls go through the task-to-model routing table (`src/server/ai/tasks.ts`, D-20261129-ai-routing-table). Do not import a provider SDK directly in feature code.
- A new or changed AI prompt or route follows `docs/ai-prompts.md`: role and reason first, plain wording (no new CAPITALS or MUST), untrusted text fenced in a named tag, no `temperature` on Claude routes (set `effort` instead), and output caps with room for thinking.
- Log through `logEvent` with ids and counts only. Never log user content: names, emails, text people wrote, prompts or model output.
- Every change updates the docs in the same PR; see "Docs with every change" below.
- Interface text goes in `messages/en-US.json` and is shown with `m.key()` from `#/paraglide/messages.js` (`docs/i18n.md`). Write US English. Every new or changed English message needs its Spanish draft in `messages/es-419.json` in the same PR, or `pnpm test` fails.
- A PR that changes what a page looks like has before and after screenshots (`docs/screenshots.md`).
- Keep modules small and explicit; leave a `TODO` comment for planned work rather than stubbing it out silently.

## Docs with every change

- A product or architecture decision: add a new file `docs/decisions/D-YYYYMMDD-short-slug.md` (format in `docs/decisions/README.md`). Cite it by that ID. Never number decisions and never append to another entry's file.
- A new feature, table, AI task, route or binding: update its section in the matching area file in `docs/architecture/` (the table in `docs/architecture.md` says which).
- A new or changed env var: `docs/local-setup.md` and `.env.example`.
- A new kind of personal data stored or sent anywhere: a row in `docs/privacy-and-data.md`.
- A schema change: follow `docs/migrations.md`.
- Internal-only changes (refactors, tests, CI, dependency bumps) need no user-facing doc change; say so in the PR description.

## Privacy rules

- Never send names, emails or other personal details to a model unless the feature needs them and `docs/privacy-and-data.md` lists it.
- Never log personal data, and never put it in error messages: log IDs and counts instead.
- Do not add third-party analytics, ad or tracking scripts without a decision file.

## Where things live

- `src/routes/`: TanStack file routes; `src/routes/api/v1/$.ts` mounts the public API, `src/routes/api/auth/$.ts` mounts Better Auth
- `src/server.ts`: Worker entry (Sentry, language, one database client per request, security headers)
- `src/server/api/`: Hono public API (`/api/v1`, OpenAPI at `/api/v1/openapi.json`)
- `src/server/core/`: domain logic shared by the API and server functions; `src/server/db/`: Drizzle schema, client, roles, seed (`drizzle/` holds migrations); `src/server/ai/`: AI routing and calls; `src/server/observability/`: logs and Sentry
- `src/lib/`: auth, errors and utilities; `src/components/ui/`: UI primitives with their stories
- `wrangler.jsonc`: Worker config and bindings; the `staging` and `production` environments hold their names and Hyperdrive
- `docs/architecture.md`: decisions in force and the index of `docs/architecture/`; `docs/decisions/`: decision log, one file per decision
- `.github/workflows/ci.yml`: CI (Biome, typecheck, knip, build, bundle budget, tests, Postgres tests in one job; Storybook accessibility as its own job); `deploy.yml`: staging on every merge to main once CI passes, production by hand

## Do not

- Commit `.env*` files or secrets.
- Edit generated files by hand.
- Change the stack or hosting (Cloudflare Workers) without updating `docs/architecture.md` (Decisions in force).
