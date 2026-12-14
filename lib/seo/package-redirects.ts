import { cache } from "react"
import { and, asc, desc, eq, inArray, isNull, or } from "drizzle-orm"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { createPublicCachedLoader } from "@/lib/cache/safe-unstable-cache"
import { PUBLIC_CACHE_TAGS } from "@/lib/seo/cache-tags"
import {
  ALL_PAKISTAN_GATEWAY_CITY_SLUGS,
  isEphemeralDateHashPackageSlug,
  resolveAnyPakistanGatewayCity,
  type PakistanGatewayCitySlug,
} from "@/lib/seo/slugs"

export { isEphemeralDateHashPackageSlug }

const DURATION_BUCKET_TO_FACET_SLUG: Readonly<Record<string, string>> = {
  "7d": "7-days",
  "10d": "10-days",
  "15d": "15-days",
  "21d": "21-days",
  "28d": "28-days",
}

const DURATION_FACET_BOUNDS: Readonly<
  Record<string, { readonly minDays: number; readonly maxDays: number }>
> = {
  "7-days": { minDays: 5, maxDays: 8 },
  "10-days": { minDays: 9, maxDays: 12 },
  "15-days": { minDays: 13, maxDays: 16 },
  "21-days": { minDays: 19, maxDays: 23 },
  "28-days": { minDays: 25, maxDays: 30 },
}

const TIER_1_EVERGREEN_GATEWAY_SLUGS: ReadonlySet<PakistanGatewayCitySlug> =
  new Set<PakistanGatewayCitySlug>(["lahore", "karachi", "islamabad"])

function toSafeDate(value: Date | string | null | undefined): Date {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? new Date(0) : value
  }
  if (typeof value === "string") {
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed
  }
  return new Date(0)
}

export function bucketUmrahDurationDays(durationDays: number): string {
  const days = Math.round(durationDays)
  if (days >= 5 && days <= 8) return "7d"
  if (days >= 9 && days <= 12) return "10d"
  if (days >= 13 && days <= 16) return "15d"
  if (days >= 19 && days <= 23) return "21d"
  if (days >= 25 && days <= 30) return "28d"
  return `${days}d`
}

export function resolveEvergreenSpokeForExpiredPackage(
  primaryGatewayCitySlug: string | null | undefined,
  durationDays?: number | null,
  options?: { allowDurationFacet?: boolean }
): string {
  const cleanCity = (primaryGatewayCitySlug ?? "").trim().toLowerCase()
  if (!cleanCity) {
    return "/umrah-packages"
  }
  if (
    options?.allowDurationFacet !== false &&
    typeof durationDays === "number" &&
    Number.isFinite(durationDays) &&
    durationDays > 0
  ) {
    const bucket = bucketUmrahDurationDays(durationDays)
    const facetSlug = DURATION_BUCKET_TO_FACET_SLUG[bucket]
    if (facetSlug) {
      return `/umrah-packages/from-${cleanCity}/${facetSlug}`
    }
  }
  return `/umrah-packages/from-${cleanCity}`
}

/**
 * Resolves the evergreen `308` redirect target for an expired or inactive Umrah package,
 * verifying via `getPublicUmrahMatrixSnapshot()` that Tier-2 city duration facets have >= 1 active flight
 * so expired Tier-2 packages never `308` redirect onto `noindex` duration pages (`E-063`).
 */
export async function resolveEvergreenSpokeWithMatrixCheck(
  primaryGatewayCitySlug: string | null | undefined,
  durationDays?: number | null
): Promise<string> {
  const cleanCity = (primaryGatewayCitySlug ?? "").trim().toLowerCase()
  if (!cleanCity) {
    return "/umrah-packages"
  }

  const gateway = resolveAnyPakistanGatewayCity(cleanCity)
  if (!gateway) {
    return resolveEvergreenSpokeForExpiredPackage(cleanCity, durationDays)
  }

  if (TIER_1_EVERGREEN_GATEWAY_SLUGS.has(gateway.slug)) {
    return resolveEvergreenSpokeForExpiredPackage(gateway.slug, durationDays)
  }

  if (
    typeof durationDays === "number" &&
    Number.isFinite(durationDays) &&
    durationDays > 0
  ) {
    const bucket = bucketUmrahDurationDays(durationDays)
    const facetSlug = DURATION_BUCKET_TO_FACET_SLUG[bucket]
    const bounds = facetSlug ? DURATION_FACET_BOUNDS[facetSlug] : undefined
    if (facetSlug && bounds) {
      try {
        const { getPublicUmrahMatrixSnapshot } = await import(
          "@/lib/umrah/flight-matrix-engine"
        )
        const snapshot = await getPublicUmrahMatrixSnapshot()
        const hasActiveFlight = snapshot.flights.some(
          (flight) =>
            flight.gatewayCode === gateway.airportCode &&
            flight.durationDays >= bounds.minDays &&
            flight.durationDays <= bounds.maxDays
        )
        if (!hasActiveFlight) {
          return `/umrah-packages/from-${gateway.slug}`
        }
      } catch {
        return `/umrah-packages/from-${gateway.slug}`
      }
    }
  }

  return resolveEvergreenSpokeForExpiredPackage(gateway.slug, durationDays)
}

