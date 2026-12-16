# 0056. Package Feeds, Home Hero & Editorial Spoke Cleanup

**Date**: 2026-12-16
**Status**: Accepted
**Tier**: Alpha
**Scope**: [scope.md](../scope/scope.md) Feature #80
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-OMNI-01`, `CONST-OMNI-04`, `CONST-SEC-03`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- `web/app/(public)/page.tsx`
- `web/app/(public)/group-tickets/page.tsx`
- `web/app/(public)/umrah-packages/page.tsx`
- `web/app/(public)/umrah-packages/[slug]/page.tsx`
- `web/app/(public)/contact/page.tsx`
- `web/components/public/group-tickets-explorer.tsx`
- `web/components/public/umrah/umrah-flight-board.tsx`
- `web/components/public/home/home-search-hero.tsx`
- `web/components/public/contact-section.tsx`
- `web/components/public/responsive-data-table.tsx`
- `web/components/public/booking/umrah-option-booking-drawer.tsx`
- `web/components/public/group-booking-modal.tsx`
- `web/components/public/umrah-package-card.tsx`
- `web/components/public/airline-logo.tsx`
- `web/components/public/hotel-gallery-lightbox.tsx`
- `web/components/seo/umrah-facet-spoke-view.tsx`
- `web/components/seo/guides-hub-view.tsx`
- `web/components/seo/guides-visa-view.tsx`
- `web/lib/umrah/display-formatters.ts`
- `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`
<!-- Strictly EXCLUDED (do not touch): web/lib/domain/vendor-sync.ts and all 7 pre-existing dirty vendor-sync files (RB-11-vendor-drip-sync-ops.md, lib/domain/vendor-sync.ts, lib/vendor-sync-runner/orchestrator.ts, lib/vendor-sync-runner/types.ts, tests/unit/phase2-runner-hardening.test.ts, tests/unit/vendor-drip-sync-runner.test.ts, tests/unit/vendor-sync-engine.test.ts); web/app/(public)/about/page.tsx (<TrustEeatCredentials /> stays on /about); web/components/public/google-review-qr-card.tsx (component file stays intact); web/components/public/status-tracker.tsx (L361 sloplint WARN 70 false positive untouched); web/components/public/hotels-city-explorer.tsx (0 sub-12px hits); admin-only components/layout/{admin-sidebar,admin-topbar,command-palette,status-badge}.tsx; and shared rollup files (scope.md, INDEX.md, AGENTS.md) managed by the Orchestrator. -->
**UI Surface Mode**: Operate / Read

---

## Summary

Public feeds, home tabs, and guide pages currently present crowded corridor rows, deep filter sidebars, tiny labels under twelve pixels, truncated mobile tabs, and repeated guide or contact sections. This update streamlines the group tickets header and corridor strip, collapses secondary package filters, enforces a twelve pixel floor across public interfaces, clarifies fare and hotel fallback labels, and removes duplicated guide, visa, and trust blocks. When done, travelers can browse departures and guides cleanly on phones and desktops while preserving every indexing, caching, and validation contract.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim browsing `/group-tickets` or `/umrah-packages` on mobile or desktop, I want to see a clear heading and first live departures above the fold, read every label at 12px or larger without `"TBA"` or `"Distance Not Specified"` noise, and open secondary filters only when I need them.
- As a Family Coordinator comparing options on `/` or `/umrah-packages/from-[city]/[facet]`, I want untrimmed mobile search tabs, clear `"All packages"` vs `"Land only (no flight)"` labels, honest land-package and distance summaries, and disambiguated lowest-fare vs closest-hotel stats.
- As a Traveler reading `/guides`, `/umrah-visa`, or inquiring on `/contact`, I want zero duplicated guide or Visa Bio sections, properly wrapped Arabic brand text, a clean `/contact` page with a `"WhatsApp is the same as phone"` toggle, and full regulatory commitments linked on `/about`.

**Acceptance criteria**:
- **AC-1 (`/group-tickets` Header, Corridor Row, Seat Copy & Mobile Sort)**: `web/app/(public)/group-tickets/page.tsx` shall replace the `sr-only` `<h1>` (`L51`) with a compact, visible `<h1>` (`"Confirmed Group Air Tickets Pakistan"`) and render **1 visible row** (`popularCorridors.slice(0, 4)`, `4` cards on desktop) above a compact disclosure toggle (`<details>` / `"Show all corridors"`) for any remaining corridors beyond 4 so the first live flight sits above the fold on `1440×900`. `web/components/public/group-tickets-explorer.tsx` shall fix singular/plural seat labels (`L2323–2331`) to `` `${n} ${n === 1 ? "Seat" : "Seats"} Left` `` and `` `${n} ${n === 1 ? "Seat" : "Seats"} Open` `` (preserving `image-free-packages-and-tickets.test.tsx:372,374`), update the sort segmented control (`L2136`) from `grid-cols-1 sm:grid-cols-3` to `grid-cols-3` with mobile-safe horizontal fit so all 3 sort buttons remain in one row on narrow phones, and preserve `PAGE_BATCH_SIZE = 20`, `startTransition`, `useDeferredValue`, and `cardsContainerRef` (`slice-72` test).
- **AC-2 (`/umrah-packages` Collapsible Secondary Filters, Inclusion Cap & Public Display Hygiene)**: `web/components/public/umrah/umrah-flight-board.tsx` shall keep the **4 core filter groups expanded** by default (`Departing from`, `Room type`, `Package length`, `Hotel` search) and wrap the **9** secondary groups (`Makkah: distance to Haram`, `Makkah: road or side`, `Makkah hotel`, `Madinah: distance to Haram`, `Madinah: road or side`, `Madinah hotel`, `Airlines`, `Arrival airport`, `Departure time`) in native `<details>` disclosures collapsed by default unless an active filter is selected inside that group (keeping `UmrahBoardUrlHydrator`, `<Suspense>`, `startTransition`, `useDeferredValue`, and `window.history.replaceState` intact per `slice-72` and `phase3` tests). It shall also cap inline card inclusion badges (`L3978–4002`) to `3` total chips + a concise `+{n} more` indicator (full inclusions stay in `<UmrahOptionBookingDrawer />` and `/umrah-packages/[slug]`), rename the top mode toggle (`L3117–3148`) from `"All flights"` / `"Without flight"` to `"All packages"` / `"Land only (no flight)"`, replace `"TBA"` schedule fallbacks (`L219, 222, 3818, 3880`) with `"Time confirmed on ticket"` (or `"Schedule pending"` where compact, ensuring `isNextDay` never triggers on placeholder copy), and suppress `"Distance Not Specified"` in `<HotelCellSummary>` (`L322`) strictly in the public display layer (leaving `web/lib/domain/vendor-sync.ts` untouched). `web/lib/umrah/display-formatters.ts:120` shall replace `"Confirmed Carrier"` with `"Airline TBA on ticket"` when both carrier name and IATA code are absent.
- **AC-3 (`/umrah-packages` Visible `<h1>`, 3-Column Directory & Facet Metric Clarity)**: `web/app/(public)/umrah-packages/page.tsx` shall replace `<h1 className="sr-only">` (`L55`) with a compact visible `<h1>` above `<UmrahFlightBoard />`, convert the bottom 32-chip pill wall (`L134–263`) into a crisp **3-column text-link directory** that preserves every internal duration, rolling month, hotel tier, and related hub link (including `rel="nofollow"` on `/custom-umrah?preset=complete_umrah`) while keeping `export const revalidate = 1800` and zero `searchParams`. `web/components/seo/umrah-facet-spoke-view.tsx` (`L196–225`) shall add clear 1-line captions distinguishing `"Starting Quad Fare"` (`"Lowest fare across matching hotels · varies by distance"`) from `"Closest Haram Stay"` (`"Closest hotel on this route · priced separately"`).
- **AC-4 (Public `>= 12px` Minimum Typography Floor)**: All **60** sub-12px `text-[10px]` / `text-[11px]` usages across the **9** public files (`web/components/public/umrah/umrah-flight-board.tsx`: 28; `web/app/(public)/umrah-packages/[slug]/page.tsx`: 6; `web/components/public/booking/umrah-option-booking-drawer.tsx`: 6; `web/components/public/group-tickets-explorer.tsx`: 6; `web/components/public/home/home-search-hero.tsx`: 6; `web/components/public/group-booking-modal.tsx`: 4; `web/components/public/umrah-package-card.tsx`: 2; `web/components/public/airline-logo.tsx`: 1; `web/components/public/hotel-gallery-lightbox.tsx`: 1) shall be lifted to `text-xs` (`12px`), resulting in `0` remaining `text-[10px]` / `text-[11px]` matches across `web/app/(public)` and `web/components/{public,seo,planner}`. When updating `web/app/(public)/umrah-packages/[slug]/page.tsx` (`L713, 727, 737, 745, 759, 769`), the file shall **never** contain the literal substring `searchParams` anywhere (even in comments — enforced by `phase3-storefront-studio-seo-spec0048.test.ts:1423`).
- **AC-5 (Home Search Hero Mobile Tabs & `/` Upcoming Departures Cards)**: `web/components/public/home/home-search-hero.tsx` shall eliminate mobile tab truncation at `320×640` / `375×812` (`L1648–1682`) via responsive labels (`<span className="sm:hidden">Umrah</span><span className="hidden sm:inline">Umrah Packages</span>`, `Flights` / `Group Flights`, `Custom` / `Custom Umrah`) at `text-xs` (`>= 12px`), and align its package mode toggle (`L1827, 1833`) to `"All packages"` / `"Land only (no flight)"`. `web/app/(public)/page.tsx` shall change `"5-step builder"` (`L125`) to `"Tailored step-by-step"` and clean `Upcoming Umrah Departures` cards (`L448–580`) by rendering `"Land package · Makkah & Madinah"` instead of an airport route arrow when `isLandOnly`, suppressing `"Distance Not Specified"` via the public distance display helper so it never truncates inside the hotel preview (`L458–459, 542–546`), and clarifying `"Starting from"` (`L561`) to `"From · per adult (quad/sharing)"` (preserving `home-public-sections.test.ts:239` `"28 seats left"` compat in `GroupPackagesSection`).
- **AC-6 (Guides Hub Deduplication & Saudi Visa Bio / Arabic Wrap Fixes)**: `web/components/seo/guides-hub-view.tsx` (`L365–471`) shall filter out `featuredGuides` slugs from the 4 category grids below on `/guides` so the 3 featured `Essential Starting Guides` never repeat. `web/components/seo/guides-visa-view.tsx` shall deduplicate the back-to-back Saudi Visa Bio sections (`L310–352` vs `L430–469`) by replacing the inline 4-step preview list in the highlight card with a concise overview and anchor link (`#saudi-bio-fingerprint-guide`) to the single authoritative `SAUDI_BIO_ENROLLMENT_STEPS` checklist below, and fix `(سفريات الرملة)` stray line wrapping (`L634–636`) inside `<span className="whitespace-nowrap">(<ArabicText className="whitespace-nowrap">{BRAND_ARABIC_NAME}</ArabicText>)</span>` with zero whitespace inside parentheses.
- **AC-7 (`/contact` Restraint, `"WhatsApp is the same as phone"` Toggle & Responsive Table Slop Clean)**: `web/app/(public)/contact/page.tsx` (`L407–413`) shall remove `<TrustEeatCredentials company={company} />` (replacing it with a crisp 1-line link `"View full licensing & pilgrim safety commitments →"` to `/about`, while keeping `<TrustEeatCredentials />` mounted on `web/app/(public)/about/page.tsx`) and remove the pre-inquiry `<GoogleReviewQrCard />` mount (keeping `web/components/public/google-review-qr-card.tsx` intact so `slice-62-google-reviews-and-local-authority.test.tsx:111-127` stays green). `web/components/public/contact-section.tsx` shall add a `"WhatsApp is the same as phone"` Base UI `<Checkbox>` (`whatsappSameAsPhone` defaulting to `true`, mirroring `umrah-option-booking-drawer.tsx:1698–1745`) that syncs `phone` -> `whatsapp` while checked and preserves `setSuccess(false)` reset behavior. `web/components/public/responsive-data-table.tsx` (`L158–183`) shall tighten the mobile disclosure button into `<Button>` or a single concise `whitespace-nowrap` label expression (`<= 24` static stripped chars) so `npm run ui:lint` reports `0` `WARN 49` *(noting `status-tracker.tsx:361` `WARN 70` remains untouched as a known false positive on Server Action `lookupApplicationStatus`)*.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Display-Layer Copy & Disclosure Cleanup with Strict Public `12px` Floor and Preserved ISR/Hydration Contracts

