import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  Car,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  TrainFront,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { toWaMeUrl } from "@/components/public/public-utils"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { ZiyaratFleetHubClient } from "@/components/public/ziyarat-fleet-hub-client"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  buildZiyaratCollectionPageJsonLd,
  describeLiveVehiclesSummary,
  FALLBACK_PUBLIC_ZIYARAT_PLACES,
  INTERCITY_ZIYARAT_EXCURSIONS,
  ZIYARAT_CITY_SPOKE_CONFIGS,
  ZIYARAT_FLEET_CAPACITY_BANDS,
  ZIYARAT_FLEET_HEADING,
  ZIYARAT_HUB_FAQ_HEADING,
  ZIYARAT_HUB_FAQS,
  type ZiyaratCityEditorialRow,
  type ZiyaratSpokeCity,
} from "@/components/seo/guides-ziyarat-data"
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
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildTouristAttractionListJsonLd,
  JsonLd,
} from "@/lib/seo/json-ld"
import type {
  PublicVehicleDto,
  PublicZiyaratDto,
} from "@/lib/seo/public-queries"
import { cn } from "@/lib/utils"

export interface GuidesZiyaratHubViewProps {
  places: ReadonlyArray<PublicZiyaratDto>
  vehicles: ReadonlyArray<PublicVehicleDto>
  companyInfo?: Partial<CompanyInfo> | null
}

