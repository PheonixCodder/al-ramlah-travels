import * as React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, MapPin, Phone } from "lucide-react"
import { PublicBreadcrumbs } from "@/components/layout/breadcrumbs"
import { ArabicText } from "@/components/public/arabic-text"
import { toWaMeUrl } from "@/components/public/public-utils"
import { TrustEeatCredentials } from "@/components/seo/trust-eeat-credentials"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatPkPhoneDisplay, toTelHref } from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import {
  buildTravelAgencyJsonLd,
  JsonLd,
  ORGANIZATION_JSONLD_ID,
} from "@/lib/seo/json-ld"
import { buildPublicMetadata, CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"

export const revalidate = 86400

// Spec 0025 §3 #14 (`57`c title, `154`c description, self-canonical `/about`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/about",
  title: "About Our Askari 10 Lahore Cantt Desk | Al Ramlah Travels",
  description:
    "Meet Al Ramlah Travels at Sector C, Askari 10, Lahore Cantt: dedicated Haramain pilgrimage specialists serving Pakistani families and global diaspora now.",
})

const SERVICE_STANDARDS = [
  {
    pillar: "Saudi Umrah Visa & Nusuk Masar",
    standard:
      "Automated <=30-day Short-Term vs 31 to 90-day Long-Term KSA stay calculation with mandatory medical insurance.",
    benefit:
      "Eliminates manual tier guesswork and ensures 100% KSA border compliance.",
    href: "/umrah-visa",
    linkText: "Saudi Visa Guide",
  },
  {
    pillar: "Fixed-Departure PKR Group Batches",
    standard:
      "Published Sharing, Quad, Triple, and Double PKR room rates from LHE, KHI, and ISB (0-price tiers marked On Request).",
    benefit:
      "Transparent family budgeting with real-time remaining seat visibility.",
    href: "/umrah-packages",
    linkText: "Group Packages",
  },
  {
    pillar: "Haramain Courtyard Hospitality",
    standard:
      "Verified meter distances across 0 to 50m Makkah Clock Tower/Ajyad suites and Madinah Markaziyah Gate 25 hotels.",
    benefit:
      "Protects elderly and wheelchair-using parents from steep climbs or long bus waits.",
    href: "/hotels/makkah",
    linkText: "Makkah Hotels",
  },
  {
    pillar: "Jeddah, Madinah & Intercity Fleet",
    standard:
      "Automatic JED entry lock for Makkah-first trips, open-jaw MED returns, and private Sedan/GMC/HiAce capacity matching.",
    benefit:
      "Zero stranded luggage at KSA terminals; infants (<2 yrs) count as 0 beds and 0 seats.",
    href: "/ziyarat",
    linkText: "Fleet & Ziyarat",
  },
  {
    pillar: "Hajj 2027 Advisory Roster",
    standard:
      "Zero-fee indicative pre-registration across Maktab A+, A, B, and C pending official Saudi Nusuk & Pakistan MoRA quotas.",
    benefit:
      "Early document readiness for resident Pakistani and UK/US/CA/UAE diaspora families.",
    href: "/hajj-2027",
    linkText: "Hajj 2027 Guide",
  },
] as const

