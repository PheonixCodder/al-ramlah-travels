import { cache } from "react"
import type { Metadata } from "next"
import {
  FALLBACK_PUBLIC_HOTELS_BY_CITY,
  isValidHotelSpokeCity,
  type HotelSpokeCity,
} from "@/components/seo/guides-hotels-data"
import {
  computeLowestPositivePackagePrice,
  TIER_DISPLAY_LABELS,
} from "@/components/seo/umrah-pricing-helpers"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import type { FaqJsonLdItem } from "@/lib/seo/json-ld"
import {
  buildPublicMetadata,
  CANONICAL_ORIGIN,
  clampSeoDescription,
  clampSeoTitle,
} from "@/lib/seo/metadata"
import {
  getPublicGroupPackages,
  getPublicHotelsCatalog,
  type PublicGroupPackageDto,
  type PublicHotelDto,
} from "@/lib/seo/public-queries"
import { HARAMAIN_CITIES, normalizeRouteSlug } from "@/lib/seo/slugs"
import {
  formatAirlineShortName,
  formatHotelDisplayName,
} from "@/lib/umrah/display-formatters"

export interface HotelMatchedPackageItem {
  id: string
  slug: string
  title: string
  tier: PublicGroupPackageDto["tier"]
  tierLabel: string
  durationDays: number
  makkahNights: number
  madinahNights: number
  packageMode: PublicGroupPackageDto["packageMode"]
  airlineName: string | null
  quadPricePkr: number | null
  lowestPricePkr: number | null
  matchedOptionLabel: string | null
  nextDepartureDate: string | null
  gatewayCodes: string[]
}

export interface HotelSiblingLink {
  name: string
  slug: string
  href: string
  starRating: number
  distanceLabel: string
  accessType: "walking" | "shuttle"
}

export interface HotelDetailSpokeData {
  city: HotelSpokeCity
  cityLabel: "Makkah" | "Madinah"
  arabicCity: string
  arabicMosque: string
  sacredMosqueName: string
  hotelSlug: string
  canonicalPath: string
  canonicalUrl: string
  displayName: string
  distanceMetricLabel: string
  accessSummary: string
  hotel: PublicHotelDto
  matchingPackages: HotelMatchedPackageItem[]
  siblingHotels: HotelSiblingLink[]
  faqs: FaqJsonLdItem[]
}

export function slugifyHotelName(name: string): string {
  const formatted = formatHotelDisplayName(name)
  return (
    normalizeRouteSlug(formatted, 100) ||
    normalizeRouteSlug(name, 100) ||
    "haramain-hotel"
  )
}

export function buildHotelDetailPath(
  city: HotelSpokeCity,
  hotelName: string
): string {
  return `/hotels/${city}/${slugifyHotelName(hotelName)}`
}

function stripCitySuffixSlug(slug: string): string {
  return slug
    .replace(/-(?:in-)?(?:makkah|mecca|madinah|medina)(?:-saudi-arabia)?$/i, "")
    .replace(/-(?:hotel|tower|towers|suites|resort)$/i, "")
    .trim()
}

function doesHotelNameMatch(
  hotelSlug: string,
  candidateName: string | null | undefined
): boolean {
  if (!candidateName) return false
  const candidateSlug = slugifyHotelName(candidateName)
  if (!candidateSlug) return false
  if (candidateSlug === hotelSlug) return true

  const baseHotel = stripCitySuffixSlug(hotelSlug)
  const baseCandidate = stripCitySuffixSlug(candidateSlug)
  if (baseHotel.length >= 6 && baseHotel === baseCandidate) {
    return true
  }
  if (
    baseHotel.length >= 10 &&
    baseCandidate.length >= 10 &&
    (candidateSlug.includes(baseHotel) || hotelSlug.includes(baseCandidate))
  ) {
    return true
  }
  return false
}

