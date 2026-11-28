import fs from "node:fs"
import os from "node:os"
import path from "node:path"

interface VendorBridgeTarget {
  vendor: "upsky" | "saer" | "tfctours"
  label: string
  homeDir: string
  tokenFile: string
  port: string
  headerName: string
  endpoint: string
  wrappedInPayloadField: boolean
}

function getTargets(): VendorBridgeTarget[] {
  const home = os.homedir()
  const upskyHome =
    process.env.UPSKY_MCP_HOME?.trim() || path.join(home, ".upsky-mcp")
  const saerHome =
    process.env.SAER_MCP_HOME?.trim() || path.join(home, ".saer-mcp")
  const tfcHome =
    process.env.TFC_MCP_HOME?.trim() || path.join(home, ".tfctours-mcp")

  return [
    {
      vendor: "upsky",
      label: "UpSky Group of Travels (upsky-mcp)",
      homeDir: upskyHome,
      tokenFile: path.join(upskyHome, "token"),
      port: process.env.UPSKY_MCP_PORT?.trim() || "8788",
      headerName: "x-upsky-token",
      endpoint: "/api/exportAlramlah",
      wrappedInPayloadField: false,
    },
    {
      vendor: "saer",
      label: "SAER.PK (saer-mcp)",
      homeDir: saerHome,
      tokenFile: path.join(saerHome, "token"),
      port: process.env.SAER_MCP_PORT?.trim() || "8789",
      headerName: "x-saer-token",
      endpoint: "/api/exportAlramlah",
      wrappedInPayloadField: true,
    },
    {
      vendor: "tfctours",
      label: "The Flight Centre (tfctours-mcp)",
      homeDir: tfcHome,
      tokenFile: path.join(tfcHome, "token"),
      port: process.env.TFC_MCP_PORT?.trim() || "8790",
      headerName: "x-tfc-token",
      endpoint: "/api/export_alramlah",
      wrappedInPayloadField: false,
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

async function run(): Promise<void> {
  const requestedVendor = parseVendorArg(process.argv.slice(2))
  const syncUrl =
    process.env.ALRAMLAH_SYNC_URL?.trim() ||
    "http://localhost:3000/api/admin/vendor-sync"
  const syncToken = process.env.VENDOR_SYNC_TOKEN?.trim() || ""

  if (!syncToken) {
    console.warn(
      "[vendor:sync] Warning: VENDOR_SYNC_TOKEN is not set. Requests to",
      syncUrl,
      "will fail unless an authenticated endpoint or token is supplied."
    )
  }

  const targets = getTargets().filter(
    (t) => !requestedVendor || t.vendor === requestedVendor
  )

  let syncedCount = 0

  for (const target of targets) {
    const token = readOptionalToken(target.tokenFile)
    if (!token) {
      console.log(
        `[vendor:sync] Skipping ${target.label}: token file missing (${target.tokenFile}).`
      )
      continue
    }

    const coordinatorUrl = `http://127.0.0.1:${target.port}${target.endpoint}`
    let exportedJson: unknown
    try {
      const exportRes = await fetch(coordinatorUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [target.headerName]: token,
        },
        body: JSON.stringify({ includePackages: true, includeTickets: true }),
        signal: AbortSignal.timeout(20_000),
      })

      if (!exportRes.ok) {
        console.warn(
          `[vendor:sync] ${target.label} returned HTTP ${exportRes.status} — skipped.`
        )
        continue
      }
      exportedJson = (await exportRes.json()) as unknown
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      console.log(
        `[vendor:sync] Skipping ${target.label}: coordinator unreachable at ${coordinatorUrl} (${msg}).`
      )
      continue
    }

    const canonicalPayload =
      target.wrappedInPayloadField &&
      exportedJson &&
      typeof exportedJson === "object" &&
      "payload" in exportedJson
        ? (exportedJson as { payload: unknown }).payload
        : exportedJson

    const pushHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (syncToken) {
      pushHeaders.Authorization = `Bearer ${syncToken}`
    }

    const pushRes = await fetch(syncUrl, {
      method: "POST",
      headers: pushHeaders,
      body: JSON.stringify(canonicalPayload),
      signal: AbortSignal.timeout(30_000),
    })

    const pushBody = (await pushRes.json().catch(() => ({}))) as Record<
      string,
      unknown
    >
    if (!pushRes.ok) {
      console.error(
        `[vendor:sync] Failed pushing ${target.vendor} to ${syncUrl} (HTTP ${pushRes.status}):`,
        pushBody.error ?? pushBody
      )
      process.exitCode = 1
      continue
    }

    syncedCount += 1
    console.log(
      `[vendor:sync] Synced ${target.label}:`,
      JSON.stringify(pushBody)
    )
  }

  console.log(`[vendor:sync] Completed. ${syncedCount} vendor feed(s) synced.`)
}

run().catch((err: unknown) => {
  console.error("[vendor:sync] Fatal error:", err)
  process.exit(1)
})
