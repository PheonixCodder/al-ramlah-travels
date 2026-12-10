import crypto from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { redactPii, scrubStringPii } from "../logger"
import {
  DEFAULT_VENDOR_SYNC_CONFIG,
  alRamlahVendorSyncPackageV2Schema,
  jinnahPackagesCacheSchema,
  normalizeRunnerVendorKey,
  saerDeepCacheSchema,
  syncLockPayloadSchema,
  vendorSyncConfigSchema,
  vendorSyncStateSchema,
  type JinnahPackagesCache,
  type RunnerVendorKey,
  type SaerDeepCache,
  type SyncLockPayload,
  type VendorSyncConfig,
  type VendorSyncState,
} from "./types"

const DEFAULT_LOCK_STALE_MS = 2 * 60 * 60 * 1000 // 2 hours
const MAX_LOG_BYTES = 5 * 1024 * 1024 // 5 MB
const MAX_LOG_FILES = 3

export interface VendorSyncPaths {
  homeDir: string
  stateDir: string
  configFile: string
  stateFile: string
  stateBackupFile?: string
  deepCacheFile: string
  jinnahPackagesCacheFile: string
  lockFile: string
  logsDir: string
  logFile: string
  legacyDeepCacheFile: string
  legacySyncStateFile: string
}

export function resolveVendorSyncPaths(options?: {
  homeDir?: string
  stateDir?: string
}): VendorSyncPaths {
  const explicitHomeDir = options?.homeDir?.trim()
  const homeDir = explicitHomeDir || os.homedir()
  const envStateDir = process.env.ALRAMLAH_VENDOR_SYNC_DIR?.trim()
  const stateDir =
    options?.stateDir?.trim() ||
    (explicitHomeDir
      ? path.join(explicitHomeDir, ".alramlah-vendor-sync")
      : envStateDir || path.join(homeDir, ".alramlah-vendor-sync"))
  const logsDir = path.join(stateDir, "logs")

  return {
    homeDir,
    stateDir,
    configFile: path.join(stateDir, "config.json"),
    stateFile: path.join(stateDir, "state.json"),
    stateBackupFile: path.join(stateDir, "state.json.bak"),
    deepCacheFile: path.join(stateDir, "saer-deep-cache.json"),
    jinnahPackagesCacheFile: path.join(stateDir, "jinnah-packages-cache.json"),
    lockFile: path.join(stateDir, "sync.lock"),
    logsDir,
    logFile: path.join(logsDir, "vendor-sync.jsonl"),
    legacyDeepCacheFile: path.join(homeDir, ".alramlah-saer-deep-cache.json"),
    legacySyncStateFile: path.join(homeDir, ".alramlah-sync-state.json"),
  }
}

export function ensureStateDirs(paths: VendorSyncPaths): void {
  fs.mkdirSync(paths.stateDir, { recursive: true })
  fs.mkdirSync(paths.logsDir, { recursive: true })
}

export function writeJsonAtomic(filePath: string, value: unknown): void {
  const dir = path.dirname(filePath)
  fs.mkdirSync(dir, { recursive: true })
  const suffix = `${process.pid}.${Date.now()}.${crypto.randomBytes(3).toString("hex")}.tmp`
  const tmpPath = `${filePath}.${suffix}`

  try {
    fs.writeFileSync(tmpPath, JSON.stringify(value, null, 2), "utf8")
    try {
      fs.renameSync(tmpPath, filePath)
    } catch (renameErr: unknown) {
      const code = (renameErr as NodeJS.ErrnoException | undefined)?.code
      if (code === "EPERM" || code === "EBUSY") {
        fs.copyFileSync(tmpPath, filePath)
        fs.unlinkSync(tmpPath)
      } else {
        throw renameErr
      }
    }
  } finally {
    if (fs.existsSync(tmpPath)) {
      try {
        fs.unlinkSync(tmpPath)
      } catch {
        // Ignore temp cleanup errors
      }
    }
  }
}

export function loadOrInitConfig(paths: VendorSyncPaths): {
  config: VendorSyncConfig
  created: boolean
} {
  ensureStateDirs(paths)
  if (!fs.existsSync(paths.configFile)) {
    const defaults = vendorSyncConfigSchema.parse(DEFAULT_VENDOR_SYNC_CONFIG)
    writeJsonAtomic(paths.configFile, defaults)
    return { config: defaults, created: true }
  }

  const rawText = fs.readFileSync(paths.configFile, "utf8")
  const parsedJson = JSON.parse(rawText) as unknown
  const validated = vendorSyncConfigSchema.parse(parsedJson)
  return { config: validated, created: false }
}

