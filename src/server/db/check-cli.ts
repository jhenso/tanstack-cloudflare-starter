// `pnpm db:check`: is DATABASE_URL safe for the app? Point it at the app role
// (the same credentials as Hyperdrive). Fails when the role would skip
// row-level security, a tenant table has RLS off, or migrations are missing.
// Avoids client.ts (Workers-only imports).
import { readFileSync } from "node:fs";
import { config } from "dotenv";
import postgres from "postgres";
import { checkDb } from "./check";

config({ path: [".env.local", ".env"] });

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const sql = postgres(url, { max: 1, onnotice: () => {} });

try {
	const [role] = await sql<
		{ role: string; superuser: boolean; bypassRls: boolean }[]
	>`select current_user as role, rolsuper as superuser, rolbypassrls as "bypassRls"
		from pg_roles where rolname = current_user`;
	const tenantTables = await sql<
		{ name: string; rls: boolean; ownedByRole: boolean }[]
	>`select c.relname as name, c.relrowsecurity as rls,
			pg_get_userbyid(c.relowner) = current_user as "ownedByRole"
		from pg_class c join pg_namespace n on n.oid = c.relnamespace
		where n.nspname = 'public' and c.relkind = 'r'
			and exists (select 1 from information_schema.columns col
				where col.table_schema = 'public' and col.table_name = c.relname
					and col.column_name = 'org_id')
			and c.relname <> 'memberships'
		order by 1`;
	let appliedMigrations: number | null = null;
	try {
		const [row] = await sql<
			{ n: number }[]
		>`select count(*)::int as n from drizzle.__drizzle_migrations`;
		appliedMigrations = row.n;
	} catch {
		appliedMigrations = null;
	}
	const journal = JSON.parse(
		readFileSync("drizzle/meta/_journal.json", "utf8"),
	) as { entries: unknown[] };
	const facts = {
		...role,
		tenantTables,
		appliedMigrations,
		expectedMigrations: journal.entries.length,
	};
	const findings = checkDb(facts);
	console.log(
		`Role ${facts.role}: ${tenantTables.length} tenant tables, migrations ${appliedMigrations ?? "?"}/${facts.expectedMigrations}`,
	);
	for (const f of findings)
		console.log(`${f.level.toUpperCase()}: ${f.message}`);
	if (findings.some((f) => f.level === "error")) process.exitCode = 1;
	else console.log("OK: safe for the app to use.");
} finally {
	await sql.end();
}
