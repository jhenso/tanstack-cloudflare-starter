import type { Reporter } from "vitest/node";

/** Tests that need Postgres; `pnpm test:db` runs them (docs/local-setup.md). */
export const DB_TEST_FILES = [
	"src/**/*.integration.test.ts",
	"src/**/*.rls.test.ts",
];

/** The same files as Vitest's name filters, for `pnpm test:db`. */
export const DB_TEST_FILTERS = [".integration.test.", ".rls.test."];

export function hasTestDatabase(): boolean {
	return Boolean(process.env.TEST_DATABASE_URL);
}

/** One line at the end of a run without a database, so the gap is visible. */
export function dbSkipNotice(): Reporter {
	return {
		onTestRunEnd() {
			console.log(
				"\nNot run: the Postgres tests (*.integration, *.rls). Set TEST_DATABASE_URL or run `pnpm test:db`.",
			);
		},
	};
}
