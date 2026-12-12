import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowRight,
  CalendarRange,
  HelpCircle,
  Luggage,
  ShieldCheck,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { AirlineLogo } from "@/components/public/airline-logo"
import { GroupTicketsExplorer } from "@/components/public/group-tickets-explorer"
import { formatPkr } from "@/components/public/public-utils"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { Badge } from "@/components/ui/badge"
import { Card, CardHeader } from "@/components/ui/card"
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

const SAUDI_CORRIDOR_CODES = new Set([
  "JED",
  "MED",
  "RUH",
  "DMM",
  "ELQ",
  "TUU",
  "TIF",
  "YNB",
  "GIZ",
  "AHB",
])

const GULF_CORRIDOR_CODES = new Set([
  "DXB",
  "SHJ",
  "AUH",
  "DOH",
  "MCT",
  "BAH",
  "KWI",
])

type CorridorRegionKind = "saudi" | "gulf" | "international"

interface CarrierComparisonRow {
  tier: string
  badgeLabel: string
  badgeTone: "outline" | "success"
  carriers: string
  checkedBaggage: string
  cabinBaggage: string
  mealsAndZamzam: string
  pnrRule: string
}

interface CorridorBaggageGuide {
  heading: string
  intro: string
  tableCaption: string
  rows: ReadonlyArray<CarrierComparisonRow>
  pnrRulesTitle: string
  pnrRulesBody: string
  secondaryNoteTitle: string
  secondaryNoteBody: string
}

function resolveCorridorRegionKind(destCode: string): CorridorRegionKind {
  const normalized = destCode.trim().toUpperCase()
  if (SAUDI_CORRIDOR_CODES.has(normalized)) return "saudi"
  if (GULF_CORRIDOR_CODES.has(normalized)) return "gulf"
  return "international"
}

