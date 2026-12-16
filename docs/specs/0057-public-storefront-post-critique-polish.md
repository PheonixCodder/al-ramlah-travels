# 0057. Public Storefront Post-Critique Polish

**Date**: 2026-12-16
**Status**: Accepted
**Tier**: Alpha
**Scope**: [scope.md](../scope/scope.md) Feature #81
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-OMNI-01`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- `web/components/layout/public-header.tsx`
- `web/components/public/home/home-search-hero.tsx`
- `web/app/(public)/contact/page.tsx`
- `web/app/(public)/page.tsx`
- `web/components/seo/hotel-detail-spoke-view.tsx`
- `web/lib/seo/hotel-spokes.ts`
- `web/components/seo/guides-hub-view.tsx`
- `web/app/(public)/umrah-packages/[slug]/page.tsx`
- `web/components/public/booking/umrah-option-booking-drawer.tsx`
- `web/components/public/group-booking-modal.tsx`
- `web/components/public/umrah-package-card.tsx`
- `web/components/public/umrah/umrah-flight-board.tsx`
- `web/components/seo/umrah-departures-schedule.tsx`
- `web/app/(public)/group-tickets/page.tsx`
- `web/components/public/group-tickets-explorer.tsx`
- `web/components/public/hotels-city-explorer.tsx`
- `web/components/ui/progress.tsx`
- `web/components/planner/custom-journey-builder.tsx`
- `web/components/planner/wizard-stepper.tsx`
- `web/app/(public)/custom-umrah/page.tsx`
- `web/app/(public)/faq/page.tsx`
- `web/app/(public)/group-tickets/[route]/page.tsx`
- `web/app/(public)/guides/[slug]/page.tsx`
- `web/app/(public)/guides/page.tsx`
- `web/app/(public)/hajj-2027/page.tsx`
- `web/app/(public)/hotels/[city]/page.tsx`
- `web/app/(public)/ramadan-umrah-2027/page.tsx`
- `web/app/(public)/umrah-packages/page.tsx`
- `web/app/(public)/umrah-visa/page.tsx`
- `web/app/(public)/ziyarat/[city]/page.tsx`
- `web/app/(public)/ziyarat/page.tsx`
- `web/tests/unit/slice-77-post-critique-polish.test.tsx`
<!-- Strictly EXCLUDED (do not touch): all 7 pre-existing dirty vendor-sync files (web/docs/audit/runbooks/RB-11-vendor-drip-sync-ops.md, web/lib/domain/vendor-sync.ts, web/lib/vendor-sync-runner/orchestrator.ts, web/lib/vendor-sync-runner/types.ts, web/tests/unit/phase2-runner-hardening.test.ts, web/tests/unit/vendor-drip-sync-runner.test.ts, web/tests/unit/vendor-sync-engine.test.ts); shared rollup files (scope.md, INDEX.md, AGENTS.md) managed by the Orchestrator. Reminder: web/app/(public)/umrah-packages/[slug]/page.tsx MUST keep zero literal occurrences of "searchParams" anywhere in the file (even comments). -->
**UI Surface Mode**: Persuade / Operate / Read

---

## Summary

A post overhaul critique of the public storefront surfaced remaining layout, contrast, copy, and accessibility friction across key pilgrim routes. This update unifies the home header onto the same solid sticky bar used on sub pages, moves popular flight corridors beneath the live group tickets list while fixing mobile date clipping and baggage formatting, restores primary contrast and hotel distance cues on package cards, trims extra pill clutter on hotel directories, fixes the custom builder progress bar scrollbar artifact and mobile sticky bar, replaces technical jargon and remaining seat pluralization glitches, and removes nested main landmarks across all fourteen child pages. When finished, every public page presents clean visual hierarchy, natural phrasing, single landmark accessibility, and reliable mobile ergonomics.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim landing on `/`, I want a steady solid navigation bar from top scroll to bottom without transparent overlap flashes over hero text or scrolled cards.
- As a Traveler browsing `/group-tickets`, `/umrah-packages`, or `/hotels/[city]`, I want live seats near the top of `/group-tickets`, readable baggage and departure times without clipping on phones, high-contrast card action buttons with clear hotel distance cues, and calm hotel rows free of pill bloat.
- As a Custom Umrah Pilgrim on `/custom-umrah` or a reader on `/contact`, `/guides`, and hotel spokes, I want a clean progress track without browser scrollbar artifacts, a single-row mobile stepper with a direct `Continue` button, plain-English labels, singular/plural seat grammar, and valid single-`<main>` page landmarks.

**Acceptance criteria**:
- **AC-1 (Solid Sticky Header & Hero Spacing)**: `web/components/layout/public-header.tsx` shall render the exact same solid sticky bar (`sticky top-0 z-40 h-20 w-full border-b border-white/10 bg-sidebar shadow-sm`) on `/` and every sub-page, removing the `isHome` `fixed` / `isDocked` scroll-fade branch (`transition-[background-color,border-color,box-shadow]` / transparent-to-solid toggle). `web/components/public/home/home-search-hero.tsx` shall adjust its inner foreground container top padding (`pt-30 sm:pt-36 lg:pt-40` -> compact spacing suited for sitting beneath the sticky `h-20` header) while preserving `min-h-[680px] sm:min-h-[640px] lg:min-h-[660px]` CLS reservation per `slice-72`.
- **AC-2 (Plain-English Copy, Hotel Distance Grammar & Seat Pluralization)**:
  - `web/app/(public)/contact/page.tsx` shall replace `"Direct international E.164 calling supported"` (`L221`) with `"Direct international dialing supported"`, replace `"24-hour written response SLA"` (`L239`) with `"Written reply within 24 hours"`, and replace `"E.164"` in metadata description (`L113`) with `"international"`.
  - `web/app/(public)/page.tsx` shall replace `"Guided guidance"` (`L144`) with `"Maktab guidance"`, soften the `Tailor-Made Custom Umrah` watermark image opacity (`opacity-25` -> `opacity-10` at `L804`), and render singular/plural seat copy (`1 seat open` vs `N seats open`) at `L536`.
  - `web/components/seo/hotel-detail-spoke-view.tsx` (and `web/lib/seo/hotel-spokes.ts` where applicable) shall fix `"located Shuttle Service..."` phrasing whenever `distanceMeters === null` or the formatted distance phrase begins with a non-numeric mode phrase (`Shuttle`, `Dedicated`, `Courtyard`, `Direct`, `Walking`), rendering natural grammar (e.g., `"with Shuttle Service to Masjid al-Haram"` rather than `"located Shuttle Service..."`, while keeping `"located 1,800 m from Masjid al-Haram"` for numeric distances), and add `text-pretty` on FAQ `<dd>` descriptions (`L625`).
  - `web/components/seo/guides-hub-view.tsx` shall clarify `"15 Desk-Verified Guides"` (`L272`) alongside the `2+3+4+3=12` category pills so the reader immediately sees `"3 featured · 12 by topic"` and replace ASCII `&lt;= 30d` (`L223`) with `≤ 30d`.
  - All **7** remaining lowercase hardcoded plural seat interpolations across public code shall use singular/plural grammar (`n === 1 ? "seat" : "seats"`): `web/app/(public)/page.tsx:536`, `web/app/(public)/umrah-packages/[slug]/page.tsx:676` (with **zero** literal occurrences of `searchParams` anywhere in that file!), `web/components/public/booking/umrah-option-booking-drawer.tsx:1009`, `web/components/public/group-booking-modal.tsx:318`, `web/components/public/umrah-package-card.tsx:668`, `web/components/public/umrah/umrah-flight-board.tsx:3927`, and `web/components/seo/umrah-departures-schedule.tsx:366`.
- **AC-3 (`/group-tickets` Above-the-Fold Layout, Readable Baggage/Time & Mobile Strip)**: `web/app/(public)/group-tickets/page.tsx` shall move the `Popular Flight Corridors from Pakistan` section **below** `<GroupTicketsExplorer />`, keeping all 12 corridor links in SSR HTML inside the `<details>` disclosure and preserving `export const revalidate = 1800` and the visible `<h1>`. `web/components/public/group-tickets-explorer.tsx` shall fix mobile `"Dec 2026 (14"` clipping in the month-pill strip (`L1735–1771`) and prevent the right `>` scroll chevron button (`L2051–2059`) from overlapping date tile text at `390px`, format compact `^\d+\+\d+$` baggage codes (e.g., `"20+7"`) into `"20 kg checked + 7 kg cabin"` (preserving `"30 Kg + 7 Kg"` / `"20 Kg + 7 Kg"` compatibility in `image-free-packages-and-tickets.test.tsx`), and strip trailing `:00` seconds from departure and arrival timestamps (e.g., `"19 Dec 2026 11:05"` or `"19 Dec 2026 · 11:05"`).
- **AC-4 (`/umrah-packages` CTA Contrast & Distance Cues + `/hotels/[city]` Pill Restraint)**: `web/components/public/umrah/umrah-flight-board.tsx` shall restore primary Petrol Teal button styling (`bg-primary text-primary-foreground hover:bg-primary/90`) on collapsed `View Hotel Options` card CTAs (`L4189–4200`), and display concise Makkah hotel distance/access (and verified star badge strictly when `>= 1`) using `formatPublicHotelDistanceLabel()` on the collapsed card summary line (`L4077–4122`). `web/components/public/hotels-city-explorer.tsx` shall convert occupancy and dining chip boilerplate (`L727–742`) into a calm inline text line and cap gray metadata/amenity pills per card (`L743–751`) to `<= 3`, preserving `"Request Room Rate"`, `"View Packages"`, `"Customize in Builder"`, and `"2 photos"` (`phase3` and `slice-74` tests).
- **AC-5 (`/custom-umrah` Progress Bar, Mobile Stepper & Sticky Bar)**: `web/components/ui/progress.tsx` (`L31`) shall change `overflow-x-hidden` to `overflow-hidden` on `ProgressTrack` so Windows browsers never render a scrollbar `▼` artifact on the `h-1`/`h-2` track. `web/components/planner/custom-journey-builder.tsx` (`L170–197`) shall render non-truncating `"Live Rate"` (or fixed Visa-Only PKR total) in the pinned mobile summary bar alongside `"View summary"` (preserving `slice-75` `"View summary"` label assertions) AND a compact primary `"Continue"` action button on Steps 1–5 (calling `goToNextStep()`). `web/components/planner/wizard-stepper.tsx` shall compact mobile step pills (`L103–156`) into a single horizontal scrollable row (`flex-nowrap overflow-x-auto sm:flex-wrap` or responsive flex/grid with `sm:` multi-column) and trim excess vertical header/stepper padding on Step 1.
- **AC-6 (Single `<main>` Landmark Across Public Routes)**: Every one of the **14** child routes under `web/app/(public)/` that currently emits a nested `<main>` inside `web/app/(public)/layout.tsx:30` (`custom-umrah/page.tsx:148`, `faq/page.tsx:49`, `group-tickets/[route]/page.tsx:432`, `group-tickets/page.tsx:87`, `guides/[slug]/page.tsx:116`, `guides/page.tsx:39`, `hajj-2027/page.tsx:66`, `hotels/[city]/page.tsx:59`, `ramadan-umrah-2027/page.tsx:22`, `umrah-packages/[slug]/page.tsx:797`, `umrah-packages/page.tsx:54`, `umrah-visa/page.tsx:27`, `ziyarat/[city]/page.tsx:59`, `ziyarat/page.tsx:29`) shall replace `<main ...>` / `</main>` with `<div ...>` / `</div>`, preserving `id`, `className`, and any `aria-*` attributes.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Pure Storefront Presentation, Layout & Landmark Polish Preserving Existing Queries, ISR & Hydrators

Applies all critique-approved visual, copy, mobile ergonomics, and semantic HTML fixes strictly across public layouts, components, and spoke views with zero Drizzle schema changes, zero `vendor-sync.ts` edits, and full preservation of Edge ISR and URL hydration contracts.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `impeccable` (`web/.agents/skills/impeccable/SKILL.md`, loading [craft-floor.md](../../.agents/skills/impeccable/reference/craft-floor.md) before UI edits; passes: `clarify`, `distill`, `polish`, `typeset`) · `hallmark` (`web/.agents/skills/hallmark/SKILL.md`) · `shadcn` (`web/.agents/skills/shadcn/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No Drizzle PostgreSQL schema changes, migrations, or `vendor-sync.ts` edits required.

