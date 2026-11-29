import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { createPersonalOrg } from "#/server/core/orgs";
import { getDb } from "#/server/db/client";
import * as schema from "#/server/db/schema";

// Each request gets its own database client (client.ts), but Better Auth is
// built once, so it reads the database through a proxy that resolves
// getDb() on every use.
const lazyDb = new Proxy({} as ReturnType<typeof getDb>, {
	get: (_t, prop) => Reflect.get(getDb(), prop),
});

/**
 * Email and password sign-in. Add providers (Google, Microsoft, passkeys) in
 * the options below and list their env vars in docs/local-setup.md and
 * .env.example. Email codes, two-factor and invite-only sign-up are
 * Better Auth plugins; add them when the product needs them.
 */
export const auth = betterAuth({
	secret: process.env.BETTER_AUTH_SECRET,
	baseURL: process.env.BETTER_AUTH_URL,
	database: drizzleAdapter(lazyDb, { provider: "pg", schema }),
	emailAndPassword: { enabled: true },
	databaseHooks: {
		user: {
			create: {
				// Every account starts with its own organization, so every
				// tenant row has an org_id from the first request.
				after: async (user) => {
					await createPersonalOrg(getDb(), user.id, user.name);
				},
			},
		},
	},
	plugins: [tanstackStartCookies()],
});
