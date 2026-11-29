# Privacy and data

What personal data the app stores or sends anywhere. Add a row in the same PR as any new kind.

| Data | Where it is kept | Who else receives it | Why |
| --- | --- | --- | --- |
| Name, email, password hash | Postgres (`user`, `account`) | Nobody | Sign-in |
| Session id, IP address, user agent | Postgres (`session`) | Nobody | Keeping people signed in |
| Notes text | Postgres (`notes`), scoped to the org | Nobody | The example feature |
| Text sent to Summarize | Not kept | Anthropic (and AI Gateway metadata, never the body) | The example AI feature |
| Error class, route, stack position | Not kept by the app | Sentry (scrubbed, D-20261129-scrubbed-sentry) | Fixing errors |

Logs (Workers Logs) carry ids, counts, route patterns and error class names only.
