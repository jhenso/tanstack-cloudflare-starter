import * as Sentry from "@sentry/cloudflare";
import { BUILD_ID } from "#/lib/app-version";
import { type LogFields, routePattern } from "#/server/observability";

// Error reports to Sentry, scrubbed (D-20261129-scrubbed-sentry).
// Off unless SENTRY_DSN is set. Sent: error-level logEvent calls (the event
// name and the fields logEvent already limits to ids, numbers and short
// codes, plus the error's stack when the caller passes it) and errors that
// escape the fetch handler. Each event carries the route pattern, method and
// cf-ray, stack frames (source-mapped in Sentry through debug ids uploaded at
// deploy) and a masked error message (safeErrorMessage). No request data,
// users, breadcrumbs, tracing or AI integrations, and no browser SDK, so
// pages load nothing from Sentry.

type SentryEnv = { SENTRY_DSN?: string; SENTRY_ENVIRONMENT?: string };

export function sentryOptions(
	env: SentryEnv,
): Sentry.CloudflareOptions | undefined {
	if (!env.SENTRY_DSN) return undefined;
	return {
		dsn: env.SENTRY_DSN,
		environment: env.SENTRY_ENVIRONMENT ?? "production",
		// The build id (src/lib/app-version.ts), so an issue says which deploy
		// it started in.
		release: BUILD_ID,
		defaultIntegrations: false,
		integrations: [],
		// Belt and braces: collect none of these even before beforeSend.
		dataCollection: {
			userInfo: false,
			cookies: false,
			httpHeaders: false,
			httpBodies: [],
			urlQueryParams: false,
			genAI: { inputs: false, outputs: false },
			databaseQueryData: false,
			stackFrameVariables: false,
			frameContextLines: 0,
		},
		maxBreadcrumbs: 0,
		beforeSend: scrubEvent,
	};
}

type Frame = NonNullable<
	NonNullable<Sentry.Exception["stacktrace"]>["frames"]
>[number];

/** Where the code is, never what it held (no vars or source lines). */
function scrubFrame(f: Frame): Frame {
	return {
		filename: f.filename,
		abs_path: f.abs_path,
		module: f.module,
		function: f.function,
		lineno: f.lineno,
		colno: f.colno,
		in_app: f.in_app,
	};
}

/**
 * Rebuild the event from an allow-list, so nothing the SDK or a library
 * attaches (request, user, contexts, extra, breadcrumbs) gets out. Exception
 * messages are masked by safeErrorMessage; stack frames keep only file,
 * function and position; debug_meta (debug ids) lets Sentry apply the
 * source maps uploaded at deploy.
 */
export function scrubEvent<E extends Sentry.Event>(event: E): E {
	return {
		event_id: event.event_id,
		timestamp: event.timestamp,
		level: event.level,
		platform: event.platform,
		environment: event.environment,
		release: event.release,
		sdk: event.sdk,
		type: event.type,
		message: event.message,
		fingerprint: event.fingerprint,
		tags: event.tags,
		debug_meta: event.debug_meta,
		exception: event.exception && {
			values: event.exception.values?.map((e) => ({
				type: e.type,
				value: safeErrorMessage(e.value),
				stacktrace: e.stacktrace && {
					frames: e.stacktrace.frames?.map(scrubFrame),
				},
				mechanism: e.mechanism,
			})),
		},
	} as E;
}

/**
 * Capitalized words kept in a masked message: error and platform words.
 * Any other capitalized word could be a name, so it is masked.
 */
const KEPT_WORDS = new Set(
	`AI API Body CPU Can Cannot Connection Could D1 Durable ECONNREFUSED
	ECONNRESET ETIMEDOUT Error Expected Failed HTTP HTTPS Hyperdrive Internal
	Invalid JSON KV Maximum Memory Missing Network No Not Object Objects
	Operation Postgres PostgreSQL Promise R2 Request Response SQL Subrequest
	Subrequests The This Timed Timeout Too TypeError Unable Unexpected Unknown
	URL Worker Workers`.split(/\s+/),
);

