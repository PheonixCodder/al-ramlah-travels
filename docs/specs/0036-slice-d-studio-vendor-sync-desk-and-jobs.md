# 0036. Slice D Studio, Multi-Vendor MCP Sync, Admin Desk & Durable Jobs

**Date**: 2026-12-04
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #60
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-DOM-07`, `CONST-DOM-08`, `CONST-OMNI-03`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-06`, `CONST-SEC-08`, `CONST-SEO-03`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- `web/db/schema/{packages,social-scheduler}.ts`, `web/drizzle/0010_studio_curation_vendor_seats_and_social_locks.sql`, `web/drizzle/meta/*`
- `web/app/admin/(dashboard)/{studio,desk,messages,catalog,applications,settings}/page.tsx`, `web/next.config.ts`
- `web/components/admin/**`, `web/components/layout/{admin-topbar,command-palette}.tsx`
- `web/lib/domain/vendor-sync.ts`, `web/app/actions/{groups,vendor-sync,cms,command-lookup,quotes,social-scheduler}.ts`, `web/scripts/sync-vendors.ts`
- `web/lib/social/**`, `web/lib/trigger/publish-scheduled-post.ts`, `web/trigger/{publish-social-post,schedules}.task.ts`, `web/lib/security/mailer.ts`
- `web/tests/unit/slice-d-studio-vendor-desk-and-jobs.test.tsx`
**UI Surface Mode**: Operate

---

## Summary

Slice D completes the 4-phase audit remediation across Studio, Multi-Vendor MCP Sync, Admin Desk & Executive Dashboard, Core 5 Social Scheduler, and Trigger.dev durable jobs. It adds Migration `0010` (`is_curated_in_studio`, `has_custom_markup`, `vendor_reported_seats`, and `scheduled_posts.claimed_at` / `retry_count`), preserves `multiHotelOptions` and curated packages across Studio saves and MCP syncs, replaces `bookedSeats + seatsAvailable` inflation with upstream delta seat math, eliminates Operations Desk `LIMIT 200` active-dossier truncation, consolidates Contact Messages into `/admin/desk?tab=inquiries` with 1-click lead conversion, unifies `publish-scheduled-post.ts` with `publish-executor.ts` + sweeper finality, and hardens nightly PII retention, SLA monitoring, and automated Resend lifecycle emails.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Super Admin curating packages in Studio, I want editing a vendor-linked package to lazy-load and preserve its `multiHotelOptions` and protect my manual title, tier, markup, and `isActive` choices from subsequent MCP syncs while keeping physical airline seat capacity accurate.
- As an Operations Consultant, I want 100% of active pipeline dossiers visible on Operations Desk, all website Contact Messages consolidated in `/admin/desk?tab=inquiries` with a 1-click *Convert to Application* button, accurate `Cmd+K` conversions, and automatic Resend emails sent to pilgrims when quotes, approvals, vouchers, or cancellations occur.
- As a Marketing & Compliance Operator, I want scheduled Core 5 social posts to preserve multi-page Meta tokens and `_meta` disclosures without starving the sweeper on exhausted retries, and nightly retention crons to delete R2 passport scans safely before scrubbing DB pointers without purging long-stay pilgrims early.

