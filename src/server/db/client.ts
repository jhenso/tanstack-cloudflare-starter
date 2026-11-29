import { env } from "cloudflare:workers";
import { AsyncLocalStorage } from "node:async_hooks";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = ReturnType<typeof createDb>;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

function connectionString(): { url: string; hyperdrive: boolean } {
	const hd = (env as { HYPERDRIVE?: { connectionString: string } }).HYPERDRIVE;
	if (hd?.connectionString)
		return { url: hd.connectionString, hyperdrive: true };
	const url = process.env.DATABASE_URL;
	if (!url)
		throw new Error("DATABASE_URL is not set and no HYPERDRIVE binding");
	// The local Workers runtime can resolve "localhost" to IPv6 while Postgres
	// listens on IPv4, so pin IPv4.
	return { url: url.replace("@localhost:", "@127.0.0.1:"), hyperdrive: false };
}

/** Clients made here: the app's own connections, which must obey RLS. */
const appClients = new WeakSet<object>();

function createDb(url = connectionString()) {
	const client = postgres(url.url, {
		// A page's loaders run at once; Hyperdrive pools behind these, and five
		// is what Cloudflare suggests (a Worker may hold six connections).
		max: 5,
		// Hyperdrive (transaction pooling) does not support prepared statements.
		prepare: !url.hyperdrive,
		idle_timeout: 20,
		fetch_types: false,
	});
	const db = Object.assign(drizzle(client, { schema }), {
		close: () => client.end(),
	});
	appClients.add(db);
	return db;
}

/** A Worker may not share connections between requests: one client each. */
const requestDb = new AsyncLocalStorage<{ db?: Db }>();

/** Wraps one request (src/server.ts); closes its client afterwards. */
export async function withRequestDb<T>(
	run: () => Promise<T>,
	waitUntil: (p: Promise<unknown>) => void,
): Promise<T> {
	const scope: { db?: Db } = {};
	try {
		return await requestDb.run(scope, run);
	} finally {
		if (scope.db) waitUntil(scope.db.close());
	}
}

let scriptDb: Db | undefined;

export function getDb(): Db {
	const scope = requestDb.getStore();
	if (scope) {
		scope.db ??= createDb();
		return scope.db;
	}
	// Scripts and tests: one client for the process.
	scriptDb ??= createDb();
	return scriptDb;
}

export type RoleFlags = {
	rolsuper: boolean;
	rolbypassrls: boolean;
	owns_tenant_tables: boolean;
};

/**
 * Why row-level security would not apply to this role, or null when it does.
 * Superusers and BYPASSRLS roles skip every policy, and a table owner skips
 * them unless the table forces RLS, so any of these would show one org's
 * data to another. Pure, for tests.
 */
export function rlsBypassReason(flags: RoleFlags): string | null {
	if (flags.rolsuper) return "is a superuser";
	if (flags.rolbypassrls) return "has BYPASSRLS";
	if (flags.owns_tenant_tables) return "owns the tenant tables";
	return null;
}

/** The connected role would skip row-level security. */
class RlsRoleError extends Error {}

async function assertRlsApplies(db: Db): Promise<void> {
	const [flags] = await db.execute<RoleFlags>(sql`
		select r.rolsuper, r.rolbypassrls,
			exists (
				select 1 from pg_class c
				where c.relname = 'notes'
					and c.relnamespace = 'public'::regnamespace
					and pg_has_role(current_user, c.relowner, 'USAGE')
			) as owns_tenant_tables
		from pg_roles r where r.rolname = current_user`);
	const reason = flags ? rlsBypassReason(flags) : "was not found";
	if (reason)
		throw new RlsRoleError(
			`The database role in DATABASE_URL ${reason}, so row-level security would not isolate organizations. Connect as the non-owner app role (docs/local-setup.md, "Database roles").`,
		);
}

let roleCheck: Promise<void> | undefined;

/** Once per isolate; a failed check runs again on the next call. */
function checkRoleOnce(db: Db): Promise<void> {
	roleCheck ??= assertRlsApplies(db).catch((err) => {
		roleCheck = undefined;
		throw err;
	});
	return roleCheck;
}

/**
 * Run `fn` in a transaction with row-level security scoped to `orgIds`. The
 * policies read `app.current_org_ids` (comma-separated uuids); set_config(...,
 * true) keeps it local to this transaction, so pooled connections never leak
 * it. On the app's own clients it first checks the role is one RLS applies to.
 * Pass org ids from the session (src/server/core/actor.ts), never from the
 * client or a model.
 */
export async function withOrgs<T>(
	db: Db,
	orgIds: string[],
	fn: (tx: Tx) => Promise<T>,
): Promise<T> {
	if (appClients.has(db)) await checkRoleOnce(db);
	return db.transaction(async (tx) => {
		await tx.execute(
			sql`select set_config('app.current_org_ids', ${orgIds.join(",")}, true)`,
		);
		return fn(tx);
	});
}

/** For tests and scripts that bring their own connection string. */
export function connect(url: string): Db {
	return createDb({ url, hyperdrive: false });
}
