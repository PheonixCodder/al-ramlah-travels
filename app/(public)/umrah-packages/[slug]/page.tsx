import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  ArrowRight,
  Building2,
  Bus,
  CheckCircle2,
  Footprints,
  Gift,
  MapPin,
  Plane,
  ShieldCheck,
  Star,
  Ticket,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { ArabicText } from "@/components/public/arabic-text"
import { PublicPageHero } from "@/components/public/public-page-hero"
import { UmrahCityGatewayView } from "@/components/seo/umrah-city-gateway-view"
import { UmrahDeparturesSchedule } from "@/components/seo/umrah-departures-schedule"
import { UmrahPackageBookingCta } from "@/components/seo/umrah-package-booking-cta"
import {
  buildUmrahCitySpokeMetadata,
  buildUmrahPackageSlugMetadata,
  formatTierPriceOrOnRequest,
  resolveStrictGatewayCityRouteSlug,
  TIER_DISPLAY_LABELS,
} from "@/components/seo/umrah-pricing-helpers"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import { buildUmrahPackageJsonLd, JsonLd } from "@/lib/seo/json-ld"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicGroupPackageBySlug,
  getPublicGroupPackages,
  getPublicGroupPackagesByCity,
} from "@/lib/seo/public-queries"
import { UMRAH_GATEWAY_CITY_SLUGS } from "@/lib/seo/slugs"

export const revalidate = 3600

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const citySegments = UMRAH_GATEWAY_CITY_SLUGS.map((city) => ({
    slug: `from-${city}`,
  }))
  try {
    const packages = await getPublicGroupPackages()
    return [
      ...citySegments,
      ...packages
        .filter((pkg) => pkg.slug.trim().length > 0)
        .map((pkg) => ({ slug: pkg.slug })),
    ]
  } catch {
    return citySegments
  }
}

export interface UmrahPackageDetailPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({
  params,
}: UmrahPackageDetailPageProps): Promise<Metadata> {
  const { slug } = await params
  const normalizedSlug = (slug ?? "").trim().toLowerCase()

  if (normalizedSlug.startsWith("from-")) {
    const gateway = resolveStrictGatewayCityRouteSlug(normalizedSlug)
    if (!gateway) {
      return buildPublicMetadata({
        path: "/umrah-packages",
        title: "Departure Gateway Not Found | Al Ramlah Travels",
        description:
          "The requested Umrah departure city page is unavailable. Explore verified group departures from Lahore (LHE), Karachi (KHI), and Islamabad (ISB) now.",
        noIndex: true,
      })
    }
    return buildUmrahCitySpokeMetadata(gateway.slug)
  }

  const pkg = await getPublicGroupPackageBySlug(normalizedSlug)
  if (!pkg || !pkg.isActive) {
    return buildPublicMetadata({
      path: "/umrah-packages",
      title: "Umrah Package Not Found | Al Ramlah Travels",
      description:
        "This Umrah group package is no longer active. Browse current 2026-2027 fixed-departure Umrah packages from Lahore, Karachi, and Islamabad in PKR.",
      noIndex: true,
    })
  }

  return buildUmrahPackageSlugMetadata(pkg)
}

