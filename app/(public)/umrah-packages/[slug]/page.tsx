import type { Metadata } from "next"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Gift,
  Luggage,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { PublicBreadcrumbs } from "@/components/layout/breadcrumbs"
import { AirlineLogo } from "@/components/public/airline-logo"
import { ArabicText } from "@/components/public/arabic-text"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { UmrahFlightOptionsMatrix } from "@/components/public/umrah/umrah-flight-board"
import { UmrahCityGatewayView } from "@/components/seo/umrah-city-gateway-view"
import { UmrahDeparturesSchedule } from "@/components/seo/umrah-departures-schedule"
import {
  buildUmrahCitySpokeMetadata,
  buildUmrahPackageSlugMetadata,
  computeLowestPositivePackagePrice,
  TIER_DISPLAY_LABELS,
} from "@/components/seo/umrah-pricing-helpers"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import { getUmrahGatewayCorridorPageData } from "@/lib/seo/corridor-queries"
import { buildUmrahPackageJsonLd, JsonLd } from "@/lib/seo/json-ld"
import { buildPublicMetadata, CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getInactiveUmrahPackageRedirectBySlug,
  getPublicGroupPackageBySlug,
  getPublicGroupPackageSlugs,
  resolveEvergreenSpokeWithMatrixCheck,
  resolveUmrahPackageSeoIndexing,
  type PublicGroupPackageDto,
} from "@/lib/seo/public-queries"
import {
  ALL_PAKISTAN_GATEWAY_CITY_SLUGS,
  isEphemeralDateHashPackageSlug,
  resolveAnyPakistanGatewayCity,
  type PakistanGatewayCityInfo,
} from "@/lib/seo/slugs"
import {
  buildOptionCode,
  classifyUmrahDistanceBand,
  parseUmrahBoardSearchParams,
  queryPublicFlightHotelOptions,
  queryPublicUmrahFlightBoard,
  type PublicFlightGroupCardDto,
  type PublicFlightHotelOptionDto,
  type UmrahBoardFilterInput,
} from "@/lib/umrah/flight-matrix-engine"
import {
  formatAirlineShortName,
  formatHotelDisplayName,
} from "@/lib/umrah/display-formatters"

export const revalidate = 3600
export const dynamicParams = true

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const citySegments = ALL_PAKISTAN_GATEWAY_CITY_SLUGS.map((city) => ({
    slug: `from-${city}`,
  }))
  try {
    const packages = await getPublicGroupPackageSlugs(12)
    return [
      ...citySegments,
      ...packages
        .filter(
          (pkg) =>
            pkg.slug.trim().length > 0 &&
            !isEphemeralDateHashPackageSlug(pkg.slug)
        )
        .map((pkg) => ({ slug: pkg.slug })),
    ]
  } catch {
    return citySegments
  }
}

