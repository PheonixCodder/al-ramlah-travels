# Al Ramlah Travels (`سفريات الرملة`) — Security Audit, Google Business Profile Playbook & Live Funnel Smoke Report

- **Spec**: `Spec 0033` — Ramadan Umrah 2027 Hub, IndexNow Indexing, Security Hardening & Askari 10 Local Launch (`AC-6`, `AC-7`)
- **Audit Scope**: Read-only security & bug hunt across `web/app/api/**` (`12` Route Handlers), `web/app/actions/**` (`11` Server Action modules), auth/proxy/storage/SSRF guards, Admin RSC redaction boundaries; Local SEO / Google Business Profile launch playbook for Askari 10, Lahore Cantt; non-destructive HTTP `GET` smoke check of `https://alramlahtravels.com`
- **Codebase Modification Policy**: Strictly read-only on all application source code (zero edits made to `web/app/**`, `web/lib/**`, `web/components/**`, or `web/db/**`)
- **Database Safety (`CONST-SEC-08`)**: Zero production mutations or test writes; live smoke checks used read-only HTTP `GET` requests only
- **Executed**: `2026-12-02` (`16:12 UTC` live HTTP probe)

---

## Executive Summary

| Severity | Count | Summary |
|---|---:|---|
| **Critical** | **0** | None identified. Authentication bypass, SQL injection, arbitrary file read/write, SSRF, unauthenticated R2/OAuth/vendor-sync access, and public wholesale SAR leaks are blocked. |
| **High** | **0** | None identified. Public registration is blocked (`403`), live DB `isActive` revocation invalidates sessions immediately, seat reservations execute under `SELECT ... FOR UPDATE`, and private pilgrim media routes require HMAC tokens or active admin sessions. |
| **Medium** | **3** | Role-boundary & defense-in-depth findings: (`1`) unredacted SAR supplier/catalog rates passed to `staff` on `/admin/catalog` (`CONST-SEC-04` / `T-061` drift) and aggregate `totalSar` hints in RSC props on `/admin/applications/[id]`; (`2`) `requireAdmin()` permitted on retail Group Package/Departure/Ticket CRUD in `groups.ts` with `pkgCode`-keyed `multiHotelOptions` wholesale JSONB overwrite risk; (`3`) `respondToApplicationQuoteAction` omits a per-reference rate-limit bucket (`status-tracker:ref` exists on `lookupApplicationStatus`, missing on quote response). |
| **Low** | **3** | Hardening improvements: (`1`) `clientSubmissionId` idempotency lookup runs before `enforceRateLimit()` across 5 public submission actions; (`2`) raw `err.message` returned in non-catalog `catch` blocks (plus minor OAuth `AUDIT_E2E_LOCAL` parity and `BELOW_NET_COST_FORBIDDEN` threshold oracle); (`3`) `/group-tickets` returns a `4.30 MB` initial HTML document in production (`HTTP 200`, `4.54s`, zero leaked wholesale fields). |
| **Pass** | **Verified** | Public sign-up block (`CONST-SEC-01`), live DB session revocation (`CONST-SEC-02`), edge CSP/HSTS/robots headers (`web/proxy.ts`), 12/12 API routes AuthN/AuthZ, upload magic-byte + active-content filtering, SSRF IP/DNS blocking (`ssrf-guard.ts`), OAuth HKDF state + origin lockdown, public SEO wholesale SAR stripping (`CONST-SEO-03`), and `FOR UPDATE` transactional seat holds (`CONST-DOM-07`). |

> **Bottom Line**: **No `Critical` or `High` security vulnerabilities were found.** The public booking funnel, private document portal (`/documents/[token]`), voucher gate (`/voucher/[token]`), OAuth Social Scheduler, Vendor MCP Sync webhook, and private media proxy (`/api/media/[...key]`) are safe for production operation. The three `Medium` findings center on tightening internal `staff` vs `super_admin` redaction boundaries and adding a per-reference rate-limit bucket on quote acceptance.

---

## 1. Read-Only Security & Bug Hunt Audit

Guided by `services/security-audit-skill/` and `services/Claude-BugHunter/` methodologies (Next.js App Router `"use server"` exposure, AuthN/AuthZ, Zod input validation, `CONST-SEC-04`/`CONST-SEO-03` redaction, `rate_limit_buckets` coverage, SSRF/path traversal/open redirect hygiene, and transactional concurrency).

### 1.1 Attack Surface Inventory (`12` API Routes + `11` Server Action Modules)

#### A. API Route Handlers (`web/app/api/**`)

