# App structure

## Worker entry

`src/server.ts` wraps every request: Sentry (when `SENTRY_DSN` is set), the language middleware (Paraglide), one database client for the request (`withRequestDb`), a log line per request (route pattern, status, time) and security headers. Then TanStack Start answers.

## Routes and API

Pages are TanStack file routes in `src/routes/`. `src/routes/api/v1/$.ts` loads the Hono API (`src/server/api/app.ts`) on the first API call and `src/routes/api/auth/$.ts` loads Better Auth, so neither weighs on page rendering. API routes: `GET /health`, `GET|POST /notes`, `POST /summaries`; the OpenAPI document is at `/api/v1/openapi.json`.

## Errors

A sentence for people is an `AppError` with a status and a stable code (`src/lib/app-error.ts`); `apiErrorHandler` turns it into `{ code, error }`. Anything else is logged by class name and route and answered with a generic 500.

## Interface text

`messages/en-US.json` and `messages/es-419.json`, compiled into `src/paraglide` (`docs/i18n.md`). The language comes from the `PARAGLIDE_LOCALE` cookie, then the browser's languages, then English.
