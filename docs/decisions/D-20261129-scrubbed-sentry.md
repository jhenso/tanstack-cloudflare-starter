# D-20261129-scrubbed-sentry Error reports to Sentry, scrubbed, server only (2026-11-29)
Status: Accepted. Decided by: starter default. Landed in: initial commit.
Context: Errors need stack traces and grouping, but an error message or request can carry user data.
Decision: @sentry/cloudflare wraps the Worker when SENTRY_DSN is set. Events are rebuilt from an allow-list: route pattern, method, cf-ray, stack frames without variables or source lines, and the message with anything that could be user data masked (src/server/observability/sentry.ts). No browser SDK, breadcrumbs, request bodies, users or tracing. Logs go through `logEvent`, which only keeps ids, numbers and short codes.
Consequences: A report shows where and what kind of error, rarely the values; reproduce from the route and the build id.
