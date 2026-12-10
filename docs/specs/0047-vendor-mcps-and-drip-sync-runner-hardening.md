# 0047. 4-Vendor MCPs & Centralized Drip Sync Runner Hardening

**Date**: 2026-12-09
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #71 (`Slice 67`)
**Constitutional Invariants**: `CONST-DOM-03`, `CONST-SEC-01`, `CONST-SEC-02`, `CONST-SEC-03`, `CONST-SEC-04`, `CONST-SEC-08`, `CONST-SEO-03`, `CONST-SYNC-01`, `CONST-SYNC-02`, `CONST-SYNC-03`
**Owned Paths (Touch Boundary)**:
- `web/lib/vendor-sync-runner/{types,state-store,priority-queue,mcp-transport,delta-ingestor,scheduler-win32,orchestrator}.ts`, `web/scripts/vendor-sync.ts`
- `web/lib/domain/vendor-sync.ts`, `web/lib/validations/vendor-sync.ts`, `web/db/seed.ts`
- `web/tests/unit/{phase2-runner-hardening,vendor-drip-sync-runner,vendor-sync-engine}.test.ts`
- `web/docs/{specs/0047-vendor-mcps-and-drip-sync-runner-hardening.md,audit/runbooks/RB-11-vendor-drip-sync-ops.md,scope/scope.md,INDEX.md}`, `AGENTS.md`, `web/AGENTS.md`
- Sibling MCP repositories: `C:/dev/saer-mcp/{src,tests}/**`, `C:/dev/upsky-mcp/{src,tests}/**`, `C:/dev/tfctours-mcp/{src,tests}/**`, `C:/dev/jinnah-travels-mcp/{src,tests}/**`
**UI Surface Mode**: Operate (Admin Studio Jinnah `0` default Umrah markup & staged TFC-resold UpSky handling)

---

## Summary

Slice 67 remediates all **87 verified Phase 2 audit findings** (`E-030`–`E-043`, `E-066`–`E-138`) across the centralized drip sync runner (`web/lib/vendor-sync-runner/**`, `scripts/vendor-sync.ts`), platform supplier defaults (`web/lib/domain/vendor-sync.ts`, `web/db/seed.ts`), and all four standalone B2B vendor MCP repositories (`C:\dev\saer-mcp`, `C:\dev\upsky-mcp`, `C:\dev\tfctours-mcp`, `C:\dev\jinnah-travels-mcp`). It eliminates every upstream data-corruption bug, phantom seat overstatement, margin leak, quote redaction crash, reconciliation poisoning loop, and anti-ban/concurrency gap across ports `:8788–:8791` while preserving 100% offline, paused-by-default operational safety (`enabled: false`, `CONST-SYNC-03`).

### 4 Confirmed Business & Operational Decisions
1. **Jinnah Travels Pricing Basis & Infant Markup (`E-125`)**: Set Jinnah defaults to `commissionDeductionPkr = 0` and `umrahMarkupValue = 0` (`VENDOR_METADATA_MAP.jinnah.defaultUmrahMarkupPkr = 0`, `web/db/seed.ts`), eliminating blind `+PKR 10,000` double-markup above Jinnah's public B2C `.99` retail API until negotiated B2B agency commission is entered in Admin Studio; emit `portalMeta: { commissionAppliedPkr, priceBasis: "public_retail" }` and align default infant retail markup at **`+PKR 2,500`** (`computeVendorInfantRetailPricePkr` in `web/` and `pricing.ts` in `jinnah-travels-mcp`).
2. **Resold UpSky Inventory Inside TFC (`E-111`)**: Force TFC packages and tickets with `upstreamSource === "upsky"` to **`status: "staged"`** inside `ingestVendorSyncPayloadTx` (`web/lib/domain/vendor-sync.ts`) whenever an active `upsky_mcp` supplier exists, preserving Admin Studio comparison/backup visibility without overpriced duplicate public storefront listings.
3. **Drop-Ratio Reconciliation Fuse (`E-037`) & UpSky `call_now` Tickets (`E-093`)**: Enable a **`>50%` drop-ratio circuit breaker** in `delta-ingestor.ts` (when `prevActive >= 10` and current active scan drops `>50%`, suppress reconciliation unless `--force-reconcile` or **2 consecutive identical dropped/empty scans** confirm it); default UpSky `includeCallNow: false` and `includeIncompleteStays: false` so inquiry-only `.callnow` tickets never publish as fake `"sold_out"` cards and incomplete Makkah-only rows never hijack lead packages.
4. **SAER `Profile > Markup` & Offline Verification Boundary (`E-069`)**: Keep Phase 2 **100% offline / fixture-driven** (`0` live requests to any vendor portal; `~/.alramlah-vendor-sync/config.json` remains `enabled: false` paused); make SAER `rawAlreadyNet` configurable via `SAER_RAW_ALREADY_NET` (default `true` in `C:\dev\saer-mcp\src\domain\pricing.ts`) and separate telemetry into `portalMarkupDetectedPkr` vs `portalMarkupStrippedPkr: 0` when `rawAlreadyNet === true`.

---

## Shared Cross-Repo Wire Contracts & Daemon Symmetry (`:8788–:8791`)

Applied uniformly across `web/lib/vendor-sync-runner/**` and all 4 MCP servers (`upsky-mcp` `:8788`, `saer-mcp` `:8789`, `tfctours-mcp` `:8790`, `jinnah-travels-mcp` `:8791`):

