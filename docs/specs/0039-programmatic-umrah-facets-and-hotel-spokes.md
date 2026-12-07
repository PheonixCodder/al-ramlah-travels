# 0039. Programmatic Umrah Facet Spokes (City × Duration / Month / Tier) & Individual Haramain Hotel Pages

**Date**: 2026-12-07
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #63
**Constitutional Invariants**: `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-DOM-03`, `CONST-UI-01`, `CONST-UI-03`
**Owned Paths (Touch Boundary)**:

- `web/lib/seo/{umrah-facets,hotel-spokes}.ts`
- `web/components/seo/{umrah-facet-spoke-view,hotel-detail-spoke-view,umrah-pricing-helpers,umrah-city-gateway-view,guides-hotels-view}.tsx`
- `web/app/(public)/umrah-packages/page.tsx`, `web/app/(public)/umrah-packages/[slug]/[facet]/page.tsx`, `web/app/(public)/umrah-packages/from-[city]/[facet]/page.tsx`
- `web/app/(public)/hotels/[city]/[hotelSlug]/page.tsx`
- `web/app/sitemap.ts`, `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx`
  **UI Surface Mode**: Persuade (Umrah Facet Spokes) & Read (Hotel Detail Spokes)

---

## Summary

Slice 59 launches whitelisted programmatic Umrah facet landing pages (`/umrah-packages/from-[city]/[facet]` across Durations `7-days`, `10-days`, `15-days` [smart-matching `13–16` day flights], `21-days`, `28-days`; rolling active PKT departure Months; and Tiers `economy`, `3-star`, `4-star`, `5-star`) alongside individual Haramain hotel pages (`/hotels/[city]/[hotelSlug]`), upgraded high-CTR gateway titles (`"15 & 21 Days ..."`), and crawlable `<Link>` facet navigation bars.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As a Lahore or Pakistan pilgrim searching `"15 days umrah package from lahore"` or `"december umrah packages from lahore"`, I want a dedicated landing page showing exact matching flights, Makkah/Madinah night splits, and live PKR fares.
- As a pilgrim researching a specific Makkah or Madinah hotel, I want a dedicated hotel page showing verified Haram walking distance / shuttle access and active PKR Umrah packages featuring that hotel.

**Acceptance criteria**:

- **AC-1**: `lib/seo/umrah-facets.ts` and `app/(public)/umrah-packages/from-[city]/[facet]/page.tsx` (`revalidate = 3600`) shall resolve whitelisted Duration (`7-days`, `10-days`, `15-days` matching `13–16` days, `21-days` matching `19–23` days, `28-days` matching `25–30` days), rolling PKT Month (`MMMM-YYYY`, e.g. `december-2026`, `january-2027`, `february-2027`), and Tier (`economy`, `3-star`, `4-star`, `5-star`) facets across all 8 Pakistani gateway cities, returning `404` `notFound()` on unknown slugs.
- **AC-2**: Every indexed `City × Facet` spoke with active inventory (`>= 1` package) shall render unique `50–60c` `<title>`, `150–160c` description, `>= 50%` 4-gram Jaccard unique editorial analysis (night-split guidance, live lowest PKR fare, carrier breakdown, Miqat/terminal notes, and pre-filtered `<UmrahFlightBoard />`), plus penalty-free `Product`/`AggregateOffer` + `FAQPage` + `BreadcrumbList` JSON-LD; facets with `0` active inventory shall set `noIndex: true` and be omitted from `sitemap.xml` while offering a prefilled `/custom-umrah` CTA.
- **AC-3**: `/umrah-packages` and `/umrah-packages/from-[city]` (`umrah-city-gateway-view.tsx`, `umrah-pricing-helpers.ts`) shall upgrade SERP titles/descriptions with `"15 & 21 Days"` intent and render crawlable `<Link>` facet pill bars ensuring `>= 3` contextual inbound internal links to active facet spokes.
- **AC-4**: `app/(public)/hotels/[city]/[hotelSlug]/page.tsx` (`revalidate = 3600`) and `guides-hotels-view.tsx` shall render individual Haramain hotel pages with verified distance/shuttle metadata, `<ArabicText>` city labels, `LIVE_RATE_CONFIRMATION_LABEL` for standalone room inquiries (`CONST-DOM-03`), live active Umrah packages featuring that hotel, and penalty-free `Hotel` + `BreadcrumbList` JSON-LD (zero `AggregateRating` or volatile standalone room `Offer.price`).

---

## Decision & Implementation Skills

**Chosen option**: Whitelisted Inventory-Gated `City × Facet` & Individual `Hotel` ISR Spokes

**Implementation skills**:

