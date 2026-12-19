import * as React from "react"
import NextImage, { type ImageProps } from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Compass,
  FileCheck2,
  MapPin,
  MessageCircle,
  MoonStar,
  Phone,
  Plane,
  ShieldCheck,
  Star,
} from "lucide-react"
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
  KaabaIcon,
  MadinahDomeIcon,
  SanctuaryHotelThumb,
} from "@/components/public/umrah/haramain-sanctuary-icons"
import { UmrahCategoryHeader } from "@/components/public/umrah/umrah-category-shell"
import {
  UmrahFlightBoard,
  type UmrahFlightBoardPresetWindow,
} from "@/components/public/umrah/umrah-flight-board"
import {
  CONFIRMED_HOTEL_PLEDGE_ITEMS,
  RAMADAN_2027_ASHRA_ROWS,
  RAMADAN_2027_FAQS,
  RAMADAN_2027_WHATSAPP_PREFILL,
  selectRamadan2027Packages,
  type ConfirmedHotelPledgeItem,
} from "@/components/seo/ramadan-2027-data"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
  type CompanyInfo,
} from "@/lib/company-info"
import { formatDisplayDate, getTodayPktIso } from "@/lib/domain/date-formatters"
import { toWaMeUrl } from "@/lib/phone"
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  JsonLd,
} from "@/lib/seo/json-ld"
import type { PublicGroupPackageDto } from "@/lib/seo/public-queries"
import { isEphemeralDateHashPackageSlug } from "@/lib/seo/slugs"
import {
  formatAirlineShortName,
  formatHotelDisplayName,
  formatPublicHotelDistanceLabel,
  formatPublicUmrahTitle,
} from "@/lib/umrah/display-formatters"
import {
  buildOptionCode,
  classifyUmrahDistanceBand,
  parseUmrahBoardSearchParams,
  type PublicFlightGroupCardDto,
  type PublicFlightHotelOptionDto,
  type UmrahBoardFilterInput,
  type UmrahBoardResultDto,
} from "@/lib/umrah/flight-matrix-engine"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

export interface Ramadan2027ViewProps {
  boardData?: UmrahBoardResultDto
  initialFilters?: UmrahBoardFilterInput
  isSeasonalWindowActive?: boolean
  packages: ReadonlyArray<PublicGroupPackageDto>
  companyInfo?: Partial<CompanyInfo> | null
}

const RAMADAN_PRESET_DATE_WINDOWS: ReadonlyArray<UmrahFlightBoardPresetWindow> =
  [
    {
      key: "all-ramadan",
      label: "All Ramadan 2027",
      sublabel: "Feb to Mar",
      departureDateFrom: "2027-02-01",
      departureDateTo: "2027-03-20",
    },
    {
      key: "first-ashra",
      label: "1st Ashra",
      sublabel: "8 to 17 Feb",
      departureDateFrom: "2027-02-05",
      departureDateTo: "2027-02-17",
    },
    {
      key: "second-ashra",
      label: "2nd Ashra",
      sublabel: "18 to 27 Feb",
      departureDateFrom: "2027-02-18",
      departureDateTo: "2027-02-27",
    },
    {
      key: "last-ten",
      label: "Last 10 Days & I’tikaf",
      sublabel: "28 Feb to Eid",
      departureDateFrom: "2027-02-28",
      departureDateTo: "2027-03-20",
    },
  ]

interface AshraVisualCardData {
  key: "first-ashra" | "second-ashra" | "last-ten"
  title: string
  hijriWindow: string
  bookingWindow: string
  summary: string
}

const ASHRA_VISUAL_CARDS: readonly AshraVisualCardData[] = [
  {
    key: "first-ashra",
    title: "1st Ashra — Days 1–10",
    hijriWindow: "1–10 Ramadan 1448 AH (approx. 8–17 Feb 2027)",
    bookingWindow: "Book 8–12 weeks ahead (Nov–Dec 2026)",
    summary:
      "Peaceful early-Ramadan Mataf Tawaf flow, smoother check-ins, and easier Nusuk Rawdah permits for elderly parents and first-time pilgrims.",
  },
  {
    key: "second-ashra",
    title: "2nd Ashra — Days 11–20",
    hijriWindow: "11–20 Ramadan 1448 AH (approx. 18–27 Feb 2027)",
    bookingWindow: "Book 10–14 weeks ahead (Nov–Dec 2026)",
    summary:
      "Vibrant Haram Taraweeh congregations across Makkah and Madinah with balanced Clock Tower and Markaziyah room availability before peak rush.",
  },
  {
    key: "last-ten",
    title: "Last 10 Nights & I’tikaf — Days 21–30 + Eid",
    hijriWindow: "21 Ramadan–Eid al-Fitr (approx. 28 Feb–9 Mar 2027)",
    bookingWindow: "Lock 3–5 months ahead (by Dec 2026)",
    summary:
      "Laylat al-Qadr worship and Eid in the Haramain. Requires 10-night hotel blocks, walking-distance access during road closures, and I’tikaf registration.",
  },
] as const

