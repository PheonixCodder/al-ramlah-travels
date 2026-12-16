# 0055. Guided Progressive Custom Umrah Builder Wizard

**Date**: 2026-12-16
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #79
**Constitutional Invariants**: `CONST-DOM-01`, `CONST-DOM-02`, `CONST-DOM-03`, `CONST-DOM-04`, `CONST-DOM-05`, `CONST-DOM-06`, `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`, `CONST-OMNI-01`, `CONST-SEC-03`, `CONST-SEO-03`, `CONST-SEO-05`
**Owned Paths (Touch Boundary)**:
- `web/components/planner/planner-context.tsx`
- `web/components/planner/mode-preset-pills.tsx`
- `web/components/planner/service-pillar-toggles.tsx`
- `web/components/planner/custom-journey-builder.tsx`
- `web/components/planner/wizard-stepper.tsx`
- `web/components/planner/dates-and-travellers-bar.tsx`
- `web/components/planner/city-sequence-module.tsx`
- `web/components/planner/live-summary-card.tsx`
- `web/components/planner/review-and-submit-step.tsx`
- `web/components/planner/hotel-card.tsx`
- `web/components/planner/hotel-selection-module.tsx`
- `web/components/planner/transport-selection-module.tsx`
- `web/components/planner/segment-card.tsx`
- `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx`
- `web/tests/e2e/j01-j05-public-pilgrim.spec.ts`
**UI Surface Mode**: Operate

---

## Summary

Pilgrims opening the custom Umrah builder currently face six crowded mode cards, five service switches, nested boxes, skipped heading levels, duplicate forward buttons, and silent hotel and vehicle selections they never chose. This update limits the first view to four clear modes with extra service toggles tucked inside one expandable panel, flattens step one with sequential headings and open dividers, and keeps unchosen hotels, transport, and ziyarat empty until picked. It also adds a pinned compact mobile summary sheet, fixes review tracking and missing step prompts, and removes fake stock fallback photos and unverified economy labels.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim configuring a custom Umrah trip on desktop or a narrow phone, I want to start with 4 clear journey modes without pre-selected hotels, vehicles, or Ziyarat sites I never chose, move forward through one clear primary action per step, and inspect my live summary from a pinned mobile bar without losing my place.
- As a Family Coordinator, I want clear inline prompts on the Review step with 1-click jump links back to `Hotels` or `Transport` whenever an enabled service still needs a selection, and honest photo-optional hotel cards with verified star ratings only.
- As a Product & Engineering Owner, I want `/custom-umrah` Step 1 free of nested-card clutter, heading-level skips, tight body leading, eyebrows above headings, and internal `"wholesale"` copy, while emitting `custom_builder_submitted` reliably on direct submission and enforcing every Haramain domain invariant (`CONST-DOM-01`..`06`).

