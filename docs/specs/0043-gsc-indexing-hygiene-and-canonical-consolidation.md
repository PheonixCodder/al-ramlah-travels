# 0043. Google Search Console Indexing Hygiene, Crawl-Budget Guard & Expired-Package Redirect Consolidation

**Date**: 2026-12-07
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #67
**Constitutional Invariants**: `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-UI-01`
**Owned Paths (Touch Boundary)**:

- `web/proxy.ts`, `web/lib/seo/json-ld.ts`, `web/lib/seo/public-queries.ts`
- `web/app/(public)/umrah-packages/{page.tsx,[slug]/page.tsx}`
- `web/components/layout/{public-header,public-footer}.tsx`
- `web/components/public/{hotels-city-explorer,umrah-packages-explorer,visa-estimator-card,ziyarat-fleet-hub-client}.tsx`
- `web/components/seo/{guide-article-view,guides-hotels-view,guides-visa-view,guides-ziyarat-view,hotel-detail-spoke-view,ramadan-2027-view,umrah-city-gateway-view,umrah-departures-schedule,umrah-facet-spoke-view,umrah-package-booking-cta}.tsx`
- `web/tests/unit/{slices-58-61-seo-serp-and-social,slice-63-gsc-indexing-hygiene}.test.tsx`
  **UI Surface Mode**: Persuade & Read (Public Storefront Crawl Hygiene)

---

## Summary

Slice 63 resolves the live Google Search Console indexing diagnostics observed on `sc-domain:alramlahtravels.com`: it stops crawl-budget waste and `googleCanonical` overrides on parameterized `/custom-umrah?preset=...&hotelId=...` URLs (without blocking clean paths or `?utm_*` campaign links), aligns `/track` edge `X-Robots-Tag` headers and `rel="nofollow"` internal links, permanently `308`-redirects expired ephemeral vendor date-hash packages to their matching evergreen `/umrah-packages/from-[city]/[duration]` spoke (eliminating `noindex` + cross-page canonical conflicts), and adds explicit top-level `name` metadata to `BreadcrumbList` JSON-LD so GSC Rich Results never label breadcrumbs `"Unnamed item"`.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As a Search / Growth Owner inspecting Google Search Console, I want zero crawl budget wasted on parameterized `/custom-umrah?preset=...` or `/track` utility links, zero `noindex` + cross-canonical conflicts as daily flight dates pass, and named `BreadcrumbList` rich results.
- As a pilgrim clicking an older shared link for a departure date that already flew, I want to be seamlessly redirected (`308`) to the matching active city/duration Umrah spoke so I immediately see bookable upcoming flights.

**Acceptance criteria**:

- **AC-1**: `proxy.ts` shall emit `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` on `/track` (matching `/voucher/`, `/documents/`, `/quote/`, `/admin/`) and `X-Robots-Tag: noindex, nofollow` on public requests carrying non-attribution builder/filter query parameters (`preset`, `hotelId`, `placeIds`, `vehicleId`, `departureCity`, `city`, `nights`, `adults`, `children`, `infants`, `includeZiyarat`, `arrivalDate`, `opt`, `roomType`, `maxPrice`, `sort`, `page`, `airline`, `duration`, `route`, `tier`), while keeping clean URLs and pure attribution query strings (`utm_*`, `gclid`, `fbclid`, `ttclid`, `msclkid`) completely free of `X-Robots-Tag` (`null`).
- **AC-2**: All public `<Link>` anchors pointing to parameterized `/custom-umrah?...` prefill URLs or `/track` shall carry `rel="nofollow"`, while clean `<Link href="/custom-umrah">` navigation links remain crawlable and followed (`GB-06` inbound link mesh preserved).
- **AC-3**: `buildCanonicalPackageIndexResolution` and `resolveUmrahPackageSeoIndexing` (`lib/seo/public-queries.ts`) plus `app/(public)/umrah-packages/[slug]/page.tsx` shall resolve `expiredRedirectPath` (`/umrah-packages/from-[city]/[duration-facet]` -> `/umrah-packages/from-[city]` -> `/umrah-packages`) for expired ephemeral date-hash packages (`hasUpcomingDepartures === false`) and issue `permanentRedirect(expiredRedirectPath)` (`HTTP 308`), while any non-expired unpriced `noIndex: true` package emits a strictly self-referential `canonicalPath` (`/umrah-packages/[slug]`) with zero `noindex` + cross-canonical conflict.
- **AC-4**: `buildBreadcrumbJsonLd` (`lib/seo/json-ld.ts`) shall include a non-empty top-level `name` derived from the leaf breadcrumb item (`"<Leaf> Breadcrumbs"`) so Google Search Console Rich Results never display `"Unnamed item"`.

---

## Decision & Implementation Skills

**Chosen option**: Attribution-Safe Edge `X-Robots-Tag` Query Guard + `rel="nofollow"` Prefill Links + `308` Expired Date-Clone Evergreen Spoke Consolidation + Named `BreadcrumbList`

