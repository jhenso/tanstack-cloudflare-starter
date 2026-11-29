import { desc } from "drizzle-orm";
import { z } from "zod";
import { AppError } from "#/lib/app-error";
import { m } from "#/paraglide/messages.js";
import { type Db, withOrgs } from "#/server/db/client";
import { notes } from "#/server/db/schema";
import type { Actor } from "./actor";

// The example domain module: the API and server functions both call these.
// Every query runs inside withOrgs with the session's org ids, so row-level
// security applies even if a where clause is forgotten.

export const createNoteInput = z.object({
	body: z.string().trim().min(1).max(2000),
});

export type Note = { id: string; body: string; createdAt: Date };

export function listNotes(db: Db, actor: Actor): Promise<Note[]> {
	return withOrgs(db, actor.orgIds, (tx) =>
		tx
			.select({ id: notes.id, body: notes.body, createdAt: notes.createdAt })
			.from(notes)
			.orderBy(desc(notes.createdAt))
			.limit(100),
	);
}

export async function createNote(
	db: Db,
	actor: Actor,
	input: z.infer<typeof createNoteInput>,
): Promise<Note> {
	const orgId = actor.orgIds[0];
	if (!orgId) throw new AppError(m.notes_error_no_org(), 403);
	return withOrgs(db, actor.orgIds, async (tx) => {
		const [row] = await tx
			.insert(notes)
			.values({ orgId, authorId: actor.userId, body: input.body })
			.returning({
				id: notes.id,
				body: notes.body,
				createdAt: notes.createdAt,
			});
		return row;
	});
}
