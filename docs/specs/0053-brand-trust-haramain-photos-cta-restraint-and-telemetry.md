# 0053. Brand Trust, Accurate Haramain Photos, Petrol Teal Unification, CTA Restraint & Telemetry

**Date**: 2026-12-16
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #77
**Constitutional Invariants**: `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`, `CONST-OMNI-01`, `CONST-OMNI-02`, `CONST-OMNI-04`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-06`, `CONST-SEO-02`, `CONST-SEO-05`
**Owned Paths (Touch Boundary)**:
- `web/public/brand/{makkah-haram,madinah-nabawi,haramain-flights}.webp`
- `web/app/{layout.tsx,globals.css,not-found.tsx,error.tsx,global-error.tsx}`
- `web/app/(public)/{page,about/page,contact/page,track/page,terms/page,privacy/page,refund-policy/page,cancellation-charges/page,chargeback-policy/page,documents/[token]/forbidden,voucher/[token]/forbidden}.tsx`
- `web/app/admin/(dashboard)/applications/[id]/voucher/page.tsx`
- `web/app/api/monitoring/route.ts`
- `web/db/seed.ts`
- `web/components/layout/{public-header,public-footer,whatsapp-fab,admin-sidebar}.tsx`
- `web/components/providers/{posthog-provider,not-found-tracker}.tsx`
- `web/components/ui/badge.tsx`
- `web/components/public/{public-page-hero,hero-slider,home/home-search-hero,marketing-sections,marketing-client-islands,pilgrim-document-portal,contact-section,group-ticket-booking-modal,google-review-qr-card,group-booking-modal,faq-knowledge-hub-client,hajj-inquiry-section,hotels-city-explorer,status-tracker,umrah-packages-explorer,group-packages-section,booking/umrah-option-booking-drawer,umrah/umrah-flight-board}.tsx`
- `web/components/planner/{custom-journey-builder,review-and-submit-step}.tsx`
- `web/components/seo/{guide-article-view,guides-hub-view,guides-ziyarat-view,guides-hotels-view,guides-hajj-view,guides-visa-view,trust-eeat-credentials,trust-home-overview,umrah-package-booking-cta,legal-document-shell,related-guides-strip,trust-legal-crosslinks,umrah-package-comparison-table,hotel-detail-spoke-view,umrah-facet-spoke-view,ramadan-2027-view}.tsx`
- `web/components/admin/settings/local-authority-kit-card.tsx`
- `web/lib/constants/brand.ts`, `web/lib/seo/{og-card.tsx,google-review-qr.ts}`, `web/lib/security/mailer.ts`, `web/lib/social/normalize-media.ts`, `web/lib/observability/{privacy,analytics-events}.ts`
- `DESIGN.md`, `web/DESIGN.md`, `web/docs/{CONSTITUTION.md,INDEX.md,audit/OWNER_DECISIONS.md,brand/brand-kit.md}`, `web/README.md`, `AGENTS.md`, `web/AGENTS.md`, `web/components/AGENTS.md`, `web/app/(public)/AGENTS.md`
- `web/tests/unit/{slice-73-brand-trust-and-telemetry.test.tsx,public-storefront-alignment.test.ts,slice-62-google-reviews-and-local-authority.test.tsx}`, `web/tests/w3/f-dom/quote-cms-catalog-validations.test.ts`
**UI Surface Mode**: Persuade

---

## Summary

Our public site currently displays a Madinah mosque photo under Makkah, splits headings across serif and sans fonts, mixes old emerald brand colors into emails and error pages, repeats WhatsApp buttons across hero sections, drops large error envelopes, and skips tracking on most WhatsApp taps and missing pages. This update replaces homepage and hero visuals with verified local Makkah, Madinah, and flight photos, moves every public heading to Manrope with Marcellus kept solely on the brand wordmark, updates every remaining off site surface and design guide to petrol teal, and calms WhatsApp buttons with one clear web action per page. It also adds automatic WhatsApp click tracking, missing page analytics, preview host filtering, and a larger error tunnel limit so real pilgrim traffic is measured cleanly without noise.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim browsing from Lahore, Karachi, or overseas, I want accurate Makkah and Madinah visuals, cohesive typography and colors across emails and pages, and one calm primary action per section without pulsing chat overlays blocking my form.
- As a Product and Search Owner, I want every WhatsApp tap and public missing page measured accurately without staging URLs polluting funnels, and I want browser crash envelopes up to 1 MB accepted cleanly by the monitoring tunnel.
- As an Engineering Lead, I want `DESIGN.md`, `CONSTITUTION.md`, `OWNER_DECISIONS.md`, and off-site HTML templates synchronized onto one ratified Petrol Teal and Manrope brand contract (`OD-15`).

**Acceptance criteria**:
- **AC-1**: Verified locally hosted WebP assets shall be saved under `web/public/brand/` (`makkah-haram.webp` `1600×1000`, `madinah-nabawi.webp` `1600×1000`, `haramain-flights.webp` `1200×800`, each `<= 180 KB`, visually verified via `read_file` before commit) and wired into `BENTO_MEDIA` (`web/app/(public)/page.tsx`), `DEFAULT_HERO_SLIDES` (`web/components/public/home/home-search-hero.tsx`), `DEFAULT_SLIDES` (`web/components/public/hero-slider.tsx`), and `web/db/seed.ts`; `FALLBACK_COURTYARD_HOTELS` (`web/app/(public)/page.tsx`) shall set `imageUrl: null` on all 4 fallback entries (removing fake Unsplash hotel photos), and an idempotent DB update (verified on `.env.audit` first, then production) shall migrate active `hero_slides.image_url` rows referencing legacy Unsplash URLs to the matching `/brand/*.webp` files and revalidate `/`.
- **AC-2**: All `97` public `font-display` heading usages across the `33` public and shared files (`about`, `contact`, `track`, `terms`, `privacy`, `refund-policy`, `cancellation-charges`, `chargeback-policy`, `documents/[token]/forbidden`, `voucher/[token]/forbidden`, `app/error.tsx`, `app/not-found.tsx`, `custom-journey-builder.tsx`, `review-and-submit-step.tsx`, `marketing-sections.tsx`, `pilgrim-document-portal.tsx`, `marketing-client-islands.tsx`, `contact-section.tsx`, `group-ticket-booking-modal.tsx`, `google-review-qr-card.tsx`, `group-booking-modal.tsx`, `hero-slider.tsx`, `guide-article-view.tsx`, `guides-hub-view.tsx`, `guides-ziyarat-view.tsx`, `trust-eeat-credentials.tsx`, `trust-home-overview.tsx`, `umrah-package-booking-cta.tsx`, `guides-hotels-view.tsx`, `legal-document-shell.tsx`, `related-guides-strip.tsx`, `trust-legal-crosslinks.tsx`, `umrah-package-comparison-table.tsx`) shall move to `font-heading` (`Manrope`); all `4` `AL RAMLAH` wordmark sites (`public-header.tsx:237`, `public-header.tsx:412`, `public-footer.tsx:223`, `admin-sidebar.tsx:319`) shall keep `font-display font-normal` (`Marcellus` `400`, zero faux-bolding); `Marcellus` in `web/app/layout.tsx` shall set `preload: false` while leaving `--font-serif` and `--font-display` in `globals.css` `@theme inline` and leaving internal admin `font-display` usages untouched.
- **AC-3**: `web/app/globals.css` shall warm `--background` to `oklch(0.982 0.004 95)` (`#FAF9F6`) with `--gold-text` (`oklch(0.48 0.105 76)`) preserving `>= 4.5:1` WCAG 2.2 AA contrast on both `#FAF9F6` and `#FFFFFF`; `--haramain-pattern-emerald` shall rename to `--haramain-pattern-petrol`; `web/components/ui/badge.tsx` `destructive` variant shall replace raw `red-*` classes with `border-status-danger-border bg-status-danger-bg text-status-danger [a]:hover:bg-status-danger-bg/80`; `web/app/not-found.tsx` shall replace `text-emerald-600` with `text-primary` and rename its home button label to `"Return to Homepage"`; `web/components/seo/umrah-facet-spoke-view.tsx` shall replace undefined `hover:bg-gold-light` with `hover:bg-gold/90` and update `variant="persuade-emerald"` to `"persuade-petrol"`; and `web/components/public/public-page-hero.tsx` shall rename variant `"persuade-emerald"` to `"persuade-petrol"` (`isPetrol`).
- **AC-4**: All off-site and customer-facing legacy Emerald hexes (`#0A3622` → `#0A2433`, `#0F5132` → `#11374B`, `#072719` → `#071A26`, `#FAF7F0`/`#FAF6EE` → `#FAF9F6`, `#C5A059` → `#D4B06A`, `#7A5C1E`/`#8A6914`/`#775700` → `#8A6420`, `#44534B` → `#3D4E5A`, `rgba(10,54,34,...)` → `rgba(10,36,51,...)`, `rgba(197,160,89,...)` → `rgba(212,176,106,...)`) shall be purged across `web/lib/constants/brand.ts` (`BRAND_COLORS` updated to `petrolDeep`, `petrolAccent`, `warmCanvas`, `alabasterSurface`, `champagneGold`, `accessibleGoldText`), `web/lib/seo/og-card.tsx`, `web/lib/security/mailer.ts` (including `'Manrope',Arial,sans-serif` and Petrol Teal ink/borders), `web/lib/seo/google-review-qr.ts`, `web/lib/social/normalize-media.ts` (`LUXURY_ALABASTER_BG` `{ r: 250, g: 249, b: 246 }`), `web/app/global-error.tsx`, `web/app/admin/(dashboard)/applications/[id]/voucher/page.tsx:712` (`fill="#0A2433"`), and `web/components/admin/settings/local-authority-kit-card.tsx`.
- **AC-5**: Governance artifacts shall ratify `OD-15` in `web/docs/audit/OWNER_DECISIONS.md`, update `CONST-UI-02` in `web/docs/CONSTITUTION.md`, purge all legacy Emerald hexes and `Playfair Display`/`Plus Jakarta Sans`/`JetBrains Mono` prose across `DESIGN.md` and byte-identical `web/DESIGN.md` (preserving YAML frontmatter keys and all 8 Stitch headings checked by `verify-cdd.mjs`), and synchronize `web/docs/brand/brand-kit.md`, `web/README.md`, `web/docs/INDEX.md`, and `AGENTS.md` files (`AGENTS.md`, `web/AGENTS.md`, `web/components/AGENTS.md`, `web/app/(public)/AGENTS.md`).
- **AC-6**: `WhatsAppFab` (`web/components/layout/whatsapp-fab.tsx`) shall return `null` on `/custom-umrah`, `/contact`, `/voucher`, `/documents`, and `/quote` (including subpaths), remove its pulsing `animate-ping` dot in favor of a calm static Petrol Teal button with gold ring, and emit `surface: "fab"` with `data-wa-surface="fab" data-wa-self-tracked="true"`; `PublicHeader` (`web/components/layout/public-header.tsx`) shall hide `Plan Custom Umrah` on `/custom-umrah` (desktop and mobile drawer); redundant inline **hero** WhatsApp buttons shall be removed from `hotel-detail-spoke-view.tsx`, `umrah-facet-spoke-view.tsx`, `guides-hotels-view.tsx`, and `ramadan-2027-view.tsx` (retaining 1 primary web CTA per hero while preserving `/contact` desk CTA, `/about` link, empty-filter fallbacks, legal/DSAR/status/document links, 404/error recovery links, and all post-submission links); and `web/app/error.tsx` shall use `toWaMeUrl(BRAND_PRIMARY_WHATSAPP, ...)` with `data-wa-surface="error_boundary"`.
- **AC-7**: All remaining public, SEO, planner, and layout `wa.me` anchors shall carry `data-wa-surface="..."` (plus `data-wa-city` / `data-wa-package` where applicable without adding `"use client"` directives to Server Components); `PostHogPublicProvider` (`web/components/providers/posthog-provider.tsx`) shall attach a single delegated document `click` listener matching `a[href^="https://wa.me/"], a[href^="https://api.whatsapp.com/"]` that skips `[data-wa-self-tracked="true"]` (preventing double-fires on `WhatsAppFab`) and emits `trackPublicEvent("whatsapp_cta_clicked", { surface, city_code, package_slug })` with zero PII properties.
- **AC-8**: `PublicFunnelEventMap` (`web/lib/observability/analytics-events.ts`) shall register `not_found_viewed: { pathname: string; has_referrer: boolean }` (plus `hotel_quote_drawer_opened` and `hotel_quote_submitted` contracts ready for Slice 74); `web/app/not-found.tsx` shall mount a tiny `"use client"` `<NotFoundTracker />` (`web/components/providers/not-found-tracker.tsx`) alongside `<PostHogPublicProvider />` to emit `not_found_viewed` once per mount on non-excluded public paths while keeping `/admin/*`, `/documents/*`, `/voucher/*`, `/quote/*`, `/api/*`, and `/uploads/*` strictly excluded (`isAnalyticsExcludedPath`) and guarding against double `$pageview` events via module-level `lastCapturedUrl`.
- **AC-9**: `isAnalyticsAllowedHost(hostname: string, allowLocal?: boolean): boolean` (`web/lib/observability/privacy.ts`) shall return `true` for `alramlahtravels.com` and `www.alramlahtravels.com` and `false` for `*.vercel.app` and local hosts (`localhost`, `127.0.0.1`, `[::1]`) unless `allowLocal === true`; `PostHogPublicProvider` shall gate `posthog.init()` and event capture behind `isAnalyticsAllowedHost(window.location.hostname, process.env.NEXT_PUBLIC_POSTHOG_ALLOW_LOCAL === "1")`; and PostHog Project `794432` shall configure `app_urls` (`https://alramlahtravels.com`) and a `.vercel.app` internal/test exclusion rule.
- **AC-10**: `MAX_SENTRY_ENVELOPE_BYTES` in `web/app/api/monitoring/route.ts` shall increase from `256 * 1024` to `1024 * 1024` (`1 MB`), updating both the JSDoc comment and both `413` error messages (`"Sentry envelope exceeds maximum allowed size (1 MB)."`), while preserving DSN verification and rate limiting.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Coordinated Brand Unification, Verified Local Haramain WebP Assets, Calm CTA Hierarchy & Privacy-Hardened Telemetry Foundation

Consolidates visual trust, typography performance, `OD-15` governance, WhatsApp restraint, `100%` conversion telemetry, host hygiene, and Sentry reliability in one backwards-compatible Beta release with zero database schema migrations.

**Implementation skills**:
- `scope` (`web/.agents/skills/scope/SKILL.md`) · `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `impeccable` (`web/.agents/skills/impeccable/SKILL.md`, loading `reference/craft-floor.md` before editing UI) · `hallmark` (`web/.agents/skills/hallmark/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch

No database schema migrations required. Operational data cleanup idempotently updates any live `hero_slides.image_url` row matching legacy Unsplash IDs (`photo-1591604129939-f1efa4d9f7fa`, `photo-1542314831-068cd1dbfeeb`, `photo-1582719478250-c89cae4dc85b`, `photo-1564769625905-50e93615e769`) to `/brand/haramain-banner-bg.webp`, `/brand/makkah-haram.webp`, or `/brand/madinah-nabawi.webp` (verified against `.env.audit` first, then production Aiven DB) and revalidates `/`.

### State Transitions

N/A (stateless layout, typography, CSS tokens, client analytics delegation, and HTTP `413` ceiling).

### API Surface (Server Actions & Route Handlers)

| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/monitoring` | Route Handler (`POST`) | Public DSN-Verified (`60/min/IP` rate limit) | JSON envelope header (`dsn`) + `parseSentryDsn` | Sentry envelope (`<= 1048576` bytes) | Upstream Sentry response or `204` | `400`, `403`, `413` (`1 MB`), `429` |

### Value Sourcing

| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| Homepage bento & hero fallbacks | `/brand/makkah-haram.webp` (`1280×800`, `293 KB`), `/brand/madinah-nabawi.webp` (`1600×1000`, `147 KB`), `/brand/haramain-flights.webp` (`1200×800`, `34 KB`), `/brand/haramain-banner-bg.webp` (`96 KB`) | Visually verified (`read_file`, 2026-12-16) and recorded in `web/docs/brand/brand-kit.md`: `makkah-haram.webp` from Wikimedia Commons Featured Picture `File:The_Kaaba_during_Hajj_-_edited.jpg` (photo by Adli Wahid, retouched by Basile Morin, CC BY-SA 4.0); `madinah-nabawi.webp` from `images.unsplash.com/photo-1591604129939-f1efa4d9f7fa` (Unsplash License, golden-hour Al-Masjid an-Nabawi & Green Dome); `haramain-flights.webp` from `images.unsplash.com/photo-1436491865332-7a61a109cc05` (Unsplash License, sunrise aircraft wing above clouds) |
| Fallback courtyard hotel image slot | `imageUrl: null` (zero stock mosque URLs) | `FALLBACK_COURTYARD_HOTELS` (`web/app/(public)/page.tsx`) |
| Public heading & wordmark fonts | Headings: `font-heading` (`Manrope`); `AL RAMLAH` wordmark: `font-display font-normal` (`Marcellus` `400`, `preload: false`) | `web/app/layout.tsx` + `web/app/globals.css` + `DESIGN.md` |
| Warm canvas & gold AA contrast | `--background: oklch(0.982 0.004 95)` (`#FAF9F6`), `--gold-text: oklch(0.48 0.105 76)` (`#8A6420` `>= 4.5:1`) | `web/app/globals.css` (`OD-15`, `CONST-UI-02`) |
| Off-site & print Petrol Teal tokens | `#0A2433`, `#11374B`, `#071A26`, `#FAF9F6`, `#D4B06A`, `#8A6420` | `BRAND_COLORS` (`web/lib/constants/brand.ts`) + `og-card.tsx`, `mailer.ts`, `google-review-qr.ts`, `normalize-media.ts`, `global-error.tsx`, `voucher/page.tsx`, `local-authority-kit-card.tsx` |
| Calm CTA & WhatsApp suppression | `WhatsAppFab` returns `null` on `/custom-umrah`, `/contact`, `/voucher`, `/documents`, `/quote`; `Plan Custom Umrah` hidden on `/custom-umrah` | `usePathname()` (`whatsapp-fab.tsx`, `public-header.tsx`) + `toWaMeUrl(BRAND_PRIMARY_WHATSAPP, ...)` (`app/error.tsx`) |
| Delegated WhatsApp click payload | `whatsapp_cta_clicked` `{ surface, city_code, package_slug }` | `data-wa-surface`, `data-wa-city`, `data-wa-package` DOM attributes (fallback `pathname`) -> `PostHogPublicProvider` (`skip [data-wa-self-tracked="true"]`) |
| Public 404 analytics payload | `not_found_viewed` `{ pathname, has_referrer }` | `NotFoundTracker` -> `trackPublicEvent` (`isAnalyticsExcludedPath` + `lastCapturedUrl` dedup) |
| Allowed analytics hosts | `true` for `alramlahtravels.com` / `www.alramlahtravels.com`; `false` for `*.vercel.app` & local unless `allowLocal` | `isAnalyticsAllowedHost()` (`web/lib/observability/privacy.ts`) |
| Sentry tunnel byte ceiling | `MAX_SENTRY_ENVELOPE_BYTES = 1024 * 1024` (`1 MB`) | `web/app/api/monitoring/route.ts` |

### Security, AuthZ, Zod & SAR-Redaction Check

- **AuthN / AuthZ**: No admin AuthZ changes (`requireAdmin()` / `requireSuperAdmin()` untouched); `/api/monitoring` retains strict DSN host/project/publicKey matching (`403` on mismatch) and `60/min/IP` rate limiting.
- **Input & XSS/SSRF Hygiene**: `toWaMeUrl(BRAND_PRIMARY_WHATSAPP, ...)` replaces raw hardcoded `wa.me` numbers in `app/error.tsx`; delegated WhatsApp DOM listener reads bounded `data-wa-*` attributes and runs every event through `sanitizePublicAnalyticsProperties()` and `isAnalyticsExcludedPath()`.
- **Wholesale Cost & PII Redaction**: Zero PII (`phone`, `email`, `name`, `token`, `trackRef`) or wholesale SAR/net fields (`*Sar`, `net*Pkr`) enter `whatsapp_cta_clicked` or `not_found_viewed` (`FORBIDDEN_ANALYTICS_PROP_KEY_REGEX` enforced); `isAnalyticsAllowedHost()` blocks non-production preview hosts (`*.vercel.app`) from polluting production PostHog datasets.

### UI & Design Direction

- **Surface Mode**: `Persuade` (`../../DESIGN.md`, `../../PRODUCT.md`).
- **Theme & Token Discipline**: Single locked light Petrol Teal palette (`#0A2433` / `#11374B` / `#071A26`) over Warm Canvas (`#FAF9F6`), Crisp Alabaster cards (`#FFFFFF`), Champagne Gold accents (`#D4B06A`), and WCAG AA Burnished Gold text (`--gold-text` `#8A6420` `>= 4.5:1`), `Manrope` headings (`font-heading`), `Marcellus` `400` (`font-display font-normal`) wordmark-only, Base UI `render` prop (zero `asChild`), `<ArabicText lang="ar" dir="rtl">`, and `tabular-nums`.
- **CTA & Visual Restraint**: Maximum 1 primary web CTA per hero section, zero inline hero WhatsApp buttons on `hotel-detail-spoke-view`, `umrah-facet-spoke-view`, `guides-hotels-view`, and `ramadan-2027-view`, static non-pulsing WhatsApp FAB hidden on `/custom-umrah`, `/contact`, `/voucher`, `/documents`, and `/quote`.
- **Responsive & Slop Gates**: Load `web/.agents/skills/impeccable/reference/craft-floor.md` prior to editing UI files; verify `npm run ui:lint`, `375×812`, and `320×640` layouts with zero horizontal overflow.

### Configuration Required

- Optional `NEXT_PUBLIC_POSTHOG_ALLOW_LOCAL=1` when intentionally verifying PostHog capture locally.
- Live PostHog Project `794432` update: add `https://alramlahtravels.com` to `app_urls` and add a `.vercel.app` host exclusion filter.
- Operational DB data cleanup: run idempotent script on `.env.audit`, then production `hero_slides` to replace legacy Unsplash URLs with `/brand/*.webp`.

---

## Build Plan

- [ ] **Task 1**: Source, visually verify (`read_file`), convert via `sharp`, and save `web/public/brand/{makkah-haram,madinah-nabawi,haramain-flights}.webp`; record exact license provenance in `Spec 0053` Value Sourcing and `brand-kit.md`; update `BENTO_MEDIA` & `FALLBACK_COURTYARD_HOTELS` (`imageUrl: null`) in `web/app/(public)/page.tsx`, `DEFAULT_HERO_SLIDES` in `home-search-hero.tsx`, `DEFAULT_SLIDES` in `hero-slider.tsx`, `web/db/seed.ts`, and run idempotent `hero_slides` DB cleanup — satisfies **AC-1**
- [x] **Task 2**: Set `preload: false` on `Marcellus` in `web/app/layout.tsx`, convert all `97` public `font-display` heading usages across the `33` public/shared files to `font-heading` (`Manrope`), and lock `font-display font-normal` on all `4` `AL RAMLAH` wordmark sites (`public-header.tsx`, `public-footer.tsx`, `admin-sidebar.tsx`) — satisfies **AC-2**
- [x] **Task 3**: Warm `--background` to `oklch(0.982 0.004 95)` (`#FAF9F6`) and rename `--haramain-pattern-emerald` → `--haramain-pattern-petrol` in `web/app/globals.css`, fix `badge.tsx` `red-*` → semantic `status-danger-*`, fix `not-found.tsx` `text-emerald-600` + `"Return to Homepage"`, fix `umrah-facet-spoke-view.tsx` `hover:bg-gold/90` + `"persuade-petrol"`, and rename `"persuade-emerald"` → `"persuade-petrol"` in `public-page-hero.tsx` — satisfies **AC-3**
- [x] **Task 4**: Purge legacy Emerald hexes & stale fonts across `brand.ts` (`BRAND_COLORS`), `og-card.tsx`, `mailer.ts`, `google-review-qr.ts`, `normalize-media.ts`, `global-error.tsx`, `voucher/page.tsx:712`, and `local-authority-kit-card.tsx` — satisfies **AC-4**
- [x] **Task 5**: Synchronize `OD-15` in `OWNER_DECISIONS.md`, `CONST-UI-02` in `CONSTITUTION.md`, `DESIGN.md` + byte-identical `web/DESIGN.md`, `brand-kit.md`, `web/README.md`, `web/docs/INDEX.md`, and `AGENTS.md` files — satisfies **AC-5**
- [x] **Task 6**: Hide `WhatsAppFab` on `/custom-umrah`, `/contact`, `/voucher`, `/documents`, `/quote` and remove `animate-ping` dot; hide `Plan Custom Umrah` in `PublicHeader` on `/custom-umrah`; remove redundant inline hero WhatsApp buttons on `hotel-detail-spoke-view.tsx`, `umrah-facet-spoke-view.tsx`, `guides-hotels-view.tsx`, `ramadan-2027-view.tsx`; update `app/error.tsx` to `toWaMeUrl(BRAND_PRIMARY_WHATSAPP, ...)` — satisfies **AC-6**
- [x] **Task 7**: Tag all remaining public/SEO/planner/layout `wa.me` anchors with `data-wa-surface` (and `data-wa-city` / `data-wa-package` where relevant) and add delegated `whatsapp_cta_clicked` tracking (skipping `[data-wa-self-tracked="true"]`) inside `PostHogPublicProvider` — satisfies **AC-7**
- [x] **Task 8**: Add `not_found_viewed` (plus Slice 74 `hotel_quote_*` contracts) to `analytics-events.ts`, add `isAnalyticsAllowedHost()` to `privacy.ts`, add `lastCapturedUrl` dedup + host guard in `posthog-provider.tsx`, mount `<NotFoundTracker />` + `<PostHogPublicProvider />` inside `app/not-found.tsx`, and update PostHog Project `794432` `app_urls` & `.vercel.app` exclusion filter — satisfies **AC-8**, **AC-9**
- [x] **Task 9**: Raise `MAX_SENTRY_ENVELOPE_BYTES` to `1024 * 1024` (`1 MB`) and update error text in `web/app/api/monitoring/route.ts` — satisfies **AC-10**
- [x] **Task 10**: Update impacted tests (`public-storefront-alignment.test.ts`, `quote-cms-catalog-validations.test.ts`, `slice-62-google-reviews-and-local-authority.test.tsx`), write `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx`, and verify all quality gates (`cdd:check`, `ui:lint`, `typecheck`, `eslint`, Vitest, `build`, live verification) — satisfies **AC-1** through **AC-10**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-UI-05`, `OD-10` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx` | `npm test` + `read_file` visual check |
| **AC-2** | `CONST-UI-02`, `CONST-UI-05` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx` | `npm test` + `npm run build` |
| **AC-3** | `CONST-UI-01`, `CONST-UI-02`, `CONST-UI-04` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx`, `public-storefront-alignment.test.ts` | `npm test` + WCAG AA contrast math |
| **AC-4** | `CONST-UI-02`, `CONST-OMNI-02` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx`, `quote-cms-catalog-validations.test.ts`, `slice-62-google-reviews-and-local-authority.test.tsx` | `npm test` + `0` legacy hex grep |
| **AC-5** | `CONST-UI-02` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx` | `npm run cdd:check` (`9/9 PASS`) + SHA-256 parity |
| **AC-6** | `CONST-OMNI-01`, `CONST-UI-01` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx` | `npm test` + `npm run ui:lint` |
| **AC-7** | `CONST-OMNI-01`, `CONST-SEC-04`, `CONST-SEC-06` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx` | `npm test` (delegated click & no double-fire) |
| **AC-8** | `CONST-SEC-06`, `CONST-SEO-05` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx` | `npm test` (`not_found_viewed` + `/admin` excluded) |
| **AC-9** | `CONST-SEO-01`, `CONST-SEC-06` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx` | `npm test` + live PostHog Project `794432` check |
| **AC-10** | `CONST-SEC-03` | `web/tests/unit/slice-73-brand-trust-and-telemetry.test.tsx` | `npm test` (`<= 1 MB` passes, `> 1 MB` returns `413`) |

**Critical Test Scenarios**:
- **Happy Path**: Locally hosted `/brand/*.webp` files resolve in homepage/hero fallbacks (`FALLBACK_COURTYARD_HOTELS` has `imageUrl: null`), `Manrope` renders headings with `Marcellus` `font-normal` on wordmarks, clicking any `data-wa-surface` link emits `whatsapp_cta_clicked` once without double-firing on `WhatsAppFab`, `app/not-found.tsx` emits `not_found_viewed` on `alramlahtravels.com`, and `/api/monitoring` accepts envelopes between `256 KB` and `1 MB`, covering **AC-1**, **AC-2**, **AC-6**, **AC-7**, **AC-8**, **AC-10**.
- **Failure / Edge / Exclusion Path**: `isAnalyticsAllowedHost` returns `false` for `al-ramlah-travels.vercel.app` and `localhost` (unless `allowLocal = true`); `/admin/missing` or `/voucher/secret` 404s emit zero `not_found_viewed` events; `/custom-umrah` and `/contact` suppress `WhatsAppFab`; `/api/monitoring` rejects payloads `> 1 MB` with `HTTP 413`, covering **AC-6**, **AC-8**, **AC-9**, **AC-10**.
- **AuthZ / Redaction / A11y**: Zero PII keys (`phone`, `email`, `name`, `token`) or wholesale SAR fields enter analytics payloads; `--gold-text` contrast remains `>= 4.5:1` on warmed `#FAF9F6` and `#FFFFFF`; zero `red-*` or legacy Emerald hexes remain in public/off-site surfaces; `npm run ui:lint` emits `0` `FAIL` findings, covering **AC-3**, **AC-4**, **AC-5**, **AC-7**.

**Release Gates Required**:
- `npm run cdd:check` (`9/9 PASS`, `AGENTS.md` `<= 120,000 B`)
- `npm run ui:lint -- "app/(public)"` (`0` `FAIL`)
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npm test` (`.env.audit` on `127.0.0.1:54329`)
- `npm run build`

---

## Context, Options Considered & Consequences

### Context

Our December 2026 Impeccable visual audit (`22/40` baseline) alongside live PostHog (`Project 794432`), Google Search Console, and Sentry telemetry revealed compounding trust and instrumentation defects: `BENTO_MEDIA.makkah` displayed Masjid an-Nabawi's Green Dome under Makkah; homepage fallback hotels used external Unsplash mosque images; `97` public headings mixed `Marcellus` serif (`400` weight faux-bolded across browsers) with `Manrope`; `DESIGN.md`, `CONSTITUTION.md`, Resend emails, Open Graph cards, review QRs, and `global-error.tsx` retained legacy Deep Haramain Emerald `#0A3622`; redundant pulsing WhatsApp controls competed with primary CTAs; `41+` WhatsApp anchors and `404` hits went unmeasured while `al-ramlah-travels.vercel.app` polluted PostHog funnels; and `/api/monitoring` rejected valid browser Sentry envelopes over `256 KB` with `HTTP 413`.

### Options Considered

1. **Option 1 — Full Brand Unification, Verified Local WebP Media, Calm CTA Restraint & Telemetry Foundation**: Fix imagery, typography (`Manrope` headings + `Marcellus` wordmark), off-site Petrol Teal tokens (`OD-15`), CTA/WhatsApp restraint, delegated click + 404 tracking, host filtering, and the `1 MB` Sentry limit together in one cohesive Beta foundation slice before refactoring Hotel Spokes (`Slice 74`), Custom Umrah (`Slice 75`), and Package Feeds (`Slice 76`).
   - *Pros*: Gives Slices 74–76 a single accurate token/typography/telemetry foundation, eliminates P0 broken sacred imagery immediately, restores 100% conversion and crash visibility, and requires zero schema migrations.
   - *Cons*: Updates 3 existing unit test assertions that previously asserted old Emerald hexes or `"persuade-emerald"` variant names.
2. **Option 2 — Patch Only Broken Photos & Sentry `413` Limit Now**: Defer typography, off-site Petrol Teal cleanup, WhatsApp restraint, and delegated telemetry.
   - *Pros*: Smaller initial diff.
   - *Cons*: Leaves `CONST-UI-02` and `DESIGN.md` out of sync with live CSS, forces Slices 74–76 to touch shared layouts and typography mid-stream, and keeps funnel analytics blind across 41+ WhatsApp CTAs.

### Rationale

Option 1 establishes truthful sacred visuals, clean `OD-15` governance parity, calm single-CTA conversion ergonomics, and complete non-PII analytics coverage upfront at `$0` infrastructure cost, letting Slices 74–76 build directly on settled visual and telemetry primitives.

### Consequences

- **Positive**: City-accurate Haramain visuals under `/brand/*.webp`, faster initial font loading (`Marcellus` `preload: false`), WCAG AA contrast on warmed `#FAF9F6`, `100%` WhatsApp & `404` funnel visibility without preview-host noise, and zero Sentry `413` drops up to `1 MB`.
- **Negative / Tradeoffs**: Existing assertions on `#0A3622` / `#FAF7F0` / `#C5A059` / `"persuade-emerald"` in `public-storefront-alignment.test.ts`, `quote-cms-catalog-validations.test.ts`, and `slice-62-google-reviews-and-local-authority.test.tsx` must be updated in lockstep with `BRAND_COLORS` and `PublicPageHero`.
- **Neutral**: Zero database schema migrations; admin-panel internal `font-display` headings remain untouched in this slice.

### References & Follow-Up

- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`DESIGN.md`](../../../DESIGN.md)
- [ ] Populate verified Wikimedia/Unsplash source URL, author, license, and date for `makkah-haram.webp`, `madinah-nabawi.webp`, and `haramain-flights.webp` in Value Sourcing and `brand-kit.md` during Task 1 execution.
- [ ] Execute idempotent `hero_slides` Unsplash cleanup against `.env.audit` then production DB, and apply PostHog Project `794432` `app_urls` + `.vercel.app` exclusion filter.
