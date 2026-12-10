# 0045. Jinnah Travels Public API MCP (`jinnah-travels-mcp`) & Fourth-Vendor Drip Sync Integration

**Date**: 2026-12-08
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #69
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-08`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SYNC-01`, `CONST-SYNC-02`, `CONST-SYNC-03`
**Owned Paths (Touch Boundary)**:
- Sibling MCP repository: `C:/dev/jinnah-travels-mcp/**`
- `web/db/schema/suppliers.ts`, `web/db/seed.ts`, `web/drizzle/0012_add_jinnah_vendor_adapter.sql`, `web/drizzle/meta/_journal.json`
- `web/lib/validations/{vendor-sync,catalog}.ts`, `web/lib/domain/vendor-sync.ts`, `web/lib/vendor-sync-runner/**`
- `web/components/admin/studio/vendor-sync-inbox-client.tsx`
- `.mcp.json`, `.mcp.example.json`, `web/.mcp.json`, `.gemini/settings.json`, `.agents/plugins/al-ramlah-workspace/{mcp_config,mcp_config.example}.json`
- `web/tests/unit/{vendor-drip-sync-runner,vendor-sync-engine}.test.ts`
- `web/docs/specs/0045-jinnah-travels-mcp-and-fourth-vendor-drip-sync.md`, `web/docs/audit/runbooks/RB-11-vendor-drip-sync-ops.md`, `web/docs/CONSTITUTION.md`, `web/docs/audit/OWNER_DECISIONS.md`, `web/docs/INDEX.md`, `web/docs/scope/scope.md`
**UI Surface Mode**: Operate (Admin Studio badge label addition only)

---

## Summary

Slice 65 builds `C:\dev\jinnah-travels-mcp` as a pure Node 22 `fetch()` MCP server, CLI, and localhost coordinator (`127.0.0.1:8791`) for Jinnah International Travel & Tours (`https://api.jinnahtravel.com/api/v1`) and integrates Jinnah as the fourth automated supplier (`jinnah` / `jinnah_mcp` / `JNH`) inside Al Ramlah Travels. Because Jinnah's public `/api/v1/groups` endpoint returns 70 primary flight departures (`1,227` packages) in 1 request while `/api/v1/packages` (`pageSize <= 60`, `24` pages) holds 12 extra flight blocks (`1,439` packages total), the unified drip runner hydrates Jinnah in two calm phases without bursts while remaining paused (`enabled: false`) by default.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As the Agency Owner (`super_admin`), I want a fourth vendor MCP (`jinnah-travels-mcp`) that reads Jinnah Travel's public Umrah group departures, full package matrices, and Haramain hotel directory with zero Chrome overhead and zero request bursts, publishing into Al Ramlah Travels with a configurable `+PKR 10,000` default Umrah markup.
- As an AI Concierge / Quoting Operator, I want 11 read-only `jinnah_*` MCP tools (search, compare, details, hotel directory, redacted WhatsApp quote formatting, and `al-ramlah-vendor-sync/v2` export/push) mounted across all workspace agent harnesses.

