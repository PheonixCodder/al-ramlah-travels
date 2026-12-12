import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  Bus,
  Calendar,
  CheckCircle2,
  Compass,
  FileCheck2,
  Footprints,
  MessageCircle,
  MoonStar,
  Phone,
  Plane,
  ShieldCheck,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { PublicPageHero } from "@/components/public/public-page-hero"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { getTodayPktIso } from "@/components/public/public-utils"
import {
  CONFIRMED_HOTEL_PLEDGE_ITEMS,
  RAMADAN_2027_ASHRA_ROWS,
  RAMADAN_2027_FAQS,
  RAMADAN_2027_WHATSAPP_PREFILL,
  selectRamadan2027Packages,
  type ConfirmedHotelPledgeItem,
} from "@/components/seo/ramadan-2027-data"
import {
  formatTierPriceOrOnRequest,
  TIER_DISPLAY_LABELS,
} from "@/components/seo/umrah-pricing-helpers"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { isEphemeralDateHashPackageSlug } from "@/lib/seo/slugs"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
  type CompanyInfo,
} from "@/lib/company-info"
import { toWaMeUrl } from "@/lib/phone"
import { buildFaqPageJsonLd, JsonLd } from "@/lib/seo/json-ld"
import type { PublicGroupPackageDto } from "@/lib/seo/public-queries"
import {
  formatAirlineShortName,
  formatHotelDisplayName,
} from "@/lib/umrah/display-formatters"

export interface Ramadan2027ViewProps {
  packages: ReadonlyArray<PublicGroupPackageDto>
  companyInfo?: Partial<CompanyInfo> | null
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

function formatShortDepartureDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate
  const monthIdx = Number(match[2]) - 1
  const monthName = SHORT_MONTHS[monthIdx]
  return monthName ? `${monthName} ${match[3]}, ${match[1]}` : isoDate
}

function resolveHotelSummary(
  hotel: PublicGroupPackageDto["makkahHotel"],
  snapshotName: string | null,
  snapshotMeters: number | null,
  snapshotShuttle: boolean,
  fallbackName: string
): {
  name: string
  compactDistancePill: string
  distanceDetailText: string | null
  isShuttle: boolean
} {
  const rawName = hotel?.name?.trim() || snapshotName?.trim() || fallbackName
  const name = formatHotelDisplayName(rawName) || fallbackName
  const meters =
    typeof hotel?.distanceMeters === "number"
      ? hotel.distanceMeters
      : typeof snapshotMeters === "number"
        ? snapshotMeters
        : null
  const label = hotel?.distanceLabel?.trim() || ""
  const isShuttle =
    hotel?.accessType === "shuttle" ||
    snapshotShuttle ||
    /shuttle/i.test(label) ||
    (meters !== null && meters > 900)

  const compactDistancePill =
    meters !== null && meters >= 0
      ? meters === 0
        ? "0m Courtyard"
        : isShuttle
          ? `${meters}m Shuttle`
          : `${meters}m Walk`
      : label && label.length <= 22
        ? label
        : isShuttle
          ? "24/7 Shuttle"
          : "Haramain Stay"

  const distanceDetailText =
    label && label.toLowerCase() !== compactDistancePill.toLowerCase()
      ? label
      : null

  return { name, compactDistancePill, distanceDetailText, isShuttle }
}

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

const RELATED_HUB_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/umrah-packages", label: "All Umrah Packages" },
  { href: "/umrah-packages/from-lahore", label: "Umrah from Lahore (LHE)" },
  { href: "/umrah-packages/from-karachi", label: "Umrah from Karachi (KHI)" },
  {
    href: "/umrah-packages/from-islamabad",
    label: "Umrah from Islamabad (ISB)",
  },
  {
    href: "/custom-umrah?preset=complete_umrah",
    label: "Custom Ramadan Builder",
  },
  { href: "/umrah-visa", label: "Saudi Umrah Visa Rates" },
  { href: "/hotels/makkah", label: "Makkah Haram Hotels" },
  { href: "/hotels/madinah", label: "Madinah Markaziyah Hotels" },
  { href: "/group-tickets", label: "Group Air Tickets" },
  { href: "/contact", label: "Contact Lahore Desk" },
] as const