export function saveConfig(
  paths: VendorSyncPaths,
  config: VendorSyncConfig
): VendorSyncConfig {
  ensureStateDirs(paths)
  const validated = vendorSyncConfigSchema.parse(config)
  writeJsonAtomic(paths.configFile, validated)
  return validated
}

function resolveStateBackupPath(paths: VendorSyncPaths): string {
  return paths.stateBackupFile ?? `${paths.stateFile}.bak`
}

function archiveFileWithFallback(srcPath: string, dstPath: string): void {
  try {
    fs.renameSync(srcPath, dstPath)
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code
    if (code === "EPERM" || code === "EBUSY" || code === "EXDEV") {
      fs.copyFileSync(srcPath, dstPath)
      fs.unlinkSync(srcPath)
    } else {
      throw err
    }
  }
}

function tryReadValidatedState(filePath: string):
  | { ok: true; state: VendorSyncState; rawText: string }
  | { ok: false; rawText: string; error: unknown } {
  const rawText = fs.readFileSync(filePath, "utf8")
  try {
    const parsedJson = JSON.parse(rawText) as unknown
    const validated = vendorSyncStateSchema.parse(parsedJson)
    return { ok: true, state: validated, rawText }
  } catch (err: unknown) {
    return { ok: false, rawText, error: err }
  }
}

export function loadOrInitState(paths: VendorSyncPaths): {
  state: VendorSyncState
  created: boolean
} {
  ensureStateDirs(paths)
  const backupPath = resolveStateBackupPath(paths)

  if (!fs.existsSync(paths.stateFile)) {
    if (fs.existsSync(backupPath)) {
      const bakRes = tryReadValidatedState(backupPath)
      if (bakRes.ok) {
        console.warn(
          `[vendor:sync] Primary state.json missing; restored from backup ${backupPath}.`
        )
        writeJsonAtomic(paths.stateFile, bakRes.state)
        return { state: bakRes.state, created: false }
      }
    }
    const initial = vendorSyncStateSchema.parse({})
    writeJsonAtomic(paths.stateFile, initial)
    return { state: initial, created: true }
  }

  const primaryRes = tryReadValidatedState(paths.stateFile)
  if (primaryRes.ok) {
    return { state: primaryRes.state, created: false }
  }

  if (fs.existsSync(backupPath)) {
    const bakRes = tryReadValidatedState(backupPath)
    if (bakRes.ok) {
      console.warn(
        `[vendor:sync] Primary state.json failed validation/parsing; restored from ${backupPath}.`
      )
      writeJsonAtomic(paths.stateFile, bakRes.state)
      return { state: bakRes.state, created: false }
    }
  }

  if (primaryRes.rawText.trim().length > 0) {
    const corruptArchivePath = `${paths.stateFile}.corrupt.${Date.now()}`
    archiveFileWithFallback(paths.stateFile, corruptArchivePath)
    throw new Error(
      `Corrupt vendor sync state at ${paths.stateFile} (archived to ${corruptArchivePath}); aborting instead of resetting cooldowns and item hashes.`
    )
  }

  const recovered = vendorSyncStateSchema.parse({})
  writeJsonAtomic(paths.stateFile, recovered)
  return { state: recovered, created: true }
}

export function saveState(
  paths: VendorSyncPaths,
  state: VendorSyncState
): VendorSyncState {
  ensureStateDirs(paths)
  const validated = vendorSyncStateSchema.parse(state)
  const backupPath = resolveStateBackupPath(paths)

  if (fs.existsSync(paths.stateFile)) {
    try {
      const existing = tryReadValidatedState(paths.stateFile)
      if (existing.ok) {
        writeJsonAtomic(backupPath, existing.state)
      }
    } catch {
      // Preserve last known-good backup if existing primary read fails
    }
  }

  writeJsonAtomic(paths.stateFile, validated)
  return validated
}

