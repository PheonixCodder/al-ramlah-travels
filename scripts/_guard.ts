import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import dotenv from "dotenv"
import pg from "pg"

export class UnsafeScriptTargetError extends Error {
  public readonly hostname: string

  constructor(
    hostname: string,
    reason: string,
    options?: {
      kindLabel?: string
      confirmFlag?: string
      localHint?: string
    }
  ) {
    const kindLabel = options?.kindLabel ?? "database host"
    const confirmFlag = options?.confirmFlag ?? "--confirm-env"
    const localHint = options?.localHint ?? ".env.audit (127.0.0.1:54329)"
    super(
      `REFUSED: Script execution blocked for ${kindLabel} "${hostname}" (${reason}). ` +
        `Use ${localHint} or pass ${confirmFlag}=${hostname} explicitly.`
    )
    this.name = "UnsafeScriptTargetError"
    this.hostname = hostname
  }
}

export function loadSafeScriptEnv(): void {
  if (process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL) {
    return
  }

  const scriptDir = path.dirname(fileURLToPath(import.meta.url))
  const webRoot = path.resolve(scriptDir, "..")
  const explicitEnvPath = process.env.DOTENV_CONFIG_PATH
    ? path.resolve(webRoot, process.env.DOTENV_CONFIG_PATH)
    : null

  if (explicitEnvPath && fs.existsSync(explicitEnvPath)) {
    dotenv.config({ path: explicitEnvPath })
    return
  }

  const auditEnvPath = path.resolve(webRoot, ".env.audit")
  if (fs.existsSync(auditEnvPath)) {
    dotenv.config({ path: auditEnvPath })
    return
  }

  const defaultEnvPath = path.resolve(webRoot, ".env")
  if (fs.existsSync(defaultEnvPath)) {
    dotenv.config({ path: defaultEnvPath })
  }
}

export function maskConnectionUrl(connectionString: string): string {
  return connectionString.replace(/:[^:@/]+@/, ":***@")
}

export function assertSafeScriptTarget(
  connectionString: string,
  argv: readonly string[] = process.argv
): { hostname: string; database: string; isLocal: boolean } {
  if (!connectionString || !connectionString.trim()) {
    throw new Error("Missing DATABASE_URL_POOLED or DATABASE_URL for script execution.")
  }

  let parsed: URL
  try {
    parsed = new URL(connectionString)
  } catch {
    throw new Error("Invalid Postgres connection URL provided to script.")
  }

  const hostname = parsed.hostname.toLowerCase()
  const database = parsed.pathname.replace(/^\//, "")
  const isLocal =
    hostname === "127.0.0.1" || hostname === "localhost" || hostname === "::1"
  const isNeon = hostname.endsWith(".neon.tech") || hostname === "neon.tech"
  const isAiven =
    hostname.endsWith(".aivencloud.com") || hostname === "aivencloud.com"
  const isProdNodeEnv = process.env.NODE_ENV === "production"

  const confirmArg = argv.find((arg) => arg.startsWith("--confirm-env="))
  const confirmedHost = confirmArg
    ? confirmArg.slice("--confirm-env=".length).trim().toLowerCase()
    : ""

  if (isNeon || isAiven || !isLocal || isProdNodeEnv) {
    if (confirmedHost !== hostname) {
      const reason = isNeon
        ? "remote Neon database"
        : isAiven
          ? "remote Aiven database"
          : isProdNodeEnv
            ? "NODE_ENV=production"
            : "non-local database host"
      throw new UnsafeScriptTargetError(hostname, reason)
    }
  }

  return { hostname, database, isLocal }
}

export function assertSafeHttpSyncTarget(
  syncUrl: string,
  argv: readonly string[] = process.argv
): { hostname: string; isLocal: boolean } {
  if (!syncUrl || !syncUrl.trim()) {
    throw new Error("Missing HTTP sync target URL.")
  }

  let parsed: URL
  try {
    parsed = new URL(syncUrl)
  } catch {
    throw new Error(`Invalid HTTP sync target URL: "${syncUrl}"`)
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      `Unsupported protocol "${parsed.protocol}" for HTTP sync target URL.`
    )
  }

  const hostname = parsed.hostname.toLowerCase()
  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"

  const confirmArg = argv.find((arg) => arg.startsWith("--confirm-target="))
  const confirmedHost = confirmArg
    ? confirmArg.slice("--confirm-target=".length).trim().toLowerCase()
    : ""

  if (!isLocal && confirmedHost !== hostname) {
    throw new UnsafeScriptTargetError(hostname, "non-local HTTP sync target", {
      kindLabel: "HTTP sync target",
      confirmFlag: "--confirm-target",
      localHint: "http://localhost:3000 / http://127.0.0.1:3000",
    })
  }

  return { hostname, isLocal }
}

export function resolveGuardedScriptDatabaseUrl(
  argv: readonly string[] = process.argv
): string {
  loadSafeScriptEnv()
  const connectionString =
    process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL || ""
  assertSafeScriptTarget(connectionString, argv)
  return connectionString
}

export async function withScriptPgClient<T>(
  connectionString: string,
  fn: (client: pg.PoolClient) => Promise<T>
): Promise<T> {
  const { buildNodePgPoolConfig } = await import("../db/index")
  const pool = new pg.Pool(
    buildNodePgPoolConfig(connectionString, {
      max: 2,
      connectionTimeoutMillis: 15_000,
    })
  )
  try {
    const client = await pool.connect()
    try {
      return await fn(client)
    } finally {
      client.release()
    }
  } finally {
    await pool.end()
  }
}
