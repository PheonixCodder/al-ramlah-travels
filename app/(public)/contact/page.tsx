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
  PlaneLanding,
  Route,
} from "lucide-react"
import {
  ContactSection,
  type AgencyContactInfo,
} from "@/components/public/contact-section"
import { PublicPageHeader } from "@/components/public/public-page-header"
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
import { BRAND_ARABIC_NAME, BRAND_GEO } from "@/lib/constants/brand"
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

const EMBEDDED_OFFICE_MAP_URL =
  "https://www.google.com/maps?cid=3550691218750626388&z=14&output=embed"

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

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <PublicPageHeader
          container="inline"
          breadcrumbs={[{ label: "Contact Lahore Desk", href: "/contact" }]}
          title="Contact Lahore Cantt Desk"
          description="Askari 10 walk-in consultations and global WhatsApp support for pilgrimage planning."
          arabicText={BRAND_ARABIC_NAME}
        />

        {/* Above-the-Fold 2-Column Direct Concierge Workbench */}
        <section
          aria-label="Direct concierge channels and inquiry workbench"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start"
        >
          {/* Left Column: Direct Channels Ledger + PKT Office Hours */}
          <div className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-7 lg:col-span-5">
            <div className="flex flex-col gap-1.5 border-b border-border pb-4">
              <h2 className="font-heading text-lg font-bold tracking-tight text-primary sm:text-xl">
                Direct Concierge Channels
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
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
                <address className="text-sm leading-relaxed font-medium text-foreground not-italic">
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
              <div className="flex items-center gap-2">
                <Clock
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <h2 className="font-heading text-lg font-bold tracking-tight text-primary">
                  Lahore Office Hours (PKT)
                </h2>
              </div>

              <ResponsiveDataTable
                caption="Al Ramlah Travels Askari 10 Lahore Cantt operating hours in Pakistan Standard Time"
                containerClassName="max-md:overflow-hidden rounded-xl border border-border"
                className="text-left text-xs md:text-xs"
              >
                <ResponsiveTableHeader className="bg-secondary">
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

        {/* Interactive Embedded Google Map & Askari 10 Arrival Showcase */}
        <section
          aria-labelledby="askari-map-heading"
          className="flex flex-col gap-6 border-t border-border pt-10"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex max-w-2xl flex-col gap-1.5">
              <h2
                id="askari-map-heading"
                className="font-heading text-xl font-bold tracking-tight text-primary sm:text-2xl"
              >
                Visit Our Askari 10, Lahore Cantt Office
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Located minutes from Allama Iqbal International Airport (LHE) in
                Sector C, Askari 10, our walk-in desk handles passport intake,
                printed travel dossiers, and family hotel reviews in person.
              </p>
            </div>

            <a
              href={safeMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:border-gold-border hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none sm:self-auto"
            >
              <Navigation
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>Open Directions in Google Maps</span>
              <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            {/* Embedded Interactive Google Map Card */}
            <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <MapPin
                    className="size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>
                    Office No. 38, Street 1, Sector C, Askari 10, Lahore Cantt
                  </span>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {BRAND_GEO.latitude.toFixed(5)}° N,{" "}
                  {BRAND_GEO.longitude.toFixed(5)}° E
                </span>
              </div>

              <div className="relative min-h-72 w-full flex-1 overflow-hidden bg-background sm:min-h-80 lg:min-h-[340px]">
                {/* Architectural Askari 10 - Airport Road - L-20 Corridor Map Backdrop (visible while tiles paint or if outbound maps are blocked) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0 select-none"
                >
                  <svg
                    viewBox="0 0 720 380"
                    preserveAspectRatio="xMidYMid slice"
                    role="img"
                    aria-label="Askari 10 Sector C, Airport Road, Ring Road L-20, and Allama Iqbal Airport architectural corridor map"
                    className="h-full w-full"
                  >
                    <rect
                      x="0"
                      y="0"
                      width="720"
                      height="380"
                      fill="var(--background)"
                    />

                    {/* Subtle Cartographic Grid Extending Edge-to-Edge */}
                    <g
                      stroke="var(--border)"
                      strokeOpacity="0.45"
                      strokeWidth="1"
                    >
                      <line x1="0" y1="95" x2="720" y2="95" />
                      <line x1="0" y1="190" x2="720" y2="190" />
                      <line x1="0" y1="285" x2="720" y2="285" />
                      <line x1="120" y1="0" x2="120" y2="380" />
                      <line x1="360" y1="0" x2="360" y2="380" />
                      <line x1="600" y1="0" x2="600" y2="380" />
                    </g>

                    {/* Airport Apron & Runway Zone (West, kept within safe phone crop x>=105) */}
                    <rect
                      x="40"
                      y="24"
                      width="190"
                      height="332"
                      rx="14"
                      fill="var(--secondary)"
                      stroke="var(--border)"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="118"
                      y="44"
                      width="20"
                      height="236"
                      rx="4"
                      fill="var(--card)"
                      stroke="var(--border)"
                    />
                    <rect
                      x="156"
                      y="44"
                      width="26"
                      height="244"
                      rx="4"
                      fill="var(--card)"
                      stroke="var(--border)"
                    />
                    <line
                      x1="169"
                      y1="56"
                      x2="169"
                      y2="276"
                      stroke="var(--border)"
                      strokeWidth="1.5"
                      strokeDasharray="8 8"
                    />
                    <rect
                      x="104"
                      y="296"
                      width="136"
                      height="42"
                      rx="8"
                      fill="var(--card)"
                      stroke="var(--gold-border)"
                    />
                    <text
                      x="172"
                      y="315"
                      textAnchor="middle"
                      fill="var(--primary)"
                      fontSize="10.5"
                      fontWeight="700"
                    >
                      Allama Iqbal (LHE)
                    </text>
                    <text
                      x="172"
                      y="330"
                      textAnchor="middle"
                      fill="var(--gold-text)"
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      Terminal (~5 mins drive)
                    </text>

                    {/* Askari 10 Sector Grid (Center) */}
                    <rect
                      x="250"
                      y="28"
                      width="266"
                      height="252"
                      rx="12"
                      fill="var(--card)"
                      stroke="var(--border)"
                      strokeWidth="1.5"
                    />
                    {/* Askari Sector C Park */}
                    <rect
                      x="266"
                      y="94"
                      width="72"
                      height="50"
                      rx="6"
                      fill="var(--secondary)"
                      stroke="var(--border)"
                    />
                    <text
                      x="302"
                      y="123"
                      textAnchor="middle"
                      fill="var(--muted-foreground)"
                      fontSize="9"
                      fontWeight="600"
                    >
                      Sector C Park
                    </text>

                    {/* Internal Sector C & D Streets */}
                    <g stroke="var(--border)" strokeWidth="1.5">
                      <line x1="250" y1="74" x2="516" y2="74" />
                      <line x1="250" y1="168" x2="516" y2="168" />
                      <line x1="250" y1="210" x2="516" y2="210" />
                      <line x1="250" y1="248" x2="516" y2="248" />
                      <line x1="358" y1="28" x2="358" y2="280" />
                      <line x1="410" y1="28" x2="410" y2="280" />
                      <line x1="466" y1="28" x2="466" y2="280" />
                    </g>

                    {/* Sector Labels */}
                    <text
                      x="383"
                      y="54"
                      textAnchor="middle"
                      fill="var(--primary)"
                      fontSize="11"
                      fontWeight="700"
                    >
                      ASKARI 10, SECTOR C
                    </text>
                    <text
                      x="491"
                      y="138"
                      textAnchor="middle"
                      fill="var(--muted-foreground)"
                      fontSize="9"
                      fontWeight="600"
                    >
                      SEC D
                    </text>
                    <text
                      x="384"
                      y="161"
                      textAnchor="middle"
                      fill="var(--muted-foreground)"
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      Street 1
                    </text>

                    {/* Airport Road Arterial (South) */}
                    <path
                      d="M 240 326 L 348 326 Q 396 326 426 300 L 542 300"
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 240 326 L 348 326 Q 396 326 426 300 L 542 300"
                      fill="none"
                      stroke="var(--gold)"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                      strokeLinecap="round"
                    />
                    <text
                      x="340"
                      y="347"
                      textAnchor="middle"
                      fill="var(--primary)"
                      fontSize="11"
                      fontWeight="700"
                    >
                      Airport Road
                    </text>

                    {/* Lahore Ring Road (L-20) Corridor (East, kept within safe phone crop x<=612) */}
                    <line
                      x1="548"
                      y1="0"
                      x2="534"
                      y2="380"
                      stroke="var(--primary)"
                      strokeWidth="12"
                    />
                    <line
                      x1="548"
                      y1="0"
                      x2="534"
                      y2="380"
                      stroke="var(--gold)"
                      strokeWidth="1.5"
                      strokeDasharray="8 8"
                    />
                    <circle
                      cx="543"
                      cy="106"
                      r="17"
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="4"
                    />
                    <rect
                      x="492"
                      y="174"
                      width="118"
                      height="38"
                      rx="8"
                      fill="var(--card)"
                      stroke="var(--gold-border)"
                    />
                    <text
                      x="551"
                      y="191"
                      textAnchor="middle"
                      fill="var(--primary)"
                      fontSize="10"
                      fontWeight="700"
                    >
                      Ring Road (L-20)
                    </text>
                    <text
                      x="551"
                      y="204"
                      textAnchor="middle"
                      fill="var(--gold-text)"
                      fontSize="9"
                      fontWeight="600"
                    >
                      Askari 10 Exit
                    </text>

                    {/* Al Ramlah Travels HQ Pin (Office 38, Street 1, Sector C) */}
                    <g transform="translate(358, 168)">
                      <circle
                        cx="0"
                        cy="0"
                        r="22"
                        fill="var(--gold)"
                        fillOpacity="0.22"
                      />
                      <circle
                        cx="0"
                        cy="0"
                        r="10"
                        fill="var(--primary)"
                        stroke="var(--gold)"
                        strokeWidth="2.5"
                      />
                      <rect
                        x="-92"
                        y="-52"
                        width="184"
                        height="34"
                        rx="8"
                        fill="var(--primary)"
                        stroke="var(--gold)"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="-37"
                        textAnchor="middle"
                        fill="var(--primary-foreground)"
                        fontSize="10.5"
                        fontWeight="700"
                      >
                        Al Ramlah Travels HQ
                      </text>
                      <text
                        x="0"
                        y="-25"
                        textAnchor="middle"
                        fill="var(--gold)"
                        fontSize="9"
                        fontWeight="600"
                      >
                        Office 38, Street 1, Sector C
                      </text>
                    </g>
                  </svg>
                </div>

                <iframe
                  src={EMBEDDED_OFFICE_MAP_URL}
                  title="Al Ramlah Travels Office Map - Office 38, Street 1, Sector C, Askari 10, Lahore Cantt"
                  loading="eager"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="absolute inset-0 z-10 h-full w-full border-0 bg-transparent"
                />
              </div>
            </div>

            {/* 3 Concise Arrival & Landmark Rows */}
            <div className="flex min-w-0 flex-col justify-between gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs lg:col-span-5">
              <div className="divide-y divide-border">
                <div className="flex items-start gap-3 pb-4">
                  <PlaneLanding
                    className="mt-0.5 size-5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-bold text-foreground">
                      ~5 Mins from Allama Iqbal Int&apos;l Airport (LHE)
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Exit the terminal onto Airport Road toward Askari 10,
                      enter Sector C, and proceed to Street 1, Office No. 38.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 py-4">
                  <Route
                    className="mt-0.5 size-5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-bold text-foreground">
                      Lahore Ring Road (L-20) Askari 10 Exit
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      From DHA, Gulberg, or Bahria Town, take the Ring Road
                      Airport and Askari 10 interchange exit straight onto
                      Airport Road.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-4">
                  <Clock
                    className="mt-0.5 size-5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-bold text-foreground">
                      Passport Drop-Off &amp; Family Consultation Hours
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Walk in Monday to Saturday (09:00 AM to 08:00 PM PKT) with
                      your original CNIC or driving license for Askari 10 gate
                      entry; message us on WhatsApp ahead to notify reception.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-sm font-semibold">
                <Link
                  href="/umrah-packages/from-lahore"
                  className="inline-flex min-h-7 items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <span>Explore Lahore (LHE) Umrah Packages</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex min-h-7 items-center gap-1.5 text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <span>View full licensing &amp; pilgrim safety</span>
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Footer-Adjacent Service Directory */}
        <nav
          aria-label="Pilgrimage services and support directory"
          className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 text-sm font-semibold"
        >
          <span className="text-muted-foreground">
            Ready to compare fixed departures or visa rates?
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link
              href="/umrah-packages"
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Group Umrah Packages
            </Link>
            <Link
              href="/umrah-visa"
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Saudi Umrah Visa PKR Rates
            </Link>
            <Link
              href="/hajj-2027"
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Hajj 2027 Pre-Registration
            </Link>
            <Link
              href="/faq"
              className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Pilgrimage FAQs
            </Link>
          </div>
        </nav>
      </div>
    </div>
  )
}
