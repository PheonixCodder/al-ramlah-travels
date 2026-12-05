import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import dotenv from "dotenv"
import {
  assertSafeHttpSyncTarget,
  assertSafeScriptTarget,
  withScriptPgClient,
} from "./_guard"

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url))
const WEB_ROOT = path.resolve(SCRIPT_DIR, "..")
const WORKSPACE_ROOT = path.resolve(WEB_ROOT, "..")
const SiblingRoot = path.resolve(WORKSPACE_ROOT, "..")

const PACKAGE_CHUNK_SIZE = 25
const TICKET_CHUNK_SIZE = 400
const MAX_HTTP_CHUNK_BYTES = 3_500_000
const DEFAULT_UPSKY_COMMISSION_DEDUCTION_PKR = 22_000

interface VendorBridgeTarget {
  vendor: "upsky" | "saer" | "tfctours"
  label: string
  homeDir: string
  repoDir: string
  tokenFile: string
  port: string
  headerName: string
  endpoint: string
  localExportMethod: "exportAlramlah" | "export_alramlah"
  exportArgs: Record<string, unknown>
  wrappedInPayloadField: boolean
  loginHint: string
}

interface SyncChunkSummary {
  vendor?: string
  supplierId?: string
  supplierName?: string
  stagedPackages?: number
  stagedPackageOptions?: number
  autoUpdatedPackages?: number
  stagedTickets?: number
  autoUpdatedTickets?: number
  syncedHotels?: number
}

function loadOptionalDotenvFile(filePath: string): Record<string, string> {
  try {
    if (!fs.existsSync(filePath)) return {}
    return dotenv.parse(fs.readFileSync(filePath, "utf8"))
  } catch {
    return {}
  }
}

function resolveSyncConfig(argv: readonly string[] = process.argv): {
  syncUrl: string
  syncToken: string
} {
  const webEnvAudit = loadOptionalDotenvFile(path.join(WEB_ROOT, ".env.audit"))
  const webEnvLocal = loadOptionalDotenvFile(path.join(WEB_ROOT, ".env.local"))
  const webEnv = loadOptionalDotenvFile(path.join(WEB_ROOT, ".env"))
  const upskyEnv = loadOptionalDotenvFile(
    path.join(os.homedir(), ".upsky-mcp", ".env")
  )
  const useProdEnv = argv.includes("--use-prod-env")

  const syncToken = (
    process.env.VENDOR_SYNC_TOKEN ||
    process.env.ALRAMLAH_SYNC_TOKEN ||
    webEnvLocal.VENDOR_SYNC_TOKEN ||
    webEnvAudit.VENDOR_SYNC_TOKEN ||
    webEnv.VENDOR_SYNC_TOKEN ||
    upskyEnv.ALRAMLAH_SYNC_TOKEN ||
    ""
  ).trim()

  const explicitSyncUrl = (
    process.env.ALRAMLAH_SYNC_URL ||
    upskyEnv.ALRAMLAH_SYNC_URL ||
    ""
  ).trim()

  if (explicitSyncUrl) {
    return { syncUrl: explicitSyncUrl, syncToken }
  }

  const appBase = (
    process.env.NEXT_PUBLIC_APP_URL ||
    webEnvLocal.NEXT_PUBLIC_APP_URL ||
    webEnvAudit.NEXT_PUBLIC_APP_URL ||
    (useProdEnv ? webEnv.NEXT_PUBLIC_APP_URL : undefined) ||
    "http://localhost:3000"
  )
    .trim()
    .replace(/\/+$/, "")

  return {
    syncUrl: `${appBase}/api/admin/vendor-sync`,
    syncToken,
  }
}