- **Public Baggage & Timestamp Display Helpers (`web/components/public/group-tickets-explorer.tsx`)**:
  - Format compact slash/plus numeric baggage strings matching `/^(\d+)\+(\d+)$/` into `` `${checked} kg checked + ${cabin} kg cabin` `` (or `` `${checked} kg checked` `` if `cabin === "0"`), while leaving pre-formatted `"20 Kg + 7 Kg"` / `"30 Kg + 7 Kg"` strings intact for `image-free-packages-and-tickets.test.tsx`.
  - Normalize `HH:MM:SS` flight times via `.replace(/^(\d{2}:\d{2}):00$/, "$1")` (or helper `formatCompactFlightTime()`) so seconds `:00` never show on public ticket cards.
- **Natural Hotel Distance Grammar (`web/components/seo/hotel-detail-spoke-view.tsx`, `web/lib/seo/hotel-spokes.ts`)**:
  - Add a presentation helper `formatHotelLocationClause(formattedDistance: string)` (or apply `NON_NUMERIC_DISTANCE_RE = /^(shuttle|dedicated|courtyard|direct|walking|distance\s+on\s+request)\b/i`) returning `with ${formattedDistance}` when matching non-numeric mode phrases and `located ${formattedDistance}` for numeric distances (e.g., `1,800 m from Masjid al-Haram`).
