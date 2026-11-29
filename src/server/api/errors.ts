/**
 * Error replies from the public API. Every reply has `error`, a sentence for
 * people in the request's language (docs/i18n.md).
 * A reply for a fixed condition also has `code`, which stays the same in every
 * language, so clients branch on `code` and show `error` (docs/i18n.md).
 */
import { z } from "@hono/zod-openapi";
import type { Context } from "hono";
import {
	APP_ERROR_CODES,
	AppError,
	type AppErrorCode,
	type AppErrorStatus,
	codeForStatus,
} from "#/lib/app-error";
import { m } from "#/paraglide/messages.js";
import { UnauthorizedError } from "#/server/core/actor";
import { errorName, logEvent, routePattern } from "#/server/observability";

/** Codes whose reply text is fixed, not written by the thrower. */
const FIXED_API_ERROR_CODES = [
	"invalid_input",
	"unauthorized",
	"forbidden",
	"not_found",
	"internal",
] as const;
export type ApiErrorCode = (typeof FIXED_API_ERROR_CODES)[number];

/** The sentence for a code, in the request's language. */
function apiErrorText(code: ApiErrorCode): string {
	switch (code) {
		case "invalid_input":
			return m.api_error_invalid_input();
		case "unauthorized":
			return m.api_error_unauthorized();
		case "forbidden":
			return m.api_error_forbidden();
		case "not_found":
			return m.api_error_not_found();
		case "internal":
			return m.api_error_internal();
	}
}

/** The OpenAPI schema of an error reply. */
export const apiErrorSchema = z.object({
	error: z.string(),
	code: z.enum(APP_ERROR_CODES).optional(),
});

/** The body of an error reply for a fixed condition: `c.json(apiErrorBody("not_found"), 404)`. */
export function apiErrorBody<E extends object = object>(
	code: ApiErrorCode,
	extra?: E,
): { code: ApiErrorCode; error: string } & E {
	return { code, error: apiErrorText(code), ...(extra as E) };
}

type ApiErrorHandlerOptions = {
	/** Include zod's `issues` in an invalid_input reply (the root app does). */
	zodIssues?: boolean;
	/**
	 * A route's own reply for an error that is not an AppError (e.g. its own
	 * sentence for a provider refusal), checked first. Return nothing to
	 * fall through to the shared mapping. `extra` adds fields to the body.
	 */
	override?: (err: Error) =>
		| {
				status: AppErrorStatus;
				error: string;
				code?: AppErrorCode;
				extra?: Record<string, unknown>;
		  }
		| undefined;
	/** The route's own sentence for invalid input, instead of the shared one. */
	invalidInput?: () => string;
	/** The route's own reply for a fault, instead of 500 with the shared text. */
	failed?: { status?: 400 | 500; error: () => string };
};

/**
 * The one error mapper for the public API: `someApi.onError(apiErrorHandler())`.
 * - AppError (src/lib/app-error.ts): its status, `code` and message.
 * - Not signed in: 401 `unauthorized` with the fixed text.
 * - A zod error from a handler: 400 `invalid_input`.
 * - Anything else is a fault: logged by class name and route only (driver
 *   errors carry SQL parameters, which can be user data) and
 *   answered with 500 `internal`.
 */
export function apiErrorHandler(opts: ApiErrorHandlerOptions = {}) {
	return (err: Error, c: Context) => {
		const own = opts.override?.(err);
		if (own)
			return c.json(
				{
					...(own.code ? { code: own.code } : {}),
					error: own.error,
					...own.extra,
				},
				own.status,
			);
		if (err instanceof UnauthorizedError)
			return c.json(apiErrorBody("unauthorized"), 401);
		if (err instanceof AppError)
			return c.json({ code: err.code, error: err.message }, err.status);
		if (err instanceof z.ZodError) {
			const issues = opts.zodIssues ? { issues: err.issues } : undefined;
			return c.json(
				opts.invalidInput
					? { code: "invalid_input" as const, error: opts.invalidInput() }
					: apiErrorBody("invalid_input", issues),
				400,
			);
		}
		logEvent(
			"api.error",
			{ error: errorName(err), route: routePattern(c.req.path) },
			"error",
			err,
		);
		if (opts.failed) {
			const status = opts.failed.status ?? 500;
			return c.json(
				{ code: codeForStatus(status), error: opts.failed.error() },
				status,
			);
		}
		return c.json(apiErrorBody("internal"), 500);
	};
}

/**
 * `new OpenAPIHono({ defaultHook: invalidInputHook })`: a request that fails
 * its route's schema gets the shared `invalid_input` reply, never zod's own
 * error object (schema internals, and an `error` the pages cannot show).
 */
export const invalidInputHook = (
	result: { success: boolean },
	c: Context,
): Response | undefined =>
	result.success ? undefined : c.json(apiErrorBody("invalid_input"), 400);
