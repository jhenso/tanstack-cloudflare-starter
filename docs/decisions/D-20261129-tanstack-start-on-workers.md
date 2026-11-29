# D-20261129-tanstack-start-on-workers TanStack Start on Cloudflare Workers, Postgres on Neon (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: The app needs server rendering, typed routes, background work and a cheap global host, with a real relational database.
Decision: TanStack Start (React) built with Vite and the Cloudflare plugin, deployed as one Worker. Postgres on Neon, reached through Hyperdrive in staging and production and through DATABASE_URL locally. Drizzle for schema and migrations, Better Auth for sign-in.
Consequences: Bindings come from `cloudflare:workers` and `worker-configuration.d.ts` (`pnpm cf-typegen`). A Worker may not share a database connection between requests, so each request opens its own client (src/server/db/client.ts). Changing the stack or the host updates docs/architecture.md first.
