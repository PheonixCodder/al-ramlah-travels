import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import dotenv from "dotenv"
import { assertSafeScriptTarget, maskConnectionUrl } from "./_guard"

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url))
const WEB_ROOT = path.resolve(SCRIPT_DIR, "..")

function loadBackfillEnv(): { connectionString: string; argv: string[] } {
  const allowLiveNeon = process.env.ALLOW_LIVE_NEON_BACKFILL === "1"

  if (allowLiveNeon) {
    for (const envName of [".env.local", ".env"]) {
      const envPath = path.resolve(WEB_ROOT, envName)
      if (fs.existsSync(envPath)) {
        dotenv.config({ path: envPath, override: false })
      }
    }
    const connectionString =
      process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || ""
    if (!connectionString) {
      throw new Error(
        "ALLOW_LIVE_NEON_BACKFILL=1 set, but DATABASE_URL_POOLED / DATABASE_URL is missing."
      )
    }
    const parsedHost = new URL(connectionString).hostname.toLowerCase()
    const argv = [...process.argv, `--confirm-env=${parsedHost}`]
    assertSafeScriptTarget(connectionString, argv)
    return { connectionString, argv }
  }

  // CONST-SEC-08: Default strictly to .env.audit (127.0.0.1:54329/alramlah_audit)
  const auditEnvPath = path.resolve(WEB_ROOT, ".env.audit")
  if (fs.existsSync(auditEnvPath)) {
    dotenv.config({ path: auditEnvPath, override: true })
  }

  const connectionString =
    process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || ""
  assertSafeScriptTarget(connectionString, process.argv)
  return { connectionString, argv: [...process.argv] }
}

async function run(): Promise<void> {
  const { connectionString } = loadBackfillEnv()
  console.log(
    `[backfill] Publishing synced inventory & scrubbing legacy labels against ${maskConnectionUrl(connectionString)}`
  )

  const [
    { closeDatabasePool, withTransaction },
    { autoPublishStagedSyncItemsTx },
  ] = await Promise.all([import("../db"), import("../lib/domain/vendor-sync")])

  try {
    const summary = await withTransaction((tx) =>
      autoPublishStagedSyncItemsTx(tx, { normalizeExistingPrefixes: true })
    )

    console.log(
      `[backfill] Done: publishedPackages=${summary.publishedPackages}, publishedTickets=${summary.publishedTickets}, cleanedHotels=${summary.cleanedHotels}, normalizedSlugs=${summary.normalizedSlugs}, seededCities=${summary.seededCities}, seededAirlines=${summary.seededAirlines}`
    )
    console.log(JSON.stringify(summary, null, 2))
  } finally {
    await closeDatabasePool()
  }
}

run().catch((err: unknown) => {
  console.error("[backfill] Fatal error:", err)
  process.exit(1)
})
