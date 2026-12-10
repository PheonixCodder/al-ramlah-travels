# 0048. Storefront UX, Hotel Maps & R2 Galleries, Cross-Vendor Dedup, Studio Scale & SEO Hygiene

**Date**: 2026-12-09
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #72 (`Slice 68`)
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-DOM-05`, `CONST-DOM-07`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-08`, `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- `web/lib/umrah/{display-formatters,flight-matrix-engine}.ts`, `web/app/api/public/umrah-flights/[slug]/options/route.ts`
- `web/components/public/{hotel-gallery-lightbox.tsx,hotels-city-explorer.tsx,group-booking-modal.tsx}`, `web/components/public/umrah/umrah-flight-board.tsx`, `web/components/public/booking/umrah-option-booking-drawer.tsx`, `web/components/seo/hotel-detail-spoke-view.tsx`
- `web/app/(public)/umrah-packages/{from-[city]/page.tsx,[slug]/page.tsx,[slug]/[facet]/page.tsx}`, `web/app/api/admin/vendor-sync/route.ts`, `web/app/sitemap.ts`
- `web/lib/seo/{public-queries,package-redirects,hotel-spokes,revalidate-public,umrah-facets,corridor-queries,json-ld}.ts`
- `web/app/actions/{studio-queries,vendor-sync,catalog}.ts`, `web/app/admin/(dashboard)/studio/page.tsx`
- `web/components/admin/hubs/studio-hub-client.tsx`, `web/components/admin/studio/{package-workbench-client,group-tickets-workbench-client,vendor-sync-inbox-client}.tsx`, `web/components/admin/catalog/{hotels-client,hotel-dialog}.tsx`
- `web/tests/integration/server-actions-authz.test.ts`, `web/tests/unit/{flight-matrix-and-corridors,umrah-flight-matrix-resilience,phase3-storefront-studio-seo-spec0048}.test.ts`
- `web/docs/{specs/0048-storefront-ux-hotel-maps-dedup-studio-scale-and-seo.md,scope/scope.md,INDEX.md}`, `AGENTS.md`, `web/AGENTS.md`, `web/app/{(public),admin}/AGENTS.md`
**UI Surface Mode**: Persuade, Read & Operate (Public Storefront, Hotel Spokes & Gallery Lightbox; Admin Studio & Catalog)

---

## Summary

Slice 68 completes the final **18 Phase 3 findings** from the 4-vendor forensic audit (`E-016`, `E-044`, `E-046`, `E-048` UI, `E-049`–`E-051`, `E-053`, `E-055`–`E-058`, `E-060`–`E-065`), closing **138/138 (100%)** of the master audit across Specs `0046`, `0047`, and `0048`. It eliminates cross-vendor duplicate flights and tickets on public pages, fixes gateway/facet query-string filtering, brings Google Maps links and R2 photo galleries (`HotelGalleryLightbox`) to hotel spokes and expanded Umrah matrices, scales Admin Studio to 4-vendor volumes via 50-row server pagination and a dedicated Staged Review Queue, adds Catalog duplicate merging and adjacent-swap reordering, and tightens canonical sitemaps, hotel spokes, JSON-LD, and IndexNow hygiene.

### 3 Confirmed Product & UX Decisions
1. **Cross-Vendor Identical-Flight & Ticket Deduplication (`E-016`)**: Deduplicate active `with_flight` public matrix flights by canonical physical flight key `(gatewayCode:outboundDate:returnDate|ow:normalizeFlightNumberKey(flightNo):durationDays)` inside `flight-matrix-engine.ts` and `group_tickets` inside `lib/seo/public-queries.ts` (`deduplicatePublicGroupTickets`). Collapse duplicate supplier feeds into **1 clean public card** merging canonical `(makkahCanonicalKey, madinahCanonicalKey, makkahNights, madinahNights)` hotel options, selecting the **cheapest active supplier** per option with automatic sold-out failover and non-summed `Math.max(...)` seats while preserving `sourcePackageId`/`sourceDepartureId` provenance on checkout and keeping per-supplier inventory uncollapsed for `super_admin` in `/admin/studio`.
2. **Full Haramain Hotel Maps & R2 Photo Gallery Surface (`E-050`)**:
   - `/hotels/[city]/[hotelSlug]`: Render `<HotelGalleryLightbox />` (`imageUrl` + deduplicated `galleryUrls`, stripping unsafe schemes), prominent **"Open in Google Maps"** external CTAs (`googleMapsUrl`), and Schema.org `hasMap` + `geo` (`GeoCoordinates`).
   - `/hotels/makkah` & `/hotels/madinah`: Render compact **"Map"** external links and `"N photos"` pills on verified hotel cards.
   - Expanded Umrah Flight Matrix & `UmrahOptionBookingDrawer`: Hydrate canonical hotel metadata across `#1..#512` options, displaying a compact verified R2 thumbnail (only when present, zero broken placeholders) plus clickable Map and hotel spoke links.
