# 0044. Centralized Anti-Burst Two-Phase Drip Vendor Sync & MCP Rate-Limit Hardening

**Date**: 2026-12-08
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #68
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-08`, `CONST-SEO-02`, `CONST-SEO-03`, `CONST-SYNC-01`, `CONST-SYNC-02`, `CONST-SYNC-03`
**Owned Paths (Touch Boundary)**:
- `web/lib/vendor-sync-runner/**`
- `web/scripts/vendor-sync.ts`, `web/scripts/verify-cdd.mjs`
- `web/tests/unit/vendor-drip-sync-runner.test.ts`
- `web/docs/specs/0044-centralized-drip-vendor-sync.md`, `web/docs/audit/runbooks/RB-11-vendor-drip-sync-ops.md`, `web/docs/audit/OWNER_DECISIONS.md`, `web/docs/CONSTITUTION.md`, `web/docs/INDEX.md`, `web/docs/scope/scope.md`
- Sibling MCP cores: `C:/dev/saer-mcp/src/**`, `C:/dev/upsky-mcp/src/**`, `C:/dev/tfctours-mcp/src/**`
**UI Surface Mode**: None

---

## Summary

Slice 64 consolidates four fragmented vendor sync scripts into one canonical, paused-by-default CLI (`npm run vendor:sync` inside `web/`) and hardens all three B2B vendor MCPs (`upsky-mcp`, `saer-mcp`, `tfctours-mcp`) with strict single-request pacing and immediate 60-minute circuit breakers. Both first-time cold hydration and ongoing incremental updates run through a two-phase model: Phase 1 publishes lightweight summary snapshots of flights, seats, tickets, and preview options in 1 to 4 sequential calls per vendor, while Phase 2 trickles deep per-flight matrices and secondary catalogs one by one with human jitter and SHA-256 delta deduplication.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As the Agency Owner (`super_admin`), I want one centralized, documented vendor sync setup across UpSky, SAER.PK, and The Flight Centre that hydrates 150,000+ options incrementally without request bursts so our B2B portal accounts are never rate-limited or banned.
- As a Platform Operator, I want background syncs paused by default, restricted to `09:00–23:00 PKT`, and protected by SHA-256 delta deduplication and healthy-scan reconciliation gates so Neon DB writes stay minimal and partial outages never wipe live storefront inventory.

**Acceptance criteria**:
- **AC-1**: The workspace shall expose `web/scripts/vendor-sync.ts` (`npm run vendor:sync` with subcommands `status`, `run`, `bootstrap`, `pause`, `resume`, `publish-staged`, `schedule:status`, `schedule:install`, `schedule:uninstall`) as the sole vendor sync entrypoint (`CONST-SYNC-01`), permanently retiring `scripts/sync-all-vendors.mjs`, `scripts/sync-all-vendors.ps1`, `web/scripts/sync-vendors.ts`, and `web/scripts/publish-all-synced-inventory.ts`, with `web/scripts/verify-cdd.mjs` failing deterministically if duplicate sync scripts reappear.
- **AC-2**: All three sibling vendor MCPs (`saer-mcp`, `upsky-mcp`, `tfctours-mcp`) shall enforce `concurrency = 1` sequential execution (`0` parallel `saerApiJsonBatch` workers, `0` `Promise.all` API bursts, `0` unpaced multi-tab PHP sweeps), randomized human jitter (`4,000–8,000ms` standard API calls, `5,000–9,000ms` UpSky PHP page loads, `8,000–14,000ms` SAER deep `?flight=` calls), a hard ceiling of `maxFlightsToExpand <= 15` (`0` / unbounded forbidden), and **zero retry loops** on HTTP `429`, `403`, `502`, `503`, `504`, or CAPTCHA/2FA challenges — immediately tripping a persistent 60-minute per-vendor cooldown file (`CONST-SYNC-02`).
- **AC-3**: When `vendor:sync run` or `bootstrap` executes for a healthy non-cooled-down vendor, Phase 1 shall fetch only the lightweight snapshot (`SAER`: markup + summary flight board + agency tickets; `UpSky`: `package2/index.php` + `groups=all`; `TFC`: sequential `umrahpackages`, `getMargin`, `getUnifiedGroups`, `group-ticketing`), and when an already-hydrated SAER flight's summary changes only in `seats`, the runner shall patch `seatsAvailable` across its cached deep `hotelOptions` in-place with `0` extra `?flight=` calls.
- **AC-4**: Phase 2 shall persist a prioritized drip queue in `~/.alramlah-vendor-sync/` that prunes departed flights (`departureDate < todayPkt`), orders SAER deep flight expansions by `changed fingerprint` → `0–30d` departures → `31–60d` → `61d+` → `>24h` stale refresh (capped at `<= 12` flights per cycle), rotates at most `1–2` UpSky regional ticket category tabs per cycle (`12h` TTL on standalone hotel-rate pages), and refreshes TFC's 4 calculator catalog endpoints sequentially at most once every `6 hours`.
- **AC-5**: Before calling `POST /api/admin/vendor-sync`, the delta ingestor shall compute deterministic SHA-256 hashes per `vendorExternalRef` package, ticket, and calculator hotel, skipping unchanged items (`0` HTTP POSTs when unchanged), spacing multi-chunk POSTs by `>= 2,600ms` (`<= 22 req/min`, safely below the route's `30 req/min` limit), defaulting to `autoPublish: true` (`--stage-only` -> `false`), and attaching `reconciliation` **only** when Phase 1's full summary scan for that vendor succeeded with `> 0` records (`CONST-SYNC-03`).
- **AC-6**: `~/.alramlah-vendor-sync/config.json` shall initialize with `enabled: false` (paused) and no Windows Scheduled Task installed by default, acquire a stale-aware PID single-instance lock (`sync.lock`) on execution, and skip scheduled runs outside `09:00–23:00 Asia/Karachi` (`PKT`) or while `enabled === false` (`CONST-SYNC-03`).
- **AC-7**: All automated unit and integration tests for the drip runner and MCP pacers shall run hermetically using temporary directories and `.env.audit` (`127.0.0.1:54329/alramlah_audit`), making `0` live network requests to `neon.tech` or vendor portals (`CONST-SEC-08`).

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Two-Phase Lightweight Snapshot + Persistent `concurrency = 1` Drip Queue with Dual-Layer (MCP Core + Runner) Anti-Ban Circuit Breakers (`OD-13`).

Enforces anti-burst pacing both inside the three MCP servers (so interactive AI tool calls can never accidentally trigger a 322-flight burst either) and inside a single unified `web/scripts/vendor-sync.ts` runner backed by `~/.alramlah-vendor-sync/` state.

**Implementation skills**:
- `architect` (`web/.agents/skills/architect/SKILL.md`) · `develop` (`web/.agents/skills/develop/SKILL.md`) · `test` (`web/.agents/skills/test/SKILL.md`) · `sync` (`web/.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
No PostgreSQL schema migration required. Existing `suppliers`, `vendor_sync_items`, `group_packages`, `group_departures`, `group_tickets`, and `hotels` tables (`Spec 0032`, `Spec 0035`, `Spec 0036`) already persist `al-ramlah-vendor-sync/v2` payloads, `flight_group_key` matrices, wholesale `net_*` columns, and `vendor_reported_seats`. Local operator drip-queue cursors and delta hashes persist atomically under `~/.alramlah-vendor-sync/`.

### State Transitions
- **Runner Switch (`config.json`)**: `paused (enabled: false, default)` ↔ `active (enabled: true)` via `pause` / `resume`.
- **Per-Vendor Circuit Breaker (`cooldown.json` & `state.json`)**: `closed` → `open (60m cooldownUntilIso)` on first `429 | 403 | 502 | 503 | 504 | CAPTCHA | 2FA` → `closed` once wall clock passes `cooldownUntilIso`.
- **SAER Flight Queue Item**: `unhydrated` → `hydrated (cached in saer-deep-cache.json)` → `seat_patched_in_place` (when only summary seats change) | `requeued_changed` (when price/row fingerprint changes) | `requeued_stale` (`>24h` age) | `pruned` (`departureDate < todayPkt`).

### API Surface (CLI & Local Coordinator RPC)
| Endpoint / Command | Method | Auth Guard | Zod Schema | Key Inputs | Key Outputs | Key Errors |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `npm run vendor:sync -- <cmd>` | Local CLI (`web/scripts/vendor-sync.ts`) | Local OS user + `sync.lock` PID mutex + `VENDOR_SYNC_TOKEN` | `vendorSyncCliArgsSchema` | `status \| run \| bootstrap \| pause \| resume \| publish-staged \| schedule:*` | Structured console summary + `~/.alramlah-vendor-sync/logs/vendor-sync.jsonl` | Lock held, paused, outside `09:00–23:00 PKT`, cooldown open |
| `POST /api/admin/vendor-sync` | Existing Route Handler | Bearer `VENDOR_SYNC_TOKEN` (`>=24` chars) or `super_admin` + `30/min` rate limit | `alRamlahVendorSyncRequestV2Schema` | Paced delta chunks (`<=20` flight matrices / `<=250` tickets, `>=2.6s` apart) | `{ ok, packagesProcessed, ticketsProcessed, autoPublishedCount }` | `401`, `403`, `413`, `422`, `429` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| PKT Business-Hours Window | `09:00–23:00 Asia/Karachi` (`isWithinPktActiveHours`) | `Intl.DateTimeFormat("en-US", { timeZone: "Asia/Karachi" })` against `config.json.activeHoursPkt` |
| SAER Priority Bucket | `changed (0)` → `0–30d (1)` → `31–60d (2)` → `61d+ (3)` → `>24h stale (4)` | Flight `departureDate` minus current PKT date + summary `seats`/`leadPrice` fingerprint in `priority-queue.ts` |
| Per-Item Delta Digest | `sha256:<64-hex>` | Canonical key-sorted JSON SHA-256 of normalized `AlRamlahVendorSyncPackageV2` / `TicketV2` / `CalculatorCatalogHotelV2` in `delta-ingestor.ts` |
| Reconciliation Scope | `activePackageExternalRefs`, `activeTicketExternalRefs` | Emitted strictly when Phase 1 full vendor summary scan succeeded with `> 0` items; omitted (`undefined`) on partial/cooled-down runs |
| Retail Storefront Prices | Published PKR room tiers & ticket fares (`0` stays `"On Request"`) | `ingestVendorSyncPayload` (`web/lib/domain/vendor-sync.ts`) using `suppliers` markup & `upsky_commission_deduction_pkr` (`CONST-DOM-03`) |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: `POST /api/admin/vendor-sync` continues enforcing constant-time `VENDOR_SYNC_TOKEN` (`>= 24` chars) or live `requireSuperAdmin()` (`CONST-SEC-02`). `publish-staged` uses `resolveGuardedScriptDatabaseUrl` / authenticated admin sync contract.
- **Input & Anti-Challenge Hygiene**: 100% Zod validation across CLI flags, persisted `config.json`/`state.json`, and MCP coordinator payloads (`CONST-SEC-03`). CAPTCHA / Turnstile / 2FA screens immediately abort and trip the 60-minute cooldown without ever attempting to solve or bypass challenges.
- **Wholesale Cost & PII Redaction**: Supplier `trueNetPkr` values map strictly to `super_admin`-only `net_*` DB columns (`CONST-SEC-04`) and are stripped from all public RSC/JSON-LD queries (`CONST-SEO-03`). Logs in `~/.alramlah-vendor-sync/logs/` redact `VENDOR_SYNC_TOKEN`, `Bearer` tokens, cookies, and credentials.

### Configuration Required
- No new environment variables required in `web/.env` (reuses existing `VENDOR_SYNC_TOKEN` and optional `ALRAMLAH_SYNC_URL` defaulting to `http://localhost:3000/api/admin/vendor-sync`).

---

## Build Plan

- [x] **Task 1**: Ratify `OD-13` (`OWNER_DECISIONS.md`), add `CONST-SYNC-01`..`03` (`CONSTITUTION.md`), author `Spec 0044` & `RB-11-vendor-drip-sync-ops.md` — satisfies **AC-1**, **AC-2**, **AC-6**
- [x] **Task 2**: Implement `src/site/pacing.ts` (`concurrency = 1`, human jitter, 60-minute cooldown circuit breaker, `0` retries on `429/403/5xx/CAPTCHA`, `maxFlightsToExpand <= 15`, `flightIds` batch filter, sequential `await` replacing `Promise.all` / 6-tab sweeps), unit tests, and `npm run build` across `C:\dev\saer-mcp`, `C:\dev\upsky-mcp`, and `C:\dev\tfctours-mcp` — satisfies **AC-2**, **AC-3**, **AC-7**
- [x] **Task 3**: Build `web/lib/vendor-sync-runner/{types,state-store,priority-queue,mcp-transport,delta-ingestor,scheduler-win32,orchestrator}.ts` and `web/scripts/vendor-sync.ts`, update `web/package.json`, and delete the 4 legacy sync scripts — satisfies **AC-1**, **AC-3**, **AC-4**, **AC-5**, **AC-6**
- [x] **Task 4**: Add single-sync-script sprawl check to `web/scripts/verify-cdd.mjs`, reconcile `AGENTS.md`, `web/AGENTS.md`, `web/app/admin/AGENTS.md`, `web/docs/INDEX.md`, and `web/docs/scope/scope.md`, and lock `AC-1`..`AC-7` in `web/tests/unit/vendor-drip-sync-runner.test.ts` — satisfies **AC-1**..**AC-7**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / Verifier Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SYNC-01` | `web/scripts/verify-cdd.mjs` + `web/tests/unit/vendor-drip-sync-runner.test.ts` | `npm run cdd:check` & `npm test` |
| **AC-2** | `CONST-SYNC-02` | `C:/dev/{saer,upsky,tfctours}-mcp/tests/pacing.test.ts` | `npm test` & `npm run build` in all 3 MCPs |
| **AC-3** | `CONST-SYNC-02`, `CONST-DOM-03` | `web/tests/unit/vendor-drip-sync-runner.test.ts` | `npm test` (`.env.audit`) |
| **AC-4** | `CONST-SYNC-02`, `CONST-SYNC-03` | `web/tests/unit/vendor-drip-sync-runner.test.ts` | `npm test` (`.env.audit`) |
| **AC-5** | `CONST-SYNC-03`, `CONST-SEC-02` | `web/tests/unit/vendor-drip-sync-runner.test.ts` | `npm test` (`.env.audit`) |
| **AC-6** | `CONST-SYNC-03` | `web/tests/unit/vendor-drip-sync-runner.test.ts` | `npm test` + `npm run vendor:sync -- status` |
| **AC-7** | `CONST-SEC-08` | `web/tests/unit/vendor-drip-sync-runner.test.ts` | `npm test` (`.env.audit`) |

**Critical Test Scenarios**:
- **Happy Path (Two-Phase Priority Drip & In-Place Seat Patch)**: Cold summary board discovers 300+ flights across date buckets, immediately emits preview packages, selects top `12` `0–30d` flights for Phase 2 deep hydration, and on subsequent summary change where only `seats` drops from `25` to `18`, patches cached `hotelOptions` in-place with `0` extra `?flight=` calls — covers **AC-3**, **AC-4**.
- **Anti-Ban Failure & Circuit Breaker**: Upstream returns `HTTP 429` or `503` on flight #3; MCP executes `0` retries, persists a 60-minute `cooldown.json`, aborts remaining flights, and runner suppresses `reconciliation` so live DB inventory is untouched — covers **AC-2**, **AC-5**.
- **Delta Deduplication, Chunk Pacing & Kill-Switch**: Unchanged SHA-256 items produce `0` HTTP POSTs; changed chunks space POSTs by `>= 2,600ms`; scheduled invocation at `03:00 PKT` or while `enabled: false` exits cleanly with `0` vendor calls — covers **AC-5**, **AC-6**, **AC-7**.

**Release Gates Required**:
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npm run lint` (`0` errors)
- `npm test` (hermetic `.env.audit` on `127.0.0.1:54329`)
- `npm run cdd:check` (`node scripts/verify-cdd.mjs`)
- `npm test && npm run typecheck && npm run build` inside `C:\dev\saer-mcp`, `C:\dev\upsky-mcp`, and `C:\dev\tfctours-mcp`

---

## Context, Options Considered & Consequences

### Context
SAER.PK exposes ~322 flights × ~512 hotel combinations (~150,000+ package variants), UpSky serves server-rendered PHP pages across package, ticket-category, and hotel-rate URLs, and TFC serves 8 JSON endpoints. Parallel batch expansion (`saerApiJsonBatch` with 4–6 workers and `maxFlightsToExpand: 0`, plus 6× `429` retry loops), back-to-back 9-page UpSky sweeps, and TFC `Promise.all` bursts created sudden traffic spikes capable of crashing vendor DB servers and triggering agency account bans. Simultaneously, four overlapping scripts (`scripts/sync-all-vendors.mjs`, `scripts/sync-all-vendors.ps1`, `web/scripts/sync-vendors.ts`, `web/scripts/publish-all-synced-inventory.ts`) drifted in flags and safety checks.

### Options Considered
1. **Option 1 — Two-Phase Lightweight Snapshot + Persistent `concurrency = 1` Drip Queue + Hard MCP Core Rate-Limiters (`Chosen`)**:
   - *Pros*: 100% of flights, seats, tickets, and preview options publish within ~2 minutes via 2–4 paced calls per vendor, while deep matrices trickle calmly at ~5 req/min (`concurrency = 1`) with immediate 60-minute circuit breakers enforced inside all 3 MCPs and the single `npm run vendor:sync` CLI.
   - *Cons*: Full cold deep hydration of 320 SAER flights takes ~45–75 minutes of calm background trickle instead of a 30-second burst.
2. **Option 2 — Runner-Only Throttling (Leave Sibling MCPs Unchanged)**:
   - *Pros*: Smaller diff across sibling repositories.
   - *Cons*: Leaves `saerApiJsonBatch` (`concurrency = 6` + 6× `429` retries), `maxFlightsToExpand: 0`, and `Promise.all` bursts exposed whenever an interactive AI agent calls MCP search/export tools.

### Rationale
Option 1 eliminates burst risk structurally at the transport boundary of every vendor portal while giving pilgrims immediate flight/ticket coverage from Phase 1 and complete 512-hotel matrix depth from Phase 2.

### Consequences
- **Positive**: Zero request bursts (`<= 5–8 req/min`), zero `429` retry storms, zero nighttime bot traffic outside `09:00–23:00 PKT`, zero Neon DB churn on unchanged items, and one canonical CLI documented across `AGENTS.md` and `web/docs/`.
- **Negative / Tradeoffs**: Cold deep matrix fill for SAER.PK completes progressively over calm waves rather than instantaneously.
- **Neutral**: Ships paused (`enabled: false`) with no scheduled task active until the Owner explicitly runs `npm run vendor:sync -- resume` or `schedule:install`.

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`RB-11-vendor-drip-sync-ops.md`](../audit/runbooks/RB-11-vendor-drip-sync-ops.md)
