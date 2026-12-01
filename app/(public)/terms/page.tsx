import type { Metadata } from "next"
import Link from "next/link"
import { Scale } from "lucide-react"
import {
  LegalDocumentShell,
  type LegalKeyFact,
  type LegalSectionAnchor,
} from "@/components/seo/legal-document-shell"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { toTelHref } from "@/lib/company-info"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { JsonLd, ORGANIZATION_JSONLD_ID } from "@/lib/seo/json-ld"
import { buildPublicMetadata, CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"

export const revalidate = 86400

// Spec 0025 §3 #18 (`57`c title, `151`c description, self-canonical `/terms`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/terms",
  title: "Terms of Service & Booking Conditions | Al Ramlah Travels",
  description:
    "Review official Al Ramlah Travels booking terms governing Saudi Umrah visa processing, custom pilgrimage quotes, group seats & Hajj 2027 registrations.",
})

const TERMS_SECTIONS: ReadonlyArray<LegalSectionAnchor> = [
  { id: "scope-of-services", label: "Scope of Agency Services" },
  { id: "visa-and-quotations", label: "Visa Tiers & Live Quotations" },
  { id: "routing-and-capacity", label: "Routing, Beds & Vehicle Rules" },
  { id: "passport-compliance", label: "Passport & KSA Compliance" },
  { id: "cancellation-rules", label: "Visas, Airlines & Refunds" },
  { id: "hajj-pre-registration", label: "Indicative Hajj 2027 Notice" },
  { id: "governing-law", label: "Governing Law & Jurisdiction" },
]

