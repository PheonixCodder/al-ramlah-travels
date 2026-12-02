import type { MetadataRoute } from "next"
import { eq, sql } from "drizzle-orm"
import { db } from "@/db"
import * as schema from "@/db/schema"
import { getPopularPublicTicketCorridors } from "@/lib/seo/corridor-queries"
import { CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import {
  ALL_PAKISTAN_GATEWAY_CITIES,
  ALL_PAKISTAN_GATEWAY_CITY_SLUGS,
} from "@/lib/seo/slugs"

export const revalidate = 3600

const FALLBACK_LAST_MODIFIED = new Date("2026-11-15T00:00:00.000Z")

/**
 * Vendor-synced daily flight-date packages use ephemeral slugs ending in
 * `-YYYY-MM-DD-<hexhash>` (e.g. `14-day-umrah-lahore-sv-733-2026-12-07-60a313`).
 * Excluding them from `sitemap.xml` protects crawl budget on new domains so
 * search engines focus on evergreen hubs, city gateways, corridors, guides,
 * and curated packages.
 */
const EPHEMERAL_DATE_HASH_SLUG_RE = /-20\d{2}-\d{2}-\d{2}-[0-9a-f]{4,}$/i

export function isEphemeralDateHashPackageSlug(slug: string): boolean {
  return EPHEMERAL_DATE_HASH_SLUG_RE.test(slug.trim())
}

interface SitemapFreshnessSnapshot {
  agencyUpdatedAt: Date
  umrahUpdatedAt: Date
  groupTicketsUpdatedAt: Date
  hajjUpdatedAt: Date
  visaUpdatedAt: Date
  makkahHotelsUpdatedAt: Date
  madinahHotelsUpdatedAt: Date
  ziyaratUpdatedAt: Date
  faqUpdatedAt: Date
  activePackages: Array<{
    slug: string
    lastModified: Date
  }>
}

function toSafeDate(candidate: unknown, fallback: Date): Date {
  if (candidate instanceof Date && !Number.isNaN(candidate.getTime())) {
    return candidate
  }
  if (typeof candidate === "string" || typeof candidate === "number") {
    const parsed = new Date(candidate)
    if (!Number.isNaN(parsed.getTime())) {
      return parsed
    }
  }
  return fallback
}

function maxDate(...dates: Date[]): Date {
  let latest = FALLBACK_LAST_MODIFIED
  for (const d of dates) {
    if (d.getTime() > latest.getTime()) {
      latest = d
    }
  }
  return latest
}

async function loadSitemapFreshness(): Promise<SitemapFreshnessSnapshot> {
  try {
    const [
      agencyRows,
      groupTicketsMaxRows,
      hajjMaxRows,
      visaMaxRows,
      hotelMaxRows,
      ziyaratMaxRows,
      faqMaxRows,
      pkgRows,
      depMaxRows,
    ] = await Promise.all([
      db
        .select({ updatedAt: schema.agencySettings.updatedAt })
        .from(schema.agencySettings)
        .where(eq(schema.agencySettings.id, "default"))
        .limit(1),
      db
        .select({
          latest: sql<Date | null>`MAX(${schema.groupTickets.updatedAt})`,
        })
        .from(schema.groupTickets)
        .where(eq(schema.groupTickets.isActive, true)),
      db
        .select({
          latest: sql<Date | null>`MAX(${schema.hajjPackages.updatedAt})`,
        })
        .from(schema.hajjPackages)
        .where(eq(schema.hajjPackages.isActive, true)),
      db
        .select({
          latest: sql<Date | null>`MAX(${schema.visaRates.updatedAt})`,
        })
        .from(schema.visaRates),
      db
        .select({
          city: schema.hotels.city,
          latest: sql<Date | null>`MAX(${schema.hotels.updatedAt})`,
        })
        .from(schema.hotels)
        .where(eq(schema.hotels.isActive, true))
        .groupBy(schema.hotels.city),
      db
        .select({
          latest: sql<Date | null>`MAX(${schema.ziyaratPlaces.updatedAt})`,
        })
        .from(schema.ziyaratPlaces)
        .where(eq(schema.ziyaratPlaces.isActive, true)),
      db
        .select({
          latest: sql<Date | null>`MAX(${schema.faqs.updatedAt})`,
        })
        .from(schema.faqs)
        .where(eq(schema.faqs.isActive, true)),
      db
        .select({
          id: schema.groupPackages.id,
          slug: schema.groupPackages.slug,
          updatedAt: schema.groupPackages.updatedAt,
        })
        .from(schema.groupPackages)
        .where(eq(schema.groupPackages.isActive, true)),
      db
        .select({
          packageId: schema.groupDepartures.packageId,
          latest: sql<Date | null>`MAX(${schema.groupDepartures.updatedAt})`,
        })
        .from(schema.groupDepartures)
        .groupBy(schema.groupDepartures.packageId),
    ])

    const depMaxByPkg = new Map<string, Date>()
    for (const row of depMaxRows) {
      depMaxByPkg.set(
        row.packageId,
        toSafeDate(row.latest, FALLBACK_LAST_MODIFIED)
      )
    }

    const activePackages = pkgRows
      .filter((pkg) => {
        const trimmed = pkg.slug?.trim()
        return Boolean(trimmed) && !isEphemeralDateHashPackageSlug(trimmed)
      })
      .map((pkg) => {
        const pkgDate = toSafeDate(pkg.updatedAt, FALLBACK_LAST_MODIFIED)
        const depDate = depMaxByPkg.get(pkg.id) ?? FALLBACK_LAST_MODIFIED
        return {
          slug: pkg.slug.trim(),
          lastModified: maxDate(pkgDate, depDate),
        }
      })

    const makkahHotelRow = hotelMaxRows.find((r) => r.city === "makkah")
    const madinahHotelRow = hotelMaxRows.find((r) => r.city === "madinah")

    const agencyUpdatedAt = toSafeDate(
      agencyRows[0]?.updatedAt,
      FALLBACK_LAST_MODIFIED
    )
    const umrahUpdatedAt =
      activePackages.length > 0
        ? maxDate(...activePackages.map((p) => p.lastModified))
        : agencyUpdatedAt

    return {
      agencyUpdatedAt,
      umrahUpdatedAt,
      groupTicketsUpdatedAt: toSafeDate(
        groupTicketsMaxRows[0]?.latest,
        agencyUpdatedAt
      ),
      hajjUpdatedAt: toSafeDate(hajjMaxRows[0]?.latest, agencyUpdatedAt),
      visaUpdatedAt: toSafeDate(visaMaxRows[0]?.latest, agencyUpdatedAt),
      makkahHotelsUpdatedAt: toSafeDate(
        makkahHotelRow?.latest,
        agencyUpdatedAt
      ),
      madinahHotelsUpdatedAt: toSafeDate(
        madinahHotelRow?.latest,
        agencyUpdatedAt
      ),
      ziyaratUpdatedAt: toSafeDate(ziyaratMaxRows[0]?.latest, agencyUpdatedAt),
      faqUpdatedAt: toSafeDate(faqMaxRows[0]?.latest, agencyUpdatedAt),
      activePackages,
    }
  } catch {
    return {
      agencyUpdatedAt: FALLBACK_LAST_MODIFIED,
      umrahUpdatedAt: FALLBACK_LAST_MODIFIED,
      groupTicketsUpdatedAt: FALLBACK_LAST_MODIFIED,
      hajjUpdatedAt: FALLBACK_LAST_MODIFIED,
      visaUpdatedAt: FALLBACK_LAST_MODIFIED,
      makkahHotelsUpdatedAt: FALLBACK_LAST_MODIFIED,
      madinahHotelsUpdatedAt: FALLBACK_LAST_MODIFIED,
      ziyaratUpdatedAt: FALLBACK_LAST_MODIFIED,
      faqUpdatedAt: FALLBACK_LAST_MODIFIED,
      activePackages: [],
    }
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [snap, corridors] = await Promise.all([
    loadSitemapFreshness(),
    getPopularPublicTicketCorridors(100).catch(() => []),
  ])

  const homeLastMod = maxDate(
    snap.agencyUpdatedAt,
    snap.umrahUpdatedAt,
    snap.groupTicketsUpdatedAt,
    snap.hajjUpdatedAt,
    snap.visaUpdatedAt
  )

  const gatewayEntries: MetadataRoute.Sitemap =
    ALL_PAKISTAN_GATEWAY_CITY_SLUGS.map((citySlug) => ({
      url: `${CANONICAL_ORIGIN}/umrah-packages/${ALL_PAKISTAN_GATEWAY_CITIES[citySlug].routeSegment}`,
      lastModified: snap.umrahUpdatedAt,
      changeFrequency: "daily",
      priority: 0.9,
    }))

  const staticAndHubEntries: MetadataRoute.Sitemap = [
    {
      url: CANONICAL_ORIGIN,
      lastModified: homeLastMod,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${CANONICAL_ORIGIN}/umrah-packages`,
      lastModified: snap.umrahUpdatedAt,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${CANONICAL_ORIGIN}/ramadan-umrah-2027`,
      lastModified: snap.umrahUpdatedAt,
      changeFrequency: "daily",
      priority: 0.92,
    },
    {
      url: `${CANONICAL_ORIGIN}/custom-umrah`,
      lastModified: snap.umrahUpdatedAt,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...gatewayEntries,
    {
      url: `${CANONICAL_ORIGIN}/group-tickets`,
      lastModified: snap.groupTicketsUpdatedAt,
      changeFrequency: "daily",
      priority: 0.92,
    },
    {
      url: `${CANONICAL_ORIGIN}/hajj-2027`,
      lastModified: snap.hajjUpdatedAt,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${CANONICAL_ORIGIN}/umrah-visa`,
      lastModified: snap.visaUpdatedAt,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${CANONICAL_ORIGIN}/hotels/makkah`,
      lastModified: snap.makkahHotelsUpdatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${CANONICAL_ORIGIN}/hotels/madinah`,
      lastModified: snap.madinahHotelsUpdatedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${CANONICAL_ORIGIN}/ziyarat`,
      lastModified: snap.ziyaratUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${CANONICAL_ORIGIN}/ziyarat/makkah`,
      lastModified: snap.ziyaratUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${CANONICAL_ORIGIN}/ziyarat/madinah`,
      lastModified: snap.ziyaratUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${CANONICAL_ORIGIN}/about`,
      lastModified: snap.agencyUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${CANONICAL_ORIGIN}/contact`,
      lastModified: snap.agencyUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${CANONICAL_ORIGIN}/faq`,
      lastModified: snap.faqUpdatedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${CANONICAL_ORIGIN}/privacy`,
      lastModified: snap.agencyUpdatedAt,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${CANONICAL_ORIGIN}/terms`,
      lastModified: snap.agencyUpdatedAt,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${CANONICAL_ORIGIN}/refund-policy`,
      lastModified: snap.agencyUpdatedAt,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${CANONICAL_ORIGIN}/cancellation-charges`,
      lastModified: snap.agencyUpdatedAt,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${CANONICAL_ORIGIN}/chargeback-policy`,
      lastModified: snap.agencyUpdatedAt,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ]

  const packageEntries: MetadataRoute.Sitemap = snap.activePackages.map(
    (pkg) => ({
      url: `${CANONICAL_ORIGIN}/umrah-packages/${encodeURIComponent(pkg.slug)}`,
      lastModified: pkg.lastModified,
      changeFrequency: "daily",
      priority: 0.85,
    })
  )

  const corridorEntries: MetadataRoute.Sitemap = corridors.map((corridor) => ({
    url: `${CANONICAL_ORIGIN}/group-tickets/${encodeURIComponent(corridor.routeSlug)}`,
    lastModified: snap.groupTicketsUpdatedAt,
    changeFrequency: "daily",
    priority: 0.86,
  }))

  return [...staticAndHubEntries, ...packageEntries, ...corridorEntries]
}
