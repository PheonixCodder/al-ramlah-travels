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
  { id: "acceptance-and-scope", label: "Acceptance & Agency Scope" },
  { id: "live-inventory-and-quotes", label: "Live Inventory & Quotations" },
  { id: "payments-and-settlement", label: "Verified PKR Payments" },
  { id: "routing-and-capacity", label: "Routing, Beds & Vehicle Rules" },
  {
    id: "travel-documents-and-border",
    label: "Passports & Sovereign Discretion",
  },
  { id: "dossier-security", label: "Dossier Reference & Link Security" },
  {
    id: "cancellations-and-hajj",
    label: "Cancellations, Disputes & Hajj 2027",
  },
  { id: "limitation-of-liability", label: "Limitation of Liability" },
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
      detail: "Minimum 6 months beyond KSA arrival (Dec 2027 for Hajj)",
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
          id="acceptance-and-scope"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            1. Acceptance of Terms &amp; Scope of Agency Services
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Submitting a web inquiry, approving a numbered{" "}
            <code className="font-mono text-xs text-primary">ART-...</code>{" "}
            quotation, or remitting a Pakistani Rupee (PKR) deposit constitutes
            binding acceptance of these Terms with {legalEntityName}. We
            coordinate Saudi Umrah e-visa processing, international return
            flights, Makkah and Madinah hotel stays, Kingdom ground transfers,
            guided historical Ziyarat excursions, and Indicative Hajj 2027
            pre-registration services subject to the regulations of the
            Government of Pakistan and the Kingdom of Saudi Arabia Ministry of
            Hajj &amp; Umrah.
          </p>
        </section>

        <section
          id="live-inventory-and-quotes"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            2. Live Inventory, Visa Tier Calculation, Quotations &amp;
            Error-Fare Right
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
              ) are automatically derived from your KSA arrival and departure
              dates.
            </li>
            <li>
              <strong className="text-foreground">
                Live Rate Confirmation:
              </strong>{" "}
              Only standalone <strong>Visa-Only</strong> bookings, published{" "}
              <strong>Umrah Packages</strong>, and{" "}
              <strong>Group Air Tickets</strong> with active retail tariffs
              display an immediate fixed PKR rate. Whenever custom volatile
              services (Flights, Haramain Hotels, Ground Transport, or Ziyarat)
              are configured in the Custom Journey Builder, rates remain &ldquo;
              {LIVE_RATE_CONFIRMATION_LABEL}&rdquo; until an official numbered
              quotation is issued by our quoting desk, and inventory locks only
              upon verified deposit or payment within its stated{" "}
              <code className="font-mono text-xs text-primary">validUntil</code>{" "}
              window and formal e-ticket or hotel voucher issuance.
            </li>
            <li>
              <strong className="text-foreground">
                Manifest Pricing Glitches &amp; Fraud Protection:
              </strong>{" "}
              {legalEntityName} reserves the right to cancel or void any
              unissued or erroneous reservation resulting from manifest supplier
              API or tariff glitches, expired{" "}
              <code className="font-mono text-xs text-primary">validUntil</code>{" "}
              windows, or suspected fraudulent activity, with a 100% refund of
              any unremitted PKR funds received.
            </li>
          </ul>
        </section>

        <section
          id="payments-and-settlement"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            3. Verified PKR Payments, Billing &amp; Voucher Release
          </h2>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">
                100% PKR Verified Settlement:
              </strong>{" "}
              All quotations and invoices settle{" "}
              <strong className="text-foreground">
                100% in Pakistani Rupees (PKR)
              </strong>{" "}
              through verified corporate bank transfers, Raast interbank
              transfers, international remittances, or in-person settlement at
              our Askari 10, Lahore Cantt headquarters.
            </li>
            <li>
              <strong className="text-foreground">
                Inventory Holds &amp; Confirmation Vouchers:
              </strong>{" "}
              Submitting a soft web inquiry does not deduct confirmed aircraft
              seats. Official confirmation vouchers at{" "}
              <code className="font-mono text-xs text-primary">
                /voucher/[token]
              </code>{" "}
              become available strictly after{" "}
              <code className="font-mono text-xs text-primary">approved</code>{" "}
              booking status and verified deposit or full payment receipt.
            </li>
          </ul>
        </section>

        <section
          id="routing-and-capacity"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            4. Airport Routing, Bed &amp; Vehicle Capacity Rules
          </h2>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">Makkah Entry Routing:</strong>{" "}
              Makkah has no civilian airport; all itineraries commencing in
              Makkah lock inbound flights into King Abdulaziz International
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
              Umrah visa, and airline lap-infant air ticket, while occupying{" "}
              <strong className="tabular-nums">0</strong> hotel beds and{" "}
              <strong className="tabular-nums">0</strong> vehicle seats.
            </li>
          </ul>
        </section>

        <section
          id="travel-documents-and-border"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            5. Travel Documentation, MRP Name Accuracy &amp; Sovereign Border
            Discretion
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Passenger names must match machine-readable passports (valid for at
            least <strong className="tabular-nums">6 months</strong> beyond KSA
            entry, or through December 2027 for Hajj 2027 pre-registration) and
            NADRA CNIC or B-Form records character-for-character, alongside
            mandatory Meningitis ACWY-135 and Polio vaccination certificates and
            Saudi Visa Bio biometric enrollment. Visa issuance, FIA departure
            clearance, KSA immigration entry, and Nusuk or Rawdah permit slots
            remain at the sovereign discretion of Pakistani and Saudi
            authorities.
          </p>
        </section>

        <section
          id="dossier-security"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            6. Dossier Reference &amp; Signed Link Security
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Lead applicants are responsible for safeguarding their{" "}
            <code className="font-mono text-xs text-primary">ART-...</code>{" "}
            reference code, registered E.164 phone verification credentials, and
            private signed{" "}
            <code className="font-mono text-xs text-primary">
              /documents/[token]
            </code>{" "}
            and{" "}
            <code className="font-mono text-xs text-primary">
              /voucher/[token]
            </code>{" "}
            access links against unauthorized sharing.
          </p>
        </section>

        <section
          id="cancellations-and-hajj"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            7. Cancellations, Refunds, Chargebacks &amp; Indicative Hajj 2027
            Notice
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Transmitted Saudi MOFA, Nusuk, or Masar visa fees and group block
            airline seats are <strong>100% non-refundable</strong>. Hotel and
            ground service cancellations, airline fee waivers, exact PKR
            deduction math, and bank dispute procedures are governed by our{" "}
            <Link
              href="/refund-policy"
              className="inline-flex min-h-6 items-center font-bold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Refund Policy
            </Link>
            ,{" "}
            <Link
              href="/cancellation-charges"
              className="inline-flex min-h-6 items-center font-bold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Cancellation Charges
            </Link>
            , and{" "}
            <Link
              href="/chargeback-policy"
              className="inline-flex min-h-6 items-center font-bold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Payment Dispute &amp; Chargeback Policy
            </Link>
            , which form an integral part of these Terms.
          </p>
          <p className="max-w-[68ch] text-muted-foreground">
            <strong className="text-foreground">
              Indicative Hajj 2027 Pre-Registration Notice:
            </strong>{" "}
            Published Hajj 2027 package tiers (Maktab A+, A, B, and C) represent
            non-binding indicative pre-registration benchmarks based on prior
            season allotments. Final Maktab quotas, flight schedules, SAR
            exchange adjustments, Qurbani and train tariffs, and binding package
            contracts take effect only upon official announcement by
            Pakistan&rsquo;s Ministry of Religious Affairs (MoRA) and Saudi
            Nusuk authorities.
          </p>
        </section>

        <section
          id="limitation-of-liability"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            8. Limitation of Liability (Intermediary &amp; Principal Suppliers)
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            {legalEntityName} acts as an authorized booking coordinator
            arranging travel services provided by independent principal
            suppliers, including IATA airlines, Makkah and Madinah hotels,
            licensed Saudi transport companies, Haramain High-Speed Rail, and
            official ministry portals. While our Lahore and KSA support desks
            actively assist pilgrims during operational disruptions,{" "}
            {legalEntityName} is not liable for airline schedule changes, flight
            delays, baggage mishandling, hotel overbooking, sovereign border
            closures, or indirect or consequential losses caused by third-party
            suppliers or force majeure events.
          </p>
        </section>

        <section
          id="governing-law"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-center gap-2.5">
            <Scale
              className="size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              9. Governing Law, Lahore Jurisdiction &amp; Official Contact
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
            </Link>
            ,{" "}
            <Link
              href="/refund-policy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Cancellation &amp; Refund Policy
            </Link>
            ,{" "}
            <Link
              href="/cancellation-charges"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Cancellation Charges Schedule
            </Link>
            , and{" "}
            <Link
              href="/chargeback-policy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Payment Dispute &amp; Chargeback Policy
            </Link>
            , plus operational answers in our{" "}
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
                Governing law, currency, and jurisdiction summary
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
