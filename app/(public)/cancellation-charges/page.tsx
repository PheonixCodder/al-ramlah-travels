import type { Metadata } from "next"
import Link from "next/link"
import { Calculator, ReceiptText } from "lucide-react"
import { toWaMeUrl } from "@/components/public/public-utils"
import {
  LegalDocumentShell,
  type LegalKeyFact,
  type LegalSectionAnchor,
} from "@/components/seo/legal-document-shell"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { toTelHref } from "@/lib/company-info"
import { JsonLd, ORGANIZATION_JSONLD_ID } from "@/lib/seo/json-ld"
import { buildPublicMetadata, CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import { getCachedCompanyInfo } from "@/lib/seo/public-queries"

export const revalidate = 86400

// Spec 0025 §3 Policy Hub (`55`c title, `153`c description, self-canonical `/cancellation-charges`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/cancellation-charges",
  title: "Cancellation Charges & Fee Schedule | Al Ramlah Travels",
  description:
    "Review Al Ramlah Travels cancellation charges, airline fare penalties, PKR 5,000 GDS servicing fees, zero-fee waiver rules, and worked PKR math examples.",
})

const CANCELLATION_SECTIONS: ReadonlyArray<LegalSectionAnchor> = [
  { id: "cost-components", label: "How Charges Are Calculated" },
  { id: "service-fee-matrix", label: "Service Cancellation Matrix" },
  { id: "zero-charge-waivers", label: "Zero Cancellation Waivers" },
  { id: "worked-pkr-examples", label: "Worked PKR Math Examples" },
  { id: "request-cancellation", label: "Submit Cancellation Request" },
]

