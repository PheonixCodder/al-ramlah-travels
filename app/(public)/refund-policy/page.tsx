import type { Metadata } from "next"
import Link from "next/link"
import { Scale, ShieldAlert } from "lucide-react"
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

// Spec 0025 §3 #19 (`56`c title, `152`c description, self-canonical `/refund-policy`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/refund-policy",
  title: "Booking Cancellation & Refund Policy | Al Ramlah Travels",
  description:
    "Review our official cancellation schedule, non-refundable Saudi visa and airline fare rules, Ramadan/Hajj blackout terms, and PKR refund procedures now.",
})

const REFUND_SECTIONS: ReadonlyArray<LegalSectionAnchor> = [
  { id: "request-refund", label: "How to Request a Refund" },
  { id: "visa-fees", label: "Saudi Visa Fees" },
  { id: "airline-tickets", label: "Airlines, Waivers & Duplicates" },
  { id: "cancellation-schedule", label: "Hotel & Ground Schedule" },
  { id: "hajj-force-majeure", label: "Hajj 2027 & Force Majeure" },
  { id: "settlement-timeline", label: "PKR Settlement Timeline" },
  { id: "governing-law", label: "Governing Law & Refunds Desk" },
]

export default async function RefundPolicyPage() {
  const company = await getCachedCompanyInfo()
  const legalEntityName = company.legalEntityName || company.agencyName
  const waSupportHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, I need assistance regarding a booking modification or cancellation."
  )
  const primaryTelHref = toTelHref(company.primaryWhatsapp)

  const keyFacts: ReadonlyArray<LegalKeyFact> = [
    {
      term: "PKR Disbursement",
      detail: "7 Working Days Post-Credit",
    },
    {
      term: "Airline Flight Cancel",
      detail: "Agency Fee Waived",
    },
    {
      term: "Duplicate Payment",
      detail: "100% Full Refund",
    },
    {
      term: "Submitted KSA Visas",
      detail: "100% Non-Refundable",
    },
    {
      term: "Settlement Method",
      detail: "Crossed PKR Bank Transfer",
    },
  ]

  const refundWebPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${CANONICAL_ORIGIN}/refund-policy#webpage`,
    url: `${CANONICAL_ORIGIN}/refund-policy`,
    name: "Cancellation, Amendment & PKR Refund Policy",
    inLanguage: "en-PK",
    publisher: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
  }

  return (
    <>
      <JsonLd data={refundWebPageJsonLd} />

      <LegalDocumentShell
        currentPath="/refund-policy"
        breadcrumbLabel="Refund Policy"
        title="Cancellation & Refund Policy"
        subtitle="Refund eligibility, airline fee waivers, duplicate-payment protection, and PKR settlement timelines."
        sections={REFUND_SECTIONS}
        keyFactsTitle="At-a-Glance Refund Terms"
        keyFacts={keyFacts}
        legalEntityName={legalEntityName}
        officeAddress={company.officeAddress}
        supportEmail={company.supportEmail}
        primaryTelHref={primaryTelHref}
        hotlineDisplay={company.hotlineDisplay}
      >
        {/* 1. How to Request a Refund & Authorized Requester Rule */}
        <section
          id="request-refund"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            1. How to Request a Refund &amp; Authorized Requester Rule
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Written cancellation and refund requests must be submitted strictly
            by the <strong className="text-foreground">lead applicant</strong>{" "}
            or <strong className="text-foreground">verified payer</strong> via
            registered WhatsApp, official email, or in person at our Askari 10,
            Lahore Cantt office quoting your{" "}
            <code className="font-mono text-primary">ART-...</code> reference
            code and passenger names. For line-item deduction schedules and
            worked PKR math, see{" "}
            <Link
              href="/cancellation-charges"
              className="inline-flex min-h-6 items-center font-bold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Cancellation Charges &amp; Worked Examples
            </Link>
            .
          </p>
        </section>

        {/* 2. Saudi Umrah & Hajj Visa Fees */}
        <section
          id="visa-fees"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              className="mt-1 size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              2. Saudi Umrah &amp; Hajj Visa Fees (Strictly Non-Refundable
              Post-Transmission)
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            Un-transmitted visa applications cancelled prior to submission on
            the Kingdom of Saudi Arabia Ministry of Foreign Affairs (MOFA),
            Nusuk, or Masar portals are eligible for refund. Once a
            pilgrim&rsquo;s passport credentials have been transmitted or once a
            Visa Reference or MOFA number has been generated, all Saudi visa
            fees, mandatory KSA medical insurance premiums, and portal
            processing charges are{" "}
            <strong className="text-foreground">
              100% non-refundable and non-transferable
            </strong>{" "}
            to another traveller, regardless of whether the pilgrim travels or
            if KSA immigration declines entry.
          </p>
        </section>

        {/* 3. Airline Tickets, No-Shows, Airline Cancellations & Duplicate Payment Protection */}
        <section
          id="airline-tickets"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            3. Airline Tickets, No-Shows, Airline Cancellations &amp; Duplicate
            Payment Protection
          </h2>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">Group Block Seats:</strong>{" "}
              Discounted airline group PNR seats (including Saudia, PIA,
              Airblue, Flynas, SereneAir, AirSial, and Gulf carriers) are{" "}
              <strong>
                100% non-refundable, non-reroutable, and date-locked
              </strong>{" "}
              once named or ticketed.
            </li>
            <li>
              <strong className="text-foreground">
                Commercial GDS Fares &amp; No-Shows:
              </strong>{" "}
              Published individual tickets are governed strictly by the issuing
              carrier&rsquo;s IATA fare tariff, less airline penalty,
              non-refundable carrier taxes, and the standard{" "}
              <strong className="font-mono tabular-nums">PKR 5,000</strong>{" "}
              per-ticket agency servicing fee. Flight <strong>no-shows</strong>{" "}
              are governed by strict airline no-show rules and frequently carry
              zero refund value.
            </li>
            <li>
              <strong className="text-foreground">
                Airline-Initiated Cancellations &amp; Major Schedule Changes (
                <span className="font-mono tabular-nums">PKR 0</span> Agency Fee
                Waiver):
              </strong>{" "}
              Where an airline cancels a flight or enforces a major involuntary
              schedule change and the pilgrim elects not to travel,{" "}
              {legalEntityName} passes through{" "}
              <strong className="text-foreground">
                100% of the airline-recovered refund and waives its agency
                servicing fee
              </strong>
              .
            </li>
            <li>
              <strong className="text-foreground">
                Failed, Unissued, or Duplicate Payments (100% Zero-Deduction
                Refund):
              </strong>{" "}
              If a verified PKR transfer is received twice in error or if a
              reservation cannot be ticketed or confirmed prior to supplier
              remittance,{" "}
              <strong className="text-foreground">
                100% of the duplicate or unissued payment is refunded with zero
                deductions
              </strong>
              .
            </li>
          </ul>
        </section>

        {/* 4. Haramain Hotels & Ground Services Refund Windows */}
        <section
          id="cancellation-schedule"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            4. Haramain Hotels &amp; Ground Services Refund Windows
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Land accommodation and transport refunds (excluding non-refundable
            transmitted visas and airline tickets) follow this notice schedule
            prior to KSA arrival or hotel check-in:
          </p>

          <ResponsiveDataTable
            caption="Haramain hotels and ground transport cancellation notice schedule in standard and peak Ramadan or Hajj seasons"
            containerClassName="max-md:overflow-hidden rounded-xl border border-border"
          >
            <ResponsiveTableHeader className="bg-secondary/75">
              <tr className="border-b border-border">
                <ResponsiveTableHead>
                  Notice Prior to KSA Arrival / Check-In
                </ResponsiveTableHead>
                <ResponsiveTableHead>
                  Standard Season Land Refund
                </ResponsiveTableHead>
                <ResponsiveTableHead>
                  Peak Season (Ramadan, Zil-Hajj, Hajj, Dec/Jan)
                </ResponsiveTableHead>
              </tr>
            </ResponsiveTableHeader>
            <ResponsiveTableBody className="text-muted-foreground tabular-nums">
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  30 or more days prior
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Standard Season Land Refund"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Up to 90% of unremitted hotel &amp; transport balance
                  refundable
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Peak Season (Ramadan, Zil-Hajj, Hajj, Dec/Jan)"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Subject to Saudi hotel supplier recovery; non-refundable if
                  guaranteed room block issued
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  15 to 29 days prior
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Standard Season Land Refund"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  50% cancellation retention on hotel stays; 80% refundable on
                  undispatched private transport
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Peak Season (Ramadan, Zil-Hajj, Hajj, Dec/Jan)"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  100% non-refundable per Makkah &amp; Madinah peak blackout
                  contracts
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  7 to 14 days prior
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Standard Season Land Refund"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Hotels non-refundable; undispatched private road transfers 50%
                  refundable
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Peak Season (Ramadan, Zil-Hajj, Hajj, Dec/Jan)"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  100% non-refundable
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Under 7 days / No-Show / Early Checkout
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Standard Season Land Refund"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  100% non-refundable (zero credit for unused nights or missed
                  transfers)
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Peak Season (Ramadan, Zil-Hajj, Hajj, Dec/Jan)"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  100% non-refundable
                </ResponsiveDataCell>
              </ResponsiveTableRow>
            </ResponsiveTableBody>
          </ResponsiveDataTable>
        </section>

        {/* 5. Hajj 2027 Pre-Registration & Regulatory Force Majeure */}
        <section
          id="hajj-force-majeure"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            5. Hajj 2027 Pre-Registration &amp; Regulatory Force Majeure
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Indicative Hajj 2027 inquiries submitted on our website carry{" "}
            <strong className="text-foreground">
              zero upfront online charge
            </strong>
            . Once official Ministry of Religious Affairs (MoRA) and Saudi Nusuk
            Maktab quotas open and a formal Hajj Booking Agreement is executed,
            cancellation and substitution rules follow mandatory MoRA and Saudi
            Ministry of Hajj regulations. Where travel is prevented by
            government border closure or official Saudi quota suspension,{" "}
            {legalEntityName} passes through 100% of supplier and ministry
            credits recovered on the pilgrim&rsquo;s behalf.
          </p>
        </section>

        {/* 6. PKR Refund Disbursement Method & 7-Working-Day SLA */}
        <section
          id="settlement-timeline"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            6. PKR Refund Disbursement Method &amp; 7-Working-Day SLA
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Approved refunds are disbursed exclusively in{" "}
            <strong className="text-foreground">Pakistani Rupees (PKR)</strong>{" "}
            via crossed bank transfer to the lead applicant&rsquo;s verified
            Pakistani bank account within{" "}
            <strong className="text-foreground tabular-nums">
              7 working days
            </strong>{" "}
            after {legalEntityName} receives the refunded credit back from the
            airline BSP or Saudi hotel or transport supplier. Please note that
            upstream airline BSP and international supplier credit cycles
            typically take <span className="tabular-nums">2 to 4 weeks</span>,
            and foreign-exchange rate spreads plus intermediary wire charges on
            SAR supplier remittances apply at actuals. For bank recall or card
            dispute rules, see our{" "}
            <Link
              href="/chargeback-policy"
              className="inline-flex min-h-6 items-center font-bold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Payment Dispute &amp; Chargeback Policy
            </Link>
            .
          </p>
        </section>

        {/* 7. Governing Law & Exclusive Lahore Jurisdiction */}
        <section
          id="governing-law"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-start gap-2.5">
            <Scale
              className="mt-1 size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              7. Governing Law &amp; Exclusive Lahore Jurisdiction
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            This Cancellation &amp; Refund Policy is governed by and construed
            in accordance with the laws of the{" "}
            <strong className="text-foreground">
              Islamic Republic of Pakistan
            </strong>{" "}
            and forms an integral part of our{" "}
            <Link
              href="/terms"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Terms of Service
            </Link>
            ,{" "}
            <Link
              href="/privacy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Privacy Policy
            </Link>
            ,{" "}
            <Link
              href="/cancellation-charges"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Cancellation Charges
            </Link>
            , and{" "}
            <Link
              href="/chargeback-policy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Chargeback Policy
            </Link>{" "}
            (see also our{" "}
            <Link
              href="/faq"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Frequently Asked Questions
            </Link>
            ). Any dispute or claim arising out of a booking or refund
            settlement shall be subject to the{" "}
            <strong className="text-foreground">
              exclusive jurisdiction of the competent courts at Lahore, Punjab
            </strong>
            .
          </p>

          <div className="flex flex-col gap-3 rounded-xl border border-gold-border/70 bg-secondary/45 p-5 sm:p-6">
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="flex flex-col gap-0.5 sm:col-span-2">
                <dt className="font-semibold text-gold-text">
                  Refunds &amp; Settlements Desk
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
                href={waSupportHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="refund_policy_legal"
                className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                Message Refunds Desk
              </a>
            </div>
          </div>
        </section>
      </LegalDocumentShell>
    </>
  )
}
