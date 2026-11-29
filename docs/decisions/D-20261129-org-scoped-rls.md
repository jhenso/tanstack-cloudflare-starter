# D-20261129-org-scoped-rls Every tenant table has org_id and row-level security; the app connects as a non-owner role (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: One forgotten where clause would show one organization's rows to another.
Decision: Every tenant table has `org_id` and a row-level security policy that reads `app.current_org_ids`, which `withOrgs()` sets per transaction from the session's memberships, never from a client- or model-supplied id. Migrations run as the owner (DATABASE_OWNER_URL); the app connects as a separate role with no BYPASSRLS that owns nothing (`pnpm db:app-role`). The app checks its role once per isolate and refuses one RLS would not apply to; `pnpm db:check` fails the deploy on the same.
Consequences: A new tenant table needs its policy in a migration and an `*.rls.test.ts` like src/server/core/notes.rls.test.ts.
