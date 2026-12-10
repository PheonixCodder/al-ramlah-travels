# 0049. Live GSC MCP (`mcp-gsc`), Shared Google SEO Auth, `RB-12` Playbooks & `robots.txt` Hygiene

**Date**: 2026-12-10
**Status**: Accepted
**Tier**: Beta
**Scope**: [scope.md](../scope/scope.md) Feature #73 (`Slice 69`)
**Constitutional Invariants**: `CONST-SEO-01`..`CONST-SEO-06`, `CONST-SEC-02`, `CONST-SEC-05`, `CONST-SEC-07`
**Owned Paths (Touch Boundary)**:
- `web/app/robots.ts`, `web/tests/seo/gate-b-seo-invariants.test.ts`, `web/tests/e2e/j23-seo-crawl-and-attribution.spec.ts`
- `.mcp.json`, `web/.mcp.json`, `.gemini/settings.json`, `.agents/plugins/al-ramlah-workspace/mcp_config.json`, `.mcp.example.json`, `.agents/plugins/al-ramlah-workspace/mcp_config.example.json`, `web/scripts/verify-cdd.mjs`
- `web/docs/specs/0049-gsc-mcp-integration-and-robots-hygiene.md`, `web/docs/audit/runbooks/RB-12-gsc-mcp-and-seo-ops.md`, `web/docs/audit/OWNER_DECISIONS.md`, `web/docs/CONSTITUTION.md`, `web/docs/scope/scope.md`, `web/docs/INDEX.md`
- `AGENTS.md`, `web/AGENTS.md`, `web/app/(public)/AGENTS.md` (Orchestrator / sync rollups)
**UI Surface Mode**: None (MCP tooling, `robots.txt` discovery route, regression tests, runbook & CDD/SDD governance)

---

## Summary

This slice wires one strictly read only Google Search Console MCP server (`AminForou/mcp-gsc` v0.6.0 via local `uv run`) across all workspace harnesses without duplicating our 19 installed `seo*` skills. Both `mcp-gsc` and `seo-google` share a single external Google Service Account path outside Git, while four high value zero cost operational patterns are codified into runbook `RB-12` and the rejected `services/Suganthans-GSC-MCP` clone is deleted. The slice also removes the non standard `Host:` directive from `web/app/robots.ts` to eliminate the live Google Search Console warning and brings all CDD/SDD governance artifacts into deterministic `verify-cdd.mjs` parity.

---

## Requirements & Acceptance Criteria (EARS)

**User stories**:
- As an Agency Owner (`super_admin`), I want live Google Search Console analytics, 2026 AI Overviews / AI Mode (`scope: "generativeAi"`) tracking, and 10-URL batch indexing diagnostics via a strictly read-only MCP server sharing one external Service Account key with our existing `seo-google` scripts, so that I authenticate once with zero risk of prompt-injected Search Console writes or committed credentials.
- As an SEO & Content Operator, I want clear operational playbooks in `RB-12` covering bot-spike filtering, Difference-in-Differences release attribution, cache-busted RFC 9309 `robots.txt` checks, and AI-trope review lenses without bloating agent context with duplicate skills or 70-tool MCP servers.
- As a Platform Maintainer, I want `web/app/robots.ts` to conform strictly to RFC 9309 (zero `Host:` directive) with unit and E2E regression guards, and all multi-harness MCP configs, specs, scope, index, and `AGENTS.md` files enforced deterministically by `npm run cdd:check`.