- **Collapsed Umrah Card Distance & Star Line (`web/components/public/umrah/umrah-flight-board.tsx`)**:
  - On collapsed cards (`flight.previewOption`), read `formatPublicHotelDistanceLabel(flight.previewOption.makkahDistanceLabel)` alongside `makkahStars >= 1` (never rendering `0★` or `"Distance Not Specified"`).
- **Wizard Stepper & Mobile Bar Continuation (`web/components/planner/wizard-stepper.tsx`, `web/components/planner/custom-journey-builder.tsx`)**:
  - Expose `goToNextStep` and `isLastStep` from `usePlanner()` inside `CustomJourneyWizardLayout` (`custom-journey-builder.tsx`) so the pinned mobile bar renders a compact primary `"Continue"` button when `currentStepIndex < wizardSteps.length - 1` next to `"View summary"` without `truncate` on `LIVE_RATE_CONFIRMATION_LABEL` / fixed Visa-Only PKR rate.

### State Transitions

1. **Public Header (`PublicHeader`)**: Single static state across all routes (`sticky top-0 z-40 h-20 w-full border-b border-white/10 bg-sidebar shadow-sm`); removes `isDocked` scroll state and `scroll` listener.
2. **Custom Builder Mobile Sticky Bar (`CustomJourneyWizardLayout`)**:
   - Steps 1–5 (`currentStepIndex < wizardSteps.length - 1`): shows non-truncated `"Live Rate"` (or fixed Visa-Only PKR), `"View summary"` trigger (opens `Sheet` bottom drawer), and primary `"Continue"` button advancing `goToNextStep()`.
   - Step 6 (`review`): hides `"Continue"`, keeping `"View summary"` and inline review submit controls cleanly unobstructed.

