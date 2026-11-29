import { eq } from "drizzle-orm";
import type { Db } from "#/server/db/client";
import { memberships, orgs } from "#/server/db/schema";

/** A new account's own organization, with the account as its owner. */
export async function createPersonalOrg(
	db: Db,
	userId: string,
	name: string,
): Promise<string> {
	return db.transaction(async (tx) => {
		const [org] = await tx
			.insert(orgs)
			.values({ name: name || "My organization" })
			.returning({ id: orgs.id });
		await tx
			.insert(memberships)
			.values({ orgId: org.id, userId, role: "owner" });
		return org.id;
	});
}

/** The orgs a user belongs to: the only source of org ids for withOrgs. */
export async function orgIdsFor(db: Db, userId: string): Promise<string[]> {
	const rows = await db
		.select({ orgId: memberships.orgId })
		.from(memberships)
		.where(eq(memberships.userId, userId));
	return rows.map((r) => r.orgId);
}
