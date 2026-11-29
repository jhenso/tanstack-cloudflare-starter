/** What `pnpm db:check` reads from the database. */
export type DbFacts = {
	role: string;
	superuser: boolean;
	bypassRls: boolean;
	tenantTables: { name: string; rls: boolean; ownedByRole: boolean }[];
	appliedMigrations: number | null;
	expectedMigrations: number;
};

export type Finding = { level: "error" | "warn"; message: string };

/** Pure, for tests: what is wrong with this role and database. */
export function checkDb(f: DbFacts): Finding[] {
	const out: Finding[] = [];
	if (f.superuser)
		out.push({ level: "error", message: `${f.role} is a superuser` });
	if (f.bypassRls)
		out.push({ level: "error", message: `${f.role} has BYPASSRLS` });
	for (const t of f.tenantTables) {
		if (!t.rls)
			out.push({
				level: "error",
				message: `${t.name} has org_id but row-level security is off`,
			});
		if (t.ownedByRole)
			out.push({ level: "error", message: `${f.role} owns ${t.name}` });
	}
	if (f.appliedMigrations === null)
		out.push({
			level: "error",
			message:
				"No migrations table: run `pnpm db:migrate`, then `pnpm db:app-role`",
		});
	else if (f.appliedMigrations < f.expectedMigrations)
		out.push({
			level: "error",
			message: `${f.expectedMigrations - f.appliedMigrations} migration(s) not applied`,
		});
	return out;
}
