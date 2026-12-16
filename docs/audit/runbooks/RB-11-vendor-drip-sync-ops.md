# RB-11 — Centralized Multi-Vendor Drip Sync Operations (`upsky`, `saer`, `tfc`, `jinnah`)

**Owner**: Agency Owner & Platform Operations (`super_admin`)  
**Governing Laws**: `OD-13` · [`Spec 0044`](../../specs/0044-centralized-drip-vendor-sync.md) · [`Spec 0045`](../../specs/0045-jinnah-travels-mcp-and-fourth-vendor-drip-sync.md) · [`Spec 0046`](../../specs/0046-platform-core-reconciliation-booking-and-canonical-hotels.md) · [`Spec 0047`](../../specs/0047-vendor-mcps-and-drip-sync-runner-hardening.md) · `CONST-SYNC-01`..`CONST-SYNC-03`  
**Single Canonical Entrypoint**: `cd web && npm run vendor:sync -- <subcommand>` ([`web/scripts/vendor-sync.ts`](../../../scripts/vendor-sync.ts))  
**Local State Directory**: `~/.alramlah-vendor-sync/` (`config.json`, `state.json`, `state.json.bak`, `saer-deep-cache.json`, `jinnah-packages-cache.json`, `sync.lock`, `logs/vendor-sync.jsonl`)

---

## 1. Golden Anti-Ban Rules (`CONST-SYNC-01`..`03`)