### API Surface (Server Actions & Route Handlers)

Reuses existing Server Actions and ISR routes (`0` new routes or Server Actions).

| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Existing public RSC routes & `submitPublicContactInquiryAction` | GET / Server Action | Public + Honeypot + Rate Limit | Existing contracts | Existing params & payloads | Unchanged public DTOs | Unchanged |

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `PublicHeader` & `HomeSearchHero` | Solid `sticky top-0 h-20 bg-sidebar` header on all routes; compact top padding under `h-20` keeping `min-h-[680px]` | `web/components/layout/public-header.tsx`, `home-search-hero.tsx`, `slice-72` CLS contract |
| `/contact` & `/` copy polish | `"Direct international dialing supported"`, `"Written reply within 24 hours"`, `"Maktab guidance"`, `opacity-10` watermark | `web/app/(public)/contact/page.tsx`, `web/app/(public)/page.tsx` |
| Hotel detail spoke location & FAQ `<dd>` | `"with Shuttle Service..."` vs `"located 1,800 m..."`; `text-pretty` FAQ answers | `hotel-detail-spoke-view.tsx`, `lib/seo/hotel-spokes.ts`, `formatHotelDistanceFromMosque()` |
| Guides hub count & visa tier label | `"15 Desk-Verified Guides · 3 featured · 12 by topic"`; `"Visa-Only (≤ 30d)"` | `web/components/seo/guides-hub-view.tsx` (`featuredGuides.length`, `GUIDE_CATEGORY_META`) |
| 7 seat pluralization surfaces | `` `${n} ${n === 1 ? "seat" : "seats"} left` `` / `` `${n} ${n === 1 ? "seat" : "seats"} open` `` | `flight.seatsRemaining`, `seatsRemaining`, `seatsLeft`, `primarySeatsRemaining`, `dep.seatsRemaining` |
| `/group-tickets` order & mobile strip | `<GroupTicketsExplorer />` above `Popular Flight Corridors` (`<details>` retains all 12 links); full-width wrapping/scroll month pills without `>` overlap; `"20 kg checked + 7 kg cabin"`; `HH:MM` without `:00` | `getPublicGroupTickets()`, `getPopularPublicTicketCorridors(12)`, `ticket.baggageAllowance`, `ticket.outboundTime`, `ticket.returnTime` |
| `UmrahFlightBoard` & `HotelsCityExplorer` | Primary `bg-primary text-primary-foreground` on `View Hotel Options`; `formatPublicHotelDistanceLabel()` + `>= 1` star cue on collapsed preview; inline Occupancy/Dining line + `<= 3` gray pills per hotel card | `flight.previewOption`, `formatPublicHotelDistanceLabel()`, `hotel.availableRoomTypes`, `hotel.availableMealPlans`, `hotel.amenities` |
| `Progress`, `WizardStepperHeader`, `CustomJourneyBuilder` | `overflow-hidden` track; `flex-nowrap overflow-x-auto sm:flex-wrap` mobile pills; non-truncating `"Live Rate"` / Visa-Only PKR + `"View summary"` + `"Continue"` (`goToNextStep()`) | `usePlanner()` (`wizardSteps`, `currentStepIndex`, `derived.isVisaOnly`, `derived.visaCalc`) |
| Single `<main>` landmark across `/app/(public)` | Strictly `1` `<main className="flex-1">` rendered by `app/(public)/layout.tsx`; `0` nested `<main>` in all 14 child `page.tsx` files | `web/app/(public)/layout.tsx` + 14 `page.tsx` routes |