const STICKY_FAQ_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/umrah-packages", label: "All Umrah Packages" },
  { href: "/hotels/makkah", label: "Makkah Haram Hotels" },
  { href: "/hotels/madinah", label: "Madinah Markaziyah Hotels" },
  {
    href: "/custom-umrah?preset=complete_umrah",
    label: "Custom Ramadan Builder",
  },
  { href: "/contact", label: "Contact Lahore Desk" },
] as const

function renderPledgeIcon(key: ConfirmedHotelPledgeItem["key"]) {
  switch (key) {
    case "hotel-name":
      return (
        <Building2
          className="size-4 shrink-0 text-gold-text"
          aria-hidden="true"
        />
      )
    case "haram-distance":
      return (
        <Compass
          className="size-4 shrink-0 text-gold-text"
          aria-hidden="true"
        />
      )
    case "airline-routing":
      return (
        <Plane className="size-4 shrink-0 text-gold-text" aria-hidden="true" />
      )
    case "nusuk-brn":
      return (
        <FileCheck2
          className="size-4 shrink-0 text-gold-text"
          aria-hidden="true"
        />
      )
  }
}

function renderAshraIcon(key: AshraVisualCardData["key"]) {
  switch (key) {
    case "first-ashra":
      return <KaabaIcon className="size-4 text-gold-text" />
    case "second-ashra":
      return <MadinahDomeIcon className="size-4 text-gold-text" />
    case "last-ten":
      return (
        <MoonStar
          className="size-4 shrink-0 text-gold-text"
          aria-hidden="true"
        />
      )
  }
}

interface FallbackRamadanCardMeta {
  flight: PublicFlightGroupCardDto
  isCustomizableFallback: boolean
}

