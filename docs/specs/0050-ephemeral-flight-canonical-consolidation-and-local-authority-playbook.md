# 0050. Ephemeral Flight Canonical Consolidation and Al Ramlah Local Authority Playbook

**Date**: 2026-12-12
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #74
**Constitutional Invariants**: `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-UI-01`, `CONST-UI-03`, `OD-10`, `OD-12`
**Owned Paths (Touch Boundary)**:

- `web/lib/seo/{slugs,package-redirects,public-queries,google-review-qr}.ts`
- `web/app/(public)/umrah-packages/[slug]/page.tsx`
- `web/components/public/umrah/umrah-flight-board.tsx`
- `web/components/seo/{hotel-detail-spoke-view,ramadan-2027-view,umrah-package-comparison-table}.tsx`
- `web/components/admin/settings/local-authority-kit-card.tsx`
- `web/docs/audit/runbooks/RB-13-gbp-citations-and-backlinks-playbook.md`
- `web/tests/unit/{slice-70-ephemeral-flight-consolidation-and-local-playbook,slices-58-61-seo-serp-and-social,slice-62-google-reviews-and-local-authority}.test.tsx`
**UI Surface Mode**: Persuade, Read, and Operate (`app/(public)/umrah-packages/[slug]/page.tsx` and `/admin/settings`)

---

## Summary

Live Google Search Console data showed commercial Umrah queries such as "15 days umrah package from lahore" splitting across multiple short lived date hash flight pages instead of concentrating on permanent city and duration pages like `/umrah-packages/from-lahore/15-days`. This slice marks active upcoming ephemeral date hash flight pages `noindex, follow` with a self canonical tag, adds `rel="nofollow"` on public card links to ephemeral flight slugs, upgrades flight detail breadcrumbs to link up to the matching city and duration hub, excludes ephemeral slugs from static prerendering, and ships permanent runbook `RB-13` plus an expanded 20 directory Pakistan NAP and 0 to 50 Google reviews checklist in `/admin/settings`.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As a Search and Growth Owner reviewing Google Search Console, I want active ephemeral vendor date hash flight pages kept out of Google's index while staying `200 OK` and passing link equity up to `/umrah-packages/from-<city>/<duration>`, so permanent city and duration spokes earn every commercial ranking signal.
- As a pilgrim opening a shared link for a live departure date, I want the flight detail page to load normally (`200 OK`) with clear breadcrumb links to the city and duration hub, and I want expired departure links to redirect cleanly (`308`) to the matching evergreen hub.
- As a `super_admin` growing Al Ramlah Travels' Askari 10 Lahore Map Pack visibility from under 10 Google reviews to 50+, I want a tailored operational runbook (`RB-13`) and an expanded 20 directory Pakistan NAP and UTM growth checklist inside `/admin/settings`.

**Acceptance criteria**:

- **AC-1**: `buildCanonicalPackageIndexResolution` and `resolveUmrahPackageSeoIndexing` (`web/lib/seo/public-queries.ts`) shall resolve every active upcoming priced ephemeral date hash slug (`isEphemeralDateHashPackageSlug(slug) === true`) to `noIndex: true`, `followLinks: true`, `isCanonicalRepresentative: false`, self referential `canonicalPath: "/umrah-packages/<slug>"`, and `evergreenHubPath` pointing to `/umrah-packages/from-<city>/<duration>` (or `/umrah-packages/from-<city>` / `/umrah-packages`), while excluding ephemeral slugs from `indexable`. Non ephemeral curated or manual packages shall remain `noIndex: false`, `followLinks: true`, `isCanonicalRepresentative: true`, and present in `indexable`; expired or deactivated ephemeral packages shall continue resolving `expiredRedirectPath` for `308` permanent redirect with zero `noindex` header.
- **AC-2**: `app/(public)/umrah-packages/[slug]/page.tsx` shall exclude ephemeral date hash slugs from `generateStaticParams()`, emit `robots: { index: false, follow: true, googleBot: { index: false, follow: true } }` with self canonical URL in `generateMetadata()` for active priced ephemeral flights (keeping `follow: false` for unpriced drafts), render followed 5 level `PublicBreadcrumbs` (`Home` -> `Umrah Packages` -> `From <City>` -> `<Duration> Packages` -> `<Flight Title>`) when a gateway city and duration bucket resolve, and render a prominent followed link to the matching evergreen spoke in the related gateways navigation.
- **AC-3**: Public components rendering links to `/umrah-packages/${slug}` (`umrah-flight-board.tsx`, `hotel-detail-spoke-view.tsx`, `ramadan-2027-view.tsx`, `umrah-package-comparison-table.tsx`) shall attach `rel="nofollow"` whenever `isEphemeralDateHashPackageSlug(slug)` is `true` (imported from zero DB `lib/seo/slugs.ts`), while keeping links to non ephemeral curated packages, `/umrah-packages/from-<city>`, `/umrah-packages/from-<city>/<duration>`, and `/hotels/<city>/<slug>` strictly followed.
- **AC-4**: `web/docs/audit/runbooks/RB-13-gbp-citations-and-backlinks-playbook.md` shall document the complete four phase Al Ramlah Travels local authority workflow locked to verified Askari 10 Lahore HQ NAP (`Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt`, `54810`, `+92 327 4029701`, `placeid=ChIJMSIefoEPGTkRVNq64NmWRjE`), covering `/admin/settings` DTS/MORA/NTN publishing, GBP services/products/Q&A with UTM links, the honest 0 to 50 Google reviews ramp (`OD-10` compliant), 20 Pakistan and global NAP directories, and white hat Pakistan backlink sprints.
- **AC-5**: `web/lib/seo/google-review-qr.ts` and `web/components/admin/settings/local-authority-kit-card.tsx` shall expand `PAKISTAN_NAP_CITATION_DIRECTORIES` to `20` verified entries, export `AL_RAMLAH_LOCAL_SEO_GROWTH_CHECKLIST` with UTM tagged evergreen spoke links, render the four phase growth checklist with 1 click UTM copy chips inside `/admin/settings`, and pass `npm run ui:lint` (`0` violations) with zero fabricated ratings (`OD-10`).