### Security, AuthZ, Zod & SAR-Redaction Check

- **AuthN / AuthZ**: Zero admin routes, Better Auth session guards, or Server Action permissions modified.
- **Input & XSS/SSRF Hygiene**: `web/app/(public)/umrah-packages/[slug]/page.tsx` keeps static Edge ISR (`export const revalidate = 3600`) and **zero** literal occurrences of `searchParams` anywhere in the file (even in comments, enforced by `phase3-storefront-studio-seo-spec0048.test.ts:1423` and `slice-76`). `HotelDetailSpokeView` and `hotel-spokes.ts` distance grammar fixes emit plain text only (no raw HTML).
- **Wholesale Cost & PII Redaction**: Zero `*Sar` or wholesale net fields serialized into public DTOs or JSON-LD (`CONST-SEO-03`); `vendor-sync.ts` and all 7 pre-existing vendor-sync files remain completely untouched.

### UI & Design Direction

- **Surface Mode**: `Persuade / Operate / Read` (`../../../DESIGN.md`, `../../../PRODUCT.md`).
- **Theme & Token Discipline**: Single locked light Haramain palette (`#0A2433` Petrol Teal / `--primary`, `#FAF9F6` Warm Canvas / `--background`, `#FFFFFF` Crisp Alabaster / `--card`, `--gold-text` `#8A6420` for text >= 4.5:1), `Manrope` headings, `tabular-nums` / `font-mono` for seat counts, PKRs, times, and distances, and `@base-ui/react` primitives (`render` prop, zero `asChild`).
- **Impeccable Craft Floor (`craft-floor.md`) Discipline**:
  - `clarify` & `polish`: eliminate technical `"E.164"` / `"SLA"` / `"Guided guidance"` jargon, fix `"located Shuttle Service..."` grammar, and fix all 7 remaining plural seat strings.
  - `distill`: move `/group-tickets` corridor grid below the live explorer so travelers reach bookable departures immediately; replace pill-heavy Occupancy/Dining blocks in `/hotels/[city]` with calm inline text + max 3 amenity chips; remove browser scrollbar artifacts on `ProgressTrack`.
  - Contrast & A11y: restore primary Petrol Teal contrast on `View Hotel Options` CTAs; enforce strictly 1 `<main>` landmark across all 14 child routes.
- **Responsive & Slop Gates**: Verify `320×640`, `375×812`, `390×844`, and `1440×900` with zero horizontal overflow, zero month-pill clipping or chevron overlap on `/group-tickets`, single-row scrollable mobile stepper + accessible `"Continue"` & `"View summary"` sticky bar on `/custom-umrah`, `0` `ui:lint` FAIL, and zero Axe WCAG 2.2 AA violations.

### Configuration Required

None — zero new environment variables, zero secrets, and zero Drizzle schema migrations required.

---

## Build Plan

