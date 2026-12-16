# 0059. Travel-Grade Calendars & Date Pickers

**Date**: 2026-12-16
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #83 (Slice 79)
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-DOM-05`, `CONST-SEC-01`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- **Wave `79A` (Foundation — Shared Helpers & Base UI Primitives)**:
  - `web/lib/domain/date-formatters.ts`
  - `web/components/ui/popover.tsx`
  - `web/components/ui/calendar.tsx`
  - `web/components/ui/themed-date-picker.tsx`
- **Wave `79B` (Home Hero & Search Surfaces)**:
  - `web/app/api/public/umrah-flights/route.ts`
  - `web/components/public/home/home-search-hero.tsx`
  - `web/components/public/umrah/umrah-flight-board.tsx`
  - `web/components/public/group-tickets-explorer.tsx`
  - `web/components/public/umrah-packages-explorer.tsx`
- **Wave `79C` (Planner, Visa Estimator, Forms & Read-Only Date Formatting)**:
  - `web/components/planner/planner-date-picker.tsx`
  - `web/components/planner/dates-and-travellers-bar.tsx`
  - `web/components/planner/city-sequence-module.tsx`
  - `web/components/public/visa-estimator-card.tsx`
  - `web/components/public/quick-hotel-quote-drawer.tsx`
  - `web/components/public/pilgrim-document-portal.tsx`
  - `web/components/public/status-tracker.tsx`
  - `web/components/public/group-booking-modal.tsx`
  - `web/components/public/booking/umrah-option-booking-drawer.tsx`
  - `web/components/public/group-ticket-booking-modal.tsx`
  - `web/components/public/umrah-package-card.tsx`
  - `web/app/(public)/voucher/[token]/page.tsx`
  - `web/app/(public)/page.tsx`
  - `web/components/seo/umrah-departures-schedule.tsx`
  - `web/components/seo/umrah-package-booking-cta.tsx`
  - `web/components/seo/umrah-package-comparison-table.tsx`
  - `web/components/seo/ramadan-2027-view.tsx`
- **Wave `79D` (Tests & Verification)**:
  - `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`
  - `web/tests/e2e/j01-j05-public-pilgrim.spec.ts`
<!-- Strictly EXCLUDED (do not touch): web/docs/scope/scope.md, web/docs/INDEX.md, web/AGENTS.md, and root AGENTS.md (updated by Orchestrator); web/app/(public)/umrah-packages/page.tsx, web/app/(public)/umrah-packages/[slug]/page.tsx, web/app/(public)/umrah-packages/from-[city]/page.tsx, and web/app/(public)/umrah-packages/[slug]/[facet]/page.tsx (Edge ISR pages MUST keep zero literal "searchParams" occurrences anywhere, even in comments); web/components/planner/planner-context.tsx (preserve setDepartureDate isStrictIsoCalendarDate validation order intact); web/tests/e2e/j24-pilgrim-document-portal.spec.ts (preserve visible input[name="passportExpiryDate"] compatibility); all vendor-sync files and admin routes. -->
**UI Surface Mode**: Persuade / Operate

---

## Summary

Public calendars, date pickers, and itinerary ribbons across Al Ramlah Travels suffer from cramped twenty eight pixel touch targets, clipped home hero popovers, local clock drift near midnight, empty or past dates left clickable, disconnected arrival and departure pickers, raw ISO date strings, and browser default date inputs. This specification defines an isomorphic Pakistan timezone date utility, safe viewport fitting popovers, tactile desktop two month and mobile one month calendars with lowest PKR fare badges and jump to next available controls, a new departure month and date filter on the home Umrah tab, synchronized search board filtering across paginated inventory, linked stay window range highlighting with the ninety inclusive day visa cap, compound themed controls replacing both native browser date inputs, and consistent day month year formatting across every public card, drawer, tracker, and voucher. When finished, pilgrims browse dates smoothly on any phone or desktop screen while preserving static Edge caching, planner state locks, and end to end journey checks.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim searching on `/`, `/umrah-packages`, or `/group-tickets`, I want comfortable tap targets, popovers that never clip on laptop or phone viewports, lowest PKR fare hints directly inside calendars, empty/past dates disabled cleanly, a jump to next available control, and a departure month or exact date filter on the Home Umrah tab that filters the full flight matrix.
- As a Traveler configuring a Custom Umrah itinerary or checking Umrah e-Visa rates on `/umrah-visa`, I want arrival and departure calendars to highlight the coordinated stay window in Petrol Teal and enforce the 90 inclusive day Saudi visa limit visually without losing existing builder state.
- As a Pilgrim inquiring on a hotel drawer, submitting passport details in the document portal, or reading my booking status and voucher, I want themed date pickers with month/year dropdowns instead of inconsistent OS native date widgets, and human readable `DD MMM YYYY` dates everywhere instead of raw database strings.

**Acceptance criteria** (EARS / Given-When-Then contract):
- **AC-1 (Shared Isomorphic Date & Compact Fare Helpers — Wave `79A`)**: `web/lib/domain/date-formatters.ts` (zero React, DB, or Node imports; deterministic on SSR and client) shall export:
  - `getTodayPktDate(now?: Date): Date` returning local-midnight `Date` built from `getPktTodayIso(now)`.
  - `parseIsoCalendarDate(iso: string | null | undefined, options?: { minYear?: number }): Date | undefined` validating strict Gregorian `YYYY-MM-DD` strings (rejecting impossible calendar rollovers like `"2026-02-31"`, keeping optional `minYear` support for passport dates while reusing/preserving `isValidIsoCalendarDate` semantics without modifying `isStrictIsoCalendarDate`).
  - `toIsoCalendarDate(date: Date | null | undefined): string` formatting local `YYYY-MM-DD` without UTC day shift.
  - `addDaysIso(iso: string, days: number): string` and `diffDaysIso(startIso: string, endIso: string): number` via DST-immune UTC calendar day arithmetic.
  - `formatDisplayDate(isoOrDate: string | Date | null | undefined, fallback?: string): string` rendering deterministic `DD MMM YYYY` (`25 Dec 2026`), `formatShortDisplayDate(isoOrDate)` rendering `DD MMM` (`25 Dec`), `formatRibbonDayLabel(iso)` returning `{ monthKey, monthLabel, weekdayShort, dayMonthLabel }` (`MMM YYYY` / `EEE` / `DD MMM`), `formatMonthYearLabel(ymOrDate)` returning `MMM YYYY`, and `formatCompactPkrFare(amountPkr: number): string` rendering `245k`, `1.2m`, or exact `< 1000` values cleanly.
- **AC-2 (Viewport-Safe Popover Containment & Hero Collision Removal — Waves `79A` + `79B`)**:
  - `web/components/ui/popover.tsx` shall add `max-h-(--available-height) max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain` on `PopoverPrimitive.Popup` while preserving `data-slot="popover-content"` (`Lenis` wheel containment) and `@base-ui/react` `render` prop conventions (`CONST-UI-04`, zero `asChild`).
  - `web/components/public/home/home-search-hero.tsx` shall remove all **7** `collisionAvoidance={{ side: "none" }}` overrides (`L682`, `L855`, `L1750`, `L1802`, `L2044`, `L2194`, `L2262`) and ensure zero `side: "none"` props exist on any `PopoverContent` or `SelectContent` (including the new Umrah Departure cell).
- **AC-3 (Tactile `Calendar` Upgrade, Fare Cells `>= 12px`, ISO `data-day` & Desktop Hook — Wave `79A`)**: `web/components/ui/calendar.tsx` shall:
  - Upgrade default cell size from `28px` to `[--cell-size:--spacing(10)] sm:[--cell-size:--spacing(11)]` (`40px` mobile, `44px` desktop) and support `density?: "default" | "fares"` (`[--cell-size:--spacing(11)]` width with `min-h-12` (`44×48px`) mobile and `sm:[--cell-size:--spacing(12)] sm:min-h-[52px]` (`48×52px`) desktop so 7 columns never overflow `360px` viewports).
  - Support `dayMeta?: Readonly<Record<string, CalendarDayMeta>>` keyed by `YYYY-MM-DD` (`{ label?: string; count?: number; isLowest?: boolean; dot?: boolean }`), rendering compact line-2 fare hints strictly with `text-xs` (`12px` floor; zero `text-[9px]`/`text-[10px]`/`text-[11px]`), `--gold-text` contrast on lowest unselected fares, optional availability dot, and enriched screen-reader `aria-label` text.
  - Anchor default `today` to `getTodayPktDate()`, clear `classNames.today` background `<td>` collision (`bg-muted` removed from `today` `<td>` and replaced with a subtle `ring-1 ring-inset ring-gold-border font-semibold` on unselected `CalendarDayButton` via `data-[today=true]:not([data-selected-single=true]):not([data-range-start=true]):not([data-range-end=true])`), emit canonical ISO `YYYY-MM-DD` in `data-day`, drop duplicated `defaultClassNames.day` from `<Button>`, remove dead `dark:hover:text-foreground`, replace escaped `\_` RTL arbitrary selector, style `captionLayout="dropdown"` selects with accessible border/`min-h-9`/focus-ring styling, render optional `footer` inside the calendar frame, and export hydration-safe `useIsDesktopCalendar()` (`false` SSR, `matchMedia("(min-width: 768px)")` on client).
- **AC-4 (Reusable `ThemedDatePicker` & Elimination of Native `<input type="date">` Controls — Waves `79A` + `79C`)**:
  - `web/components/ui/themed-date-picker.tsx` shall export `<ThemedDatePicker />` (using `CalendarDays`, `DD MMM YYYY` display, `min-h-10`/`min-h-11` tap height, `minDate`, `maxDate`, `disabledDates`, `defaultMonth`, `captionLayout`, `startMonth`, `endMonth`, `numberOfMonths`, `dayMeta`, `nextAvailableIso`, `clearable`) and `<CalendarFooterBar />` (`"Jump to next available"` and `"Clear date"`).
  - `web/components/public/quick-hotel-quote-drawer.tsx` shall replace its native `<input type="date">` (`L590`) with `<ThemedDatePicker />` (`DD MMM YYYY`, immediate PKT `minDate`, `defaultMonth`, `clearable`) and format `submittedSummary.checkInDate` cleanly in the confirmation summary (`L337`) and WhatsApp message (`L154`).
  - `web/components/public/pilgrim-document-portal.tsx` shall replace its native `<input type="date">` (`L1191`) with a compound passport expiry control: a visible synced text `<Input id={passportExpiryInputId} name="passportExpiryDate" type="text" inputMode="numeric" ... />` (accepting typed `YYYY-MM-DD` or `DD MMM YYYY` normalized to ISO on blur while leaving `J24` `.locator('input[name="passportExpiryDate"]').fill(...)` and `liveExpiryEval` `"2027-07-24"` validation intact) paired beside an accessible `<ThemedDatePicker>` dropdown trigger (`captionLayout="dropdown"`, `startMonth`/`endMonth` spanning `0–15` PKT years ahead, `aria-label="Open passport expiry calendar"`, synchronized `defaultMonth`, and a crisp `DD MMM YYYY` formatted preview hint).
- **AC-5 (Home Search Hero Tab 1 `Umrah Packages` Departure Picker — Wave `79B`)**: `web/components/public/home/home-search-hero.tsx` shall:
  - Add a compact **Departure** `SearchDockCell` (`#hero-umrah-departure`) in Tab 1 (`Umrah Packages`) offering 4–6 rolling PKT departure month quick-pills (computed from PKT calendar dates without importing heavy SEO server modules) plus a compact 1-month exact-date `Calendar` (`disabled={{ before: minCalendarDate }}`, PKT `today`) and `"Any Month"` clear action, gracefully disabling (`"Flexible Dates"`) whenever `umrahMode === "land_only"`.
  - Adjust the Tab 1 desktop grid cleanly (`lg:grid-cols-[1.05fr_1.05fr_0.9fr_1.2fr_auto]`) so all 4 cells and CTA sit on one row across `1024px–1440px` without wrapping or shifting hero CLS height (`min-h-[680px]` / `lg:min-h-[68px]`).
  - Serialize the chosen month (`dateWindow=YYYY-MM`) or exact date (`dateWindow=YYYY-MM-DD`) in `handleUmrahSearch` (omitted when flexible or `land_only`) so navigating to `/umrah-packages` lands pre-filtered without adding `searchParams` to `web/app/(public)/umrah-packages/page.tsx`.
