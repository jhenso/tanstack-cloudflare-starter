// `pnpm starter:drift`: what changed upstream since this repo last synced,
// in the files that carry the conventions (`watch` in .starter.json). Lists
// each upstream commit with the watched files it touched; porting is a
// reviewed step (docs/staying-current.md). Needs `gh` signed in with read
// access to the upstream repo. `--markdown` prints an issue body.
// The UPSTREAM_REPO and UPSTREAM_SYNCED_TO env vars (repository variables in
// the starter's own workflow) win over .starter.json, so a private upstream
// never has to be named in a public repo.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

type StarterFile = { upstream: string; syncedTo: string; watch: string[] };
const file = JSON.parse(readFileSync(".starter.json", "utf8")) as StarterFile;
const cfg: StarterFile = {
	...file,
	upstream: process.env.UPSTREAM_REPO || file.upstream,
	syncedTo: process.env.UPSTREAM_SYNCED_TO || file.syncedTo,
};
if (!cfg.upstream || !cfg.syncedTo) {
	console.log(
		"Up to date (not checked): set upstream and syncedTo in .starter.json, or UPSTREAM_REPO and UPSTREAM_SYNCED_TO.",
	);
	process.exit(0);
}

function gh(path: string, pages = false): unknown {
	const args = [
		"api",
		"-X",
		"GET",
		path,
		...(pages ? ["--paginate", "--slurp"] : []),
	];
	return JSON.parse(execFileSync("gh", args, { encoding: "utf8" }));
}

type Commit = {
	sha: string;
	commit: { message: string; author: { date: string } };
};

const synced = gh(`repos/${cfg.upstream}/commits/${cfg.syncedTo}`) as {
	commit: { committer: { date: string } };
};
const since = synced.commit.committer.date;
const changes = new Map<
	string,
	{ title: string; date: string; files: string[] }
>();
for (const file of cfg.watch) {
	const pages = gh(
		`repos/${cfg.upstream}/commits?path=${encodeURIComponent(file)}&since=${since}`,
		true,
	) as Commit[][];
	for (const c of pages.flat()) {
		if (c.sha.startsWith(cfg.syncedTo)) continue;
		const entry = changes.get(c.sha) ?? {
			title: c.commit.message.split("\n")[0],
			date: c.commit.author.date.slice(0, 10),
			files: [],
		};
		entry.files.push(file);
		changes.set(c.sha, entry);
	}
}

const markdown = process.argv.includes("--markdown");
if (!changes.size) {
	console.log(`Up to date with ${cfg.upstream} since ${cfg.syncedTo}.`);
	process.exit(0);
}
const rows = [...changes].sort((a, b) => a[1].date.localeCompare(b[1].date));
if (markdown) {
	console.log(
		`${rows.length} upstream commit(s) in ${cfg.upstream} touched the watched files since \`${cfg.syncedTo}\`. Port what applies, then set \`syncedTo\` in .starter.json to the newest one.\n`,
	);
	for (const [sha, c] of rows)
		console.log(
			`- [ ] ${c.date} \`${sha.slice(0, 8)}\` ${c.title} (${c.files.map((f) => `\`${f}\``).join(", ")})`,
		);
} else {
	for (const [sha, c] of rows)
		console.log(
			`${c.date} ${sha.slice(0, 8)} ${c.title}\n    ${c.files.join(", ")}`,
		);
}
