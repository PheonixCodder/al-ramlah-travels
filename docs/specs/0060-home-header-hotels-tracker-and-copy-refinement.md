# 0060. Home Page Visual Refinement, Transparent Scroll Header, Unified Tracker & SEO Copy Cleanup

**Date**: 2026-12-17
**Status**: Accepted
**Tier**: Alpha
**Scope**: [scope.md](../scope/scope.md) Feature #84 (Slice 80)
**Constitutional Invariants**: `CONST-SEO-02`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- **Wave `80A` (Header, Hero & Seed)**:
  - `web/components/layout/public-header.tsx`
  - `web/components/public/home/home-search-hero.tsx`
  - `web/db/seed.ts`
- **Wave `80B` (Home Page Rhythm, Featured Hotels & Copy)**:
  - `web/app/(public)/page.tsx`
  - `web/app/(public)/track/page.tsx`
- **Wave `80C` (`StatusTracker` Two-Tone Anchor & Unified Dossier)**:
  - `web/components/public/status-tracker.tsx`
- **Wave `80D` (Tests)**:
  - `web/tests/unit/slice-77-post-critique-polish.test.tsx`
  - `web/tests/unit/slice-80-home-refinement-and-tracker.test.tsx`
**UI Surface Mode**: Persuade

---

## Summary

Refines the public home page, shared public header, and shared booking status tracker inside the locked Royal Midnight Petrol Teal and Champagne Gold design system. The home header now floats transparently over the full bleed hero and restores a frosted midnight petrol background smoothly on scroll while inner routes stay solid sticky. The eight alternating white and grey section bands collapse onto one calm warm canvas, the featured hotels header narrows to two non wrapping city links with Ziyarat links placed in a quiet strip below the grid, and the booking tracker adopts a contained two tone petrol and white anchor above a unified neutral loaded dossier. Hardcoded home copy, tracker copy, seeded hero slides, and the three live CMS hero slides shift to plain English, SEO focused phrasing with internal jargon removed.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim landing on `/`, I want the header to sit transparently over the hero photograph and transition smoothly into a readable frosted bar on scroll so the hero feels open without hurting contrast on lower sections or inner pages.
- As a Pilgrim browsing featured hotels on `/`, I want a balanced non wrapping header row focused strictly on Makkah and Madinah hotels, with Ziyarat links kept reachable without cluttering the heading.
- As a Pilgrim checking my booking status or reviewing a quote on `/` or `/track`, I want one cohesive, calm lookup card and neutral hairline divided dossier free of competing tinted boxes and developer jargon.
- As a Pilgrim searching Google from Pakistan, I want clear, specific headings and subtitles reflecting real Umrah packages, hotel distances, flights, and PKR pricing rather than generic filler.

**Acceptance criteria**:
- **AC-1 (Transparent-to-Frosted Scroll Header on `/` — supersedes Spec 0057 AC-1)**: On `/`, `PublicHeader` shall render `fixed inset-x-0 top-0 z-40 h-20` with `bg-transparent border-transparent shadow-none` while `window.scrollY <= 20` and the mobile drawer is closed, and transition smoothly (via explicit property transitions, never `transition-all`) to `bg-sidebar/95 backdrop-blur-xl border-white/10 shadow-sm` once `window.scrollY > 20` or the mobile drawer opens (including immediate scroll inspection on mount/navigation and closing the mobile drawer on `pathname` change). On all non-home routes, `PublicHeader` shall remain `sticky top-0` with solid `bg-sidebar`. `HomeSearchHero` shall retain `min-h-[680px]`, strengthen the top legibility scrim (`h-32 from-sidebar/85 via-sidebar/40 to-transparent`), and provide `pt-28 sm:pt-32 lg:pt-36` top clearance.
- **AC-2 (Single Warm Canvas Surface Rhythm)**: On `/`, Band 2 (quick service strip) shall remain `bg-card border-b border-border`, while all subsequent content bands (Bands 3–10, including the `StatusTracker` dynamic fallback and section wrapper) shall share `bg-background` (`#FAF9F6`) with generous `py-16 sm:py-20` spacing and subtle `border-t border-border/70` dividers. Elevated utility cards (departures, corridors, airlines, featured hotels, booking steps, testimonials) shall render on `bg-card` with single-declaration `border border-border` elevation (no stacked ghost shadows).
- **AC-3 (Featured Hotels Link Layout)**: The Featured Hotels header row on `/` shall display strictly two non-wrapping hotel links (`Makkah Hotels` → `/hotels/makkah` and `Madinah Hotels` → `/hotels/madinah`). `Makkah Ziyarat` (`/ziyarat/makkah`) and `Madinah Ziyarat` (`/ziyarat/madinah`) shall appear in a single-line strip below the 4-card hotel grid (`Planning Ziyarat too?`) so `/` preserves inbound SEO link equity (`GB-06`).
- **AC-4 (`StatusTracker` Two-Tone Anchor & Unified Neutral Dossier)**: In embedded home mode (`!isStandalone`), `StatusTracker` shall span `max-w-7xl` inside one contained `rounded-3xl bg-primary` two-tone container pairing a petrol-teal editorial panel (left 5 cols) with a pure-white `bg-card` lookup form panel (`lg:rounded-l-[2.25rem]`, right 7 cols). In both home and standalone (`/track`) modes, the expanded dossier shall render on one unified `bg-card` / `bg-background` surface separated by `1px border-border` hairlines (eliminating multi-color filled layout boxes and double-gold borders, reserving semantic tints strictly for restrained status pills and inline `<Alert>` notices) while keeping all existing DOM IDs, `data-testid`s, and E2E-locked button/status labels intact.
- **AC-5 (Plain-English, SEO-First Copy & Live CMS Hero Slides)**: Hardcoded home page copy, `DEFAULT_HERO_SLIDES`, `db/seed.ts` `heroSlidesData`, the 3 live CMS `hero_slides` rows (updated by exact UUID), `StatusTracker` idle/loaded copy, and `/track/page.tsx:36` shall remove `"E.164"`, `"5-pillar"`, `"Haramain Sanctuaries"`, `"scholar-led Ziyarat convenience"`, `"Categorized Umrah"`, `"Senior Quoting Director"`, `"Being Computed"`, and `"wholesale ticketing desk"`, keeping `FAQPage` 1:1 JSON-LD parity and all locked test strings (`Booking Takes Three Steps`, `Licensed Lahore Agency`, `Before You Book`, `Track Application Status`, `Tailored step-by-step`, `Maktab guidance`, `From · per adult (quad/sharing)`).

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Targeted Refinement Preserving `DESIGN.md` Identity & All Live Functional Contracts