- **AC-6 (Home Hero Tab 2 `Group Flights` & Tab 3 `Custom Umrah` Range Preview — Wave `79B`)**:
  - Tab 2 (`Group Flights`) `#hero-ticket-date` (`L2047`) shall render `numberOfMonths={isDesktop ? 2 : 1}`, `today={minCalendarDate}`, `disabled={minCalendarDate ? { before: minCalendarDate } : undefined}`, `defaultMonth={selectedTicketDateObj ?? minCalendarDate}`, and `<CalendarFooterBar />` clear action.
  - Tab 3 (`Custom Umrah`) `#hero-custom-arrival` (`L2197`) shall render `numberOfMonths={isDesktop ? 2 : 1}` highlighting the projected stay window `[customArrivalDate, addDaysIso(customArrivalDate, Number(customNights))]`: 1st click sets arrival and highlights the projected stay window, optional 2nd click up to 89 nights (`<= 90` inclusive visa days) updates `customNights`, and `#hero-custom-nights` dynamically appends any custom night option into Base UI `<Select items={...}>` so non-preset lengths display cleanly without blanking `<SelectValue />` while preserving `arrivalDate` and `nights` query params.
- **AC-7 (`UmrahFlightBoard` Fare Calendar, Unified Ribbon & Full-Inventory Hydration — Wave `79B`)**:
  - Add `GET /api/public/umrah-flights` (`web/app/api/public/umrah-flights/route.ts`), a Zod-validated read-only Route Handler reusing `parseUmrahBoardSearchParams` and `queryPublicUmrahFlightBoard` with CDN `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` and zero SAR/wholesale leakage (`CONST-SEO-03`), keeping all SSR `/umrah-packages` routes static Edge ISR (`pageSize: 20` and zero `searchParams` substrings).
  - Fix client-side `filterAndSortBoardFlights` (`umrah-flight-board.tsx:1954-1965`) to support `YYYY-MM` `dateWindow` matching (`depDate.startsWith(`${win}-`)`) identically to `doesFlightMatchFlightFilters` (`flight-matrix-engine.ts:5308-5315`), count `departureDateFrom`/`departureDateTo` changes in `activeFilterCount`, synchronize month-pill `aria-pressed` when `filters.dateWindow` is `YYYY-MM`, and whenever `initialBoard.totalAllFlights > initialBoard.flights.length` with active filters or `page > 1` differing from `initialFilters`, fetch `/api/public/umrah-flights` with `AbortController` race cancellation (using optimistic client filtering immediately until response arrival).
  - Upgrade `Pick Date` (`L3476`) with `density="fares"` + `dayMeta` from `groupedDateStrip` (`formatCompactPkrFare` + `isLowest`), `numberOfMonths={isDesktop ? 2 : 1}`, `today={todayPktDate}`, immediate `calendarMonth` sync on month-pill clicks (`L3403`), `defaultMonth` anchored to selected/earliest departure, `"Jump to next available"` + `"Clear"` footer, and replace `absolute z-20` floating chevrons (`L3550-3565`, `L3703-3718`) with inline `shrink-0` chevrons + `snap-x snap-mandatory` (`snap-start`) horizontal strip matching `/group-tickets`.
