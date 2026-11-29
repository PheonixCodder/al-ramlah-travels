import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowRight,
  Compass,
  HelpCircle,
  MessageCircle,
  Phone,
  Plane,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { AirlineLogo } from "@/components/public/airline-logo"
import { GroupTicketsExplorer } from "@/components/public/group-tickets-explorer"
import { PublicPageHero } from "@/components/public/public-page-hero"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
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
import { formatPkPhoneDisplay, toTelHref } from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import {
  getPopularPublicTicketCorridors,
  getTicketCorridorPageData,
} from "@/lib/seo/corridor-queries"
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildGroupTicketsHubJsonLd,
  JsonLd,
  WEBSITE_JSONLD_ID,
} from "@/lib/seo/json-ld"
import { buildPublicMetadata, CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"
import { resolveAnyPakistanGatewayCity } from "@/lib/seo/slugs"
import { formatAirlineShortName } from "@/lib/umrah/display-formatters"

export const revalidate = 1800
export const dynamicParams = true

export async function generateStaticParams(): Promise<
  Array<{ route: string }>
> {
  try {
    const corridors = await getPopularPublicTicketCorridors(12)
    return corridors.map((c) => ({ route: c.routeSlug }))
  } catch {
    return []
  }
}

export interface GroupTicketCorridorPageProps {
  params: Promise<{ route: string }>
}

export async function generateMetadata({
  params,
}: GroupTicketCorridorPageProps): Promise<Metadata> {
  const { route } = await params
  const data = await getTicketCorridorPageData(route)
  if (!data) {
    return buildPublicMetadata({
      path: "/group-tickets",
      title: "Flight Route Not Found | Al Ramlah Travels",
      description:
        "The requested flight corridor is not currently listed. Browse confirmed group air tickets from Lahore, Karachi, and Islamabad in PKR.",
      noIndex: true,
    })
  }

  const { corridor, stats } = data
  const lowestText =
    stats.lowestAdultPkr !== null
      ? ` from ${formatPkr(stats.lowestAdultPkr)}`
      : ""

  return buildPublicMetadata({
    path: `/group-tickets/${corridor.routeSlug}`,
    title: `${corridor.originCityName} to ${corridor.destCityName} Flights (${corridor.originCode}-${corridor.destCode}) | Al Ramlah`,
    description: `Book confirmed ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}) group flights${lowestText} in PKR with live seats, baggage, and instant PNR desk.`,
  })
}

function formatAirlineWithIata(
  name: string | null | undefined,
  iata: string | null | undefined
): { shortName: string; displayLabel: string } {
  const shortName = formatAirlineShortName(name, iata)
  const cleanIata = iata?.trim().toUpperCase() || null
  const displayLabel =
    cleanIata && shortName.toUpperCase() !== cleanIata
      ? `${shortName} (${cleanIata})`
      : shortName
  return { shortName, displayLabel }
}

function formatIsoDateLabel(isoDate: string | null | undefined): string {
  if (!isoDate) return "TBA"
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate
  const dt = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0)
  )
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt)
}