Applies structural restraint, single-canvas calm, and two-tone anchor geometry directly inside existing public components without introducing schema changes, new routes, or breaking test/SEO contracts.

**Implementation skills**:
- `impeccable` (`web/.agents/skills/impeccable/SKILL.md`, reading `reference/craft-floor.md` immediately before UI edits) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `hallmark` (`web/.agents/skills/hallmark/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
No Drizzle schema changes, migrations, or new columns required. Three existing rows in `hero_slides` (`67cbabb1-ae70-4390-a906-beb042a4f824`, `51d81206-e064-402a-a2a7-9c8f6622eb87`, `595c0dd9-7be9-4705-a5da-d7f1ba431259`) have their `title` and `subtitle` updated by exact UUID to match `db/seed.ts` `heroSlidesData`.

### State Transitions
- `PublicHeader` visual state on `/`: `transparent` (`isHome && !isScrolled && !mobileOpen`) ↔ `frosted` (`isHome && (isScrolled || mobileOpen)`). Inner routes: `solid-sticky` (`!isHome`).
- `StatusTracker` business/application state machine is unchanged (`new` / `pending_quote` / `quoted` / `revision_requested` / `approved` / `rejected` / `cancelled`).

### API Surface (Server Actions & Route Handlers)
No new or modified API routes or Server Actions.

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `HomeSearchHero` slides | Hero `<h1>` title & subtitle | `hero_slides` table (`getPublicHeroSlidesCached`) falling back to `DEFAULT_HERO_SLIDES` (`home-search-hero.tsx`) |
| `PublicHeader` scroll state | `isScrolled` boolean | `window.scrollY > 20` (`passive` listener synced on mount & `pathname` change, `isHome` only) |
| Featured Hotels grid | Top 4 verified hotels & photos | `getPublicHomeTopHotels(4)` falling back to `FALLBACK_COURTYARD_HOTELS` (`app/(public)/page.tsx`) |
| `StatusTracker` dossier | Booking status, quote, voucher, docs | Existing `lookupApplicationStatus` / `respondToApplicationQuoteAction` Server Actions |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: Unchanged; `StatusTracker` continues using exact reference + phone verification with anti-enumeration.
- **Input & XSS/SSRF Hygiene**: Unchanged Zod schemas; static JSX copy only (no raw HTML injection); `serializeJsonLd()` unchanged.
- **Wholesale Cost & PII Redaction**: Zero new fields serialized; `CONST-SEO-03` wholesale SAR stripping unchanged; zero secrets or `E.164`/internal jargon exposed.

### UI & Design Direction
- **Surface Mode**: `Persuade` (`/`), `Operate` (`StatusTracker` expanded dossier & `/track`).
- **Theme & Token Discipline**: Single locked light Haramain palette (`bg-background` `#FAF9F6`, `bg-card` `#FFFFFF`, `bg-primary` `#0A2433`, `bg-sidebar` `#071A26`, `--gold` `#D4B06A` on dark, `--gold-text` `#8A6420` on light), `Manrope` headings (`-0.025em`), wordmark-only `Marcellus` `400`, zero kickers/eyebrows above headings, zero `dark:`, zero `transition-all`, zero `asChild`, zero `space-x-*`/`space-y-*`, zero raw JSX em-dashes.
- **Responsive & Slop Gates**: Verified at `1440×900` and `390×844` (`0px` horizontal overflow), `npm run ui:lint`, and Playwright Axe WCAG 2.2 AA.

### Configuration Required
None — no new environment variables or secrets required.

---

## Build Plan

- [x] **Task 1 (`80A`)**: Update `PublicHeader` transparent-to-frosted scroll behavior on `/`, `HomeSearchHero` top scrim/clearance/fallback copy, and `db/seed.ts` `heroSlidesData` — satisfies **AC-1**, **AC-5**
- [x] **Task 2 (`80B`)**: Unify `app/(public)/page.tsx` onto Warm Canvas `bg-background`, restyle Featured Hotels (2 header links + bottom Ziyarat strip), apply SEO-first copy, and drop `E.164` from `app/(public)/track/page.tsx:36` — satisfies **AC-2**, **AC-3**, **AC-5**
- [x] **Task 3 (`80C`)**: Redesign `StatusTracker` embedded home mode as a contained two-tone petrol/white anchor and unify its loaded dossier onto neutral hairline-divided surfaces with plain-English copy — satisfies **AC-4**, **AC-5**
- [x] **Task 4 (`80D`)**: Update `slice-77-post-critique-polish.test.tsx` AC-1, add `slice-80-home-refinement-and-tracker.test.tsx`, sync docs (`scope.md`, `DESIGN.md`, `app-public-page-tsx.md`, `AGENTS.md`), update 3 live `hero_slides` rows, and verify CI/deploy/visuals — satisfies **AC-1**..**AC-5**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-UI-01`, `CONST-UI-05` | `web/tests/unit/slice-77-post-critique-polish.test.tsx`, `web/tests/unit/slice-80-home-refinement-and-tracker.test.tsx` | Vitest + `npm run test:e2e` (CI Gate 10) |
| **AC-2** | `CONST-UI-01`, `CONST-UI-03` | `web/tests/unit/slice-80-home-refinement-and-tracker.test.tsx`, `web/tests/unit/home-motion-and-proportion.test.ts` | Vitest + `ui:lint` + live screenshots |
| **AC-3** | `CONST-SEO-02` | `web/tests/unit/slice-80-home-refinement-and-tracker.test.tsx`, `web/tests/seo/gate-b-seo-invariants.test.ts` | Vitest |
| **AC-4** | `CONST-UI-01`, `CONST-UI-04` | `web/tests/unit/slice-80-home-refinement-and-tracker.test.tsx`, `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx`, `web/tests/e2e/j01-j05-public-pilgrim.spec.ts`, `web/tests/e2e/j06-j12-admin-desk-quote-studio.spec.ts`, `web/tests/e2e/j24-pilgrim-document-portal.spec.ts` | Vitest + CI Gate 10 + Axe |
| **AC-5** | `CONST-SEO-02`, `CONST-SEO-04` | `web/tests/unit/slice-80-home-refinement-and-tracker.test.tsx`, `web/tests/unit/slice-76-feeds-and-editorial-cleanup.test.tsx`, `web/tests/seo/gate-b-seo-invariants.test.ts` | Vitest + live HTML check |

**Critical Test Scenarios**:
- **Happy Path**: `/` renders transparent fixed header at `y = 0`, transitions to frosted `bg-sidebar/95 backdrop-blur-xl` on scroll, displays 2 Featured Hotel links in header + 2 Ziyarat links below grid, and renders the two-tone tracker anchor with clean copy, covers **AC-1**..**AC-5**.
- **Failure / Concurrency / Idempotency**: Invalid reference/phone in `StatusTracker` displays inline `#tracker-lookup-error`; inner routes stay solid sticky without mounting scroll listeners; `2× db:seed` stays idempotent on CI Gate 5, covers **AC-1**, **AC-4**, **AC-5**.
- **AuthZ / Redaction / A11y**: `0` Axe WCAG 2.2 AA violations and `0px` horizontal overflow across `320px`/`375px`/`390px`/`1440px`, covers **AC-1**..**AC-5**.

**Release Gates Required**:
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npx eslint --max-warnings=0` on all modified/created TS/TSX files
- Targeted Vitest suites (`slice-73`, `slice-76`, `slice-77`, `slice-79`, `slice-80`, `home-motion-and-proportion`, `home-public-sections`, `public-storefront-alignment`, `slice-b`, `gate-b-seo-invariants`)
- `npm run ui:lint` & `npm run cdd:check`
- GitHub Actions `Production Hardening CI` (Gates 1–10) + Vercel production deploy + visual inspection

---

## Context, Options Considered & Consequences

### Context
Spec 0057 AC-1 previously switched `PublicHeader` to solid sticky everywhere after a visual critique noted overlap flashes over hero copy when insufficient top padding/scrim was applied. Following a full home-page design review anchored to the `moja-buss` reference storefront, the user explicitly requested restoring the transparent-to-frosted scroll header on `/`, removing the 8-band alternating zebra striping, decluttering the Featured Hotels header row, replacing the multi-color boxed `StatusTracker` with a two-tone anchor and unified neutral dossier, and rewriting AI-sounding copy (including the 3 live CMS `hero_slides`).
