# D-20261129-versioned-api A versioned public API at /api/v1 with OpenAPI (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: Mobile clients, webhooks and partners need a stable contract that pages do not.
Decision: Hono with @hono/zod-openapi mounted at /api/v1 (src/server/api/app.ts), documented at /api/v1/openapi.json. Errors written for people extend AppError and every sub-app uses `onError(apiErrorHandler())`, so replies carry a stable `code` and a translated `error` sentence. Browser writes must come from the app's own origin. Pages may call it or use server functions; both call the same domain code in src/server/core.
Consequences: A breaking change goes to /api/v2; v1 keeps working.
