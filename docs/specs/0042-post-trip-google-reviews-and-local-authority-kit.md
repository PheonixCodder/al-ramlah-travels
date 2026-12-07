# 0042. Post-Trip Google Review Engine, Printable Askari 10 Desk QR & Pakistan NAP Citation Kit

**Date**: 2026-12-07
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #66
**Constitutional Invariants**: `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEO-04`, `CONST-UI-01`, `CONST-UI-03`, `OD-02`, `OD-10`, `OD-12`
**Owned Paths (Touch Boundary)**:

- `web/lib/seo/google-review-qr.ts`, `web/lib/security/mailer.ts`
- `web/app/actions/google-review-outreach.ts`, `web/trigger/schedules.task.ts`
- `web/components/admin/applications/post-trip-review-card.tsx`, `web/app/admin/(dashboard)/applications/[id]/page.tsx`
- `web/components/public/google-review-qr-card.tsx`, `web/app/(public)/contact/page.tsx`, `web/app/(public)/voucher/[token]/page.tsx`
- `web/components/admin/settings/local-authority-kit-card.tsx`, `web/components/admin/catalog/settings-client.tsx`
- `web/tests/unit/slice-62-google-reviews-and-local-authority.test.tsx`
  **UI Surface Mode**: Operate (`/admin/applications/[id]`, `/admin/settings`) & Read (`/contact`, `/voucher/[token]`)

---

## Summary

Slice 62 operationalizes Al Ramlah Travels' real-world Local Map Pack & E-E-A-T authority loop without violating `OD-10` or Google's User-Contributed Content Policy: it wires `BRAND_GOOGLE_REVIEW_URL` (`placeid=ChIJMSIefoEPGTkRVNq64NmWRjE`) into Admin Dossier 1-click post-trip WhatsApp & Email invitations, an automated 48h–14d post-return Trigger.dev review email step (strictly at-most-once via immutable `audit_logs`), scannable Haramain SVG QR cards on `/contact` and `/voucher/[token]`, and a self-serve Official Credentials (`NTN`/`DTS`) + Printable Askari 10 Desk QR Placard + 12-Directory Pakistan NAP Citation Kit inside `/admin/settings`.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:

- As an Operations Staff member, I want a 1-click WhatsApp & Email post-trip Google review request card on approved pilgrim dossiers so returning families receive a warm, policy-compliant *"Umrah Mubarak"* message with our direct Askari 10 Google Maps review link.
- As a returning or walk-in Askari 10 pilgrim, I want a scannable QR code and direct button on `/contact`, my `/voucher/[token]`, and the Lahore HQ reception desk to leave an honest Google review in 10 seconds.
- As a `super_admin`, I want a self-serve Local Authority & NAP Citation Kit in `/admin/settings` where I can save official `NTN`/`DTS` numbers privately, print an A4/A5 Askari 10 desk QR placard, and copy character-for-character NAP details across 12 Pakistani & global business directories.

**Acceptance criteria**:

- **AC-1**: `lib/seo/google-review-qr.ts` shall generate deterministic, zero-network Haramain Emerald (`#0A3622` on `#FAF7F0`) SVG QR codes for `BRAND_GOOGLE_REVIEW_URL`, build neutral policy-compliant WhatsApp/Email review invitations (zero star-gating or review incentives, `OD-10`), and expose a 12-directory Pakistan & global NAP citation registry matching `AL_RAMLAH_BRAND` character-for-character.
- **AC-2**: `sendPostTripGoogleReviewEmail` (`lib/security/mailer.ts`), `app/actions/google-review-outreach.ts` (`requireAdmin()`, Zod UUID validated, rate-limited), and `PostTripReviewCard` (`app/admin/(dashboard)/applications/[id]/page.tsx`) shall enable 1-click WhatsApp (`wa.me` via `lib/phone.ts`) and Email review invitations on `approved` dossiers, logging `action = "application.google_review_requested"` in `audit_logs` and displaying last-sent status.
- **AC-3**: `runPostReturnGoogleReviewOutreach` (`trigger/schedules.task.ts`, invoked non-fatally within `slaOverdueQuoteMonitorSchedule` to preserve the 5 Trigger.dev Cloud cron slots) shall automatically email at-most-once post-return Google review invitations for `approved` dossiers (`deposit_paid` or `paid_in_full`) with non-empty `customerEmail` whose anchor `returnDate` is `2–14` PKT days in the past and have zero prior `"application.google_review_requested"` `audit_logs` rows.
- **AC-4**: `GoogleReviewQrCard` (`components/public/google-review-qr-card.tsx`) mounted on `/contact` and `/voucher/[token]`, plus `LocalAuthorityKitCard` (`components/admin/settings/local-authority-kit-card.tsx`) mounted in `SettingsClient` (`/admin/settings`), shall render scannable SVG QR codes, printable reception desk placard support, self-serve `NTN`/`DTS` Schema.org status indicators, and 1-click NAP citation copy buttons with `0` `sloplint` violations and `0` fake star/rating claims (`OD-10`).

---

## Decision & Implementation Skills

**Chosen option**: Immutable `audit_logs`-Deduplicated Post-Trip Review Outreach + Pure-SVG QR Cards + Self-Serve `/admin/settings` Local Authority Kit

**Implementation skills**:

- `scope` · `architect` · `develop` · `seo-local` · `impeccable` · `hallmark` · `test` · `sync`

---

## Feature Design & Value Sourcing

### API Surface (Server Actions)