1. **One Script Only**: Never create ad-hoc sync scripts in `scripts/` or `web/scripts/`. Everything executes through `npm run vendor:sync` inside `web/`.
2. **Paused by Default**: `~/.alramlah-vendor-sync/config.json` defaults to `"enabled": false` and **no Windows Scheduled Task is installed automatically**. Automated cycles do not run until explicitly enabled.
3. **Zero Bursts (`concurrency = 1`)**: All four vendor MCPs (`upsky-mcp` `:8788`, `saer-mcp` `:8789`, `tfctours-mcp` `:8790`, `jinnah-travels-mcp` `:8791`) enforce `concurrency = 1` sequential calls with human jitter (`4–8s` API, `5–9s` PHP pages, `8–14s` SAER `?flight=` deep expansion), `GET`-only public API access on Jinnah (`0` `POST`s), `maxFlightsToExpand <= 15`, and cross-process CLI coordinator routing (`cli.ts` -> `RemoteCore` + persisted `lastSlotAtMs`).
4. **Immediate Cooldown Circuit Breaker (`0` Retries)**: Any HTTP `429`, `403`, `500`, `502`, `503`, `504`, Cloudflare `520–530`, or HTTP-200 CAPTCHA/Turnstile/2FA/Cloudflare challenge (`Just a moment...`, `_cf_chl_opt`, `cf-mitigated`, `challenge-platform`) performs **0 retries** and opens a persistent cooldown (`~/.{saer,upsky,tfctours,jinnah-travels}-mcp/cooldown.json`). Structured `COOLDOWN_ACTIVE` HTTP `429` coordinator responses preserve exact expiry timestamps (such as Jinnah's 15-minute `ratelimit_low` cooldown).

---

## 2. Everyday Operator Commands (Run Inside `web/`)

```bash
# 1. Inspect queue progress, PKT window, cooldowns & pause state across all 4 vendors (0 network requests)
npm run vendor:sync -- status

# 2. Run ONE calm manual sync cycle across active vendors (or target one vendor)
#    Note: When ALRAMLAH_SYNC_URL points to production (https://alramlahtravels.com/api/admin/vendor-sync),
#    pass --confirm-target=alramlahtravels.com (or set ALRAMLAH_SYNC_CONFIRMED_HOST=alramlahtravels.com).
npm run vendor:sync -- run --manual --confirm-target=alramlahtravels.com
npm run vendor:sync -- run --manual --vendor=upsky --confirm-target=alramlahtravels.com
npm run vendor:sync -- run --manual --vendor=tfc --confirm-target=alramlahtravels.com
npm run vendor:sync -- run --manual --vendor=saer --confirm-target=alramlahtravels.com
npm run vendor:sync -- run --manual --vendor=jinnah --confirm-target=alramlahtravels.com

# 3. First-time cold hydration (Phase 1 instant snapshot + calm Phase 2 trickle waves)
npm run vendor:sync -- bootstrap --manual --confirm-target=alramlahtravels.com
npm run vendor:sync -- bootstrap --manual --vendor=jinnah --confirm-target=alramlahtravels.com
npm run vendor:sync -- bootstrap --manual --vendor=saer --max-cycles=10 --confirm-target=alramlahtravels.com

# 4. Stage into /admin/studio inbox without auto-publishing to live storefront
npm run vendor:sync -- run --manual --stage-only --confirm-target=alramlahtravels.com

# 5. Explicitly confirm a genuine >50% upstream seasonal drop (bypasses 2-scan drop-ratio fuse)
npm run vendor:sync -- run --manual --force-reconcile --vendor=upsky --confirm-target=alramlahtravels.com

# 6. Promote any previously staged items in vendor_sync_items to live published status (+ HTTP cache revalidation)
npm run vendor:sync -- publish-staged --confirm-target=alramlahtravels.com
```

---

## 3. Enabling, Scheduling & Hardening Safeguards

### 3.1 Live Commission & Active-Vendor Config via HTTPS (`GET /api/admin/vendor-sync/config`) + `disabledVendors`

- On `run` and `bootstrap`, the runner fetches live per-vendor `commissionDeductionPkr` (honoring explicit `0` without falsy fallback) and `isActive` over HTTPS via `GET /api/admin/vendor-sync/config` (`Authorization: Bearer <VENDOR_SYNC_TOKEN>`).
- **Per-Vendor Isolation (`disabledVendors` & `isActive: false`)**: Any vendor listed in `~/.alramlah-vendor-sync/config.json` `"disabledVendors"` (e.g., `"disabledVendors": ["saer"]`) or marked `isActive: false` in `/admin/studio` (`suppliers.is_active = false`) is skipped before transport invocation (`skippedReason: "vendor_disabled"`) with **0 MCP/coordinator/network calls** during both manual and scheduled runs.
- Production runs never read local `web/.env.audit` or connect directly to PostgreSQL sockets; `.env.audit` is consulted only when `ALRAMLAH_AUDIT_ENV=1` or `NODE_ENV=test`.
- `publish-staged` automatically invokes Next.js cache revalidation over HTTPS after promoting staged records.

### 3.2 Atomic `sync.lock` & `state.json.bak` Corrupt-State Protection

- **Atomic Hard-Link Lock (`sync.lock`)**: `acquireSyncLock` writes `{ lockId, pid, createdAtIso }` to a unique temp file and atomically links via `fs.linkSync(tmp, lockPath)`. Unparseable or 0-byte locks younger than **5 seconds** (`mtimeMs`) throw `SyncLockHeldError` without unlinking, and release verifies `lockId` ownership.
- **Rotating Backup (`state.json.bak`)**: Every `saveState` rotates the prior validated state to `state.json.bak`. If primary `state.json` fails JSON/Zod validation, `loadOrInitState` restores from `state.json.bak`; if **both** files are corrupt on a non-empty `state.json`, the runner archives `state.json.corrupt.<timestamp>` and **hard aborts** rather than wiping active cooldowns and SHA-256 hashes.

### 3.3 `>50%` Drop-Ratio Reconciliation Circuit Breaker (`E-037`)

- When `prevActive >= 10` and a healthy scan drops `>50%` (`currCount < prevCount * 0.5`), reconciliation is suppressed with a warning (`confirmation 1/2`) so a silent upstream outage cannot close half the catalog.
- Reconciliation unlocks only when **2 consecutive identical dropped/empty scans** confirm the contraction (`confirmation 2/2`) **or** the operator explicitly passes `--force-reconcile`.
- Package chunks enforce a `<= 2 MB` (`MAX_PACKAGE_CHUNK_BYTES = 2_000_000`) ceiling cleanly under the `3.5 MB` API limit, and mid-chunk aborts persist `needsRevalidation: true` for automatic Next.js cache recovery.

### 3.4 Hidden Win32 Task Scheduler (`PT42M` & `38m` Soft Budget)

Background syncs execute only during **PKT Agency Hours (`09:00–23:00 Asia/Karachi`)** with `0–8 minutes` of random startup jitter, re-checking PKT hours before every vendor in Wave 0 and honoring a **`38m` soft runner budget** inside the scheduler's **`42m` (`PT42M`)** limit.

```bash
# Confirm production target host and install hidden node.exe + tsx Task Scheduler job (no bare npx, no window flash)
npm run vendor:sync -- resume
npm run vendor:sync -- schedule:install --confirm-target=alramlahtravels.com

# Check scheduled task status
npm run vendor:sync -- schedule:status

# Immediately pause all scheduled syncs (without deleting state/caches)
npm run vendor:sync -- pause

# Completely remove the Windows Scheduled Task
npm run vendor:sync -- schedule:uninstall
```

---

## 4. Confirmed Vendor-Specific Operational Controls (`Spec 0047`)

| Vendor                | Coordinator                    | Key Runtime Guardrails & Defaults                                                                                                                                                                                                                                                                                                                                                              |
| :-------------------- | :----------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **UpSky Group**       | `:8788` (`upsky-mcp`)          | Runner sends `includeCallNow: false` (drops inquiry-only `.callnow` tickets) & `includeIncompleteStays: false` (prevents 6N Makkah-only rows from hijacking leads); persists enriched `hotelRatesCache` across 45m cycles; `12h` TTL stamps only when `extraHotels.length > 0`.                                                                                                                |
| **SAER.PK**           | `:8789` (`saer-mcp`)           | `SAER_RAW_ALREADY_NET` defaults to `true` (set `false`/`0` only if `Profile > Markup` adds markup to API payloads); emits `portalMarkupDetectedPkr` vs `portalMarkupStrippedPkr: 0`; never overwrites `>3`-option `deepCache` rows with 3-row summaries; suppresses ticket reconciliation unless `ticketsComplete === true`.                                                                   |
| **The Flight Centre** | `:8790` (`tfctours-mcp`)       | Joins `selectedGroupTicketId` -> `/api/group-ticketing` live `totalSeats`; adds `/api/sector/getMargin` (`amount`/`percentage`) onto unified tickets; exports only `internalStatus: "public"` rows; TFC items with `upstreamSource === "upsky"` force `status: "staged"` in Studio (`web/lib/domain/vendor-sync.ts`) whenever an active `upsky_mcp` supplier exists.                           |
| **Jinnah Travels**    | `:8791` (`jinnah-travels-mcp`) | Defaults to `commissionDeductionPkr = 0`, `umrahMarkupValue = 0` (`priceBasis: "public_retail"` until negotiated B2B commission is configured in `/admin/studio`), and `+PKR 2,500` infant markup floor; Phase 2 `/packages` sweep requires `paginationReliable: true`, keeps Phase 1 seats authoritative, and defers cursor wrap / `UP-*` pruning until after `ingestVendorDelta()` succeeds. |

---

## 5. Portal Sign-In & Cooldown Triage

If `npm run vendor:sync -- status` shows a vendor in **Cooldown** or **Session Sign-In Required**:

1. **Wait Out Cooldowns (Never Force-Retry a `429`)**: Let the `cooldownUntilIso` timer expire naturally. During a cooldown, live storefront packages and tickets remain untouched because `reconciliation` is automatically suppressed on skipped/partial runs (`CONST-SYNC-03`).
2. **Re-Authenticate Dedicated Chrome Sessions (or Check Jinnah Public API)**:
   - **UpSky (`CDP :9334`)**: `cd C:\dev\upsky-mcp && npm run login`
   - **SAER.PK (`CDP :9335`, Google Authenticator 2FA)**: `cd C:\dev\saer-mcp && npm run login`
   - **The Flight Centre (`CDP :9336`)**: `cd C:\dev\tfctours-mcp && npm run login`
   - **Jinnah Travels (`Coordinator :8791`, Pure Node 22 Public API — Zero Login)**: `cd C:\dev\jinnah-travels-mcp && npm run cli -- status`
3. **Verify Target Sync Endpoint**: Ensure `VENDOR_SYNC_TOKEN` (`>= 24` chars) in `web/.env` matches the target server (`ALRAMLAH_SYNC_URL`, e.g. `https://alramlahtravels.com/api/admin/vendor-sync` or `http://localhost:3000/api/admin/vendor-sync`), and pass `--confirm-target=<host>` (or set `ALRAMLAH_SYNC_CONFIRMED_HOST`) for scheduled non-local runs.
