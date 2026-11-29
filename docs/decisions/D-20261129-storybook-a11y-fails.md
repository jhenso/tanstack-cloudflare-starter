# D-20261129-storybook-a11y-fails Every component story passes axe, light and dark (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: Accessibility problems are cheapest to fix in the component, before they spread to every page.
Decision: Each component in src/components ships with stories for its variants and states. CI builds Storybook and runs every story through axe (WCAG 2.2 A and AA) in light and dark (`pnpm storybook:a11y`); any violation fails the run. It runs as its own job, only when components, styles or messages change.
Consequences: Turning a rule off for a story needs a reason in the story's `parameters.a11y`.
