import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  Bus,
  CheckCircle2,
  Compass,
  ExternalLink,
  Footprints,
  HelpCircle,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  Utensils,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { HotelGalleryLightbox } from "@/components/public/hotel-gallery-lightbox"
import { PublicPageHero } from "@/components/public/public-page-hero"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import {
  formatMealPlansSummary,
  formatRoomTypesSummary,
} from "@/components/seo/guides-hotels-data"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
  type CompanyInfo,
} from "@/lib/company-info"
import {
  BRAND_ARABIC_NAME,
  LIVE_RATE_CONFIRMATION_LABEL,
} from "@/lib/constants/brand"
import { isEphemeralDateHashPackageSlug } from "@/lib/seo/slugs"
import {
  collectSafeHotelGalleryUrls,
  sanitizeGoogleMapsUrl,
} from "@/lib/domain/hotel-canonical"
import type { HotelDetailSpokeData } from "@/lib/seo/hotel-spokes"
import { buildFaqPageJsonLd, JsonLd } from "@/lib/seo/json-ld"

export interface HotelDetailSpokeViewProps {
  data: HotelDetailSpokeData
  companyInfo?: Partial<CompanyInfo> | null
}

function buildHotelJsonLd(data: HotelDetailSpokeData): Record<string, unknown> {
  const { hotel, cityLabel, canonicalUrl, displayName, sacredMosqueName } = data
  const httpsImages: string[] = []
  const seenImages = new Set<string>()
  for (const candidate of [hotel.imageUrl, ...(hotel.galleryUrls ?? [])]) {
    if (typeof candidate !== "string") continue
    const trimmed = candidate.trim()
    if (!trimmed.startsWith("https://") || seenImages.has(trimmed)) continue
    seenImages.add(trimmed)
    httpsImages.push(trimmed)
  }

  const safeMapsUrl = sanitizeGoogleMapsUrl(hotel.googleMapsUrl)
  const hasGeoCoordinates =
    typeof hotel.latitude === "number" &&
    Number.isFinite(hotel.latitude) &&
    typeof hotel.longitude === "number" &&
    Number.isFinite(hotel.longitude)

  const starRating = hotel.starRating ?? 0
  const distanceMetricDisplay =
    hotel.distanceMeters === null
      ? hotel.distanceLabel || "Distance on request"
      : data.distanceMetricLabel

  return {
    "@context": "https://schema.org",
    "@type": "Hotel",
    "@id": `${canonicalUrl}#hotel`,
    name: displayName,
    url: canonicalUrl,
    description:
      starRating > 0
        ? `${starRating}-star ${cityLabel} pilgrimage hotel located ${distanceMetricDisplay} from ${sacredMosqueName} (${data.accessSummary}).`
        : `${cityLabel} pilgrimage hotel located ${distanceMetricDisplay} from ${sacredMosqueName} (${data.accessSummary}).`,
    address: {
      "@type": "PostalAddress",
      addressLocality: cityLabel,
      addressCountry: "SA",
    },
    ...(httpsImages.length === 1
      ? { image: httpsImages[0] }
      : httpsImages.length > 1
        ? { image: httpsImages }
        : {}),
    ...(safeMapsUrl ? { hasMap: safeMapsUrl } : {}),
    ...(hasGeoCoordinates
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: hotel.latitude,
            longitude: hotel.longitude,
          },
        }
      : {}),
    ...(starRating > 0
      ? {
          starRating: {
            "@type": "Rating",
            ratingValue: starRating,
            bestRating: 5,
          },
        }
      : {}),
    ...(hotel.amenities.length > 0
      ? {
          amenityFeature: hotel.amenities.map((amenity) => ({
            "@type": "LocationFeatureSpecification",
            name: amenity,
            value: true,
          })),
        }
      : {}),
  }
}

