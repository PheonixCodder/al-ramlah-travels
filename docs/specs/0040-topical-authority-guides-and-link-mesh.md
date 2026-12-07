# 0040. Topical Authority /guides Hub, 15 Seeded Lahore/Pakistan Umrah Guides & Internal Link Mesh

**Date**: 2026-12-07
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #64
**Constitutional Invariants**: `CONST-SEO-01`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SEO-04`, `CONST-UI-01`, `CONST-UI-03`, `CONST-UI-04`
**Owned Paths (Touch Boundary)**:

- `web/lib/seo/guides-catalog.ts`
- `web/components/seo/{guides-hub-view,guide-article-view,related-guides-strip}.tsx`
- `web/app/(public)/guides/page.tsx`, `web/app/(public)/guides/[slug]/{page,opengraph-image}.tsx`
- `web/components/layout/{public-header,public-footer}.tsx`, `web/public/llms.txt`, `web/app/sitemap.ts`
- `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx`
  **UI Surface Mode**: Read (Editorial Pilgrim Guides)

---

## Summary

Slice 60 establishes Al Ramlah Travels' editorial topical authority & AI Overview (`GEO`) citation cluster at `/guides` and `/guides/[slug]`, seeded with 15 deeply structured Lahore, Pakistan, and Diaspora Umrah guides in Haramain `Read` mode with `Article` + `FAQPage` + `BreadcrumbList` JSON-LD, `<ArabicText>`, live DB PKR price callouts, `1200×630` article OG cards, `llms.txt` discovery, and bidirectional spoke ↔ guide contextual internal links.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As a Pakistani or overseas diaspora pilgrim planning Umrah, I want authoritative step-by-step guides (15-day Lahore cost breakdown, Saudi Visa Bio app biometrics, Nusuk Rawdah permits, elderly wheelchair logistics, infant bed/seat rules, airborne Miqat) with live PKR rate references.
- As an SEO Strategist, I want 15 non-cannibalizing pillar articles funneling contextual internal links into `/umrah-packages/from-lahore/15-days`, `/umrah-packages/from-[city]`, `/umrah-visa`, and `/custom-umrah`, while maximizing AI Overview & ChatGPT/Gemini citations.

**Acceptance criteria**:

- **AC-1**: `lib/seo/guides-catalog.ts` shall define 15 distinct, non-cannibalizing Umrah authority guides (`>= 800–1,200+` words of structured domain guidance each, `>= 50%` pairwise 4-gram Jaccard uniqueness, verified `OD-10`-honest regulatory guidance, Arabic terms rendered via `<ArabicText lang="ar" dir="rtl">`, 3–4 visible FAQs, and 3–5 contextual internal links to commercial spokes).
- **AC-2**: `app/(public)/guides/page.tsx` and `app/(public)/guides/[slug]/page.tsx` (`dynamicParams = false`, `revalidate = 3600`) shall render in Haramain `Read` mode with `50–60c` `<title>`, `150–160c` description, `ogType: "article"`, `1200×630` `opengraph-image.tsx`, live DB PKR package/visa starting-rate snapshot sidebar, and `Article` + `FAQPage` (1:1 DOM parity) + trailing `BreadcrumbList` JSON-LD.
- **AC-3**: `public-header.tsx`, `public-footer.tsx`, `app/sitemap.ts`, `public/llms.txt`, and `<RelatedGuidesStrip />` on commercial hubs (`/umrah-packages/from-[city]`, `/umrah-visa`, `/hotels/[city]`, `/ziyarat`) shall link seamlessly into `/guides` and `/guides/[slug]` with zero orphan routes and zero `www.` or `/admin` links (`GB-06`).

---

## Decision & Implementation Skills

**Chosen option**: Static/ISR TypeScript-Backed `Read`-Mode Editorial Cluster with Live DB Rate Snapshot Sidebar

**Implementation skills**:

- `scope` · `architect` · `develop` · `seo-cluster` · `seo-content` · `seo-geo` · `impeccable` · `hallmark` · `test` · `sync`

---

## Feature Design & Value Sourcing

### Value Sourcing

| Action / Surface                | Value Produced / Displayed                          | Authoritative Source                                              |
| :------------------------------ | :-------------------------------------------------- | :---------------------------------------------------------------- |
| Live PKR Rate Snapshot in guide | Lowest active Lahore/Pakistan package & visa PKR    | `getPublicVisaRates()` & `queryPublicUmrahFlightBoard()` (`1h`)   |
| Guide body, FAQs & spoke links  | Structured editorial sections, tables & `<Link>`s   | `UMRAH_AUTHORITY_GUIDES` in `lib/seo/guides-catalog.ts`           |

### Security, AuthZ, Zod & SAR-Redaction Check

- **Zero Wholesale SAR & `OD-10` Honesty**: Live sidebar reads only retail PKR DTOs; guide prose makes zero unverified license or guarantee claims (`OD-10`) and respects `CONST-DOM-01`..`09` domain invariants (e.g. Makkah → `JED`, `<= 30d` vs `31–90d` visa tiers, infant `0`-bed/`0`-seat math, `Visa Only` Nusuk BRN rule).

### UI & Design Direction

- **Surface Mode**: `Read` (`DESIGN.md` — `68ch` optimal reading measure, `Instrument Serif` display headings, `Plus Jakarta Sans` body, sticky TOC, Warm Ivory `#FAF7F0` & Alabaster `#F4EFE4` cards, zero `sloplint` violations).