3. **4-Vendor Scale Admin Studio & Catalog (`E-058`, `E-060`)**:
   - Server-paginate `/admin/studio` Packages & Tickets workbenches (`50`/page, sorted `isActive DESC, sortOrder ASC, updatedAt DESC`) with debounced search/vendor/status filters via `app/actions/studio-queries.ts`, eliminating the 1,500-row cap and multi-MB SSR payloads.
   - Add a `super_admin`-only server-paginated **Staged Review Queue** backed by `vendor_sync_items WHERE status = 'staged'`.
   - Add **"Unverified"** & **"Potential Duplicates"** filters, a one-click **"Merge Into..."** modal (`mergeHotelsAction`), nullable stars/distance + `isVerified` + Google Maps URL + Lat/Lng Haram distance calculator (`computeHaramDistanceMeters`) inside `HotelDialog`, and adjacent-swap reordering (`swapCatalogEntityOrderAction`) removing the `.max(250)` array limit.

---

## Traceability Table — Phase 3 Audit Findings (`18` Findings)

| Finding | Sev | Component / Location | Resolution & Authoritative Anchors | Criterion |
| :--- | :---: | :--- | :--- | :--- |
| **`E-016`** | **P1** | `flight-matrix-engine.ts`, `public-queries.ts`, `umrah-option-booking-drawer.tsx` | Added `computeCanonicalFlightKey`, `deduplicateCanonicalBoardFlights`, `mergeCanonicalInternalFlightEntries` (cheapest active supplier failover, `Math.max` seats, `sourcePackageId`/`sourceDepartureId` routing) and `deduplicatePublicGroupTickets`. | **AC-1**, **AC-2** |
| **`E-044`** | **P0** | `app/(public)/umrah-packages/[slug]/page.tsx`, `[slug]/[facet]/page.tsx` | Added `searchParams?: Promise<...>` to both routes, `await searchParams` into `parseUmrahBoardSearchParams`, and overlaid locked city/facet filters while preserving room, sort, budget & Page 2+ state. | **AC-3** |
| **`E-046`** | **P1** | `display-formatters.ts`, `public-queries.ts`, `studio-queries.ts`, `studio/page.tsx` | Extracted shared `maskPublicVendorCode` replacing `/^(?:sar\|upk\|tfc\|jnh\|saer\|upsky\|jinnah)-/i` with `"ART-"` across public matrix, `toPublicGroupPackageDto`, `hydratePublicGroupTickets`, and `staff` Studio projections. | **AC-4** |
| **`E-048` UI** | **P1** | `group-booking-modal.tsx` | Added `childrenWithoutBed` stepper when `childWithoutBedPricePkr > 0` (`partySeatCount = adults + children + effectiveChildrenWithoutBed`) and aligned `MIN_HOTEL_BEDS_BY_ROOM_TYPE` UI guards. | **AC-7** |
| **`E-049`** | **P1** | `flight-matrix-engine.ts`, `options/route.ts`, `umrah-flight-board.tsx` | Added `"unknown"` distance band (`null && !isShuttle`), `"Load More Options"` `offset` pagination past `600`, and `SLIM_FALLBACK_CACHE_TTL_MS = 30_000` whenever `isSlimFallback` / `SYNC_ENRICH_BUDGET_MS` triggers. | **AC-5** |
| **`E-050`** | **P1** | `flight-matrix-engine.ts`, `hotel-gallery-lightbox.tsx`, `hotel-detail-spoke-view.tsx`, `hotels-city-explorer.tsx`, `umrah-option-booking-drawer.tsx` | `loadSinglePackageEntries` & index builder collect `#1..#512` sync hotel names BEFORE querying `hotels` + `hotel_aliases`; built `<HotelGalleryLightbox />` + Map CTAs + drawer/matrix R2 thumbnails & hotel spoke links. | **AC-6** |
| **`E-051`** | **P1** | `options/route.ts`, `flight-matrix-engine.ts`, `umrah-flight-board.tsx` | Validated optional `maxPricePkr` (`1..50_000_000`) in `GET /api/public/umrah-flights/[slug]/options`, enforced ceiling inside `queryPublicFlightHotelOptions`, and forwarded `maxPricePkr` from `UmrahFlightBoard`. | **AC-5** |
| **`E-053`** | **P1** | `lib/seo/package-redirects.ts`, `app/sitemap.ts` | Widened `EPHEMERAL_DATE_HASH_SLUG_RE` (`-(?:20\d{2}-\d{2}-\d{2}\|flexible\|scheduled)-[0-9a-f]{4,}(?:-\d+)?$`) and filtered `selectCanonicalIndexablePackages()` on DB truth (`isNull(supplierId)` or `isCuratedInStudio = true`). | **AC-8** |
| **`E-055`** | **P1** | `lib/seo/hotel-spokes.ts`, `flight-matrix-engine.ts` | Hydrated `getHotelDetailSpokeData` via `findMatrixFlightsForHotel` across `#1..#512` of all 4 vendors, added `deduplicateVerifiedHotels` (`isVerified === true`), and gated `generateStaticParams` & hotel sitemaps. | **AC-8** |
| **`E-056`** | **P1** | `lib/seo/revalidate-public.ts`, `app/api/admin/vendor-sync/route.ts` | Added `revalidateInventorySeoPaths` (excluding `/privacy`, `/terms`, `/refund-policy`, `/cancellation-charges`, `/chargeback-policy` from IndexNow; fixing dynamic `[slug]/[facet]` & `hotels/[city]/[hotelSlug]` patterns) and removed duplicate `notifyIndexNow` in `route.ts`. | **AC-9** |
| **`E-057`** | **P1** | `flight-matrix-engine.ts`, `umrah-facets.ts`, `corridor-queries.ts`, `package-redirects.ts` | Exported unpaginated `getPublicUmrahMatrixSnapshot()` and `getPublicUmrahMatrixIndexEntries()` eliminating `pageSize: 500` truncation across facets, gateway corridors, hotel spokes, and Tier-2 redirect checks. | **AC-8** |
| **`E-058`** | **P1** | `app/actions/studio-queries.ts`, `studio/page.tsx`, `studio-hub-client.tsx`, `package-workbench-client.tsx`, `group-tickets-workbench-client.tsx`, `vendor-sync-inbox-client.tsx` | Replaced 1,500-row SSR load with `50`/page server-paginated queries (`isActive DESC, sortOrder ASC, updatedAt DESC`) and launched `super_admin` server-paginated **Staged Review Queue** (`status = 'staged'`). | **AC-10** |
| **`E-060`** | **P1** | `app/actions/catalog.ts`, `hotels-client.tsx`, `hotel-dialog.tsx` | Added `swapCatalogEntityOrderAction` (adjacent pair swap without 250-cap), `"unverified"` & `"duplicates"` filter tabs + `mergeHotelsAction` dialog in `HotelsClient`, and nullable stats / `isVerified` / Google Maps / Haram Haversine calculator in `HotelDialog`. | **AC-11** |
| **`E-061`** | **P1** | `app/actions/vendor-sync.ts`, `flight-matrix-engine.ts` | Added `{ includeInactive, includeWithoutFutureDepartures }` to `loadSinglePackageEntries` & `queryAdminFlightHotelOptions` and enabled both in `getAdminFlightOptionsAction` without polluting public single-package cache. | **AC-10** |
| **`E-062`** | **P2** | `umrah-flight-board.tsx`, `[slug]/page.tsx` | Rendered `"or similar"` badges, `giftedInclusions`, honest dynamic `land_only` copy, `departureId` share URLs, safe 2–3 char airline IATA chips, `(+1)` overnight arrival indicators, and `25`-row `DETAIL_MATRIX_PAGE_SIZE`. | **AC-7** |
| **`E-063`** | **P2** | `lib/seo/json-ld.ts`, `[slug]/page.tsx`, `package-redirects.ts` | Wired `matrixPriceRange` (`lowPrice`/`highPrice`/`offerCount`) into `buildUmrahPackageJsonLd`, capped `buildHotelItemListJsonLd` at `50` with spoke `url`/`hasMap`/`geo`/null-safe `starRating`, and verified Tier-2 redirect targets via `resolveEvergreenSpokeWithMatrixCheck`. | **AC-8** |
| **`E-064`** | **P2** | `vendor-sync-inbox-client.tsx`, `app/actions/vendor-sync.ts`, `studio/page.tsx`, `studio-queries.ts` | Dynamically displayed `"Auto-Update Live"` vs `"Auto-Update Paused"`, added opt-in `overwriteCustomMarkups` checkbox + skipped-count feedback, and applied `maskPublicVendorCode` to `staff` Studio `batchCode`s. | **AC-4**, **AC-10** |
| **`E-065`** | **P3** | `package-workbench-client.tsx`, `vendor-sync-inbox-client.tsx`, `studio-hub-client.tsx` | Added Quetta (`UET`) pill to `GATEWAY_PILLS`, added Jinnah Travels (`JNH`) empty-state copy, and switched supplier card grid to `md:grid-cols-2 xl:grid-cols-4`. | **AC-10** |