| Route Handler | Methods | AuthN / AuthZ Guard | Zod / Input Check | Rate Limit / Abuse Control | Status |
|---|---|---|---|---|---|
| `web/app/api/health/route.ts` | `GET` | Public liveness; `?deep=1` requires `HEALTHCHECK_BEARER_TOKEN` (`timingSafeEqual`) or `super_admin` (`401` if unauthenticated) | Query param `deep` check | `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow` | **Pass** |
| `web/app/api/auth/[...all]/route.ts` | `GET`, `POST` | Hard-blocks `/api/auth/sign-up/*` (`403` + `recordAuditLog`); `requireAdmin` enforced via Better Auth session + `isActive` DB lookup | Better Auth built-in validation; logs password change revocation | DB-backed Better Auth session limits | **Pass** |
| `web/app/api/admin/vendor-sync/route.ts` | `POST` | `VENDOR_SYNC_TOKEN` (`>=24` chars, `crypto.timingSafeEqual`) or active `super_admin` (`staff` -> `403`) | `alRamlahVendorSyncPayloadV2Schema.safeParse(body)` | Transactional upsert + audit log | **Pass** (`Low` raw `err.message` catch at `:138-141`) |
| `web/app/api/media/[...key]/route.ts` | `GET` | Private-prefix allowlist (`isPrivateMediaKey`), `10m` HKDF HMAC token OR `enforceRouteAdminAuth` | `decodeURIComponent` + `sanitizeStorageKey` traversal strip | `302` presigned R2 URL (`600s`), `no-store`, `nosniff`, `noindex` | **Pass** (`Low` raw `err.message` catch at `:101-104`) |
| `web/app/api/uploads/presign/route.ts` | `POST` | `enforceRouteAdminAuth`; `hero-slides/` escalated to `enforceRouteSuperAdminAuth` | `presignRequestSchema` + blocked `.html`/`.svg`/`.js`/`.xml` + `sanitizeUploadFolder` | Enforces exact byte limits (`50 MB` images/docs, `250 MB` video) | **Pass** (`Low` raw `err.message` catch at `:152-154`) |
| `web/app/api/uploads/local/route.ts` | `PUT`, `POST` | `404` in production unless `AUDIT_E2E_LOCAL=1`; otherwise `enforceRouteAdminAuth` (`super_admin` for `hero-slides/`) | `sniffAllowedBinaryMagicBytes` + active extension rejection | Bounded `25 MB` payload buffer read | **Pass** (`Low` raw `err.message` catch at `:276-282`) |
| `web/app/api/documents/[token]/presign/route.ts` | `POST` | `PORTAL_TOKEN_PATTERN` + constant-time hash verify + `approved` & verified-payment gate + signed phone-session cookie | `pilgrimPresignSchema` + `validatePilgrimDocumentMimeAndSize` | Dual `rate_limit_buckets`: `doc-portal-presign:ip` & `:token` (`30/900s`) | **Pass** (`Low` raw `err.message` catch at `:329-335`) |
| `web/app/api/documents/[token]/local-upload/route.ts` | `PUT` | `404` in production unless `AUDIT_E2E_LOCAL=1`; token + unlock gate + signed phone cookie + `passports/<appId>/<travellerId>/` slot check | `z.string().uuid()` + `MAX_PILGRIM_DOCUMENT_BYTES` (`10 MB`) | Relies on subsequent `commitPilgrimDocumentUploadAction` 512B sniffing | **Pass** |
| `web/app/api/oauth/social/[provider]/route.ts` | `GET` | `requireSuperAdmin()` before inspecting params/queries (`T-069`, `OD-07`) | `socialProviderIdSchema.safeParse` + `resolveValidatedOAuthAppOrigin` | HttpOnly `SameSite=Lax` HMAC state + PKCE cookies (`15m`) | **Pass** |
| `web/app/api/oauth/social/[provider]/callback/route.ts` | `GET` | `requireSuperAdmin()` + `verifySignedOAuthState` (HMAC + single-use cookie + `timingSafeEqual`) | `socialProviderIdSchema` + origin lock (rejects non-HTTPS/localhost in prod) | Redirects only to relative paths under validated `appOrigin` | **Pass** (`Low` minor `AUDIT_E2E_LOCAL` parity at `:121`) |
| `web/app/api/oauth/social/[provider]/composio-callback/route.ts` | `GET` | `requireSuperAdmin()` + `verifySignedOAuthState` | Allowlists `"instagram"` / `"facebook"` + validated `appOrigin` | Redirects only under validated `appOrigin` | **Pass** |
| `web/app/api/public/umrah-flights/[slug]/options/route.ts` | `GET` | Public read-only sanitized DTO endpoint | `queryParamsSchema` (`offset <= 5000`, `limit <= 600`) | `s-maxage=60, stale-while-revalidate=300`; wholesale stripped | **Pass** |

#### B. Server Action Modules (`web/app/actions/*.ts`, `"use server"`)

| Action Module | Exports | Guard & Validation Summary | Audit Verdict |
|---|---|---|---|
| `applications.ts` | `9` | Public submissions use `strict*Schema` (`zod`) + honeypot + `enforceRateLimit`; `generateApplicationReference` uses `requireAdmin()`; `respondToApplicationQuoteAction` uses constant-time E.164 check + `FOR UPDATE` seat lock. | **`Medium`** (`respondToApplicationQuoteAction` lacks `:ref` bucket); **`Low`** (`clientSubmissionId` check pre-rate-limit) |
| `public-booking.ts` | `1` | `createInstantCatalogBookingAction`: honeypot + `instantCatalogBookingSchema` + `rate_limit_buckets` (`12/600s`) + server-side price recalculation. | **`Low`** (`clientSubmissionId` replay check pre-rate-limit) |
| `pilgrim-documents.ts` | `13` | Public portal/actions enforce token constant-time match, `approved` + verified payment gate, phone 2FA cookie, `30/900s` rate limits, `512B` binary magic-byte sniffing, `FOR UPDATE` slot locking; admin helpers check `requireAdmin()` / `requireSuperAdmin()` + `isDrizzleExecutor()` (`tx` parameter cannot be forged via JSON). | **Pass** |
| `quotes.ts` | `7` | `requireAdmin()` on quoting/payments/vouchers/email; `exportApplicationsCsvAction` requires `requireSuperAdmin()`; `saveDirectBookingPricingAction` blocks `staff` from reading/modifying `supplierNetCostPkr`, `commissionPkr`, `supplierId`, `internalAdminNotes`; transactional `FOR UPDATE` seat locks. | **`Low`** (raw `err.message` catch + minor `BELOW_NET_COST_FORBIDDEN` oracle) |
| `catalog.ts` | `42` | `41/42` exports enforce `requireSuperAdmin()` (`getSystemConfigHealthAction` uses `requireAdmin()` with zero secrets); strict Zod + `sanitizeOperationalError()` strips SQL errors. (Companion RSC page `catalog/page.tsx` has **`Medium`** SAR disclosure to `staff`.) | **Pass** (Action layer; see `SEC-01` for `/admin/catalog` RSC) |
| `groups.ts` | `12` | `upsert*`, `toggle*`, `delete*`, `clone*` call `requireAdmin()` (allowing `staff` mutations); `isSuperAdmin` gates wholesale fields, while `submitGroupBooking` / `submitHajjInquiry` delegate to rate-limited public actions. | **`Medium`** (retail mutations open to `staff` + `pkgCode`-keyed `multiHotelOptions` wholesale clobbering); **`Low`** (raw `err.message`) |
| `vendor-sync.ts` | `8` | `7/8` require `requireSuperAdmin()` (`getAdminFlightOptionsAction` & `toggleInventoryActiveAction` use `requireAdmin()`); `getAdminFlightOptionsAction` blanks `net*` & `vendorExternalRef` for `!isSuperAdmin`. | **`Low`** (`toggleInventoryActiveAction` open to `staff`; raw `err.message` catches) |
| `command-lookup.ts` | `2` | `requireAdmin()` + Zod + `isSuperAdmin` redaction on `supplierNetCostPkr`/`commissionPkr` search results; `convertCommandLookupToApplicationAction` snapshots server catalog pricing without leaking net cost in returned payload (`internalAdminNotes` stays server-side). | **`Low`** (raw `err.message` at `:760`) |
| `cms.ts` | `14` | `upsert*`, `toggle*`, `delete*`, `reorder*`, `deleteContactMessage` enforce `requireSuperAdmin()`; `updateContactMessageStatus` uses `requireAdmin()`; `submitContactMessage` delegates to rate-limited `submitPublicContactInquiryAction`. | **Pass** |
| `social-scheduler.ts` | `22` | Token/OAuth account management (`getPendingSocialAccountCandidatesAction`, `selectSocialAccountCandidateAction`, `refreshSocialIntegrationTokenAction`, `disconnect*`, `delete*`, `saveManual*`) strictly require `requireSuperAdmin()`; post scheduling/analytics use `requireAdmin()`; `sanitizeIntegrationMetadata` strips secrets. | **`Low`** (raw `err.message` catches; minor missing Zod on optional `limit` filter at `:1028`) |
| `trigger-realtime.ts` | `7` | `requireAdmin()` on all actions + `ALLOWED_OBSERVABLE_TASK_IDS` allowlist + entity-tag authorization (`verifyRealtimeTagAuthorization`) + `15m` read-only Trigger.dev tokens. | **`Low`** (raw `err.message` catches) |

