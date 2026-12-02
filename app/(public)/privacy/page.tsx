import type { Metadata } from "next"
import Link from "next/link"
import { Database, FileCheck2, Lock } from "lucide-react"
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

// Spec 0025 §3 #17 (`56`c title, `153`c description, self-canonical `/privacy`)
export const metadata: Metadata = buildPublicMetadata({
  path: "/privacy",
  title: "Privacy Policy & Pilgrim Data Safety | Al Ramlah Travels",
  description:
    "Read how Al Ramlah Travels safeguards pilgrim personal data, passport scans, sessionStorage attribution keys, sub-processors, retention, and DSAR rights.",
})

const PRIVACY_SECTIONS: ReadonlyArray<LegalSectionAnchor> = [
  { id: "data-collected", label: "Categories of Pilgrim Data" },
  { id: "how-we-use-data", label: "How We Use Your Data" },
  { id: "sub-processors", label: "Authorized Sub-Processors" },
  { id: "cookies-storage", label: "Cookies & Browser Storage" },
  { id: "minors-family-privacy", label: "Minors & Family Privacy" },
  { id: "retention-schedule", label: "Data Retention & Purging" },
  { id: "messaging-opt-out", label: "Concierge Messaging & Opt-Out" },
  { id: "dsar-rights", label: "Your DSAR Data Rights" },
]

