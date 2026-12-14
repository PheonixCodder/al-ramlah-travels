# 0052. Core Web Vitals (FCP/LCP/INP), Singapore (sin1) Co-Location, Edge ISR Restoration & Payload/Rage-Click Optimization

**Date**: 2026-12-14
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #76
**Constitutional Invariants**: `CONST-SEO-01`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-SEC-04`, `CONST-UI-01`, `CONST-UI-03`, `OD-10`
**Owned Paths (Touch Boundary)**:

- `web/vercel.json`
- `web/db/index.ts`
- `web/app/(public)/{page,umrah-packages/page,umrah-packages/[slug]/page,umrah-packages/from-[city]/page,umrah-packages/[slug]/[facet]/page,group-tickets/page}.tsx`
- `web/lib/seo/{json-ld,umrah-facets}.ts`
- `web/lib/umrah/flight-matrix-engine.ts`
- `web/components/public/umrah/umrah-flight-board.tsx`
- `web/components/public/group-tickets-explorer.tsx`
- `web/components/public/home/home-search-hero.tsx`
- `web/tests/unit/slice-72-cwv-isr-payload-and-inp-hardening.test.tsx`
**UI Surface Mode**: Persuade and Read (`app/(public)/**`)

---

## Summary

Real-user PostHog Core Web Vitals (`141` samples) and live Vercel edge probes exposed four structural bottlenecks hurting Pakistan mobile/desktop users and Googlebot crawls: Vercel Functions ran in `iad1` (US-East) while Aiven PostgreSQL lives in Singapore (`SG`), forcing a `40,000+ km` round trip per uncached request; `await searchParams` in `/umrah-packages`, `/from-[city]`, and `/from-[city]/[facet]` disabled Edge ISR (`Cache-Control: private, no-cache, no-store`), exhausting Aiven's free-tier connection slots (`53300`) and causing transient fallback `0`-flight renders that flipped live pages like `/from-lahore/december-2026` to `noindex`; `/group-tickets` shipped `1.75 MB` of raw HTML (`234 KB` JSON-LD serialized twice + `349` full tickets in initial DOM) causing `496 ms` Mobile INP and an `"Earliest Departure"` rage click; and `/umrah-packages` hit a `41s` Desktop INP freeze while Mobile `/` recorded `0.114` CLS and `509 KB` HTML. This Beta slice eliminates every bottleneck end-to-end.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As a Pakistani pilgrim browsing on mobile, I want `/`, `/umrah-packages`, `/umrah-packages/from-<city>/<duration>`, and `/group-tickets` to paint in under `2.5s` (served from Vercel Edge cache or Singapore `sin1` co-located with Aiven PostgreSQL) with zero layout shift and responsive (`< 200ms`) filter/sort controls.
- As a Search Owner monitoring GSC, I want `/umrah-packages` and all city/duration spokes to serve Edge-cached ISR (`x-vercel-cache: HIT`) and NEVER flip valid active facet pages to `noindex` if Aiven PostgreSQL experiences a transient connection spike.
- As a pilgrim using `/group-tickets` sort toggles (`Cheapest`, `Earliest Departure`, `Most Seats`), I want instant visual feedback and smooth transitions with zero dead-feeling clicks or multi-second freezes.

**Acceptance criteria**:

- **AC-1**: `web/vercel.json` shall pin serverless function execution to Singapore (`"regions": ["sin1"]`), and `web/db/index.ts` shall bound Aiven cloud connection pools on Vercel (`isAiven && process.env.VERCEL`) to `max: 1` and `idleTimeoutMillis: 2_000` (unless `PG_POOL_MAX` or `overrides.max` is explicitly set) to prevent `53300` slot exhaustion.
- **AC-2**: `app/(public)/umrah-packages/page.tsx`, `app/(public)/umrah-packages/[slug]/page.tsx`, `app/(public)/umrah-packages/from-[city]/page.tsx`, and `app/(public)/umrah-packages/[slug]/[facet]/page.tsx` shall NOT call `await searchParams` on the Server Component render path (preserving Next.js 16 Edge ISR caching), while `UmrahFlightBoard` and `UmrahFlightOptionsMatrix` hydrate optional URL query filters / `departureId` client-side inside `<Suspense fallback={null}>` hydrators so shared filtered URLs still apply smoothly on mount.
- **AC-3**: `getPublicUmrahMatrixSnapshot()` (`web/lib/umrah/flight-matrix-engine.ts`) shall expose `isDegradedFallback: boolean` when a transient DB error triggers fallback, and `getUmrahFacetPageData()` (`web/lib/seo/umrah-facets.ts`) shall preserve `shouldIndex: true` for active rolling-window month facets and Tier-1/active gateways whenever `isDegradedFallback === true`, preventing transient `noindex` poisoning under Googlebot bursts.
- **AC-4**: `buildGroupTicketsHubJsonLd()` (`web/lib/seo/json-ld.ts`) shall cap `itemListElement` at `<= 40` representative/cheapest-per-corridor tickets while keeping `numberOfItems` truthful (`validTickets.length`); `GroupTicketsExplorer` shall render a bounded initial card slice (`<= 24` cards initially with instant `"Show more"` / pagination), wrap sort/filter updates in `React.startTransition` / `useDeferredValue`, and provide clear active-state / smooth-scroll feedback when tapping `"Earliest Departure"` so it never induces rage clicks.
- **AC-5**: `UmrahFlightBoard` (`web/components/public/umrah/umrah-flight-board.tsx`) shall wrap interactive filter/sort/search state updates in `startTransition` / `useDeferredValue` to eliminate synchronous multi-second INP freezes; `/` (`app/(public)/page.tsx` + `home-search-hero.tsx`) shall slim redundant serialized RSC props and reserve explicit hero height/aspect ratio (`CLS < 0.05` on mobile) while passing `npm run ui:lint` (`0` violations).

---

## Decision & Implementation Skills

**Chosen option**: Option 1 (Singapore `sin1` Co-Location + Aiven `max: 1` Pool Cap + Edge ISR Restoration via Client `<Suspense>` Filter Hydrator + Fail-Safe `noindex` Guard + `40`-Item Ticket JSON-LD Cap + `startTransition` INP & CLS Hardening)

Co-locates serverless compute `< 5 ms` from Aiven PostgreSQL, serves 95%+ of public traffic straight from Vercel CDN Edge cache (`HIT`), prevents `53300` DB saturation and transient `noindex`, slashes HTML payloads by `> 60%`, and eliminates INP freezes and rage clicks.

**Implementation skills**:

- `scope` (`web/.agents/skills/scope/SKILL.md`) · `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `web-perf` · `cdn-caching` · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No database schema migrations required.

### State Transitions

N/A (stateless CDN caching, client filter hydration, and transition scheduling).

### API Surface (Server Actions & Route Handlers)

No new Server Actions or Route Handlers; reuses existing `/api/public/umrah-board` and `/api/public/umrah-flights/[slug]/options` endpoints.

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| Serverless compute region | `["sin1"]` (co-located with Aiven `SG`) | `web/vercel.json` |
| Aiven Vercel pool cap | `max: 1`, `idleTimeoutMillis: 2000` | `buildNodePgPoolConfig` (`web/db/index.ts`) |
| Deep-linked board URL filters | Client `<Suspense>` URL hydrator preserving ISR | `UmrahFlightBoard` (`web/components/public/umrah/umrah-flight-board.tsx`) |
| Transient DB degraded guard | `isDegradedFallback: true` -> preserve `shouldIndex` | `flight-matrix-engine.ts` + `umrah-facets.ts` |
| Group tickets JSON-LD list | Top `<= 40` representative tickets + truthful `numberOfItems` | `buildGroupTicketsHubJsonLd` (`web/lib/seo/json-ld.ts`) |

### Security, AuthZ, Zod & SAR-Redaction Check

- Zero auth changes; client URL filter hydrator validates all query params strictly through existing `parseUmrahBoardSearchParams()`; zero wholesale SAR exposure (`CONST-SEO-03`).

### UI & Design Direction

- Single locked Haramain light theme (`DESIGN.md`), `0` `sloplint` violations, explicit mobile hero height reservation (`CLS < 0.05`), responsive `startTransition` controls with clear active indicator on sort pills.

### Configuration Required

- `web/vercel.json` committed to Git (automatically picked up by Vercel production builds).

---

## Build Plan

- [x] **Task 1**: Add `web/vercel.json` (`regions: ["sin1"]`) and tighten Aiven Vercel `buildNodePgPoolConfig` (`max: 1`, `idleTimeoutMillis: 2_000`) in `web/db/index.ts` — satisfies **AC-1**
- [x] **Task 2**: Remove server `await searchParams` bailout from `app/(public)/umrah-packages/page.tsx`, `app/(public)/umrah-packages/from-[city]/page.tsx`, and `app/(public)/umrah-packages/[slug]/[facet]/page.tsx`, add `<Suspense fallback={null}>` client URL filter hydrator inside `UmrahFlightBoard`, and add `isDegradedFallback` indexability guard in `flight-matrix-engine.ts` + `umrah-facets.ts` — satisfies **AC-2**, **AC-3**
- [x] **Task 3**: Cap `buildGroupTicketsHubJsonLd()` `itemListElement` at `40` representative tickets (`web/lib/seo/json-ld.ts`), bound initial SSR DOM cards + wrap sort/filter updates in `startTransition` / `useDeferredValue` with active-pill feedback in `group-tickets-explorer.tsx` — satisfies **AC-4**
- [x] **Task 4**: Wrap interactive filter/sort updates in `umrah-flight-board.tsx` with `startTransition` / `useDeferredValue` to eliminate multi-second INP freezes, and reserve explicit mobile hero dimensions + slim redundant serialized RSC props on `/` (`app/(public)/page.tsx` + `home-search-hero.tsx`) — satisfies **AC-5**
- [x] **Task 5**: Add Beta regression suite `tests/unit/slice-72-cwv-isr-payload-and-inp-hardening.test.tsx`, pass all quality gates, deploy to Vercel, and verify `sin1`, `x-vercel-cache: HIT`, `< 400 KB` `/group-tickets`, and `10/10` burst crawl `index, follow` — satisfies **AC-1** through **AC-5**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SEC-08` | `web/tests/unit/slice-72-cwv-isr-payload-and-inp-hardening.test.tsx` | `npm test` + live `x-vercel-id` |
| **AC-2** | `CONST-SEO-01`, `CONST-SEO-05` | `web/tests/unit/slice-72-cwv-isr-payload-and-inp-hardening.test.tsx` | `npm test` + live `x-vercel-cache: HIT` |
| **AC-3** | `CONST-SEO-01`, `CONST-SEO-05` | `web/tests/unit/slice-72-cwv-isr-payload-and-inp-hardening.test.tsx` | `npm test` + 10-req burst probe |
| **AC-4** | `CONST-SEO-04`, `CONST-UI-01` | `web/tests/unit/slice-72-cwv-isr-payload-and-inp-hardening.test.tsx` | `npm test` + live HTML `< 400 KB` |
| **AC-5** | `CONST-UI-01`, `CONST-UI-03` | `web/tests/unit/slice-72-cwv-isr-payload-and-inp-hardening.test.tsx` | `npm test` + `npm run ui:lint` |

**Release Gates Required**:

- `npm run cdd:check` (`9/9 PASS`)
- `npm run ui:lint` (`0` violations)
- `npx eslint` on all touched files (`0` errors)
- `npx next typegen && npm run typecheck` (`0` errors)
- `npx vitest run` on Slice 72 and related SEO/DB/motion suites (`100% PASS`)

---

## Context, Options Considered & Consequences

### Context

PostHog real-user Web Vitals showed `p75` FCP `4,230 ms`, LCP `4,244 ms`, INP `306 ms` (with `/umrah-packages` hitting `41s` and `/group-tickets/lahore-to-jeddah` `496 ms` + rage click), and Mobile `/` CLS `0.114`. Live probing revealed three root causes: `iad1` US-East compute talking to Singapore Aiven PostgreSQL, server `await searchParams` forcing uncached dynamic SSR (`53300` Aiven slot exhaustion + transient `noindex`), and `1.75 MB` `/group-tickets` HTML bloat.

### Options Considered

1. **Option 1 (Chosen)**: Pin Vercel to `sin1`, cap Aiven Vercel pool to `max: 1`, restore Edge ISR via client `<Suspense>` URL filter hydrator, guard degraded snapshots from emitting `noindex`, cap ticket JSON-LD at `40`, and add `startTransition` / CLS reservations.
   - _Pros_: Eliminates `40,000+ km` DB round trips, restores instant Edge CDN `HIT`, cuts DB connections by >90%, slashes HTML payloads by >60%, and keeps shared filtered URLs working seamlessly.
   - _Cons_: Deep-linked query-param URLs apply their custom filter state immediately after hydration rather than during initial uncached SSR (acceptable since query-param URLs are already `noindex` and 99% of visitors land on clean canonical URLs).
2. **Option 2**: Keep dynamic SSR + upgrade Aiven plan to paid PgBouncer tier.
   - _Pros_: Keeps SSR query filtering.
   - _Cons_: Costs recurring monthly infrastructure spend and still runs slower than Edge CDN `HIT` for 99% of organic/direct traffic.

### Rationale

Option 1 solves speed, reliability, database stability, and SEO simultaneously at `$0` incremental infrastructure cost.

### Consequences

- **Positive**: Dramatically lower Pakistan FCP/LCP/TTFB, zero Aiven `53300` exhaustion under Googlebot crawls, zero transient `noindex`, and smooth `< 200 ms` INP across public boards.
- **Negative / Tradeoffs**: Existing Spec `0048` tests asserting `await searchParams` in server gateway/facet pages will be updated to assert client `<Suspense>` URL hydration preserving Edge ISR.
- **Neutral**: Zero database schema changes.
