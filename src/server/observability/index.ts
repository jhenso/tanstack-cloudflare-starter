/**
 * Structured logs for Workers Logs. Field values are limited to numbers,
 * booleans and short identifier-like strings, so names, emails, user text
 * or prompts cannot end up in a log line through this helper.
 */

type LogValue = string | number | boolean | null | undefined;
export type LogFields = Record<string, LogValue>;

/** Ids, codes, enum values and error class names; nothing with spaces or @. */
const SAFE_STRING = /^[\w.:/-]{1,80}$/;

export function safeFields(fields: LogFields): LogFields {
	const out: LogFields = {};
	for (const [key, value] of Object.entries(fields)) {
		if (value === undefined) continue;
		out[key] =
			typeof value === "string" && !SAFE_STRING.test(value)
				? "[redacted]"
				: value;
	}
	return out;
}

/**
 * Receives every error-level event (Sentry in the Worker; none in tests),
 * with the error when the caller passed it. The reporter scrubs the error;
 * the log line never carries it.
 */
type ErrorReporter = (event: string, fields: LogFields, err?: unknown) => void;
let reportError: ErrorReporter | undefined;

export function setErrorReporter(reporter: ErrorReporter | undefined): void {
	reportError = reporter;
}

export function logEvent(
	event: string,
	fields: LogFields = {},
	level: "info" | "warn" | "error" = "info",
	/** The caught error, for Sentry's stack trace; never written to the log. */
	err?: unknown,
): void {
	const safe = safeFields(fields);
	console[level](JSON.stringify({ event, ...safe }));
	if (level === "error") reportError?.(event, safe, err);
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

const ROUTE_WORD = /^(?:[a-z][a-z_.-]{0,23}|v\d|:id)?$/;

/**
 * The path with ids, codes and tokens replaced, so logs group by route and
 * never carry a code or link token that sits in a path segment. Only
 * short lowercase words (route names) are kept.
 */
export function routePattern(pathname: string): string {
	return pathname
		.replace(UUID, ":id")
		.split("/")
		.map((seg) => (ROUTE_WORD.test(seg) ? seg : ":code"))
		.join("/");
}

/** Static files and the dev server's module requests are not worth a line. */
export function isNoise(pathname: string): boolean {
	return (
		pathname.startsWith("/assets/") ||
		pathname.startsWith("/@") ||
		pathname.startsWith("/node_modules/") ||
		pathname.startsWith("/src/") ||
		/\.(?:js|css|map|png|svg|ico|woff2?|webp|jpg)$/.test(pathname)
	);
}

export function logRequest(
	request: Request,
	status: number,
	startedAt: number,
): void {
	const url = new URL(request.url);
	if (isNoise(url.pathname)) return;
	logEvent(
		"http.request",
		{
			method: request.method,
			route: routePattern(url.pathname),
			status,
			ms: Date.now() - startedAt,
			ray: request.headers.get("cf-ray"),
		},
		status >= 500 ? "error" : "info",
	);
}

/**
 * The error's class name, the only part of an error that is safe to log.
 * Some classes (DrizzleQueryError) leave `name` as "Error", so the
 * constructor's name is used then.
 */
export function errorName(err: unknown): string {
	if (!(err instanceof Error)) return "unknown";
	if (err.name !== "Error") return err.name;
	return err.constructor?.name || "Error";
}
