# D-20261129-bundle-budget Browser bundle budget checked in CI (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: Pages get slow a few kilobytes at a time, and nobody notices one PR's share.
Decision: After the build, `pnpm bundle:budget` measures the gzipped JS and CSS (src/tools/bundle-budget/budget.ts). It fails over the limits, and a pull request fails when it grows a size more than 2 kB over main's last build, which CI keeps in its cache. Main's own run only reports, since each merged PR was already judged.
Consequences: Growth past a limit needs the limit raised in the same PR with the reason.