**Acceptance criteria**:
- **AC-1**: Migration `0010` + Drizzle snapshots shall add `is_curated_in_studio`, `has_custom_markup`, `vendor_reported_seats`, and `scheduled_posts.claimed_at` / `retry_count`; `PackageBuilderSheet` + `groups.ts` shall lazy-load and preserve `multiHotelOptions` and stamp `isCuratedInStudio: true` / `hasCustomMarkup: true`; and `vendor-sync` shall protect curated packages, compute seat capacity via upstream `vendor_reported_seats` deltas (`computeSyncedTotalSeats`), update auto-published matrix packages in place without duplicates, preserve `land_only` `isActive`, read `upskyCommissionDeductionPkr` from DB, and skip `hasCustomMarkup` rows on supplier-wide markup recalculation.
- **AC-2**: `/admin/desk` shall load all active pipeline dossiers (`pending_quote`, `quoted`, `revision_requested`, `approved`) separately from bounded terminal rows with explicit DB error banners; Contact Messages shall consolidate into `/admin/desk?tab=inquiries` (redirecting `/admin/messages` and `/admin/catalog?tab=messages`, hiding Delete for `staff`, and adding `convertContactMessageToApplicationAction`); `Cmd+K` shall bill `childPricePkr`, initialize traveller slots, enforce ticket seat checks, derive `land_only`/`MED` routing, and redact `staff` wholesale notes; Executive Dashboard shall align cohort math, include `group_tickets`, fix `/admin/studio?tab=packages` links, clear `decisionAt`/`approvedAt` on reopen to `pending_quote`, mount `super_admin` `<ExportCsvButton>` on `/admin/applications`, paginate `/admin/settings` `audit_logs`, and hide short-term Masar inputs on the `long_term` visa card.
- **AC-3**: `publish-scheduled-post.ts` shall delegate payload construction, token refresh, and first-comment publishing to `lib/social/publish-executor.ts` with an `integration.isActive` guard; `publish-social-post.task.ts` shall stamp `claimedAt`, finalize exhausted retries (`attemptNumber >= maxAttempts`) as `"failed"`/`"partially_failed"`, and recover stale `"publishing"` rows (`> 15m`) in `runSweepDueSocialPosts`; `syncAllPublishedPostsAnalytics` shall filter to `completed`/`partially_failed` posts and deduplicate GBP location-level metrics per integration; `gmb.ts` shall handle non-JSON error bodies cleanly on GBP `v1`; `youtube.ts` shall open media streams before reserving quota; and `social-scheduler.ts` shall invoke `optimizePosterForSocialToR2` on image posts.
- **AC-4**: `runPiiAndMediaRetentionPurge` shall delete Hajj R2 passport objects *before* scrubbing `hajjInquiryJson` (preserving failed keys for retry), use `ksaArrivalDate + 150d` when departure date and `totalKsaDays` are null, scrub `expiryOverrideReason` on 60d post-return bookings (preserving `fullName` on paid manifests), and purge R2 scans + redact `application_travellers` on unpaid `cancelled`/`rejected` (`>= 60d`) and `24m` unbooked dossiers; `runSlaOverdueQuoteMonitor` shall filter `isNull(slaEscalatedAt)` + `ORDER BY created_at ASC` and include overdue `revision_requested` dossiers; and `quotes.ts` + `mailer.ts` shall auto-dispatch non-fatal Resend emails on `quoted`, `approved`, `voucher_unlocked`, and `cancelled` transitions while locking `sendBookingSummaryEmailAction` to `application.customerEmail`.

---

## Decision & Implementation Skills

**Chosen option**: Upstream `vendor_reported_seats` Delta Math + Consolidated `publish-executor.ts` Social Pipeline + Non-Fatal Lifecycle Mailer

**Implementation skills**:
- `architect` · `develop` · `impeccable` · `hallmark` · `test` · `sync`

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
`web/drizzle/0010_studio_curation_vendor_seats_and_social_locks.sql`:
- `group_packages`: `has_custom_markup boolean NOT NULL DEFAULT false`, `is_curated_in_studio boolean NOT NULL DEFAULT false` (backfilled `true` where `jsonb_array_length(multi_hotel_options) > 0`).
- `group_departures`: `vendor_reported_seats integer` + `chk_group_departures_seats_and_dates` (`vendor_reported_seats >= 0`).
- `group_tickets`: `vendor_reported_seats integer`, `has_custom_markup boolean NOT NULL DEFAULT false` + `chk_group_tickets_seats_and_prices`.
- `scheduled_posts`: `claimed_at timestamptz`, `retry_count integer NOT NULL DEFAULT 0` + `chk_scheduled_posts_non_negative_retry_count`.

### API Surface (Server Actions & Route Handlers)
| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `getStudioPackageMultiHotelOptionsAction` | Server Action | `requireAdmin()` | `uuid` | `packageId` | `{ multiHotelOptions }` | `401`, `404` |
| `convertContactMessageToApplicationAction` | Server Action | `requireAdmin()` | `uuid` | `messageId` | `{ applicationId, referenceNumber }` | `401`, `404` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `totalSeats` on synced batches/tickets | Physical block seat capacity | `computeSyncedTotalSeats` (`existingTotalSeats + (nextVendorSeats - prevVendorReportedSeats)`) in `lib/domain/vendor-sync.ts` |
| Desk pipeline & inquiry counts | Active pipeline vs total DB count | Split active SQL query + `COUNT(*)` in `app/admin/(dashboard)/desk/page.tsx` |
| Social target payload & token | Multi-page Meta token + `_meta` fields | `buildTargetSocialPostPayload` & `dispatchPostToIntegration` in `lib/social/publish-executor.ts` |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: `getStudioPackageMultiHotelOptionsAction` strips wholesale `net*Pkr` for non-`super_admin` (`staff`); `<ExportCsvButton>` and Message Delete render only for `super_admin`; `sendBookingSummaryEmailAction` locks recipient to `application.customerEmail`.

