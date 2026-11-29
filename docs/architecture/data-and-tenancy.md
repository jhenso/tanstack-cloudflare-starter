# Data and tenancy

## Tables

- Better Auth: `user`, `session`, `account`, `verification` (`src/server/db/schema/auth.ts`).
- `orgs` and `memberships`: every account gets its own org at sign-up (`createPersonalOrg`).
- `notes`: the example tenant table. Copy its shape for new ones.

## Row-level security

`drizzle/0001_rls.sql` defines `app_org_ids()` and the `notes` policy. `withOrgs(db, actor.orgIds, fn)` sets `app.current_org_ids` for one transaction; the actor's org ids come from `memberships` for the session's user, never from the request body or a model. The app role (`pnpm db:app-role`) has no BYPASSRLS and owns nothing; the app checks this once per isolate, and `pnpm db:check` checks it before every deploy. `src/server/core/notes.rls.test.ts` is the test pattern for a new tenant table.

## Sign-in

Better Auth with email and password (`src/lib/auth.ts`). Add providers there and their env vars to `docs/local-setup.md`.
