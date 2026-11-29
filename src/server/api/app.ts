import { createRoute, OpenAPIHono, z } from "@hono/zod-openapi";
import { BUILD_ID } from "#/lib/app-version";
import { type Actor, getActor } from "#/server/core/actor";
import { createNote, createNoteInput, listNotes } from "#/server/core/notes";
import { summarize, summarizeInput } from "#/server/core/summarize";
import { type Db, getDb } from "#/server/db/client";
import {
	apiErrorBody,
	apiErrorHandler,
	apiErrorSchema,
	invalidInputHook,
} from "./errors";

/**
 * Public, versioned API for mobile clients, webhooks and partner
 * integrations, documented at /api/v1/openapi.json. Pages can use it or
 * TanStack server functions; both call the same domain logic in
 * src/server/core (D-20261129-versioned-api).
 */
type Vars = { db: Db; actor: Actor };
export const api = new OpenAPIHono<{ Variables: Vars }>({
	defaultHook: invalidInputHook,
}).basePath("/api/v1");

api.onError(apiErrorHandler({ zodIssues: true }));

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * A browser write must come from the app's own pages. A call with no Origin
 * is not a browser page, so it carries no session the caller does not
 * already hold.
 */
api.use("*", async (c, next) => {
	const origin = c.req.header("origin");
	if (
		!SAFE_METHODS.has(c.req.method) &&
		origin &&
		origin !== new URL(c.req.url).origin
	)
		return c.json(apiErrorBody("forbidden"), 403);
	await next();
});

api.openapi(
	createRoute({
		method: "get",
		path: "/health",
		responses: {
			200: {
				description: "The Worker is up",
				content: {
					"application/json": {
						schema: z.object({ ok: z.literal(true), build: z.string() }),
					},
				},
			},
		},
	}),
	(c) => c.json({ ok: true as const, build: BUILD_ID }, 200),
);

// Everything below needs a session; the org ids come from the database.
const signedIn = new OpenAPIHono<{ Variables: Vars }>({
	defaultHook: invalidInputHook,
});
signedIn.onError(apiErrorHandler({ zodIssues: true }));
signedIn.use("*", async (c, next) => {
	const db = getDb();
	c.set("db", db);
	c.set("actor", await getActor(db, c.req.raw.headers));
	await next();
});

const noteSchema = z
	.object({ id: z.string().uuid(), body: z.string(), createdAt: z.string() })
	.openapi("Note");
const errorResponse = (description: string) => ({
	description,
	content: { "application/json": { schema: apiErrorSchema } },
});

signedIn.openapi(
	createRoute({
		method: "get",
		path: "/notes",
		responses: {
			200: {
				description: "The org's notes, newest first",
				content: {
					"application/json": {
						schema: z.object({ notes: z.array(noteSchema) }),
					},
				},
			},
			401: errorResponse("Not signed in"),
		},
	}),
	async (c) => {
		const notes = await listNotes(c.get("db"), c.get("actor"));
		return c.json(
			{
				notes: notes.map((n) => ({
					...n,
					createdAt: n.createdAt.toISOString(),
				})),
			},
			200,
		);
	},
);

signedIn.openapi(
	createRoute({
		method: "post",
		path: "/notes",
		request: {
			body: { content: { "application/json": { schema: createNoteInput } } },
		},
		responses: {
			201: {
				description: "The new note",
				content: { "application/json": { schema: noteSchema } },
			},
			400: errorResponse("Invalid input"),
			401: errorResponse("Not signed in"),
		},
	}),
	async (c) => {
		const note = await createNote(
			c.get("db"),
			c.get("actor"),
			c.req.valid("json"),
		);
		return c.json({ ...note, createdAt: note.createdAt.toISOString() }, 201);
	},
);

signedIn.openapi(
	createRoute({
		method: "post",
		path: "/summaries",
		request: {
			body: { content: { "application/json": { schema: summarizeInput } } },
		},
		responses: {
			200: {
				description: "A short summary of the text",
				content: {
					"application/json": { schema: z.object({ summary: z.string() }) },
				},
			},
			401: errorResponse("Not signed in"),
			503: errorResponse("AI is not set up or failed"),
		},
	}),
	async (c) => c.json({ summary: await summarize(c.req.valid("json")) }, 200),
);

// Before the signed-in routes, whose middleware would answer it with 401.
// Hono builds the document when it is asked for, so it lists them too.
api.doc("/openapi.json", {
	openapi: "3.1.0",
	info: { title: "myapp API", version: "1" },
});

api.route("/", signedIn);