**Acceptance criteria**:
- **AC-1**: `C:\dev\jinnah-travels-mcp` shall operate via pure Node 22 `fetch()` (zero Playwright/Chrome dependencies) with a single-owner coordinator on `127.0.0.1:8791` (`x-jinnah-token` in `~/.jinnah-travels-mcp/token`), enforcing a strictly **`GET`-only** path allowlist (`/health`, `/groups`, `/packages`, `/packages/UP-\d+`, `/hotels`, `/hotels/[slug]`) and hard-blocking all `POST`/mutation/tracking endpoints (`/posters/render`, `/alerts`, `/inquiries`, `/page-views`, `/events`) before touching the network.
- **AC-2**: `C:\dev\jinnah-travels-mcp/src/site/pacing.ts` shall enforce `concurrency = 1` FIFO execution, `4,000–8,000ms` randomized human jitter between HTTP calls, proactive backoff/cooldown when `ratelimit-remaining <= 10`, and **zero automatic retries** on HTTP `429`, `403`, `502`, `503`, `504`, or Cloudflare challenge responses — immediately persisting a 60-minute `~/.jinnah-travels-mcp/cooldown.json` circuit breaker (`CONST-SYNC-02`).
- **AC-3**: `jinnah_format_quote` shall strip 100% of `jinnahtravel.com`, `Jinnah`, `UP-*`, `UG-*`, `fullumrahpackage.com`, and net/margin internals from pilgrim-facing quotes, while `jinnah_export_alramlah` (`vendor: "jinnah"`, `schemaVersion: "al-ramlah-vendor-sync/v2"`) shall map `sharing`, `quad`, `triple`, `double`, `childNoBed` (`-> childWithoutBed`), and `infant` PKR rates (applying optional `commissionDeductionPkr` defaulting to `0`), keep `quint: null` (`"On Request"` per `CONST-DOM-03`), format baggage (`"23"` -> `"23 kg"`, `"23+23"` -> `"2 × 23 kg (46 kg)"`), and support both `syncMode: "groups_snapshot"` and `syncMode: "packages_page"` (`page`, `pageSize <= 60`).
- **AC-4**: PostgreSQL `vendor_adapter` (`web/db/schema/suppliers.ts` + additive Drizzle migration `0012_add_jinnah_vendor_adapter.sql`), `web/db/seed.ts`, `web/lib/validations/{vendor-sync,catalog}.ts`, `web/lib/domain/vendor-sync.ts`, and `web/components/admin/studio/vendor-sync-inbox-client.tsx` shall register `"jinnah_mcp"` / `"jinnah"` (`name: "Jinnah International Travel & Tours"`, `slug: "jinnah"`, `codePrefix: "JNH"`, `defaultUmrahMarkupPkr: 10_000`, `defaultTicketMarkupPkr: 4_000`, `defaultUpskyDeductionPkr: 0`).
- **AC-5**: `web/lib/vendor-sync-runner/*` (`npm run vendor:sync`) shall support `--vendor=jinnah` across a Two-Phase Drip cycle: Phase 1 makes 2 paced `GET`s (`/groups?soldOut=false&pageSize=100&page=1` + `/hotels`), merges with cached `/packages` options in `~/.alramlah-vendor-sync/jinnah-packages-cache.json` (pruning departed flights `< todayPkt`), and delta-pushes changed matrices; Phase 2 trickles `jinnahPagesPerCycle` (default `5`, clamped `1..8`) pages of `/packages?soldOut=false&pageSize=60&page=<cursor>` per cycle (`4–8s` jitter), attaching `reconciliation.activePackageRefs` **only** after a full `1..totalPages` sweep completes (`CONST-SYNC-03`).
- **AC-6**: All 6 workspace MCP configuration files (`.mcp.json`, `.mcp.example.json`, `web/.mcp.json`, `.gemini/settings.json`, `.agents/plugins/al-ramlah-workspace/mcp_config.json`, `mcp_config.example.json`) shall mount `"jinnah"` pointing to `jinnah-travels-mcp/dist/index.js`, and `~/.alramlah-vendor-sync/config.json` shall remain `enabled: false` (paused) with no Windows Scheduled Task installed by default (`CONST-SYNC-01`, `CONST-SYNC-03`).
- **AC-7**: Both `C:\dev\jinnah-travels-mcp` (`8/8` CDD gates, Vitest hermetic fixture suite, `tsc` build) and `c:\dev\al-ramlah-travels\web` (`8/8` CDD gates, `typecheck`, `lint`, hermetic `.env.audit` Vitest suite) shall pass with `0` live network requests to `jinnahtravel.com` or `neon.tech` (`CONST-SEC-08`).

---

## Decision & Implementation Skills

**Chosen option**: Pure Node 22 `fetch()` MCP + `:8791` Single-Owner Coordinator + Two-Phase (`/groups` Snapshot + Paginated `/packages` Cursor) Drip Sync with `+PKR 10,000` Default Markup.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
- Additive PostgreSQL enum migration `web/drizzle/0012_add_jinnah_vendor_adapter.sql`:
  `ALTER TYPE "public"."vendor_adapter" ADD VALUE IF NOT EXISTS 'jinnah_mcp';`
- Idempotent supplier row in `web/db/seed.ts` & `ensureVendorSupplierTx` (`web/lib/domain/vendor-sync.ts`): `slug = 'jinnah'`, `code_prefix = 'JNH'`, `vendor_adapter = 'jinnah_mcp'`, `umrah_markup_mode = 'fixed_pkr'`, `umrah_markup_value = 10000`, `ticket_markup_mode = 'fixed_pkr'`, `ticket_markup_value = 4000`, `upsky_commission_deduction_pkr = 0`.

