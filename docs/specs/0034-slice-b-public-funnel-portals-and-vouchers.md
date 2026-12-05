# 0034. Slice B Public Funnel, Portals, Vouchers & SEO/Attribution Integrity

**Date**: 2026-12-04
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #58
**Constitutional Invariants**: `CONST-DOM-01`, `CONST-DOM-03`, `CONST-DOM-04`, `CONST-DOM-05`, `CONST-DOM-06`, `CONST-DOM-07`, `CONST-DOM-08`, `CONST-DOM-09`, `CONST-SEO-01`, `CONST-SEO-03`, `CONST-SEO-05`, `CONST-UI-03`, `CONST-UI-04`, `CONST-UI-05`
**Owned Paths (Touch Boundary)**:
- `web/lib/domain/{vendor-sync,voucher-itinerary}.ts`, `web/lib/umrah/flight-matrix-engine.ts`, `web/lib/constants/brand.ts`
- `web/app/actions/{public-booking,applications,quotes}.ts`, `web/app/api/public/umrah-flights/[slug]/options/route.ts`
- `web/app/(public)/**`, `web/app/admin/(dashboard)/applications/[id]/voucher/page.tsx`, `web/app/robots.ts`, `web/next.config.ts`
- `web/components/public/**`, `web/components/planner/**`, `web/components/seo/**`, `web/components/layout/whatsapp-fab.tsx`
- `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx`
**UI Surface Mode**: Persuade

---

## Summary

Slice B resolves 16 public booking funnel, self-service portal, voucher, flight matrix, Custom Builder, URL prefill, and SEO/attribution issues from the full system audit. It removes unauthenticated `/track` seat-locking self-approval so seats deduct only on admin approval after verified deposit, eliminates premature `403` passport portal tokens on unpaid quotes, fixes broken `/status` and `#track-status` links across UI and Resend emails, enforces private-room minimum occupancy, adds `childrenWithoutBed` pricing and retail infant markup, wires multi-departure batch selection, hydrates Group Package hotels and flights onto vouchers, and restores ISR and Gate B SEO parity.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Pilgrim, I want online Umrah package and group ticket bookings to link directly to `/track?trackRef=...`, display accurate batch prices and room rules, let me include children without beds, confirm my quote online without hitting `403`/`404` pages, and print complete hotel/flight vouchers once my deposit is verified.
- As an Operations Owner, I want live airline and group seats locked strictly upon staff approval after deposit verification, raw vendor infant net costs protected by retail markup, and Custom Builder / URL prefill / UTM touchpoints validated end-to-end.

**Acceptance criteria**:
- **AC-1**: When a pilgrim submits via `createInstantCatalogBookingAction`, the action shall return `statusPath: "/track?trackRef=..."` and `documentPortalPath: null` (leaving `documentPortalToken*` un-minted while unpaid `quoted`), and when calling `respondToApplicationQuoteAction({ decision: "accept" })`, the system shall verify `expectedAgreedTotalPkr` against `agreedTotalPkr` and record customer acceptance (`decisionAt`, `audit_logs`) without setting `status = "approved"` or deducting `booked_seats`.
- **AC-2**: When booking an Umrah package online, the drawer and server shall enforce minimum bed-occupying travellers (`adults + childrenWithBed`) per room tier (`sharing >= 1`, `double >= 2`, `triple >= 3`, `quad >= 4`, `quint >= 5`), support `childrenWithoutBed` (`1` airline seat, `0` hotel beds, billed at `childWithoutBedPricePkr > 0`), and apply positive retail markup to vendor `netInfant` via `computeVendorInfantRetailPricePkr`.
- **AC-3**: When inspecting multi-departure Umrah packages on `/umrah-packages` or `/umrah-packages/[slug]`, `/api/public/umrah-flights/[slug]/options` and `queryPublicFlightHotelOptions` shall honor `departureId` batch price overrides, `UmrahFlightOptionsMatrix` shall switch active batches on `"art:select-batch"`, and `[slug]/page.tsx` shall preserve ISR (`revalidate = 3600`) by reading `?opt=` inside a `<Suspense>` client hydrator.
- **AC-4**: When rendering `/voucher/[token]` or `/admin/applications/[id]/voucher`, the system shall require `verifiedLedgerPaid > 0` without `depositRequiredPkr` inflation, hydrate Group Package Makkah/Madinah hotels, `selectedRoomType`, and `groupDeparture` / `groupTicket` flight details via `resolveGroupBookingItinerary`, wrap sacred Arabic in `<ArabicText lang="ar" dir="rtl">`, and display pillar-accurate quote labels on `/track`.
- **AC-5**: When navigating from Home Search Hero, `/umrah-visa`, or `/ziyarat` into `/custom-umrah` or `/group-tickets`, URL hydrators shall carry `arrivalDate`, `nights`/`departureDate`, `adults`, `children`, `infants`, regional gateways (`MUX`, `SKT`, `PEW`, `UET`, `LYP`), and `includeZiyarat`, `submitCustomApplication` shall enforce stay-night sums, private-room bed counts, active catalog checks, `luggageCapacity`, and sanitized errors, and `WhatsAppFab` shall react immediately to `"art:utm-updated"`.
- **AC-6**: All `/status`, `/#track-status`, `/#journey-builder`, Resend quotation email `portalUrl`, `robots.ts` (`/track`), `/terms` Clause 2, `hajj-2027` closed-season deactivation, `PublicFooter` zero-`www.` links (`GB-06`), and `UmrahCityGatewayView` `<ArabicText>` invariants shall pass cleanly.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Schema-Compatible Domain Hardening with Explicit Customer Quote Confirmation & Voucher Itinerary Hydration

