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
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
  { id: "visa-fees", label: "Saudi Visa Fees" },
  { id: "airline-tickets", label: "Airline Tickets & Fares" },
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
      term: "MOFA / Nusuk / Masar Visas",
      detail: "100% non-refundable once transmitted",
    },
    {
      term: "Group Block Air Seats",
      detail: "100% non-refundable and date-locked",
    },
    {
      term: "Commercial GDS Tickets",
      detail: "Carrier fare rules plus PKR 5,000 fee",
    },
    {
      term: "Peak Blackout Seasons",
      detail: "Ramadan, Zil-Hajj, Hajj, Dec/Jan",
    },
    {
      term: "PKR Refund Settlement",
      detail: "14 to 21 business days via bank transfer",
    },
    {
      term: "Exclusive Jurisdiction",
      detail: "Competent courts at Lahore, Punjab",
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
        subtitle="Official PKR refund timelines, airline fare rules, and seasonal blackout terms."
        sections={REFUND_SECTIONS}
        keyFactsTitle="At-a-Glance Refund Terms"
        keyFacts={keyFacts}
        legalEntityName={legalEntityName}
        officeAddress={company.officeAddress}
        supportEmail={company.supportEmail}
        primaryTelHref={primaryTelHref}
        hotlineDisplay={company.hotlineDisplay}
      >
        {/* 1. KSA Visa Non-Refundability */}
        <section id="visa-fees" className="flex scroll-mt-24 flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert
              className="size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              1. Saudi Umrah &amp; Hajj Visa Fees (Strictly Non-Refundable)
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            Once a pilgrim&rsquo;s passport credentials have been transmitted to
            the Kingdom of Saudi Arabia Ministry of Foreign Affairs (MOFA),
            Nusuk, or Masar electronic visa portals, or once a Visa Reference or
            MOFA number has been generated, all Saudi visa fees, mandatory KSA
            medical insurance premiums, and portal processing charges are{" "}
            <strong className="text-foreground">
              100% non-refundable and non-transferable
            </strong>{" "}
            to another traveller, regardless of whether the pilgrim travels or
            if KSA immigration declines entry.
          </p>
        </section>

        {/* 2. Airline Tickets */}
        <section
          id="airline-tickets"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            2. Airline Tickets (Group Block Seats vs. Commercial GDS Fares)
          </h2>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">
                Group Umrah Block Seats &amp; Promotional Fares:
              </strong>{" "}
              Discounted airline group PNR seats (including Saudia, PIA,
              Airblue, Flynas, SereneAir, AirSial, and Gulf carriers) are{" "}
              <strong>
                100% non-refundable, non-reroutable, and date-locked
              </strong>{" "}
              once names are submitted or tickets are issued.
            </li>
            <li>
              <strong className="text-foreground">
                Individual Commercial GDS Tickets:
              </strong>{" "}
              Refunds or date changes on published individual tickets are
              governed strictly by the issuing carrier&rsquo;s IATA fare tariff,
              less airline cancellation or no-show penalties and a standard{" "}
              <strong className="tabular-nums">PKR 5,000</strong> per-ticket
              agency servicing fee.
            </li>
          </ul>
        </section>

        {/* 3. Cancellation Schedule Table */}
        <section
          id="cancellation-schedule"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            3. Haramain Hotels &amp; Ground Services Cancellation Schedule
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Written cancellation requests must be submitted by the lead pilgrim
            via email or verified WhatsApp quoting your{" "}
            <code className="font-mono text-primary">ART-...</code> dossier
            reference. Land accommodation and transport refunds (excluding
            non-refundable visas and air tickets) follow this schedule:
          </p>

          <div
            tabIndex={0}
            className="overflow-x-auto rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Table className="text-left text-xs sm:text-sm">
              <TableCaption className="sr-only">
                Haramain hotels and ground transport cancellation notice
                schedule in standard and peak Ramadan or Hajj seasons
              </TableCaption>
              <TableHeader className="bg-secondary/75">
                <TableRow className="border-border hover:bg-secondary/75">
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Notice Prior to KSA Arrival / Check-In
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Standard Season Land Refund
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Peak Season (Ramadan, Zil-Hajj, Hajj, Dec/Jan)
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-muted-foreground tabular-nums">
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    30 or more days prior
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Up to 90% of unremitted hotel &amp; transport balance
                    refundable
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Subject to Saudi hotel supplier recovery; non-refundable if
                    guaranteed room block issued
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    15 to 29 days prior
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    50% cancellation retention on hotel stays; 80% refundable on
                    undispatched private transport
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    100% non-refundable per Makkah &amp; Madinah peak blackout
                    contracts
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    7 to 14 days prior
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Hotels non-refundable; undispatched private road transfers
                    50% refundable
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    100% non-refundable
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Under 7 days / No-Show / Early Checkout
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    100% non-refundable (zero credit for unused nights or missed
                    transfers)
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    100% non-refundable
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </section>

        {/* 4. Hajj 2027 Pre-Registration Deposits */}
        <section
          id="hajj-force-majeure"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            4. Hajj 2027 Pre-Registration &amp; Regulatory Force Majeure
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

        {/* 5. Refund Settlement Method & Timeline */}
        <section
          id="settlement-timeline"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            5. PKR Refund Processing &amp; Settlement Timeline
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Approved refunds are disbursed exclusively in{" "}
            <strong className="text-foreground">Pakistani Rupees (PKR)</strong>{" "}
            via crossed bank transfer to the lead applicant&rsquo;s verified
            bank account within{" "}
            <strong className="text-foreground tabular-nums">
              14 to 21 business days
            </strong>{" "}
            after airline BSP or supplier credit settlement. Foreign-exchange
            rate fluctuations and intermediary bank wire charges on SAR supplier
            remittances are borne at actuals.
          </p>
        </section>

        {/* 6. Governing Law & Lahore Jurisdiction */}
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
              6. Governing Law &amp; Exclusive Jurisdiction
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
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
            >
              Privacy Policy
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