| Endpoint / Action                       | Method        | Auth Guard       | Validation                       | Key Inputs          | Key Outputs                         | Key Errors      |
| :-------------------------------------- | :------------ | :--------------- | :------------------------------- | :------------------ | :---------------------------------- | :-------------- |
| `sendGoogleReviewRequestEmailAction`    | Server Action | `requireAdmin()` | `z.object({ applicationId })`    | `{ applicationId }` | `{ success: true, sentAt: string }` | `401`/`403`/msg |
| `recordGoogleReviewWhatsappClickAction` | Server Action | `requireAdmin()` | `z.object({ applicationId })`    | `{ applicationId }` | `{ success: true, sentAt: string }` | `401`/`403`/msg |

### Value Sourcing

| Action / Surface                     | Value Produced / Displayed                              | Authoritative Source                                             |
| :----------------------------------- | :------------------------------------------------------ | :--------------------------------------------------------------- |
| Google Maps review destination & QR  | `https://search.google.com/local/writereview?placeid=…` | `BRAND_GOOGLE_REVIEW_URL` (`lib/constants/brand.ts`)             |
| Outreach idempotency & last-sent tag | Timestamp & channel (`email` / `whatsapp` / `cron`)     | `audit_logs` (`action = 'application.google_review_requested'`)  |
| Regulatory badge status (`NTN`/`DTS`) | Verified vs pending Schema.org `PropertyValue` state    | `agency_settings` (`dtsLicense`, `ntnNumber`, `moraNumber`, `iataCode`) |

### Security, AuthZ, Zod & SAR-Redaction Check

- **RBAC & Honesty (`CONST-SEC-02`, `OD-10`)**: Server Actions enforce `requireAdmin()`, Zod UUID validation, and rate limiting (`20/10m`); public and admin surfaces emit zero fabricated review counts or `AggregateRating` markup, and outreach copy invites honest feedback neutrally without incentives.

### UI & Design Direction

- **Surface Mode**: `Operate` (`/admin/applications/[id]`, `/admin/settings`) & `Read` (`/contact`, `/voucher/[token]`), locked to [DESIGN.md](../../DESIGN.md) light Haramain tokens (`#0A3622`, `#FAF7F0`, `--gold-text`, `<ArabicText lang="ar" dir="rtl">`, `tabular-nums`, zero raw literal em-dashes in JSX).

---

## Build Plan

- [x] **Task 1**: Build `lib/seo/google-review-qr.ts` with SVG QR generation (`qrcode`), neutral post-trip WhatsApp/Email templates, return-date eligibility math, and the 12-directory Pakistan NAP citation registry — satisfies **AC-1**
- [x] **Task 2**: Add `sendPostTripGoogleReviewEmail` (`lib/security/mailer.ts`), `app/actions/google-review-outreach.ts`, `PostTripReviewCard` on `/admin/applications/[id]`, and `runPostReturnGoogleReviewOutreach` in `trigger/schedules.task.ts` — satisfies **AC-2**, **AC-3**
- [x] **Task 3**: Build `GoogleReviewQrCard` on `/contact` & `/voucher/[token]` and `LocalAuthorityKitCard` in `/admin/settings` (`SettingsClient`), plus gitignored workspace `media-drop/` guide — satisfies **AC-4**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule            | Automated Test / E2E Path (`covers: AC-N`)                     | Verification Gate |
| :-------- | :----------------------------- | :------------------------------------------------------------- | :---------------- |
| **AC-1**  | `OD-10`, `OD-12`               | `web/tests/unit/slice-62-google-reviews-and-local-authority.test.tsx` | `npm test`        |
| **AC-2**  | `CONST-SEC-02`, `OD-02`        | `web/tests/unit/slice-62-google-reviews-and-local-authority.test.tsx` | `npm run ui:lint` |
| **AC-3**  | `OD-02`, `CONST-SEC-04`        | `web/tests/unit/slice-62-google-reviews-and-local-authority.test.tsx` | `npm test`        |
| **AC-4**  | `CONST-UI-01`, `CONST-UI-03`   | `web/tests/unit/slice-62-google-reviews-and-local-authority.test.tsx` | `npm run ui:lint` |

---

## Context, Options Considered & Consequences

### Context

Technical and programmatic SEO pages establish relevance, while verified Google Maps reviews from real returning pilgrims, consistent Pakistan business directory NAP citations, and self-serve regulatory credential display compound Local Map Pack and organic domain authority over time.

### Options Considered

1. **Option 1 — `audit_logs`-Deduplicated Post-Trip Review Outreach + Pure-SVG QR Cards + Self-Serve `/admin/settings` Local Authority Kit**:
   - _Pros_: Zero database schema migration, zero extra Trigger.dev cron slot consumed, 100% compliant with Google Maps review policies and `OD-10`, and lets `super_admin` enter `NTN`/`DTS` privately in `/admin/settings`.
   - _Cons_: None.
2. **Option 2 — Third-Party Review Widget Embeds**:
   - _Pros_: Pre-made widgets.
   - _Cons_: Injects third-party tracking scripts (`CSP` risk), hurts Core Web Vitals, and risks `OD-10` schema violations.

### Rationale

Option 1 keeps everything first-party, fast, privacy-safe, and strictly compliant with `CONST-*` and `OD-10`.

### Consequences

- **Positive**: Automates real Google review collection after every completed Umrah trip and equips the Lahore HQ desk with printable QR and NAP citation tooling.
- **Negative / Tradeoffs**: None.
- **Neutral**: Zero database schema migrations or extra Trigger.dev schedule slots required.