Preserve PostgreSQL `chk_applications_traveller_invariants` (`children = childrenWithBed + childrenWithoutBed`, `bed_and_seat_count = adults + children`) and hydrate Group Package hotels/flights dynamically so Slice B lands with zero destructive schema churn prior to Slice C.

**Implementation skills**:
- `architect` · `develop` · `test` · `impeccable` · `hallmark`

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
No DDL migration required in Slice B:
- `applications.children = childrenWithBed + childrenWithoutBed`
- `applications.bed_and_seat_count = adults + children` (satisfies `chk_applications_traveller_invariants` and airline seat counts)
- `applications.decision_at` while `status === "quoted"` (with `decision_at >= quote_sent_at`) + `"pilgrim.quote.accepted"` `audit_logs` entry tracks customer confirmation prior to admin `approved`.

### State Transitions
- `quoted` + pilgrim `respondToApplicationQuoteAction("accept")` -> stays `quoted` (`decisionAt = now`, `0` seats locked) -> Admin verifies deposit & clicks Approve -> `approved` (`SELECT ... FOR UPDATE` locks `bedAndSeatCount` seats + mints `documentPortalToken*` + sends `"portal_unlocked"` email).

### API Surface (Server Actions & Route Handlers)
| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `createInstantCatalogBookingAction` | Server Action | Public + `public:booking-submit` (`12/10m`) | `instantCatalogBookingSchema` | `kind`, `roomType`, `adults`, `children`, `childrenWithoutBed`, `infants` | `{ referenceNumber, statusPath: "/track?trackRef=...", documentPortalPath: null }` | `422`, `429` |
| `respondToApplicationQuoteAction` | Server Action | Public + ref/phone constant-time + rate limit | `respondToQuoteSchema` | `referenceNumber`, `customerPhone`, `decision`, `expectedAgreedTotalPkr?` | `{ status: "quoted", quoteAcceptedByCustomer: true }` | `403`, `409` (`TOCTOU`), `422` |
| `GET /api/public/umrah-flights/[slug]/options` | Route Handler | Public + rate limit | `queryParamsSchema` | `departureId?`, `roomType?`, `sort?` | Batch-accurate `PublicFlightHotelOptionDto[]` | `400`, `404`, `429` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `createInstantCatalogBookingAction` | `agreedTotalPkr` | `(adults + childrenWithBed) * unitRetailPkr + childrenWithoutBed * childWithoutBedRetailPkr + infants * infantRetailPkr` |
| `computeVendorInfantRetailPricePkr` | Retail `infantPricePkr` | `netInfantPkr + max(2500, pct_or_quarter_fixed_bump)` (`0` when `netInfantPkr <= 0`, `CONST-DOM-03` & `CONST-SEO-03`) |
| `voucher-loader.ts` & Admin Voucher | `recordedPaid` & Group Hotels/Flights | Strict `SUM(application_payments.amount_pkr WHERE verified_at IS NOT NULL)` (`> 0`) + `resolveGroupBookingItinerary` |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: Unauthenticated callers can no longer transition `applications.status` to `"approved"` or lock `group_departures` / `group_tickets` seats. All catalog booking Server Actions share the `"public:booking-submit"` rate-limit bucket.
- **Wholesale Cost & PII Redaction**: `computeVendorInfantRetailPricePkr` ensures raw wholesale `netInfant` is never serialized to public RSC/JSON (`CONST-SEO-03`); `submitCustomApplication` sanitizes unexpected DB errors before returning to the client.

### UI & Design Direction
- **Surface Mode**: `Persuade` (storefront/builder), `Operate` (`/track`), `Read` (guides/terms/vouchers)
- **Theme & Token Discipline**: Locked Haramain light theme, Base UI `render` composition, `<ArabicText lang="ar" dir="rtl">` on city gateways and vouchers, `tabular-nums` across all PKR breakdowns.

### Configuration Required
None — no new environment variables required.

---

## Build Plan

