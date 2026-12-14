import * as React from "react"
import type { Metadata } from "next"
import dynamic from "next/dynamic"
import NextImage, { type ImageProps } from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  Bus,
  CalendarDays,
  Compass,
  FileCheck2,
  Footprints,
  Landmark,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Plane,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react"
import { AirlineLogo } from "@/components/public/airline-logo"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import type { PublicHeroSlide } from "@/components/public/hero-slider"
import { HomeSearchHero } from "@/components/public/home/home-search-hero"
import {
  resolveHomeFaqs,
  type FaqPreviewItem,
} from "@/components/public/marketing-sections"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
import { formatPkPhoneDisplay, toTelHref } from "@/lib/company-info"
import { sanitizeSafeHotelPhotoUrl } from "@/lib/domain/hotel-canonical"
import { getPopularPublicTicketCorridors } from "@/lib/seo/corridor-queries"
import {
  buildFaqPageJsonLd,
  buildTravelAgencyJsonLd,
  buildWebSiteJsonLd,
  JsonLd,
} from "@/lib/seo/json-ld"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicActiveAirlinesCached,
  getPublicFaqs,
  getPublicHeroSlidesCached,
  getPublicHomeTopHotels,
  getPublicTestimonials,
} from "@/lib/seo/public-queries"
import {
  formatAirlineShortName,
  formatHotelDisplayName,
  formatPublicUmrahTitle,
} from "@/lib/umrah/display-formatters"
import { getPublicHomeFeaturedFlights } from "@/lib/umrah/flight-matrix-engine"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

// Keep `/` fast ISR without dynamic SSR bailout
export const revalidate = 1800

export const metadata: Metadata = buildPublicMetadata({
  path: "/",
  title: "Umrah Packages Pakistan & Hajj 2027 | Al Ramlah Travels",
  description:
    "Plan custom Umrah packages from Lahore, Karachi & Islamabad, Saudi Umrah visas, 5-star Haramain hotels, and Hajj 2027 tours with Al Ramlah Travels now.",
})

// Code-split below-the-fold status tracker island to keep initial JS lean
const StatusTracker = dynamic(
  () =>
    import("@/components/public/status-tracker").then((mod) => ({
      default: mod.StatusTracker,
    })),
  {
    loading: () => (
      <div
        id="track-status"
        aria-hidden="true"
        className="min-h-[220px] w-full scroll-mt-20 border-t border-border/60 bg-card"
      />
    ),
  }
)

function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "Flexible Dates"
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!m) return isoDate
  const dt = new Date(
    Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0)
  )
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(dt)
}

const QUICK_SERVICE_LINKS = [
  {
    label: "Umrah Packages",
    detail: "Confirmed stays",
    href: "/umrah-packages",
    icon: Package,
  },
  {
    label: "Group Flights",
    detail: "Saudi & Gulf seats",
    href: "/group-tickets",
    icon: Plane,
  },
  {
    label: "Custom Umrah",
    detail: "5-step builder",
    href: "/custom-umrah",
    icon: Sparkles,
  },
  {
    label: "Umrah e-Visa",
    detail: "Clear PKR rates",
    href: "/umrah-visa",
    icon: FileCheck2,
  },
  {
    label: "Haramain Hotels",
    detail: "Courtyard stays",
    href: "/hotels/makkah",
    icon: Building2,
  },
  {
    label: "Hajj 2027",
    detail: "Guided guidance",
    href: "/hajj-2027",
    icon: Landmark,
  },
] as const

const FALLBACK_COURTYARD_HOTELS = [
  {
    id: "fallback-fairmont-makkah",
    name: "Fairmont Makkah Clock Royal Tower",
    city: "makkah" as const,
    starRating: 5,
    distanceMeters: 0,
    distanceLabel: "0m Courtyard",
    imageUrl:
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&q=80&w=1000",
  },
  {
    id: "fallback-swissotel-makkah",
    name: "Swissôtel Al Maqam Makkah",
    city: "makkah" as const,
    starRating: 5,
    distanceMeters: 50,
    distanceLabel: "50m Direct Access",
    imageUrl:
      "https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&q=80&w=1000",
  },
  {
    id: "fallback-dar-al-taqwa",
    name: "Dar Al Taqwa Hotel Madinah",
    city: "madinah" as const,
    starRating: 5,
    distanceMeters: 30,
    distanceLabel: "30m Ladies Gate",
    imageUrl:
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=1000",
  },
  {
    id: "fallback-oberoi-madinah",
    name: "The Oberoi Madinah",
    city: "madinah" as const,
    starRating: 5,
    distanceMeters: 50,
    distanceLabel: "50m Markaziyah",
    imageUrl:
      "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&q=80&w=1000",
  },
] as const

