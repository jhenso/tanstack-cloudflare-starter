# Architecture

## Decisions in force

- Stack: TanStack Start on Cloudflare Workers, Postgres on Neon through Hyperdrive, Drizzle, Better Auth (D-20261129-tanstack-start-on-workers). Hyperdrive query caching is off (D-20261129-hyperdrive-caching-off).
- Tenancy: every tenant table has `org_id` and row-level security; the app connects as a non-owner role (D-20261129-org-scoped-rls).
- API: versioned public API at `/api/v1` with OpenAPI (D-20261129-versioned-api).
- AI: a task-to-model routing table, optional AI Gateway, explicit effort (D-20261129-ai-routing-table, `ai-prompts.md`).
- Errors: scrubbed server-side reports to Sentry; logs carry ids and counts only (D-20261129-scrubbed-sentry).
- Addresses: workers.dev behind Access until there is a domain (D-20261129-workers-dev-until-a-domain).
- Quality gates: Biome, typecheck, knip, tests, build, bundle budget (D-20261129-bundle-budget) and Storybook accessibility (D-20261129-storybook-a11y-fails) in CI.
- Process: one file per decision, rules in AGENTS.md (D-20261129-one-file-per-decision); interface text in messages with Spanish drafts (D-20261129-spanish-with-every-message).

## Layout

See "Where things live" in `AGENTS.md`.

## Areas

One file per area, so parallel PRs rarely touch the same file. Add a row when a new area appears.

| Area | File | Covers |
| --- | --- | --- |
| App structure | `architecture/app-structure.md` | Worker entry, routes, API, errors, i18n |
| Data and tenancy | `architecture/data-and-tenancy.md` | Schema, roles, row-level security, sign-in |
| AI | `architecture/ai.md` | Routing table, tasks, gateway |
| Operations | `architecture/operations.md` | CI, deploys, logs, Sentry, budgets |