---

## 138/138 Master Forensic Audit Closure Rollup (`Specs 0046` + `0047` + `0048`)

| Audit Layer | Verified Scope (`E-001`–`E-138`) | Total Findings | Governing Spec(s) | Closure Status |
| :--- | :--- | ---: | :--- | :---: |
| **Layer 1: DB, Schema, Validations & Ingestion** | `E-001`–`E-015`, `E-017`–`E-029` (`28`) + `E-016` (`1`) | **29** | `Spec 0046` (`28`) · `Spec 0048` (`E-016`) | **29 / 29 (100%)** |
| **Layer 2: Drip Sync Runner & Reconciliation** | `E-030`–`E-043` | **14** | `Spec 0047` (`14`) | **14 / 14 (100%)** |
| **Layer 3: Public Storefront, Matrix, Studio & SEO** | `E-045`, `E-047`, `E-048`, `E-052`, `E-054`, `E-059` (`6`) + `E-044`, `E-046`, `E-048` UI, `E-049`–`E-051`, `E-053`, `E-055`–`E-058`, `E-060`–`E-065` (`16` + UI) | **22** | `Spec 0046` (`6`) · `Spec 0048` (`16` + `E-048` UI) | **22 / 22 (100%)** |
| **Layer 4: SAER.PK MCP (`C:\dev\saer-mcp`)** | `E-066`–`E-082` | **17** | `Spec 0047` (`17`) | **17 / 17 (100%)** |
| **Layer 5: UpSky MCP (`C:\dev\upsky-mcp`)** | `E-083`–`E-102` | **20** | `Spec 0047` (`20`) | **20 / 20 (100%)** |
| **Layer 6: The Flight Centre MCP (`C:\dev\tfctours-mcp`)** | `E-103`–`E-123` | **21** | `Spec 0047` (`21`) | **21 / 21 (100%)** |
| **Layer 7: Jinnah Travels MCP (`C:\dev\jinnah-travels-mcp`)** | `E-124`–`E-138` | **15** | `Spec 0047` (`15`) | **15 / 15 (100%)** |
| **Master Forensic Audit Total** | **`E-001` – `E-138`** | **138** | **`Specs 0046`, `0047`, `0048`** | **138 / 138 (100%)** |

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim browsing `/umrah-packages` or `/hotels/*`, I want duplicate physical flights collapsed into a single accurate listing with live filters, verified R2 hotel photos, Google Maps directions, and truthful PKR pricing so I can compare and book without broken filters or duplicate cards.
- As an Agency Owner (`super_admin`) or Desk Staff (`staff`), I want `/admin/studio` and `/admin/catalog` to paginate fast across 4 vendors' combined inventory, isolate unreviewed staged imports, merge duplicate hotels, edit Maps coordinates, and respect strict RBAC/wholesale boundaries.

