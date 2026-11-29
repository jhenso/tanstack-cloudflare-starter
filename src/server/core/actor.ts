import { auth } from "#/lib/auth";
import type { Db } from "#/server/db/client";
import { orgIdsFor } from "./orgs";

/** Who is calling, from the session cookie. Org ids come from the database. */
export type Actor = { userId: string; orgIds: string[] };

/** No session: the API answers 401 (src/server/api/errors.ts). */
export class UnauthorizedError extends Error {
	constructor() {
		super("Not signed in");
		this.name = "UnauthorizedError";
	}
}

export async function getActor(db: Db, headers: Headers): Promise<Actor> {
	const session = await auth.api.getSession({ headers });
	if (!session) throw new UnauthorizedError();
	const orgIds = await orgIdsFor(db, session.user.id);
	return { userId: session.user.id, orgIds };
}