---

### 1.2 Detailed Findings (`Medium` & `Low`)

#### `SEC-01` (`Medium`): Unredacted Wholesale SAR Catalog Tariffs & `rateHints.*.totalSar` Exposed to `staff` Sessions

- **Constraint Violated**: `CONST-SEC-04` (`Role-based wholesale cost isolation`), `web/app/admin/AGENTS.md` (`T-061`: wholesale net costs & SAR supplier costs redacted for non-`super_admin`).
- **Locations**:
  - `web/app/admin/(dashboard)/catalog/page.tsx:43-44, 66-150`
  - `web/components/admin/hubs/catalog-hub-client.tsx:177-231`
  - `web/components/admin/catalog/visa-client.tsx:239-290`
  - `web/components/admin/catalog/transport-client.tsx:528-544`
  - `web/app/admin/(dashboard)/applications/[id]/page.tsx:149-190, 287-288` (`web/lib/domain/quote-hints.ts:4-19`)
- **Verified Behavior**:
  1. In `web/app/admin/(dashboard)/catalog/page.tsx:93-95`, only `suppliers` is conditional on `isSuperAdmin`. Full unredacted rows from `hotels` (`sharingPriceSar`, `roomPriceSar`, `quadPriceSar`, `triplePriceSar`, `doublePriceSar`, meal SAR prices), `visaRates` (`priceSar`, `withoutMasarPriceSar`, `withMasar10/15/21/28DaysSar`), `vehicles` (`defaultRateSar`, `ziyaratRateSar`), `transportSectors` (`sharedBusRateSarPerPax`, `terminalParkingFeeSar`), `transportRates` (`rateSar`), and `agencySettings.sarToPkrRate` are queried and passed in React Server Component props to `<CatalogHubClient>` even when `session.user.role === "staff"`.
  2. `<VisaClient>` (`visa-client.tsx:239-290`) and `<TransportClient>` (`transport-client.tsx:528-544`) render the SAR rate figures directly in the browser UI for `staff`, contrasting directly with `web/app/admin/(dashboard)/studio/page.tsx:329-397`, `web/app/actions/vendor-sync.ts:387-402`, and `web/app/actions/command-lookup.ts:291-292,379-380`, which strip/null SAR & wholesale fields for `!isSuperAdmin`.
  3. On `web/app/admin/(dashboard)/applications/[id]/page.tsx:192-208`, dossier fields (`supplierId`, `supplier`, `supplierNetCostPkr`, `commissionPkr`, `internalAdminNotes`) are cleanly redacted for `staff`, and `<BookingPricingAndPaymentCard>` (`booking-pricing-and-payment-card.tsx:731-795`) renders only aggregate PKR catalog hints (`rateHints.estimatedGrandTotalPkr`). However, `rateHints` passed at `:287` includes itemized `visaHint.totalSar`, `makkahHotelHint.totalSar`, `madinahHotelHint.totalSar`, `transportHint.totalSar`, `ziyaratHint.totalSar`, and `estimatedGrandTotalSar` inside the serialized RSC payload.
- **Mitigating Factors**: Only authenticated, active `staff` sessions can load `/admin/*` pages, and all `catalog.ts` write actions fail closed with `requireSuperAdmin()`.
- **Recommended Remediation**: Add an explicit `!isSuperAdmin` DTO sanitizer in `catalog/page.tsx` (zeroing/nulling all `*Sar` fields, matching `studio/page.tsx:329-397`), and strip `*.totalSar` / `estimatedGrandTotalSar` from `rateHints` in `applications/[id]/page.tsx` when `!isSuperAdmin`.

---

#### `SEC-02` (`Medium`): Dual-Role `requireAdmin()` on Group Inventory CRUD & `multiHotelOptions` Wholesale JSONB Overwrite Risk

- **Locations**:
  - `web/app/actions/groups.ts:239-260, 449-450, 665-714, 835-883, 1069-1132, 1301-1385, 1639-1677`
  - `web/app/actions/vendor-sync.ts:825-826` (`toggleInventoryActiveAction`)
- **Verified Behavior**:
  1. Unlike `web/app/actions/catalog.ts` (which mandates `requireSuperAdmin()` across 41/42 actions) and `web/app/actions/vendor-sync.ts` (`requireSuperAdmin()` on ingestion, markup, and initial publishing), every retail Group Package, Departure Batch, and Group Ticket CRUD export in `groups.ts` (`upsertGroupPackage:666`, `upsertGroupPackageWithBatches:714`, `toggleGroupPackageActive:836`, `deleteGroupPackage:883`, `upsertGroupDeparture:1070`, `cloneGroupDepartureBatch:1132`, `deleteGroupDeparture:1302`, `upsertGroupTicket:1385`, `toggleGroupTicketActive:1640`, `deleteGroupTicket:1677`) and `toggleInventoryActiveAction` (`vendor-sync.ts:826`) only requires `requireAdmin()`. Authenticated `staff` users can therefore modify retail PKR selling prices, toggle visibility, clone batches, or delete inventory rows.
  2. Furthermore, in `upsertGroupPackageInTx` (`groups.ts:239-256`), when `!isSuperAdmin` updates an existing package, wholesale `netSharingPkr..netDoublePkr` values inside `multiHotelOptions` JSONB are only re-attached by exact `opt.pkgCode` lookup (`existingNetMap.get(opt.pkgCode)`). Because `multiHotelOptions` defaults to `[]` if omitted in the Zod payload, a `staff` update that omits `multiHotelOptions` or changes an option's `pkgCode` silently wipes persisted `net*` wholesale fields from the JSONB column (top-level `wholesaleUpdates` at `:258` is safely skipped).