- [x] **Task 1**: Update `web/components/layout/public-header.tsx` (solid sticky `sticky top-0 z-40 h-20 w-full border-b border-white/10 bg-sidebar shadow-sm` across `/` and all sub-pages, removing `isHome`/`isDocked` scroll fade) and `web/components/public/home/home-search-hero.tsx` (compact inner top padding suited to sticky `h-20` while keeping `min-h-[680px]` CLS reservation) — satisfies **AC-1**
- [x] **Task 2**: Update plain-English copy and grammar across `web/app/(public)/contact/page.tsx` (`"Direct international dialing supported"`, `"Written reply within 24 hours"`, metadata `"international"`), `web/app/(public)/page.tsx` (`"Maktab guidance"`, `opacity-10` watermark, singular/plural `seat open`/`seats open` at `L536`), `web/components/seo/hotel-detail-spoke-view.tsx` + `web/lib/seo/hotel-spokes.ts` (natural `"with Shuttle..."` vs `"located <numeric>..."` phrasing + `text-pretty` FAQ `<dd>`), `web/components/seo/guides-hub-view.tsx` (`"3 featured · 12 by topic"` clarification + `≤ 30d`), and the remaining **6** seat pluralization sites (`umrah-packages/[slug]/page.tsx:676` with **0** `searchParams`, `umrah-option-booking-drawer.tsx:1009`, `group-booking-modal.tsx:318`, `umrah-package-card.tsx:668`, `umrah-flight-board.tsx:3927`, `umrah-departures-schedule.tsx:366`) — satisfies **AC-2**
- [x] **Task 3**: Update `web/app/(public)/group-tickets/page.tsx` (move `Popular Flight Corridors from Pakistan` below `<GroupTicketsExplorer />` keeping all 12 SSR `<details>` links, `revalidate = 1800`, and visible `<h1>`) and `web/components/public/group-tickets-explorer.tsx` (fix mobile `"Dec 2026 (14"` month-pill clipping and `390px` chevron overlap, format `^\d+\+\d+$` baggage into `"20 kg checked + 7 kg cabin"` preserving `image-free-packages-and-tickets.test.tsx`, and strip `:00` seconds on departure/arrival times) — satisfies **AC-3**
- [x] **Task 4**: Update `web/components/public/umrah/umrah-flight-board.tsx` (primary Petrol Teal `bg-primary text-primary-foreground hover:bg-primary/90` on collapsed `View Hotel Options` CTAs + `formatPublicHotelDistanceLabel()` distance/access and `>= 1` star badge on collapsed card preview) and `web/components/public/hotels-city-explorer.tsx` (convert Occupancy/Dining chips to inline text line + cap gray metadata/amenity pills per card to `<= 3` while preserving `"Request Room Rate"`, `"View Packages"`, `"Customize in Builder"`, and `"2 photos"`) — satisfies **AC-4**
- [x] **Task 5**: Update `web/components/ui/progress.tsx` (`overflow-x-hidden` -> `overflow-hidden` on `ProgressTrack`), `web/components/planner/custom-journey-builder.tsx` (non-truncating `"Live Rate"` / Visa-Only PKR in mobile sticky bar alongside `"View summary"` and primary `"Continue"` CTA on Steps 1–5), and `web/components/planner/wizard-stepper.tsx` (single horizontal scrollable mobile pill row `flex-nowrap overflow-x-auto sm:flex-wrap` + trimmed Step 1 vertical padding) — satisfies **AC-5**
- [x] **Task 6**: Replace nested `<main>` / `</main>` with `<div>` / `</div>` (preserving `id`, `className`, and `aria-*` attributes) across all **14** child routes under `web/app/(public)/`: `custom-umrah/page.tsx`, `faq/page.tsx`, `group-tickets/[route]/page.tsx`, `group-tickets/page.tsx`, `guides/[slug]/page.tsx`, `guides/page.tsx`, `hajj-2027/page.tsx`, `hotels/[city]/page.tsx`, `ramadan-umrah-2027/page.tsx`, `umrah-packages/[slug]/page.tsx` (zero `searchParams`!), `umrah-packages/page.tsx`, `umrah-visa/page.tsx`, `ziyarat/[city]/page.tsx`, and `ziyarat/page.tsx` — satisfies **AC-6**
- [x] **Task 7**: Author `web/tests/unit/slice-77-post-critique-polish.test.tsx` (`covers: AC-1`–`AC-6`), re-run `slice-72`, `slice-74`, `slice-75`, `slice-76`, `image-free-packages-and-tickets.test.tsx`, `phase3-storefront-studio-seo-spec0048.test.ts`, `guides-spokes.test.ts`, and `home-public-sections.test.ts` on `.env.audit`, and pass all release gates (`cdd:check`, `ui:lint`, typecheck, ESLint, `npm test`, `npm run build`) — satisfies **AC-1**–**AC-6**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-UI-01`, `CONST-UI-05` | `web/tests/unit/slice-77-post-critique-polish.test.tsx`, `slice-72-cwv-isr-payload-and-inp-hardening.test.tsx` | `npm test` (`.env.audit`) |
| **AC-2** | `CONST-UI-03`, `CONST-UI-05`, `CONST-SEO-05` | `web/tests/unit/slice-77-post-critique-polish.test.tsx`, `phase3-storefront-studio-seo-spec0048.test.ts`, `slice-74`, `home-public-sections.test.ts` | `npm test` (`0` `"E.164"`/`"SLA"`/`"Guided guidance"`/`"located Shuttle"`; 7 singular/plural seat checks; `0` `searchParams` in `[slug]/page.tsx`) |
| **AC-3** | `CONST-SEO-02`, `CONST-UI-05` | `web/tests/unit/slice-77-post-critique-polish.test.tsx`, `image-free-packages-and-tickets.test.tsx`, `slice-76` | `npm test` (corridors below explorer, readable baggage, no `:00`, mobile month strip) |
| **AC-4** | `CONST-UI-02`, `CONST-UI-05`, `CONST-SEO-03` | `web/tests/unit/slice-77-post-critique-polish.test.tsx`, `slice-74`, `phase3`, `guides-spokes.test.ts` | `npm test` + `npm run ui:lint` (`bg-primary` CTA, distance cues, `<= 3` hotel card pills) |
| **AC-5** | `CONST-UI-04`, `CONST-UI-05` | `web/tests/unit/slice-77-post-critique-polish.test.tsx`, `slice-75-custom-umrah-wizard.test.tsx` | `npm test` (`overflow-hidden` track, mobile horizontal stepper, `"Continue"` + `"View summary"` + non-truncated `"Live Rate"`) |
| **AC-6** | `CONST-UI-01`, `CONST-UI-05` | `web/tests/unit/slice-77-post-critique-polish.test.tsx` | `npm test` + `git grep "<main"` (`0` nested `<main>` across 14 child routes; `1` `<main>` in `app/(public)/layout.tsx`) |

**Critical Test Scenarios**:
- **Happy Path**: `/` renders a solid sticky header on initial paint (`isDocked` removed) and compact hero top spacing with `min-h-[680px]`; `/group-tickets` renders `<GroupTicketsExplorer />` before `Popular Flight Corridors`, readable `"20 kg checked + 7 kg cabin"`, and `HH:MM` times; `/umrah-packages` shows high-contrast `bg-primary` `View Hotel Options` buttons and distance/star summaries; `/hotels/[city]` renders inline Occupancy/Dining text and `<= 3` chips per hotel; `/custom-umrah` shows scrollbar-free `ProgressTrack`, single-row mobile stepper, and `"Live Rate"` + `"View summary"` + `"Continue"`, covering **AC-1**–**AC-6**.
- **Edge & Grammar Boundary**: `seatsRemaining === 1` renders `"1 seat left"` / `"1 seat open"` (never `"1 seats left"` / `"1 seats open"`) across all 7 surfaces; `distanceMeters === null` with `"Shuttle Service"` renders `"with Shuttle Service..."` (never `"located Shuttle Service..."`); `baggageAllowance === "30 Kg + 7 Kg"` passes untouched in `image-free-packages-and-tickets.test.tsx` while `"20+7"` expands to `"20 kg checked + 7 kg cabin"`, covering **AC-2**–**AC-4**.
- **Landmarks, ISR & Regression Preservation**: `web/app/(public)/umrah-packages/[slug]/page.tsx` contains zero occurrences of `searchParams`; `web/app/(public)` contains strictly 1 `<main>` landmark (in `layout.tsx`) across all 14 child routes; `vendor-sync.ts` and the 7 dirty vendor-sync files stay untouched; Axe WCAG 2.2 AA reports `0` violations, covering **AC-2**, **AC-6**.

**Release Gates Required**:
- `npm run cdd:check` (`9/9 PASS`)
- `npm run ui:lint -- "app/(public)"` (`0` `FAIL`)
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npm test` (hermetic `.env.audit` on `127.0.0.1:54329`)
- `npm run build` & targeted live visual/a11y verification across `/`, `/group-tickets`, `/umrah-packages`, `/hotels/makkah`, `/custom-umrah`, `/guides`, and `/contact` (`390×844` & `1440×900`)

