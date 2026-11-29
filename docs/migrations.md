# Migrations

1. Change the schema in `src/server/db/schema/`.
2. `pnpm db:generate` writes `drizzle/NNNN_name.sql`. Rename it to a readable name and update its tag in `drizzle/meta/_journal.json` (as `0000_init` and `0001_rls` show).
3. A new tenant table: add a custom migration (`pnpm exec drizzle-kit generate --custom --name <table>_rls`) with `alter table … enable row level security` and its `<table>_tenant_isolation` policy, copied from `drizzle/0001_rls.sql`, and an `*.rls.test.ts` like `src/server/core/notes.rls.test.ts`.
4. `pnpm db:migrate`, `pnpm db:app-role` (grants new tables), `pnpm test:db`.

Migrations run as the owner, before the new code deploys, so each must work with the code already live: add a column as nullable or with a default, deploy, backfill, then tighten in a later PR. Renames and drops take two PRs.

## Parallel PRs

Two branches that each generate a migration get the same number. Merge main first, then regenerate yours on top (delete your SQL file and its journal entry, `pnpm db:generate` again), so its journal `when` is newer than main's: Drizzle skips a migration dated before the newest applied one.

Decisions are one file each and message keys are sorted for the same reason: parallel PRs should not conflict in shared files.