function buildCorridorBaggageGuide(corridor: {
  originCode: string
  originCityName: string
  originAirportName: string
  destCode: string
  destCityName: string
}): CorridorBaggageGuide {
  const region = resolveCorridorRegionKind(corridor.destCode)
  const sectorLabel = `${corridor.originCode} to ${corridor.destCode}`

  const pnrRulesTitle = "Fixed-Date Group PNR Rules"
  const pnrRulesBody =
    "Flights-only group seats lock exact outbound and return dates (typically 14, 20, or 21 days on round-trip blocks, or a single locked departure date on one-way sectors) at contracted PKR fares. Once ticketed, group PNR blocks do not permit free date or name changes, and can be paired directly with custom Saudi Umrah e-visa and Makkah/Madinah hotels."

  if (region === "saudi") {
    const gatewayDetail =
      corridor.destCode === "JED"
        ? "Jeddah (JED) serves as the primary arrival gateway for Makkah transfers."
        : corridor.destCode === "MED"
          ? "Madinah (MED) receives direct flights close to Masjid an-Nabawi."
          : `${corridor.destCityName} (${corridor.destCode}) operates as a primary Saudi commercial and connecting corridor.`

    return {
      heading: "Direct vs. Flag Carrier Baggage & 5L Zamzam Guide",
      intro: `Compare budget direct carriers and full-service flag carriers operating ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}). ${gatewayDetail}`,
      tableCaption: `Comparison of budget direct and full-service flag carrier baggage, meals, 5L Zamzam, and PNR rules for ${sectorLabel}`,
      rows: [
        {
          tier: "Budget Direct Carriers",
          badgeLabel: "Value PKR Fares",
          badgeTone: "outline",
          carriers: "Airblue (PA), Fly Jinnah (9P), Flynas (XY)",
          checkedBaggage: "20–30 kg checked",
          cabinBaggage: "7 kg hand carry",
          mealsAndZamzam:
            "Value PKR fares with optional or buy-on-board snacks; 5L Zamzam carriage is subject to carrier & GACA seasonal rules and is often excluded or paid separately on point-to-point budget fares.",
          pnrRule: "Fixed group PNR dates (locked outbound/return)",
        },
        {
          tier: "Full-Service Flag Carriers",
          badgeLabel: "5L Zamzam Eligible",
          badgeTone: "success",
          carriers: "Saudia (SV), PIA (PK), AirSial (PF)",
          checkedBaggage: "30 kg or 2×23 kg checked",
          cabinBaggage: "7 kg hand carry",
          mealsAndZamzam:
            "Hot meals included plus standard 5-liter sealed Zamzam allowance on eligible Umrah and Saudi return tickets (subject to airline & GACA seasonal rules).",
          pnrRule: "Fixed group PNR dates (typically 14, 20, or 21 days)",
        },
      ],
      pnrRulesTitle,
      pnrRulesBody,
      secondaryNoteTitle: `5L Sealed Zamzam & ${corridor.destCode} Baggage Verification`,
      secondaryNoteBody: `Eligible Umrah and Saudi return passengers on full-service flag carriers (Saudia, PIA, AirSial) carry one GACA-approved 5-liter sealed Zamzam carton checked separately at the airport—never packed loose inside checked suitcases—subject to airline and GACA seasonal rules. Confirm the exact kg figure printed on each flight card above before reporting at ${corridor.originAirportName} (${corridor.originCode}).`,
    }
  }

  if (region === "gulf") {
    return {
      heading: "Direct vs. Flag Carrier Baggage & Gulf Carrier Guide",
      intro: `Compare budget direct and full-service flag carrier allowances on ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}), including Gulf carrier baggage guidance across DXB, SHJ, AUH, DOH, and MCT.`,
      tableCaption: `Comparison of budget direct and full-service flag carrier baggage, meals, and fixed-date group PNR rules for ${sectorLabel}`,
      rows: [
        {
          tier: "Budget Direct Carriers",
          badgeLabel: "Value PKR Fares",
          badgeTone: "outline",
          carriers:
            "Airblue (PA), Fly Jinnah (9P), Flynas (XY), Air Arabia (G9), Flydubai (FZ)",
          checkedBaggage: "20–30 kg checked",
          cabinBaggage: "7 kg hand carry",
          mealsAndZamzam:
            "Value PKR fares with snacks optional or buy-on-board; standalone Gulf sectors do not include Saudi 5L Zamzam entitlements.",
          pnrRule: "Fixed group PNR dates (locked departure & return)",
        },
        {
          tier: "Full-Service Flag Carriers",
          badgeLabel: "Hot Meals & Full Baggage",
          badgeTone: "success",
          carriers:
            "Saudia (SV), PIA (PK), AirSial (PF), Emirates (EK), Qatar Airways (QR)",
          checkedBaggage: "30 kg or 2×23 kg checked",
          cabinBaggage: "7 kg hand carry",
          mealsAndZamzam:
            "Hot meals included; standard 5-liter sealed Zamzam allowance applies only to eligible Umrah/Saudi return tickets (subject to airline & GACA seasonal rules).",
          pnrRule: "Fixed group PNR dates (14, 20, or 21 days on returns)",
        },
      ],
      pnrRulesTitle,
      pnrRulesBody,
      secondaryNoteTitle: "Gulf Carrier Baggage Note (DXB, SHJ, AUH, DOH, MCT)",
      secondaryNoteBody: `UAE, Qatar, and Oman flights (${corridor.destCode}) follow carrier-specific checked limits—typically 20–30 kg plus 7 kg hand carry on budget direct carriers, or 30 kg to 2×23 kg plus hot meals on full-service flag airlines. The standard 5-liter sealed Zamzam allowance applies only to eligible Umrah and Saudi return tickets (JED, MED, RUH, DMM), subject to airline and GACA seasonal rules.`,
    }
  }

  return {
    heading: "Direct vs. Flag Carrier Baggage & Group PNR Guide",
    intro: `Compare budget direct and full-service flag carrier checked baggage limits, meals, and fixed group PNR conditions on ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}).`,
    tableCaption: `Comparison of budget and full-service carrier baggage and PNR rules for ${sectorLabel}`,
    rows: [
      {
        tier: "Budget Direct / Value Carriers",
        badgeLabel: "Value PKR Fares",
        badgeTone: "outline",
        carriers: "Airblue (PA), Fly Jinnah (9P), Flynas (XY) & value partners",
        checkedBaggage: "20–30 kg checked",
        cabinBaggage: "7 kg hand carry",
        mealsAndZamzam:
          "Value PKR fares; meals optional or buy-on-board depending on sector.",
        pnrRule: "Fixed group PNR dates",
      },
      {
        tier: "Full-Service Flag Carriers",
        badgeLabel: "Hot Meals Included",
        badgeTone: "success",
        carriers: "PIA (PK), Saudia (SV), AirSial (PF) & full-service carriers",
        checkedBaggage: "30 kg or 2×23 kg checked",
        cabinBaggage: "7 kg hand carry",
        mealsAndZamzam:
          "Hot meals included; standard 5-liter sealed Zamzam allowance applies solely to eligible Umrah/Saudi return tickets (subject to airline & GACA seasonal rules).",
        pnrRule: "Fixed group PNR dates (locked outbound/return)",
      },
    ],
    pnrRulesTitle,
    pnrRulesBody,
    secondaryNoteTitle: `${corridor.destCityName} (${corridor.destCode}) Baggage & Umrah Pairing Note`,
    secondaryNoteBody: `Verify weight versus piece baggage allowances (30 kg or 2×23 kg checked plus 7 kg hand carry) on each flight card above prior to booking. Standard 5-liter sealed Zamzam entitlements apply only on eligible Umrah/Saudi return tickets (subject to airline and GACA seasonal rules).`,
  }
}

