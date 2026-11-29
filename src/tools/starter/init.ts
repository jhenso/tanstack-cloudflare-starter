// `pnpm starter:init --name acme [--title "Acme"]`: make this copy of the
// starter your project. Run it once, right after "Use this template".
// Deterministic: it renames the placeholders everywhere (package, Worker
// names, database and role, page title), points .starter.json at the
// starter so `pnpm starter:drift` follows it, and removes the starter's own
// sync workflow. Commit the result as one commit.
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { renameAll } from "./rename";

const arg = (name: string) => {
	const i = process.argv.indexOf(name);
	return i === -1 ? undefined : process.argv[i + 1];
};
const name = arg("--name");
if (!name || !/^[a-z][a-z0-9-]{1,38}$/.test(name)) {
	console.error(
		'Usage: pnpm starter:init --name <lowercase-name> [--title "Display name"]',
	);
	process.exit(1);
}
const title =
	arg("--title") ??
	name.replace(/(^|-)(\w)/g, (_, d, c) => `${d ? " " : ""}${c.toUpperCase()}`);

const files = execFileSync("git", ["ls-files"], { encoding: "utf8" })
	.split("\n")
	// Not the lockfile or migration snapshots, and not this tool itself.
	.filter(
		(f) =>
			f &&
			!f.startsWith("drizzle/meta/") &&
			!f.startsWith("src/tools/starter/") &&
			f !== "pnpm-lock.yaml",
	);
const changed = renameAll(files, { name, title });

const starterSha = execFileSync("git", ["rev-parse", "--short=8", "HEAD"], {
	encoding: "utf8",
}).trim();
const cfg = JSON.parse(readFileSync(".starter.json", "utf8"));
cfg.upstream = "jhenso/tanstack-cloudflare-starter";
cfg.syncedTo = starterSha;
writeFileSync(".starter.json", `${JSON.stringify(cfg, null, "\t")}\n`);
rmSync(".github/workflows/starter-drift.yml", { force: true });

console.log(`✓ Renamed to ${name} ("${title}") in ${changed} files.`);
console.log("Next: docs/local-setup.md, then commit everything as one commit.");
