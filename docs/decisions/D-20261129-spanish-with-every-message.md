# D-20261129-spanish-with-every-message Interface text in message files, Spanish with every English message (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: Text added in English only piles up untranslated, and strings in components cannot be translated at all.
Decision: Interface text lives in messages/en-US.json and is shown with `m.key()` (Paraglide). Every new or changed English message gets its Spanish (es-419) draft in the same PR; `pnpm test` fails otherwise. Keys stay sorted so parallel PRs merge cleanly.
Consequences: Drop Spanish from project.inlang/settings.json if the product will never need it; the test follows the locales listed there.
