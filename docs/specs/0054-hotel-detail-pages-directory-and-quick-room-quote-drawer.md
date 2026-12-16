# 0054. Hotel Detail Pages, Directory Rows & Quick Room Quote Drawer

**Date**: 2026-12-16
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #78
**Constitutional Invariants**: `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`, `CONST-DOM-03`, `CONST-OMNI-01`, `CONST-OMNI-04`, `CONST-SEC-03`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SEO-04`, `CONST-SEO-05`
**Owned Paths (Touch Boundary)**:
- `web/lib/domain/hotel-canonical.ts`
- `web/lib/seo/hotel-spokes.ts`
- `web/components/public/quick-hotel-quote-drawer.tsx`
- `web/components/seo/hotel-detail-spoke-view.tsx`
- `web/components/public/hotels-city-explorer.tsx`
- `web/components/seo/guides-hotels-view.tsx`
- `web/app/(public)/page.tsx`
- `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx`
**UI Surface Mode**: Read

---

## Summary

Pilgrims visiting a hotel page currently see brand share banners as property photos, repeated mosque names in distance text, nested card warnings on mobile, and a dead end whenever no fixed group package matches. This update rejects non property images at both the helper and database levels, flattens each hotel header into one clean band with one Google Maps link and active PKR packages first, shows nearby priced alternatives when none match, and adds a single step room rate drawer wired into the existing inquiries desk. Directory rows and homepage hotel cards also link straight to each individual hotel page with tight rows whenever real property photos are absent.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim researching Makkah or Madinah accommodation, I want accurate property photos (or none when unavailable), clean distance phrasing with one verified Google Maps link, active PKR Umrah packages promoted immediately below the header, nearby priced alternatives when no package includes this hotel, and a fast 1-step room-rate request drawer.
- As a Lahore Desk Consultant (`staff`), I want quick room-rate drawer inquiries saved directly into `/admin/desk?tab=inquiries` with the hotel name, city, nights, traveller breakdown, E.164 phone/WhatsApp, and UTM attribution so I can quote live room tariffs within 24 hours.
- As a Search & Brand Owner, I want directory listings and homepage featured cards linking straight to canonical `/hotels/{city}/{hotelSlug}` spokes without duplicate bottom link grids, nested card clutter, or stale `/brand/og-share` / Unsplash URLs in HTML or JSON-LD.

**Acceptance criteria**:
- **AC-1**: `sanitizeSafeHotelPhotoUrl()` in `web/lib/domain/hotel-canonical.ts` shall reject root-relative or absolute paths targeting `/brand/`, `/airlines/`, `/logo`, or matching `/og-share/i` (in addition to existing `images.unsplash.com` / `plus.unsplash.com` / `source.unsplash.com`, non-`https:`, and protocol-relative `//` guards), while preserving valid `/hotels/*` root-relative paths and valid `https://` R2/CDN URLs. An idempotent operational DB cleanup (verified read-only first against `.env.audit`, then run on production) shall clear all `26` stale `hotels."imageUrl"` and `hotels.gallery_urls` entries (`8` `/brand/og-share` and `18` `images.unsplash.com`, setting NOT NULL `hotels."imageUrl"` to `""` and pruning matching `gallery_urls` items) with zero Drizzle schema migrations and revalidate public hotel routes.
- **AC-2**: `formatHotelDistanceFromMosque(distanceText, mosqueName)` in `web/lib/domain/hotel-canonical.ts` shall normalize `"Distance Not Specified"` to `"Distance on request"` at display time and avoid duplicating `"from Masjid al-Haram"`, `"to Masjid al-Haram"`, or `"from Masjid an-Nabawi"` whenever `distanceText` already contains `"from "`, `"to "`, `"haram"`, or `"nabawi"` (case-insensitive). Both `HotelDetailSpokeView` hero description and `buildHotelJsonLd()` (`web/components/seo/hotel-detail-spoke-view.tsx`) shall consume `formatHotelDistanceFromMosque()`, filter JSON-LD image candidates through `sanitizeSafeHotelPhotoUrl()`, omit Schema.org `image` when no safe `https://` gallery photo exists, and preserve `hasMap` and `geo`.
- **AC-3**: `HotelDetailSpokeView` shall replace its multi-card hero/aside + nested Section 1 `<Card>` stack with **one clean, flat 1-band header** (zero nested card tiles, eliminating all `3 nested-cards` warnings at `390×844`): `<PublicBreadcrumbs>`, balanced `<h1>`, star rating badge rendered **only** when `starRating >= 1`, concise distance text + **exactly 1** `"Open in Google Maps"` anchor on the page (removing the 2 duplicate links), inline flat spec strip (`border-y border-border` with `tabular-nums`: Distance, Access, City, and `LIVE_RATE_CONFIRMATION_LABEL`), and **1 primary CTA** (`"Request Room Rate"`) opening `<QuickHotelQuoteDrawer />` paired with 1 quiet secondary text link (`"Customize in full builder"` -> `/custom-umrah?preset=hotels_only&hotelId=...` with `rel="nofollow"`). `<HotelGalleryLightbox />` shall render **only** when `galleryImages.length > 0` and omit the image panel completely when `0` (zero hollow boxes, zero `"View photo"` on banners).
- **AC-4**: `HotelDetailSpokeView` shall promote **Active Umrah Packages** (`#hotel-packages-heading`) immediately beneath the flat 1-band header with real positive PKR prices (`formatPkr`), preserving `rel="nofollow"` on ephemeral date-hash slugs (`isEphemeralDateHashPackageSlug`) and clean crawlable links on curated slugs, followed by flat hairline-separated hospitality/room notes, FAQs (`1:1` with `FAQPage` JSON-LD), and city cross-links.
- **AC-5**: Whenever `matchingPackages.length === 0`, `getHotelDetailSpokeData()` in `web/lib/seo/hotel-spokes.ts` shall populate `nearbyPricedAlternatives` with up to `4` verified same-city hotels sorted by closest `distanceMeters` (`Math.abs(candidate.distanceMeters - current.distanceMeters)` when both are known, else closest numeric `distanceMeters`) that have `>= 1` active positive-PKR package and strip all wholesale SAR (`*Sar`) and vendor net (`net*`) fields (`CONST-SEO-03`). When `matchingPackages.length === 0`, `HotelDetailSpokeView` shall render a concise 1-line empty notice plus the **Nearby Priced Alternatives** list with each hotel's lowest real PKR fare, distance, and direct `<Link href="/hotels/[city]/[slug]">`.
- **AC-6**: New `"use client"` component `<QuickHotelQuoteDrawer />` (`web/components/public/quick-hotel-quote-drawer.tsx`) shall render a Base UI `<Sheet>` (`side="right"`, `sm:max-w-md` using `render` prop), display `{LIVE_RATE_CONFIRMATION_LABEL}`, and collect Full Name, Phone, a `"WhatsApp is same as phone"` checkbox (default `true`, revealing an editable WhatsApp field when unchecked), optional Check-in Month/Date, Nights (`default 5`, `1–45`), Travellers (`adults` min `1`, `children` min `0`, `infants` min `0` with `0` beds note per `CONST-DOM-05`), optional Notes, and an offscreen honeypot. Submitting shall call existing `submitPublicContactInquiryAction` (`web/app/actions/applications.ts`) writing into `contact_messages` (`/admin/desk?tab=inquiries`) with `subject: "Hotel Room Rate: ${hotelName} (${cityLabel})"`, structured message summary, and `readStoredAttribution()`; emit non-PII `hotel_quote_drawer_opened` on open and `hotel_quote_submitted` (`hotel_slug`, `city`, `nights`, `travellers`) on success; and render a calm `24 hours` SLA confirmation plus `1` tracked `toWaMeUrl` link tagged `data-wa-surface="quick_hotel_quote_success"`.
- **AC-7**: `HotelsCityExplorer` (`web/components/public/hotels-city-explorer.tsx`) shall link every hotel `<h3>` title directly to `/hotels/${city}/${slug}` (via pure isomorphic `buildHotelDetailPath` in `web/lib/domain/hotel-canonical.ts`), replace the bulky unphotographed placeholder block with a **tight photo-optional horizontal row** when `cardPhotoUrl === null` (keeping `"${photoCount} photos"` badge when `gallery.length > 1` so `phase3-storefront-studio-seo-spec0048.test.ts` stays green), and provide `"Request Room Rate"` (`<QuickHotelQuoteDrawer />`), `"View Packages"`, and quiet secondary `"Customize in Builder"` (`/custom-umrah?preset=hotels_only&hotelId=...` with `rel="nofollow"`, keeping `guides-spokes.test.ts` green). `GuidesHotelsSpokeView` (`web/components/seo/guides-hotels-view.tsx`) shall delete the duplicate bottom hotel link grid once every directory `<h3>` links directly in SSR HTML and sanitize `imageUrl` passed to `buildHotelItemListJsonLd()`. `web/app/(public)/page.tsx` shall link Featured Makkah & Madinah Courtyard Hotels cards directly to `/hotels/${hotel.city}/${hotelSlug}` with compact photo-optional styling when `customPhotoUrl === null`.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Photo-Optional Flat Hotel Spokes, Nearby Priced Alternatives & 1-Step Room-Rate Drawer Reusing `contact_messages`

