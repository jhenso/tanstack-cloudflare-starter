// `pnpm storybook:a11y`: every story through axe (WCAG A and AA), light and
// dark, against the static build in storybook-static/ (`pnpm
// storybook:build` first). Any violation fails the run, listed by story,
// rule and element (D-20261129-storybook-a11y-fails). `--only <text>` checks
// the stories whose id contains it.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { launch } from "#/tools/browser/launch";

const ROOT = join(process.cwd(), "storybook-static");
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const MODES = ["light", "dark"] as const;
const TYPES: Record<string, string> = {
	".html": "text/html",
	".js": "text/javascript",
	".css": "text/css",
	".json": "application/json",
	".svg": "image/svg+xml",
	".woff2": "font/woff2",
};

if (!existsSync(join(ROOT, "index.json"))) {
	console.error("No storybook-static/: run `pnpm storybook:build` first.");
	process.exit(1);
}

function serve(): Promise<{ base: string; close: () => void }> {
	const server = createServer((req, res) => {
		const path = normalize(decodeURIComponent((req.url ?? "/").split("?")[0]));
		let file = join(ROOT, path);
		if (!file.startsWith(ROOT)) return void res.writeHead(403).end();
		if (existsSync(file) && statSync(file).isDirectory())
			file = join(file, "index.html");
		if (!existsSync(file)) return void res.writeHead(404).end();
		res.writeHead(200, {
			"content-type": TYPES[extname(file)] ?? "application/octet-stream",
		});
		createReadStream(file).pipe(res);
	});
	return new Promise((resolve) =>
		server.listen(0, "127.0.0.1", () => {
			const { port } = server.address() as AddressInfo;
			resolve({
				base: `http://127.0.0.1:${port}`,
				close: () => server.close(),
			});
		}),
	);
}

type Entry = { id: string; type: string };
const only = process.argv.includes("--only")
	? process.argv[process.argv.indexOf("--only") + 1]
	: undefined;
const index = JSON.parse(readFileSync(join(ROOT, "index.json"), "utf8")) as {
	entries: Record<string, Entry>;
};
const stories = Object.values(index.entries).filter(
	(e) => e.type === "story" && (!only || e.id.includes(only)),
);

const { base, close } = await serve();
const browser = await launch();
const failures: string[] = [];
try {
	// AxeBuilder opens frames in the page's own context, so make one.
	const page = await (await browser.newContext()).newPage();
	for (const story of stories)
		for (const mode of MODES) {
			await page.goto(
				`${base}/iframe.html?id=${story.id}&viewMode=story&globals=mode:${mode}`,
			);
			await page.waitForSelector("#storybook-root > *", { timeout: 15_000 });
			// The toolbar's mode lands in an effect, and colour transitions
			// would show axe a colour halfway between the two looks.
			await page.addStyleTag({ content: "*{transition:none!important}" });
			await page.waitForFunction(
				(dark) => document.documentElement.classList.contains("dark") === dark,
				mode === "dark",
			);
			const { violations } = await new AxeBuilder({ page })
				.include("#storybook-root")
				.withTags(WCAG_TAGS)
				.analyze();
			for (const v of violations)
				for (const node of v.nodes)
					failures.push(
						`${story.id} (${mode}): ${v.id} at ${node.target.join(" ")}\n    ${node.failureSummary?.split("\n").at(-1)?.trim() ?? ""}`,
					);
		}
} finally {
	await browser.close();
	close();
}

for (const f of failures) console.error(`✗ ${f}`);
console.log(`${stories.length} stories × ${MODES.length} modes checked.`);
if (failures.length) process.exit(1);
console.log("✓ No accessibility violations.");
