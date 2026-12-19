import * as React from "react"
import Link from "next/link"
import { ArrowRight, MapPin, Phone, ShieldCheck } from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { AirlineLogo } from "@/components/public/airline-logo"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { formatPkr } from "@/components/public/public-utils"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import {
  CorridorInsightsTabs,
  type CorridorInsightTabItem,
} from "@/components/public/umrah/corridor-insights-tabs"
import { UmrahCategoryHeader } from "@/components/public/umrah/umrah-category-shell"
import { UmrahFlightBoard } from "@/components/public/umrah/umrah-flight-board"
import { UMRAH_CITY_GATEWAY_PROFILES } from "@/components/seo/umrah-city-gateway-data"
import { Badge } from "@/components/ui/badge"
import {
  formatPkPhoneDisplay,
  toTelHref,
  type ResolvedCompanyInfo,
} from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import { formatDisplayDate } from "@/lib/domain/date-formatters"
import type { UmrahGatewayCorridorPageData } from "@/lib/seo/corridor-queries"
import {
  buildBreadcrumbJsonLd,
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
import { getGatewayNavigationFacets } from "@/lib/seo/umrah-facets"
import { formatAirlineShortName } from "@/lib/umrah/display-formatters"
import {
  parseUmrahBoardSearchParams,
  type UmrahBoardFilterInput,
  type UmrahBoardResultDto,
} from "@/lib/umrah/flight-matrix-engine"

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
  const gatewayFacetLinks = getGatewayNavigationFacets(gateway)
  const durationFacetLinks = gatewayFacetLinks.filter(
    (item) => item.kind === "duration"
  )
  const monthFacetLinks = gatewayFacetLinks.filter(
    (item) => item.kind === "month"
  )
  const tierFacetLinks = gatewayFacetLinks.filter(
    (item) => item.kind === "tier"
  )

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

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Umrah Packages", href: "/umrah-packages" },
    {
      label: `From ${gateway.cityName} (${gateway.airportCode})`,
      href: `/umrah-packages/${gateway.routeSegment}`,
    },
  ]

  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs)
  const faqJsonLd = buildFaqPageJsonLd(faqs)
  const schemas = faqJsonLd
    ? [collectionJsonLd, faqJsonLd, breadcrumbJsonLd]
    : [collectionJsonLd, breadcrumbJsonLd]

  const primaryTelHref = toTelHref(company.primaryWhatsapp)
  const primaryPhoneDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)

  const insightTabs: CorridorInsightTabItem[] = [
    {
      id: "fares",
      label: "Fares by Date & Airline",
      badge:
        priceByDate.length > 0 ? `${priceByDate.length} dates` : undefined,
      content: (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Left: Price by Departure Date */}
          <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="border-b border-border px-5 py-4">
              <h3 className="text-base font-bold text-foreground">
                Umrah Package Price by Departure Date
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Chronological lowest PKR fare across upcoming{" "}
                {gateway.airportCode} departures.
              </p>
            </div>

            {priceByDate.length > 0 ? (
              <ResponsiveDataTable
                caption={`Umrah package price by departure date from ${gateway.cityName}`}
              >
                <ResponsiveTableHeader>
                  <ResponsiveTableRow className="border-border hover:bg-secondary">
                    <ResponsiveTableHead className="md:py-2.5">
                      Departure Date
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:px-3 md:py-2.5">
                      Flights / Seats
                    </ResponsiveTableHead>
                    <ResponsiveTableHead align="right" className="md:py-2.5">
                      Lowest Fare
                    </ResponsiveTableHead>
                  </ResponsiveTableRow>
                </ResponsiveTableHeader>
                <ResponsiveTableBody
                  mobileInitialRows={8}
                  mobileItemLabel="departure dates"
                  className="text-foreground"
                >
                  {priceByDate.slice(0, 12).map((row) => (
                    <ResponsiveTableRow
                      key={row.date}
                      className="border-border hover:bg-secondary/40"
                    >
                      <ResponsiveDataCell
                        isRowHeader
                        className="font-mono tabular-nums md:py-3"
                      >
                        {formatDisplayDate(row.date, row.date)}
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Flights / Seats"
                        mobileLayout="inline"
                        className="md:px-3 md:py-3"
                        valueClassName="text-xs text-muted-foreground tabular-nums"
                      >
                        <span className="font-mono font-semibold text-foreground">
                          {row.flightsCount}
                        </span>{" "}
                        flight{row.flightsCount === 1 ? "" : "s"} (
                        <span className="font-mono">{row.seatsCount}</span>{" "}
                        seats)
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Lowest Fare"
                        mobileLayout="inline"
                        align="right"
                        className="md:py-3"
                      >
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          {row.isCheapest ? (
                            <Badge className="h-auto bg-status-success-bg px-2 py-0.5 text-xs font-bold text-status-success">
                              Cheapest
                            </Badge>
                          ) : null}
                          <span className="font-mono font-bold text-primary tabular-nums">
                            {formatPkr(row.lowestPackagePkr)}
                          </span>
                        </div>
                      </ResponsiveDataCell>
                    </ResponsiveTableRow>
                  ))}
                </ResponsiveTableBody>
              </ResponsiveDataTable>
            ) : (
              <div className="p-6 text-xs text-muted-foreground">
                Upcoming {gateway.airportCode} seasonal date tables publish
                automatically as airline groups open.
              </div>
            )}
          </div>

          {/* Right: Packages by Airline */}
          <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="border-b border-border px-5 py-4">
              <h3 className="text-base font-bold text-foreground">
                Umrah Packages by Airline
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Carriers operating Umrah departures out of {gateway.airportName}
                .
              </p>
            </div>

            {priceByAirline.length > 0 ? (
              <ResponsiveDataTable
                caption={`Umrah packages by airline departing ${gateway.cityName}`}
              >
                <ResponsiveTableHeader>
                  <ResponsiveTableRow className="border-border hover:bg-secondary">
                    <ResponsiveTableHead className="md:py-2.5">
                      Airline
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:px-3 md:py-2.5">
                      Durations
                    </ResponsiveTableHead>
                    <ResponsiveTableHead align="right" className="md:py-2.5">
                      Starting From
                    </ResponsiveTableHead>
                  </ResponsiveTableRow>
                </ResponsiveTableHeader>
                <ResponsiveTableBody className="text-foreground">
                  {priceByAirline.map((row) => {
                    const shortAirline = formatAirlineShortName(
                      row.airlineName,
                      row.airlineIata
                    )
                    return (
                      <ResponsiveTableRow
                        key={`${row.airlineName}-${row.airlineIata ?? ""}`}
                        className="border-border hover:bg-secondary/40"
                      >
                        <ResponsiveDataCell isRowHeader className="md:py-3">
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
                                <span className="font-mono">
                                  {row.flightsCount}
                                </span>{" "}
                                flight{row.flightsCount === 1 ? "" : "s"}
                              </span>
                            </div>
                          </div>
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Durations"
                          mobileLayout="inline"
                          className="md:px-3 md:py-3"
                          valueClassName="font-mono text-xs text-muted-foreground tabular-nums"
                        >
                          {row.durations.map((d) => `${d}D`).join(", ")}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Starting From"
                          mobileLayout="inline"
                          align="right"
                          className="md:py-3"
                          valueClassName="font-mono font-bold text-primary tabular-nums"
                        >
                          {formatPkr(row.lowestPackagePkr)}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )
                  })}
                </ResponsiveTableBody>
              </ResponsiveDataTable>
            ) : (
              <div className="p-6 text-xs leading-relaxed text-muted-foreground">
                {gateway.directCarriersSummary}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "airport",
      label: `${gateway.airportCode} Airport & Logistics`,
      content: (
        <div className="flex flex-col gap-6">
          {/* Departure Readiness Summary */}
          <section
            aria-labelledby="readiness-summary-heading"
            className="overflow-hidden rounded-2xl border border-border bg-card"
          >
            <div className="border-b border-border px-5 py-4 sm:px-6">
              <h2
                id="readiness-summary-heading"
                className="font-heading text-xl font-bold tracking-[-0.02em] text-foreground"
              >
                {gateway.cityName} ({gateway.airportCode}) Departure Readiness
                Summary
              </h2>
            </div>
            <ResponsiveDataTable
              caption={`Airport check-in and carrier readiness for ${gateway.cityName} (${gateway.airportCode})`}
            >
              <ResponsiveTableHeader>
                <ResponsiveTableRow className="border-border hover:bg-secondary">
                  <ResponsiveTableHead className="md:py-2.5">
                    {gateway.airportCode} Checkpoint
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="md:py-2.5">
                    {gateway.cityName} Readiness Requirement
                  </ResponsiveTableHead>
                </ResponsiveTableRow>
              </ResponsiveTableHeader>
              <ResponsiveTableBody className="text-muted-foreground">
                <ResponsiveTableRow className="border-border hover:bg-transparent">
                  <ResponsiveDataCell isRowHeader className="md:py-3">
                    {gateway.airportName} ({gateway.airportCode}) Check-In
                  </ResponsiveDataCell>
                  <ResponsiveDataCell
                    label={`${gateway.cityName} Readiness Requirement`}
                    mobileLayout="stacked"
                    className="md:py-3"
                    valueClassName="text-xs leading-relaxed text-muted-foreground sm:text-sm"
                  >
                    Arrive 4 hours prior to {gateway.airportCode} international
                    departure from {gateway.province} with printed Saudi Umrah
                    e-visa and confirmed hotel voucher (serving{" "}
                    {gateway.catchmentCities.slice(0, 3).join(", ")}).
                  </ResponsiveDataCell>
                </ResponsiveTableRow>
                <ResponsiveTableRow className="border-border hover:bg-transparent">
                  <ResponsiveDataCell isRowHeader className="md:py-3">
                    {gateway.cityName} Makkah-First Arrival &amp; Carriers
                  </ResponsiveDataCell>
                  <ResponsiveDataCell
                    label={`${gateway.cityName} Readiness Requirement`}
                    mobileLayout="stacked"
                    className="md:py-3"
                    valueClassName="text-xs leading-relaxed text-muted-foreground sm:text-sm"
                  >
                    Makkah-first {gateway.cityName} departures enter via Jeddah
                    (JED) for ground or rail transfer.{" "}
                    {gateway.directCarriersSummary}
                  </ResponsiveDataCell>
                </ResponsiveTableRow>
              </ResponsiveTableBody>
            </ResponsiveDataTable>
          </section>

          {tierOneProfile ? (
            <>
              <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
                <div className="flex flex-col gap-2">
                  <h2 className="font-heading text-2xl font-bold tracking-[-0.02em] text-foreground">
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

                <div className="grid grid-cols-1 divide-y divide-border border-t border-border pt-5 md:grid-cols-3 md:divide-x md:divide-y-0">
                  {tierOneProfile.conciergeSteps.map((step) => (
                    <div
                      key={step.stepCode}
                      className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 md:px-5 md:py-0 md:first:pl-0 md:last:pr-0"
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
              </section>

              <section className="flex flex-col gap-4">
                <h2 className="font-heading text-2xl font-bold tracking-[-0.02em] text-foreground">
                  {tierOneProfile.logisticsSectionHeading}
                </h2>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {tierOneProfile.logisticsPillars.map((pillar) => (
                    <article
                      key={pillar.heading}
                      className="flex min-w-0 flex-col gap-2.5 rounded-2xl border border-border bg-card p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-base font-bold text-primary">
                          {pillar.heading}
                        </h3>
                        <Badge
                          variant="outline"
                          className="h-auto shrink-0 border-gold-border bg-secondary px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                        >
                          {pillar.badge}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {pillar.body}
                      </p>
                    </article>
                  ))}
                </div>

                <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-start gap-2 text-gold-text">
                    <MapPin
                      className="mt-1 size-4 shrink-0"
                      aria-hidden="true"
                    />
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
                </div>
              </section>
            </>
          ) : (
            <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:p-8">
              <h2 className="font-heading text-2xl font-bold tracking-[-0.02em] text-foreground">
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
            </section>
          )}
        </div>
      ),
    },
    {
      id: "routes",
      label: `${gateway.cityName} Durations, Months & Routes`,
      content: (
        <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-col gap-4">
            <h2 className="font-heading text-xl font-bold tracking-[-0.02em] text-foreground">
              Browse {gateway.cityName} ({gateway.airportCode}) Umrah by
              Duration, Departure Month &amp; Hotel Tier
            </h2>

            <nav
              aria-label={`${gateway.cityName} Umrah duration, month, and tier filters`}
              className="flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                {durationFacetLinks.map((link) => (
                  <Link
                    key={link.slug}
                    href={link.href}
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    {link.anchorText}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {monthFacetLinks.map((link) => (
                  <Link
                    key={link.slug}
                    href={link.href}
                    className="inline-flex min-h-8 items-center rounded-xl border border-gold-border bg-accent/45 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    {link.anchorText}
                  </Link>
                ))}
                {tierFacetLinks.map((link) => (
                  <Link
                    key={link.slug}
                    href={link.href}
                    className="inline-flex min-h-8 items-center rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    {link.anchorText}
                  </Link>
                ))}
              </div>
            </nav>
          </div>

          <div className="flex flex-col gap-4 border-t border-border pt-6">
            <h3 className="text-lg font-bold tracking-[-0.02em] text-foreground">
              Other Pakistani Gateways &amp; Haramain Services
            </h3>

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
                href="/guides"
                className="inline-flex min-h-8 items-center rounded-xl border border-gold-border bg-accent/50 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Pilgrim Authority Guides
              </Link>
              <Link
                href="/faq"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Pilgrim FAQs
              </Link>
            </nav>
          </div>
        </div>
      ),
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={schemas} />

      <UmrahCategoryHeader
        activeRoute={gateway.slug}
        breadcrumbs={breadcrumbs}
        title={`Umrah Packages from ${gateway.cityName} (${gateway.airportCode})`}
        description={`Compare confirmed Umrah flights departing ${gateway.airportName} (${gateway.airportCode}) with verified Haramain hotel combinations in PKR.`}
        totalDeparturesCount={stats.upcomingFlightsCount}
        lowestFarePkr={stats.lowestPackagePkr}
        customBuilderHref={`/custom-umrah?departureCity=${gateway.airportCode}`}
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 pt-3.5 pb-8 sm:px-6 sm:pt-4 sm:pb-10 lg:px-8">
        {/* 1. Live Interactive UmrahFlightBoard Locked to Gateway */}
        <UmrahFlightBoard
          initialBoard={effectiveBoard}
          initialFilters={effectiveFilters}
          agencyWhatsapp={company.primaryWhatsapp}
          lockedGatewayCode={gateway.airportCode}
          lockedGatewayName={gateway.cityName}
          basePath={`/umrah-packages/${gateway.routeSegment}`}
        />

        {/* 2. Compact Corridor Overview + Flat 4-KPI Strip */}
        <section
          aria-labelledby="city-board-heading"
          className="flex flex-col gap-5 border-t border-border/70 pt-8"
        >
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="city-board-heading"
                className="font-heading text-2xl font-bold tracking-[-0.02em] text-foreground"
              >
                {gateway.cityName} ({gateway.airportCode}) Departure Corridor
                Overview
              </h2>
              <ArabicText
                lang="ar"
                dir="rtl"
                className="rounded-lg border border-gold-border bg-secondary px-2.5 py-0.5 text-sm font-semibold text-gold-text"
              >
                {BRAND_ARABIC_NAME}
              </ArabicText>
            </div>
            <p className="max-w-4xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {tierOneProfile?.answerFirstLead ?? gateway.terminalBriefing}
            </p>
          </div>

          <div
            aria-label={`${gateway.cityName} Umrah corridor key figures`}
            className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4"
          >
            <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-4">
              <span className="text-xs font-semibold text-muted-foreground">
                Lowest Package Fare
              </span>
              <span className="font-mono text-base font-bold text-primary tabular-nums sm:text-xl">
                {stats.lowestPackagePkr !== null && stats.lowestPackagePkr > 0
                  ? formatPkr(stats.lowestPackagePkr)
                  : "On Request"}
              </span>
              <span className="text-xs text-muted-foreground">
                Per adult bed, live PKR
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-4">
              <span className="text-xs font-semibold text-muted-foreground">
                Upcoming Flights
              </span>
              <span className="font-mono text-base font-bold text-foreground tabular-nums sm:text-xl">
                {stats.upcomingFlightsCount}
              </span>
              <span className="text-xs text-muted-foreground">
                Active {gateway.airportCode} departures
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-4">
              <span className="text-xs font-semibold text-muted-foreground">
                Hotel Combinations
              </span>
              <span className="font-mono text-base font-bold text-foreground tabular-nums sm:text-xl">
                {stats.totalCombinationsCount.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground">
                Makkah &amp; Madinah pairs
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-1 bg-card px-4 py-4">
              <span className="text-xs font-semibold text-muted-foreground">
                Closest Haram Stay
              </span>
              <span className="font-mono text-base font-bold text-foreground tabular-nums sm:text-xl">
                {stats.closestHaramMeters !== null
                  ? `${stats.closestHaramMeters} m`
                  : "Courtyard"}
              </span>
              <span className="text-xs text-muted-foreground">
                Masjid al-Haram proximity
              </span>
            </div>
          </div>
        </section>

        {/* 3. Scannable Always-Mounted Corridor Insights Tabs */}
        <HaramainSectionReveal>
          <CorridorInsightsTabs
            ariaLabel={`${gateway.cityName} (${gateway.airportCode}) corridor fares, airport logistics, and route filters`}
            defaultTabId="fares"
            tabs={insightTabs}
          />
        </HaramainSectionReveal>

        {/* 4. Home-Style Sticky-Left Interactive FAQ Section */}
        <section
          aria-labelledby="gateway-faq-heading"
          className="border-t border-border/70 pt-10"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
              <h2
                id="gateway-faq-heading"
                className="font-heading text-2xl font-bold tracking-[-0.02em] text-foreground"
              >
                {tierOneProfile?.faqSectionHeading ??
                  `Frequently Asked Questions: Umrah from ${gateway.cityName} (${gateway.airportCode})`}
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Need live {gateway.airportCode} seat holds, Haramain hotel
                verification, or family guidance? Speak with our Askari 10,
                Lahore Cantt operations desk.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={primaryTelHref}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 font-mono text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{primaryPhoneDisplay}</span>
                </a>

                <Link
                  href={`/custom-umrah?departureCity=${gateway.airportCode}`}
                  rel="nofollow"
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                >
                  <span>Start {gateway.airportCode} Custom Quote</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-xs">
                <Link
                  href="/faq"
                  className="font-semibold text-primary underline-offset-4 hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  All FAQs
                </Link>
                <Link
                  href="/ziyarat"
                  className="font-semibold text-primary underline-offset-4 hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Ziyarat Tours
                </Link>
                <Link
                  href="/about"
                  className="font-semibold text-primary underline-offset-4 hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  About Al Ramlah
                </Link>
                <Link
                  href="/contact"
                  className="font-semibold text-primary underline-offset-4 hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Contact Office
                </Link>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-8">
              <FaqAccordionClient
                faqs={faqs.map((faq, idx) => ({
                  id: `${gateway.slug}-faq-${idx}`,
                  question: faq.question,
                  answer: faq.answer,
                }))}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
