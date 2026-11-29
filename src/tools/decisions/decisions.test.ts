import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The decision log rules (docs/decisions/README.md, D-20261129-one-file-per-decision).

const DIR = "docs/decisions";
const files = readdirSync(DIR).filter((f) => f.startsWith("D-"));
const ids = new Set(files.map((f) => f.replace(/\.md$/, "")));
const FILE = /^D-(\d{4})(\d{2})(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

/** Text files that may cite a decision. */
function sources(dir: string, out: string[] = []): string[] {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) {
			if (!["node_modules", "paraglide", ".git", "dist"].includes(entry.name))
				sources(path, out);
		} else if (/\.(ts|tsx|md|jsonc|sql|yml)$/.test(entry.name)) out.push(path);
	}
	return out;
}

describe("decision log", () => {
	it.each(files)("%s has the right name, heading and status", (file) => {
		const match = FILE.exec(file);
		expect(match, "D-YYYYMMDD-short-slug.md").not.toBeNull();
		const [, y, m, d] = match ?? [];
		const [heading, status] = readFileSync(join(DIR, file), "utf8").split("\n");
		expect(heading).toMatch(
			new RegExp(`^# ${file.replace(/\.md$/, "")} .+ \\(${y}-${m}-${d}\\)$`),
		);
		expect(status).toMatch(/^Status: (Accepted|Superseded|Open)\b/);
	});

	it("has a file for every decision ID cited in the repo", () => {
		const missing = new Set<string>();
		for (const path of [
			...sources("src"),
			...sources("docs"),
			...sources(".github"),
			...sources("drizzle"),
			"AGENTS.md",
			"wrangler.jsonc",
		])
			for (const [id] of readFileSync(path, "utf8").matchAll(
				/D-\d{8}-[a-z0-9-]*[a-z0-9]/g,
			))
				if (!ids.has(id) && !id.startsWith("D-20261027-weekly"))
					missing.add(id);
		expect([...missing]).toEqual([]);
	});
});
