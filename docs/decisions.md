# Decisions

EveryEvent is a standalone product, independent of the earlier WordPress plugin. The plugin was a prototype; its rules and tests are kept only as a specification.

| # | Decision | Status | Current answer |
|---|---|---|---|
| D1 | Customer | Recommended | Organisation account at any level; sell first to zone, district and denomination organisers |
| D2 | Money flow | Recommended | Manual payment recording first, then the organiser's own Paystack keys; split payments only on demand; never collect and pay out |
| D3 | Pricing | Recommended | Flat fee, no ticket commission; set prices only after interviews and pilots |
| D4 | Build order | Recommended | Tickets, check-in, attendance and church reports before online payment. Free and paid events both exist from the first release (paid via manual payment recording) |
| D5 | Scope of the first build | Recommended | Build only the narrow first version (free and manual-paid event loop, QR check-in, church/zone/district reports) and pilot it with real events. Widen the build only if the pilot tests pass (willingness to pay at week 13) |
| D6 | Tech stack | Recommended | TypeScript end to end (builder's strongest language), pnpm + Turborepo monorepo. Database: PostgreSQL 16, managed, with point-in-time recovery; Drizzle ORM. API: NestJS on Fastify (`apps/api`). Web: Next.js + React (`apps/web`) for admin, server-rendered public pages and the offline-first check-in PWA. Zod shared validation (`packages/`). Jobs: BullMQ on Redis in a separate worker. Auth: a maintained TS library (e.g. Better Auth, verify first) with 2FA for owners and finance. Tests: Vitest and Playwright. Tenant isolation via Postgres row-level security; seat capacity via a locked transaction |
| D7 | Product name, domain, trademark | Open | Check availability of "EveryEvent" before investing in a brand |

Removed: D8 (keep the WordPress plugin after launch). It no longer applies because the product does not depend on the plugin.

## Hosting (under consideration)

A Hostinger VPS is acceptable for the pilot. Needs: nearest region to Lagos (check latency), at least 4 GB RAM, off-server backups with a tested restore, email through a transactional service (not from the VPS), and managed Postgres before taking online payments at scale.

## Needs checking before launch (not yet verified)

- Paystack platform terms for split payments and recurring billing
- Nigeria Data Protection Commission registration for processors of major importance: whether it applies, the window and the fees
- Current Tix Africa and Eventbrite fees; global church software such as Planning Center
- Hostinger regions, current and renewal pricing, and backup options