const BOOKING_THREE_STEPS = [
  {
    icon: Compass,
    title: "Compare departures & walking distances",
    detail:
      "Review confirmed Pakistan flights, Makkah and Madinah courtyard distances, and standalone airline seat fares with upfront PKR totals.",
  },
  {
    icon: ShieldCheck,
    title: "Hold seats or room tiers online",
    detail:
      "Choose Sharing, Quint, Quad, Triple, or Double occupancy (0 beds and 0 seats counted for infants) and get an instant ART reference code.",
  },
  {
    icon: FileCheck2,
    title: "Submit documents & receive tickets",
    detail:
      "Upload passport copies through your private portal and receive verified flight PNRs, Saudi Umrah e-visas, and QR hotel vouchers.",
  },
] as const

const FALLBACK_AIRLINES = [
  {
    id: "sv",
    name: "Saudia",
    iataCode: "SV",
    logoUrl: "/airlines/sv.png",
  },
  {
    id: "pk",
    name: "PIA",
    iataCode: "PK",
    logoUrl: "/airlines/pk.png",
  },
  {
    id: "pa",
    name: "Airblue",
    iataCode: "PA",
    logoUrl: "/airlines/pa.png",
  },
  {
    id: "er",
    name: "SereneAir",
    iataCode: "ER",
    logoUrl: "/airlines/er.png",
  },
  {
    id: "pf",
    name: "AirSial",
    iataCode: "PF",
    logoUrl: "/airlines/pf.png",
  },
  {
    id: "9p",
    name: "Fly Jinnah",
    iataCode: "9P",
    logoUrl: "/airlines/9p.png",
  },
  {
    id: "ek",
    name: "Emirates",
    iataCode: "EK",
    logoUrl: "/airlines/ek.png",
  },
  {
    id: "qr",
    name: "Qatar Airways",
    iataCode: "QR",
    logoUrl: "/airlines/qr.png",
  },
  {
    id: "fz",
    name: "flydubai",
    iataCode: "FZ",
    logoUrl: "/airlines/fz.png",
  },
  {
    id: "g9",
    name: "Air Arabia",
    iataCode: "G9",
    logoUrl: "/airlines/g9.png",
  },
  {
    id: "xy",
    name: "flynas",
    iataCode: "XY",
    logoUrl: "/airlines/xy.png",
  },
  {
    id: "f3",
    name: "flyadeal",
    iataCode: "F3",
    logoUrl: "/airlines/f3.png",
  },
  {
    id: "ov",
    name: "SalamAir",
    iataCode: "OV",
    logoUrl: "/airlines/ov.png",
  },
  {
    id: "j9",
    name: "Jazeera Airways",
    iataCode: "J9",
    logoUrl: "/airlines/j9.png",
  },
  {
    id: "rx",
    name: "Riyadh Air",
    iataCode: "RX",
    logoUrl: "/airlines/rx.png",
  },
] as const

const BENTO_MEDIA = {
  makkah:
    "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&q=80&w=1200",
  madinah:
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=80&w=1200",
  flights:
    "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&q=80&w=900",
} as const

