# D-20261129-one-file-per-decision One file per decision, rules for agents in AGENTS.md (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: A single decision log or changelog file conflicts on nearly every parallel pull request, and coding agents each read a different rules file.
Decision: Each decision is its own file, docs/decisions/D-YYYYMMDD-short-slug.md, cited by that ID. The rules for every coding agent live in AGENTS.md; CLAUDE.md only points to it. Every change updates the docs in the same PR.
Consequences: `pnpm test` fails on a malformed decision file or a cited ID with no file.
