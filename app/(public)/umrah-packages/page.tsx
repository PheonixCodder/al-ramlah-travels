import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  Compass,
  MessageCircle,
  Phone,
  Sparkles,
  Ticket,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { PublicBreadcrumbs } from "@/components/layout/breadcrumbs"
import { ArabicText } from "@/components/public/arabic-text"
import { toWaMeUrl } from "@/components/public/public-utils"
import { UmrahFlightBoard } from "@/components/public/umrah/umrah-flight-board"
import {
  buildUmrahHubJsonLd,
  buildUmrahHubMetadata,
} from "@/components/seo/umrah-pricing-helpers"
import { formatPkPhoneDisplay, toTelHref } from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import { JsonLd } from "@/lib/seo/json-ld"
import {
  getCachedCompanyInfo,
  getPublicGroupPackagesSummary,
} from "@/lib/seo/public-queries"
import {
  ALL_PAKISTAN_GATEWAY_CITIES,
  ALL_PAKISTAN_GATEWAY_CITY_SLUGS,
} from "@/lib/seo/slugs"
import {
  parseUmrahBoardSearchParams,
  queryPublicUmrahFlightBoard,
} from "@/lib/umrah/flight-matrix-engine"

export const revalidate = 1800

export const metadata: Metadata = buildUmrahHubMetadata()

export interface UmrahPackagesHubPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export default async function UmrahPackagesHubPage(
  props?: UmrahPackagesHubPageProps
) {
  const rawSearchParams = props?.searchParams ? await props.searchParams : {}
  const filters = parseUmrahBoardSearchParams(rawSearchParams)

  const [board, company, packages] = await Promise.all([
    queryPublicUmrahFlightBoard(filters),
    getCachedCompanyInfo(),
    getPublicGroupPackagesSummary(),
  ])

  const whatsappHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, please share your active 2026-2027 group Umrah packages and PKR hotel combinations."
  )
  const telHref = toTelHref(company.primaryWhatsapp)
  const phoneDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={buildUmrahHubJsonLd(packages)} />

      {/* Compact Deep Haramain Emerald Top Header Band */}
      <header className="relative overflow-hidden border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
        <div
          aria-hidden="true"
          className="bg-haramain-dark-pattern pointer-events-none absolute inset-0 opacity-45"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          <PublicBreadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Umrah Packages", href: "/umrah-packages" },
            ]}
            tone="dark"
          />

          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-col gap-2">
              <h1 className="text-3xl font-bold tracking-[-0.025em] text-white sm:text-4xl">
                Umrah Packages
              </h1>
              <p className="max-w-2xl text-xs leading-relaxed text-sidebar-foreground/85 sm:text-sm">
                Confirmed Pakistan Umrah departures and Haramain hotels in PKR.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <ArabicText className="text-sm font-semibold text-gold">
                  {BRAND_ARABIC_NAME}
                </ArabicText>
                <span className="rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs font-semibold text-gold">
                  Confirmed Group Departures
                </span>
                <span className="rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs font-semibold text-sidebar-foreground">
                  Transparent PKR Pricing
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/custom-umrah"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-gold-foreground shadow-2xs transition-colors hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none"
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>Custom Umrah Builder</span>
              </Link>

              <Link
                href="/group-tickets"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none"
              >
                <Ticket className="size-3.5 text-gold" aria-hidden="true" />
                <span>Group Air Tickets</span>
              </Link>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none"
              >
                <MessageCircle
                  className="size-3.5 text-gold"
                  aria-hidden="true"
                />
                <span>WhatsApp</span>
              </a>

              <a
                href={telHref}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-gold/40 bg-sidebar-accent px-3.5 py-2 text-xs font-semibold text-sidebar-foreground tabular-nums transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none"
              >
                <Phone className="size-3.5 text-gold" aria-hidden="true" />
                <span>{phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Main Interactive Flight-Matrix Board */}
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <UmrahFlightBoard
          initialBoard={board}
          initialFilters={filters}
          agencyWhatsapp={company.primaryWhatsapp}
          basePath="/umrah-packages"
        />

        {/* Compact Bottom SEO Gateway Directory & Cross-Hub Links */}
        <HaramainSectionReveal>
          <section
            aria-labelledby="gateway-directory-heading"
            className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 shadow-2xs sm:p-8"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1">
                <h2
                  id="gateway-directory-heading"
                  className="text-2xl font-bold tracking-[-0.02em] text-foreground"
                >
                  Umrah Departures Across Pakistan &amp; Haramain Services
                </h2>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Explore dedicated departure schedules for all 8 Pakistani
                  airports, verified hotel guides, and custom pilgrimage plans.
                </p>
              </div>
              <Link
                href="/?preset=complete_umrah#journey-builder"
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <Compass className="size-3.5" aria-hidden="true" />
                <span>Launch Flexible Journey Builder</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ALL_PAKISTAN_GATEWAY_CITY_SLUGS.map((citySlug) => {
                const city = ALL_PAKISTAN_GATEWAY_CITIES[citySlug]
                return (
                  <Link
                    key={city.slug}
                    href={`/umrah-packages/${city.routeSegment}`}
                    className="group flex min-h-20 flex-col justify-between gap-2 rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-primary group-hover:underline">
                        From {city.cityName}
                      </span>
                      <span className="rounded-md border border-gold-border bg-secondary px-2 py-0.5 font-mono text-xs font-bold text-gold-text tabular-nums">
                        {city.airportCode}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                      <span>View {city.airportCode} schedules</span>
                      <ArrowRight
                        className="size-3 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                )
              })}
            </div>

            <nav
              aria-label="Related Haramain Hubs and Guides"
              className="flex flex-wrap gap-2 border-t border-border pt-5"
            >
              <Link
                href="/group-tickets"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Confirmed Group Air Tickets
              </Link>
              <Link
                href="/custom-umrah"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Custom 5-Pillar Umrah
              </Link>
              <Link
                href="/umrah-visa"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Saudi Umrah Visa PKR Rates
              </Link>
              <Link
                href="/hotels/makkah"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Makkah Haram Hotels
              </Link>
              <Link
                href="/hotels/madinah"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Madinah Markaziyah Hotels
              </Link>
              <Link
                href="/ziyarat"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Makkah &amp; Madinah Ziyarat
              </Link>
              <Link
                href="/hajj-2027"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Hajj 2027 Pre-Registration
              </Link>
              <Link
                href="/faq"
                className="inline-flex min-h-8 items-center rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                Pilgrimage FAQs
              </Link>
            </nav>
          </section>
        </HaramainSectionReveal>
      </main>
    </div>
  )
}
