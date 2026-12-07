# 0038. Entity Graph Repair, Search Console / IndexNow Verification & Canonical Package Sitemap Engine

**Date**: 2026-12-07
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #62
**Constitutional Invariants**: `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-SEC-03`, `CONST-SEC-08`
**Owned Paths (Touch Boundary)**:

- `web/drizzle/0011_repair_agency_social_and_gbp_urls.sql`, `web/drizzle/meta/{_journal,0011_snapshot}.json`
- `web/lib/constants/brand.ts`, `web/lib/company-info.ts`, `web/lib/seo/{json-ld,corridor-queries,public-queries}.ts`
- `web/lib/env.ts`, `web/.env.example`, `web/app/layout.tsx`, `web/app/api/indexnow-key/route.ts`, `web/next.config.ts`
- `web/app/(public)/umrah-packages/[slug]/page.tsx`, `web/app/sitemap.ts`
- `web/app/actions/{vendor-sync,groups}.ts`, `web/app/api/admin/vendor-sync/route.ts`
- `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx`
  **UI Surface Mode**: Persuade & Read (Public Storefront Metadata / JSON-LD)

---

## Summary

Slice 58 repairs the live Knowledge Graph entity loop (`TravelAgency` JSON-LD `sameAs` + Google Business Profile CID + Askari 10 `GeoCoordinates` + Migration `0011` healing stale `agency_settings` handles), eliminates duplicate `/group-tickets` corridor slugs in `sitemap.xml`, promotes canonical-deduplicated active vendor-synced Umrah package combinations into `sitemap.xml` while canonicalizing sibling date-clones to prevent Google Scaled Content Abuse penalties, and wires Google Search Console / Bing verification meta tags alongside dynamic `/:key.txt` IndexNow verification and automated publish/sync IndexNow pings.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As the Agency Owner, I want Google to recognize our official Instagram, Facebook, YouTube, TikTok, and Askari 10 Google Business Profile as one unified Knowledge Graph entity and index our active Umrah package inventory without thin-content penalties.
- As an SEO Operator, I want drop-in Google Search Console / Bing verification meta tags and automatic IndexNow notifications whenever packages sync or publish.

**Acceptance criteria**:

- **AC-1**: `buildTravelAgencyJsonLd` (`lib/seo/json-ld.ts`), `getCompanyInfo` (`lib/company-info.ts`), and Migration `0011` shall normalize legacy stale social/Maps URLs (`instagram.com/alramlahtravels` → `https://www.instagram.com/al_ramlah_travels/`, `facebook.com/alramlahtravels` → `https://facebook.com/1292243527316178`, generic `maps.google.com/?q=` → `https://maps.google.com/maps?cid=3550691218750626388`), include the GBP CID URL in `sameAs`, and emit 5-decimal Askari 10 `GeoCoordinates` (`31.53124, 74.40682`).
- **AC-2**: `buildPopularCorridorsFromTickets` (`lib/seo/corridor-queries.ts`) shall group by canonical `routeSlug` so `sitemap.xml` never emits duplicate `/group-tickets/[route]` URLs.
- **AC-3**: `selectCanonicalIndexablePackages` (`lib/seo/public-queries.ts`) and `app/sitemap.ts` shall group active upcoming `group_packages` (`lowestPricePkr > 0`) by `(departureCityKey, durationBucket, airlineKey, makkahHotelKey, madinahHotelKey)`, include the lowest-priced active representative of each distinct itinerary in `sitemap.xml`, and `app/(public)/umrah-packages/[slug]/page.tsx` shall point alternate-date sibling canonicals to that representative slug (and past-departure packages to `/umrah-packages/from-[city]` with `noIndex: true`).
- **AC-4**: `lib/env.ts` and `app/layout.tsx` shall support optional `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION`, and `INDEXNOW_KEY`, `GET /api/indexnow-key` + `next.config.ts` rewrite `/:key([a-f0-9]{32}).txt` shall serve the verified IndexNow key as `text/plain`, and vendor sync / Studio package publish shall trigger non-blocking `notifyIndexNow`.

---

## Decision & Implementation Skills

**Chosen option**: Canonical Itinerary Grouping + Entity Graph Auto-Heal + First-Party IndexNow Rewrite

**Implementation skills**:

- `scope` · `architect` · `develop` · `seo-technical` · `seo-schema` · `seo-sitemap` · `test` · `sync`

---

## Feature Design & Value Sourcing

### API Surface (Route Handlers)