export default async function TermsPage() {
  const company = await getCachedCompanyInfo()
  const legalEntityName = company.legalEntityName || company.agencyName
  const primaryTelHref = toTelHref(company.primaryWhatsapp)

  const keyFacts: ReadonlyArray<LegalKeyFact> = [
    { term: "Volatile Service Pricing", detail: LIVE_RATE_CONFIRMATION_LABEL },
    {
      term: "Visa Duration Tiers",
      detail: "Auto-derived from KSA dates (up to 30 days vs. over 30 days)",
    },
    {
      term: "Makkah Entry Routing",
      detail: "King Abdulaziz International Airport, Jeddah (JED)",
    },
    {
      term: "Beds & Vehicle Seats",
      detail: "Adults + Children; Infants occupy 0 beds & 0 seats",
    },
    {
      term: "Passport Validity",
      detail: "Minimum 6 months beyond KSA arrival",
    },
    {
      term: "Settlement & Jurisdiction",
      detail: "100% PKR; competent courts at Lahore, Punjab",
    },
  ]

  const termsWebPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${CANONICAL_ORIGIN}/terms#webpage`,
    url: `${CANONICAL_ORIGIN}/terms`,
    name: "Terms of Service & Pilgrimage Booking Conditions",
    inLanguage: "en-PK",
    publisher: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
  }

  return (
    <>
      <JsonLd data={termsWebPageJsonLd} />

      <LegalDocumentShell
        currentPath="/terms"
        breadcrumbLabel="Terms of Service"
        title="Terms & Booking Conditions"
        subtitle="Official booking rules for Umrah visas, packages, flights, and Hajj 2027."
        sections={TERMS_SECTIONS}
        keyFactsTitle="At-a-Glance Booking Rules"
        keyFacts={keyFacts}
        legalEntityName={legalEntityName}
        officeAddress={company.officeAddress}
        supportEmail={company.supportEmail}
        primaryTelHref={primaryTelHref}
        hotlineDisplay={company.hotlineDisplay}
      >
        <section
          id="scope-of-services"
          className="flex scroll-mt-24 flex-col gap-3"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            1. Scope of Agency Services
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            {legalEntityName} coordinates Umrah visa processing, international
            return airfare, Makkah and Madinah hotel accommodations, Kingdom
            ground transport, guided historical Ziyarat excursions, and
            Indicative Hajj 2027 pre-registration advisory services subject to
            the regulations of the Government of Pakistan and the Kingdom of
            Saudi Arabia Ministry of Hajj &amp; Umrah.
          </p>
        </section>

        <section
          id="visa-and-quotations"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            2. Visa Tier Calculation, Live Quotations &amp; Payment Locking
          </h2>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">
                Server-Calculated Visa Tiers:
              </strong>{" "}
              Umrah visa duration tiers (
              <code className="font-mono text-xs text-primary">
                Short-Term &le;30 days
              </code>{" "}
              vs.{" "}
              <code className="font-mono text-xs text-primary">
                Long-Term &gt;30 days
              </code>
              ) are automatically calculated from your KSA arrival and departure
              dates.
            </li>
            <li>
              <strong className="text-foreground">
                Live Rate Confirmation:
              </strong>{" "}
              Only standalone <strong>Visa-Only</strong> bookings display an
              immediate fixed PKR rate. Whenever volatile services (Flights,
              Haramain Hotels, Ground Transport, or Ziyarat) are included, rates
              remain &ldquo;{LIVE_RATE_CONFIRMATION_LABEL}&rdquo; until an
              official numbered quotation is issued by our quoting desk and
              accepted with verified deposit payment within its stated{" "}
              <code className="font-mono text-xs text-primary">validUntil</code>{" "}
              window.
            </li>
            <li>
              <strong className="text-foreground">
                Seat &amp; Voucher Release:
              </strong>{" "}
              Submitting a web inquiry soft-registers your request without
              deducting confirmed aircraft inventory; official confirmation
              vouchers are issued strictly after quotation approval and verified
              deposit or full payment receipt.
            </li>
          </ul>
        </section>

        <section
          id="routing-and-capacity"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            3. Airport Routing, Bed &amp; Vehicle Capacity Rules
          </h2>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">Makkah Entry Routing:</strong>{" "}
              Makkah has no civilian airport; all itineraries commencing in
              Makkah route inbound flights into King Abdulaziz International
              Airport, Jeddah (
              <code className="font-mono text-xs text-primary">JED</code>) with
              onward ground transit to Makkah.
            </li>
            <li>
              <strong className="text-foreground">
                Passenger &amp; Infant Capacities:
              </strong>{" "}
              Hotel bed allocations and vehicle seat capacities count{" "}
              <strong>Adults + Children (2 to 11 yrs)</strong>.{" "}
              <strong>Infants (&lt;2 yrs)</strong> require a valid passport,
              Umrah visa, and airline lap-infant ticket, and occupy{" "}
              <strong className="tabular-nums">0</strong> hotel beds and{" "}
              <strong className="tabular-nums">0</strong> vehicle seats.
            </li>
          </ul>
        </section>

        <section
          id="passport-compliance"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            4. Passport Validity &amp; Saudi Immigration Compliance
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Pilgrims must hold a machine-readable passport valid for at least{" "}
            <strong className="tabular-nums">6 months</strong> beyond KSA entry
            (or through December 2027 for Hajj 2027 pre-registration), valid
            NADRA CNIC or B-Form, and required vaccination certificates. Visa
            issuance, border entry, and Rawdah or Nusuk permit slots remain at
            the sovereign discretion of Saudi authorities.
          </p>
        </section>

        <section
          id="cancellation-rules"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            5. Non-Refundable Visas, Airlines &amp; Cancellation Schedule
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Transmitted Saudi MOFA, Nusuk, or Masar visa fees and group block
            airline seats are <strong>100% non-refundable</strong>. Hotel and
            ground service cancellations, including strict non-refundable
            blackout rules during Ramadan, Last Ashra, and Hajj, are governed by
            our{" "}
            <Link
              href="/refund-policy"
              className="inline-flex min-h-6 items-center font-bold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Cancellation &amp; Refund Policy
            </Link>
            , which forms an integral part of these Terms.
          </p>
        </section>

        <section
          id="hajj-pre-registration"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            6. Indicative Hajj 2027 Pre-Registration Notice
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Published Hajj 2027 package tiers (Maktab A+, A, B, and C) represent
            non-binding indicative pre-registration estimates based on prior
            season benchmarks. Final Maktab allotments, flight schedules, SAR
            exchange adjustments, Qurbani and train tariffs, and binding package
            contracts take effect only upon official announcement by
            Pakistan&rsquo;s Ministry of Religious Affairs (MoRA) and Saudi
            Nusuk authorities.
          </p>
        </section>

        <section
          id="governing-law"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8"
        >
          <div className="flex items-center gap-2.5">
            <Scale
              className="size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              7. Governing Law, Lahore Jurisdiction &amp; Official Contact
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            These Terms of Service are governed by the laws of the{" "}
            <strong className="text-foreground">
              Islamic Republic of Pakistan
            </strong>
            , alongside our{" "}
            <Link
              href="/privacy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Privacy Policy &amp; Data Protection Notice
            </Link>{" "}
            and{" "}
            <Link
              href="/refund-policy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Booking Cancellation &amp; Refund Policy
            </Link>
            , and operational answers in our{" "}
            <Link
              href="/faq"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Frequently Asked Questions
            </Link>
            . The{" "}
            <strong className="text-foreground">
              competent courts at Lahore, Punjab
            </strong>{" "}
            shall exercise exclusive jurisdiction over any dispute arising out
            of or relating to bookings with {legalEntityName}.
          </p>

          <div
            tabIndex={0}
            className="overflow-x-auto rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Table className="text-left text-xs sm:text-sm">
              <TableCaption className="sr-only">
                Governing law, currency, and voucher release summary
              </TableCaption>
              <TableHeader className="bg-secondary/75">
                <TableRow className="border-border hover:bg-secondary/75">
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Clause
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Binding Condition
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-muted-foreground">
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Settlement Currency
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    100% Pakistani Rupees (PKR) via verified agency channels
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Exclusive Jurisdiction
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Competent courts at Lahore, Punjab, Pakistan
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-gold-border/70 bg-secondary/45 p-5 sm:p-6">
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="flex flex-col gap-0.5 sm:col-span-2">
                <dt className="font-semibold text-gold-text">Headquarters</dt>
                <dd className="font-medium text-foreground">
                  {legalEntityName}, {company.officeAddress}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-gold-text">Direct Desk</dt>
                <dd>
                  <a
                    href={primaryTelHref}
                    className="inline-flex min-h-7 items-center font-semibold text-primary tabular-nums underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    {company.hotlineDisplay}
                  </a>
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-gold-text">Email</dt>
                <dd>
                  <a
                    href={`mailto:${company.supportEmail}`}
                    className="inline-flex min-h-7 items-center font-semibold break-all text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    {company.supportEmail}
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </LegalDocumentShell>
    </>
  )
}