async function resolveUpskyCommissionDeductionPkr(
  argv: readonly string[] = process.argv
): Promise<number> {
  const webEnvAudit = loadOptionalDotenvFile(path.join(WEB_ROOT, ".env.audit"))
  const webEnvLocal = loadOptionalDotenvFile(path.join(WEB_ROOT, ".env.local"))
  const webEnv = loadOptionalDotenvFile(path.join(WEB_ROOT, ".env"))
  const useProdEnv = argv.includes("--use-prod-env")

  const candidateUrl = (
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    webEnvLocal.DATABASE_URL_POOLED ||
    webEnvLocal.DATABASE_URL ||
    webEnvAudit.DATABASE_URL_POOLED ||
    webEnvAudit.DATABASE_URL ||
    (useProdEnv
      ? webEnv.DATABASE_URL_POOLED || webEnv.DATABASE_URL
      : undefined) ||
    ""
  ).trim()

  if (!candidateUrl) {
    return DEFAULT_UPSKY_COMMISSION_DEDUCTION_PKR
  }

  try {
    assertSafeScriptTarget(candidateUrl, argv)
    return await withScriptPgClient(candidateUrl, async (client) => {
      const res = await client.query<{
        upsky_commission_deduction_pkr: number | string | null
      }>(
        "SELECT upsky_commission_deduction_pkr FROM suppliers WHERE slug = 'upsky' LIMIT 1"
      )
      const raw = res.rows[0]?.upsky_commission_deduction_pkr
      if (raw === null || raw === undefined) {
        return DEFAULT_UPSKY_COMMISSION_DEDUCTION_PKR
      }
      const parsed = Number(raw)
      return Number.isFinite(parsed) && parsed >= 0
        ? Math.floor(parsed)
        : DEFAULT_UPSKY_COMMISSION_DEDUCTION_PKR
    })
  } catch {
    return DEFAULT_UPSKY_COMMISSION_DEDUCTION_PKR
  }
}

function getTargets(
  upskyCommissionDeductionPkr = DEFAULT_UPSKY_COMMISSION_DEDUCTION_PKR
): VendorBridgeTarget[] {
  const home = os.homedir()
  const upskyHome =
    process.env.UPSKY_MCP_HOME?.trim() || path.join(home, ".upsky-mcp")
  const saerHome =
    process.env.SAER_MCP_HOME?.trim() || path.join(home, ".saer-mcp")
  const tfcHome =
    process.env.TFC_MCP_HOME?.trim() || path.join(home, ".tfctours-mcp")

  const todayIso = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())

  return [
    {
      vendor: "upsky",
      label: "UpSky Group of Travels (upsky-mcp)",
      homeDir: upskyHome,
      repoDir: path.join(SiblingRoot, "upsky-mcp"),
      tokenFile: path.join(upskyHome, "token"),
      port: process.env.UPSKY_MCP_PORT?.trim() || "8788",
      headerName: "x-upsky-token",
      endpoint: "/api/exportAlramlah",
      localExportMethod: "exportAlramlah",
      exportArgs: {
        includePackages: true,
        includeTickets: true,
        includeIncompleteStays: true,
        includeCallNow: true,
        groupByFlightMatrix: true,
        includeCalculatorCatalog: true,
        includeHotelRates: true,
        departureDateFrom: todayIso,
        limit: 0,
        ticketLimit: 0,
        commissionPerPersonPkr: upskyCommissionDeductionPkr,
        refresh: true,
      },
      wrappedInPayloadField: false,
      loginHint: "cd C:\\dev\\upsky-mcp && npm run login",
    },
    {
      vendor: "saer",
      label: "SAER.PK (saer-mcp)",
      homeDir: saerHome,
      repoDir: path.join(SiblingRoot, "saer-mcp"),
      tokenFile: path.join(saerHome, "token"),
      port: process.env.SAER_MCP_PORT?.trim() || "8789",
      headerName: "x-saer-token",
      endpoint: "/api/exportAlramlah",
      localExportMethod: "exportAlramlah",
      exportArgs: {
        includePackages: true,
        includeTickets: true,
        expandAllRows: true,
        maxFlightsToExpand: 0,
        groupByFlightMatrix: true,
        includeCalculatorCatalog: true,
        departureDateFrom: todayIso,
        limit: 0,
        refresh: false,
        ticketFilters: {
          departureDateFrom: todayIso,
          limit: 0,
          refresh: false,
        },
      },
      wrappedInPayloadField: true,
      loginHint: "cd C:\\dev\\saer-mcp && npm run login",
    },
    {
      vendor: "tfctours",
      label: "The Flight Centre (tfctours-mcp)",
      homeDir: tfcHome,
      repoDir: path.join(SiblingRoot, "tfctours-mcp"),
      tokenFile: path.join(tfcHome, "token"),
      port: process.env.TFC_MCP_PORT?.trim() || "8790",
      headerName: "x-tfc-token",
      endpoint: "/api/export_alramlah",
      localExportMethod: "export_alramlah",
      exportArgs: {
        includePackages: true,
        includeTickets: true,
        groupByFlightMatrix: true,
        includeCalculatorCatalog: true,
        ticketDateFrom: todayIso,
        ticketLimit: 0,
        refresh: true,
      },
      wrappedInPayloadField: false,
      loginHint: "cd C:\\dev\\tfctours-mcp && npm run login",
    },
  ]
}