function buildBaggageZamzamFaq(corridor: {
  originCityName: string
  originCode: string
  destCityName: string
  destCode: string
}): { question: string; answer: string } {
  const region = resolveCorridorRegionKind(corridor.destCode)

  if (region === "saudi") {
    return {
      question: `What checked baggage and 5L Zamzam allowance applies on ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}) flights?`,
      answer: `Full-service flag carriers including Saudia (SV), PIA (PK), and AirSial (PF) typically provide 30 kg or 2×23 kg checked baggage plus 7 kg hand carry, hot meals, and a standard 5-liter sealed Zamzam allowance on eligible Umrah or Saudi return tickets (subject to airline and GACA seasonal rules). Budget direct carriers such as Airblue (PA), Fly Jinnah (9P), and Flynas (XY) typically offer 20–30 kg checked baggage plus 7 kg hand carry at value PKR fares on fixed group PNR dates.`,
    }
  }

  if (region === "gulf") {
    return {
      question: `What checked baggage applies on ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}) flights, and is 5L Zamzam included?`,
      answer: `On Gulf corridors (DXB, SHJ, AUH, DOH, MCT), budget direct carriers such as Airblue (PA), Fly Jinnah (9P), and Flynas (XY) typically include 20–30 kg checked baggage plus 7 kg hand carry, whereas full-service flag carriers like PIA (PK), AirSial (PF), and Saudia (SV) typically provide 30 kg or 2×23 kg checked baggage plus 7 kg hand carry and hot meals. Standard 5-liter sealed Zamzam allowances apply only on eligible Umrah or Saudi return tickets (subject to airline and GACA seasonal rules), not standalone Gulf sector tickets.`,
    }
  }

  return {
    question: `What checked baggage allowance applies on ${corridor.originCityName} (${corridor.originCode}) to ${corridor.destCityName} (${corridor.destCode}) flights, and does 5L Zamzam apply?`,
    answer: `Full-service flag carriers typically include 30 kg or 2×23 kg checked baggage plus 7 kg hand carry and hot meals on fixed group PNR dates, while budget direct carriers typically include 20–30 kg checked baggage plus 7 kg hand carry. Standard 5-liter sealed Zamzam allowances apply solely to eligible Umrah and Saudi return tickets (subject to airline and GACA seasonal rules), not ${corridor.destCode} sectors.`,
  }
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

  const baggageGuide = buildCorridorBaggageGuide(corridor)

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
    buildBaggageZamzamFaq(corridor),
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

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={jsonLdGraphs} />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <h1 className="sr-only">
          {corridor.originCityName} to {corridor.destCityName} Flights (
          {corridor.originCode} to {corridor.destCode})
        </h1>

        {/* Filtered Route Flight Explorer (Results-First Above the Fold) */}
        <div id="route-flights-explorer">
          <GroupTicketsExplorer
            tickets={tickets}
            agencyWhatsapp={company.primaryWhatsapp}
            lockedOrigin={corridor.originCode}
            lockedDestination={corridor.destCode}
          />
        </div>

        {/* 4 Corridor KPI Stat Cards */}
        <section
          aria-label="Route corridor summary figures"
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
        >
          <Card className="min-w-0 gap-1.5 rounded-2xl border border-border px-3.5 py-4 shadow-xs ring-0 sm:px-5 sm:py-5">
            <span className="block text-xs font-medium text-muted-foreground">
              Lowest Adult Fare
            </span>
            <span className="block font-mono text-base font-bold text-primary tabular-nums sm:text-2xl">
              {lowestRateLabel}
            </span>
          </Card>
          <Card className="min-w-0 gap-1.5 rounded-2xl border border-border px-3.5 py-4 shadow-xs ring-0 sm:px-5 sm:py-5">
            <span className="block text-xs font-medium text-muted-foreground">
              Confirmed Flight Blocks
            </span>
            <span className="block font-mono text-base font-bold text-primary tabular-nums sm:text-2xl">
              {stats.flightBlocksCount}
            </span>
          </Card>
          <Card className="min-w-0 gap-1.5 rounded-2xl border border-border px-3.5 py-4 shadow-xs ring-0 sm:px-5 sm:py-5">
            <span className="block text-xs font-medium text-muted-foreground">
              Total Open Seats
            </span>
            <span className="block font-mono text-base font-bold text-primary tabular-nums sm:text-2xl">
              {stats.totalOpenSeats}
            </span>
          </Card>
          <Card className="min-w-0 gap-1.5 rounded-2xl border border-border px-3.5 py-4 shadow-xs ring-0 sm:px-5 sm:py-5">
            <span className="block text-xs font-medium text-muted-foreground">
              Operating Airlines
            </span>
            <span className="block font-mono text-base font-bold text-primary tabular-nums sm:text-2xl">
              {stats.airlinesCount}
            </span>
          </Card>
        </section>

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
              <Card className="min-w-0 gap-0 rounded-2xl border border-border py-0 shadow-xs ring-0">
                <CardHeader className="border-b border-border bg-secondary/65 px-5 py-4">
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-primary">
                    Ticket Price by Date ({corridor.originCode} to{" "}
                    {corridor.destCode})
                  </h3>
                </CardHeader>
                <ResponsiveDataTable
                  caption={`Ticket price by departure date for ${corridor.originCode} to ${corridor.destCode}`}
                >
                  <ResponsiveTableHeader className="bg-secondary/40">
                    <ResponsiveTableRow className="border-border hover:bg-secondary/40">
                      <ResponsiveTableHead className="md:py-2.5">
                        Departure Date
                      </ResponsiveTableHead>
                      <ResponsiveTableHead
                        align="right"
                        className="md:px-3 md:py-2.5"
                      >
                        Blocks
                      </ResponsiveTableHead>
                      <ResponsiveTableHead
                        align="right"
                        className="md:px-3 md:py-2.5"
                      >
                        Open Seats
                      </ResponsiveTableHead>
                      <ResponsiveTableHead align="right" className="md:py-2.5">
                        Lowest Adult PKR
                      </ResponsiveTableHead>
                    </ResponsiveTableRow>
                  </ResponsiveTableHeader>
                  <ResponsiveTableBody
                    mobileInitialRows={8}
                    mobileItemLabel="departure dates"
                  >
                    {priceByDate.length === 0 ? (
                      <ResponsiveTableRow className="border-border hover:bg-transparent">
                        <td
                          colSpan={4}
                          className="block px-4 py-5 text-center text-xs whitespace-normal text-muted-foreground md:table-cell"
                        >
                          No dated blocks currently open.
                        </td>
                      </ResponsiveTableRow>
                    ) : (
                      priceByDate.map((row) => (
                        <ResponsiveTableRow
                          key={row.date}
                          className="border-border hover:bg-secondary/40"
                        >
                          <ResponsiveDataCell
                            isRowHeader
                            className="tabular-nums"
                          >
                            <span className="inline-flex flex-wrap items-center gap-2">
                              <span className="font-mono whitespace-nowrap">
                                {formatIsoDateLabel(row.date)}
                              </span>
                              {row.isCheapest ? (
                                <Badge className="bg-status-success-bg text-status-success">
                                  Cheapest
                                </Badge>
                              ) : null}
                            </span>
                          </ResponsiveDataCell>
                          <ResponsiveDataCell
                            label="Blocks"
                            mobileLayout="inline"
                            align="right"
                            className="md:px-3 md:py-3"
                            valueClassName="font-mono text-xs tabular-nums"
                          >
                            {row.flightsCount}
                          </ResponsiveDataCell>
                          <ResponsiveDataCell
                            label="Open Seats"
                            mobileLayout="inline"
                            align="right"
                            className="md:px-3 md:py-3"
                            valueClassName="font-mono text-xs tabular-nums"
                          >
                            {row.seatsCount}
                          </ResponsiveDataCell>
                          <ResponsiveDataCell
                            label="Lowest Adult PKR"
                            mobileLayout="inline"
                            align="right"
                            className="md:py-3"
                            valueClassName="font-mono text-xs font-bold text-primary tabular-nums"
                          >
                            {row.lowestAdultPkr > 0
                              ? formatPkr(row.lowestAdultPkr)
                              : "On Request"}
                          </ResponsiveDataCell>
                        </ResponsiveTableRow>
                      ))
                    )}
                  </ResponsiveTableBody>
                </ResponsiveDataTable>
              </Card>

              {/* Price by Airline */}
              <Card className="min-w-0 gap-0 rounded-2xl border border-border py-0 shadow-xs ring-0">
                <CardHeader className="border-b border-border bg-secondary/65 px-5 py-4">
                  <h3 className="text-lg font-bold tracking-[-0.02em] text-primary">
                    Price by Airline ({corridor.originCityName} to{" "}
                    {corridor.destCityName})
                  </h3>
                </CardHeader>
                <ResponsiveDataTable
                  caption={`Airline price comparison for ${corridor.originCityName} to ${corridor.destCityName}`}
                >
                  <ResponsiveTableHeader className="bg-secondary/40">
                    <ResponsiveTableRow className="border-border hover:bg-secondary/40">
                      <ResponsiveTableHead className="md:py-2.5">
                        Airline
                      </ResponsiveTableHead>
                      <ResponsiveTableHead className="md:px-3 md:py-2.5">
                        Baggage
                      </ResponsiveTableHead>
                      <ResponsiveTableHead
                        align="right"
                        className="md:px-3 md:py-2.5"
                      >
                        Blocks
                      </ResponsiveTableHead>
                      <ResponsiveTableHead align="right" className="md:py-2.5">
                        Lowest Adult PKR
                      </ResponsiveTableHead>
                    </ResponsiveTableRow>
                  </ResponsiveTableHeader>
                  <ResponsiveTableBody>
                    {priceByAirline.length === 0 ? (
                      <ResponsiveTableRow className="border-border hover:bg-transparent">
                        <td
                          colSpan={4}
                          className="block px-4 py-5 text-center text-xs whitespace-normal text-muted-foreground md:table-cell"
                        >
                          Carrier fares confirmed on request.
                        </td>
                      </ResponsiveTableRow>
                    ) : (
                      priceByAirline.map((row) => {
                        const { shortName, displayLabel } =
                          formatAirlineWithIata(
                            row.airlineName,
                            row.airlineIata
                          )
                        return (
                          <ResponsiveTableRow
                            key={`${row.airlineName}-${row.airlineIata ?? ""}`}
                            className="border-border hover:bg-secondary/40"
                          >
                            <ResponsiveDataCell isRowHeader>
                              <div className="flex items-center gap-2.5">
                                <AirlineLogo
                                  iataCode={row.airlineIata}
                                  airlineName={shortName}
                                  size="xs"
                                />
                                <span>{displayLabel}</span>
                              </div>
                            </ResponsiveDataCell>
                            <ResponsiveDataCell
                              label="Baggage"
                              mobileLayout="inline"
                              className="md:px-3 md:py-3"
                              valueClassName="text-xs text-muted-foreground"
                            >
                              {row.baggageSummary || "Standard Baggage"}
                            </ResponsiveDataCell>
                            <ResponsiveDataCell
                              label="Blocks"
                              mobileLayout="inline"
                              align="right"
                              className="md:px-3 md:py-3"
                              valueClassName="font-mono text-xs tabular-nums"
                            >
                              {row.flightsCount}
                            </ResponsiveDataCell>
                            <ResponsiveDataCell
                              label="Lowest Adult PKR"
                              mobileLayout="inline"
                              align="right"
                              className="md:py-3"
                              valueClassName="font-mono text-xs font-bold text-primary tabular-nums"
                            >
                              {row.lowestAdultPkr > 0
                                ? formatPkr(row.lowestAdultPkr)
                                : "On Request"}
                            </ResponsiveDataCell>
                          </ResponsiveTableRow>
                        )
                      })
                    )}
                  </ResponsiveTableBody>
                </ResponsiveDataTable>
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
              <ResponsiveDataTable
                className="md:min-w-[740px]"
                caption={`Full ${corridor.originCityName} to ${corridor.destCityName} flight schedule and live PKR tariffs`}
              >
                <ResponsiveTableHeader>
                  <ResponsiveTableRow className="border-border hover:bg-secondary">
                    <ResponsiveTableHead>Airline</ResponsiveTableHead>
                    <ResponsiveTableHead className="md:px-3">
                      Flight #
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:px-3">
                      Outbound
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:px-3">
                      Return / Trip
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:px-3">
                      Baggage
                    </ResponsiveTableHead>
                    <ResponsiveTableHead align="right" className="md:px-3">
                      Seats
                    </ResponsiveTableHead>
                    <ResponsiveTableHead align="right">
                      Adult PKR
                    </ResponsiveTableHead>
                  </ResponsiveTableRow>
                </ResponsiveTableHeader>
                <ResponsiveTableBody
                  mobileInitialRows={8}
                  mobileItemLabel="scheduled flights"
                >
                  {tickets.map((ticket) => {
                    const { shortName, displayLabel } = formatAirlineWithIata(
                      ticket.airline?.name ?? ticket.airlineNameSnapshot,
                      ticket.airline?.iataCode
                    )
                    return (
                      <ResponsiveTableRow
                        key={ticket.id}
                        className="border-border hover:bg-secondary/40"
                      >
                        <ResponsiveDataCell isRowHeader>
                          <div className="flex items-center gap-2.5">
                            <AirlineLogo
                              iataCode={ticket.airline?.iataCode}
                              airlineName={shortName}
                              logoUrl={ticket.airline?.logoUrl}
                              size="xs"
                            />
                            <span>{displayLabel}</span>
                          </div>
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Flight #"
                          mobileLayout="inline"
                          className="md:px-3 md:py-3"
                          valueClassName="font-mono text-xs font-semibold text-primary tabular-nums"
                        >
                          {ticket.outboundFlightNumber}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Outbound"
                          mobileLayout="inline"
                          className="md:px-3 md:py-3"
                          valueClassName="font-mono text-xs tabular-nums"
                        >
                          {formatIsoDateLabel(ticket.outboundDate)}
                          {ticket.outboundTime ? ` ${ticket.outboundTime}` : ""}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Return / Trip"
                          mobileLayout="inline"
                          className="md:px-3 md:py-3"
                          valueClassName="font-mono text-xs tabular-nums"
                        >
                          {ticket.isRoundTrip && ticket.returnDate
                            ? `${formatIsoDateLabel(ticket.returnDate)}${ticket.returnTime ? ` ${ticket.returnTime}` : ""}`
                            : "One-Way"}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Baggage"
                          mobileLayout="inline"
                          className="md:px-3 md:py-3"
                          valueClassName="text-xs text-muted-foreground"
                        >
                          {ticket.baggageAllowance || "Standard Baggage"}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Seats"
                          mobileLayout="inline"
                          align="right"
                          className="md:px-3 md:py-3"
                          valueClassName="font-mono text-xs font-semibold tabular-nums"
                        >
                          {ticket.status === "sold_out" ||
                          ticket.seatsRemaining <= 0
                            ? "Sold Out"
                            : ticket.seatsRemaining}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Adult PKR"
                          mobileLayout="inline"
                          align="right"
                          className="md:py-3"
                          valueClassName="font-mono text-xs font-bold text-primary tabular-nums"
                        >
                          {ticket.adultPricePkr > 0
                            ? formatPkr(ticket.adultPricePkr)
                            : "On Request"}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )
                  })}
                </ResponsiveTableBody>
              </ResponsiveDataTable>
            </Card>
          </section>
        ) : null}

        {/* Direct vs. Flag Carrier Baggage, 5L Zamzam & Fixed Group PNR Guide */}
        <section
          aria-labelledby="corridor-baggage-zamzam-heading"
          className="flex flex-col gap-5"
        >
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start gap-2">
              <Luggage
                className="mt-1 size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <h2
                id="corridor-baggage-zamzam-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-primary"
              >
                {baggageGuide.heading}
              </h2>
            </div>
            <p className="max-w-4xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {baggageGuide.intro}
            </p>
          </div>

          <Card className="gap-0 rounded-2xl border border-border bg-card py-0 shadow-xs ring-0">
            <ResponsiveDataTable
              className="md:min-w-[720px]"
              caption={baggageGuide.tableCaption}
            >
              <ResponsiveTableHeader className="bg-secondary/40">
                <ResponsiveTableRow className="border-border hover:bg-secondary/40">
                  <ResponsiveTableHead>Carrier Tier</ResponsiveTableHead>
                  <ResponsiveTableHead className="md:px-3">
                    Typical Airlines
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="md:px-3">
                    Baggage Allowance
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="md:px-3">
                    Meals &amp; 5L Zamzam
                  </ResponsiveTableHead>
                  <ResponsiveTableHead>Group PNR Rules</ResponsiveTableHead>
                </ResponsiveTableRow>
              </ResponsiveTableHeader>
              <ResponsiveTableBody>
                {baggageGuide.rows.map((row) => (
                  <ResponsiveTableRow
                    key={row.tier}
                    className="border-border hover:bg-secondary/40"
                  >
                    <ResponsiveDataCell isRowHeader>
                      <div className="flex flex-col items-start gap-1.5">
                        <span className="text-sm font-bold text-primary">
                          {row.tier}
                        </span>
                        {row.badgeTone === "success" ? (
                          <Badge className="h-auto bg-status-success-bg px-2.5 py-0.5 text-xs font-semibold text-status-success">
                            {row.badgeLabel}
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="h-auto border-gold-border bg-surface px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                          >
                            {row.badgeLabel}
                          </Badge>
                        )}
                      </div>
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Typical Airlines"
                      mobileLayout="stacked"
                      className="md:px-3"
                      valueClassName="text-xs font-semibold text-foreground"
                    >
                      {row.carriers}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Baggage Allowance"
                      mobileLayout="stacked"
                      className="md:px-3"
                      valueClassName="font-mono text-xs tabular-nums"
                    >
                      <span className="block font-bold text-primary">
                        {row.checkedBaggage}
                      </span>
                      <span className="block text-muted-foreground">
                        + {row.cabinBaggage}
                      </span>
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Meals & 5L Zamzam"
                      mobileLayout="stacked"
                      className="md:px-3"
                      valueClassName="text-xs leading-relaxed text-muted-foreground"
                    >
                      {row.mealsAndZamzam}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Group PNR Rules"
                      mobileLayout="stacked"
                      valueClassName="font-mono text-xs text-muted-foreground tabular-nums"
                    >
                      {row.pnrRule}
                    </ResponsiveDataCell>
                  </ResponsiveTableRow>
                ))}
              </ResponsiveTableBody>
            </ResponsiveDataTable>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
              <div className="flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <CalendarRange
                    className="mt-1 size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <h3 className="text-base font-bold tracking-[-0.02em] text-primary">
                    {baggageGuide.pnrRulesTitle}
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground tabular-nums sm:text-sm">
                  {baggageGuide.pnrRulesBody}
                </p>
              </div>
              <Link
                href="/custom-umrah"
                className="inline-flex min-h-10 w-fit items-center gap-1.5 rounded-xl border border-primary/30 bg-card px-4 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>Pair with Custom Umrah Visa &amp; Hotels</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-start gap-2">
                <ShieldCheck
                  className="mt-1 size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <h3 className="text-base font-bold tracking-[-0.02em] text-primary">
                  {baggageGuide.secondaryNoteTitle}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground tabular-nums sm:text-sm">
                {baggageGuide.secondaryNoteBody}
              </p>
            </div>
          </div>
        </section>

        {/* Corridor FAQs (1:1 DOM Parity with FAQPage JSON-LD) */}
        <section
          aria-labelledby="corridor-faq-heading"
          className="flex flex-col gap-5"
        >
          <div className="flex items-start gap-2">
            <HelpCircle
              className="mt-1 size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2
              id="corridor-faq-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-primary"
            >
              {corridor.originCityName} to {corridor.destCityName} Flight FAQs
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {corridorFaqs.map((item, idx) => (
              <Card
                key={item.question}
                className={
                  corridorFaqs.length % 2 === 1 &&
                  idx === corridorFaqs.length - 1
                    ? "gap-2 rounded-2xl border border-border px-5 py-5 shadow-xs ring-0 md:col-span-2"
                    : "gap-2 rounded-2xl border border-border px-5 py-5 shadow-xs ring-0"
                }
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
      </main>
    </div>
  )
}