const MASK = "…";

/**
 * An exception message with anything that could be user data masked:
 * only its first line, cut at "params:" (Drizzle appends bound values
 * there), with quoted text, bracketed blocks, emails, links, ids, long
 * numbers and capitalized words outside KEPT_WORDS replaced by "…". SQL in
 * a Drizzle "Failed query" keeps its identifiers, since values travel as
 * bound parameters. What is left is the shape of the message, for example
 * "Network connection lost." or "Cannot read properties of undefined
 * (reading 'title')".
 */
export function safeErrorMessage(
	value: string | undefined,
): string | undefined {
	if (!value) return value;
	const head = value.split(/\nparams:|\sparams:\s/)[0];
	const query = /^Failed query: ([\s\S]*)$/.exec(head);
	if (query) {
		const sql = query[1]
			.replace(/\s+/g, " ")
			.replace(/'(?:[^']|'')*'/g, `'${MASK}'`)
			.replace(/"([^"]*)"/g, (q, id: string) =>
				/^[a-z_][a-z0-9_]{0,62}$/.test(id) ? q : `"${MASK}"`,
			)
			.replace(/\b\d{4,}\b/g, MASK);
		return `Failed query: ${sql}`.slice(0, 300);
	}
	const line = head.split("\n")[0].slice(0, 300);
	return line
		.replace(/\(reading '([A-Za-z_$][\w$]{0,40})'\)/g, "(reading <$1>)")
		.replace(/'[^']*'|"[^"]*"|`[^`]*`|“[^”]*”|‘[^’]*’/g, `"${MASK}"`)
		.replace(/\{[^}]*\}?|\[[^\]]*\]?/g, MASK)
		.replace(/https?:\/\/\S+/g, MASK)
		.replace(/\S+@\S+/g, MASK)
		.replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi, MASK)
		.replace(/\d{4,}/g, MASK)
		.replace(/\p{Lu}[\p{L}'’-]*/gu, (w) => (KEPT_WORDS.has(w) ? w : MASK))
		.replace(/\(reading <([\w$]+)>\)/g, "(reading '$1')")
		.slice(0, 200);
}

/**
 * Tag the request on the invocation's scope, so every event from it (an
 * error logEvent sends, or one that escapes the handler and withSentry
 * catches) says which route it came from. Route pattern only: codes and
 * tokens in the path are replaced, and the query string is never read.
 */
export function tagRequest(request: Request, url: URL): void {
	Sentry.setTags({
		route: routePattern(url.pathname),
		method: request.method,
		ray: request.headers.get("cf-ray") ?? undefined,
	});
}

/** A Postgres SQLSTATE (23505, 57P01) from a DrizzleQueryError's cause. */
function pgCode(err: unknown): string | undefined {
	const code = (err as { cause?: { code?: unknown } })?.cause?.code;
	return typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)
		? code
		: undefined;
}

/**
 * Send one error-level log event to Sentry, grouped by event, route or
 * server function, and error class. With the error itself it goes as an
 * exception, so the issue has a stack trace and the masked message.
 */
export function reportToSentry(
	event: string,
	fields: LogFields,
	err?: unknown,
): void {
	const tags: Record<string, string> = { event };
	for (const [k, v] of Object.entries(fields))
		if (v !== null && v !== undefined) tags[k] = String(v);
	const pg = pgCode(err);
	if (pg) tags.pg_code = pg;
	const fingerprint = [event, tags.route ?? tags.fn ?? "", tags.error ?? ""];
	if (err instanceof Error) {
		// The event name stays the message, which the alert rules match on
		// (docs/go-live.md, "Sentry").
		Sentry.withScope((scope) => {
			scope.setLevel("error");
			scope.setTags(tags);
			scope.setFingerprint(fingerprint);
			scope.addEventProcessor((e) => ({ ...e, message: event }));
			Sentry.captureException(err);
		});
		return;
	}
	Sentry.captureEvent({ message: event, level: "error", tags, fingerprint });
}

export const withSentry = Sentry.withSentry;
