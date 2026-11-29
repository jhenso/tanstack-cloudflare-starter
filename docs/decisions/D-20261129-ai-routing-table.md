# D-20261129-ai-routing-table AI calls go through a task-to-model routing table (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: Models change often, and each task needs its own model, effort and output cap; feature code that names a model or imports a provider SDK spreads that choice everywhere.
Decision: Feature code calls `generateForTask({ task, ... })`; `DEFAULT_ROUTES` in src/server/ai/tasks.ts picks provider, model, effort and cap, and `AI_ROUTES` overrides it per environment without a code change. Claude routes set no temperature and send an explicit `effort`. Calls can go through Cloudflare AI Gateway (AI_GATEWAY_URL), which keeps metadata but never prompt or reply bodies. `ai` is pinned to an exact version; if `@ai-sdk/react` is added, keep `ai` equal to its pin (a test checks). Prompts follow docs/ai-prompts.md.
Consequences: Adding a provider means widening `ProviderName` and `getModel` only.