function buildMatchedPackageItem(
  pkg: PublicGroupPackageDto,
  city: HotelSpokeCity,
  hotel: PublicHotelDto,
  hotelSlug: string
): HotelMatchedPackageItem | null {
  const directCityHotel =
    city === "makkah" ? pkg.makkahHotel : pkg.madinahHotel
  const snapshotName =
    city === "makkah"
      ? pkg.makkahHotelNameSnapshot
      : pkg.madinahHotelNameSnapshot

  const matchesBaseHotel =
    directCityHotel?.id === hotel.id ||
    doesHotelNameMatch(hotelSlug, directCityHotel?.name) ||
    doesHotelNameMatch(hotelSlug, snapshotName)

  const matchingOptions = (pkg.multiHotelOptions ?? []).filter((opt) =>
    doesHotelNameMatch(
      hotelSlug,
      city === "makkah" ? opt.makkahHotelName : opt.madinahHotelName
    )
  )

  if (!matchesBaseHotel && matchingOptions.length === 0) {
    return null
  }

  let bestOption: (typeof matchingOptions)[number] | null = null
  let bestOptionLowest: number | null = null
  for (const opt of matchingOptions) {
    const lowest = computeLowestPositivePackagePrice(opt)
    if (lowest !== null && (bestOptionLowest === null || lowest < bestOptionLowest)) {
      bestOptionLowest = lowest
      bestOption = opt
    }
  }
  if (!bestOption && matchingOptions.length > 0) {
    bestOption = matchingOptions[0]!
  }

  const quadSource =
    bestOption && bestOption.quadPricePkr > 0
      ? bestOption.quadPricePkr
      : pkg.quadPricePkr > 0
        ? pkg.quadPricePkr
        : null

  const lowestPricePkr =
    bestOptionLowest ?? computeLowestPositivePackagePrice(pkg)

  const openDepartures = pkg.departures.filter(
    (d) =>
      (d.status === "open" || d.status === "filling_fast") &&
      d.seatsRemaining > 0
  )
  const relevantDepartures =
    openDepartures.length > 0 ? openDepartures : pkg.departures

  const nextDepartureDate =
    relevantDepartures
      .map((d) => d.departureDate)
      .sort((a, b) => a.localeCompare(b))[0] ?? null

  const gatewayCodes = Array.from(
    new Set(
      pkg.departures
        .map((d) => d.departureCity?.airportCode?.toUpperCase())
        .filter((code): code is string => Boolean(code))
    )
  ).sort()

  return {
    id: pkg.id,
    slug: pkg.slug,
    title: pkg.title,
    tier: pkg.tier,
    tierLabel: TIER_DISPLAY_LABELS[pkg.tier],
    durationDays: pkg.durationDays,
    makkahNights: pkg.makkahNights,
    madinahNights: pkg.madinahNights,
    packageMode: pkg.packageMode,
    airlineName: pkg.airline
      ? formatAirlineShortName(pkg.airline.name, pkg.airline.iataCode)
      : null,
    quadPricePkr: quadSource !== null && quadSource > 0 ? Math.round(quadSource) : null,
    lowestPricePkr:
      lowestPricePkr !== null && lowestPricePkr > 0
        ? Math.round(lowestPricePkr)
        : null,
    matchedOptionLabel:
      !matchesBaseHotel && bestOption ? bestOption.label : null,
    nextDepartureDate,
    gatewayCodes,
  }
}