export default async function UmrahPackageDetailPage({
  params,
}: UmrahPackageDetailPageProps) {
  const { slug } = await params
  const normalizedSlug = (slug ?? "").trim().toLowerCase()

  // Route live `/umrah-packages/from-lahore|from-karachi|from-islamabad` requests & strictly 404 non-Tier-1 `from-*`
  if (normalizedSlug.startsWith("from-")) {
    const gateway = resolveStrictGatewayCityRouteSlug(normalizedSlug)
    if (!gateway) {
      notFound()
    }
    const [cityPackages, company] = await Promise.all([
      getPublicGroupPackagesByCity(gateway.slug),
      getCachedCompanyInfo(),
    ])
    return (
      <UmrahCityGatewayView
        gateway={gateway}
        cityPackages={cityPackages}
        company={company}
      />
    )
  }

  const [pkg, company] = await Promise.all([
    getPublicGroupPackageBySlug(normalizedSlug),
    getCachedCompanyInfo(),
  ])

  if (!pkg || !pkg.isActive) {
    notFound()
  }

  const isLandOnly = pkg.packageMode === "land_only"
  const makkahHotelName =
    pkg.makkahHotel?.name ??
    pkg.makkahHotelNameSnapshot ??
    "Verified Makkah Pilgrimage Hotel"
  const madinahHotelName =
    pkg.madinahHotel?.name ??
    pkg.madinahHotelNameSnapshot ??
    "Verified Madinah Markaziyah Hotel"

  const makkahStars = pkg.makkahHotel?.starRating ?? pkg.makkahStars
  const madinahStars = pkg.madinahHotel?.starRating ?? pkg.madinahStars

  const makkahIsShuttle = pkg.makkahHotel
    ? pkg.makkahHotel.accessType === "shuttle"
    : pkg.makkahIsShuttle
  const madinahIsShuttle = pkg.madinahHotel
    ? pkg.madinahHotel.accessType === "shuttle"
    : pkg.madinahIsShuttle

  const makkahDistanceLabel =
    pkg.makkahHotel?.distanceLabel ??
    (typeof pkg.makkahDistanceMeters === "number"
      ? makkahIsShuttle
        ? `${pkg.makkahDistanceMeters}m (24/7 Haram Shuttle)`
        : `${pkg.makkahDistanceMeters}m to Masjid al-Haram`
      : makkahIsShuttle
        ? "24/7 Haram Shuttle Service"
        : "Haram courtyard access")

  const madinahDistanceLabel =
    pkg.madinahHotel?.distanceLabel ??
    (typeof pkg.madinahDistanceMeters === "number"
      ? madinahIsShuttle
        ? `${pkg.madinahDistanceMeters}m (Courtyard Shuttle)`
        : `${pkg.madinahDistanceMeters}m to Masjid an-Nabawi`
      : madinahIsShuttle
        ? "Courtyard Shuttle Service"
        : "Markaziyah courtyard access")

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
  })

  const sharingRate = formatTierPriceOrOnRequest(pkg.sharingPricePkr)
  const quintRate = formatTierPriceOrOnRequest(pkg.quintPricePkr)
  const quadRate = formatTierPriceOrOnRequest(pkg.quadPricePkr)
  const tripleRate = formatTierPriceOrOnRequest(pkg.triplePricePkr)
  const doubleRate = formatTierPriceOrOnRequest(pkg.doublePricePkr)
  const childNoBedRate = formatTierPriceOrOnRequest(pkg.childWithoutBedPricePkr)
  const infantRate = formatTierPriceOrOnRequest(pkg.infantPricePkr)

  const journeyStages = [
    {
      stage: 1,
      title: isLandOnly
        ? "Flight Pairing & Saudi Arrival Coordination"
        : "Pakistan International Terminal Briefing & Ihram",
      detail: isLandOnly
        ? "Land-Only packages exclude airfare so you can travel from any international origin or pair with our confirmed group ticket blocks into Jeddah (JED) or Madinah (MED)."
        : "Depart from Lahore (LHE), Karachi (KHI), or Islamabad (ISB) with airport concierge support, Ihram guidance prior to Miqat, and arrival into Jeddah (JED) or Madinah (MED).",
    },
    {
      stage: 2,
      title: `${pkg.makkahNights} Nights in Makkah al-Mukarramah & Guided Umrah`,
      detail: `Check in at ${makkahHotelName} (${makkahDistanceLabel}) and perform guided Tawaf and Saee with our ground coordinator.`,
    },
    {
      stage: 3,
      title: "Scholar-Guided Makkah Ziyarat",
      detail: pkg.includesZiyarat
        ? "Included air-conditioned Ziyarat excursion covering Jabal al-Nour, Jabal Thawr, Mina, Muzdalifah, and Arafat with historical scholarship."
        : "Optional private or group Ziyarat visits to Jabal al-Nour, Jabal Thawr, Mina, and Arafat arranged on request.",
    },
    {
      stage: 4,
      title: "Air-Conditioned Intercity Transfer to Madinah al-Munawwarah",
      detail: pkg.includesTransport
        ? "Included direct intercity coach transfer from Makkah to Madinah, with optional private GMC SUV or Haramain High-Speed Rail upgrades."
        : "Flexible intercity transport options via private SUV or Haramain High-Speed Rail coordinated by our operations desk.",
    },
    {
      stage: 5,
      title: isLandOnly
        ? `${pkg.madinahNights} Nights in Madinah Markaziyah & Rawdah Permit Support`
        : `${pkg.madinahNights} Nights in Madinah Markaziyah, Rawdah Permit & Return`,
      detail: `Stay at ${madinahHotelName} (${madinahDistanceLabel}) with Nusuk Rawdah-tul-Jannah permit assistance${isLandOnly ? " and Madinah Ziyarat before your independent departure." : ", Madinah Ziyarat, and return flight to Pakistan."}`,
    },
  ] as const

  const bundledShieldItems = [
    pkg.includesVisa ? "Saudi E-Visa" : "Visa Assistance",
    pkg.includesTransport ? "KSA Transfers" : "Flexible Transit",
    pkg.includesZiyarat ? "Guided Ziyarat" : "Optional Ziyarat",
  ].join(", ")

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={packageJsonLd} />

      <PublicPageHero
        variant="persuade-ivory"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Umrah Packages", href: "/umrah-packages" },
          { label: pkg.title, href: `/umrah-packages/${pkg.slug}` },
        ]}
        arabicInvocation={BRAND_ARABIC_NAME}
        title={pkg.title}
        description={
          <div className="flex flex-col gap-3">
            <p className="text-sm leading-relaxed text-foreground sm:text-base">
              {isLandOnly
                ? `This flexible-arrival ${pkg.durationDays}-day Land-Only Umrah package pairs `
                : `This ${pkg.durationDays}-day fixed-departure Umrah itinerary pairs `}
              <span className="font-mono font-semibold tabular-nums">
                {pkg.makkahNights}
              </span>{" "}
              nights in Makkah ({makkahHotelName}) with{" "}
              <span className="font-mono font-semibold tabular-nums">
                {pkg.madinahNights}
              </span>{" "}
              nights in Madinah ({madinahHotelName}), including{" "}
              {pkg.includesVisa ? "Saudi Umrah e-visa processing, " : ""}
              {isLandOnly
                ? "verified hotel accommodation and ground coordination in PKR (flights arranged separately)."
                : pkg.airline
                  ? `${pkg.airline.name} (${pkg.airline.iataCode}) return flights, and guided Haramain Ziyarat in PKR.`
                  : "return group flights, and guided Haramain Ziyarat in PKR."}
            </p>
            {pkg.highlights.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {pkg.highlights.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1 text-xs font-medium text-foreground"
                  >
                    <CheckCircle2
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        }
        actions={
          <>
            <a
              href="#reserve-seats"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:text-sm"
            >
              Calculate Family Total
            </a>
            {isLandOnly && pkg.departures.length === 0 ? (
              <Link
                href="/group-tickets"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-5 py-2.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:text-sm"
              >
                <Ticket className="size-4 text-gold-text" aria-hidden="true" />
                <span>Pair With Group Air Tickets</span>
              </Link>
            ) : (
              <a
                href="#batches-heading"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-5 py-2.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:text-sm"
              >
                View Departure Batches
              </a>
            )}
          </>
        }
        aside={
          <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="relative flex flex-col justify-between gap-4 overflow-hidden bg-sidebar p-5 text-sidebar-foreground">
              <div
                aria-hidden="true"
                className="bg-haramain-dark-pattern pointer-events-none absolute inset-0 opacity-45"
              />
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <ArabicText className="text-xl font-bold text-gold">
                  لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ
                </ArabicText>
                <span className="rounded-full bg-sidebar-accent px-3 py-1 text-xs font-semibold text-gold">
                  {isLandOnly
                    ? "Land-Only Sanctuary & Visa"
                    : pkg.airline
                      ? `${pkg.airline.name} (${pkg.airline.iataCode})`
                      : "Confirmed Group Flights"}
                </span>
              </div>

              <div className="relative z-10 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                <div className="rounded-xl bg-sidebar-accent/85 p-3.5">
                  <span className="block font-semibold text-gold">
                    Makkah Stay
                  </span>
                  <span className="mt-0.5 block font-mono text-sm font-bold text-white tabular-nums">
                    {pkg.makkahNights} Nights
                  </span>
                  <span className="mt-1 block truncate font-medium text-sidebar-foreground">
                    {makkahHotelName}
                  </span>
                  <span className="mt-0.5 block truncate text-sidebar-foreground/80">
                    {makkahDistanceLabel}
                  </span>
                </div>
                <div className="rounded-xl bg-sidebar-accent/85 p-3.5">
                  <span className="block font-semibold text-gold">
                    Madinah Stay
                  </span>
                  <span className="mt-0.5 block font-mono text-sm font-bold text-white tabular-nums">
                    {pkg.madinahNights} Nights
                  </span>
                  <span className="mt-1 block truncate font-medium text-sidebar-foreground">
                    {madinahHotelName}
                  </span>
                  <span className="mt-0.5 block truncate text-sidebar-foreground/80">
                    {madinahDistanceLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 text-xs">
              <span className="rounded-full bg-accent px-3 py-0.5 font-semibold text-primary">
                {TIER_DISPLAY_LABELS[pkg.tier]}
              </span>
              <div className="flex flex-wrap items-center gap-3 font-medium text-muted-foreground tabular-nums">
                <span>
                  <span className="font-mono font-semibold text-foreground">
                    {pkg.durationDays}
                  </span>{" "}
                  Days
                </span>
                <span>
                  <span className="font-mono font-semibold text-foreground">
                    {pkg.makkahNights}
                  </span>
                  N Makkah
                </span>
                <span>
                  <span className="font-mono font-semibold text-foreground">
                    {pkg.madinahNights}
                  </span>
                  N Madinah
                </span>
              </div>
              <span className="font-semibold text-primary">
                {isLandOnly
                  ? "Flexible Arrival"
                  : pkg.airline
                    ? `${pkg.airline.name} (${pkg.airline.iataCode})`
                    : "Group Carrier"}
              </span>
            </div>
          </div>
        }
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-10 pb-28 sm:px-6 sm:py-12 lg:px-8 lg:pb-12">
        {/* Key Pilgrimage Facts Bar (hairline-divided inside single bg-card container, zero nested borders) */}
        <section aria-label="Key Pilgrimage Specifications">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
            <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
              <div className="flex flex-col gap-1 p-4 sm:p-5">
                <span className="text-xs font-semibold text-gold-text">
                  Makkah Stay
                </span>
                <span className="text-sm font-bold text-primary">
                  <span className="font-mono tabular-nums">
                    {pkg.makkahNights}
                  </span>{" "}
                  Nights in Makkah
                </span>
                <span className="text-xs text-muted-foreground">
                  {makkahDistanceLabel}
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
                  Nights in Madinah
                </span>
                <span className="text-xs text-muted-foreground">
                  {madinahDistanceLabel}
                </span>
              </div>

              <div className="flex flex-col gap-1 p-4 sm:p-5">
                <span className="text-xs font-semibold text-gold-text">
                  {isLandOnly ? "Travel Arrangement" : "Return Airline"}
                </span>
                <span className="text-sm font-bold text-primary">
                  {isLandOnly
                    ? "Land-Only (Flights Excluded)"
                    : pkg.airline
                      ? `${pkg.airline.name} (${pkg.airline.iataCode})`
                      : "Confirmed Group Carrier"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {isLandOnly
                    ? "Pair with any confirmed KSA flight"
                    : "Lahore, Karachi & Islamabad Departures"}
                </span>
              </div>

              <div className="flex flex-col gap-1 p-4 sm:p-5">
                <span className="text-xs font-semibold text-gold-text">
                  All-Inclusive Shield
                </span>
                <span className="text-sm font-bold text-primary">
                  {bundledShieldItems}
                </span>
                <span className="text-xs text-muted-foreground">
                  Askari 10 Lahore Concierge Support
                </span>
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left 8 Columns: Interactive Batches, Editorial Sanctuary Specifications, 5-Stage Timeline & PKR Tables */}
          <div className="flex min-w-0 flex-col gap-10 lg:col-span-8">
            {/* 1. Upcoming Departure Batches & Live Seat Availability */}
            <section
              aria-labelledby="batches-heading"
              className="flex flex-col gap-4"
            >
              <h2
                id="batches-heading"
                className="font-display text-2xl font-bold text-primary"
              >
                {isLandOnly
                  ? "Arrival Dates & Land-Only Availability"
                  : "Upcoming Departure Batches & Seat Availability"}
              </h2>
              <UmrahDeparturesSchedule
                departures={pkg.departures}
                defaultQuadPricePkr={pkg.quadPricePkr}
                packageMode={pkg.packageMode}
              />
            </section>

            {/* 2. Makkah & Madinah Architectural Sanctuary Specifications */}
            <HaramainSectionReveal>
              <section
                aria-labelledby="hotels-section-heading"
                className="flex flex-col gap-4"
              >
                <h2
                  id="hotels-section-heading"
                  className="font-display text-2xl font-bold text-primary"
                >
                  Makkah &amp; Madinah Accommodation Specifications
                </h2>

                <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
                  {/* Makkah Hotel Specification Card */}
                  <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    <div className="relative flex flex-col justify-between gap-3 overflow-hidden bg-sidebar p-5 text-sidebar-foreground">
                      <div
                        aria-hidden="true"
                        className="bg-haramain-dark-pattern pointer-events-none absolute inset-0 opacity-45"
                      />
                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <ArabicText className="text-xl font-bold text-gold">
                          المسجد الحرام
                        </ArabicText>
                        <span className="rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs font-bold text-gold tabular-nums">
                          <span className="font-mono">{pkg.makkahNights}</span>{" "}
                          Nights
                        </span>
                      </div>
                      <h3 className="relative z-10 font-display text-lg font-bold text-white">
                        {makkahHotelName}
                      </h3>
                    </div>

                    <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {typeof makkahStars === "number" && makkahStars > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-primary tabular-nums">
                            <Star
                              className="size-3.5 fill-current text-gold-text"
                              aria-hidden="true"
                            />
                            <span className="font-mono">{makkahStars}</span>
                            -Star
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-foreground">
                          {makkahIsShuttle ? (
                            <Bus
                              className="size-3.5 text-gold-text"
                              aria-hidden="true"
                            />
                          ) : (
                            <Footprints
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {makkahIsShuttle
                              ? "24/7 Haram Shuttle"
                              : "Walking Access"}
                          </span>
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                        <p className="font-semibold text-foreground">
                          {makkahDistanceLabel}
                        </p>
                        {pkg.makkahHotel?.locationNotes ? (
                          <p className="leading-relaxed">
                            {pkg.makkahHotel.locationNotes}
                          </p>
                        ) : null}
                      </div>

                      {pkg.makkahHotel &&
                      pkg.makkahHotel.amenities.length > 0 ? (
                        <ul className="flex flex-wrap gap-1.5">
                          {pkg.makkahHotel.amenities
                            .slice(0, 4)
                            .map((amenity) => (
                              <li
                                key={amenity}
                                className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-foreground"
                              >
                                {amenity}
                              </li>
                            ))}
                        </ul>
                      ) : null}

                      <p className="rounded-xl bg-secondary/70 p-3.5 text-xs leading-relaxed text-muted-foreground">
                        <strong className="text-foreground">
                          Jeddah (JED) Entry Rule:
                        </strong>{" "}
                        Makkah has no airport; Makkah-first arrivals land at
                        Jeddah (JED) with direct ground transfer to your Makkah
                        hotel.
                      </p>

                      <div className="mt-auto pt-1">
                        <Link
                          href="/hotels/makkah"
                          className="inline-flex min-h-6 items-center gap-1 rounded-sm text-xs font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                        >
                          <span>Explore Makkah Hotel Directory</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>

                  {/* Madinah Hotel Specification Card */}
                  <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    <div className="relative flex flex-col justify-between gap-3 overflow-hidden bg-sidebar p-5 text-sidebar-foreground">
                      <div
                        aria-hidden="true"
                        className="bg-haramain-dark-pattern pointer-events-none absolute inset-0 opacity-45"
                      />
                      <div className="relative z-10 flex items-center justify-between gap-2">
                        <ArabicText className="text-xl font-bold text-gold">
                          المسجد النبوي
                        </ArabicText>
                        <span className="rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs font-bold text-gold tabular-nums">
                          <span className="font-mono">{pkg.madinahNights}</span>{" "}
                          Nights
                        </span>
                      </div>
                      <h3 className="relative z-10 font-display text-lg font-bold text-white">
                        {madinahHotelName}
                      </h3>
                    </div>

                    <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {typeof madinahStars === "number" &&
                        madinahStars > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-primary tabular-nums">
                            <Star
                              className="size-3.5 fill-current text-gold-text"
                              aria-hidden="true"
                            />
                            <span className="font-mono">{madinahStars}</span>
                            -Star
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 font-semibold text-foreground">
                          {madinahIsShuttle ? (
                            <Bus
                              className="size-3.5 text-gold-text"
                              aria-hidden="true"
                            />
                          ) : (
                            <Footprints
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                          )}
                          <span>
                            {madinahIsShuttle
                              ? "Courtyard Shuttle"
                              : "Walking Access"}
                          </span>
                        </span>
                      </div>

                      <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
                        <p className="font-semibold text-foreground">
                          {madinahDistanceLabel}
                        </p>
                        {pkg.madinahHotel?.locationNotes ? (
                          <p className="leading-relaxed">
                            {pkg.madinahHotel.locationNotes}
                          </p>
                        ) : null}
                      </div>

                      {pkg.madinahHotel &&
                      pkg.madinahHotel.amenities.length > 0 ? (
                        <ul className="flex flex-wrap gap-1.5">
                          {pkg.madinahHotel.amenities
                            .slice(0, 4)
                            .map((amenity) => (
                              <li
                                key={amenity}
                                className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-foreground"
                              >
                                {amenity}
                              </li>
                            ))}
                        </ul>
                      ) : null}

                      <p className="rounded-xl bg-secondary/70 p-3.5 text-xs leading-relaxed text-muted-foreground">
                        <strong className="text-foreground">
                          Rawdah &amp; Courtyard Access:
                        </strong>{" "}
                        Our team assists booked pilgrims with Nusuk app
                        Rawdah-tul-Jannah permit scheduling prior to Madinah
                        arrival.
                      </p>

                      <div className="mt-auto pt-1">
                        <Link
                          href="/hotels/madinah"
                          className="inline-flex min-h-6 items-center gap-1 rounded-sm text-xs font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                        >
                          <span>Explore Madinah Markaziyah Hotels</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </div>
              </section>
            </HaramainSectionReveal>

            {/* 3. 5-Stage Pilgrimage Journey Timeline & Complimentary Pilgrim Kit */}
            <HaramainSectionReveal>
              <section
                aria-labelledby="itinerary-timeline-heading"
                className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-xs sm:p-8"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck
                    className="size-5 text-gold-text"
                    aria-hidden="true"
                  />
                  <h2
                    id="itinerary-timeline-heading"
                    className="font-display text-2xl font-bold text-primary"
                  >
                    Step-by-Step Pilgrimage Journey Timeline
                  </h2>
                </div>

                <ol className="flex flex-col gap-4">
                  {journeyStages.map((item, idx) => (
                    <li key={item.stage} className="relative flex gap-4">
                      <div className="flex flex-col items-center">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground tabular-nums">
                          {item.stage}
                        </span>
                        {idx < journeyStages.length - 1 ? (
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-full w-px bg-border"
                          />
                        ) : null}
                      </div>
                      <div className="flex flex-col gap-1 pb-2">
                        <h3 className="text-sm font-bold text-primary sm:text-base">
                          {item.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {item.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                {/* Bundled Services Row (flat bg-secondary/65 without nested borders) */}
                <div className="grid grid-cols-1 gap-3 border-t border-border pt-5 text-xs text-foreground sm:grid-cols-2 sm:text-sm">
                  <div className="flex items-center gap-2.5 rounded-xl bg-secondary/65 p-3.5">
                    <Plane
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {isLandOnly
                        ? "Land-Only Rate: International Flights Arranged Separately"
                        : pkg.airline
                          ? `Return Economy Flights on ${pkg.airline.name} (${pkg.airline.iataCode})`
                          : "Return Economy Group Flights"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl bg-secondary/65 p-3.5">
                    <CheckCircle2
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {pkg.includesVisa
                        ? "Official Saudi Umrah E-Visa & Health Insurance"
                        : "Visa Processing Available via Custom Quote"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl bg-secondary/65 p-3.5">
                    <Building2
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {pkg.includesTransport
                        ? "Air-Conditioned Jeddah, Makkah, and Madinah Transfers"
                        : "Optional Private SUV or Haramain Rail Transfers"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl bg-secondary/65 p-3.5">
                    <MapPin
                      className="size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      {pkg.includesZiyarat
                        ? "Guided Makkah & Madinah Sacred Ziyarat Tours"
                        : "Optional Private Family Ziyarat Excursion"}
                    </span>
                  </div>
                </div>

                {pkg.giftedInclusions.length > 0 ? (
                  <div className="flex flex-col gap-2.5 border-t border-border pt-5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-text">
                      <Gift className="size-4" aria-hidden="true" />
                      <span>Complimentary Al Ramlah Pilgrim Kit</span>
                    </span>
                    <ul className="flex flex-wrap gap-2">
                      {pkg.giftedInclusions.map((gift) => (
                        <li
                          key={gift}
                          className="rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-primary"
                        >
                          {gift}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            </HaramainSectionReveal>

            {/* 4. Published PKR Occupancy & Infant Reference (`OD-09b`, `OD-09d`) */}
            <section
              aria-labelledby="occupancy-tariffs-heading"
              className="flex flex-col gap-4"
            >
              <h2
                id="occupancy-tariffs-heading"
                className="font-display text-2xl font-bold text-primary"
              >
                Published PKR Occupancy &amp; Infant Tariff Breakdown
              </h2>

              <div
                tabIndex={0}
                className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <table className="w-full min-w-[620px] border-collapse text-left text-xs sm:text-sm">
                  <caption className="border-b border-border bg-secondary/65 px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                    Per-pilgrim Pakistani Rupee (PKR) tariff schedule for{" "}
                    {pkg.title}. Unpublished tiers render as On Request.
                  </caption>
                  <thead className="border-b border-border bg-secondary text-primary">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-bold">
                        Occupancy Category
                      </th>
                      <th scope="col" className="px-4 py-3 font-bold">
                        Bed &amp; Transport Seat Allocation
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-bold"
                      >
                        Package Rate (PKR)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground">
                    <tr>
                      <td className="px-4 py-3.5 font-semibold">
                        Sharing Occupancy
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        1 shared gender-segregated hotel bed + 1 KSA coach seat
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold">
                        {sharingRate.isBookable ? (
                          <span className="font-mono text-primary tabular-nums">
                            {sharingRate.label}
                          </span>
                        ) : (
                          <span className="font-semibold text-gold-text">
                            On Request
                          </span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3.5 font-semibold">
                        Quint Room (5-Bed Family)
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        5 beds per private room (Adults + Children) + 1 KSA
                        seat/pax
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold">
                        {quintRate.isBookable ? (
                          <span className="font-mono text-primary tabular-nums">
                            {quintRate.label}
                          </span>
                        ) : (
                          <span className="font-semibold text-gold-text">
                            On Request
                          </span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3.5 font-semibold">
                        Quad Room (4-Bed Family)
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        4 beds per private room (Adults + Children) + 1 KSA
                        seat/pax
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold">
                        {quadRate.isBookable ? (
                          <span className="font-mono text-primary tabular-nums">
                            {quadRate.label}
                          </span>
                        ) : (
                          <span className="font-semibold text-gold-text">
                            On Request
                          </span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3.5 font-semibold">
                        Triple Room (3-Bed Family)
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        3 beds per private room (Adults + Children) + 1 KSA
                        seat/pax
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold">
                        {tripleRate.isBookable ? (
                          <span className="font-mono text-primary tabular-nums">
                            {tripleRate.label}
                          </span>
                        ) : (
                          <span className="font-semibold text-gold-text">
                            On Request
                          </span>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3.5 font-semibold">
                        Double Room (2-Bed Couple / Executive)
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        2 beds per private room (Adults + Children) + 1 KSA
                        seat/pax
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold">
                        {doubleRate.isBookable ? (
                          <span className="font-mono text-primary tabular-nums">
                            {doubleRate.label}
                          </span>
                        ) : (
                          <span className="font-semibold text-gold-text">
                            On Request
                          </span>
                        )}
                      </td>
                    </tr>
                    {childNoBedRate.isBookable ? (
                      <tr>
                        <td className="px-4 py-3.5 font-semibold">
                          Child Without Bed (2 to 11 Years Reference)
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground">
                          Reduced bedless child tariff applied on concierge
                          request (standard online hold counts Children at full
                          room seat rate)
                        </td>
                        <td className="px-4 py-3.5 text-right font-bold">
                          <span className="font-mono text-primary tabular-nums">
                            {childNoBedRate.label}
                          </span>
                        </td>
                      </tr>
                    ) : null}
                    <tr className="bg-secondary/60">
                      <td className="px-4 py-3.5 font-semibold">
                        Infant (&lt;2 Years on Return Date)
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        Saudi Umrah e-visa
                        {isLandOnly
                          ? ""
                          : " + lap infant air ticket"}{" "}
                        (
                        <strong className="font-mono text-foreground tabular-nums">
                          0
                        </strong>{" "}
                        hotel beds,{" "}
                        <strong className="font-mono text-foreground tabular-nums">
                          0
                        </strong>{" "}
                        vehicle seats)
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold">
                        {infantRate.isBookable ? (
                          <span className="font-mono text-primary tabular-nums">
                            {infantRate.label}
                          </span>
                        ) : (
                          <span className="font-semibold text-gold-text">
                            On Request
                          </span>
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Optional Multi-Hotel Upgrade Matrix (`OD-09b`: `<= 0` = On Request) */}
              {pkg.multiHotelOptions && pkg.multiHotelOptions.length > 0 ? (
                <div
                  tabIndex={0}
                  className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <table className="w-full min-w-[740px] border-collapse text-left text-xs sm:text-sm">
                    <caption className="border-b border-border bg-secondary/65 px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                      Alternative Selectable Haramain Hotel Combinations on{" "}
                      {pkg.title}
                    </caption>
                    <thead className="border-b border-border bg-secondary text-primary">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-bold">
                          Option &amp; Hotels
                        </th>
                        <th scope="col" className="px-3.5 py-3 font-bold">
                          Sharing
                        </th>
                        <th scope="col" className="px-3.5 py-3 font-bold">
                          Quint
                        </th>
                        <th scope="col" className="px-3.5 py-3 font-bold">
                          Quad
                        </th>
                        <th scope="col" className="px-3.5 py-3 font-bold">
                          Triple
                        </th>
                        <th scope="col" className="px-3.5 py-3 font-bold">
                          Double
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-foreground">
                      {pkg.multiHotelOptions.map((opt) => {
                        const optSharing = formatTierPriceOrOnRequest(
                          opt.sharingPricePkr
                        )
                        const optQuint = formatTierPriceOrOnRequest(
                          opt.quintPricePkr
                        )
                        const optQuad = formatTierPriceOrOnRequest(
                          opt.quadPricePkr
                        )
                        const optTriple = formatTierPriceOrOnRequest(
                          opt.triplePricePkr
                        )
                        const optDouble = formatTierPriceOrOnRequest(
                          opt.doublePricePkr
                        )
                        return (
                          <tr key={opt.pkgCode || opt.label}>
                            <td className="px-4 py-3.5">
                              <span className="block font-bold text-primary">
                                {opt.label}
                              </span>
                              <span className="block text-xs text-muted-foreground">
                                {opt.makkahHotelName} ({opt.makkahDistance}),{" "}
                                {opt.madinahHotelName} ({opt.madinahDistance})
                              </span>
                            </td>
                            <td className="px-3.5 py-3.5 font-semibold">
                              {optSharing.isBookable ? (
                                <span className="font-mono text-primary tabular-nums">
                                  {optSharing.label}
                                </span>
                              ) : (
                                <span className="text-gold-text">
                                  On Request
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-3.5 font-semibold">
                              {optQuint.isBookable ? (
                                <span className="font-mono text-primary tabular-nums">
                                  {optQuint.label}
                                </span>
                              ) : (
                                <span className="text-gold-text">
                                  On Request
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-3.5 font-bold">
                              {optQuad.isBookable ? (
                                <span className="font-mono text-primary tabular-nums">
                                  {optQuad.label}
                                </span>
                              ) : (
                                <span className="font-semibold text-gold-text">
                                  On Request
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-3.5 font-semibold">
                              {optTriple.isBookable ? (
                                <span className="font-mono text-primary tabular-nums">
                                  {optTriple.label}
                                </span>
                              ) : (
                                <span className="text-gold-text">
                                  On Request
                                </span>
                              )}
                            </td>
                            <td className="px-3.5 py-3.5 font-semibold">
                              {optDouble.isBookable ? (
                                <span className="font-mono text-primary tabular-nums">
                                  {optDouble.label}
                                </span>
                              ) : (
                                <span className="font-semibold text-gold-text">
                                  On Request
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          </div>

          {/* Right 4 Columns: Live Sticky Family Price Calculator & 1-Step Reservation */}
          <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-4">
            <UmrahPackageBookingCta
              pkg={{
                id: pkg.id,
                slug: pkg.slug,
                title: pkg.title,
                packageMode: pkg.packageMode,
                durationDays: pkg.durationDays,
                sharingPricePkr: pkg.sharingPricePkr,
                quintPricePkr: pkg.quintPricePkr,
                quadPricePkr: pkg.quadPricePkr,
                triplePricePkr: pkg.triplePricePkr,
                doublePricePkr: pkg.doublePricePkr,
                childWithoutBedPricePkr: pkg.childWithoutBedPricePkr,
                infantPricePkr: pkg.infantPricePkr,
                giftedInclusions: pkg.giftedInclusions,
                multiHotelOptions: pkg.multiHotelOptions ?? [],
                departures: pkg.departures,
              }}
              agencyWhatsapp={company.primaryWhatsapp}
            />
          </div>
        </div>

        {/* Contextual Footer Cross-Links */}
        <nav
          aria-label="Explore Related Umrah Gateways and Guides"
          className="flex flex-wrap items-center gap-2.5 rounded-3xl border border-border bg-card p-6 shadow-xs"
        >
          <Link
            href="/umrah-packages"
            className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
          >
            All Group Umrah Packages
          </Link>
          <Link
            href="/group-tickets"
            className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
          >
            Confirmed Group Air Tickets (PKR)
          </Link>
          <Link
            href="/umrah-packages/from-lahore"
            className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
          >
            From Lahore (LHE)
          </Link>
          <Link
            href="/umrah-packages/from-karachi"
            className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
          >
            From Karachi (KHI)
          </Link>
          <Link
            href="/umrah-packages/from-islamabad"
            className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
          >
            From Islamabad (ISB)
          </Link>
          <Link
            href="/umrah-visa"
            className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
          >
            Saudi Umrah Visa PKR Rates
          </Link>
          <Link
            href="/ziyarat"
            className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
          >
            Sacred Haramain Ziyarat Guide
          </Link>
          <Link
            href="/faq"
            className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
          >
            Frequently Asked Questions (FAQ)
          </Link>
        </nav>
      </div>
    </div>
  )
}