- `scope` · `architect` · `develop` · `seo-programmatic` · `seo-page` · `impeccable` · `hallmark` · `test` · `sync`

---

## Feature Design & Value Sourcing

### Value Sourcing

| Action / Surface                       | Value Produced / Displayed                              | Authoritative Source                                                      |
| :------------------------------------- | :------------------------------------------------------ | :------------------------------------------------------------------------ |
| `City × Facet` package count & low PKR | Active matching flight-hotel combinations & minimum PKR | `queryPublicUmrahFlightBoard` / `getUmrahFacetPageData` (`umrah-facets`)  |
| Standalone hotel room price label      | `"Live Rate — Confirmed upon submission"`               | `LIVE_RATE_CONFIRMATION_LABEL` (`brand.ts`, `CONST-DOM-03`)               |
| Packages featuring hotel               | Fixed-PKR active group packages using that hotel        | `getHotelDetailSpokeData` (`lib/seo/hotel-spokes.ts` via `public-queries`) |

### Security, AuthZ, Zod & SAR-Redaction Check

- **Wholesale Isolation (`CONST-SEO-03`)**: Facet and hotel spokes consume strictly wholesale-SAR-stripped public DTOs (`public-queries.ts` & `flight-matrix-engine.ts`).
- **Thin-Content & Doorway Guard**: Facets with `0` matching packages emit `robots.index = false` and are excluded from `sitemap.xml`.

### UI & Design Direction

- **Surface Mode**: `Persuade` for `/umrah-packages/from-[city]/[facet]` and `Read` for `/hotels/[city]/[hotelSlug]`, locked to [DESIGN.md](../../DESIGN.md) light Haramain tokens (`#FAF7F0`, `#0A3622`, `--gold-text`, `tabular-nums`, zero `sloplint` violations).

---

## Build Plan

- [x] **Task 1**: Build `lib/seo/umrah-facets.ts` with whitelisted Duration (`15-days` = `13–16d`), Month, and Tier parsers, live stats/board loaders, and `>= 50%` unique editorial & FAQ generators — satisfies **AC-1**, **AC-2**
- [x] **Task 2**: Build `UmrahFacetSpokeView`, `app/(public)/umrah-packages/from-[city]/[facet]/page.tsx`, upgraded gateway metadata, and crawlable `<Link>` facet bars on `/umrah-packages` & `/umrah-packages/from-[city]` — satisfies **AC-2**, **AC-3**
- [x] **Task 3**: Build `lib/seo/hotel-spokes.ts`, `HotelDetailSpokeView`, `app/(public)/hotels/[city]/[hotelSlug]/page.tsx`, and clickable hotel detail links in `guides-hotels-view.tsx` + `sitemap.ts` entries — satisfies **AC-4**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule            | Automated Test / E2E Path (`covers: AC-N`)                 | Verification Gate |
| :-------- | :----------------------------- | :--------------------------------------------------------- | :---------------- |
| **AC-1**  | `CONST-SEO-01`, `CONST-SEO-05` | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |
| **AC-2**  | `CONST-SEO-02`, `CONST-SEO-03` | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |
| **AC-3**  | `CONST-SEO-01`, `CONST-UI-01`  | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm run ui:lint` |
| **AC-4**  | `CONST-DOM-03`, `CONST-SEO-04` | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |

---

## Context, Options Considered & Consequences

### Context

Pakistani pilgrims overwhelmingly search `"[duration] days umrah package from [city]"` (especially `"15 days umrah package from lahore"`) and `"[month] umrah packages from [city]"`, where competitors rank dedicated facet URLs.

### Options Considered

1. **Option 1 — Whitelisted Inventory-Gated `City × Facet` & `Hotel` ISR Spokes**:
   - _Pros_: Targets exact high-converting search intents with live PKR inventory, smart-maps 14-night/15-day flights to `15-days`, and prevents thin doorway indexing via active-inventory gating.
   - _Cons_: Requires curated per-facet editorial framing so pages pass `>= 50%` Jaccard uniqueness.
2. **Option 2 — Query-Parameter Filters Only (`?duration=15&city=LHE`)**:
   - _Pros_: Already supported client-side.
   - _Cons_: Canonicalized to `/umrah-packages`, so Google never indexes dedicated duration/month titles or H1s.

### Rationale

Option 1 creates clean, indexable, self-canonical URLs matching Google SERP leaders.

### Consequences

- **Positive**: Adds `80–150+` evergreen high-intent commercial & hotel URLs backed by real DB fares.
- **Negative / Tradeoffs**: Facets without active inventory stay `noindex` until matching packages sync.
- **Neutral**: Zero database schema changes required.
