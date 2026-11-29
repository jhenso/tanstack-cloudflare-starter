import { readFileSync, writeFileSync } from "node:fs";

/** The starter's placeholders, longest first so none eats another. */
export function renames(to: {
	name: string;
	title: string;
}): [string, string][] {
	const snake = to.name.replaceAll("-", "_");
	return [
		["myapp_app", `${snake}_app`],
		["5432/myapp", `5432/${snake}`],
		["My App", to.title],
		["myapp", to.name],
	];
}

export function renameText(
	text: string,
	to: { name: string; title: string },
): string {
	let out = text;
	for (const [from, into] of renames(to)) out = out.replaceAll(from, into);
	return out;
}

/** Rewrites the files in place; returns how many changed. */
export function renameAll(
	files: string[],
	to: { name: string; title: string },
): number {
	let changed = 0;
	for (const file of files) {
		let text: string;
		try {
			text = readFileSync(file, "utf8");
		} catch {
			continue;
		}
		const next = renameText(text, to);
		if (next !== text) {
			writeFileSync(file, next);
			changed++;
		}
	}
	return changed;
}
