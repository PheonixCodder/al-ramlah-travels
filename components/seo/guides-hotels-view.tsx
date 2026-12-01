import * as React from "react"
import Link from "next/link"
import { Building2, Compass, Phone, ShieldCheck } from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { HotelsCityExplorer } from "@/components/public/hotels-city-explorer"
import { toWaMeUrl } from "@/components/public/public-utils"
import {
  FALLBACK_PUBLIC_HOTELS_BY_CITY,
  HOTEL_SPOKE_CONFIGS,
  type HotelSpokeCity,
} from "@/components/seo/guides-hotels-data"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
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
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
  type CompanyInfo,
} from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildHotelItemListJsonLd,
  JsonLd,
} from "@/lib/seo/json-ld"
import type { PublicHotelDto } from "@/lib/seo/public-queries"
import { formatHotelDisplayName } from "@/lib/umrah/display-formatters"

export interface GuidesHotelsSpokeViewProps {
  city: HotelSpokeCity
  hotels: ReadonlyArray<PublicHotelDto>
  companyInfo?: Partial<CompanyInfo> | null
}

export function GuidesHotelsSpokeView({
  city,
  hotels,
  companyInfo,
}: GuidesHotelsSpokeViewProps): React.ReactElement {
  const config = HOTEL_SPOKE_CONFIGS[city]
  const displayHotels =
    hotels.length > 0 ? hotels : FALLBACK_PUBLIC_HOTELS_BY_CITY[city]

  const primaryWhatsapp =
    companyInfo?.primaryWhatsapp ?? DEFAULT_COMPANY_INFO.primaryWhatsapp
  const secondaryPhone =
    companyInfo?.secondaryPhone ?? DEFAULT_COMPANY_INFO.secondaryPhone
  const whatsappHref = toWaMeUrl(
    primaryWhatsapp,
    `Assalam o Alaikum Al Ramlah Travels, please share Live Rate options for ${config.cityLabel} hotels near ${
      city === "makkah" ? "Masjid al-Haram" : "Masjid an-Nabawi"
    }.`
  )

  const itemListJsonLd = buildHotelItemListJsonLd(
    city,
    displayHotels.map((hotel) => ({
      name: formatHotelDisplayName(hotel.name),
      starRating: hotel.starRating,
      distanceLabel: hotel.distanceLabel,
      accessType: hotel.accessType,
      imageUrl: hotel.imageUrl,
      amenities: hotel.amenities,
    }))
  )
  const faqJsonLd = buildFaqPageJsonLd(config.faqs)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: config.breadcrumbLabel, href: config.path },
  ])

  const compactH1 =
    city === "makkah" ? "Makkah Haram Hotels" : "Madinah Markaziyah Hotels"
  const compactLead =
    city === "makkah"
      ? "Clock Tower, Jabal Omar, Ajyad, and shuttle hotels near Masjid al-Haram."
      : "Northern Markaziyah, Ladies Gate 25, and central stays near Masjid an-Nabawi."

  const faqItems = config.faqs.map((faq, idx) => ({
    id: `${city}-hotel-faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }))

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      {/* Section 1: Compact Header + Live Results-First Hotels Explorer */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="mb-6 flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-balance text-primary sm:text-4xl">
              {compactH1}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {compactLead}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:justify-end">
            <ArabicText className="text-base font-semibold text-gold-text sm:text-lg">
              {config.arabicCity}، {config.arabicMosque}
            </ArabicText>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center rounded-xl border border-gold-border bg-card px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              WhatsApp {config.cityLabel} Desk
            </a>
          </div>
        </header>

        <HotelsCityExplorer
          city={city}
          hotels={displayHotels}
          whatsappNumber={primaryWhatsapp}
        />
      </div>

      {/* Section 2: Precinct & Mosque Gate Orientation Guide */}
      <section className="border-y border-border bg-secondary/60 py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex max-w-3xl flex-col gap-2.5">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
              {config.zoneSectionHeading}
            </h2>
            <p className="text-sm leading-relaxed text-foreground sm:text-base">
              {config.answerFirstSummary}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {config.zoneSectionIntro}
            </p>
          </div>

          <Card className="gap-0 rounded-2xl border border-border py-0 shadow-2xs ring-0">
            <div
              tabIndex={0}
              className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Table className="min-w-[820px] text-left text-sm">
                <TableCaption className="sr-only">
                  {config.cityLabel} Haram precinct zones, walking distance
                  bands, primary mosque gates, and wheelchair accessibility
                </TableCaption>
                <TableHeader className="bg-secondary/70">
                  <TableRow className="border-border bg-secondary/70 text-xs font-semibold text-primary hover:bg-secondary/70">
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 whitespace-normal text-primary"
                    >
                      {config.cityLabel} Precinct / Zone
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 whitespace-normal text-primary"
                    >
                      Distance Band
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 whitespace-normal text-primary"
                    >
                      Primary Mosque Gates
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 whitespace-normal text-primary"
                    >
                      Wheelchair &amp; Senior Ease
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 whitespace-normal text-primary"
                    >
                      Best Suited For
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {config.zones.map((zone) => (
                    <TableRow
                      key={zone.zoneName}
                      className="border-border align-top hover:bg-secondary/40"
                    >
                      <TableCell className="px-4 py-4 align-top font-semibold whitespace-normal text-primary">
                        {zone.zoneName}
                      </TableCell>
                      <TableCell className="px-4 py-4 align-top text-xs font-bold whitespace-normal text-gold-text tabular-nums">
                        {zone.distanceBand}
                      </TableCell>
                      <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground">
                        {zone.haramGateFocus}
                      </TableCell>
                      <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground">
                        {zone.elderlyAccessibility}
                      </TableCell>
                      <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-muted-foreground">
                        {zone.pilgrimRecommendation}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>

          {/* 3 City-Specific Operational Rule Cards */}
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {config.operationalCallouts.map((card) => (
              <Card
                key={card.heading}
                className="gap-2.5 rounded-2xl border border-border px-5 py-5 shadow-2xs ring-0"
              >
                <h3 className="text-base font-bold tracking-[-0.02em] text-primary">
                  {card.heading}
                </h3>
                <Badge
                  variant="secondary"
                  className="h-auto self-start rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                >
                  {card.badge}
                </Badge>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {card.body}
                </p>
              </Card>
            ))}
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
            {config.cityLabel} hospitality standards, gate proximity, and
            contracted room allotment policy.
          </p>
        </div>

        <FaqAccordionClient faqs={faqItems} />

        {/* Single Cross-Hub Directory Card */}
        <Card className="mt-10 gap-0 rounded-3xl border border-border bg-card px-6 py-6 shadow-2xs ring-0 sm:px-8 sm:py-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-lg font-bold tracking-[-0.02em] text-primary sm:text-xl">
                Pair Your {config.cityLabel} Stay With Flights, Visa &amp;
                Ziyarat
              </h3>
              <p className="text-xs font-semibold text-gold-text">
                Al Ramlah Travels (<ArabicText>{BRAND_ARABIC_NAME}</ArabicText>
                ), Askari 10, Lahore Cantt
              </p>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Speak with our {config.cityLabel} hotel specialists on{" "}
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
              aria-label={`${config.cityLabel} pilgrimage cross-links`}
              className="flex flex-wrap gap-2.5 border-t border-border pt-4"
            >
              <Link
                href={config.siblingHref}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <Building2 className="size-3.5 text-gold" aria-hidden="true" />
                <span>{config.siblingLabel}</span>
              </Link>
              <Link
                href={config.ziyaratSpokeHref}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-gold-border bg-secondary px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <Compass
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
                <span>{config.ziyaratSpokeLabel}</span>
              </Link>
              <Link
                href="/custom-umrah?preset=hotels_only"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Custom {config.cityLabel} Hotel Quote
              </Link>
              <Link
                href="/umrah-packages"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <ShieldCheck
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
                <span>Group Umrah Packages</span>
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
                Umrah &amp; Hotel FAQs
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
