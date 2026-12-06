# 0037. Slice E PII-Safe Production Observability & Funnel Analytics

**Date**: 2026-12-06
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #61
**Constitutional Invariants**: `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-06`, `CONST-SEO-01`, `CONST-SEO-05`, `CONST-UI-04`
**Owned Paths (Touch Boundary)**:

- `web/package.json`, `web/package-lock.json`, `web/.env.example`, `web/lib/env.ts`, `web/components/admin/settings/config-health.ts`
- `web/lib/observability/{privacy,analytics-events,sentry-worker}.ts`
- `web/next.config.ts`, `web/proxy.ts`, `web/app/api/monitoring/route.ts`
- `web/sentry.{client,server,edge}.config.ts`, `web/instrumentation.ts`, `web/app/{error,global-error,layout}.tsx`, `web/trigger.config.ts`
- `web/components/providers/{vercel-telemetry,posthog-provider}.tsx`, `web/app/(public)/layout.tsx`
- `web/components/layout/whatsapp-fab.tsx`, `web/components/public/umrah/umrah-flight-board.tsx`, `web/components/public/booking/umrah-option-booking-drawer.tsx`, `web/components/public/{group-ticket-booking-modal,hajj-inquiry-section,status-tracker}.tsx`, `web/components/planner/{planner-context,lead-capture-dialog}.tsx`
- `web/tests/unit/slice-e-observability-and-privacy.test.tsx`
  **UI Surface Mode**: Operate (Settings Health) & Persuade (Public Storefront)

---

## Summary

Slice E (`Slice 57`) equips Al Ramlah Travels in production with full-stack crash monitoring, real-user Core Web Vitals, and conversion funnel analytics while strictly protecting pilgrim PII and secret capability URLs (`/documents/[token]`, `/voucher/[token]`). It supersedes Vercel Agent's unguarded `<Analytics />` PR with a shared redaction engine (`lib/observability/privacy.ts`), wires `@vercel/analytics` + `@vercel/speed-insights`, proxies PostHog Cloud (`us`/`eu`) through `/ingest` with masked public-only session replay and 5 pilgrimage funnels, tunnels browser Sentry envelopes through a DSN-verified `POST /api/monitoring` route alongside Next.js `onRequestError` and Trigger.dev `onFailure` hooks, and exposes readiness on `/admin/settings?tab=health`.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As the Agency Owner, I want real-time visitor traffic, mobile Core Web Vitals, and step-by-step Umrah/Ticket/Custom Builder/WhatsApp conversion funnels without leaking pilgrim capability tokens, passport data, or internal `/admin` activity.
- As an Engineer on call, I want unhandled client React crashes, Next.js Server Action/Route Handler exceptions, and exhausted Trigger.dev Cloud worker failures captured in Sentry through first-party CSP-compliant endpoints while staying cleanly dormant whenever optional keys are unset.

**Acceptance criteria**:

