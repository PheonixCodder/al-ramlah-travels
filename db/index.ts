import { neonConfig, Pool as NeonPool } from "@neondatabase/serverless"
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless"
import {
  drizzle as drizzleNodePg,
  type NodePgDatabase,
} from "drizzle-orm/node-postgres"
import pg from "pg"
import ws from "ws"
import * as schema from "./schema"

export type Database = NodePgDatabase<typeof schema>
export type TransactionClient = Parameters<
  Parameters<Database["transaction"]>[0]
>[0]
export type DbOrTx = Database | TransactionClient

export function isNeonServerlessUrl(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString)
    const host = parsed.hostname.toLowerCase()
    return host.endsWith(".neon.tech") || host.includes(".neon.tech")
  } catch {
    return false
  }
}

export function isAivenCloudUrl(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString)
    const host = parsed.hostname.toLowerCase()
    return host === "aivencloud.com" || host.endsWith(".aivencloud.com")
  } catch {
    return false
  }
}

export function buildNodePgPoolConfig(
  connectionString: string,
  overrides?: Partial<pg.PoolConfig>
): pg.PoolConfig {
  let normalizedUrl = connectionString
  let sslConfig: pg.PoolConfig["ssl"] = undefined
  const isVercel = Boolean(process.env.VERCEL)
  let isConstrainedPool = isVercel
  let isAivenOnVercel = false

  try {
    const parsed = new URL(connectionString)
    const host = parsed.hostname.toLowerCase()
    const isLocal =
      host === "127.0.0.1" || host === "localhost" || host === "::1"
    const isAiven =
      host === "aivencloud.com" || host.endsWith(".aivencloud.com")
    const isManagedTlsHost =
      isAiven ||
      host.endsWith(".supabase.co") ||
      host.endsWith(".supabase.com") ||
      host.endsWith(".rlwy.net") ||
      host.endsWith(".render.com")

    if (isAiven) {
      isConstrainedPool = true
      if (isVercel) {
        isAivenOnVercel = true
      }
    }

    const rawSslMode = parsed.searchParams.get("sslmode")?.trim().toLowerCase()
    const wantsTls =
      !isLocal &&
      ((rawSslMode !== undefined && rawSslMode !== "disable") ||
        isManagedTlsHost)

    if (wantsTls) {
      // Strip sslmode from URL so pg-connection-string does not overwrite explicit `ssl` options
      parsed.searchParams.delete("sslmode")
      parsed.searchParams.delete("sslrootcert")
      normalizedUrl = parsed.toString()

      const configuredCa = process.env.DATABASE_SSL_CA?.trim()
      if (configuredCa) {
        sslConfig = {
          rejectUnauthorized: true,
          ca: configuredCa,
        }
      } else if (rawSslMode === "verify-full" && !isAiven) {
        sslConfig = { rejectUnauthorized: true }
      } else {
        sslConfig = { rejectUnauthorized: false }
      }
    }
  } catch {
    // Keep raw connectionString when URL parsing is not applicable
  }

  const envPoolMax = Number.parseInt(process.env.PG_POOL_MAX ?? "", 10)
  const resolvedMax =
    overrides?.max ??
    (Number.isFinite(envPoolMax) && envPoolMax >= 1
      ? envPoolMax
      : isAivenOnVercel
        ? 1
        : isConstrainedPool
          ? 2
          : 10)

  const resolvedSsl =
    overrides?.ssl !== undefined ? overrides.ssl : sslConfig

  return {
    ...overrides,
    connectionString: overrides?.connectionString ?? normalizedUrl,
    ...(resolvedSsl !== undefined ? { ssl: resolvedSsl } : {}),
    max: resolvedMax,
    idleTimeoutMillis:
      overrides?.idleTimeoutMillis ??
      (isAivenOnVercel ? 2_000 : isConstrainedPool ? 5_000 : 30_000),
    connectionTimeoutMillis: overrides?.connectionTimeoutMillis ?? 15_000,
    allowExitOnIdle: overrides?.allowExitOnIdle ?? isConstrainedPool,
  }
}

function resolveConnectionString(): string {
  const configured =
    process.env.DATABASE_URL_POOLED?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    ""

  if (configured) {
    return configured
  }

  if (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.NODE_ENV === "test"
  ) {
    return "postgresql://placeholder:placeholder@127.0.0.1:54329/placeholder"
  }

  throw new Error(
    "Missing database connection string. Ensure DATABASE_URL_POOLED or DATABASE_URL is configured."
  )
}

export interface ManagedDatabaseInstance {
  db: Database
  driver: "neon-serverless" | "node-postgres"
  close: () => Promise<void>
}

export function createDatabaseClient(
  connectionString: string
): ManagedDatabaseInstance {
  if (isNeonServerlessUrl(connectionString)) {
    neonConfig.webSocketConstructor = ws
    const pool = new NeonPool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 20_000,
    })
    // Prevent unhandled Neon WebSocket idle disconnect errors from crashing the worker
    pool.on("error", () => {
      // Logged at query boundary if next query fails
    })
    const instance = drizzleNeon(pool, { schema }) as unknown as Database
    return {
      db: instance,
      driver: "neon-serverless",
      close: async () => {
        await pool.end()
      },
    }
  }

  const pool = new pg.Pool(buildNodePgPoolConfig(connectionString))
  // Prevent unhandled pool idle socket errors from crashing the Node process
  pool.on("error", () => {
    // Logged at query boundary if next query fails
  })
  const instance = drizzleNodePg(pool, { schema })
  return {
    db: instance,
    driver: "node-postgres",
    close: async () => {
      await pool.end()
    },
  }
}

const globalForDb = globalThis as unknown as {
  __alRamlahManagedDb?: ManagedDatabaseInstance
  __alRamlahManagedDbUrl?: string
}

function getOrCreateGlobalDatabase(): ManagedDatabaseInstance {
  const url = resolveConnectionString()
  if (
    globalForDb.__alRamlahManagedDb &&
    globalForDb.__alRamlahManagedDbUrl === url
  ) {
    return globalForDb.__alRamlahManagedDb
  }

  const created = createDatabaseClient(url)
  globalForDb.__alRamlahManagedDb = created
  globalForDb.__alRamlahManagedDbUrl = url
  return created
}

const activeInstance = getOrCreateGlobalDatabase()

export const db: Database = activeInstance.db
export const activeDbDriver = activeInstance.driver

/**
 * Executes `fn` inside a real PostgreSQL `BEGIN ... COMMIT / ROLLBACK` transaction.
 * Works identically on Neon Serverless WebSocket Pool (production) and `node-postgres` TCP Pool (local/CI).
 */
export async function withTransaction<T>(
  fn: (tx: TransactionClient) => Promise<T>,
  database: Database = db
): Promise<T> {
  return database.transaction(async (tx) => fn(tx))
}

export async function closeDatabasePool(): Promise<void> {
  if (globalForDb.__alRamlahManagedDb) {
    const current = globalForDb.__alRamlahManagedDb
    globalForDb.__alRamlahManagedDb = undefined
    globalForDb.__alRamlahManagedDbUrl = undefined
    await current.close()
    return
  }
  await activeInstance.close()
}