Resolves all P2 feed density, micro-text, fallback-copy, tab-truncation, and editorial duplication issues strictly across public UI/display files without altering `vendor-sync.ts`, DB schemas, or Edge ISR URL hydration.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `impeccable` (`web/.agents/skills/impeccable/SKILL.md`, loading [craft-floor.md](../../.agents/skills/impeccable/reference/craft-floor.md) prior to UI edits; passes: `distill`, `typeset`, `polish`) · `hallmark` (`web/.agents/skills/hallmark/SKILL.md`) · `shadcn` (`web/.agents/skills/shadcn/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No Drizzle PostgreSQL schema changes, migrations, or `vendor-sync.ts` edits required.

- **Public Display Helper (`web/lib/umrah/display-formatters.ts`)**:
  - Update `formatAirlineShortName(raw, iataCode)` (`L120`) fallback from `"Confirmed Carrier"` to `"Airline TBA on ticket"`.
  - Add `formatPublicHotelDistanceLabel(raw: string | null | undefined): string | null` returning `null` whenever empty or matching `/^distance\s+not\s+specified$/i` (so `<HotelCellSummary>` and `/` cards suppress raw sentinel text strictly in the display layer).
- **Client Form Schema (`web/components/public/contact-section.tsx`)**:
  - Extend `contactFormSchema` with `whatsappSameAsPhone: z.boolean()` (`defaultValues: { whatsappSameAsPhone: true, ... }`); when `whatsappSameAsPhone === true`, `phone` changes automatically update `whatsapp`, and the submitted payload resolves `whatsapp` cleanly via `values.whatsappSameAsPhone ? values.phone.trim() : values.whatsapp.trim() || undefined`.

### State Transitions

1. **Corridor Strip Disclosure (`/group-tickets`)**: Initial render displays `popularCorridors.slice(0, 4)` in one 4-column desktop row; if `popularCorridors.length > 4`, native `<details>` expands on click to reveal `popularCorridors.slice(4)`.
2. **Umrah Board Secondary Filter Disclosures (`UmrahFlightBoard`)**:
   - Core 4 groups (`Departing from`, `Room type`, `Package length`, `Hotel` search) always render open.
   - Secondary 9 groups wrap inside `<details open={groupHasActiveFilter || undefined}>` so default load stays compact while deep-linked or hydrated URL filters remain visible automatically without modifying `UmrahBoardUrlHydrator`, `<Suspense>`, `startTransition`, `useDeferredValue`, or `window.history.replaceState`.
3. **Contact WhatsApp Sync (`ContactSection`)**:
   - `whatsappSameAsPhone === true` (default) -> `phone` input mirrors directly into `whatsapp` state; toggling `whatsappSameAsPhone` off reveals/enables independent `whatsapp` entry; toggling back on copies current `phone` into `whatsapp` and clears stale `whatsapp` field errors; form reset preserves `whatsappSameAsPhone: true`.

### API Surface (Server Actions & Route Handlers)

Reuses existing Server Action (`0` new routes or Server Actions):

| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `submitPublicContactInquiryAction` (`web/app/actions/applications.ts`) | Server Action | Public + Honeypot + PostgreSQL Rate Limit | Existing public contact schema | `name`, `phone`, `whatsapp`, `email`, `subject`, `message`, `honeypot`, `attribution` | `{ success, error, fieldErrors }` | `422` validation, `429` rate limit |

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `/group-tickets` header & strip | Visible `<h1>` + `popularCorridors.slice(0, 4)` + `<details>` for `slice(4)` | `getPopularPublicTicketCorridors(12)` (`web/lib/seo/corridor-queries.ts`) |
| `GroupTicketsExplorer` seat badge & sort bar | `` `${n} ${n === 1 ? "Seat" : "Seats"} Left\|Open` ``; 3-col sort row | `ticket.seatsRemaining` + `sortBy` (`group-tickets-explorer.tsx`) |
| `UmrahFlightBoard` filters, chips & copy | 4 open core groups + 9 `<details>` secondary groups; `<= 3` chips + `+{n} more`; `"All packages"` / `"Land only (no flight)"`; `"Time confirmed on ticket"` | `initialBoard.facets`, `filters`, `formatArrivalTimeDisplay()`, `formatPublicHotelDistanceLabel()` |
| `formatAirlineShortName` / `formatPublicHotelDistanceLabel` | `"Airline TBA on ticket"` when carrier/IATA blank; `null` for `"Distance Not Specified"` | `web/lib/umrah/display-formatters.ts` (public display layer only) |
| `/umrah-packages` directory & facet stats | Visible `<h1>`; 3-col link grid (`UMRAH_DURATION_FACETS`, `rollingMonths`, `UMRAH_TIER_FACETS`, hub links); disambiguating captions | `web/app/(public)/umrah-packages/page.tsx`, `umrah-facet-spoke-view.tsx` (`stats.lowestQuadPkr`, `stats.closestMakkahMeters`) |
| `HomeSearchHero` tabs & `/` cards | Responsive `Umrah` / `Flights` / `Custom` (`sm:inline` full text); `"Tailored step-by-step"`; `"Land package · Makkah & Madinah"`; `"From · per adult (quad/sharing)"` | `home-search-hero.tsx`, `web/app/(public)/page.tsx`, `formatPublicHotelDistanceLabel()` |
| `GuidesHubView` & `GuidesVisaView` | `categoryGuides.filter(g => !featuredSlugSet.has(g.slug))`; single `SAUDI_BIO_ENROLLMENT_STEPS` checklist; `whitespace-nowrap` `(سفريات الرملة)` | `getGuidesByCategory()`, `SAUDI_BIO_ENROLLMENT_STEPS`, `BRAND_ARABIC_NAME` (`web/lib/constants/brand.ts`) |
| `/contact` & `ContactSection` | Link to `/about` (without `<TrustEeatCredentials />` / `<GoogleReviewQrCard />`); `"WhatsApp is the same as phone"` Base UI `<Checkbox>` (`true` default) | `web/app/(public)/contact/page.tsx`, `contact-section.tsx` (`contactFormSchema`), `/about` (`TrustEeatCredentials`) |

### Security, AuthZ, Zod & SAR-Redaction Check

- **AuthN / AuthZ**: No admin routes, Better Auth guards, or Server Action contracts modified. `ContactSection` continues routing strictly through `submitPublicContactInquiryAction` with honeypot and rate-limit protection.
- **Input & XSS/SSRF Hygiene**: `web/app/(public)/umrah-packages/[slug]/page.tsx` keeps static ISR (`export const revalidate = 3600`) and zero occurrences of the literal substring `searchParams` anywhere in the file (even comments). No raw HTML injection or unescaped JSON-LD changes.
- **Wholesale Cost & PII Redaction**: Suppressing `"Distance Not Specified"`, `"TBA"`, and `"Confirmed Carrier"` strictly inside public UI/display formatters preserves `CONST-SEO-03` (zero wholesale SAR/vendor net exposure) and isolates `vendor-sync.ts` completely. `ContactSection`'s `whatsappSameAsPhone` toggle transmits only sanitized form inputs without exposing internal fields.

### UI & Design Direction

- **Surface Mode**: `Operate / Read` (`../../../DESIGN.md`, `../../../PRODUCT.md`).
- **Theme & Token Discipline**: Single locked light Haramain Petrol Teal palette (`#0A2433` / `--primary`), Warm Canvas (`#FAF9F6` / `--background`), Crisp Alabaster (`#FFFFFF` / `--card`), Burnished Gold text (`--gold-text` `#8A6420`), `Manrope` headings, `tabular-nums` / `font-mono` for PKRs/seats/dates/flight codes, `<ArabicText lang="ar" dir="rtl">` inside `whitespace-nowrap` wrapper without parenthesis orphan breaks, and `@base-ui/react` `<Checkbox>` / `<Button>` (`render` prop, zero `asChild`).
- **Impeccable Craft Floor (`craft-floor.md`) Discipline**:
  - Public typography floor strictly `>= 12px` (`text-xs` minimum across `app/(public)` and `components/{public,seo,planner}` — `0` `text-[10px]` / `text-[11px]` remaining).
  - Visual noise distillation (`distill`, `typeset`, `polish`): 1 visible corridor row on `/group-tickets`, 9 secondary filter disclosures collapsed by default on `/umrah-packages`, 3-chip card inclusion cap, 3-column text-link directory replacing 32 bordered chips, and deduplicated guide/contact blocks.
- **Responsive & Slop Gates**: Verify `320×640`, `375×812`, `390×844`, and `1440×900` with zero horizontal overflow, zero mobile hero tab truncation, single-row mobile sort bar on `/group-tickets`, `0` `ui:lint` FAIL, `WARN 49` cleared in `responsive-data-table.tsx`, and zero Axe WCAG 2.2 AA violations.

### Configuration Required

None — zero new environment variables, zero secrets, and zero Drizzle schema migrations required.

---

## Build Plan

- [x] **Task 1**: Update `web/lib/umrah/display-formatters.ts` (`"Confirmed Carrier"` -> `"Airline TBA on ticket"` and add `formatPublicHotelDistanceLabel()` suppressing `"Distance Not Specified"`) — satisfies **AC-2**, **AC-5**
- [x] **Task 2**: Update `web/app/(public)/group-tickets/page.tsx` (visible `<h1>` + `popularCorridors.slice(0, 4)` 1-row grid + `<details>` toggle for extra corridors) and `web/components/public/group-tickets-explorer.tsx` (singular/plural `Seat`/`Seats` preserving `image-free-packages-and-tickets.test.tsx:372,374`, `grid-cols-3` sort row, and `6` `text-[11px]` -> `text-xs`) — satisfies **AC-1**, **AC-4**
- [x] **Task 3**: Update `web/components/public/umrah/umrah-flight-board.tsx` (wrap 9 secondary filter groups in `<details>` keeping 4 core groups open and preserving `UmrahBoardUrlHydrator`/`<Suspense>`/`startTransition`/`useDeferredValue`/`replaceState`, cap inline inclusion pills to `3` + `+{n} more`, replace `"TBA"` with `"Time confirmed on ticket"`, suppress `"Distance Not Specified"` in `<HotelCellSummary>`, rename `"All flights"`/`"Without flight"` to `"All packages"`/`"Land only (no flight)"`, and lift all `28` `text-[10px]`/`text-[11px]` to `text-xs`) — satisfies **AC-2**, **AC-4**
- [x] **Task 4**: Update `web/app/(public)/umrah-packages/page.tsx` (compact visible `<h1>` + 3-column text-link directory replacing the 32-chip pill wall while keeping all links, `rel="nofollow"`, and `revalidate = 1800`) and `web/components/seo/umrah-facet-spoke-view.tsx` (captions disambiguating `"Starting Quad Fare"` vs `"Closest Haram Stay"`) — satisfies **AC-3**
- [x] **Task 5**: Lift the remaining `20` public `text-[10px]`/`text-[11px]` usages across `web/app/(public)/umrah-packages/[slug]/page.tsx` (`6` — strictly keeping zero literal occurrences of `searchParams` anywhere in the file!), `web/components/public/booking/umrah-option-booking-drawer.tsx` (`6`), `web/components/public/group-booking-modal.tsx` (`4`), `web/components/public/umrah-package-card.tsx` (`2`), `web/components/public/airline-logo.tsx` (`1`), and `web/components/public/hotel-gallery-lightbox.tsx` (`1`) to `text-xs` — satisfies **AC-4**
- [x] **Task 6**: Update `web/components/public/home/home-search-hero.tsx` (responsive mobile tab labels `Umrah`/`Flights`/`Custom`, lift all `6` `text-[11px]` to `text-xs`, align `"All packages"`/`"Land only (no flight)"` toggle) and `web/app/(public)/page.tsx` (`"Tailored step-by-step"`, `"Land package · Makkah & Madinah"`, `formatPublicHotelDistanceLabel()` preview distance suppression, and `"From · per adult (quad/sharing)"`) — satisfies **AC-4**, **AC-5**
- [x] **Task 7**: Update `web/components/seo/guides-hub-view.tsx` (exclude `featuredGuides` slugs from the 4 category grids), `web/components/seo/guides-visa-view.tsx` (deduplicate Saudi Visa Bio lists via `#saudi-bio-fingerprint-guide` jump link + `whitespace-nowrap` `(<ArabicText>...</ArabicText>)`), `web/app/(public)/contact/page.tsx` (remove `<TrustEeatCredentials />` & pre-inquiry `<GoogleReviewQrCard />` in favor of `/about` link while leaving `about/page.tsx` and `google-review-qr-card.tsx` intact), `web/components/public/contact-section.tsx` (add `"WhatsApp is the same as phone"` checkbox defaulting to `true`), and `web/components/public/responsive-data-table.tsx` (clear `sloplint` `WARN 49` via `<Button>` / concise `<= 24`-char disclosure label expression) — satisfies **AC-6**, **AC-7**
- [x] **Task 8**: Author `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`, re-verify `image-free-packages-and-tickets.test.tsx`, `home-public-sections.test.ts`, `slice-62-google-reviews-and-local-authority.test.tsx`, `slice-70-ephemeral-flight-consolidation-and-local-playbook.test.tsx`, `slice-72-cwv-isr-payload-and-inp-hardening.test.tsx`, `phase3-storefront-studio-seo-spec0048.test.ts`, and `footer-and-action-cleanup.test.ts` on `.env.audit`, and pass all release gates — satisfies **AC-1**–**AC-7**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SEO-02`, `CONST-UI-05` | `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`, `image-free-packages-and-tickets.test.tsx`, `slice-72-cwv-isr-payload-and-inp-hardening.test.tsx` | `npm test` (`.env.audit`) |
| **AC-2** | `CONST-DOM-03`, `CONST-SEO-03`, `CONST-SEO-05`, `CONST-UI-05` | `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`, `slice-70`, `slice-72`, `phase3-storefront-studio-seo-spec0048.test.ts` | `npm test` (4 open filters, 9 collapsed `<details>`, 0 `"TBA"`/`"Distance Not Specified"`/`"Confirmed Carrier"`) |
| **AC-3** | `CONST-SEO-02`, `CONST-SEO-05`, `CONST-DOM-03` | `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`, `slice-72`, `phase3` | `npm test` (visible `<h1>`, 3-col directory links, facet captions) |
| **AC-4** | `CONST-UI-02`, `CONST-UI-05`, `CONST-SEO-05` | `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`, `phase3-storefront-studio-seo-spec0048.test.ts:1423` | `npm test` + `git grep` (`0` `text-[10px]`/`text-[11px]` across public files; `0` `searchParams` in `[slug]/page.tsx`) |
| **AC-5** | `CONST-UI-05`, `CONST-DOM-03`, `CONST-SEO-03` | `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`, `home-public-sections.test.ts` | `npm test` (`320×640` mobile hero tabs, land-only label, `"28 seats left"` preserved) |
| **AC-6** | `CONST-UI-03`, `CONST-UI-05`, `CONST-SEO-02` | `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx` | `npm test` (zero duplicate featured guides, single Bio list, `whitespace-nowrap` Arabic parens) |
| **AC-7** | `CONST-OMNI-01`, `CONST-OMNI-04`, `CONST-SEC-03`, `CONST-UI-04` | `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`, `slice-62-google-reviews-and-local-authority.test.tsx`, `footer-and-action-cleanup.test.ts` | `npm test` + `npm run ui:lint` (`0` `WARN 49` on `responsive-data-table.tsx`) |

**Critical Test Scenarios**:
- **Happy Path**: `/group-tickets` renders visible `<h1>`, 4 corridor cards (`+ <details>` toggle), horizontal 3-column sort strip, and `"1 Seat Left"` vs `"4 Seats Left"`; `/umrah-packages` keeps 4 open core filters, 9 collapsed `<details>` groups, `<= 3` card chips, `"All packages"` / `"Land only (no flight)"`, visible `<h1>`, and 3-column bottom directory; `/` renders untruncated mobile tabs and clean land-only/distance cards; `/guides`, `/umrah-visa`, and `/contact` render deduplicated editorial content and default-checked `"WhatsApp is the same as phone"`, covering **AC-1**–**AC-7**.
- **Edge & Regression Preservation**: Deep-linking `/umrah-packages?airlines=SV` automatically opens the matching `Airlines` `<details>` group via `UmrahBoardUrlHydrator`; `web/app/(public)/umrah-packages/[slug]/page.tsx` stays Edge-ISR (`revalidate = 3600`) with zero `searchParams` tokens; `GoogleReviewQrCard` unit rendering (`slice-62`), `GroupPackagesSection` `"28 seats left"` (`home-public-sections`), `Seat`/`Seats` (`image-free-packages-and-tickets`), and `rel="nofollow"` ephemeral package links (`slice-70`) all remain green, covering **AC-1**–**AC-7**.
- **Typography, Lint & Redaction**: Zero `text-[10px]` / `text-[11px]` tokens across `web/app/(public)` and `web/components/{public,seo,planner}`; `vendor-sync.ts` and the 7 pre-existing vendor-sync files stay untouched; `npm run ui:lint` passes with `0` FAIL and clears `responsive-data-table.tsx` `WARN 49` (noting `status-tracker.tsx:361` `WARN 70` false positive untouched); Axe WCAG 2.2 AA has `0` violations, covering **AC-2**, **AC-4**, **AC-7**.

**Release Gates Required**:
- `npm run cdd:check` (`9/9 PASS`)
- `npm run ui:lint -- "app/(public)"` (`0` `FAIL`; `responsive-data-table.tsx` `WARN 49` resolved)
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npm test` (`.env.audit` on `127.0.0.1:54329`)
- `npm run build` & targeted live visual inspection across `/`, `/group-tickets`, `/umrah-packages`, `/guides`, `/umrah-visa`, and `/contact` (`1440×900` & `390×844` / `320×640`)

---

## Context, Options Considered & Consequences

### Context

Following hotel spoke and quick quote drawer improvements (`Spec 0054`) and the custom Umrah wizard redesign (`Spec 0055`), public visual audits identified remaining P2 friction across feeds, home search tabs, and editorial spokes: `/group-tickets` hid its `<h1>`, rendered 12 corridor cards pushing live seats down, stacked its sort bar vertically on mobile, and printed `"1 Seats Left"`; `/umrah-packages` opened 13 filter groups unconditionally, hid its `<h1>`, leaked `"TBA"`, `"Distance Not Specified"`, and `"Confirmed Carrier"`, and ended in a 32-pill wall; 60 public spans used `10px`/`11px` text (`text-[10px]`/`text-[11px]`); `/` truncated mobile hero tabs and used `"5-step builder"`; `/guides` repeated the 3 featured guides; `/umrah-visa` duplicated Saudi Visa Bio steps back-to-back and broke `(سفريات الرملة)` across lines; and `/contact` repeated `/about`'s 6-point E-E-A-T grid and showed a post-experience review QR card before inquiry submission without a `"WhatsApp is the same as phone"` toggle.

### Options Considered

1. **Option 1 — Pure Display-Layer & UI Disclosure Refinement**: Keep all DB queries, Drizzle schemas, `vendor-sync.ts`, Edge ISR wrappers, and URL hydration engines untouched while cleaning labels, disclosures, headings, mobile grids, and typography strictly in public RSC/client views and `display-formatters.ts`.
   - *Pros*: Zero migration risk, preserves every Edge ISR (`revalidate`) and `slice-70`/`slice-72`/`phase3` contract, cleanly isolates from concurrent vendor-sync work, and ships fast within Alpha tier.
   - *Cons*: `"Distance Not Specified"` remains as a sentinel in internal/sync storage and is filtered at the public presentation layer rather than mutated in PostgreSQL.
2. **Option 2 — Modify `vendor-sync.ts` and Re-Shape Server Query DTOs**: Change fallback sentinel generation at sync ingestion and rewrite board facet DTO schemas.
   - *Pros*: Removes sentinel strings at ingestion time.
   - *Cons*: Collides with dirty `vendor-sync.ts` work in the workspace, risks breaking existing `vendor-sync-engine` tests, and adds unnecessary backend churn for pure UX copy polish.

### Rationale

Option 1 resolves every P2 visual, copy, accessibility, and editorial clarity issue directly in the presentation and display-formatter layers while honoring `Owned Paths` isolation from `vendor-sync.ts` and preserving 100% of existing SEO, ISR, and test invariants.

### Consequences

- **Positive**: Above-the-fold clarity on `/group-tickets` and `/umrah-packages`, `100%` `>= 12px` public typography (`0` `text-[10px]`/`text-[11px]` across public routes), zero mobile hero tab truncation, cleaner `/guides`, `/umrah-visa`, and `/contact` reading flows, and `WARN 49` resolved in `responsive-data-table.tsx`.
- **Negative / Tradeoffs**: Visitors wanting secondary distance/road/airline filters on `/umrah-packages` open the relevant `<details>` group with one click unless already active via URL; pre-inquiry review QR encouragement is intentionally removed from `/contact` (retained in `GoogleReviewQrCard` for post-booking use).
- **Neutral**: Zero schema migrations, zero env var changes, and `<TrustEeatCredentials />` continues operating identically on `/about`.

### References & Follow-Up

- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`DESIGN.md`](../../../DESIGN.md) · [`PRODUCT.md`](../../../PRODUCT.md) · [`craft-floor.md`](../../.agents/skills/impeccable/reference/craft-floor.md)
- [ ] Execute `/develop` Tasks 1–8 for Slice 76 (`0056`), verify `npm run cdd:check`, `npm run ui:lint`, typecheck, ESLint, Vitest, and `npm run build`, then update `scope.md` & `INDEX.md`.
