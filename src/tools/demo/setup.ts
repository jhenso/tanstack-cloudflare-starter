// `pnpm demo:setup`: a local database ready to click through. Migrates,
// creates the app role and seeds the demo account (src/server/db/seed.ts).
// Safe to run again. Then `pnpm dev` and sign in as demo@example.com.
import { spawnSync } from "node:child_process";

for (const script of ["db:migrate", "db:app-role", "db:seed", "db:check"]) {
	console.log(`\n→ pnpm ${script}`);
	const run = spawnSync("pnpm", [script], { stdio: "inherit" });
	if (run.status !== 0) process.exit(run.status ?? 1);
}
console.log(
	"\n✓ Ready: `pnpm dev`, then sign in as demo@example.com / demo-password.",
);
