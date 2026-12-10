# 0046. Platform Core Hardening, Reconciliation, Booking Fidelity & Canonical Hotels

**Date**: 2026-12-09
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #70
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-DOM-05`, `CONST-DOM-07`, `CONST-DOM-08`, `CONST-DOM-09`, `CONST-SEC-01`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-08`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SYNC-02`, `CONST-SYNC-03`
**Owned Paths (Touch Boundary)**:
- `web/db/schema/{catalog,packages,suppliers,applications}.ts`, `web/db/seed.ts`, `web/drizzle/0013_platform_hardening_canonical_hotels_and_vendor_rates.sql`, `web/drizzle/meta/{_journal.json,0013_snapshot.json}`
- `web/lib/domain/{hotel-canonical,vendor-sync,vendor-sync-compact,payment-ledger}.ts`, `web/lib/umrah/flight-matrix-engine.ts`, `web/lib/seo/{hotel-spokes,package-redirects,public-queries}.ts`, `web/lib/validations/{catalog,vendor-sync}.ts`
- `web/app/api/admin/vendor-sync/{route,config/route}.ts`, `web/app/actions/{applications,catalog,groups,public-booking,vendor-sync}.ts`, `web/app/(public)/umrah-packages/[slug]/page.tsx`, `web/app/sitemap.ts`
- `web/app/admin/(dashboard)/{applications/[id]/page.tsx,studio/page.tsx}`, `web/components/admin/**`, `web/components/public/**`, `web/components/seo/**`
- `web/scripts/verify-cdd.mjs`, `web/tests/unit/{hotel-canonical,platform-hardening-spec0046,vendor-sync-engine}.test.ts`, `web/tests/unit/slice-d-studio-vendor-desk-and-jobs.test.tsx`
- `AGENTS.md`, `web/AGENTS.md`, `web/db/AGENTS.md`, `web/docs/{INDEX.md,scope/scope.md,specs/0046-platform-core-reconciliation-booking-and-canonical-hotels.md}`
**UI Surface Mode**: Persuade & Operate (Admin Studio/Catalog commission, verification & hotel-merge UI; Public Umrah booking/explorer/hotel cards & 308 redirects)

---

## Summary

Slice 66 hardens Al Ramlah Travels' core PostgreSQL schema, multi-vendor reconciliation engine, direct financial booking & voucher gates, and canonical Haramain hotel directory across all 34 Phase 1 audit findings (`E-001`–`E-029`, `E-045`, `E-047`, `E-048`, `E-052`, `E-059`). It introduces Drizzle migration `0013`, normalized `hotel_aliases` and isolated `vendor_catalog_rates`, advisory/row locks (`FOR UPDATE`), unified commission deductions (`commission_deduction_pkr`), honest `null` metadata with verified SEO gating, bypass-proof refund/void voucher math, and `0`-infant `pending_quote` safety while keeping unverified vendor data quarantined from public sitemaps.

---

## Traceability Table — Phase 1 Audit Findings (`E-001`–`E-029`, `E-045`, `E-047`, `E-048`, `E-052`, `E-059`)

| Finding | Severity / Area | Root Cause Closed | Resolution & Authoritative Anchors | Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **`E-001`** | Ingestion API | `POST /api/admin/vendor-sync` ignored staging flags and could auto-publish when staging was requested | Honor `?autoPublish=false\|0` and `x-auto-publish: 0\|false` -> `{ autoPublish: false }` in `app/api/admin/vendor-sync/route.ts` | **AC-2** |
| **`E-002`** | Reconciliation | Curated packages storing child `opt.vendorExternalRef` or linked `flightGroupKey` closed prematurely when sweep sent parent refs | Match `activePkgRefSet`, `activeChildOptionRefsFromParents`, and `activePublishedPackageIds` across parent & child refs in `lib/domain/vendor-sync.ts` | **AC-9** |
| **`E-003`** | Seat Capacity | Double subtraction on dropped seats (`25 -> 18` with `5` booked gave `18` instead of `23`) & `+1` phantom seat on `0 -> >0` reopen | `computeSyncedTotalSeats` computes `booked + vendorSeats` directly; `computeSyncedInventoryStatus` reopens `vendor_missing` closures only | **AC-9** |
| **`E-004`** | Sweep Reconciliation | Partial sweeps closed untouched `land_only` or out-of-scope packages; dead `with_flight` packages stayed `isActive = true` | Scope flags (`reconcileWithFlight`, `reconcileLandOnly`, `reconcileTickets`, `scopeComplete`), `'removed_upstream'` status, and uncurated `with_flight` deactivation | **AC-9** |
| **`E-005`** | Honest Hotel Meta | Auto-synced hotels fabricated `starRating` / `distanceMeters` (`0`/guesses) and polluted SEO sitemaps | Nullable `hotels.{star_rating, distance_meters}`, `normalizeHotelStarRating(0) -> null`, `isVerified: false`, UI `Unrated`/`Distance TBD`, verified-only public queries & sitemap | **AC-1**, **AC-7** |
| **`E-006`** | Booking Pricing | `"LEAD-OPTION"` guesswork and silent cross-hotel `quint` fallback risked charging wrong hotel tier | Deterministic `buildOptionCode` / `buildDeterministicOptionCode`, strict option lookup in `resolveServerBookingOptionPricing`, zero cross-hotel fallback | **AC-11** |
| **`E-007`** | Voucher Ledger | Voided entries and refunds were not netted properly in public status/voucher unlocks | `lookupApplicationStatus` calls `summarizeLedgerEntries` (excluding `voidedAt != null`, netting `verifiedPayments - verifiedRefunds`) | **AC-3** |
| **`E-008`** | Date Validation | Round-trip tickets accepted null `returnDate`; packages accepted `returnDate < departureDate` | Zod `.superRefine` in `lib/validations/vendor-sync.ts` + defensive `effectiveIsRoundTrip` clamping in `lib/domain/vendor-sync.ts` | **AC-5** |
| **`E-009`** | Catalog Rate Isolation | Synced hotel nightly, visa, and transport net rates lacked normalized storage outside SAR tables | `vendor_catalog_rates` table (`hotel_nightly \| umrah_visa \| transport_route`) isolated from public SAR columns (`0013`, `db/schema/suppliers.ts`) | **AC-1**, **AC-8** |
| **`E-010`** | Commission Pipeline | `upsky_commission_deduction_pkr` only modeled UpSky and risked double-deduction or stale UI state | Renamed `suppliers.commission_deduction_pkr`, `resolveCommissionDeductionPkr`, `commissionAppliedPkr` delta tracking, and `GET /config` | **AC-2**, **AC-10** |
| **`E-011`** | Concurrency Locks | Concurrent sync sweeps or booking approvals could race on departures, tickets, and canonical hotels | `pg_advisory_xact_lock` on vendor + `hotels` keys and sorted `ORDER BY id ASC FOR UPDATE` row locks (`lockAndRefresh*Tx`) | **AC-6** |
| **`E-012`** | Admin RBAC | `toggleInventoryActiveAction` allowed `staff` (`requireAdmin()`) to activate/deactivate live inventory | Tightened `toggleInventoryActiveAction` in `app/actions/vendor-sync.ts` to `requireSuperAdmin()` | **AC-4** |
| **`E-013`** | Canonical Hotels | Package `hotelOptions[]` hotels skipped directory sync, leaving `makkahHotelId`/`madinahHotelId` null and duplicates unmerged | `lib/domain/hotel-canonical.ts` normalizes & syncs catalog + `hotelOptions[]` hotels, populates `hotel_aliases` & FKs, adds `mergeHotelsAction` | **AC-7** |
| **`E-014`** | Clamping & SSRF | Long ICAO codes (`SAUD`), >50 km distances, oversized canonical keys, and arbitrary map URLs slipped validation | `max(3)` IATA (`normalizeAirlineCodeToIata`), `50_000m` cap, `160`-char keys/aliases, HTTPS Google Maps allowlist & paired lat/lng `CHECK` | **AC-1**, **AC-5**, **AC-7** |
| **`E-015`** | Curated Options | Sync pruned multi-hotel options belonging to sibling flights or overwrote curated metadata | Per-flight `previousFlightOwnedRefs` & `otherPayloadOptionRefs` protect sibling options while preserving `isCuratedInStudio` edits | **AC-9** |
| **`E-016`** | Status Resurrection | Reactivation paths could accidentally revive manually disabled packages or skip `vendor_missing` reopen gates | Only `removed_upstream` uncurated items reactivate on healthy future supply; `toggleInventoryActiveAction` preserves `vendor_missing` closures | **AC-12** |
| **`E-017`** | Curation & Markup Flags | Manual Studio edits either unconditionally stamped or lost `hasCustomMarkup` / `isCuratedInStudio` vs supplier rules | `upsertGroupPackageInTx` & `upsertGroupTicket` compute `nextHasCustomMarkup` & `nextIsCuratedInStudio` accurately with `resetToSupplierMarkup` | **AC-12** |
| **`E-018`** | Delete Resurrection | Hard-deleting a published package/ticket left linked `vendor_sync_items` in `'published'`, causing auto-recreation next sync | `deleteGroupPackage` & `deleteGroupTicket` mark linked `vendor_sync_items` as `'dismissed'` atomically inside the delete transaction | **AC-12** |
| **`E-019`** | Schema FK & Constraints | Missing `ON DELETE RESTRICT` FKs, missing supplier partial unique indexes, and unconstrained `net_*` columns | Migration `0013` adds `ON DELETE RESTRICT`, partial unique indexes (`uq_*_supplier_ref`), non-negative `net_*` CHECKs & app FK indexes | **AC-1** |
| **`E-020`** | Migration Drift Guard | Manual SQL/snapshot edits could desync Drizzle `_journal.json`, snapshots, and SQL files silently | `verify-cdd.mjs` Check 9 (`Drizzle Migration & Snapshot Parity`) verifies v7 sequence, `when`, SQL/snapshot parity & UUID chaining | **AC-1** |
| **`E-021`** | Staff Redaction & Baggage | `redactGroupTicketForRole` exposed `upstreamSource` to `staff`; asymmetric baggage collapsed or clipped | `redactGroupTicketForRole` & Studio `safeTickets` set `upstreamSource: null`; `formatFlightBaggageAllowance` emits `"Out: X · Ret: Y"` | **AC-4**, **AC-12** |
| **`E-022`** | Request Caps & Pagination | Unbounded vendor POST bodies risked OOM/4.5 MB Vercel crashes; full backfill loaded all JSONB at once | `3.5 MB` body cap (`413`) + `${actorId}:${vendor}` rate limit in `/api/admin/vendor-sync`; `LIMIT 100` keyset pagination in `autoPublishStagedSyncItemsTx` | **AC-2**, **AC-12** |
| **`E-023`** | Compaction Edge Cases | Empty `hotelOptions: []` shadowed `compactOptions`; malformed tuples crashed hydration; unstable truncation order | `vendor-sync-compact.ts` filters malformed rows, guards OOB indices, prevents empty-array shadowing, sorts lowest net first | **AC-12** |
| **`E-024`** | Option Code & Idempotency | `selected_hotel_option_code` `varchar(64)` truncated `160`-char option refs; double-submit lacked `23505` replay consistency | Widened `selected_hotel_option_code` to `varchar(160)` (`0013`, Zod, actions) and verified `23505` `client_submission_id` replay paths | **AC-11** |
| **`E-025`** | Airline Mapping & Return Date | 3-letter ICAO flight prefixes (`PIA759`, `FJL586`) failed IATA resolution; departure edits lacked return-date check | `normalizeAirlineCodeToIata` + `resolveCleanAirlineIdentity` (`PIA->PK`, `SVA->SV`, `ABQ->PA`, `ASL->PF`, `FJL->9P`); `upsertGroupDeparture` date check | **AC-5**, **AC-12** |
| **`E-026`** | Non-Destructive Seed | Re-running `db/seed.ts` risked duplicating canonical hotels or overwriting curated admin verified hotel data | `db/seed.ts` resolves `(city, canonicalKey | LOWER(name))`, mutates existing rows only on `resetOperationalData`, seeds `hotel_aliases` & `isVerified: true` | **AC-7** |
| **`E-027`** | Cache Invalidation | `invalidateFlightMatrixCache` missed `__alRamlahSinglePackageCache` on mutations, serving stale single-package options | `clearGlobalFlightMatrixCacheDirect` & `invalidateFlightMatrixCache` clear all 3 `globalThis` keys + callers invalidate across all mutation hubs | **AC-12** |
| **`E-028`** | Global Code Uniqueness | Auto-publish & batch clone could collide on `slug`, `batchCode`, or `ticketCode` across suppliers | Global uniqueness sets (`globalPackageSlugsRows`, `globalBatchCodesRows`, `globalTicketSlugsAndCodesRows`) + deterministic `ART-OPT-*` codes | **AC-12** |
| **`E-029`** | Schema Column Fidelity | CamelCase `"imageUrl"` columns risked accidental snake-case DDL drift in future specs/queries | Preserved `"imageUrl"` column identifiers in `db/schema/catalog.ts` & documented rule in `web/db/AGENTS.md` | **AC-1** |
| **`E-045`** | Booking Cache & Lead Fallback | Stale `getFlightEntriesForLookup` cache or hardcoded `"LEAD-OPTION"` caused booking option mismatches | `resolveServerBookingOptionPricing` passes `bypassCache: true`; `[slug]/page.tsx` emits `buildOptionCode(pkg.id, pkg.vendorExternalRef ?? "base")` | **AC-11** |
| **`E-047`** | Infant Quote Safety | UI fell back to hardcoded `65000` for unpriced infants, risking instant fixed quotes without airline fare | `group-booking-modal.tsx` uses `pkg.infantPricePkr > 0 ? pkg.infantPricePkr : 0`; `hasUnpricedInfant` forces `"pending_quote"`, `depositRequiredPkr: 0`, `quoteSentAt: null` | **AC-11** |
| **`E-048`** | Matrix & Departure Binding | Group booking modal / actions needed strict binding of `departureId` to `packageId` and `optionCode` validation | `createInstantCatalogBookingAction` & `submitGroupBookingApplication` bind `departure.packageId === pkg.id` and reject stale/invalid `optionCode` | **AC-11** |
| **`E-052`** | Expired Package Redirects | Deactivated vendor packages (`E-004`) returned `404` instead of consolidating SEO link equity to evergreen spokes | `lib/seo/package-redirects.ts` (`getInactiveUmrahPackageRedirectBySlug`) triggers `permanentRedirect` (`308`) before `notFound()` in `[slug]/page.tsx` | **AC-9**, **AC-11** |
| **`E-059`** | Live Commission Recalc | Editing supplier commission or markup in `/admin/catalog` left departure overrides or `multiHotelOptions` stale | `recalculateSupplierInventoryInCatalogTx` updates package tiers, `multiHotelOptions`, and `group_departures` overrides atomically (`hasCustomMarkup` skipped) | **AC-10** |

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As the Agency Owner (`super_admin`), I want canonical hotel deduplication, safe vendor reconciliation, strict ledger/voucher verification, and idempotent migration/code guardrails so live inventory, public SEO spokes, and pilgrim bookings never drift or leak confidential supplier data.
- As a Pilgrim booking online, I want accurate hotel options, transparent `Unrated` / `Distance TBD` indicators when verified facts are unavailable, safe `pending_quote` concierge handling when infant airfare is on request, and clean redirects from retired departures.

**Acceptance criteria**:
- **AC-1 (`E-005`, `E-009`, `E-014`, `E-019`, `E-020`, `E-029`)**: Drizzle migration `0013` and schema modules (`db/schema/{catalog,packages,suppliers,applications}.ts`) shall add `hotel_aliases` and `vendor_catalog_rates` tables (`37` total tables, `43` enums, `31` CHECK constraints), nullable `hotels.{star_rating, distance_meters}`, `hotels.{canonical_key, is_verified, google_maps_url, latitude, longitude}`, `suppliers.commission_deduction_pkr`, `inventory_closed_reason`, `vendor_sync_status.removed_upstream`, widened `applications.selected_hotel_option_code` (`varchar(160)`), `ON DELETE RESTRICT` relational FKs, while `scripts/verify-cdd.mjs` Check 9 enforces Drizzle `_journal.json` ↔ SQL ↔ snapshot chain parity and `db/AGENTS.md` documents quoted `"imageUrl"` identifiers.
- **AC-2 (`E-001`, `E-010`, `E-022`, `E-038`)**: `POST /api/admin/vendor-sync` shall reject bodies exceeding `3.5 MB` with HTTP `413`, enforce `${actorId ?? "bearer"}:${vendor}` rate limits, and honor `?autoPublish=false|0` or `x-auto-publish: 0|false` by calling `ingestVendorSyncPayloadTx(..., { autoPublish: false })`; `GET /api/admin/vendor-sync/config` shall return `401` when unauthenticated, `403` for `staff`, and `200` with live supplier `commissionDeductionPkr` and markup rules for `super_admin` or valid `VENDOR_SYNC_TOKEN`.
- **AC-3 (`E-007`)**: `lookupApplicationStatus` and `summarizeLedgerEntries` (`lib/domain/payment-ledger.ts`) shall ignore ledger rows with `voidedAt != null`, subtract verified `refund` entries from verified `payment` entries, and keep voucher & document portal access locked whenever `netVerifiedPaidPkr <= 0`.
- **AC-4 (`E-012`, `E-021`)**: `toggleInventoryActiveAction` (`app/actions/vendor-sync.ts`) shall require `requireSuperAdmin()`, and `redactGroupTicketForRole` (`app/actions/groups.ts`) plus Studio SSR `safeTickets` (`app/admin/(dashboard)/studio/page.tsx`) shall strip `upstreamSource: null` alongside `supplierId`, `vendorExternalRef`, `net*`, and `markup*` for `staff`.
- **AC-5 (`E-008`, `E-014`, `E-025`)**: Zod schemas (`lib/validations/vendor-sync.ts`) shall reject round-trip tickets lacking `returnDate`, reject `returnDate < outboundDate` / `returnFlight.departureDate < outboundFlight.departureDate`, clamp `airlineIataCode <= 3` and `distanceMeters <= 50_000`, while `normalizeAirlineCodeToIata` and `resolveCleanAirlineIdentity` map 3-letter ICAO airline codes (`PIA -> PK`, `SVA -> SV`, `ABQ -> PA`, `ASL -> PF`, `FJL -> 9P`) and ingestion clamps `effectiveIsRoundTrip` defensively.
- **AC-6 (`E-011`)**: `ingestVendorSyncPayloadTx` and `syncCanonicalHotelsAndCatalogRatesTx` shall acquire transaction-scoped PostgreSQL advisory locks (`pg_advisory_xact_lock` on `alramlah:vendor-sync:<vendor>` and `alramlah:vendor-sync:hotels`) and lock modified `group_departures` and `group_tickets` rows in deterministic `ORDER BY id ASC FOR UPDATE` order.
- **AC-7 (`E-005`, `E-013`, `E-014`, `E-026`, `E-060`)**: `lib/domain/hotel-canonical.ts` shall strip vendor brands while preserving `"Fly Jinnah"` and `"Jinnah International Airport"`, validate HTTPS Google Maps URLs, compute Haversine Haram distances (`0..50_000m`), resolve hotels across 3 tiers (`alias` → `canonical_key` → high-confidence token similarity with city/suffix isolation), store unverified synced hotels with `isVerified: false` and honest `null` stars/distance (`isVerified: true` gated on public hotel catalogs, home builder, and sitemap), link `group_packages.{makkahHotelId, madinahHotelId}`, support `mergeHotelsAction`, and keep `db/seed.ts` non-destructive unless `resetOperationalData` is set.
- **AC-8 (`E-009`)**: `syncCanonicalHotelsAndCatalogRatesTx` shall persist synced `calculatorCatalog.{hotels, visas, transports}` wholesale net figures into `vendor_catalog_rates` (`hotel_nightly`, `umrah_visa`, `transport_route`) isolated from public SAR tariff columns.
- **AC-9 (`E-002`, `E-003`, `E-004`, `E-015`, `E-052`)**: `computeSyncedTotalSeats` shall return `booked + vendorSeats` without double-subtracting bookings or creating `+1` phantom seats across `>0 -> 0 -> >0` transitions; `computeSyncedInventoryStatus` shall reopen `closedReason: "vendor_missing"` departures while preserving `"manual_admin"` closures; reconciliation shall honor scope flags (`reconcileWithFlight`, `reconcileLandOnly`, `reconcileTickets`, `scopeComplete`), protect curated packages linked via child `optionRef`/`flightGroupKey`, isolate per-flight option pruning (`otherPayloadOptionRefs`), mark missing sync rows `'removed_upstream'`, deactivate vanished uncurated `with_flight` packages (`isActive: false`), and pair deactivation with `308` permanent redirects to evergreen spokes (`lib/seo/package-redirects.ts`).
- **AC-10 (`E-010`, `E-059`)**: Both `upsky` and `jinnah` shall support `commissionDeductionPkr` normalization with zero double-deduction against `portalMeta.commissionAppliedPkr` (`upskyCommissionAppliedPkr`), preserving `null`/`0`/CWB/infant net tiers while recalculating non-custom packages, `multiHotelOptions`, and `group_departures` overrides via `updateSupplierMarkupAndRecalculateAction` and `upsertSupplier`.
- **AC-11 (`E-006`, `E-024`, `E-045`, `E-047`, `E-048`, `E-052`)**: `resolveServerBookingOptionPricing` shall bypass in-memory matrix cache (`bypassCache: true`), `[slug]/page.tsx` shall emit `buildOptionCode(pkg.id, pkg.vendorExternalRef ?? "base")` without `"LEAD-OPTION"`, booking actions (`createInstantCatalogBookingAction`, `submitGroupBookingApplication`) shall bind departures strictly to `packageId` without cross-hotel fallback, widen `selectedHotelOptionCode` to `160` chars, handle `23505` `client_submission_id` replays cleanly, force `status: "pending_quote"`, `depositRequiredPkr: 0`, and `quoteSentAt: null` whenever `hasUnpricedInfant` (`infants > 0 && infantRetailPkr <= 0`), and `group-booking-modal.tsx` shall not invent `65000` fallbacks.
- **AC-12 (`E-016`, `E-017`, `E-018`, `E-021`, `E-022`, `E-023`, `E-027`, `E-028`)**: Studio CRUD shall evaluate `hasCustomMarkup`/`isCuratedInStudio` accurately against linked supplier defaults, `deleteGroupPackage`/`deleteGroupTicket` shall transition linked `vendor_sync_items.status` to `'dismissed'` in-transaction to prevent sync resurrection, `invalidateFlightMatrixCache` shall clear `__alRamlahSinglePackageCache` alongside the global index cache, `autoPublishStagedSyncItemsTx` shall keyset-paginate in batches of `100`, `vendor-sync-compact.ts` shall handle empty-array shadowing/malformed inputs/OOB indices safely, `formatFlightBaggageAllowance` shall preserve asymmetric `"Out: X · Ret: Y"` copy, and global `slug`/`batchCode`/`ticketCode` checks shall prevent cross-supplier collisions.
- **AC-13 (`CONST-SEC-08`)**: Verification suites (`vendor-sync-engine.test.ts`, `slice-d-studio-vendor-desk-and-jobs.test.tsx`, `hotel-canonical.test.ts`, and `platform-hardening-spec0046.test.ts`) shall execute hermetically with zero connections to live `web/.env` (`neon.tech`) and zero changes to `~/.alramlah-vendor-sync/config.json`.
- **AC-14**: `verify-cdd.mjs` (`9/9` gates including Drizzle parity), `eslint`, and Vitest regression suites shall pass cleanly across all Spec 0046 Owned Paths.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Expand-then-Harden PostgreSQL Constraints (`0013`) + Pure Domain Canonicalizers & Ledger Calculators + Advisory/Row-Locked Ingestion + Automated CDD Migration Parity Gate.

**Implementation skills**:
- `architect` (`../../.agents/skills/architect/SKILL.md`) · `develop` (`../../.agents/skills/develop/SKILL.md`) · `test` (`../../.agents/skills/test/SKILL.md`) · `sync` (`../../.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch (`web/drizzle/0013_platform_hardening_canonical_hotels_and_vendor_rates.sql`)
- **Enums**:
  - `ALTER TYPE "public"."vendor_sync_status" ADD VALUE IF NOT EXISTS 'removed_upstream';`
  - `inventory_closed_reason` (`'manual_admin'`, `'vendor_missing'`, `'expired'`) on `group_departures.closed_reason` & `group_tickets.closed_reason`.
  - `vendor_catalog_rate_kind` (`'hotel_nightly'`, `'umrah_visa'`, `'transport_route'`).
- **Tables & Columns**:
  - `suppliers`: rename `upsky_commission_deduction_pkr` → `commission_deduction_pkr` (`DEFAULT 0`, non-negative `CHECK`, partial unique index `uq_suppliers_vendor_adapter_non_manual`).
  - `hotels`: drop `NOT NULL` on `star_rating` & `distance_meters`; add `canonical_key varchar(160) NOT NULL`, `is_verified boolean NOT NULL DEFAULT true`, `google_maps_url text`, `latitude double precision`, `longitude double precision`; add `uq_hotels_city_canonical_key`, `idx_hotel_verified_active`, paired coordinate `CHECK` (`chk_hotels_coordinates`), and nullable `chk_hotels_star_rating`; preserve quoted `"imageUrl"` column identifier.
  - `hotel_aliases` (`db/schema/suppliers.ts`): normalized `(city, normalized_alias)` mapping (`hotel_id` cascade, `supplier_id` set null, `vendor_hotel_ref`).
  - `vendor_catalog_rates` (`db/schema/suppliers.ts`): `(supplier_id, rate_kind, vendor_ref)` unique upsert storage for `primary_net_pkr`, `secondary_net_pkr`, `tertiary_net_pkr`, `metadata_json` (`ON DELETE RESTRICT` supplier FK).
  - `group_packages` & `group_tickets`: partial unique indexes `uq_group_packages_supplier_ref` / `uq_group_tickets_supplier_ref`, non-negative `net_*` SQL checks, `ON DELETE RESTRICT` FKs across `applications`, `group_packages`, `group_departures`, `group_tickets`, `application_hotel_stays`, `application_transport_segments`.
  - `applications`: widen `selected_hotel_option_code` to `varchar(160)`, add FK indexes `idx_app_group_package`, `idx_app_group_departure`, `idx_app_supplier`.

### State Transitions
- **Vendor Inventory Lifecycle**: `staged | published` → (`missing in complete reconciliation sweep`) → `vendor_sync_items.status = 'removed_upstream'`, `group_departures`/`group_tickets`: unbooked → `status = 'closed', closed_reason = 'vendor_missing', vendor_reported_seats = 0`; booked → `sold_out`, `total_seats = booked_seats` → (`healthy supply returns`) → reopens iff `closed_reason = 'vendor_missing'`, future departure, and `seatsAvailable > 0`; `manual_admin` closures & `dismissed` items stay closed unless manually restored by `super_admin`.
- **Booking Pending-Quote Gate**: Public package booking with `infants > 0` and `infantRetailPkr <= 0` → `applications.status = 'pending_quote', depositRequiredPkr = 0, quoteSentAt = null`.

### API Surface (Server Actions & Route Handlers)
| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/admin/vendor-sync` | POST | `VENDOR_SYNC_TOKEN` (min 24) or `super_admin` | `alRamlahVendorSyncPayloadV2Schema` | Payload <= `3.5 MB`, `?autoPublish`, `x-auto-publish` | `{ success, ...summary, autoPublish }` | `401`, `403`, `413`, `429` |
| `GET /api/admin/vendor-sync/config` | GET | `VENDOR_SYNC_TOKEN` (min 24) or `super_admin` | N/A (read-only) | Auth header/session | `{ success, vendors[] }` (`commissionDeductionPkr`, markups) | `401`, `403`, `429` |
| `mergeHotelsAction` | Server Action | `requireSuperAdmin()` | `mergeHotelsSchema` | `sourceHotelId`, `targetHotelId` (same city) | Merged target hotel + migration stats | `403`, `VALIDATION_ERROR` |
| `toggleInventoryActiveAction` | Server Action | `requireSuperAdmin()` | `toggleInventoryActiveSchema` | `itemType`, `id`, `isActive` | `{ success: true }` + `closedReason` sync | `403`, `NOT_FOUND` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `computeSyncedTotalSeats` | `totalSeats`, `vendorReportedSeats`, `soldOutByVendor` | `bookedSeats + nextVendorSeatsAvailable` (`lib/domain/vendor-sync.ts`) |
| `lookupApplicationStatus` | `verifiedPaidSumPkr`, `unlocked`, `voucherGateState` | `summarizeLedgerEntries(application_payments)` (`lib/domain/payment-ledger.ts`) |
| `normalizePackageCommissionForSupplier` | Adjusted bed `net*Pkr` (`childWithoutBed`/`infant` unchanged) | `supplier.commissionDeductionPkr - (portalMeta.commissionAppliedPkr ?? portalMeta.upskyCommissionAppliedPkr ?? 0)` |
| `canonicalizeHotelName` | `canonicalKey`, `displayName`, `normalizedAlias`, `orSimilar` | Pure transliteration & vendor-scrub rules (`lib/domain/hotel-canonical.ts`) |
| `createInstantCatalogBookingAction` | `agreedTotalPkr`, `status`, `depositRequiredPkr` | Fresh DB lookup (`resolveServerBookingOptionPricing` w/ `bypassCache: true`); `pending_quote` if `hasUnpricedInfant` |
| `getInactiveUmrahPackageRedirectBySlug` | Permanent `308` redirect target | Inactive vendor/ephemeral `groupPackages` + earliest departure gateway (`lib/seo/package-redirects.ts`) |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: `toggleInventoryActiveAction`, `mergeHotelsAction`, and `GET /api/admin/vendor-sync/config` strictly enforce `requireSuperAdmin()` or `VENDOR_SYNC_TOKEN` (`staff` returns `403`).
- **Wholesale & SSRF Redaction**: `redactGroupTicketForRole` & Studio `safeTickets` strip `upstreamSource: null` for `staff`; `hotelSchema` & `sanitizeGoogleMapsUrl` allow only HTTPS `google.com/maps`, `maps.google.com`, `maps.app.goo.gl`, `goo.gl/maps` URLs; `isVerified = false` keeps unverified vendor hotels out of public catalogs & sitemaps.

### UI & Design Direction
- **Surface Mode**: `Persuade` & `Operate` (`../../DESIGN.md`, `../../PRODUCT.md`), single locked Haramain light palette, Base UI `render` composition, `tabular-nums`, honest `Unrated` / `Distance TBD` badges on nullable hotel metrics, zero `?? 65000` fallback on infant fares.

### Configuration Required
- None — no new environment variables or secrets required (`VENDOR_SYNC_TOKEN` optional existing token; `~/.alramlah-vendor-sync/config.json` remains `enabled: false`).

---

## Build Plan

- [x] **Task 1**: Author Drizzle migration `0013` (`hotel_aliases`, `vendor_catalog_rates`, `commission_deduction_pkr`, `inventory_closed_reason`, nullable hotel stats, `removed_upstream`, `ON DELETE RESTRICT` FKs, widened `selected_hotel_option_code`) and `verify-cdd.mjs` Check 9 parity gate — satisfies **AC-1**, **AC-8**
- [x] **Task 2**: Implement `lib/domain/hotel-canonical.ts`, compact edge-case guards (`vendor-sync-compact.ts`), advisory/row locks, commission normalization, curated pruning, reconciliation, keyset backfill, and idempotent `db/seed.ts` — satisfies **AC-5**, **AC-6**, **AC-7**, **AC-8**, **AC-9**, **AC-10**, **AC-12**
- [x] **Task 3**: Harden `POST /api/admin/vendor-sync`, `GET /api/admin/vendor-sync/config`, `toggleInventoryActiveAction`, `redactGroupTicketForRole`, `lookupApplicationStatus` ledger math, `mergeHotelsAction`, live commission recalculation, booking option/infant fidelity, `308` package redirects, and UI null-metadata/unverified-hotel handling — satisfies **AC-2**, **AC-3**, **AC-4**, **AC-7**, **AC-9**, **AC-10**, **AC-11**, **AC-12**
- [x] **Task 4**: Author Spec `0046`, reconcile governance docs (`scope.md`, `INDEX.md`, `AGENTS.md`, `web/AGENTS.md`, `web/db/AGENTS.md`), update pre-0046 fixtures, and write `web/tests/unit/platform-hardening-spec0046.test.ts` — satisfies **AC-13**, **AC-14**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / Verifier Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1**, **AC-5**, **AC-7**, **AC-8** | `CONST-DOM-03`, `CONST-SEC-03` | `web/tests/unit/hotel-canonical.test.ts`, `web/scripts/verify-cdd.mjs` | `npm test`, `npm run cdd:check` |
| **AC-2**, **AC-3**, **AC-4**, **AC-9**, **AC-10**, **AC-11**, **AC-12** | `CONST-DOM-05`–`08`, `CONST-SEC-02`–`04`, `CONST-SYNC-02`–`03` | `web/tests/unit/platform-hardening-spec0046.test.ts`, `vendor-sync-engine.test.ts`, `slice-d-studio-vendor-desk-and-jobs.test.tsx` | `npx vitest run`, `npx eslint` |
| **AC-13**, **AC-14** | `CONST-SEC-08` | `web/scripts/verify-cdd.mjs` (`9/9` gates) | `node scripts/verify-cdd.mjs` |

**Critical Test Scenarios**:
- **API & RBAC Boundaries**: `?autoPublish=false`/`x-auto-publish: 0` staging, `>3.5 MB` `413` limit, `GET /config` `401`/`403`/`200`, `toggleInventoryActiveAction` `super_admin` gate, `upstreamSource: null` staff redaction (`AC-2`, `AC-4`).
- **Ledger & Booking Fidelity**: Refunded & voided payments keep voucher/portal locked; `0`-infant `pending_quote` gate; `bypassCache: true` and `23505` replay (`AC-3`, `AC-11`).
- **Reconciliation & Seat Math**: `booked + vendorSeats` without double-subtraction, zero `+1` phantom seat bounce, `vendor_missing` reopen vs `manual_admin` hold, curated `optionRef` protection, `308` inactive redirect (`AC-9`, `AC-10`).

---

## Context, Options Considered & Consequences

### Context
Live production audits across B2B vendor feeds (`upsky`, `saer`, `tfctours`, `jinnah`), booking flows, and database schema migrations uncovered reconciliation gaps (curated child-ref false closures, seat math drift, `+1` seat bounces), unverified hotel duplication, un-netted void/refund ledger queries, stale single-package cache reads, and missing SQL/migration parity checks.

### Options Considered
1. **Option 1 — Unified Platform Hardening (`0013` + Canonical Hotel Layer + Locked Reconciliation + CDD Migration Gate) (`Chosen`)**:
   - *Pros*: Eliminates structural root causes at PostgreSQL constraints, domain math, Server Action auth boundaries, and CI CDD gates simultaneously.
   - *Cons*: Requires running `0013` expand/backfill DDL against PostgreSQL and keeping `db/AGENTS.md` schema metrics synced.
2. **Option 2 — Application-Layer Patches Only Without Schema `0013`**:
   - *Pros*: Avoids database migration steps.
   - *Cons*: Leaves missing FK `RESTRICT` protections, supplier duplicate race conditions, `varchar(64)` option-code truncation, and mixed catalog/vendor SAR/PKR contamination unresolved.

### Rationale
Database-level constraints (`0013`) paired with pure domain normalizers (`hotel-canonical.ts`, `payment-ledger.ts`), advisory/row locks, and automated `verify-cdd.mjs` Check 9 prevent regressions across future slices.

### Consequences
- **Positive**: Canonical hotel graph linking across all 4 suppliers, accurate seat/ledger/booking math, and deterministic 9-gate CDD verification.
- **Negative / Tradeoffs**: Existing unit mocks touching `suppliers` or `syncCanonicalHotelsAndCatalogRatesTx` must align with `commissionDeductionPkr` and `hotel_aliases` prefetch queries.
- **Neutral**: Automated drip sync remains paused (`enabled: false`) by default (`CONST-SYNC-03`).

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md)
