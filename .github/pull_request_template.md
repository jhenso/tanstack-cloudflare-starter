## What and why

<!-- One or two sentences. Link the decision file if this makes one. -->

## Screenshots

<!-- Before and after, desktop and phone, for anything that changes a page (docs/screenshots.md). Delete this section otherwise. -->

## Docs

<!-- See "Docs with every change" in AGENTS.md. Tick what applies. -->

- [ ] Decision file in `docs/decisions/`
- [ ] Area file in `docs/architecture/`
- [ ] Env vars in `docs/local-setup.md` and `.env.example`
- [ ] Row in `docs/privacy-and-data.md`
- [ ] Internal only, no docs change needed

## Checks

- [ ] `pnpm typecheck`, `pnpm exec biome check . --error-on-warnings`, `pnpm knip`, `pnpm test` and `pnpm build` pass
- [ ] `pnpm test:db` passes (queries, row-level security or migrations changed)
