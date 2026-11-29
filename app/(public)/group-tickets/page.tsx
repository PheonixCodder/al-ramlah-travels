import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Luggage,
  MessageCircle,
  Phone,
  Plane,
  ShieldCheck,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { GroupTicketsExplorer } from "@/components/public/group-tickets-explorer"
import { PublicPageHero } from "@/components/public/public-page-hero"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { formatPkPhoneDisplay, toTelHref } from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import { getPopularPublicTicketCorridors } from "@/lib/seo/corridor-queries"
import { buildGroupTicketsHubJsonLd, JsonLd } from "@/lib/seo/json-ld"
import { buildPublicMetadata } from "@/lib/seo/metadata"
import {
  getCachedCompanyInfo,
  getPublicGroupTickets,
} from "@/lib/seo/public-queries"

export const revalidate = 1800

export const metadata: Metadata = buildPublicMetadata({
  path: "/group-tickets",
  title: "Confirmed Group Air Tickets Pakistan | Al Ramlah Travels",
  description:
    "Book confirmed group air tickets from Lahore, Karachi, and Islamabad to Saudi Arabia, UAE, Gulf, and UK in PKR with live seat availability and baggage.",
})

export default async function GroupTicketsHubPage() {
  const [tickets, popularCorridors, company] = await Promise.all([
    getPublicGroupTickets(),
    getPopularPublicTicketCorridors(12),
    getCachedCompanyInfo(),
  ])

  const whatsappHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, please share today's confirmed group air tickets from Lahore, Karachi, and Islamabad in PKR."
  )
  const telHref = toTelHref(company.primaryWhatsapp)
  const phoneDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={buildGroupTicketsHubJsonLd(tickets, company)} />

      <PublicPageHero
        variant="persuade-emerald"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Group Air Tickets", href: "/group-tickets" },
        ]}
        arabicInvocation={BRAND_ARABIC_NAME}
        title="Confirmed Group Air Tickets from Pakistan in PKR"
        description="Reserve verified group airline fares from Lahore (LHE), Karachi (KHI), Islamabad (ISB), Multan (MUX), Sialkot (SKT), Faisalabad (LYP), and Peshawar (PEW) across Umrah Return, Saudi One-Way, UAE, Gulf, and UK sectors with transparent PKR rates."
        actions={
          <>
            <a
              href="#tickets-explorer-heading"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-gold-foreground shadow-sm transition-colors hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none sm:text-sm"
            >
              <Plane className="size-4" aria-hidden="true" />
              <span>Browse Confirmed Flights</span>
            </a>

            <Link
              href="/umrah-packages?mode=land_only"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none sm:text-sm"
            >
              <Compass className="size-4 text-gold" aria-hidden="true" />
              <span>Pair With Land-Only Umrah</span>
            </Link>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:border-gold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none sm:text-sm"
            >
              <MessageCircle className="size-4 text-gold" aria-hidden="true" />
              <span>Ticketing Desk WhatsApp</span>
            </a>

            <a
              href={telHref}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-gold/40 bg-sidebar/65 px-4 py-2.5 text-xs font-semibold text-sidebar-foreground tabular-nums transition-colors hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none sm:text-sm"
            >
              <Phone className="size-3.5 text-gold" aria-hidden="true" />
              <span>{phoneDisplay}</span>
            </a>
          </>
        }
        aside={
          <div className="flex flex-col gap-3 rounded-2xl border border-gold/30 bg-sidebar-accent/70 p-5 text-sidebar-foreground">
            <div className="flex items-center justify-between gap-2 border-b border-sidebar-border pb-2.5">
              <span className="text-xs font-semibold text-gold">
                Live Airline Seat Desk
              </span>
              <span className="text-xs font-semibold text-sidebar-foreground">
                Confirmed Seat Allotments
              </span>
            </div>
            <p className="text-xs leading-relaxed text-sidebar-foreground/90">
              Every listed sector shows real airline seat allotments across
              Umrah Return, KSA One-Way, UAE One-Way, Gulf, and UK flights with
              fixed PKR adult, child, and infant rates.
            </p>
            <p className="text-xs font-medium text-gold">
              {company.officeAddress}
            </p>
          </div>
        }
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* Popular Route Corridors Quick Strip */}
        {popularCorridors.length > 0 ? (
          <section
            aria-labelledby="popular-ticket-corridors-heading"
            className="flex flex-col gap-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h2
                id="popular-ticket-corridors-heading"
                className="text-xl font-bold tracking-[-0.02em] text-foreground sm:text-2xl"
              >
                Popular Flight Corridors from Pakistan
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {popularCorridors.map((corridor) => (
                <Link
                  key={corridor.routeSlug}
                  href={`/group-tickets/${corridor.routeSlug}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                      <span>{corridor.originCityName}</span>
                      <ArrowRight
                        className="size-3.5 shrink-0 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>{corridor.destCityName}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {corridor.originCode} to {corridor.destCode}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end">
                    <span className="text-sm font-bold text-primary tabular-nums">
                      {formatPkr(corridor.lowestAdultPkr)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      per adult
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <GroupTicketsExplorer
          tickets={tickets}
          agencyWhatsapp={company.primaryWhatsapp}
        />

        {/* Ticketing Rules, Baggage Policy & Cross-Hub Navigation */}
        <HaramainSectionReveal>
          <section
            aria-labelledby="ticketing-rules-heading"
            className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-7 shadow-xs sm:p-9"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="size-5 text-gold-text"
                aria-hidden="true"
              />
              <h2
                id="ticketing-rules-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-foreground"
              >
                Group Air Ticketing Rules, Baggage &amp; Passport Guidance
              </h2>
            </div>

            <ul className="grid grid-cols-1 gap-4 text-xs text-muted-foreground sm:text-sm md:grid-cols-2">
              <li className="flex items-start gap-2.5 rounded-2xl bg-secondary/65 p-4">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-foreground">
                    Live Seat Allocation &amp; PNR Issuance:
                  </strong>{" "}
                  Group seats are allocated on a first-confirmed basis from
                  locked carrier inventories. Soft online holds reserve your
                  seat count until passport copies and deposit verification are
                  completed.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl bg-secondary/65 p-4">
                <Luggage
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-foreground">
                    Infant (&lt;2 Years) 0-Seat Rule:
                  </strong>{" "}
                  Ticket seat counts subtract{" "}
                  <strong className="text-foreground">Adults + Children</strong>
                  . Infants under 24 months travel on an adult lap with a
                  dedicated infant fare and do not consume a passenger seat.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl bg-secondary/65 p-4">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-foreground">
                    Umrah Ticket &amp; Visa Pairing:
                  </strong>{" "}
                  Need hotels and Saudi Umrah e-visa alongside your Umrah Return
                  flight? Combine any confirmed flight here with our Land-Only
                  Umrah packages or request a custom 5-pillar itinerary.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-2xl bg-secondary/65 p-4">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  <strong className="text-foreground">
                    Passport Name &amp; Validity Requirement:
                  </strong>{" "}
                  Ensure passport validity exceeds 6 months from travel date and
                  spelling matches machine-readable passport lines prior to
                  final group name-list ticketing.
                </span>
              </li>
            </ul>

            <nav
              aria-label="Related Umrah Packages and Visa Services"
              className="flex flex-wrap gap-2.5 border-t border-border pt-5"
            >
              <Link
                href="/umrah-packages"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                All Group &amp; Land-Only Umrah Packages
              </Link>
              <Link
                href="/umrah-visa"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Saudi Umrah Visa PKR Rates
              </Link>
              <Link
                href="/umrah-packages/from-lahore"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Umrah from Lahore (LHE)
              </Link>
              <Link
                href="/umrah-packages/from-karachi"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Umrah from Karachi (KHI)
              </Link>
              <Link
                href="/umrah-packages/from-islamabad"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Umrah from Islamabad (ISB)
              </Link>
              <Link
                href="/hotels/makkah"
                className="inline-flex min-h-9 items-center rounded-xl border border-border bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                Makkah Haram Hotels
              </Link>
              <Link
                href="/custom-umrah?preset=flights_only"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>Custom Flight &amp; Visa Builder</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </nav>
          </section>
        </HaramainSectionReveal>
      </div>
    </div>
  )
}
