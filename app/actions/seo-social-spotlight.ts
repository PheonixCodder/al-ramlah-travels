"use server"

import { and, asc, eq, gte, ne } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/db"
import {
  airlines,
  departureCities,
  groupDepartures,
  groupPackages,
} from "@/db/schema"
import { requireAdmin } from "@/lib/auth-guard"
import {
  buildSeoSpotlightCandidates,
  SOCIAL_KNOWLEDGE_GRAPH_CHECKLIST,
  type SeoSpotlightCandidate,
  type SeoSpotlightCatalogSummaryInput,
  type SeoSpotlightPresetId,
  type SocialKnowledgeGraphChecklistItem,
} from "@/lib/social/seo-social-spotlight"

const getSeoSocialSpotlightInputSchema = z.object({}).optional()

function getTodayPktIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}

function formatYearMonthLabelAndSlug(yearMonth: string): {
  label: string
  slug: string
} {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth.trim())
  if (!match) {
    const now = new Date()
    const label = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Karachi",
      month: "long",
      year: "numeric",
    }).format(now)
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    return { label, slug }
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const anchor = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0))
  const label = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    month: "long",
    year: "numeric",
  }).format(anchor)
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  return { label, slug }
}

function resolveRetailFloorPkr(params: {
  quadOverride?: number | null
  quadBase: number
  sharingOverride?: number | null
  sharingBase: number
  quintOverride?: number | null
  quintBase: number
  tripleOverride?: number | null
  tripleBase: number
  doubleOverride?: number | null
  doubleBase: number
}): number | null {
  const quad = params.quadOverride ?? params.quadBase
  if (typeof quad === "number" && Number.isFinite(quad) && quad > 0) {
    return Math.round(quad)
  }
  const candidates = [
    params.sharingOverride ?? params.sharingBase,
    params.quintOverride ?? params.quintBase,
    params.tripleOverride ?? params.tripleBase,
    params.doubleOverride ?? params.doubleBase,
  ].filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0)

  if (candidates.length === 0) {
    return null
  }
  return Math.round(Math.min(...candidates))
}

interface RetailPackageSnapshot {
  id: string
  slug: string
  title: string
  durationDays: number
  airlineId: string | null
  makkahDistanceMeters: number | null
  quadPricePkr: number
  sharingPricePkr: number
  quintPricePkr: number
  triplePricePkr: number
  doublePricePkr: number
  isFeatured: boolean
}

interface RetailDepartureSnapshot {
  id: string
  packageId: string
  departureCityId: string
  departureDate: string
  totalSeats: number
  bookedSeats: number
  status: "open" | "filling_fast" | "sold_out" | "closed"
  quadPriceOverridePkr: number | null
  sharingPriceOverridePkr: number | null
  quintPriceOverridePkr: number | null
  triplePriceOverridePkr: number | null
  doublePriceOverridePkr: number | null
}

function aggregatePresetSummary(params: {
  records: ReadonlyArray<{
    pkg: RetailPackageSnapshot
    dep?: RetailDepartureSnapshot | null
  }>
  airlineNameById: ReadonlyMap<string, string>
  monthLabel: string
  canonicalSpokePath: string
}): SeoSpotlightCatalogSummaryInput {
  const packageIds = new Set<string>()
  let lowestQuadPkr: number | null = null
  let closestMakkahMeters: number | null = null
  let sampleAirlineName: string | null = null

  for (const { pkg, dep } of params.records) {
    packageIds.add(pkg.id)

    const floorPkr = resolveRetailFloorPkr({
      quadOverride: dep?.quadPriceOverridePkr,
      quadBase: pkg.quadPricePkr,
      sharingOverride: dep?.sharingPriceOverridePkr,
      sharingBase: pkg.sharingPricePkr,
      quintOverride: dep?.quintPriceOverridePkr,
      quintBase: pkg.quintPricePkr,
      tripleOverride: dep?.triplePriceOverridePkr,
      tripleBase: pkg.triplePricePkr,
      doubleOverride: dep?.doublePriceOverridePkr,
      doubleBase: pkg.doublePricePkr,
    })

    if (floorPkr !== null && (lowestQuadPkr === null || floorPkr < lowestQuadPkr)) {
      lowestQuadPkr = floorPkr
    }

    if (
      typeof pkg.makkahDistanceMeters === "number" &&
      Number.isFinite(pkg.makkahDistanceMeters) &&
      pkg.makkahDistanceMeters >= 0
    ) {
      if (
        closestMakkahMeters === null ||
        pkg.makkahDistanceMeters < closestMakkahMeters
      ) {
        closestMakkahMeters = pkg.makkahDistanceMeters
      }
    }

    if (!sampleAirlineName && pkg.airlineId) {
      sampleAirlineName = params.airlineNameById.get(pkg.airlineId) ?? null
    }
  }

  return {
    lowestQuadPkr,
    activePackagesCount: packageIds.size,
    sampleAirlineName,
    closestMakkahMeters,
    monthLabel: params.monthLabel,
    canonicalSpokePath: params.canonicalSpokePath,
  }
}

