import * as React from "react"
import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
} from "lucide-react"
import { PublicBreadcrumbs } from "@/components/layout/breadcrumbs"
import {
  ContactSection,
  type AgencyContactInfo,
} from "@/components/public/contact-section"
import { toWaMeUrl } from "@/components/public/public-utils"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
} from "@/lib/company-info"
import {
  buildTravelAgencyJsonLd,
  JsonLd,
  ORGANIZATION_JSONLD_ID,
} from "@/lib/seo/json-ld"
import { buildPublicMetadata, CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"

export const revalidate = 86400

// Spec 0025 §3 #15 (`57`c title, `153`c description, self-canonical `/contact`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/contact",
  title: "Contact Lahore Cantt Umrah Desk & Map | Al Ramlah Travels",
  description:
    "Visit Al Ramlah Travels at Office 38, Street 1, Sector C, Askari 10, Lahore Cantt or call +92 327 4029701 on WhatsApp for Umrah, visa & Hajj 2027 quotes.",
})

const OFFICE_SCHEDULE_ROWS = [
  {
    days: "Monday to Thursday & Saturday",
    hoursPkt: "09:00 AM to 08:00 PM PKT",
    services:
      "Walk-in consultations, passport & visa intake, custom Umrah quoting, and group reservations.",
  },
  {
    days: "Friday (Jummah Schedule)",
    hoursPkt: "09:00 AM to 12:45 PM & 02:15 PM to 08:00 PM PKT",
    services:
      "Full concierge desk operations before and after Jummah congregational prayer break.",
  },
  {
    days: "Sunday & Public Holidays",
    hoursPkt: "By Prior Appointment (24/7 Active Pilgrim WhatsApp)",
    services:
      "Scheduled executive family meetings; active KSA in-kingdom travellers receive round-the-clock WhatsApp support.",
  },
] as const