- **AC-1**: `lib/observability/privacy.ts` (`isAnalyticsExcludedPath`, `redactSensitiveUrl`, `sanitizeVercelAnalyticsEvent`, `scrubSentryEventPii`) shall drop analytics beacons on `/admin/*`, `/documents/*`, `/voucher/*`, `/quote/*`, and `/api/*`, mask capability tokens and R2 keys in URLs, strip sensitive query parameters (`token`, `trackRef`, `ref`, `phone`, `email`, `passport`, `cnic`), and scrub cookies, auth headers, and inline PII from Sentry payloads.
- **AC-2**: `next.config.ts` (`buildNextConfig`) shall proxy `/ingest/static/:path*` and `/ingest/:path*` to the configured PostHog region (`us` default, `eu` optional) while preserving all existing production security config, `proxy.ts` shall allow `worker-src 'self' blob:` and exclude `_vercel` & `ingest` from session middleware, and `POST /api/monitoring` shall enforce size (`<= 256 KB`), rate-limit, and exact DSN host/project verification before forwarding Sentry envelopes.
- **AC-3**: `VercelTelemetry` shall mount `<Analytics />` and `<SpeedInsights />` with `beforeSend={sanitizeVercelAnalyticsEvent}`, Sentry configs (`client`, `server`, `edge`, `instrumentation.ts`, `error.tsx`, `global-error.tsx`, and `trigger.config.ts` `onFailure`) shall initialize with `sendDefaultPii: false`, `tracesSampleRate: 0.1`, Replay OFF, and graceful no-op when DSN is unset.
- **AC-4**: `PostHogPublicProvider` shall mount inside `<Suspense>` in `app/(public)/layout.tsx` (preserving SSG/ISR across all public routes), enforce `maskAllInputs: true` and `person_profiles: "identified_only"`, disable tracking/recording on `/documents/*` and `/voucher/*`, and `trackPublicEvent` shall instrument the 5 non-PII pilgrimage funnels (`whatsapp_cta_clicked`, `umrah_package_viewed` / `flight_option_selected`, `booking_drawer_opened` / `booking_submitted`, `custom_builder_step_viewed` / `custom_builder_submitted`, `booking_status_tracked`).
- **AC-5**: `lib/env.ts` and `evaluateSystemConfigHealth` (`config-health.ts`) shall validate optional PostHog/Sentry variables without blocking boot when unset and render an `"observability"` readiness card on `/admin/settings?tab=health`.

---

## Decision & Implementation Skills

**Chosen option**: First-Party Proxied Vercel + PostHog + Sentry Observability with Centralized URL/PII Scrubber

**Implementation skills**:

- `scope` · `architect` · `develop` · `test` · `sync`

---

## Feature Design & Value Sourcing

### API Surface (Route Handlers)

| Endpoint / Action | Method | Auth Guard                         | Validation                        | Key Inputs          | Key Outputs                                        | Key Errors                 |
| :---------------- | :----- | :--------------------------------- | :-------------------------------- | :------------------ | :------------------------------------------------- | :------------------------- |
| `/api/monitoring` | `POST` | Public (DSN-locked + rate-limited) | Envelope header JSON + `<=256 KB` | Raw Sentry envelope | `{ status: "ok" }` or `204` (`no-op` if DSN unset) | `400`, `403`, `413`, `429` |

### Value Sourcing

| Action / Surface                  | Value Produced / Displayed           | Authoritative Source                                                                                 |
| :-------------------------------- | :----------------------------------- | :--------------------------------------------------------------------------------------------------- |
| Scrubbed telemetry URLs           | Token-free route paths               | `redactSensitiveUrl` & `sanitizeVercelAnalyticsEvent` in `lib/observability/privacy.ts`              |
| Funnel UTM properties             | First-touch `utm_*` + `landing_page` | `readStoredAttribution()` from `components/seo/utm-tracker.tsx`                                      |
| `/admin/settings?tab=health` card | Boolean configuration readiness      | `evaluateSystemConfigHealth` (`id: "observability"`) in `components/admin/settings/config-health.ts` |

### Security, AuthZ, Zod & SAR-Redaction Check

- **PII & Capability Token Isolation**: `/documents/[token]` and `/voucher/[token]` are hard-blocked from Vercel Analytics, Speed Insights, and PostHog, and scrubbed to `/documents/[redacted]` in Sentry; `trackPublicEvent` strips any PII keys (`phone`, `email`, `name`, `passport`, `cnic`, `token`) at runtime.
- **Open-Relay Prevention**: `POST /api/monitoring` verifies the envelope's `dsn` matches the exact `host` and `projectId` of `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN`.

### UI & Design Direction

- **Surface Mode**: `Operate` (`/admin/settings?tab=health` subsystem card) — zero visual regressions on public `Persuade` surfaces and zero SSG/ISR bailouts.

### Configuration Required

