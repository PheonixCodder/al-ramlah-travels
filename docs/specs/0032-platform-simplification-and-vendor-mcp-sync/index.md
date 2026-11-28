# 0032. Platform Simplification, Direct Booking Ledger & Multi-Vendor MCP Sync

**Date**: 2026-11-28
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../../scope/scope.md) Feature #56 (Slice 52)
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-DOM-05`, `CONST-DOM-07`, `CONST-DOM-08`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-06`, `CONST-SEC-07`, `CONST-OMNI-01`, `CONST-OMNI-02`, `CONST-OMNI-03`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-UI-01`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- **Workstream W1 (Foundation — Governance `OD-12`, MCP Configs, Drizzle Schema & Migration `0007`, Full Bloat Deletion)**: `web/docs/audit/OWNER_DECISIONS.md`, `web/docs/CONSTITUTION.md`, `web/docs/specs/0032-platform-simplification-and-vendor-mcp-sync/*`, `.mcp.json`, `web/.mcp.json`, `.gemini/settings.json`, `.agents/plugins/al-ramlah-workspace/*`, `web/lib/phone.ts`, `web/lib/domain/index.ts`, `web/lib/validations/index.ts`, `web/lib/env.ts`, `web/db/schema/*`, `web/db/seed.ts`, `web/drizzle/0007_platform_simplification_and_vendor_sync.sql`, `web/drizzle/meta/_journal.json`, `web/trigger/*`, `web/lib/trigger/*`, `web/trigger.config.ts`, `web/app/api/health/route.ts`, `web/components/admin/settings/*`, `web/scripts/purge-all-demo-data.ts`, `web/tests/setup/hermetic-env.ts`, `web/tests/e2e/helpers/*`, and obsolete asset/WhatsApp/Gotenberg deletions
- **Workstream W2 (3x Sibling Vendor MCP Upgrades)**: `C:\dev\upsky-mcp`, `C:\dev\saer-mcp`, `C:\dev\tfctours-mcp` (`al-ramlah-vendor-sync/v2` + `*_push_alramlah`)
- **Workstream W3–W5 (Vendor Sync Engine, Image-Free Storefront, `/group-tickets`, Direct Ledger & Pure Core 5 Social Hub)**: `web/lib/domain/vendor-sync.ts`, `web/lib/validations/{application,quote,catalog,social-scheduler,vendor-sync}.ts`, `web/app/actions/{applications,quotes,pilgrim-documents,groups,catalog,command-lookup,social-scheduler,vendor-sync}.ts`, `web/app/api/admin/vendor-sync/route.ts`, `web/scripts/sync-vendors.ts`, `web/lib/seo/*`, `web/app/sitemap.ts`, `web/public/llms.txt`, `web/app/(public)/**`, `web/components/public/**`, `web/components/seo/**`, `web/app/admin/(dashboard)/**`, `web/components/admin/**`, `web/components/layout/**`
- **Workstream W6 (Test Suite & E2E Reconciliation)**: `web/tests/**`
- **Orchestrator Only (Post-Build Rollups)**: `AGENTS.md`, `web/AGENTS.md`, `web/db/AGENTS.md`, `web/trigger/AGENTS.md`, `web/app/admin/AGENTS.md`, `web/components/AGENTS.md`, `web/docs/INDEX.md`, `web/docs/scope/scope.md`, `web/package.json`
**UI Surface Mode**: Operate & Persuade

---

## Summary

Al Ramlah Travels previously accumulated heavy maintenance debt across an Oracle Gotenberg Chromium microservice, automated 4K poster/quotation PDF generators, an in-app WhatsApp Cloud API CRM / Linked-Device / Outreach subsystem, and an intermediate `application_quotes` table. Spec 0032 executes `OD-12` to purge those unused pipelines completely while preserving the Core 5 Social Scheduler, Resend transactional email, and pure `wa.me` deep links. In their place, it attaches payment and commercial pricing columns directly onto `applications`, introduces standalone `group_tickets` inventory (`umrah`, `ksa_one_way`, `uae_one_way`, `gulf_other`, `uk_other`), adds `quint` and `child_without_bed` pricing on Umrah group packages, and builds a structured multi-vendor MCP sync and staging schema (`upsky_mcp`, `saer_mcp`, `tfc_mcp`) with configurable retail markups.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a **Super Admin**, I want automated and manual vendor sync (`UpSky`, `SAER.PK`, `TFC`) staged in `vendor_sync_items` with configurable per-vendor Umrah/Ticket markup rules and `super_admin`-only wholesale net cost visibility so I can publish packages and group tickets rapidly with zero Gotenberg flyer re-rendering overhead.
- As **Operations Staff (`staff`)**, I want to manage lead pricing, approved totals, `deposit_required_pkr`, `amount_paid_pkr`, payments, and ticket/package seat allocations directly on `applications` and `group_tickets` without juggling multi-version quote rows or unredacted wholesale costs.
- As a **Pilgrim**, I want fast access to transparent fixed-rate `group_packages` (including `quint` and `child_without_bed` options and `land_only` vs `with_flight` modes) and standalone `group_tickets`, plus clean `wa.me` concierge links and token-gated `/voucher/[token]` & `/documents/[token]` flows.

**Acceptance criteria**:
- **AC-1 (Governance & Multi-Harness MCP Parity)**: `OWNER_DECISIONS.md` (`OD-12`), `CONSTITUTION.md`, and `Spec 0032` shall be ratified, and `.mcp.json`, `web/.mcp.json`, `.gemini/settings.json`, and `.agents/plugins/al-ramlah-workspace/mcp_config.json` shall mount `upsky`, `saer`, and `tfctours` using portable relative paths (`node` + `../` or `../../`), passing `npm run cdd:check` Gate 3 with zero Windows drive paths.
- **AC-2 (Obsolete Infrastructure & CRM Purge)**: `scripts/oracle-gotenberg`, `web/scripts/oracle-gotenberg`, `web/lib/{posters,whatsapp,bridges}`, `web/lib/ai/{extract-packages,quoting-copilot}.ts`, `web/app/api/webhooks/whatsapp`, deleted admin routes/components/skills/actions/Trigger tasks, and corresponding dead tests shall be deleted cleanly after preserving `PhoneNormalizationResult` and `normalizePakistaniPhone` inside `web/lib/phone.ts` (re-exported from `web/lib/domain/index.ts`).
- **AC-3 (Migration `0007` & Simplified Schema)**: Migration `0007_platform_simplification_and_vendor_sync.sql` (registered in `web/drizzle/meta/_journal.json`) shall cleanly apply on top of `0006`, drop all 17 obsolete tables (`whatsapp_*`, `supplier_flyers*`, `post_assets`, `marketing_channels`, `daily_post_distributions`, `outreach_*`, `application_quotes`) and 16 unused enums, extend `room_type` (`quint`), `application_source` (`group_ticket`), and `builder_preset_mode` (`group_ticket`), upgrade `suppliers`, create `vendor_sync_items` and `group_tickets`, update `group_packages`, `group_departures`, `applications`, `application_payments`, and `scheduled_posts`, and enforce all new SQL `CHECK` constraints and indexes without duplicate single-column indexes.
- **AC-4 (Idempotent Vendor & Group Ticket Seed)**: `web/db/seed.ts` shall run twice back-to-back idempotently on `.env.audit` (`127.0.0.1:54329`), seeding `UpSky Group of Travels` (`upsky_mcp`), `SAER.PK` (`saer_mcp`), and `The Flight Centre` (`tfc_mcp`) in `suppliers` alongside updated `group_packages` (without dropped poster/banner columns) and valid sample `group_tickets`.
- **AC-5 (Lean Trigger Workers, Cron Schedules & Env/Health Readiness)**: `web/trigger/queues.ts` shall retain strictly `socialPublishQueue` and `scheduledMaintenanceQueue`; `schedules.task.ts` SLA monitoring and `60`-day/`24`-month/`6`-year PII retention purge shall operate directly on `applications`, `application_payments`, `group_departures`, and `group_tickets`; `web/lib/env.ts` shall drop `GOTENBERG_*` & production `META_APP_SECRET` requirements and accept optional `VENDOR_SYNC_TOKEN` (`min(24)`); and `GET /api/health?deep=1` + `components/admin/settings/*` shall drop Gotenberg/WhatsApp health blocks and expose `vendorSyncTokenConfigured` + `vendor_sync` health (`8` subsystems).
- **AC-6 (Direct Booking Financial Ledger & Voucher Unlock)**: Applications Server Actions and UI shall manage `agreed_total_pkr`, `deposit_required_pkr`, `amount_paid_pkr`, `payment_status`, and direct `application_payments` ledger entries without `application_quotes`, preserving `SELECT ... FOR UPDATE` atomic seat deduction on `approved` (`group_departures` and `group_tickets`) and strict `approved` + verified payment unlock on `/voucher/[token]` and `/documents/[token]`.
- **AC-7 (Multi-Vendor MCP Sync Staging & Retail Markup Engine)**: Vendor sync actions/endpoints (`VENDOR_SYNC_TOKEN` or `super_admin` session) shall stage vendor packages and group tickets into `vendor_sync_items` deduplicated by `(supplier_id, vendor_external_ref)`, respect `upsky_commission_deduction_pkr`, apply per-vendor fixed PKR or percent markups without lifting `0` ("On Request") tiers, and support one-click publish/dismiss and optional `auto_update_published_on_sync`.
- **AC-8 (Group Tickets Catalog & Storefront Flows)**: Admins shall manage `group_tickets` across sectors/categories (`umrah`, `ksa_one_way`, `uae_one_way`, `gulf_other`, `uk_other`), and public pilgrims shall browse live Group Tickets and `group_packages` (`with_flight | land_only`, `sharing/quint/quad/triple/double`, `child_without_bed`) and submit reservations cleanly.
- **AC-9 (Staff Wholesale Cost Redaction & Public DTO Isolation)**: Non-`super_admin` (`staff`) sessions and public SSR/JSON-LD DTOs shall receive zero vendor wholesale net figures (`net*`, `supplierNetCostPkr`) or internal margin fields (`commissionPkr`, `markupValue`, `internalAdminNotes`) per `CONST-SEC-04` and `CONST-SEO-03`.
- **AC-10 (Quality, Lint, Typecheck & Hermetic Verification Gates)**: `npm run cdd:check` (`7/7`), strict TypeScript (`0` `any`, `@ts-ignore`, `@ts-expect-error`, `eslint-disable`), ESLint, Prettier, `ui:lint`, and hermetic `.env.audit` tests shall pass across all updated layers.

---

## Decision & Implementation Skills

**Chosen option**: **Option A (`OD-12`)** — Purge Gotenberg/WhatsApp CRM bloat, migrate financial columns directly onto `applications`, introduce `group_tickets` and `vendor_sync_items`, and mount `upsky`, `saer`, and `tfc` MCP servers.  
**Implementation skills**: `better-auth-best-practices`, `shadcn`, `impeccable`, `hallmark`, `trigger-authoring-tasks`, `check`, `test`, `sync`.

---

## Value Sourcing

| Action / Surface | Value produced / displayed | Source |
|---|---|---|
| `suppliers` (`vendor_adapter`, markups) | Vendor sync adapter, default markups & UpSky deduction | Seeded (`upsky_mcp`, `saer_mcp`, `tfc_mcp`) + `super_admin` Settings CRUD (`db/schema/suppliers.ts`) |
| `vendor_sync_items` | Staged vendor packages & tickets awaiting publish/dismiss | Multi-vendor MCP ingestion / `POST /api/admin/vendor-sync` (`VENDOR_SYNC_TOKEN` or `super_admin`) |
| `group_packages` (`package_mode`, `quint`, `net_*`) | Retail fixed PKR occupancy rates & `super_admin`-only net costs | `group_packages` table + `group_departures` batch overrides (`db/schema/packages.ts`) |
| `group_tickets` | Standalone round-trip / one-way seat inventory & PKR pricing | `group_tickets` table (`db/schema/packages.ts`, seeded rolling PKT flights) |
| `applications` direct financials & `application_payments` | `agreed_total_pkr`, `deposit_required_pkr`, `amount_paid_pkr`, `payment_status` | Admin booking worksheet + append-only `application_payments` ledger (`db/schema/applications.ts`) |
| `/api/health?deep=1` (`vendorSyncTokenConfigured`) | Safe boolean configuration readiness (`true | false`) | `Boolean(process.env.VENDOR_SYNC_TOKEN?.trim())` in `web/app/api/health/route.ts` |

---

## Build Plan

- **Milestone 1 (`W1` — Foundation: Governance `OD-12`, MCP Configs, Drizzle Schema & `0007` Migration, Bloat Deletion)**: Ratify `OD-12` + `Spec 0032`, update MCP harness configs, preserve `normalizePakistaniPhone` in `lib/phone.ts`, overhaul Drizzle schemas + `0007` SQL + `seed.ts`, delete obsolete Gotenberg/WhatsApp CRM/poster/outreach infrastructure/tests/skills, clean Trigger/Env/Health/Settings/Purge helpers, and pass `npm run cdd:check` (`satisfies AC-1..AC-5, AC-10`).
- **Milestone 2 (`W2` — Direct Booking Ledger, Group Tickets & Vendor Sync API/Actions)**: Update `applications.ts`, `groups.ts`, `catalog.ts`, `command-lookup.ts`, `public-queries.ts`, validations, and add `/api/vendor-sync` bearer route (`satisfies AC-6..AC-9`).
- **Milestone 3 (`W3` — Admin Workbench & Public Storefront)**: Upgrade Desk, Catalog, Studio/Vendor Sync staging UI, Settings (no WA/Gotenberg tabs), and public Group Tickets / Umrah package views (`satisfies AC-6..AC-10`).
- **Milestone 4 (`W4` — Hermetic Test & E2E Suite Reconciliation)**: Reconcile unit, integration, SEO, and Playwright suites against `0007` schema, direct ledger, `group_tickets`, and vendor sync on `.env.audit` (`satisfies AC-1..AC-10`).

---

## Verification & Traceability Matrix

| AC | Target Surface / Symbol | Verification Method / Suite | Status |
|---|---|---|---|
| **AC-1** | `OWNER_DECISIONS.md`, `CONSTITUTION.md`, `.mcp.json`, `web/.mcp.json`, `.gemini/settings.json`, `mcp_config.json` | `npm run cdd:check` (`7/7` Gates) + `8/8` Gates across all 3 MCP repos | Verified (`PASS`) |
| **AC-2** | Deleted dirs/files/skills + `lib/phone.ts` + `lib/domain/index.ts` | `tests/unit/dead-code-and-bloat-purge.test.ts` + Typecheck | Verified (`PASS`) |
| **AC-3** | `db/schema/*`, `drizzle/0007_*.sql`, `drizzle/meta/_journal.json` | Schema static/contract assertions (`tests/w3/f-plat/db-schema-migrations-and-seed.test.ts`; CI PG runs live SQL) | Verified (Static `PASS`; local Docker PG offline) |
| **AC-4** | `db/seed.ts` | Typecheck + seed contract validation (CI PG runs `2×` `db:seed`) | Verified (Static `PASS`; local Docker PG offline) |
| **AC-5** | `trigger/*`, `lib/env.ts`, `app/api/health/route.ts`, `components/admin/settings/*` | `tests/trigger-v4-and-schedules.test.ts` + `tests/w3/f-plat/env-validation.test.ts` | Verified (`PASS`) |
| **AC-6** | `applications`, `application_payments`, `/voucher/[token]`, `/documents/[token]` | `tests/w3/f-desk/*`, `tests/w3/f-pub/*`, `tests/unit/pilgrim-documents-domain.test.ts` | Verified (`PASS`) |
| **AC-7** | `vendor_sync_items`, `suppliers`, `/api/admin/vendor-sync`, `lib/domain/vendor-sync.ts` | `tests/unit/vendor-sync-engine.test.ts` + 3x MCP `v2` test suites (`83/83` PASS) | Verified (`PASS`) |
| **AC-8** | `group_tickets`, `/group-tickets`, & image-free `group_packages` (`with_flight`, `land_only`, `quint`) | `tests/unit/image-free-packages-and-tickets.test.tsx` + `tests/seo/gate-b-seo-invariants.test.ts` | Verified (`PASS`) |
| **AC-9** | `staff` cost redaction & public DTO SAR/net stripping | `tests/unit/vendor-sync-engine.test.ts` + `tests/seo/gate-b-seo-invariants.test.ts` | Verified (`PASS`) |
| **AC-10** | Full repo quality gates (`cdd:check`, `ui:lint`, `typecheck`, `lint`, hermetic tests, `build`) | `cdd:check` (`7/7`), `ui:lint` (`0 FAIL, 0 WARN`), `tsc` (`0` errors), `lint` (`0` errors), `392/392` non-DB tests, `next build` (`49/49` routes) | Verified (`PASS`) |
