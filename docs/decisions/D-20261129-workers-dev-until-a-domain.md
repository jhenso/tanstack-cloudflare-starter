# D-20261129-workers-dev-until-a-domain Staging answers on workers.dev, behind Access, until there is a domain (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: Every Worker can answer on a free <name>.<account>.workers.dev address, so a new project is reachable before a domain is bought. That address skips a zone's WAF and rules, and anyone can open it unless Cloudflare Access protects it.
Decision: Staging and production set `workers_dev: true` and `preview_urls: false` until the project has a domain, and staging's workers.dev address is behind Cloudflare Access (docs/go-live.md, step 4). Once a domain exists, each environment gets a custom-domain route and `workers_dev: false`, so nothing answers outside the zone.
Consequences: Before the domain, production is public on workers.dev with no zone protections; keep real users off it until the domain step is done.