function buildFallbackRamadanBoard(
  packages: ReadonlyArray<PublicGroupPackageDto>
): { board: UmrahBoardResultDto; cardsMeta: FallbackRamadanCardMeta[] } {
  const todayPkt = getTodayPktIso()
  const selected = selectRamadan2027Packages(packages)

  const cardsMeta: FallbackRamadanCardMeta[] = selected.map(
    ({ package: pkg, isCustomizableFallback }) => {
      const openDepartures = pkg.departures.filter(
        (dep) =>
          (dep.status === "open" || dep.status === "filling_fast") &&
          dep.departureDate >= todayPkt &&
          dep.seatsRemaining > 0
      )
      const dep = openDepartures[0] ?? pkg.departures[0] ?? null
      const sharing = dep?.sharingPriceOverridePkr ?? pkg.sharingPricePkr
      const quint = dep?.quintPriceOverridePkr ?? pkg.quintPricePkr
      const quad = dep?.quadPriceOverridePkr ?? pkg.quadPricePkr
      const triple = dep?.triplePriceOverridePkr ?? pkg.triplePricePkr
      const double = dep?.doublePriceOverridePkr ?? pkg.doublePricePkr

      const positivePrices = [sharing, quint, quad, triple, double].filter(
        (n) => typeof n === "number" && Number.isFinite(n) && n > 0
      )
      const lowest =
        positivePrices.length > 0 ? Math.min(...positivePrices) : null

      const lowestRoomType =
        quad > 0
          ? ("quad" as const)
          : sharing > 0
            ? ("sharing" as const)
            : quint > 0
              ? ("quint" as const)
              : triple > 0
                ? ("triple" as const)
                : double > 0
                  ? ("double" as const)
                  : null

      const makkahName = formatHotelDisplayName(
        pkg.makkahHotel?.name?.trim() ||
          pkg.makkahHotelNameSnapshot?.trim() ||
          "Verified Makkah Hotel"
      )
      const rawMadinahName =
        pkg.madinahHotel?.name?.trim() ||
        pkg.madinahHotelNameSnapshot?.trim() ||
        null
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

      const previewOption: PublicFlightHotelOptionDto = {
        optionCode: buildOptionCode(pkg.id, "base"),
        title: madinahName ? `${makkahName} & ${madinahName}` : makkahName,
        makkahNights: pkg.makkahNights,
        madinahNights: pkg.madinahNights,
        makkahHotelName: makkahName,
        makkahStars: pkg.makkahHotel?.starRating ?? pkg.makkahStars ?? null,
        makkahDistanceMeters: makkahMeters,
        makkahDistanceLabel:
          formatPublicHotelDistanceLabel(pkg.makkahHotel?.distanceLabel) ??
          (makkahMeters !== null ? `${makkahMeters} m` : "Haram Access"),
        makkahDistanceBand: classifyUmrahDistanceBand(
          makkahMeters,
          makkahShuttle
        ),
        makkahRoad: pkg.makkahHotel?.locationNotes ?? null,
        makkahIsShuttle: makkahShuttle,
        makkahHotelId: pkg.makkahHotel?.id ?? null,
        makkahHotelImageUrl: pkg.makkahHotel?.imageUrl ?? null,
        makkahGoogleMapsUrl: pkg.makkahHotel?.googleMapsUrl ?? null,
        madinahHotelName: madinahName,
        madinahStars: pkg.madinahHotel?.starRating ?? pkg.madinahStars ?? null,
        madinahDistanceMeters: madinahMeters,
        madinahDistanceLabel:
          formatPublicHotelDistanceLabel(pkg.madinahHotel?.distanceLabel) ??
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
        sourceDepartureId: dep?.id ?? null,
        sharingPricePkr: sharing,
        quintPricePkr: quint,
        quadPricePkr: quad,
        triplePricePkr: triple,
        doublePricePkr: double,
        childWithoutBedPricePkr: pkg.childWithoutBedPricePkr,
        infantPricePkr: pkg.infantPricePkr,
        lowestPositivePricePkr: lowest,
        lowestPositiveRoomType: lowestRoomType,
      }

      const depCityRecord = dep?.departureCity
      const gatewayCode =
        depCityRecord?.airportCode?.toUpperCase() ??
        (pkg.packageMode === "land_only" ? "KSA" : "LHE")
      const gatewayCityName =
        depCityRecord?.cityName ??
        depCityRecord?.name ??
        (pkg.packageMode === "land_only" ? "Land-Only" : "Pakistan")

      const flight: PublicFlightGroupCardDto = {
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
        gatewayCode,
        gatewayCityName,
        arrivalAirportCode: pkg.packageMode === "land_only" ? null : "JED",
        returnAirportCode: pkg.packageMode === "land_only" ? null : "JED",
        sectorSummary:
          pkg.packageMode === "land_only"
            ? "Land-Only Ground"
            : `${gatewayCode}-JED`,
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
        giftedInclusions: pkg.giftedInclusions,
        totalOptionsCount: 1 + (pkg.multiHotelOptions?.length ?? 0),
        matchingOptionsCount: 1 + (pkg.multiHotelOptions?.length ?? 0),
        lowestMatchingPkr: lowest,
        lowestMatchingRoomType: lowestRoomType,
        previewOption,
        closestMakkahMeters: makkahMeters,
        infantPricePkr: pkg.infantPricePkr,
        isFeatured: pkg.isFeatured,
      }

      return {
        flight,
        isCustomizableFallback,
      }
    }
  )

  const flights = cardsMeta.map((item) => item.flight)

  return {
    cardsMeta,
    board: {
      dateStrip: [],
      facets: {
        departureCities: [],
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
    },
  }
}

export function Ramadan2027View({
  boardData,
  initialFilters,
  isSeasonalWindowActive,
  packages,
  companyInfo,
}: Ramadan2027ViewProps): React.ReactElement {
  const fallbackResult = buildFallbackRamadanBoard(packages)
  const hasLiveSeasonalFlights = Boolean(
    isSeasonalWindowActive && boardData && boardData.flights.length > 0
  )
  const effectiveBoard = hasLiveSeasonalFlights
    ? boardData!
    : fallbackResult.board
  const effectiveFilters =
    initialFilters ??
    parseUmrahBoardSearchParams(
      isSeasonalWindowActive !== false
        ? {
            departureDateFrom: "2027-02-01",
            departureDateTo: "2027-03-20",
          }
        : {}
    )

  const positiveFares = effectiveBoard.flights
    .map((f) => f.lowestMatchingPkr)
    .filter(
      (price): price is number =>
        typeof price === "number" && Number.isFinite(price) && price > 0
    )
  const lowestRamadanPkr =
    positiveFares.length > 0 ? Math.min(...positiveFares) : null

  const primaryWhatsapp =
    companyInfo?.primaryWhatsapp ?? DEFAULT_COMPANY_INFO.primaryWhatsapp
  const secondaryPhone =
    companyInfo?.secondaryPhone ?? DEFAULT_COMPANY_INFO.secondaryPhone
  const whatsappHref =
    toWaMeUrl(primaryWhatsapp, RAMADAN_2027_WHATSAPP_PREFILL) ||
    toWaMeUrl(
      DEFAULT_COMPANY_INFO.primaryWhatsapp,
      RAMADAN_2027_WHATSAPP_PREFILL
    )

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Umrah Packages", href: "/umrah-packages" },
    { label: "Ramadan 2027", href: "/ramadan-umrah-2027" },
  ]
  const faqJsonLd = buildFaqPageJsonLd(RAMADAN_2027_FAQS)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd(breadcrumbs)

  const faqItems = RAMADAN_2027_FAQS.map((faq, idx) => ({
    id: `ramadan-2027-faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }))

  const visualAshraShowcase = (
    <HaramainSectionReveal>
      <section
        aria-labelledby="ramadan-visual-showcase-heading"
        className={
          hasLiveSeasonalFlights
            ? "flex flex-col gap-6 border-t border-border/70 pt-10"
            : "flex flex-col gap-6 pt-2"
        }
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex max-w-2xl flex-col gap-2">
            <h2
              id="ramadan-visual-showcase-heading"
              className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              Haramain Ramadan 2027 Ashra &amp; Sanctuary Guide
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Choose between 1st Ashra calm, 2nd Ashra balance, or the Last 10
              Nights and I&rsquo;tikaf in Makkah and Madinah. Indicative dates
              for Ramadan 1448 AH remain subject to crescent moon sighting.
            </p>
          </div>

          <Link
            href="/custom-umrah?preset=complete_umrah"
            rel="nofollow"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-xl bg-primary px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:self-auto"
          >
            <span>Plan Custom Ramadan Stay</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Left 5 cols: Real Local Haramain Photography */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            <div className="relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-3xl border border-border bg-sidebar sm:min-h-[290px]">
              <Image
                src="/brand/makkah-haram.webp"
                alt="Masjid al-Haram courtyard illuminated at night in Makkah Al-Mukarramah"
                width={960}
                height={720}
                preload
                sizes="(max-width: 1024px) 100vw, 42vw"
                unoptimized={shouldBypassNextImageOptimization(
                  "/brand/makkah-haram.webp"
                )}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sidebar/95 via-sidebar/45 to-transparent"
              />
              <div className="relative z-10 flex flex-col gap-2 p-5 text-white sm:p-6">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary">
                  <KaabaIcon className="size-3.5 text-gold-text" />
                  <span>Makkah Al-Mukarramah</span>
                </span>
                <h3 className="font-heading text-xl font-bold tracking-[-0.02em] text-white">
                  Masjid al-Haram &amp; Clock Tower
                </h3>
                <p className="text-sm leading-relaxed text-white/90">
                  Walking-distance courtyard towers and vetted shuttle hotels
                  built around Taraweeh and Tahajjud hours.
                </p>
              </div>
            </div>

            <div className="relative flex min-h-[210px] flex-col justify-end overflow-hidden rounded-3xl border border-border bg-sidebar sm:min-h-[220px]">
              <Image
                src="/brand/madinah-nabawi.webp"
                alt="Masjid an-Nabawi shaded courtyard and green dome in Al-Madinah Al-Munawwarah"
                width={960}
                height={600}
                sizes="(max-width: 1024px) 100vw, 42vw"
                unoptimized={shouldBypassNextImageOptimization(
                  "/brand/madinah-nabawi.webp"
                )}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-sidebar/95 via-sidebar/45 to-transparent"
              />
              <div className="relative z-10 flex flex-col gap-2 p-5 text-white sm:p-6">
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary">
                  <MadinahDomeIcon className="size-3.5 text-gold-text" />
                  <span>Al-Madinah Al-Munawwarah</span>
                </span>
                <h3 className="font-heading text-lg font-bold tracking-[-0.02em] text-white sm:text-xl">
                  Masjid an-Nabawi &amp; Markaziyah
                </h3>
                <p className="text-sm leading-relaxed text-white/90">
                  Flat Markaziyah stays steps from the Prophet&rsquo;s Mosque
                  with guided Nusuk Rawdah slot coordination.
                </p>
              </div>
            </div>
          </div>

          {/* Right 7 cols: 3 Ashra & Laylat al-Qadr Planning Cards */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-7">
            {ASHRA_VISUAL_CARDS.map((ashra) => (
              <article
                key={ashra.key}
                className="flex flex-1 flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 sm:p-6"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                        {renderAshraIcon(ashra.key)}
                      </span>
                      <h3 className="font-heading text-lg font-bold tracking-[-0.015em] text-primary">
                        {ashra.title}
                      </h3>
                    </div>
                    <span className="rounded-lg bg-accent px-2.5 py-1 text-xs font-semibold text-gold-text tabular-nums">
                      {ashra.bookingWindow}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-primary tabular-nums sm:text-sm">
                    {ashra.hijriWindow}
                  </p>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {ashra.summary}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </HaramainSectionReveal>
  )

  return (
    <div className="min-h-screen bg-background text-foreground">
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <UmrahCategoryHeader
        activeRoute="ramadan-2027"
        breadcrumbs={breadcrumbs}
        title="Ramadan 2027 Umrah Packages from Pakistan"
        description="Compare 1st Ashra, 2nd Ashra, and Last 10 Days I’tikaf departures with confirmed Haramain hotels in PKR."
        totalDeparturesCount={effectiveBoard.totalFlights}
        lowestFarePkr={lowestRamadanPkr}
        customBuilderHref="/custom-umrah?preset=complete_umrah"
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-4 pt-5 pb-12 sm:px-6 sm:pt-6 sm:pb-16 lg:px-8">
        {/* When live seasonal flights match in Feb-Mar 2027, keep UmrahFlightBoard intact at the top */}
        {hasLiveSeasonalFlights ? (
          <>
            <section
              id="ramadan-packages"
              aria-label="Live Ramadan 2027 Umrah departures explorer"
              className="scroll-mt-20"
            >
              <UmrahFlightBoard
                initialBoard={effectiveBoard}
                initialFilters={effectiveFilters}
                agencyWhatsapp={primaryWhatsapp}
                basePath="/ramadan-umrah-2027"
                presetDateWindows={RAMADAN_PRESET_DATE_WINDOWS}
              />
            </section>
            {visualAshraShowcase}
          </>
        ) : (
          <>
            {/* 1. Haramain Ramadan 2027 Visual Ashra Showcase */}
            {visualAshraShowcase}

            {/* 2. Visual Featured & Customizable Ramadan 2027 Package Cards */}
            <section
              id="ramadan-packages"
              aria-labelledby="ramadan-featured-packages-heading"
              className="flex scroll-mt-20 flex-col gap-6 border-t border-border/70 pt-10"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex max-w-2xl flex-col gap-2">
                  <h2
                    id="ramadan-featured-packages-heading"
                    className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
                  >
                    Featured Ramadan 2027 Umrah Packages
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Verified Makkah and Madinah hotels paired with Pakistani and
                    Saudi carriers. Open any itinerary to inspect room tiers or
                    tailor your Ashra dates in PKR.
                  </p>
                </div>

                <Link
                  href="/umrah-packages"
                  className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:self-auto"
                >
                  <span>Browse All Live Departures</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>

              {fallbackResult.cardsMeta.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {fallbackResult.cardsMeta.map(
                    ({ flight, isCustomizableFallback }) => {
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
                      const preview = flight.previewOption
                      const makkahName = formatHotelDisplayName(
                        preview?.makkahHotelName ?? "Verified Makkah Hotel"
                      )
                      const madinahName = preview?.madinahHotelName
                        ? formatHotelDisplayName(preview.madinahHotelName)
                        : null
                      const makkahDistance = formatPublicHotelDistanceLabel(
                        preview?.makkahDistanceLabel
                      )
                      const madinahDistance = formatPublicHotelDistanceLabel(
                        preview?.madinahDistanceLabel
                      )
                      const makkahStars =
                        typeof preview?.makkahStars === "number" &&
                        preview.makkahStars >= 1
                          ? preview.makkahStars
                          : null
                      const madinahStars =
                        typeof preview?.madinahStars === "number" &&
                        preview.madinahStars >= 1
                          ? preview.madinahStars
                          : null
                      const packageHref = `/umrah-packages/${flight.slug}`
                      const isEphemeralSlug = isEphemeralDateHashPackageSlug(
                        flight.slug
                      )

                      return (
                        <article
                          key={`${flight.packageId}-${flight.departureId ?? "land"}`}
                          className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40 motion-reduce:transition-none"
                        >
                          <div className="flex flex-col gap-3.5">
                            {/* Airline & Duration Header */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2.5">
                                {isLandOnly ? (
                                  <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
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
                                <span className="truncate text-sm font-semibold text-foreground">
                                  {shortCarrier}
                                </span>
                              </div>

                              <span className="shrink-0 rounded-lg bg-secondary px-2.5 py-1 text-xs font-semibold text-primary tabular-nums">
                                {flight.durationDays} Days
                              </span>
                            </div>

                            {/* Sector, Title & Departure Date */}
                            <div className="flex flex-col gap-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                                {isLandOnly ? (
                                  <span className="font-semibold text-primary">
                                    Makkah &amp; Madinah Ground Stay
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-primary">
                                    <span>{flight.gatewayCode}</span>
                                    <ArrowRight
                                      className="size-3.5 text-gold-text"
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {flight.arrivalAirportCode || "JED"}
                                    </span>
                                  </span>
                                )}
                                <span className="font-medium text-gold-text">
                                  {isCustomizableFallback
                                    ? "Customizable for Ramadan"
                                    : "Ramadan 2027 Window"}
                                </span>
                              </div>

                              <h3 className="font-heading text-base leading-snug font-bold text-primary">
                                <Link
                                  href={packageHref}
                                  rel={isEphemeralSlug ? "nofollow" : undefined}
                                  className="transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                                >
                                  {displayTitle}
                                </Link>
                              </h3>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                                <span className="inline-flex items-center gap-1.5">
                                  <CalendarDays
                                    className="size-3.5 text-gold-text"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {formatDisplayDate(
                                      flight.outboundDate,
                                      "Flexible Dates"
                                    )}
                                  </span>
                                </span>
                                {!isLandOnly && flight.seatsRemaining > 0 ? (
                                  <span className="font-semibold text-primary">
                                    {flight.seatsRemaining}{" "}
                                    {flight.seatsRemaining === 1
                                      ? "seat"
                                      : "seats"}{" "}
                                    open
                                  </span>
                                ) : null}
                              </div>
                            </div>

                            {/* Visual Makkah & Madinah Hotel Anchors */}
                            <div className="flex flex-col gap-3 border-t border-b border-border/80 py-3.5">
                              <div className="flex items-start gap-3">
                                <SanctuaryHotelThumb
                                  city="makkah"
                                  hotelName={makkahName}
                                  imageUrl={preview?.makkahHotelImageUrl}
                                />
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="font-semibold text-primary tabular-nums">
                                      Makkah ({flight.makkahNights}N)
                                    </span>
                                    {makkahStars !== null ? (
                                      <span className="inline-flex items-center gap-0.5 font-semibold text-gold-text tabular-nums">
                                        <Star
                                          className="size-3 fill-current"
                                          aria-hidden="true"
                                        />
                                        <span>{makkahStars}-Star</span>
                                      </span>
                                    ) : null}
                                  </div>
                                  <span className="text-sm leading-snug font-semibold text-foreground">
                                    {makkahName}
                                  </span>
                                  {makkahDistance ? (
                                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                                      <MapPin
                                        className="size-3 shrink-0 text-gold-text"
                                        aria-hidden="true"
                                      />
                                      <span>{makkahDistance}</span>
                                    </span>
                                  ) : null}
                                </div>
                              </div>

                              {madinahName ? (
                                <div className="flex items-start gap-3 border-t border-dashed border-border/75 pt-3">
                                  <SanctuaryHotelThumb
                                    city="madinah"
                                    hotelName={madinahName}
                                    imageUrl={preview?.madinahHotelImageUrl}
                                  />
                                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                      <span className="font-semibold text-primary tabular-nums">
                                        Madinah ({flight.madinahNights}N)
                                      </span>
                                      {madinahStars !== null ? (
                                        <span className="inline-flex items-center gap-0.5 font-semibold text-gold-text tabular-nums">
                                          <Star
                                            className="size-3 fill-current"
                                            aria-hidden="true"
                                          />
                                          <span>{madinahStars}-Star</span>
                                        </span>
                                      ) : null}
                                    </div>
                                    <span className="text-sm leading-snug font-semibold text-foreground">
                                      {madinahName}
                                    </span>
                                    {madinahDistance ? (
                                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                                        <MapPin
                                          className="size-3 shrink-0 text-gold-text"
                                          aria-hidden="true"
                                        />
                                        <span>{madinahDistance}</span>
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              ) : null}
                            </div>
                          </div>

                          {/* Pricing & Primary Package Link */}
                          <div className="flex items-end justify-between gap-3">
                            <div className="flex flex-col">
                              {flight.lowestMatchingPkr !== null &&
                              flight.lowestMatchingPkr > 0 ? (
                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-xs text-muted-foreground">
                                    from
                                  </span>
                                  <span className="font-mono text-lg font-bold text-primary tabular-nums">
                                    {formatPkr(flight.lowestMatchingPkr)}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-base font-bold text-gold-text">
                                  On Request
                                </span>
                              )}
                              <span className="text-xs text-muted-foreground tabular-nums">
                                per adult
                                {flight.lowestMatchingRoomType
                                  ? ` (${flight.lowestMatchingRoomType})`
                                  : ""}
                              </span>
                            </div>

                            <Link
                              href={packageHref}
                              rel={isEphemeralSlug ? "nofollow" : undefined}
                              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                            >
                              <span>View Package</span>
                              <ArrowRight
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          </div>
                        </article>
                      )
                    }
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-heading text-lg font-bold text-primary">
                      Seasonal Ramadan 2027 Departures Opening Soon
                    </h3>
                    <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                      Configure your preferred Ashra dates, Makkah and Madinah
                      hotels, and departure city in our Custom Umrah Builder for
                      an itemized PKR quote.
                    </p>
                  </div>
                  <Link
                    href="/custom-umrah?preset=complete_umrah"
                    rel="nofollow"
                    className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  >
                    <span>Build Custom Package</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </section>
          </>
        )}

        {/* 3. Ramadan 2027 Ashra & I'tikaf Planning Table */}
        <section
          aria-labelledby="ashra-comparison-heading"
          className="flex flex-col gap-5 border-t border-border/70 pt-10"
        >
          <div className="flex max-w-3xl flex-col gap-2">
            <h2
              id="ashra-comparison-heading"
              className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              Ramadan 2027 Ashra &amp; I&rsquo;tikaf Planning Table
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Compare 1st Ashra, 2nd Ashra, and Last 10 Days I&rsquo;tikaf crowd
              patterns and booking timelines. Indicative Gregorian dates for
              Ramadan 1448 AH remain subject to official Saudi and Pakistani
              crescent moon sighting.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <ResponsiveDataTable
              caption="Comparison of Ramadan 2027 1st Ashra, 2nd Ashra, and Last 10 Days I’tikaf Hijri timing, crowd profile, booking window, and pilgrim fit"
              className="text-left text-sm md:min-w-[740px]"
            >
              <ResponsiveTableHeader className="bg-secondary">
                <ResponsiveTableRow className="border-border hover:bg-secondary md:p-0">
                  <ResponsiveTableHead className="px-4 py-3.5 text-xs font-semibold">
                    Window
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="px-4 py-3.5 text-xs font-semibold">
                    Indicative Hijri Timing (Subject to Moon Sighting)
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="px-4 py-3.5 text-xs font-semibold">
                    Crowd &amp; Permit Profile
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="px-4 py-3.5 text-xs font-semibold">
                    Recommended Booking Window
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="px-4 py-3.5 text-xs font-semibold">
                    Best Fit
                  </ResponsiveTableHead>
                </ResponsiveTableRow>
              </ResponsiveTableHeader>
              <ResponsiveTableBody>
                {RAMADAN_2027_ASHRA_ROWS.map((row) => (
                  <ResponsiveTableRow
                    key={row.window}
                    className="border-border hover:bg-secondary/40 md:align-top"
                  >
                    <ResponsiveDataCell
                      isRowHeader
                      className="md:px-4 md:py-4 md:text-sm md:whitespace-normal"
                    >
                      {row.window}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Indicative Hijri Timing"
                      className="md:px-4 md:py-4 md:text-sm md:leading-relaxed md:whitespace-normal"
                    >
                      <span className="text-foreground tabular-nums">
                        {row.indicativeHijriTiming}
                      </span>
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Crowd & Permit Profile"
                      className="md:px-4 md:py-4 md:text-sm md:leading-relaxed md:whitespace-normal"
                    >
                      <span className="text-foreground">
                        {row.crowdAndPermitProfile}
                      </span>
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Recommended Booking Window"
                      className="md:px-4 md:py-4 md:text-sm md:leading-relaxed md:whitespace-normal"
                    >
                      <span className="font-semibold text-gold-text tabular-nums">
                        {row.recommendedBookingWindow}
                      </span>
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Best Fit"
                      className="md:px-4 md:py-4 md:text-sm md:leading-relaxed md:whitespace-normal"
                    >
                      <span className="text-muted-foreground">
                        {row.bestFit}
                      </span>
                    </ResponsiveDataCell>
                  </ResponsiveTableRow>
                ))}
              </ResponsiveTableBody>
            </ResponsiveDataTable>
          </div>
        </section>

        {/* 4. Confirmed Hotel & Direct Flight Pledge */}
        <section
          aria-labelledby="confirmed-pledge-heading"
          className="flex flex-col gap-6 border-t border-border/70 pt-10"
        >
          <div className="flex max-w-3xl flex-col gap-2">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-1 size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <h2
                id="confirmed-pledge-heading"
                className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
              >
                Confirmed Hotel &amp; Direct Flight Pledge
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Every Ramadan 2027 quotation from our Lahore Cantt desk follows
              four written verification rules before you transfer a single
              rupee.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {CONFIRMED_HOTEL_PLEDGE_ITEMS.map((item) => (
              <article
                key={item.key}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {renderPledgeIcon(item.key)}
                      <h3 className="text-base font-bold tracking-[-0.01em] text-primary">
                        {item.title}
                      </h3>
                    </div>
                    <Badge
                      variant="secondary"
                      className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                    >
                      {item.badge}
                    </Badge>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.detail}
                  </p>
                </div>

                <p className="inline-flex items-start gap-2 border-t border-border pt-3.5 text-sm leading-relaxed font-medium text-primary">
                  <CheckCircle2
                    className="mt-1 size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{item.commitment}</span>
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 5. Home-Style Sticky-Left FAQ Split */}
        <section
          id="ramadan-faq"
          aria-labelledby="ramadan-faq-heading"
          className="border-t border-border/70 pt-10"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
              <h2
                id="ramadan-faq-heading"
                className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-foreground sm:text-3xl"
              >
                Frequently Asked Questions for Ramadan 2027 Umrah
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Verified Ashra planning, Nusuk I&rsquo;tikaf and Rawdah permits,
                Haram proximity rules, and Askari 10 Lahore family coordination
                (<ArabicText>سفريات الرملة</ArabicText>).
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href={toTelHref(primaryWhatsapp)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 font-mono text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{formatPkPhoneDisplay(primaryWhatsapp)}</span>
                </a>
                <a
                  href={toTelHref(secondaryPhone)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 font-mono text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{formatPkPhoneDisplay(secondaryPhone)}</span>
                </a>
              </div>

              <div>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-wa-surface="ramadan_footer_cta"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>WhatsApp Ramadan Desk</span>
                </a>
              </div>

              <nav
                aria-label="Related Umrah and Haramain hotel links"
                className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm font-semibold"
              >
                {STICKY_FAQ_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    rel={item.href.includes("?") ? "nofollow" : undefined}
                    className="inline-flex min-h-7 items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                ))}
              </nav>
            </div>

            <div className="min-w-0 lg:col-span-8">
              <FaqAccordionClient faqs={faqItems} />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
