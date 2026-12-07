# 0041. SEO-Driven Social & Google Business Profile Spotlight Generator & Entity Readiness Panel

**Date**: 2026-12-07
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #65
**Constitutional Invariants**: `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEO-03`, `CONST-UI-01`, `CONST-UI-04`
**Owned Paths (Touch Boundary)**:

- `web/lib/social/seo-social-spotlight.ts`, `web/app/actions/seo-social-spotlight.ts`
- `web/components/admin/campaigns/seo-package-spotlight-dialog.tsx`, `web/components/admin/hubs/campaigns-hub-client.tsx`
- `web/components/admin/settings/{config-health.ts,config-health-panel.tsx}`
- `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx`
  **UI Surface Mode**: Operate (`/admin/campaigns` & `/admin/settings?tab=health`)

---

## Summary

Slice 61 bridges Al Ramlah Travels' live PostgreSQL Umrah package catalog to its Core 5 Social Scheduler (`Instagram`, `Facebook Pages`, `YouTube`, `TikTok`, and `Google Business Profile` `gmb`) via a 1-click **"SEO Package Spotlight"** generator in `/admin/campaigns?tab=social`, and adds an **"SEO, Search Console & Social Entity Graph"** readiness card on `/admin/settings?tab=health`.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As a Marketing / Operations Staff member, I want to pick any high-intent SEO theme (`15 Days Umrah from Lahore`, `21 Days Economy from Lahore`, `December 2026 Departures`) in `/admin/campaigns` and auto-generate Google-indexable GBP Offer/Update copy plus Instagram, Facebook, YouTube, and TikTok captions with canonical UTM spoke links and Askari 10 NAP details.
- As a `super_admin`, I want `/admin/settings?tab=health` to verify Google Search Console, IndexNow, and `sameAs` social/GBP entity readiness in one glance.

**Acceptance criteria**:

