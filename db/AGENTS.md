# Database, Schema & Seed (`db`)

## Overview

Dual-driver PostgreSQL 16 data layer (`db/index.ts`), Drizzle ORM definitions (`35` `pgTable` tables, `40` `pgEnum` enums, `23` SQL `check()` constraints across `9` schema modules in `db/schema/`), ordered SQL migrations (`drizzle/`), idempotent bootstrap seeding (`seed.ts`), and hermetic audit DB guards.

## Key files

| File | Owns |
|---|---|
| [index.ts](./index.ts) | `db`, `createDatabaseClient()`, `isNeonServerlessUrl()`, `withTransaction()` |
| [migrate.ts](./migrate.ts) & [seed.ts](./seed.ts) | Dual-driver migration runner & idempotent initial data bootstrap (`upsky`, `saer`, `tfc` + `group_tickets`) |
| [schema/index.ts](./schema/index.ts) | Barrel exporting all 9 schema modules (`35` tables, `40` enums, `23` checks) |
| [schema/applications.ts](./schema/applications.ts) | `applications` (direct financials + `groupTicketId`), hotel stays, transport segments, `application_payments`, `application_travellers`, `application_documents` |
| [schema/audit-logs.ts](./schema/audit-logs.ts) | Immutable `audit_logs` & Postgres-backed `rate_limit_buckets` |
| [schema/packages.ts](./schema/packages.ts) | `group_packages` (`packageMode`, `quint`, `net_*`), `group_departures`, `group_tickets`, `hajj_packages` |
| [schema/suppliers.ts](./schema/suppliers.ts) | `suppliers` (`vendorAdapter` `upsky_mcp` \| `saer_mcp` \| `tfc_mcp` \| `manual`, markups) & `vendor_sync_items` |
| [0002_production_hardening_foundation.sql](../drizzle/0002_production_hardening_foundation.sql) | `trg_audit_logs_immutable` trigger, `deposit_paid`, `revision_requested`, `17` checks |
| [0003_seo_lead_attribution.sql](../drizzle/0003_seo_lead_attribution.sql) | 7 first-touch UTM/landing/referrer attribution columns on leads & messages |
| [0004_pilgrim_document_portal.sql](../drizzle/0004_pilgrim_document_portal.sql) | `application_travellers`, `application_documents`, `document_portal_token_*`, and `5` document/traveller checks |
| [0005_hero_slides_video_url.sql](../drizzle/0005_hero_slides_video_url.sql) | Nullable `hero_slides.video_url` and `chk_hero_slides_non_empty_video_url` |
| [0007_platform_simplification_and_vendor_sync.sql](../drizzle/0007_platform_simplification_and_vendor_sync.sql) | Drops `17` obsolete tables/`16` unused enums; adds `group_tickets`, `vendor_sync_items`, `quint`, direct `applications` financials (`OD-12`) |
| [_guard.ts](../scripts/_guard.ts) & [audit-guard.ts](../tests/helpers/audit-guard.ts) | Host allowlist blocking live `neon.tech` during seeds, scripts & tests |

## Commands (run inside `web/`)

```bash
npm run db:generate   # Generate Drizzle SQL migrations from db/schema/*
npm run db:migrate    # Apply pending migrations to guarded DB target
npm run db:seed       # Run idempotent seed (requires .env.audit or local target)
npm run db:backup     # Logical backup helper
```

## Conventions

- **Dual-Driver Transactions ([index.ts](./index.ts))**: `isNeonServerlessUrl()` routes `.neon.tech` URLs to `@neondatabase/serverless` (`NeonPool` + `ws`) and local/Docker/CI URLs to `pg.Pool` (`node-postgres`). Use `withTransaction(fn)` for real SQL `BEGIN ... COMMIT / ROLLBACK` across both drivers; verify Drizzle APIs against [services/drizzle-orm](../../services/drizzle-orm/).
- **Atomic Group Package & Ticket Seat Holds (`T-022`, `OD-12`)**: Confirming a group departure or standalone `group_tickets` booking on `approved` status (`actions/applications.ts`, `actions/groups.ts`) must lock `group_departures` / `group_tickets` via `SELECT ... FOR UPDATE` inside `withTransaction()` and check `bookedSeats + (adults + children) <= totalSeats` (`Infants` occupy `0` beds/seats).
- **Direct Application Financials & Immutable Logs (`OD-03`, `OD-12`)**: `agreed_total_pkr`, `deposit_required_pkr`, `amount_paid_pkr`, `payment_status`, `supplier_net_cost_pkr`, and `commission_pkr` live directly on `applications`. `application_payments` enforces `onDelete: "restrict"` on `applicationId` plus `amountPkr > 0` to gate `/voucher/[token]` (`OD-04`). `trg_audit_logs_immutable` raises SQLSTATE `55000` on any `UPDATE`/`DELETE` against `audit_logs`.

## Gotchas

- **Hermetic Audit DB Safety**: NEVER point `npm test`, `npm run test:e2e`, `db:migrate`, or `db:seed` at `web/.env` (`neon.tech`). [tests/helpers/audit-guard.ts](../tests/helpers/audit-guard.ts) (`assertAuditSafeEnvironment()`) and [scripts/_guard.ts](../scripts/_guard.ts) (`resolveGuardedScriptDatabaseUrl()`) hard-abort on non-loopback or `.neon.tech` URLs; always target `.env.audit` (`127.0.0.1:54329/alramlah_audit`).
- **Idempotent Seed Discipline**: Re-running `npm run db:seed` twice back-to-back must produce zero constraint failures or duplicate rows (`ibanVerified: false`, `mustChangePassword: true` on seeded admin; production requires `ADMIN_BOOTSTRAP_PASSWORD >= 12` chars; `suppliers` seeds `upsky`, `saer`, and `tfc` idempotently on `slug`).
- **Attribution & Public Projection Parity**: Adding wholesale SAR or vendor net columns (`netSharingPkr`, `netQuintPkr`, `netAdultPkr`, etc.) to catalog, package, or ticket schemas requires updating [public-queries.ts](../lib/seo/public-queries.ts) so public DTOs never serialize supplier wholesale rates.

## Related specs

- [Spec 0002 — Data Model](../docs/specs/0002-data-model.md)
- [Spec 0024 — Production Readiness Audit & Hardening](../docs/specs/0024-production-readiness-audit-and-hardening.md)
- [Spec 0025 — Public Site SEO Readiness](../docs/specs/0025-public-site-seo-readiness.md)
- [Spec 0029 — Pilgrim Document Upload Portal and Staff Verification](../docs/specs/0029-pilgrim-document-upload-portal/index.md)
- [Spec 0030 · Hybrid Hero Video and Admin Media Uploader](../docs/specs/0030-hybrid-hero-video-and-uploader/index.md)
- [Spec 0031 · End-to-End Umrah Package Lifecycle & Storefront Redesign](../docs/specs/0031-umrah-package-lifecycle-and-storefront-redesign/index.md)
- [Spec 0032 · Platform Simplification, Direct Booking Ledger & Multi-Vendor MCP Sync](../docs/specs/0032-platform-simplification-and-vendor-mcp-sync/index.md)
