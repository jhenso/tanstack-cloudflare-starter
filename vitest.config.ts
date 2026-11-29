import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";
import {
	DB_TEST_FILES,
	dbSkipNotice,
	hasTestDatabase,
} from "./src/test/db-tests.ts";

// The *.integration and *.rls tests need Postgres. Without TEST_DATABASE_URL
// they are left out and a notice at the end says so; `pnpm test:db` runs them.
const withDatabase = hasTestDatabase();

// Separate from vite.config.ts so tests don't load the Cloudflare plugin.
export default defineConfig({
	resolve: {
		tsconfigPaths: true,
		alias: {
			"cloudflare:workers": fileURLToPath(
				new URL("./src/test/cloudflare-workers.ts", import.meta.url),
			),
		},
	},
	test: {
		include: ["src/**/*.test.{ts,tsx}"],
		exclude: withDatabase
			? configDefaults.exclude
			: [...configDefaults.exclude, ...DB_TEST_FILES],
		reporters: ["default", ...(withDatabase ? [] : [dbSkipNotice()])],
		silent: "passed-only",
	},
});
