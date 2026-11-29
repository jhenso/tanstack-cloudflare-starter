-- Row-level security for tenant tables (D-20261129-org-scoped-rls).
--
-- Every tenant query runs inside a transaction that first does
--   select set_config('app.current_org_ids', '<uuid>,<uuid>', true);
-- (withOrgs() in src/server/db/client.ts). `true` keeps the setting local to
-- the transaction, so pooled connections (Hyperdrive) never leak it. With no
-- setting, app_org_ids() is empty and no tenant rows match.
--
-- RLS does not apply to the table owner or superusers. Migrations run as the
-- owner (DATABASE_OWNER_URL); the app connects as a separate non-owner role
-- (`pnpm db:app-role`), and `pnpm db:check` fails if it could bypass RLS.
-- A new tenant table gets the same two statements in its own migration.

create or replace function app_org_ids() returns uuid[]
language sql stable as $$
	select coalesce(
		string_to_array(nullif(current_setting('app.current_org_ids', true), ''), ',')::uuid[],
		'{}'::uuid[]
	)
$$;
--> statement-breakpoint
alter table "notes" enable row level security;
--> statement-breakpoint
create policy "notes_tenant_isolation" on "notes"
	using (org_id = any (app_org_ids()))
	with check (org_id = any (app_org_ids()));
