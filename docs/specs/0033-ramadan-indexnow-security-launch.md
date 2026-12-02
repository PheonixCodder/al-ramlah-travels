# 0033. Ramadan 2027 Spoke, IndexNow Automation, Security Audit & Local Launch Verification

**Date**: 2026-12-02
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Launch Growth & Hardening Slice (Post Spec 0032)
**Constitutional Invariants**: `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SEO-04`, `CONST-SEO-05`, `CONST-SEC-01`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-08`, `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`, `CONST-DOM-09`
**Owned Paths (Touch Boundary)**:
- `web/app/(public)/ramadan-umrah-2027/**`
- `web/app/(public)/umrah-packages/page.tsx`
- `web/components/layout/public-footer.tsx`
- `web/components/seo/ramadan-2027-data.ts`
- `web/components/seo/ramadan-2027-view.tsx`
- `web/lib/seo/indexnow.ts`
- `web/lib/seo/revalidate-public.ts`
- `web/public/4e9a7c21d6b84f13a0e5c8d2f7b41963.txt`
- `web/app/sitemap.ts`
- `web/public/llms.txt`
- `web/docs/audit/SECURITY_AND_LOCAL_LAUNCH_REPORT.md`
- `web/tests/seo/gate-b-seo-invariants.test.ts`
- `web/tests/unit/public-storefront-alignment.test.ts`
- `web/tests/unit/ramadan-and-indexnow.test.ts`
**UI Surface Mode**: Persuade

---

## Summary

This spec covers four production launch upgrades for `alramlahtravels.com`. First, we add a dedicated `/ramadan-umrah-2027` seasonal landing page built with `PublicPageHero` and the Light Sanctuary package card layout adapted from `/umrah-packages`, backed by live PostgreSQL packages, First Ashra versus Last 10 Days comparison tiers, and a Confirmed Hotel Pledge. Second, we wire IndexNow with a static verification key file and non blocking automatic pings scheduled via `after()` inside `revalidatePublicSeoPaths()` so Bing, ChatGPT Search, and Copilot index catalog changes right away without risking preview pings or Serverless early termination. Third, we run a read only security and bug hunt pass over API routes and Server Actions, plus a Lahore Cantt local SEO playbook and non destructive live funnel verification, recorded in `web/docs/audit/SECURITY_AND_LOCAL_LAUNCH_REPORT.md`.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim, I want a dedicated Ramadan 2027 Umrah page showing live confirmed packages, Ashra timing options, and hotel distance honesty so that I can reserve Early Ramadan or Last 10 Days I'tikaf slots with confidence.
- As a Super Admin, I want Bing and ChatGPT Search to receive instant IndexNow notifications whenever I publish or update packages, group tickets, or seasonal pages so that new inventory is indexed within hours.
- As a Super Admin, I want a verified read only security audit, Lahore Cantt local SEO playbook, and live funnel check before scaling traffic so that pilgrim PII, admin routes, and WhatsApp/email inquiries operate safely.

**Acceptance criteria**:
- **AC-1**: When a visitor loads `/ramadan-umrah-2027`, the system shall render a Light Sanctuary `Persuade` page featuring `PublicPageHero`, live active packages from `getPublicGroupPackagesSummary()` filtered by `/ramadan/i` on `slug` or `title` (if fewer than `2` match, append top featured active packages deduplicated by `id`, sorted by `isFeatured DESC, sortOrder ASC`, capped at `6` cards total, and tagged `"Customizable for Ramadan 2027"`; if `0` active packages exist, render a graceful WhatsApp concierge empty state), a First Ashra / Second Ashra / Last 10 Days I'tikaf comparison table, a Confirmed Hotel & Direct Flight Pledge, and 1:1 DOM to `FAQPage` + `BreadcrumbList` (`Home -> Umrah Packages -> Ramadan 2027`) JSON-LD parity.
- **AC-2**: While rendering `/ramadan-umrah-2027`, the system shall satisfy all Gate B SEO invariants: unique `50` to `60` character title (`"Ramadan 2027 Umrah Packages Pakistan | Al Ramlah Travels"`, `56` chars), `150` to `160` character description (`"Book confirmed Ramadan 2027 Umrah packages from Lahore, Karachi & Islamabad for 1st Ashra and Last 10 Days I'tikaf with Haramain hotels & e-visa in PKR."`, `152` chars), self referencing apex canonical `https://alramlahtravels.com/ramadan-umrah-2027`, `1200x630` `og:image` (`${CANONICAL_ORIGIN}/opengraph-image` via `buildPublicMetadata`), zero wholesale `*Sar` or vendor net leakage (`CONST-SEO-03`), zero `AggregateRating` or `Review`, and zero Hallmark `sloplint` FAIL, REFLEX, or WARN items.
- **AC-3**: When `sitemap.ts`, `llms.txt`, `revalidate-public.ts`, `/umrah-packages`, and `PublicFooter` execute, the system shall include `/ramadan-umrah-2027` in `sitemap.xml` (`priority: 0.92`, `changeFrequency: "daily"`, bringing the evergreen sitemap to `64` URLs), list `/ramadan-umrah-2027` in `public/llms.txt`, add `/ramadan-umrah-2027` to `PUBLIC_SEO_PATHS` (`22` to `23` entries), update Gate B route patterns (`21` to `22`), and render contextual inbound links to `/ramadan-umrah-2027` from `/umrah-packages` and `PublicFooter`.
- **AC-4**: When `revalidatePublicSeoPaths(extraPathsOrSlugs)` runs in production (`NODE_ENV === "production"` AND `(!process.env.VERCEL || process.env.VERCEL_ENV === "production")` AND `process.env.INDEXNOW_KEY` set), the system shall schedule `notifyIndexNow(urls)` via `after()` from `next/server` (wrapped in `try/catch` so non request callers and Vitest stay safe), filtering out `/sitemap.xml` and dynamic bracket patterns, deduplicating and capping at `100` URLs, sending `POST https://api.indexnow.org/indexnow` with a `3000ms` abort timeout, never throwing to callers, and performing zero network calls in local dev, Vercel Preview, `next build`, or Vitest (`CONST-SEC-08`).
- **AC-5**: When `web/public/4e9a7c21d6b84f13a0e5c8d2f7b41963.txt` is deployed and the one time CLI submission runs via `py -3.14 .agents/skills/seo/scripts/runtime.py run indexnow_submit.py` for all `64` evergreen `sitemap.xml` URLs, `https://alramlahtravels.com/4e9a7c21d6b84f13a0e5c8d2f7b41963.txt` shall return HTTP `200` with the exact 32 character hex key and IndexNow shall return HTTP `200` or `202`.
- **AC-6**: When the read only security and bug hunt pass scans `web/app/api/**` and `web/app/actions/**` using `security-audit-skill` and `Claude-BugHunter` patterns (checking AuthN/AuthZ, Zod validation, PII/SAR redaction, rate limiting, SSRF, and concurrency), the system shall record every finding by severity (`Critical`, `High`, `Medium`, `Low`) in `web/docs/audit/SECURITY_AND_LOCAL_LAUNCH_REPORT.md`; any High or Critical finding opens a targeted follow up remediation slice with regression tests before scaling traffic.
- **AC-7**: When the local SEO and non destructive live funnel verification runs, `web/docs/audit/SECURITY_AND_LOCAL_LAUNCH_REPORT.md` shall include a complete `Askari 10, Lahore Cantt` Google Business Profile playbook (primary/secondary categories, NAP parity from `company-info.ts`, weekly GBP post cadence, photo checklist) and verify live HTTP `200` responses, valid `wa.me` prefill URLs, and `/track` lookup UI across `/api/health`, `/ramadan-umrah-2027`, `/hajj-2027`, `/umrah-visa`, `/track`, and `/group-tickets` without inserting synthetic rows into production Neon.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 (Zero Schema Migration Ramadan Spoke + `after()` Production Gated IndexNow + Read Only Audit & Local Playbook)

We reuse `group_packages` via `getPublicGroupPackagesSummary()` with zero Drizzle schema migrations, compose `/ramadan-umrah-2027` with `PublicPageHero` and the Light Sanctuary package card layout, schedule IndexNow via `after()` inside `revalidatePublicSeoPaths()` gated to Vercel Production, and keep Spec 0033's security audit strictly read only so any High/Critical remediation gets its own clean scoped commit.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`)
- `impeccable` (`web/.agents/skills/impeccable/SKILL.md`) · `hallmark` (`web/.agents/skills/hallmark/SKILL.md`) · `seo-local` (`web/.agents/skills/seo-local/SKILL.md`) · `seo-technical` (`web/.agents/skills/seo-technical/SKILL.md`) · `security-audit-skill` (`services/security-audit-skill/`) · `Claude-BugHunter` (`services/Claude-BugHunter/`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
No schema changes required. `/ramadan-umrah-2027` reads existing `group_packages` through `getPublicGroupPackagesSummary()` (which already omits wholesale SAR and vendor net columns) and `getCachedCompanyInfo()` for NAP and WhatsApp concierge numbers.

### State Transitions
N/A (public ISR read surface plus non blocking `after()` IndexNow ping inside existing `revalidatePublicSeoPaths()`).

### API Surface (Server Actions & Route Handlers)
| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/ramadan-umrah-2027` | GET (ISR `1800s`) | Public | N/A | None | Server rendered HTML + `BreadcrumbList` + `FAQPage` JSON-LD | Graceful empty concierge fallback if DB unavailable |
| `/4e9a7c21d6b84f13a0e5c8d2f7b41963.txt` | GET (Static) | Public | N/A | None | Plain text 32 char hex key | `404` if file missing |
| `notifyIndexNow(paths)` | Internal helper (`web/lib/seo/indexnow.ts`) | Server only (scheduled via `after()` in `revalidatePublicSeoPaths`) | Apex URL + non sitemap / non bracket path filter | `string[]` (deduped, capped at `100`) | `Promise<void>` (swallows errors, logs redacted warning) | Never throws to caller |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `/ramadan-umrah-2027` metadata & OG | Title (`56c`), description (`152c`), canonical, `og:image` (`1200x630`) | `buildPublicMetadata()` in `web/lib/seo/metadata.ts` (defaults `ogImage` to `${CANONICAL_ORIGIN}/opengraph-image`) |
| `/ramadan-umrah-2027` live package cards | Package title, nights, hotels, PKR quad/triple/double pricing | `getPublicGroupPackagesSummary()` filtered by `/ramadan/i` on `slug`/`title`; if `< 2` matches, append featured active packages deduped by `id`, sorted `isFeatured DESC, sortOrder ASC`, capped at `6`, labeled `"Customizable for Ramadan 2027"` |
| `/ramadan-umrah-2027` Ashra & I'tikaf table | Columns: `Window`, `Indicative Hijri Dates (Moon Sighting Subject)`, `Crowd & Permit Profile`, `Booking Window`, `Best Fit` | Curated static data in `web/components/seo/ramadan-2027-data.ts` (explicitly noting Gregorian dates depend on moon sighting; zero invented live prices) |
| `/ramadan-umrah-2027` Confirmed Hotel Pledge | 4 concrete commitments: confirmed hotel name before payment, verified Haram distance / shuttle terms, direct vs connecting airline disclosed upfront, official Nusuk BRN & e-visa tracking | Curated agency policy in `web/components/seo/ramadan-2027-data.ts` aligned with `OD-10` |
| `/ramadan-umrah-2027` FAQs (`6` items) | 1st Ashra vs Last 10 Days timing, I'tikaf & Nusuk Rawdah permits, booking lock in window, walking vs shuttle hotels in Ramadan, Confirmed Hotel Pledge, custom family dates | `RAMADAN_2027_FAQS` in `web/components/seo/ramadan-2027-data.ts` rendered verbatim in `<FaqAccordionClient />` (`keepMounted`) and `buildFaqPageJsonLd()` |
| `/ramadan-umrah-2027` WhatsApp CTA & phone | `wa.me` deep link with prefill `"Assalamu Alaikum Al Ramlah Travels, I would like a confirmed Ramadan 2027 Umrah package quote from Pakistan."` | `getCachedCompanyInfo()` + `toWaMeUrl()` (`web/lib/phone.ts`) |
| `notifyIndexNow(paths)` | `host`, `key`, `keyLocation`, `urlList` (only concrete changed/hub public URLs, excluding `/sitemap.xml` and `[slug]`) | `CANONICAL_ORIGIN` + `process.env.INDEXNOW_KEY` + normalized paths passed into `revalidatePublicSeoPaths()` |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: `/ramadan-umrah-2027` and `/4e9a7c21d6b84f13a0e5c8d2f7b41963.txt` are public read surfaces. `notifyIndexNow()` is only invoked from `revalidatePublicSeoPaths()` after admin mutations pass `requireAdmin()` / `requireSuperAdmin()`.
- **Input & XSS/SSRF Hygiene**: All JSON-LD passes through `serializeJsonLd()`. `notifyIndexNow()` posts only to hardcoded `https://api.indexnow.org/indexnow` with URLs validated against `CANONICAL_ORIGIN` (zero SSRF surface).
- **Wholesale Cost & PII Redaction**: `getPublicGroupPackagesSummary()` strips all `*Sar` and `net*Pkr` columns (`CONST-SEO-03`, `CONST-SEC-04`). Live smoke checks are strictly `GET` read only (`CONST-SEC-08`).

### UI & Design Direction
- **Surface Mode**: `Persuade` (`../../DESIGN.md`, `../../PRODUCT.md`) using `PublicPageHero` (`surfaceMode="persuade"`) plus Light Sanctuary package cards adapted from `/umrah-packages` and semantic `<Table>` for Ashra comparison.
- **Theme & Token Discipline**: Single locked Light Sanctuary palette (`bg-background`, `bg-card`, `bg-surface`, `text-primary`, `text-muted-foreground`, `text-gold-text`, `border-border`), `@base-ui/react` `render` prop (zero `asChild`), `<ArabicText lang="ar" dir="rtl">`, `tabular-nums` for PKR and nights.
- **Responsive & Slop Gates**: Mobile `375x812` check, `0` `sloplint` FAIL / REFLEX / WARN items.

### Configuration Required
- `INDEXNOW_KEY`: `4e9a7c21d6b84f13a0e5c8d2f7b41963` (matching `web/public/4e9a7c21d6b84f13a0e5c8d2f7b41963.txt`). Add to Vercel Production Environment Variables to enable automatic runtime pings; CLI submission via `web/.agents/skills/seo/scripts/indexnow_submit.py` works immediately once the static file is live.

---

## Build Plan

- [ ] **Task 1**: Create `web/lib/seo/indexnow.ts` (`notifyIndexNow` with `3000ms` abort timeout, production + `VERCEL_ENV` guard, `/sitemap.xml` and `[slug]` exclusion, dedup/100 cap), add `web/public/4e9a7c21d6b84f13a0e5c8d2f7b41963.txt`, and schedule `notifyIndexNow(resolvedUrls)` via `after()` (in `try/catch`) inside `revalidatePublicSeoPaths()` in `web/lib/seo/revalidate-public.ts` — satisfies **AC-4**, **AC-5**.
- [ ] **Task 2**: Create `web/components/seo/ramadan-2027-data.ts`, `web/components/seo/ramadan-2027-view.tsx`, and `web/app/(public)/ramadan-umrah-2027/page.tsx` using `PublicPageHero`, live `getPublicGroupPackagesSummary()` Ramadan + featured fallback cards, Ashra / I'tikaf table, Confirmed Hotel Pledge, and 1:1 `FAQPage` + `BreadcrumbList` JSON-LD — satisfies **AC-1**, **AC-2**.
- [ ] **Task 3**: Wire `/ramadan-umrah-2027` into `web/app/sitemap.ts` (`priority: 0.92`, `daily`), `web/public/llms.txt`, `PUBLIC_SEO_PATHS` in `web/lib/seo/revalidate-public.ts`, and contextual inbound `<Link>` anchors in `web/app/(public)/umrah-packages/page.tsx` and `web/components/layout/public-footer.tsx` — satisfies **AC-3**.
- [ ] **Task 4**: Run read only security and bug hunt pass (`security-audit-skill` + `Claude-BugHunter`) across `web/app/api/**` and `web/app/actions/**`, run `seo-local` Lahore Cantt GBP playbook + non destructive live `GET` smoke checks across the 6 named URLs, and write `web/docs/audit/SECURITY_AND_LOCAL_LAUNCH_REPORT.md` — satisfies **AC-6**, **AC-7**.
- [ ] **Task 5**: Add `web/tests/unit/ramadan-and-indexnow.test.ts` and update `web/tests/seo/gate-b-seo-invariants.test.ts` (`21 -> 22` routes) + `web/tests/unit/public-storefront-alignment.test.ts`, run all release gates (`cdd:check`, `ui:lint`, `typecheck`, `lint`, Vitest, `npm run build`), push live, submit all `64` URLs via `web/.agents/skills/seo/scripts/indexnow_submit.py`, and run `web/.agents/skills/seo/scripts/drift_compare.py` — satisfies **AC-1** through **AC-7**.

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1, AC-2** | `CONST-SEO-01..05`, `CONST-UI-01..05` | `web/tests/unit/ramadan-and-indexnow.test.ts`, `web/tests/seo/gate-b-seo-invariants.test.ts` | `npm test` + `npm run ui:lint` |
| **AC-3** | `CONST-SEO-02`, `CONST-SEO-05` | `web/tests/seo/gate-b-seo-invariants.test.ts`, `web/tests/unit/public-storefront-alignment.test.ts` | `npm test` + live `/sitemap.xml` & `/llms.txt` check |
| **AC-4, AC-5** | `CONST-SEC-08`, `CONST-SEO-01` | `web/tests/unit/ramadan-and-indexnow.test.ts` | `npm test` + live `indexnow_submit.py` HTTP `200`/`202` |
| **AC-6, AC-7** | `CONST-SEC-01..04`, `CONST-SEC-08` | `web/docs/audit/SECURITY_AND_LOCAL_LAUNCH_REPORT.md` | Audit sign off + live HTTP `200` smoke check |

**Release Gates Required**:
- `npx next typegen && npm run typecheck`
- `npm run lint` (`0` errors)
- `npm run ui:lint` (`0` FAIL, `0` REFLEX, `0` WARN on all new/modified views)
- `npx vitest run tests/unit/ramadan-and-indexnow.test.ts tests/seo/gate-b-seo-invariants.test.ts tests/unit/public-storefront-alignment.test.ts`
- `npm run build`
- `npm run cdd:check` (`7/7` gates)

---

## Context, Options Considered & Consequences

### Context
With `alramlahtravels.com` scoring `94 / 100` (Grade A) and both Google Search Console and Bing Webmaster Tools connected, the highest ROI growth levers are capturing the December to January Ramadan 2027 booking wave, accelerating Bing and ChatGPT Search discovery with IndexNow, and verifying API security and local Lahore Cantt conversion funnels before scaling traffic.

### Options Considered
1. **Option 1 (Chosen)**: Dedicated `/ramadan-umrah-2027` spoke reusing `getPublicGroupPackagesSummary()` (zero schema migration), static IndexNow key + `after()` production gated automatic pings inside `revalidatePublicSeoPaths()`, and read only security + local SEO audit writing to `SECURITY_AND_LOCAL_LAUNCH_REPORT.md`.
2. **Option 2 (Rejected)**: Add an `isRamadan` DB migration and manual only IndexNow CLI. Rejected because it adds migration overhead for a seasonal filter we can derive cleanly from existing titles/slugs and leaves Bing indexing manual after future catalog updates.

### Consequences
- **Positive**: Zero database migrations, safe Vercel Serverless IndexNow pings that never fire from previews or tests, dedicated Ramadan 2027 commercial ranking surface, and verified security posture before scaling marketing.
- **Tradeoff**: `INDEXNOW_KEY=4e9a7c21d6b84f13a0e5c8d2f7b41963` must be added to Vercel Production Environment Variables for automatic runtime pings to activate (the static key file and CLI submission work immediately either way).