const HUB_CROSS_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/ziyarat/makkah", label: "Makkah & Taif Ziyarat Guide" },
  { href: "/ziyarat/madinah", label: "Madinah & Badr Ziyarat Guide" },
  { href: "/umrah-packages", label: "Group Umrah Packages" },
  { href: "/umrah-packages/from-lahore", label: "Umrah Packages from Lahore" },
  { href: "/hotels/makkah", label: "Makkah Hotels" },
  { href: "/hotels/madinah", label: "Madinah Hotels" },
  { href: "/umrah-visa", label: "Saudi Umrah Visa" },
  { href: "/hajj-2027", label: "Hajj 2027 Pre-Registration" },
  { href: "/faq", label: "Pilgrimage FAQs" },
  { href: "/contact", label: "Contact Lahore Desk" },
]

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
      imageUrl: p.imageUrl,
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

      {/* Above the Fold: Compact Header + Interactive Landmarks & Fleet Recommender */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="font-heading text-3xl font-bold tracking-[-0.025em] text-balance text-primary sm:text-4xl">
              Sacred Haramain Ziyarat Tours
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Private family tours across Makkah, Madinah, Taif, and Badr
              landmarks.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:justify-end">
            <ArabicText className="text-base font-semibold text-gold-text sm:text-lg">
              مَزَارَاتُ الْحَرَمَيْنِ الشَّرِيفَيْنِ
            </ArabicText>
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
          </div>
        </header>

        <ZiyaratFleetHubClient
          places={displayPlaces}
          vehicles={sortedVehicles}
          whatsappNumber={primaryWhatsapp}
        />
      </div>

      {/* Section 2: Intercity Heritage Excursions (Taif & Badr) + Fleet Capacity Overview */}
      <section className="border-y border-border bg-secondary/60 py-12 lg:py-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-12 px-4 sm:px-6 lg:px-8">
          {/* Intercity Excursion Cards */}
          <div className="flex flex-col gap-6">
            <div className="flex max-w-3xl flex-col gap-2">
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
                Taif &amp; Badr Intercity Heritage Excursions
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Dedicated private highway circuits outside city limits with
                clear Miqat and Ihram boundary guidance.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {INTERCITY_ZIYARAT_EXCURSIONS.map((exc) => {
                const isTaif = exc.sectorCode === "MAK_TAIF_MAK"
                const spokeHref = isTaif
                  ? "/ziyarat/makkah"
                  : "/ziyarat/madinah"

                return (
                  <article
                    key={exc.sectorCode}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs sm:p-6"
                  >
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-lg font-bold tracking-[-0.02em] text-primary">
                          {exc.routeTitle}
                        </h3>
                        <code className="shrink-0 rounded-md bg-secondary px-2.5 py-1 font-mono text-xs font-bold text-gold-text tabular-nums">
                          {exc.sectorCode}
                        </code>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-text tabular-nums">
                        <MapPin
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{exc.distanceAndDuration}</span>
                      </div>

                      <div className="rounded-xl bg-secondary/65 p-3.5 text-xs leading-relaxed text-foreground">
                        <strong className="font-semibold text-primary">
                          Miqat &amp; Ihram Check:
                        </strong>{" "}
                        {exc.miqatAndRitualRule}
                      </div>

                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        <strong className="font-semibold text-foreground">
                          Key Heritage Stops:
                        </strong>{" "}
                        {exc.highlights}
                      </p>
                    </div>

                    <div className="border-t border-border/70 pt-3">
                      <Link
                        href={spokeHref}
                        className="inline-flex min-h-8 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        <span>
                          {isTaif
                            ? "Open Makkah & Taif Ziyarat Guide"
                            : "Open Madinah & Badr Ziyarat Guide"}
                        </span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>

          {/* Fleet Capacity Reference Table */}
          <div className="flex flex-col gap-6">
            <div className="flex max-w-3xl flex-col gap-2">
              <div className="flex items-start gap-2 text-primary">
                <Car
                  className="mt-1 size-5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
                  {ZIYARAT_FLEET_HEADING}
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                Vehicle seating counts{" "}
                <strong className="text-primary">Adults + Children</strong>{" "}
                (infants under 2 years occupy{" "}
                <span className="font-mono font-semibold text-primary tabular-nums">
                  0
                </span>{" "}
                vehicle seats). All ground transport and Ziyarat tours follow
                our{" "}
                <strong className="text-gold-text">
                  {LIVE_RATE_CONFIRMATION_LABEL}
                </strong>{" "}
                policy.
              </p>
            </div>

            <Card className="gap-0 rounded-2xl border border-border py-0 shadow-2xs ring-0">
              <ResponsiveDataTable
                className="md:text-sm lg:min-w-[860px]"
                caption="Private Ziyarat vehicle seating capacity bands, representative models, booking mode rules, and Haramain High-Speed Rail scope"
              >
                <ResponsiveTableHeader className="bg-secondary/70">
                  <ResponsiveTableRow className="border-border bg-secondary/70 text-xs font-semibold text-primary hover:bg-secondary/70">
                    <ResponsiveTableHead className="md:py-3.5">
                      Passenger Capacity Band
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:py-3.5">
                      Fleet Category
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:py-3.5">
                      Representative Models
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:py-3.5">
                      Booking Mode &amp; Rail Rule
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="md:py-3.5">
                      Rate Policy
                    </ResponsiveTableHead>
                  </ResponsiveTableRow>
                </ResponsiveTableHeader>
                <ResponsiveTableBody>
                  {ZIYARAT_FLEET_CAPACITY_BANDS.map((band) => (
                    <ResponsiveTableRow
                      key={band.passengerBand}
                      className="border-border align-top hover:bg-secondary/40"
                    >
                      <ResponsiveDataCell
                        isRowHeader
                        className="font-mono text-xs font-bold text-primary tabular-nums md:py-4 md:text-sm"
                      >
                        {band.passengerBand}
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Fleet Category"
                        mobileLayout="stacked"
                        className="md:py-4"
                        valueClassName="text-xs font-semibold text-primary sm:text-sm"
                      >
                        {band.vehicleClass}
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Representative Models"
                        mobileLayout="stacked"
                        className="md:py-4"
                        valueClassName="text-xs leading-relaxed text-foreground"
                      >
                        <p className="font-medium text-primary">
                          {band.representativeModels}
                        </p>
                        <p className="mt-1 text-muted-foreground">
                          {band.luggageAndAccess}
                        </p>
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Booking Mode & Rail Rule"
                        mobileLayout="stacked"
                        className="md:py-4"
                        valueClassName="text-xs leading-relaxed text-foreground"
                      >
                        {band.bookingModeNote}
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Rate Policy"
                        mobileLayout="stacked"
                        className="md:py-4"
                      >
                        <Badge
                          variant="outline"
                          className="h-auto rounded-md border-gold-border bg-background px-2.5 py-1 text-xs font-semibold text-gold-text"
                        >
                          {LIVE_RATE_CONFIRMATION_LABEL}
                        </Badge>
                      </ResponsiveDataCell>
                    </ResponsiveTableRow>
                  ))}
                </ResponsiveTableBody>
              </ResponsiveDataTable>
            </Card>

            {sortedVehicles.length > 0 ? (
              <Card className="gap-3 rounded-2xl border border-border bg-card px-5 py-5 shadow-2xs ring-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-primary">
                    Active KSA Fleet Models in Custom Journey Planner
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <TrainFront
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>Train = Shared-Seat Intercity Rail Only</span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sortedVehicles.map((v) => {
                    const modeLabel =
                      v.bookingMode === "private_only"
                        ? "Private Only"
                        : v.bookingMode === "shared_only"
                          ? "Shared Seat"
                          : "Private & Shared"
                    return (
                      <span
                        key={v.id}
                        className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-primary"
                      >
                        <span>{v.name}</span>
                        <span className="text-xs text-gold-text tabular-nums">
                          (
                          <span className="font-mono font-bold">
                            {v.seatCapacity}
                          </span>{" "}
                          seats, {modeLabel})
                        </span>
                      </span>
                    )
                  })}
                </div>
              </Card>
            ) : null}
          </div>
        </div>
      </section>

      {/* Section 3: Collapsible FAQs & Single Cross-Hub Directory Card */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-8 flex flex-col gap-2 text-center">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
            {ZIYARAT_HUB_FAQ_HEADING}
          </h2>
          <p className="text-sm text-muted-foreground">
            Vehicle seating capacities, Haramain High-Speed Rail exclusions, and
            best morning tour timings.
          </p>
        </div>

        <FaqAccordionClient faqs={faqItems} />

        <Card className="mt-10 gap-0 rounded-3xl border border-border bg-card px-6 py-6 shadow-2xs ring-0 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-lg font-bold tracking-[-0.02em] text-primary sm:text-xl">
                Include Guided Ziyarat in Your Custom Umrah Package
              </h3>
              <p className="text-xs font-semibold text-gold-text">
                Al Ramlah Travels (<ArabicText>{BRAND_ARABIC_NAME}</ArabicText>
                ), Askari 10, Lahore Cantt
              </p>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Call our Lahore Cantt desk on{" "}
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

            <nav
              aria-label="Haramain pilgrimage cross-links"
              className="flex flex-wrap gap-2.5 border-t border-border pt-4"
            >
              <Link
                href="/custom-umrah?ziyaratCity=both"
                rel="nofollow"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <ShieldCheck
                  className="size-3.5 text-gold"
                  aria-hidden="true"
                />
                <span>Open Custom Journey Builder</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              {HUB_CROSS_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </Card>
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
  catalogDescription: string | null
  pilgrimEtiquetteAndAccess: string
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

      const trimmedMatchDesc = match?.description?.trim() ?? ""
      const hasExtraCatalogNote =
        trimmedMatchDesc.length > 0 &&
        trimmedMatchDesc.toLowerCase() !== row.seerahSignificance.toLowerCase()

      return {
        key: match?.id ?? `editorial-${city}-${idx}`,
        title: row.landmarkName,
        arabicTitle: match?.arabicName || row.arabicTitle,
        zoneAndDistance: row.zoneAndDistance,
        seerahSignificance: row.seerahSignificance,
        catalogDescription: hasExtraCatalogNote ? trimmedMatchDesc : null,
        pilgrimEtiquetteAndAccess: row.pilgrimEtiquetteAndAccess,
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
      catalogDescription: null,
      pilgrimEtiquetteAndAccess:
        city === "makkah"
          ? "Included along private morning Makkah Ziyarat circuits with curbside drop-off near pedestrian approaches."
          : "Accessible along level Madinah morning Ziyarat circuits with private family vehicle drop-off nearby.",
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
      imageUrl: p.imageUrl,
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

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      {/* Above the Fold: Segmented Spoke Switcher + Compact Header + Unified Morning Circuit Dossier Cards */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav
          aria-label="Switch Haramain Ziyarat city guide"
          className="mb-5 inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-border bg-secondary p-1"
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
                ? "bg-primary text-primary-foreground shadow-2xs"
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
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-foreground hover:text-primary"
            )}
          >
            Madinah &amp; Badr
          </Link>
        </nav>

        <header className="mb-8 flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="font-heading text-3xl font-bold tracking-[-0.025em] text-balance text-primary sm:text-4xl">
              {compactH1}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {compactHeaderLead}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
            <ArabicText className="text-base font-semibold text-gold-text sm:text-lg">
              {config.arabicCity}
            </ArabicText>
            <Badge
              variant="outline"
              className="h-auto rounded-md border-gold-border bg-card px-3 py-1 text-xs font-semibold text-gold-text"
            >
              {LIVE_RATE_CONFIRMATION_LABEL}
            </Badge>
            <Link
              href={config.builderCtaHref}
              rel={
                config.builderCtaHref.includes("/custom-umrah?") ||
                config.builderCtaHref.startsWith("/track")
                  ? "nofollow"
                  : undefined
              }
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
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
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold-border bg-transparent px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <MessageCircle
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>Book Private {config.cityLabel} Vehicle</span>
            </a>
          </div>
        </header>

        {/* Answer-First Lead + Unified Morning Circuit Dossier Cards */}
        <section
          aria-label={`${config.cityLabel} Ziyarat morning circuit dossier`}
          className="flex flex-col gap-6"
        >
          <div className="flex max-w-4xl flex-col gap-2.5">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
              {config.editorialHeading}
            </h2>
            <p className="text-sm leading-relaxed text-foreground sm:text-base">
              {config.answerFirstSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {unifiedDossiers.map((dossier, idx) => (
              <article
                key={dossier.key}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs sm:p-6"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2.5 py-0.5 text-xs font-bold text-gold-text">
                      <span>Stop</span>
                      <span className="font-mono tabular-nums">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <Badge
                      variant="outline"
                      className="h-auto rounded-md border-border bg-background px-2.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums"
                    >
                      {dossier.zoneAndDistance}
                    </Badge>
                  </div>

                  <div className="flex flex-col gap-1 border-b border-border/70 pb-3">
                    <h3 className="text-lg font-bold tracking-[-0.02em] text-primary">
                      {dossier.title}
                    </h3>
                    <ArabicText className="text-base font-semibold text-gold-text">
                      {dossier.arabicTitle}
                    </ArabicText>
                  </div>

                  <div className="flex flex-col gap-2 text-sm leading-relaxed text-foreground">
                    <p>{dossier.seerahSignificance}</p>
                    {dossier.catalogDescription ? (
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {dossier.catalogDescription}
                      </p>
                    ) : null}
                  </div>

                  <div className="rounded-xl bg-secondary/65 p-3.5 text-xs leading-relaxed text-foreground">
                    <strong className="font-semibold text-primary">
                      Sunnah Etiquette &amp; Senior Guidance:
                    </strong>{" "}
                    {dossier.pilgrimEtiquetteAndAccess}
                  </div>
                </div>

                <div className="border-t border-border/70 pt-3">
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
                    <span>Include in {config.cityLabel} Itinerary</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Section 2: Sunnah & Miqat Fiqh Callout Card */}
      <section className="border-y border-border bg-secondary/60 py-12 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3.5 rounded-2xl border border-gold-border bg-card p-6 shadow-2xs sm:p-8">
            <Badge
              variant="secondary"
              className="h-auto w-fit gap-1.5 rounded-md px-3 py-1 text-xs font-bold text-gold-text"
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>{config.specialRuleBanner.badge}</span>
            </Badge>
            <h2 className="text-xl font-bold tracking-[-0.02em] text-primary sm:text-2xl">
              {config.specialRuleBanner.heading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {config.editorialIntro}
            </p>
            <div className="flex flex-col gap-2 text-xs leading-relaxed text-foreground sm:text-sm">
              {config.specialRuleBanner.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Collapsible FAQs & Single Cross-Hub Directory Card */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-8 flex flex-col gap-2 text-center">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
            {config.faqHeading}
          </h2>
          <p className="text-sm text-muted-foreground">
            {config.cityLabel} heritage logistics, accessibility, and vehicle
            planning answers.
          </p>
        </div>

        <FaqAccordionClient faqs={faqItems} />

        <Card className="mt-10 gap-0 rounded-3xl border border-border bg-card px-6 py-6 shadow-2xs ring-0 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-lg font-bold tracking-[-0.02em] text-primary sm:text-xl">
                Continue Planning Your {config.cityLabel} Pilgrimage
              </h3>
              <p className="text-xs font-semibold text-gold-text">
                Al Ramlah Travels (<ArabicText>{BRAND_ARABIC_NAME}</ArabicText>
                ), Askari 10, Lahore Cantt
              </p>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Call{" "}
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
                </a>{" "}
                for private family SUVs and scholar-led Ziyarat.
              </p>
            </div>

            <nav
              aria-label={`${config.cityLabel} Ziyarat pilgrimage cross-links`}
              className="flex flex-wrap gap-2.5 border-t border-border pt-4"
            >
              <Link
                href={config.builderCtaHref}
                rel={
                  config.builderCtaHref.includes("/custom-umrah?") ||
                  config.builderCtaHref.startsWith("/track")
                    ? "nofollow"
                    : undefined
                }
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:whitespace-nowrap"
              >
                <span>{config.builderCtaLabel}</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href="/ziyarat"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                All Ziyarat &amp; Fleet Guide
              </Link>
              <Link
                href={config.siblingHref}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-gold-border bg-secondary px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:whitespace-nowrap"
              >
                <Compass
                  className="size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>{config.siblingLabel}</span>
              </Link>
              <Link
                href={config.hotelSpokeHref}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:whitespace-nowrap"
              >
                <Building2
                  className="size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>{config.hotelSpokeLabel}</span>
              </Link>
              <Link
                href="/umrah-packages"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Group Umrah Packages
              </Link>
              <Link
                href="/umrah-packages/from-lahore"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Umrah Packages from Lahore
              </Link>
              <Link
                href="/umrah-visa"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Saudi Umrah Visa
              </Link>
              <Link
                href="/hajj-2027"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Hajj 2027 Pre-Registration
              </Link>
              <Link
                href="/faq"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Pilgrimage FAQs
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <Phone className="size-3.5 text-gold-text" aria-hidden="true" />
                <span>Contact Lahore Desk</span>
              </Link>
            </nav>
          </div>
        </Card>
      </section>
    </div>
  )
}
