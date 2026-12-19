import * as React from "react"
import NextImage, { type ImageProps } from "next/image"
import Link from "next/link"
import { ArrowRight, MessageCircle, Phone } from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { PublicPageHeader } from "@/components/public/public-page-header"
import { toWaMeUrl } from "@/components/public/public-utils"
import { ZiyaratFleetHubClient } from "@/components/public/ziyarat-fleet-hub-client"
import {
  buildZiyaratCollectionPageJsonLd,
  describeLiveVehiclesSummary,
  FALLBACK_PUBLIC_ZIYARAT_PLACES,
  INTERCITY_ZIYARAT_EXCURSIONS,
  ZIYARAT_CITY_SPOKE_CONFIGS,
  ZIYARAT_FLEET_CAPACITY_BANDS,
  ZIYARAT_HUB_FAQ_HEADING,
  ZIYARAT_HUB_FAQS,
  type ZiyaratCityEditorialRow,
  type ZiyaratSpokeCity,
} from "@/components/seo/guides-ziyarat-data"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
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
import {
  hasVerifiedCustomMediaUrl,
  resolvePublicZiyaratImageUrl,
  ZIYARAT_MEDIA_PATHS,
} from "@/lib/domain/ziyarat-fleet-media"
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildTouristAttractionListJsonLd,
  JsonLd,
} from "@/lib/seo/json-ld"
import { CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import type {
  PublicVehicleDto,
  PublicZiyaratDto,
} from "@/lib/seo/public-queries"
import { cn } from "@/lib/utils"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

function toAbsoluteZiyaratImageUrl(place: PublicZiyaratDto): string {
  const resolved = resolvePublicZiyaratImageUrl(place)
  return resolved.startsWith("http")
    ? resolved
    : `${CANONICAL_ORIGIN}${resolved.startsWith("/") ? resolved : `/${resolved}`}`
}

export interface GuidesZiyaratHubViewProps {
  places: ReadonlyArray<PublicZiyaratDto>
  vehicles: ReadonlyArray<PublicVehicleDto>
  companyInfo?: Partial<CompanyInfo> | null
}

const ZIYARAT_HUB_DESK_NAV_LINKS: ReadonlyArray<{
  href: string
  label: string
}> = [
  { href: "/ziyarat/makkah", label: "Makkah & Taif Ziyarat Guide" },
  { href: "/ziyarat/madinah", label: "Madinah & Badr Ziyarat Guide" },
  { href: "/umrah-packages", label: "Umrah Packages" },
  { href: "/hotels/makkah", label: "Makkah Hotels" },
  { href: "/contact", label: "Contact Our Team" },
] as const

export function GuidesZiyaratHubView({
  places,
  vehicles,
  companyInfo,
}: GuidesZiyaratHubViewProps): React.ReactElement {
  const displayPlaces =
    places.length > 0 ? places : FALLBACK_PUBLIC_ZIYARAT_PLACES
  const sortedVehicles = describeLiveVehiclesSummary(vehicles)

  const primaryWhatsapp =
    companyInfo?.primaryWhatsapp ?? DEFAULT_COMPANY_INFO.primaryWhatsapp
  const secondaryPhone =
    companyInfo?.secondaryPhone ?? DEFAULT_COMPANY_INFO.secondaryPhone
  const whatsappHref = toWaMeUrl(
    primaryWhatsapp,
    "Assalam o Alaikum Al Ramlah Travels, I would like to arrange private Ziyarat transport."
  )

  const collectionJsonLd = buildZiyaratCollectionPageJsonLd(
    displayPlaces.length
  )
  const itemListJsonLd = buildTouristAttractionListJsonLd(
    "all",
    displayPlaces.map((p) => ({
      name: p.name,
      arabicName: p.arabicName,
      description: p.description,
      city: p.city,
      imageUrl: toAbsoluteZiyaratImageUrl(p),
    }))
  )
  const faqJsonLd = buildFaqPageJsonLd(ZIYARAT_HUB_FAQS)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: "Haramain Ziyarat Guide", href: "/ziyarat" },
  ])

  const faqItems = ZIYARAT_HUB_FAQS.map((faq, idx) => ({
    id: `ziyarat-hub-faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }))

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <PublicPageHeader
        container="page"
        title="Haramain Ziyarat Tours"
        description="Explore sacred sites in Makkah, Madinah, Taif, and Badr and match the right private vehicle for your family."
        arabicText="مَزَارَاتُ الْحَرَمَيْنِ الشَّرِيفَيْنِ"
        rightSlot={
          <>
            <Link
              href="/ziyarat/makkah"
              className="inline-flex min-h-9 items-center rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              Makkah &amp; Taif
            </Link>
            <Link
              href="/ziyarat/madinah"
              className="inline-flex min-h-9 items-center rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              Madinah &amp; Badr
            </Link>
          </>
        }
      />

      {/* Section 1: Interactive Landmarks & Private Vehicle Finder */}
      <ZiyaratFleetHubClient
        places={displayPlaces}
        vehicles={sortedVehicles}
        whatsappNumber={primaryWhatsapp}
      />

      {/* Section 2: Two Clean Side-by-Side Practical Cards */}
      <section
        aria-label="Taif and Badr day trips and private vehicle sizes"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Card 1: Taif & Badr Day Trips */}
          <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
            <div>
              <h2 className="text-xl font-bold tracking-[-0.02em] text-primary sm:text-2xl">
                Taif &amp; Badr Day Trips
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Half-day highway trips outside city limits, including Ihram and
                Miqat rules before you return to Makkah.
              </p>
            </div>

            <div className="divide-y divide-border">
              {INTERCITY_ZIYARAT_EXCURSIONS.map((exc) => {
                const isTaif = exc.sectorCode === "MAK_TAIF_MAK"
                const spokeHref = isTaif
                  ? "/ziyarat/makkah"
                  : "/ziyarat/madinah"

                return (
                  <article
                    key={exc.sectorCode}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-secondary">
                      <Image
                        src={exc.imageUrl}
                        alt={exc.routeTitle}
                        fill
                        sizes="(max-width: 1024px) 100vw, 560px"
                        className="object-cover"
                      />
                    </div>

                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold tracking-[-0.015em] text-primary">
                        {exc.routeTitle}
                      </h3>
                      <span className="text-xs font-semibold text-gold-text tabular-nums">
                        {exc.distanceAndDuration}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-foreground">
                      <strong className="font-semibold text-primary">
                        Miqat &amp; Ihram rule:
                      </strong>{" "}
                      {exc.miqatAndRitualRule}
                    </p>

                    <p className="text-sm leading-relaxed text-muted-foreground">
                      <strong className="font-semibold text-foreground">
                        Key stops:
                      </strong>{" "}
                      {exc.highlights}
                    </p>

                    <div>
                      <Link
                        href={spokeHref}
                        className="inline-flex min-h-8 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        <span>
                          {isTaif
                            ? "View Makkah & Taif guide"
                            : "View Madinah & Badr guide"}
                        </span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          {/* Card 2: Private Vehicle Sizes */}
          <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
            <div>
              <h2 className="text-xl font-bold tracking-[-0.02em] text-primary sm:text-2xl">
                Private Vehicle Sizes
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Every tour is private to your family and confirmed under our{" "}
                <strong className="font-semibold text-gold-text">
                  {LIVE_RATE_CONFIRMATION_LABEL}
                </strong>{" "}
                policy.
              </p>
            </div>

            <div className="divide-y divide-border">
              {ZIYARAT_FLEET_CAPACITY_BANDS.map((band) => (
                <div
                  key={band.passengerBand}
                  className="flex items-start gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-secondary">
                    <Image
                      src={band.imageUrl}
                      alt={band.vehicleClass}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-primary">
                        {band.vehicleClass}
                      </h3>
                      <span className="font-mono text-xs font-bold text-gold-text tabular-nums">
                        {band.passengerBand}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-foreground">
                      {band.representativeModels}
                    </p>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {band.luggageAndAccess}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Home-Style Sticky-Left FAQ Split */}
      <section
        id="ziyarat-faq"
        aria-labelledby="ziyarat-faq-heading"
        className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
            <h2
              id="ziyarat-faq-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-primary sm:text-3xl"
            >
              {ZIYARAT_HUB_FAQ_HEADING}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Need help sizing a family vehicle or planning Taif and Badr day
              trips? Call or message our Askari 10, Lahore Cantt desk{" "}
              <span className="whitespace-nowrap">
                (
                <ArabicText className="whitespace-nowrap text-gold-text">
                  {BRAND_ARABIC_NAME}
                </ArabicText>
                )
              </span>
              .
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={toTelHref(primaryWhatsapp)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 py-2 font-mono text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                <Phone className="size-3.5 text-gold" aria-hidden="true" />
                <span>{formatPkPhoneDisplay(primaryWhatsapp)}</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="ziyarat_guide_desk"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>

            <a
              href={toTelHref(secondaryPhone)}
              className="w-fit font-mono text-xs font-semibold text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
            >
              {formatPkPhoneDisplay(secondaryPhone)}
            </a>

            <nav
              aria-label="Related Ziyarat city guides, packages, hotels, and contact"
              className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm font-semibold text-primary"
            >
              {ZIYARAT_HUB_DESK_NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-7 w-fit items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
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
  )
}

export interface GuidesZiyaratCitySpokeViewProps {
  city: ZiyaratSpokeCity
  places: ReadonlyArray<PublicZiyaratDto>
  companyInfo?: Partial<CompanyInfo> | null
}

interface UnifiedZiyaratDossierItem {
  key: string
  title: string
  arabicTitle: string
  zoneAndDistance: string
  seerahSignificance: string
  pilgrimEtiquetteAndAccess: string
  imageUrl: string
}

const MAKKAH_MATCH_TOKENS: ReadonlyArray<ReadonlyArray<string>> = [
  ["hira", "nour", "noor"],
  ["thawr", "soor"],
  ["mina", "arafat", "muzdalifah", "mashair"],
  ["mu'alla", "mualla", "mala"],
  ["aisha", "tan'eem", "taneem", "jiranah", "ji'ranah"],
  ["taif", "manazil"],
]

const MADINAH_MATCH_TOKENS: ReadonlyArray<ReadonlyArray<string>> = [
  ["quba"],
  ["uhud"],
  ["qiblat"],
  ["khandaq", "seven mosques", "sab'ah", "trench"],
  ["baqi"],
  ["badr"],
]

function buildUnifiedZiyaratDossiers(
  city: ZiyaratSpokeCity,
  displayPlaces: ReadonlyArray<PublicZiyaratDto>,
  editorialRows: ReadonlyArray<ZiyaratCityEditorialRow>
): UnifiedZiyaratDossierItem[] {
  const tokenGroups =
    city === "makkah" ? MAKKAH_MATCH_TOKENS : MADINAH_MATCH_TOKENS
  const matchedPlaceIds = new Set<string>()

  const primaryDossiers: UnifiedZiyaratDossierItem[] = editorialRows.map(
    (row, idx) => {
      const keywords = tokenGroups[idx] ?? []
      const match = displayPlaces.find((p) => {
        if (matchedPlaceIds.has(p.id)) return false
        const lowerName = p.name.toLowerCase()
        return keywords.some((kw) => lowerName.includes(kw))
      })

      if (match) {
        matchedPlaceIds.add(match.id)
      }

      return {
        key: match?.id ?? `editorial-${city}-${idx}`,
        title: row.landmarkName,
        arabicTitle: match?.arabicName || row.arabicTitle,
        zoneAndDistance: row.zoneAndDistance,
        seerahSignificance: row.seerahSignificance,
        pilgrimEtiquetteAndAccess: row.pilgrimEtiquetteAndAccess,
        imageUrl: hasVerifiedCustomMediaUrl(match?.imageUrl) ?? row.imageUrl,
      }
    }
  )

  const extraCatalogDossiers: UnifiedZiyaratDossierItem[] = displayPlaces
    .filter((p) => !matchedPlaceIds.has(p.id))
    .map((place) => ({
      key: place.id,
      title: place.name,
      arabicTitle: place.arabicName,
      zoneAndDistance:
        city === "makkah"
          ? "Makkah Sacred Corridor"
          : "Madinah Sacred Corridor",
      seerahSignificance: place.description,
      pilgrimEtiquetteAndAccess:
        city === "makkah"
          ? "Included along private morning Makkah Ziyarat circuits with curbside drop-off near pedestrian approaches."
          : "Accessible along level Madinah morning Ziyarat circuits with private family vehicle drop-off nearby.",
      imageUrl: resolvePublicZiyaratImageUrl(place),
    }))

  return [...primaryDossiers, ...extraCatalogDossiers]
}

export function GuidesZiyaratCitySpokeView({
  city,
  places,
  companyInfo,
}: GuidesZiyaratCitySpokeViewProps): React.ReactElement {
  const config = ZIYARAT_CITY_SPOKE_CONFIGS[city]
  const fallbackCityPlaces = FALLBACK_PUBLIC_ZIYARAT_PLACES.filter(
    (p) => p.city === city
  )
  const displayPlaces = places.length > 0 ? places : fallbackCityPlaces

  const primaryWhatsapp =
    companyInfo?.primaryWhatsapp ?? DEFAULT_COMPANY_INFO.primaryWhatsapp
  const secondaryPhone =
    companyInfo?.secondaryPhone ?? DEFAULT_COMPANY_INFO.secondaryPhone
  const whatsappHref = toWaMeUrl(
    primaryWhatsapp,
    `Assalam o Alaikum Al Ramlah Travels, please share private vehicle options for ${config.cityLabel} Ziyarat.`
  )

  const itemListJsonLd = buildTouristAttractionListJsonLd(
    city,
    displayPlaces.map((p) => ({
      name: p.name,
      arabicName: p.arabicName,
      description: p.description,
      city: p.city,
      imageUrl: toAbsoluteZiyaratImageUrl(p),
    }))
  )
  const faqJsonLd = buildFaqPageJsonLd(config.faqs)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: "Haramain Ziyarat Guide", href: "/ziyarat" },
    { label: config.breadcrumbLabel, href: config.path },
  ])

  const compactH1 =
    city === "makkah"
      ? "Makkah & Taif Ziyarat Guide"
      : "Madinah & Badr Ziyarat Guide"
  const compactHeaderLead =
    city === "makkah"
      ? "Private tours across Jabal al-Nour, Ghar-e-Thawr, Mashair plains, and Taif."
      : "Private tours across Masjid Quba, Mount Uhud, Qiblatayn, and Badr."

  const unifiedDossiers = buildUnifiedZiyaratDossiers(
    city,
    displayPlaces,
    config.editorialRows
  )

  const faqItems = config.faqs.map((faq, idx) => ({
    id: `${city}-ziyarat-faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }))

  const cityDeskNavLinks: ReadonlyArray<{ href: string; label: string }> = [
    { href: "/ziyarat", label: "All Haramain Ziyarat Tours" },
    { href: config.siblingHref, label: config.siblingLabel },
    { href: config.hotelSpokeHref, label: config.hotelSpokeLabel },
    { href: "/umrah-packages", label: "Umrah Packages" },
    { href: "/contact", label: "Contact Our Team" },
  ]

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <PublicPageHeader
        container="page"
        topSlot={
          <nav
            aria-label="Switch Haramain Ziyarat city guide"
            className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-border bg-secondary p-1"
          >
            <Link
              href="/ziyarat"
              className="inline-flex min-h-9 items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              All Ziyarat
            </Link>
            <Link
              href="/ziyarat/makkah"
              aria-current={city === "makkah" ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none",
                city === "makkah"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:text-primary"
              )}
            >
              Makkah &amp; Taif
            </Link>
            <Link
              href="/ziyarat/madinah"
              aria-current={city === "madinah" ? "page" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none",
                city === "madinah"
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground hover:text-primary"
              )}
            >
              Madinah &amp; Badr
            </Link>
          </nav>
        }
        title={compactH1}
        description={compactHeaderLead}
        arabicText={config.arabicCity}
        actions={
          <>
            <Link
              href={config.builderCtaHref}
              rel={
                config.builderCtaHref.includes("/custom-umrah?") ||
                config.builderCtaHref.startsWith("/track")
                  ? "nofollow"
                  : undefined
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>{config.builderCtaLabel}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-wa-surface="ziyarat_city_spoke"
              data-wa-city={city}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <MessageCircle
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>Ask on WhatsApp</span>
            </a>
          </>
        }
      />

      {/* Section 1: Morning Tour Landmarks */}
      <section
        aria-label={`${config.cityLabel} Ziyarat morning tour landmarks`}
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex max-w-4xl flex-col gap-2.5">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
            {config.editorialHeading}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {config.answerFirstSummary}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {unifiedDossiers.map((dossier, idx) => (
            <article
              key={dossier.key}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary">
                <Image
                  src={dossier.imageUrl}
                  alt={`${dossier.title} — ${config.cityLabel} Ziyarat`}
                  fill
                  sizes="(max-width: 768px) 100vw, 580px"
                  preload={idx < 2}
                  unoptimized={shouldBypassNextImageOptimization(
                    dossier.imageUrl
                  )}
                  className="object-cover"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-3 left-3 flex size-8 items-center justify-center rounded-full bg-background/95 font-mono text-xs font-bold text-primary tabular-nums shadow-2xs backdrop-blur-xs"
                >
                  {idx + 1}
                </span>
                <span className="absolute bottom-3 left-3 rounded-full bg-background/95 px-3 py-1 text-xs font-medium text-primary tabular-nums shadow-2xs backdrop-blur-xs">
                  {dossier.zoneAndDistance}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-3.5 p-5 sm:p-6">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <ArabicText className="text-base font-semibold text-gold-text">
                      {dossier.arabicTitle}
                    </ArabicText>
                    <h3 className="text-lg leading-snug font-bold tracking-[-0.02em] text-primary">
                      {dossier.title}
                    </h3>
                  </div>

                  <p className="text-sm leading-relaxed text-foreground">
                    {dossier.seerahSignificance}
                  </p>

                  <p className="border-t border-border pt-3 text-sm leading-relaxed text-muted-foreground">
                    <strong className="font-semibold text-primary">
                      Visitor tip:
                    </strong>{" "}
                    {dossier.pilgrimEtiquetteAndAccess}
                  </p>
                </div>

                <div className="border-t border-border pt-3">
                  <Link
                    href={config.builderCtaHref}
                    rel={
                      config.builderCtaHref.includes("/custom-umrah?") ||
                      config.builderCtaHref.startsWith("/track")
                        ? "nofollow"
                        : undefined
                    }
                    className="inline-flex min-h-8 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    <span>Add to {config.cityLabel} Umrah Plan</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Section 2: Visual Practical Guidance Split Card */}
      <section
        aria-label={`${config.cityLabel} Ziyarat practical guidance`}
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-12">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary lg:col-span-4 lg:aspect-auto lg:h-full lg:min-h-64">
            <Image
              src={
                city === "makkah"
                  ? ZIYARAT_MEDIA_PATHS.masjidAisha
                  : ZIYARAT_MEDIA_PATHS.masjidQuba
              }
              alt={config.specialRuleBanner.heading}
              fill
              sizes="(max-width: 1024px) 100vw, 400px"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col justify-center gap-4 p-6 sm:p-8 lg:col-span-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-primary sm:text-2xl">
                {config.specialRuleBanner.heading}
              </h2>
              <span className="text-xs font-semibold text-gold-text">
                {LIVE_RATE_CONFIRMATION_LABEL}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground">
              {config.editorialIntro}
            </p>

            <div className="flex flex-col gap-2.5 text-sm leading-relaxed text-muted-foreground">
              {config.specialRuleBanner.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Home-Style Sticky-Left FAQ Split */}
      <section
        id={`${city}-ziyarat-faq`}
        aria-labelledby={`${city}-ziyarat-faq-heading`}
        className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
            <h2
              id={`${city}-ziyarat-faq-heading`}
              className="text-2xl font-bold tracking-[-0.02em] text-primary sm:text-3xl"
            >
              {config.faqHeading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Planning private {config.cityLabel} family tours or senior access?
              Call or message our Askari 10, Lahore Cantt desk{" "}
              <span className="whitespace-nowrap">
                (
                <ArabicText className="whitespace-nowrap text-gold-text">
                  {BRAND_ARABIC_NAME}
                </ArabicText>
                )
              </span>
              .
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={toTelHref(primaryWhatsapp)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 py-2 font-mono text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                <Phone className="size-3.5 text-gold" aria-hidden="true" />
                <span>{formatPkPhoneDisplay(primaryWhatsapp)}</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="ziyarat_city_faq_desk"
                data-wa-city={city}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>

            <a
              href={toTelHref(secondaryPhone)}
              className="w-fit font-mono text-xs font-semibold text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
            >
              {formatPkPhoneDisplay(secondaryPhone)}
            </a>

            <nav
              aria-label={`Related ${config.cityLabel} Ziyarat guides, hotels, packages, and contact`}
              className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm font-semibold text-primary"
            >
              {cityDeskNavLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-7 w-fit items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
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
  )
}
