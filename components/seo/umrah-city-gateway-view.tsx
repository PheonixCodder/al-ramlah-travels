import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  Compass,
  HelpCircle,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { PublicBreadcrumbs } from "@/components/layout/breadcrumbs"
import { AirlineLogo } from "@/components/public/airline-logo"
import { ArabicText } from "@/components/public/arabic-text"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { UmrahFlightBoard } from "@/components/public/umrah/umrah-flight-board"
import { UMRAH_CITY_GATEWAY_PROFILES } from "@/components/seo/umrah-city-gateway-data"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  formatPkPhoneDisplay,
  toTelHref,
  type ResolvedCompanyInfo,
} from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import type { UmrahGatewayCorridorPageData } from "@/lib/seo/corridor-queries"
import {
  buildFaqPageJsonLd,
  JsonLd,
  ORGANIZATION_JSONLD_ID,
  WEBSITE_JSONLD_ID,
  type FaqJsonLdItem,
} from "@/lib/seo/json-ld"
import { CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import type { PublicGroupPackageDto } from "@/lib/seo/public-queries"
import {
  ALL_PAKISTAN_GATEWAY_CITIES,
  ALL_PAKISTAN_GATEWAY_CITY_SLUGS,
  type PakistanGatewayCityInfo,
  type UmrahGatewayCitySlug,
} from "@/lib/seo/slugs"
import {
  parseUmrahBoardSearchParams,
  type UmrahBoardFilterInput,
  type UmrahBoardResultDto,
} from "@/lib/umrah/flight-matrix-engine"
import { formatAirlineShortName } from "@/lib/umrah/display-formatters"

export interface UmrahCityGatewayViewProps {
  corridorData?: UmrahGatewayCorridorPageData
  boardData?: UmrahBoardResultDto
  activeFilters?: UmrahBoardFilterInput
  gateway?: PakistanGatewayCityInfo
  cityPackages?: ReadonlyArray<PublicGroupPackageDto>
  company: ResolvedCompanyInfo
}

function isTierOneSlug(slug: string): slug is UmrahGatewayCitySlug {
  return slug === "lahore" || slug === "karachi" || slug === "islamabad"
}

function formatCorridorDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate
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

function buildFallbackBoard(
  gateway: PakistanGatewayCityInfo,
  cityPackages: ReadonlyArray<PublicGroupPackageDto>
): UmrahBoardResultDto {
  const flights = cityPackages.slice(0, 20).map((pkg) => {
    const dep =
      pkg.departures.find(
        (d) =>
          d.departureCity?.airportCode?.toUpperCase() === gateway.airportCode
      ) ?? pkg.departures[0]
    const positivePrices = [
      pkg.sharingPricePkr,
      pkg.quintPricePkr,
      pkg.quadPricePkr,
      pkg.triplePricePkr,
      pkg.doublePricePkr,
    ].filter((n) => n > 0)
    const lowest =
      positivePrices.length > 0 ? Math.min(...positivePrices) : null

    return {
      packageId: pkg.id,
      departureId: dep?.id ?? null,
      slug: pkg.slug,
      batchCode: dep?.batchCode ?? null,
      title: pkg.title,
      tier: pkg.tier,
      packageMode: pkg.packageMode,
      durationDays: pkg.durationDays,
      makkahNights: pkg.makkahNights,
      madinahNights: pkg.madinahNights,
      gatewayCode: gateway.airportCode,
      gatewayCityName: gateway.cityName,
      arrivalAirportCode: "JED",
      returnAirportCode: "JED",
      sectorSummary: `${gateway.airportCode}-JED`,
      airlineName: pkg.airline?.name ?? null,
      airlineIataCode: pkg.airline?.iataCode ?? null,
      airlineLogoUrl: pkg.airline?.logoUrl ?? null,
      outboundFlightNumber: dep?.outboundFlightNumber ?? null,
      outboundDate: dep?.departureDate ?? null,
      outboundDepartureTime: null,
      outboundArrivalTime: null,
      outboundTimeWindow: null,
      returnFlightNumber: dep?.returnFlightNumber ?? null,
      returnDate: dep?.returnDate ?? null,
      returnDepartureTime: null,
      returnArrivalTime: null,
      baggageAllowance: dep?.baggageAllowance ?? null,
      mealIncluded: true,
      isDirect: pkg.airline?.isDirectAvailable ?? true,
      seatsRemaining: dep?.seatsRemaining ?? 0,
      totalSeats: dep?.totalSeats ?? 0,
      departureStatus:
        pkg.packageMode === "land_only"
          ? ("land_only" as const)
          : dep?.status === "filling_fast"
            ? ("filling_fast" as const)
            : dep?.status === "sold_out" || dep?.status === "closed"
              ? ("sold_out" as const)
              : ("open" as const),
      includesVisa: pkg.includesVisa,
      includesTransport: pkg.includesTransport,
      includesZiyarat: pkg.includesZiyarat,
      totalOptionsCount: 1 + (pkg.multiHotelOptions?.length ?? 0),
      matchingOptionsCount: 1 + (pkg.multiHotelOptions?.length ?? 0),
      lowestMatchingPkr: lowest,
      lowestMatchingRoomType: pkg.quadPricePkr > 0 ? ("quad" as const) : null,
      previewOption: null,
      closestMakkahMeters:
        pkg.makkahHotel?.distanceMeters ?? pkg.makkahDistanceMeters ?? null,
      infantPricePkr: pkg.infantPricePkr,
      isFeatured: pkg.isFeatured,
    }
  })

  return {
    dateStrip: [],
    facets: {
      departureCities: [
        {
          value: gateway.airportCode,
          label: `${gateway.cityName} (${gateway.airportCode})`,
          count: flights.length,
        },
      ],
      makkahDistanceBands: [],
      makkahRoads: [],
      makkahHotels: [],
      madinahDistanceBands: [],
      madinahRoads: [],
      madinahHotels: [],
      airlines: [],
      arrivalAirports: [],
      departureTimes: [],
      durations: [],
    },
    flights,
    totalFlights: flights.length,
    totalMatchingCombinations: flights.reduce(
      (sum, f) => sum + f.matchingOptionsCount,
      0
    ),
    totalAllFlights: flights.length,
    page: 1,
    pageSize: 20,
    hasMore: false,
    updatedAtIso: new Date().toISOString(),
  }
}

function buildRegionalFaqs(gateway: PakistanGatewayCityInfo): FaqJsonLdItem[] {
  return [
    {
      question: `How do pilgrims book Umrah packages departing from ${gateway.cityName} (${gateway.airportCode})?`,
      answer: `Browse confirmed flight departures from ${gateway.airportName} (${gateway.airportCode}) above, select your preferred Makkah and Madinah hotel combination, and submit your passenger count to receive an instant reference code and digital document upload link.`,
    },
    {
      question: `Which airlines operate Umrah flights from ${gateway.cityName} (${gateway.airportCode}) to Saudi Arabia?`,
      answer: `${gateway.directCarriersSummary} Exact flight numbers, baggage allowances, and departure times are displayed on every flight card above.`,
    },
    {
      question: `Where do Makkah-first Umrah flights from ${gateway.cityName} land in Saudi Arabia?`,
      answer: `Makkah has no civilian airport, so all Makkah-first itineraries departing ${gateway.cityName} (${gateway.airportCode}) arrive via Jeddah (JED) with coordinated ground or Haramain High-Speed Rail transfers, while Madinah-first itineraries land directly at Madinah (MED).`,
    },
    {
      question: `How are infants under 2 years priced on ${gateway.cityName} Umrah packages?`,
      answer: `Adults and Children (2-11 years) occupy hotel beds and ground transport seats. Infants under 2 years occupy 0 hotel beds and 0 coach seats and pay only the published infant PKR tariff covering Saudi Umrah e-visa and lap-infant ticket.`,
    },
  ]
}

export function UmrahCityGatewayView({
  corridorData,
  boardData,
  activeFilters,
  gateway: fallbackGateway,
  cityPackages = [],
  company,
}: UmrahCityGatewayViewProps): React.ReactElement {
  const gateway = corridorData?.gateway ?? fallbackGateway
  if (!gateway) {
    throw new Error("UmrahCityGatewayView requires corridorData or gateway")
  }

  const effectiveBoard =
    boardData ??
    corridorData?.boardInitialData ??
    buildFallbackBoard(gateway, cityPackages)

  const effectiveFilters: UmrahBoardFilterInput =
    activeFilters ??
    parseUmrahBoardSearchParams({ departureCities: gateway.airportCode })

  const stats = corridorData?.stats ?? {
    lowestPackagePkr:
      effectiveBoard.flights
        .map((f) => f.lowestMatchingPkr)
        .filter((p): p is number => p !== null && p > 0)
        .sort((a, b) => a - b)[0] ?? null,
    upcomingFlightsCount: effectiveBoard.totalFlights,
    totalCombinationsCount: effectiveBoard.totalMatchingCombinations,
    closestHaramMeters:
      effectiveBoard.flights
        .map((f) => f.closestMakkahMeters)
        .filter((m): m is number => m !== null)
        .sort((a, b) => a - b)[0] ?? null,
  }

  const priceByDate = corridorData?.priceByDate ?? []
  const priceByAirline = corridorData?.priceByAirline ?? []
  const otherGateways =
    corridorData?.otherGateways ??
    ALL_PAKISTAN_GATEWAY_CITY_SLUGS.filter((s) => s !== gateway.slug).map(
      (s) => ALL_PAKISTAN_GATEWAY_CITIES[s]
    )

  const tierOneProfile = isTierOneSlug(gateway.slug)
    ? UMRAH_CITY_GATEWAY_PROFILES[gateway.slug]
    : null
  const faqs = tierOneProfile ? tierOneProfile.faqs : buildRegionalFaqs(gateway)

  const spokeUrl = `${CANONICAL_ORIGIN}/umrah-packages/${gateway.routeSegment}`
  const collectionJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${spokeUrl}#collection`,
    url: spokeUrl,
    name: `Umrah Packages from ${gateway.cityName} (${gateway.airportCode})`,
    description: `Compare fixed-departure Umrah flight and hotel packages from ${gateway.airportName} (${gateway.airportCode}) in Pakistani Rupees (PKR).`,
    inLanguage: "en-PK",
    isPartOf: { "@id": WEBSITE_JSONLD_ID },
    provider: { "@id": ORGANIZATION_JSONLD_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: effectiveBoard.flights.length,
      itemListElement: effectiveBoard.flights.map((f, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: f.title,
        url: `${CANONICAL_ORIGIN}/umrah-packages/${encodeURIComponent(f.slug)}`,
      })),
    },
  }

  const faqJsonLd = buildFaqPageJsonLd(faqs)
  const schemas = faqJsonLd ? [collectionJsonLd, faqJsonLd] : [collectionJsonLd]

  const whatsappHref = toWaMeUrl(
    company.primaryWhatsapp,
    tierOneProfile?.whatsappPrefillMessage ??
      `Assalam-o-Alaikum Al Ramlah Travels, please share upcoming Umrah packages departing from ${gateway.cityName} (${gateway.airportCode}) in PKR.`
  )
  const primaryTelHref = toTelHref(company.primaryWhatsapp)
  const primaryPhoneDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={schemas} />

      {/* 1. Breadcrumbs + Emerald Corridor Header */}
      <header className="relative overflow-hidden border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div
          aria-hidden="true"
          className="bg-haramain-dark-pattern pointer-events-none absolute inset-0 opacity-45"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <PublicBreadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Umrah Packages", href: "/umrah-packages" },
              {
                label: `From ${gateway.cityName} (${gateway.airportCode})`,
                href: `/umrah-packages/${gateway.routeSegment}`,
              },
            ]}
            tone="dark"
          />

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="flex max-w-3xl min-w-0 flex-col gap-2">
              <h1 className="text-3xl font-bold tracking-[-0.02em] text-white sm:text-4xl">
                Umrah Packages from {gateway.cityName} ({gateway.airportCode})
              </h1>

              <div className="flex flex-wrap items-center gap-2.5">
                <ArabicText className="text-sm font-semibold text-gold">
                  {BRAND_ARABIC_NAME}
                </ArabicText>
                {stats.lowestPackagePkr !== null &&
                stats.lowestPackagePkr > 0 ? (
                  <span className="rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-gold-foreground tabular-nums">
                    Starting from {formatPkr(stats.lowestPackagePkr)}
                  </span>
                ) : (
                  <span className="rounded-full bg-sidebar-accent px-3 py-0.5 text-xs font-semibold text-gold">
                    {gateway.province}
                  </span>
                )}
              </div>

              <p className="text-xs leading-relaxed text-sidebar-foreground/85 sm:text-sm">
                {tierOneProfile?.answerFirstLead ?? gateway.terminalBriefing}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/?departureCity=${gateway.airportCode}#journey-builder`}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-gold-foreground shadow-2xs transition-colors hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none"
              >
                <Compass className="size-3.5" aria-hidden="true" />
                <span>Custom {gateway.airportCode} Plan</span>
              </Link>

              <Link
                href="/custom-umrah"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none"
              >
                <Sparkles className="size-3.5 text-gold" aria-hidden="true" />
                <span>5-Pillar Builder</span>
              </Link>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none"
              >
                <MessageCircle
                  className="size-3.5 text-gold"
                  aria-hidden="true"
                />
                <span>{gateway.cityName} Desk</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* 2. 4 KPI Stat Cards */}
        <section
          aria-label={`${gateway.cityName} Umrah corridor key figures`}
          className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
        >
          <Card className="gap-1 rounded-2xl border border-border px-4 py-4 shadow-2xs ring-0">
            <span className="text-xs font-semibold text-muted-foreground">
              Lowest Package Fare
            </span>
            <span className="text-xl font-bold text-primary tabular-nums">
              {stats.lowestPackagePkr !== null && stats.lowestPackagePkr > 0
                ? formatPkr(stats.lowestPackagePkr)
                : "On Request"}
            </span>
            <span className="text-xs text-muted-foreground">
              Per adult bed, live PKR
            </span>
          </Card>

          <Card className="gap-1 rounded-2xl border border-border px-4 py-4 shadow-2xs ring-0">
            <span className="text-xs font-semibold text-muted-foreground">
              Upcoming Flights
            </span>
            <span className="text-xl font-bold text-foreground tabular-nums">
              {stats.upcomingFlightsCount}
            </span>
            <span className="text-xs text-muted-foreground">
              Active {gateway.airportCode} departures
            </span>
          </Card>

          <Card className="gap-1 rounded-2xl border border-border px-4 py-4 shadow-2xs ring-0">
            <span className="text-xs font-semibold text-muted-foreground">
              Hotel Combinations
            </span>
            <span className="text-xl font-bold text-foreground tabular-nums">
              {stats.totalCombinationsCount.toLocaleString()}
            </span>
            <span className="text-xs text-muted-foreground">
              Makkah &amp; Madinah pairs
            </span>
          </Card>

          <Card className="gap-1 rounded-2xl border border-border px-4 py-4 shadow-2xs ring-0">
            <span className="text-xs font-semibold text-muted-foreground">
              Closest Haram Stay
            </span>
            <span className="text-xl font-bold text-foreground tabular-nums">
              {stats.closestHaramMeters !== null
                ? `${stats.closestHaramMeters} m`
                : "Courtyard"}
            </span>
            <span className="text-xs text-muted-foreground">
              Masjid al-Haram proximity
            </span>
          </Card>
        </section>

        {/* 3. Live Interactive UmrahFlightBoard Locked to Gateway */}
        <section
          aria-labelledby="city-board-heading"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1">
            <h2
              id="city-board-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-foreground"
            >
              {gateway.cityName} ({gateway.airportCode}) Live Flight &amp; Hotel
              Explorer
            </h2>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Expand any {gateway.airportCode} departure to compare Makkah and
              Madinah hotels across Sharing, Quint, Quad, Triple, and Double
              rooms.
            </p>
          </div>

          <UmrahFlightBoard
            initialBoard={effectiveBoard}
            initialFilters={effectiveFilters}
            agencyWhatsapp={company.primaryWhatsapp}
            lockedGatewayCode={gateway.airportCode}
            lockedGatewayName={gateway.cityName}
            basePath={`/umrah-packages/${gateway.routeSegment}`}
          />
        </section>

        {/* 4. 2-Column Data Comparison Section */}
        <section
          aria-labelledby="corridor-comparison-heading"
          className="flex flex-col gap-4"
        >
          <h2
            id="corridor-comparison-heading"
            className="text-2xl font-bold tracking-[-0.02em] text-foreground"
          >
            {gateway.cityName} ({gateway.airportCode}) Price Breakdown by Date
            &amp; Airline
          </h2>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left: Price by Departure Date */}
            <Card className="gap-0 rounded-2xl border border-border py-0 shadow-2xs ring-0">
              <CardHeader className="border-b border-border px-5 py-4">
                <h3 className="text-base font-bold text-foreground">
                  Umrah Package Price by Departure Date
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Chronological lowest PKR fare across upcoming{" "}
                  {gateway.airportCode} departures.
                </p>
              </CardHeader>

              {priceByDate.length > 0 ? (
                <div
                  tabIndex={0}
                  className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Table className="text-left text-xs sm:text-sm">
                    <TableCaption className="sr-only">
                      Umrah package price by departure date from{" "}
                      {gateway.cityName}
                    </TableCaption>
                    <TableHeader className="bg-secondary">
                      <TableRow className="border-border hover:bg-secondary">
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 font-bold whitespace-normal text-primary"
                        >
                          Departure Date
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-3 py-2.5 font-bold whitespace-normal text-primary"
                        >
                          Flights / Seats
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 text-right font-bold whitespace-normal text-primary"
                        >
                          Lowest Fare
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-foreground">
                      {priceByDate.slice(0, 12).map((row) => (
                        <TableRow
                          key={row.date}
                          className="border-border hover:bg-secondary/40"
                        >
                          <TableCell className="px-4 py-3 text-xs font-semibold whitespace-normal tabular-nums">
                            {formatCorridorDate(row.date)}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-xs whitespace-normal text-muted-foreground tabular-nums">
                            <span className="font-semibold text-foreground">
                              {row.flightsCount}
                            </span>{" "}
                            flight{row.flightsCount === 1 ? "" : "s"} (
                            <span>{row.seatsCount}</span> seats)
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right whitespace-normal">
                            <div className="inline-flex items-center justify-end gap-2">
                              {row.isCheapest ? (
                                <Badge className="h-auto bg-status-success-bg px-2 py-0.5 text-xs font-bold text-status-success">
                                  Cheapest
                                </Badge>
                              ) : null}
                              <span className="font-bold text-primary tabular-nums">
                                {formatPkr(row.lowestPackagePkr)}
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-6 text-xs text-muted-foreground">
                  Upcoming {gateway.airportCode} seasonal date tables publish
                  automatically as airline groups open.
                </div>
              )}
            </Card>

            {/* Right: Packages by Airline */}
            <Card className="gap-0 rounded-2xl border border-border py-0 shadow-2xs ring-0">
              <CardHeader className="border-b border-border px-5 py-4">
                <h3 className="text-base font-bold text-foreground">
                  Umrah Packages by Airline
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Carriers operating Umrah departures out of{" "}
                  {gateway.airportName}.
                </p>
              </CardHeader>

              {priceByAirline.length > 0 ? (
                <div
                  tabIndex={0}
                  className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Table className="text-left text-xs sm:text-sm">
                    <TableCaption className="sr-only">
                      Umrah packages by airline departing {gateway.cityName}
                    </TableCaption>
                    <TableHeader className="bg-secondary">
                      <TableRow className="border-border hover:bg-secondary">
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 font-bold whitespace-normal text-primary"
                        >
                          Airline
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-3 py-2.5 font-bold whitespace-normal text-primary"
                        >
                          Durations
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 text-right font-bold whitespace-normal text-primary"
                        >
                          Starting From
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-foreground">
                      {priceByAirline.map((row) => {
                        const shortAirline = formatAirlineShortName(
                          row.airlineName,
                          row.airlineIata
                        )
                        return (
                          <TableRow
                            key={`${row.airlineName}-${row.airlineIata ?? ""}`}
                            className="border-border hover:bg-secondary/40"
                          >
                            <TableCell className="px-4 py-3 whitespace-normal">
                              <div className="flex items-center gap-2.5">
                                <AirlineLogo
                                  iataCode={row.airlineIata}
                                  airlineName={shortAirline}
                                  size="sm"
                                />
                                <div>
                                  <span className="block text-xs font-semibold text-foreground">
                                    {shortAirline}
                                  </span>
                                  <span className="text-xs text-muted-foreground tabular-nums">
                                    {row.flightsCount} flight
                                    {row.flightsCount === 1 ? "" : "s"}
                                  </span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="px-3 py-3 text-xs whitespace-normal text-muted-foreground tabular-nums">
                              {row.durations.map((d) => `${d}D`).join(", ")}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-right font-bold text-primary tabular-nums">
                              {formatPkr(row.lowestPackagePkr)}
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-6 text-xs leading-relaxed text-muted-foreground">
                  {gateway.directCarriersSummary}
                </div>
              )}
            </Card>
          </div>
        </section>

        {/* 5. City-Tailored Operations, Readiness & FAQs */}
        <HaramainSectionReveal>
          <div className="flex flex-col gap-8">
            {tierOneProfile ? (
              <>
                <section>
                  <Card className="gap-5 rounded-2xl border border-border px-6 py-6 shadow-2xs ring-0 sm:px-8 sm:py-8">
                    <div className="flex flex-col gap-1.5">
                      <h2 className="text-2xl font-bold tracking-[-0.02em] text-foreground">
                        {tierOneProfile.conciergeSectionHeading}
                      </h2>
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-text">
                        <ShieldCheck className="size-3.5" aria-hidden="true" />
                        <span>{gateway.province} Pilgrim Intake</span>
                      </p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {tierOneProfile.conciergeSectionIntro}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      {tierOneProfile.conciergeSteps.map((step) => (
                        <div
                          key={step.stepCode}
                          className="flex flex-col gap-2 rounded-xl bg-secondary/65 p-5"
                        >
                          <h3 className="text-sm font-bold text-primary">
                            {step.title}
                          </h3>
                          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                            {step.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  </Card>
                </section>

                <section className="flex flex-col gap-5">
                  <h2 className="text-2xl font-bold tracking-[-0.02em] text-foreground">
                    {tierOneProfile.logisticsSectionHeading}
                  </h2>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {tierOneProfile.logisticsPillars.map((pillar) => (
                      <Card
                        key={pillar.heading}
                        className="gap-2 rounded-2xl border border-border px-5 py-5 shadow-2xs ring-0"
                      >
                        <Badge
                          variant="outline"
                          className="h-auto self-start border-gold-border bg-secondary px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                        >
                          {pillar.badge}
                        </Badge>
                        <h3 className="text-base font-bold text-primary">
                          {pillar.heading}
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {pillar.body}
                        </p>
                      </Card>
                    ))}
                  </div>

                  <Card className="gap-3 rounded-2xl border border-border px-6 py-6 shadow-2xs ring-0">
                    <div className="flex items-center gap-2 text-gold-text">
                      <MapPin className="size-4 shrink-0" aria-hidden="true" />
                      <h3 className="text-lg font-bold text-primary">
                        {tierOneProfile.catchmentHeading}
                      </h3>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {tierOneProfile.catchmentNarrative}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {gateway.catchmentCities.map((c) => (
                        <Badge
                          key={c}
                          variant="outline"
                          className="h-auto border-border bg-secondary px-3 py-1 text-xs font-medium text-foreground"
                        >
                          {c}
                        </Badge>
                      ))}
                    </div>
                  </Card>
                </section>
              </>
            ) : (
              <section>
                <Card className="gap-4 rounded-2xl border border-border px-6 py-6 shadow-2xs ring-0 sm:px-8 sm:py-8">
                  <h2 className="text-2xl font-bold tracking-[-0.02em] text-foreground">
                    Departing from {gateway.airportName} ({gateway.airportCode})
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {gateway.terminalBriefing} {gateway.directCarriersSummary}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {gateway.catchmentCities.map((c) => (
                      <Badge
                        key={c}
                        variant="outline"
                        className="h-auto border-border bg-secondary px-3 py-1 text-xs font-medium text-foreground"
                      >
                        {c}
                      </Badge>
                    ))}
                  </div>
                </Card>
              </section>
            )}

            {/* Departure Readiness Summary */}
            <section aria-labelledby="readiness-summary-heading">
              <Card className="gap-4 rounded-2xl border border-border px-6 py-6 shadow-2xs ring-0">
                <h2
                  id="readiness-summary-heading"
                  className="text-xl font-bold tracking-[-0.02em] text-foreground"
                >
                  {gateway.cityName} ({gateway.airportCode}) Departure Readiness
                  Summary
                </h2>
                <div
                  tabIndex={0}
                  className="overflow-x-auto rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Table className="text-left text-xs sm:text-sm">
                    <TableCaption className="sr-only">
                      Airport check-in and carrier readiness for{" "}
                      {gateway.cityName} ({gateway.airportCode})
                    </TableCaption>
                    <TableHeader className="bg-secondary">
                      <TableRow className="border-border hover:bg-secondary">
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 font-bold whitespace-normal text-primary"
                        >
                          {gateway.airportCode} Checkpoint
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 font-bold whitespace-normal text-primary"
                        >
                          {gateway.cityName} Readiness Requirement
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="text-muted-foreground">
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-2.5 font-semibold whitespace-normal text-foreground">
                          {gateway.airportName} ({gateway.airportCode}) Check-In
                        </TableCell>
                        <TableCell className="px-4 py-2.5 whitespace-normal">
                          Arrive 4 hours prior to {gateway.airportCode}{" "}
                          international departure from {gateway.province} with
                          printed Saudi Umrah e-visa and confirmed hotel voucher
                          (serving{" "}
                          {gateway.catchmentCities.slice(0, 3).join(", ")}).
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-2.5 font-semibold whitespace-normal text-foreground">
                          {gateway.cityName} Makkah-First Arrival &amp; Carriers
                        </TableCell>
                        <TableCell className="px-4 py-2.5 whitespace-normal">
                          Makkah-first {gateway.cityName} departures enter via
                          Jeddah (JED) for ground or rail transfer.{" "}
                          {gateway.directCarriersSummary}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </section>

            {/* City-Specific FAQs (1:1 DOM-to-JSON-LD Parity) */}
            <section>
              <Card className="gap-5 rounded-2xl border border-border px-6 py-6 shadow-2xs ring-0 sm:px-8 sm:py-8">
                <div className="flex items-center gap-2">
                  <HelpCircle
                    className="size-5 text-gold-text"
                    aria-hidden="true"
                  />
                  <h2 className="text-2xl font-bold tracking-[-0.02em] text-foreground">
                    {tierOneProfile?.faqSectionHeading ??
                      `Frequently Asked Questions: Umrah from ${gateway.cityName} (${gateway.airportCode})`}
                  </h2>
                </div>

                <dl className="divide-y divide-border">
                  {faqs.map((faq) => (
                    <div
                      key={faq.question}
                      className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0"
                    >
                      <dt className="text-sm font-bold text-primary sm:text-base">
                        {faq.question}
                      </dt>
                      <dd className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {faq.answer}
                      </dd>
                    </div>
                  ))}
                </dl>
              </Card>
            </section>

            {/* 6. Other Departure Gateways & Corridor Pills */}
            <footer>
              <Card className="gap-5 rounded-2xl border border-border px-6 py-6 shadow-2xs ring-0">
                <div className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-lg font-bold tracking-[-0.02em] text-foreground">
                      Other Pakistani Gateways &amp; Flight Corridors
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Direct hotline:{" "}
                      <a
                        href={primaryTelHref}
                        className="inline-flex min-h-6 items-center gap-1 rounded-sm font-semibold text-primary tabular-nums underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                      >
                        <Phone className="size-3" aria-hidden="true" />
                        <span>{primaryPhoneDisplay}</span>
                      </a>
                    </p>
                  </div>

                  <Link
                    href={`/?departureCity=${gateway.airportCode}#journey-builder`}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  >
                    <span>Start {gateway.airportCode} Custom Quote</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <nav
                  aria-label="Other departure gateways and pilgrimage corridors"
                  className="flex flex-wrap gap-2"
                >
                  {otherGateways.map((sib) => (
                    <Link
                      key={sib.slug}
                      href={`/umrah-packages/${sib.routeSegment}`}
                      className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                    >
                      Umrah from {sib.cityName} ({sib.airportCode})
                    </Link>
                  ))}
                  <Link
                    href={`/group-tickets/${gateway.slug}-to-jeddah`}
                    className="inline-flex min-h-8 items-center rounded-xl border border-gold-border bg-accent/50 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    {gateway.cityName} to Jeddah Group Flights
                  </Link>
                  <Link
                    href="/custom-umrah"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    Custom Umrah Builder
                  </Link>
                  <Link
                    href="/umrah-packages"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    All Umrah Packages
                  </Link>
                  <Link
                    href="/group-tickets"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    Group Air Tickets
                  </Link>
                  <Link
                    href="/umrah-visa"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    Umrah E-Visa Rates
                  </Link>
                  <Link
                    href="/hotels/makkah"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    Makkah Hotels
                  </Link>
                  <Link
                    href="/hotels/madinah"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    Madinah Hotels
                  </Link>
                  <Link
                    href="/ziyarat"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    Ziyarat Guide
                  </Link>
                  <Link
                    href="/hajj-2027"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    Hajj 2027
                  </Link>
                  <Link
                    href="/faq"
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    Pilgrim FAQs
                  </Link>
                </nav>
              </Card>
            </footer>
          </div>
        </HaramainSectionReveal>
      </main>
    </div>
  )
}