export default async function ContactPage() {
  const company = await getCachedCompanyInfo()
  const primaryDisplay = formatPkPhoneDisplay(company.primaryWhatsapp)
  const secondaryDisplay = company.secondaryPhone
    ? formatPkPhoneDisplay(company.secondaryPhone)
    : null
  const primaryTelHref = toTelHref(company.primaryWhatsapp)
  const secondaryTelHref = company.secondaryPhone
    ? toTelHref(company.secondaryPhone)
    : null
  const primaryWaHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels! I would like to connect with your Askari 10 Lahore Cantt concierge desk."
  )
  const safeMapsUrl =
    company.mapsEmbedUrl && company.mapsEmbedUrl.startsWith("https://")
      ? company.mapsEmbedUrl
      : DEFAULT_COMPANY_INFO.mapsEmbedUrl

  const contactSettings: AgencyContactInfo = {
    agencyName: company.agencyName,
    tagline: company.tagline,
    primaryWhatsapp: primaryDisplay,
    secondaryPhone: secondaryDisplay,
    supportEmail: company.supportEmail,
    officeAddress: company.officeAddress,
    workingHours: company.workingHours,
    mapsEmbedUrl: safeMapsUrl,
    dtsLicense: company.dtsLicense,
    moraLicense: company.moraLicense,
    iataCode: company.iataCode,
    ntnNumber: company.ntnNumber,
  }

  const contactPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${CANONICAL_ORIGIN}/contact#webpage`,
    url: `${CANONICAL_ORIGIN}/contact`,
    name: "Contact Lahore Cantt Desk",
    description:
      "Official Askari 10, Airport Road, Lahore Cantt headquarters address, international phone and WhatsApp lines, PKT office hours, directions from LHE Airport, and inquiry desk for Al Ramlah Travels.",
    inLanguage: "en-PK",
    mainEntity: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <JsonLd data={[contactPageJsonLd, buildTravelAgencyJsonLd(company)]} />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-border pb-6">
          <PublicBreadcrumbs
            items={[{ label: "Contact Lahore Desk", href: "/contact" }]}
          />

          <header className="flex flex-col gap-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-primary sm:text-4xl">
              Contact Lahore Cantt Desk
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Askari 10 walk-in consultations and global WhatsApp support for
              pilgrimage planning.
            </p>
          </header>
        </div>

        {/* Above-the-Fold 2-Column Direct Concierge Workbench */}
        <section
          aria-label="Direct concierge channels and inquiry workbench"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
        >
          {/* Left Column: Direct Channels Ledger + PKT Office Hours */}
          <div className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-7 lg:col-span-5">
            <div className="flex flex-col gap-1.5 border-b border-border pb-4">
              <h2 className="text-lg font-bold tracking-tight text-primary">
                Direct Concierge Channels
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Visit{" "}
                <strong className="text-foreground">
                  {company.legalEntityName}
                </strong>{" "}
                at{" "}
                <strong className="text-foreground">
                  {company.officeAddress}
                </strong>{" "}
                for walk-in consultations, or reach our travel directors from
                Pakistan, the UK, North America, and the Gulf.
              </p>
            </div>

            <div className="divide-y divide-border">
              {/* 1. Primary WhatsApp & Hotline */}
              <div className="flex flex-col gap-3 pb-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-gold-text">
                  <MessageCircle
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Primary WhatsApp &amp; Hotline</span>
                </div>

                <a
                  href={primaryWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-wa-surface="contact_page_primary"
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                >
                  <MessageCircle
                    className="size-4 shrink-0 text-gold"
                    aria-hidden="true"
                  />
                  <span>Chat on WhatsApp Now</span>
                  <ExternalLink
                    className="size-3.5 shrink-0 text-gold"
                    aria-hidden="true"
                  />
                </a>

                <a
                  href={primaryTelHref}
                  className="inline-flex min-h-7 items-center gap-2 self-start font-mono text-sm font-bold text-primary tabular-nums transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{primaryDisplay}</span>
                </a>
              </div>

              {/* 2. Reservations Line */}
              {secondaryDisplay && secondaryTelHref ? (
                <div className="flex flex-col gap-1.5 py-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-gold-text">
                    <Phone className="size-4 shrink-0" aria-hidden="true" />
                    <span>Reservations Line</span>
                  </div>
                  <a
                    href={secondaryTelHref}
                    className="inline-flex min-h-7 items-center self-start font-mono text-sm font-bold text-primary tabular-nums transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    {secondaryDisplay}
                  </a>
                  <p className="text-xs text-muted-foreground">
                    Direct international dialing supported
                  </p>
                </div>
              ) : null}

              {/* 3. Official Email Desk */}
              <div className="flex flex-col gap-1.5 py-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-gold-text">
                  <Mail className="size-4 shrink-0" aria-hidden="true" />
                  <span>Official Email Desk</span>
                </div>
                <a
                  href={`mailto:${company.supportEmail}`}
                  className="inline-flex min-h-7 items-center self-start text-sm font-bold break-all text-primary transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  {company.supportEmail}
                </a>
                <p className="text-xs text-muted-foreground">
                  Written reply within 24 hours
                </p>
              </div>

              {/* 4. Physical HQ */}
              <div className="flex flex-col gap-2 pt-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-gold-text">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  <span>Physical HQ (Askari 10, Lahore Cantt)</span>
                </div>
                <address className="text-xs leading-relaxed font-medium text-foreground not-italic sm:text-sm">
                  {company.officeAddress}
                </address>
                <a
                  href={safeMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-7 items-center gap-1.5 self-start text-xs font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Lahore Office Hours (PKT) */}
            <div className="flex flex-col gap-3 border-t border-border pt-5">
              <div className="flex items-start gap-2">
                <Clock
                  className="mt-1 size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <h2 className="text-lg font-bold tracking-tight text-primary">
                  Lahore Office Hours (PKT)
                </h2>
              </div>

              <ResponsiveDataTable
                caption="Al Ramlah Travels Askari 10 Lahore Cantt operating hours in Pakistan Standard Time"
                containerClassName="max-md:overflow-hidden rounded-xl border border-border"
                className="text-left text-xs md:text-xs"
              >
                <ResponsiveTableHeader className="bg-secondary/75">
                  <tr className="border-b border-border">
                    <ResponsiveTableHead className="font-semibold md:px-3 md:py-2.5">
                      Days
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="font-semibold md:px-3 md:py-2.5">
                      PKT Hours
                    </ResponsiveTableHead>
                    <ResponsiveTableHead className="font-semibold md:px-3 md:py-2.5">
                      Available Concierge Services
                    </ResponsiveTableHead>
                  </tr>
                </ResponsiveTableHeader>
                <ResponsiveTableBody className="text-muted-foreground tabular-nums">
                  {OFFICE_SCHEDULE_ROWS.map((row) => (
                    <ResponsiveTableRow key={row.days}>
                      <ResponsiveDataCell
                        isRowHeader
                        className="font-semibold text-foreground md:px-3 md:py-2.5 md:text-xs"
                      >
                        {row.days}
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="PKT Hours"
                        mobileLayout="stacked"
                        className="md:px-3 md:py-2.5 md:text-xs"
                        valueClassName="font-mono font-semibold text-primary tabular-nums"
                      >
                        {row.hoursPkt}
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Available Concierge Services"
                        mobileLayout="stacked"
                        className="md:px-3 md:py-2.5 md:text-xs"
                        valueClassName="text-muted-foreground"
                      >
                        {row.services}
                      </ResponsiveDataCell>
                    </ResponsiveTableRow>
                  ))}
                </ResponsiveTableBody>
              </ResponsiveDataTable>
            </div>
          </div>

          {/* Right Column: Direct Message Form Above the Fold */}
          <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-7">
            <ContactSection settings={contactSettings} variant="form-only" />
          </div>
        </section>

        {/* Below Workbench: Visiting Directions, Credentials & Cross-Hub Links */}
        <section
          aria-label="Visiting directions, agency credentials, and related links"
          className="flex flex-col gap-8 border-t border-border pt-10"
        >
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8">
            <div className="flex items-start gap-2.5">
              <Navigation
                className="mt-1 size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <h2 className="font-heading text-xl font-bold tracking-tight text-primary sm:text-2xl">
                Directions from LHE Airport &amp; Ring Road
              </h2>
            </div>

            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Our Sector C, Askari 10 office sits adjacent to Allama Iqbal
              International Airport, keeping pre-departure passport drop-off and
              document collection straightforward for Lahore and out-of-town
              families:
            </p>

            <ul className="grid grid-cols-1 gap-4 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground sm:text-sm md:grid-cols-3">
              <li className="flex flex-col gap-1">
                <strong className="font-semibold text-foreground">
                  Allama Iqbal International Airport (LHE, ~5 mins)
                </strong>
                <span>
                  Exit the terminal onto Airport Road towards Askari 10, enter
                  Sector C, and proceed to Street 1, Office No. 38.
                </span>
              </li>
              <li className="flex flex-col gap-1">
                <strong className="font-semibold text-foreground">
                  DHA, Gulberg, Bahria Town &amp; Lahore Ring Road (L-20)
                </strong>
                <span>
                  Take the Ring Road Airport and Askari 10 interchange exit
                  directly onto Airport Road.
                </span>
              </li>
              <li className="flex flex-col gap-1">
                <strong className="font-semibold text-foreground">
                  Cantt Security Gate Entry Tip
                </strong>
                <span>
                  Carry your original CNIC or driving license for routine Askari
                  10 gate verification; message our WhatsApp desk ahead so we
                  can pre-notify reception.
                </span>
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 text-xs font-semibold sm:text-sm">
              <Link
                href="/umrah-packages/from-lahore"
                className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                Explore Lahore (LHE) Umrah Packages
              </Link>
              <Link
                href="/about"
                className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                About Our Lahore Team
              </Link>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-card px-6 py-4 shadow-2xs">
            <Link
              href="/about"
              className="inline-flex min-h-7 items-center gap-2 text-sm font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              <span>View full licensing &amp; pilgrim safety commitments</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <nav
            aria-label="Pilgrimage services and support directory"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-border pt-6 text-xs font-semibold sm:text-sm"
          >
            <Link
              href="/umrah-packages"
              className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Group Umrah Packages
            </Link>
            <Link
              href="/umrah-visa"
              className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Saudi Umrah Visa PKR Rates
            </Link>
            <Link
              href="/hajj-2027"
              className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Hajj 2027 Pre-Registration
            </Link>
            <Link
              href="/faq"
              className="inline-flex min-h-6 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Pilgrimage FAQs
            </Link>
          </nav>
        </section>
      </div>
    </div>
  )
}
