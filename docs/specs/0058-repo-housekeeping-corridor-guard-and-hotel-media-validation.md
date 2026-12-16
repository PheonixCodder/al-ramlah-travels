# 0058. Repo Housekeeping, Corridor Route Guard & Hotel Media Validation

**Date**: 2026-12-16
**Status**: Accepted
**Tier**: Alpha
**Scope**: [scope.md](../scope/scope.md) Feature #82
**Constitutional Invariants**: `CONST-SYNC-01`, `CONST-SYNC-02`, `CONST-SYNC-03`, `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-08`, `CONST-DOM-08`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- Commit 1 (Dedicated vendor-sync housekeeping commit — verify only; do not alter unless ESLint/Vitest fails):
  - `web/docs/audit/runbooks/RB-11-vendor-drip-sync-ops.md`
  - `web/lib/domain/vendor-sync.ts`
  - `web/lib/vendor-sync-runner/orchestrator.ts`
  - `web/lib/vendor-sync-runner/types.ts`
  - `web/tests/unit/phase2-runner-hardening.test.ts`
  - `web/tests/unit/vendor-drip-sync-runner.test.ts`
  - `web/tests/unit/vendor-sync-engine.test.ts`
- Commit 2 (`Slice 78` · `Spec 0058` implementation & tests):
  - `web/lib/seo/slugs.ts`
  - `web/lib/seo/corridor-queries.ts`
  - `web/components/public/group-tickets-explorer.tsx`
  - `web/app/actions/catalog.ts`
  - `web/components/admin/catalog/hotel-dialog.tsx`
  - `web/tests/unit/slice-e-observability-and-privacy.test.tsx`
  - `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx`
  - `web/tests/unit/umrah-lifecycle-and-explorer.test.tsx`
  - `web/tests/unit/slice-78-housekeeping-and-corridors.test.tsx`
<!-- Strictly EXCLUDED (do not touch): unrelated safeOptionalHttpUrlSchema callers in web/app/actions/catalog.ts (`upsertVehicle`, `upsertZiyaratPlace`, `upsertAirline`, `updateAgencySettings`) and web/components/admin/catalog/content-dialogs.tsx; web/app/actions/groups.ts; shared rollup files (web/docs/scope/scope.md, web/docs/INDEX.md, web/AGENTS.md, AGENTS.md) managed sequentially by the Orchestrator. -->
**UI Surface Mode**: Operate / Persuade

---

## Summary

Several housekeeping and routing gaps need cleanup before the calendar overhaul begins. Seven completed vendor sync files remain uncommitted in the working tree, seven regional Gulf airport codes including Ras Al Khaimah are missing from the airport directory and cause missing page errors, unmapped airport pairs still emit clickable flight corridor links, admin hotel photo checks still allow insecure or placeholder links, and three existing unit tests reflect retired contracts. This work commits the verified vendor sync files in their own commit, adds the seven missing Gulf airport entries and a validated corridor helper, filters unmapped pairs across sitemaps and ticket cards, aligns admin hotel image checks with public display rules, and updates the stale checks alongside a new regression suite.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Super Admin / Maintainer, I want the 7 pre-existing vendor-sync hardening files cleanly verified and isolated in their own commit with scheduled sync paused, and I want admin hotel image saves and previews to reject `http://`, stock placeholder hosts, `/brand/*`, and `og-share` URLs before bad media enters PostgreSQL.
- As a Pilgrim browsing `/group-tickets` or arriving from Search on `/group-tickets/peshawar-to-ras-al-khaimah` or `/group-tickets/islamabad-to-ras-al-khaimah`, I want regional Gulf corridors to resolve cleanly (`200 OK`) and unmapped vendor airport pairs never to emit `404` links or sitemap entries.
- As an Engineer running CI checks, I want the 3 stale unit assertions reconciled with the real PostHog/IndexNow rewrites, ledger entry shapes, and `revalidateInventorySeoPaths` contract alongside deterministic regression coverage for Slice 78.