export function Ramadan2027View({
  packages,
  companyInfo,
}: Ramadan2027ViewProps): React.ReactElement {
  const todayPkt = getTodayPktIso()
  const selectedPackages = selectRamadan2027Packages(packages)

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

  const faqJsonLd = buildFaqPageJsonLd(RAMADAN_2027_FAQS)
  const faqItems = RAMADAN_2027_FAQS.map((faq, idx) => ({
    id: `ramadan-2027-faq-${idx}`,
    question: faq.question,
    answer: faq.answer,
  }))

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={faqJsonLd} />

      <PublicPageHero
        variant="persuade-ivory"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Umrah Packages", href: "/umrah-packages" },
          { label: "Ramadan 2027", href: "/ramadan-umrah-2027" },
        ]}
        arabicInvocation="شَهْرُ رَمَضَانَ الْمُبَارَكُ"
        title="Ramadan 2027 Umrah Packages from Pakistan"
        description="Confirmed 1st Ashra and Last 10 Days I’tikaf stays in PKR."
        actions={
          <>
            <Link
              href="#ramadan-packages"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
            >
              <span>Browse Packages</span>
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
              <span>WhatsApp Desk</span>
            </a>
          </>
        }
        aside={
          <Card className="gap-3 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <MoonStar
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span className="text-sm font-bold text-primary">
                  Ramadan 1448 AH Snapshot
                </span>
              </div>
              <Badge
                variant="outline"
                className="h-auto rounded-md border-gold-border bg-accent/45 px-2.5 py-0.5 text-xs font-semibold text-gold-text"
              >
                Askari 10 Lahore
              </Badge>
            </div>

            <dl className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-muted-foreground">
                  Indicative Calendar
                </dt>
                <dd className="font-semibold text-foreground tabular-nums">
                  Feb to Mar 2027 (moon sighting subject)
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-muted-foreground">
                  Pakistan Gateways
                </dt>
                <dd className="font-semibold text-foreground">
                  Lahore (LHE), Karachi (KHI), Islamabad (ISB)
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
              <span className="text-muted-foreground">
                Direct 24/7 Reservations:
              </span>
              <a
                href={toTelHref(primaryWhatsapp)}
                className="inline-flex min-h-6 items-center gap-1.5 font-mono font-bold text-primary tabular-nums underline decoration-gold-text/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Phone className="size-3.5 text-gold-text" aria-hidden="true" />
                <span>{formatPkPhoneDisplay(primaryWhatsapp)}</span>
              </a>
            </div>
          </Card>
        }
      />

      {/* Section 1: Live Ramadan 2027 & Customizable Umrah Packages */}
      <section
        id="ramadan-packages"
        aria-labelledby="ramadan-packages-heading"
        className="mx-auto flex max-w-7xl scroll-mt-20 flex-col gap-6 px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="flex max-w-3xl flex-col gap-1.5">
            <h2
              id="ramadan-packages-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              Confirmed Ramadan 2027 &amp; Customizable Umrah Packages
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Live PKR package options from our active Umrah inventory across
              Makkah and Madinah hotels. When seasonal batches are still
              opening, top featured itineraries can be tailored to your exact
              Ramadan Ashra dates.
            </p>
          </div>

          <Link
            href="/custom-umrah?preset=complete_umrah"
            rel="nofollow"
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 self-start rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:self-auto"
          >
            <Compass className="size-3.5 text-gold-text" aria-hidden="true" />
            <span>Build Custom Plan</span>
          </Link>
        </div>

        {selectedPackages.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {selectedPackages.map(
              ({ package: pkg, isCustomizableFallback }) => {
                const openDepartures = pkg.departures.filter(
                  (dep) =>
                    (dep.status === "open" || dep.status === "filling_fast") &&
                    dep.departureDate >= todayPkt &&
                    dep.seatsRemaining > 0
                )
                const primaryBatch =
                  openDepartures[0] ?? pkg.departures[0] ?? null
                const isLandOnly = pkg.packageMode === "land_only"
                const shortAirline = formatAirlineShortName(
                  pkg.airline?.name,
                  pkg.airline?.iataCode
                )

                const makkah = resolveHotelSummary(
                  pkg.makkahHotel,
                  pkg.makkahHotelNameSnapshot,
                  pkg.makkahDistanceMeters,
                  pkg.makkahIsShuttle,
                  "Contracted Makkah Hotel"
                )
                const madinah = resolveHotelSummary(
                  pkg.madinahHotel,
                  pkg.madinahHotelNameSnapshot,
                  pkg.madinahDistanceMeters,
                  pkg.madinahIsShuttle,
                  "Contracted Madinah Hotel"
                )

                const effectiveQuad = formatTierPriceOrOnRequest(
                  primaryBatch?.quadPriceOverridePkr ?? pkg.quadPricePkr
                )
                const effectiveTriple = formatTierPriceOrOnRequest(
                  primaryBatch?.triplePriceOverridePkr ?? pkg.triplePricePkr
                )
                const effectiveDouble = formatTierPriceOrOnRequest(
                  primaryBatch?.doublePriceOverridePkr ?? pkg.doublePricePkr
                )

                return (
                  <Card
                    key={pkg.id}
                    className="flex h-full flex-col justify-between gap-0 rounded-2xl border border-border bg-card py-0 shadow-2xs ring-0 transition-colors hover:border-gold-border motion-reduce:transition-none"
                  >
                    <div className="flex flex-1 flex-col">
                      {/* Light Sanctuary Specification Header Strip */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/60 px-5 py-3.5">
                        <span className="text-xs font-bold text-primary">
                          {TIER_DISPLAY_LABELS[pkg.tier]}
                        </span>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isCustomizableFallback ? (
                            <Badge
                              variant="outline"
                              className="h-auto border-gold-border bg-accent/60 px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                            >
                              Customizable for Ramadan 2027
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="h-auto bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary"
                            >
                              Ramadan 2027
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col gap-4 p-5">
                        <div className="flex flex-col gap-1.5">
                          <h3 className="text-lg leading-snug font-bold tracking-[-0.015em] text-primary">
                            <Link
                              href={`/umrah-packages/${pkg.slug}`}
                              rel={
                                isEphemeralDateHashPackageSlug(pkg.slug)
                                  ? "nofollow"
                                  : undefined
                              }
                              className="rounded-sm transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              {pkg.title}
                            </Link>
                          </h3>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                            <span className="font-bold text-foreground">
                              <span className="font-mono tabular-nums">
                                {pkg.durationDays}
                              </span>{" "}
                              Days
                            </span>
                            <span aria-hidden="true">/</span>
                            <span>
                              <span className="font-semibold text-foreground">
                                <span className="font-mono tabular-nums">
                                  {pkg.makkahNights}
                                </span>
                                N
                              </span>{" "}
                              Makkah
                            </span>
                            <span aria-hidden="true">/</span>
                            <span>
                              <span className="font-semibold text-foreground">
                                <span className="font-mono tabular-nums">
                                  {pkg.madinahNights}
                                </span>
                                N
                              </span>{" "}
                              Madinah
                            </span>
                          </div>
                        </div>

                        {/* Airline / Departure Strip */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                            <Plane
                              className="size-3.5 shrink-0 text-gold-text"
                              aria-hidden="true"
                            />
                            <span>
                              {isLandOnly
                                ? "Land-Only (Flights Excluded)"
                                : shortAirline}
                            </span>
                          </span>

                          {primaryBatch && !isLandOnly ? (
                            <span className="inline-flex items-center gap-1 font-mono text-xs text-primary tabular-nums">
                              <Calendar
                                className="size-3 shrink-0 text-gold-text"
                                aria-hidden="true"
                              />
                              <span>
                                {primaryBatch.departureCity?.airportCode ??
                                  "PAK"}{" "}
                                {formatShortDepartureDate(
                                  primaryBatch.departureDate
                                )}
                              </span>
                            </span>
                          ) : null}
                        </div>

                        {/* Dual-Sanctuary Hotel Summary */}
                        <div className="grid grid-cols-1 divide-y divide-border rounded-xl bg-secondary/55 text-xs">
                          <div className="flex flex-col gap-1 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="font-semibold text-primary">
                                Makkah (
                                <span className="font-mono tabular-nums">
                                  {pkg.makkahNights}
                                </span>
                                N)
                              </span>
                              <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-background px-2 py-0.5 font-mono text-xs font-semibold text-gold-text tabular-nums">
                                {makkah.isShuttle ? (
                                  <Bus
                                    className="size-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Footprints
                                    className="size-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="truncate">
                                  {makkah.compactDistancePill}
                                </span>
                              </span>
                            </div>
                            <span className="line-clamp-2 font-semibold text-foreground">
                              {makkah.name}
                            </span>
                            {makkah.distanceDetailText ? (
                              <span className="text-xs leading-snug text-muted-foreground">
                                {makkah.distanceDetailText}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex flex-col gap-1 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="font-semibold text-gold-text">
                                Madinah (
                                <span className="font-mono tabular-nums">
                                  {pkg.madinahNights}
                                </span>
                                N)
                              </span>
                              <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-background px-2 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums">
                                {madinah.isShuttle ? (
                                  <Bus
                                    className="size-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Footprints
                                    className="size-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="truncate">
                                  {madinah.compactDistancePill}
                                </span>
                              </span>
                            </div>
                            <span className="line-clamp-2 font-semibold text-foreground">
                              {madinah.name}
                            </span>
                            {madinah.distanceDetailText ? (
                              <span className="text-xs leading-snug text-muted-foreground">
                                {madinah.distanceDetailText}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {/* PKR Quad / Triple / Double Occupancy Matrix */}
                        <div className="mt-auto grid grid-cols-1 gap-2 text-center min-[360px]:grid-cols-3">
                          <div className="flex items-center justify-between rounded-lg border border-border bg-background px-2.5 py-2 min-[360px]:block min-[360px]:px-1.5 sm:px-2">
                            <span className="block text-xs font-medium text-muted-foreground">
                              Quad
                            </span>
                            <span
                              className={
                                effectiveQuad.isBookable
                                  ? "font-mono text-xs font-bold text-primary tabular-nums"
                                  : "text-xs font-semibold text-gold-text"
                              }
                            >
                              {effectiveQuad.label}
                            </span>
                          </div>

                          <div className="flex items-center justify-between rounded-lg border border-border bg-background px-2.5 py-2 min-[360px]:block min-[360px]:px-1.5 sm:px-2">
                            <span className="block text-xs font-medium text-muted-foreground">
                              Triple
                            </span>
                            <span
                              className={
                                effectiveTriple.isBookable
                                  ? "font-mono text-xs font-bold text-foreground tabular-nums"
                                  : "text-xs font-semibold text-gold-text"
                              }
                            >
                              {effectiveTriple.label}
                            </span>
                          </div>

                          <div className="flex items-center justify-between rounded-lg border border-border bg-background px-2.5 py-2 min-[360px]:block min-[360px]:px-1.5 sm:px-2">
                            <span className="block text-xs font-medium text-muted-foreground">
                              Double
                            </span>
                            <span
                              className={
                                effectiveDouble.isBookable
                                  ? "font-mono text-xs font-bold text-foreground tabular-nums"
                                  : "text-xs font-semibold text-gold-text"
                              }
                            >
                              {effectiveDouble.label}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border bg-secondary/35 px-5 py-3.5">
                      <Link
                        href={`/umrah-packages/${pkg.slug}`}
                        rel={
                          isEphemeralDateHashPackageSlug(pkg.slug)
                            ? "nofollow"
                            : undefined
                        }
                        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                      >
                        <span>View Package &amp; Dates</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </Card>
                )
              }
            )}
          </div>
        ) : (
          <Card className="mx-auto w-full max-w-3xl items-center gap-4 rounded-2xl border border-border bg-card p-6 text-center shadow-2xs ring-0 sm:p-8">
            <MoonStar className="size-8 text-gold-text" aria-hidden="true" />
            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-bold tracking-[-0.02em] text-primary">
                Ramadan 2027 Group Allotments Opening Shortly
              </h3>
              <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground">
                Our Askari 10, Lahore Cantt desk is finalizing confirmed 1st
                Ashra, 2nd Ashra, and Last 10 Days I&rsquo;tikaf hotel blocks
                and airline groups. Message our Ramadan concierge on WhatsApp
                for a written quote tailored to your dates.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>WhatsApp Ramadan Concierge</span>
              </a>
              <Link
                href="/custom-umrah?preset=complete_umrah"
                rel="nofollow"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold-border bg-background px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
              >
                <span>Open Custom Umrah Builder</span>
              </Link>
            </div>
          </Card>
        )}
      </section>

      {/* Section 2: Ashra & I'tikaf Comparison Table */}
      <HaramainSectionReveal
        as="section"
        aria-labelledby="ashra-comparison-heading"
        className="border-y border-border bg-surface py-10 sm:py-12"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 sm:px-6 lg:px-8">
          <div className="flex max-w-3xl flex-col gap-2">
            <h2
              id="ashra-comparison-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              Ramadan 2027 Ashra &amp; I&rsquo;tikaf Planning Table
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Compare 1st Ashra, 2nd Ashra, and Last 10 Days I&rsquo;tikaf crowd
              patterns and booking timelines. Indicative Gregorian dates for
              Ramadan 1448 AH remain subject to official Saudi and Pakistani
              crescent moon sighting.
            </p>
          </div>

          <Card className="gap-0 overflow-hidden rounded-2xl border border-border bg-card py-0 shadow-2xs ring-0">
            <ResponsiveDataTable
              caption="Comparison of Ramadan 2027 1st Ashra, 2nd Ashra, and Last 10 Days I’tikaf Hijri timing, crowd profile, booking window, and pilgrim fit"
              className="text-left text-sm md:min-w-[740px]"
            >
              <ResponsiveTableHeader className="bg-secondary/70">
                <ResponsiveTableRow className="border-border hover:bg-secondary/70 md:p-0">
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
                    className="border-border hover:bg-secondary/35 md:align-top"
                  >
                    <ResponsiveDataCell
                      isRowHeader
                      className="md:px-4 md:py-4 md:whitespace-normal"
                    >
                      {row.window}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Indicative Hijri Timing"
                      className="md:px-4 md:py-4 md:text-xs md:leading-relaxed md:whitespace-normal"
                    >
                      <span className="font-mono text-foreground tabular-nums">
                        {row.indicativeHijriTiming}
                      </span>
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Crowd & Permit Profile"
                      className="md:px-4 md:py-4 md:text-xs md:leading-relaxed md:whitespace-normal"
                    >
                      <span className="text-foreground">
                        {row.crowdAndPermitProfile}
                      </span>
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Recommended Booking Window"
                      className="md:px-4 md:py-4 md:text-xs md:leading-relaxed md:whitespace-normal"
                    >
                      <span className="font-mono font-semibold text-gold-text tabular-nums">
                        {row.recommendedBookingWindow}
                      </span>
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Best Fit"
                      className="md:px-4 md:py-4 md:text-xs md:leading-relaxed md:whitespace-normal"
                    >
                      <span className="text-muted-foreground">
                        {row.bestFit}
                      </span>
                    </ResponsiveDataCell>
                  </ResponsiveTableRow>
                ))}
              </ResponsiveTableBody>
            </ResponsiveDataTable>
          </Card>
        </div>
      </HaramainSectionReveal>

      {/* Section 3: Confirmed Hotel & Direct Flight Pledge */}
      <section
        aria-labelledby="confirmed-pledge-heading"
        className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
      >
        <div className="flex max-w-3xl flex-col gap-2">
          <div className="flex items-start gap-2">
            <ShieldCheck
              className="mt-1 size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2
              id="confirmed-pledge-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              Confirmed Hotel &amp; Direct Flight Pledge
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every Ramadan 2027 quotation from our Lahore Cantt desk follows four
            written verification rules before you transfer a single rupee.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
          {CONFIRMED_HOTEL_PLEDGE_ITEMS.map((item) => (
            <Card
              key={item.key}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0"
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
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {item.detail}
                </p>
              </div>

              <p className="inline-flex items-start gap-2 border-t border-border pt-3 text-xs font-medium text-primary">
                <CheckCircle2
                  className="mt-0.5 size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>{item.commitment}</span>
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Section 4: Ramadan 2027 FAQs & Askari 10 Advisory Desk */}
      <section
        id="ramadan-faq"
        aria-labelledby="ramadan-faq-heading"
        className="border-t border-border bg-surface py-10 sm:py-12"
      >
        <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h2
                id="ramadan-faq-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
              >
                Frequently Asked Questions for Ramadan 2027 Umrah
              </h2>
              <p className="text-sm text-muted-foreground">
                Verified Ashra planning, Nusuk I&rsquo;tikaf and Rawdah permits,
                Haram proximity rules, and custom family booking guidance.
              </p>
            </div>

            <FaqAccordionClient faqs={faqItems} />
          </div>

          <Card className="gap-5 rounded-2xl border border-border bg-card p-6 shadow-2xs ring-0 sm:p-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex max-w-2xl flex-col gap-2">
                <h3 className="text-xl font-bold tracking-[-0.02em] text-primary">
                  Askari 10 Lahore Ramadan Concierge &amp; Pilgrimage Hubs
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Need confirmed Last 10 Days Clock Tower rooms, Madinah
                  Markaziyah availability, or overseas diaspora family sync (
                  <ArabicText>سفريات الرملة</ArabicText>)? Call our Askari 10
                  desk on{" "}
                  <a
                    href={toTelHref(primaryWhatsapp)}
                    className="inline-flex min-h-6 items-center gap-1 font-mono font-semibold text-primary tabular-nums underline decoration-gold-text/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Phone
                      className="size-3.5 text-gold-text"
                      aria-hidden="true"
                    />
                    <span>{formatPkPhoneDisplay(primaryWhatsapp)}</span>
                  </a>{" "}
                  or{" "}
                  <a
                    href={toTelHref(secondaryPhone)}
                    className="inline-flex min-h-6 items-center gap-1 font-mono font-semibold text-primary tabular-nums underline decoration-gold-text/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Phone
                      className="size-3.5 text-gold-text"
                      aria-hidden="true"
                    />
                    <span>{formatPkPhoneDisplay(secondaryPhone)}</span>
                  </a>
                  .
                </p>
              </div>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-primary px-4 py-2 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none lg:self-auto"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>WhatsApp Ramadan Desk</span>
              </a>
            </div>

            <nav
              aria-label="Related Ramadan and Umrah pilgrimage guides"
              className="flex flex-wrap gap-2.5 border-t border-border pt-4"
            >
              {RELATED_HUB_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  rel={
                    item.href.includes("/custom-umrah?") ||
                    item.href.startsWith("/track")
                      ? "nofollow"
                      : undefined
                  }
                  className="inline-flex min-h-9 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </Card>
        </div>
      </section>
    </div>
  )
}