export function inferGatewayCitySlugFromPackage(
  primaryAirportCode: string | null | undefined,
  slug: string
): string | null {
  if (primaryAirportCode) {
    const resolved = resolveAnyPakistanGatewayCity(primaryAirportCode)
    if (resolved) return resolved.slug
  }
  const lowerSlug = slug.trim().toLowerCase()
  for (const citySlug of ALL_PAKISTAN_GATEWAY_CITY_SLUGS) {
    if (
      lowerSlug.includes(`-${citySlug}-`) ||
      lowerSlug.endsWith(`-${citySlug}`) ||
      lowerSlug.startsWith(`${citySlug}-`)
    ) {
      return citySlug
    }
  }
  return null
}

export interface UnmatchedPackageRedirectMatch {
  targetPath?: string
  gatewayCitySlug: string | null
  durationDays: number | null
}

const RETIRED_LEGACY_PACKAGE_REDIRECTS: Readonly<Record<string, string>> = {
  "classic-silver-14-day-family-umrah": "/umrah-packages",
  "economy-bronze-21-day-long-stay": "/umrah-packages",
}

const LEADING_PACKAGE_DURATION_RE = /^(\d{1,2})-days?-/i

/**
 * Resolves a fallback `308` redirect descriptor from an unmatched or purged package slug
 * (`Spec 0051` `AC-1`). Maps retired demo slugs to `/umrah-packages`, extracts city and
 * duration from purged ephemeral date-hash / flexible / scheduled slugs, and returns `null`
 * for unknown non-ephemeral slugs so genuine 404s remain `404 Not Found`.
 */
export function resolveRedirectFromUnmatchedPackageSlug(
  slug: string
): UnmatchedPackageRedirectMatch | null {
  const cleanSlug = (slug || "").trim().toLowerCase()
  if (!cleanSlug) return null

  const retiredTarget = RETIRED_LEGACY_PACKAGE_REDIRECTS[cleanSlug]
  if (retiredTarget) {
    return {
      targetPath: retiredTarget,
      gatewayCitySlug: null,
      durationDays: null,
    }
  }

  if (!isEphemeralDateHashPackageSlug(cleanSlug)) {
    return null
  }

  const durationMatch = LEADING_PACKAGE_DURATION_RE.exec(cleanSlug)
  const parsedDuration = durationMatch ? Number(durationMatch[1]) : NaN
  const durationDays =
    Number.isFinite(parsedDuration) &&
    parsedDuration >= 4 &&
    parsedDuration <= 35
      ? parsedDuration
      : null

  const gatewayCitySlug = inferGatewayCitySlugFromPackage(null, cleanSlug)
  if (gatewayCitySlug === null && durationDays === null) {
    return {
      targetPath: "/umrah-packages",
      gatewayCitySlug: null,
      durationDays: null,
    }
  }

  return {
    gatewayCitySlug,
    durationDays,
  }
}

export interface CanonicalSitemapPackageEntry {
  slug: string
  lastModified: Date
}

async function fetchCanonicalIndexablePackagesRaw(): Promise<
  Array<{ slug: string; lastModified: string }>
> {
  const pkgRows = await db
    .select({
      id: schema.groupPackages.id,
      slug: schema.groupPackages.slug,
      updatedAt: schema.groupPackages.updatedAt,
    })
    .from(schema.groupPackages)
    .where(
      and(
        eq(schema.groupPackages.isActive, true),
        or(
          isNull(schema.groupPackages.supplierId),
          eq(schema.groupPackages.isCuratedInStudio, true)
        )
      )
    )
    .orderBy(
      desc(schema.groupPackages.isFeatured),
      asc(schema.groupPackages.sortOrder)
    )

  const curatedNonEphemeral = pkgRows.filter(
    (row) =>
      row.slug.trim().length > 0 && !isEphemeralDateHashPackageSlug(row.slug)
  )

  if (curatedNonEphemeral.length === 0) {
    return []
  }

  const latestByPkgId = new Map<string, number>()
  for (const row of curatedNonEphemeral) {
    latestByPkgId.set(row.id, toSafeDate(row.updatedAt).getTime())
  }

  try {
    const depRows = await db
      .select({
        packageId: schema.groupDepartures.packageId,
        updatedAt: schema.groupDepartures.updatedAt,
      })
      .from(schema.groupDepartures)
      .where(
        inArray(
          schema.groupDepartures.packageId,
          curatedNonEphemeral.map((r) => r.id)
        )
      )
    for (const dep of depRows) {
      const ts = toSafeDate(dep.updatedAt).getTime()
      const prev = latestByPkgId.get(dep.packageId) ?? 0
      if (ts > prev) {
        latestByPkgId.set(dep.packageId, ts)
      }
    }
  } catch {
    // Graceful fallback to package updatedAt when departures are unavailable
  }

  return curatedNonEphemeral.map((row) => ({
    slug: row.slug.trim(),
    lastModified: new Date(
      latestByPkgId.get(row.id) || toSafeDate(row.updatedAt).getTime()
    ).toISOString(),
  }))
}