- **AC-1**: `lib/social/seo-social-spotlight.ts` and `getSeoSocialSpotlightCandidatesAction` (`app/actions/seo-social-spotlight.ts`, guarded by `requireAdmin()`) shall load wholesale-redacted (`CONST-SEC-04`, `CONST-SEO-03`) live lowest-PKR spotlight presets (`lahore_15_days`, `lahore_21_days`, `islamabad_umrah`, `karachi_umrah`, `current_month_departures`, `ramadan_2027`) and generate platform-specific GBP (`gmb`), Instagram, Facebook, YouTube, and TikTok copy containing exact target keywords in the first 90 characters, Askari 10 Lahore Cantt NAP, hashtags, and UTM-tagged canonical apex spoke URLs (`https://alramlahtravels.com/umrah-packages/...`).
- **AC-2**: `SeoPackageSpotlightDialog` mounted in `CampaignsHubClient` (`/admin/campaigns?tab=social`) shall allow staff to preview per-platform generated copy, copy captions/UTM links immediately (even before OAuth accounts are connected), or load the generated multi-platform captions directly into the Campaign Composer in 1 click.
- **AC-3**: `evaluateSystemConfigHealth` (`config-health.ts`) and `ConfigHealthPanel` (`config-health-panel.tsx`) shall expose an `"seo_entity_graph"` subsystem readiness card auditing `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `INDEXNOW_KEY`, and canonical `BRAND_SOCIAL_URLS` + `BRAND_MAPS_EMBED_URL` configuration without exposing secret values.

---

## Decision & Implementation Skills

**Chosen option**: Deterministic Wholesale-Safe Live-Catalog SEO Social/GBP Spotlight Generator + Health Subsystem Card

**Implementation skills**:

- `scope` · `architect` · `develop` · `seo-local` · `impeccable` · `hallmark` · `test` · `sync`

---

## Feature Design & Value Sourcing

### API Surface (Server Actions)

| Endpoint / Action                     | Method        | Auth Guard       | Validation     | Key Inputs | Key Outputs                                         | Key Errors      |
| :------------------------------------ | :------------ | :--------------- | :------------- | :--------- | :-------------------------------------------------- | :-------------- |
| `getSeoSocialSpotlightCandidatesAction` | Server Action | `requireAdmin()` | `z.object({})` | `{}`       | `{ success: true, presets: SeoSpotlightPreset[] }` | `401`/`403`/msg |

### Value Sourcing

| Action / Surface                     | Value Produced / Displayed                           | Authoritative Source                                                   |
| :----------------------------------- | :--------------------------------------------------- | :--------------------------------------------------------------------- |
| Spotlight PKR floor & flight details | Retail Quad/Sharing PKR, airline, nights & spoke URL | `getSeoSocialSpotlightCandidatesAction` (retail-only `group_packages`) |
| NAP & canonical spoke URL            | Askari 10 address, `+92 327 4029701`, apex UTM link  | `AL_RAMLAH_BRAND` (`lib/constants/brand.ts`)                           |

### Security, AuthZ, Zod & SAR-Redaction Check

- **RBAC & Wholesale Redaction (`CONST-SEC-02`, `CONST-SEC-04`)**: `getSeoSocialSpotlightCandidatesAction` runs `requireAdmin()`, validates inputs with `zod`, and queries solely retail PKR and public snapshot columns—never wholesale `*Sar`, `net*Pkr`, or supplier margins.

### UI & Design Direction

- **Surface Mode**: `Operate` (`/admin/campaigns` & `/admin/settings?tab=health`), using `@base-ui/react` / `shadcn` (`base-nova`) primitives, `tabular-nums`, and zero `sloplint` violations.

---

## Build Plan

- [x] **Task 1**: Implement `lib/social/seo-social-spotlight.ts` and `app/actions/seo-social-spotlight.ts` with `requireAdmin()`, Zod validation, and retail-only live DB package spotlight presets — satisfies **AC-1**
- [x] **Task 2**: Build `SeoPackageSpotlightDialog` and wire 1-click composer prefill + copy actions into `CampaignsHubClient` — satisfies **AC-2**
- [x] **Task 3**: Add `"seo_entity_graph"` subsystem check in `config-health.ts` and icon mapping in `config-health-panel.tsx` — satisfies **AC-3**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule            | Automated Test / E2E Path (`covers: AC-N`)                 | Verification Gate |
| :-------- | :----------------------------- | :--------------------------------------------------------- | :---------------- |
| **AC-1**  | `CONST-SEC-02`, `CONST-SEO-03` | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |
| **AC-2**  | `CONST-UI-01`, `CONST-UI-02`   | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm run ui:lint` |
| **AC-3**  | `CONST-UI-04`, `CONST-SEC-04`  | `web/tests/unit/slices-58-61-seo-serp-and-social.test.tsx` | `npm test`        |

---

## Context, Options Considered & Consequences

### Context

Social media profiles and Google Business Profile listings rank in Google Search and Local Pack when posts use front-loaded search keywords, consistent NAP, and canonical landing-page backlinks published consistently.

### Options Considered

1. **Option 1 — 1-Click Live-Catalog SEO Package Spotlight Generator in `/admin/campaigns`**:
   - _Pros_: Zero LLM latency or hallucinated prices, works immediately for both 1-click scheduled publishing and instant copy-paste while OAuth accounts are being connected.
   - _Cons_: None.
2. **Option 2 — Manual Blank-Canvas Caption Writing Only**:
   - _Pros_: Zero new code.
   - _Cons_: Misses keyword front-loading, canonical spoke UTM links, and GBP NAP consistency.

### Rationale

Option 1 turns live package inventory into search-indexed social & GBP updates in seconds with 100% accurate PKR prices.

### Consequences

- **Positive**: Immediate SEO-aligned GBP & Core 5 campaign workflow plus Settings Health visibility.
- **Negative / Tradeoffs**: None.
- **Neutral**: Zero database schema changes required.