export default async function GroupTicketCorridorPage({
  params,
}: GroupTicketCorridorPageProps) {
  const { route } = await params
  const [corridorData, company] = await Promise.all([
    getTicketCorridorPageData(route),
    getCachedCompanyInfo(),
  ])

  if (!corridorData) {
    notFound()
  }

  const {
    corridor,
    stats,
    tickets,
    priceByDate,
    priceByAirline,
    relatedFromOrigin,
    relatedToDestination,
  } = corridorData

  const corridorUrl = `${CANONICAL_ORIGIN}/group-tickets/${corridor.routeSlug}`
  const originGateway = resolveAnyPakistanGatewayCity(corridor.originCode)
  const originUmrahHref = originGateway
    ? `/umrah-packages/from-${originGateway.slug}`
    : "/umrah-packages"

  const lowestRateLabel =
    stats.lowestAdultPkr !== null
      ? formatPkr(stats.lowestAdultPkr)
      : "On Request"

  const corridorFaqs = [
    {
      question: `What is the lowest ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}) group ticket fare right now?`,
      answer:
        stats.lowestAdultPkr !== null
          ? `Confirmed adult group fares on ${corridor.originCityName} to ${corridor.destCityName} (${corridor.originCode} to ${corridor.destCode}) currently start from ${formatPkr(stats.lowestAdultPkr)} across ${stats.flightBlocksCount} active flight blocks.`
          : `Fares on ${corridor.originCityName} to ${corridor.destCityName} (${corridor.originCode} to ${corridor.destCode}) are confirmed live on request via our Lahore ticketing desk based on travel date.`,
    },
    {
      question: `Which airlines operate ${corridor.originCode} to ${corridor.destCode} group blocks?`,
      answer:
        priceByAirline.length > 0
          ? `Active ${corridor.originCityName} to ${corridor.destCityName} departures include ${priceByAirline.map((a) => (a.airlineIata ? `${a.airlineName} (${a.airlineIata})` : a.airlineName)).join(", ")} with verified baggage allowances listed on each flight card.`
          : `Carrier availability for ${corridor.originCode} to ${corridor.destCode} rotates seasonally across Saudia, PIA, Airblue, SereneAir, and Gulf airlines.`,
    },
    {
      question: `How are child and infant tickets priced on ${corridor.originCode} to ${corridor.destCode}?`,
      answer:
        "Children (2 to 11 years) occupy an individual aircraft seat subtracted from live seat counts alongside adults. Infants under 2 years travel on an adult lap with zero seat allocation and a discounted infant tariff in PKR.",
    },
    {
      question: `Can I pair ${corridor.originCityName} to ${corridor.destCityName} flights with a Land-Only Umrah package or e-visa?`,
      answer:
        "Yes. You can reserve confirmed seats on this corridor online and pair them with our Land-Only Umrah hotel packages or standalone 5-pillar Custom Umrah Builder from Lahore.",
    },
  ]

  const baseTicketSchemas = buildGroupTicketsHubJsonLd(tickets, company)
  const scopedTicketSchemas = baseTicketSchemas.map((schemaObj, idx) => {
    if (idx === 0) {
      return {
        ...schemaObj,
        "@id": `${corridorUrl}#collection`,
        url: corridorUrl,
        name: `${corridor.originCityName} to ${corridor.destCityName} Group Air Tickets (${corridor.originCode} to ${corridor.destCode})`,
        description: `Confirmed ${corridor.originCityName} (${corridor.originAirportName}) to ${corridor.destCityName} (${corridor.destAirportName}) group airline seat blocks in PKR.`,
        isPartOf: { "@id": WEBSITE_JSONLD_ID },
        mainEntity: { "@id": `${corridorUrl}#itemlist` },
      }
    }
    return {
      ...schemaObj,
      "@id": `${corridorUrl}#itemlist`,
      name: `${corridor.originCode} to ${corridor.destCode} Confirmed Flight Blocks in PKR`,
      url: corridorUrl,
    }
  })

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: "Group Air Tickets", href: "/group-tickets" },
    {
      label: `${corridor.originCityName} to ${corridor.destCityName}`,
      href: `/group-tickets/${corridor.routeSlug}`,
    },
  ])
  const faqJsonLd = buildFaqPageJsonLd(corridorFaqs)

  const jsonLdGraphs: Record<string, unknown>[] = [
    ...scopedTicketSchemas,
    breadcrumbJsonLd,
    ...(faqJsonLd ? [faqJsonLd] : []),
  ]

  const whatsappHref = toWaMeUrl(
    company.primaryWhatsapp,
    `Assalam-o-Alaikum Al Ramlah Travels, please confirm available group seats for ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}) in PKR.`
  )
  const telHref = toTelHref(company.primaryWhatsapp)
  const phoneDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={jsonLdGraphs} />

      <PublicPageHero
        variant="persuade-emerald"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Group Air Tickets", href: "/group-tickets" },
          {
            label: `${corridor.originCityName} to ${corridor.destCityName}`,
            href: `/group-tickets/${corridor.routeSlug}`,
          },
        ]}
        arabicInvocation={BRAND_ARABIC_NAME}
        title={`${corridor.originCityName} to ${corridor.destCityName} Flights (${corridor.originCode} to ${corridor.destCode})`}
        description={`Confirmed group airline seat blocks departing ${corridor.originAirportName} (${corridor.originCode}) for ${corridor.destAirportName} (${corridor.destCode}). Starting from ${lowestRateLabel} per adult with transparent baggage allowances and instant PNR verification.`}
        actions={
          <>
            <a
              href="#route-flights-explorer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-gold-foreground shadow-sm transition-colors hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:text-sm"
            >
              <Plane className="size-4" aria-hidden="true" />
              <span>View {stats.flightBlocksCount} Flight Blocks</span>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none sm:text-sm"
            >
              <MessageCircle className="size-4 text-gold" aria-hidden="true" />
              <span>WhatsApp Route Desk</span>
            </a>

            <Link
              href={originUmrahHref}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none sm:text-sm"
            >
              <Compass className="size-4 text-gold" aria-hidden="true" />
              <span>Umrah from {corridor.originCityName}</span>
            </Link>

            <a
              href={telHref}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 font-mono text-xs font-semibold text-white tabular-nums transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none sm:text-sm"
            >
              <Phone className="size-3.5 text-gold" aria-hidden="true" />
              <span>{phoneDisplay}</span>
            </a>
          </>
        }
        aside={
          <div className="flex flex-col gap-3 rounded-2xl border border-gold/30 bg-sidebar-accent/70 p-5 text-sidebar-foreground">
            <div className="flex items-center justify-between gap-2 border-b border-sidebar-border pb-2.5">
              <span className="text-xs font-semibold text-gold">
                Starting from
              </span>
              <span className="font-mono text-base font-bold text-white tabular-nums">
                {lowestRateLabel}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-sidebar-foreground/90">
              {stats.totalOpenSeats} live seats across {stats.flightBlocksCount}{" "}
              active airline blocks on {corridor.originCode} to{" "}
              {corridor.destCode}. Next departure:{" "}
              <span className="font-mono font-semibold text-white tabular-nums">
                {formatIsoDateLabel(stats.earliestDate)}
              </span>
              .
            </p>
            <p className="text-xs font-medium text-gold">
              {company.officeAddress}
            </p>
          </div>
        }
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* 4 Corridor KPI Stat Cards */}
        <section
          aria-label="Route corridor summary figures"
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          <Card className="gap-1.5 rounded-2xl border border-border px-5 py-5 shadow-xs ring-0">
            <span className="block text-xs font-medium text-muted-foreground">
              Lowest Adult Fare
            </span>
            <span className="block font-mono text-xl font-bold text-primary tabular-nums sm:text-2xl">
              {lowestRateLabel}
            </span>
          </Card>
          <Card className="gap-1.5 rounded-2xl border border-border px-5 py-5 shadow-xs ring-0">
            <span className="block text-xs font-medium text-muted-foreground">
              Confirmed Flight Blocks
            </span>
            <span className="block font-mono text-xl font-bold text-primary tabular-nums sm:text-2xl">
              {stats.flightBlocksCount}
            </span>
          </Card>
          <Card className="gap-1.5 rounded-2xl border border-border px-5 py-5 shadow-xs ring-0">
            <span className="block text-xs font-medium text-muted-foreground">
              Total Open Seats
            </span>
            <span className="block font-mono text-xl font-bold text-primary tabular-nums sm:text-2xl">
              {stats.totalOpenSeats}
            </span>
          </Card>
          <Card className="gap-1.5 rounded-2xl border border-border px-5 py-5 shadow-xs ring-0">
            <span className="block text-xs font-medium text-muted-foreground">
              Operating Airlines
            </span>
            <span className="block font-mono text-xl font-bold text-primary tabular-nums sm:text-2xl">
              {stats.airlinesCount}
            </span>
          </Card>
        </section>

        {/* Filtered Route Flight Explorer */}
        <div id="route-flights-explorer">
          <GroupTicketsExplorer
            tickets={tickets}
            agencyWhatsapp={company.primaryWhatsapp}
            lockedOrigin={corridor.originCode}
            lockedDestination={corridor.destCode}
          />
        </div>

        {/* 2-Column Fare Intelligence Tables */}
        {priceByDate.length > 0 || priceByAirline.length > 0 ? (
          <HaramainSectionReveal>
            <section
              aria-labelledby="corridor-fare-intel-heading"
              className="grid grid-cols-1 gap-6 lg:grid-cols-2"
            >
              <h2 id="corridor-fare-intel-heading" className="sr-only">
                {corridor.originCityName} to {corridor.destCityName} Fare
                Breakdown by Date and Airline
              </h2>

              {/* Ticket Price by Date */}
              <Card className="gap-0 rounded-2xl border border-border py-0 shadow-xs ring-0">
                <CardHeader className="border-b border-border bg-secondary/65 px-5 py-4">
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-primary">
                    Ticket Price by Date ({corridor.originCode} to{" "}
                    {corridor.destCode})
                  </h3>
                </CardHeader>
                <div
                  tabIndex={0}
                  className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Table className="text-left text-xs sm:text-sm">
                    <TableCaption className="sr-only">
                      Ticket price by departure date for {corridor.originCode}{" "}
                      to {corridor.destCode}
                    </TableCaption>
                    <TableHeader className="bg-secondary/40">
                      <TableRow className="border-border hover:bg-secondary/40">
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 font-bold whitespace-normal text-primary"
                        >
                          Departure Date
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-3 py-2.5 text-right font-bold whitespace-normal text-primary"
                        >
                          Blocks
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-3 py-2.5 text-right font-bold whitespace-normal text-primary"
                        >
                          Open Seats
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 text-right font-bold whitespace-normal text-primary"
                        >
                          Lowest Adult PKR
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {priceByDate.length === 0 ? (
                        <TableRow className="border-border hover:bg-transparent">
                          <TableCell
                            colSpan={4}
                            className="px-4 py-5 text-center text-xs whitespace-normal text-muted-foreground"
                          >
                            No dated blocks currently open.
                          </TableCell>
                        </TableRow>
                      ) : (
                        priceByDate.map((row) => (
                          <TableRow
                            key={row.date}
                            className="border-border hover:bg-secondary/40"
                          >
                            <TableCell className="px-4 py-3 text-xs font-semibold whitespace-normal text-foreground tabular-nums">
                              <span className="inline-flex items-center gap-2">
                                <span className="font-mono">
                                  {formatIsoDateLabel(row.date)}
                                </span>
                                {row.isCheapest ? (
                                  <Badge className="bg-status-success-bg text-status-success">
                                    Cheapest
                                  </Badge>
                                ) : null}
                              </span>
                            </TableCell>
                            <TableCell className="px-3 py-3 text-right font-mono text-xs tabular-nums">
                              {row.flightsCount}
                            </TableCell>
                            <TableCell className="px-3 py-3 text-right font-mono text-xs tabular-nums">
                              {row.seatsCount}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-right font-mono text-xs font-bold text-primary tabular-nums">
                              {row.lowestAdultPkr > 0
                                ? formatPkr(row.lowestAdultPkr)
                                : "On Request"}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </Card>

              {/* Price by Airline */}
              <Card className="gap-0 rounded-2xl border border-border py-0 shadow-xs ring-0">
                <CardHeader className="border-b border-border bg-secondary/65 px-5 py-4">
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-primary">
                    Price by Airline ({corridor.originCityName} to{" "}
                    {corridor.destCityName})
                  </h3>
                </CardHeader>
                <div
                  tabIndex={0}
                  className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Table className="text-left text-xs sm:text-sm">
                    <TableCaption className="sr-only">
                      Airline price comparison for {corridor.originCityName} to{" "}
                      {corridor.destCityName}
                    </TableCaption>
                    <TableHeader className="bg-secondary/40">
                      <TableRow className="border-border hover:bg-secondary/40">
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
                          Baggage
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-3 py-2.5 text-right font-bold whitespace-normal text-primary"
                        >
                          Blocks
                        </TableHead>
                        <TableHead
                          scope="col"
                          className="h-auto px-4 py-2.5 text-right font-bold whitespace-normal text-primary"
                        >
                          Lowest Adult PKR
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {priceByAirline.length === 0 ? (
                        <TableRow className="border-border hover:bg-transparent">
                          <TableCell
                            colSpan={4}
                            className="px-4 py-5 text-center text-xs whitespace-normal text-muted-foreground"
                          >
                            Carrier fares confirmed on request.
                          </TableCell>
                        </TableRow>
                      ) : (
                        priceByAirline.map((row) => {
                          const { shortName, displayLabel } = formatAirlineWithIata(
                            row.airlineName,
                            row.airlineIata
                          )
                          return (
                            <TableRow
                              key={`${row.airlineName}-${row.airlineIata ?? ""}`}
                              className="border-border hover:bg-secondary/40"
                            >
                              <TableCell className="px-4 py-3 text-xs font-bold whitespace-normal text-foreground">
                                <div className="flex items-center gap-2.5">
                                  <AirlineLogo
                                    iataCode={row.airlineIata}
                                    airlineName={shortName}
                                    size="xs"
                                  />
                                  <span>{displayLabel}</span>
                                </div>
                              </TableCell>
                              <TableCell className="px-3 py-3 text-xs whitespace-normal text-muted-foreground">
                                {row.baggageSummary || "Standard Baggage"}
                              </TableCell>
                              <TableCell className="px-3 py-3 text-right font-mono text-xs tabular-nums">
                                {row.flightsCount}
                              </TableCell>
                              <TableCell className="px-4 py-3 text-right font-mono text-xs font-bold text-primary tabular-nums">
                                {row.lowestAdultPkr > 0
                                  ? formatPkr(row.lowestAdultPkr)
                                  : "On Request"}
                              </TableCell>
                            </TableRow>
                          )
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </section>
          </HaramainSectionReveal>
        ) : null}

        {/* Full Corridor Flight Schedule Table */}
        {tickets.length > 0 ? (
          <section
            aria-labelledby="corridor-full-schedule-heading"
            className="flex flex-col gap-4"
          >
            <h2
              id="corridor-full-schedule-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-primary"
            >
              Full {corridor.originCityName} to {corridor.destCityName} Flight
              Schedule
            </h2>
            <Card className="gap-0 rounded-2xl border border-border py-0 shadow-xs ring-0">
              <div
                tabIndex={0}
                className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Table className="min-w-[740px] text-left text-xs sm:text-sm">
                  <TableCaption className="sr-only">
                    Full {corridor.originCityName} to {corridor.destCityName}{" "}
                    flight schedule and live PKR tariffs
                  </TableCaption>
                  <TableHeader className="bg-secondary">
                    <TableRow className="border-border hover:bg-secondary">
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                      >
                        Airline
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-3 py-3 font-bold whitespace-normal text-primary"
                      >
                        Flight #
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-3 py-3 font-bold whitespace-normal text-primary"
                      >
                        Outbound
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-3 py-3 font-bold whitespace-normal text-primary"
                      >
                        Return / Trip
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-3 py-3 font-bold whitespace-normal text-primary"
                      >
                        Baggage
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-3 py-3 text-right font-bold whitespace-normal text-primary"
                      >
                        Seats
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3 text-right font-bold whitespace-normal text-primary"
                      >
                        Adult PKR
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tickets.map((ticket) => {
                      const { shortName, displayLabel } = formatAirlineWithIata(
                        ticket.airline?.name ?? ticket.airlineNameSnapshot,
                        ticket.airline?.iataCode
                      )
                      return (
                        <TableRow
                          key={ticket.id}
                          className="border-border hover:bg-secondary/40"
                        >
                          <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                            <div className="flex items-center gap-2.5">
                              <AirlineLogo
                                iataCode={ticket.airline?.iataCode}
                                airlineName={shortName}
                                logoUrl={ticket.airline?.logoUrl}
                                size="xs"
                              />
                              <span>{displayLabel}</span>
                            </div>
                          </TableCell>
                          <TableCell className="px-3 py-3 font-mono text-xs font-semibold text-primary tabular-nums">
                            {ticket.outboundFlightNumber}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-mono text-xs tabular-nums">
                            {formatIsoDateLabel(ticket.outboundDate)}
                            {ticket.outboundTime ? ` ${ticket.outboundTime}` : ""}
                          </TableCell>
                          <TableCell className="px-3 py-3 font-mono text-xs tabular-nums">
                            {ticket.isRoundTrip && ticket.returnDate
                              ? `${formatIsoDateLabel(ticket.returnDate)}${ticket.returnTime ? ` ${ticket.returnTime}` : ""}`
                              : "One-Way"}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-xs whitespace-normal text-muted-foreground">
                            {ticket.baggageAllowance || "Standard Baggage"}
                          </TableCell>
                          <TableCell className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                            {ticket.status === "sold_out" ||
                            ticket.seatsRemaining <= 0
                              ? "Sold Out"
                              : ticket.seatsRemaining}
                          </TableCell>
                          <TableCell className="px-4 py-3 text-right font-mono text-xs font-bold text-primary tabular-nums">
                            {ticket.adultPricePkr > 0
                              ? formatPkr(ticket.adultPricePkr)
                              : "On Request"}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </section>
        ) : null}

        {/* Corridor FAQs (1:1 DOM Parity with FAQPage JSON-LD) */}
        <section
          aria-labelledby="corridor-faq-heading"
          className="flex flex-col gap-5"
        >
          <div className="flex items-center gap-2">
            <HelpCircle className="size-5 text-gold-text" aria-hidden="true" />
            <h2
              id="corridor-faq-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-primary"
            >
              {corridor.originCityName} to {corridor.destCityName} Flight FAQs
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {corridorFaqs.map((item) => (
              <Card
                key={item.question}
                className="gap-2 rounded-2xl border border-border px-5 py-5 shadow-xs ring-0"
              >
                <h3 className="text-base font-bold tracking-[-0.02em] text-primary">
                  {item.question}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {item.answer}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Cross-Route Internal Link Pills */}
        <section aria-labelledby="related-corridors-heading">
          <Card className="gap-5 rounded-3xl border border-border px-6 py-6 shadow-xs ring-0 sm:px-8 sm:py-8">
            <h2
              id="related-corridors-heading"
              className="text-xl font-bold tracking-[-0.02em] text-primary sm:text-2xl"
            >
              Related Routes &amp; Departure Gateways
            </h2>

            <nav
              aria-label="Related flight corridors and Umrah gateways"
              className="flex flex-wrap gap-2.5"
            >
              <Link
                href={originUmrahHref}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>Umrah Packages from {corridor.originCityName}</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>

              <Link
                href="/group-tickets"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>All Group Air Corridors</span>
              </Link>

              {relatedFromOrigin.map((rel) => (
                <Link
                  key={rel.routeSlug}
                  href={`/group-tickets/${rel.routeSlug}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary/75 px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <span>
                    {rel.originCityName} to {rel.destCityName} (
                    {formatPkr(rel.lowestAdultPkr)})
                  </span>
                </Link>
              ))}

              {relatedToDestination.map((rel) => (
                <Link
                  key={rel.routeSlug}
                  href={`/group-tickets/${rel.routeSlug}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary/75 px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <span>
                    {rel.originCityName} to {rel.destCityName} (
                    {formatPkr(rel.lowestAdultPkr)})
                  </span>
                </Link>
              ))}
            </nav>
          </Card>
        </section>
      </div>
    </div>
  )
}