export default async function AboutPage() {
  const company = await getCachedCompanyInfo()
  const primaryDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)
  const primaryTelHref = toTelHref(company.primaryWhatsapp)
  const waHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels! I would like to learn more about your Lahore Cantt pilgrimage concierge services."
  )

  const aboutPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${CANONICAL_ORIGIN}/about#webpage`,
    url: `${CANONICAL_ORIGIN}/about`,
    name: "About Al Ramlah Travels: Haramain Pilgrimage Specialists in Lahore",
    description:
      "Dedicated Haramain Umrah, Saudi e-visa, hotel, transport, and Hajj 2027 pilgrimage specialists headquartered in Sector C, Askari 10, Lahore Cantt, Pakistan.",
    inLanguage: "en-PK",
    about: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
    mainEntity: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <JsonLd data={[aboutPageJsonLd, buildTravelAgencyJsonLd(company)]} />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-border pb-6">
          <PublicBreadcrumbs
            items={[{ label: "About Al Ramlah Travels", href: "/about" }]}
          />

          <header className="flex flex-col gap-2">
            <ArabicText className="text-lg font-semibold text-gold-text">
              {BRAND_ARABIC_NAME}
            </ArabicText>
            <h1 className="font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
              About Al Ramlah Travels
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Haramain pilgrimage specialists serving Pakistani and global
              diaspora families from Lahore Cantt.
            </p>
          </header>
        </div>

        {/* 2-Column Editorial Narrative & Agency Fact Sheet */}
        <section
          aria-label="Agency background and headquarters fact sheet"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
        >
          {/* Left Column: Cohesive Editorial Narrative */}
          <div className="flex min-w-0 flex-col gap-6 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8 lg:col-span-7">
            <section
              aria-labelledby="lahore-cantt-heading"
              className="flex flex-col gap-3"
            >
              <h2
                id="lahore-cantt-heading"
                className="font-display text-xl font-bold tracking-tight text-primary sm:text-2xl"
              >
                Why We Operate from Askari 10, Lahore Cantt
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Sacred travel demands personal accountability before departure
                and responsive support once your family lands in Jeddah (JED) or
                Madinah (MED). Operating from{" "}
                <strong className="text-foreground">
                  {company.officeAddress}
                </strong>{" "}
                (approximately five minutes from Allama Iqbal International
                Airport, LHE), our desk gives Lahore families walk-in passport
                drop-off, face-to-face hotel map review with senior ticketing
                directors, and local printed travel dossier collection.
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                For pilgrims departing from{" "}
                <Link
                  href="/umrah-packages/from-karachi"
                  className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  Karachi (KHI)
                </Link>
                ,{" "}
                <Link
                  href="/umrah-packages/from-islamabad"
                  className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  Islamabad (ISB)
                </Link>
                , Multan, Sialkot, and Faisalabad, our digital e-visa and
                QR-verified confirmation voucher workflows deliver the same
                accountability without intercity courier delays.
              </p>
            </section>

            <section
              aria-labelledby="diaspora-coordination-heading"
              className="flex flex-col gap-3 border-t border-border pt-6"
            >
              <h2
                id="diaspora-coordination-heading"
                className="font-display text-xl font-bold tracking-tight text-primary sm:text-2xl"
              >
                Synchronizing Pakistan &amp; Overseas Diaspora Families
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Overseas Pakistani sons and daughters in the United Kingdom,
                United States, Canada, and the Gulf frequently coordinate Umrah
                or Hajj journeys alongside elderly parents in Pakistan. Our
                concierge desk aligns dual-origin arrivals into Jeddah or
                Madinah so the whole family checks into the same Haramain
                courtyard suites (including{" "}
                <Link
                  href="/hotels/madinah"
                  className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  Madinah Ladies Gate 25
                </Link>{" "}
                hotels) and rides together in a private GMC Yukon or HiAce
                transfer.
              </p>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-muted-foreground">
                <li>
                  <strong className="text-foreground">
                    24-Hour Quote Turnaround:
                  </strong>{" "}
                  Every custom inquiry receives an itemized PKR worksheet within
                  one business day.
                </li>
                <li>
                  <strong className="text-foreground">
                    Elderly &amp; Mobility Priority:
                  </strong>{" "}
                  Honest incline advisories and flat courtyard routing before
                  room reservation.
                </li>
                <li>
                  <strong className="text-foreground">
                    Direct WhatsApp Concierge:
                  </strong>{" "}
                  Continuous support on{" "}
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-6 items-center font-mono font-semibold text-primary tabular-nums underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    {primaryDisplay}
                  </a>{" "}
                  from planning until your return flight lands home.
                </li>
              </ul>
            </section>
          </div>

          {/* Right Column: Sticky Agency Fact Sheet & Direct Actions */}
          <aside
            aria-label="Agency fact sheet and direct actions"
            className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-7 lg:sticky lg:top-24 lg:col-span-5"
          >
            <div className="border-b border-border pb-3">
              <h2 className="text-lg font-bold tracking-tight text-primary">
                Agency Fact Sheet
              </h2>
            </div>

            <dl className="divide-y divide-border text-sm">
              <div className="flex flex-col gap-1 pb-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Legal Entity
                </dt>
                <dd className="font-semibold text-foreground">
                  {company.legalEntityName}
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Lahore Headquarters
                </dt>
                <dd>
                  <address className="leading-relaxed font-medium text-foreground not-italic">
                    {company.officeAddress}
                  </address>
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Primary Gateways
                </dt>
                <dd className="leading-relaxed text-muted-foreground">
                  Lahore (LHE), Karachi (KHI), Islamabad (ISB), Multan, Sialkot
                </dd>
              </div>

              <div className="flex flex-col gap-1 pt-3.5">
                <dt className="text-xs font-semibold text-gold-text">
                  Direct Concierge Line
                </dt>
                <dd>
                  <a
                    href={primaryTelHref}
                    className="inline-flex min-h-7 items-center gap-2 font-mono text-sm font-bold text-primary tabular-nums transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    <Phone
                      className="size-3.5 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <span>{primaryDisplay}</span>
                  </a>
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-2.5 border-t border-border pt-5">
              <Link
                href="/custom-umrah"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <span>Design Custom Umrah Plan</span>
                <ArrowRight
                  className="size-4 shrink-0 text-gold"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-5 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-gold-border hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                <MapPin
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Visit Lahore Cantt Desk</span>
              </Link>
            </div>
          </aside>
        </section>

        {/* Operational Service Standards Table */}
        <section
          aria-labelledby="service-standards-heading"
          className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8"
        >
          <div className="flex flex-col gap-1.5">
            <h2
              id="service-standards-heading"
              className="font-display text-xl font-bold tracking-tight text-primary sm:text-2xl"
            >
              Operational Service Standards &amp; Pricing Commitments
            </h2>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Every web inquiry and staff quotation follows domain rules built
              to prevent hidden surcharges, misrouted airport transfers, and
              mismatched hotel room capacities.
            </p>
          </div>

          <div
            tabIndex={0}
            className="overflow-x-auto rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Table className="text-left text-xs sm:text-sm">
              <TableCaption className="sr-only">
                Al Ramlah Travels operational service standards across visas,
                group packages, Haramain hotels, transport, and Hajj 2027
              </TableCaption>
              <TableHeader className="bg-secondary/75">
                <TableRow className="border-border hover:bg-secondary/75">
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-semibold whitespace-normal text-primary"
                  >
                    Service Pillar
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-semibold whitespace-normal text-primary"
                  >
                    Enforced Operational Standard
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-semibold whitespace-normal text-primary"
                  >
                    Pilgrim Protection
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-semibold whitespace-normal text-primary"
                  >
                    Reference
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-muted-foreground tabular-nums">
                {SERVICE_STANDARDS.map((row) => (
                  <TableRow
                    key={row.pillar}
                    className="border-border align-top hover:bg-secondary/35"
                  >
                    <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                      {row.pillar}
                    </TableCell>
                    <TableCell className="px-4 py-3 leading-relaxed whitespace-normal">
                      {row.standard}
                    </TableCell>
                    <TableCell className="px-4 py-3 leading-relaxed whitespace-normal">
                      {row.benefit}
                    </TableCell>
                    <TableCell className="px-4 py-3 whitespace-normal">
                      <Link
                        href={row.href}
                        className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                      >
                        {row.linkText}
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        {/* Truthful E-E-A-T Credentials & Pilgrim Verification Checklist (`OD-10`) */}
        <TrustEeatCredentials company={company} />

        {/* Light Cross-Hub Links */}
        <nav
          aria-label="Explore gateways and pilgrimage guides"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-border pt-6 text-xs font-semibold sm:text-sm"
        >
          <Link
            href="/umrah-packages/from-lahore"
            className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
          >
            Umrah from Lahore (LHE)
          </Link>
          <Link
            href="/umrah-packages/from-karachi"
            className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
          >
            Umrah from Karachi (KHI)
          </Link>
          <Link
            href="/umrah-packages/from-islamabad"
            className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
          >
            Umrah from Islamabad (ISB)
          </Link>
          <Link
            href="/faq"
            className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
          >
            Pilgrimage FAQs
          </Link>
          <Link
            href="/terms"
            className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
          >
            Booking Terms
          </Link>
        </nav>
      </div>
    </div>
  )
}
