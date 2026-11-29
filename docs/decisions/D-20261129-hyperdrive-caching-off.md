# D-20261129-hyperdrive-caching-off Hyperdrive query caching stays off everywhere (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: Hyperdrive's query cache serves reads up to a minute old. This can make sign-in see a password from before a reset and an email as still unconfirmed.
Decision: Create every Hyperdrive config with `--caching-disabled true`. The Deploy workflow reads the config and refuses to deploy while caching is on.
Consequences: Every read goes to Postgres; keep the Worker next to the database (`placement` in wrangler.jsonc).