### State Transitions
- **Jinnah Pagination Cursor (`state.json.jinnahCursor`)**: `page 1` → advances by `1..5` pages/cycle (`pageSize = 60`) → when `page >= totalPages`, sets `sweepCompletedOnce = true`, records `lastFullSweepAtIso`, emits `activePackageRefs` union for safe reconciliation, and wraps `nextPage` back to `1`.

### API Surface (MCP Tools & Sync Contract)
| Tool / Endpoint | Method | Auth / Safety Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `jinnah_status` .. `jinnah_push_alramlah` (`11` tools) | MCP Stdio / HTTP `:8791` | `GET`-only allowlist + `x-jinnah-token` + 60m `cooldown.json` | `shapes.*` (`src/core.ts`) | Filters (`route`, `airline`, `month`, `nights`, `maxDistance`, `syncMode`, `page`) | Ranked packages, redacted quotes, or `al-ramlah-vendor-sync/v2` | `JinnahCooldownError` (`429/403/5xx`), `BlockedPathError` |
| `POST /api/admin/vendor-sync` | Route Handler | Bearer `VENDOR_SYNC_TOKEN` or `super_admin` | `alRamlahVendorSyncPayloadV2Schema` (`vendor: "jinnah"`) | Flight-grouped `UG-*` packages (`UP-*` `hotelOptions[]`) + `calculatorCatalog.hotels` | `{ ok, stagedPackages, autoPublishedPackages, syncedHotels }` | `401`, `403`, `422`, `429` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `flightGroupKey` & grouped `vendorExternalRef` | `UG-xxxxxx` (or deterministic flight composite fallback) | `groupCode` from `GET /api/v1/groups` & `GET /api/v1/packages` |
| `hotelOptions[].optionRef` | `UP-xxxxxx` | `code` from `GET /api/v1/groups` (`packages[]`) & `GET /api/v1/packages` |
| `trueNetPkr.{sharing,quad,triple,double,childWithoutBed,infant}` | Published PKR minus optional `commissionDeductionPkr` (`0` default); `quint = null` | `prices.{sharing,quad,triple,double,childNoBed,infant}.price` (`CONST-DOM-03`) |
| Seeded Jinnah Retail Markup | `+PKR 10,000` (`fixed_pkr`, editable in `/admin/studio`) | `VENDOR_METADATA_MAP.jinnah.defaultUmrahMarkupPkr` & `web/db/seed.ts` |
| `includesZiyarat` | `true` when complimentary Ziyarat service present | `services[]` (`taif-ziyarat`, `makkah-ziyarat`, `madina-ziyarat`) |

### Security, AuthZ, Zod & SAR-Redaction Check
- **Strict Read-Only Boundary**: `jinnah-travels-mcp` rejects all non-`GET` methods and non-allowlisted paths, sends `0` analytics beacons (`/page-views`, `/events`), and aborts with a 60-minute cooldown on any `429/403/5xx` or Cloudflare challenge without attempting bypass.
- **AuthZ & Wholesale Redaction**: `POST /api/admin/vendor-sync` requires `VENDOR_SYNC_TOKEN` or `requireSuperAdmin()`; `staff` sessions stay redacted from `net_*` and markup columns (`CONST-SEC-04`), and public RSC/JSON-LD queries strip all `net_*` columns (`CONST-SEO-03`).

### UI & Design Direction
- **Surface Mode**: `Operate` (`/admin/studio` Vendor Sync Inbox adds `"Jinnah Travels MCP"` label to `ADAPTER_BADGE_LABELS` using existing locked light Haramain tokens).

### Configuration Required
- Optional `~/.jinnah-travels-mcp/.env` (`ALRAMLAH_SYNC_URL`, `ALRAMLAH_SYNC_TOKEN`, `JINNAH_COMMISSION_DEDUCTION_PKR=0`); zero new required keys in `web/.env`.

---

## Build Plan

