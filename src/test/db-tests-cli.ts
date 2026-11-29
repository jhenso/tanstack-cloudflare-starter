// `pnpm test:db [vitest args]`: the Postgres tests against the database in
// TEST_DATABASE_URL (owner) and TEST_APP_DATABASE_URL (the app role), which
// default to DATABASE_OWNER_URL and DATABASE_URL from .env.local.
import { spawnSync } from "node:child_process";
import { config } from "dotenv";
import { DB_TEST_FILTERS } from "./db-tests";

config({ path: [".env.local", ".env"] });

const env = {
	...process.env,
	TEST_DATABASE_URL:
		process.env.TEST_DATABASE_URL ?? process.env.DATABASE_OWNER_URL,
	TEST_APP_DATABASE_URL:
		process.env.TEST_APP_DATABASE_URL ?? process.env.DATABASE_URL,
};
if (!env.TEST_DATABASE_URL || !env.TEST_APP_DATABASE_URL) {
	console.error(
		"Set DATABASE_OWNER_URL and DATABASE_URL (docs/local-setup.md).",
	);
	process.exit(1);
}
const args = process.argv.slice(2);
const run = spawnSync(
	"pnpm",
	["exec", "vitest", "run", ...(args.length ? args : DB_TEST_FILTERS)],
	{ stdio: "inherit", env },
);
process.exit(run.status ?? 1);