**Acceptance criteria**:
- **AC-1 (`E-016` Flight Dedup)**: When multiple active suppliers publish identical `with_flight` physical departures matching `(gatewayCode:outboundDate:returnDate|ow:normalizeFlightNumberKey(flightNo):durationDays)`, `flight-matrix-engine.ts` shall emit 1 canonical `PublicFlightGroupCardDto` (`contributingPackageIds`), aggregate seats via `Math.max(...)`, merge hotel options by canonical `(makkahCanonicalKey, madinahCanonicalKey, makkahNights, madinahNights)`, prefer active over sold-out suppliers, select the cheapest active supplier (`sourcePackageId`, `sourceDepartureId`, `optionCode`), and keep Admin Studio per-supplier rows uncollapsed.
- **AC-2 (`E-016` Ticket Dedup)**: `deduplicatePublicGroupTickets` (`lib/seo/public-queries.ts`) shall collapse duplicate active `group_tickets` matching `(originCode:destinationCode:outboundDate:returnDate|ow:normalizeFlightNumberKey(outboundFlightNumber))`, prefer open/filling_fast tickets with seats over sold-out rows, select the lowest positive `adultPricePkr`, and aggregate seats via `Math.max`.
- **AC-3 (`E-044` Gateway & Facet `searchParams`)**: `app/(public)/umrah-packages/[slug]/page.tsx` and `app/(public)/umrah-packages/[slug]/[facet]/page.tsx` shall await `searchParams?: Promise<...>` into `parseUmrahBoardSearchParams` and apply route-locked city/duration/month/tier constraints on top without discarding user filters, sort order, `maxPricePkr`, or Page 2+ pagination.
- **AC-4 (`E-046` Unified Vendor Masking)**: `maskPublicVendorCode` (`lib/umrah/display-formatters.ts`) shall rewrite leading `sar-`, `upk-`, `tfc-`, `jnh-`, `saer-`, `upsky-`, `jinnah-` prefixes (case-insensitive) to `"ART-"` across `flight-matrix-engine.ts`, `public-queries.ts`, `studio-queries.ts` (`staff`), and `studio/page.tsx` (`staff`) while preserving neutral `"ART-"` codes.
- **AC-5 (`E-049`, `E-051` Distance Band, Pagination & Slim Cache TTL)**: `classifyUmrahDistanceBand(null | undefined, false)` shall return `"unknown"`; `GET /api/public/umrah-flights/[slug]/options` shall validate `"unknown"` bands, `maxPricePkr` (`1..50_000_000`), and `offset` (`0..5000`) and enforce `maxPricePkr` in `queryPublicFlightHotelOptions`; and `flight-matrix-engine.ts` shall expire `isSlimFallback` matrix caches after `30_000ms` (`SLIM_FALLBACK_CACHE_TTL_MS`).
- **AC-6 (`E-050`, Confirmed Decision 2 — Maps & R2 Galleries)**: `loadSinglePackageEntries` and `buildFlightMatrixIndex` shall hydrate `schema.hotels` + `schema.hotelAliases` after loading `vendor_sync_items` so `#2..#512` options include verified `hotelSlug`, R2 `hotelImageUrl`, `hotelGalleryCount`, and `googleMapsUrl`; `<HotelGalleryLightbox />` (`collectSafeHotelGalleryUrls`) shall drop unsafe URLs, return `null` on empty lists, and render lightbox controls; `<HotelDetailSpokeView />` & `<HotelsCityExplorer />` shall render Google Maps CTAs/pills and emit `hasMap` + `geo` (`GeoCoordinates`); and `UmrahFlightOptionsMatrix` / `UmrahOptionBookingDrawer` shall render verified R2 thumbnails + Map/Hotel links and submit `sourcePackageId`/`sourceDepartureId`.
- **AC-7 (`E-048` UI, `E-062` Storefront Booking & Matrix Polish)**: `GroupBookingModal` shall render the `childrenWithoutBed` stepper when `childWithoutBedPricePkr > 0` and enforce minimum bed occupancy; `UmrahFlightOptionsMatrix` & `[slug]/page.tsx` shall display `"or similar"`, `giftedInclusions`, dynamic `land_only` inclusion copy, `(+1)` overnight indicators, guarded 2–3 char airline IATA chips, `departureId` share URLs, and 25-row detail pagination (`DETAIL_MATRIX_PAGE_SIZE = 25`).
- **AC-8 (`E-053`, `E-055`, `E-057`, `E-063` SEO, Hotel Spokes & JSON-LD)**: `EPHEMERAL_DATE_HASH_SLUG_RE` shall exclude `-YYYY-MM-DD-hex`, `-flexible-hex`, `-scheduled-hex`, and `-2` collision slugs alongside DB curation filters in `selectCanonicalIndexablePackages()`; `getPublicUmrahMatrixSnapshot()` shall expose unpaginated matrix flights (`>500`) across facets, corridors, hotel spokes, and `resolveEvergreenSpokeWithMatrixCheck`; `deduplicateVerifiedHotels` & `getHotelDetailSpokeData` shall enforce `isVerified === true`, collapse same-city duplicate slugs, and match matrix departures across `#1..#512`; `buildUmrahPackageJsonLd` shall honor `matrixPriceRange`; and `buildHotelItemListJsonLd` shall cap at `50` items with canonical spoke `url`, `hasMap`, `geo`, and null-safe `starRating`.
- **AC-9 (`E-056` Scoped Inventory Revalidation)**: `revalidateInventorySeoPaths` (`lib/seo/revalidate-public.ts`) shall revalidate inventory hubs and dynamic route patterns (`/umrah-packages/[slug]`, `/umrah-packages/[slug]/[facet]`, `/group-tickets/[route]`, `/hotels/[city]/[hotelSlug]`), omit static legal policy pages from IndexNow URLs, and execute once inside `POST /api/admin/vendor-sync` (`route.ts`) with zero duplicate `notifyIndexNow` calls.
- **AC-10 (`E-058`, `E-061`, `E-064`, `E-065` Studio Scale & 4-Vendor Polish)**: `app/actions/studio-queries.ts` shall provide `50`/page server-paginated queries (`isActive DESC, sortOrder ASC, updatedAt DESC`) for packages, tickets, and `super_admin`-only `staged` sync items (`requireAdmin()` + `staff` `T-061`/batchCode masking vs `requireSuperAdmin()`); `getAdminFlightOptionsAction` shall expand inactive/0-departure packages (`{ includeInactive: true, includeWithoutFutureDepartures: true }`); `PackageWorkbenchClient` shall render `UET`; and `VendorSyncInboxClient` shall render `xl:grid-cols-4`, dynamic `"Auto-Update Live"` / `"Auto-Update Paused"` badges, `overwriteCustomMarkups`, skipped-count toast copy, and Staged Review Queue controls.
- **AC-11 (`E-060` Catalog Merge, Maps & Adjacent Swap)**: `swapCatalogEntityOrderAction` (`app/actions/catalog.ts`) shall enforce `requireSuperAdmin()` and reject `firstId === secondId`; `HotelsClient` shall provide `"unverified"` & `"duplicates"` filter tabs, `mergeHotelsAction` merge modal, and adjacent-swap reordering; and `HotelDialog` shall support nullable `starRating`/`distanceMeters`, `isVerified`, HTTPS Google Maps URLs, and Lat/Lng Haram distance computation (`computeHaramDistanceMeters`).
- **AC-12 (AuthZ Registry, Regression Suite & Release Gates)**: `server-actions-authz.test.ts` shall register 100% of `app/actions/*.ts` modules including `studio-queries.ts`, `google-review-outreach.ts`, `seo-social-spotlight.ts`, `mergeHotelsAction`, and `swapCatalogEntityOrderAction`; `phase3-storefront-studio-seo-spec0048.test.ts`, aligned unit tests, `eslint`, Hallmark `sloplint`, `verify-cdd.mjs` (`9/9`), and `vendor:sync -- status` (`paused`) shall pass offline with zero `any`, `@ts-ignore`, `@ts-expect-error`, or `eslint-disable`.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Dynamic Canonical Matrix Deduplication + Verified R2/Maps Hotel Surface + Server-Paginated Admin Studio & Adjacent Catalog Controls.