export function loadDeepCache(paths: VendorSyncPaths): SaerDeepCache {
  if (!fs.existsSync(paths.deepCacheFile)) {
    return {}
  }
  try {
    const rawText = fs.readFileSync(paths.deepCacheFile, "utf8")
    const parsed = JSON.parse(rawText) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {}
    }
    const result: SaerDeepCache = {}
    for (const [key, entry] of Object.entries(
      parsed as Record<string, unknown>
    )) {
      const itemParsed = saerDeepCacheSchema.safeParse({ [key]: entry })
      if (itemParsed.success && itemParsed.data[key]) {
        result[key] = itemParsed.data[key]
      }
    }
    return result
  } catch {
    return {}
  }
}

export function saveDeepCache(
  paths: VendorSyncPaths,
  cache: SaerDeepCache
): void {
  ensureStateDirs(paths)
  const validated = saerDeepCacheSchema.parse(cache)
  writeJsonAtomic(paths.deepCacheFile, validated)
}

export function loadJinnahPackagesCache(
  paths: VendorSyncPaths
): JinnahPackagesCache {
  if (!fs.existsSync(paths.jinnahPackagesCacheFile)) {
    return {}
  }
  try {
    const rawText = fs.readFileSync(paths.jinnahPackagesCacheFile, "utf8")
    const parsed = JSON.parse(rawText) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {}
    }
    const result: JinnahPackagesCache = {}
    for (const [key, entry] of Object.entries(
      parsed as Record<string, unknown>
    )) {
      const itemParsed = jinnahPackagesCacheSchema.safeParse({ [key]: entry })
      if (itemParsed.success && itemParsed.data[key]) {
        result[key] = itemParsed.data[key]
      }
    }
    return result
  } catch {
    return {}
  }
}

export function saveJinnahPackagesCache(
  paths: VendorSyncPaths,
  cache: JinnahPackagesCache
): void {
  ensureStateDirs(paths)
  const validated = jinnahPackagesCacheSchema.parse(cache)
  writeJsonAtomic(paths.jinnahPackagesCacheFile, validated)
}

export function stripSaerFlightPrefix(rawKey: string): string {
  const trimmed = rawKey.trim()
  if (trimmed.startsWith("saer:flight:")) {
    return trimmed.slice("saer:flight:".length)
  }
  return trimmed
}

export interface LegacyMigrationResult {
  deepCacheMigratedCount: number
  deepCacheSkippedExpiredOrInvalid: number
  legacyStateMigrated: boolean
  legacyStateArchived: boolean
  warnings: string[]
}

/**
 * Safely migrates legacy `~/.alramlah-saer-deep-cache.json` and `~/.alramlah-sync-state.json`
 * into `~/.alramlah-vendor-sync/` once. Never deletes legacy deep cache if migration fails or yields 0 entries.
 */