- **AC-8 (`GroupTicketsExplorer` Calendar P0 Fixes & Filter-Aware Ribbon — Wave `79B`)**:
  - Fix `#explorer-quick-date` (`L1719-1729`) by disabling dates before PKT today or absent from `availableRibbonDateSet`, anchoring `month`/`defaultMonth` to selected or earliest available ticket date, adding `density="fares"` + `dayMeta`, `numberOfMonths={isDesktop ? 2 : 1}`, and `"Jump to next available"` + `"Clear date filter"`.
  - Upgrade ribbon `Pick Date` (`L1874`) with `density="fares"` + `dayMeta`, `numberOfMonths={isDesktop ? 2 : 1}`, PKT `today`, and `"Jump to next available"`.
  - Make `dateStripOptions` (`L660-707`) filter-aware across `categoryFilter`, `tripTypeFilter`, `selectedAirlines`, `baggageOnly`, `mealOnly`, `searchQuery`, `deferredRequestedPassengers` (`seatsRemaining`), and `outboundDate >= todayPkt` (excluding only `selectedDate`), add `snap-x snap-mandatory` (`snap-start`), and format via `date-formatters.ts` while preserving existing baggage and time formatting contracts (`"30 Kg + 7 Kg"`/`"20 Kg + 7 Kg"` intact).
- **AC-9 (`UmrahPackagesExplorer` Open-Seat & PKT Month Guards — Wave `79B`)**: `web/components/public/umrah-packages-explorer.tsx` shall filter both `availableMonths` (`L271-281`) and `monthFilter` (`L317-326`) strictly to `(d.status === "open" || d.status === "filling_fast") && d.departureDate >= todayPkt && d.seatsRemaining > 0` so past or sold-out departures cannot appear in month pills or match filtered cards, and format month/date labels cleanly via `date-formatters.ts`.
- **AC-10 (`PlannerDatePicker` Range Highlighting & `J01`/`Slice B` Preservation — Wave `79C`)**:
  - `web/components/planner/planner-date-picker.tsx` shall support optional `rangeStart`, `rangeEnd`, `maxDate`, and `numberOfMonths`, anchor `defaultMonth` (and controlled `month` when closed props shift) to `selectedDate ?? minDateObj ?? getTodayPktDate()`, lift trigger height to `min-h-11`, remove `classNames.today` `<td>` clash, eliminate duplicate `badgeText`, format with `formatDisplayDate`, and keep `pagedNavigation` off (`false`/default) so `J01`'s 2-click Next advance continues crossing > 30 days reliably.
  - `web/components/planner/dates-and-travellers-bar.tsx` shall pass `rangeStart={dates.arrivalDate}`, `rangeEnd={dates.departureDate}`, and `numberOfMonths={isDesktop ? 2 : 1}` while keeping `#travel-arrival-date` and `#travel-departure-date` visible inside `#custom-journey` and keeping `planner-context.tsx` (`setDepartureDate` `isStrictIsoCalendarDate` guard order) untouched.
  - `web/components/planner/city-sequence-module.tsx` shall pass stay `rangeStart={stay.checkInDate}` / `rangeEnd={stay.checkOutDate}` and memoized `todayPktIso` into stay pickers.
