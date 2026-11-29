// Organizations and who belongs to them. Every tenant table has `org_id`, and
// row-level security keeps each org's rows apart (drizzle/0001_rls.sql,
// D-20261129-org-scoped-rls). Memberships are looked up by the session's user
// id before any org is in scope, so they are not row-level secured.
import {
	pgTable,
	primaryKey,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const orgs = pgTable("orgs", {
	id: uuid("id").primaryKey().defaultRandom(),
	name: text("name").notNull(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const memberships = pgTable(
	"memberships",
	{
		orgId: uuid("org_id")
			.notNull()
			.references(() => orgs.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		role: text("role", { enum: ["owner", "member"] })
			.notNull()
			.default("member"),
		createdAt: timestamp("created_at").notNull().defaultNow(),
	},
	(t) => [primaryKey({ columns: [t.orgId, t.userId] })],
);

/** The example tenant table. Copy its shape (and its RLS policy) for new ones. */
export const notes = pgTable("notes", {
	id: uuid("id").primaryKey().defaultRandom(),
	orgId: uuid("org_id")
		.notNull()
		.references(() => orgs.id, { onDelete: "cascade" }),
	authorId: text("author_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	body: text("body").notNull(),
	createdAt: timestamp("created_at").notNull().defaultNow(),
});
