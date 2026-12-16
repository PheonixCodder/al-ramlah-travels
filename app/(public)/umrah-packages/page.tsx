import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Compass, MoonStar } from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { UmrahFlightBoard } from "@/components/public/umrah/umrah-flight-board"
import { RelatedGuidesStrip } from "@/components/seo/related-guides-strip"
import {
  buildUmrahHubJsonLd,
  buildUmrahHubMetadata,
} from "@/components/seo/umrah-pricing-helpers"
import { buildBreadcrumbJsonLd, JsonLd } from "@/lib/seo/json-ld"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"
import {
  ALL_PAKISTAN_GATEWAY_CITIES,
  ALL_PAKISTAN_GATEWAY_CITY_SLUGS,
} from "@/lib/seo/slugs"
import {
  getRollingMonthFacets,
  UMRAH_DURATION_FACETS,
  UMRAH_TIER_FACETS,
} from "@/lib/seo/umrah-facets"
import {
  parseUmrahBoardSearchParams,
  queryPublicUmrahFlightBoard,
  queryPublicUmrahHubJsonLdPackages,
} from "@/lib/umrah/flight-matrix-engine"

export const revalidate = 1800

export const metadata: Metadata = buildUmrahHubMetadata()

export default async function UmrahPackagesHubPage() {
  const filters = parseUmrahBoardSearchParams({})

  const [board, company, packages] = await Promise.all([
    queryPublicUmrahFlightBoard(filters),
    getCachedCompanyInfo(),
    queryPublicUmrahHubJsonLdPackages(),
  ])

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: "Umrah Packages", href: "/umrah-packages" },
  ])
  const rollingMonths = getRollingMonthFacets(new Date(), 4)
  const featuredFacetCities = ["lahore", "karachi", "islamabad"] as const

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={buildUmrahHubJsonLd(packages)} />
      <JsonLd data={breadcrumbJsonLd} />

      {/* Main Interactive Flight-Matrix Board (Results-First Above the Fold) */}
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:gap-8 sm:px-6 sm:py-7 lg:px-8">
        <header className="flex flex-col gap-1 border-b border-border pb-4">
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-3xl">
            Umrah Packages from Pakistan
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Compare verified Umrah flight and hotel packages in transparent PKR
            rates.
          </p>
        </header>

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
                href="/custom-umrah?preset=complete_umrah"
                rel="nofollow"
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

            <div className="flex flex-col gap-4 border-t border-border pt-5">
              <div className="flex flex-col gap-1">
                <h3 className="text-base font-bold tracking-[-0.02em] text-foreground">
                  Browse Umrah by Duration, Departure Month &amp; Hotel Tier
                </h3>
                <p className="text-xs text-muted-foreground">
                  Jump straight into filtered flight durations, upcoming PKT
                  monthly batches, and Economy to 5-Star courtyard stays across
                  top Pakistani gateways.
                </p>
              </div>

              <nav
                aria-label="Umrah packages by duration, departure month, hotel tier, and Haramain guides"
                className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                <div className="flex flex-col gap-2">
                  <h4 className="text-xs font-bold text-foreground">
                    By Duration &amp; Gateway
                  </h4>
                  <ul className="flex flex-col gap-1.5">
                    {UMRAH_DURATION_FACETS.flatMap((dur) =>
                      featuredFacetCities.map((citySlug) => {
                        const cityInfo = ALL_PAKISTAN_GATEWAY_CITIES[citySlug]
                        return (
                          <li key={`${citySlug}-${dur.slug}`}>
                            <Link
                              href={`/umrah-packages/from-${citySlug}/${dur.slug}`}
                              className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                            >
                              {dur.label} Umrah from {cityInfo.cityName}
                            </Link>
                          </li>
                        )
                      })
                    )}
                  </ul>
                </div>

                <div className="flex flex-col gap-2">
                  <h4 className="text-xs font-bold text-foreground">
                    By Departure Month &amp; Hotel Tier (Lahore)
                  </h4>
                  <ul className="flex flex-col gap-1.5">
                    {rollingMonths.map((monthFacet) => (
                      <li key={`lahore-${monthFacet.slug}`}>
                        <Link
                          href={`/umrah-packages/from-lahore/${monthFacet.slug}`}
                          className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                        >
                          {monthFacet.label} Lahore Umrah
                        </Link>
                      </li>
                    ))}
                    {UMRAH_TIER_FACETS.map((tierFacet) => (
                      <li key={`lahore-${tierFacet.slug}`}>
                        <Link
                          href={`/umrah-packages/from-lahore/${tierFacet.slug}`}
                          className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                        >
                          {tierFacet.label} Lahore Umrah
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-2">
                  <h4 className="text-xs font-bold text-foreground">
                    Haramain Hubs &amp; Services
                  </h4>
                  <ul className="flex flex-col gap-1.5">
                    <li>
                      <Link
                        href="/ramadan-umrah-2027"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Ramadan 2027 Umrah Packages
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/group-tickets"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Confirmed Group Air Tickets
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/custom-umrah"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Custom 5-Pillar Umrah
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/umrah-visa"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Saudi Umrah Visa PKR Rates
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/hotels/makkah"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Makkah Haram Hotels
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/hotels/madinah"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Madinah Markaziyah Hotels
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/ziyarat"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Makkah &amp; Madinah Ziyarat
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/hajj-2027"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Hajj 2027 Pre-Registration
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/faq"
                        className="inline-flex min-h-7 items-center text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        Pilgrimage FAQs
                      </Link>
                    </li>
                  </ul>
                </div>
              </nav>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-gold-border bg-secondary/70 p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="flex min-w-0 flex-col gap-1">
                <h3 className="inline-flex items-center gap-2 text-base font-bold text-primary">
                  <MoonStar
                    className="size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>
                    Ramadan 2027 Umrah Packages (1st Ashra &amp; Last 10 Days
                    I&rsquo;tikaf)
                  </span>
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Compare 1st Ashra, 2nd Ashra, and Last 10 Days I&rsquo;tikaf
                  planning windows with our Confirmed Hotel &amp; Direct Flight
                  Pledge.
                </p>
              </div>
              <Link
                href="/ramadan-umrah-2027"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-primary px-4 py-2 text-xs font-bold whitespace-nowrap text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:self-auto"
              >
                <span>Explore Ramadan 2027</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </section>
        </HaramainSectionReveal>
      </main>
      <RelatedGuidesStrip spokeKey="packages" />
    </div>
  )
}