const loadCanonicalIndexablePackagesCached = createPublicCachedLoader(
  fetchCanonicalIndexablePackagesRaw,
  ["public-canonical-indexable-packages-v2"],
  {
    revalidate: 1800,
    tags: [PUBLIC_CACHE_TAGS.packages],
  }
)

/**
 * Returns curated & manual non-ephemeral Umrah package slugs safe for `sitemap.xml` (`E-053`).
 * Filters strictly to `isActive = true AND (supplierId IS NULL OR isCuratedInStudio = true)`
 * and excludes all ephemeral date/flexible/scheduled hash slugs.
 */
export const selectCanonicalIndexablePackages = cache(
  async (): Promise<CanonicalSitemapPackageEntry[]> => {
    try {
      const rows = await loadCanonicalIndexablePackagesCached()
      return rows.map((row) => ({
        slug: row.slug,
        lastModified: toSafeDate(row.lastModified),
      }))
    } catch {
      try {
        const rows = await fetchCanonicalIndexablePackagesRaw()
        return rows.map((row) => ({
          slug: row.slug,
          lastModified: toSafeDate(row.lastModified),
        }))
      } catch {
        return []
      }
    }
  }
)

/**
 * Resolves a permanent `308` evergreen redirect target for deactivated (`isActive = false`)
 * vendor-synced or ephemeral date-hash Umrah packages (`Spec 0046` `E-052` / `E-004` / `E-063`).
 * Returns `null` when the slug does not exist or is a manually retired non-vendor/non-ephemeral route.
 */
export const getInactiveUmrahPackageRedirectBySlug = cache(
  async (slug: string): Promise<string | null> => {
    const cleanSlug = (slug || "").trim().toLowerCase()
    if (!cleanSlug) return null

    const resolveFallbackRedirect = async (): Promise<string | null> => {
      const fallback = resolveRedirectFromUnmatchedPackageSlug(cleanSlug)
      if (!fallback) return null
      if (fallback.targetPath) {
        return fallback.targetPath
      }
      return await resolveEvergreenSpokeWithMatrixCheck(
        fallback.gatewayCitySlug,
        fallback.durationDays
      )
    }

    try {
      const [pkgRow] = await db
        .select({
          id: schema.groupPackages.id,
          slug: schema.groupPackages.slug,
          durationDays: schema.groupPackages.durationDays,
          supplierId: schema.groupPackages.supplierId,
        })
        .from(schema.groupPackages)
        .where(
          and(
            eq(schema.groupPackages.slug, cleanSlug),
            eq(schema.groupPackages.isActive, false)
          )
        )
        .limit(1)

      if (!pkgRow) {
        return await resolveFallbackRedirect()
      }

      const retiredTarget = RETIRED_LEGACY_PACKAGE_REDIRECTS[cleanSlug]
      if (retiredTarget) {
        return retiredTarget
      }

      const isVendorOrEphemeral =
        pkgRow.supplierId !== null ||
        isEphemeralDateHashPackageSlug(pkgRow.slug)
      if (!isVendorOrEphemeral) {
        return null
      }

      const [depRow] = await db
        .select({
          airportCode: schema.departureCities.airportCode,
        })
        .from(schema.groupDepartures)
        .leftJoin(
          schema.departureCities,
          eq(schema.groupDepartures.departureCityId, schema.departureCities.id)
        )
        .where(eq(schema.groupDepartures.packageId, pkgRow.id))
        .orderBy(asc(schema.groupDepartures.departureDate))
        .limit(1)

      const primaryGatewayCitySlug = inferGatewayCitySlugFromPackage(
        depRow?.airportCode ?? null,
        pkgRow.slug
      )

      return await resolveEvergreenSpokeWithMatrixCheck(
        primaryGatewayCitySlug,
        pkgRow.durationDays
      )
    } catch {
      if (!isEphemeralDateHashPackageSlug(cleanSlug)) {
        return null
      }
      return await resolveFallbackRedirect()
    }
  }
)