export function migrateLegacyVendorSyncStore(
  paths: VendorSyncPaths,
  todayPkt: string,
  nowIso: string = new Date().toISOString()
): LegacyMigrationResult {
  ensureStateDirs(paths)
  const warnings: string[] = []
  let deepCacheMigratedCount = 0
  let deepCacheSkippedExpiredOrInvalid = 0
  let legacyStateMigrated = false
  let legacyStateArchived = false

  if (
    !fs.existsSync(paths.deepCacheFile) &&
    fs.existsSync(paths.legacyDeepCacheFile)
  ) {
    try {
      const rawText = fs.readFileSync(paths.legacyDeepCacheFile, "utf8")
      const parsed = JSON.parse(rawText) as unknown
      const rawMap: Record<string, unknown> =
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed) &&
        "flights" in parsed &&
        parsed.flights &&
        typeof parsed.flights === "object" &&
        !Array.isArray(parsed.flights)
          ? (parsed.flights as Record<string, unknown>)
          : parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : {}

      const migrated: SaerDeepCache = {}
      for (const [rawKey, rawEntry] of Object.entries(rawMap)) {
        if (!rawEntry || typeof rawEntry !== "object") {
          deepCacheSkippedExpiredOrInvalid += 1
          continue
        }
        const rec = rawEntry as Record<string, unknown>
        const candidatePkg = "pkg" in rec ? rec.pkg : rec
        const parsedPkg =
          alRamlahVendorSyncPackageV2Schema.safeParse(candidatePkg)
        if (!parsedPkg.success) {
          deepCacheSkippedExpiredOrInvalid += 1
          continue
        }

        const depDate =
          parsedPkg.data.outboundFlight?.departureDate ??
          (typeof rec.departureDate === "string" ? rec.departureDate : null)
        if (!depDate || depDate < todayPkt) {
          deepCacheSkippedExpiredOrInvalid += 1
          continue
        }

        const rawFlightId =
          typeof rec.flightId === "string" && rec.flightId.trim()
            ? rec.flightId
            : parsedPkg.data.flightGroupKey ||
              parsedPkg.data.vendorExternalRef ||
              rawKey
        const flightId = stripSaerFlightPrefix(rawFlightId)
        if (!flightId) {
          deepCacheSkippedExpiredOrInvalid += 1
          continue
        }

        let hydratedAtIso = nowIso
        if (typeof rec.hydratedAtIso === "string" && rec.hydratedAtIso.trim()) {
          hydratedAtIso = rec.hydratedAtIso
        } else if (
          typeof rec.cachedAtMs === "number" &&
          Number.isFinite(rec.cachedAtMs) &&
          rec.cachedAtMs > 0
        ) {
          hydratedAtIso = new Date(rec.cachedAtMs).toISOString()
        }

        migrated[flightId] = {
          flightId,
          departureDate: depDate,
          hydratedAtIso,
          pkg: parsedPkg.data,
        }
        deepCacheMigratedCount += 1
      }

      if (deepCacheMigratedCount > 0) {
        writeJsonAtomic(paths.deepCacheFile, migrated)
      } else {
        warnings.push(
          "Legacy ~/.alramlah-saer-deep-cache.json had 0 valid non-expired entries; kept original file intact."
        )
      }
    } catch (err: unknown) {
      warnings.push(
        `Legacy deep-cache migration skipped (${err instanceof Error ? err.message : String(err)}); kept original file intact.`
      )
    }
  }

  if (fs.existsSync(paths.legacySyncStateFile)) {
    try {
      const rawText = fs.readFileSync(paths.legacySyncStateFile, "utf8")
      const rawObj = JSON.parse(rawText) as unknown
      if (rawObj && typeof rawObj === "object" && !Array.isArray(rawObj)) {
        const { state } = loadOrInitState(paths)
        let mutated = false

        for (const [legacyKey, entryVal] of Object.entries(
          rawObj as Record<string, unknown>
        )) {
          const vendorKey: RunnerVendorKey | null =
            normalizeRunnerVendorKey(legacyKey)
          if (!vendorKey || !entryVal || typeof entryVal !== "object") continue
          const entry = entryVal as Record<string, unknown>
          const target = state.vendors[vendorKey]

          if (
            Object.keys(target.itemHashes.packages).length === 0 &&
            entry.packages &&
            typeof entry.packages === "object" &&
            !Array.isArray(entry.packages)
          ) {
            for (const [k, v] of Object.entries(
              entry.packages as Record<string, unknown>
            )) {
              if (typeof v === "string" && v) {
                target.itemHashes.packages[k] = v
              }
            }
            mutated = true
          }

          if (
            Object.keys(target.itemHashes.tickets).length === 0 &&
            entry.tickets &&
            typeof entry.tickets === "object" &&
            !Array.isArray(entry.tickets)
          ) {
            for (const [k, v] of Object.entries(
              entry.tickets as Record<string, unknown>
            )) {
              if (typeof v === "string" && v) {
                target.itemHashes.tickets[k] = v
              }
            }
            mutated = true
          }

          if (!target.lastSummaryAtIso && typeof entry.lastSyncedAt === "string") {
            target.lastSummaryAtIso = entry.lastSyncedAt
            mutated = true
          }
        }

        if (mutated) {
          saveState(paths, state)
        }
        legacyStateMigrated = true

        const archivePath = path.join(
          paths.stateDir,
          "legacy-sync-state.migrated.json"
        )
        try {
          if (fs.existsSync(archivePath)) {
            fs.unlinkSync(paths.legacySyncStateFile)
          } else {
            fs.renameSync(paths.legacySyncStateFile, archivePath)
          }
          legacyStateArchived = true
        } catch {
          try {
            fs.copyFileSync(paths.legacySyncStateFile, archivePath)
            fs.unlinkSync(paths.legacySyncStateFile)
            legacyStateArchived = true
          } catch {
            warnings.push(
              "Migrated ~/.alramlah-sync-state.json but could not archive/remove the legacy file."
            )
          }
        }
      }
    } catch (err: unknown) {
      warnings.push(
        `Legacy sync-state migration skipped (${err instanceof Error ? err.message : String(err)}).`
      )
    }
  }

  return {
    deepCacheMigratedCount,
    deepCacheSkippedExpiredOrInvalid,
    legacyStateMigrated,
    legacyStateArchived,
    warnings,
  }
}

