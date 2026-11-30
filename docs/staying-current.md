# Staying current with the starter

This repo started from a template, and templates have no link back: improvements made upstream do not arrive by themselves. `.starter.json` records where the conventions come from (`upstream`), the upstream commit this repo last matched (`syncedTo`), and the files that carry them (`watch`).

`pnpm starter:drift` (needs `gh` signed in with read access to the upstream repo) lists every upstream commit since `syncedTo` that touched a watched file, with the files it touched. `--markdown` prints it as a checklist for an issue.

To catch up:

1. Run `pnpm starter:drift` and read each listed commit upstream.
2. Port what applies to this repo, in one PR, adapting product-specific parts. Skip what does not apply and say why in the PR.
3. Set `syncedTo` to the newest commit you went through.

Add a file to `watch` when it starts carrying a convention you want to follow (for example a new CI check).