**Acceptance criteria** (EARS contract mapped 1:1 to `## Build Plan` and `## Verification & Traceability Matrix`):
- **AC-1 (`gsc` MCP Multi-Harness Registration & Gate 3 Parity)**: The system shall register `mcpServers.gsc` (`AminForou/mcp-gsc` `v0.6.0`, commit `c14acf58`, launched via `uv run --directory services/mcp-gsc gsc_server.py` from repo root and `../services/mcp-gsc` from `web/.mcp.json`) identically across all 4 live MCP configs (`.mcp.json`, `web/.mcp.json`, `.gemini/settings.json`, `.agents/plugins/al-ramlah-workspace/mcp_config.json`) and both companion example templates (`.mcp.example.json`, `.agents/plugins/al-ramlah-workspace/mcp_config.example.json`), and `web/scripts/verify-cdd.mjs` Gate 3 shall fail if `gsc` is missing, points to a divergent target directory, embeds `C:\Users\...`, sets `GSC_CONFIG_DIR` with `~`, or omits `"GSC_ALLOW_WRITE": "false"` / `"GSC_ALLOW_DESTRUCTIVE": "false"`.
- **AC-2 (Single External Credential Boundary)**: Both `services/mcp-gsc/gsc_server.py` (`GSC_OAUTH_CLIENT_SECRETS_FILE: "~/.config/claude-seo/oauth-client.json"` or SA fallback `GSC_CREDENTIALS_PATH: "~/.config/claude-seo/alramlah-gsc-sa.json"` via `_expand_path`) and `web/.agents/skills/seo/scripts/google_auth.py` (`~/.config/claude-seo/google-api.json` via `os.path.expanduser`) shall resolve credentials exclusively from `~/.config/claude-seo/` outside all Git repositories, with zero `C:\Users\...` paths in any MCP JSON config and `GSC_CONFIG_DIR` left unset so `platformdirs` resolves to `%LOCALAPPDATA%\mcp-gsc\mcp-gsc` on Windows.
- **AC-3 (Read-Only-by-Default Lock & Indexing API v3 Prohibition)**: Every workspace MCP config shall enforce `"GSC_ALLOW_WRITE": "false"`, `"GSC_ALLOW_DESTRUCTIVE": "false"`, and `"GSC_DATA_STATE": "all"`, requesting only `https://www.googleapis.com/auth/webmasters.readonly` on `sc-domain:alramlahtravels.com` (`GSC_SKIP_OAUTH="false"` via live `In production` Desktop OAuth to bypass GSC's `Failed to add user: email not found` Service Account UI bug, or `GSC_SKIP_OAUTH="true"` with Restricted SA where Google permits). Calling Google Indexing API v3 (`indexing.googleapis.com`) on non-`JobPosting`/non-`BroadcastEvent` travel URLs shall be explicitly prohibited across `CONST-SEO-06`, `OD-14`, and `RB-12`.
- **AC-4 (`RB-12` Playbooks & Rejected Clone Cleanup)**: Runbook [`RB-12-gsc-mcp-and-seo-ops.md`](../audit/runbooks/RB-12-gsc-mcp-and-seo-ops.md) shall codify the 4 harvested `$0` operational patterns (`likely-not-human` bot-spike exclusion and `seo_lint` `swap-test`/`commodity`/`stand-alone` lenses + `high-ctr` exemplars from `services/seo`; Difference-in-Differences `56d/7d/28d` `rank_change_attribution` and cache-busted RFC 9309 `robots.txt` edge verification from `services/seo-monster`) with zero new skills or overlapping scripts, and the rejected `services/Suganthans-GSC-MCP` clone shall be permanently deleted while retaining `services/mcp-gsc`, `services/seo`, `services/seo-monster`, and `services/search-console-mcp`.
- **AC-5 (RFC 9309 `robots.ts` Fix & Regression Guards)**: `web/app/robots.ts` shall omit `host: CANONICAL_ORIGIN` so Next.js never emits the non-standard `Host:` directive in `/robots.txt`, verified by unit assertions in `web/tests/seo/gate-b-seo-invariants.test.ts` (`GB-03`: `expect(robotsConfig.host).toBeUndefined()` and `expect(serializedRobots).not.toContain('"host":')`) and E2E assertion in `web/tests/e2e/j23-seo-crawl-and-attribution.spec.ts` (`J23a`: `expect(robotsText).not.toMatch(/^Host:/im)`).
- **AC-6 (CDD/SDD Governance & Budget-Safe `AGENTS.md` Rollup)**: `OD-14` (`OWNER_DECISIONS.md`), `CONST-SEO-06` + `CONST-SEO-01` RFC 9309 clarification (`CONSTITUTION.md` `v1.2.2`), Feature `#73` (`Slice 69`) table↔heading parity (`scope.md`), Capability `#7` + Complete Directory links (`INDEX.md`), and surgical `AGENTS.md` updates (`AGENTS.md`, `web/AGENTS.md`, `web/app/(public)/AGENTS.md` staying strictly under `24,000 B` per file and `120,000 B` total, correcting stale `32 -> 52` skills and `19 -> 20` route counts) shall pass `npm run cdd:check` `9/9`.

---

## Decision & Implementation Skills

**Chosen option**: Option A across all 5 ratified `/grill-me` Owner Decisions (`OD-14`) — Adopt `AminForou/mcp-gsc` (`v0.6.0`, commit `c14acf58`) via audited local clone (`uv run`), share one external `~/.config/claude-seo/alramlah-gsc-sa.json` Service Account with our 19 existing `seo*` skills, enforce strict read-only defaults (`GSC_ALLOW_WRITE=false`, `GSC_ALLOW_DESTRUCTIVE=false`, Google **Restricted** SA role), harvest 4 `$0` playbooks into `RB-12` + delete `services/Suganthans-GSC-MCP`, and bundle the `web/app/robots.ts:55` RFC 9309 fix into atomic Beta Spec `0049`.

**Implementation skills**:
- `architect` (`../../.agents/skills/architect/SKILL.md`) · `develop` (`../../.agents/skills/develop/SKILL.md`) · `check` (`../../.agents/skills/check/SKILL.md`) · `test` (`../../.agents/skills/test/SKILL.md`) · `sync` (`../../.agents/skills/sync/SKILL.md`) · `seo-google` (`../../.agents/skills/seo-google/SKILL.md`) · `seo-technical` (`../../.agents/skills/seo-technical/SKILL.md`)

---

## Feature Design & Value Sourcing

### Data Model & Migration Sketch
No PostgreSQL schema or Drizzle migration changes required. Migration `0013` (`14` journal entries & snapshots) remains untouched and `verify-cdd.mjs` Gate 9 remains unaffected.

### State Transitions
- **GSC MCP Auth & Safety Envelope**:
  1. `Unconfigured (Tier -1)` -> Owner completes `RB-12` 4-step external setup (`alramlah-gsc-sa.json` + `google-api.json` + Windows SID `icacls` + GSC **Restricted** grant).
  2. `Read-Only Active (Default Production State)` -> `GSC_SKIP_OAUTH="true"`, `GSC_ALLOW_WRITE="false"`, `GSC_ALLOW_DESTRUCTIVE="false"`, `webmasters.readonly` scope enforced uniformly across `mcp-gsc` and `seo-google`.
  3. `Audited Temporary Break-Glass (Manual Only)` -> Owner temporarily raises SA to **Full** in GSC UI, launches one-off session with `GSC_ALLOW_WRITE="true"` (never committed to `.mcp.json`), runs `submit_sitemap(..., dry_run=True)` -> `dry_run=False` (24h cooldown), reviews `%LOCALAPPDATA%\mcp-gsc\writes.log`, and immediately reverts to `Read-Only Active`. Destructive operations (`delete_sitemap`, `add_site`, `delete_site`) remain permanently blocked (`GSC_ALLOW_DESTRUCTIVE="false"`).

### API Surface (Server Actions & Route Handlers)
| Endpoint / Interface | Transport / Method | Auth Guard | Input Contract | Key Outputs / Errors |
| :--- | :--- | :--- | :--- | :--- |
| `GET /robots.txt` (`web/app/robots.ts`) | HTTP `GET` (Next.js Metadata Route) | Public (`VERCEL_ENV` preview disallow guard) | None | RFC 9309 `text/plain` (`User-Agent`, `Allow`/`Disallow`, `Sitemap`, zero `Host:` line) |
| `mcpServers.gsc` (`services/mcp-gsc/gsc_server.py`) | Local `stdio` MCP via `uv run` | External `~/.config/claude-seo/alramlah-gsc-sa.json` + Google **Restricted** SA role + `GSC_ALLOW_WRITE="false"` / `GSC_ALLOW_DESTRUCTIVE="false"` | FastMCP Pydantic v2 + custom date/country/device/scope validators | Structured JSON (`coverage`, `freshness.settled_through`, `generativeAi`, 10-URL inspection); `CallToolResult(isError=True)` on denied writes or API errors |
| `checkMultiHarnessMcpParity()` (`web/scripts/verify-cdd.mjs`) | CLI (`npm run cdd:check`) | Local deterministic governance gate | 5 Gate 3 MCP/plugin configs | Pass/fail Gate 3 report enforcing `gsc` parity, canonical target dir, zero `C:\Users\...`, and read-only env locks |

### Value Sourcing
| Action / Surface | Value Produced / Displayed | Authoritative Source |
| :--- | :--- | :--- |
| `web/app/robots.ts` | `rules[]`, `sitemap` (`https://alramlahtravels.com/sitemap.xml`), `host: undefined` | `CANONICAL_ORIGIN` (`web/lib/seo/metadata.ts`) + RFC 9309 compliance (`CONST-SEO-01`) |
| `mcpServers.gsc` command & args | `uv run --directory services/mcp-gsc gsc_server.py` (or `../services/mcp-gsc` in `web/.mcp.json`) | Audited local clone `services/mcp-gsc` pinned to `v0.6.0` (`c14acf58`), enforced by `web/scripts/verify-cdd.mjs` Gate 3 |
| `mcpServers.gsc` `env.GSC_CREDENTIALS_PATH` | `~/.config/claude-seo/alramlah-gsc-sa.json` | Native `_expand_path()` in `services/mcp-gsc/gsc_server.py:50-60` + shared `google-api.json` `service_account_path` in `web/.agents/skills/seo/scripts/google_auth.py:301` (`OD-14`) |
| `mcpServers.gsc` write & state flags | `GSC_SKIP_OAUTH="true"`, `GSC_ALLOW_WRITE="false"`, `GSC_ALLOW_DESTRUCTIVE="false"`, `GSC_DATA_STATE="all"` | Least-privilege defense-in-depth (`CONST-SEO-06`, `OD-14`, `verify-cdd.mjs` Gate 3) |
| `mcp-gsc` audit log / config directory | `%LOCALAPPDATA%\mcp-gsc\writes.log` (`0o600` JSONL) | `platformdirs.user_config_dir("mcp-gsc")` with `GSC_CONFIG_DIR` deliberately unset (`gsc_server.py:95-96` does not tilde-expand `GSC_CONFIG_DIR`) |
| AI Overviews / AI Mode metrics | `scope: "generativeAi"` & `WEB_MULTIMODAL` clicks/impressions (`>= 2026-05-18`) | Live Google Search Console API v1 via `mcp-gsc` `get_ai_performance` / `get_advanced_search_analytics` |
| `RB-12` operational thresholds | Bot-spike (`>=1,000` impr, `>=5%` share, pos `<=10`, `<0.1x` CTR, `>=20` rest clicks); DiD (`56d/7d/28d`, `>=3` controls, `>=5` clicks, 95% CI); High-CTR (`>=1.25x`, `>=10` expected clicks) | Audited source constants in `services/seo/packages/core/src/analyze/{likely-not-human,high-ctr}.ts`, `services/seo/packages/core/src/lint/lint.ts`, and `services/seo-monster/src/seo_mcp/tools/{rank_attribution_tools,robots_tools}.py` |

### Security, AuthZ, Zod & SAR-Redaction Check
- **AuthN / AuthZ & Credential Isolation**: Zero Google keys, OAuth client secrets, or tokens may ever enter any Git repository. Credentials live exclusively under `~/.config/claude-seo/` with Windows SID NTFS ACLs (`icacls <path> /inheritance:r /grant:r "*<SID>:F"`). Read-only posture is enforced at two independent boundaries: Google IAM (**Restricted** GSC user role) and MCP runtime (`webmasters.readonly` + `GSC_ALLOW_WRITE="false"` + `GSC_ALLOW_DESTRUCTIVE="false"`).
- **Attack Surface Elimination (`CONST-SEC-07`)**: `AminForou/mcp-gsc` (`v0.6.0`) introduces zero external HTTP crawl/SSRF tools, zero arbitrary file write tools, zero `subprocess`/shell exec calls, zero hardcoded OAuth client secrets, and zero phone-home telemetry or npm registry output injection. Rejected `services/Suganthans-GSC-MCP` (arbitrary `fs.writeFileSync`, unguarded SSRF, SA `readonly` bypass) is deleted.
- **Wholesale Cost & PII Redaction**: `web/app/robots.ts` emits only public crawler rules and canonical sitemap URL — zero wholesale SAR, vendor net PKR, or PII data.

### UI & Design Direction
N/A — backend/tooling, `/robots.txt` discovery route, regression tests, and CDD/SDD operational documentation only (`UI Surface Mode: None`).

### Configuration Required
- **Workspace MCP JSON `env` (non-secret, committed)**:
  - `GSC_SKIP_OAUTH`: `"false"` (verified live Desktop OAuth 2.0 mode using `In production` GCP app, bypassing GSC's `email not found` SA UI bug; SA mode `"true"` remains supported by Gate 3 as an alternative)
  - `GSC_OAUTH_CLIENT_SECRETS_FILE`: `"~/.config/claude-seo/oauth-client.json"` (expanded at runtime via `_expand_path`)
  - `GSC_ALLOW_WRITE`: `"false"` (enforced by Gate 3)
  - `GSC_ALLOW_DESTRUCTIVE`: `"false"` (enforced by Gate 3)
  - `GSC_DATA_STATE`: `"all"` (includes fresh hourly data alongside `_settled_through()` guard)
  - `GSC_CONFIG_DIR`: **intentionally unset** (prevents literal `~` folder creation on Windows; uses `%LOCALAPPDATA%\mcp-gsc\mcp-gsc`)
- **External Workstation Files (Provisioned & Verified Live per `RB-12`, NEVER committed)**:
  - `~/.config/claude-seo/oauth-client.json` (GCP Desktop OAuth client JSON for `al-ramlah-travels` `In production` app, SID `icacls` locked)
  - `%LOCALAPPDATA%\mcp-gsc\mcp-gsc\token.json` (PKCE `webmasters.readonly`-only OAuth token, SID `icacls` locked)
  - `~/.config/claude-seo/google-api.json` (`seo-google` config with PSI/CrUX `api_key`, `default_property: "sc-domain:alramlahtravels.com"`, and optional SA fallback `~/.config/claude-seo/alramlah-gsc-sa.json`, SID `icacls` locked)

---

## Build Plan

- [x] **Task 1 (`robots.ts` RFC 9309 Fix & Regression Guards)**: Remove `host: CANONICAL_ORIGIN,` from `web/app/robots.ts` (`L55`) and add unit assertions (`GB-03` in `web/tests/seo/gate-b-seo-invariants.test.ts`) plus live E2E assertion (`J23a` in `web/tests/e2e/j23-seo-crawl-and-attribution.spec.ts`) — satisfies **AC-5**
- [x] **Task 2 (Multi-Harness `gsc` MCP Registration & Gate 3 Enforcement)**: Add `mcpServers.gsc` (`uv run --directory services/mcp-gsc gsc_server.py` / `../services/mcp-gsc` in `web/.mcp.json`, read-only env flags, `~`-expanded `~/.config/claude-seo/alramlah-gsc-sa.json`, `GSC_CONFIG_DIR` unset) across `.mcp.json`, `web/.mcp.json`, `.gemini/settings.json`, `.agents/plugins/al-ramlah-workspace/mcp_config.json`, `.mcp.example.json`, and `.agents/plugins/al-ramlah-workspace/mcp_config.example.json`; extend `checkMultiHarnessMcpParity()` in `web/scripts/verify-cdd.mjs` to verify `gsc` canonical target parity and read-only env locks — satisfies **AC-1**, **AC-2**, **AC-3**
- [x] **Task 3 (`mcp-gsc` Local Venv Warmup & Rejected Clone Removal)**: Warm `services/mcp-gsc` Python `>=3.11` venv via `uv sync --directory services/mcp-gsc`, run `uv run --directory services/mcp-gsc --with pytest pytest` (`123` collected: `119` passed, `4` POSIX `chmod` tests skipped on Windows), and delete rejected `services/Suganthans-GSC-MCP` — satisfies **AC-1**, **AC-4**
- [x] **Task 4 (SDD Governance, Constitution, Owner Decision & Runbook `RB-12`)**: Author `web/docs/specs/0049-gsc-mcp-integration-and-robots-hygiene.md` and `web/docs/audit/runbooks/RB-12-gsc-mcp-and-seo-ops.md` (with 4-step credential setup, tool-split matrix, all 4 `$0` playbooks, and quota/break-glass rules); append `OD-14` to `OWNER_DECISIONS.md`; bump `CONSTITUTION.md` (`v1.2.1` -> `v1.2.2`) adding `CONST-SEO-06` and `CONST-SEO-01` RFC 9309 note; update `scope.md` (`#73` / `Slice 69` `done`) and `INDEX.md` (Capability `#7`, `0001`–`0049`, `RB-01`–`RB-12`) — satisfies **AC-2**, **AC-3**, **AC-4**, **AC-6**
- [x] **Task 5 (Budget-Safe `AGENTS.md` Rollup & Full Verification)**: Surgically update `AGENTS.md`, `web/AGENTS.md`, and `web/app/(public)/AGENTS.md` (keeping `< 24,000 B` per file and `< 120,000 B` total, registering `gsc` MCP, `services/mcp-gsc` + reference clones, 19 `seo*` skills, and fixing `32 -> 52` skills / `19 -> 20` route counts); verify `npm run cdd:check` (`9/9`), Vitest SEO suites, TypeScript, ESLint, and `mcp-gsc` pytest — satisfies **AC-1**–**AC-6**

---

## Verification & Traceability Matrix

| Criterion | Constitutional Rule | Automated Test / Verifier Path (`covers: AC-N`) | Verification Gate |
| :--- | :--- | :--- | :--- |
| **AC-1** | `CONST-SEO-06`, `CONST-SEC-05` | `web/scripts/verify-cdd.mjs` (Gate 3 `gsc` parity & read-only env check) · `services/mcp-gsc/test_gsc_server.py` (`123` collected pytest tests) | `npm run cdd:check` + `uv run --directory services/mcp-gsc --with pytest pytest` |
| **AC-2** | `CONST-SEO-06`, `CONST-SEC-05` | `web/scripts/verify-cdd.mjs` (Gate 3 `deadPathPatterns` banning `C:\Users\...` & `GSC_CONFIG_DIR` with `~`) · `services/mcp-gsc/gsc_server.py` `_expand_path` tests | `npm run cdd:check` + `pytest` |
| **AC-3** | `CONST-SEO-06`, `CONST-SEC-02`, `CONST-SEC-07` | `web/scripts/verify-cdd.mjs` (Gate 3 `GSC_ALLOW_WRITE="false"` & `GSC_ALLOW_DESTRUCTIVE="false"`) · `services/mcp-gsc/test_gsc_server.py` write/destructive deny tests | `npm run cdd:check` + `pytest` |
| **AC-4** | `CONST-SEO-06`, `CONST-SEC-07` | `web/scripts/verify-cdd.mjs` (Gate 2 `55` skills zero collision, Gate 5 `RB-12` link check) · filesystem absence check for `services/Suganthans-GSC-MCP` | `npm run cdd:check` + clone cleanup check |
| **AC-5** | `CONST-SEO-01` | `web/tests/seo/gate-b-seo-invariants.test.ts` (`GB-03`, `covers: AC-5`) · `web/tests/e2e/j23-seo-crawl-and-attribution.spec.ts` (`J23a`, `covers: AC-5`) | `npx vitest run` + `npx tsc --noEmit -p tests/e2e/tsconfig.json` + `npx eslint` |
| **AC-6** | `CONST-SEO-01`..`06` | `web/scripts/verify-cdd.mjs` (Gates 1, 5, 6, 7: `AGENTS.md` budget, `INDEX.md` links, `73/73` scope parity, `50` specs) | `npm run cdd:check` (`9/9`) |

**Critical Test Scenarios**:
- **Happy Path (`AC-1`, `AC-5`, `AC-6`)**: `robots()` returns canonical `sitemap` and AI crawler rules with `host === undefined`; `verify-cdd.mjs` passes `9/9` across all 5 MCP/plugin configs, `73/73` scope rows, and `50` specs; `uv run --directory services/mcp-gsc --with pytest pytest` passes all `123` collected offline tests (`119` passed, `4` POSIX `chmod` skips on Windows).
- **Security & Guardrail Failure Rejection (`AC-2`, `AC-3`)**: Gate 3 rejects any MCP config containing `C:\Users\...`, `GSC_ALLOW_WRITE: "true"`, `GSC_ALLOW_DESTRUCTIVE: "true"`, or divergent `--directory` path; `mcp-gsc` denies write/destructive tool calls at runtime with `isError=True` and logs blocked attempts to `writes.log`.
- **Zero Regression / Skill Isolation (`AC-4`, `AC-5`)**: Existing `tests/seo/gate-b-seo-invariants.test.ts` and `tests/unit/slice-63-gsc-indexing-hygiene.test.tsx` remain green; `web/.agents/skills/` stays strictly at `52` skills (`55` total across 2 mounts) with zero `name: seo` frontmatter collisions.

**Release Gates Required**:
- `npm run cdd:check` (`9/9` PASS inside `web/`)
- `npx vitest run tests/seo/gate-b-seo-invariants.test.ts tests/unit/slice-63-gsc-indexing-hygiene.test.tsx`
- `npx next typegen && npm run typecheck && npx tsc --noEmit -p tests/e2e/tsconfig.json`
- `npx eslint app/robots.ts tests/seo/gate-b-seo-invariants.test.ts tests/e2e/j23-seo-crawl-and-attribution.spec.ts`
- `uv sync --directory services/mcp-gsc` & `uv run --directory services/mcp-gsc --with pytest pytest` (`123` collected offline tests from workspace root)

---

## Context, Options Considered & Consequences

### Context
Al Ramlah Travels already operates a certified Grade `A` (`90.2/100`) 20-route Hub-and-Spoke SEO/GEO storefront (`Specs 0025`, `0038`–`0043`, `0048`) backed by **19 installed `seo*` skills** (`claude-seo` v2.7.1, 72 Python scripts in `web/.agents/skills/seo/scripts/`). However, `seo-google` scripts require CWD-sensitive `web/` CLI calls, hardcode `dataState="final"` with limited CLI filters, and lack Google's 2026 `scope: "generativeAi"` API (AI Overviews & AI Mode). Meanwhile, Google Search Console reported a `robots.txt` warning caused by `web/app/robots.ts:55` emitting the non-standard Yandex-only `Host:` directive. A read-only forensic audit of 5 open-source SEO/GSC MCP repositories cloned under `services/` established the exact security, overlap, and Windows readiness trade-offs:

| # | Repository (`services/` Clone, Version, License) | Audit Verdict | Decisive Technical Evidence |
| :-: | :--- | :--- | :--- |
| **1** | **`AminForou/mcp-gsc`** (`services/mcp-gsc`, `v0.6.0`, `c14acf58`, MIT) | **Adopt as Live MCP (`gsc`)** | Only server enforcing `webmasters.readonly` uniformly across both SA & OAuth (`gsc_server.py:144-169`), 2-tier `GSC_ALLOW_WRITE` / `GSC_ALLOW_DESTRUCTIVE` flags + `dry_run` + `0o600` `writes.log` + 24h cooldown, zero SSRF/FS-write/telemetry/hardcoded secrets, 2026 `scope: "generativeAi"` (`get_ai_performance`) + `WEB_MULTIMODAL` + `sc-creator-profile:`, `_coverage()` + `_settled_through()` accuracy guards, 10-URL batch inspection, 123 pytest tests. |
| **2** | **`iannuttall/seo`** (`services/seo`, `v0.58.0`, `4e65afa9`, Apache-2.0) | **Adapt Select Patterns Only** | Disqualified as MCP/skill due to `name: seo` Gate 2 skill collision, default-ON `seoskill.dev` telemetry, unguarded local `publicHttpFetch()` SSRF (`CONST-SEC-07`), `win32` `shell: true` quoting hazard, and hosted SaaS tool bleed (`seo_account`, `seo_feedback`). Retained in `services/seo`; harvested `likely-not-human` bot-spike filter, `high-ctr` exemplars, and `seo_lint` structural AI-trope review lenses into `RB-12`. |
| **3** | **`avansaber/seo-monster`** (`services/seo-monster`, `v0.11.2`, `700811a`, MIT) | **Adapt Select Patterns Only** | Disqualified as MCP due to confirmed code-vs-docs read-only OAuth bug (`auth.py:22,54` / `google_auth.py:122` rejecting read-only tokens), un-gated Indexing API v3 write, 70-tool context bloat (75% overlap with our 19 `seo*` skills + 13 Cloudflare tools), missing `generativeAi`, and untested SA path. Retained in `services/seo-monster`; harvested Difference-in-Differences `rank_change_attribution` (`56d/7d/28d`) and cache-busted RFC 9309 `robots.txt` verification into `RB-12`. |
| **4** | **`saurabhsharma2u/search-console-mcp`** (`services/search-console-mcp`, `v2.1.4`, `7de2215c`, MIT) | **Local Reference Only** | Disqualified from live MCP due to zero SA read-only lock (`client.ts:97-127`), hardcoded author OAuth client secret, port `3000` OAuth collision with Next.js `dev`, static Windows encryption salt, unguarded `schema_validate` SSRF, 75 Zod-bypassing legacy aliases, missing `startRow`/`type`/`dataState` on `analytics_query`, and silent `registry.npmjs.org` `[SYSTEM NOTICE]` JSON injection (`cli.ts:25-40`). Retained strictly as reference for `#110` `canonicalPropertyKey`. |
| **5** | **`Suganthan-Mohanadasan/Suganthans-GSC-MCP`** (`services/Suganthans-GSC-MCP`, `v2.5.1`, `9b0f3c09`, Apache-2.0) | **Delete Clone** | Rejected: `0` tests, arbitrary `fs.writeFileSync` (`generate_report`), unguarded SSRF (`image_page_audit`), write + Indexing v3 scopes ON by default, critical SA `readonly` bypass (`submit-url.ts:9-28`), plaintext token storage, missing OAuth CSRF `state`/PKCE, and unbounded `fetchAllRows()` OOM loop. Removed from `services/`. |

### Options Considered
1. **Option 1 — Single Read-Only `mcp-gsc` Local Clone + Shared `~/.config/claude-seo/` SA Auth + `RB-12` Playbooks + Atomic `robots.ts` Fix (`Chosen`)**:
   - *Pros*: Zero tool/skill duplication against our 19 `seo*` skills; single non-expiring Service Account unlocks both `mcp-gsc` and `seo-google` without `C:\Users\...` paths; defense-in-depth read-only lock enforced by Google IAM and Gate 3; captures 2026 `generativeAi` AI Overviews data and all 4 `$0` operational methodologies at zero runtime maintenance cost.
   - *Cons*: Service Accounts cannot access personal-login-bound `sc-creator-profile:` social channels unless the Owner optionally adds Desktop OAuth (`oauth-client.json` documented in `RB-12`); harvested `RB-12` patterns run as agent-guided playbooks rather than standalone CLI scripts.
2. **Option 2 — Mount `seo-monster` (70 Tools) or `iannuttall/seo` (Local MCP) Replacing `seo-google`**:
   - *Pros*: Consolidates GSC/GA4/PSI/crawl into one MCP server.
   - *Cons*: Violates `CONST-SEC-07` / least-privilege (read-only OAuth bug + un-gated Indexing v3 in `seo-monster`; default-ON telemetry + unguarded local SSRF + `name: seo` collision in `iannuttall/seo`) and duplicates 72 working Python scripts.
3. **Option 3 — Package `mcp-gsc` via PyPI `uvx` + Split `robots.ts` Into a Separate Spec `0050`**:
   - *Pros*: Single command string across root and `web/.mcp.json`.
   - *Cons*: Loses deterministic local-clone auditing (inconsistent with `upsky`, `saer`, `tfctours`, `jinnah`) and doubles SDD governance churn for a 1-line RFC 9309 defect.

### Rationale
Option 1 honors Al Ramlah's zero-bloat, zero-secrets-in-repo, least-privilege architecture (`CONST-SEC-02`, `CONST-SEC-05`, `CONST-SEC-07`, `CONST-SEO-01`..`06`), closes every real gap in `seo-google` (native MCP ergonomics, `scope: "generativeAi"`, multi-filter period comparisons, 10-URL concurrent inspection), and eliminates the live GSC `robots.txt` warning in one verifiable Beta slice.

### Consequences
- **Positive**: Live AI Overviews / AI Mode visibility (`get_ai_performance`), fast 10-URL indexing triage, zero GSC `robots.txt` `Host:` warnings, deterministic Gate 3 read-only protection, cleaner `services/` folder, and tightened `AGENTS.md` accuracy.
- **Negative / Tradeoffs**: First-time setup on a new workstation requires running `uv sync --directory services/mcp-gsc` once and placing the external GCP SA JSON under `~/.config/claude-seo/`.
- **Neutral**: Existing 19 `seo*` skills (`claude-seo` v2.7.1) and all 14 Drizzle migrations remain completely untouched.

### References & Follow-Up
- [`CONSTITUTION.md`](../CONSTITUTION.md) · [`INDEX.md`](../INDEX.md) · [`OWNER_DECISIONS.md`](../audit/OWNER_DECISIONS.md) · [`RB-12-gsc-mcp-and-seo-ops.md`](../audit/runbooks/RB-12-gsc-mcp-and-seo-ops.md) · [`0038`](0038-entity-graph-search-console-and-canonical-sitemap.md) · [`0043`](0043-gsc-indexing-hygiene-and-canonical-consolidation.md) · [`0048`](0048-storefront-ux-hotel-maps-dedup-studio-scale-and-seo.md)
- [x] **Owner Live Credential Provisioning (Verified 2026-12-10)**: Provisioned `~/.config/claude-seo/{oauth-client.json,google-api.json,alramlah-gsc-sa.json}` + `%LOCALAPPDATA%\mcp-gsc\mcp-gsc\token.json` with Windows SID `icacls` lockdown (`*<SID>:F`), verified live `mcp-gsc` read-only OAuth on `sc-domain:alramlahtravels.com` (`list_properties`, `list_sitemaps_enhanced`, `get_performance_overview`, `get_ai_performance`, `check_indexing_issues`, and `submit_sitemap` blocked), plus live PSI v5, CrUX, and Bing Webmaster APIs.
- [ ] **Post-Merge Deploy Verification**: Push & deploy `web/app/robots.ts` to Vercel production and run `RB-12` Playbook 3.3 cache-busted edge verification (`?_cb=<ts>`).
