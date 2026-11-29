import { afterEach, describe, expect, it, vi } from "vitest";
import {
	isNoise,
	logEvent,
	logRequest,
	routePattern,
	safeFields,
	setErrorReporter,
} from "./index";

afterEach(() => vi.restoreAllMocks());

describe("safeFields", () => {
	it("keeps ids, numbers and enum values and redacts free text", () => {
		expect(
			safeFields({
				id: "4e6fabe0-df97-4b69-a040-613059ce361b",
				count: 3,
				ok: true,
				task: "quiz.generate",
				error: "AiLimitError",
				name: "Maria Lopez",
				email: "maria@example.org",
				skipped: undefined,
			}),
		).toEqual({
			id: "4e6fabe0-df97-4b69-a040-613059ce361b",
			count: 3,
			ok: true,
			task: "quiz.generate",
			error: "AiLimitError",
			name: "[redacted]",
			email: "[redacted]",
		});
	});
});

describe("routePattern", () => {
	it("replaces ids and codes in the path", () => {
		expect(
			routePattern(
				"/api/v1/assistant/conversations/4e6fabe0-df97-4b69-a040-613059ce361b/chat",
			),
		).toBe("/api/v1/assistant/conversations/:id/chat");
		expect(routePattern("/join/K7X2P9")).toBe("/join/:code");
		expect(routePattern("/dashboard/classes")).toBe("/dashboard/classes");
		expect(routePattern("/api/v1/play/join")).toBe("/api/v1/play/join");
		expect(routePattern("/exit/BCDFGH")).toBe("/exit/:code");
		expect(routePattern("/conferences/aB_x9-Qr")).toBe("/conferences/:code");
	});
});

describe("logRequest", () => {
	it("logs one JSON line without the query string, as an error for 5xx", () => {
		const info = vi.spyOn(console, "info").mockImplementation(() => {});
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		const req = new Request("https://example.com/invite/AB12CD?token=secret");
		logRequest(req, 200, Date.now());
		logRequest(req, 503, Date.now());
		const line = JSON.parse(info.mock.calls[0][0] as string);
		expect(line).toMatchObject({
			event: "http.request",
			method: "GET",
			route: "/invite/:code",
			status: 200,
		});
		expect(JSON.stringify(line)).not.toContain("secret");
		expect(error).toHaveBeenCalledOnce();
	});

	it("skips static files", () => {
		expect(isNoise("/assets/main-abc.js")).toBe(true);
		expect(isNoise("/dashboard")).toBe(false);
	});

	it("logEvent writes a single JSON object", () => {
		const info = vi.spyOn(console, "info").mockImplementation(() => {});
		logEvent("x.y", { n: 1 });
		expect(JSON.parse(info.mock.calls[0][0] as string)).toEqual({
			event: "x.y",
			n: 1,
		});
	});
});

describe("error reporter", () => {
	afterEach(() => setErrorReporter(undefined));

	it("receives only error-level events, with safe fields", () => {
		const seen: unknown[] = [];
		setErrorReporter((event, fields) => seen.push([event, fields]));
		vi.spyOn(console, "info").mockImplementation(() => {});
		vi.spyOn(console, "error").mockImplementation(() => {});
		logEvent("quiz.started", { sessionId: "s1" });
		logEvent("http.unhandled", { route: "/x", note: "Maya Lopez" }, "error");
		expect(seen).toEqual([
			["http.unhandled", { route: "/x", note: "[redacted]" }],
		]);
	});
});