- **Mitigating Factors**: Requires an authenticated `staff` account; `upsertGroupPackage` strips top-level `supplierId`/`net*Pkr`/`markup*` updates for `!isSuperAdmin` and logs all mutations via `recordAuditLog`.
- **Recommended Remediation**: Decide per operational RBAC policy whether `staff` should be restricted from mutating catalog/group inventory (aligning `groups.ts` + `toggleInventoryActiveAction` to `requireSuperAdmin()`). If `staff` remains permitted to edit retail descriptions/batches, lock `multiHotelOptions` to `existingRow.multiHotelOptions` whenever `!isSuperAdmin`.

---

#### `SEC-03` (`Medium`): `respondToApplicationQuoteAction` Lacks a Per-Reference Rate-Limit Bucket

- **Locations**: `web/app/actions/applications.ts:2725-2785` (compare against `lookupApplicationStatus` at `2327-2366`)
- **Verified Behavior**:
  - `lookupApplicationStatus` pairs an IP limiter (`"status-tracker"`, `max: 5, windowSec: 900` at `:2331`) with a per-reference limiter (`"status-tracker:ref"`, `max: 12, windowSec: 900` at `:2356`), protecting any individual `ART-...` booking against distributed IP brute-forcing.
  - `respondToApplicationQuoteAction` enforces only `"quote-response"` keyed by `clientIp` (`max: 10, windowSec: 900` at `:2729-2732`), omitting any per-`referenceNumber` bucket (`"quote-response:ref"`). After phone matching (`:2774-2784`), `:2787` & `:2812` also differentiate between `agreedTotalPkr <= 0` and non-quotable dossier statuses (`:2815`), whereas wrong phone numbers return `GENERIC_STATUS_AUTH_ERROR`.
- **Mitigating Factors**: Protected by `verifyPilgrimPhoneConstantTime` requiring a valid E.164 / Pakistani phone with `>= 9` national digits (`application.ts:13-16`), creating a $10^7\text{--}10^8$ search space per reference code, plus `rate_limit_buckets` IP throttling.
- **Recommended Remediation**: Mirror `lookupApplicationStatus` by adding `enforceRateLimit("quote-response:ref", cleanRef, { max: 10, windowSec: 900 })` right after Zod syntax validation.

---

#### `SEC-04` (`Low`): `clientSubmissionId` Idempotency Query Runs Before `enforceRateLimit()` Across 5 Public Submission Actions

- **Locations**:
  - `web/app/actions/public-booking.ts:405-440` (`createInstantCatalogBookingAction`: idempotency replay at `:405-427` executes before `enforceRateLimit` at `:430`)
  - `web/app/actions/applications.ts`: `submitCustomApplication` (`:1058-1065` before `:1068`), `submitGroupBookingApplication` (`:1512-1531` before `:1534`), `submitGroupTicketApplication` (`:1872-1893` before `:1896`), `submitHajjInquiryApplication` (`:2142-2158` before `:2161`)
- **Verified Behavior**: Any unauthenticated caller submitting a matching `clientSubmissionId` (`8-64` chars `[a-zA-Z0-9_-]`) receives replay metadata (`referenceNumber`, `applicationId`, `agreedTotalPkr`, `whatsappHref` with `customerName`, and in `public-booking.ts:422-424` the encrypted-decrypted `documentPortalPath`) without incrementing `rate_limit_buckets`.
- **Mitigating Factors**: Real UI components (`hajj-inquiry-section.tsx:594-602`, `planner-context.tsx`, group modals) use `crypto.randomUUID()` (~122 bits entropy when supported), and `/documents/[token]` still locks all PII/uploads behind `verifyPilgrimDocumentSessionAction` (registered phone 2FA + `approved` + verified payment gate).
- **Recommended Remediation**: Move `enforceRateLimit` ahead of the `clientSubmissionId` DB query in all 5 public submission actions and replace legacy `Math.random()` fallback keys with `crypto.getRandomValues`.

---

#### `SEC-05` (`Low`): Raw `err.message` Returned in Non-Catalog `catch` Blocks & Minor Consistency Items

- **Locations**:
  - Raw `err instanceof Error ? err.message : ...` responses: `web/app/api/admin/vendor-sync/route.ts:138-141`, `web/app/api/media/[...key]/route.ts:101-104`, `web/app/api/uploads/presign/route.ts:152-154`, `web/app/api/uploads/local/route.ts:276-282`, `web/app/api/documents/[token]/presign/route.ts:329-335`, `web/app/actions/groups.ts` (`:708, 828, 1126, 1296, 1634`), `web/app/actions/quotes.ts` (`:818, 1042, 1260, 1469`), `web/app/actions/vendor-sync.ts` (`:376, 482, 808, 910, 1484, 1757, 1808`), `web/app/actions/command-lookup.ts:760`, `web/app/actions/social-scheduler.ts` (`18` catches).
  - Minor consistency observations:
    1. `web/app/api/oauth/social/[provider]/callback/route.ts:121` checks `process.env.NODE_ENV === "production"` without `!isAuditLocalE2eMode()` (unlike initiation route `/api/oauth/social/[provider]/route.ts:112-113`), affecting only local E2E TikTok tunnel handling.
    2. `web/app/actions/quotes.ts:619-628` returns `BELOW_NET_COST_FORBIDDEN` without naming the net amount, which allows an authenticated `staff` caller saving `agreedTotalPkr` values to probe the hidden `supplierNetCostPkr` floor (bounded by audit logging in `application.pricing.save`).
    3. `web/app/admin/(dashboard)/settings/page.tsx:186-232` passes `agencySettings` (including `officialIban` and `sarToPkrRate`) into read-only `<SettingsClient>` for `staff`; mutations still fail closed in `updateAgencySettings` (`catalog.ts:2386`), and the agency bank IBAN is an inbound remittance target rather than a secret credential.
- **Recommended Remediation**: Extract `sanitizeOperationalError()` from `web/app/actions/catalog.ts:200` into `web/lib/errors.ts` and reuse it across all API routes and Server Actions so unexpected SQL/Drizzle errors (`Failed query: ...`) are logged server-side and replaced with generic messages client-side.

---

#### `SEC-06` (`Low`): `/group-tickets` Initial SSR Document Size (`4.30 MB`) Observed Live

