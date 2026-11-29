import { sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { connect, withOrgs } from "#/server/db/client";
import { notes } from "#/server/db/schema";
import { listNotes } from "./notes";

// The pattern for every tenant table: rows written as the owner for two orgs,
// read back as the app role, which must see only the orgs it is scoped to.
const owner = connect(process.env.TEST_DATABASE_URL ?? "");
const app = connect(process.env.TEST_APP_DATABASE_URL ?? "");

async function seedOrg(name: string) {
	const id = crypto.randomUUID();
	const userId = `rls-${id}`;
	await owner.execute(sql`insert into orgs (id, name) values (${id}, ${name})`);
	await owner.execute(
		sql`insert into "user" (id, name, email) values (${userId}, ${name}, ${`${userId}@example.test`})`,
	);
	await owner.insert(notes).values({ orgId: id, authorId: userId, body: name });
	return { id, userId };
}

afterAll(async () => {
	await owner.execute(sql`delete from orgs where name like 'rls-test-%'`);
	await owner.execute(sql`delete from "user" where id like 'rls-%'`);
	await Promise.all([owner.close(), app.close()]);
});

describe("notes row-level security", () => {
	it("shows the app role only the orgs in scope", async () => {
		const a = await seedOrg("rls-test-a");
		const b = await seedOrg("rls-test-b");
		const seen = await listNotes(app, { userId: a.userId, orgIds: [a.id] });
		expect(seen.map((n) => n.body)).toEqual(["rls-test-a"]);
		const both = await withOrgs(app, [a.id, b.id], (tx) =>
			tx.select().from(notes),
		);
		expect(both.length).toBeGreaterThanOrEqual(2);
	});

	it("shows nothing when no org is in scope", async () => {
		const rows = await withOrgs(app, [], (tx) => tx.select().from(notes));
		expect(rows).toEqual([]);
	});

	it("refuses a write into another org", async () => {
		const a = await seedOrg("rls-test-c");
		const b = await seedOrg("rls-test-d");
		await expect(
			withOrgs(app, [a.id], (tx) =>
				tx.insert(notes).values({ orgId: b.id, authorId: a.userId, body: "x" }),
			),
		).rejects.toThrow();
	});
});
