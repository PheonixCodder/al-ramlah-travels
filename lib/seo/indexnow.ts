import { logger } from "@/lib/logger"
import { CANONICAL_ORIGIN } from "./metadata"

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow"
const INDEXNOW_MAX_URLS = 100
const INDEXNOW_DEFAULT_TIMEOUT_MS = 3000

const APEX_URL = new URL(CANONICAL_ORIGIN)

export type IndexNowEnv = Readonly<Record<string, string | undefined>>

export interface NotifyIndexNowOptions {
  fetchImpl?: typeof fetch
  env?: IndexNowEnv
  timeoutMs?: number
}

export interface NotifyIndexNowResult {
  submitted: boolean
  count: number
  status?: number
}

/**
 * Gates runtime IndexNow submissions strictly to production deployments with a configured key
 * so local development, preview builds, and hermetic tests never ping external search engines (`CONST-SEC-08`).
 */
export function isIndexNowEnabled(env: IndexNowEnv = process.env): boolean {
  return (
    env.NODE_ENV === "production" &&
    (!env.VERCEL || env.VERCEL_ENV === "production") &&
    Boolean(env.INDEXNOW_KEY?.trim())
  )
}

function hasDynamicRouteBrackets(pathname: string): boolean {
  if (pathname.includes("[") || pathname.includes("]")) {
    return true
  }
  try {
    const decoded = decodeURIComponent(pathname)
    return decoded.includes("[") || decoded.includes("]")
  } catch {
    return false
  }
}

/**
 * Resolves relative paths and apex URLs against `CANONICAL_ORIGIN`, rejecting non-apex hosts,
 * `/sitemap.xml`, and dynamic template routes (`[slug]`), stripping query/hash, deduplicating,
 * and capping the batch at `100` URLs.
 */
export function normalizeIndexNowUrls(
  pathsOrUrls: readonly string[]
): string[] {
  const uniqueUrls = new Set<string>()

  for (const entry of pathsOrUrls) {
    if (uniqueUrls.size >= INDEXNOW_MAX_URLS) {
      break
    }

    const trimmed = typeof entry === "string" ? entry.trim() : ""
    if (!trimmed) {
      continue
    }

    let parsed: URL
    try {
      parsed = new URL(trimmed, APEX_URL)
    } catch {
      continue
    }

    if (parsed.origin !== APEX_URL.origin) {
      continue
    }

    const rawPathname = parsed.pathname || "/"
    if (hasDynamicRouteBrackets(rawPathname)) {
      continue
    }

    const cleanPathname =
      rawPathname === "/" ? "/" : rawPathname.replace(/\/+$/, "") || "/"

    if (cleanPathname.toLowerCase() === "/sitemap.xml") {
      continue
    }

    const canonicalUrl =
      cleanPathname === "/"
        ? CANONICAL_ORIGIN
        : `${CANONICAL_ORIGIN}${cleanPathname}`

    uniqueUrls.add(canonicalUrl)
  }

  return Array.from(uniqueUrls)
}

function safeLogWarning(
  message: string,
  context: Record<string, unknown>
): void {
  try {
    logger.warn(message, context)
  } catch {
    // Silent fallback when structured logger is unavailable
  }
}

/**
 * Submits changed public apex URLs to IndexNow (`api.indexnow.org`) with a bounded abort timeout.
 * Never throws to callers and performs zero network calls when disabled or given no valid URLs.
 */
export async function notifyIndexNow(
  pathsOrUrls: readonly string[],
  options?: NotifyIndexNowOptions
): Promise<NotifyIndexNowResult> {
  const env = options?.env ?? process.env
  if (!isIndexNowEnabled(env)) {
    return { submitted: false, count: 0 }
  }

  const urlList = normalizeIndexNowUrls(pathsOrUrls)
  if (urlList.length === 0) {
    return { submitted: false, count: 0 }
  }

  const key = env.INDEXNOW_KEY?.trim() ?? ""
  if (!key) {
    return { submitted: false, count: 0 }
  }

  const fetchImpl = options?.fetchImpl ?? globalThis.fetch
  if (typeof fetchImpl !== "function") {
    return { submitted: false, count: 0 }
  }

  const timeoutMs =
    typeof options?.timeoutMs === "number" &&
    Number.isFinite(options.timeoutMs) &&
    options.timeoutMs > 0
      ? options.timeoutMs
      : INDEXNOW_DEFAULT_TIMEOUT_MS

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  ;(timer as ReturnType<typeof setTimeout> & { unref?: () => void }).unref?.()

  let abortListener: (() => void) | undefined
  const timeoutPromise = new Promise<never>((_, reject) => {
    abortListener = () => {
      reject(new Error(`IndexNow request timed out after ${timeoutMs}ms`))
    }
    if (controller.signal.aborted) {
      abortListener()
      return
    }
    controller.signal.addEventListener("abort", abortListener, { once: true })
  })

  try {
    const payload = {
      host: APEX_URL.hostname,
      key,
      keyLocation: `${CANONICAL_ORIGIN}/${key}.txt`,
      urlList,
    }

    const fetchPromise = Promise.resolve().then(() =>
      fetchImpl(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
    )
    // Prevent unhandled rejection if timeout settles the race before fetch rejects
    fetchPromise.catch(() => undefined)

    const response = await Promise.race([fetchPromise, timeoutPromise])

    if (!response.ok) {
      safeLogWarning("IndexNow submission returned non-OK status", {
        status: response.status,
        urlCount: urlList.length,
      })
      return {
        submitted: false,
        count: 0,
        status: response.status,
      }
    }

    return {
      submitted: true,
      count: urlList.length,
      status: response.status,
    }
  } catch (err) {
    safeLogWarning("IndexNow submission failed", {
      urlCount: urlList.length,
      error: err,
    })
    return { submitted: false, count: 0 }
  } finally {
    clearTimeout(timer)
    if (abortListener) {
      controller.signal.removeEventListener("abort", abortListener)
    }
  }
}
