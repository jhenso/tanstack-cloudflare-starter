import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// `ai` is pinned to an exact version. @ai-sdk/react pins its own exact `ai`;
// bumped apart, pages ship two copies of the AI SDK. Keep them equal
// (D-20261129-ai-routing-table). Dependabot bumps them as one group.

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const deps = { ...pkg.dependencies, ...pkg.devDependencies };

describe("AI SDK versions", () => {
	it("pins ai to an exact version", () => {
		expect(deps.ai).toMatch(/^\d+\.\d+\.\d+$/);
	});

	it.runIf(Boolean(deps["@ai-sdk/react"]))(
		"keeps ai equal to @ai-sdk/react's pin",
		() => {
			const react = JSON.parse(
				readFileSync("node_modules/@ai-sdk/react/package.json", "utf8"),
			);
			expect(deps.ai).toBe(react.dependencies.ai);
		},
	);
});