---

## Context, Options Considered & Consequences

### Context

Following Slices 73–76, a dual-agent visual and accessibility critique of `app/(public)` (`2026-12-16T11-26-35Z__app-public.md`) uncovered focused high-leverage friction: the home page header faded from transparent `fixed` over hero copy (`2(a)`); `/group-tickets` pushed live departures down under 4 corridor cards, clipped `"Dec 2026 (14"` on phones, showed raw `"20+7"` baggage and `:00` seconds (`P1 #2 + 3(b)`); `/umrah-packages` used muted `bg-primary/10` on `View Hotel Options` and omitted distance cues on collapsed cards; `/hotels/[city]` stacked 5+ chips per row; `/custom-umrah` showed a Windows scrollbar arrow inside `ProgressTrack`'s `overflow-x-hidden` bar, wrapped mobile step pills into 3 rows, truncated `"Live Rate"` in the mobile bar, and lacked a quick mobile `"Continue"` CTA (`P1 #3`); `/contact`, `/`, `/guides`, hotel spokes, and 7 seat badges still exposed `"E.164"`, `"SLA"`, `"Guided guidance"`, `"located Shuttle..."`, `&lt;= 30d`, and `"1 seats left"` (`P1 #1`); and all 14 child pages under `app/(public)/layout.tsx` emitted a nested `<main>` inside `<main className="flex-1">`.

