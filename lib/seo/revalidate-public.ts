import { revalidatePath, revalidateTag } from "next/cache"
import { after } from "next/server"
import { PUBLIC_CACHE_TAGS } from "./cache-tags"
import { normalizeIndexNowUrls, notifyIndexNow } from "./indexnow"

export { PUBLIC_CACHE_TAGS }

export const PUBLIC_SEO_PATHS = [
  "/",
  "/umrah-packages",
  "/umrah-packages/from-lahore",
  "/umrah-packages/from-karachi",
  "/umrah-packages/from-islamabad",
  "/ramadan-umrah-2027",
  "/group-tickets",
  "/hajj-2027",
  "/umrah-visa",
  "/hotels/makkah",
  "/hotels/madinah",
  "/ziyarat",
  "/ziyarat/makkah",
  "/ziyarat/madinah",
  "/about",
  "/contact",
  "/faq",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/cancellation-charges",
  "/chargeback-policy",
  "/sitemap.xml",
] as const

export type PublicSeoPath = (typeof PUBLIC_SEO_PATHS)[number]

const ADDITIONAL_REVALIDATED_HUBS = [
  "/custom-umrah",
  "/umrah-packages",
  "/group-tickets",
  "/umrah-packages/from-multan",
  "/umrah-packages/from-sialkot",
  "/umrah-packages/from-faisalabad",
  "/umrah-packages/from-peshawar",
  "/umrah-packages/from-quetta",
] as const

function clearGlobalFlightMatrixCache(): void {
  const g = globalThis as {
    __alRamlahFlightMatrixCache?: unknown
    __alRamlahFlightMatrixBuildPromise?: unknown
    __alRamlahSinglePackageCache?: unknown
  }
  g.__alRamlahFlightMatrixCache = undefined
  g.__alRamlahFlightMatrixBuildPromise = undefined
  g.__alRamlahSinglePackageCache = undefined
}

/**
 * Revalidates all public SEO hubs, city/guide spokes, `/sitemap.xml`, and optional package slugs
 * when catalog, group departure, CMS, flyer, or agency settings records mutate (`SEO-007`, `S01-005`).
 * Wrapped in `try/catch` so direct Server Action test invocations outside Next.js request stores never throw.
 */
export function revalidatePublicSeoPaths(
  extraPathsOrSlugs?: ReadonlyArray<string | null | undefined>
): void {
  clearGlobalFlightMatrixCache()

  const uniquePaths = new Set<string>([
    ...PUBLIC_SEO_PATHS,
    ...ADDITIONAL_REVALIDATED_HUBS,
  ])

  if (extraPathsOrSlugs) {
    for (const raw of extraPathsOrSlugs) {
      const trimmed = (raw ?? "").trim()
      if (!trimmed) continue
      if (trimmed.startsWith("/")) {
        uniquePaths.add(trimmed)
      } else {
        uniquePaths.add(`/umrah-packages/${trimmed}`)
      }
    }
  }

  for (const targetPath of uniquePaths) {
    try {
      revalidatePath(targetPath)
    } catch {
      // Safe no-op outside Next.js incremental cache runtime (e.g. unit/integration tests)
    }
  }

  for (const pattern of [
    "/umrah-packages/[slug]",
    "/group-tickets/[route]",
    "/umrah-packages/from-[city]",
  ]) {
    try {
      revalidatePath(pattern, "page")
    } catch {
      // Safe no-op outside Next.js incremental cache runtime
    }
  }

  for (const tag of Object.values(PUBLIC_CACHE_TAGS)) {
    try {
      revalidateTag(tag, "max")
    } catch {
      // Safe no-op outside Next.js incremental cache runtime (e.g. unit/integration tests)
    }
  }

  const candidatePaths = normalizeIndexNowUrls(Array.from(uniquePaths))
  if (candidatePaths.length > 0) {
    try {
      after(() => notifyIndexNow(candidatePaths))
    } catch {
      // Safe no-op outside Next.js request scope (e.g. Vitest or CLI scripts)
    }
  }
}