---

## Decision & Implementation Skills

**Chosen option**: Option 1 (Self Canonical `noindex, follow` on Active Ephemeral Flights plus `rel="nofollow"` Board Links, Evergreen Breadcrumbs, and `RB-13` / 20 Directory Admin Kit)

Active ephemeral date hash flights stay `200 OK` and bookable for pilgrims, emit `noindex, follow` with a self canonical URL in `generateMetadata()` so expired `308` redirects stay `noindex` free, pass equity upward through followed city and duration breadcrumbs, and pair with `RB-13` plus `/admin/settings` to build off page local authority.

**Implementation skills**:

- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `seo-technical` (`web/.agents/skills/seo-technical/SKILL.md`) · `seo-local` (`web/.agents/skills/seo-local/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No database schema changes or migrations required.

### State Transitions

N/A (stateless SEO metadata resolution and static citation checklist data).

### API Surface (Server Actions & Route Handlers)

No new Server Actions or Route Handlers; modifies public RSC metadata and client display components only.

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| Ephemeral slug predicate | Boolean (`true` for `-YYYY-MM-DD-<hex>` / `-flexible-<hex>` / `-scheduled-<hex>`) | `isEphemeralDateHashPackageSlug` (`web/lib/seo/slugs.ts`) |
| Active ephemeral flight `robots` | `index: false, follow: true` (priced) or `index: false, follow: false` (unpriced) | `resolveUmrahPackageSeoIndexing` (`web/lib/seo/public-queries.ts`) |
| Evergreen city and duration hub path | `/umrah-packages/from-<city>/<duration>` (or `/from-<city>` when Tier 2 facet empty) | `resolveEvergreenSpokeForExpiredPackage` and `resolveEvergreenSpokeWithMatrixCheck` (`web/lib/seo/package-redirects.ts`) |
| 20 directory Pakistan NAP registry | Directory names, regions, submission URLs, and SEO notes | `PAKISTAN_NAP_CITATION_DIRECTORIES` (`web/lib/seo/google-review-qr.ts`) |
| GBP UTM growth checklist | Four phase launch milestones and UTM tagged evergreen spoke URLs | `AL_RAMLAH_LOCAL_SEO_GROWTH_CHECKLIST` (`web/lib/seo/google-review-qr.ts`) + `BRAND_*` (`web/lib/constants/brand.ts`) |

### Security, AuthZ, Zod & SAR-Redaction Check

- **AuthN / AuthZ**: `/admin/settings` remains gated behind `requireSuperAdmin()`; public flight pages remain read only with zero wholesale SAR serialization (`CONST-SEO-03`).
- **Policy Compliance (`OD-10`)**: Zero fabricated star ratings, zero review incentives, zero star gating, and zero unverified license numbers emitted publicly.

### UI & Design Direction

- **Surface Mode**: `Persuade` and `Read` on `/umrah-packages/[slug]`; `Operate` on `/admin/settings` (`LocalAuthorityKitCard`).
- **Theme & Token Discipline**: Single locked light Haramain palette (`#0A3622`, `#FAF7F0`, `--gold-text`), `@base-ui/react` `render` prop, zero raw literal em dashes in JSX, `0` `sloplint` violations.

### Configuration Required

None (no new environment variables or secrets required).

---

## Build Plan

- [x] **Task 1**: Author permanent operational runbook `web/docs/audit/runbooks/RB-13-gbp-citations-and-backlinks-playbook.md` — satisfies **AC-4**
- [x] **Task 2**: Export zero DB `isEphemeralDateHashPackageSlug` from `web/lib/seo/slugs.ts` (re-exported by `package-redirects.ts`), update `buildCanonicalPackageIndexResolution` and `resolveUmrahPackageSeoIndexing` (`web/lib/seo/public-queries.ts`), and upgrade `app/(public)/umrah-packages/[slug]/page.tsx` (`generateStaticParams`, `generateMetadata`, 5 level breadcrumbs, evergreen hub CTA) — satisfies **AC-1**, **AC-2**
- [x] **Task 3**: Attach `rel="nofollow"` on ephemeral flight `<Link>` anchors across `umrah-flight-board.tsx`, `hotel-detail-spoke-view.tsx`, `ramadan-2027-view.tsx`, and `umrah-package-comparison-table.tsx` — satisfies **AC-3**
- [x] **Task 4**: Expand `PAKISTAN_NAP_CITATION_DIRECTORIES` to 20 entries and add `AL_RAMLAH_LOCAL_SEO_GROWTH_CHECKLIST` in `web/lib/seo/google-review-qr.ts`, then surface the expanded registry and 4 phase GBP/backlink checklist with 1 click UTM copy chips in `web/components/admin/settings/local-authority-kit-card.tsx` — satisfies **AC-5**
- [x] **Task 5**: Add regression tests in `slice-70-ephemeral-flight-consolidation-and-local-playbook.test.tsx`, align `slices-58-61-seo-serp-and-social.test.tsx` and `slice-62-google-reviews-and-local-authority.test.tsx`, update `scope.md`, `INDEX.md`, and `AGENTS.md`, and pass all gates — satisfies **AC-1** through **AC-5**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SEO-02`, `CONST-SEO-05` | `web/tests/unit/slice-70-ephemeral-flight-consolidation-and-local-playbook.test.tsx` | `npm test` |
| **AC-2** | `CONST-SEO-01`, `CONST-SEO-04` | `web/tests/unit/slice-70-ephemeral-flight-consolidation-and-local-playbook.test.tsx` | `npm test` + `npm run ui:lint` |
| **AC-3** | `CONST-SEO-01`, `CONST-SEO-05` | `web/tests/unit/slice-70-ephemeral-flight-consolidation-and-local-playbook.test.tsx` | `npm test` |
| **AC-4** | `OD-10`, `OD-12` | `web/tests/unit/slice-70-ephemeral-flight-consolidation-and-local-playbook.test.tsx` | `npm run cdd:check` |
| **AC-5** | `CONST-UI-01`, `OD-10` | `web/tests/unit/slice-62-google-reviews-and-local-authority.test.tsx` | `npm test` + `npm run ui:lint` |

**Release Gates Required**:

- `npm run cdd:check` (`9/9 PASS`)
- `npm run ui:lint` (`0` violations on modified components)
- `npx next typegen && npm run typecheck`
- `npx eslint` on all modified and new files (`0` errors)
- `npx vitest run` on all touched and related SEO unit suites

---

## Context, Options Considered & Consequences

### Context

Google Search Console on `sc-domain:alramlahtravels.com` showed short lived vendor departure pages (`15-day-umrah-lahore-sv-733-2026-12-25-2a0f91`, etc.) splitting commercial Umrah impressions 7 ways while permanent `/umrah-packages/from-lahore/15-days` had zero impressions. Simultaneously, competing against established Pakistani agencies on Page 1 requires a disciplined off page GBP review ramp (0 to 50), exact 20 directory NAP consistency, and white hat local backlinks.

### Options Considered

1. **Option 1 (Chosen)**: Active ephemeral flights serve `200 OK` with `noindex, follow` + self canonical in `generateMetadata()`, expired flights stay `308` redirects with zero `noindex` header, public board links carry `rel="nofollow"` on ephemeral slugs, and breadcrumbs point up to `/from-<city>/<duration>`.
   - _Pros_: Deterministic de indexing without Google overriding soft canonical hints, zero `noindex` + cross canonical conflict, zero `noindex` header on expired `308` redirects, and shareable flight links stay live for pilgrims.
   - _Cons_: Individual date hash URLs no longer appear directly in Google SERPs (desired so permanent city/duration hubs rank cleanly).
2. **Option 2**: Soft cross page `<link rel="canonical">` to `/from-<city>/<duration>` without `noindex`.
   - _Pros_: Minimal change.
   - _Cons_: Google frequently ignores cross page canonical hints when flight dates and hotel lists differ from the hub page, leaving cannibalization unresolved.
3. **Option 3**: Remove standalone ephemeral flight routes and `308` redirect all of them immediately.
   - _Pros_: Eliminates flight detail URLs completely.
   - _Cons_: Breaks direct shareable WhatsApp/consultant flight deep links and forces a full flight matrix drawer rewrite.

### Rationale

Option 1 removes keyword cannibalization deterministically while preserving 100% of pilgrim UX, shareable flight links, and expired `308` equity transfer, and pairs technical consolidation with a repeatable off page local authority engine (`RB-13` + `/admin/settings`).

### Consequences

- **Positive**: Concentrates all commercial Umrah ranking signals onto permanent `/umrah-packages/from-<city>` and `/umrah-packages/from-<city>/<duration>` hubs and equips operations with an actionable GBP, citation, and backlink roadmap.
- **Negative / Tradeoffs**: Existing unit tests expecting an indexed ephemeral representative slug must align to the new evergreen consolidation rule.
- **Neutral**: Zero database schema changes and zero Trigger.dev cron changes.