**Acceptance criteria**:
- **AC-1**: `PlannerProvider` in `web/components/planner/planner-context.tsx` shall initialize with unselected defaults on fresh mount (`defaultMakkahHotel = ""`, `defaultMadinahHotel = ""`, `defaultRoadVehicle = ""` leaving `globalVehicleId = ""` / `fallbackVehicleId = ""`, and `selectedPlaceIdsState = []`) unless hydrated via `?hotelId=` / URL query prefill or an existing `sessionStorage` draft. `buildChainedStaysForSequence()`, `selectedPlaceIds`, `syncPlacesForScope()`, `toggleZiyaratPlace()`, `segments`, and `derived.leadVehicle` shall preserve unchosen `""` / `[]` / `undefined` states until the pilgrim actively selects an item (while train-override fallbacks in `setGlobalVehicleId`, `switchIntercityRoute`, and `toggleTrainStationTransfers` continue resolving a non-train road vehicle on explicit user action). All 5 URL `?preset=` values (`complete_umrah`, `hotels_only`, `visa_only`, `flights_only`, `transport_only`) plus `custom_mix` state and every Haramain domain invariant (`CONST-DOM-01`..`06`: server-derived visa duration tier without manual selector, Masar vs fixed Visa-Only PKR, Makkah-first `JED` lock, `Adults + Children` beds/seats vs `Infants = 0` beds/seats + `totalPassportCount`, `makkah_madinah_jeddah` chaining, and self-transfer notice when `!pillars.transport`) shall remain intact.
- **AC-2**: `ModePresetPills` (`web/components/planner/mode-preset-pills.tsx`) and `ServicePillarToggles` (`web/components/planner/service-pillar-toggles.tsx`) shall render **4 clean primary mode options** (`Complete Umrah`, `Hotels Only`, `Visa Only`, `Flights Only`) and place the 5 granular service pillar toggles (`Umrah Visa`, `Flights`, `Hotels`, `Transport`, `Ziyarat Tours` — supporting `transport_only` and `custom_mix`) inside a **collapsed-by-default Base UI `<Collapsible>` disclosure** labeled `"Customize included services"`. The disclosure shall automatically expand when the builder is hydrated with or switched to `transport_only` or `custom_mix` so no active custom combination is hidden.
- **AC-3**: Step 1 across `custom-journey-builder.tsx`, `wizard-stepper.tsx`, `mode-preset-pills.tsx`, `service-pillar-toggles.tsx`, `dates-and-travellers-bar.tsx`, and `city-sequence-module.tsx` shall flatten nested `<Card>` wrappers into open hairline-separated sections (`border-b border-border pb-6`), enforce sequential heading hierarchy (`<h1>` builder title -> `<h2>` step/section headings when `headingLevel="h1"` [or `<h3>` when embedded] -> `<h3>` subsection headings -> `<h4>` leg/card labels, eliminating the `h1 -> h3` skip and `h4 -> h5` depth), replace `leading-tight` with `leading-snug` (`>= 1.3`) on body descriptions, and remove all eyebrow/kicker labels above headings (`craft-floor.md`).
- **AC-4**: `LiveSummaryCard` (`web/components/planner/live-summary-card.tsx`) shall omit the duplicate `"Proceed to Review & Submit"` / `"Proceed to Review & Confirm"` CTA button whenever `activeStepId !== "review"` (`WizardBottomNav` `"Continue to …"` remains the single forward CTA on Steps 1–5 while `WizardStepperHeader` step pills remain clickable), display calm `"Not selected yet"` placeholders for unselected hotels, transport vehicle, and Ziyarat sites, and replace `"wholesale rates"` copy (`L435`) with `"Our Lahore desk confirms verified live rates within 24 hours with zero hidden charges."`
- **AC-5**: `CustomJourneyBuilder` (`web/components/planner/custom-journey-builder.tsx`) shall render a **pinned compact mobile summary bar** (`lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-sm`) displaying active journey mode, total KSA days & pilgrim count (`tabular-nums`), and `{LIVE_RATE_CONFIRMATION_LABEL}` (or fixed Visa-Only PKR total) alongside a `"View summary"` `<Button>` (`>= 44px` touch target) opening a Base UI `<Sheet side="bottom">` wrapping `<LiveSummaryCard />`. The builder section wrapper shall apply `pb-24 lg:pb-12` (at least `pb-24 lg:pb-0` extra bottom clearance) so the pinned mobile bar never covers `WizardBottomNav` or Review controls on `375×812` or `320×640` viewports.
- **AC-6**: `ReviewAndSubmitStep` (`web/components/planner/review-and-submit-step.tsx`) shall emit `trackPublicEvent("custom_builder_submitted", { preset_mode, total_ksa_days, adults, children, infants, include_visa, include_flights, include_hotels, include_transport, include_ziyarat })` upon `res.success === true`, purge the remaining **2 `"wholesale"` leaks** (`L341` -> `"A dedicated Haramain specialist will prepare and confirm your official quote."`; `L1296` -> `"Submitting Request & Generating Reference…"`), render `"Not selected yet"` instead of silent fallbacks for unchosen stays/vehicles/Ziyarat, display clear inline missing-step callouts with **1-click jump buttons** (`goToStep("hotels")` / `goToStep("transport")`) and client-side submit guarding whenever `pillars.hotels` has any stay missing `hotelId` or `pillars.transport` lacks a selected `vehicleId`, and ensure the post-submission WhatsApp confirmation anchor carries `data-wa-surface="custom_builder_success"`.
- **AC-7**: `HotelCard` (`web/components/planner/hotel-card.tsx`) shall delete `FALLBACK_HOTEL_IMAGE` and any Unsplash error fallback, sanitize `hotel.imageUrl` through `sanitizeSafeHotelPhotoUrl()` (`web/lib/domain/hotel-canonical.ts`) omitting the top image banner cleanly whenever `null` (or on image load error), and never render `"Economy"` for `null` or `<= 0` star hotels (displaying the star pill only when `typeof hotel.starRating === "number" && hotel.starRating >= 1`). `HotelSelectionModule`, `TransportSelectionModule`, and `SegmentCard` shall similarly drop first-item fallback auto-highlighting (`?? cityHotels[0]`, `?? roadVehicles[0]`, `?? effectiveVehicles[0]`) and unverified `"Economy"` badge copy (`<= 0`/`null`) so unselected state remains honest and clickable.
- **AC-8**: E2E journey `J2` in `web/tests/e2e/j01-j05-public-pilgrim.spec.ts` shall navigate to `/custom-umrah` and actively select Makkah & Madinah hotels in the `Hotels` step and a road vehicle in the `Transport` step before submitting on `Review`; new unit suite `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx` and existing regressions (`web/tests/w6/f-seo-shell/shell-and-attribution.test.ts`, `web/tests/w3/f-pub/planner-ux-polish.test.ts`) shall pass cleanly on `.env.audit`.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Guided Progressive 4-Mode Wizard with Opt-In Selection Integrity, Collapsed Service Customization & Mobile Summary Sheet