- **Location**: `https://alramlahtravels.com/group-tickets` (`web/app/(public)/group-tickets/page.tsx`)
- **Verified Behavior**: Live `GET` probe returned `HTTP 200` in `4,535.1 ms` with `4,301,987` bytes (`4.30 MB`) HTML/RSC payload. Zero wholesale/SAR fields, secrets, or stack traces were present.
- **Impact**: No security flaw, but a multi-megabyte initial document slows TTFB/FCP on Pakistani cellular networks (`3G/4G`) and bloats SSR serialization.
- **Recommended Remediation**: Paginate, group-deduplicate, or defer non-initial route slices/historical ticket descriptions out of initial RSC props while preserving above-the-fold indexable fares.

---

### 1.3 Verified Controls Checklist (`Pass` Pillars)

- **Authentication & Instant Revocation (`CONST-SEC-01`, `CONST-SEC-02`)**: `web/lib/auth.ts` disables public registration (`403` reinforced in `web/app/api/auth/[...all]/route.ts:12-52`). `web/lib/auth-guard.ts:20-52` queries PostgreSQL `user` on every request and immediately deletes all `session` rows when `!liveUser || !liveUser.isActive`.
- **Edge Security Headers & Forced-Logout Guard (`web/proxy.ts:19-160`)**: Enforces `Content-Security-Policy` (`frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` on `/documents/*`, `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet` on `/admin`, `/api`, `/voucher`, `/quote`, `/documents`, and preserves cookies safely on `/admin/login?session_expired=1` (`:143-146`).
- **SSRF, Path Traversal & Open Redirect Guards**:
  - `web/lib/security/ssrf-guard.ts:34-241` & `web/lib/social/safe-media.ts:15-79` block non-HTTPS schemes in production, embedded URL credentials, local/UNC/Windows paths, localhost/`.internal`/`.local`, numeric/hex IPs, RFC1918/loopback/CGNAT/link-local/cloud metadata (`169.254.169.254`), private IPv6 + `::ffff:` IPv4-mapped IPv6, DNS rebinding via post-resolution checks, and restrict media fetching to CDN host allowlists (`*.r2.dev`, `*.r2.cloudflarestorage.com`, `alramlahtravels.com`).
  - `web/lib/social/oauth-state.ts:43-76` enforces `https://` `NEXT_PUBLIC_APP_URL` and rejects localhost/loopback in production before any OAuth redirect.
  - `web/lib/storage/r2.ts` + `web/app/api/media/[...key]/route.ts:32-49` reject `..` traversal and enforce private-prefix allowlists + `10m` HKDF signatures.
- **Upload Validation & Magic-Byte Sniffing**: `web/lib/storage/upload-security.ts:139-160` strips active content (`<!doctype`, `<html`, `<svg`, `<script`, `<?xml`), rejects executable extensions, and `commitPilgrimDocumentUploadAction` (`web/app/actions/pilgrim-documents.ts:1749-1783`) inspects the first `512` uploaded bytes in R2, automatically deleting mismatched/spoofed objects.
- **Transactional Concurrency Locks (`CONST-DOM-07`)**: Seat reservations and releases (`adults + children`; infants = `0` seats) execute under PostgreSQL `SELECT ... FOR UPDATE` locks across `applications`, `group_departures`, `group_tickets`, and `application_documents` in `web/app/actions/quotes.ts` (`:340, 393, 427, 491, 564, 857, 1101, 1290, 1498`), `web/app/actions/applications.ts` (`:2823, 2907, 2950`), `web/app/actions/groups.ts` (`:517, 1405`), and `web/app/actions/pilgrim-documents.ts` (`:649, 862, 1826`).
- **Wholesale & PII Stripping (`CONST-SEC-04`, `CONST-SEO-03`, `OD-10`)**: Public queries (`web/lib/seo/public-queries.ts`), Schema.org JSON-LD (`web/lib/seo/json-ld.ts:25-50` stripping `<`, `>`, `&`, line separators, and unverified `aggregateRating`/`review`), and live pages emit zero SAR wholesale rates, zero `net*Pkr` figures, and zero unverified license numbers/IBANs.

---

## 2. Google Business Profile (GBP) & Local SEO Launch Playbook (`Askari 10, Lahore Cantt`)

Grounded in canonical brand truth (`web/lib/constants/brand.ts`, `web/lib/company-info.ts`, `web/app/(public)/contact/page.tsx`, `web/lib/seo/json-ld.ts`) and `web/.agents/skills/seo-local/SKILL.md` (brick-and-mortar + hybrid service model, `32%` GBP pack weight + `20%` review weight).

### 2.1 Verified Canonical NAP Block (Copy-Paste Single Source of Truth)

Use the **exact** string formatting below across Google Business Profile, Bing Places, Apple Business Connect, Facebook Page, Instagram Bio, YouTube About, and directory citations so zero NAP drift occurs against `alramlahtravels.com` and `TravelAgency` JSON-LD:

```text
Business Name:      Al Ramlah Travels
Alternate / Script: Al Ramlah Travels (سفريات الرملة)  [use only where secondary script field exists; keep GBP Name strictly "Al Ramlah Travels"]
Street Address:     Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt
City / Region:      Lahore, Punjab
Postal Code:        54810
Country:            Pakistan
Primary Phone:      +92 327 4029701   (WhatsApp & Voice Primary)
Secondary Phone:    +92 319 0462638
Email:              alramlahtravels@gmail.com
Website URL:        https://alramlahtravels.com/contact   (Recommended GBP landing URL — avoids Sterling Sky link-diversity penalty on homepage `/` while reinforcing local NAP & map signals; or `/` if tracking homepage pack clicks)
Directions / Map:   https://maps.google.com/?q=Sector+C+Askari+10+Airport+Road+Lahore+Cantt
```

#### Official Business Hours (Matched to `contact/page.tsx:52-71` & `TravelAgency` Schema)
- **Monday – Thursday & Saturday**: `09:00 AM – 08:00 PM PKT`
- **Friday**: Split shift `09:00 AM – 12:45 PM PKT`, `02:15 PM – 08:00 PM PKT` *(reflects Jummah congregational break on GBP Special/Standard Hours so Google shows accurate "Open" status during search time, pack factor #5)*
- **Sunday**: `Closed` (note in business description: *"Sunday consultations by prior appointment; 24/7 WhatsApp emergency support for active KSA pilgrims"*)

> **Schema Verification Note (`seo-local/SKILL.md:181` & `OD-10`)**: Once GBP pin verification is finalized at the shop entrance, record the exact **5+ decimal place** `latitude` and `longitude` into `web/lib/seo/json-ld.ts` (`geo: { "@type": "GeoCoordinates", latitude, longitude }`) and capture the GBP **Place ID / CID URL** into `agencySettings.mapsEmbedUrl` via `/admin/settings`. Do not invent coordinates before physical GPS confirmation (`OD-10`). Also populate `DTS`, `MoRA`, `IATA`, and `NTN` in `/admin/settings` as soon as certificates are ready so `TrustEeatCredentials` and JSON-LD `identifier` properties go live truthfully.

---

### 2.2 Primary & Secondary GBP Categories

Per `seo-local/SKILL.md:80-85`, Primary Category is the **#1 local pack ranking factor** (Whitespark score: `193`) and adding 2–4 accurate secondary categories widens long-tail local visibility without diluting relevance:

| Priority | GBP Category | Role & Intent Captured |
|---|---|---|
| **Primary Category** | **`Travel agency`** | Anchors core searches: *"travel agency askari 10"*, *"umrah agency lahore cantt"*, *"travel agency near lahore airport"* (aligns 1:1 with Schema.org `@type: "TravelAgency"`). |
| **Secondary Category 1** | **`Tour operator`** | Captures fixed-departure group Umrah packages, Ramadan 2027 batches, family itineraries, and private Makkah/Madinah hotel+transport tours. |
| **Secondary Category 2** | **`Visa and passport office`** *(or `Visa consulting service` depending on regional PK GBP taxonomy)* | Captures high-intent *"saudi umrah visa lahore"*, *"umrah e-visa fees pkr"*, and *"30 day vs 90 day umrah visa"* walk-ins. |
| **Optional Secondary 3** | **`Airline ticket agency`** *(add only after GBP stabilizes if Group Tickets become major walk-in driver)* | Supports `/group-tickets` direct PNR airfare queries (PIA, Saudia, Airblue, SereneAir, AirSial from LHE). |

---

### 2.3 Pre-Populated GBP Services List (`PKR`-Transparent & Local)

Enter these services directly inside **GBP > Edit Profile > Services** (keeps prices/wording aligned with `/umrah-visa`, `/umrah-packages`, `/custom-umrah-builder`, `/group-tickets`, `/hajj-2027`):

1. **Custom Umrah Package Planning (Lahore to JED/MED)** — Tailor-made Makkah & Madinah hotel distance tiers (`0–300m` Haram view to shuttle hotels), return flights, e-Visa, and private GMC/H1/Staria ground transfers quoted in transparent PKR.
2. **Group Umrah Packages (14, 15, 21 & 28 Days)** — Fixed-departure economy and 5-star group batches with verified seat availability and Lahore Cantt desk assistance.
3. **Ramadan 2027 Umrah Reservations** — Early-bird Ashra-e-Rehmat, Maghfirat, and Last 10 Nights Umrah packages from Lahore (`LHE`).
4. **Saudi Umrah e-Visa Processing (Pakistan)** — Short-term (`<=30` days) and long-term (`31–90` days) electronic Umrah visa issuance with Saudi health insurance and digital PDF tracking.
5. **Group Air Tickets from Lahore (`LHE`)** — Seat-verified round-trip Umrah/KSA sector group PNRs across Saudia (`SV`), PIA (`PK`), Airblue (`PA`), SereneAir (`ER`), and AirSial (`PF`).
6. **Private Makkah–Madinah Intercity Transfers & Ziyarat** — Private chauffeur-driven `JED/MED` airport pickups, Haramain High-Speed Rail booking guidance, and guided Holy Ziyarat tours.
7. **Hajj 2027 Pre-Registration & Consultation** — In-person Askari 10 family consultation and pre-registration advisory aligned with official Ministry announcements (`MoRA`).
8. **Online Dossier & Passport Portal Concierge** — End-to-end digital quotation review (`/track`), passport expiry verification (`6+` months post-return), and e-ticket/hotel voucher delivery.

---

### 2.4 Askari 10, Lahore Cantt & LHE Airport Geographic Coverage Strategy

Proximity accounts for `~55.2%` of local pack variance (`seo-local/SKILL.md:24`). Strengthen entity association around **Office No. 38, Street 1, Sector C, Askari 10** across GBP Description, GBP Posts, Photo Alt/Captions, and `/contact`:

- **Hyper-Local Micro-Neighborhoods (Askari & Cantt)**: Askari 10 (Sectors A–F), Askari 11, Askari 9, Lahore Cantt, Cavalry Ground, Sarwar Road, Fortress Stadium, Walton Road, PAF Market.
- **High-Value Adjoining Catchments (5–15 min drive)**:
  - **Allama Iqbal International Airport (`LHE`) & Airport Road** — emphasize *"5 minutes from Allama Iqbal International Airport (LHE)"* for pre-departure document collection, overseas Pakistani arrivals (`UK`, `US`, `CA`, `UAE` visiting Lahore families), and urgent passport drop-offs.
  - **DHA Lahore** (Phase 1, Phase 2, Phase 3, Phase 4, Phase 5, Phase 6, Phase 8 — right next door via Ring Road / Bhatta Chowk / Airport Road).
  - **Gulberg, Model Town & Lahore Ring Road (SL-2 / Airport Interchange)** — convenient Ring Road access for families across Greater Lahore without entering congested inner-city traffic.
- **GBP Business Description Draft (`<= 750` chars, keyword & landmark rich, zero fluff/claims)**:
  > *"Al Ramlah Travels (سفريات الرملة) is an Askari 10, Lahore Cantt pilgrimage & travel agency located minutes from Allama Iqbal International Airport (LHE) via Airport Road and Lahore Ring Road. Serving families across Askari 10, DHA Lahore, Cantt, Cavalry Ground, and overseas Pakistani communities in the UK, USA, Canada, and UAE, our Sector C office provides transparent PKR custom Umrah planning, fixed-departure group Umrah batches, Ramadan 2027 itineraries, Saudi Umrah e-Visas, private Makkah–Madinah GMC/Staria ground transport, and KSA group air tickets. Walk in Monday to Saturday (9 AM–8 PM PKT) at Office 38, Street 1, Sector C, Askari 10, or message our verified WhatsApp desk on +92 327 4029701 for an itemized ART quotation dossier."* (`740` characters)

---

### 2.5 Weekly Google Business Profile Post Cadence (`OD-12` Aligned)

Per `seo-local/SKILL.md:86`, GBP posts generate **Post Justifications** inside local pack cards. **Rule**: NEVER paste raw URLs, phone numbers with spam formatting, or `#hashtags` inside GBP Post body text (Google frequently rejects posts with inline URLs/phones); use the official **GBP CTA button** (`Call now` -> `+92 327 4029701`, or `Learn more` -> clean UTM-tagged URL such as `https://alramlahtravels.com/umrah-packages?utm_source=gbp&utm_medium=organic&utm_campaign=weekly_update`).

| Day / Slot | Post Type | Content Focus & Offer Angle | GBP CTA Button |
|---|---|---|---|
| **Monday Morning (10:00 AM PKT)** | **Update / Package Highlight** | **Custom or Group Umrah Batch of the Week**: Highlight exact Makkah/Madinah hotel distance (`e.g., <=300m`), nights split, airline (`SV`/`PK` direct from `LHE`), and starting **PKR** rate (strictly no SAR wholesale figures). Mention in-person review at Askari 10 Sector C desk. | `Learn more` -> `/umrah-packages` or `/ramadan-umrah-2027` (`?utm_source=gbp`) |
| **Wednesday Afternoon (03:00 PM PKT)** | **Educational / Saudi Policy & Visa Update** | **Umrah Visa & Passport Readiness Tip**: Clear checklist on `<=30` vs `31–90` day Umrah e-Visa rules, passport `6+` month return validity, or private `JED`/`MED` transport/Haramain train tips for elderly parents from Lahore & DHA. | `Call now` -> `+92 327 4029701` |
| **Friday (09:30 AM PKT — Pre-Jummah)** | **Offer / Group Airfare Seat Alert** | **Live LHE Group Ticket / Early-Bird Alert**: Highlight verified group PNR departures from Allama Iqbal International Airport (`LHE`) or Ramadan 2027 Ashra family cabins; share Askari 10 Jummah desk schedule (`9:00 AM–12:45 PM`, reopening `2:15 PM`). | `Learn more` -> `/group-tickets?utm_source=gbp` |

*(Optional Week-4 Monthly Rotation: replace one Wednesday slot with a **Community / Overseas Family Guide** explaining how overseas Pakistanis in UK/US/UAE can finalize Lahore parents' custom Umrah package remotely with Askari 10 HQ pickup.)*

---

### 2.6 GBP Photo & Media Checklist (`+45%` Direction Requests Driver)

Upload **5–8 real, unedited, high-resolution (`1200×900` or `4:3` / `16:9`, `<5 MB`, zero heavy flyer text overlays)** photos during launch week, then add **2 fresh photos every 2 weeks**:

- [ ] **Exterior — Street & Signage (`2` photos)**: Clear daytime view showing **Office No. 38, Street 1, Sector C, Askari 10** storefront sign + Sector C commercial lane / parking access so first-time walk-ins recognize the building immediately.
- [ ] **Interior — Consultation Desk (`2` photos)**: Clean, welcoming Haramain-themed desk seating where families review quotations (avoid staging fake crowds; show real workspace, monitors displaying itinerary planner, prayer mat/welcome signage if present).
- [ ] **Team at Work (`2` photos)**: Lead concierge/directors at the Askari 10 desk in neat professional attire (builds local trust & E-E-A-T before families hand over original passports or bank transfers).
- [ ] **Cover Photo & Brand Logo (`2` files)**: Upload clean crisp `Al Ramlah Travels` square logo (`public/logo.jpg`) as Profile Logo and clean wide architectural/office welcome photo as Cover (avoid text-heavy WhatsApp poster graphics as the GBP Cover, as Google filters text-heavy flyers).
- [ ] **Short Vertical Video (`30s`, optional Week 2)**: Quiet walk-through from Sector C entrance into Office 38 desk welcoming Lahore Cantt & DHA pilgrims (upload MP4 `<75 MB`).

---

### 2.7 Compliant Review Acquisition, Response SLA & Tier-1 Citation Checklist

Per `seo-local/SKILL.md:98-118`, review signals drive `~20%` of local pack ranking, **`74%` of consumers only trust reviews from the last 3 months**, and **review gating** (asking customers *"Were you happy?"* and only sending `4–5*` respondents to Google) violates Google Fake Engagement Policy and FTC enforcement.

1. **Zero-Gating Review Link**:
   - Generate the official GBP short review link (`https://g.page/r/<PLACE_ID>/review`) inside Google Business Profile Manager once verified.
   - Send the **same** review link equally to every completed pilgrim family 48–72 hours after return to Pakistan—never pre-screen satisfaction.
2. **Velocity Target (`No >18-Day Gaps`)**:
   - Aim for **2–4 authentic pilgrim reviews per month** on a steady cadence rather than bursting 15 reviews in week 1 and falling silent (Sterling Sky research flagged >2–3 week review droughts causing pack drops).
   - First-milestone benchmark: reach **`10+` authentic reviews at `4.5+` stars** cleanly (`seo-local/SKILL.md:103`).
3. **Dual-Channel Ask Workflow**:
   - **In-Office Askari 10 QR Card**: Physical desk tent/card for pilgrims picking up passports or tickets after smooth visa issuance.
   - **Post-Return WhatsApp Check-In (`OD-12`)**: Manual concierge follow-up message from `+92 327 4029701` welcoming the family back from Makkah/Madinah and sharing the direct Google review link (never incentivize with cash/discounts).
4. **Owner Response SLA (`<= 48h`, `88%` consumer trust boost)**:
   - Reply personally to every review referencing the **journey type & origin** naturally (e.g., *"JazakAllah Khair for trusting our Askari 10, Lahore Cantt desk for your family's Madinah & Makkah Umrah arrangements..."*) without copying templates or violating privacy (never disclose passport numbers, booking totals, or health issues).
5. **High-Impact Complementary Citations (AI Search & Apple/Bing)**:
   - **Bing Places (`bingplaces.com`)**: **Mandatory** — imports directly from verified GBP and powers **ChatGPT, Microsoft Copilot, and Amazon Alexa** local recommendations (`seo-local/SKILL.md:164, 232-233`).
   - **Apple Business Connect (`businessconnect.apple.com`)**: Essential for iPhone Maps navigation (`Askari 10`, `Airport Road`) among Lahore Cantt, DHA, and overseas UK/US/UAE visitors.
   - **Social `sameAs` Alignment**: Ensure exact NAP + `https://alramlahtravels.com` appear identically on Facebook Page, Instagram Business bio, YouTube channel description, and TikTok bio (already wired into `web/lib/constants/brand.ts:40-45`).

---

## 3. Non-Destructive Live Funnel Smoke Check (`https://alramlahtravels.com`)

Executed using a read-only Python `py -3.14` (`urllib.request`) HTTP `GET` probe against live production (`2026-12-02 16:12 UTC`). Zero forms were submitted, zero `POST`/`PUT`/`DELETE` requests were issued, and production Neon DB remained completely untouched (`CONST-SEC-08`).

### 3.1 Live HTTP `GET` Observation Matrix

| Route | HTTP Status | Latency (`ms`) | Payload Size | Canonical Link | Security Headers Verified | Functional & Zero-Leak Assertions | Verdict |
|---|---:|---:|---:|---|---|---|---|
| `/api/health` | `200` | `5251.8` | `72 B` | N/A | `X-Frame-Options: DENY`, `nosniff`, `HSTS`, `X-Robots-Tag: noindex, nofollow`, `no-store` | JSON `{"status":"ok","mode":"liveness","timestamp":"..."}`; zero leaks/traces | **Pass** |
| `/api/health?deep=1` | `401` | `1282.6` | `107 B` | N/A | `X-Frame-Options: DENY`, `nosniff`, `HSTS`, `X-Robots-Tag: noindex, nofollow`, `no-store` | Properly rejects unauthenticated readiness probe (`"status":"unauthorized"`) | **Pass** |
| `/` | `200` | `1391.6` | `486,784 B` | `https://alramlahtravels.com` | `DENY`, `nosniff`, `HSTS (2y+preload)` | `wa.me/923274029701` CTAs (`6` unique variants), Askari 10 NAP (`True`), phone (`+92 327`), email (`True`), zero leaks/traces | **Pass** |
| `/hajj-2027` | `200` | `1440.5` | `433,833 B` | `https://alramlahtravels.com/hajj-2027` | `DENY`, `nosniff`, `HSTS` | `wa.me/923274029701` (`5` unique links incl. Hajj pre-registration CTA), Askari 10 NAP, zero leaks/traces | **Pass** |
| `/umrah-visa` | `200` | `1346.9` | `375,593 B` | `https://alramlahtravels.com/umrah-visa` | `DENY`, `nosniff`, `HSTS` | `wa.me/923274029701` (`6` unique links incl. interactive PKR visa calculator quote link `PKR 42,500`), Askari 10 NAP, zero leaks | **Pass** |
| `/track` | `200` | `1758.7` | `238,532 B` | None (`noindex` expected) | `DENY`, `nosniff`, `HSTS` | Dossier form verified (`id="tracker-ref"`, `id="tracker-phone"`, `Find Booking` submit button), `wa.me/923274029701` lost-code link, Askari 10 NAP, zero leaks | **Pass** |
| `/group-tickets` | `200` | `4535.1` | `4,301,987 B` | `https://alramlahtravels.com/group-tickets` | `DENY`, `nosniff`, `HSTS` | Airline/group listings rendered, `wa.me/923274029701` links (`3` unique), Askari 10 NAP, zero leaks (`Note`: `4.30 MB` HTML payload logged in `SEC-06`) | **Pass (Note payload size)** |
| `/ramadan-umrah-2027` *(pre-deploy check)* | `404` | `1049.5` | `184,274 B` | Fallback `/` | `DENY`, `nosniff`, `HSTS` | Clean branded 404 page with `wa.me/923274029701`, Askari 10 NAP, zero stack traces (`expected 404 prior to Task 5 production push`; verify `200` + IndexNow ping post-deploy) | **Pre-Deploy (`404`)** |

### 3.2 Negative Leak Scan Verification (Across All `8` Live Responses)

Scanned all returned live bodies for:
- **SQL / ORM / Runtime Trace Markers**: `Failed query:`, `PostgresError`, `DrizzleQueryError`, `ReferenceError:`, `TypeError:`, `__next_error__`, Node/Webpack stack frame lines (`at ... (`) → **0 matches across all `8` endpoints**.
- **Wholesale SAR / Supplier Net / Secret Keys (`CONST-SEO-03`)**: `sharingPriceSar`, `netSharingPkr`, `netQuadPkr`, `supplierNetCostPkr`, `defaultRateSar`, `withoutMasarPriceSar`, `encryptedAccessToken`, `encryptedRefreshToken`, `VENDOR_SYNC_TOKEN`, `BETTER_AUTH_SECRET` → **0 matches across all `8` endpoints**.

---

## 4. Recommended Pre- & Post-Launch Follow-Up Priorities

1. **Pre-/Post-Deploy Security Hardening (Non-Blocking for Launch, Recommended Next Maintenance Patch)**:
   - Strip `*Sar` / `totalSar` props for `!isSuperAdmin` inside `web/app/admin/(dashboard)/catalog/page.tsx` and `web/app/admin/(dashboard)/applications/[id]/page.tsx` (`SEC-01`).
   - Protect `multiHotelOptions` wholesale `net*` fields and clarify `staff` write permissions in `web/app/actions/groups.ts` + `toggleInventoryActiveAction` (`SEC-02`).
   - Add per-reference bucket `"quote-response:ref"` to `respondToApplicationQuoteAction` (`SEC-03`).
   - Order `enforceRateLimit()` ahead of `clientSubmissionId` lookups in `applications.ts` / `public-booking.ts` (`SEC-04`), and centralize `sanitizeOperationalError()` across all non-catalog catch blocks (`SEC-05`).
2. **Performance Polish**: Trim/paginate `/group-tickets` SSR props to drop initial HTML weight well below `4.30 MB` (`SEC-06`).
3. **Deployment Check (`Task 5` Verification)**: After deploying Spec 0033 Tasks 1–3 to Vercel production, re-run a read-only `GET https://alramlahtravels.com/ramadan-umrah-2027` check to confirm transition from `404` -> `200`, confirm `https://alramlahtravels.com/sitemap.xml` includes `/ramadan-umrah-2027`, and confirm IndexNow `200`/`202` submission.
4. **Local Launch Week-1 Execution**: Verify GBP at `Office No. 38, Street 1, Sector C, Askari 10, Airport Road, Lahore Cantt`, publish the `5–8` real storefront/office photos, apply the Monday/Wednesday/Friday post cadence, submit Bing Places + Apple Business Connect, and capture the verified 5+ decimal GPS pin for `TravelAgency` JSON-LD.
