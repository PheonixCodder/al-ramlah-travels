import type { Metadata } from "next"
import Link from "next/link"
import { Scale, ShieldCheck } from "lucide-react"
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

// Spec 0025 §3 Policy Hub (`55`c title, `152`c description, self-canonical `/chargeback-policy`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/chargeback-policy",
  title: "Payment Dispute & Chargeback Policy | Al Ramlah Travels",
  description:
    "Read Al Ramlah Travels payment dispute and chargeback policy: 2-day direct resolution SLA, justified reversal grounds, MOFA/PNR evidence and hold rules.",
})

const CHARGEBACK_SECTIONS: ReadonlyArray<LegalSectionAnchor> = [
  { id: "contact-desk-first", label: "Contact Our Lahore Desk First" },
  { id: "justified-vs-contested", label: "Justified vs. Contested Disputes" },
  { id: "dispute-evidence", label: "Verification Evidence Standards" },
  { id: "booking-and-refund-holds", label: "Booking & Refund Hold Rules" },
  { id: "settlements-contact", label: "Settlements Desk & Law" },
]

export default async function ChargebackPolicyPage() {
  const company = await getCachedCompanyInfo()
  const legalEntityName = company.legalEntityName || company.agencyName
  const waDisputeHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels Settlements Desk, I need priority review of a payment or refund ledger for my ART reference."
  )
  const primaryTelHref = toTelHref(company.primaryWhatsapp)

  const keyFacts: ReadonlyArray<LegalKeyFact> = [
    {
      term: "Direct Support Response",
      detail: "Within 2 working days",
    },
    {
      term: "Recommended First Step",
      detail: "Contact Lahore Settlements Desk before bank dispute",
    },
    {
      term: "Duplicate / Unissued Payment",
      detail: "100% refunded directly with zero fee",
    },
    {
      term: "Issued Visas & Group PNRs",
      detail: "Actively contested with MOFA & PNR logs",
    },
    {
      term: "Active Dispute Effect",
      detail: "Parallel manual refund & open PNR placed on hold",
    },
  ]

  const chargebackWebPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${CANONICAL_ORIGIN}/chargeback-policy#webpage`,
    url: `${CANONICAL_ORIGIN}/chargeback-policy`,
    name: "Payment Dispute & Chargeback Policy",
    inLanguage: "en-PK",
    publisher: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
  }

  return (
    <>
      <JsonLd data={chargebackWebPageJsonLd} />

      <LegalDocumentShell
        currentPath="/chargeback-policy"
        breadcrumbLabel="Chargeback Policy"
        title="Payment Dispute & Chargeback Policy"
        subtitle="Direct 2-day resolution workflow, valid reversal grounds, and dispute evidence standards."
        sections={CHARGEBACK_SECTIONS}
        keyFactsTitle="At-a-Glance Dispute Rules"
        keyFacts={keyFacts}
        legalEntityName={legalEntityName}
        officeAddress={company.officeAddress}
        supportEmail={company.supportEmail}
        primaryTelHref={primaryTelHref}
        hotlineDisplay={company.hotlineDisplay}
      >
        {/* 1. What Is a Payment Reversal & Why to Contact Our Lahore Desk First */}
        <section
          id="contact-desk-first"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className="mt-1 size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              1. What Is a Payment Reversal &amp; Why to Contact Our Lahore Desk
              First
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            A payment reversal, bank recall, or card chargeback occurs when a
            payer asks their bank or remittance provider to claw back funds sent
            for a booking. Before filing a formal banking dispute, contact our
            Askari 10, Lahore Cantt Settlements Desk directly: our team audits
            discrepancies under a{" "}
            <strong className="text-foreground">
              2-working-day priority response commitment
            </strong>
            , and direct resolution under our{" "}
            <Link
              href="/refund-policy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Refund Policy
            </Link>{" "}
            settles in{" "}
            <strong className="text-foreground tabular-nums">
              7 working days
            </strong>{" "}
            post-credit, compared to{" "}
            <span className="tabular-nums">45 to 90+ days</span> for interbank
            or card arbitration.
          </p>

          <dl className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-secondary/45 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex flex-col gap-1 p-4 sm:p-5">
              <dt className="text-xs font-bold text-gold-text tabular-nums">
                Step 1
              </dt>
              <dd className="text-xs leading-relaxed font-semibold text-primary sm:text-sm">
                Message Settlements Desk with{" "}
                <code className="font-mono">ART-...</code>
              </dd>
            </div>
            <div className="flex flex-col gap-1 p-4 sm:p-5">
              <dt className="text-xs font-bold text-gold-text tabular-nums">
                Step 2
              </dt>
              <dd className="text-xs leading-relaxed font-semibold text-primary sm:text-sm">
                Written Ledger Audit Within 2 Working Days
              </dd>
            </div>
            <div className="flex flex-col gap-1 p-4 sm:p-5">
              <dt className="text-xs font-bold text-gold-text tabular-nums">
                Step 3
              </dt>
              <dd className="text-xs leading-relaxed font-semibold text-primary sm:text-sm">
                Direct PKR Settlement Under Refund Policy
              </dd>
            </div>
          </dl>
        </section>

        {/* 2. Justified vs. Contested Payment Disputes */}
        <section
          id="justified-vs-contested"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            2. Justified vs. Contested Payment Disputes
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            {legalEntityName} honors every valid refund or reversal promptly
            while contesting bank disputes filed against delivered visas,
            ticketed PNRs, or non-refundable supplier commitments:
          </p>

          <ResponsiveDataTable
            caption="Classification of justified versus contested payment disputes and agency resolution actions"
            containerClassName="max-md:overflow-hidden rounded-xl border border-border"
          >
            <ResponsiveTableHeader className="bg-secondary/75">
              <tr className="border-b border-border">
                <ResponsiveTableHead>Scenario</ResponsiveTableHead>
                <ResponsiveTableHead>Classification</ResponsiveTableHead>
                <ResponsiveTableHead>
                  Al Ramlah Travels Action
                </ResponsiveTableHead>
              </tr>
            </ResponsiveTableHeader>
            <ResponsiveTableBody className="text-muted-foreground">
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Unauthorized payment made without account or cardholder
                  permission
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Classification"
                  mobileLayout="inline"
                  className="md:py-3"
                  valueClassName="font-semibold text-primary"
                >
                  Justified
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Al Ramlah Travels Action"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Cooperate with bank investigation &amp; reverse unissued funds
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Accidental duplicate PKR transfer for the same{" "}
                  <code className="font-mono text-xs text-primary">
                    ART-...
                  </code>{" "}
                  dossier
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Classification"
                  mobileLayout="inline"
                  className="md:py-3"
                  valueClassName="font-semibold text-primary"
                >
                  Justified
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Al Ramlah Travels Action"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  100% immediate refund of duplicate transfer (zero deduction)
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Payment verified, no visa, ticket, or voucher issued, and
                  refund request ignored
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Classification"
                  mobileLayout="inline"
                  className="md:py-3"
                  valueClassName="font-semibold text-primary"
                >
                  Justified
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Al Ramlah Travels Action"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  100% full refund honored
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Approved PKR refund delayed past the stated post-credit window
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Classification"
                  mobileLayout="inline"
                  className="md:py-3"
                  valueClassName="font-semibold text-primary"
                >
                  Justified
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Al Ramlah Travels Action"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Priority escalation &amp; immediate bank transfer
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Transmitted Saudi MOFA or Nusuk e-visa or issued
                  non-refundable Group Block PNR
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Classification"
                  mobileLayout="inline"
                  className="md:py-3"
                  valueClassName="font-semibold text-gold-text"
                >
                  Contested
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Al Ramlah Travels Action"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Disputed with MOFA visa number, PNR ticket record &amp;
                  accepted Terms
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Flight no-show, early hotel checkout, or Peak Ramadan
                  non-refundable stay
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Classification"
                  mobileLayout="inline"
                  className="md:py-3"
                  valueClassName="font-semibold text-gold-text"
                >
                  Contested
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Al Ramlah Travels Action"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Disputed with supplier blackout contract &amp; Cancellation
                  Charges schedule
                </ResponsiveDataCell>
              </ResponsiveTableRow>
              <ResponsiveTableRow>
                <ResponsiveDataCell
                  isRowHeader
                  className="font-semibold text-foreground md:py-3"
                >
                  Sovereign KSA immigration refusal or passenger passport or
                  health document omission
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Classification"
                  mobileLayout="inline"
                  className="md:py-3"
                  valueClassName="font-semibold text-gold-text"
                >
                  Contested
                </ResponsiveDataCell>
                <ResponsiveDataCell
                  label="Al Ramlah Travels Action"
                  mobileLayout="stacked"
                  className="md:py-3"
                  valueClassName="text-muted-foreground"
                >
                  Disputed under Clause 5 of Terms of Service
                </ResponsiveDataCell>
              </ResponsiveTableRow>
            </ResponsiveTableBody>
          </ResponsiveDataTable>
        </section>

        {/* 3. Verification Evidence Submitted to Financial Institutions */}
        <section
          id="dispute-evidence"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            3. Verification Evidence Submitted to Financial Institutions
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            When responding to a bank inquiry, remittance recall, or card
            chargeback, {legalEntityName} submits a verified dossier audit trail
            comprising:
          </p>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              Timestamped{" "}
              <code className="font-mono text-xs text-primary">ART-...</code>{" "}
              quotation breakdown and lead applicant approval records.
            </li>
            <li>
              Verified E.164 WhatsApp and official email confirmation threads
              linking the payer to the itinerary and passenger list.
            </li>
            <li>
              Issued IATA e-ticket numbers, PNR records, and live airline coupon
              utilization status.
            </li>
            <li>
              Saudi MOFA, Nusuk, or Masar visa issuance numbers, insurance
              certificates, and portal transmission timestamps.
            </li>
            <li>
              Cryptographically signed{" "}
              <code className="font-mono text-xs text-primary">
                /voucher/[token]
              </code>{" "}
              confirmation voucher issuance and access logs.
            </li>
            <li>
              Published Terms of Service, Refund Policy, and Cancellation
              Charges disclosures in force at booking acceptance.
            </li>
          </ul>
        </section>

        {/* 4. Effect of an Open Dispute on Active Tickets, Vouchers & Parallel Refunds */}
        <section
          id="booking-and-refund-holds"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            4. Effect of an Open Dispute on Active Tickets, Vouchers &amp;
            Parallel Refunds
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Filing a bank reversal or chargeback automatically freezes any
            parallel manual refund calculation on the same{" "}
            <code className="font-mono text-xs text-primary">ART-...</code>{" "}
            dossier to prevent double recovery while banking arbitration runs.
            Furthermore, filing an unjustified reversal against an active,
            untravelled PNR, hotel voucher, or group block seat places the
            booking on immediate administrative hold and may result in supplier
            cancellation and recovery of verifiable bank dispute handling
            charges.
          </p>
        </section>

        {/* 5. Settlements Desk Contact & Governing Law */}
        <section
          id="settlements-contact"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-start gap-2.5">
            <Scale
              className="mt-1 size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-heading text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              5. Settlements Desk Contact &amp; Governing Law
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            This Payment Dispute &amp; Chargeback Policy is governed by the laws
            of the{" "}
            <strong className="text-foreground">
              Islamic Republic of Pakistan
            </strong>
            , with exclusive jurisdiction vested in the{" "}
            <strong className="text-foreground">
              competent courts at Lahore, Punjab
            </strong>
            . Please read it alongside our{" "}
            <Link
              href="/refund-policy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Refund Policy
            </Link>
            ,{" "}
            <Link
              href="/cancellation-charges"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Cancellation Charges Schedule
            </Link>
            ,{" "}
            <Link
              href="/terms"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Terms of Service
            </Link>
            , and{" "}
            <Link
              href="/privacy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Privacy Policy
            </Link>
            .
          </p>

          <div className="flex flex-col gap-3 rounded-xl border border-gold-border/70 bg-secondary/45 p-5 sm:p-6">
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="flex flex-col gap-0.5 sm:col-span-2">
                <dt className="font-semibold text-gold-text">
                  Settlements &amp; Dispute Resolution Desk
                </dt>
                <dd className="font-medium text-foreground">
                  {legalEntityName}, {company.officeAddress}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-gold-text">Email</dt>
                <dd>
                  <a
                    href={`mailto:${company.supportEmail}?subject=Payment%20Dispute%20Review`}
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
                href={waDisputeHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="chargeback_policy_legal"
                className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                Resolve Directly via WhatsApp
              </a>
            </div>
          </div>
        </section>
      </LegalDocumentShell>
    </>
  )
}
