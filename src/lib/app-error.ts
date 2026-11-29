/**
 * The base for errors the app writes for people.
 *
 * An AppError carries:
 * - `status`: the HTTP status the public API answers with;
 * - `code`: a stable, language-independent code from APP_ERROR_CODES that
 *   clients branch on (docs/i18n.md: match by code, never by text);
 * - `message`: a sentence from `messages/*.json` (`m.key()`), already in the
 *   request's language. It is shown as is, so it must never hold user
 *   data, SQL, prompts or model output.
 *
 * Both error paths map it the same way: the Hono API through
 * `apiErrorHandler` (src/server/api/errors.ts) and server functions through
 * `toPublicError` (src/server/public-errors.ts). A new domain error extends
 * this class instead of `Error`, so it needs no hand-written `instanceof`
 * mapping. Lives in src/lib because some domain errors are thrown by shared
 * model code.
 */
export const APP_ERROR_CODES = [
	/** The request did not match its schema. */
	"invalid_input",
	/** A domain rule refused the request (a 400 with a sentence). */
	"bad_request",
	"unauthorized",
	"forbidden",
	"not_found",
	"conflict",
	"too_large",
	"unsupported_media",
	"rate_limited",
	"unavailable",
	"internal",
] as const;
export type AppErrorCode = (typeof APP_ERROR_CODES)[number];

export type AppErrorStatus =
	| 400
	| 401
	| 403
	| 404
	| 409
	| 413
	| 415
	| 429
	| 500
	| 503;

const CODE_FOR_STATUS: Record<AppErrorStatus, AppErrorCode> = {
	400: "bad_request",
	401: "unauthorized",
	403: "forbidden",
	404: "not_found",
	409: "conflict",
	413: "too_large",
	415: "unsupported_media",
	429: "rate_limited",
	500: "internal",
	503: "unavailable",
};

/** The code an AppError gets when its thrower names none. */
export function codeForStatus(status: AppErrorStatus): AppErrorCode {
	return CODE_FOR_STATUS[status];
}

export class AppError extends Error {
	readonly code: AppErrorCode;

	constructor(
		message: string,
		readonly status: AppErrorStatus = 400,
		code?: AppErrorCode,
	) {
		super(message);
		this.name = "AppError";
		this.code = code ?? codeForStatus(status);
	}
}