- Optional env vars in `.env.example`: `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_REGION`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`.

---

## Build Plan

- [x] **Task 1**: Enroll `scope.md` `#61`, install `@vercel/analytics`, `@vercel/speed-insights`, `posthog-js`, and `@sentry/nextjs`, update `env.ts` / `.env.example` / `config-health.ts`, and implement `lib/observability/privacy.ts` — satisfies **AC-1**, **AC-5**
- [x] **Task 2**: Configure `/ingest` rewrites in `next.config.ts`, `worker-src 'self' blob:` & `_vercel`/`ingest` matcher exclusions in `proxy.ts`, and DSN-verified `POST /api/monitoring` tunnel — satisfies **AC-2**
- [x] **Task 3**: Wire `VercelTelemetry` in `app/layout.tsx`, Sentry `client`/`server`/`edge` configs, `instrumentation.ts`, `error.tsx`, `global-error.tsx`, and `trigger.config.ts` `onFailure` via `sentry-worker.ts` — satisfies **AC-3**
- [x] **Task 4**: Build `<Suspense>`-safe `PostHogPublicProvider` in `app/(public)/layout.tsx` and instrument the 5 non-PII pilgrimage funnels via `lib/observability/analytics-events.ts` — satisfies **AC-4**
- [x] **Task 5**: Add `tests/unit/slice-e-observability-and-privacy.test.tsx` and verify `cdd:check`, `typecheck`, `lint`, `vitest`, and standalone `next build` (confirming SSG/ISR preservation) — satisfies **AC-1**..**AC-5**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule            | Automated Test / E2E Path (`covers: AC-N`)                  | Verification Gate |
| :-------- | :----------------------------- | :---------------------------------------------------------- | :---------------- |
| **AC-1**  | `CONST-SEC-04`, `CONST-SEC-06` | `web/tests/unit/slice-e-observability-and-privacy.test.tsx` | `npm test`        |
| **AC-2**  | `CONST-SEC-03`                 | `web/tests/unit/slice-e-observability-and-privacy.test.tsx` | `npm test`        |
| **AC-3**  | `CONST-SEC-04`                 | `web/tests/unit/slice-e-observability-and-privacy.test.tsx` | `npm test`        |
| **AC-4**  | `CONST-SEO-05`, `CONST-SEC-06` | `web/tests/unit/slice-e-observability-and-privacy.test.tsx` | `npm run build`   |
| **AC-5**  | `CONST-UI-04`                  | `web/tests/unit/slice-e-observability-and-privacy.test.tsx` | `npm test`        |

---

## Context, Options Considered & Consequences

### Context

Al Ramlah Travels requires production error alerting, Web Vitals, and funnel visibility without breaking our strict `Content-Security-Policy` or leaking capability tokens in URLs.

### Options Considered

1. **Option 1 — First-Party Proxied Vercel + PostHog + Sentry with Shared Privacy Scrubber**:
   - _Pros_: Works under `'self'` CSP, resists ad-blockers, protects `/documents/[token]` & `/voucher/[token]`, avoids duplicate session recorders, and stays within `$0/mo` free tiers.
   - _Cons_: Slightly more setup than raw third-party script tags.
2. **Option 2 — Merge Vercel Agent's Bare `<Analytics />` + Third-Party Script Tags**:
   - _Pros_: 2 lines of code.
   - _Cons_: Leaks capability tokens in URLs, gets blocked by `proxy.ts` CSP and browser ad-blockers, and omits Web Vitals, funnels, and crash alerting.

### Rationale

Option 1 satisfies all security, CSP, SEO/ISR, and Hobby/Free-tier requirements.

### Consequences

- **Positive**: Immediate Vercel Analytics & Speed Insights on deploy; drop-in activation of PostHog & Sentry via env vars.
- **Negative / Tradeoffs**: `POST /api/monitoring` handles browser Sentry envelopes as lightweight serverless invocations when client crashes occur.
- **Neutral**: Zero database schema changes required.