export default async function HomePage(): Promise<React.ReactElement> {
  const [
    rawHeroSlides,
    featuredFlights,
    popularCorridors,
    featuredHotels,
    publicFaqs,
    companyInfo,
    rawAirlines,
    rawTestimonials,
  ] = await Promise.all([
    getPublicHeroSlidesCached(),
    getPublicHomeFeaturedFlights(6),
    getPopularPublicTicketCorridors(8),
    getPublicHomeTopHotels(4),
    getPublicFaqs(),
    getCachedCompanyInfo(),
    getPublicActiveAirlinesCached(),
    getPublicTestimonials().then((items) => items.slice(0, 3)),
  ])

  const activeSlides: PublicHeroSlide[] = rawHeroSlides
    .slice(0, 6)
    .map((slide) => ({
      id: slide.id,
      title: slide.title,
      subtitle: slide.subtitle,
      imageUrl: slide.imageUrl,
      videoUrl: slide.videoUrl,
      primaryCtaLabel: "",
      primaryCtaUrl: "",
    }))

  const rawFaqsData: FaqPreviewItem[] = publicFaqs.map((f) => ({
    id: f.id,
    category: f.category,
    question: f.question,
    answer: f.answer,
  }))
  const homeFaqs = resolveHomeFaqs(rawFaqsData)
  const homeFaqClientItems = homeFaqs.map(({ id, question, answer }) => ({
    id,
    question,
    answer,
  }))
  const homeFaqJsonLd = buildFaqPageJsonLd(homeFaqs)

  const homeJsonLdGraph = [
    buildTravelAgencyJsonLd(companyInfo),
    buildWebSiteJsonLd(),
    ...(homeFaqJsonLd ? [homeFaqJsonLd] : []),
  ]

  const airlinesToDisplay =
    rawAirlines.length > 0 ? rawAirlines.slice(0, 15) : [...FALLBACK_AIRLINES]

  const telHref = toTelHref(companyInfo.primaryWhatsapp)
  const phoneDisplay = formatPkPhoneDisplay(companyInfo.primaryWhatsapp)
  const whatsappHref = toWaMeUrl(
    companyInfo.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, I would like assistance booking an Umrah package or group air ticket."
  )

  return (
    <div className="flex w-full min-w-0 flex-col overflow-x-clip bg-background">
      <JsonLd data={homeJsonLdGraph} />

      {/* 1. Live CMS Photo/Video Hero + Single-Row Floating Search Dock */}
      <HomeSearchHero slides={activeSlides} />

      {/* 2. Clean 6-Service Quick Strip (Almosafer Pattern) */}
      <section
        aria-label="Core pilgrimage and flight services"
        className="w-full border-b border-border bg-card"
      >
        <div className="mx-auto grid w-full max-w-7xl grid-cols-2 divide-x divide-y divide-border sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
          {QUICK_SERVICE_LINKS.map((service) => {
            const Icon = service.icon
            return (
              <Link
                key={service.href}
                href={service.href}
                className="group flex min-h-[68px] items-center gap-3 px-4 py-4 transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:px-5"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-xs font-bold text-foreground sm:text-sm">
                    {service.label}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {service.detail}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 3. Curated Upcoming Umrah Departures (6 Clean Cards) */}
      <section
        aria-labelledby="upcoming-umrah-departures-heading"
        className="w-full bg-surface py-12 sm:py-16"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex max-w-2xl flex-col gap-1.5">
              <h2
                id="upcoming-umrah-departures-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-balance text-foreground sm:text-3xl"
              >
                Upcoming Umrah Departures
              </h2>
              <p className="text-sm text-muted-foreground">
                Confirmed group departures from Pakistan pairing verified
                airlines with Makkah and Madinah hotels in transparent PKR
                pricing.
              </p>
            </div>

            <Link
              href="/umrah-packages"
              className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:self-auto sm:text-sm"
            >
              <span>Explore All Departures</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          {featuredFlights.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featuredFlights.map((flight) => {
                const isLandOnly = flight.packageMode === "land_only"
                const shortCarrier = isLandOnly
                  ? "Land-Only Stay"
                  : formatAirlineShortName(
                      flight.airlineName,
                      flight.airlineIataCode
                    )
                const displayTitle = formatPublicUmrahTitle({
                  title: flight.title,
                  durationDays: flight.durationDays,
                  gatewayCityName: flight.gatewayCityName,
                  packageMode: flight.packageMode,
                })
                const previewMakkah = flight.previewOption?.makkahHotelName
                  ? formatHotelDisplayName(flight.previewOption.makkahHotelName)
                  : null
                const previewDistance =
                  flight.previewOption?.makkahDistanceLabel
                const previewMadinah = flight.previewOption?.madinahHotelName
                  ? formatHotelDisplayName(
                      flight.previewOption.madinahHotelName
                    )
                  : null

                return (
                  <article
                    key={`${flight.packageId}-${flight.departureId ?? "land"}`}
                    className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs transition-colors hover:border-primary/35 motion-reduce:transition-none"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {isLandOnly ? (
                            <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary">
                              <Building2
                                className="size-4"
                                aria-hidden="true"
                              />
                            </span>
                          ) : (
                            <AirlineLogo
                              iataCode={flight.airlineIataCode}
                              airlineName={shortCarrier}
                              logoUrl={flight.airlineLogoUrl}
                              size="sm"
                            />
                          )}
                          <span className="truncate text-xs font-semibold text-foreground sm:text-sm">
                            {shortCarrier}
                          </span>
                        </div>

                        <span className="shrink-0 rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-foreground tabular-nums">
                          {flight.durationDays} Days
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-primary">
                            <span>{flight.gatewayCode}</span>
                            <ArrowRight
                              className="size-3.5 text-gold-text"
                              aria-hidden="true"
                            />
                            <span>{flight.arrivalAirportCode || "JED"}</span>
                          </span>
                          <span className="ml-auto font-medium text-muted-foreground">
                            {flight.gatewayCityName}
                          </span>
                        </div>

                        <h3 className="text-base leading-snug font-bold text-foreground">
                          {displayTitle}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays
                              className="size-3.5 text-gold-text"
                              aria-hidden="true"
                            />
                            <span>{formatShortDate(flight.outboundDate)}</span>
                          </span>
                          {!isLandOnly ? (
                            <span className="font-medium text-primary">
                              {flight.seatsRemaining} seats open
                            </span>
                          ) : (
                            <span>Flexible arrival</span>
                          )}
                        </div>
                      </div>

                      {previewMakkah ? (
                        <div className="flex flex-col gap-1 rounded-xl bg-surface p-3 text-xs">
                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                              {previewMakkah}
                            </span>
                            {previewDistance ? (
                              <span className="max-w-[45%] shrink-0 truncate font-mono text-xs font-semibold text-gold-text tabular-nums">
                                {previewDistance}
                              </span>
                            ) : null}
                          </div>
                          {previewMadinah ? (
                            <span className="truncate text-muted-foreground">
                              Madinah: {previewMadinah}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-col">
                        <span className="text-xs text-muted-foreground">
                          {flight.lowestMatchingPkr
                            ? "Starting from"
                            : "Tariff"}
                        </span>
                        <span className="font-mono text-lg font-bold text-primary tabular-nums">
                          {flight.lowestMatchingPkr
                            ? formatPkr(flight.lowestMatchingPkr)
                            : "On Request"}
                        </span>
                      </div>

                      <Link
                        href={`/umrah-packages/${flight.slug}`}
                        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:min-h-10 sm:w-auto"
                      >
                        <span>Compare Hotel Options</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-1">
                <h3 className="text-lg font-bold text-foreground">
                  Explore Scheduled &amp; Custom Umrah Options
                </h3>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Browse Lahore, Karachi, and Islamabad departures or configure
                  a bespoke 5-pillar itinerary in our Custom Builder.
                </p>
              </div>
              <Link
                href="/custom-umrah"
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <span>Build Custom Umrah</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-muted-foreground">
              Gateway schedules:
            </span>
            <Link
              href="/umrah-packages/from-lahore"
              className="inline-flex min-h-8 items-center rounded-lg border border-border bg-card px-3 py-1 font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              Lahore (LHE)
            </Link>
            <Link
              href="/umrah-packages/from-karachi"
              className="inline-flex min-h-8 items-center rounded-lg border border-border bg-card px-3 py-1 font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              Karachi (KHI)
            </Link>
            <Link
              href="/umrah-packages/from-islamabad"
              className="inline-flex min-h-8 items-center rounded-lg border border-border bg-card px-3 py-1 font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              Islamabad (ISB)
            </Link>
            <Link
              href="/umrah-visa"
              className="inline-flex min-h-8 items-center rounded-lg border border-border bg-card px-3 py-1 font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              Saudi Umrah Visa PKR
            </Link>
            <Link
              href="/hajj-2027"
              className="inline-flex min-h-8 items-center rounded-lg border border-border bg-card px-3 py-1 font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              Hajj 2027 Guide
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Asymmetrical Bento Destinations & Tailor-Made Custom Umrah */}
      <section
        aria-labelledby="bento-destinations-heading"
        className="w-full border-t border-border bg-card py-12 sm:py-16"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex max-w-2xl flex-col gap-1.5">
              <h2
                id="bento-destinations-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-balance text-foreground sm:text-3xl"
              >
                Haramain Sanctuaries &amp; Popular Flight Corridors
              </h2>
              <p className="text-sm text-muted-foreground">
                Walk steps to the Two Holy Mosques, compare direct airline
                sectors across Saudi and Gulf routes, or craft your family stay.
              </p>
            </div>

            <Link
              href="/group-tickets"
              className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:self-auto sm:text-sm"
            >
              <span>All Group Flight Corridors</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left 6 cols: Tall Makkah Photo Card */}
            <div className="group relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-3xl border border-border bg-sidebar lg:col-span-6">
              <Image
                src={BENTO_MEDIA.makkah}
                alt="Masjid al-Haram courtyard in Makkah Al-Mukarramah"
                width={960}
                height={720}
                sizes="(max-width: 1024px) 100vw, 50vw"
                unoptimized={shouldBypassNextImageOptimization(
                  BENTO_MEDIA.makkah
                )}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sidebar via-primary/50 to-transparent"
              />
              <div className="relative z-10 flex flex-col gap-3 p-6 text-white sm:p-8">
                <h3 className="text-2xl font-bold tracking-[-0.02em] text-white sm:text-3xl">
                  Makkah Al-Mukarramah
                </h3>
                <p className="max-w-md text-sm text-white/90">
                  Courtyard sanctuaries steps from Masjid al-Haram
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/umrah-packages"
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-bold whitespace-nowrap text-gold-foreground transition-colors hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:text-sm"
                  >
                    <span>Explore Umrah Departures</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/hotels/makkah"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none sm:text-sm"
                  >
                    <span>Makkah Hotels</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right 6 cols: Top Madinah + Bottom 2-column split */}
            <div className="flex flex-col gap-5 lg:col-span-6">
              {/* Top: Madinah Al-Munawwarah */}
              <div className="group relative flex min-h-[195px] flex-col justify-end overflow-hidden rounded-3xl border border-border bg-sidebar">
                <Image
                  src={BENTO_MEDIA.madinah}
                  alt="Markaziyah hotels near Masjid an-Nabawi in Madinah Al-Munawwarah"
                  width={960}
                  height={540}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  unoptimized={shouldBypassNextImageOptimization(
                    BENTO_MEDIA.madinah
                  )}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sidebar via-sidebar/65 to-sidebar/15"
                />
                <div className="relative z-10 flex flex-col justify-between gap-3 p-6 text-white sm:flex-row sm:items-end">
                  <div className="flex flex-col gap-1">
                    <h3 className="text-xl font-bold tracking-[-0.02em] text-white sm:text-2xl">
                      Madinah Al-Munawwarah
                    </h3>
                    <p className="text-xs text-white/90 sm:text-sm">
                      Markaziyah hotels near Masjid an-Nabawi
                    </p>
                  </div>
                  <Link
                    href="/hotels/madinah"
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 self-start rounded-xl border border-white/30 bg-white/15 px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:border-gold hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:self-auto"
                  >
                    <span>Madinah Hotels</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Bottom 2-Col Split: Group Flights + Tailor-Made Custom Umrah */}
              <div className="grid flex-1 grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="group relative flex min-h-[180px] flex-col justify-end overflow-hidden rounded-3xl border border-border bg-sidebar">
                  <Image
                    src={BENTO_MEDIA.flights}
                    alt="Aircraft wing above clouds serving Saudi and Gulf routes"
                    width={640}
                    height={420}
                    sizes="(max-width: 1024px) 100vw, 25vw"
                    unoptimized={shouldBypassNextImageOptimization(
                      BENTO_MEDIA.flights
                    )}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sidebar via-sidebar/75 to-sidebar/20"
                  />
                  <div className="relative z-10 flex flex-col gap-2.5 p-5 text-white">
                    <h3 className="text-lg font-bold tracking-[-0.02em] text-white">
                      Saudi &amp; Gulf Flights
                    </h3>
                    <Link
                      href="/group-tickets"
                      className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-xl border border-white/30 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none"
                    >
                      <span>Explore Group Flights</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Signature Tailor-Made Custom Umrah Card */}
                <aside className="relative flex min-h-[180px] flex-col justify-between gap-4 overflow-hidden rounded-3xl bg-primary p-5 text-primary-foreground shadow-sm">
                  <Image
                    src="/brand/haramain-banner-bg.webp"
                    alt=""
                    width={640}
                    height={420}
                    aria-hidden="true"
                    sizes="(max-width: 1024px) 100vw, 25vw"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
                  />
                  <div className="relative z-10 flex flex-col gap-1.5">
                    <ArabicText className="text-base font-bold text-gold">
                      لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ
                    </ArabicText>
                    <h3 className="text-lg font-bold tracking-[-0.02em] text-white">
                      Tailor-Made Custom Umrah
                    </h3>
                    <p className="text-xs leading-relaxed text-primary-foreground/85">
                      Custom dates, courtyard rooms, private transfers, and
                      Saudi e-visa.
                    </p>
                  </div>

                  <div className="relative z-10">
                    <Link
                      href="/custom-umrah"
                      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-bold whitespace-nowrap text-gold-foreground transition-colors hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none"
                    >
                      <span>Build Custom Umrah</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </aside>
              </div>
            </div>
          </div>

          {/* Clean 2-Row Popular Flight Corridors Bar */}
          {popularCorridors.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-4">
              {popularCorridors.slice(0, 8).map((corridor) => (
                <Link
                  key={corridor.routeSlug}
                  href={`/group-tickets/${corridor.routeSlug}`}
                  className="group flex flex-col justify-between gap-1.5 rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-2xs transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-primary">
                      <span>{corridor.originCode}</span>
                      <ArrowRight
                        className="size-3.5 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>{corridor.destCode}</span>
                    </span>
                    <span className="text-xs font-bold text-primary tabular-nums sm:text-sm">
                      from {formatPkr(corridor.lowestAdultPkr)}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground">
                    {corridor.originCityName} to {corridor.destCityName}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {/* 5. Official Partner Airlines Logo Showcase (Busbud Partner Wall Pattern) */}
      <section
        aria-labelledby="partner-airlines-heading"
        className="w-full border-t border-border bg-surface py-12 sm:py-16"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-1.5">
            <h2
              id="partner-airlines-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-balance text-foreground sm:text-3xl"
            >
              Airlines We Partner With
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Trusted Pakistani, Saudi, and Gulf carriers operating confirmed
              Umrah and regional flight schedules with published baggage limits.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {airlinesToDisplay.map((airline) => {
              const shortName = formatAirlineShortName(
                airline.name,
                airline.iataCode
              )
              return (
                <div
                  key={airline.id}
                  className="flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-white p-3 text-center shadow-2xs sm:p-4"
                >
                  <AirlineLogo
                    iataCode={airline.iataCode}
                    airlineName={shortName}
                    logoUrl={airline.logoUrl}
                    size="lg"
                  />
                  <span className="w-full truncate text-xs font-semibold text-foreground">
                    {shortName}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 6. Featured Makkah & Madinah Courtyard Hotels (Visual Hospitality Cards) */}
      <section
        aria-labelledby="featured-hotels-heading"
        className="w-full border-t border-border bg-card py-12 sm:py-16"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="flex flex-col gap-1.5">
              <h2
                id="featured-hotels-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-3xl"
              >
                Featured Makkah &amp; Madinah Courtyard Hotels
              </h2>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Verified properties selected for direct Haram walking access,
                family room comfort, and scholar-led Ziyarat convenience.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <Link
                href="/hotels/makkah"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>Makkah Hotels</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/hotels/madinah"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>Madinah Hotels</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/ziyarat/makkah"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>Makkah Ziyarat</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/ziyarat/madinah"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-1.5 text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>Madinah Ziyarat</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {(() => {
            const hotelsToShow =
              featuredHotels.length > 0
                ? featuredHotels
                : [...FALLBACK_COURTYARD_HOTELS]
            return (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {hotelsToShow.map((hotel) => {
                  const displayHotelName = formatHotelDisplayName(hotel.name)
                  const cityLabel =
                    hotel.city === "makkah" ? "Makkah" : "Madinah"
                  const mosqueTarget =
                    hotel.city === "makkah"
                      ? "Masjid al-Haram"
                      : "Masjid an-Nabawi"
                  const customPhotoUrl = sanitizeSafeHotelPhotoUrl(
                    hotel.imageUrl
                  )
                  const isShuttle =
                    ("accessType" in hotel && hotel.accessType === "shuttle") ||
                    (typeof hotel.distanceMeters === "number" &&
                      hotel.distanceMeters > 900)
                  const proximityChipLabel =
                    hotel.distanceMeters === 0
                      ? "0 m Courtyard"
                      : typeof hotel.distanceMeters === "number"
                        ? `${hotel.distanceMeters} m ${isShuttle ? "Shuttle" : "Walk"}`
                        : "Haramain Stay"
                  const hasVerifiedStars =
                    typeof hotel.starRating === "number" && hotel.starRating > 0
                  const distanceFooterText =
                    typeof hotel.distanceMeters === "number"
                      ? `${hotel.distanceMeters} m to Haram`
                      : hotel.distanceLabel || "Haramain Stay"

                  return (
                    <Link
                      key={hotel.id}
                      href={`/hotels/${hotel.city}`}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xs transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                    >
                      {customPhotoUrl ? (
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface">
                          <Image
                            src={customPhotoUrl}
                            alt={`${displayHotelName} in ${cityLabel}`}
                            width={640}
                            height={400}
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            unoptimized={shouldBypassNextImageOptimization(
                              customPhotoUrl
                            )}
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
                            <span className="min-w-0 truncate rounded-full bg-sidebar/85 px-2.5 py-1 font-mono text-xs font-semibold text-white tabular-nums">
                              {proximityChipLabel}
                            </span>
                            {hasVerifiedStars ? (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-gold-foreground tabular-nums">
                                <Star
                                  className="size-3 fill-current"
                                  aria-hidden="true"
                                />
                                <span>
                                  <span className="font-mono">
                                    {hotel.starRating}
                                  </span>
                                  -Star
                                </span>
                              </span>
                            ) : null}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col justify-between gap-3 border-b border-border bg-secondary/65 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-border/80 bg-background px-2.5 py-1 text-xs font-semibold text-primary">
                              {isShuttle ? (
                                <Bus
                                  className="size-3.5 shrink-0 text-gold-text"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Footprints
                                  className="size-3.5 shrink-0 text-primary"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="truncate font-mono tabular-nums">
                                {proximityChipLabel}
                              </span>
                            </span>
                            {hasVerifiedStars ? (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-gold-foreground tabular-nums">
                                <Star
                                  className="size-3 fill-current"
                                  aria-hidden="true"
                                />
                                <span>
                                  <span className="font-mono">
                                    {hotel.starRating}
                                  </span>
                                  -Star
                                </span>
                              </span>
                            ) : null}
                          </div>

                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono text-2xl leading-none font-bold tracking-tight text-primary tabular-nums">
                              {hotel.distanceMeters === 0
                                ? "Courtyard"
                                : typeof hotel.distanceMeters === "number"
                                  ? `${hotel.distanceMeters} m`
                                  : "Haramain"}
                            </span>
                            <span className="text-xs font-medium text-muted-foreground">
                              {mosqueTarget}
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-1 flex-col justify-between gap-2 p-4">
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="text-xs font-semibold text-primary">
                            {cityLabel}
                          </span>
                          <h3 className="line-clamp-2 text-base font-bold text-foreground sm:line-clamp-1">
                            {displayHotelName}
                          </h3>
                        </div>

                        <div className="flex min-w-0 items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-muted-foreground tabular-nums">
                          <span className="inline-flex min-w-0 items-center gap-1 font-semibold text-primary">
                            <MapPin
                              className="size-3.5 shrink-0 text-gold-text"
                              aria-hidden="true"
                            />
                            <span className="truncate font-mono tabular-nums">
                              {distanceFooterText}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs font-medium text-primary">
                            View Stays
                          </span>
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )
          })()}
        </div>
      </section>

      {/* 7. Booking Concierge (Clean 3-Step Guide) */}
      <section
        aria-labelledby="three-steps-heading"
        className="w-full border-t border-border bg-surface py-12 sm:py-16"
      >
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-1.5 text-center">
            <h2
              id="three-steps-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-balance text-foreground sm:text-3xl"
            >
              Booking Takes Three Steps
            </h2>
            <p className="mx-auto max-w-2xl text-sm text-muted-foreground">
              Every package and group air ticket is issued with transparent PKR
              documentation by our Licensed Lahore Agency desk at Askari 10,
              Lahore Cantt.
            </p>
          </div>

          <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {BOOKING_THREE_STEPS.map((item) => {
              const Icon = item.icon
              return (
                <li
                  key={item.title}
                  className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 shadow-2xs"
                >
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      {/* 8. Track Your Booking (`id="track-status"`) */}
      <StatusTracker
        agencyWhatsapp={companyInfo.primaryWhatsapp}
        surfaceClassName="bg-card"
      />

      {/* 9. Conditional CMS Verified Pilgrim Reviews (Never Fabricated) */}
      {rawTestimonials.length > 0 ? (
        <section
          aria-labelledby="pilgrim-reviews-heading"
          className="w-full border-t border-border bg-surface py-12 sm:py-16"
        >
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-1.5">
              <h2
                id="pilgrim-reviews-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-3xl"
              >
                Verified Pilgrim Experiences
              </h2>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Feedback shared by families traveling with Al Ramlah Travels
                from across Pakistan and overseas.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {rawTestimonials.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-2xs"
                >
                  <p className="text-sm leading-relaxed text-foreground">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5 text-xs">
                    <div className="flex flex-col">
                      <span className="font-bold text-foreground">
                        {item.pilgrimName}
                      </span>
                      <span className="text-muted-foreground">
                        {item.city} ({item.packageOrJourneyType})
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-0.5 text-gold-text tabular-nums">
                      <Star
                        className="size-3.5 fill-current"
                        aria-hidden="true"
                      />
                      <span className="font-bold">{item.rating}</span>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 10. Before You Book Frequently Asked Questions (`id="faq"`, 1:1 JSON-LD Parity) */}
      <section
        id="faq"
        aria-labelledby="home-faq-heading"
        className={`w-full scroll-mt-20 border-t border-border py-12 sm:py-16 ${
          rawTestimonials.length > 0 ? "bg-card" : "bg-surface"
        }`}
      >
        <div className="mx-auto grid w-full max-w-7xl min-w-0 grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:items-start lg:px-8">
          <div className="flex flex-col gap-4 lg:col-span-4">
            <h2
              id="home-faq-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-balance text-foreground sm:text-3xl"
            >
              Before You Book
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Anything else? Speak directly with our Askari 10, Lahore Cantt
              desk for Umrah visas, room splits, or flight holds.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={telHref}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary-foreground tabular-nums transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
              >
                <Phone className="size-4 text-gold" aria-hidden="true" />
                <span>{phoneDisplay}</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm ${
                  rawTestimonials.length > 0 ? "bg-surface" : "bg-white"
                }`}
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>

            <nav
              aria-label="Additional agency and pilgrimage pages"
              className="flex flex-col gap-2 border-t border-border pt-3 text-xs font-semibold sm:text-sm"
            >
              <Link
                href="/faq"
                className="inline-flex min-h-7 items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                <span>Explore All Categorized Umrah &amp; Hajj FAQs</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/ziyarat"
                className="inline-flex min-h-7 items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                <span>Makkah &amp; Madinah Ziyarat Guide</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/about"
                className="inline-flex min-h-7 items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                <span>About Askari 10 Lahore Office</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-7 items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                <span>Contact Our Team</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </nav>
          </div>

          <div className="min-w-0 lg:col-span-8">
            <FaqAccordionClient faqs={homeFaqClientItems} />
          </div>
        </div>
      </section>
    </div>
  )
}
