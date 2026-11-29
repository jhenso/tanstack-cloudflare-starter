# AI

- Routing table: `DEFAULT_ROUTES` in `src/server/ai/tasks.ts`; `AI_ROUTES` overrides per environment.
- Calls: `generateForTask` in `src/server/ai/run.ts` returns a Zod-checked object, logs task, model, effort, tokens and time (never content) and answers 503 when no key is set or the call fails.
- Gateway: set `AI_GATEWAY_URL` (and `AI_GATEWAY_TOKEN` for an authenticated gateway) to send calls through Cloudflare AI Gateway; it is told never to keep bodies.
- Tasks: `text.summarize` (Haiku, low effort) behind `POST /api/v1/summaries`; `text.draft` (Sonnet) is reserved as the drafting pattern.
- Prompts: `docs/ai-prompts.md`.