**Implementation skills**:

- `scope` · `architect` · `develop` · `seo-technical` · `seo-schema` · `test` · `sync`

---

## Feature Design & Value Sourcing

### Value Sourcing

| Action / Surface                     | Value Produced / Displayed                           | Authoritative Source                                                  |
| :----------------------------------- | :--------------------------------------------------- | :-------------------------------------------------------------------- |
| Parameterized query `X-Robots-Tag`   | `noindex, nofollow` (excluding pure `utm_*` / click IDs) | `proxy.ts` (`hasNonAttributionQueryParams`)                       |
| Expired ephemeral package `308` target | `/umrah-packages/from-[city]/[duration]` spoke     | `resolveEvergreenSpokeForExpiredPackage` (`lib/seo/public-queries.ts`) |
| `BreadcrumbList.name`                | `"<Leaf Label> Breadcrumbs"`                         | `buildBreadcrumbJsonLd` (`lib/seo/json-ld.ts`)                        |

### Security, AuthZ, Zod & SAR-Redaction Check

- **Public SEO Only**: No new user-mutation endpoints or sensitive data exposure; preserves `X-Robots-Tag` and CSP headers on all private/admin paths.

### UI & Design Direction

- **Surface Mode**: `Persuade` & `Read` — zero visual layout changes (`rel="nofollow"` HTML attribute only).

---

## Build Plan

- [x] **Task 1**: Add `/track` and attribution-safe non-UTM parameterized query `X-Robots-Tag` guard in `proxy.ts` and top-level `name` in `buildBreadcrumbJsonLd` (`lib/seo/json-ld.ts`) — satisfies **AC-1**, **AC-4**
- [x] **Task 2**: Update `buildCanonicalPackageIndexResolution` / `resolveUmrahPackageSeoIndexing` (`lib/seo/public-queries.ts`) and `app/(public)/umrah-packages/[slug]/page.tsx` to `308` `permanentRedirect` expired ephemeral date-hash packages to their evergreen spoke and self-canonicalize unpriced `noIndex` drafts — satisfies **AC-3**
- [x] **Task 3**: Add `rel="nofollow"` across internal `/custom-umrah?...` prefill and `/track` `<Link>` anchors — satisfies **AC-2**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule            | Automated Test / E2E Path (`covers: AC-N`)              | Verification Gate |
| :-------- | :----------------------------- | :------------------------------------------------------ | :---------------- |
| **AC-1**  | `CONST-SEO-01`, `CONST-SEO-05` | `web/tests/unit/slice-63-gsc-indexing-hygiene.test.tsx` | `npm test`        |
| **AC-2**  | `CONST-SEO-01`, `CONST-UI-01`  | `web/tests/unit/slice-63-gsc-indexing-hygiene.test.tsx` | `npm test`        |
| **AC-3**  | `CONST-SEO-02`, `CONST-SEO-05` | `web/tests/unit/slice-63-gsc-indexing-hygiene.test.tsx` | `npm test`        |
| **AC-4**  | `CONST-SEO-04`                 | `web/tests/unit/slice-63-gsc-indexing-hygiene.test.tsx` | `npm test`        |

---

## Context, Options Considered & Consequences

### Context

Live Google Search Console inspection on `sc-domain:alramlahtravels.com` revealed Googlebot indexing parameterized `/custom-umrah?preset=hotels_only&hotelId=<uuid>` links (`googleCanonical` overriding `userCanonical`), conflicting `noindex` + cross-page `canonical` tags on expired daily vendor packages, `/track` internal link crawl noise, and `"Unnamed item"` labels on `BreadcrumbList` rich results.

### Options Considered

1. **Option 1 — Edge `X-Robots-Tag` on Non-Attribution Params + `rel="nofollow"` Prefill Anchors + `308` Expired Date-Hash Redirect**:
   - _Pros_: Lets Googlebot crawl already-indexed `?preset=...` URLs once to read `X-Robots-Tag: noindex, nofollow` and drop them cleanly (avoiding `"Indexed, though blocked by robots.txt"`), preserves `?utm_*` social/GBP links, and transfers 100% of expired flight-clone link equity into evergreen facet spokes via `308`.
   - _Cons_: None.
2. **Option 2 — Block `/custom-umrah?*` in `robots.txt` Only & Keep `noindex` on Expired Packages**:
   - _Pros_: Minimal diff.
   - _Cons_: Leaves already-indexed `?preset=` UUID URLs trapped in Google's index under `"Indexed, though blocked by robots.txt"` and discards ranking equity from expired package dates into GSC's `Excluded by 'noindex' tag` pile.

### Rationale

Option 1 follows Google Search Central best practices for parameterized URL de-indexing and e-commerce/travel product lifecycle consolidation.

### Consequences

- **Positive**: Concentrates crawl budget and PageRank onto the `302` canonical evergreen & representative URLs while cleaning up GSC coverage & rich-result reports.
- **Negative / Tradeoffs**: None.
- **Neutral**: Zero database schema changes required.
