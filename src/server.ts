// Must stay first: see the file.
import "#/server/zod-openapi";
import handler from "@tanstack/react-start/server-entry";
import { paraglideMiddleware } from "#/paraglide/server.js";
import { withRequestDb } from "#/server/db/client";
import {
	errorName,
	logEvent,
	logRequest,
	routePattern,
	setErrorReporter,
} from "#/server/observability";
import {
	reportToSentry,
	sentryOptions,
	tagRequest,
	withSentry,
} from "#/server/observability/sentry";

type SentryEnv = Parameters<typeof sentryOptions>[0];

/** Security headers on every response (tighten the CSP as the app grows). */
function withSecurityHeaders(response: Response): Response {
	if (response.status === 101) return response;
	const out = new Response(response.body, response);
	out.headers.set("X-Content-Type-Options", "nosniff");
	out.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
	out.headers.set("X-Frame-Options", "DENY");
	out.headers.set(
		"Strict-Transport-Security",
		"max-age=31536000; includeSubDomains",
	);
	return out;
}

export default withSentry(
	(env: Env) => sentryOptions(env as SentryEnv) ?? { dsn: undefined },
	{
		async fetch(request, env, ctx) {
			const startedAt = Date.now();
			const url = new URL(request.url);
			if ((env as SentryEnv).SENTRY_DSN) {
				setErrorReporter(reportToSentry);
				tagRequest(request, url);
			}
			let response: Response;
			try {
				response = await withRequestDb(
					() =>
						paraglideMiddleware(request, ({ request }) =>
							handler.fetch(request),
						),
					(p) => ctx.waitUntil(p),
				);
			} catch (err) {
				// Error class only: messages can carry SQL parameters or content.
				logEvent(
					"http.unhandled",
					{ route: routePattern(url.pathname), error: errorName(err) },
					"error",
					err,
				);
				const { apiErrorBody } = await import("#/server/api/errors");
				response = Response.json(apiErrorBody("internal"), { status: 500 });
			}
			logRequest(request, response.status, startedAt);
			return withSecurityHeaders(response);
		},
	} satisfies ExportedHandler<Env>,
);