function buildHotelFaqs(
  city: HotelSpokeCity,
  displayName: string,
  hotel: PublicHotelDto,
  distanceMetricLabel: string,
  matchingPackagesCount: number
): FaqJsonLdItem[] {
  const cityInfo = HARAMAIN_CITIES[city]
  const accessPhrase =
    hotel.accessType === "shuttle"
      ? `24/7 dedicated Haram shuttle loop (${distanceMetricLabel} from ${cityInfo.sacredMosqueName})`
      : `direct pedestrian walking corridor (${distanceMetricLabel} to ${cityInfo.sacredMosqueName})`

  return [
    {
      question: `How far is ${displayName} from ${cityInfo.sacredMosqueName} in ${cityInfo.cityName}?`,
      answer: `${displayName} sits ${distanceMetricLabel} from ${cityInfo.sacredMosqueName} with ${accessPhrase}.${hotel.locationNotes ? ` ${hotel.locationNotes}` : ""}`,
    },
    {
      question: `How are standalone ${displayName} room bookings priced in PKR?`,
      answer: `Standalone ${cityInfo.cityName} hotel tariffs adjust hourly by Hijri season and Saudi supplier inventory, so standalone bookings display "${LIVE_RATE_CONFIRMATION_LABEL}" inside our Custom Umrah Builder before payment.`,
    },
    {
      question: `Which Umrah group packages include ${displayName}?`,
      answer:
        matchingPackagesCount > 0
          ? `Al Ramlah Travels currently features ${matchingPackagesCount} active Umrah group package${matchingPackagesCount === 1 ? "" : "s"} offering ${displayName} with fixed retail Quad, Triple, and Double occupancy fares in PKR.`
          : `When fixed seasonal groups rotate, you can pair ${displayName} on custom Umrah dates using our Hotels-Only or Complete Umrah planner pre-selected to this hotel.`,
    },
    {
      question: `Where do Pakistani pilgrims land in Saudi Arabia for ${displayName}?`,
      answer: cityInfo.entryAirportNote,
    },
  ]
}

export const getHotelDetailSpokeData = cache(
  async (
    rawCity: string,
    rawHotelSlug: string
  ): Promise<HotelDetailSpokeData | null> => {
    const cleanedCity = (rawCity ?? "").trim().toLowerCase()
    if (!isValidHotelSpokeCity(cleanedCity)) {
      return null
    }

    const normalizedSlug = normalizeRouteSlug(rawHotelSlug, 120)
    if (!normalizedSlug) {
      return null
    }

    const [catalogHotels, allPackages] = await Promise.all([
      getPublicHotelsCatalog(cleanedCity),
      getPublicGroupPackages(),
    ])

    const effectiveHotels =
      catalogHotels.length > 0
        ? catalogHotels
        : FALLBACK_PUBLIC_HOTELS_BY_CITY[cleanedCity]

    const matchedHotel = effectiveHotels.find(
      (h) => slugifyHotelName(h.name) === normalizedSlug
    )
    if (!matchedHotel) {
      return null
    }

    const hotelSlug = slugifyHotelName(matchedHotel.name)
    const displayName = formatHotelDisplayName(matchedHotel.name)
    const cityInfo = HARAMAIN_CITIES[cleanedCity]
    const canonicalPath = `/hotels/${cleanedCity}/${hotelSlug}`
    const canonicalUrl = `${CANONICAL_ORIGIN}${canonicalPath}`

    const distanceMetricLabel =
      matchedHotel.distanceMeters === 0
        ? "0 m (Direct Courtyard)"
        : `${matchedHotel.distanceMeters.toLocaleString()} m`

    const accessSummary =
      matchedHotel.accessType === "shuttle"
        ? "24/7 Haram Shuttle Service"
        : matchedHotel.distanceMeters <= 250
          ? "Zero-Step Haram Courtyard Access"
          : "Direct Walking Corridor"

    const matchingPackages = allPackages
      .map((pkg) =>
        buildMatchedPackageItem(pkg, cleanedCity, matchedHotel, hotelSlug)
      )
      .filter((item): item is HotelMatchedPackageItem => item !== null)
      .sort(
        (a, b) =>
          (a.lowestPricePkr ?? Number.MAX_SAFE_INTEGER) -
            (b.lowestPricePkr ?? Number.MAX_SAFE_INTEGER) ||
          a.durationDays - b.durationDays
      )

    const siblingHotels: HotelSiblingLink[] = effectiveHotels
      .filter((h) => slugifyHotelName(h.name) !== hotelSlug)
      .slice(0, 8)
      .map((h) => ({
        name: formatHotelDisplayName(h.name),
        slug: slugifyHotelName(h.name),
        href: buildHotelDetailPath(cleanedCity, h.name),
        starRating: h.starRating,
        distanceLabel: h.distanceLabel,
        accessType: h.accessType,
      }))

    const faqs = buildHotelFaqs(
      cleanedCity,
      displayName,
      matchedHotel,
      distanceMetricLabel,
      matchingPackages.length
    )

    return {
      city: cleanedCity,
      cityLabel: cityInfo.cityName,
      arabicCity: cityInfo.arabicName,
      arabicMosque:
        cleanedCity === "makkah" ? "المسجد الحرام" : "المسجد النبوي",
      sacredMosqueName: cityInfo.sacredMosqueName,
      hotelSlug,
      canonicalPath,
      canonicalUrl,
      displayName,
      distanceMetricLabel,
      accessSummary,
      hotel: matchedHotel,
      matchingPackages,
      siblingHotels,
      faqs,
    }
  }
)