Eliminates polluted banners, mobile nested-card warnings, and zero-package dead ends while wiring single-step hotel inquiries straight into the existing `/admin/desk?tab=inquiries` workflow with zero schema migrations or client-bundle server leaks.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `impeccable` (`web/.agents/skills/impeccable/SKILL.md`, loading [craft-floor.md](../../.agents/skills/impeccable/reference/craft-floor.md) before UI edits) · `hallmark` (`web/.agents/skills/hallmark/SKILL.md`) · `shadcn` (`web/.agents/skills/shadcn/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No Drizzle database schema migrations required.

- **Type extension (`web/lib/seo/hotel-spokes.ts`)**: Add `HotelNearbyPricedAlternative` (`hotelId`, `name`, `slug`, `href`, `city`, `starRating`, `distanceMeters`, `distanceLabel`, `accessType`, `lowestPricePkr`, `activePackageCount`) and optional `nearbyPricedAlternatives?: ReadonlyArray<HotelNearbyPricedAlternative>` on `HotelDetailSpokeData` (always populated as a concrete array by `getHotelDetailSpokeData()`, while remaining optional on the interface so existing unit-test fixtures continue compiling without unrelated edits).
- **Isomorphic slug helper placement (`web/lib/domain/hotel-canonical.ts`)**: Host pure `slugifyHotelName(name)` and `buildHotelDetailPath(city, hotelName)` in `hotel-canonical.ts` (re-exported from `hotel-spokes.ts`) so `"use client"` components such as `HotelsCityExplorer` never import `@/db` through `hotel-spokes.ts`.
- **Idempotent operational DB cleanup**: Verify read-only first against `.env.audit`, then run an idempotent update against production `hotels` clearing all `26` stale image entries (`8` `/brand/og-share*` + `18` `images.unsplash.com`) by setting matching `hotels."imageUrl"` (which carries a PostgreSQL `NOT NULL` constraint in `web/db/schema/catalog.ts`) to `""` and filtering matching entries out of `hotels.gallery_urls` JSONB (`[]` when empty), followed by cache revalidation.

### State Transitions

1. **`<QuickHotelQuoteDrawer />` UI state**: `closed` -> `open` (`hotel_quote_drawer_opened` tracked) -> `submitting` (calls `submitPublicContactInquiryAction`) -> `rate_limited` / `validation_error` (inline `<Alert>` + field errors preserving inputs) OR `confirmed` (`hotel_quote_submitted` tracked, displays `24 hours` SLA + 1 tracked `wa.me` fallback link).
2. **`contact_messages` persistence**: Persisted rows enter PostgreSQL with `status = 'unread'`, visible under `/admin/desk?tab=inquiries` with existing staff **Convert to Application** workflow.

### API Surface (Server Actions & Route Handlers)

Reuses existing Server Action (`0` new routes or Server Actions):

| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `submitPublicContactInquiryAction` (`web/app/actions/applications.ts`) | Server Action | Public + Honeypot + PostgreSQL Rate Limit (`5/15m` per IP via `enforceRateLimit("submit-contact", ...)`) | `strictPublicContactMessageSchema` | `name`, `phone` (`strictPhoneString`), optional `whatsapp`, `subject` (`"Hotel Room Rate: ${hotelName} (${cityLabel})"`), `message` (`10–2000` chars), `honeypot`, `attribution` | `{ success: true, id }` persisted to `contact_messages` (`status: "unread"`) | `VALIDATION_ERROR`, `RATE_LIMITED` |

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `sanitizeSafeHotelPhotoUrl()` | Valid `/hotels/*` or `https://` R2/CDN URL, or `null` | `web/lib/domain/hotel-canonical.ts` rejecting `/brand/`, `/airlines/`, `/logo`, `/og-share/i`, `PLACEHOLDER_STOCK_PHOTO_HOSTS`, non-`https:`, and `//` |
| `formatHotelDistanceFromMosque()` | Single preposition mosque distance phrase (no `"from … from …"`) | `web/lib/domain/hotel-canonical.ts` normalizing `"Distance Not Specified"` -> `"Distance on request"` and guarding `/\bfrom\s|\bto\s|haram|nabawi/i` |
| `HotelDetailSpokeView` hero & JSON-LD | Flat 1-band header specs, `1` Google Maps link, star badge (`>= 1` only), `Hotel` schema (`image` omitted when empty) | `HotelDetailSpokeData` + `sanitizeSafeHotelPhotoUrl()` + `sanitizeGoogleMapsUrl()` + `formatHotelDistanceFromMosque()` + `LIVE_RATE_CONFIRMATION_LABEL` |
| `HotelDetailSpokeView` packages & alternatives | Real PKR Quad/lowest fares (`rel="nofollow"` on ephemeral slugs) or up to `4` same-city `nearbyPricedAlternatives` | `getHotelDetailSpokeData()` (`web/lib/seo/hotel-spokes.ts`) + `computeLowestPositivePackagePrice()` (`web/components/seo/umrah-pricing-helpers.ts`) |
| `<QuickHotelQuoteDrawer />` | Lead row in `contact_messages`, `24 hours` SLA copy, tracked `wa.me` link, `hotel_quote_*` PostHog events | `submitPublicContactInquiryAction` + `readStoredAttribution()` (`web/lib/seo/utm.ts`) + `toWaMeUrl()` (`web/lib/phone.ts`) + `trackPublicEvent()` (`web/lib/observability/analytics-events.ts`) |
| `HotelsCityExplorer` & `GuidesHotelsSpokeView` | Direct `/hotels/${city}/${slug}` links, compact photo-optional rows, `"${photoCount} photos"` badge (`gallery > 1`), sanitized `ItemList` JSON-LD | `PublicHotelDto` (`web/lib/seo/public-queries.ts`) + `buildHotelDetailPath()` (`web/lib/domain/hotel-canonical.ts`) + `buildHotelItemListJsonLd()` (`web/lib/seo/json-ld.ts`) |
| `app/(public)/page.tsx` Featured Courtyard Hotels | Direct `/hotels/${hotel.city}/${hotelSlug}` card href + compact photo-optional card header when `customPhotoUrl === null` | `getPublicHomeTopHotels(4)` / `FALLBACK_COURTYARD_HOTELS` (`imageUrl: null`) + `buildHotelDetailPath()` + `sanitizeSafeHotelPhotoUrl()` |

### Security, AuthZ, Zod & SAR-Redaction Check

- **AuthN / AuthZ**: Public drawer reuses `submitPublicContactInquiryAction`, protected by honeypot check, PostgreSQL rate limiting (`5/15m` per IP), and `strictPublicContactMessageSchema` + `normalizePublicPhone`. No admin routes modified.
- **Input & XSS/SSRF Hygiene**: `sanitizeSafeHotelPhotoUrl()` strips `javascript:`, `data:`, `http:`, protocol-relative `//`, Unsplash hosts, and non-property `/brand/`, `/airlines/`, `/logo`, `/og-share/i` paths across UI and Schema.org `Hotel`/`ItemList` JSON-LD. `sanitizeGoogleMapsUrl()` restricts external map links to verified Google Maps hosts. All JSON-LD renders strictly through `serializeJsonLd()`.
- **Wholesale Cost & PII Redaction**: `HotelDetailSpokeData` and `HotelNearbyPricedAlternative` carry zero wholesale SAR columns (`*Sar`) and zero vendor net fields (`net*`) (`CONST-SEO-03`). `hotel_quote_drawer_opened` and `hotel_quote_submitted` emit strictly non-PII properties (`hotel_slug`, `city`, `nights`, `travellers`) filtered by `sanitizePublicAnalyticsProperties()`.

### UI & Design Direction

- **Surface Mode**: `Read` (`../../DESIGN.md`, `../../PRODUCT.md`) on `/hotels/[city]` and `/hotels/[city]/[hotelSlug]` (with `Persuade` alignment on homepage Featured Courtyard Hotels).
- **Theme & Token Discipline**: Royal Midnight Petrol Teal (`#0A2433` / `--primary`), Warm Canvas (`#FAF9F6` / `--background`), Crisp Alabaster (`#FFFFFF` / `--card`), Burnished Gold text (`--gold-text` `#8A6420` `>= 4.5:1`), `Manrope` headings (`font-heading`), `tabular-nums` / `font-mono` for distances/PKR fares/counts, `<ArabicText lang="ar" dir="rtl">` for sacred Arabic, and `@base-ui/react` `<Sheet>` / `<Button render={...}>` (zero `asChild`).
- **Impeccable Craft Floor (`craft-floor.md`) Discipline**:
  - Zero eyebrows or kickers above any `<h1>` or `<h2>` (place `<ArabicText>` inline/opposite the title, never as a label above headings).
  - Zero nested cards: flatten `HotelDetailSpokeView`'s header/aside/Section 1 stack into hairline-separated bands (`border-y` / `divide-y border-border`) eliminating all `3 nested-cards` warnings at `390×844`.
  - Declare elevation once per surface (`border border-border` with zero paired shadows on bordered cards; card radii `12–16px`).
  - Eliminate the unphotographed hero-metric big-number box on both `HotelsCityExplorer` rows and homepage Featured Courtyard Hotels (`page.tsx`); enforce UI micro-text `>= 12px` (`text-xs` minimum).
- **Responsive & Slop Gates**: Verify `390×844`, `375×812`, `320×640`, and `1440×900` with zero horizontal overflow, `npm run ui:lint`, and zero Axe WCAG 2.2 AA violations.

### Configuration Required

None — zero new environment variables, zero new secrets, and zero Drizzle schema migrations. Includes one-time idempotent operational DB cleanup of `26` stale `hotels` photo references (`.env.audit` first, then production) + `/hotels/*` cache revalidation.

---

## Build Plan

- [x] **Task 1**: Extend `sanitizeSafeHotelPhotoUrl()` to reject `/brand/`, `/airlines/`, `/logo`, and `/og-share/i`, add `formatHotelDistanceFromMosque()`, and export isomorphic `slugifyHotelName()` + `buildHotelDetailPath()` in `web/lib/domain/hotel-canonical.ts` — satisfies **AC-1**, **AC-2**, **AC-7**
- [x] **Task 2**: Extend `web/lib/seo/hotel-spokes.ts` to re-export `slugifyHotelName` / `buildHotelDetailPath`, normalize `"Distance Not Specified"` at display time, and compute `nearbyPricedAlternatives` (up to `4` closest same-city verified hotels with positive PKR packages and zero wholesale SAR fields) whenever `matchingPackages.length === 0` — satisfies **AC-5**
- [x] **Task 3**: Build `"use client"` `<QuickHotelQuoteDrawer />` in `web/components/public/quick-hotel-quote-drawer.tsx` using Base UI `<Sheet>`, `"WhatsApp is same as phone"` toggle (default `true`), `submitPublicContactInquiryAction`, `readStoredAttribution()`, `hotel_quote_drawer_opened` / `hotel_quote_submitted` events, `24 hours` SLA confirmation, and `data-wa-surface="quick_hotel_quote_success"` tracked `toWaMeUrl` link — satisfies **AC-6**
- [x] **Task 4**: Refactor `HotelDetailSpokeView` (`web/components/seo/hotel-detail-spoke-view.tsx`) after loading `craft-floor.md`: flat 1-band header with zero nested cards or eyebrow/kicker above `<h1>`, star rating only when `>= 1`, `formatHotelDistanceFromMosque()` in hero + `buildHotelJsonLd()`, sanitized HTTPS-only Schema.org `image` (omitted when empty), single `"Open in Google Maps"` link, `"Request Room Rate"` primary CTA + quiet `"Customize in full builder"`, photo-optional `<HotelGalleryLightbox />`, **Active Umrah Packages** promoted immediately below header (`rel="nofollow"` preserved on ephemeral slugs), and **Nearby Priced Alternatives** when `matchingPackages.length === 0` — satisfies **AC-2**, **AC-3**, **AC-4**, **AC-5**
- [x] **Task 5**: Refactor `HotelsCityExplorer` (`web/components/public/hotels-city-explorer.tsx`), `GuidesHotelsSpokeView` (`web/components/seo/guides-hotels-view.tsx`), and Featured Courtyard Hotels (`web/app/(public)/page.tsx`): link every directory `<h3>` and homepage hotel card directly to `/hotels/${city}/${slug}`, convert unphotographed cards to tight photo-optional rows/headers (preserving `"2 photos"` label when `gallery.length > 1` and `/custom-umrah?preset=hotels_only&hotelId=...` quiet secondary link), remove the duplicate bottom hotel link grid from `GuidesHotelsSpokeView`, and sanitize `ItemList` JSON-LD image URLs — satisfies **AC-1**, **AC-7**
- [x] **Task 6**: Run idempotent operational DB cleanup (verified read-only first against `.env.audit`, then production) clearing all `26` stale `/brand/og-share` (`8`) and `images.unsplash.com` (`18`) `hotels."imageUrl"` (`""`) and `hotels.gallery_urls` entries + revalidate public hotel paths — satisfies **AC-1**
- [x] **Task 7**: Write `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx`, verify existing regression tests (`mobile-responsive-adaptation.test.tsx`, `phase3-storefront-studio-seo-spec0048.test.ts`, `guides-spokes.test.ts`, `slice-70-ephemeral-flight-consolidation-and-local-playbook.test.tsx`, `public-storefront-alignment.test.ts`), and pass all release gates — satisfies **AC-1** through **AC-7**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-UI-05`, `CONST-SEC-03` | `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx`, `mobile-responsive-adaptation.test.tsx` | `npm test` + operational DB `0` stale URL query |
| **AC-2** | `CONST-SEO-02`, `CONST-SEO-04` | `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx`, `phase3-storefront-studio-seo-spec0048.test.ts` | `npm test` (JSON-LD & distance assertions) |
| **AC-3** | `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`, `CONST-DOM-03` | `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx` | `npm test` + `npm run ui:lint` + `impeccable detect` (`0 nested-cards`) |
| **AC-4** | `CONST-DOM-03`, `CONST-SEO-02` | `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx`, `slice-70-ephemeral-flight-consolidation-and-local-playbook.test.tsx` | `npm test` (packages promoted + `rel="nofollow"` parity) |
| **AC-5** | `CONST-DOM-03`, `CONST-SEO-03` | `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx` | `npm test` (4 closest priced alternatives, zero `*Sar`) |
| **AC-6** | `CONST-UI-04`, `CONST-OMNI-01`, `CONST-OMNI-04`, `CONST-SEC-03`, `CONST-SEO-05` | `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx` | `npm test` (Base UI `Sheet`, `submitPublicContactInquiryAction`, non-PII events) |
| **AC-7** | `CONST-UI-05`, `CONST-SEO-02`, `CONST-SEO-04` | `web/tests/unit/slice-74-hotels-and-quick-quote-drawer.test.tsx`, `guides-spokes.test.ts`, `phase3-storefront-studio-seo-spec0048.test.ts`, `public-storefront-alignment.test.ts` | `npm test` + `npm run build` |

**Critical Test Scenarios**:
- **Happy Path**: `sanitizeSafeHotelPhotoUrl()` keeps valid `/hotels/*` and `https://cdn...` URLs; `formatHotelDistanceFromMosque()` formats plain meter strings cleanly; `HotelDetailSpokeView` renders flat 1-band header, single `"Open in Google Maps"` link, `"Request Room Rate"`, promoted PKR packages, and `<QuickHotelQuoteDrawer />` calls `submitPublicContactInquiryAction` with `Hotel Room Rate: ...` subject + `readStoredAttribution()`, emitting `hotel_quote_drawer_opened` & `hotel_quote_submitted`; directory & homepage cards link directly to `/hotels/[city]/[slug]`, covering **AC-1**–**AC-7**.
- **Failure / Empty / Edge Path**: `sanitizeSafeHotelPhotoUrl()` returns `null` for `/brand/og-share-1200x630.png`, `/airlines/sv.png`, `/logo.jpg`, `https://alramlahtravels.com/brand/og-share-1200x630.png`, and `images.unsplash.com`; `formatHotelDistanceFromMosque("Shuttle Service to Masjid al-Haram", "Masjid al-Haram")` returns `"Shuttle Service to Masjid al-Haram"` without duplicating `"from Masjid al-Haram"`; empty gallery omits `<HotelGalleryLightbox />` and Schema.org `image`; zero matching packages populates up to `4` `nearbyPricedAlternatives` sorted by proximity; `starRating = null` omits star badge, covering **AC-1**, **AC-2**, **AC-3**, **AC-5**.
- **AuthZ / Redaction / A11y**: `HotelDetailSpokeData` and `nearbyPricedAlternatives` contain zero wholesale SAR or vendor net properties; analytics events contain zero PII (`name`, `phone`, `whatsapp`, `notes`); `<QuickHotelQuoteDrawer />` enforces honeypot + phone validation; `HotelDetailSpokeView` eliminates `nested-cards`, uses Base UI `render`, and passes `npm run ui:lint` + Axe WCAG 2.2 AA, covering **AC-3**, **AC-5**, **AC-6**.

**Release Gates Required**:
- `npm run cdd:check` (`9/9 PASS`)
- `npm run ui:lint -- "app/(public)"` (`0` `FAIL`)
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npm test` (`.env.audit` on `127.0.0.1:54329`)
- `npm run build`

---

## Context, Options Considered & Consequences

### Context

The December 2026 baseline audit found hotel spokes suffering from severe trust and conversion friction: `8` hotels stored `/brand/og-share-1200x630.png` and `18` stored `images.unsplash.com` photos (rendering a social share card as a property photo with `"View photo"`), `formatHotelDistanceFromMosque` was absent (producing `"located Shuttle Service to Masjid al-Haram from Masjid al-Haram"`), mobile `390×844` threw `3 nested-cards` warnings alongside `3` duplicate `"Open in Google Maps"` links, active PKR packages sat below multi-card hospitality specs while zero-package hotels ended in a dead-end box, directory cards did not link directly to `/hotels/[city]/[slug]`, and users wanting a single hotel room quote were forced into the full multi-step Custom Umrah wizard.

### Options Considered

1. **Option 1 — Flat Photo-Optional Spokes, `nearbyPricedAlternatives`, Direct Directory/Home Links & 1-Step Drawer Reusing `contact_messages`**: Sanitize images cleanly, flatten the hotel detail header to one hairline band with promoted PKR packages and nearby priced alternatives, link directory/home cards directly to `/hotels/[city]/[slug]`, and wire `<QuickHotelQuoteDrawer />` into existing `submitPublicContactInquiryAction`.
   - *Pros*: Zero Drizzle migrations, reuses existing `/admin/desk?tab=inquiries` + UTM attribution + rate limiting, eliminates mobile nested-card warnings, and keeps directory/homepage cards scannable without fake photos.
   - *Cons*: Relies on `contact_messages` subjects (`"Hotel Room Rate: ..."`) rather than structured room-rate DB columns until converted into a formal `applications` dossier by staff.
2. **Option 2 — Dedicated `hotel_quote_requests` Table + Multi-Step Modal + Placeholder Hotel Graphics**: Add a new DB table, Server Action, admin tab, and stock placeholders for unphotographed hotels.
   - *Pros*: Dedicated structured columns on initial inquiry.
   - *Cons*: Violates `OD-10` photo honesty, duplicates `contact_messages` triage/UTM/rate-limit plumbing, and adds schema/migration overhead without helping pilgrims convert faster.

### Rationale

Option 1 resolves every visual, SEO, mobile layout, and conversion defect in one backwards-compatible Beta slice with zero schema risk, preserving all existing `guides-spokes.test.ts`, `phase3-storefront-studio-seo-spec0048.test.ts`, and `slice-70` invariants.

### Consequences

- **Positive**: Zero stale `/brand/` or Unsplash hotel photos in HTML, JSON-LD, or live DB; zero duplicated mosque prepositions; zero nested-card mobile warnings; `1` Google Maps link per hotel spoke; PKR packages and nearby priced alternatives visible immediately; and frictionless 1-step room-rate lead capture into `/admin/desk?tab=inquiries`.
- **Negative / Tradeoffs**: `HotelsCityExplorer` requires pure `buildHotelDetailPath` hosted outside `@/lib/seo/hotel-spokes` (`@/db`-coupled) so `"use client"` compilation stays clean; operational DB cleanup must clear `hotels."imageUrl"` to `""` (not `NULL`) due to the existing `.notNull()` column constraint.
- **Neutral**: Existing `HotelDetailSpokeData` unit-test fixtures require zero updates because `nearbyPricedAlternatives` is typed optionally on the interface while always populated by `getHotelDetailSpokeData()`.

### References & Follow-Up

- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`DESIGN.md`](../../../DESIGN.md) · [`PRODUCT.md`](../../../PRODUCT.md) · [`craft-floor.md`](../../.agents/skills/impeccable/reference/craft-floor.md)
- [ ] Run idempotent `hotels` photo cleanup against `.env.audit` first, then production Aiven DB, and revalidate `/hotels/*` paths during Task 6 execution.