- **AC-11 (`VisaEstimatorCard` Linked Stay Window & Inclusive 90-Day Cap — Wave `79C`)**: `web/components/public/visa-estimator-card.tsx` shall replace duplicate local helpers (`L52-79`) with `date-formatters.ts`, remove `classNames.today` `<td>` clash (`L155-158`), pass linked `rangeStart={arrivalDate}`, `rangeEnd={departureDate}`, `defaultMonth`, and `numberOfMonths={isDesktop ? 2 : 1}`, and set `maxDate={addDaysIso(arrivalDate, MAX_UMRAH_VISA_DAYS - 1)}` (`addDaysIso(arrivalDate, 89)`, aligning 1:1 with `departureDateFromDurationDays(arrivalDate, 90)` so `totalKsaDays <= 90` inclusive visa ceiling is enforced visually on the return calendar).
- **AC-12 (Public Read-Only Date Formatting & Typography/Accessibility Craft Sweep — Wave `79C`)**: Replace all remaining raw `YYYY-MM-DD` user-facing date strings and duplicate ad-hoc formatters across `status-tracker.tsx` (`L608, 1092, 1107, 1173, 1177, 1270`), `group-booking-modal.tsx` (`L318`), `pilgrim-document-portal.tsx` (`L311, 315, 660, 664`), `voucher/[token]/page.tsx` (`L201-202, 258, 272, 326, 343, 439, 517`), `umrah-departures-schedule.tsx` (`L324, 328`), `umrah-package-booking-cta.tsx` (`L427, 732`), `umrah-package-comparison-table.tsx` (`L335`), `umrah-option-booking-drawer.tsx` (`L253-266, 1087-1089`), `group-ticket-booking-modal.tsx` (`L120-133`), `umrah-package-card.tsx` (`L176-183`), `ramadan-2027-view.tsx` (`L65-86`), and `app/(public)/page.tsx` (`L96-109`) using `date-formatters.ts` (`DD MMM YYYY` / `DD MMM` with `tabular-nums`, retaining internal ISO data attributes/keys, zero `text-[9px]`/`text-[10px]`/`text-[11px]` `< 12px` classes, zero `dark:` classes, zero `asChild`, zero raw JSX `—` em-dashes, and zero Axe WCAG 2.2 AA or mobile `320×640` / `375×812` / `390×844` overflow violations).

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Shared Isomorphic Date Layer, Tactile Theme-Locked Calendar Primitives & Lightweight Filtered Board Endpoint Preserving Static Edge ISR

