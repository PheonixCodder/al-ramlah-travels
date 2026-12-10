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
  MADINAH_GATE_PROXIMITY_GUIDE,
  MAKKAH_DECISION_HELPER,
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
import { buildHotelDetailPath } from "@/lib/seo/hotel-spokes"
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
      starRating: hotel.starRating ?? 0,
      distanceLabel: hotel.distanceLabel,
      googleMapsUrl: hotel.googleMapsUrl,
      latitude: hotel.latitude,
      longitude: hotel.longitude,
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

        {/* Individual Crawlable Haramain Hotel Spokes Directory */}
        <section
          aria-labelledby={`${city}-hotel-spokes-heading`}
          className="mt-8 flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs sm:p-6"
        >
          <h2
            id={`${city}-hotel-spokes-heading`}
            className="text-lg font-bold tracking-[-0.02em] text-primary sm:text-xl"
          >
            {config.cityLabel} Hotel Distance Profiles &amp; Active Umrah
            Packages
          </h2>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {displayHotels.map((hotel) => {
              const displayName = formatHotelDisplayName(hotel.name)
              const detailHref = buildHotelDetailPath(city, hotel.name)
              return (
                <li
                  key={hotel.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-background p-4"
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-bold text-foreground">
                      {displayName}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {[
                        hotel.starRating !== null && hotel.starRating > 0
                          ? `${hotel.starRating}-Star`
                          : null,
                        hotel.distanceMeters === null
                          ? hotel.distanceLabel || "Distance on request"
                          : hotel.distanceMeters === 0
                            ? "0 m Courtyard"
                            : `${hotel.distanceMeters} m`,
                        hotel.accessType === "shuttle"
                          ? "24/7 Shuttle"
                          : "Walking",
                      ]
                        .filter(Boolean)
                        .join(" | ")}
                    </span>
                  </div>
                  <Link
                    href={detailHref}
                    className="inline-flex min-h-8 items-center text-xs font-semibold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    View {displayName} Distance &amp; Umrah Packages
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      {/* Section 2: City-Specific GEO Decision Helper */}
      {city === "makkah" ? (
        <section
          aria-labelledby="makkah-decision-helper-heading"
          className="border-y border-border bg-surface py-12 lg:py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex max-w-3xl flex-col gap-2.5">
              <h2
                id="makkah-decision-helper-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
              >
                {MAKKAH_DECISION_HELPER.heading}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {MAKKAH_DECISION_HELPER.intro}
              </p>
            </div>

            <Card className="gap-0 rounded-2xl border border-border bg-card py-0 shadow-2xs ring-0">
              <div
                tabIndex={0}
                className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Table className="min-w-[740px] text-left text-sm">
                  <TableCaption className="sr-only">
                    {MAKKAH_DECISION_HELPER.tableCaption}
                  </TableCaption>
                  <TableHeader className="bg-surface">
                    <TableRow className="border-border bg-surface text-xs font-semibold text-primary hover:bg-surface">
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3.5 whitespace-normal text-primary"
                      >
                        {MAKKAH_DECISION_HELPER.factorColumnTitle}
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3.5 whitespace-normal text-primary tabular-nums"
                      >
                        {MAKKAH_DECISION_HELPER.walkingColumnTitle}
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3.5 whitespace-normal text-primary tabular-nums"
                      >
                        {MAKKAH_DECISION_HELPER.shuttleColumnTitle}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {MAKKAH_DECISION_HELPER.rows.map((row) => (
                      <TableRow
                        key={row.factor}
                        className="border-border align-top hover:bg-surface/60"
                      >
                        <TableCell className="px-4 py-4 align-top font-semibold whitespace-normal text-primary">
                          {row.factor}
                        </TableCell>
                        <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground tabular-nums sm:text-sm">
                          {row.walkingDistance}
                        </TableCell>
                        <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-muted-foreground tabular-nums sm:text-sm">
                          {row.shuttleService}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>

            <Card className="mt-6 gap-0 rounded-2xl border border-border bg-card p-0 py-0 shadow-2xs ring-0">
              <div className="border-b border-border px-5 py-4 sm:px-6">
                <h3 className="text-base font-bold tracking-[-0.02em] text-primary sm:text-lg">
                  {MAKKAH_DECISION_HELPER.checklistHeading}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {MAKKAH_DECISION_HELPER.checklistIntro}
                </p>
              </div>
              <ol className="grid grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
                {MAKKAH_DECISION_HELPER.checklist.map((item) => (
                  <li
                    key={item.stepNumber}
                    className="flex flex-col gap-2 px-5 py-4 sm:px-6 sm:py-5"
                  >
                    <h4 className="flex items-center gap-2 text-sm font-bold text-primary">
                      <span
                        aria-hidden="true"
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-surface font-mono text-xs font-bold text-gold-text tabular-nums"
                      >
                        {item.stepNumber}
                      </span>
                      <span>{item.title}</span>
                    </h4>
                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="madinah-markaziyah-guide-heading"
          className="border-y border-border bg-surface py-12 lg:py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex max-w-3xl flex-col gap-2.5">
              <h2
                id="madinah-markaziyah-guide-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
              >
                {MADINAH_GATE_PROXIMITY_GUIDE.heading}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {MADINAH_GATE_PROXIMITY_GUIDE.intro}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {MADINAH_GATE_PROXIMITY_GUIDE.gates.map((gate) => (
                <Card
                  key={gate.zoneLabel}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0"
                >
                  <div className="flex flex-col gap-2.5">
                    <h3 className="text-base font-bold tracking-[-0.02em] text-primary">
                      {gate.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="secondary"
                        className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                      >
                        {gate.zoneLabel}
                      </Badge>
                      <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                        {gate.walkBand}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-primary">
                      {gate.gateFocus}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {gate.guidance}
                    </p>
                  </div>
                  <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                    <strong className="font-semibold text-primary">
                      Best suited for:
                    </strong>{" "}
                    {gate.bestFor}
                  </p>
                </Card>
              ))}
            </div>

            <Card className="mt-6 gap-0 rounded-2xl border border-border bg-card py-0 shadow-2xs ring-0">
              <div
                tabIndex={0}
                className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Table className="min-w-[740px] text-left text-sm">
                  <TableCaption className="sr-only">
                    {MADINAH_GATE_PROXIMITY_GUIDE.tableCaption}
                  </TableCaption>
                  <TableHeader className="bg-surface">
                    <TableRow className="border-border bg-surface text-xs font-semibold text-primary hover:bg-surface">
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3.5 whitespace-normal text-primary"
                      >
                        {MADINAH_GATE_PROXIMITY_GUIDE.milestoneColumnTitle}
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3.5 whitespace-normal text-primary tabular-nums"
                      >
                        {MADINAH_GATE_PROXIMITY_GUIDE.corridorColumnTitle}
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3.5 whitespace-normal text-primary"
                      >
                        {MADINAH_GATE_PROXIMITY_GUIDE.guidanceColumnTitle}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {MADINAH_GATE_PROXIMITY_GUIDE.rawdahRows.map((row) => (
                      <TableRow
                        key={row.milestone}
                        className="border-border align-top hover:bg-surface/60"
                      >
                        <TableCell className="px-4 py-4 align-top font-semibold whitespace-normal text-primary">
                          {row.milestone}
                        </TableCell>
                        <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground tabular-nums sm:text-sm">
                          {row.corridor}
                        </TableCell>
                        <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-muted-foreground tabular-nums sm:text-sm">
                          {row.timingGuidance}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        </section>
      )}

      {/* Section 3: Precinct & Mosque Gate Orientation Guide */}
      <section className="border-b border-border bg-background py-12 lg:py-16">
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

          <Card className="gap-0 rounded-2xl border border-border bg-card py-0 shadow-2xs ring-0">
            <div
              tabIndex={0}
              className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Table className="min-w-[820px] text-left text-sm">
                <TableCaption className="sr-only">
                  {config.cityLabel} Haram precinct zones, walking distance
                  bands, primary mosque gates, and wheelchair accessibility
                </TableCaption>
                <TableHeader className="bg-surface">
                  <TableRow className="border-border bg-surface text-xs font-semibold text-primary hover:bg-surface">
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
                className="gap-2.5 rounded-2xl border border-border bg-card px-5 py-5 shadow-2xs ring-0"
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

      {/* Section 4: Collapsible FAQs & Single Cross-Hub Directory Card */}
      <section className="bg-surface py-12 lg:py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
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
                  Al Ramlah Travels (
                  <ArabicText>{BRAND_ARABIC_NAME}</ArabicText>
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
                  <Building2
                    className="size-3.5 text-gold"
                    aria-hidden="true"
                  />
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
                  rel="nofollow"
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
                  href="/guides"
                  className="inline-flex min-h-9 items-center rounded-xl border border-gold-border bg-accent/50 px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  Pilgrim Authority Guides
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
                  <Phone
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>Contact Lahore Desk</span>
                </Link>
              </nav>
            </div>
          </Card>
        </div>
      </section>
    </div>
  )
}
