// `pnpm bundle:budget [--save file] [--against file]` after `pnpm build`.
// Prints the gzipped sizes, fails when over a limit, and with --against
// fails a PR that grew a size more than GROWTH_KB over main's saved one.
// CI saves main's sizes in its cache and checks each PR against them.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { measure, problems, type Sizes } from "./budget";

const args = process.argv.slice(2);
const flag = (name: string) => {
	const i = args.indexOf(name);
	return i === -1 ? undefined : args[i + 1];
};

const sizes = measure();
const kb = (n: number) => `${(n / 1024).toFixed(1)} kB`;
console.log(
	`JS ${kb(sizes.totalJs)} (largest file ${kb(sizes.largestJs)}), CSS ${kb(sizes.css)}, gzipped`,
);

const save = flag("--save");
if (save) {
	mkdirSync(dirname(save), { recursive: true });
	writeFileSync(save, JSON.stringify(sizes));
}

const against = flag("--against");
const base =
	against && existsSync(against)
		? (JSON.parse(readFileSync(against, "utf8")) as Sizes)
		: undefined;
if (against && !base) console.log(`No sizes at ${against}; limits only.`);

const found = problems(sizes, base);
for (const p of found) console.error(`✗ ${p}`);
if (found.length) process.exit(1);
console.log("✓ Within the bundle budget.");