const IN_FLIGHT_LOCK_GRACE_MS = 5_000

export class SyncLockHeldError extends Error {
  public readonly pid: number
  public readonly acquiredAtIso: string

  constructor(pid: number, acquiredAtIso: string) {
    super(
      pid > 0
        ? `Vendor sync lock is already held by active PID ${pid} (acquired ${acquiredAtIso}).`
        : `Vendor sync lock is held by an in-flight writer (mtime ${acquiredAtIso}).`
    )
    this.name = "SyncLockHeldError"
    this.pid = pid
    this.acquiredAtIso = acquiredAtIso
  }
}

export function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException | undefined)?.code
    if (code === "EPERM") return true
    return false
  }
}

export interface SyncLockHandle {
  lockFile: string
  payload: SyncLockPayload
  release: () => void
}

export function acquireSyncLock(
  paths: VendorSyncPaths,
  options?: {
    command?: string
    nowMs?: number
    staleTtlMs?: number
    isPidAlive?: (pid: number) => boolean
  }
): SyncLockHandle {
  ensureStateDirs(paths)
  const nowMs = options?.nowMs ?? Date.now()
  const staleTtlMs = options?.staleTtlMs ?? DEFAULT_LOCK_STALE_MS
  const checkPidAlive = options?.isPidAlive ?? isProcessAlive
  const lockId = crypto.randomBytes(8).toString("hex")
  const createdAtIso = new Date(nowMs).toISOString()
  const payload: SyncLockPayload = {
    lockId,
    pid: process.pid,
    createdAtIso,
    acquiredAtMs: nowMs,
    acquiredAtIso: createdAtIso,
    command: options?.command ?? "run",
  }

  const lockDir = path.dirname(paths.lockFile)

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const tempPath = path.join(
      lockDir,
      `sync.lock.${process.pid}.${crypto.randomBytes(6).toString("hex")}.tmp`
    )
    let linked = false
    try {
      fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), "utf8")
      fs.linkSync(tempPath, paths.lockFile)
      linked = true
    } catch (err: unknown) {
      const code = (err as NodeJS.ErrnoException | undefined)?.code
      if (code !== "EEXIST") {
        throw err
      }
    } finally {
      if (fs.existsSync(tempPath)) {
        try {
          fs.unlinkSync(tempPath)
        } catch {
          // Ignore temp cleanup errors
        }
      }
    }

    if (linked) {
      let released = false
      return {
        lockFile: paths.lockFile,
        payload,
        release: () => {
          if (released) return
          released = true
          try {
            if (!fs.existsSync(paths.lockFile)) return
            const raw = fs.readFileSync(paths.lockFile, "utf8")
            const current = syncLockPayloadSchema.safeParse(JSON.parse(raw))
            if (current.success && current.data.lockId === lockId) {
              fs.unlinkSync(paths.lockFile)
            }
          } catch {
            // Ignore cleanup failure on exit
          }
        },
      }
    }

    let stat: fs.Stats
    let raw = ""
    try {
      stat = fs.statSync(paths.lockFile)
      raw = fs.readFileSync(paths.lockFile, "utf8").trim()
    } catch {
      // Lock file vanished concurrently; retry acquisition
      continue
    }

    let existingPid = 0
    let existingAcquiredAtMs = 0
    let existingAcquiredAtIso = "unknown"
    let parseSucceeded = false

    if (raw.length > 0) {
      try {
        const parsedJson = JSON.parse(raw) as unknown
        const parsedLock = syncLockPayloadSchema.safeParse(parsedJson)
        if (parsedLock.success) {
          parseSucceeded = true
          existingPid = parsedLock.data.pid
          existingAcquiredAtIso =
            parsedLock.data.acquiredAtIso ??
            parsedLock.data.createdAtIso ??
            new Date(stat.mtimeMs).toISOString()
          const parsedIsoMs = parsedLock.data.createdAtIso
            ? Date.parse(parsedLock.data.createdAtIso)
            : NaN
          existingAcquiredAtMs =
            parsedLock.data.acquiredAtMs ??
            (Number.isFinite(parsedIsoMs) ? parsedIsoMs : stat.mtimeMs)
        }
      } catch {
        parseSucceeded = false
      }
    }

    if (!parseSucceeded || raw.length === 0) {
      const wallAgeMs = Math.max(0, Date.now() - stat.mtimeMs)
      if (wallAgeMs < IN_FLIGHT_LOCK_GRACE_MS) {
        throw new SyncLockHeldError(0, new Date(stat.mtimeMs).toISOString())
      }
      try {
        if (fs.existsSync(paths.lockFile)) {
          fs.unlinkSync(paths.lockFile)
        }
      } catch {
        // Retry on next loop
      }
      continue
    }

    const ageMs =
      existingAcquiredAtMs > 0
        ? Math.max(0, nowMs - existingAcquiredAtMs)
        : staleTtlMs + 1
    const alive = existingPid > 0 && checkPidAlive(existingPid)
    const isStale = !alive || ageMs >= staleTtlMs

    if (!isStale && existingPid > 0) {
      throw new SyncLockHeldError(existingPid, existingAcquiredAtIso)
    }

    try {
      if (fs.existsSync(paths.lockFile)) {
        fs.unlinkSync(paths.lockFile)
      }
    } catch {
      // Retry linkSync below or surface error
    }
  }

  throw new Error(`Failed to acquire vendor sync lock at ${paths.lockFile}.`)
}