export function buildHotelDetailSeoMetadata(
  data: HotelDetailSpokeData
): Metadata {
  const name = data.displayName
  const cityLabel = data.cityLabel
  const candidates = [
    `${name} Distance & Umrah Packages | Al Ramlah Travels`,
    `${name} ${cityLabel} Distance & Packages | Al Ramlah`,
    `${name} (${data.hotel.distanceMeters}m Haram) | Al Ramlah Travels`,
    `${name} (${cityLabel} Umrah Stay) | Al Ramlah Travels`,
    `${name} (${cityLabel} Umrah Hotel) | Al Ramlah`,
  ]

  let title = candidates.find((c) => c.length >= 50 && c.length <= 60)
  if (!title) {
    const shortest = candidates[candidates.length - 1]!
    if (shortest.length < 50) {
      title = `${name} (${cityLabel} Haramain Umrah Hotel) | Al Ramlah`
      if (title.length < 50) {
        title = `${name} ${cityLabel} Haram Distance Guide | Al Ramlah`
      }
      if (title.length > 60) {
        title = `${clampSeoTitle(`${name} ${cityLabel} Umrah Hotel`, 48)} | Al Ramlah`
      }
    } else {
      let core = clampSeoTitle(`${name} ${cityLabel} Hotel`, 48)
      const fillers = [`${cityLabel} Stay`, "Umrah Guide", "Guide", "Stay"]
      for (const filler of fillers) {
        if (`${core} | Al Ramlah`.length >= 50) break
        const nextCandidate = `${core.replace(/…$/, "")} ${filler}`.trim()
        if (`${nextCandidate} | Al Ramlah`.length <= 60) {
          core = nextCandidate
        }
      }
      if (`${core} | Al Ramlah`.length < 50) {
        core = clampSeoTitle(`${name} Haramain Umrah Hotel Guide`, 48)
      }
      title = `${core} | Al Ramlah`
    }
  }

  const cleanDist =
    data.hotel.distanceMeters === 0
      ? "0m courtyard"
      : `${data.hotel.distanceMeters}m`
  const accessWord =
    data.hotel.accessType === "shuttle" ? "24/7 shuttle" : "walking"

  const rawDesc = `${name} in ${cityLabel}: ${data.hotel.starRating}-star stay at ${cleanDist} (${accessWord}) from ${data.sacredMosqueName}. View active Umrah packages & live quotes.`

  return buildPublicMetadata({
    path: data.canonicalPath,
    title,
    description: clampSeoDescription(rawDesc, 150, 160),
  })
}

export async function getAllIndexableHotelSpokeSitemapEntries(): Promise<
  Array<{ url: string; lastModified: Date; priority: number }>
> {
  try {
    const [makkahHotels, madinahHotels] = await Promise.all([
      getPublicHotelsCatalog("makkah"),
      getPublicHotelsCatalog("madinah"),
    ])

    const seenUrls = new Set<string>()
    const entries: Array<{ url: string; lastModified: Date; priority: number }> =
      []

    for (const [city, list] of [
      ["makkah", makkahHotels],
      ["madinah", madinahHotels],
    ] as const) {
      for (const hotel of list) {
        const path = buildHotelDetailPath(city, hotel.name)
        const url = `${CANONICAL_ORIGIN}${path}`
        if (seenUrls.has(url)) continue
        seenUrls.add(url)
        entries.push({
          url,
          lastModified: hotel.updatedAt ?? new Date("2026-11-15T00:00:00.000Z"),
          priority: hotel.isFeatured ? 0.78 : 0.72,
        })
      }
    }

    return entries
  } catch {
    return []
  }
}