Eliminates premature defaults, nested cards, heading skips, dual forward CTAs, and `"wholesale"` leaks across `components/planner/*` while preserving every URL prefill contract, Zod validation guard, and `CONST-DOM-01`..`06` invariant with zero schema migrations.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `impeccable` (`web/.agents/skills/impeccable/SKILL.md`, loading [craft-floor.md](../../.agents/skills/impeccable/reference/craft-floor.md) prior to UI edits) · `hallmark` (`web/.agents/skills/hallmark/SKILL.md`) · `shadcn` (`web/.agents/skills/shadcn/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No Drizzle PostgreSQL schema changes or migrations required.

- **Client State (`web/components/planner/planner-context.tsx`)**:
  - `stays[i].hotelId` starts as `""` (empty string) when unchosen, becoming a validated catalog UUID only upon user card click or URL `?hotelId=` hydration (`resolvePlannerPrefillState`).
  - `globalVehicleId` and `fallbackVehicleId` start as `""`; `transport.segments[i].vehicleId` stays `""` until a road vehicle or per-leg vehicle/rail option is selected; `derived.leadVehicle` resolves to `undefined` when no vehicle ID is selected.
  - `selectedPlaceIdsState` initializes as `[]` (`string[]`), and `selectedPlaceIds` returns `[]` until the pilgrim toggles landmarks, clicks `"Select All Makkah"` / `"Select All Madinah"`, or hydrates via `?ziyaratCity=` / `?includeZiyarat=1`.
- **UI & Sub-Step Selection Alignment (`hotel-selection-module.tsx`, `transport-selection-module.tsx`, `segment-card.tsx`)**:
  - Drop `?? cityHotels[0]`, `?? roadVehicles[0]`, and `?? effectiveVehicles[0]` fallback bindings so Base UI `ToggleGroup` reflects `[]` (unselected) rather than falsely highlighting item #0 and toggling it off on first click.

### State Transitions

1. **Service Disclosure State (`ServicePillarToggles`)**: `collapsed (false)` for `complete_umrah | hotels_only | visa_only | flights_only` -> `expanded (true)` automatically whenever `presetMode` enters `transport_only | custom_mix` (from URL hydration, `sessionStorage`, or pillar toggle), while allowing manual user expand/collapse at any time.
2. **Guided Pillar Completion & Review Guard (`ReviewAndSubmitStep`)**:
   - `pillars.hotels && stays.some(s => !s.hotelId)` -> renders inline Hotels warning callout + 1-click `goToStep("hotels")` button and blocks premature submit before `submitCustomApplication` Zod UUID failure.
   - `pillars.transport && (activeSegments.length === 0 || activeSegments.some(s => !s.vehicleId))` -> renders inline Transport warning callout + 1-click `goToStep("transport")` button and blocks premature submit.
3. **Mobile Summary Sheet (`CustomJourneyBuilder`)**: `closed` (pinned compact `lg:hidden` bar visible) -> user clicks `"View summary"` -> Base UI `<Sheet side="bottom">` opens wrapping `<LiveSummaryCard />` -> user clicks `"Edit"` on any summary row (`goToStep(...)`) or closes sheet -> sheet dismisses and focuses target step cleanly.
4. **Submission & Telemetry**: Validated form -> `submitCustomApplication(fullPayload)` -> `res.success === true` -> emits `trackPublicEvent("custom_builder_submitted", { preset_mode, total_ksa_days, adults, children, infants, include_visa, include_flights, include_hotels, include_transport, include_ziyarat })` -> renders `ART-...` dossier card + `data-wa-surface="custom_builder_success"` tracked `wa.me` anchor.

### API Surface (Server Actions & Route Handlers)

Reuses existing Server Action (`0` new routes or Server Actions):

| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `submitCustomApplication` (`web/app/actions/applications.ts`) | Server Action | Public + Honeypot + PostgreSQL Rate Limit (`10/10m` per IP via `enforceRateLimit("submit-custom", ...)`) | `strictCustomUmrahSchema` | `presetMode`, `include*` flags, `passengers`, `ksaArrivalDate`, `ksaDepartureDate`, `citySequence`, `entryAirport`, `exitAirport`, `hotelStays` (`hotelId: uuid`), `transportSegments` (`vehicleId: uuid`), `selectedZiyaratPlaceIds`, `contact`, `attribution` | `{ success, referenceNumber, applicationId, isVisaOnly, calculatedVisaTier, calculatedVisaTotalPkr, totalKsaDays, whatsappUrl }` | `422` fieldErrors, `429` rate limit |

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `PlannerProvider` initial state | Unselected `hotelId: ""`, `globalVehicleId: ""`, `fallbackVehicleId: ""`, `selectedPlaceIds: []` (overridden only by `?hotelId=` / URL prefill or `sessionStorage`) | `web/components/planner/planner-context.tsx` (`PlannerUrlHydrator`, `resolvePlannerPrefillState`) |
| `ModePresetPills` | 4 primary modes: `Complete Umrah`, `Hotels Only`, `Visa Only`, `Flights Only` | `PRESETS` (`web/components/planner/mode-preset-pills.tsx`) -> `setPresetMode` (`planner-context.tsx`) |
| `ServicePillarToggles` | `"Customize included services"` `<Collapsible>` wrapping 5 service switches (`Visa`, `Flights`, `Hotels`, `Transport`, `Ziyarat`) | `PILLARS` (`web/components/planner/service-pillar-toggles.tsx`) + `usePlanner().presetMode` |
| `LiveSummaryCard` | Mode title, `dates`, `travellers`, `"Not selected yet"` for unselected hotel/vehicle/Ziyarat, fixed Visa PKR or `{LIVE_RATE_CONFIRMATION_LABEL}` | `usePlanner()` + `calculateVisaTierAndCost()` + `LIVE_RATE_CONFIRMATION_LABEL` (`web/lib/constants/brand.ts`) |
| Pinned mobile summary bar & `<Sheet>` | Compact mode label, `${dates.totalKsaDays}` days / `${travellers.bedAndSeatCount}` pax, `"Live Rate"` or Visa PKR, `"View summary"` trigger | `usePlanner()` inside `CustomJourneyBuilder` (`web/components/planner/custom-journey-builder.tsx`) + Base UI `<Sheet side="bottom">` (`web/components/ui/sheet.tsx`) |
| `ReviewAndSubmitStep` analytics, missing-step callouts & WA surface | `trackPublicEvent("custom_builder_submitted", nonPiiProps)`, 1-click jump calls `goToStep("hotels" \| "transport")`, `data-wa-surface="custom_builder_success"` | `trackPublicEvent()` (`web/lib/observability/analytics-events.ts`), `submitCustomApplication()` (`web/app/actions/applications.ts`), `usePlanner()` |
| `HotelCard` photo & star badge | `sanitizeSafeHotelPhotoUrl(hotel.imageUrl)` (slot omitted if `null`), star tier shown strictly when `starRating >= 1` | `sanitizeSafeHotelPhotoUrl()` (`web/lib/domain/hotel-canonical.ts`) + `PlannerHotelItem.starRating` |

### Security, AuthZ, Zod & SAR-Redaction Check

- **AuthN / AuthZ**: Public builder submits strictly through `submitCustomApplication` (`web/app/actions/applications.ts`), protected by offscreen honeypot (`honeypot`), client idempotency (`clientSubmissionId`), PostgreSQL rate limit (`10/10m` per IP), and `strictCustomUmrahSchema`. No admin routes modified.
- **Input & XSS/SSRF Hygiene**: `HotelCard` routes all hotel image candidates through `sanitizeSafeHotelPhotoUrl()` (blocking `javascript:`, `data:`, non-`https:`, `//`, `/brand/`, `/og-share/i`, and Unsplash stock hosts). `PlannerUrlHydrator` validates query parameters through strict Zod schemas (`urlPresetSchema`, `urlCitySequenceSchema`, `urlHotelUuidSchema`, `urlZiyaratScopeSchema`).
- **Wholesale Cost & PII Redaction**: All 3 customer-facing `"wholesale"` copy strings across `live-summary-card.tsx` and `review-and-submit-step.tsx` are purged. `custom_builder_submitted` emits strictly non-PII properties (`preset_mode`, `total_ksa_days`, `adults`, `children`, `infants`, `include_*` flags), filtered by `sanitizePublicAnalyticsProperties()`. `buildNonPiiPlannerDraftSnapshot()` continues stripping all contact PII from `sessionStorage`, and `sanitizeHomePlannerCatalog()` keeps wholesale `*Sar` fields stripped from public RSC props (`CONST-SEO-03`).

### UI & Design Direction

- **Surface Mode**: `Operate` (`../../DESIGN.md`, `../../PRODUCT.md`).
- **Theme & Token Discipline**: Single locked light Haramain Petrol Teal palette (`#0A2433` / `--primary`), Warm Canvas (`#FAF9F6` / `--background`), Crisp Alabaster (`#FFFFFF` / `--card`), Burnished Gold text (`--gold-text` `#8A6420` `>= 4.5:1`), `Manrope` headings (`font-heading`), `tabular-nums` / `font-mono` for days/pilgrims/PKR totals/codes, `<ArabicText lang="ar" dir="rtl">` for Arabic phrases, and `@base-ui/react` `<Collapsible>` / `<Sheet>` / `<Button render={...}>` composition (zero `asChild`).
- **Impeccable Craft Floor (`craft-floor.md`) Discipline**:
  - Zero eyebrows or kickers above any heading (`custom-journey-builder.tsx`, `mode-preset-pills.tsx`, `service-pillar-toggles.tsx`, `live-summary-card.tsx`, `review-and-submit-step.tsx`).
  - Zero nested cards on Step 1: flatten `WizardStepperHeader`, `ModePresetPills`, `ServicePillarToggles`, `DatesAndTravellersBar`, `CitySequenceModule`, and `WizardBottomNav` into clean hairline-separated sections (`border-b border-border pb-6`).
  - Sequential headings (`<h1>` -> `<h2>` -> `<h3>` -> `<h4>`) with zero skipped levels (`h1 -> h3` eliminated).
  - Body/description line height `>= 1.3` (`leading-snug` / `leading-relaxed`, eliminating `leading-tight` advisories) and UI micro-text `>= 12px` (`text-xs` floor).
- **Responsive & Slop Gates**: Verify `320×640`, `375×812`, `390×844`, and `1440×900` with `pb-24 lg:pb-12` clearance above the pinned mobile summary bar, zero horizontal overflow, `npm run ui:lint`, `impeccable detect` (`0 nested-cards`, `0` skipped headings, `0` tight-leading on Step 1), and zero Axe WCAG 2.2 AA violations.

### Configuration Required

None — zero new environment variables, zero new secrets, and zero Drizzle database migrations required.

---

## Build Plan

- [x] **Task 1**: Update `web/components/planner/planner-context.tsx` so initial mount leaves hotels (`""`), transport road vehicle (`""`), and Ziyarat places (`[]`) unselected unless hydrated via URL prefill or `sessionStorage`, fix `buildChainedStaysForSequence`, `selectedPlaceIds`, `syncPlacesForScope`, `toggleZiyaratPlace`, `segments`, and `derived.leadVehicle` to respect unselected state while keeping train fallbacks and all `CONST-DOM-01`..`06` & URL prefill rules green — satisfies **AC-1**
- [x] **Task 2**: Refactor `web/components/planner/mode-preset-pills.tsx` and `web/components/planner/service-pillar-toggles.tsx` to display the 4 primary mode options (`Complete Umrah`, `Hotels Only`, `Visa Only`, `Flights Only`) and wrap the 5 granular service toggles inside a collapsed-by-default Base UI `<Collapsible>` (`"Customize included services"`, auto-expanded when hydrated/switched to `transport_only` or `custom_mix`), removing eyebrows, fixing heading levels, and replacing `leading-tight` with `leading-snug` — satisfies **AC-2**, **AC-3**
- [x] **Task 3**: Load `web/.agents/skills/impeccable/reference/craft-floor.md` and flatten Step 1 across `custom-journey-builder.tsx`, `wizard-stepper.tsx`, `dates-and-travellers-bar.tsx`, and `city-sequence-module.tsx` into hairline-separated sections (`border-b border-border pb-6`), enforce sequential `h1 -> h2 -> h3 -> h4` headings (`WizardStepperHeader` `<h2>` when `headingLevel="h1"`, `<h3>` when embedded; `city-sequence-module.tsx` `<h3>` + `<h4>`), replace `leading-tight` with `leading-snug`, remove heading eyebrows, and wire the pinned `lg:hidden` mobile summary bar + Base UI `<Sheet side="bottom">` wrapping `<LiveSummaryCard />` with `pb-24 lg:pb-12` clearance — satisfies **AC-3**, **AC-5**
- [x] **Task 4**: Update `web/components/planner/live-summary-card.tsx` to remove the duplicate `"Proceed to Review & Submit"` / `"Proceed to Review & Confirm"` CTA on Steps 1–5 (retaining Review-step submit/scroll CTA and Sheet-aware closure), render `"Not selected yet"` for unchosen hotels/vehicle/Ziyarat, remove `"Live Itinerary Card"` eyebrow, and replace `"wholesale rates"` copy (`L435`) — satisfies **AC-4**
- [x] **Task 5**: Update `web/components/planner/review-and-submit-step.tsx` to emit `trackPublicEvent("custom_builder_submitted", ...)` on `res.success`, purge the 2 `"wholesale"` strings (`L341`, `L1296`), remove heading eyebrows, display `"Not selected yet"` + clear inline missing-step callouts with 1-click jump buttons to `Hotels` / `Transport` (plus pre-submit guard when required selections are missing), and set `data-wa-surface="custom_builder_success"` on the post-submission WhatsApp confirmation anchor — satisfies **AC-6**
- [x] **Task 6**: Update `web/components/planner/hotel-card.tsx` (delete `FALLBACK_HOTEL_IMAGE`, sanitize `hotel.imageUrl` via `sanitizeSafeHotelPhotoUrl()`, omit image slot when `null` or load-errored, and show star rating pill only when `>= 1`, removing `"Economy"` for `null`/`<= 0`) and align `hotel-selection-module.tsx`, `transport-selection-module.tsx`, and `segment-card.tsx` to drop unchosen item-`0` fallback highlighting — satisfies **AC-7**, **AC-1**
- [x] **Task 7**: Update E2E `J2` in `web/tests/e2e/j01-j05-public-pilgrim.spec.ts` to navigate to `/custom-umrah` and actively pick Makkah & Madinah hotels and a transport vehicle before submitting, create `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx`, verify existing regressions (`shell-and-attribution.test.ts`, `planner-ux-polish.test.ts`, `footer-and-action-cleanup.test.ts`), and pass all quality gates — satisfies **AC-8** (`AC-1`–`AC-8`)

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-DOM-01`..`06`, `CONST-SEO-05` | `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx`, `shell-and-attribution.test.ts`, `planner-ux-polish.test.ts` | `npm test` (`.env.audit`) |
| **AC-2** | `CONST-UI-04`, `CONST-UI-02` | `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx` | `npm test` (4 modes + collapsed/auto-expanded disclosure) |
| **AC-3** | `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-05` | `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx` | `npm test` + `npm run ui:lint` + `impeccable detect` |
| **AC-4** | `CONST-DOM-03`, `CONST-UI-05`, `CONST-SEO-03` | `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx` | `npm test` (no duplicate CTA, `"Not selected yet"`, `0` wholesale) |
| **AC-5** | `CONST-UI-04`, `CONST-UI-05`, `CONST-DOM-03` | `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx` | `npm test` + `320×640` / `375×812` viewport check |
| **AC-6** | `CONST-OMNI-01`, `CONST-SEC-03`, `CONST-SEO-03` | `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx` | `npm test` (`custom_builder_submitted`, jump links, `custom_builder_success`, `0` wholesale) |
| **AC-7** | `CONST-UI-05`, `CONST-UI-02` | `web/tests/unit/slice-75-custom-umrah-wizard.test.tsx` | `npm test` (no Unsplash fallback, `sanitizeSafeHotelPhotoUrl`, no `null`-star `"Economy"`) |
| **AC-8** | `CONST-DOM-04`, `CONST-DOM-05`, `CONST-UI-05` | `web/tests/e2e/j01-j05-public-pilgrim.spec.ts` (`J2`), `slice-75-custom-umrah-wizard.test.tsx`, `shell-and-attribution.test.ts`, `planner-ux-polish.test.ts` | `npm test` + `npm run test:e2e` + Axe |

**Critical Test Scenarios**:
- **Happy Path**: Fresh mount on `/custom-umrah` shows 4 primary modes (`Complete Umrah`, `Hotels Only`, `Visa Only`, `Flights Only`), collapsed `"Customize included services"`, sequential `h1 -> h2 -> h3 -> h4` headings, single forward button on Steps 1–5, `"Not selected yet"` summary placeholders, and pinned mobile summary bar opening Base UI `<Sheet side="bottom">`; pilgrim selects Makkah/Madinah hotels and vehicle, submits, emits `custom_builder_submitted`, and receives `ART-...` + `data-wa-surface="custom_builder_success"`, covering **AC-1**–**AC-8**.
- **URL Prefill & Disclosure Auto-Expand Edge Path**: `?preset=transport_only`, `?preset=hotels_only&hotelId=...`, `?ziyaratCity=makkah_only`, and `custom_mix` hydrate accurately via `resolvePlannerPrefillState`, auto-expanding `"Customize included services"` for `transport_only`/`custom_mix` while preserving `CONST-DOM-01`..`06` (`JED` lock, infant 0-bed math, Visa-Only fixed PKR); jumping to `Review` with unchosen hotel/transport renders inline missing-step callouts with 1-click jump buttons and prevents empty-UUID server errors, covering **AC-1**, **AC-2**, **AC-6**.
- **Photo Safety, Redaction & A11y**: `HotelCard` renders `null` / `/brand/og-share` / `images.unsplash.com` without an image slot or Unsplash fallback and never labels `starRating = null | 0` as `"Economy"`; `0` occurrences of `"wholesale"` remain across `components/planner/*`; Step 1 eliminates `nested-cards`, `h1 -> h3` skips, and `tight-leading`; passes `npm run ui:lint`, `320×640` overflow check, and Axe WCAG 2.2 AA, covering **AC-3**, **AC-4**, **AC-6**, **AC-7**.

**Release Gates Required**:
- `npm run cdd:check` (`9/9 PASS`)
- `npm run ui:lint -- "app/(public)"` (`0` `FAIL`)
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npm test` (`.env.audit` on `127.0.0.1:54329`)
- `npm run build` & targeted Playwright `J2` (`npm run test:e2e`)

---

## Context, Options Considered & Consequences

### Context

Live PostHog funnel analysis (`Project 794432`) and December 2026 visual audits (`22/40` baseline, `impeccable detect`) revealed why `0/5` `complete_umrah` visitors advanced past Step 1 on `/custom-umrah`: Step 1 stacked 6 preset cards, 5 service switches, nested cards, `h1 -> h3` heading skips, and `leading-tight` body copy into a `206%`-viewport-height left column alongside a duplicate forward button in `LiveSummaryCard` and no pinned mobile summary bar. Worse, `planner-context.tsx` silently pre-selected the first Makkah/Madinah hotels, first road vehicle, and all Ziyarat sites on mount, `hotel-card.tsx` fell back to stock Unsplash mosque imagery and labeled `0`/`null`-star hotels `"Economy"`, `live-summary-card.tsx` and `review-and-submit-step.tsx` leaked `"wholesale"` copy in 3 places, and direct submission in `review-and-submit-step.tsx` omitted `trackPublicEvent("custom_builder_submitted", ...)`.

### Options Considered

1. **Option 1 — Progressive 4-Mode Layout, Collapsed Service Disclosure, Opt-In Defaults, Missing-Step Callouts & Mobile Sheet**: Streamline Step 1 to 4 modes + collapsed `"Customize included services"` disclosure, flatten nested wrappers and heading levels, remove the duplicate summary CTA, keep unchosen hotels/vehicle/Ziyarat empty until picked with inline missing-step jumps on Review, add a pinned mobile summary sheet, purge `"wholesale"` and Unsplash/Economy fallbacks, and wire `custom_builder_submitted`.
   - *Pros*: Cuts Step 1 cognitive and vertical load dramatically, respects pilgrim choice honesty, keeps all 5/6 `?preset=` deep links and `CONST-DOM-01`..`06` rules intact, adds zero schema risk, and finishes blind conversion tracking.
   - *Cons*: Requires E2E `J2` to actively pick hotels and a transport vehicle instead of jumping straight from Step 1 to Review on silent pre-fills, and touches 3 auxiliary planner modules (`hotel-selection-module.tsx`, `transport-selection-module.tsx`, `segment-card.tsx`) to eliminate item-`0` fallback highlighting.
2. **Option 2 — Keep Silent Pre-Fills While Only Trimming Step 1 Styling**: Collapse service toggles and flatten CSS borders without removing automatic `defaultMakkahHotel` / `defaultRoadVehicle` / all-Ziyarat selection.
   - *Pros*: Leaves E2E `J2` untouched.
   - *Cons*: Continues misrepresenting unchosen hotels, vehicles, and Ziyarat sites in quotes and on the summary card, risking mismatched desk quotes and broken pilgrim trust.

### Rationale

Option 1 solves both the visual/cognitive friction on Step 1 and the truthfulness/telemetry gaps end to end while preserving backwards-compatible URL prefill behavior (`?preset=`, `?hotelId=`, `?ziyaratCity=`) and every Haramain domain guard.

### Consequences

- **Positive**: Clean `h1 -> h2 -> h3 -> h4` outline, zero nested cards or `leading-tight` warnings on Step 1, single unambiguous forward CTA per step, mobile-ergonomic pinned summary bar + `<Sheet side="bottom">`, honest `"Not selected yet"` states, 100% `custom_builder_submitted` telemetry, zero `"wholesale"` leaks, and zero fake Unsplash hotel fallback photos.
- **Negative / Tradeoffs**: `J2` in `web/tests/e2e/j01-j05-public-pilgrim.spec.ts` must step through `Hotels` and `Transport` before submitting; pilgrims who jump straight to `Review` in multi-pillar modes are guided back with 1-click inline buttons rather than submitting silently assumed defaults.
- **Neutral**: Zero database migrations, zero changes to `submitCustomApplication` server validation contracts, and full preservation of `shell-and-attribution.test.ts` and `planner-ux-polish.test.ts`.

### References & Follow-Up

- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`DESIGN.md`](../../../DESIGN.md) · [`PRODUCT.md`](../../../PRODUCT.md) · [`craft-floor.md`](../../.agents/skills/impeccable/reference/craft-floor.md)
- [ ] Execute `/develop` Tasks 1–7 for Slice 75 (`0055`), verify `npm run ui:lint`, `impeccable detect`, Vitest, `npm run build`, and Playwright `J2`, then sync `scope.md` and `INDEX.md`.