**Acceptance criteria**:
- **AC-1 (Dedicated Vendor-Sync Housekeeping Commit)**: Before any Slice 78 source edits begin, the 7 pre-existing dirty vendor-sync files (`web/docs/audit/runbooks/RB-11-vendor-drip-sync-ops.md`, `web/lib/domain/vendor-sync.ts`, `web/lib/vendor-sync-runner/orchestrator.ts`, `web/lib/vendor-sync-runner/types.ts`, `web/tests/unit/phase2-runner-hardening.test.ts`, `web/tests/unit/vendor-drip-sync-runner.test.ts`, and `web/tests/unit/vendor-sync-engine.test.ts`) shall pass `npx eslint` across all 6 TypeScript files and `npx vitest run --maxWorkers=1` across all 3 unit suites plus a staged-diff secret scan, and shall be committed in their own dedicated housekeeping commit without unrelated modifications while leaving local `~/.alramlah-vendor-sync/config.json` untouched and invoking zero vendor API requests from this slice (`CONST-SYNC-01`, `CONST-SYNC-03`). *(Execution record: committed at `bd55fd5`; local `config.json` was already `enabled: true` with `disabledVendors: ["saer"]` and scheduled task `AlRamlah-VendorDripSync` active from the user's prior 3-vendor sync run, so it was intentionally left untouched and reported rather than overwritten.)*
- **AC-2 (7 Regional Gulf IATA Entries in `AIRPORT_DIRECTORY`)**: `web/lib/seo/slugs.ts` (`AIRPORT_DIRECTORY`, where `TUU` and `YNB` are already mapped) shall add the 7 missing regional Gulf entries:
  - `RKT` → `citySlug: "ras-al-khaimah"`, `cityName: "Ras Al Khaimah"`, `airportName: "Ras Al Khaimah International Airport"`, `country: "United Arab Emirates"`
  - `SLL` → `citySlug: "salalah"`, `cityName: "Salalah"`, `airportName: "Salalah International Airport"`, `country: "Oman"`
  - `AAN` → `citySlug: "al-ain"`, `cityName: "Al Ain"`, `airportName: "Al Ain International Airport"`, `country: "United Arab Emirates"`
  - `FJR` → `citySlug: "fujairah"`, `cityName: "Fujairah"`, `airportName: "Fujairah International Airport"`, `country: "United Arab Emirates"`
  - `OHS` → `citySlug: "sohar"`, `cityName: "Sohar"`, `airportName: "Sohar Airport"`, `country: "Oman"`
  - `HAS` → `citySlug: "hail"`, `cityName: "Hail"`, `airportName: "Hail International Airport"`, `country: "Saudi Arabia"`
  - `ABT` → `citySlug: "al-baha"`, `cityName: "Al Baha"`, `airportName: "Al-Baha Domestic Airport"`, `country: "Saudi Arabia"`
  so `resolveAirportDirectoryEntry` and `parseCorridorRouteSlug` cleanly resolve `/group-tickets/peshawar-to-ras-al-khaimah` (`PEW` → `RKT`), `/group-tickets/islamabad-to-ras-al-khaimah` (`ISB` → `RKT`), and all remaining regional corridors without colliding with `"-to-"`.
- **AC-3 (`buildValidCorridorRouteSlug` Helper)**: `web/lib/seo/slugs.ts` shall export `buildValidCorridorRouteSlug(originCode: string, destCode: string): string | null` returning `parseCorridorRouteSlug(buildCorridorRouteSlug(originCode, destCode))?.routeSlug ?? null`, so valid known distinct airport pairs return `"<originSlug>-to-<destSlug>"` while unknown codes (`"ZZZ"`), empty strings, or identical/aliased endpoints (`"LHE"`/`"LHE"`, `"rawalpindi"`/`"ISB"`) return `null`, leaving `buildCorridorRouteSlug(originCode, destCode)` untouched for backward compatibility.
- **AC-4 (`getPopularPublicTicketCorridors` Unmapped-Route `404` Guard)**: `getPopularPublicTicketCorridors` in `web/lib/seo/corridor-queries.ts` (`L230–240`) shall filter cached corridors via `parseCorridorRouteSlug(corridor.routeSlug) !== null` **before** slicing `.slice(0, safeLimit)` (and `getTicketCorridorPageData` `L360–372` shall likewise filter `relatedFromOrigin` and `relatedToDestination` via `parseCorridorRouteSlug(c.routeSlug) !== null`), ensuring unmapped vendor airport codes never emit `404` corridor URLs into `web/app/sitemap.ts` (`L202`), `web/app/(public)/group-tickets/[route]/page.tsx` (`generateStaticParams` `L48`), `web/app/(public)/group-tickets/page.tsx` (`L37`), or `web/app/(public)/page.tsx` (`L322`).
- **AC-5 (`GroupTicketsExplorer` Plain-Text Fallback for Unmapped Pairs)**: `web/components/public/group-tickets-explorer.tsx` (`L101`, `L2299–2302`, `L2526–2538`) shall replace `buildCorridorRouteSlug` with `buildValidCorridorRouteSlug(ticket.originCode, ticket.destinationCode)`; when `corridorSlug` is non-null, it shall render `<Link href={`/group-tickets/${corridorSlug}`}>`, and when `corridorSlug === null`, it shall render plain non-link text (zero `<Link>` element and zero `href` prefetch).
- **AC-6 (Admin Hotel Image URL Validation Alignment)**: `web/app/actions/catalog.ts` (`hardenedHotelSchema` `L279–309` and `updateHotelGallerySchema` `L803–826`) and `web/components/admin/catalog/hotel-dialog.tsx` (`isRenderablePreviewUrl` `L85–100`, consumed at `L807` and `L1340`) shall validate non-empty cover `imageUrl` and `galleryUrls` entries via `sanitizeSafeHotelPhotoUrl(val) !== null` (imported from `@/lib/domain/hotel-canonical`), rejecting `http://`, placeholder stock hosts (`images.unsplash.com`, `plus.unsplash.com`, `source.unsplash.com`), `/brand/*`, `/airlines/*`, `/logo*`, `/icon*`, `/opengraph-image*`, and `og-share` URLs immediately with a clear error message, while leaving empty cover `imageUrl: ""` on `hardenedHotelSchema`, optional `imageUrl: undefined` on `updateHotelGallerySchema`, valid `https://` R2 and verified property paths (including `https://alramlahtravels.com/images/*` and `/hotels/*`), and all unrelated `safeOptionalHttpUrlSchema` callers (`L982`, `L1525`, `L1766`, `L3022–3026`) intact.
- **AC-7 (3 Reconciled Stale Unit Tests & Slice 78 Regression Suite)**:
  - `web/tests/unit/slice-e-observability-and-privacy.test.tsx` (`L179–205`) shall update **both** `usRewrites` (`L179–189`) and `euRewrites` (`L195–205`) assertions to account for the prepended IndexNow TXT rewrite (`/:key([A-Za-z0-9-]{16,128}).txt` → `/api/indexnow-key?key=:key` at index `[0]`) alongside the two `/ingest/*` PostHog rewrites instead of assuming `/ingest/static/:path*` sits at `[0]`.
  - `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx` (`L1492–1516`) shall update mocked `schema.applicationPayments` rows from `{ verifiedTotal }` to real ledger entry shapes `{ amountPkr, entryType: "payment", verifiedAt, voidedAt: null }` matching `voucher-loader.ts:227–237` and `summarizeLedgerEntries`, while continuing to supply `verifiedTotal` (either via `columns && "verifiedTotal" in columns` branching in `createSelectChain` at `L410–425` or matching mock fields) so Step 3 (`ApplicationVoucherPage` at `L1523`, which queries `{ verifiedTotal: sql<number>... }` directly) continues to pass.
  - `web/tests/unit/umrah-lifecycle-and-explorer.test.tsx` (`L466`) shall update its `app/actions/groups.ts` source assertion from `revalidatePublicSeoPaths(` to `revalidateInventorySeoPaths(`.
  - Add `web/tests/unit/slice-78-housekeeping-and-corridors.test.tsx` (`covers: AC-2`, `AC-3`, `AC-4`, `AC-5`, `AC-6`) verifying all 7 Gulf IATA codes, `peshawar-to-ras-al-khaimah` and `islamabad-to-ras-al-khaimah`, `buildValidCorridorRouteSlug`, `getPopularPublicTicketCorridors` unmapped skipping, `GroupTicketsExplorer` non-link fallback, and admin hotel image validation (`hardenedHotelSchema` / `upsertHotel`, `updateHotelGalleryUrls`, `isRenderablePreviewUrl`).

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Two-Commit Isolation (Verified Vendor-Sync Commit + Targeted Corridor/Media/Test Fixes)

Separates the already-coherent vendor-sync hardening diffs into their own clean commit first (with zero extra edits and paused local config), then lands the minimal Gulf IATA additions, shared `parseCorridorRouteSlug` / `sanitizeSafeHotelPhotoUrl` guards, and 3 stale unit test fixes without Drizzle schema migrations or collateral churn in unrelated catalog actions.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `check` (`web/.agents/skills/check/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No Drizzle PostgreSQL schema changes or SQL migrations required (`verify-cdd.mjs` Gate 9 migration/snapshot parity stays untouched).

- **Directory & Corridor Helpers (`web/lib/seo/slugs.ts`, `web/lib/seo/corridor-queries.ts`)**:
  - Extend `AIRPORT_DIRECTORY` (`slugs.ts:233–439`) with `RKT`, `SLL`, `AAN`, `FJR`, `OHS`, `HAS`, and `ABT`.
  - Add `export function buildValidCorridorRouteSlug(originCode: string, destCode: string): string | null`:
    ```ts
    const candidate = buildCorridorRouteSlug(originCode, destCode)
    return parseCorridorRouteSlug(candidate)?.routeSlug ?? null
    ```
  - Update `getPopularPublicTicketCorridors` (`corridor-queries.ts:230–240`) to filter `corridors.filter((c) => parseCorridorRouteSlug(c.routeSlug) !== null)` **before** `.slice(0, safeLimit)`, and filter `relatedFromOrigin` / `relatedToDestination` inside `getTicketCorridorPageData` (`L360–372`) with `parseCorridorRouteSlug(c.routeSlug) !== null`.
- **Ticket Explorer Non-Link Guard (`web/components/public/group-tickets-explorer.tsx`)**:
  - Replace `buildCorridorRouteSlug` (`L101`, `L2299–2302`) with `buildValidCorridorRouteSlug`.
  - At `L2526–2538`, render `<Link href={`/group-tickets/${corridorSlug}`}>` when `corridorSlug !== null`, and `<span className="text-xs font-medium text-muted-foreground">{ticket.originCode} to {ticket.destinationCode} flights</span>` (non-interactive text, zero prefetch) when `corridorSlug === null`.
- **Hotel Media Validation (`web/app/actions/catalog.ts`, `web/components/admin/catalog/hotel-dialog.tsx`)**:
  - Reuse `sanitizeSafeHotelPhotoUrl` from `@/lib/domain/hotel-canonical` inside:
    - `hardenedHotelSchema` (`catalog.ts:279–309`): `imageUrl` allows `""` or `sanitizeSafeHotelPhotoUrl(val) !== null`; `galleryUrls` elements require `sanitizeSafeHotelPhotoUrl(val) !== null`.
    - `updateHotelGallerySchema` (`catalog.ts:803–826`): optional `imageUrl` requires `sanitizeSafeHotelPhotoUrl(val) !== null`; `galleryUrls` elements require `sanitizeSafeHotelPhotoUrl(val) !== null` (`max(2048)`).
    - `isRenderablePreviewUrl(raw)` (`hotel-dialog.tsx:85–100`): delegates directly to `sanitizeSafeHotelPhotoUrl(raw) !== null`.

### State Transitions

1. **Git Commit Sequence**:
   - **Commit 1**: Run ESLint + 3 Vitest suites + diff secret scan → `git add` exclusively the 7 pre-existing dirty vendor-sync files → commit (`vendor-sync` housekeeping).
   - **Commit 2**: Implement Slice 78 changes (`slugs.ts`, `corridor-queries.ts`, `group-tickets-explorer.tsx`, `catalog.ts`, `hotel-dialog.tsx`, 3 updated unit tests, `slice-78-housekeeping-and-corridors.test.tsx`, spec & governance files) → run full release gates → commit.
2. **Corridor Link & Sitemap Resolution**:
   - Known distinct IATA pair (e.g., `PEW` + `RKT`) → `buildValidCorridorRouteSlug` returns `"peshawar-to-ras-al-khaimah"` → included in `getPopularPublicTicketCorridors`, `sitemap.xml`, `generateStaticParams`, and `<Link>` on ticket cards → `/group-tickets/peshawar-to-ras-al-khaimah` renders `200 OK`.
   - Unknown or identical IATA pair (e.g., `PEW` + `ZZZ`, or `LHE` + `LHE`) → `buildValidCorridorRouteSlug` returns `null` and `parseCorridorRouteSlug` returns `null` → excluded from `getPopularPublicTicketCorridors` / `sitemap.xml` / `generateStaticParams` / related corridors, and rendered as plain text in `<GroupTicketsExplorer />`.

### API Surface (Server Actions & Route Handlers)

Reuses existing Server Actions (`0` new routes or actions; only hotel Zod refinements tighten):

| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `upsertHotel` (`web/app/actions/catalog.ts`) | Server Action | `requireSuperAdmin()` | `hardenedHotelSchema` | `imageUrl`, `galleryUrls`, hotel metadata | `{ success, data }` | `401`, `403`, `422` (`http://`, Unsplash, `/brand/*`, `og-share`), `INVALID_MEDIA_BINARY` |
| `updateHotelGalleryUrls` (`web/app/actions/catalog.ts`) | Server Action | `requireSuperAdmin()` | `updateHotelGallerySchema` | `hotelId`, `imageUrl?`, `galleryUrls` | `{ success, data }` | `401`, `403`, `422` (`http://`, Unsplash, `/brand/*`, `og-share`), `INVALID_MEDIA_BINARY` |

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| Commit 1 (`vendor-sync` housekeeping) | Clean Git commit containing strictly the 7 pre-existing dirty files; `~/.alramlah-vendor-sync/config.json` `enabled: false` | Working tree diff (`git status --short`), `RB-11-vendor-drip-sync-ops.md`, `CONST-SYNC-01`..`03` |
| `AIRPORT_DIRECTORY` (`RKT`, `SLL`, `AAN`, `FJR`, `OHS`, `HAS`, `ABT`) | Canonical `code`, `citySlug`, `cityName`, `airportName`, `country` | `web/lib/seo/slugs.ts` (`AIRPORT_DIRECTORY`) |
| `buildValidCorridorRouteSlug(originCode, destCode)` | Validated `<originSlug>-to-<destSlug>` or `null` | `buildCorridorRouteSlug()` + `parseCorridorRouteSlug()` in `web/lib/seo/slugs.ts` |
| `getPopularPublicTicketCorridors` & `getTicketCorridorPageData` | Filtered `PopularTicketCorridorDto[]` with 100% resolvable `routeSlug`s | `loadAllPopularTicketCorridorsCached()` + `parseCorridorRouteSlug()` in `web/lib/seo/corridor-queries.ts` |
| `GroupTicketsExplorer` card footer (`L2299`, `L2526`) | `<Link href="/group-tickets/...">` when valid, or plain `<span>` text when `null` | `buildValidCorridorRouteSlug(ticket.originCode, ticket.destinationCode)` |
| `hardenedHotelSchema`, `updateHotelGallerySchema` & `isRenderablePreviewUrl` | Accepted `""` / valid `https://` / safe `/hotels/*` paths vs rejected `http://`, stock, `/brand/*`, `og-share` | `sanitizeSafeHotelPhotoUrl()` in `web/lib/domain/hotel-canonical.ts` |
| Reconciled unit tests (`slice-e`, `slice-b`, `umrah-lifecycle`) | Expected IndexNow + `/ingest/*` rewrites; `{ amountPkr, entryType, verifiedAt, voidedAt }` + `verifiedTotal`; `revalidateInventorySeoPaths(` | `web/next.config.ts:321–334`, `voucher-loader.ts:227–237`, `voucher/page.tsx:86–96`, `web/app/actions/groups.ts:212` |

### Security, AuthZ, Zod & SAR-Redaction Check

- **AuthN / AuthZ**: `upsertHotel` and `updateHotelGalleryUrls` continue to require `requireSuperAdmin()` (`CONST-SEC-02`). No public or staff bypass introduced.
- **Input & XSS/SSRF Hygiene**: Replacing `isSafeUrlOrPath(..., true)` with `sanitizeSafeHotelPhotoUrl(val) !== null` on hotel cover and gallery schemas closes insecure `http://`, stock placeholder, `/brand/*`, and `og-share` acceptance while retaining XSS scheme blocking (`javascript:`, `data:`, `vbscript:`, `file:`, `blob:`, `//`, `/\`) and `verifyCatalogImageUrls` R2 binary checks. `safeOptionalHttpUrlSchema` stays untouched for non-hotel entities (`upsertVehicle`, `upsertZiyaratPlace`, `upsertAirline`, `updateAgencySettings`) where existing contracts apply.
- **Wholesale Cost & PII Redaction**: Zero wholesale SAR or vendor net columns exposed; zero live vendor HTTP traffic triggered during housekeeping commit (`CONST-SYNC-03`); `.env.audit` (`CONST-SEC-08`) enforced in tests.

### UI & Design Direction

- **Surface Mode**: `Operate` (`web/components/admin/catalog/hotel-dialog.tsx`) / `Persuade` (`web/components/public/group-tickets-explorer.tsx`).
- **Theme & Token Discipline**: Single light Haramain palette (`text-muted-foreground` on plain-text unmapped route fallback; existing `text-gold-text` on valid corridor `<Link>`), `text-xs` (`>= 12px`), zero raw em-dashes in JSX (`ui:lint` Gate 19).
- **Responsive & Slop Gates**: No new mobile overflow or tap-target changes; `npm run ui:lint` passes with `0` `FAIL`.

### Configuration Required

None — zero new environment variables, zero secrets, and zero Drizzle schema migrations required. `~/.alramlah-vendor-sync/config.json` remains `enabled: false`.

---

## Build Plan

- [ ] **Task 1 (Commit 1 — Vendor-Sync Housekeeping)**: Run `npx eslint` on the 6 dirty `.ts` files (`lib/domain/vendor-sync.ts`, `lib/vendor-sync-runner/types.ts`, `lib/vendor-sync-runner/orchestrator.ts`, `tests/unit/phase2-runner-hardening.test.ts`, `tests/unit/vendor-drip-sync-runner.test.ts`, `tests/unit/vendor-sync-engine.test.ts`), run `npx vitest run --maxWorkers=1` on those 3 unit test files, verify `~/.alramlah-vendor-sync/config.json` has `enabled: false` and staged diff has zero secrets, and commit ONLY the 7 pre-existing vendor-sync files in a dedicated commit — satisfies **AC-1**
- [ ] **Task 2 (Gulf IATA Expansion & Validated Corridor Helper)**: Update `web/lib/seo/slugs.ts` to add `RKT`, `SLL`, `AAN`, `FJR`, `OHS`, `HAS`, and `ABT` to `AIRPORT_DIRECTORY` (`L233–439`) and export `buildValidCorridorRouteSlug(originCode, destCode)` — satisfies **AC-2**, **AC-3**
- [ ] **Task 3 (Corridor `404` Guards Across Queries & Ticket Cards)**: Update `web/lib/seo/corridor-queries.ts` (`getPopularPublicTicketCorridors` `L230–240` and `getTicketCorridorPageData` `L360–372`) to filter via `parseCorridorRouteSlug(c.routeSlug) !== null` before slicing, and update `web/components/public/group-tickets-explorer.tsx` (`L101`, `L2299–2302`, `L2526–2538`) to use `buildValidCorridorRouteSlug` and render plain non-link text when `null` — satisfies **AC-4**, **AC-5**
- [ ] **Task 4 (Admin Hotel Image Validation Alignment)**: Update `web/app/actions/catalog.ts` (`hardenedHotelSchema` `L279–309` and `updateHotelGallerySchema` `L803–826`, leaving `safeOptionalHttpUrlSchema` and its non-hotel callers untouched) and `web/components/admin/catalog/hotel-dialog.tsx` (`isRenderablePreviewUrl` `L85–100`) to use `sanitizeSafeHotelPhotoUrl(val) !== null` from `@/lib/domain/hotel-canonical` — satisfies **AC-6**
- [ ] **Task 5 (Reconcile 3 Stale Tests & Author `slice-78`)**: Update `web/tests/unit/slice-e-observability-and-privacy.test.tsx` (`L179–205` US & EU rewrites), `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx` (`L1492–1516` ledger rows + `verifiedTotal` compatibility with `ApplicationVoucherPage`), and `web/tests/unit/umrah-lifecycle-and-explorer.test.tsx` (`L466` `revalidateInventorySeoPaths(`); write `web/tests/unit/slice-78-housekeeping-and-corridors.test.tsx` (`covers: AC-2`..`AC-6`); run all verification gates (`cdd:check`, `ui:lint`, typecheck, ESLint, Vitest, standalone build with `PG_POOL_MAX=1`) — satisfies **AC-2**–**AC-7**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SYNC-01`, `CONST-SYNC-02`, `CONST-SYNC-03` | `phase2-runner-hardening.test.ts`, `vendor-drip-sync-runner.test.ts`, `vendor-sync-engine.test.ts` | `npx eslint` + `npx vitest run` + clean 7-file commit + `enabled: false` check |
| **AC-2** | `CONST-SEO-01`, `CONST-SEO-02` | `web/tests/unit/slice-78-housekeeping-and-corridors.test.tsx`, `flight-matrix-and-corridors.test.ts` | `npm test` (`RKT`..`ABT` + `peshawar-to-ras-al-khaimah` & `islamabad-to-ras-al-khaimah`) |
| **AC-3** | `CONST-SEO-02` | `web/tests/unit/slice-78-housekeeping-and-corridors.test.tsx`, `flight-matrix-and-corridors.test.ts` | `npm test` (`buildValidCorridorRouteSlug` valid vs `null` for `ZZZ`/same airport) |
| **AC-4** | `CONST-SEO-01`, `CONST-SEO-02` | `web/tests/unit/slice-78-housekeeping-and-corridors.test.tsx`, `slices-58-61-seo-serp-and-social.test.tsx` | `npm test` (`getPopularPublicTicketCorridors` filters `ZZZ` before limit) |
| **AC-5** | `CONST-SEO-02`, `CONST-UI-05` | `web/tests/unit/slice-78-housekeeping-and-corridors.test.tsx`, `slice-76`, `slice-77` | `npm test` + `npm run ui:lint` (no `<Link>` rendered when pair unmapped) |
| **AC-6** | `CONST-SEC-02`, `CONST-SEC-03` | `web/tests/unit/slice-78-housekeeping-and-corridors.test.tsx`, `slice-74-hotels-and-quick-quote-drawer.test.tsx` | `npm test` (`http://`, Unsplash, `/brand/*`, `og-share` rejected; `""` & R2 `https://` accepted; non-hotel schemas intact) |
| **AC-7** | `CONST-DOM-08`, `CONST-SEC-08`, `CONST-SEO-02` | `slice-e-observability-and-privacy.test.tsx`, `slice-b-public-funnel-and-vouchers.test.tsx`, `umrah-lifecycle-and-explorer.test.tsx`, `slice-78-housekeeping-and-corridors.test.tsx` | `npm test` (`0` stale assertion failures) |

**Critical Test Scenarios**:
- **Happy Path**: `parseCorridorRouteSlug("peshawar-to-ras-al-khaimah")` resolves `PEW` → `RKT`; `buildValidCorridorRouteSlug("ISB", "RKT")` returns `"islamabad-to-ras-al-khaimah"`; `getPopularPublicTicketCorridors` returns valid Gulf corridors; `upsertHotel` accepts `""` and `"https://r2.alramlahtravels.com/hotels/real.webp"`, covering **AC-2**, **AC-3**, **AC-4**, **AC-6**.
- **Failure & Edge Boundaries**: `buildValidCorridorRouteSlug("PEW", "ZZZ")` and `buildValidCorridorRouteSlug("LHE", "LHE")` return `null`; `getPopularPublicTicketCorridors(12)` drops `ZZZ` routes before slicing; `GroupTicketsExplorer` renders text without `<Link href="/group-tickets/...">` for `ZZZ`; `upsertHotel` and `updateHotelGalleryUrls` reject `http://r2.alramlahtravels.com/a.webp`, `https://images.unsplash.com/photo-1`, `/brand/makkah-haram.webp`, and `https://alramlahtravels.com/og-share-1200x630.png`, covering **AC-3**–**AC-6**.
- **Stale Test Edge Cases**: `slice-e` passes for both US and EU PostHog configs alongside IndexNow `[0]` rewrite; `slice-b` passes both `resolvePublicVoucherByToken` (`summarizeLedgerEntries` on `{ amountPkr, entryType, verifiedAt, voidedAt }`) AND `ApplicationVoucherPage` (`verifiedTotal` column query); `umrah-lifecycle` verifies `revalidateInventorySeoPaths(` in `app/actions/groups.ts`, covering **AC-7**.

**Release Gates Required**:
- `npx eslint` + `npx vitest run --maxWorkers=1` on the 7 vendor-sync files prior to Commit 1
- `npm run cdd:check` (`9/9 PASS`)
- `npm run ui:lint -- "components/public/group-tickets-explorer.tsx" "components/admin/catalog/hotel-dialog.tsx"` (`0 FAIL`)
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npx vitest run --maxWorkers=1` targeting `slice-78`, `slice-e`, `slice-b`, `umrah-lifecycle`, `flight-matrix-and-corridors`, `slices-58-61`, `slice-74`, `slice-76`, `slice-77`, and `remediation-studio-actions-ui`
- `$env:PG_POOL_MAX = "1"; npm run build`

---

## Context, Options Considered & Consequences

### Context

Between Slice 77 (`0057`) and Slice 79 (`0059`), 7 vendor-sync hardening files were already verified in the local tree but uncommitted, live crawl logs revealed `404`s on `/group-tickets/peshawar-to-rkt` and `/group-tickets/islamabad-to-rkt` alongside 6 other unmapped Gulf IATA codes (`SLL`, `AAN`, `FJR`, `OHS`, `HAS`, `ABT`), admin hotel media inputs could still save `http://` or placeholder stock/brand URLs that the public storefront (`Spec 0054`) silently hid, and 3 existing unit tests still asserted older `next.config.ts`, ledger query, and `revalidatePublicSeoPaths` details.

### Options Considered

1. **Option 1 — Two-Commit Isolation + Shared Guard Reuse (`parseCorridorRouteSlug` & `sanitizeSafeHotelPhotoUrl`)**: Commit the 7 vendor-sync files verbatim first, then add the 7 Gulf codes and reuse existing `parseCorridorRouteSlug` and `sanitizeSafeHotelPhotoUrl` helpers for corridors and hotel media.
   - *Pros*: Clean Git history without vendor-sync noise, zero duplicated validation regexes, zero impact on unrelated catalog schemas, zero DB migrations.
   - *Cons*: Existing legacy DB rows with `http://` or brand hotel URLs are left to operational cleanup (`0054`) while new saves and previews block them cleanly.
2. **Option 2 — Bundle Vendor-Sync Diffs into Slice 78 & Harden `safeOptionalHttpUrlSchema` Globally**: Mix the 7 vendor-sync files with Slice 78 edits and disallow `http://` across vehicles, ziyarat, airlines, and settings URLs.
   - *Pros*: Fewer commits and stricter global schema.
   - *Cons*: Pollutes Slice 78 diff review and risks breaking non-hotel catalog or agency social URL tests unnecessarily.

### Rationale

Option 1 keeps commit review crisp (`CONST-SYNC-01`), reuses authoritative domain validators (`parseCorridorRouteSlug` and `sanitizeSafeHotelPhotoUrl`) instead of duplicating rules, and keeps all changes strictly scoped to the verified failures.

### Consequences

- **Positive**: Clean working tree with verified vendor-sync history; `200 OK` responses on `peshawar-to-ras-al-khaimah` and `islamabad-to-ras-al-khaimah`; zero unmapped-IATA `404` links in `sitemap.xml`, `generateStaticParams`, or `GroupTicketsExplorer`; instant admin feedback against insecure/placeholder hotel URLs; and green baseline unit suites before Slice 79 begins.
- **Negative / Tradeoffs**: Tickets whose airports are truly unknown to `AIRPORT_DIRECTORY` display plain route text without a corridor drill-down link until added to `AIRPORT_DIRECTORY`.
- **Neutral**: Zero Drizzle schema changes, zero new environment variables, and `~/.alramlah-vendor-sync/config.json` remains paused (`enabled: false`).

### References & Follow-Up

- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`RB-11-vendor-drip-sync-ops.md`](../audit/runbooks/RB-11-vendor-drip-sync-ops.md) · [`DESIGN.md`](../../../DESIGN.md) · [`PRODUCT.md`](../../../PRODUCT.md)
- [ ] Execute `/develop` Tasks 1–5 for Slice 78 (`0058`), pass Commit 1 + Commit 2 verification gates, and let the Orchestrator update `scope.md`, `INDEX.md`, `web/AGENTS.md`, and root `AGENTS.md`.
