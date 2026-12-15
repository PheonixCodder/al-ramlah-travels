# 0051. GSC Indexing Recovery, 17-Hotel Canonical Expansion & Sentry/Trigger.dev Repair

**Date**: 2026-12-14
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #75
**Constitutional Invariants**: `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-SEC-04`, `CONST-UI-01`, `OD-10`
**Owned Paths (Touch Boundary)**:

- `web/lib/seo/{package-redirects,hotel-spokes}.ts`
- `web/lib/domain/hotel-canonical.ts`
- `web/components/seo/umrah-facet-spoke-view.tsx`
- `web/proxy.ts`
- `web/components/public/{hero-slider,marketing-client-islands}.tsx`
- `web/components/public/home/home-search-hero.tsx`
- `web/components/motion/haramain-reveal.tsx`
- `web/tests/unit/slice-71-gsc-404-recovery-and-sentry-guard.test.tsx`
**UI Surface Mode**: Persuade and Read (`app/(public)/**`)

---

## Summary

A full live HTTP and Google Search Console inspection of all 218 indexed pages on `sc-domain:alramlahtravels.com` combined with Sentry MCP error triage uncovered four high-impact defects: 44 purged ephemeral vendor flight URLs plus 2 retired seeded demo package slugs returning HTTP 404 instead of 308 permanent redirects to evergreen city/duration hubs; 17 real ranking Makkah and Madinah hotel URLs (including two Position #1 pages) still returning 404; empty city/duration facet spokes (e.g., `/umrah-packages/from-karachi/10-days`) failing Google Rich Results with `Product snippets: FAIL` due to emitting `@type: "Product"` without `offers`; and 6 unresolved Sentry production errors (`JAVASCRIPT-NEXTJS-7` null-target GSAP crash on `/`, plus `JAVASCRIPT-NEXTJS-2` through `JAVASCRIPT-NEXTJS-6` from Trigger.dev Cloud Production crons still pointing at the quota-exhausted Neon database). This Beta slice resolves all four defects end-to-end with zero database schema migrations.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As a Search Owner reviewing GSC, I want every purged ephemeral vendor flight URL and retired seeded demo package URL to return a clean `308` permanent redirect to its matching evergreen hub (with zero `X-Robots-Tag: noindex` header) while unknown slugs still return `404`.
- As a pilgrim clicking a Google Page 1 result for a Makkah or Madinah hotel, I want all 17 real ranking hotel URLs to load a verified hotel page (`200 OK`) or permanently redirect (`308 → 200 OK`) to its canonical verified hotel while junk placeholder slugs remain `404`.
- As a Search Owner auditing Rich Results, I want empty city/duration Umrah facet pages to emit valid `@type: "Service"` structured data instead of an offerless `@type: "Product"` that fails GSC validation, and query-parameter URLs on `/custom-umrah?...` to pass link equity via `X-Robots-Tag: noindex, follow`.
- As an Operations Owner monitoring Sentry, I want zero client-side GSAP `null.replace()` crashes on `/` and healthy Trigger.dev Cloud Production cron executions running against Aiven PostgreSQL.

**Acceptance criteria**:

- **AC-1**: `getInactiveUmrahPackageRedirectBySlug` (`web/lib/seo/package-redirects.ts`) shall parse `<N>-day-umrah-<city>-...` directly from unmatched ephemeral date-hash / flexible / scheduled slugs when no `group_packages` DB row exists and return the matrix-checked evergreen `308` target (`/umrah-packages/from-<city>/<duration>` or `/umrah-packages/from-<city>`), and shall map retired legacy slugs `classic-silver-14-day-family-umrah` and `economy-bronze-21-day-long-stay` to `/umrah-packages`, while returning `null` (`404`) for arbitrary non-ephemeral unknown slugs.
- **AC-2**: `hotel-canonical.ts` and `hotel-spokes.ts` shall strip vendor compound/suffix noise (`-ex-<old>`, `-old-name-<old>`, `-shuttle-\d+m`, `-ibrahim-khalil-road`) and resolve compound/alias slugs to verified canonical hotels via `resolveHotelSpokeRedirectPath`, while keeping placeholder names (`any-hotel-in-markazia`, `that-hotel`) strictly blocked (`404`); production DB recovery shall register aliases/verified rows so all 17 real GSC hotel `404`s return `200 OK` or `308 → 200 OK` with zero fabricated ratings (`OD-10`).
- **AC-3**: `UmrahFacetSpokeView` (`web/components/seo/umrah-facet-spoke-view.tsx`) shall emit `@type: "Product"` with `AggregateOffer` ONLY when `lowPrice > 0 && matchingFlightsCount > 0`, and shall emit `@type: "Service"` (with zero `Product` errors) when no active priced departures match; `proxy.ts` shall send `X-Robots-Tag: noindex, follow` on non-attribution query parameters.
- **AC-4**: `hero-slider.tsx`, `haramain-reveal.tsx`, and `marketing-client-islands.tsx` shall verify matched DOM targets before calling `gsap.fromTo()` and guard GSAP tween execution defensively so `JAVASCRIPT-NEXTJS-7` (`Cannot read properties of null (reading 'replace')`) cannot crash `/`.
- **AC-5**: Trigger.dev Cloud Production crons shall run cleanly against Aiven PostgreSQL after environment cutover and `npm run trigger:deploy`, clearing `JAVASCRIPT-NEXTJS-2` through `JAVASCRIPT-NEXTJS-6` in Sentry.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 (Direct Slug-Parsed `308` Fallback + Canonical Hotel Expansion + Offer-Aware `Service`/`Product` JSON-LD + Defensive GSAP Guards + Trigger.dev Aiven Cutover)

Recovers 100% of real ranking `404`s immediately without DB schema changes, removes all GSC Rich Results errors, eliminates client GSAP runtime exceptions, and restores automated Trigger.dev production crons.

**Implementation skills**:

- `scope` (`web/.agents/skills/scope/SKILL.md`) · `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `seo-technical` (`web/.agents/skills/seo-technical/SKILL.md`) · `seo-schema` (`web/.agents/skills/seo-schema/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No database schema migrations required. Operational data recovery uses existing `hotels` and `hotel_aliases` tables inside a single PostgreSQL transaction.

### State Transitions

N/A (stateless SEO redirect/schema resolution and defensive UI guards).

### API Surface (Server Actions & Route Handlers)

No new Server Actions or Route Handlers.

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| Purged ephemeral flight `308` target | `/umrah-packages/from-<city>/<duration>` or `/from-<city>` | `resolveRedirectFromUnmatchedPackageSlug` + `resolveEvergreenSpokeWithMatrixCheck` (`web/lib/seo/package-redirects.ts`) |
| Hotel alias & compound `308` target | `/hotels/<city>/<canonical-slug>` | `resolveHotelSpokeRedirectPath` (`web/lib/seo/hotel-spokes.ts`) + `hotels` / `hotel_aliases` |
| Empty facet JSON-LD type | `@type: "Service"` (`!hasValidOffer`) vs `@type: "Product"` (`hasValidOffer`) | `buildProductJsonLd` (`web/components/seo/umrah-facet-spoke-view.tsx`) |
| Query-param crawl header | `X-Robots-Tag: noindex, follow` | `applySecurityHeaders` (`web/proxy.ts`) |
| Hero & reveal GSAP tweens | Defensive non-empty DOM element list | `hero-slider.tsx`, `haramain-reveal.tsx`, `marketing-client-islands.tsx` |

### Security, AuthZ, Zod & SAR-Redaction Check

- Zero auth changes; zero wholesale SAR exposure (`CONST-SEO-03`); zero fabricated ratings/reviews (`OD-10`); zero secrets logged or committed during Trigger.dev DB cutover.

### UI & Design Direction

- Preserves single locked Haramain light theme (`DESIGN.md`), `0` `sloplint` violations, zero visual regressions on `/` hero or facet pages.

### Configuration Required

- Trigger.dev Cloud Production `DATABASE_URL` and `DATABASE_URL_POOLED` rotated as secrets from legacy Neon (`ep-bitter-shape-beopuq2q*.neon.tech`) to live Aiven PostgreSQL (`pg-92acc47-alramlahtravels-ac40.f.aivencloud.com:11487/defaultdb`), followed by production deploy **`v20261215.1`** (`nu8psem7`, verified live `COMPLETED` cron run `run_06h7j1tm6bp8a5jhuqeomq0ca2`) and resolution of Sentry `JAVASCRIPT-NEXTJS-2`–`7`.

---

## Build Plan

- [x] **Task 1**: Add slug-parsed `308` fallback for purged ephemeral flights & retired legacy slugs in `web/lib/seo/package-redirects.ts` — satisfies **AC-1**
- [x] **Task 2**: Harden `hotel-canonical.ts` & `hotel-spokes.ts` compound/suffix normalization + run atomic transactional production recovery for all 17 real GSC hotel `404`s — satisfies **AC-2**
- [x] **Task 3**: Fix `buildProductJsonLd()` in `web/components/seo/umrah-facet-spoke-view.tsx` (`Service` when `!hasValidOffer`) and update `proxy.ts` query-param `X-Robots-Tag` to `noindex, follow` — satisfies **AC-3**
- [x] **Task 4**: Guard `gsap.fromTo()` calls in `hero-slider.tsx`, `haramain-reveal.tsx`, and `marketing-client-islands.tsx` against null/empty targets — satisfies **AC-4**
- [x] **Task 5**: Write Beta regression suite `slice-71-gsc-404-recovery-and-sentry-guard.test.tsx`, pass all quality gates, deploy to Vercel, verify live URLs, and complete Trigger.dev Production Aiven cutover & `npm run trigger:deploy` — satisfies **AC-1** through **AC-5**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SEO-01`, `CONST-SEO-05` | `web/tests/unit/slice-71-gsc-404-recovery-and-sentry-guard.test.tsx` | `npm test` |
| **AC-2** | `CONST-SEO-02`, `OD-10` | `web/tests/unit/slice-71-gsc-404-recovery-and-sentry-guard.test.tsx` | `npm test` + live HTTP probe |
| **AC-3** | `CONST-SEO-04`, `OD-10` | `web/tests/unit/slice-71-gsc-404-recovery-and-sentry-guard.test.tsx` | `npm test` + live HTML check |
| **AC-4** | `CONST-UI-01`, `CONST-SEC-04` | `web/tests/unit/slice-71-gsc-404-recovery-and-sentry-guard.test.tsx` | `npm test` + `npm run ui:lint` |
| **AC-5** | `CONST-SEC-08` | Trigger.dev `list_runs` + Sentry `search_issues` | Live prod cron run `COMPLETED` |

**Release Gates Required**:

- `npm run cdd:check` (`9/9 PASS`)
- `npm run ui:lint` (`0` violations)
- `npx eslint` on all touched files (`0` errors)
- `npx next typegen && npm run typecheck` (`0` errors)
- `npx vitest run` on Slice 71 and related SEO/proxy suites (`100% PASS`)

---

## Context, Options Considered & Consequences

### Context

Live probing of all 218 pages receiving GSC impressions revealed 63 real `404`s (44 purged ephemeral flights, 2 retired demo packages, and 17 real Makkah/Madinah hotels including two Position #1 pages), an active Rich Results `FAIL` error on empty facets, a real client GSAP crash on `/`, and 100% failure across all 5 Trigger.dev Cloud Production crons due to Neon quota exhaustion.

### Options Considered

1. **Option 1 (Chosen)**: Recover all 63 real `404`s cleanly (`308` redirects + verified canonical hotels), switch offerless facets from `Product` to `Service` JSON-LD, harden GSAP DOM guards, and cut Trigger.dev over to Aiven PostgreSQL.
   - _Pros_: Recovers Page 1 equity immediately, clears GSC Rich Results errors, and restores zero-error Sentry + Trigger.dev health with zero schema migrations.
   - _Cons_: Adds 9 verified hotel rows to maintain in `/admin/catalog`.
2. **Option 2**: Leave missing ephemeral flights and unmatched hotels as `404` to drop out of Google naturally.
   - _Pros_: Zero code or DB work.
   - _Cons_: Throws away active Position #1–#10 search rankings, real pilgrim clicks, and inbound equity.

### Rationale

Option 1 preserves every hard-won ranking signal while keeping junk placeholders as clean `404`s and restoring Trigger.dev + Sentry reliability.

### Consequences

- **Positive**: `0` broken real `404`s across all 218 GSC-indexed pages, `0` GSC Rich Results `FAIL` errors, and `0` recurring Sentry production errors.
- **Negative / Tradeoffs**: Legacy alias redirects remain live indefinitely in `hotel_aliases` and `package-redirects.ts`.
- **Neutral**: Zero database schema changes.
