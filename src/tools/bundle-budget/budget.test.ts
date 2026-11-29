import { describe, expect, it } from "vitest";
import { LIMITS, problems } from "./budget";

const k = (n: number) => n * 1024;

describe("bundle budget", () => {
	it("passes sizes under the limits", () => {
		expect(problems({ totalJs: k(100), largestJs: k(50), css: k(5) })).toEqual(
			[],
		);
	});

	it("fails a size over its limit and growth past main", () => {
		const base = { totalJs: k(100), largestJs: k(50), css: k(5) };
		const found = problems(
			{ totalJs: k(LIMITS.totalJs + 1), largestJs: k(55), css: k(5) },
			base,
		);
		expect(found.join("\n")).toContain("totalJs");
		expect(found.join("\n")).toContain("largestJs: grew 5.0 kB");
	});
});