function readOptionalToken(tokenPath: string): string | null {
  try {
    if (!fs.existsSync(tokenPath)) return null
    const raw = fs.readFileSync(tokenPath, "utf8").trim()
    return raw || null
  } catch {
    return null
  }
}

function parseVendorArg(argv: string[]): string | null {
  const idx = argv.indexOf("--vendor")
  if (idx >= 0 && argv[idx + 1]) {
    return argv[idx + 1]!.trim().toLowerCase()
  }
  return null
}

function chunkItems<T>(items: readonly T[], size: number): T[][] {
  if (items.length === 0) return []
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

function buildPayloadChunks(
  rawPayload: unknown
): Array<Record<string, unknown>> {
  if (!rawPayload || typeof rawPayload !== "object") {
    return []
  }

  const obj = rawPayload as Record<string, unknown>
  const allPackages = Array.isArray(obj.packages) ? obj.packages : []
  const allTickets = Array.isArray(obj.tickets) ? obj.tickets : []
  const calculatorCatalog =
    "calculatorCatalog" in obj ? obj.calculatorCatalog : undefined

  const baseEnvelope: Record<string, unknown> = {
    schemaVersion: obj.schemaVersion,
    vendor: obj.vendor,
    exportedAtIso: obj.exportedAtIso,
    ...(obj.portalMeta !== undefined ? { portalMeta: obj.portalMeta } : {}),
  }

  const packageChunks = chunkItems(allPackages, PACKAGE_CHUNK_SIZE)
  const ticketChunks = chunkItems(allTickets, TICKET_CHUNK_SIZE)

  // Further split any package chunk that exceeds Vercel's ~4.5 MB body ceiling
  const sizedPackageChunks: unknown[][] = []
  for (const pkgBatch of packageChunks) {
    const serializedBytes = Buffer.byteLength(
      JSON.stringify({ ...baseEnvelope, packages: pkgBatch, tickets: [] }),
      "utf8"
    )
    if (serializedBytes <= MAX_HTTP_CHUNK_BYTES || pkgBatch.length <= 1) {
      sizedPackageChunks.push(pkgBatch)
    } else {
      const half = Math.max(1, Math.floor(pkgBatch.length / 2))
      for (const sub of chunkItems(pkgBatch, half)) {
        sizedPackageChunks.push(sub)
      }
    }
  }

  const chunks: Array<Record<string, unknown>> = []

  for (const pkgBatch of sizedPackageChunks) {
    chunks.push({
      ...baseEnvelope,
      packages: pkgBatch,
      tickets: [],
    })
  }

  for (const tktBatch of ticketChunks) {
    chunks.push({
      ...baseEnvelope,
      packages: [],
      tickets: tktBatch,
    })
  }

  if (chunks.length === 0) {
    chunks.push({
      ...baseEnvelope,
      packages: [],
      tickets: [],
    })
  }

  if (calculatorCatalog !== undefined) {
    chunks[0] = {
      ...chunks[0],
      calculatorCatalog,
    }
  }

  return chunks
}

async function tryCoordinatorExport(
  target: VendorBridgeTarget
): Promise<unknown | null> {
  const token = readOptionalToken(target.tokenFile)
  if (!token) return null

  const coordinatorUrl = `http://127.0.0.1:${target.port}${target.endpoint}`
  try {
    const exportRes = await fetch(coordinatorUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        [target.headerName]: token,
      },
      body: JSON.stringify(target.exportArgs),
      signal: AbortSignal.timeout(600_000),
    })

    if (!exportRes.ok) {
      return null
    }
    return (await exportRes.json()) as unknown
  } catch {
    return null
  }
}

