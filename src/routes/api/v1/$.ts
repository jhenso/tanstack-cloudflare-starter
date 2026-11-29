import { createFileRoute } from "@tanstack/react-router";

// Loaded on the first API call, not with the route tree: server route
// handlers are not code split, so a static import would load Hono and the
// domain code on every page a fresh Worker renders.
const handle = async ({ request }: { request: Request }) =>
	(await import("#/server/api/app")).api.fetch(request);

export const Route = createFileRoute("/api/v1/$")({
	server: {
		handlers: {
			GET: handle,
			POST: handle,
			PUT: handle,
			PATCH: handle,
			DELETE: handle,
		},
	},
});