- [x] **Task 1**: Scaffold `C:\dev\jinnah-travels-mcp` (pure Node 22 `fetch()`, `GET`-only `api.ts`, `4–8s` `pacing.ts` + `ratelimit-remaining` guard + 60m `cooldown.json`, `:8791` coordinator, 11 MCP tools + CLI, 8-gate `verify-cdd.mjs`, hermetic Vitest fixture tests, and `dist/` build) — satisfies **AC-1**, **AC-2**, **AC-3**, **AC-7**
- [x] **Task 2**: Add `"jinnah_mcp"` / `"jinnah"` to Drizzle schema, migration `0012`, `seed.ts` (`+PKR 10,000` default markup), Zod schemas, `VENDOR_METADATA_MAP`, `/admin/studio` badge map, and all 6 workspace MCP JSON configs — satisfies **AC-4**, **AC-6**
- [x] **Task 3**: Extend `web/lib/vendor-sync-runner/*` with `jinnah` Two-Phase Drip (`Phase 1` `/groups` + `/hotels` snapshot + `Phase 2` `5`-page `/packages` cursor + `jinnah-packages-cache.json` + full-sweep reconciliation gate, paused by default) and lock unit tests in `vendor-drip-sync-runner.test.ts` & `vendor-sync-engine.test.ts` — satisfies **AC-5**, **AC-6**, **AC-7**
- [x] **Task 4**: Reconcile `RB-11`, `CONSTITUTION.md`, `OWNER_DECISIONS.md`, `INDEX.md`, `scope.md`, and `AGENTS.md`, and run all verification gates — satisfies **AC-1**..**AC-7**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / Verifier Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SEC-03`, `CONST-SYNC-02` | `C:/dev/jinnah-travels-mcp/tests/api-allowlist.test.ts` | `npm test` (`jinnah-travels-mcp`) |
| **AC-2** | `CONST-SYNC-02` | `C:/dev/jinnah-travels-mcp/tests/pacing.test.ts` | `npm test` (`jinnah-travels-mcp`) |
| **AC-3** | `CONST-DOM-03`, `CONST-SEC-04` | `C:/dev/jinnah-travels-mcp/tests/{whatsapp-redaction,alramlah-sync-v2}.test.ts` | `npm test` (`jinnah-travels-mcp`) |
| **AC-4** | `CONST-DOM-03`, `CONST-SEC-02` | `web/tests/unit/vendor-sync-engine.test.ts` | `npm test` (`.env.audit`) |
| **AC-5** | `CONST-SYNC-02`, `CONST-SYNC-03` | `web/tests/unit/vendor-drip-sync-runner.test.ts` | `npm test` (`.env.audit`) |
| **AC-6** | `CONST-SYNC-01`, `CONST-SYNC-03` | `web/scripts/verify-cdd.mjs` + `npm run vendor:sync -- status` | `npm run cdd:check` |
| **AC-7** | `CONST-SEC-08` | Full Vitest + CDD suites in both repos | `npm test` & `npm run cdd:check` |

---

## Context, Options Considered & Consequences

### Context
Reverse-engineering `https://jinnahtravel.com/` showed a Next.js App Router frontend backed by an unauthenticated Node/Express REST API (`https://api.jinnahtravel.com/api/v1`, PostgreSQL + Redis on Railway, `ratelimit-limit: 300`). `/api/v1/groups?pageSize=100` returns 70 flight groups (`1,227` nested packages) in 1 GET call, while `/api/v1/packages` (`pageSize` capped at `60` across `24` pages) includes 12 additional active `UG-*` flight blocks (`1,439` total packages).

### Options Considered
1. **Option 1 — Pure Node 22 `fetch()` MCP + Two-Phase `/groups` Snapshot & Paginated `/packages` Drip Cursor (`Chosen`)**:
   - *Pros*: Zero Chrome/Playwright RAM usage; 85% of packages (`70` flights) + 100% of hotels publish in 2 GET calls on Cycle 1 while the remaining `12` flight blocks trickle across ~5 calm pages/cycle (`7` GETs/cycle total).
   - *Cons*: Full `/packages` reconciliation waits ~4–5 cycles for a complete `1..24` page wrap.
2. **Option 2 — Playwright Browser Scraping of `jinnahtravel.com` HTML/RSC**:
   - *Pros*: Mirrors `upsky-mcp` DOM scraping.
   - *Cons*: Unnecessary Chromium overhead, slower RSC parsing, and fires analytics beacons if not intercepted.

### Rationale
Direct `GET`-only JSON consumption with `4–8s` human jitter and a 60-minute circuit breaker is cleaner, lighter, faster, and far gentler on Jinnah's API than headless browser navigation.

### Consequences
- **Positive**: 4th live Umrah supplier (`LHE`, `KHI`, `MUX` departures on Saudia, AirBlue, PIA) integrated seamlessly into `/admin/studio` and `npm run vendor:sync` with zero browser dependencies.
- **Negative / Tradeoffs**: `quint` room tier is `"On Request"` (`null`) on Jinnah inventory because upstream only prices `sharing`, `quad`, `triple`, `double`, `childNoBed`, and `infant`.
- **Neutral**: Ships paused (`enabled: false`) until explicitly enabled by the Owner.
