import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Every English message needs its drafts in the other locales in the same PR
// (docs/i18n.md, D-20261129-spanish-with-every-message).

function read(path: string) {
	return JSON.parse(
		readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8"),
	);
}

function catalog(locale: string): Record<string, string> {
	const { $schema: _, ...messages } = read(`messages/${locale}.json`);
	return messages;
}

const settings = read("project.inlang/settings.json") as {
	baseLocale: string;
	locales: string[];
};
const others = settings.locales.filter((l) => l !== settings.baseLocale);

const placeholders = (text: string) =>
	[...text.matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort();

describe.each(others)("messages in %s", (locale) => {
	const english = catalog(settings.baseLocale);
	const other = catalog(locale);

	it("has a draft for every English message, and no extras", () => {
		expect(
			Object.keys(english).filter((k) => !(k in other)),
			`Add the drafts to messages/${locale}.json (docs/i18n.md)`,
		).toEqual([]);
		expect(Object.keys(other).filter((k) => !(k in english))).toEqual([]);
	});

	it("keeps each message's placeholders", () => {
		for (const [key, text] of Object.entries(english))
			expect(placeholders(other[key] ?? ""), key).toEqual(placeholders(text));
	});
});

describe("message files", () => {
	it("keep their keys sorted, so parallel PRs merge cleanly", () => {
		for (const locale of settings.locales) {
			const keys = Object.keys(catalog(locale));
			expect(keys, locale).toEqual([...keys].sort());
		}
	});
});