### Options Considered

1. **Option 1 — Pure Storefront Presentation, Layout & Landmark Polish**: Fix header mode, layout order, contrast, stepper/mobile-bar ergonomics, grammar helpers, and `<main>`->`<div>` semantics strictly in the 31 owned public files without changing Drizzle schemas, queries, or `vendor-sync.ts`.
   - *Pros*: Zero migration or sync collision risk, preserves Edge ISR (`revalidate`) and URL hydrators (`slice-72`/`phase3`), cleanly fixes every P1/a11y finding in a single Alpha pass.
   - *Cons*: Compact baggage normalization (`"20+7"` -> `"20 kg checked + 7 kg cabin"`) and `"Shuttle Service"` distance preposition handling remain presentation-layer transforms rather than normalizing historical DB seed strings.
2. **Option 2 — Rewrite Server DTOs and Vendor Sync Normalization**: Normalize baggage strings, hotel distance prefixes, and corridor layouts across backend ingestion and public query layers.
   - *Pros*: Mutates stored strings upstream.
   - *Cons*: Collides directly with the 7 dirty `vendor-sync` files in the workspace and adds unnecessary schema/query churn for UI and semantic HTML polish.

### Rationale

Option 1 honors `Owned Paths` isolation from the dirty vendor-sync files, directly resolves every user-approved `1(b) + 2(a) + 3(b)` and nested-`<main>` finding, and protects all existing Edge ISR and unit/SEO regression guarantees.

### Consequences

- **Positive**: Consistent solid sticky header across `/` and sub-pages, immediate above-the-fold live seats on `/group-tickets`, high-contrast card CTAs with distance cues on `/umrah-packages`, cleaner hotel directory rows, scrollbar-free mobile-friendly `/custom-umrah` builder, plain-English copy with grammatical singular/plural seats, and valid single-`<main>` HTML5 landmark trees on all 14 child routes.
- **Negative / Tradeoffs**: On `/group-tickets`, pilgrims looking for route corridor cards now scroll below the explorer feed (mitigated by preserving the `<details>` disclosure and SSR links).
- **Neutral**: Zero Drizzle schema changes, zero new environment variables, and zero changes to `vendor-sync.ts`.

### References & Follow-Up

- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`DESIGN.md`](../../../DESIGN.md) · [`PRODUCT.md`](../../../PRODUCT.md) · [`craft-floor.md`](../../.agents/skills/impeccable/reference/craft-floor.md)
- [ ] Execute `/develop` Tasks 1–7 for Slice 77 (`0057`), verify `npm run cdd:check`, `npm run ui:lint`, typecheck, ESLint, Vitest, and `npm run build`, then update `scope.md` & `INDEX.md`.