export function HotelDetailSpokeView({
  data,
  companyInfo,
}: HotelDetailSpokeViewProps): React.ReactElement {
  const { hotel, city, cityLabel, displayName } = data
  const starRating = hotel.starRating ?? 0
  const distanceMetricDisplay =
    hotel.distanceMeters === null
      ? hotel.distanceLabel || "Distance on request"
      : data.distanceMetricLabel
  const primaryWhatsapp =
    companyInfo?.primaryWhatsapp ?? DEFAULT_COMPANY_INFO.primaryWhatsapp
  const secondaryPhone =
    companyInfo?.secondaryPhone ?? DEFAULT_COMPANY_INFO.secondaryPhone
  const customBuilderHref = `/custom-umrah?preset=hotels_only&hotelId=${encodeURIComponent(hotel.id)}`
  const whatsappHref = toWaMeUrl(
    primaryWhatsapp,
    `Assalam-o-Alaikum Al Ramlah Travels, please confirm Live Rate availability for ${displayName} (${cityLabel}) for our Umrah dates.`
  )

  const hotelJsonLd = buildHotelJsonLd(data)
  const faqJsonLd = buildFaqPageJsonLd(data.faqs)
  const safeMapsUrl = sanitizeGoogleMapsUrl(hotel.googleMapsUrl)
  const galleryImages = collectSafeHotelGalleryUrls(
    hotel.imageUrl,
    hotel.galleryUrls
  )

  return (
    <div className="min-h-screen bg-background text-foreground">
      <JsonLd data={hotelJsonLd} />
      {faqJsonLd ? <JsonLd data={faqJsonLd} /> : null}

      <PublicPageHero
        variant="read"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: `${cityLabel} Hotels`, href: `/hotels/${city}` },
          { label: displayName, href: data.canonicalPath },
        ]}
        arabicInvocation={`${data.arabicCity}، ${data.arabicMosque}`}
        title={displayName}
        description={
          <>
            Verified {cityLabel} stay located{" "}
            <strong className="font-mono font-semibold text-primary tabular-nums">
              {distanceMetricDisplay}
            </strong>{" "}
            from {data.sacredMosqueName} ({data.accessSummary}).
          </>
        }
        actions={
          <>
            <Link
              href={customBuilderHref}
              rel="nofollow"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
            >
              <Compass className="size-4" aria-hidden="true" />
              <span>Request Live Room Quote</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold-border bg-card px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
            >
              <MessageCircle
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>WhatsApp {cityLabel} Hotel Desk</span>
            </a>
            {safeMapsUrl ? (
              <a
                href={safeMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold-border bg-card px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
              >
                <MapPin
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Open in Google Maps</span>
                <ExternalLink
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </a>
            ) : null}
          </>
        }
        aside={
          <Card className="gap-3.5 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Building2
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span className="text-sm font-bold text-primary">
                  Verified Hotel Specifications
                </span>
              </div>
              {starRating > 0 ? (
                <Badge
                  variant="outline"
                  className="h-auto gap-1 rounded-md border-gold-border bg-secondary px-2.5 py-0.5 font-mono text-xs font-semibold text-gold-text tabular-nums"
                >
                  <Star
                    className="size-3 fill-current text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{starRating}-Star</span>
                </Badge>
              ) : null}
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex flex-col gap-0.5 rounded-xl bg-secondary/65 p-3">
                <dt className="font-semibold text-muted-foreground">
                  Haram Proximity
                </dt>
                <dd className="flex flex-col gap-1">
                  <span className="font-mono text-sm font-bold text-primary tabular-nums">
                    {distanceMetricDisplay}
                  </span>
                  {safeMapsUrl ? (
                    <a
                      href={safeMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-6 w-fit items-center gap-1 text-xs font-semibold text-primary underline decoration-gold-text/60 underline-offset-4 hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <MapPin
                        className="size-3 shrink-0 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>Open in Google Maps</span>
                      <ExternalLink
                        className="size-3 shrink-0"
                        aria-hidden="true"
                      />
                    </a>
                  ) : null}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 rounded-xl bg-secondary/65 p-3">
                <dt className="font-semibold text-muted-foreground">
                  Mosque Access
                </dt>
                <dd className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                  {hotel.accessType === "shuttle" ? (
                    <Bus
                      className="size-3.5 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                  ) : (
                    <Footprints
                      className="size-3.5 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {hotel.accessType === "shuttle"
                      ? "24/7 Shuttle"
                      : "Walking Access"}
                  </span>
                </dd>
              </div>
              <div className="col-span-2 flex flex-col gap-1 rounded-xl border border-gold-border/60 bg-secondary/45 p-3">
                <dt className="font-semibold text-muted-foreground">
                  Standalone Room Tariff Policy
                </dt>
                <dd className="font-semibold text-primary">
                  {LIVE_RATE_CONFIRMATION_LABEL}
                </dd>
              </div>
            </dl>
          </Card>
        }
      />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Section 1: Hospitality Profile, Room Configurations & Location Notes */}
        <section
          aria-labelledby="hotel-specifications-heading"
          className="grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          <Card className="gap-5 rounded-2xl border border-border p-6 shadow-2xs ring-0 lg:col-span-7">
            <div className="flex flex-col gap-2">
              <h2
                id="hotel-specifications-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-primary"
              >
                {displayName} Room Types, Dining &amp; Access Notes
              </h2>
              {hotel.locationNotes ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {hotel.locationNotes}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-secondary/50 p-4">
                <p className="text-xs font-bold text-primary">
                  Available Room Configurations
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {formatRoomTypesSummary(
                    hotel.availableRoomTypes,
                    hotel.allowsSharedRooms
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {hotel.allowsSharedRooms
                    ? "Private family rooms & shared group beds supported."
                    : "Private Quad, Triple, and Double family rooms."}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-secondary/50 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Utensils
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>Meal Plans &amp; Dining</span>
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {hotel.offersDining
                    ? formatMealPlansSummary(hotel.availableMealPlans)
                    : "Room Only (Adjacent Haram Dining Available)"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Confirmed upon rooming voucher allocation.
                </p>
              </div>
            </div>

            {hotel.amenities.length > 0 ? (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-bold text-foreground">
                  Confirmed Property Highlights
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {hotel.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground"
                    >
                      <CheckCircle2
                        className="size-3.5 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>

          <Card className="gap-4 rounded-2xl border border-border p-6 shadow-2xs ring-0 lg:col-span-5">
            <h2 className="text-xl font-bold tracking-[-0.02em] text-primary">
              Pair {displayName} With Flights &amp; Visa
            </h2>
            {galleryImages.length > 0 ? (
              <HotelGalleryLightbox
                hotelName={displayName}
                cityLabel={cityLabel}
                imageUrl={hotel.imageUrl}
                galleryUrls={hotel.galleryUrls}
                googleMapsUrl={safeMapsUrl}
              />
            ) : (
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-secondary/55 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
                    <Building2
                      className="size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <span>{cityLabel} Sanctuary Stay</span>
                  </span>
                  <span className="font-mono text-xs font-semibold text-gold-text tabular-nums">
                    {distanceMetricDisplay}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Verified location near {data.sacredMosqueName} (
                  {data.accessSummary}).
                </p>
                {safeMapsUrl ? (
                  <a
                    href={safeMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-7 w-fit items-center gap-1 text-xs font-semibold text-primary underline decoration-gold-text/60 underline-offset-4 hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <MapPin
                      className="size-3.5 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <span>Open in Google Maps</span>
                    <ExternalLink
                      className="size-3 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                ) : null}
              </div>
            )}
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Standalone hotel inventory updates continuously with Nusuk Masar
              room blocks. Launch the Custom Umrah Builder prefilled with{" "}
              {displayName} to pair your preferred room occupancy, direct
              flights from Pakistan, Saudi e-visa, and Haramain transfers.
            </p>
            <div className="rounded-xl border border-gold-border bg-secondary/65 p-3.5 text-xs">
              <p className="font-semibold text-primary">
                {LIVE_RATE_CONFIRMATION_LABEL}
              </p>
              <p className="mt-1 text-muted-foreground">
                Fixed retail PKR prices appear below whenever {displayName} is
                part of an active group Umrah departure.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={customBuilderHref}
                rel="nofollow"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <span>Open Builder With This Hotel</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href={`/hotels/${city}`}
                className="inline-flex min-h-10 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                All {cityLabel} Hotels
              </Link>
            </div>
          </Card>
        </section>

        {/* Section 2: Active Group Umrah Packages Featuring This Hotel */}
        <section aria-labelledby="hotel-packages-heading">
          <Card className="gap-0 rounded-2xl border border-border py-0 shadow-2xs ring-0">
            <div className="flex flex-col justify-between gap-3 border-b border-border px-6 py-5 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1">
                <h2
                  id="hotel-packages-heading"
                  className="text-2xl font-bold tracking-[-0.02em] text-primary"
                >
                  Active Umrah Packages Featuring {displayName}
                </h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Published fixed-departure group packages including stays at{" "}
                  {displayName} with confirmed PKR room fares.
                </p>
              </div>
              <Link
                href="/umrah-packages"
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:self-auto"
              >
                <span>Browse Full Package Board</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {data.matchingPackages.length > 0 ? (
              <ResponsiveDataTable
                caption={`Active Umrah packages featuring ${displayName} in ${cityLabel}`}
              >
                <ResponsiveTableHeader className="bg-surface">
                  <ResponsiveTableRow className="border-border hover:bg-surface">
                    <ResponsiveTableHead className="md:px-5 md:py-3.5">
                      Umrah Package
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:py-3.5">
                      Duration &amp; Split
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:py-3.5">
                      Gateways &amp; Airline
                    </ResponsiveTableHead>
                    <ResponsiveTableHead align="right" className="md:py-3.5">
                      Quad PKR Fare
                    </ResponsiveTableHead>
                    <ResponsiveTableHead
                      align="right"
                      className="md:px-5 md:py-3.5"
                    >
                      Details
                    </ResponsiveTableHead>
                  </ResponsiveTableRow>
                </ResponsiveTableHeader>
                <ResponsiveTableBody>
                  {data.matchingPackages.map((pkg) => {
                    const displayFare = pkg.quadPricePkr ?? pkg.lowestPricePkr
                    return (
                      <ResponsiveTableRow
                        key={pkg.id}
                        className="border-border hover:bg-secondary/40"
                      >
                        <ResponsiveDataCell
                          isRowHeader
                          className="md:px-5 md:py-4"
                        >
                          <div className="flex flex-col gap-1">
                            <Link
                              href={`/umrah-packages/${pkg.slug}`}
                              rel={
                                isEphemeralDateHashPackageSlug(pkg.slug)
                                  ? "nofollow"
                                  : undefined
                              }
                              className="font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              {pkg.title}
                            </Link>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
                              <span>{pkg.tierLabel}</span>
                              {pkg.matchedOptionLabel ? (
                                <span>({pkg.matchedOptionLabel})</span>
                              ) : null}
                            </div>
                          </div>
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Duration & Split"
                          mobileLayout="inline"
                          className="md:py-4"
                          valueClassName="font-mono text-xs text-foreground tabular-nums"
                        >
                          <div>{pkg.durationDays} Days</div>
                          <div className="text-muted-foreground">
                            {pkg.makkahNights}N Makkah + {pkg.madinahNights}N
                            Madinah
                          </div>
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Gateways & Airline"
                          mobileLayout="inline"
                          className="md:py-4"
                          valueClassName="text-xs text-muted-foreground"
                        >
                          <div className="font-semibold text-foreground">
                            {pkg.airlineName ??
                              (pkg.packageMode === "land_only"
                                ? "Land Package"
                                : "Scheduled Carrier")}
                          </div>
                          <div className="font-mono tabular-nums">
                            {pkg.gatewayCodes.length > 0
                              ? pkg.gatewayCodes.join(", ")
                              : "All Gateways"}
                          </div>
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Quad PKR Fare"
                          mobileLayout="inline"
                          align="right"
                          className="md:py-4"
                          valueClassName="font-mono font-bold text-primary tabular-nums"
                        >
                          {displayFare !== null && displayFare > 0
                            ? formatPkr(displayFare)
                            : "On Request"}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          align="right"
                          className="pt-1 md:px-5 md:py-4"
                        >
                          <Link
                            href={`/umrah-packages/${pkg.slug}`}
                            rel={
                              isEphemeralDateHashPackageSlug(pkg.slug)
                                ? "nofollow"
                                : undefined
                            }
                            className="inline-flex min-h-10 w-full items-center justify-center gap-1 rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none md:min-h-8 md:w-auto md:rounded-lg md:py-1"
                          >
                            <span>View Package</span>
                            <ArrowRight className="size-3" aria-hidden="true" />
                          </Link>
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )
                  })}
                </ResponsiveTableBody>
              </ResponsiveDataTable>
            ) : (
              <div className="flex flex-col gap-3 p-6 text-sm text-muted-foreground">
                <p>
                  No pre-packaged fixed group currently has an open seat batch
                  for {displayName}. You can still book {displayName} on exact
                  dates using our Custom Umrah Builder or request a WhatsApp
                  quotation.
                </p>
                <div>
                  <Link
                    href={customBuilderHref}
                    rel="nofollow"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  >
                    <span>Quote {displayName} in Builder</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </Card>
        </section>

        {/* Section 3: Hotel FAQs (1:1 Parity with FAQPage JSON-LD) */}
        <section aria-labelledby="hotel-faq-heading">
          <Card className="gap-5 rounded-2xl border border-border p-6 shadow-2xs ring-0 sm:p-8">
            <div className="flex items-start gap-2">
              <HelpCircle
                className="mt-1 size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <h2
                id="hotel-faq-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-foreground"
              >
                Frequently Asked Questions: {displayName}
              </h2>
            </div>

            <dl className="divide-y divide-border">
              {data.faqs.map((faq) => (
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

        {/* Section 4: Other Hotels in This City & Direct Desk Cross-Links */}
        <footer>
          <Card className="gap-5 rounded-2xl border border-border p-6 shadow-2xs ring-0 sm:p-8">
            <div className="flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-bold tracking-[-0.02em] text-primary">
                  More {cityLabel} Hotels Near {data.sacredMosqueName}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Al Ramlah Travels (
                  <ArabicText>{BRAND_ARABIC_NAME}</ArabicText>
                  ), Askari 10, Lahore Cantt. Desk lines:{" "}
                  <a
                    href={toTelHref(primaryWhatsapp)}
                    className="inline-flex min-h-6 items-center font-mono font-semibold text-primary tabular-nums underline decoration-gold-text/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85"
                  >
                    {formatPkPhoneDisplay(primaryWhatsapp)}
                  </a>{" "}
                  or{" "}
                  <a
                    href={toTelHref(secondaryPhone)}
                    className="inline-flex min-h-6 items-center font-mono font-semibold text-primary tabular-nums underline decoration-gold-text/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85"
                  >
                    {formatPkPhoneDisplay(secondaryPhone)}
                  </a>
                  .
                </p>
              </div>
              <Link
                href={`/hotels/${city === "makkah" ? "madinah" : "makkah"}`}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-gold-border bg-secondary px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <ShieldCheck
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
                <span>
                  Compare {city === "makkah" ? "Madinah" : "Makkah"} Hotels
                </span>
              </Link>
            </div>

            {data.siblingHotels.length > 0 ? (
              <nav
                aria-label={`Other ${cityLabel} Haramain hotels`}
                className="flex flex-wrap gap-2"
              >
                {data.siblingHotels.map((sib) => (
                  <Link
                    key={sib.slug}
                    href={sib.href}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    <span>
                      {sib.starRating !== null && sib.starRating > 0
                        ? `${sib.name} (${sib.starRating} Star)`
                        : sib.name}
                    </span>
                  </Link>
                ))}
              </nav>
            ) : null}

            <nav
              aria-label={`${cityLabel} hotel spoke navigation`}
              className="flex flex-wrap gap-2 border-t border-border pt-4"
            >
              <Link
                href={`/hotels/${city}`}
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                {cityLabel} Hotels Guide
              </Link>
              <Link
                href="/umrah-packages"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Umrah Packages Hub
              </Link>
              <Link
                href="/umrah-packages/from-lahore/15-days"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                15 Days Umrah from Lahore
              </Link>
              <Link
                href="/umrah-visa"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Saudi Umrah E-Visa
              </Link>
              <Link
                href={`/ziyarat/${city}`}
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                {cityLabel} Ziyarat Sites
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-8 items-center gap-1 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <Phone className="size-3.5 text-gold-text" aria-hidden="true" />
                <span>Contact Lahore Desk</span>
              </Link>
            </nav>
          </Card>
        </footer>
      </main>
    </div>
  )
}
