// `pnpm db:seed`: the demo account and a few notes, as the owner role.
// Idempotent: running it again leaves one demo account. Made-up data only,
// never real people. Avoids client.ts (Workers-only imports).
import { hashPassword } from "better-auth/crypto";
import { config } from "dotenv";
import postgres from "postgres";

config({ path: [".env.local", ".env"] });

const DEMO = {
	email: "demo@example.com",
	password: "demo-password",
	name: "Demo User",
};

const url = process.env.DATABASE_OWNER_URL;
if (!url) throw new Error("Set DATABASE_OWNER_URL (see .env.example)");
const sql = postgres(url, { max: 1, onnotice: () => {} });

try {
	await sql.begin(async (tx) => {
		const [existing] =
			await tx`select id from "user" where email = ${DEMO.email}`;
		if (existing) {
			console.log(`Demo account already there: ${DEMO.email}`);
			return;
		}
		const userId = crypto.randomUUID();
		await tx`insert into "user" (id, name, email, email_verified)
			values (${userId}, ${DEMO.name}, ${DEMO.email}, true)`;
		await tx`insert into account (id, account_id, provider_id, user_id, password)
			values (${crypto.randomUUID()}, ${userId}, 'credential', ${userId}, ${await hashPassword(DEMO.password)})`;
		const [org] =
			await tx`insert into orgs (name) values ('Demo organization') returning id`;
		await tx`insert into memberships (org_id, user_id, role) values (${org.id}, ${userId}, 'owner')`;
		for (const body of [
			"Welcome to the demo. Notes belong to your organization.",
			"Row-level security keeps each organization's notes apart.",
		])
			await tx`insert into notes (org_id, author_id, body) values (${org.id}, ${userId}, ${body})`;
		console.log(`Demo account: ${DEMO.email} / ${DEMO.password}`);
	});
} finally {
	await sql.end();
}