export default async function CancellationChargesPage() {
  const company = await getCachedCompanyInfo()
  const legalEntityName = company.legalEntityName || company.agencyName
  const waCancelHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, I would like to check cancellation or date-change charges for my ART reference."
  )
  const primaryTelHref = toTelHref(company.primaryWhatsapp)

  const keyFacts: ReadonlyArray<LegalKeyFact> = [
    {
      term: "Unpaid / Unissued Quotes",
      detail: "PKR 0 (Free cancellation)",
    },
    {
      term: "Commercial GDS Servicing Fee",
      detail: "PKR 5,000 per passenger, per ticket",
    },
    {
      term: "Airline-Cancelled Flights",
      detail: "PKR 0 agency fee (100% waived)",
    },
    {
      term: "Group Block & MOFA Visas",
      detail: "100% non-refundable once issued",
    },
    {
      term: "Date Change Fee (GDS)",
      detail: "Airline penalty + fare difference + PKR 5,000",
    },
  ]

  const cancellationWebPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${CANONICAL_ORIGIN}/cancellation-charges#webpage`,
    url: `${CANONICAL_ORIGIN}/cancellation-charges`,
    name: "Booking Cancellation Charges & Fee Schedule",
    inLanguage: "en-PK",
    publisher: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
  }

  return (
    <>
      <JsonLd data={cancellationWebPageJsonLd} />

      <LegalDocumentShell
        currentPath="/cancellation-charges"
        breadcrumbLabel="Cancellation Charges"
        title="Booking Cancellation Charges"
        subtitle="Exact airline penalties, servicing fees, zero-charge waivers, and worked PKR examples."
        sections={CANCELLATION_SECTIONS}
        keyFactsTitle="At-a-Glance Fee Schedule"
        keyFacts={keyFacts}
        legalEntityName={legalEntityName}
        officeAddress={company.officeAddress}
        supportEmail={company.supportEmail}
        primaryTelHref={primaryTelHref}
        hotlineDisplay={company.hotlineDisplay}
      >
        {/* 1. How Cancellation Charges Are Calculated */}
        <section
          id="cost-components"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-start gap-2.5">
            <Calculator
              className="mt-1 size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              1. How Cancellation Charges Are Calculated
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            When a confirmed booking is cancelled at the pilgrim&rsquo;s
            request, {legalEntityName} calculates your net Pakistani Rupee (PKR)
            settlement from three transparent line items:
          </p>
          <div className="rounded-xl border border-border bg-secondary/45 px-4 py-3 font-mono text-xs leading-relaxed font-semibold text-primary tabular-nums sm:px-5 sm:text-sm">
            Total Paid &minus; Supplier/Airline Fare Penalty &minus;
            Non-Refundable Carrier Taxes or Transmitted Visas &minus; PKR 5,000
            Per-Ticket Agency Servicing Fee = Net PKR Refund
          </div>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">
                Supplier &amp; Airline Fare Penalty:
              </strong>{" "}
              Exact contractual cancellation or retention charge assessed by the
              issuing IATA airline, Makkah or Madinah hotel, or Saudi transport
              operator under the fare tariff or season window.
            </li>
            <li>
              <strong className="text-foreground">
                Non-Refundable Taxes &amp; Transmitted Visas:
              </strong>{" "}
              Non-recoverable aviation surcharges, airport levies, and Saudi
              MOFA, Nusuk, or Masar visa and insurance charges already
              transmitted.
            </li>
            <li>
              <strong className="text-foreground">Agency Servicing Fee:</strong>{" "}
              A flat{" "}
              <strong className="font-mono text-foreground tabular-nums">
                PKR 5,000
              </strong>{" "}
              per passenger, per ticket for commercial GDS ticket refund or
              re-issuance handling (waived in full when an airline initiates the
              cancellation).
            </li>
          </ul>
        </section>

        {/* 2. Service-by-Service Cancellation & Amendment Matrix */}
        <section
          id="service-fee-matrix"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            2. Service-by-Service Cancellation &amp; Amendment Matrix
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            The table below sets out exact charges and re-issuance rules across
            every component booked through {legalEntityName}:
          </p>

          <ResponsiveDataTable
            caption="Service-by-service cancellation charges and date change rules"
            containerClassName="max-md:overflow-hidden rounded-xl border border-border"
          >
            <ResponsiveTableHeader className="bg-secondary/75">
              <tr className="border-b border-border">
                <ResponsiveTableHead>Booking Component</ResponsiveTableHead>
                <ResponsiveTableHead>Cancellation Charge</ResponsiveTableHead>
                <ResponsiveTableHead>
                  Date Change / Re-Issuance Rule
                </ResponsiveTableHead>
              </tr>
            </ResponsiveTableHeader>
            <ResponsiveTableBody className="text-muted-foreground tabular-nums">
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Unpaid / Soft-Submitted{" "}
                  <code className="font-mono text-xs text-primary">
                    ART-...
                  </code>{" "}
                  Quotations
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Cancellation Charge"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="font-mono font-semibold text-primary tabular-nums"
                >
                  PKR 0
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Date Change / Re-Issuance Rule"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Expires automatically after{" "}
                  <code className="font-mono text-xs text-primary">
                    validUntil
                  </code>
                  ; revise dates freely at no cost prior to deposit.
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Individual Commercial GDS Air Tickets
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Cancellation Charge"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Airline IATA fare penalty + non-refundable taxes +{" "}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    PKR 5,000
                  </span>{" "}
                  per passenger, per ticket
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Date Change / Re-Issuance Rule"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Airline date-change fee + cabin/fare difference +{" "}
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    PKR 5,000
                  </span>{" "}
                  re-issuance fee per passenger, per ticket
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Confirmed Group Block Tickets (
                  <Link
                    href="/group-tickets"
                    className="font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    /group-tickets
                  </Link>{" "}
                  &amp; Group Umrah PNRs)
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Cancellation Charge"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  100% non-refundable once named or ticketed
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Date Change / Re-Issuance Rule"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Date-locked, non-reroutable, and non-transferable to another
                  passenger
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Saudi Umrah / Hajj e-Visas
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Cancellation Charge"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  <span className="font-mono font-semibold text-foreground tabular-nums">
                    PKR 0
                  </span>{" "}
                  before MOFA/Nusuk portal submission; 100% non-refundable once
                  transmitted
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Date Change / Re-Issuance Rule"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Cannot be amended or transferred once a MOFA number is
                  generated
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Haramain Hotels &amp; Private KSA Ground Transport
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Cancellation Charge"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Standard season: 10% retention at 30+ days; 50% hotel / 20%
                  transport at 15 to 29 days; 100% hotel / 50% transport at 7 to
                  14 days; 100% under 7 days or Peak Ramadan &amp; Zil-Hajj
                  blackouts
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Date Change / Re-Issuance Rule"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Subject to Saudi hotel room availability, seasonal rate
                  difference, and fleet schedule approval
                </ResponsiveDataCell>
              </ResponsiveTableRow>
            </ResponsiveTableBody>
          </ResponsiveDataTable>
        </section>

        {/* 3. Zero Cancellation Waivers */}
        <section
          id="zero-charge-waivers"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            3. When Zero Cancellation Charges Apply (PKR 0 Waivers)
          </h2>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">
                Unpaid Inquiries &amp; Open Quotations:
              </strong>{" "}
              Web inquiries or unaccepted quotations cancelled prior to deposit
              remittance incur zero fees.
            </li>
            <li>
              <strong className="text-foreground">
                Airline-Initiated Cancellations or Major Schedule Changes:
              </strong>{" "}
              When a carrier cancels your flight or enforces a major involuntary
              schedule change and you decline the alternate itinerary,{" "}
              {legalEntityName} waives the{" "}
              <span className="font-mono font-semibold text-foreground tabular-nums">
                PKR 5,000
              </span>{" "}
              agency servicing fee in full and passes through 100% of the
              recovered carrier refund.
            </li>
            <li>
              <strong className="text-foreground">
                Duplicate Transfers or Unissued Reservations:
              </strong>{" "}
              Duplicate bank transfers or bookings that could not be confirmed
              prior to ticketing or MOFA transmission are refunded 100% with
              zero deductions.
            </li>
          </ul>
        </section>

        {/* 4. Worked PKR Cancellation & Refund Examples (Signature Flat Ledger) */}
        <section
          id="worked-pkr-examples"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-start gap-2.5">
            <ReceiptText
              className="mt-1 size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              4. Worked PKR Cancellation &amp; Refund Examples
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            The worked ledgers below illustrate how exact deductions and net PKR
            disbursements apply under standard commercial airline and family
            Umrah scenarios:
          </p>

          <div className="flex flex-col gap-5">
            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-secondary/35">
              <div className="bg-secondary/75 px-4 py-3 sm:px-5">
                <h3 className="min-w-0 text-sm font-bold tracking-tight wrap-break-word text-primary sm:text-base">
                  Example A: Refundable Commercial GDS Return Ticket (1 Adult)
                </h3>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-xs sm:px-5 sm:text-sm">
                <span className="text-muted-foreground">
                  Original Ticket Paid
                </span>
                <span className="shrink-0 text-right font-mono font-semibold text-foreground tabular-nums">
                  PKR 165,000
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-xs sm:px-5 sm:text-sm">
                <span className="text-muted-foreground">
                  Less Airline Fare Cancellation Penalty &amp; Non-Refundable
                  Taxes
                </span>
                <span className="shrink-0 text-right font-mono font-semibold text-destructive tabular-nums">
                  - PKR 22,000
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-xs sm:px-5 sm:text-sm">
                <span className="text-muted-foreground">
                  Less Al Ramlah Travels GDS Servicing Fee
                </span>
                <span className="shrink-0 text-right font-mono font-semibold text-destructive tabular-nums">
                  - PKR 5,000
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 bg-card px-4 py-3.5 text-xs sm:px-5 sm:text-sm">
                <strong className="font-bold text-primary">
                  Net PKR Refund Disbursed
                </strong>
                <strong className="shrink-0 text-right font-mono text-sm font-bold text-primary tabular-nums sm:text-base">
                  PKR 138,000
                </strong>
              </div>
            </div>

            <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-secondary/35">
              <div className="bg-secondary/75 px-4 py-3 sm:px-5">
                <h3 className="min-w-0 text-sm font-bold tracking-tight wrap-break-word text-primary sm:text-base">
                  Example B: Custom Family Umrah Land + Visa Cancelled 35 Days
                  Prior (Post-MOFA Visa Issuance)
                </h3>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-xs sm:px-5 sm:text-sm">
                <span className="text-muted-foreground">
                  Total Deposit / Land &amp; Visa Paid (2 Adults: PKR 85,000
                  transmitted Short-Term e-Visas + PKR 255,000 Standard-Season
                  Hotel &amp; Transport)
                </span>
                <span className="shrink-0 text-right font-mono font-semibold text-foreground tabular-nums">
                  PKR 340,000
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-xs sm:px-5 sm:text-sm">
                <span className="text-muted-foreground">
                  Less Transmitted Saudi MOFA e-Visas (100% Non-Refundable)
                </span>
                <span className="shrink-0 text-right font-mono font-semibold text-destructive tabular-nums">
                  - PKR 85,000
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-4 py-3 text-xs sm:px-5 sm:text-sm">
                <span className="text-muted-foreground">
                  Less 10% Standard-Season Land Retention (&ge;30 Days Notice)
                </span>
                <span className="shrink-0 text-right font-mono font-semibold text-destructive tabular-nums">
                  - PKR 25,500
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-4 bg-card px-4 py-3.5 text-xs sm:px-5 sm:text-sm">
                <strong className="font-bold text-primary">
                  Net PKR Refund Disbursed
                </strong>
                <strong className="shrink-0 text-right font-mono text-sm font-bold text-primary tabular-nums sm:text-base">
                  PKR 229,500
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Submitting a Cancellation or Date Change Request */}
        <section
          id="request-cancellation"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            5. Submitting a Cancellation or Date Change Request
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            To request a cancellation breakdown or date-change quote before any
            supplier deadline passes, contact our Askari 10, Lahore Cantt desk
            quoting your <code className="font-mono text-primary">ART-...</code>{" "}
            reference and registered phone number. Please review our{" "}
            <Link
              href="/refund-policy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Refund Policy
            </Link>
            ,{" "}
            <Link
              href="/chargeback-policy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Payment Dispute &amp; Chargeback Policy
            </Link>
            ,{" "}
            <Link
              href="/terms"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Terms of Service
            </Link>
            , or visit{" "}
            <Link
              href="/contact"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Lahore Cantt Contact Desk
            </Link>
            .
          </p>

          <div className="flex flex-col gap-3 rounded-xl border border-gold-border/70 bg-secondary/45 p-5 sm:p-6">
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="flex flex-col gap-0.5 sm:col-span-2">
                <dt className="font-semibold text-gold-text">
                  Askari 10 Cancellations &amp; Amendments Desk
                </dt>
                <dd className="font-medium text-foreground">
                  {legalEntityName}, {company.officeAddress}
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
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-gold-text">Phone</dt>
                <dd>
                  <a
                    href={primaryTelHref}
                    className="inline-flex min-h-7 items-center font-semibold text-primary tabular-nums underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    {company.hotlineDisplay}
                  </a>
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-3 text-xs font-semibold sm:text-sm">
              <a
                href={waCancelHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="cancellation_charges_legal"
                className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                Request Fee Quote via WhatsApp
              </a>
            </div>
          </div>
        </section>
      </LegalDocumentShell>
    </>
  )
}
