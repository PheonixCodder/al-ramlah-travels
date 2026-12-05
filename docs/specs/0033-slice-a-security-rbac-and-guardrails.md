# 0033. Slice A Security, Dual RBAC, R2 Isolation & Guardrails

**Date**: 2026-12-04
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #57
**Constitutional Invariants**: `CONST-SEC-01`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-05`, `CONST-SEC-06`, `CONST-SEC-07`, `CONST-SEC-08`, `CONST-OMNI-04`, `CONST-SEO-01`, `CONST-UI-04`
**Owned Paths (Touch Boundary)**:
- `.mcp.json`, `.gemini/settings.json`, `.agents/plugins/al-ramlah-workspace/mcp_config.json`
- `web/lib/env.ts`, `web/lib/trigger/env.ts`, `web/lib/rate-limit.ts`, `web/lib/auth.ts`, `web/lib/auth-guard.ts`, `web/proxy.ts`, `web/next.config.ts`
- `web/app/api/auth/[...all]/route.ts`, `web/app/api/media/[...key]/route.ts`, `web/app/api/admin/vendor-sync/route.ts`
- `web/app/admin/(dashboard)/**`, `web/components/layout/{admin-sidebar,admin-topbar,command-palette}.tsx`, `web/components/admin/**`
- `web/app/actions/{groups,catalog,quotes,command-lookup,social-scheduler}.ts`
- `web/lib/storage/{r2,upload-security}.ts`
- `web/scripts/{_guard,sync-vendors,db-backup}.ts`, `web/drizzle.config.ts`, `web/db/seed.ts`
- `web/tests/unit/slice-a-security-hardening.test.ts`
**UI Surface Mode**: Operate

---

## Summary

Slice A closes 12 security, dual RBAC, wholesale redaction, storage isolation, and operational guardrail findings uncovered by the full system audit. It enforces mandatory password rotation on the server before any admin action or query executes, restricts Studio and Settings mutations to super admins, strips all wholesale SAR and vendor net costs from staff responses, routes private PII media to an isolated Cloudflare R2 bucket with binary magic byte verification, locks trusted proxy IP extraction for Vercel, and prevents local CLI scripts from mutating production targets without explicit confirmation.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As a Super Admin, I want wholesale SAR rates, vendor net PKR costs, supplier markups, unverified IBANs, and Studio/Catalog/Settings mutations restricted strictly to `super_admin` so that `staff` accounts operate on retail quoting and desk workflows without margin or configuration exposure.
- As a Security Owner, I want forced first-login password rotation (`mustChangePassword = true`), trusted Vercel IP extraction, strict production origins, private R2 bucket routing, magic-byte upload checks, and CLI target guards enforced server-side so that client spoofing or accidental commands cannot bypass controls.

**Acceptance criteria**:
- **AC-1**: When `TRUSTED_PROXY_MODE` resolves to `"vercel"` (or `VERCEL=1`), `extractClientIp` and Better Auth `ipAddressHeaders` shall read strictly `x-vercel-forwarded-for` (ignoring spoofed `X-Forwarded-For` and `X-Real-IP`), while strict production `allowedOrigins` and `trustedOrigins` exclude wildcard `*.vercel.app` and hardcoded `.vercel.app` hosts.
- **AC-2**: While `session.user.mustChangePassword === true`, `requireAdmin()`, `requireSuperAdmin()`, and admin API route guards shall reject mutations/reads with `403 Forbidden`, `AdminDashboardLayout` shall render `<MandatoryPasswordChangeGate>` without mounting `<AdminSidebar>` or `<AdminTopbar>` (`Cmd+K`), and `proxy.ts` shall allow `GET /admin/login?change_password=1` without redirect loops.
- **AC-3**: While authenticated as `staff` (`role !== "super_admin"`), `/admin/settings` and `getSystemConfigHealthAction` shall deny access, `/admin/studio` (`groups.ts`) and `/admin/catalog` shall operate strictly read-only, and `/admin/catalog`, `/admin/applications/[id]` (including nested `groupPackage`, `groupTicket`, `multiHotelOptions`, and `rateHints`), and `command-lookup.ts` shall serialize zero wholesale `*Sar`, `net*Pkr`, `markup*`, or `supplier*` fields.
- **AC-4**: When storing, presigning, reading, or deleting objects matching `PRIVATE_MEDIA_PREFIXES` (`passports/`, `receipts/`, `quotes/`, `quotations/`, `whatsapp-media/`), `lib/storage/r2.ts` shall route to `R2_PRIVATE_BUCKET_NAME` (with safe fallback to `R2_BUCKET_NAME` and a `/admin/settings?tab=health` warning when unset), `/api/media/[...key]` shall emit `noarchive, nosnippet` and `Referrer-Policy: no-referrer`, and receipt/catalog/social managed R2 commits shall verify 512-byte magic headers.
- **AC-5**: When running `scripts/sync-vendors.ts`, `scripts/db-backup.ts`, `drizzle.config.ts`, or `db/seed.ts` without explicit remote confirmation flags, non-local targets (`alramlahtravels.com`, `*.neon.tech`) and operational seat/markup overwrites shall be refused or skipped, and plaintext MCP keys and retired pre-`OD-12` scripts shall be removed.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Layered Server-First Defense-in-Depth with Non-Breaking Pre-Migration R2 Fallback

Enforce every RBAC, password-rotation, origin, IP, and upload check inside server guards (`auth-guard.ts`, `rate-limit.ts`, `r2.ts`, `upload-security.ts`) while mirroring clean read-only states in `Operate` UI components.

**Implementation skills**:
- `architect` · `develop` · `test` · `better-auth-best-practices` · `better-auth-security-best-practices`

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
No PostgreSQL DDL changes required in Slice A (schema & enum migrations are scheduled in Slice C).

### State Transitions
- `user.mustChangePassword = true` -> blocks all `requireAdmin()` / `requireSuperAdmin()` Server Actions and Admin API routes (`403`) until `POST /api/auth/change-password` sets `mustChangePassword = false`.
- `user.isActive = false` -> blocks `sendResetPassword` and `onPasswordReset` in addition to immediate session deletion in `auth-guard.ts`.

### API Surface (Server Actions & Route Handlers)
| Endpoint / Action | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `groups.ts` mutations (`upsert*`, `clone*`, `toggle*`, `delete*`) | Server Action | `requireSuperAdmin()` | `groupPackageSchema` / `groupTicketSchema` | Package, batch, or ticket payload | `{ success: true, ... }` | `401`, `403`, `422` |
| `getSystemConfigHealthAction` | Server Action | `requireSuperAdmin()` | N/A | None | `ConfigHealthSnapshot` (incl. `R2_PRIVATE_BUCKET_NAME`) | `401`, `403` |
| `POST /api/admin/vendor-sync` | Route Handler | Bearer `VENDOR_SYNC_TOKEN` or `super_admin` + `30/60s` rate limit | `alRamlahVendorSyncPayloadV2Schema` | JSON (`<= 10 MB`) | Ingestion summary | `401`, `403`, `413`, `429` |
| `GET /api/media/[...key]` | Route Handler | HMAC query token or `enforceRouteAdminAuth` | Path segment sanitizer | `key`, `exp`, `sig` | `302` presigned R2 GET (`R2_PRIVATE_BUCKET_NAME`) | `400`, `401`, `403`, `404` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `extractClientIp` / Better Auth | Client IP string for rate-limit buckets | `x-vercel-forwarded-for` (`vercel`), `cf-connecting-ip` (`cloudflare`), `x-real-ip` (`nginx`) via `TRUSTED_PROXY_MODE` |
| `r2.ts` `selectBucketForKey` | Target S3 Bucket name | `R2_PRIVATE_BUCKET_NAME \|\| R2_BUCKET_NAME` for `PRIVATE_MEDIA_PREFIXES`; `R2_BUCKET_NAME` for public prefixes (`CONST-SEC-06`) |
| `applications/[id]/page.tsx` (`staff`) | `rateHints`, `net*Pkr`, `markup*`, `*Sar`, `supplier*` | Forced `null` / `0` when `session.user.role !== "super_admin"` (`CONST-SEC-04`) |
| `catalog/page.tsx` (`staff`) | `*Sar`, `sarToPkrRate`, `transportRates` | Forced `0` / `null` / `[]` when `session.user.role !== "super_admin"` (`CONST-SEC-04`) |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: `requireAdmin()` and `requireSuperAdmin()` enforce both `isActive === true` and `mustChangePassword === false`. `/admin/settings` and `/admin/studio` mutations enforce `super_admin`.
- **Input & XSS/SSRF Hygiene**: All R2 managed asset commits (`receipts/`, `hotels/`, `cms/`, `social-media/`) verify 512-byte magic signatures via `sniffAllowedBinaryMagicBytes`, rejecting HTML/SVG/XML polyglots.
- **Wholesale Cost & PII Redaction**: 100% of `*Sar`, nested `net*Pkr`, `markup*`, `supplierName`/`supplierPrefix`, `rateHints`, and unverified `officialIban` values are stripped from `staff` RSC props and `Cmd+K` results.

### UI & Design Direction
- **Surface Mode**: `Operate` (`../../DESIGN.md`, `../../PRODUCT.md`)
- **Theme & Token Discipline**: Locked Haramain light theme (`forcedTheme="light"`), `@base-ui/react` `render` composition, clean read-only state for `staff` in Studio & Catalog (hiding mutation controls rather than showing broken buttons).

### Configuration Required
- `AL_RAMLAH_COMPOSIO_CONSUMER_KEY`: Local developer MCP consumer key interpolated by `.mcp.json`.
- `R2_PRIVATE_BUCKET_NAME` (optional, recommended in production): Dedicated private Cloudflare R2 bucket with no public custom domain or `r2.dev` access for `passports/`, `receipts/`, and `quotes/`.
- `TRUSTED_PROXY_MODE` (optional): Explicit proxy trust mode (`vercel | cloudflare | nginx | none`; auto-detects `"vercel"` when `VERCEL=1`).

---

## Build Plan

- [x] **Task 1**: Scrub plaintext MCP keys, add `R2_PRIVATE_BUCKET_NAME` + `TRUSTED_PROXY_MODE` env parsing, lock production `allowedOrigins`/`trustedOrigins`, block inactive user password resets, and implement mode-aware `extractClientIp` — satisfies **AC-1**, **AC-5**
- [x] **Task 2**: Enforce `mustChangePassword === false` in `auth-guard.ts`, unmount Topbar/Sidebar during `<MandatoryPasswordChangeGate>`, short-circuit parallel Admin RSC pages, and allow `/admin/login?change_password=1` in `proxy.ts` — satisfies **AC-2**
- [x] **Task 3**: Gate `/admin/settings` and `/admin/studio` (`groups.ts`) to `super_admin`, hide `staff` mutation buttons across Studio & Catalog, and deep-redact `*Sar`, nested `net*Pkr`, `rateHints`, and `supplier*` across Catalog, Dossier, and `Cmd+K` — satisfies **AC-3**
- [x] **Task 4**: Route `PRIVATE_MEDIA_PREFIXES` to `R2_PRIVATE_BUCKET_NAME` with fallback + Health check note, harden `/api/media/[...key]` headers, enforce 512-byte magic-byte verification on receipt/catalog/social commits, and bound `POST /api/admin/vendor-sync` (`10 MB`, `30/60s`) — satisfies **AC-4**
- [x] **Task 5**: Guard `sync-vendors.ts`, `db-backup.ts`, `drizzle.config.ts`, and `db/seed.ts` against accidental production mutations, delete 3 retired pre-`OD-12` scripts, and add `tests/unit/slice-a-security-hardening.test.ts` — satisfies **AC-1**..**AC-5**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / E2E Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SEC-05`, `CONST-SEC-08` | `web/tests/unit/slice-a-security-hardening.test.ts` | `npm test` |
| **AC-2** | `CONST-SEC-01`, `CONST-SEC-02` | `web/tests/unit/slice-a-security-hardening.test.ts` | `npm test` |
| **AC-3** | `CONST-SEC-02`, `CONST-SEC-04`, `CONST-OMNI-04` | `web/tests/unit/slice-a-security-hardening.test.ts` | `npm test` |
| **AC-4** | `CONST-SEC-06`, `CONST-SEC-07`, `CONST-SEO-01` | `web/tests/unit/slice-a-security-hardening.test.ts` | `npm test` |
| **AC-5** | `CONST-SEC-08` | `web/tests/unit/slice-a-security-hardening.test.ts` | `npm test` + `npm run cdd:check` |

**Critical Test Scenarios**:
- **Happy Path**: `super_admin` accesses Studio/Catalog/Settings/Dossier with full controls while Vercel `x-vercel-forwarded-for` drives rate limiting and `R2_PRIVATE_BUCKET_NAME` isolates `passports/` & `receipts/`, covers **AC-1**, **AC-3**, **AC-4**.
- **Failure / Concurrency / Idempotency**: Spoofed `X-Forwarded-For` ignored on Vercel; HTML/SVG polyglot disguised as `.jpg` receipt rejected and purged; `sync-vendors.ts` targeting `alramlahtravels.com` refused without `--confirm-target`, covers **AC-1**, **AC-4**, **AC-5**.
- **AuthZ / Redaction / A11y**: `mustChangePassword = true` session rejected (`403`) by `requireAdmin()`; `staff` session denied on `/admin/settings` and `groups.ts` mutations and receives `0` `*Sar` / `net*Pkr` / `rateHints` / `supplierName` leaks, covers **AC-2**, **AC-3**.

**Release Gates Required**:
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npm test` (hermetic `.env.audit` on `127.0.0.1:54329`)
- `npm run build` & `npm run ui:lint -- app/admin components/admin components/layout`
- `npm run cdd:check` (`node scripts/verify-cdd.mjs`)

---

## Context, Options Considered & Consequences

### Context
The December 2026 swarm audit identified 12 security, RBAC, storage-isolation, and operational-guardrail gaps across `web/` that must be sealed first before refactoring public booking state machines and financial ledgers in Slices B–D.

### Options Considered
1. **Option 1 — Server-Guard Enforcement + Optional Pre-Migration `R2_PRIVATE_BUCKET_NAME` Fallback**: Enforce all checks in server guards (`auth-guard.ts`, `r2.ts`, `upload-security.ts`, `_guard.ts`) while falling back to `R2_BUCKET_NAME` with a Health warning until the second Cloudflare R2 bucket is provisioned.
   - *Pros*: Zero downtime on current deployments while immediately enabling full bucket isolation once `R2_PRIVATE_BUCKET_NAME` is set.
   - *Cons*: Requires operator action in Cloudflare Dashboard to complete physical bucket separation.
2. **Option 2 — Hard-Fail Production Boot Without `R2_PRIVATE_BUCKET_NAME`**: Immediately throw in `parseEnv()` if `R2_PRIVATE_BUCKET_NAME` is unset.
   - *Pros*: Forces immediate bucket creation.
   - *Cons*: Breaks production deploys before Cloudflare bucket & object migration are ready.

### Rationale
Option 1 matches the owner's rollout preference (`A1`–`A4`), sealing all server-side RBAC, password-rotation, IP-spoofing, origin, and script-safety gaps immediately without breaking active deployments.

### Consequences
- **Positive**: Eliminates `staff` wholesale/margin leakage, `mustChangePassword` Server Action bypasses, `X-Forwarded-For` brute-force bypasses on Vercel, and accidental CLI writes to live production.
- **Negative / Tradeoffs**: `staff` can no longer create or edit packages/tickets in `/admin/studio`; intentional production script runs now require explicit `--confirm-target` / `--confirm-env` flags.
- **Neutral**: Existing R2 private objects remain readable via automatic `404` fallback to `R2_BUCKET_NAME` after `R2_PRIVATE_BUCKET_NAME` is enabled.

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md)
- [ ] Provision private Cloudflare R2 bucket (`al-ramlah-private`, zero public custom domain / `r2.dev` disabled) and set `R2_PRIVATE_BUCKET_NAME` in Vercel production environment.
- [ ] Rotate the previously exposed Composio consumer key in the Composio dashboard.
