// `pnpm screens [--label before|after] [--base http://localhost:3000]`:
// screenshots of the pages in SCREENS, at desktop and phone width, signed in
// as the demo account (`pnpm demo:setup`), into .cache/screens/<label>/.
// Against a running `pnpm dev`. Every PR that changes what a page looks like
// shows before and after (docs/screenshots.md): run it with --label before
// on main, then --label after on your branch, and attach both.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { launch } from "#/tools/browser/launch";

/** Add a row for each new page. Every page is taken signed in. */
const SCREENS = [
	{ name: "home", path: "/" },
	{ name: "sign-in", path: "/sign-in" },
	{ name: "notes", path: "/notes" },
];
const WIDTHS = [
	{ name: "desktop", width: 1280, height: 800 },
	{ name: "phone", width: 390, height: 844 },
];

const arg = (name: string, fallback: string) => {
	const i = process.argv.indexOf(name);
	return i === -1 ? fallback : (process.argv[i + 1] ?? fallback);
};
const label = arg("--label", "current");
const base = arg("--base", "http://localhost:3000");
const out = join(".cache/screens", label);
mkdirSync(out, { recursive: true });

const browser = await launch();
try {
	for (const size of WIDTHS) {
		const context = await browser.newContext({
			viewport: { width: size.width, height: size.height },
			deviceScaleFactor: 2,
		});
		const page = await context.newPage();
		const res = await page.request.post(`${base}/api/auth/sign-in/email`, {
			data: { email: "demo@example.com", password: "demo-password" },
			headers: { origin: base },
		});
		if (!res.ok())
			throw new Error("Demo sign-in failed: run `pnpm demo:setup` first.");
		for (const screen of SCREENS) {
			await page.goto(`${base}${screen.path}`, { waitUntil: "networkidle" });
			const file = join(out, `${screen.name}-${size.name}.png`);
			await page.screenshot({ path: file, fullPage: true });
			console.log(file);
		}
		await context.close();
	}
} finally {
	await browser.close();
}