**Implementation skills**:
- `architect` (`../../.agents/skills/architect/SKILL.md`) · `develop` (`../../.agents/skills/develop/SKILL.md`) · `impeccable` (`../../.agents/skills/impeccable/SKILL.md`) · `hallmark` (`../../.agents/skills/hallmark/SKILL.md`) · `shadcn` (`../../.agents/skills/shadcn/SKILL.md`) · `test` (`../../.agents/skills/test/SKILL.md`) · `sync` (`../../.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
No PostgreSQL DDL migration required (`0013` remains latest; `hotels.{canonical_key, is_verified, google_maps_url, latitude, longitude, gallery_urls}` and `hotel_aliases` already exist from Migration `0013`). All Phase 3 behavior operates over existing schema tables (`group_packages`, `group_departures`, `group_tickets`, `vendor_sync_items`, `hotels`, `hotel_aliases`, `suppliers`).

### State Transitions
- **Canonical Flight & Option Failover (`E-016`)**: `active suppliers` (sorted `soldOut ASC, lowestPrice ASC, isCurated DESC, sortOrder ASC`) -> primary sold out -> automatic selection of cheapest open active supplier while retaining `Math.max(seatsRemaining)` across contributors.
- **Hotel Gallery Lightbox**: Closed (`open: false`) -> thumbnail/hero click (`open: true`, `activeIndex = idx`) -> `ArrowLeft`/`ArrowRight` wrap modulo `images.length` -> `Escape`/Close (`open: false`).
- **Catalog Adjacent Swap**: `(firstRow.sortOrder, secondRow.sortOrder)` -> swap orders (breaking ties deterministically by `tieKey`/`id` `baseOrder` vs `baseOrder + 1`) -> audit log + matrix cache invalidation.

### API Surface (Server Actions & Route Handlers)
| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Outputs / Errors |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/public/umrah-flights/[slug]/options` | GET | Public | `queryParamsSchema` (`maxPricePkr`, `offset`, `limit`, `makkahBand`) | `200 { success, flight, totalMatching, options[] }`, `400`, `404` |
| `queryStudioPackagesPageAction` / `loadStudioPackagesPage` | Server Action / Loader | `requireAdmin()` (`T-061` redaction) | `studioPackagesQuerySchema` (`page`, `pageSize <= 100`, filters) | `{ items, page, pageSize, totalCount, activeCount, totalPages }` |
| `queryStudioTicketsPageAction` / `loadStudioTicketsPage` | Server Action / Loader | `requireAdmin()` (`T-061` redaction) | `studioTicketsQuerySchema` (`page`, `pageSize <= 100`, filters) | `{ items, page, pageSize, totalCount, activeCount, totalPages }` |
| `queryStagedVendorSyncItemsAction` / `loadStagedVendorSyncItemsPage` | Server Action / Loader | `requireSuperAdmin()` (`403` for `staff`) | `stagedVendorSyncQuerySchema` (`supplierId`, `itemKind`, `search`) | `{ items, page, pageSize, totalCount, totalPages }` |
| `swapCatalogEntityOrderAction` | Server Action | `requireSuperAdmin()` | `swapCatalogEntityOrderSchema` (`firstId !== secondId`) | `{ success, firstId, firstSortOrder, secondId, secondSortOrder }`, `403`, `404` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| Canonical Public Flight Card & Option | `canonicalFlightKey`, `seatsRemaining`, `sourcePackageId`, `sourceDepartureId` | `deduplicateCanonicalBoardFlights` & `mergeCanonicalInternalFlightEntries` (`Math.max` seats; cheapest active supplier, `E-016`) |
| Distance Band Badge | `"unknown"` vs `"shuttle"` vs meter bracket | `classifyUmrahDistanceBand(distanceMeters, isShuttle)` (`lib/umrah/flight-matrix-engine.ts`, `E-049`) |
| Expanded Hotel Photo & Map Metadata | `hotelImageUrl`, `hotelGalleryCount`, `hotelSlug`, `googleMapsUrl` | `schema.hotels` + `schema.hotelAliases` batch-joined after `vendor_sync_items` (`E-050`) |
| Hotel Spoke `Hotel` / `ItemList` JSON-LD | `url`, `hasMap`, `geo` (`GeoCoordinates`), `starRating` (omitted if `<=0`/`null`) | `schema.hotels` verified rows (`buildHotelJsonLd` & `buildHotelItemListJsonLd`, `E-063`) |
| Umrah Package `AggregateOffer` JSON-LD | `lowPrice`, `highPrice`, `offerCount` | `matrixPriceRange` derived from live `options[]` positive prices (`buildUmrahPackageJsonLd`, `E-063`) |
| Public & `staff` Batch Codes | `"ART-..."` masked code | `maskPublicVendorCode` (`lib/umrah/display-formatters.ts`, `E-046`, `E-064`) |
| Admin Studio Pages & Staged Queue | Paginated `50`/page slices + `totalCount` | SQL `COUNT(*)` + `LIMIT 50` queries in `app/actions/studio-queries.ts` (`E-058`) |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: `loadStagedVendorSyncItemsPage`, `queryStagedVendorSyncItemsAction`, `mergeHotelsAction`, `swapCatalogEntityOrderAction`, and `toggleInventoryActiveAction` strictly enforce `requireSuperAdmin()`; `loadStudioPackagesPage`, `loadStudioTicketsPage`, `queryStudioPackagesPageAction`, and `queryStudioTicketsPageAction` enforce `requireAdmin()` and strip `supplierId`, `supplier`, `vendorExternalRef`, `upstreamSource`, `net*Pkr`, `markup*`, and vendor-prefixed `batchCode` for `staff` (`CONST-SEC-04`).
- **XSS & URL Safety**: `collectSafeHotelGalleryUrls` accepts strictly `https://` or single-slash `/` paths (rejecting `javascript:`, `http://`, and empty strings); `sanitizeGoogleMapsUrl` enforces HTTPS Google Maps allowlists; `serializeJsonLd()` escapes `<`, `>`, `&`, `\u2028`, and `\u2029`.

### UI & Design Direction
- **Surface Mode**: `Persuade`, `Read` & `Operate` (`../../DESIGN.md`, `../../PRODUCT.md`). Single locked light Haramain palette (`#FAF7F0` ivory, `#0A3622` emerald, `--gold-text` `#7A5C1E`), Base UI `Dialog` `render` composition (`HotelGalleryLightbox`, Merge modal), `next/image` `preload` (zero deprecated `priority`), `tabular-nums`, and WCAG 2.2 AA contrast.

### Configuration Required
- None — no new environment variables or secrets required (`~/.alramlah-vendor-sync/config.json` remains `enabled: false` paused).

---

## Build Plan

- [x] **Task 1 (`P3-W1`)**: Implement `maskPublicVendorCode` + `normalizeFlightNumberKey` (`display-formatters.ts`), `E-016` canonical flight deduplication & cheapest active failover, `"unknown"` distance band, `30s` `SLIM_FALLBACK_CACHE_TTL_MS`, post-sync `#1..#512` canonical hotel/photo/map hydration, `maxPricePkr` + `offset` filtering, `getPublicUmrahMatrixSnapshot()`, and `{ includeInactive, includeWithoutFutureDepartures }` (`flight-matrix-engine.ts`, `options/route.ts`) — satisfies **AC-1**, **AC-4**, **AC-5**, **AC-6**, **AC-8**, **AC-10**
- [x] **Task 2 (`P3-W2`)**: Build `HotelGalleryLightbox`, add Map CTA + `hasMap`/`geo` JSON-LD on `HotelDetailSpokeView`, add Map/photo pills on `HotelsCityExplorer`, wire `await searchParams` in `[slug]/page.tsx` & `[slug]/[facet]/page.tsx`, render matrix R2 thumbnails + Maps links + `sourcePackageId`/`sourceDepartureId` drawer failover + `25`-row matrix pagination + `orSimilar`/`giftedInclusions`/`(+1)`/`land_only` copy + `GroupBookingModal` CWB stepper (`umrah-flight-board.tsx`, `umrah-option-booking-drawer.tsx`, `group-booking-modal.tsx`) — satisfies **AC-3**, **AC-5**, **AC-6**, **AC-7**
- [x] **Task 3 (`P3-W3`)**: Add `deduplicatePublicGroupTickets`, unified `maskPublicVendorCode`, DB-backed `selectCanonicalIndexablePackages()` + widened `EPHEMERAL_DATE_HASH_SLUG_RE`, `resolveEvergreenSpokeWithMatrixCheck`, matrix-backed `getHotelDetailSpokeData` + `deduplicateVerifiedHotels` (`isVerified === true`), `revalidateInventorySeoPaths` (excluding legal pages from IndexNow; single call in `route.ts`), unpaginated snapshot adoption in `umrah-facets.ts`/`corridor-queries.ts`, and `matrixPriceRange` / capped `50`-item hotel `ItemList` JSON-LD — satisfies **AC-2**, **AC-4**, **AC-8**, **AC-9**
- [x] **Task 4 (`P3-W4`)**: Implement server-paginated `app/actions/studio-queries.ts` (`50`/page + `staff` redaction + `super_admin` Staged Review Queue), refactor Studio SSR/clients (`studio/page.tsx`, `studio-hub-client.tsx`, `package-workbench-client.tsx` `UET`, `group-tickets-workbench-client.tsx`, `vendor-sync-inbox-client.tsx` `xl:grid-cols-4` / `Auto-Update` badge / `overwriteCustomMarkups`), wire `getAdminFlightOptionsAction` inactive expansion, and upgrade `HotelsClient` / `HotelDialog` / `catalog.ts` (`swapCatalogEntityOrderAction`, `mergeHotelsAction`, Unverified/Duplicates tabs, Maps + Haram distance calculator) — satisfies **AC-4**, **AC-10**, **AC-11**
- [x] **Task 5 (`P3-W5`)**: Author Spec `0048` (`138/138` audit rollup), synchronize `scope.md` (#72 / `Slice 68`), `INDEX.md`, `AGENTS.md`, `web/AGENTS.md`, `web/app/(public)/AGENTS.md`, `web/app/admin/AGENTS.md`, register all `app/actions/*.ts` modules in `server-actions-authz.test.ts`, align `flight-matrix-and-corridors.test.ts` & `umrah-flight-matrix-resilience.test.ts`, and verify `tests/unit/phase3-storefront-studio-seo-spec0048.test.ts` + CDD/ESLint gates offline — satisfies **AC-1**–**AC-12**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / Verifier Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1**, **AC-2**, **AC-4**, **AC-5** | `CONST-DOM-03`, `CONST-SEO-03` | `web/tests/unit/phase3-storefront-studio-seo-spec0048.test.ts`, `flight-matrix-and-corridors.test.ts`, `umrah-flight-matrix-resilience.test.ts` | `npx vitest run`, `npx eslint` |
| **AC-3**, **AC-6**, **AC-7** | `CONST-UI-01`..`05`, `CONST-DOM-05` | `web/tests/unit/phase3-storefront-studio-seo-spec0048.test.ts`, `npm run ui:lint` | `npx vitest run`, `sloplint.mjs` |
| **AC-8**, **AC-9** | `CONST-SEO-01`..`05` | `web/tests/unit/phase3-storefront-studio-seo-spec0048.test.ts`, `web/tests/seo/` | `npx vitest run` |
| **AC-10**, **AC-11** | `CONST-SEC-02`, `CONST-SEC-04` | `web/tests/unit/phase3-storefront-studio-seo-spec0048.test.ts`, `web/tests/integration/server-actions-authz.test.ts` | `npx vitest run`, `npx eslint` |
| **AC-12** | `CONST-SEC-08`, `CONST-SYNC-03` | `web/scripts/verify-cdd.mjs` (`9/9` gates) & `npm run vendor:sync -- status` (`paused`) | `node scripts/verify-cdd.mjs` |

---

## Context, Options Considered & Consequences

### Context
Following Spec `0046` core hardening and Spec `0047` 4-vendor MCP/runner stabilization, Phase 3 resolved the remaining 18 storefront, hotel media/map, SEO, and Admin Studio scaling bottlenecks uncovered during 4-vendor load validation (`1,000+` active flights across SAER, UpSky, TFC, and Jinnah).

### Options Considered
1. **Option 1 — Dynamic Canonical Matrix Dedup + Verified Hotel Maps/R2 Galleries + Server-Paginated Studio (`Chosen`)**:
   - *Pros*: Requires zero destructive DB schema consolidation (`0013` untouched), gives instant failover across suppliers at checkout, eliminates Studio 1,500-row & Catalog 250-item cliffs, and surfaces verified R2 galleries & Google Maps end to end.
   - *Cons*: Matrix index merges multi-supplier options in memory on cache miss (`15m` TTL, `30s` slim fallback).
2. **Option 2 — Pre-Merged `vendor_inventory_offers` Database Table**:
   - *Pros*: Precomputed SQL rows.
   - *Cons*: Adds heavy DDL/sync write contention while still requiring dynamic per-departure failover during live bookings.

### Rationale
Dynamic physical-flight deduplication paired with canonical hotel aliases (`0013`), `50`/page server-paginated Studio queries, and adjacent-swap Catalog mutations solves every Phase 3 bottleneck with zero schema churn.

### Consequences
- **Positive**: Clean non-duplicate public flights/tickets, working gateway/facet filters, full Google Maps & R2 gallery experiences, scalable Admin Studio & Staged Review Queue, and **138/138 (100%)** closure of the master forensic audit.
- **Negative / Tradeoffs**: Legacy unit tests assuming identical dummy flight numbers stay separate or `null` distance maps to `"over_2km"` required fixture alignment (`flight-matrix-and-corridors.test.ts`, `umrah-flight-matrix-resilience.test.ts`).
- **Neutral**: Automated drip sync stays paused (`enabled: false`) until explicitly enabled by the Owner.

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`0046`](0046-platform-core-reconciliation-booking-and-canonical-hotels.md) · [`0047`](0047-vendor-mcps-and-drip-sync-runner-hardening.md)
