// Create or update the non-owner role the app connects as, so Postgres
// row-level security applies to every app query (superusers, BYPASSRLS roles
// and table owners skip it). Run with `pnpm db:app-role` after migrating.
// Connects with DATABASE_OWNER_URL and takes the role name and password from
// DATABASE_URL. Idempotent. Does not use client.ts (Workers-only imports).
import { config } from "dotenv";
import postgres from "postgres";

config({ path: [".env.local", ".env"] });

const ownerUrl = process.env.DATABASE_OWNER_URL;
const appUrl = process.env.DATABASE_URL;
if (!ownerUrl || !appUrl)
	throw new Error("Set DATABASE_OWNER_URL and DATABASE_URL (see .env.example)");

const app = new URL(appUrl);
const role = decodeURIComponent(app.username);
const password = decodeURIComponent(app.password);
if (!/^[a-z_][a-z0-9_]*$/.test(role))
	throw new Error("DATABASE_URL needs a lowercase role name, e.g. myapp_app");

const sql = postgres(ownerUrl, { max: 1, onnotice: () => {} });

try {
	const [{ owner, database }] = await sql<
		{ owner: string; database: string }[]
	>`select current_user as owner, current_database() as database`;
	if (owner === role)
		throw new Error(
			"DATABASE_URL must use a different role from DATABASE_OWNER_URL",
		);
	const [exists] = await sql`select 1 from pg_roles where rolname = ${role}`;
	// Utility statements take no bind parameters, so quote with format().
	const q = async (template: string, ...args: string[]) => {
		const rows = await sql.unsafe<{ stmt: string }[]>(
			`select format($1, ${args.map((_, i) => `$${i + 2}::text`).join(", ")}) as stmt`,
			[template, ...args],
		);
		await sql.unsafe(rows[0].stmt);
	};
	// Since Postgres 16 only a superuser may name SUPERUSER or NOSUPERUSER in
	// ALTER ROLE, and Neon's owner is not one, so re-running here would fail.
	// A non-superuser owner cannot make the role a superuser either, and
	// db:check refuses one.
	await q(
		exists
			? "alter role %I login nobypassrls nocreaterole nocreatedb password %L"
			: "create role %I login nosuperuser nobypassrls nocreaterole nocreatedb password %L",
		role,
		password,
	);
	await q("grant connect on database %I to %I", database, role);
	await q("grant usage on schema public to %I", role);
	await q(
		"grant select, insert, update, delete on all tables in schema public to %I",
		role,
	);
	await q("grant usage, select on all sequences in schema public to %I", role);
	// Tables later migrations create as the owner get the same grants.
	await q(
		"alter default privileges for role %I in schema public grant select, insert, update, delete on tables to %I",
		owner,
		role,
	);
	await q(
		"alter default privileges for role %I in schema public grant usage, select on sequences to %I",
		owner,
		role,
	);
	// `pnpm db:check` connects as the app role and counts applied migrations.
	const [migrations] =
		await sql`select 1 from pg_tables where schemaname = 'drizzle' and tablename = '__drizzle_migrations'`;
	if (migrations) {
		await q("grant usage on schema drizzle to %I", role);
		await q("grant select on drizzle.__drizzle_migrations to %I", role);
	} else {
		console.log("No migrations yet: run `pnpm db:migrate`, then this again.");
	}
	console.log(
		`Role ${role} is ready; the app connects as it via DATABASE_URL.`,
	);
} finally {
	await sql.end();
}