export default async function PrivacyPolicyPage() {
  const company = await getCachedCompanyInfo()
  const legalEntityName = company.legalEntityName || company.agencyName
  const waDsarHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, I would like to submit a Data Subject Access / Deletion Request (DSAR)."
  )
  const primaryTelHref = toTelHref(company.primaryWhatsapp)

  const keyFacts: ReadonlyArray<LegalKeyFact> = [
    { term: "Data Controller", detail: legalEntityName },
    { term: "Passport & Scan Retention", detail: "Purged 60 Days Post-Return" },
    { term: "Unbooked Lead Retention", detail: "Purged after 24 Months" },
    {
      term: "Tax & Ledger Retention",
      detail: "6 Years (Section 174, Income Tax Ordinance)",
    },
    {
      term: "AI Zero-Data-Retention",
      detail: "Zero model training on pilgrim PII",
    },
    { term: "DSAR Completion SLA", detail: "Within 14 business days" },
  ]

  const privacyWebPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${CANONICAL_ORIGIN}/privacy#webpage`,
    url: `${CANONICAL_ORIGIN}/privacy`,
    name: "Privacy Policy & Personal Data Protection Notice",
    inLanguage: "en-PK",
    publisher: {
      "@id": ORGANIZATION_JSONLD_ID,
    },
  }

  return (
    <>
      <JsonLd data={privacyWebPageJsonLd} />

      <LegalDocumentShell
        currentPath="/privacy"
        breadcrumbLabel="Privacy Policy"
        title="Privacy & Pilgrim Data Policy"
        subtitle="How Al Ramlah Travels protects passports, inquiries, and pilgrim records."
        sections={PRIVACY_SECTIONS}
        keyFactsTitle="At-a-Glance Privacy Commitments"
        keyFacts={keyFacts}
        legalEntityName={legalEntityName}
        officeAddress={company.officeAddress}
        supportEmail={company.supportEmail}
        primaryTelHref={primaryTelHref}
        hotlineDisplay={company.hotlineDisplay}
      >
        {/* 1. Categories of Pilgrim Data Collected */}
        <section
          id="data-collected"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            1. Categories of Pilgrim Data Collected
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            When you configure a Custom Umrah Itinerary, reserve a Group Umrah
            Departure, register for Indicative Hajj 2027 pre-registration, or
            communicate with {legalEntityName} via WhatsApp, we collect only the
            data necessary to fulfill Saudi visa, aviation, and hospitality
            logistics:
          </p>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              <strong className="text-foreground">
                Contact &amp; Lead Data:
              </strong>{" "}
              Full name, phone number, WhatsApp number, optional email address,
              and city or country of residence.
            </li>
            <li>
              <strong className="text-foreground">
                Itinerary &amp; Quotation Parameters:
              </strong>{" "}
              KSA arrival and departure dates, adult, child, and infant counts,
              Makkah and Madinah hotel selections, flight gateway preferences,
              ground transport legs, and special mobility or dietary notes.
            </li>
            <li>
              <strong className="text-foreground">
                First-Touch Web Attribution Metadata:
              </strong>{" "}
              Optional campaign query tags (
              <code className="font-mono text-xs text-primary">utm_source</code>
              ,{" "}
              <code className="font-mono text-xs text-primary">utm_medium</code>
              ,{" "}
              <code className="font-mono text-xs text-primary">
                utm_campaign
              </code>
              ,{" "}
              <code className="font-mono text-xs text-primary">
                utm_content
              </code>
              , <code className="font-mono text-xs text-primary">utm_term</code>
              ), initial relative{" "}
              <code className="font-mono text-xs text-primary">
                landing_page
              </code>{" "}
              path, and sanitized external{" "}
              <code className="font-mono text-xs text-primary">
                http_referrer
              </code>{" "}
              attached strictly when you submit an inquiry form.
            </li>
            <li>
              <strong className="text-foreground">
                Identity &amp; Visa Documentation (Booked Pilgrims):
              </strong>{" "}
              Machine-readable passport bio-pages, CNIC or NADRA B-Form copies,
              white-background visa photographs, next-of-kin details, and
              vaccination or blood-group records required by the Saudi Ministry
              of Hajj &amp; Umrah (Nusuk / Masar) and airlines.
            </li>
            <li>
              <strong className="text-foreground">
                Payment &amp; Remittance Verification Records:
              </strong>{" "}
              We record verified bank transfer reference IDs, deposit amounts,
              dates, and payment receipt slips solely for ledger accounting and
              refund reconciliation. {legalEntityName}{" "}
              <strong className="text-foreground">
                never collects or stores raw credit or debit card numbers
                (PANs), CVV security codes, or online banking PINs
              </strong>
              .
            </li>
          </ul>
        </section>

        {/* 2. How We Use Your Information */}
        <section
          id="how-we-use-data"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            2. How We Use Your Information
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            {legalEntityName} uses pilgrim records exclusively to execute your
            requested pilgrimage arrangements and statutory obligations, never
            selling or licensing personal information to advertisers:
          </p>
          <ul className="flex max-w-[68ch] list-disc flex-col gap-2 pl-5 text-muted-foreground">
            <li>
              Filing Saudi MOFA, Nusuk, and Masar Umrah or Hajj e-visa
              applications and verifying KSA medical insurance coverage.
            </li>
            <li>
              Issuing IATA airline PNRs, APIS advance passenger flight
              manifests, and group block seat name lists.
            </li>
            <li>
              Registering Makkah and Madinah hotel rooming lists alongside
              private or group KSA ground transport and Haramain rail manifests.
            </li>
            <li>
              Dispatching{" "}
              <code className="font-mono text-xs text-primary">ART-...</code>{" "}
              quotations, cryptographically signed confirmation vouchers, and
              urgent flight or visa status advisories.
            </li>
            <li>
              Fulfilling statutory Pakistani tax reporting, booking audits, and
              bank remittance verification requirements.
            </li>
          </ul>
        </section>

        {/* 3. Authorized Sub-Processors & Cloud Storage Architecture */}
        <section
          id="sub-processors"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-center gap-2.5">
            <Database
              className="size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              3. Authorized Sub-Processors &amp; Cloud Storage Architecture
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            We do not sell, rent, or broker pilgrim data to third-party
            advertisers. Operational records are processed through audited
            infrastructure providers under strict security controls:
          </p>

          <div
            tabIndex={0}
            className="overflow-x-auto rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Table className="text-left text-xs sm:text-sm">
              <TableCaption className="sr-only">
                Authorized cloud infrastructure and sub-processor safeguards
              </TableCaption>
              <TableHeader className="bg-secondary/75">
                <TableRow className="border-border hover:bg-secondary/75">
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Sub-Processor
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Operational Role
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Safeguards
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-muted-foreground">
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Neon Serverless PostgreSQL
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Primary relational database for dossiers, quotations, and
                    immutable audit logs
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    TLS in transit, AES-256 encryption at rest, role-scoped
                    access
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Cloudflare R2 Object Storage
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Storage for pilgrim travel documents, social studio media
                    assets, and booking attachments
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Private bucket isolation; sensitive keys served exclusively
                    via authenticated, short-lived signed proxy URLs
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Direct WhatsApp Concierge (wa.me Links)
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Customer-initiated itinerary consultations and manual
                    booking follow-ups
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    No automated bulk bots or third-party inbox scraping;
                    strictly pilgrim-initiated HTTPS links
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Google Gemini / OpenRouter AI
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Internal staff itinerary copywriting and customer service
                    assistance
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Zero-Data-Retention (
                    <code className="font-mono text-xs text-primary">
                      data_collection: &quot;deny&quot;
                    </code>
                    ); sanitized prompts; zero model training on pilgrim PII
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Trigger.dev Cloud v4
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Durable background job execution, scheduled social
                    publishing, and automated PII retention sweeps
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Authenticated worker queues, HKDF token vault, and
                    private-IP SSRF protection
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                    Resend &amp; Vercel Inc.
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Transactional email dispatch and global HTTPS edge hosting
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    TLS 1.2+, strict HSTS &amp; Content-Security-Policy headers
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <p className="max-w-[68ch] text-xs leading-relaxed text-muted-foreground">
            Confirmed bookings are transmitted to official Kingdom of Saudi
            Arabia visa platforms (MOFA, Nusuk, or Masar), IATA airlines, and
            contracted Makkah and Madinah hotels strictly to issue your eVisa,
            tickets, and room reservations.
          </p>
        </section>

        {/* 4. Cookies & Local Session Storage (`SEO-028` — `alramlah_attribution_v1` Disclosed) */}
        <section
          id="cookies-storage"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-center gap-2.5">
            <Lock
              className="size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              4. Cookies &amp; Browser Storage Disclosure
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            We use strictly necessary security cookies and ephemeral first-party
            browser tab storage (
            <code className="font-mono text-xs text-primary">
              sessionStorage
            </code>
            ). We do not deploy third-party behavioral advertising cookies or
            cross-site tracking pixels on public pilgrimage pages:
          </p>

          <div
            tabIndex={0}
            className="overflow-x-auto rounded-xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Table className="text-left text-xs sm:text-sm">
              <TableCaption className="sr-only">
                Cookies and first-party browser sessionStorage disclosure
              </TableCaption>
              <TableHeader className="bg-secondary/75">
                <TableRow className="border-border hover:bg-secondary/75">
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Key / Cookie Name
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Mechanism &amp; Lifetime
                  </TableHead>
                  <TableHead
                    scope="col"
                    className="h-auto px-4 py-3 font-bold whitespace-normal text-primary"
                  >
                    Purpose &amp; Stored Fields
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-muted-foreground">
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 whitespace-normal">
                    <code className="font-mono text-xs font-semibold text-foreground">
                      better-auth.session_token
                    </code>
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    <code className="font-mono text-xs">HttpOnly</code>,{" "}
                    <code className="font-mono text-xs">Secure</code>,{" "}
                    <code className="font-mono text-xs">SameSite=Lax</code>{" "}
                    cookie (Staff only)
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Strictly necessary authentication and CSRF protection for
                    signed-in administrative staff.
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 whitespace-normal">
                    <code className="font-mono text-xs font-semibold text-foreground">
                      social_oauth_state_*
                    </code>
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    10-minute{" "}
                    <code className="font-mono text-xs">HttpOnly</code> cookie
                    (Staff only)
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    CSRF state verification during administrative social account
                    OAuth linking.
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 whitespace-normal">
                    <code className="font-mono text-xs font-semibold text-foreground">
                      alramlah_planner_draft_v1
                    </code>
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    First-party{" "}
                    <code className="font-mono text-xs">sessionStorage</code>{" "}
                    (Cleared when tab closes)
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Preserves non-PII Umrah planner selections (dates, hotel
                    IDs, passenger counts; never passport numbers or contact
                    PII) across page refreshes.
                  </TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-secondary/35">
                  <TableCell className="px-4 py-3 whitespace-normal">
                    <code className="font-mono text-xs font-semibold text-foreground">
                      alramlah_attribution_v1
                    </code>
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    First-party{" "}
                    <code className="font-mono text-xs">sessionStorage</code>{" "}
                    (Cleared when tab closes)
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-normal">
                    Stores non-PII first-touch campaign parameters (
                    <code className="font-mono text-xs">utm_source</code>,{" "}
                    <code className="font-mono text-xs">utm_medium</code>,{" "}
                    <code className="font-mono text-xs">utm_campaign</code>,{" "}
                    <code className="font-mono text-xs">utm_content</code>,{" "}
                    <code className="font-mono text-xs">utm_term</code>),
                    relative{" "}
                    <code className="font-mono text-xs">landing_page</code>, and
                    sanitized external{" "}
                    <code className="font-mono text-xs">http_referrer</code> so
                    our concierge desk knows which pilgrimage guide or campaign
                    assisted your inquiry.
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </section>

        {/* 5. Minors & Family Pilgrim Privacy */}
        <section
          id="minors-family-privacy"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            5. Minors &amp; Family Pilgrim Privacy (Children &lt;12 &amp;
            Infants &lt;2 Years)
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            Our website does not permit standalone account registration or
            unsupervised bookings by minors. Passport bio-pages, NADRA B-Forms,
            and vaccination certificates for accompanying{" "}
            <strong className="text-foreground">Children (&lt;12 yrs)</strong>{" "}
            and <strong className="text-foreground">Infants (&lt;2 yrs)</strong>{" "}
            are collected strictly from the parent, mahram, or authorized family
            lead applicant solely for Saudi Umrah or Hajj visa issuance and
            airline manifest filing, and follow the same automated{" "}
            <strong className="text-foreground">60 Days Post-Return</strong>{" "}
            purge window.
          </p>
        </section>

        {/* 6. Retention Schedule (`OD-06` — Gate A Verified) */}
        <section
          id="retention-schedule"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <div className="flex items-center gap-2.5">
            <FileCheck2
              className="size-5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
              6. Data Retention Schedule &amp; Automated Purging
            </h2>
          </div>
          <p className="max-w-[68ch] text-muted-foreground">
            Scheduled automated retention sweeps enforce strict deletion windows
            across identity documents, unbooked leads, and statutory accounting
            records:
          </p>

          <dl className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-xl border border-border bg-secondary/45 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex flex-col gap-1.5 p-4 sm:p-5">
              <dt className="text-sm font-bold text-primary">
                Passports &amp; Identity Scans
              </dt>
              <dd className="text-xs font-bold text-gold-text tabular-nums">
                60 Days Post-Return
              </dd>
              <dd className="text-xs leading-relaxed text-muted-foreground">
                Passport bio-page scans, CNIC and B-Form images, and visa photos
                in private R2 storage are automatically purged 60 days after
                your scheduled KSA return date.
              </dd>
            </div>

            <div className="flex flex-col gap-1.5 p-4 sm:p-5">
              <dt className="text-sm font-bold text-primary">
                Unbooked Inquiries &amp; Leads
              </dt>
              <dd className="text-xs font-bold text-gold-text tabular-nums">
                24 Months
              </dd>
              <dd className="text-xs leading-relaxed text-muted-foreground">
                Web inquiries and direct concierge consultation threads that do
                not convert to confirmed bookings are purged or anonymized 24
                months after last activity.
              </dd>
            </div>

            <div className="flex flex-col gap-1.5 p-4 sm:p-5">
              <dt className="text-sm font-bold text-primary">
                Financial &amp; Tax Ledgers
              </dt>
              <dd className="text-xs font-bold text-gold-text tabular-nums">
                6 Years (Statutory)
              </dd>
              <dd className="text-xs leading-relaxed text-muted-foreground">
                Confirmed booking invoices and payment ledgers are retained for
                6 years pursuant to Section 174 of the Pakistan Income Tax
                Ordinance, 2001.
              </dd>
            </div>
          </dl>
        </section>

        {/* 7. Direct Concierge Messaging, Opt-Out & External Portals */}
        <section
          id="messaging-opt-out"
          className="flex scroll-mt-24 flex-col gap-3 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            7. Direct Concierge Messaging (STOP Opt-Out) &amp; External Portals
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            When you initiate a WhatsApp conversation via a direct{" "}
            <code className="font-mono font-semibold text-primary">wa.me</code>{" "}
            link or submit your phone number on an inquiry form, our concierge
            desk communicates directly with you regarding pricing updates, visa
            status alerts, and itinerary confirmations. You may reply{" "}
            <code className="font-mono font-semibold text-primary">STOP</code>{" "}
            or request opt-out via email at any time to cease all follow-up
            communications to your number.
          </p>
          <p className="max-w-[68ch] text-muted-foreground">
            External third-party portals linked from our pages, including
            WhatsApp, Google Maps, Saudi Nusuk, and Saudi MOFA visa verification
            portals, operate independently under their own privacy policies and
            terms of service.
          </p>
        </section>

        {/* 8. DSAR Rights & Verified Contact */}
        <section
          id="dsar-rights"
          className="flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
        >
          <h2 className="min-w-0 font-display text-xl font-bold tracking-tight text-balance wrap-break-word text-primary sm:text-2xl">
            8. Your Data Rights &amp; DSAR Deletion / Access Workflow
          </h2>
          <p className="max-w-[68ch] text-muted-foreground">
            You have the right to request access to, correction of, or early
            erasure of your personal data and uploaded travel documents (except
            where retention is mandated by Pakistani tax or aviation law). To
            submit a Data Subject Access or Deletion Request (DSAR), contact our
            Data Protection Officer quoting your{" "}
            <code className="font-mono text-primary">ART-...</code> reference
            and registered phone number. Verified requests are completed within{" "}
            <strong className="text-foreground">14 business days</strong>.
          </p>

          <div className="flex flex-col gap-3 rounded-xl border border-gold-border/70 bg-secondary/45 p-5 sm:p-6">
            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 sm:text-sm">
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-gold-text">Legal Entity</dt>
                <dd className="font-medium text-foreground">
                  {legalEntityName}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-gold-text">Headquarters</dt>
                <dd className="font-medium text-foreground">
                  {company.officeAddress}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-gold-text">
                  Privacy &amp; DSAR Email
                </dt>
                <dd>
                  <a
                    href={`mailto:${company.supportEmail}?subject=DSAR%20Privacy%20Request`}
                    className="inline-flex min-h-7 items-center font-semibold break-all text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    {company.supportEmail}
                  </a>
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="font-semibold text-gold-text">
                  Verified Phone Concierge
                </dt>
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
                href={waDsarHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                Submit DSAR via WhatsApp
              </a>
              <Link
                href="/faq"
                className="inline-flex min-h-7 items-center text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                Frequently Asked Questions (FAQ)
              </Link>
            </div>
          </div>
        </section>
      </LegalDocumentShell>
    </>
  )
}
