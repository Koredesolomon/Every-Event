# EveryEvent Platform

Subscription platform for church events: registration, payment, QR tickets, check-in and reporting by church, zone and district. Supports both free and paid events.

This is a standalone product with its own code base, database and hosting. It does not depend on the earlier WordPress plugin (a prototype that lives separately in `../EveryEvent`). The plugin's rules and test suites are kept only as a specification.

## Status

Planning. No application code yet. The first build is deliberately narrow: free and manual-paid event loop, QR check-in, and church/zone/district reports, piloted with real events. See `docs/decisions.md` (D4, D5) for the build order and the pass/fail gate before widening it.

## Documents

| File | What it is |
|---|---|
| `docs/decisions.md` | Open and made decisions, including tech stack (D6). Read first. |
| `docs/EveryEvent-Product-Guide-v2.pdf` | Full feature and technical reference for the product. |

The `.html` file is the editable source of the PDF.
## Planned layout

```
apps/       web app and API (stack to be chosen)
packages/   shared code
docs/       guides, decisions
```

## Rules to reimplement

Rules specified by the prototype in `../EveryEvent/everyevent`: event status machine, free/paid lock, scoped permissions, registration in one locked transaction, group registration, capacity under load, CSV export safety. Its checks serve as acceptance tests to rewrite for the new stack: 102 event and permission checks, 81 registration checks, and the 50-parallel capacity race (re-run on PostgreSQL).

## Deploying to Vercel

`vercel.json` defines two services in one project: `web` (public, everything) and `api` (public under `/api`).
The web server calls the API through a binding, which sets `API_URL`; do not set it yourself.

Set these project environment variables:

- `DATABASE_URL`: hosted Postgres, using its pooled connection string
- `APP_DATABASE_URL`: the same database as a user limited to reading and writing rows (no `CREATE`, `ALTER` or `DROP`). The API uses it when set
- `SMTP_URL`, `MAIL_FROM`, `SUPPORT_EMAIL`: a real email provider
- `WEB_ORIGIN`: the public address of the site, used in email links
- `ENABLE_EXPERIMENTAL_COREPACK=1`: so Vercel uses the pnpm version in `package.json`

Apply database migrations yourself before the first deploy and after schema changes:
`DATABASE_URL=... pnpm --filter @everyevent/db migrate`

Not yet covered: scheduled messages and reminders rely on a timer that does not run reliably on serverless functions.
