# Before and after screenshots

A PR that changes what a page looks like shows it, before and after, at desktop and phone width.

1. On main: `pnpm demo:setup` once, `pnpm dev`, then `pnpm screens --label before`.
2. On your branch: `pnpm screens --label after`.
3. Attach the matching files from `.cache/screens/before/` and `.cache/screens/after/` to the PR description, side by side.

`pnpm screens` signs in as the demo account and takes every page listed in `src/tools/screens/run.ts`; add a row there for each new page. Use only made-up data in screenshots, never real people's.