### UI & Design Direction
- **Surface Mode**: `Operate` (`../../DESIGN.md`, `../../PRODUCT.md`)
- **Theme & Token Discipline**: Single Haramain light palette, `tabular-nums`, semantic `--status-*` alerts for Desk/Settings DB load errors and pagination controls.

### Configuration Required
None — Migration `0010` applies via `npm run db:migrate`.

---

## Build Plan

- [x] **Task 1**: Add Migration `0010`, Drizzle schema/snapshot updates (`packages.ts`, `social-scheduler.ts`), Studio `multiHotelOptions` lazy-hydration + preservation, and `vendor-sync` delta seat / curation / markup fixes — satisfies **AC-1**
- [x] **Task 2**: Implement Operations Desk active-first query & error banner, Contact Messages consolidation + `convertContactMessageToApplicationAction`, `Cmd+K` fixes, Executive Dashboard cohort math, CSV export button, Settings audit pagination, and long-term visa card polish — satisfies **AC-2**
- [x] **Task 3**: Unify `publish-scheduled-post.ts` with `publish-executor.ts`, add retry finality & stale `"publishing"` recovery in `publish-social-post.task.ts`, fix GBP/YouTube/Analytics bugs, and wire `optimizePosterForSocialToR2` — satisfies **AC-3**
- [x] **Task 4**: Harden `schedules.task.ts` PII retention & SLA monitor crons, clear `decisionAt`/`approvedAt` on reopen to `pending_quote`, and wire non-fatal Resend lifecycle emails + recipient lock in `quotes.ts` & `mailer.ts` — satisfies **AC-2**, **AC-4**
- [x] **Task 5**: Add `tests/unit/slice-d-studio-vendor-desk-and-jobs.test.tsx` and verify all governance, typecheck, lint, `sloplint`, Vitest, Node, and standalone `next build` gates — satisfies **AC-1**..**AC-4**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-DOM-07`, `CONST-SEO-03` | `web/tests/unit/slice-d-studio-vendor-desk-and-jobs.test.tsx` | `npm test` |
| **AC-2** | `CONST-SEC-02`, `CONST-SEC-04`, `CONST-UI-04` | `web/tests/unit/slice-d-studio-vendor-desk-and-jobs.test.tsx` | `npm test` |
| **AC-3** | `CONST-OMNI-03` | `web/tests/unit/slice-d-studio-vendor-desk-and-jobs.test.tsx` | `npm test` |
| **AC-4** | `CONST-SEC-06`, `CONST-DOM-08` | `web/tests/unit/slice-d-studio-vendor-desk-and-jobs.test.tsx` | `npm test` |

---

## Context, Options Considered & Consequences

### Context
Slice D closes the final 16 findings from the 44-item full-system audit across Studio curation, vendor sync seat math, Admin Desk operations, Social publishing, and durable background jobs.

### Options Considered
1. **Option 1 — Upstream `vendor_reported_seats` Delta Math**:
   - *Pros*: Preserves local `bookedSeats` deductions accurately while reflecting genuine upstream seat changes (`+` or `-`) without ever double-counting local bookings.
   - *Cons*: Requires one nullable integer column on `group_departures` and `group_tickets`.
2. **Option 2 — Freeze `totalSeats` Once `bookedSeats > 0`**:
   - *Pros*: Zero schema change.
   - *Cons*: Ignores real upstream airline block reductions or expansions once 1 seat is booked locally.

### Rationale
Option 1 matches owner policy (`A1`) and guarantees `CONST-DOM-07` seat accuracy.

### Consequences
- **Positive**: Zero silent Studio data loss, zero MCP seat inflation, unified Contact Messages triage, single Core 5 social execution path, and automatic customer email updates.
- **Negative / Tradeoffs**: Requires applying Migration `0010` alongside `0009` before production deploy.
- **Neutral**: Existing unit/contract test signatures across `tests/w3/f-social/*` and `tests/w3/f-jobs/*` remain compatible.

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`Spec 0033`](./0033-slice-a-security-rbac-and-guardrails.md) · [`Spec 0034`](./0034-slice-b-public-funnel-portals-and-vouchers.md) · [`Spec 0035`](./0035-slice-c-financial-ledger-schema-and-inventory.md)
- [ ] Run `npm run db:migrate` (`0009` + `0010`) on production Neon prior to deploying Slices C & D.