---

## Build Plan

- [x] **Task 1**: Author `lib/seo/guides-catalog.ts` with 15 comprehensive Lahore/Pakistan/Diaspora Umrah guides, category filters, and spoke cross-link mappings — satisfies **AC-1**
- [x] **Task 2**: Build `GuidesHubView`, `GuideArticleView`, `RelatedGuidesStrip`, `app/(public)/guides/page.tsx`, `app/(public)/guides/[slug]/page.tsx`, and `app/(public)/guides/[slug]/opengraph-image.tsx` — satisfies **AC-2**
- [x] **Task 3**: Wire `/guides` into `public-header.tsx`, `public-footer.tsx`, `public/llms.txt`, `app/sitemap.ts`, and mount `<RelatedGuidesStrip />` on key spokes — satisfies **AC-3**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule            | Automated Test / E2E Path (`covers: AC-N`)                 | Verification Gate |
| :-------- | :----------------------------- | :--------------------------------------------------------- | :---------------- |
| **AC-1**  | `CONST-SEO-02`, `CONST-UI-03`  | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |
| **AC-2**  | `CONST-SEO-01`, `CONST-SEO-04` | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm run ui:lint` |
| **AC-3**  | `CONST-SEO-01`, `CONST-SEO-03` | `web/tests/seo/gate-b-seo-invariants.test.ts`              | `npm test`        |

---

## Context, Options Considered & Consequences

### Context

Top-10 Pakistan Umrah competitors (`umrah-packages.pk`, `umrahpackagesprice.pk`) capture informational & comparison queries and AI Overview citations via editorial guide clusters that push internal link authority into commercial Lahore package pages.

### Options Considered

1. **Option 1 — Typed ISR `Read`-Mode `/guides` Cluster + Live PKR Rate Sidebar**:
   - _Pros_: Instant `1h` SSG/ISR speed, deterministic `Gate B` / `sloplint` verification, live DB PKR prices never go stale, and rich `Article` + `FAQPage` schema.
   - _Cons_: New articles ship via version-controlled catalog entries until a full WYSIWYG blog editor is needed.
2. **Option 2 — Unseeded Empty DB Blog Table**:
   - _Pros_: Editable in Admin.
   - _Cons_: Ships 0 indexed authority pages on deploy and produces zero immediate SERP/link impact.

### Rationale

Option 1 ships 16 high-value indexable authority URLs (`/guides` + 15 guides) immediately on deploy with live DB rate integration.

### Consequences

- **Positive**: Strong E-E-A-T, AI citation passages (`llms.txt`), and 60+ new contextual internal links pointing into commercial Umrah spokes.
- **Negative / Tradeoffs**: None.
- **Neutral**: Zero database schema changes required.
