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
