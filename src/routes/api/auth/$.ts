import { createFileRoute } from "@tanstack/react-router";

// Better Auth loads on the first sign-in call, not with the route tree.
const handle = async ({ request }: { request: Request }) =>
	(await import("#/lib/auth")).auth.handler(request);

export const Route = createFileRoute("/api/auth/$")({
	server: {
		handlers: {
			GET: handle,
			POST: handle,
		},
	},
});