- [x] **Task 1**: Enroll `Spec 0034`, add `/status -> /track` redirect, disallow `/track` in `robots.ts`, fix `quotes.ts` email `portalUrl`, align `/terms` Clause 2, and remove `"www."` from `BRAND_SOCIAL_URLS.facebook` — satisfies **AC-6**
- [x] **Task 2**: Implement `computeVendorInfantRetailPricePkr`, `MIN_HOTEL_BEDS_BY_ROOM_TYPE`, `departureId`-aware matrix options, ISR `[slug]` `<Suspense>` `?opt=` hydrator, `childrenWithoutBed` booking drawer/action math, un-minted unpaid document tokens, and `UmrahCityGatewayView` `<ArabicText>` — satisfies **AC-1**, **AC-2**, **AC-3**, **AC-6**
- [x] **Task 3**: Harden `respondToApplicationQuoteAction` (no self-approval seat drain + `expectedAgreedTotalPkr` check), build `resolveGroupBookingItinerary` for public/admin vouchers and `/track`, enforce `verifiedLedgerPaid > 0` without `depositRequiredPkr` inflation, and enforce `submitCustomApplication` server invariants + `luggageCapacity` — satisfies **AC-1**, **AC-4**, **AC-5**
- [x] **Task 4**: Fix `setDepartureDate` guard order, add `Visa Only` BRN/residency confirmation, hydrate search/spoke URL prefills (`arrivalDate`, `nights`, pax, regional gateways, `includeZiyarat`), wire reactive `"art:utm-updated"` `wa.me` links, and honor Hajj closed-season deactivation — satisfies **AC-5**, **AC-6**
- [x] **Task 5**: Add `tests/unit/slice-b-public-funnel-and-vouchers.test.tsx`, align updated quote-acceptance and `robots.ts` tests, and verify all release gates — satisfies **AC-1**..**AC-6**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-DOM-07`, `CONST-DOM-08` | `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx` | `npm test` |
| **AC-2** | `CONST-DOM-03`, `CONST-DOM-05`, `CONST-SEO-03` | `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx` | `npm test` |
| **AC-3** | `CONST-SEO-05` | `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx` | `npm test` + `npm run build` |
| **AC-4** | `CONST-DOM-08`, `CONST-UI-03` | `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx` | `npm test` |
| **AC-5** | `CONST-DOM-04`, `CONST-DOM-06`, `CONST-SEO-05` | `web/tests/unit/slice-b-public-funnel-and-vouchers.test.tsx` | `npm test` |
| **AC-6** | `CONST-SEO-01`, `CONST-DOM-09`, `CONST-UI-03` | `web/tests/seo/gate-b-seo-invariants.test.ts` | `npx vitest run tests/seo` |

**Critical Test Scenarios**:
- **Happy Path**: Multi-batch package selection, `Quad` booking with 4 bed occupants + 1 child without bed + 1 marked-up infant, `/track?trackRef=...` quote confirmation, and complete hotel/flight voucher rendering after verified deposit, covers **AC-1**..**AC-4**.
- **Failure / Concurrency / Idempotency**: Solo adult rejected from private `Quad`/`Double` room; concurrent `agreedTotalPkr` edit rejected by `expectedAgreedTotalPkr` check; `0`-paid `/track` accept locks `0` seats, covers **AC-1**, **AC-2**.
- **AuthZ / Redaction / A11y**: Zero raw vendor `netInfant` leak; zero `"www."` footer links (`GB-06`); `<ArabicText lang="ar" dir="rtl">` present on city gateways and vouchers, covers **AC-2**, **AC-4**, **AC-6**.

**Release Gates Required**:
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npx vitest run tests/unit tests/seo` & non-DB W3/W6 suites
- `npm run build` & `npm run ui:lint -- app/(public) components/public components/planner components/seo`
- `npm run cdd:check`

---

## Context, Options Considered & Consequences

### Context
Following Slice A's security and RBAC foundation, Slice B closes the public booking, portal, voucher, and SEO gaps so online pilgrims experience zero `403`/`404` dead ends and agency seat inventory cannot be drained without deposit verification.

### Options Considered
1. **Option 1 — Keep Online Bookings `quoted`, Separate Pilgrim Quote Confirmation from Admin Seat-Locking Approval**:
   - *Pros*: Immediate transparent PKR summary for customers while protecting live airline/group seat blocks until staff verifies payment.
   - *Cons*: Requires staff click to lock seats after deposit transfer.
2. **Option 2 — Force All Online Package Bookings into `pending_quote`**:
   - *Pros*: Staff reviews every request before quoting.
   - *Cons*: Hides published retail package totals right after checkout and increases SLA load.

### Rationale
Option 1 matches owner policy (`A1`–`A3`) and `CONST-DOM-07`, preserving instant transparent pricing while closing unpaid seat exhaustion and `403` token bugs.

### Consequences
- **Positive**: Zero unpaid seat drain, restored `"portal_unlocked"` emails, complete hotel/flight vouchers, child-without-bed support, and 100% green Gate B SEO invariants.
- **Negative / Tradeoffs**: Solo travellers must pick `Sharing` online or request a Custom Quote for private multi-bed rooms.
- **Neutral**: Pre-existing `applications` schema remains untouched ahead of Slice C's ledger/enum migration.

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`Spec 0033`](./0033-slice-a-security-rbac-and-guardrails.md)
