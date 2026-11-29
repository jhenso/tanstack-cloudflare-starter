# TanStack Start + Cloudflare starter

A template for a new web app on **TanStack Start, Cloudflare Workers and Neon Postgres**, with the conventions of a production app already in place: row-level security per organization, a versioned OpenAPI API, an AI routing table, scrubbed error reports, translations, a design system with accessibility checks, and CI that runs every gate before anything reaches staging.

It is a working app, not a pile of config: sign up, sign in, keep notes that only your organization sees, and summarize text with Claude. Replace the notes with your product.

## Start a project

1. **Use this template** on GitHub (or `gh repo create my-project --template jhenso/tanstack-cloudflare-starter --private --clone`).
2. In the new repo: `pnpm install`, then `pnpm starter:init --name my-project --title "My Project"`. It renames the placeholders everywhere (package, Worker names, database and role, page title), points `pnpm starter:drift` at this template and removes the template's own sync workflow. Commit the result.
3. Run it locally: `docs/local-setup.md` (about five minutes with Postgres installed).
4. Put it online: `docs/go-live.md` (Cloudflare, Neon, Hyperdrive, Access, Sentry, GitHub environments). Staging answers on a free `workers.dev` address behind Cloudflare Access until you buy a domain.
5. Edit the first paragraph of `AGENTS.md` to say what the product is.

## What is in it

| Area | What you get | Where |
| --- | --- | --- |
| App | TanStack Start (React 19), Tailwind 4, React Query | `src/routes/`, `src/router.tsx` |
| Hosting | One Cloudflare Worker, staging and production environments, placement next to the database | `wrangler.jsonc`, `src/server.ts` |
| Database | Neon Postgres via Hyperdrive (caching off, enforced at deploy), Drizzle migrations | `src/server/db/`, `drizzle/` |
| Tenancy | `org_id` on every tenant table, row-level security, a non-owner app role the app checks before querying, `DATABASE_OWNER_URL` for migrations only | `drizzle/0001_rls.sql`, `src/server/db/client.ts`, `src/server/db/app-role.ts` |
| Sign-in | Better Auth, email and password, a personal organization per account | `src/lib/auth.ts` |
| API | Hono at `/api/v1` with OpenAPI, one error mapper, same-origin writes only | `src/server/api/` |
| AI | Task-to-model routing table with explicit effort, `AI_ROUTES` overrides, optional Cloudflare AI Gateway, exact `ai` pin, prompt guide | `src/server/ai/`, `docs/ai-prompts.md` |
| Errors and logs | Sentry for the Worker with an allow-listed, masked event; logs with ids and counts only | `src/server/observability/` |
| Text | Paraglide messages in English and Spanish; a test fails on a missing translation | `messages/`, `docs/i18n.md` |
| Design system | Tokens, components with stories, Storybook, axe on every story in light and dark | `src/components/`, `.storybook/` |
| CI | Biome (warnings fail), typecheck, knip, build, bundle budget against main, unit tests, Postgres and RLS tests; Storybook accessibility beside it | `.github/workflows/ci.yml` |
| Deploys | Staging after every green merge to main; production by hand; migrate, role check, Sentry source maps, health check | `.github/workflows/deploy.yml` |
| Agents | `AGENTS.md` (Codex) and `CLAUDE.md` pointing to it; decisions one file each; docs updated in every PR | `AGENTS.md`, `docs/decisions/` |
| Local loop | `pnpm demo:setup` (database, role, demo account), `pnpm screens` (before and after screenshots) | `src/tools/` |

## Staying current

The conventions here are kept in step with the production app they come from: a weekly workflow lists the upstream commits that touched the files carrying them and keeps one issue open with that checklist; each is ported in a reviewed PR. Projects made from the template follow the template the same way with `pnpm starter:drift`. See `docs/staying-current.md`.

## License

MIT