function runDirectLocalCoreExport(target: VendorBridgeTarget): {
  ok: boolean
  data?: unknown
  error?: string
} {
  const coreJsPath = path.join(target.repoDir, "dist", "core.js")
  if (!fs.existsSync(coreJsPath)) {
    return {
      ok: false,
      error: `Built MCP core not found at ${coreJsPath}. Run "npm run build" in ${target.repoDir}.`,
    }
  }

  const coreUrl = pathToFileURL(coreJsPath).href
  const inlineRunner = `
    import { LocalCore } from ${JSON.stringify(coreUrl)};
    const core = new LocalCore();
    try {
      const status = await core.status({ detailed: true });
      const isSignedIn = Boolean(
        status && typeof status === "object" && (
          ("signedIn" in status && status.signedIn) ||
          ("authenticated" in status && status.authenticated) ||
          ("loggedIn" in status && status.loggedIn) ||
          ("session" in status && status.session && typeof status.session === "object" && "signedIn" in status.session && status.session.signedIn)
        )
      );
      if (!isSignedIn) {
        process.stdout.write(JSON.stringify({ __syncNotSignedIn: true, status }) + "\\n");
        process.exit(0);
      }
      const exported = await core[${JSON.stringify(target.localExportMethod)}](${JSON.stringify(target.exportArgs)});
      process.stdout.write(JSON.stringify({ __syncOk: true, exported }) + "\\n");
      process.exit(0);
    } catch (err) {
      process.stdout.write(JSON.stringify({ __syncError: err instanceof Error ? err.message : String(err) }) + "\\n");
      process.exit(0);
    }
  `

  const res = spawnSync(
    process.execPath,
    ["--input-type=module", "-e", inlineRunner],
    {
      cwd: target.repoDir,
      encoding: "utf8",
      timeout: 900_000,
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    }
  )

  if (res.error) {
    return { ok: false, error: res.error.message }
  }

  const lines = (res.stdout || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  const lastJsonLine = [...lines].reverse().find((l) => l.startsWith("{"))
  if (!lastJsonLine) {
    const stderrMsg = (res.stderr || "").trim().slice(0, 400)
    return {
      ok: false,
      error: stderrMsg || `Subprocess exited with status ${res.status ?? 1}.`,
    }
  }

  try {
    const parsed = JSON.parse(lastJsonLine) as {
      __syncOk?: boolean
      __syncNotSignedIn?: boolean
      __syncError?: string
      exported?: unknown
    }
    if (parsed.__syncNotSignedIn) {
      return {
        ok: false,
        error: `Vendor portal session is not logged in yet. Sign in once via: ${target.loginHint}`,
      }
    }
    if (parsed.__syncError) {
      return { ok: false, error: parsed.__syncError }
    }
    if (parsed.__syncOk) {
      return { ok: true, data: parsed.exported }
    }
    return { ok: false, error: "Unexpected response from local MCP core." }
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

async function run(): Promise<void> {
  const argv = process.argv.slice(2)
  const requestedVendor = parseVendorArg(argv)
  const { syncUrl, syncToken } = resolveSyncConfig(argv)
  assertSafeHttpSyncTarget(syncUrl, process.argv)

  console.log(`[vendor:sync] Target endpoint: ${syncUrl}`)
  if (!syncToken) {
    console.warn(
      "[vendor:sync] Warning: VENDOR_SYNC_TOKEN is not set in .env.local/.env or ~/.upsky-mcp/.env."
    )
  }

  const upskyCommissionDeductionPkr =
    await resolveUpskyCommissionDeductionPkr(argv)
  const targets = getTargets(upskyCommissionDeductionPkr).filter(
    (t) => !requestedVendor || t.vendor === requestedVendor
  )
  if (targets.some((t) => t.vendor === "upsky")) {
    console.log(
      `[vendor:sync] UpSky commission deduction: PKR ${upskyCommissionDeductionPkr.toLocaleString("en-PK")}`
    )
  }

  let syncedCount = 0

  for (const target of targets) {
    console.log(`[vendor:sync] Checking ${target.label}...`)

    let exportedJson = await tryCoordinatorExport(target)
    if (!exportedJson) {
      const direct = runDirectLocalCoreExport(target)
      if (!direct.ok) {
        console.log(`[vendor:sync] Skipping ${target.label}: ${direct.error}`)
        continue
      }
      exportedJson = direct.data
    }

    const canonicalPayload =
      target.wrappedInPayloadField &&
      exportedJson &&
      typeof exportedJson === "object" &&
      "payload" in exportedJson
        ? (exportedJson as { payload: unknown }).payload
        : exportedJson

    const chunks = buildPayloadChunks(canonicalPayload)
    if (chunks.length === 0) {
      console.error(
        `[vendor:sync] Invalid empty export object returned for ${target.vendor}.`
      )
      process.exitCode = 1
      continue
    }

    const pushHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (syncToken) {
      pushHeaders.Authorization = `Bearer ${syncToken}`
    }

    const aggregated = {
      vendor: target.vendor,
      supplierId: "",
      supplierName: target.label,
      chunks: chunks.length,
      stagedPackages: 0,
      stagedPackageOptions: 0,
      autoUpdatedPackages: 0,
      stagedTickets: 0,
      autoUpdatedTickets: 0,
      syncedHotels: 0,
    }

    let chunkFailed = false
    for (let i = 0; i < chunks.length; i += 1) {
      const chunk = chunks[i]!
      const bodyStr = JSON.stringify(chunk)
      const pkgCount = Array.isArray(chunk.packages) ? chunk.packages.length : 0
      const tktCount = Array.isArray(chunk.tickets) ? chunk.tickets.length : 0
      console.log(
        `[vendor:sync] Pushing ${target.vendor} chunk ${i + 1}/${chunks.length} (${pkgCount} flight groups, ${tktCount} tickets, ${Math.round(Buffer.byteLength(bodyStr, "utf8") / 1024)} KB)...`
      )

      const chunkHeaders: Record<string, string> = { ...pushHeaders }
      if (i < chunks.length - 1) {
        chunkHeaders["x-skip-revalidate"] = "1"
      }

      const pushRes = await fetch(syncUrl, {
        method: "POST",
        headers: chunkHeaders,
        body: bodyStr,
        signal: AbortSignal.timeout(120_000),
      })

      const pushBody = (await pushRes.json().catch(() => ({}))) as Record<
        string,
        unknown
      > &
        SyncChunkSummary
      if (!pushRes.ok) {
        console.error(
          `[vendor:sync] Failed pushing ${target.vendor} chunk ${i + 1}/${chunks.length} to ${syncUrl} (HTTP ${pushRes.status}):`,
          pushBody.error ?? pushBody
        )
        process.exitCode = 1
        chunkFailed = true
        break
      }

      if (pushBody.supplierId) aggregated.supplierId = pushBody.supplierId
      if (pushBody.supplierName) aggregated.supplierName = pushBody.supplierName
      aggregated.stagedPackages += pushBody.stagedPackages ?? 0
      aggregated.stagedPackageOptions += pushBody.stagedPackageOptions ?? 0
      aggregated.autoUpdatedPackages += pushBody.autoUpdatedPackages ?? 0
      aggregated.stagedTickets += pushBody.stagedTickets ?? 0
      aggregated.autoUpdatedTickets += pushBody.autoUpdatedTickets ?? 0
      aggregated.syncedHotels += pushBody.syncedHotels ?? 0
    }

    if (chunkFailed) {
      continue
    }

    syncedCount += 1
    console.log(
      `[vendor:sync] Synced ${target.label}:`,
      JSON.stringify(aggregated)
    )
  }

  console.log(`[vendor:sync] Completed. ${syncedCount} vendor feed(s) synced.`)
}

run().catch((err: unknown) => {
  console.error("[vendor:sync] Fatal error:", err)
  process.exit(1)
})