export function scrubRunnerSecrets(
  input: string,
  extraSecrets: readonly (string | null | undefined)[] = []
): string {
  let out = scrubStringPii(input)
    .replace(
      /(x-(?:upsky|saer|tfc|jinnah)-token["':=\s]+)([^\s"',}]+)/gi,
      "$1[REDACTED_MCP_TOKEN]"
    )
    .replace(
      /((?:password|passwd|secret|token)["':=\s]+)([^\s"',}]+)/gi,
      "$1[REDACTED]"
    )

  for (const secret of extraSecrets) {
    const trimmed = secret?.trim()
    if (trimmed && trimmed.length >= 6) {
      out = out.split(trimmed).join("[REDACTED_SECRET]")
    }
  }
  return out
}

export class RotatingRunnerLogger {
  private readonly logFile: string
  private readonly maxBytes: number
  private readonly maxFiles: number
  private readonly extraSecrets: string[]

  constructor(
    paths: VendorSyncPaths,
    options?: {
      maxBytes?: number
      maxFiles?: number
      extraSecrets?: string[]
    }
  ) {
    this.logFile = paths.logFile
    this.maxBytes = options?.maxBytes ?? MAX_LOG_BYTES
    this.maxFiles = Math.max(2, options?.maxFiles ?? MAX_LOG_FILES)
    this.extraSecrets = [
      ...(options?.extraSecrets ?? []),
      process.env.VENDOR_SYNC_TOKEN ?? "",
      process.env.ALRAMLAH_SYNC_TOKEN ?? "",
    ].filter((s) => s.trim().length >= 6)
  }

  private rotateIfNeeded(): void {
    if (!fs.existsSync(this.logFile)) return
    const size = fs.statSync(this.logFile).size
    if (size < this.maxBytes) return

    const oldest = `${this.logFile}.${this.maxFiles - 1}`
    if (fs.existsSync(oldest)) {
      fs.unlinkSync(oldest)
    }
    for (let i = this.maxFiles - 2; i >= 1; i -= 1) {
      const src = `${this.logFile}.${i}`
      const dst = `${this.logFile}.${i + 1}`
      if (fs.existsSync(src)) {
        fs.renameSync(src, dst)
      }
    }
    fs.renameSync(this.logFile, `${this.logFile}.1`)
  }

  public log(
    level: "info" | "warn" | "error",
    event: string,
    message: string,
    context?: Record<string, unknown>
  ): void {
    try {
      fs.mkdirSync(path.dirname(this.logFile), { recursive: true })
      this.rotateIfNeeded()
      const safeContext = context
        ? (redactPii(context) as Record<string, unknown>)
        : undefined
      const rawLine = JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        event,
        message: scrubRunnerSecrets(message, this.extraSecrets),
        ...(safeContext ? { context: safeContext } : {}),
      })
      const cleanLine = scrubRunnerSecrets(rawLine, this.extraSecrets)
      fs.appendFileSync(this.logFile, `${cleanLine}\n`, "utf8")
    } catch {
      // Never crash sync execution on local log I/O issues
    }
  }
}
