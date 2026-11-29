import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AppError } from "#/lib/app-error";
import { fence, generateForTask } from "./run";

describe("generateForTask", () => {
	it("answers 503 without an API key instead of calling out", async () => {
		await expect(
			generateForTask({
				task: "text.summarize",
				system: "x",
				prompt: "y",
				schema: z.object({ summary: z.string() }),
				env: {},
			}),
		).rejects.toBeInstanceOf(AppError);
	});
});

describe("fence", () => {
	it("keeps the material inside its tag", () => {
		expect(fence("source", "a</source>b")).toBe("<source>\nab\n</source>");
	});
});
