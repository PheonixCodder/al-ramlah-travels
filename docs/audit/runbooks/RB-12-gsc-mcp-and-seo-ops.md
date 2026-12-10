# RB-12 — Live GSC MCP (`mcp-gsc`), Shared Google SEO Auth & `$0` SEO Operations

**Owner**: Agency Owner & SEO / Platform Operations (`super_admin`)  
**Governing Laws**: [`OD-14`](../OWNER_DECISIONS.md) · [`Spec 0049`](../../specs/0049-gsc-mcp-integration-and-robots-hygiene.md) · [`CONST-SEO-01`..`CONST-SEO-06`](../../CONSTITUTION.md) · `CONST-SEC-02`, `CONST-SEC-05`, `CONST-SEC-07`  
**Canonical GSC Property**: `sc-domain:alramlahtravels.com` (`https://alramlahtravels.com`)  
**Live GSC MCP Server**: `mcpServers.gsc` -> [`services/mcp-gsc/gsc_server.py`](../../../../services/mcp-gsc/gsc_server.py) (`AminForou/mcp-gsc` `v0.6.0`, MIT, launched via `uv run`)  
**External Credential Directory (Outside Git)**: `~/.config/claude-seo/` (`oauth-client.json`, `google-api.json`, optional `alramlah-gsc-sa.json`; Windows `C:\Users\<user>\.config\claude-seo\`) + `%LOCALAPPDATA%\mcp-gsc\mcp-gsc\token.json`

---

## 1. One-Time External Google Credential Provisioning

> [!CAUTION]
> **Never store any Google Service Account JSON, OAuth client secret, or token file inside `c:\dev\al-ramlah-travels` (or commit any `C:\Users\...` path into `.mcp.json`).** `web/scripts/verify-cdd.mjs` Gate 3 hard-blocks `C:\Users\...` paths and non-read-only `gsc` env flags.

Both **`mcp-gsc`** (`GSC_OAUTH_CLIENT_SECRETS_FILE` / `GSC_CREDENTIALS_PATH` via `_expand_path` in `gsc_server.py:50-80`) and **`seo-google`** (`~/.config/claude-seo/google-api.json` via `os.path.expanduser` in [`google_auth.py`](../../../.agents/skills/seo/scripts/google_auth.py)) expand `~` natively at runtime. Leave `GSC_CONFIG_DIR` **unset** in all MCP configs (`gsc_server.py:95-96` does not tilde-expand `GSC_CONFIG_DIR`) so `platformdirs` cleanly stores the OAuth token and audit logs at `%LOCALAPPDATA%\mcp-gsc\mcp-gsc\`.

### Active Verified Path (Live Production) — Read-Only Desktop OAuth 2.0 (`GSC_SKIP_OAUTH="false"`)
> [!NOTE]
> **Why Desktop OAuth 2.0 is active for `mcp-gsc`:** Google Search Console currently suffers from a known UI/backend bug (`Failed to add user: email not found`) when adding newly created `*.iam.gserviceaccount.com` service accounts to `sc-domain:` properties. Desktop OAuth 2.0 on the `al-ramlah-travels` GCP project (Publishing status = **`In production`** -> refresh tokens do **not** expire every 7 days) signs in directly as the verified `siteOwner` while `mcp-gsc` enforces **strictly read-only** scope (`https://www.googleapis.com/auth/webmasters.readonly` ONLY) plus `GSC_ALLOW_WRITE="false"` and `GSC_ALLOW_DESTRUCTIVE="false"`, and also unlocks `inspect_url_enhanced` / `check_indexing_issues` and future `sc-creator-profile:` social insights.

1. In Google Cloud Console (`al-ramlah-travels` project):
   - Enable **Google Search Console API** (`searchconsole.googleapis.com`), **PageSpeed Insights API** (`pagespeedonline.googleapis.com`), and **Chrome UX Report API** (`chromeuxreport.googleapis.com`).
   - Confirm **Google Auth Platform -> Audience** is **`In production`** (prevents 7-day token expiry).
   - Create an **OAuth 2.0 Client ID (Desktop app)** and save the downloaded JSON outside Git at `~/.config/claude-seo/oauth-client.json`.
   - Create an **API Key** (restricted to PageSpeed Insights API & Chrome UX Report API) and place it in `~/.config/claude-seo/google-api.json` (`api_key`, `default_property: "sc-domain:alramlahtravels.com"`).
2. Lock Windows NTFS ACLs strictly to your Windows user SID (`*<SID>:F`, `/inheritance:r`, removing inherited `SYSTEM` / `Administrators` ACEs if copied from `Downloads\`) on `~/.config/claude-seo/{oauth-client.json,google-api.json}` and `%LOCALAPPDATA%\mcp-gsc\mcp-gsc\token.json`:
   ```powershell
   $sid = ((whoami /user /fo csv /nh) -split ',')[1].Trim('"')
   if (-not ($sid -match '^S-1-5-\d+(-\d+)+$')) { throw "Failed to resolve Windows SID: $sid" }
   foreach ($target in @(
     "$env:USERPROFILE\.config\claude-seo\oauth-client.json",
     "$env:USERPROFILE\.config\claude-seo\google-api.json",
     "$env:LOCALAPPDATA\mcp-gsc\mcp-gsc\token.json"
   )) {
     if (Test-Path $target) {
       icacls $target /inheritance:r /remove "NT AUTHORITY\SYSTEM" "BUILTIN\Administrators" /grant:r "*${sid}:F"
     }
   }
   ```
3. Run the one-time browser PKCE consent (`uv run --directory services/mcp-gsc gsc_server.py` or call `list_properties` after restarting your MCP client), approve **only** `View Search Console data for your verified sites` (`webmasters.readonly`), and verify `%LOCALAPPDATA%\mcp-gsc\mcp-gsc\token.json` was written and locked with the `icacls` command above.

### Optional Alternative Path — GCP Service Account (`GSC_SKIP_OAUTH="true"`, GA4 / Fallback)
Keep `~/.config/claude-seo/alramlah-gsc-sa.json` (locked with `*<SID>:F`) for GA4 (`Viewer` role in GA4 Property Access Management -> `seo-google` `ga4_report.py`), or as a headless GSC Service Account once Google resolves the `email not found` GSC UI bug:
1. Open Google Cloud Console -> select (or create) the Al Ramlah SEO GCP project.
2. Enable **Google Search Console API** (`searchconsole.googleapis.com`). Optionally enable **Google Analytics Data API** (`analyticsdata.googleapis.com`) and **PageSpeed Insights API** (`pagespeedonline.googleapis.com`) if using GA4 / PSI v5 via `seo-google`.
3. Navigate to **IAM & Admin -> Service Accounts -> Create Service Account** (e.g., `alramlah-seo-readonly`). Grant **no** broad GCP project IAM roles (Search Console access is granted directly inside Search Console).
4. Open the created service account -> **Keys -> Add Key -> Create new key -> JSON**.
5. Save the downloaded key strictly outside Git at:
   ```text
   C:\Users\<your-windows-user>\.config\claude-seo\alramlah-gsc-sa.json
   ```

### Step 2 — Grant Least-Privilege Access in Search Console (& Optional GA4)
1. Open Google Search Console -> select domain property **`sc-domain:alramlahtravels.com`**.
2. Go to **Settings -> Users and permissions -> Add user**.
3. Paste the service account's `client_email` (`alramlah-seo-readonly@<project>.iam.gserviceaccount.com`) and select Permission = **`Restricted`** (enforces read-only server-side at Google, matching `GSC_ALLOW_WRITE="false"` in `.mcp.json`). *(Note: if `inspect_url_enhanced` / `batch_url_inspection` returns HTTP `403` on your property, Google's URL Inspection API requires **`Full`** permission on the property while your `.mcp.json` still enforces `webmasters.readonly` + `GSC_ALLOW_WRITE="false"` + `GSC_ALLOW_DESTRUCTIVE="false"` locally.)*
4. *(Optional Tier 2 for `seo-google` GA4 reports)*: Open GA4 -> **Admin -> Property Access Management -> Add users**, paste the same `client_email`, and select Role = **`Viewer`**.

### Step 3 — Lock Windows NTFS ACLs (SID-Based `icacls`) & Write Shared `google-api.json`
On Windows NTFS, POSIX `chmod 0600` is a no-op. Lock both credential files strictly to your Windows user SID (exact pattern enforced by `google_auth.py:160-228`) in **Windows PowerShell 5.1**:

```powershell
$seoDir = Join-Path $env:USERPROFILE ".config\claude-seo"
New-Item -ItemType Directory -Force -Path $seoDir | Out-Null

$saPath = Join-Path $seoDir "alramlah-gsc-sa.json"
$cfgPath = Join-Path $seoDir "google-api.json"

# 1. Write shared seo-google config pointing at the same Service Account JSON
#    (Populate ga4_property_id / api_key only if you use GA4 / PSI v5 keys)
@{
  service_account_path = "~/.config/claude-seo/alramlah-gsc-sa.json"
  default_property     = "sc-domain:alramlahtravels.com"
  ga4_property_id      = ""
  api_key              = ""
  sites                = @{
    "alramlahtravels.com" = @{
      gsc_property    = "sc-domain:alramlahtravels.com"
      ga4_property_id = ""
    }
  }
} | ConvertTo-Json -Depth 4 | Set-Content -Path $cfgPath -Encoding UTF8

# 2. Resolve current Windows user SID and lock NTFS ACLs strictly to *<SID>:F
$sid = ((whoami /user /fo csv /nh) -split ',')[1].Trim('"')
if (-not ($sid -match '^S-1-5-\d+(-\d+)+$')) { throw "Failed to resolve Windows SID: $sid" }

foreach ($target in @($saPath, $cfgPath)) {
  if (Test-Path $target) {
    icacls $target /inheritance:r /grant:r "*${sid}:F"
  }
}
```

### Step 4 — Warm `mcp-gsc` Local Venv & Verify Both Toolchains
Run once after cloning or updating `services/mcp-gsc` so `uv` pre-caches Python `>=3.11` and dependencies (eliminating first-boot MCP stdio timeouts):

```powershell
# 1. Warm services/mcp-gsc venv & verify offline test suite (from repo root)
uv sync --directory services/mcp-gsc
uv run --directory services/mcp-gsc --with pytest pytest

# 2. Verify shared credential discovery in seo-google (from web/)
Set-Location c:\dev\al-ramlah-travels\web
py -3.14 .agents/skills/seo/scripts/runtime.py run google_auth.py --check --json
```

Expected result:
- `pytest` passes all `123` collected tests offline (`119` passed, `4` POSIX `chmod` tests skipped on Windows).
- `google_auth.py --check --json` reports **Tier `1`** (GSC Service Account active) or **Tier `2`** (if GA4 property ID + Viewer access were added).
- Restart MCP clients (Antigravity, Claude Code, Gemini CLI) and confirm live connectivity via `gsc` tools:
  1. `list_properties()` -> lists `sc-domain:alramlahtravels.com` (`domain`).
  2. `get_sitemaps(site_url="sc-domain:alramlahtravels.com")` -> shows `https://alramlahtravels.com/sitemap.xml` with `0` errors.
  3. `get_ai_performance(site_url="sc-domain:alramlahtravels.com")` -> returns 2026 `scope: "generativeAi"` AI Overviews / AI Mode summary.

### Operational Notes — Token Refresh, `seo-google` OAuth & Proxy Environments
- `mcp-gsc` stores its read-only OAuth token in `%LOCALAPPDATA%\mcp-gsc\mcp-gsc\token.json` and auto-refreshes silently. Because `al-ramlah-travels` is **`In production`**, the refresh token does not expire after 7 days.
- `seo-google`'s `pagespeed_check.py`, `crux_history.py`, and `bing_webmaster.py` work directly via `~/.config/claude-seo/google-api.json` (`api_key`) and `~/.config/claude-seo/bing-webmaster.json`. If you ever want `seo-google`'s `google_report.py` or `gsc_query.py` CLI scripts to also use OAuth, run `py -3.14 .agents/skills/seo/scripts/runtime.py run google_auth.py --auth --creds ~/.config/claude-seo/oauth-client.json` inside `web/`.
- In TLS-intercepting proxy shells, set `$env:HTTPLIB2_CA_CERTS = $env:SSL_CERT_FILE` before running `httplib2`-based `seo-google` CLI scripts (native terminals work with zero env overrides).

---

## 2. Responsibility Matrix: `gsc` MCP vs. Existing 19 `seo*` Skills

Keep responsibilities strictly non-overlapping to avoid context bloat and duplicate queries:

| Operational Workflow | Primary Tool / Owner | Exact Tools / Scripts | Why This Owner |
| :--- | :--- | :--- | :--- |
| **Live GSC Search Analytics & Multi-Filter Triage** | **`gsc` MCP** (`services/mcp-gsc`) | `get_search_analytics`, `get_performance_overview`, `get_advanced_search_analytics`, `get_search_by_page_query` | Native typed MCP tools across all 4 harnesses; AND/OR query/page/country/device filters; `data_state="all"`; manual `start_row` pagination (`<=25k`); `_coverage()` anonymized-query guard & `_settled_through()` freshness cache. |
| **2026 AI Overviews, AI Mode & Multimodal Search** | **`gsc` MCP** (`services/mcp-gsc`) | `get_ai_performance`, `get_advanced_search_analytics(scope="generative_ai" \| search_type="WEB_MULTIMODAL")` | **Only** installed tool implementing Google's official 2026 `scope: "generativeAi"` API (`>= 2026-05-18`) and `WEB_MULTIMODAL` (Lens / Circle to Search) to measure GEO citation lift across our 15 guides, `/umrah-packages/*`, and `/hotels/*` spokes. |
| **Period-over-Period & Traffic-Drop Investigation** | **`gsc` MCP** (`services/mcp-gsc`) | `compare_search_periods`, `diagnose_traffic_drop` | Settled-window comparisons with honest `rows_capped`, 7-day step-down detection, and automatic top-losing URL inspection (`inspect_top=3`). |
| **URL Inspection & Indexing Hygiene (`<=10` / batch)** | **`gsc` MCP** (`services/mcp-gsc`) | `inspect_url_enhanced`, `batch_url_inspection`, `check_indexing_issues`, `get_sitemaps`, `list_sitemaps_enhanced`, `get_sitemap_details` | Concurrent 10-URL batch inspection tuned for `sc-domain:` properties; categorizes `indexed`, `not_indexed`, `canonical_issues`, `robots_blocked`, `fetch_issues`, and `richResultsResult`. |
| **Core Web Vitals, PSI v5 & 25-Week CrUX History** | **`seo-google` skill** (`claude-seo` v2.7.1) | `pagespeed_check.py`, `crux_history.py`, `lcp_subparts.py` | Pure PSI/CrUX scripts already verified on local Python 3.14 `.venv`; zero overlap with `mcp-gsc`. |
| **GA4 Conversions, YouTube, Cloud NLP & Bing** | **`seo-google` & `seo-technical` skills** | `ga4_report.py`, `youtube_search.py`, `nlp_analyze.py`, `bing_webmaster.py`, `indexnow_submit.py` | Shares `~/.config/claude-seo/alramlah-gsc-sa.json` (GA4) and `~/.config/claude-seo/bing-webmaster.json` (Bing) cleanly. |
| **HTML/Schema/CWV Regression Drift & Crawling** | **`seo-drift`, `seo-technical`, `seo-schema`, `seo-agentic` skills** | `drift_baseline.py`, `drift_compare.py`, `crawl_site.py`, `url_safety.py`, `agentic_check.py`, `schema_generate.py` | Local SQLite baseline diffing (`~/.cache/claude-seo/drift/baselines.db`), SSRF-hardened crawling, and Lighthouse Agentic checks. |
| **Executive Client / Management Reports** | **`seo-google` & `seo-audit` skills** | `google_report.py` (`PDF` / `HTML` / `XLSX`) | Generates styled multi-sheet reports; pair with `gsc_query.py`'s `2025-05-13..2026-04-27` GSC anomaly warning when citing historical windows. |

---

## 3. Four Harvested `$0` Operational Playbooks

These four high-ROI methodologies were audited from `services/seo` (`iannuttall/seo`) and `services/seo-monster` (`avansaber/seo-monster`) and codified directly as `$0` agent playbooks — **without** installing colliding skills, unguarded SSRF crawlers, telemetry, or 70-tool MCP bloat.

### Playbook 3.1 — Bot-Spike Exclusion Heuristic (`likely-not-human`, from `services/seo`)
Umrah and Hajj SERPs attract heavy automated rank-tracker and scraper traffic (especially desktop sweeps from non-target countries) that inflates impressions at page-one positions with near-zero clicks and creates false CTR-drop alarms.

1. **Pull `[device, country]` slices** for the current and prior settled 28-day windows using `gsc`:
   - `get_advanced_search_analytics(site_url="sc-domain:alramlahtravels.com", dimensions="device,country", row_limit=1000, data_state="final")`
2. **Apply the 5-part `LIKELY_NOT_HUMAN_RULE` heuristic** (evaluate `device` groups first, then `country` groups within the remaining unflagged devices; cap country flags at top `5`):
   - `segment.impressions >= 1,000`
   - `segment.impressions >= 0.05 * all.impressions` (`>= 5%` impression share)
   - Impression-weighted `segment.position <= 10.0` (page one)
   - Rest-of-site `rest_clicks >= 20`
   - `segment.ctr < 0.10 * rest_ctr` (CTR under one-tenth of human rest-of-site CTR)
3. **Action Rule**:
   - **Never discard clicks** from executive revenue reporting; report raw site totals alongside bot-filtered CTR.
   - Before rewriting titles/meta descriptions for a suspected CTR drop or quick-win sprint, re-query `gsc` excluding the flagged `(device, country)` scraper segment (e.g., filtering `countries=["PAK","SAU","GBR","ARE","USA"]` or excluding flagged bot country codes) so you optimize strictly for real pilgrim impressions.

### Playbook 3.2 — Difference-in-Differences Release Impact Attribution (`rank_change_attribution`, from `services/seo-monster`)
Never judge an SEO deploy (such as Spec `0048` hotel Maps/galleries or Spec `0049` `robots.txt` fix) by a naked before-vs-after comparison — seasonal Umrah surges (Ramadan, Rabi-ul-Awwal, winter school breaks) and Google updates confound raw deltas.

1. **Lock Observational Windows (`56d pre / 7d washout / 28d post`)**:
   - `pre_window` = `[change_date - 56d, change_date]` (`>= 2x` post window)
   - `washout_gap` = `[change_date, change_date + 7d]` (**excluded** for recrawl & re-ranking)
   - `post_window` = `[change_date + 7d, change_date + 35d]`
   - Query `gsc` `get_advanced_search_analytics(site_url="sc-domain:alramlahtravels.com", dimensions="page", row_limit=25000, data_state="final")` for both `pre_window` and `post_window`.
2. **Assemble Treated vs. Matched Control Group**:
   - **Treated**: The deployed/updated URL(s). Require `treated_pre_clicks >= 5` (else verdict = `insufficient_data`).
   - **Control Pool**: Untouched pages present in **both** windows within the **same URL path section** (e.g., `/guides/*`, `/hotels/*`, `/umrah-packages/*`), each having `pre_clicks >= 5`. Require at least **`3` control pages** (fall back to whole-site untouched controls only if `< 3` section controls exist; if still `< 3`, verdict = `insufficient_control`).
3. **Compute Pure Clicks-Based Lift & 95% CI**:
   - For each control page `i`, compute peer ratio `r_i = post_clicks_i / pre_clicks_i`.
   - Compute `mean_r = mean(r_i)`, `se = stdev(r_i) / sqrt(n)`.
   - Compute 95% peer trend CI: `ratio_lo = max(0, mean_r - 1.96 * se)`, `ratio_hi = mean_r + 1.96 * se`.
   - Compute counterfactual `expected_post = treated_pre * mean_r`, estimated click lift `lift = treated_post - expected_post`, and 95% lift CI `[lift_lo, lift_hi] = [treated_post - treated_pre * ratio_hi, treated_post - treated_pre * ratio_lo]`.
4. **Humble Three-State Verdict & Confounder Check**:
   - **`likely_positive`**: `lift_lo > 0`
   - **`likely_negative`**: `lift_hi < 0`
   - **`inconclusive`**: CI crosses `0` (do not over-claim causation!)
   - **Confounders**: Always treat **clicks** as primary (position and CTR are unreliable if any window overlaps the `2025-05-13..2026-04-30` GSC impression anomaly or `2025-09-11` `&num=100` deprecation), and check Google's Search Status Dashboard within ±14 days of `change_date` for page-type-specific core/spam updates that break parallel trends.

### Playbook 3.3 — Cache-Busted RFC 9309 `robots.txt` Edge Verification (from `services/seo-monster`)
Run immediately after every production deployment touching [`web/app/robots.ts`](../../../app/robots.ts), `web/proxy.ts`, or CDN/Vercel edge headers. A naive single `GET /robots.txt` can return a stale cached copy (`Age` / `HIT`) while origin differs.

```powershell
$ts = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$normal = Invoke-WebRequest -Uri "https://alramlahtravels.com/robots.txt" -UseBasicParsing
$fresh  = Invoke-WebRequest -Uri "https://alramlahtravels.com/robots.txt?_cb=$ts" -UseBasicParsing

Write-Host "Normal HTTP:" $normal.StatusCode "Age:" $normal.Headers["Age"] "Cache:" $normal.Headers["X-Vercel-Cache"]
Write-Host "Fresh  HTTP:" $fresh.StatusCode  "Age:" $fresh.Headers["Age"]  "Cache:" $fresh.Headers["X-Vercel-Cache"]

if ($normal.Content -ne $fresh.Content) {
  Write-Warning "STALE EDGE CACHE DETECTED: normal /robots.txt differs from ?_cb=$ts!"
}
if ($fresh.Content -match '(?im)^Host:') {
  Write-Error "RFC 9309 VIOLATION: Non-standard Host: directive found in live robots.txt!"
}
if ($fresh.Content -notmatch 'Sitemap:\s*https://alramlahtravels\.com/sitemap\.xml') {
  Write-Error "MISSING SITEMAP DIRECTIVE in live robots.txt!"
}
if ($fresh.Content -match '(?i)as a condition of accessing this website') {
  Write-Warning "MANAGED ROBOTS OVERRIDE SUSPECTED: third-party CDN boilerplate detected!"
}
$fresh.Content
```

Verification checklist:
- Both responses return `200 OK` and identical bodies (`0` stale-edge drift).
- Zero `Host:` lines (`CONST-SEO-01`).
- Explicit `Sitemap: https://alramlahtravels.com/sitemap.xml`, AI citation bots allowed (`OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`, `Google-Extended`), `CCBot`/`Bytespider` disallowed, and private routes (`/admin/`, `/api/`, `/voucher/`, `/quote/`, `/documents/`, `/track`) disallowed.
- Whenever adding subpath exceptions in `robots.ts`, remember RFC 9309 uses **longest-pattern-match wins** (with `Allow` breaking length ties), NOT first-match order.

### Playbook 3.4 — `seo_lint` Editorial AI-Trope Lenses & `high-ctr` Positive Exemplars (from `services/seo`)
Run before publishing or refreshing any of our 15 `/guides/*` authority pages (`web/components/seo/`) or [`content/`](../../../../content/voice/voice.md) Content OS drafts:

1. **Learn From Positive Exemplars First (`high-ctr`)**:
   - Pull 28-day `[query, page]` rows for `sc-domain:alramlahtravels.com` via `gsc`, exclude bot-spike segments (Playbook 3.1) and branded agency queries, and compare each page's actual clicks against expected clicks from Al Ramlah's own position CTR curve (minimum `expected_clicks >= 10`).
   - Study our top pages achieving **`ratio >= 1.25x`** (`clicks >= 1.25 * expected_clicks`) before rewriting low-CTR titles/metas — mirror the concrete phrasing (PKR clarity, city gateways like Lahore/Islamabad/Karachi, exact walking meters to Haram, Nusuk Masar guidance) that Pakistani pilgrims already click.
2. **Deterministic AI-Trope Scrub**:
   - Strip structural AI tells before human review: negative parallelism (`"It's not just X — it's Y"`), trailing `", not X"` reframes, `"Here's why..."` / `"N tips..."` throat-clearing, 3+ staccato drumbeat fragments in a row, stock closers (`"At the end of the day..."`), invented buzzword labels, excessive bold-lead bullet lists, and any leaked `?utm_source=chatgpt|claude|gemini|perplexity` URLs.
3. **Mandatory 3 Core Human-Judgment Review Lenses (plus Supporting Checks)**:
   - **`swap-test`**: Could this headline, H1, or meta description sit unchanged on a competitor travel agency's page? If yes, anchor it with Al Ramlah's Askari 10 Lahore HQ realities, real airline corridors, Masar visa brackets, or verified hotel distance/shuttle facts.
   - **`commodity`**: Is the title a generic common-knowledge list (`"10 Tips for Umrah"`) or a draft with zero first-hand Al Ramlah operational specifics, real Nusuk/visa constraints, verified photos, or concrete pilgrim scenarios?
   - **`stand-alone`**: Does any H2/H3 section open with a pronoun or back-reference (`"This"`, `"It"`, `"They"`) so an AI Overview / AI Mode passage quoted on its own makes no sense? Rewrite every section's opening sentence to stand alone as a crisp, self-contained answer.
   - *Supporting lenses*: **`evidence`** (superlative with no source/number nearby), **`proof`** (pilgrim counts or percentages lacking verifiable evidence), **`absolute`** (`"the only way"`, `"guaranteed"`), **`mic-drop`** (hollow punchline restating the paragraph), and **`anaphora` / `metaphor` / `staccato`**.

---

## 4. Quota Discipline, Indexing API Prohibition & Audited Break-Glass Policy (`CONST-SEO-06`)

### 4.1 Hard Daily Quotas & Weekly Inspection Cadence
- **URL Inspection API Quota**: Google enforces **`2,000 inspections/day`** and **`600 requests/minute`** per property.
- **Batch Discipline**: Keep `batch_url_inspection` / `check_indexing_issues` strictly `<= 10` URLs per call (matching `mcp-gsc`'s built-in concurrency ceiling). Prioritize: (1) pages losing clicks in `diagnose_traffic_drop`, (2) newly published canonical packages or verified hotel spokes, (3) core hubs (`/`, `/umrah-packages`, `/group-tickets`, `/umrah-visa`, `/hajj-2027`, `/guides`). Never burn quota inspecting ephemeral date-hash slugs or parameterized `/custom-umrah?...` URLs.
- **Weekly 5-Minute Routine (`$0`)**:
  1. `get_sitemaps("sc-domain:alramlahtravels.com")` -> confirm `0` errors and fresh `lastDownloaded`.
  2. `get_performance_overview("sc-domain:alramlahtravels.com", days=28)` + Playbook 3.1 bot-spike check.
  3. `get_ai_performance("sc-domain:alramlahtravels.com", days=28)` -> track AI Overviews / AI Mode visibility (`generativeAi`).
  4. `compare_search_periods` (latest settled 28d vs prior 28d) -> trigger `diagnose_traffic_drop` if non-brand clicks drop `>15%`.

### 4.2 Strict Prohibition on Google Indexing API v3
> [!WARNING]
> **NEVER call Google Indexing API v3 (`indexing.googleapis.com`, `indexing_notify.py`, or any third-party MCP `submit_url` / `gsc_request_indexing`) for Al Ramlah Travels URLs.**

Google restricts Indexing API v3 strictly to pages containing `JobPosting` or `BroadcastEvent` inside `VideoObject`. Submitting Umrah packages, group tickets, hotel spokes, or guides violates Google policy and risks manual/algorithmic trust penalties. Rely exclusively on:
1. Dynamic [`web/app/sitemap.ts`](../../../app/sitemap.ts) (`revalidate = 3600`, canonical indexable URLs only).
2. Automatic Bing/Yandex [`web/lib/seo/indexnow.ts`](../../../lib/seo/indexnow.ts) pings via [`revalidateInventorySeoPaths`](../../../lib/seo/revalidate-public.ts).
3. GSC URL Inspection (`inspect_url_enhanced` / `check_indexing_issues`) for diagnostics.

### 4.3 Audited Break-Glass Sitemap Submission (`GSC_ALLOW_WRITE=true`)
Manual sitemap submission is rarely needed because Next.js serves `/sitemap.xml` dynamically and Google re-fetches registered sitemaps automatically. If a major domain/IA migration requires an urgent manual `submit_sitemap`:

1. **Never edit committed `.mcp.json` files** (`web/scripts/verify-cdd.mjs` Gate 3 blocks `"GSC_ALLOW_WRITE": "true"`). Keep `GSC_ALLOW_DESTRUCTIVE="false"` permanently.
2. Temporarily elevate `alramlah-seo-readonly@...` in GSC `Users and permissions` from **Restricted** -> **Full** strictly for the maintenance window.
3. Run a temporary local override session with `GSC_ALLOW_WRITE="true"` (`GSC_ALLOW_DESTRUCTIVE="false"`).
4. **Mandatory Dry Run First**:
   - Call `submit_sitemap(site_url="sc-domain:alramlahtravels.com", sitemap_url="https://alramlahtravels.com/sitemap.xml", dry_run=True)` and verify the exact property and sitemap URL.
5. **Single Audited Execution**:
   - Call `submit_sitemap(..., dry_run=False)`. Respect `mcp-gsc`'s built-in **24-hour resubmit cooldown** (do not pass `force=True` unless recovering from a confirmed Google sitemap parse failure).
6. **Post-Write Audit & Immediate Lockdown**:
   - Inspect `%LOCALAPPDATA%\mcp-gsc\writes.log` (`0o600` JSONL record of every `dry_run`, `blocked`, `skipped`, `error`, and `success` write attempt).
   - Revert the service account in Google Search Console back to **Restricted**.
   - Clear `GSC_ALLOW_WRITE` from the shell environment and run `cd web; npm run cdd:check` to confirm `9/9` Gate 3 read-only compliance.