| Endpoint / Action   | Method | Auth Guard                     | Validation                      | Key Inputs | Key Outputs               | Key Errors   |
| :------------------ | :----- | :----------------------------- | :------------------------------ | :--------- | :------------------------ | :----------- |
| `/api/indexnow-key` | `GET`  | Public (`INDEXNOW_KEY`-locked) | Exact 32-hex match against env  | `?key=`    | `200 text/plain` key body | `404` if off |

### Value Sourcing

| Action / Surface               | Value Produced / Displayed                  | Authoritative Source                                                   |
| :----------------------------- | :------------------------------------------ | :--------------------------------------------------------------------- |
| `TravelAgency` `sameAs` & `geo` | Canonical social URLs + GBP CID + lat/lng   | `BRAND_SOCIAL_URLS`, `BRAND_MAPS_EMBED_URL`, `BRAND_GEO` in `brand.ts` |
| Canonical package sitemap URLs | Lowest-priced upcoming unique itinerary URL | `selectCanonicalIndexablePackages()` in `lib/seo/public-queries.ts`    |

### Security, AuthZ, Zod & SAR-Redaction Check

- **Zero Wholesale Leaks (`CONST-SEO-03`)**: `selectCanonicalIndexablePackages()` selects strictly public retail PKR and hotel snapshot columns—zero `*Sar` or `net*Pkr` fields.
- **Hermetic Isolation (`CONST-SEC-08`)**: `notifyIndexNow()` remains strictly gated by `isIndexNowEnabled()` (`NODE_ENV === "production"` + `VERCEL_ENV === "production"` + `INDEXNOW_KEY`).

### UI & Design Direction

- **Surface Mode**: `Persuade` / `Read` metadata & JSON-LD headers—zero visual regressions on rendered components.

### Configuration Required

- Optional env vars in `.env.example`: `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION`, `INDEXNOW_KEY`.

---

## Build Plan

- [x] **Task 1**: Add `BRAND_GEO` & social URL normalizers in `brand.ts` / `company-info.ts` / `json-ld.ts` and author Migration `0011` (`0011_repair_agency_social_and_gbp_urls.sql` + journal/snapshot) — satisfies **AC-1**
- [x] **Task 2**: Deduplicate `buildPopularCorridorsFromTickets` by `routeSlug` and implement `selectCanonicalIndexablePackages` + sibling canonical resolution in `public-queries.ts`, `umrah-packages/[slug]/page.tsx`, and `app/sitemap.ts` — satisfies **AC-2**, **AC-3**
- [x] **Task 3**: Add GSC/Bing verification meta in `env.ts` / `app/layout.tsx`, `GET /api/indexnow-key` + `next.config.ts` `/:key.txt` rewrite, and non-blocking `notifyIndexNow` calls in `vendor-sync` & `groups.ts` — satisfies **AC-4**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule            | Automated Test / E2E Path (`covers: AC-N`)                 | Verification Gate |
| :-------- | :----------------------------- | :--------------------------------------------------------- | :---------------- |
| **AC-1**  | `CONST-SEO-02`, `CONST-SEO-04` | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |
| **AC-2**  | `CONST-SEO-01`                 | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |
| **AC-3**  | `CONST-SEO-01`, `CONST-SEO-03` | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |
| **AC-4**  | `CONST-SEC-08`                 | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |

---

## Context, Options Considered & Consequences

### Context

`alramlahtravels.com/sitemap.xml` currently exposes only 4 of 399 active Umrah packages and carries stale social/Maps URLs in live `agency_settings`, preventing Google from indexing package inventory or connecting the brand's social profiles.

### Options Considered

1. **Option 1 — Canonical Itinerary Grouping + Entity Auto-Heal + IndexNow Rewrite**:
   - _Pros_: Expands indexed package coverage ~40× without exposing near-duplicate daily date clones to Google Scaled Content Abuse penalties; heals live Knowledge Graph `sameAs` immediately.
   - _Cons_: Requires deterministic grouping key across packages and departures.
2. **Option 2 — Raw Dump of All 395+ Ephemeral Date-Hash Slugs into `sitemap.xml`**:
   - _Pros_: 1-line regex removal in `sitemap.ts`.
   - _Cons_: Floods a newer domain with near-identical daily flight clones that rot into expired pages every week.

### Rationale

Option 1 achieves Jinnah Travel's broad SERP coverage while respecting 2026 Google quality gates.

### Consequences

- **Positive**: Clean, duplicate-free `sitemap.xml`, unified Knowledge Graph `sameAs`, and instant Bing/IndexNow discovery.
- **Negative / Tradeoffs**: Alternate-date sibling URLs consolidate ranking signals into the lowest-priced upcoming representative package URL.
- **Neutral**: Zero schema table/column additions (`0011` is a safe conditional `UPDATE`).
