import { afterEach, describe, expect, it, vi } from "vitest";

type FakeScope = {
	level?: string;
	tags?: Record<string, string>;
	fingerprint?: string[];
	processors: ((e: object) => object)[];
};
const captured = vi.hoisted(() => ({
	exceptions: [] as { err: unknown; scope: FakeScope }[],
	events: [] as unknown[],
	scope: undefined as FakeScope | undefined,
}));
vi.mock("@sentry/cloudflare", () => ({
	withScope: (fn: (scope: object) => void) => {
		const scope: FakeScope = { processors: [] };
		captured.scope = scope;
		fn({
			setLevel: (l: string) => {
				scope.level = l;
			},
			setTags: (t: Record<string, string>) => {
				scope.tags = t;
			},
			setFingerprint: (f: string[]) => {
				scope.fingerprint = f;
			},
			addEventProcessor: (p: (e: object) => object) => {
				scope.processors.push(p);
			},
		});
	},
	captureException: (err: unknown) =>
		captured.exceptions.push({ err, scope: captured.scope as FakeScope }),
	captureEvent: (e: unknown) => captured.events.push(e),
	setTags: vi.fn(),
	withSentry: vi.fn(),
}));

import {
	reportToSentry,
	safeErrorMessage,
	scrubEvent,
	sentryOptions,
} from "#/server/observability/sentry";

describe("sentry", () => {
	afterEach(() => {
		captured.exceptions.length = 0;
		captured.events.length = 0;
	});

	it("stays off without a DSN", () => {
		expect(sentryOptions({})).toBeUndefined();
		expect(
			sentryOptions({ SENTRY_DSN: "https://k@o1.ingest.sentry.io/1" }),
		).toMatchObject({ defaultIntegrations: false, maxBreadcrumbs: 0 });
	});

	it("keeps only allow-listed fields and masks exception messages", () => {
		const scrubbed = scrubEvent({
			event_id: "e1",
			message: "http.unhandled",
			tags: { route: "/api/v1/:id" },
			request: { url: "https://example.com/play?code=ABC123", data: "Maya" },
			user: { email: "t@school.org", ip_address: "1.2.3.4" },
			extra: { roster: ["Maya Lopez"] },
			contexts: { trace: { trace_id: "t", span_id: "s" } },
			breadcrumbs: [{ message: "Maya answered B" }],
			debug_meta: {
				images: [{ type: "sourcemap", code_file: "index.js", debug_id: "d1" }],
			},
			exception: {
				values: [
					{
						type: "DrizzleQueryError",
						value: "Failed query ... params: Maya Lopez",
						stacktrace: {
							frames: [
								{
									filename: "index.js",
									function: "getClass",
									lineno: 1,
									colno: 9,
									context_line: 'const name = "Maya Lopez"',
									vars: { name: "Maya Lopez" },
								},
							],
						},
					},
				],
			},
		});
		expect(scrubbed.exception?.values?.[0]).toEqual({
			type: "DrizzleQueryError",
			value: "Failed query ...",
			stacktrace: {
				frames: [
					{
						filename: "index.js",
						function: "getClass",
						lineno: 1,
						colno: 9,
						abs_path: undefined,
						module: undefined,
						in_app: undefined,
					},
				],
			},
			mechanism: undefined,
		});
		expect(scrubbed.debug_meta).toEqual({
			images: [{ type: "sourcemap", code_file: "index.js", debug_id: "d1" }],
		});
		for (const k of ["request", "user", "extra", "contexts", "breadcrumbs"])
			expect(scrubbed).not.toHaveProperty(k);
		expect(JSON.stringify(scrubbed)).not.toMatch(/Maya|school\.org|ABC123/);
	});

	it("reports an error with its stack, tags and Postgres code", () => {
		const err = Object.assign(new Error("Failed query: select 1"), {
			cause: { code: "57P01" },
		});
		reportToSentry("health.db_down", { error: "Error" }, err);
		const [{ err: sent, scope }] = captured.exceptions;
		expect(sent).toBe(err);
		expect(scope.level).toBe("error");
		expect(scope.tags).toEqual({
			event: "health.db_down",
			error: "Error",
			pg_code: "57P01",
		});
		expect(scope.fingerprint).toEqual(["health.db_down", "", "Error"]);
		// Alert rules match the event name as the message.
		expect(scope.processors[0]({ event_id: "e" })).toEqual({
			event_id: "e",
			message: "health.db_down",
		});
		reportToSentry("auth.account_stuck", { reason: "reset" });
		expect(captured.events).toHaveLength(1);
	});
});

describe("safeErrorMessage", () => {
	it.each([
		["Network connection lost.", "Network connection lost."],
		[
			"Durable Object reset because its code was updated.",
			"Durable Object reset because its code was updated.",
		],
		[
			"Cannot read properties of undefined (reading 'title')",
			"Cannot read properties of undefined (reading 'title')",
		],
		["x.map is not a function", "x.map is not a function"],
		[
			'Failed query: select "id", "alias" from "customers" where "code" = $1 and "note" = \'Maya Lopez\'\nparams: AB12,Maya',
			'Failed query: select "id", "alias" from "customers" where "code" = $1 and "note" = \'…\'',
		],
		[
			`Unexpected token 'M', "Maya Lopez" is not valid JSON`,
			'Unexpected token "…", "…" is not valid JSON',
		],
		["No customer Maya Lopez in account", "No customer … … in account"],
		["Maya not found", "… not found"],
		[
			'JSON parsing failed: Text: {"answer":"the mitochondria"}.\nError message: x',
			"JSON parsing failed: …: ….",
		],
		[
			"mail to someone@school.org failed for 0f8e2a8c-1b2c-4d5e-8f90-123456789abc",
			"mail to … failed for …",
		],
		["fetch https://example.com/play/ABC123 failed", "fetch … failed"],
		["code 123456 expired", "code … expired"],
	])("%s", (input, out) => {
		expect(safeErrorMessage(input)).toBe(out);
	});

	it("leaves an empty message alone", () => {
		expect(safeErrorMessage(undefined)).toBeUndefined();
		expect(safeErrorMessage("")).toBe("");
	});
});