1. **Structured `COOLDOWN_ACTIVE` HTTP `429` Contract (`E-039`, `E-073`, `E-094`, `E-116`, `E-135`)**:
   - MCP coordinators serialize `*CooldownError` on HTTP `429` as `{ error, code: "COOLDOWN_ACTIVE", httpStatus: 429, cooldownUntilIso, reason }`.
   - `mcp-transport.ts` prefixes non-OK RPC errors with `HTTP <status>:` and reconstructs `VendorCooldownRpcError` preserving exact `cooldownUntilIso` (preventing Jinnah's 15m `ratelimit_low` cooldown from escalating to 60m).
2. **SAER Batch & Completeness Metadata (`E-030`, `E-067`, `E-068`)**:
   - `exportAlramlah` returns optional `failedFlightIds: string[]`, `expandedFlightIds: string[]`, and `ticketsComplete: boolean` (suppressing silent 3-row summary substitution and gating ticket reconciliation cleanly).
3. **Jinnah Pagination Reliability Contract (`E-031`, `E-126`)**:
   - `fetchJinnahPackagesPage` returns `pagination: { page, pageSize, totalPages: number | null, paginationReliable: boolean, total: number | null }` (never coercing missing/`0` `totalPages` to `page`), aborting sweeps on `!paginationReliable` or mid-sweep `totalPages` shrink.
4. **HTTPS Live Commission Config & Scoped Reconciliation (`E-037`, `E-038`, `E-076`)**:
   - Runner fetches live `commissionDeductionPkr` (including explicit `0`) over HTTPS via `GET /api/admin/vendor-sync/config` (`Bearer VENDOR_SYNC_TOKEN`) instead of reading `.env.audit` or direct DB sockets; `POST /api/admin/vendor-sync` honors `reconciliation.scopeComplete`, `reconcileWithFlight`, `reconcileLandOnly`, and `reconcileTickets` behind the `>50%` 2-scan / `--force-reconcile` breaker.
5. **Coordinator Election, RPC Allowlist, Cross-Process Pacing & Clock Hygiene (`E-080`, `E-094`, `E-101`, `E-122`, `E-131`, `E-135`, `E-136`)**:
   - `server.ts` returns `{ role: "none" }` (never `"client"`) on `EADDRINUSE` when `/api/health` probes fail, enforces an explicit `Object.hasOwn(RPC_METHODS, method)` allowlist (blocking `/api/toString`), writes `token` atomically + unlinks on shutdown, and propagates `req.on("close")` `AbortSignal`.
   - `cli.ts` proxies through `RemoteCore` (`AbortSignal.timeout`: `300_000ms` SAER, `180_000ms` UpSky/TFC, `120_000ms` Jinnah); `pacing.ts` persists `lastSlotAtMs`, writes `cooldown.json` atomically (`tmp` -> `renameSync` with Windows `EPERM` `copyFileSync` fallback), trips `0` retries + persistent cooldown on HTTP `429`/`403`/`500`/`502`/`503`/`504`/Cloudflare `520–530`/HTML challenges (`Just a moment...`, `_cf_chl_opt`, `cf-mitigated`, `challenge-platform`), and gates zero-jitter test bypass strictly on `Boolean(process.env.VITEST)`.
   - `patience.ts` TTL/LRU-evicts completed `TaskTracker` entries (`max 50`, `15 min` TTL); `platform.ts` formats PKT via `hourCycle: "h23"` + `rawHour % 24`; all 4 MCP v2 schemas include `"jinnah"` and `[::1]` loopback support.

---

## Traceability Table — Phase 2 Audit Findings (`87` Findings)

### Group 1 — Drip Sync Runner, CLI & Platform Seams (`web/lib/vendor-sync-runner/**`, `scripts/vendor-sync.ts`, `E-030`–`E-043`)
| Finding | Sev | Component / Location | Resolution & Authoritative Anchors | Criterion |
| :--- | :---: | :--- | :--- | :--- |
| **`E-030`** | **P0** | `priority-queue.ts`, `orchestrator.ts` | Added `pendingPriceRefresh` to `saerQueueFlightSchema`; keep old `priceFingerprint` until Phase 2 succeeds and hold back unexpanded `changed_price` flights instead of pushing 3-row summaries over `>3`-row `deepCache`. | **AC-2** |
| **`E-031`** | **P0** | `mcp-transport.ts`, `orchestrator.ts` | Return `totalPages: number \| null` + `paginationReliable`; abort sweep on `!paginationReliable` or mid-sweep shrink; require `2` missed sweeps before closing `/packages`-only flights; wrap cursor & prune only after `ingestVendorDelta()` succeeds. | **AC-3** |
| **`E-032`** | **P0** | `priority-queue.ts`, `orchestrator.ts` | Replace `hotelOptions[]` authoritatively from Phase 1 `/groups` (`phase1SeatsAuthoritative: true`); track `seenOptionRefsByGroup` and prune absent `UP-*` options after sweep; reconcile tickets only when Phase 1 ran cleanly. | **AC-3** |
| **`E-033`** | **P0** | `scheduler-win32.ts`, `orchestrator.ts` | Resolve `process.execPath` (`node.exe`) + `node_modules/tsx/dist/cli.mjs` (zero `npx`), run `-WindowStyle Hidden`, persist `--confirm-target=<host>` / `ALRAMLAH_SYNC_CONFIRMED_HOST`, set `PT42M` limit + `38m` soft runner budget. | **AC-1** |
| **`E-034`** | **P0** | `state-store.ts` | Create `sync.lock` via unique temp write + `fs.linkSync(tmp, lockPath)`, enforce `5s` `mtimeMs` grace age before stale cleanup (`SyncLockHeldError`), and verify `lockId` match before release. | **AC-1** |
| **`E-035`** | **P1** | `state-store.ts` | Rotate `state.json.bak` before `saveState`; auto-restore from `.bak` on primary failure; if both fail on non-empty `state.json`, archive `state.json.corrupt.<ts>` and abort instead of wiping cooldowns/hashes. | **AC-1** |
| **`E-036`** | **P1** | `orchestrator.ts`, `types.ts` | Persist `upskyCursor.hotelRatesCache`, coalesce non-null fields (`h.stars ?? existing.stars`), and stamp `12h` TTL only when `extraHotels.length > 0`, eliminating 45m hash thrashing. | **AC-4** |
| **`E-037`** | **P1** | `delta-ingestor.ts`, `types.ts` | Split `packageScanHealthy`/`ticketScanHealthy`, add `reconciliation.scopeComplete` + `--force-reconcile`, enforce `>50%` drop-ratio breaker (when `prev >= 10`, requires 2 identical confirmations or `--force-reconcile`), persist `needsRevalidation` on mid-chunk abort. | **AC-4** |
| **`E-038`** | **P1** | `orchestrator.ts`, `scripts/vendor-sync.ts` | Fetch live `commissionDeductionPkr` (respecting `0` via `!== undefined`) over HTTPS `GET /api/admin/vendor-sync/config`; stop local DB reads in production; revalidate Next.js cache after `publish-staged`. | **AC-1**, **AC-4** |
| **`E-039`** | **P1** | `orchestrator.ts`, `mcp-transport.ts` | Read `web/.env.audit` only when `isTestMode`; include `~/.tfctours-mcp/.env` and `webEnv.NEXT_PUBLIC_APP_URL`; prefix RPC errors with `HTTP <status>:`; parse `COOLDOWN_ACTIVE` + HTTP `500`/`520–530`/Cloudflare markers. | **AC-1**, **AC-5** |
| **`E-040`** | **P1** | `orchestrator.ts`, `mcp-transport.ts` | Commit `tfcCursor.lastCalculatorCatalogAtIso` only after `!dryRun` ingestion succeeds; decouple `canReconcileTfc` from Phase 2 catalog errors; apply `filterPayloadDepartureDates` to TFC packages. | **AC-4** |
| **`E-041`** | **P2** | `priority-queue.ts`, `orchestrator.ts` | Add flight times/baggage/inclusions to `computeSaerPriceFingerprint`; shorten `0_30d` TTL to `6h`; patch metadata in-place; accept `<=3` options on `lowOptionStreak >= 2 \|\| isDeepExpanded`; delete legacy `saer:flight:` cache keys. | **AC-2** |
| **`E-042`** | **P2** | `orchestrator.ts`, `delta-ingestor.ts` | Re-check `isWithinPktActiveHours` before each Wave-0 vendor; lower `MAX_PACKAGE_CHUNK_BYTES` to `2_000_000` (`fitPackageToChunkBudget` binary search safely under `3.5 MB` API cap). | **AC-1**, **AC-4** |
| **`E-043`** | **P3** | `orchestrator.ts`, `delta-ingestor.ts` | Track per-run `!sweepCompletedInThisBootstrapRun` so Jinnah bootstrap re-sweeps properly; separate `itemHashes.{hotels,visas,transports}`; preserve TFC hotel count on TTL-skip cycles. | **AC-3**, **AC-4** |

### Group 2 — SAER.PK MCP (`C:\dev\saer-mcp`, `E-066`–`E-082`)
| Finding | Sev | Area | Resolution & Authoritative Anchors | Criterion |
| :--- | :---: | :--- | :--- | :--- |
| **`E-066`** | **P0** | Option Identity | Replaced `#idx` with deterministic SHA-256 content-hashed `optionRef` (`~2` only on exact duplicates) and hydrated deep rows in `resolveCandidatesByIds` (`src/site/packages.ts`, `src/formatters/alramlah-studio.ts`). | **AC-6** |
| **`E-067`** | **P0** | Deep Batch Safety | Abort `saerApiJsonBatch` immediately on `401`/challenge/`500`; removed 3-row summary fallback in `fetchDeepExpandedCandidates`; return explicit `failedFlightIds[]` and `expandedFlightIds[]`. | **AC-2**, **AC-6** |
| **`E-068`** | **P0** | Ticket Pagination | Default `fetchAllAgencyTicketRecords` (`src/site/tickets.ts`) to `limit=1000&offset=0`, loop `batch.length >= pageSize`, rethrow page-2+ errors, reject non-array envelopes, and emit `ticketsComplete`. | **AC-6** |
| **`E-069`** | **P1** | Markup Flag & Telemetry | Configurable `SAER_RAW_ALREADY_NET` (default `true` in `src/domain/pricing.ts`); split `portalMarkupDetectedPkr` vs `portalMarkupStrippedPkr: 0` when `rawAlreadyNet`; fall back to `markupCache`. | **AC-6** |
| **`E-070`** | **P1** | `0 ??` & Infant Tiers | Use `firstPositiveNumber` in `tickets.ts`; keep missing `child_fare` as `null` (`"On Request"`); keep null `infantNet` as `0` downstream without stale price carry-over. | **AC-6** |
| **`E-071`** | **P1** | `quint` & WhatsApp Leak | Added `"quint"` to `RoomType` (`pricing.ts`, `fetchLandPackages`); fixed `ranking.ts` `childWithoutBedNetPkr` & `mixedRoomQuote.totalGuests`; `whatsapp-quote.ts` computes retail infant (`>=+2,500`) and omits return ticket on `without_flight`. | **AC-6** |
| **`E-072`** | **P1** | Board/Markup Dedupe | Fetch `flight-board` and `/markup` once per `exportAlramlah` (reusing `boardCache`); restrict fallback retry to `400/422`; gate `export.ts` with circuit breaker + pacer. | **AC-5**, **AC-6** |
| **`E-073`** | **P1** | Auth, Challenge & `:8789` | Propagate `401` refresh status to breaker; detect HTML challenge before `JSON.parse`; decode JWT `exp` in `detectSignedIn()`; reject `board.building === true \|\| board.enabled === false`; structured `COOLDOWN_ACTIVE` on `:8789`. | **AC-5**, **AC-6** |
| **`E-074`** | **P1** | Hotel Tri-State & Meta | Preserve tri-state `shuttle: boolean \| null` (exclude `null` from `walkingOnly` unless `<=900m`); drop generic/compound placeholders from `calculatorCatalog.hotels`; normalize whitespace/`Madina` in `lookupHotelMeta`. | **AC-6** |
| **`E-075`** | **P1** | Clamping & Date Parsers | `Math.round()` + clamp `distanceMeters` (`0..50_000`); expand `CITY_ALIASES` (`MAN`/`BWP`/`MCT`/`ELQ`); support `DD/MM/YYYY` & `DD Mon YYYY` dates; isolate malformed rows with `logger.warn`. | **AC-6** |
| **`E-076`** | **P1** | `land_only` Scope & Key | Include dates, airports, and transport in `land_only` `flightGroupKey`; runner sends `reconcileLandOnly: false` on SAER `all_flights`-only sweeps so `land_only` packages never deactivate falsely. | **AC-2**, **AC-6** |
| **`E-077`** | **P1** | Zero-Seat Sync & Eviction | Added `includeZeroSeats: true` for `exportAlramlah` so `0`-seat flights sync as `sold_out`, and evict vanished `selectedFlightIds` absent from healthy Phase 2 responses. | **AC-2**, **AC-6** |
| **`E-078`** | **P1** | Dup Flights & 3-Leg Stays | Detect/deduplicate identical physical flights when enabled (`xhr-006`) and preserve distinct 3-leg split-stay hotel names (`stayLegs[]` metadata). | **AC-6** |
| **`E-079`** | **P1** | Ticket Parsing & Categories | Fixed KSA/UAE RT & inbound ticket category classifier, space-less IATA regex (`PF716`/`9P586`), numeric flight carrier prefix, `depTrip` baggage, 12h AM/PM conversion, and `sector_name` `(DIRECT)` strip. | **AC-6** |
| **`E-080`** | **P2** | Shared Daemon & Clock | Routed `cli.ts` via `:8789` `RemoteCore`; `server.ts` `role: "none"` on dead port + `Object.hasOwn` allowlist + `AbortSignal` on `req.on("close")`; `TaskTracker` LRU/TTL; `h23` `% 24` midnight PKT; persisted `pacing-state.json`. | **AC-5** |
| **`E-081`** | **P2** | `status()` & Vendor Enum | Re-read cooldown after `checkSaerSession()` in `status()` and added `"jinnah"` to v2 `vendor` enum (`alramlah-studio.ts`). | **AC-5**, **AC-6** |
| **`E-082`** | **P3** | RegExp Escape & Duration | Escaped user filter strings (`.toLowerCase().includes` / `escapeRegExp`) and reused `matchesDurationRange` in `ranking.ts`/`packages.ts`. | **AC-6** |

### Group 3 — UpSky MCP (`C:\dev\upsky-mcp`, `E-083`–`E-102`)
| Finding | Sev | Area | Resolution & Authoritative Anchors | Criterion |
| :--- | :---: | :--- | :--- | :--- |
| **`E-083`** | **P0** | Zero-Seat & AJAX Settle | Export `minSeats: 0` / `seatsAvailable >= 0` in `core.ts` (`sold_out` explicit); wait for `jQuery.active === 0` + `>=2` stable row ticks (`~1.5s`) after loader hides in `tickets.ts`. | **AC-7** |
| **`E-084`** | **P0** | Per-Row Isolation & Dates | Added Gregorian calendar validation, Dec→Jan `+1` year rollover guard, 24h `HH:MM` normalization (`<=16` chars), IATA resolution, and per-row `.safeParse()` isolation skipping only invalid rows. | **AC-7** |
| **`E-085`** | **P0** | Dual-Haram Lead Ranking | Set `includeIncompleteStays: false` in `mcp-transport.ts`; rank complete Makkah+Madinah stays ahead of incomplete rows (`alramlah-studio.ts`); reject blank `"—"` `makkahHotel` entries. | **AC-7** |
| **`E-086`** | **P0** | Negative Seats Clamping | Clamped oversold `data-seats` / `data-ava_seats` with `Math.max(0, parseIntegerAttr(...))` and isolated row parsing via `.safeParse()`. | **AC-7** |
| **`E-087`** | **P0** | Cold-Start & Login Breaker | Routed all `upsky.pk` navigations through `gotoAuthenticatedPortalUrl()`, checked login POST status + tripped cooldown on failure, rejected Cloudflare `Just a moment...`/`500`/`520–530`, and re-verified after PHPSESSID reload. | **AC-5**, **AC-7** |
| **`E-088`** | **P1** | `compact_view.php` Fare/Sector | Required currency-anchored fare regex (`PKR`/`RS`) with sanity floor (eliminating `2026`/`AG#` matches) and validated sector tokens against stopword tokens (`ONE-WAY`, `NON-REF`). | **AC-7** |
| **`E-089`** | **P1** | Tab Categories & Inbound | Inspected BOTH `originCode` and `destinationCode` in `mapUpskyTicketCategory`; merged tab-only tickets deterministically (`umrah > ksa_one_way > uae_one_way > gulf_other > uk_other`) and pruned expired `categoryTicketsCache` entries in runner. | **AC-4**, **AC-7** |
| **`E-090`** | **P1** | Hotel Rates HTML Parsing | Replaced `\bcard\b` with bounded CSS class matching (rejecting Bootstrap `.card-header`/`.card-body`); mapped `<th>` columns (`SAR`/private net); parsed `"1,500 m"`, `km`, and `"from Nabawi"`. | **AC-7** |
| **`E-091`** | **P1** | Uniform Hotel Cleaning | Applied single `cleanCatalogHotelName` across both packages & hotel catalog (stripping stars, `(550m)`, `(shuttle)`, `"or similar"` -> `{ cleanName, orSimilar }`). | **AC-7** |
| **`E-092`** | **P1** | Matrix Default & `entryNo` | Defaulted `groupByFlightMatrix: true` (`core.ts`), replaced positional `idx+1` fallbacks with SHA-256 content hashes, and disambiguated duplicate `hotelOptionId` via `entryNo`. | **AC-7** |
| **`E-093`** | **P1** | `call_now` & Currencies | Set `includeCallNow: false` default in runner (`E-093` decision) + expanded currency regex across `OMR`/`BHD`/`QAR`/`KWD`/`EUR`/`SR` with PKR sanity floor. | **AC-7** |
| **`E-094`** | **P1** | `:8788` Daemon Symmetry | Applied full Shared Daemon & Anti-Ban Symmetry Contract (`role: "none"`, `Object.hasOwn`, `AbortSignal.timeout(300_000)`, atomic `cooldown.json`, `lastSlotAtMs`, `VITEST`-only zero jitter). | **AC-5** |
| **`E-095`** | **P2** | HTML Extractor Hardening | Stripped HTML comments (`<!-- ... -->`) and handled quoted `>` attributes cleanly in `extractElementsByClass` (`src/site/packages.ts`). | **AC-7** |
| **`E-096`** | **P2** | Baggage, Meal & Direct | Parsed `"23+23"` -> `46`, required `0 kg` (never `"0 Stops"`), negated `/\bno\s+meal\b/i`, and flagged multi-leg transit hubs as `isDirect: false`. | **AC-7** |
| **`E-097`** | **P2** | Cache Reuse & `discover.ts` | Reused `packagesCache` in `fetchUpskyHotelRates` when `includePackages=false`; skipped caching empty `[]` `"all"` tickets; gated 12h TTL on non-empty rates; routed `discover.ts` through `gotoAuthenticatedPortalUrl()`. | **AC-4**, **AC-7** |
| **`E-098`** | **P2** | `trueNet <= 0` & `portalMeta` | Treated `trueNetPkr <= 0` as invalid/`"On Request"`, emitted `upskyCommissionAppliedPkr` only when commission packages exist, and trimmed `comTypeRaw`. | **AC-7** |
| **`E-099`** | **P2** | Dedup, Tie-Breaker & Modal | Deduped tickets by `groupId` + flight number, added deterministic `vendorExternalRef` sort tie-breaker, derived `includesTransport`, and checked password input visibility (`offsetParent !== null`). | **AC-7** |
| **`E-100`** | **P2** | Space-Less IATA & Commas | Fixed space-less flight IATA regex (`SV735`), synced carriers/gateways (`F3`/`TK`/`UL`/`BA`, `DGK`/`RYK`), and added comma-stripping `parseIntegerAttr()`. | **AC-7** |
| **`E-101`** | **P3** | Midnight PKT & `TaskTracker` | Fixed `hourCycle: "h23"` `% 24` PKT midnight formatting (`platform.ts`) and bounded `TaskTracker` (`max 50`, `15m` TTL, `patience.ts`). | **AC-5** |
| **`E-102`** | **P3** | Duration, Poster & Bahrain | Added `"jinnah"` enum + `[::1]` loopback, shared HTML entity decoding, derived fallback `durationDays`, fixed `poster.ts` distance regex, and added `"bahrain_one_way"` to runner rotation. | **AC-4**, **AC-5**, **AC-7** |

### Group 4 — The Flight Centre MCP (`C:\dev\tfctours-mcp`, `E-103`–`E-123`)
| Finding | Sev | Area | Resolution & Authoritative Anchors | Criterion |
| :--- | :---: | :--- | :--- | :--- |
| **`E-103`** | **P0** | Live Seat Join (`+114` Fix) | Parsed `selectedGroupTicketId` in `rawPackageSchema` and joined against `/api/group-ticketing` map (`seatsAvailable = availableRooms === 0 ? 0 : (totalSeatsAfterPartial ?? totalSeats)`), removing up to 6× phantom seat overstatement. | **AC-8** |
| **`E-104`** | **P0** | `/api/sector/getMargin` | Parsed `value` and `type` (`"amount"` vs `"percentage"`), applied TFC's `+1,000` (or `%`) margin to non-own unified ticket `trueNetPkr` (`adult`/`child`), and failed batch on margin endpoint errors instead of defaulting to `0`. | **AC-8** |
| **`E-105`** | **P0** | `"Public"` Filter & Own Dedup | Filtered standalone ticket exports strictly to `internalStatus.toLowerCase() === "public" && showSeat !== false` (keeping private blocks only for `E-103` package seat join) and deduped `ownGroups` vs `unified` by `_id`. | **AC-8** |
| **`E-106`** | **P0** | `flightGroupKey` & `every` | Included `returnDate`, `durationDays`, `returnFlight`, and `selectedGroupTicketId`/`upstreamSource` in `flightGroupKey`; computed `includesVisa`/`Transport`/`Ziyarat` with `group.every(...)`. | **AC-8** |
| **`E-107`** | **P0** | Round-Trip Date Guard | Enforced `isRoundTrip => returnDate >= outboundDate` across `tickets.ts` and `alramlah-studio.ts`, safely downgrading/dropping invalid rows before Zod/PostgreSQL `chk_group_tickets_seats_and_prices`. | **AC-8** |
| **`E-108`** | **P0** | `rateSlabs` Precedence | Reversed precedence (`slabOpts` before peak `roomOptions`), derived `todayIso` in `Asia/Karachi`, and removed `allSlabOpts` fallback (`<500 PKR` anomaly filter). | **AC-8** |
| **`E-109`** | **P1** | `al-haider` Baggage & Meal | Added `raw.details[].baggage` & `details[].meal` fallbacks (recovering 66/66 `al-haider` + 12/43 `"1"` `mct` tickets) and parsed piece multipliers (`2PC X 23`, `23+23+7` -> `46 kg`). | **AC-8** |
| **`E-110`** | **P1** | Unified PNR Dedup | Deduplicated `mct`/`al-haider` siblings sharing normalized non-empty `pnr + dept_date + sector + price` keeping richer/higher-seat rows. | **AC-8** |
| **`E-111`** | **P1** | `internalStatus` & UpSky Stage | Filtered Umrah packages to `internalStatus === "public"` and forced TFC `upstreamSource === "upsky"` items to `status: "staged"` inside `web/lib/domain/vendor-sync.ts` whenever an active `upsky_mcp` supplier exists. | **AC-8**, **AC-9** |
| **`E-112`** | **P1** | `rooms.*` Child/Infant Math | Replaced `0 ?? rooms.*` with `pickPositive(primary, fallback)` and applied `incentive` deduction strictly to `packageTotals`-sourced rates (warning when `incentive >= selling`). | **AC-8** |
| **`E-113`** | **P1** | Room Unit Normalization | Normalized per-person vs whole-room tiers into whole-room `privateRoomNetNightlyPkr` and excluded `Full Room` (`cap=1`) from `isPerPerson` multiplication in `calculators.ts`. | **AC-8** |
| **`E-114`** | **P1** | Per-Row Validation Isolation | Mirrored `web/lib/validations/vendor-sync.ts` bounds/dates/airport codes (`DGK`/`RYK`/`BWP`/`IST`) in `alramlah-studio.ts` and dropped malformed records individually with `logger.warn`. | **AC-8** |
| **`E-115`** | **P1** | Matrix Default Alignment | Defaulted `groupByFlightMatrix: true` across `tfc_export_alramlah`, `tfc_push_alramlah`, `core.ts`, and `cli.ts`. | **AC-8** |
| **`E-116`** | **P1** | Auth Keys & Breaker Gaps | Covered HTTP `500`/`520–526`/HTML `200` in breaker; cleared all 6 auth storage keys on `401`; paced login + tripped cooldown on repeated `401`; routed `cli.ts` via `:8790` + persisted `lastSlotAtMs`. | **AC-5**, **AC-8** |
| **`E-117`** | **P1** | Quote Redaction & Brand Scrub | Fixed raw `infantNetPkr` WhatsApp leak (`>=+2,500` retail), stripped supplier names to `""` on hotel/visa names (never `"Al Ramlah Offer"`), and matched `"The Flight Center"` + bare `TFC`. | **AC-8** |
| **`E-118`** | **P2** | Mak-Med-Mak & 3-Leg Stays | Matched `h.city` strictly before `h.name`, added `|mecca` to `firstCity`, fell back `nights` to `checkOut - checkIn`, and preserved distinct stay-3 hotels. | **AC-8** |
| **`E-119`** | **P2** | Connecting 4-Leg & Open-Jaw | Used `ksaReturnLeg` / `ksaInboundLeg` on 4-leg connecting itineraries, shared open-jaw `buildSectorSummary` preserving `MED`, and chose turnaround destination on 4-leg tickets. | **AC-8** |
| **`E-120`** | **P2** | Duplicate Hotels & Stars | Normalized/cleaned `/api/hotels/all` parenthetical metadata and trailing city suffixes (`Kiswah Tower Hotel` vs `Kiswa Towers`) and flagged anomalous low stars. | **AC-8** |
| **`E-121`** | **P2** | Calculator Visa & Multi-Slab | Fixed visa regex `!/without/i && /with/i`, accepted `{ data }` envelope, prorated multi-slab stays night-by-night, and separated `confirmedBaseTotalPkr` when kids are On Request. | **AC-8** |
| **`E-122`** | **P2** | `:8790` Daemon & `flights.ts` | Returned `role: "none"` on dead port, added `AbortSignal.timeout(180_000)` to `RemoteCore`, used `page.off("response", handler)`, and wired form inputs in `flights.ts`. | **AC-5**, **AC-8** |
| **`E-123`** | **P3** | `401` Profile & Vendor Enum | Marked `401` `/profile` as `signedIn: false` with `onUnauthorizedRefresh`, and added `"jinnah"` to v2 `vendor` enum. | **AC-5**, **AC-8** |

### Group 5 — Jinnah Travels MCP (`C:\dev\jinnah-travels-mcp`, `E-124`–`E-138`)
| Finding | Sev | Area | Resolution & Authoritative Anchors | Criterion |
| :--- | :---: | :--- | :--- | :--- |
| **`E-124`** | **P0** | `"Fly Jinnah"` & Quote Crash | Preserved `"Fly Jinnah"` and `"Jinnah International Airport"` (`CANONICAL_VENDOR_NAME_SCRUB_RE`), excluded displayed retail totals from `leakedNetNumbers`, and matched whole numeric tokens `(?<!\d)N(?!\d)` in `whatsapp-quote.ts`. | **AC-10** |
| **`E-125`** | **P0** | Pricing Basis & Infant Align | Emitted `portalMeta: { commissionAppliedPkr, priceBasis: "public_retail" }`, aligned default infant markup to **`+PKR 2,500`** in `pricing.ts`, set `defaultUmrahMarkupPkr = 0` in `vendor-sync.ts` & `db/seed.ts`, and aligned unit tests. | **AC-9**, **AC-10** |
| **`E-126`** | **P1** | Pagination & `?group=UG-*` | Added `?group=UG-*` support, paginated `/groups` up to `<=4` paced GETs, returned `paginationReliable`, surfaced `missingGroupsNote`, and resolved up to `10` `packagesCompare` codes. | **AC-3**, **AC-10** |
| **`E-127`** | **P1** | Upstream Alias Query Params | Normalized `route` (`normalizeAirportCode`), `airline` (`normalizeAirlineCode`), and hotel slug/free-text queries BEFORE upstream API calls; updated test mock assertions. | **AC-10** |
| **`E-128`** | **P1** | `sold_out` Enforcement | Mapped `pkg.status === "sold_out"` to `seatsAvailable = 0`, dropped sold-out `UP-*` options from active groups, failed sold-out options in `rankJinnahPackages`, and blocked in `whatsapp-quote.ts` unless overridden. | **AC-10** |
| **`E-129`** | **P1** | `orSimilar` & Ghost Hotels | Propagated `orSimilar: boolean` on `AlRamlahVendorSyncHotelV2Schema`, skipped `packageCount === 0` ghosts in `mapJinnahHotelsToCalculatorCatalog`, and cleaned compound/reversed slash names. | **AC-9**, **AC-10** |
| **`E-130`** | **P1** | `GET`-Only URL Allowlist | Parsed via `new URL(...)`, checked `BLOCKED_PATH_KEYWORDS` strictly on decoded pathname segments (exempting `/hotels/[slug]`), and validated `searchParams` keys against read-only allowlist (unblocking `q=5*+makkah`). | **AC-10** |
| **`E-131`** | **P1** | Anti-Ban & Windows Fallback | Proxied `cli.ts` via `:8791` `RemoteCore`, persisted `lastCompletedAtMs`, added Windows `copyFileSync`+`unlinkSync` fallback on `renameSync`, and detected HTTP `500`/`520–530`/Cloudflare challenge HTML. | **AC-5**, **AC-10** |
| **`E-132`** | **P2** | `COMPLIMENTARY` & LCC Meals | Filtered `services[]` strictly by `s.kind === "COMPLIMENTARY"`, propagated `giftedInclusions?: string[]` into `web/`, and derived `mealIncluded` by full-service carrier vs LCC (`PA`, `9P`, `XY`, `F3`). | **AC-9**, **AC-10** |
| **`E-133`** | **P2** | Overnight `(+1)` & Promos | Emitted `arrivesNextDay?: boolean` and `" (+1)"` on overnight flights (`alramlah-studio.ts`, `validations/vendor-sync.ts`, `whatsapp-quote.ts`) while keeping `fullumrahpackage.com` links unexposed (`CONST-SEC-03`). | **AC-9**, **AC-10** |
| **`E-134`** | **P2** | `durationDays` & Lead Sort | Standardized inclusive `durationDays` (`returnDate - departureDate + 1`) and sorted `hotelOptions` by lowest positive tier (`sharing -> quad -> quint -> triple -> double -> optionRef`) matching runner. | **AC-3**, **AC-10** |
| **`E-135`** | **P2** | `:8791` Coordinator Symmetry | Returned `role: "none"` on dead port, `Object.hasOwn` allowlist (blocking `/api/toString`), atomic `token` write + unlink on close, `AbortSignal.timeout(120_000)`, and structured `COOLDOWN_ACTIVE` preservation. | **AC-5** |
| **`E-136`** | **P2** | Cache Precedence & LRU | Checked 180s `responseCache` before soft `ratelimit_low` cooldown when `!refresh`, capped cache at `256` LRU/TTL entries returning `structuredClone`, honored `x-ratelimit-remaining`/`retry-after`, and merged `overrideOptions`. | **AC-5**, **AC-10** |
| **`E-137`** | **P2** | Quote Fields & Road Scoping | Rendered CWB and Infant independently, omitted `quint` when `on_request` unless requested, skipped room-commission deduction on CWB, and scoped `extractHotelRoad(name, city)` so Makkah roads never match Madinah hotels. | **AC-10** |
| **`E-138`** | **P3** | Compact Titles & Slug Scrub | Formatted `hotelOptions[].title` as `"${makkah} & ${madinah}".slice(0, 240)` enabling `compactVendorPackagePayloadForStorage`, added Gregorian date guard + `[::1]` + `token.length >= 24`, and verified `jinnah` in `VENDOR_PREFIX_SLUG_OR_CODE_RE`. | **AC-9**, **AC-10** |

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As the Agency Owner (`super_admin`), I want all 4 vendor MCPs and the centralized drip runner to eliminate false inventory wipeouts, phantom seats, double-markups, resold-inventory collisions, and rate-limit bursts while staying 100% paused (`enabled: false`) until enabled.
- As an Operations Engineer / Concierge, I want deterministic offline test suites, hidden Windows scheduled execution, reliable corruption recovery, and clean WhatsApp quotes across all 4 suppliers.

**Acceptance criteria**:
- **AC-1 (`E-033`, `E-034`, `E-035`, `E-038`, `E-039`, `E-042`)**: `state-store.ts` shall acquire `sync.lock` via atomic temp-write + `fs.linkSync`, enforce a `5s` `mtimeMs` grace age before stale cleanup, rotate `state.json.bak`, and hard-abort (archiving `state.json.corrupt.<ts>`) if both files fail on non-empty state; `scheduler-win32.ts` shall invoke absolute `node.exe` + `tsx/dist/cli.mjs` hidden (`-WindowStyle Hidden`) with `--confirm-target=<host>` and `PT42M` limit (`38m` soft runner budget + Wave-0 PKT re-check); `orchestrator.ts` & `scripts/vendor-sync.ts` shall fetch live `commissionDeductionPkr` (including `0`) via `GET /api/admin/vendor-sync/config` over HTTPS, ignore `.env.audit` when `!isTestMode`, and trigger HTTP cache revalidation after `publish-staged`.
- **AC-2 (`E-030`, `E-041`, `E-067`, `E-076`, `E-077`)**: `priority-queue.ts` & `orchestrator.ts` shall persist `pendingPriceRefresh` on SAER summary price changes without overwriting `priceFingerprint` until Phase 2 succeeds, never push a 3-row summary over `>3`-option `deepCache`, shorten `0_30d` TTL to `6h`, accept `<=3` options only after `lowOptionStreak >= 2 || isDeepExpanded`, evict vanished `selectedFlightIds` on healthy Phase 2, and suppress `reconcileLandOnly` on `all_flights`-only sweeps.
- **AC-3 (`E-031`, `E-032`, `E-126`, `E-134`)**: `mcp-transport.ts` & `orchestrator.ts` shall abort Jinnah Phase 2 sweeps on `!paginationReliable` or mid-sweep `totalPages` shrink, require 2 consecutive missed full sweeps before closing `/packages`-only flights, preserve Phase 1 `seatsAvailable` authoritatively over Phase 2, track `seenOptionRefsByGroup` and prune absent `UP-*` options after sweep, sort options (`sharing -> quad -> quint -> triple -> double -> optionRef`), and defer cursor wrap + pruning until after `ingestVendorDelta()` succeeds.
- **AC-4 (`E-036`, `E-037`, `E-038`, `E-040`, `E-042`, `E-043`, `E-089`, `E-097`, `E-102`)**: `delta-ingestor.ts` shall separate `itemHashes.{hotels,visas,transports}`, split `packageScanHealthy`/`ticketScanHealthy`, enforce a `>50%` drop-ratio breaker (when `prev >= 10`, requiring 2 identical confirmations or `--force-reconcile`), support `reconciliation.scopeComplete: true`, enforce `MAX_PACKAGE_CHUNK_BYTES = 2_000_000`, and surface `needsRevalidation: true` on mid-chunk failures; UpSky runner shall coalesce `hotelRatesCache`, stamp `12h` TTL only on non-empty rate scrapes, include `"bahrain_one_way"`, and merge tab tickets deterministically; TFC runner shall commit `lastCalculatorCatalogAtIso` only after `!dryRun` ingestion and decouple reconciliation from Phase 2 catalog failures.
- **AC-5 (`E-039`, `E-072`, `E-073`, `E-080`, `E-081`, `E-087`, `E-094`, `E-101`, `E-116`, `E-122`, `E-123`, `E-131`, `E-135`, `E-136`)**: All 4 MCPs (`:8788–:8791`) and `mcp-transport.ts` shall enforce `role: "none"` on dead `EADDRINUSE`, `Object.hasOwn(RPC_METHODS, method)` allowlists, atomic Windows `token`/`cooldown.json` writes, `cli.ts` -> `RemoteCore` coordinator routing with `AbortSignal.timeout`, structured `COOLDOWN_ACTIVE` HTTP `429` propagation, `0`-retry circuit breakers across `429`/`403`/`500`/`502`/`503`/`504`/Cloudflare `520–530`/HTML `200` challenges, `TaskTracker` LRU/TTL eviction, `hourCycle: "h23"` `% 24` midnight PKT formatting, `VITEST`-only zero-jitter bypass, `"jinnah"` v2 enum parity, and `[::1]` loopback support.
- **AC-6 (`E-066`–`E-082`)**: `C:\dev\saer-mcp` shall emit deterministic SHA-256 content-hashed `optionRef`s, abort `saerApiJsonBatch` on `401`/challenge/`500` returning `failedFlightIds`/`expandedFlightIds`, paginate tickets at `limit=1000` rethrowing page-2+ errors with `ticketsComplete`, honor `SAER_RAW_ALREADY_NET` (default `true`) splitting `portalMarkupDetectedPkr` vs `portalMarkupStrippedPkr: 0`, fix `quint` / `0 ??` / WhatsApp retail infant / `land_only` keys / `includeZeroSeats: true` / tri-state `shuttle` / 3-leg split-stays / ticket category & baggage/time parsing, and pass `54/54` tests + `8/8` CDD gates offline.
- **AC-7 (`E-083`–`E-102`)**: `C:\dev\upsky-mcp` shall export `minSeats: 0`, wait for `jQuery.active === 0` + `>=2` stable AJAX ticks, isolate malformed/oversold rows with Gregorian & Dec→Jan date guards, rank dual-Haram leads first (`includeIncompleteStays: false`, `includeCallNow: false`), fix `compact_view.php` fare/sector regexes and Bootstrap `.card-*` / `"1,500 m"` hotel parsing, unify `cleanCatalogHotelName`, default `groupByFlightMatrix: true`, fix `23+23` / `No Meal` / transit `isDirect`, and pass `51/51` tests + `8/8` CDD gates offline.
- **AC-8 (`E-103`–`E-123`)**: `C:\dev\tfctours-mcp` shall join `selectedGroupTicketId` to live `/api/group-ticketing` seats, add `/api/sector/getMargin` (`amount` & `percentage`) onto unified tickets, filter to `internalStatus: "public"` + dedup own/PNR siblings, expand `flightGroupKey` + `group.every(...)`, guard RT dates, reverse `rateSlabs` precedence in PKT (`<500` filter), recover `al-haider`/`mct` `details[]` baggage & `2PC X 23`/`23+23+7`, normalize `Full Room` vs per-person units, fix WhatsApp retail infant / empty hotel brand scrub / `"The Flight Center"` / 4-leg routing / multi-slab calculator proration, and pass `41/41` tests + `8/8` CDD gates offline.
- **AC-9 (`E-111`, `E-125`, `E-129`, `E-132`, `E-133`, `E-138`)**: `web/lib/domain/vendor-sync.ts`, `web/lib/validations/vendor-sync.ts`, `web/db/seed.ts`, and `web/tests/unit/vendor-sync-engine.test.ts` shall stage TFC items with `upstreamSource === "upsky"` (`status: "staged"`) whenever an active `upsky_mcp` supplier exists, set Jinnah default `umrahMarkupValue = 0` (`defaultUmrahMarkupPkr = 0`) with `+PKR 2,500` infant markup floor, support additive `portalMeta.{priceBasis, portalMarkupDetectedPkr}`, `giftedInclusions`, `arrivesNextDay`, and `orSimilar` schemas, and scrub `jinnah-` slugs cleanly.
- **AC-10 (`E-124`–`E-138`)**: `C:\dev\jinnah-travels-mcp` shall preserve `"Fly Jinnah"` & `"Jinnah International Airport"` and exclude displayed retail totals from `leakedNetNumbers`, emit `portalMeta.priceBasis = "public_retail"` & `+2,500` infant markup, support `?group=UG-*` & paginated `/groups` (`<=4` GETs), normalize upstream `route`/`airline`/hotel params, enforce `status: "sold_out"`, clean ghost/slash hotels + `orSimilar`, unblock `q=5*+makkah` & keyword slugs on `GET` allowlist, standardize inclusive `durationDays` + lead sort + `"A & B"` titles + `COMPLIMENTARY` `services[]` + LCC `mealIncluded` + `(+1)` overnight + city-scoped `extractHotelRoad`, and pass `38/38` tests + `8/8` CDD gates offline.
- **AC-11 (`CONST-SEC-08`)**: All verification suites across `web/` and the 4 MCP repositories shall run 100% offline against captured fixtures and hermetic temp directories / `.env.audit` (`0` live requests to `neon.tech` or vendor portals; `~/.alramlah-vendor-sync/config.json` remains `enabled: false`).
- **AC-12**: `node web/scripts/verify-cdd.mjs` (`9/9` gates), `eslint`, `typecheck`, `npm run vendor:sync -- status` (`paused`), and all cross-repo test suites shall pass with zero `any`, `@ts-ignore`, `@ts-expect-error`, or `eslint-disable`.

---

## Decision & Implementation Skills

**Chosen option**: Option 1 — Cross-Repo Transport, Coordinator, Pacing, Reconciliation & Platform Seam Hardening Across All 5 Repositories (`web` + `saer-mcp` + `upsky-mcp` + `tfctours-mcp` + `jinnah-travels-mcp`).

**Implementation skills**:
- `architect` (`../../.agents/skills/architect/SKILL.md`) · `develop` (`../../.agents/skills/develop/SKILL.md`) · `test` (`../../.agents/skills/test/SKILL.md`) · `sync` (`../../.agents/skills/sync/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
No PostgreSQL DDL migration required (`0013` remains latest). Additive backwards-compatible Zod schemas in `web/lib/validations/vendor-sync.ts` accept `portalMeta.{priceBasis, portalMarkupDetectedPkr}`, `giftedInclusions?: string[]`, `arrivesNextDay?: boolean`, and `orSimilar?: boolean`. Local runner state (`web/lib/vendor-sync-runner/types.ts`) adds `saerQueueFlightSchema.{pendingPriceRefresh, lowOptionStreak}`, `vendorItemHashesSchema.{visas, transports}`, `vendorStateEntrySchema.{needsRevalidation, consecutiveDropConfirmations}`, `upskyCursorStateSchema.hotelRatesCache`, `jinnahCursorStateSchema.{seenOptionRefsByGroup, missedPackageOnlySweeps, lastSweepCompletedAtIso}`, `"bahrain_one_way"`, and `--force-reconcile`.

### State Transitions
- **`sync.lock` Mutex**: Absent -> (`fs.writeFileSync(tmp)` + `fs.linkSync(tmp, lockPath)`) -> `held` -> (`lockId` verified) -> `unlinked`; fresh unparseable locks (`age < 5s`) raise `SyncLockHeldError`.
- **`state.json` Backup Recovery**: `valid` -> (`saveState` rotates `state.json.bak` first) -> `valid`; corrupt primary -> auto-restored from `.bak`; corrupt primary + corrupt `.bak` on non-empty file -> archives `state.json.corrupt.<ts>` and hard aborts.
- **`>50%` Drop-Ratio Fuse**: `prevActive >= 10 && currActive < prevActive * 0.5` -> `confirmation 1/2` (reconciliation suppressed) -> `confirmation 2/2` on identical second scan OR `--force-reconcile` -> reconciliation emitted.
- **SAER `changed_price` Queue**: `pendingPriceRefresh = true` (keeps prior `priceFingerprint`, holds back `>3`-option `deepCache` override) -> Phase 2 `?flight=` succeeds -> commits `priceFingerprint` & `pendingPriceRefresh = false`.

### API Surface (CLI, HTTP Contracts & Coordinator RPC)
| Endpoint / Command | Method / Port | Auth Guard | Schema / Contract | Key Outputs / Errors |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/admin/vendor-sync/config` | HTTPS `GET` | `VENDOR_SYNC_TOKEN` (`>=24`) or `super_admin` | Supplier config DTO (`commissionDeductionPkr`, markups) | `200 { success, vendors[] }`, `401`, `403`, `429` |
| `POST /api/admin/vendor-sync` | HTTPS `POST` | `VENDOR_SYNC_TOKEN` (`>=24`) or `super_admin` | `alRamlahVendorSyncPayloadV2Schema` (`<=2 MB` runner chunks, `<=3.5 MB` API cap) | `{ success, ...summary }` + `scopeComplete` reconciliation |
| `npm run vendor:sync -- <cmd>` | Local CLI (`web/scripts/vendor-sync.ts`) | `sync.lock` + `--confirm-target=<host>` | `vendorSyncCliArgsSchema` (`--force-reconcile`, `--stage-only`, `PT42M` task) | JSONL logs + exit code `0` (`paused` default) |
| `http://127.0.0.1:8788..8791/api/*` | Localhost HTTP RPC | `x-{upsky,saer,tfc,jinnah}-token` + `Object.hasOwn` allowlist | Per-MCP Zod shapes (`groupByFlightMatrix: true`) | `200` payload or `429 { code: "COOLDOWN_ACTIVE", cooldownUntilIso }` |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| Live Commission Config | `commissionDeductionPkr` (`upsky`: `22_000`, `jinnah`: `0`) | HTTPS `GET /api/admin/vendor-sync/config` (`suppliers.commission_deduction_pkr`, `E-038`) |
| Jinnah Retail & Infant Prices | Adult/Room `0` default Umrah markup; Infant `+2,500` floor | `VENDOR_METADATA_MAP.jinnah` (`0`), `computeVendorInfantRetailPricePkr` (`web/`), `pricing.ts` (`jinnah-travels-mcp`, `E-125`) |
| TFC Resold UpSky Status | `vendor_sync_items.status = "staged"` | `ingestVendorSyncPayloadTx` when `upstreamSource === "upsky"` and active `upsky_mcp` supplier exists (`E-111`) |
| SAER Portal Markup Telemetry | `portalMarkupDetectedPkr` vs `portalMarkupStrippedPkr` | `SAER_RAW_ALREADY_NET` (default `true` -> `stripped: 0`; `false/0` -> strips active portal markup, `E-069`) |
| TFC Package Live Seats | `seatsAvailable` (`0..totalSeats`) | `selectedGroupTicketId` -> `/api/group-ticketing` `totalSeatsAfterPartial ?? totalSeats` (`0` if `availableRooms === 0`, `E-103`) |
| Drop-Ratio Reconciliation Fuse | `reconciliation` attached vs suppressed | `evaluateDropBreaker` (`delta-ingestor.ts`: 2 identical confirmations or `--force-reconcile`, `E-037`) |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ**: `GET /api/admin/vendor-sync/config` & `POST /api/admin/vendor-sync` enforce `VENDOR_SYNC_TOKEN` (`>=24` chars) or `requireSuperAdmin()` (`staff` `403`); localhost coordinators enforce `Object.hasOwn` method allowlists and atomic file tokens (`role: "none"` on dead port).
- **Wholesale & Brand Redaction**: SAER, TFC, and Jinnah WhatsApp formatters compute marked-up retail infant rates (`>= +2,500`, zero raw `infantNetPkr`), strip supplier brand names without corrupting `"Fly Jinnah"` or `"Jinnah International Airport"`, and prevent `QuoteRedactionError` on multi-option retail/net overlaps (`E-071`, `E-117`, `E-124`).

### UI & Design Direction
- **Surface Mode**: `Operate` (`../../DESIGN.md`, `../../PRODUCT.md`). Aligns Admin Studio Jinnah defaults (`0` Umrah markup until negotiated commission is configured) and staged visibility for TFC-resold UpSky inventory with zero layout or token drift.

### Configuration Required
- `SAER_RAW_ALREADY_NET` (optional, `saer-mcp`, defaults to `true`; set `false`/`0` only if empirical `Profile > Markup` testing confirms portal markup on API payloads).
- `ALRAMLAH_SYNC_CONFIRMED_HOST` (optional, runner/Win32 task target confirmation for non-local sync hosts).

---

## Build Plan

- [x] **Task 1 (`P2-W1`)**: Harden `web/lib/vendor-sync-runner/**` (`E-030`–`E-043`: atomic `sync.lock`, `state.json.bak` recovery, `>50%` 2-scan drop-ratio fuse, HTTPS `GET /config`, hidden `PT42M` Win32 scheduler, SAER `pendingPriceRefresh` & `6h` near-term TTL, Jinnah `paginationReliable` & post-ingest sweep wrap, UpSky `hotelRatesCache` & `includeCallNow: false` / `includeIncompleteStays: false`, TFC date filter & catalog decoupling), platform seams (`E-111` TFC-resold UpSky staging, `E-125` Jinnah `0` default Umrah markup in `vendor-sync.ts`/`db/seed.ts`, `E-132`/`E-133` additive Zod fields), and `web/tests/unit/phase2-runner-hardening.test.ts` — satisfies **AC-1**..**AC-4**, **AC-9**, **AC-11**
- [x] **Task 2 (`P2-W2`)**: Harden `C:\dev\saer-mcp` (`E-066`–`E-082`: SHA-256 content-hashed `optionRef`, `failedFlightIds`/`expandedFlightIds`, complete ticket pagination + `ticketsComplete`, `SAER_RAW_ALREADY_NET` + `portalMarkupDetectedPkr`, `quint`/`0 ??`/WhatsApp infant retail, deduplicated board+markup, JWT `exp`/`building:true`/CF HTML, tri-state `shuttle`, `land_only` scope, `includeZeroSeats: true`, physical flight dedup & 3-leg stays, `:8789` daemon symmetry) — satisfies **AC-5**, **AC-6**, **AC-11**
- [x] **Task 3 (`P2-W3`)**: Harden `C:\dev\upsky-mcp` (`E-083`–`E-102`: `minSeats: 0`, AJAX settle wait, per-row isolation & Gregorian/Dec→Jan dates, negative seat clamping, dual-Haram ranking, login POST & CF/`500` breaker, `compact_view.php` fare/sector regex, bounded CSS `.card-*` & `1,500m` parser, uniform `cleanCatalogHotelName`, `groupByFlightMatrix: true`, `23+23`/meal/transit fixes, `:8788` daemon symmetry) — satisfies **AC-5**, **AC-7**, **AC-11**
- [x] **Task 4 (`P2-W4`)**: Harden `C:\dev\tfctours-mcp` (`E-103`–`E-123`: live `selectedGroupTicketId` seat join, `/api/sector/getMargin` `amount`/`percentage`, `internalStatus: "public"` & own/PNR dedup, expanded `flightGroupKey` & `every()`, RT date guard, PKT `rateSlabs` precedence, `al-haider` `details[]` baggage/meal + `2PC X 23`, whole-room vs per-person units, `rooms.*` child/infant math, WhatsApp redaction & `"The Flight Center"` scrub, 4-leg routing & multi-slab proration, `:8790` daemon symmetry) — satisfies **AC-5**, **AC-8**, **AC-11**
- [x] **Task 5 (`P2-W5`)**: Harden `C:\dev\jinnah-travels-mcp` (`E-124`–`E-138`: `"Fly Jinnah"` preservation & whole-token `leakedNetNumbers`, `public_retail` `portalMeta` & `+2,500` infant align, `?group=UG-*` & paginated `/groups`, upstream alias normalization, `sold_out` enforcement, `orSimilar` & 0-pkg ghost skip, `q=5*+makkah`/keyword allowlist, `COMPLIMENTARY` `services[]` & LCC meals, `(+1)` overnight, inclusive `durationDays` & lowest-tier sort, `extractHotelRoad(name, city)`, `"A & B"` compact titles, `:8791` daemon + LRU cache) — satisfies **AC-5**, **AC-10**, **AC-11**
- [x] **Task 6 (`P2-W6`)**: Align `web/tests/unit/vendor-sync-engine.test.ts` (`defaultUmrahMarkupPkr: 0` & `+2,500` infant floor), author Spec `0047`, update `RB-11`, `scope.md` (Feature `#71` / `Slice 67`), `INDEX.md`, `AGENTS.md`, and `web/AGENTS.md`, and run all cross-repo verification gates — satisfies **AC-9**, **AC-11**, **AC-12**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / Verifier Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1**–**AC-4**, **AC-9** | `CONST-SYNC-01`..`03`, `CONST-DOM-03` | `web/tests/unit/{phase2-runner-hardening,vendor-drip-sync-runner,vendor-sync-engine}.test.ts` | `npx vitest run`, `npx eslint` |
| **AC-5**, **AC-6** | `CONST-SYNC-02`, `CONST-SEC-03` | `C:/dev/saer-mcp/tests/**` (`13` files, `54/54` tests) | `npm test`, `npm run cdd:check` (`8/8`) |
| **AC-5**, **AC-7** | `CONST-SYNC-02`, `CONST-DOM-03` | `C:/dev/upsky-mcp/tests/**` (`12` files, `51/51` tests) | `npm test`, `npm run cdd:check` (`8/8`) |
| **AC-5**, **AC-8** | `CONST-SYNC-02`, `CONST-SEC-03` | `C:/dev/tfctours-mcp/tests/**` (`10` files, `41/41` tests) | `npm test`, `npm run cdd:check` (`8/8`) |
| **AC-5**, **AC-10** | `CONST-SYNC-02`, `CONST-SEC-03` | `C:/dev/jinnah-travels-mcp/tests/**` (`8` files, `38/38` tests) | `npm test`, `npm run cdd:check` (`8/8`) |
| **AC-11**, **AC-12** | `CONST-SEC-08`, `CONST-SYNC-01` | `web/scripts/verify-cdd.mjs` (`9/9` gates) & `npm run vendor:sync -- status` (`paused`) | `node scripts/verify-cdd.mjs` |

### Cross-Repo Offline Verification Matrix
| Repository | Vitest Offline Suite | CDD Governance Gates | Safety State |
| :--- | :--- | :--- | :--- |
| **`C:\dev\saer-mcp`** | **`54/54`** passed (`13` test files) | **`8/8`** (`verify-cdd.mjs`) | `0` live portal calls |
| **`C:\dev\upsky-mcp`** | **`51/51`** passed (`12` test files) | **`8/8`** (`verify-cdd.mjs`) | `0` live portal calls |
| **`C:\dev\tfctours-mcp`** | **`41/41`** passed (`10` test files) | **`8/8`** (`verify-cdd.mjs`) | `0` live portal calls |
| **`C:\dev\jinnah-travels-mcp`** | **`38/38`** passed (`8` test files) | **`8/8`** (`verify-cdd.mjs`) | `0` live API calls |
| **4-MCP Total** | **`184/184`** passed (`43` test files) | **`32/32`** CDD gates | `100%` fixture/mocked |
| **`c:\dev\al-ramlah-travels\web`** | `vendor-sync-engine.test.ts` + `vendor-drip-sync-runner.test.ts` + `phase2-runner-hardening.test.ts` (`27/27` passed) | **`9/9`** (`verify-cdd.mjs`) | `enabled: false`, `0` live DB/portal calls |

---

## Context, Options Considered & Consequences

### Context
Following Spec `0046` platform-core hardening, Phase 2 forensic verification across `web/lib/vendor-sync-runner/**` and the 4 standalone vendor MCP repositories uncovered 87 verified edge cases—including SAER positional `#idx` hotel shifts and 3-row deep-cache poisoning, UpSky `minSeats: 1` sell-out closures and `2026` compact-view fares, TFC 6× `availableRooms` phantom seats and missing `+1,000` margin, Jinnah `"Fly Jinnah"` redaction collisions and `+10,000` B2C retail double-markup, plus `:8788–:8791` coordinator/concurrency gaps.

### Options Considered
1. **Option 1 — Cross-Repo Source + Wire-Contract Hardening Across All 5 Repositories (`Chosen`)**:
   - *Pros*: Fixes root causes directly inside each MCP parser/formatter/coordinator and synchronizes shared contracts cleanly with `web/lib/vendor-sync-runner/**`.
   - *Cons*: Requires verifying typecheck, lint, Vitest, CDD, and `dist/` builds across 5 Git repositories.
2. **Option 2 — Runner-Only Normalization Around Raw MCP Output**:
   - *Pros*: Touches only `web/`.
   - *Cons*: Cannot recover missing TFC `selectedGroupTicketId` / `/api/sector/getMargin` data, cannot fix interactive MCP WhatsApp quotes (`Fly Jinnah`, raw `infantNetPkr`), and leaves direct MCP calls unpaced across `:8788–:8791`.

### Rationale
Fixing parser fidelity, pricing/markup invariants, redaction, and single-owner coordinator pacing at the source in each MCP alongside atomic runner locking/reconciliation closes all 87 findings uniformly across both CLI syncs and interactive MCP tool calls.

### Consequences
- **Positive**: Accurate live seat/price parity across all 4 vendors, zero false closures from upstream hiccups (`>50%` breaker + `paginationReliable` + `ticketsComplete`), zero double-markup on Jinnah or TFC-resold UpSky inventory, and verified offline regressions (`184/184` MCP + `27/27` runner/engine tests).
- **Negative / Tradeoffs**: Agencies wishing to mark up Jinnah packages above Jinnah's public B2C `.99` prices or deduct negotiated commission must explicitly configure `umrahMarkupValue` / `commissionDeductionPkr` in `/admin/studio`.
- **Neutral**: Automated drip sync stays paused (`enabled: false`) until explicitly enabled via `npm run vendor:sync -- resume` (`CONST-SYNC-03`).

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`RB-11-vendor-drip-sync-ops.md`](../audit/runbooks/RB-11-vendor-drip-sync-ops.md) · [`0044`](0044-centralized-drip-vendor-sync.md) · [`0045`](0045-jinnah-travels-mcp-and-fourth-vendor-drip-sync.md) · [`0046`](0046-platform-core-reconciliation-booking-and-canonical-hotels.md)
