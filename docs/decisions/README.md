# Decision log

One file per decision that shapes the product or the code. Each entry says what was decided, why, and where it landed. When a decision is replaced, keep the old file, mark it **Superseded** and link the new one. Add the file in the same PR that makes the decision.

Status values: **Accepted** (in force), **Superseded**, **Open** (decided in principle, not built).

## Adding a decision

Add a new file; never append to another file. Two PRs that each add a file never conflict, so nobody rebases for the log.

- File name: `D-YYYYMMDD-short-slug.md`, the date you write it plus a few words, for example `D-20261027-weekly-plan-export.md`. The file name without `.md` is the decision's ID: cite it as `D-20261027-weekly-plan-export` in code comments, commits and PRs.
- Do not number decisions: numbers clash between parallel PRs.
- If the date and slug are already taken, choose another slug. `pnpm test` fails on a broken file name, heading or status line, and on a cited decision ID with no file.

Format:

```
# D-20261027-weekly-plan-export Weekly plans export to PDF (2026-10-27)
Status: Accepted. Decided by: <person>. Landed in: #12.
Context: one or two sentences.
Decision: what we do.
Consequences: what follows, what to watch.
```

The first line is `# <ID> <Title> (<date>)`, and the date matches the one in the ID. "Landed in" can say "this branch" until the PR has a number.

## Reading the log

Files sort oldest first (`ls docs/decisions`). Search with `grep -rl "Hyperdrive" docs/decisions`, or read the whole log with `cat docs/decisions/D-*.md`.