Builds a zero-DB, zero-React `date-formatters.ts` utility, upgrades `Calendar`/`Popover` and adds `<ThemedDatePicker />`, coordinates all search/planner/visa/portal calendars in 3 disjoint parallel waves (`79A` -> `79B` + `79C`) plus dedicated regression coverage (`79D`), and adds a lean cached `GET /api/public/umrah-flights` endpoint so Home Hero month/date searches and multi-page board pagination work across full inventory without ever compromising static Edge ISR or adding `searchParams` to public Umrah RSC pages.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `impeccable` (`web/.agents/skills/impeccable/SKILL.md`, reading [craft-floor.md](../../.agents/skills/impeccable/reference/craft-floor.md) before UI edits; passes: `clarify`, `polish`, `harden`, `adapt`) · `hallmark` (`web/.agents/skills/hallmark/SKILL.md`) · `shadcn` (`web/.agents/skills/shadcn/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No Drizzle PostgreSQL schema changes, migrations, or seed updates required.

- **Shared Isomorphic Helpers (`web/lib/domain/date-formatters.ts`)**:
  - Composes `getPktTodayIso`, `isValidIsoCalendarDate`, `parseIsoCalendarDateUtc`, `addDays`, and `diffDays` from `web/lib/domain/date-chaining.ts` so PKT timezone boundaries (`UTC+05:00`) and Gregorian leap/rollover rejection share one source of truth.
  - Formats display dates deterministically (`DD MMM YYYY` using fixed English short month names `"Jan"`..`"Dec"` over UTC calendar parts) so SSR HTML and browser DOM never diverge under regional ICU locale variations (`en-PK` vs `en-GB`).
  - `parseIsoCalendarDate(iso, { minYear })` safely constructs local-midnight `Date` objects for `react-day-picker` without UTC midnight shifting backward a day in negative timezones, and accepts configurable `minYear` (e.g., `2020`) for passports while keeping travel/planner dates `>= 1900` (`isStrictIsoCalendarDate` untouched in `planner-context.tsx`).
- **Tactile Fare Calendar Architecture (`web/components/ui/calendar.tsx`)**:
  - Single-month mobile (`304px` default / `324px` `density="fares"` width) fits comfortably inside `360px` screens with `0px` horizontal overflow (`max-w-[calc(100vw-1.5rem)]` on `PopoverContent`).
  - `dayMeta[iso]` maps each ISO date cell to its fare badge (`text-xs leading-none tabular-nums`, highlighted in `text-gold-text font-semibold` when `isLowest` and unselected) plus accessible `aria-label` suffix (`", lowest fare from PKR 245,000"` / `", N departures"`).
  - Range highlighting in single-trigger stay pickers (`HomeSearchHero` Tab 3, `PlannerDatePicker`, `VisaEstimatorCard`) uses `react-day-picker` v10 modifiers/classes (`inStayWindow`, `stayStart`, `stayEnd`) or coordinated `DateRange` so Petrol Teal endpoints (`bg-primary text-primary-foreground`) and `bg-primary/10 text-primary` stay spans render identically whether picking arrival, departure, or single-click + night count.
- **Compound Passport Expiry Control (`web/components/public/pilgrim-document-portal.tsx`)**:
  - Preserves `<Input id={passportExpiryInputId} name="passportExpiryDate" type="text" inputMode="numeric" ... />` as a visible text input accepting `YYYY-MM-DD` (satisfying rapid keyboard entry and `J24`'s `.locator('input[name="passportExpiryDate"]').fill("2027-05-01")` + `"2028-12-31"` assertions unchanged), paired cleanly inside the field container with a `<ThemedDatePicker>` calendar trigger configured with `captionLayout="dropdown"`, `startMonth={new Date(pktYear, 0)}`, and `endMonth={new Date(pktYear + 15, 11)}`. Typing a valid `YYYY-MM-DD` (or `DD MMM YYYY` on blur) updates the picker's highlighted day & `defaultMonth`; selecting from the dropdown calendar updates `passportExpiryDate` immediately and triggers `liveExpiryEval` (preserving the exact minimum required date string `"2027-07-24"` expected by `J24`).

### State Transitions

1. **Umrah Board Filter & Pagination Synchronization (`UmrahFlightBoard`)**:
   - Initial SSR mount (`initialFilters` equal to hydrated `filters` and `page === 1`): renders `initialBoard` immediately with `0` network calls.
   - Hydrated URL filters (e.g., `?dateWindow=2027-02` from Home Hero) or interactive filter/page updates:
     - Runs optimistic local `filterAndSortBoardFlights` (with `YYYY-MM` `dateWindow` matching) immediately.
     - If `initialBoard.totalAllFlights > initialBoard.flights.length` and (`!areBoardFiltersEqual(filters, initialFilters)` or `filters.page > 1`), triggers a debounced `AbortController`-guarded `GET /api/public/umrah-flights?...` fetch and replaces the rendered slice atomically once resolved, resetting smoothly back to `initialBoard` on `clearAllFilters()`.
2. **Custom Umrah Hero Tab Range Selection (`HomeSearchHero` Tab 3)**:
   - Unselected (`customArrivalDate === ""`): displays `"Flexible Date"`; clicking day `A` sets `customArrivalDate = A` and highlights `[A, addDaysIso(A, Number(customNights))]`.
   - When `customArrivalDate` is set: clicking an earlier day shifts arrival cleanly; clicking day `B > A` within `89` nights (`totalKsaDays <= 90`) updates `customNights = String(diffDaysIso(A, B))` while preserving `customArrivalDate = A` (injecting `${customNights} Nights` into `#hero-custom-nights` Base UI `items` if not in `[7, 10, 14, 21, 28]`).
3. **Visa Estimator Return Cap (`VisaEstimatorCard`)**:
   - Arrival `A` permits return date `D` across `A <= D <= addDaysIso(A, 89)` (`1 <= totalKsaDays <= 90` inclusive days). Moving `A` forward past `D` preserves prior span clamped to `<= 90` inclusive days via `departureDateFromDurationDays`.

### API Surface (Server Actions & Route Handlers)

| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/public/umrah-flights` (`web/app/api/public/umrah-flights/route.ts`) | `GET` | Public Read-Only (`CONST-SEO-03` non-SAR projection) | `umrahBoardQuerySchema` (`z.object`) + `parseUmrahBoardSearchParams` | `city`, `dateWindow`, `departureDateFrom`, `departureDateTo`, `room`, `makkahBand`, `madinahBand`, `airline`, `arrival`, `time`, `duration`, `mode`, `q`, `maxPrice`, `sort`, `page`, `pageSize` | `{ success: true, board: UmrahBoardResultDto }` (`Cache-Control: public, s-maxage=300, stale-while-revalidate=600`, no wholesale/SAR fields) | `400` invalid query shape |

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `web/lib/domain/date-formatters.ts` | PKT `today`, validated `Date` / ISO, `"25 Dec 2026"`, `"25 Dec"`, `"Dec 2026"`, `"245k"` | `date-chaining.ts` (`getPktTodayIso`, `isValidIsoCalendarDate`, `parseIsoCalendarDateUtc`, `addDays`, `diffDays`) + `Math.round(amountPkr / 1000)` |
| `Calendar` (`density="fares"`) | Lowest PKR hint (`text-xs`), count dot, ISO `data-day`, PKT gold `today` ring | Caller `dayMeta` (`groupedDateStrip` / `dateStripItems`) + `getTodayPktDate()` |
| `HomeSearchHero` Tab 1 (`Umrah Packages`) | Rolling PKT months (`YYYY-MM`) + 1-month exact date `Calendar` -> `dateWindow` param | `getTodayPktDate()` / `date-formatters.ts` + `UmrahFlightBoard` URL keys (`dateWindow`) |
| `HomeSearchHero` Tab 2 & 3 | 2-month desktop / 1-month mobile calendars; `[arrival, arrival + nights]` highlight (`<= 89` nights) | `useIsDesktopCalendar()`, `minCalendarDate`, `addDaysIso`, `diffDaysIso` |
| `UmrahFlightBoard` & `GET /api/public/umrah-flights` | Fare-annotated `Pick Date`, `YYYY-MM` URL filter match, full-inventory page 2+ / filter results | `groupedDateStrip` (`lowestPkr`, `flightCount`) + `queryPublicUmrahFlightBoard()` |
| `GroupTicketsExplorer` | Filter-aware `dateStripOptions`, disabled empty/past dates on `#explorer-quick-date`, `dayMeta` fares | `tickets` filtered by active trip/category/airline/baggage/meal/query/passengers + `outboundDate >= todayPkt` |
| `UmrahPackagesExplorer` | Open-seat future months (`open | filling_fast`, `seatsRemaining > 0`, `>= todayPkt`) | `pkg.departures` + `getTodayPktIso()` |
| `PlannerDatePicker` & `VisaEstimatorCard` | Coordinated `[arrival, departure]` highlight, `minDate`, `addDaysIso(arrival, 89)` visa cap | `dates.arrivalDate`, `dates.departureDate`, `stays[]`, `MAX_UMRAH_VISA_DAYS - 1` (`89` nights = `90` inclusive days) |
| `QuickHotelQuoteDrawer` & `PilgrimDocumentPortal` | Themed `DD MMM YYYY` check-in (`minCheckInDate`); compound `passportExpiryDate` text input + month/year dropdown | `getTodayPktIso()`, `traveller.passportExpiryDate`, `evaluatePassportExpiryValidity` (`"2027-07-24"` cutoff) |
| Read-only dates (`voucher`, `status-tracker`, modals, SEO tables/cards) | Deterministic `DD MMM YYYY` / `DD MMM` labels with `tabular-nums` | `app.ksaArrivalDate`, `app.ksaDepartureDate`, `stay.checkInDate`, `dep.departureDate`, `ticket.outboundDate`, `app.createdAt` via `date-formatters.ts` |

### Security, AuthZ, Zod & SAR-Redaction Check

- **AuthN / AuthZ**: Zero admin mutations or PII endpoints modified. `GET /api/public/umrah-flights` queries strictly active public flight matrix inventory (`queryPublicUmrahFlightBoard`) and validates query parameters with Zod (enforcing bounded `page >= 1`, `pageSize <= 50`, `maxPricePkr` integer bounds, and allowlisted sort/room enums).
- **Input & XSS/SSRF Hygiene**: `PilgrimDocumentPortal` client-side normalization accepts only valid Gregorian dates and passes canonical `YYYY-MM-DD` to existing server Zod schemas; zero `dangerouslySetInnerHTML`, zero dynamic redirects, zero `eval`. All 4 `/umrah-packages` RSC routes (`umrah-packages/page.tsx`, `[slug]/page.tsx`, `from-[city]/page.tsx`, `[slug]/[facet]/page.tsx`) remain untouched with zero `searchParams` occurrences (`phase3:1423`, `slice-76`).
- **Wholesale Cost & PII Redaction**: `GET /api/public/umrah-flights` strictly serializes public PKR customer tariffs (`lowestMatchingPkr` / `PublicFlightGroupCardDto`), never exposing wholesale SAR or net margin fields (`CONST-SEO-03`).

### UI & Design Direction

- **Surface Mode**: `Persuade / Operate` (`../../../DESIGN.md`, `../../../PRODUCT.md`).
- **Theme & Token Discipline**: Single light Haramain theme (`#FAF9F6` Warm Canvas / `bg-popover`, `#0A2433` Petrol Teal / `bg-primary text-primary-foreground`, `bg-primary/10 text-primary` stay range fill, `--gold-text` `#8A6420` >= 4.5:1 for lowest fare labels and today ring, zero `dark:` classes), `tabular-nums` on every date badge and fare label, `@base-ui/react` `render` prop (zero `asChild`), `CalendarDays` icon consistently across triggers, and zero raw JSX `—` em-dashes (`sloplint` Gate 19).
- **Typography Floor**: Strictly `text-xs` (`12px`) minimum everywhere across `app/(public)`, `components/ui/calendar.tsx`, `components/public`, `components/planner`, and `components/seo`, including compact line-2 fare labels (`245k`) inside `density="fares"` calendar cells.
- **Responsive & Slop Gates**: Verify `320×640`, `375×812`, `390×844`, and `1440×900` with open calendar popovers (confirming `max-h-(--available-height)`, `0px` horizontal overflow, clean 1-month mobile vs 2-month desktop layout, zero clipped Hero popovers, zero `ui:lint` FAIL, and zero Axe WCAG 2.2 AA violations).

### Configuration Required

None — zero new environment variables, zero secrets, and zero Drizzle schema migrations required.

---

## Build Plan

- [ ] **Task 1 (Wave `79A`)**: Create `web/lib/domain/date-formatters.ts` composing `date-chaining.ts` with pure PKT `today`, `parseIsoCalendarDate`, `toIsoCalendarDate`, `addDaysIso`, `diffDaysIso`, `formatDisplayDate` (`DD MMM YYYY`), `formatShortDisplayDate`, `formatRibbonDayLabel`, `formatMonthYearLabel`, and `formatCompactPkrFare` — satisfies **AC-1**
- [ ] **Task 2 (Wave `79A`)**: Harden `web/components/ui/popover.tsx` (`max-h-(--available-height) max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain`, keeping `data-slot="popover-content"`), upgrade `web/components/ui/calendar.tsx` (`40px/44px` default + `density="fares"` `44×48px`/`48×52px` with strictly `text-xs` fare hints, `dayMeta`, PKT `today`, cleared `today` `<td>` clash, canonical ISO `data-day`, clean RTL & dropdown selects, zero `dark:`/`defaultClassNames.day`, `footer`, and `useIsDesktopCalendar()`), and create `web/components/ui/themed-date-picker.tsx` (`<ThemedDatePicker />` + `<CalendarFooterBar />`) — satisfies **AC-2**, **AC-3**, **AC-4**
- [ ] **Task 3 (Wave `79B`)**: Add `web/app/api/public/umrah-flights/route.ts` (`GET`, Zod-validated public read-only handler over `queryPublicUmrahFlightBoard`) — satisfies **AC-7**
- [ ] **Task 4 (Wave `79B`)**: Update `web/components/public/home/home-search-hero.tsx` (remove all 7 `collisionAvoidance={{ side: "none" }}`, add Tab 1 Departure cell `#hero-umrah-departure` with rolling PKT months + 1-month calendar + `dateWindow` serialization + `land_only` disablement, upgrade Tab 2 2-month PKT ticket calendar, upgrade Tab 3 2-month `[arrival, arrival + nights]` range calendar with dynamic `#hero-custom-nights` Base UI `<Select>` items up to 89 nights) — satisfies **AC-2**, **AC-5**, **AC-6**
- [ ] **Task 5 (Wave `79B`)**: Update `web/components/public/umrah/umrah-flight-board.tsx` (`YYYY-MM` `dateWindow` support in `filterAndSortBoardFlights`, `departureDateFrom`/`To` active count, month-pill active sync, `/api/public/umrah-flights` hydration when `totalAllFlights > initialBoard.flights.length`, `density="fares"` + `dayMeta` + 2-month desktop `Pick Date`, immediate `calendarMonth` sync, `"Jump to next available"` + clear footer, inline `shrink-0` ribbon chevrons + `snap-x snap-mandatory`), `web/components/public/group-tickets-explorer.tsx` (`#explorer-quick-date` disabled past/empty dates + `defaultMonth` + `dayMeta` + `"Jump to next available"`, filter-aware `dateStripOptions`, ribbon `Pick Date` `density="fares"`, `snap-x`), and `web/components/public/umrah-packages-explorer.tsx` (`open | filling_fast` + `seatsRemaining > 0` + `>= todayPkt` guards in `availableMonths` and `monthFilter`) — satisfies **AC-7**, **AC-8**, **AC-9**
- [ ] **Task 6 (Wave `79C`)**: Upgrade `web/components/planner/planner-date-picker.tsx` (preserve re-exports, `min-h-11`, linked `rangeStart`/`rangeEnd`/`maxDate`/`numberOfMonths`, anchored `defaultMonth` + controlled sync, removed `today` `<td>` clash & duplicate badge, `pagedNavigation` off for `J01`), wire linked ranges in `web/components/planner/dates-and-travellers-bar.tsx` (preserving `#travel-arrival-date`/`#travel-departure-date`) and `web/components/planner/city-sequence-module.tsx`, and upgrade `web/components/public/visa-estimator-card.tsx` (shared helpers, removed `today` clash, linked `[arrival, departure]` range, inclusive 90-day `maxDate={addDaysIso(arrivalDate, 89)}`) — satisfies **AC-10**, **AC-11**
- [ ] **Task 7 (Wave `79C`)**: Replace both remaining native `<input type="date">` elements in `web/components/public/quick-hotel-quote-drawer.tsx` (`Preferred Check-in` `<ThemedDatePicker />` + formatted summary/WhatsApp check-in) and `web/components/public/pilgrim-document-portal.tsx` (compound visible `input[name="passportExpiryDate"]` preserving `J24` + `<ThemedDatePicker captionLayout="dropdown">` 0–15y dropdown trigger + formatted preview), and replace all remaining raw `YYYY-MM-DD` displays/ad-hoc formatters across `status-tracker.tsx`, `group-booking-modal.tsx`, `pilgrim-document-portal.tsx` header, `voucher/[token]/page.tsx`, `app/(public)/page.tsx`, `umrah-option-booking-drawer.tsx`, `group-ticket-booking-modal.tsx`, `umrah-package-card.tsx`, `umrah-departures-schedule.tsx`, `umrah-package-booking-cta.tsx`, `umrah-package-comparison-table.tsx`, and `ramadan-2027-view.tsx` — satisfies **AC-4**, **AC-12**
- [ ] **Task 8 (Wave `79D`)**: Author `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx` (`covers: AC-1`–`AC-12`), verify `j01-j05-public-pilgrim.spec.ts` (additive calendar coverage if warranted while preserving existing assertions), `j24-pilgrim-document-portal.spec.ts`, `slice-72`..`slice-78`, `slice-b`, `phase3`, `umrah-spokes`, `planner-ux-polish`, `group-modal-and-filtering`, and run all Beta release gates (`cdd:check`, `ui:lint`, typecheck, ESLint, `npm test`, `npm run build`) — satisfies **AC-1**–**AC-12**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-DOM-05`, `CONST-UI-03` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx` | `npm test` (PKT midnight rollover, rollover rejection, DST `addDaysIso`, deterministic `DD MMM YYYY`, `formatCompactPkrFare`) |
| **AC-2** | `CONST-UI-04`, `CONST-UI-05` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx` | `npm test` (`max-h-(--available-height)`, `0` `collisionAvoidance={{ side: "none" }}`, `0` `asChild`) |
| **AC-3** | `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-05` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`, `slice-77` | `npm test` + `npm run ui:lint` (`40/44px` + `density="fares"` `>= 12px` `text-xs`, ISO `data-day`, `0` `dark:`, `0` `defaultClassNames.day` on button) |
| **AC-4** | `CONST-UI-04`, `CONST-DOM-03`, `CONST-SEC-02` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`, `tests/e2e/j24-pilgrim-document-portal.spec.ts` | `npm test` + `J24` (`0` `type="date"` in public components; visible `input[name="passportExpiryDate"]` + `"2027-07-24"` intact) |
| **AC-5**, **AC-6** | `CONST-SEO-02`, `CONST-UI-05` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`, `slice-76` | `npm test` (`#hero-umrah-departure`, `dateWindow` query link, 2-month Flights & Custom range with dynamic `#hero-custom-nights`) |
| **AC-7** | `CONST-SEO-02`, `CONST-SEO-03`, `CONST-UI-02` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`, `phase3-storefront-studio-seo-spec0048.test.ts` | `npm test` (`GET /api/public/umrah-flights` 0 SAR, `YYYY-MM` client match, `dayMeta`, inline chevrons, `0` `searchParams` in `umrah-packages/page.tsx` & `[slug]/page.tsx`) |
| **AC-8**, **AC-9** | `CONST-DOM-05`, `CONST-UI-05` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`, `slice-77`, `group-modal-and-filtering.test.ts` | `npm test` (`#explorer-quick-date` disabled + `defaultMonth`, filter-aware `dateStripOptions`, open-seat PKT `monthFilter`) |
| **AC-10** | `CONST-DOM-03`, `CONST-UI-05` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`, `slice-b`, `planner-ux-polish`, `tests/e2e/j01-j05-public-pilgrim.spec.ts` | `npm test` + `J01` (`isStrictIsoCalendarDate` order intact, `#travel-arrival-date`/`#travel-departure-date` visible, `pagedNavigation` off) |
| **AC-11** | `CONST-DOM-05`, `CONST-UI-02` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`, `visa-masar-calc.test.ts` | `npm test` (`maxDate={addDaysIso(arrivalDate, 89)}`, 90 inclusive days, linked range, `0` `today` clash) |
| **AC-12** | `CONST-UI-01`, `CONST-UI-03`, `CONST-UI-05` | `web/tests/unit/slice-79-calendars-and-date-pickers.test.tsx`, `slice-76`, `slice-77` | `npm test` + `npm run ui:lint` + Playwright (`0` raw `YYYY-MM-DD` text across trackers/vouchers/modals, `0` `< 12px`, `0` em-dash Gate 19, `0` Axe violations) |

**Critical Test Scenarios**:
- **Happy Path**: Picking a departure month (`YYYY-MM`) on Home Hero Tab 1 navigates to `/umrah-packages?dateWindow=YYYY-MM`, highlights the matching month pill, filters flights cleanly even when matches sit beyond index 20 via `/api/public/umrah-flights`, and clicking `Pick Date` shows lowest PKR fares (`245k`) with `"Jump to next available"`, covering **AC-1**, **AC-3**, **AC-5**, **AC-7**.
- **Range & Visa Cap Edge Cases**: On `/umrah-visa` and `/custom-umrah`, selecting an arrival date highlights the active stay window in Petrol Teal; `/umrah-visa` disables return dates beyond `arrivalDate + 89` days (`90` inclusive KSA days); `J01` advancing `#travel-departure-date` twice crosses `> 30` days without `pagedNavigation` interference, covering **AC-6**, **AC-10**, **AC-11**.
- **Dropdown Forms, Security & A11y**: `QuickHotelQuoteDrawer` and `PilgrimDocumentPortal` render zero native `type="date"` controls, while `J24` still fills `input[name="passportExpiryDate"]` (`"2027-05-01"` -> `"2027-07-24"` alert, `"2028-12-31"` -> saved); `/api/public/umrah-flights` rejects malformed queries with `400` and leaks zero `*Sar` wholesale prices; open popovers pass `320×640`, `375×812`, `390×844`, and `1440×900` overflow and WCAG 2.2 AA checks, covering **AC-2**, **AC-4**, **AC-12**.

**Release Gates Required**:
- `npm run cdd:check` (`9/9` PASS)
- `npm run ui:lint -- "app/(public)" "components/ui" "components/public" "components/planner" "components/seo"` (`0` FAIL, including Gate 19 zero JSX `—`)
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npm test` (`.env.audit` on `127.0.0.1:54329` for DB specs, flagging offline Docker clearly if unavailable per `CONST-SEC-08`)
- `npm run build` (`output: "standalone"`)
- Live/headless visual verification with open calendar popovers across desktop (`1440×900`) and mobile (`320×640` / `390×844`)

---

## Context, Options Considered & Consequences

### Context

Following Slices 73–78, every public booking surface works end to end, yet calendar UX lagged behind travel-booking expectations: `Calendar` defaulted to `28px` touch cells (`--spacing(7)`) with browser-clock `today` styling colliding on selected `<td>` cells; `HomeSearchHero` locked popovers with `collisionAvoidance={{ side: "none" }}` and omitted a departure filter on Tab 1 (`Umrah Packages`); `UmrahFlightBoard` omitted `YYYY-MM` client date filtering and clipped searches when `totalAllFlights > 20`; `GroupTicketsExplorer` left `#explorer-quick-date` wide open to past and empty dates while `dateStripOptions` ignored trip/airline/baggage/seat filters; `PlannerDatePicker` and `VisaEstimatorCard` lacked coordinated range highlighting and a 90-day visual ceiling; two native `<input type="date">` controls remained in customer-facing drawers/portals; and over ten public read-only surfaces leaked raw `YYYY-MM-DD` strings.

### Options Considered

1. **Option 1 — Shared Isomorphic Date Layer, Base UI Tactile Calendars & Cached Board Endpoint**: Centralize PKT calendar math in `web/lib/domain/date-formatters.ts`, upgrade `Calendar`/`Popover` and add `<ThemedDatePicker />`, wire fare metadata, range modifiers, compound passport input + dropdown picker, and add CDN-cacheable `GET /api/public/umrah-flights` so static Edge ISR routes remain untouched without `searchParams`.
   - *Pros*: Preserves Vercel Edge ISR (`umrah-packages/page.tsx` & `[slug]/page.tsx` keep zero `searchParams`), solves `totalAllFlights > 20` & `YYYY-MM` search handoffs cleanly, respects `J01`/`J24`/`Slice B` test locks, and splits safely across parallel `79A`–`79D` waves.
   - *Cons*: Adds one read-only Route Handler (`GET /api/public/umrah-flights`) and keeps client optimistic filter logic aligned alongside `flight-matrix-engine.ts`.
2. **Option 2 — Convert `/umrah-packages` to Dynamic Server `searchParams` & Replace `input[name="passportExpiryDate"]` with Button-Only Trigger**:
   - *Pros*: Avoids client board fetching and compound input markup.
   - *Cons*: Directly violates `CONST-SEO-02` / `phase3` / `slice-76` `searchParams` prohibition on Edge ISR routes and breaks both fast desktop keyboard passport date entry and Playwright `J24` `.fill()` selectors.

### Rationale

Option 1 respects every constitutional SEO, Edge ISR, accessibility, and domain invariant (`CONST-DOM`, `CONST-SEO`, `CONST-UI`) while giving pilgrims travel-grade fare calendars, safe mobile popovers, linked KSA stay visualization, and consistent `DD MMM YYYY` clarity across the entire public funnel.

### Consequences

- **Positive**: Comfortable `40–48px` calendar targets (`0px` horizontal overflow at `360px`/`390px`), fare discovery (`245k` hints + jump-to-next-available) on Umrah & Group Ticket boards, reliable Home Hero Umrah departure search across full inventory, coordinated Custom Umrah & 90-day-capped Visa Estimator stay ranges, theme-locked hotel & passport expiry pickers, and zero raw ISO strings on customer documents or trackers.
- **Negative / Tradeoffs**: `density="fares"` strictly maintains `12px` (`text-xs`) fare text inside `44px` mobile columns, requiring concise formatting (`245k` / `1.2m` via `formatCompactPkrFare`) to prevent wrapping; compound `PilgrimDocumentPortal` field adds a small extra trigger icon next to the typed input.
- **Neutral**: Zero Drizzle database changes, zero environment variable additions, and zero modifications to `vendor-sync.ts` or admin views.

### References & Follow-Up

- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`DESIGN.md`](../../../DESIGN.md) · [`PRODUCT.md`](../../../PRODUCT.md) · [`craft-floor.md`](../../.agents/skills/impeccable/reference/craft-floor.md)
- [ ] Execute Waves `79A` -> `79B` + `79C` -> `79D` for Slice 79 (`0059`), pass all Beta release gates, capture mobile & desktop open-calendar screenshots, and update `scope.md` & `INDEX.md`.
