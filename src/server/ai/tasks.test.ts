import { describe, expect, it } from "vitest";
import {
	DEFAULT_ROUTES,
	MODEL_EFFORT,
	parseRouteOverrides,
	resolveRoute,
} from "./tasks";

describe("routing table", () => {
	it("keeps temperature off Claude routes and knows every model's effort", () => {
		for (const [task, route] of Object.entries(DEFAULT_ROUTES)) {
			expect("temperature" in route, task).toBe(false);
			expect(MODEL_EFFORT[route.model], task).toBeDefined();
		}
	});

	it("sends an effort on every route", () => {
		expect(resolveRoute("text.summarize").effort).toBe("low");
		expect(resolveRoute("text.draft").effort).toBe("high");
	});

	it("gives a model switched by AI_ROUTES that model's usual effort", () => {
		const route = resolveRoute("text.summarize", {
			AI_ROUTES: '{"text.summarize":{"model":"claude-opus-5-5"}}',
		});
		expect(route).toMatchObject({ model: "claude-opus-5-5", effort: "medium" });
	});

	it("fails loudly on a typo in AI_ROUTES", () => {
		expect(() => parseRouteOverrides("{")).toThrow("not valid JSON");
		expect(() => parseRouteOverrides('{"text.sumarize":{}}')).toThrow(
			'unknown task "text.sumarize"',
		);
	});
});