export interface GetSeoSocialSpotlightCandidatesResult {
  success: boolean
  candidates?: SeoSpotlightCandidate[]
  presets?: SeoSpotlightCandidate[]
  checklist?: readonly SocialKnowledgeGraphChecklistItem[]
  generatedAtIso?: string
  error?: string
}

/**
 * Loads live, wholesale-redacted retail Umrah package metrics for all 6 SEO Spotlight
 * presets across Google Business Profile and Core 5 social channels (`CONST-SEC-02`, `CONST-SEC-04`).
 */
export async function getSeoSocialSpotlightCandidatesAction(
  rawInput: unknown = {}
): Promise<GetSeoSocialSpotlightCandidatesResult> {
  await requireAdmin()

  const parsed = getSeoSocialSpotlightInputSchema.safeParse(rawInput ?? {})
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || "Invalid spotlight request",
    }
  }

  try {
    const todayPktIso = getTodayPktIso()

    // Strictly retail PKR & public snapshot columns only — zero wholesale *Sar or net*Pkr fields
    const [pkgRows, depRows, cityRows, airlineRows] = await Promise.all([
      db
        .select({
          id: groupPackages.id,
          slug: groupPackages.slug,
          title: groupPackages.title,
          durationDays: groupPackages.durationDays,
          airlineId: groupPackages.airlineId,
          makkahDistanceMeters: groupPackages.makkahDistanceMeters,
          quadPricePkr: groupPackages.quadPricePkr,
          sharingPricePkr: groupPackages.sharingPricePkr,
          quintPricePkr: groupPackages.quintPricePkr,
          triplePricePkr: groupPackages.triplePricePkr,
          doublePricePkr: groupPackages.doublePricePkr,
          isFeatured: groupPackages.isFeatured,
        })
        .from(groupPackages)
        .where(eq(groupPackages.isActive, true))
        .orderBy(asc(groupPackages.sortOrder)),
      db
        .select({
          id: groupDepartures.id,
          packageId: groupDepartures.packageId,
          departureCityId: groupDepartures.departureCityId,
          departureDate: groupDepartures.departureDate,
          totalSeats: groupDepartures.totalSeats,
          bookedSeats: groupDepartures.bookedSeats,
          status: groupDepartures.status,
          quadPriceOverridePkr: groupDepartures.quadPriceOverridePkr,
          sharingPriceOverridePkr: groupDepartures.sharingPriceOverridePkr,
          quintPriceOverridePkr: groupDepartures.quintPriceOverridePkr,
          triplePriceOverridePkr: groupDepartures.triplePriceOverridePkr,
          doublePriceOverridePkr: groupDepartures.doublePriceOverridePkr,
        })
        .from(groupDepartures)
        .where(
          and(
            ne(groupDepartures.status, "closed"),
            gte(groupDepartures.departureDate, todayPktIso)
          )
        )
        .orderBy(asc(groupDepartures.departureDate)),
      db
        .select({
          id: departureCities.id,
          cityName: departureCities.cityName,
          airportCode: departureCities.airportCode,
        })
        .from(departureCities),
      db
        .select({
          id: airlines.id,
          name: airlines.name,
          iataCode: airlines.iataCode,
        })
        .from(airlines),
    ])

    const pkgById = new Map(pkgRows.map((p) => [p.id, p]))
    const airlineNameById = new Map(airlineRows.map((a) => [a.id, a.name]))
    const cityCodeById = new Map(
      cityRows.map((c) => [c.id, c.airportCode.trim().toUpperCase()])
    )

    const bookableDepartures = depRows.filter(
      (dep) =>
        dep.status !== "sold_out" &&
        dep.totalSeats - dep.bookedSeats > 0 &&
        pkgById.has(dep.packageId)
    )

    const activeDepsForJoin =
      bookableDepartures.length > 0
        ? bookableDepartures
        : depRows.filter((dep) => pkgById.has(dep.packageId))

    const pairsByAirport = (airportCode: string) =>
      activeDepsForJoin
        .filter((dep) => cityCodeById.get(dep.departureCityId) === airportCode)
        .map((dep) => ({
          pkg: pkgById.get(dep.packageId)!,
          dep,
        }))

    const lhePairs = pairsByAirport("LHE")
    const isbPairs = pairsByAirport("ISB")
    const khiPairs = pairsByAirport("KHI")

    const earliestLheYearMonth =
      lhePairs[0]?.dep.departureDate.slice(0, 7) || todayPktIso.slice(0, 7)
    const monthlyMeta = formatYearMonthLabelAndSlug(earliestLheYearMonth)
    const monthlyLhePairs = lhePairs.filter(
      (item) => item.dep.departureDate.slice(0, 7) === earliestLheYearMonth
    )

    const ramadanPkgPairs: Array<{
      pkg: RetailPackageSnapshot
      dep?: RetailDepartureSnapshot | null
    }> = []
    const explicitRamadanPkgs = pkgRows.filter(
      (p) => /ramadan/i.test(p.slug) || /ramadan/i.test(p.title)
    )

    for (const rPkg of explicitRamadanPkgs) {
      const matchingDeps = activeDepsForJoin.filter((d) => d.packageId === rPkg.id)
      if (matchingDeps.length > 0) {
        for (const dep of matchingDeps) {
          ramadanPkgPairs.push({ pkg: rPkg, dep })
        }
      } else {
        ramadanPkgPairs.push({ pkg: rPkg, dep: null })
      }
    }

    const lahore15Pairs = lhePairs.filter(
      ({ pkg }) => pkg.durationDays >= 13 && pkg.durationDays <= 16
    )
    const lahore21Pairs = lhePairs.filter(
      ({ pkg }) => pkg.durationDays >= 19 && pkg.durationDays <= 23
    )

    const defaultMonth = formatYearMonthLabelAndSlug(todayPktIso.slice(0, 7))
    const monthlySpokePath =
      monthlyLhePairs.length > 0
        ? `/umrah-packages/from-lahore/${monthlyMeta.slug}`
        : "/umrah-packages/from-lahore"

    const summaries: Record<
      SeoSpotlightPresetId,
      SeoSpotlightCatalogSummaryInput
    > = {
      lahore_15_days: aggregatePresetSummary({
        records: lahore15Pairs,
        airlineNameById,
        monthLabel: defaultMonth.label,
        canonicalSpokePath: "/umrah-packages/from-lahore/15-days",
      }),
      lahore_21_days: aggregatePresetSummary({
        records: lahore21Pairs,
        airlineNameById,
        monthLabel: defaultMonth.label,
        canonicalSpokePath: "/umrah-packages/from-lahore/21-days",
      }),
      lahore_monthly: aggregatePresetSummary({
        records: monthlyLhePairs,
        airlineNameById,
        monthLabel: monthlyMeta.label,
        canonicalSpokePath: monthlySpokePath,
      }),
      islamabad_direct: aggregatePresetSummary({
        records: isbPairs,
        airlineNameById,
        monthLabel: defaultMonth.label,
        canonicalSpokePath: "/umrah-packages/from-islamabad",
      }),
      karachi_umrah: aggregatePresetSummary({
        records: khiPairs,
        airlineNameById,
        monthLabel: defaultMonth.label,
        canonicalSpokePath: "/umrah-packages/from-karachi",
      }),
      ramadan_2027: aggregatePresetSummary({
        records: ramadanPkgPairs,
        airlineNameById,
        monthLabel: "Ramadan 2027",
        canonicalSpokePath: "/ramadan-umrah-2027",
      }),
    }

    const candidates = buildSeoSpotlightCandidates(summaries)

    return {
      success: true,
      candidates,
      presets: candidates,
      checklist: SOCIAL_KNOWLEDGE_GRAPH_CHECKLIST,
      generatedAtIso: new Date().toISOString(),
    }
  } catch (err: unknown) {
    const rawMsg =
      err instanceof Error
        ? err.message
        : "Failed to load SEO Spotlight candidates"
    const safeMsg = rawMsg.startsWith("Failed query:")
      ? "Failed to load SEO Spotlight candidates from database."
      : rawMsg
    return {
      success: false,
      error: safeMsg,
    }
  }
}