export interface UmrahPackageDetailPageProps {
  params: Promise<{ slug: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export type UmrahPackagePageProps = UmrahPackageDetailPageProps

const UUID_PARAM_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function sanitizeAirlineIataBadge(
  iataCode: string | null | undefined,
  airlineName: string | null | undefined
): string | null {
  const cleaned = (iataCode ?? "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase()
  if (cleaned.length >= 2 && cleaned.length <= 3) {
    return cleaned
  }
  const nameTokens = (airlineName ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (nameTokens.length >= 2) {
    return `${nameTokens[0]![0] ?? ""}${nameTokens[1]![0] ?? ""}`.toUpperCase() || null
  }
  const fallback = (airlineName ?? "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 2)
    .toUpperCase()
  return fallback.length >= 2 ? fallback : null
}

function formatHeroArrivalTime(
  rawTime: string | null | undefined,
  arrivesNextDay?: boolean
): { timeText: string | null; isNextDay: boolean } {
  const trimmed = (rawTime ?? "").trim()
  if (!trimmed) {
    return { timeText: null, isNextDay: Boolean(arrivesNextDay) }
  }
  const hasPlusOne = /\(\s*\+1\s*\)|\+1\b/.test(trimmed)
  const cleanTime = trimmed.replace(/\s*\(?\s*\+1\s*\)?/g, "").trim()
  return {
    timeText: cleanTime || null,
    isNextDay: Boolean(arrivesNextDay || hasPlusOne),
  }
}

function buildGatewayMetadata(gateway: PakistanGatewayCityInfo): Metadata {
  if (
    gateway.slug === "lahore" ||
    gateway.slug === "karachi" ||
    gateway.slug === "islamabad"
  ) {
    return buildUmrahCitySpokeMetadata(gateway.slug)
  }

  const shortBrandTitle = `Umrah Packages from ${gateway.cityName} (${gateway.airportCode}) 2027 | Al Ramlah`
  const fullBrandTitle = `Umrah Packages from ${gateway.cityName} (${gateway.airportCode}) 2027 | Al Ramlah Travels`
  const title = fullBrandTitle.length <= 60 ? fullBrandTitle : shortBrandTitle

  return buildPublicMetadata({
    path: `/umrah-packages/from-${gateway.slug}`,
    title,
    description: `Compare fixed-departure Umrah packages from ${gateway.airportName} (${gateway.airportCode}) to Jeddah & Madinah with verified Haramain hotels and PKR rates.`,
  })
}

export async function generateMetadata({
  params,
}: UmrahPackageDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const normalizedSlug = (slug ?? "").trim().toLowerCase()

  if (normalizedSlug.startsWith("from-")) {
    const gateway = resolveAnyPakistanGatewayCity(normalizedSlug)
    if (!gateway) {
      return buildPublicMetadata({
        path: "/umrah-packages",
        title: "Departure Gateway Not Found | Al Ramlah Travels",
        description:
          "The requested Umrah departure city page is unavailable. Explore verified group departures from Lahore, Karachi, Islamabad, Multan & Sialkot.",
        noIndex: true,
      })
    }
    return buildGatewayMetadata(gateway)
  }

  const pkg = await getPublicGroupPackageBySlug(normalizedSlug)
  if (!pkg || !pkg.isActive) {
    const inactiveRedirect =
      await getInactiveUmrahPackageRedirectBySlug(normalizedSlug)
    return buildPublicMetadata({
      path: inactiveRedirect ?? "/umrah-packages",
      title: inactiveRedirect
        ? "Umrah Departures & Packages | Al Ramlah Travels"
        : "Umrah Package Not Found | Al Ramlah Travels",
      description:
        "This Umrah group package is no longer active. Browse current 2026-2027 fixed-departure Umrah packages from Lahore, Karachi, and Islamabad in PKR.",
      noIndex: !inactiveRedirect,
    })
  }

  const baseMeta = buildUmrahPackageSlugMetadata(pkg)
  const seoResolution = await resolveUmrahPackageSeoIndexing(pkg.slug, pkg)
  const selfPath = `/umrah-packages/${pkg.slug}`

  if (seoResolution.canonicalPath === selfPath && !seoResolution.noIndex) {
    return baseMeta
  }

  const canonicalUrl = `${CANONICAL_ORIGIN}${seoResolution.canonicalPath}`
  return {
    ...baseMeta,
    alternates: {
      canonical: canonicalUrl,
    },
    ...(baseMeta.openGraph
      ? {
          openGraph: {
            ...baseMeta.openGraph,
            url: canonicalUrl,
          },
        }
      : {}),
    ...(seoResolution.noIndex
      ? seoResolution.followLinks
        ? {
            robots: {
              index: false,
              follow: true,
              googleBot: {
                index: false,
                follow: true,
              },
            },
          }
        : {
            robots: {
              index: false,
              follow: false,
              noarchive: true,
              nosnippet: true,
              googleBot: {
                index: false,
                follow: false,
                noimageindex: true,
              },
            },
          }
      : {}),
  }
}

function formatDateBadge(iso: string | null | undefined): string {
  if (!iso) return "Flexible"
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (!match) return iso
  const dt = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0)
  )
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt)
}

function buildFallbackOptionAndFlight(pkg: PublicGroupPackageDto): {
  flight: PublicFlightGroupCardDto
  options: PublicFlightHotelOptionDto[]
} {
  const makkahName = formatHotelDisplayName(
    pkg.makkahHotel?.name ?? pkg.makkahHotelNameSnapshot ?? "Makkah Hotel"
  )
  const rawMadinahName =
    pkg.madinahHotel?.name ?? pkg.madinahHotelNameSnapshot ?? null
  const madinahName = rawMadinahName
    ? formatHotelDisplayName(rawMadinahName)
    : null
  const makkahMeters =
    pkg.makkahHotel?.distanceMeters ?? pkg.makkahDistanceMeters ?? null
  const madinahMeters =
    pkg.madinahHotel?.distanceMeters ?? pkg.madinahDistanceMeters ?? null
  const makkahShuttle =
    pkg.makkahHotel?.accessType === "shuttle" || pkg.makkahIsShuttle
  const madinahShuttle =
    pkg.madinahHotel?.accessType === "shuttle" || pkg.madinahIsShuttle

  const lowest = computeLowestPositivePackagePrice(pkg)
  const firstDep = pkg.departures[0] ?? null

  const leadOption: PublicFlightHotelOptionDto = {
    optionCode: buildOptionCode(pkg.id, "base"),
    title: madinahName ? `${makkahName} & ${madinahName}` : makkahName,
    makkahNights: pkg.makkahNights,
    madinahNights: pkg.madinahNights,
    makkahHotelName: makkahName,
    makkahStars: pkg.makkahHotel?.starRating ?? pkg.makkahStars ?? null,
    makkahDistanceMeters: makkahMeters,
    makkahDistanceLabel:
      pkg.makkahHotel?.distanceLabel ??
      (makkahMeters !== null ? `${makkahMeters} m` : "Haram Access"),
    makkahDistanceBand: classifyUmrahDistanceBand(makkahMeters, makkahShuttle),
    makkahRoad: pkg.makkahHotel?.locationNotes ?? null,
    makkahIsShuttle: makkahShuttle,
    makkahHotelId: pkg.makkahHotel?.id ?? null,
    makkahHotelImageUrl: pkg.makkahHotel?.imageUrl ?? null,
    makkahGoogleMapsUrl: pkg.makkahHotel?.googleMapsUrl ?? null,
    madinahHotelName: madinahName,
    madinahStars: pkg.madinahHotel?.starRating ?? pkg.madinahStars ?? null,
    madinahDistanceMeters: madinahMeters,
    madinahDistanceLabel:
      pkg.madinahHotel?.distanceLabel ??
      (madinahMeters !== null ? `${madinahMeters} m` : null),
    madinahDistanceBand: madinahName
      ? classifyUmrahDistanceBand(madinahMeters, madinahShuttle)
      : null,
    madinahRoad: pkg.madinahHotel?.locationNotes ?? null,
    madinahIsShuttle: madinahShuttle,
    madinahHotelId: pkg.madinahHotel?.id ?? null,
    madinahHotelImageUrl: pkg.madinahHotel?.imageUrl ?? null,
    madinahGoogleMapsUrl: pkg.madinahHotel?.googleMapsUrl ?? null,
    sourcePackageId: pkg.id,
    sourceDepartureId: firstDep?.id ?? null,
    sharingPricePkr: pkg.sharingPricePkr,
    quintPricePkr: pkg.quintPricePkr,
    quadPricePkr: pkg.quadPricePkr,
    triplePricePkr: pkg.triplePricePkr,
    doublePricePkr: pkg.doublePricePkr,
    childWithoutBedPricePkr: pkg.childWithoutBedPricePkr,
    infantPricePkr: pkg.infantPricePkr,
    lowestPositivePricePkr: lowest,
    lowestPositiveRoomType:
      pkg.quadPricePkr > 0
        ? "quad"
        : pkg.sharingPricePkr > 0
          ? "sharing"
          : pkg.quintPricePkr > 0
            ? "quint"
            : pkg.triplePricePkr > 0
              ? "triple"
              : pkg.doublePricePkr > 0
                ? "double"
                : null,
  }

  const flight: PublicFlightGroupCardDto = {
    packageId: pkg.id,
    departureId: firstDep?.id ?? null,
    slug: pkg.slug,
    batchCode: firstDep?.batchCode ?? null,
    title: pkg.title,
    tier: pkg.tier,
    packageMode: pkg.packageMode,
    durationDays: pkg.durationDays,
    makkahNights: pkg.makkahNights,
    madinahNights: pkg.madinahNights,
    gatewayCode:
      firstDep?.departureCity?.airportCode?.toUpperCase() ??
      (pkg.packageMode === "land_only" ? "KSA" : "LHE"),
    gatewayCityName:
      firstDep?.departureCity?.cityName ??
      (pkg.packageMode === "land_only"
        ? "Land-Only (Flexible Arrival)"
        : "Pakistan"),
    arrivalAirportCode: pkg.packageMode === "land_only" ? null : "JED",
    returnAirportCode: pkg.packageMode === "land_only" ? null : "JED",
    sectorSummary:
      firstDep?.routingNote ??
      (pkg.packageMode === "land_only" ? "Land-Only Ground" : "Round-Trip"),
    airlineName: pkg.airline?.name ?? null,
    airlineIataCode: pkg.airline?.iataCode ?? null,
    airlineLogoUrl: pkg.airline?.logoUrl ?? null,
    outboundFlightNumber: firstDep?.outboundFlightNumber ?? null,
    outboundDate: firstDep?.departureDate ?? null,
    outboundDepartureTime: null,
    outboundArrivalTime: null,
    outboundTimeWindow: null,
    returnFlightNumber: firstDep?.returnFlightNumber ?? null,
    returnDate: firstDep?.returnDate ?? null,
    returnDepartureTime: null,
    returnArrivalTime: null,
    baggageAllowance: firstDep?.baggageAllowance ?? null,
    mealIncluded: true,
    isDirect: pkg.airline?.isDirectAvailable ?? true,
    seatsRemaining: firstDep?.seatsRemaining ?? 0,
    totalSeats: firstDep?.totalSeats ?? 0,
    departureStatus:
      pkg.packageMode === "land_only"
        ? "land_only"
        : firstDep?.status === "filling_fast"
          ? "filling_fast"
          : firstDep?.status === "sold_out" || firstDep?.status === "closed"
            ? "sold_out"
            : "open",
    includesVisa: pkg.includesVisa,
    includesTransport: pkg.includesTransport,
    includesZiyarat: pkg.includesZiyarat,
    giftedInclusions: pkg.giftedInclusions,
    totalOptionsCount: 1,
    matchingOptionsCount: 1,
    lowestMatchingPkr: lowest,
    lowestMatchingRoomType: leadOption.lowestPositiveRoomType,
    previewOption: leadOption,
    closestMakkahMeters: makkahMeters,
    infantPricePkr: pkg.infantPricePkr,
    isFeatured: pkg.isFeatured,
  }

  return { flight, options: [leadOption] }
}

export default async function UmrahPackageDetailPage({
  params,
  searchParams,
}: UmrahPackageDetailPageProps) {
  const { slug } = await params
  const normalizedSlug = (slug ?? "").trim().toLowerCase()
  const rawSearchParams = searchParams ? await searchParams : {}

  // Route `/umrah-packages/from-*` across all 8 gateways identically to `from-[city]/page.tsx`
  if (normalizedSlug.startsWith("from-")) {
    const gateway = resolveAnyPakistanGatewayCity(normalizedSlug)
    if (!gateway) {
      notFound()
    }
    const parsedFilters = parseUmrahBoardSearchParams(rawSearchParams)
    const lockedFilters: UmrahBoardFilterInput = {
      ...parsedFilters,
      departureCities: [gateway.airportCode],
    }

    const [corridorData, boardData, company] = await Promise.all([
      getUmrahGatewayCorridorPageData(gateway.slug),
      queryPublicUmrahFlightBoard(lockedFilters),
      getCachedCompanyInfo(),
    ])

    if (!corridorData) {
      notFound()
    }

    return (
      <UmrahCityGatewayView
        corridorData={corridorData}
        boardData={boardData}
        activeFilters={lockedFilters}
        company={company}
      />
    )
  }

  const rawDepartureParam =
    typeof rawSearchParams.departureId === "string"
      ? rawSearchParams.departureId.trim()
      : ""
  const requestedDepartureId = UUID_PARAM_RE.test(rawDepartureParam)
    ? rawDepartureParam
    : undefined

  const [pkg, optionsResult, company] = await Promise.all([
    getPublicGroupPackageBySlug(normalizedSlug),
    queryPublicFlightHotelOptions(normalizedSlug, {
      ...(requestedDepartureId ? { departureId: requestedDepartureId } : {}),
      limit: 600,
    }),
    getCachedCompanyInfo(),
  ])

  if (!pkg || !pkg.isActive) {
    const inactiveRedirect =
      await getInactiveUmrahPackageRedirectBySlug(normalizedSlug)
    if (inactiveRedirect) {
      permanentRedirect(inactiveRedirect)
    }
    notFound()
  }

  const seoResolution = await resolveUmrahPackageSeoIndexing(pkg.slug, pkg)
  if (seoResolution.expiredRedirectPath) {
    permanentRedirect(seoResolution.expiredRedirectPath)
  }

  const fallback = buildFallbackOptionAndFlight(pkg)
  const flight = optionsResult?.flight ?? fallback.flight
  const options = optionsResult?.options ?? fallback.options
  const totalMatching = optionsResult?.totalMatching ?? options.length

  const isLandOnly = pkg.packageMode === "land_only"
  const makkahHotelName = formatHotelDisplayName(
    pkg.makkahHotel?.name ??
      pkg.makkahHotelNameSnapshot ??
      flight.previewOption?.makkahHotelName ??
      "Verified Makkah Hotel"
  )
  const madinahHotelName = formatHotelDisplayName(
    pkg.madinahHotel?.name ??
      pkg.madinahHotelNameSnapshot ??
      flight.previewOption?.madinahHotelName ??
      "Verified Madinah Hotel"
  )
  const shortAirlineName = formatAirlineShortName(
    flight.airlineName,
    flight.airlineIataCode
  )
  const safeAirlineIata = sanitizeAirlineIataBadge(
    flight.airlineIataCode,
    shortAirlineName
  )
  const airlineDisplayLabel =
    flight.airlineName || safeAirlineIata
      ? safeAirlineIata && shortAirlineName !== safeAirlineIata
        ? `${shortAirlineName} (${safeAirlineIata})`
        : shortAirlineName
      : "Group Airline"

  const outboundArrivalDisplay = formatHeroArrivalTime(
    flight.outboundArrivalTime,
    flight.outboundArrivesNextDay
  )
  const returnArrivalDisplay = formatHeroArrivalTime(
    flight.returnArrivalTime,
    flight.returnArrivesNextDay
  )

  const dynamicServiceInclusions = Array.from(
    new Set(
      [
        pkg.includesVisa ? "Saudi E-Visa" : null,
        pkg.includesTransport ? "Ground Transfers" : null,
        pkg.includesZiyarat ? "Ziyarat Tours" : null,
        ...pkg.giftedInclusions,
      ].filter((item): item is string => Boolean(item && item.trim()))
    )
  )

  const landOnlyHotelLabel =
    pkg.madinahNights > 0
      ? "Makkah and Madinah hotels"
      : "Makkah hotel accommodation"
  const landOnlyInclusionParts = Array.from(
    new Set(
      [
        pkg.includesVisa ? "Saudi e-visa" : null,
        pkg.includesTransport ? "ground transfers" : null,
        pkg.includesZiyarat ? "Ziyarat tours" : null,
        ...pkg.giftedInclusions,
      ].filter((item): item is string => Boolean(item && item.trim()))
    )
  )

  const lowestStartingPkr =
    flight.lowestMatchingPkr ?? computeLowestPositivePackagePrice(pkg)

  const matrixPositivePrices = options.flatMap((opt) =>
    [
      opt.sharingPricePkr,
      opt.quintPricePkr,
      opt.quadPricePkr,
      opt.triplePricePkr,
      opt.doublePricePkr,
    ].filter(
      (price) =>
        typeof price === "number" && Number.isFinite(price) && price > 0
    )
  )
  const positiveOptionsCount = options.filter(
    (opt) =>
      typeof opt.lowestPositivePricePkr === "number" &&
      opt.lowestPositivePricePkr > 0
  ).length
  const matrixPriceRange =
    matrixPositivePrices.length > 0
      ? {
          lowPricePkr: Math.min(...matrixPositivePrices),
          highPricePkr: Math.max(...matrixPositivePrices),
          offerCount: Math.max(positiveOptionsCount, 1),
        }
      : undefined

  const packageJsonLd = buildUmrahPackageJsonLd({
    slug: pkg.slug,
    title: pkg.title,
    durationDays: pkg.durationDays,
    makkahNights: pkg.makkahNights,
    madinahNights: pkg.madinahNights,
    makkahHotelName,
    madinahHotelName,
    sharingPricePkr: pkg.sharingPricePkr,
    quintPricePkr: pkg.quintPricePkr,
    quadPricePkr: pkg.quadPricePkr,
    triplePricePkr: pkg.triplePricePkr,
    doublePricePkr: pkg.doublePricePkr,
    isActive: pkg.isActive,
    departures: pkg.departures,
    ...(matrixPriceRange ? { matrixPriceRange } : {}),
  })

  const whatsappHref = toWaMeUrl(
    company.primaryWhatsapp,
    `Assalam-o-Alaikum Al Ramlah Travels, I am viewing ${pkg.title} (${pkg.durationDays} days) and would like booking guidance.`
  )

  const primaryGatewayInfo =
    resolveAnyPakistanGatewayCity(
      flight.gatewayCode ||
        pkg.departures[0]?.departureCity?.airportCode ||
        seoResolution.primaryGatewayCitySlug ||
        ""
    ) ?? null
  const resolvedEvergreenHubPath = primaryGatewayInfo
    ? await resolveEvergreenSpokeWithMatrixCheck(
        primaryGatewayInfo.slug,
        pkg.durationDays
      )
    : null
  const durationFacetMatch = resolvedEvergreenHubPath
    ? /\/(\d+)-days$/i.exec(resolvedEvergreenHubPath)
    : null
  const durationFacetDays = durationFacetMatch?.[1] ?? null

  const breadcrumbItems: Array<{ label: string; href: string }> = [
    { label: "Home", href: "/" },
    { label: "Umrah Packages", href: "/umrah-packages" },
    ...(primaryGatewayInfo
      ? [
          {
            label: `From ${primaryGatewayInfo.cityName}`,
            href: `/umrah-packages/${primaryGatewayInfo.routeSegment}`,
          },
        ]
      : []),
    ...(primaryGatewayInfo && resolvedEvergreenHubPath && durationFacetDays
      ? [
          {
            label: `${durationFacetDays} Days Packages`,
            href: resolvedEvergreenHubPath,
          },
        ]
      : []),
    { label: pkg.title, href: `/umrah-packages/${pkg.slug}` },
  ]

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={packageJsonLd} />

      {/* 1. Compact Emerald Breadcrumb + Flight/Package Header */}
      <header className="relative overflow-hidden border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div
          aria-hidden="true"
          className="bg-haramain-dark-pattern pointer-events-none absolute inset-0 opacity-45"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <PublicBreadcrumbs items={breadcrumbItems} tone="dark" />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="flex min-w-0 flex-col gap-2.5 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <ArabicText className="text-sm font-semibold text-gold">
                  {BRAND_ARABIC_NAME}
                </ArabicText>
                <span className="rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs font-semibold text-gold">
                  {TIER_DISPLAY_LABELS[pkg.tier]}
                </span>
                <span className="rounded-full bg-sidebar-accent px-2.5 py-0.5 font-mono text-xs font-semibold text-sidebar-foreground tabular-nums">
                  {pkg.durationDays} days ({pkg.makkahNights}N Makkah,{" "}
                  {pkg.madinahNights}N Madinah)
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-[-0.02em] text-white sm:text-4xl">
                {pkg.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {lowestStartingPkr !== null && lowestStartingPkr > 0 ? (
                  <div className="inline-flex items-baseline gap-1.5 rounded-xl bg-gold px-3.5 py-1.5 text-gold-foreground">
                    <span className="text-xs font-semibold">Starting from</span>
                    <span className="font-mono text-base font-bold tabular-nums">
                      {formatPkr(lowestStartingPkr)}
                    </span>
                  </div>
                ) : (
                  <span className="inline-flex items-center rounded-xl bg-sidebar-accent px-3.5 py-1.5 text-xs font-bold text-gold">
                    Rates On Request
                  </span>
                )}

                {!isLandOnly ? (
                  <span
                    className={`rounded-xl px-3 py-1.5 font-mono text-xs font-bold tabular-nums ${
                      flight.seatsRemaining <= 5
                        ? "bg-status-danger-bg text-status-danger"
                        : "bg-status-success-bg text-status-success"
                    }`}
                  >
                    {flight.seatsRemaining > 0
                      ? `${flight.seatsRemaining} seats left`
                      : "Sold Out"}
                  </span>
                ) : (
                  <span className="rounded-xl bg-sidebar-accent px-3 py-1.5 text-xs font-semibold text-sidebar-foreground">
                    Land-Only Flexible Arrival
                  </span>
                )}
              </div>
            </div>

            {/* Flight Timeline Card on Right */}
            <div className="rounded-2xl border border-gold/30 bg-sidebar-accent/80 p-4 text-xs lg:col-span-5">
              {!isLandOnly ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 border-b border-sidebar-border pb-2">
                    <span className="inline-flex items-center gap-2 font-semibold text-gold">
                      <AirlineLogo
                        iataCode={safeAirlineIata}
                        airlineName={shortAirlineName}
                        logoUrl={flight.airlineLogoUrl}
                        size="xs"
                      />
                      <span>{airlineDisplayLabel}</span>
                    </span>
                    {flight.baggageAllowance ? (
                      <span className="inline-flex items-center gap-1 text-sidebar-foreground/85">
                        <Luggage
                          className="size-3.5 text-gold"
                          aria-hidden="true"
                        />
                        <span>{flight.baggageAllowance}</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="block text-[11px] font-semibold text-gold">
                        Outbound {flight.outboundFlightNumber ?? ""}
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-white">
                        <span className="font-mono tabular-nums">
                          {flight.gatewayCode}
                        </span>{" "}
                        <span className="text-xs font-medium text-sidebar-foreground/80">
                          to
                        </span>{" "}
                        <span className="font-mono tabular-nums">
                          {flight.arrivalAirportCode ?? "JED"}
                        </span>
                      </span>
                      <span className="block font-mono text-[11px] text-sidebar-foreground/80 tabular-nums">
                        {formatDateBadge(flight.outboundDate)}
                        {flight.outboundDepartureTime
                          ? ` (${flight.outboundDepartureTime}${
                              outboundArrivalDisplay.timeText
                                ? ` to ${outboundArrivalDisplay.timeText}`
                                : ""
                            })`
                          : ""}
                        {outboundArrivalDisplay.isNextDay ? (
                          <span className="ml-1 rounded bg-sidebar-primary/20 px-1 py-0.5 text-[10px] font-bold text-gold">
                            (+1)
                          </span>
                        ) : null}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] font-semibold text-gold">
                        Return {flight.returnFlightNumber ?? ""}
                      </span>
                      <span className="mt-0.5 block text-sm font-bold text-white">
                        <span className="font-mono tabular-nums">
                          {flight.returnAirportCode ?? "JED"}
                        </span>{" "}
                        <span className="text-xs font-medium text-sidebar-foreground/80">
                          to
                        </span>{" "}
                        <span className="font-mono tabular-nums">
                          {flight.gatewayCode}
                        </span>
                      </span>
                      <span className="block font-mono text-[11px] text-sidebar-foreground/80 tabular-nums">
                        {formatDateBadge(flight.returnDate)}
                        {flight.returnDepartureTime
                          ? ` (${flight.returnDepartureTime}${
                              returnArrivalDisplay.timeText
                                ? ` to ${returnArrivalDisplay.timeText}`
                                : ""
                            })`
                          : ""}
                        {returnArrivalDisplay.isNextDay ? (
                          <span className="ml-1 rounded bg-sidebar-primary/20 px-1 py-0.5 text-[10px] font-bold text-gold">
                            (+1)
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <span className="font-semibold text-gold">
                    Land-Only Ground &amp; Hotel Package
                  </span>
                  <p className="leading-relaxed text-sidebar-foreground/85">
                    Includes {landOnlyHotelLabel}
                    {landOnlyInclusionParts.length > 0
                      ? `, ${landOnlyInclusionParts.join(", ")}`
                      : " (visa and ground transfers available on request)"}
                    .
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
        {/* 2. 4-Column Key Facts Strip */}
        <section aria-label="Package key specifications">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xs">
            <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              <div className="flex flex-col gap-1 p-4 sm:p-5">
                <span className="text-xs font-semibold text-gold-text">
                  Departure &amp; Airline
                </span>
                <span className="text-sm font-bold text-primary">
                  {isLandOnly
                    ? "Land-Only (Flights Excluded)"
                    : `${flight.gatewayCityName} (${flight.gatewayCode})`}
                </span>
                {isLandOnly ? (
                  <span className="text-xs text-muted-foreground">
                    Flexible arrival dates
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                    <AirlineLogo
                      iataCode={safeAirlineIata}
                      airlineName={shortAirlineName}
                      logoUrl={flight.airlineLogoUrl}
                      size="xs"
                    />
                    <span>
                      {flight.airlineName || flight.airlineIataCode
                        ? airlineDisplayLabel
                        : "Confirmed Group Flight"}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1 p-4 sm:p-5">
                <span className="text-xs font-semibold text-gold-text">
                  Makkah Stay
                </span>
                <span className="text-sm font-bold text-primary">
                  <span className="font-mono tabular-nums">
                    {pkg.makkahNights}
                  </span>{" "}
                  Nights
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {makkahHotelName}
                </span>
              </div>

              <div className="flex flex-col gap-1 p-4 sm:p-5">
                <span className="text-xs font-semibold text-gold-text">
                  Madinah Stay
                </span>
                <span className="text-sm font-bold text-primary">
                  <span className="font-mono tabular-nums">
                    {pkg.madinahNights}
                  </span>{" "}
                  Nights
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {madinahHotelName}
                </span>
              </div>

              <div className="flex flex-col gap-1 p-4 sm:p-5">
                <span className="text-xs font-semibold text-gold-text">
                  Included Services
                </span>
                <span className="text-sm font-bold text-primary">
                  {dynamicServiceInclusions.join(", ") || "Verified Hotel Stay"}
                </span>
                <span className="text-xs text-muted-foreground">
                  Askari 10 Lahore Concierge
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Interactive All Hotel Combinations Matrix */}
        <UmrahFlightOptionsMatrix
          flight={flight}
          options={options}
          totalMatching={totalMatching}
          agencyWhatsapp={company.primaryWhatsapp}
        />

        {/* 4. Departure Batches, Included Services, Pilgrimage Notes & Cross-Links */}
        <HaramainSectionReveal>
          <div className="flex flex-col gap-8">
            {pkg.departures.length > 1 ? (
              <section
                aria-labelledby="batches-heading"
                className="flex flex-col gap-4"
              >
                <h2
                  id="batches-heading"
                  className="text-2xl font-bold tracking-[-0.02em] text-primary"
                >
                  All Departure Dates &amp; Gateways for {pkg.title}
                </h2>
                <UmrahDeparturesSchedule
                  departures={pkg.departures}
                  defaultQuadPricePkr={pkg.quadPricePkr}
                  packageMode={pkg.packageMode}
                />
              </section>
            ) : null}

            <section
              aria-labelledby="inclusions-notes-heading"
              className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-2xs sm:p-8"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="size-5 text-gold-text"
                    aria-hidden="true"
                  />
                  <h2
                    id="inclusions-notes-heading"
                    className="text-2xl font-bold tracking-[-0.02em] text-primary"
                  >
                    Included Services &amp; Pilgrimage Notes
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/custom-umrah"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  >
                    <Sparkles
                      className="size-3.5 text-gold"
                      aria-hidden="true"
                    />
                    <span>Customize Dates</span>
                  </Link>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    <MessageCircle className="size-3.5" aria-hidden="true" />
                    <span>WhatsApp Desk</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs text-foreground sm:grid-cols-2 sm:text-sm">
                <div className="flex items-start gap-2.5 rounded-xl bg-secondary/60 p-3.5">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-primary">
                      Makkah Entry via Jeddah (JED):
                    </strong>{" "}
                    Makkah has no airport; Makkah-first itineraries arrive at
                    Jeddah (JED) with ground or Haramain rail transfer.
                  </span>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl bg-secondary/60 p-3.5">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-primary">
                      Infant (&lt;2 yrs) Rule:
                    </strong>{" "}
                    Infants pay only the published infant PKR tariff and occupy{" "}
                    <span className="font-mono font-bold">0</span> hotel beds
                    and <span className="font-mono font-bold">0</span> vehicle
                    seats.
                  </span>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl bg-secondary/60 p-3.5">
                  <Building2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-primary">
                      Room &amp; On Request Tiers:
                    </strong>{" "}
                    Adults and Children count toward room beds. Any unpublished
                    tier displays On Request and can be quoted via WhatsApp.
                  </span>
                </div>

                <div className="flex items-start gap-2.5 rounded-xl bg-secondary/60 p-3.5">
                  <Compass
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-primary">
                      Visa &amp; Rawdah Support:
                    </strong>{" "}
                    {pkg.includesVisa
                      ? "Official Saudi Umrah e-visa and medical insurance included, plus Nusuk Rawdah permit guidance."
                      : "Visa assistance and Nusuk Rawdah permit guidance coordinated on request."}
                  </span>
                </div>
              </div>

              {pkg.giftedInclusions.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-text">
                    <Gift className="size-4" aria-hidden="true" />
                    <span>Complimentary Pilgrim Kit:</span>
                  </span>
                  {pkg.giftedInclusions.map((gift) => (
                    <span
                      key={gift}
                      className="rounded-lg bg-accent px-2.5 py-1 text-xs font-semibold text-primary"
                    >
                      {gift}
                    </span>
                  ))}
                </div>
              ) : null}

              <nav
                aria-label="Explore related Umrah gateways and services"
                className="flex flex-wrap items-center gap-2 border-t border-border pt-4"
              >
                <Link
                  href="/umrah-packages"
                  className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <span>All Umrah Packages</span>
                  <ArrowRight className="size-3" aria-hidden="true" />
                </Link>
                {primaryGatewayInfo &&
                resolvedEvergreenHubPath &&
                durationFacetDays ? (
                  <Link
                    href={resolvedEvergreenHubPath}
                    className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-primary/30 bg-accent px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    <span>
                      All {durationFacetDays} Days from{" "}
                      {primaryGatewayInfo.cityName}
                    </span>
                    <ArrowRight className="size-3" aria-hidden="true" />
                  </Link>
                ) : null}
                <Link
                  href="/umrah-packages/from-lahore"
                  className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  From Lahore (LHE)
                </Link>
                <Link
                  href="/umrah-packages/from-islamabad"
                  className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  From Islamabad (ISB)
                </Link>
                <Link
                  href="/umrah-packages/from-karachi"
                  className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  From Karachi (KHI)
                </Link>
                <Link
                  href="/group-tickets"
                  className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  Group Air Tickets
                </Link>
                <Link
                  href="/umrah-visa"
                  className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  Umrah Visa PKR Rates
                </Link>
                <Link
                  href="/faq"
                  className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  Pilgrimage FAQs
                </Link>
              </nav>
            </section>
          </div>
        </HaramainSectionReveal>
      </main>
    </div>
  )
}
