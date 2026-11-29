import type { Metadata } from "next"
import Link from "next/link"
import { Database, FileCheck2, Lock } from "lucide-react"
import { PublicPageHero } from "@/components/public/public-page-hero"
import { toWaMeUrl } from "@/components/public/public-utils"
import { TrustLegalCrosslinks } from "@/components/seo/trust-legal-crosslinks"
import { Card } from "@/components/ui/card"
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

export default async function PrivacyPolicyPage() {
  const company = await getCachedCompanyInfo()
  const legalEntityName = company.legalEntityName || company.agencyName
  const waDsarHref = toWaMeUrl(
    company.primaryWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, I would like to submit a Data Subject Access / Deletion Request (DSAR)."
  )
  const primaryTelHref = toTelHref(company.primaryWhatsapp)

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
    <div className="min-h-screen bg-background">
      <JsonLd data={privacyWebPageJsonLd} />

      <PublicPageHero
        variant="read"
        breadcrumbs={[{ label: "Privacy Policy", href: "/privacy" }]}
        title="Privacy Policy & Personal Data Protection Notice"
        description={
          <>
            Controller:{" "}
            <strong className="text-foreground">{legalEntityName}</strong>{" "}
            &middot; Effective &amp; Verified for 2026 to 2027 Pilgrimage
            Operations
          </>
        }
      />

      <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <article>
          <Card className="gap-8 rounded-3xl border border-border px-8 py-8 shadow-xs ring-0 sm:px-12 sm:py-12">
            <div className="flex flex-col gap-8 text-sm leading-relaxed text-foreground">
              {/* 1. Data We Collect */}
              <section className="flex flex-col gap-2.5">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-primary">
                  1. Categories of Pilgrim Data Collected
                </h2>
                <p className="text-muted-foreground">
                  When you configure a Custom Umrah Itinerary, reserve a Group
                  Umrah Departure, register for Indicative Hajj 2027
                  pre-registration, or communicate with {legalEntityName} via
                  WhatsApp, we collect only the data necessary to fulfill Saudi
                  visa, aviation, and hospitality logistics:
                </p>
                <ul className="flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground">
                  <li>
                    <strong className="text-foreground">
                      Contact &amp; Lead Data:
                    </strong>{" "}
                    Full name, phone number, WhatsApp number, optional email
                    address, and city/country of residence.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Itinerary &amp; Quotation Parameters:
                    </strong>{" "}
                    KSA arrival and departure dates, adult/child/infant counts,
                    Makkah &amp; Madinah hotel selections, flight gateway
                    preferences, ground transport legs, and special
                    mobility/dietary notes.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      First-Touch Web Attribution Metadata:
                    </strong>{" "}
                    Optional campaign query tags (
                    <code className="font-mono text-xs">utm_source</code>,{" "}
                    <code className="font-mono text-xs">utm_medium</code>,{" "}
                    <code className="font-mono text-xs">utm_campaign</code>,{" "}
                    <code className="font-mono text-xs">utm_content</code>,{" "}
                    <code className="font-mono text-xs">utm_term</code>),
                    initial relative{" "}
                    <code className="font-mono text-xs">landing_page</code>{" "}
                    path, and sanitized external{" "}
                    <code className="font-mono text-xs">http_referrer</code>{" "}
                    attached strictly when you submit an inquiry form.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Identity &amp; Visa Documentation (Booked Pilgrims):
                    </strong>{" "}
                    Machine-readable passport bio-pages, CNIC / NADRA B-Form
                    copies, white-background visa photographs, next-of-kin
                    details, and vaccination/blood-group records required by the
                    Saudi Ministry of Hajj &amp; Umrah (Nusuk / Masar) and
                    airlines.
                  </li>
                </ul>
              </section>

              {/* 2. Sub-Processors & Cloud Infrastructure */}
              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Database
                    className="size-5 text-gold-text"
                    aria-hidden="true"
                  />
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-primary">
                    2. Authorized Sub-Processors &amp; Cloud Storage
                    Architecture
                  </h2>
                </div>
                <p className="text-muted-foreground">
                  We do not sell, rent, or broker pilgrim data to third-party
                  advertisers. Operational records are processed through audited
                  infrastructure providers under strict security controls:
                </p>

                <div
                  tabIndex={0}
                  className="overflow-x-auto rounded-2xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Table className="text-left text-xs sm:text-sm">
                    <TableCaption className="sr-only">
                      Authorized cloud infrastructure and sub-processor
                      safeguards
                    </TableCaption>
                    <TableHeader className="bg-secondary">
                      <TableRow className="border-border hover:bg-secondary">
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
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                          Neon Serverless PostgreSQL
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Primary relational database for dossiers, quotations,
                          and immutable audit logs
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          TLS in transit, AES-256 encryption at rest,
                          role-scoped access
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                          Cloudflare R2 Object Storage
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Storage for pilgrim travel documents, social studio
                          media assets, and booking attachments
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Private bucket isolation; sensitive keys served
                          exclusively via authenticated, short-lived signed
                          proxy URLs
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-border hover:bg-transparent">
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
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                          Google Gemini / OpenRouter AI
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Internal staff itinerary copywriting and customer
                          service assistance
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Zero-Data-Retention (
                          <code className="font-mono">
                            data_collection: &quot;deny&quot;
                          </code>
                          ); sanitized prompts; zero model training on pilgrim
                          PII
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-border hover:bg-transparent">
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
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-3 font-semibold whitespace-normal text-foreground">
                          Resend &amp; Vercel Inc.
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Transactional email dispatch and global HTTPS edge
                          hosting
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          TLS 1.2+, strict HSTS &amp; Content-Security-Policy
                          headers
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
                <p className="text-xs text-muted-foreground">
                  In addition, confirmed bookings are transmitted to official
                  Kingdom of Saudi Arabia visa platforms (MOFA / Nusuk / Masar),
                  IATA airlines, and contracted Makkah/Madinah hotels strictly
                  to issue your eVisa, tickets, and room reservations.
                </p>
              </section>

              {/* 3. Cookies & Local Session Storage (`SEO-028` — `alramlah_attribution_v1` Disclosed) */}
              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Lock className="size-5 text-gold-text" aria-hidden="true" />
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-primary">
                    3. Cookies &amp; Browser Storage Disclosure
                  </h2>
                </div>
                <p className="text-muted-foreground">
                  We use strictly necessary security cookies and ephemeral
                  first-party browser tab storage (
                  <code className="font-mono text-xs">sessionStorage</code>). We
                  do not deploy third-party behavioral advertising cookies or
                  cross-site tracking pixels on public pilgrimage pages:
                </p>

                <div
                  tabIndex={0}
                  className="overflow-x-auto rounded-2xl border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Table className="text-left text-xs sm:text-sm">
                    <TableCaption className="sr-only">
                      Cookies and first-party browser sessionStorage disclosure
                    </TableCaption>
                    <TableHeader className="bg-secondary">
                      <TableRow className="border-border hover:bg-secondary">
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
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-3 whitespace-normal">
                          <code className="font-mono text-xs font-semibold text-foreground">
                            better-auth.session_token
                          </code>
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          <code className="font-mono text-xs">HttpOnly</code>,{" "}
                          <code className="font-mono text-xs">Secure</code>,{" "}
                          <code className="font-mono text-xs">
                            SameSite=Lax
                          </code>{" "}
                          cookie (Staff only)
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Strictly necessary authentication and CSRF protection
                          for signed-in administrative staff.
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-3 whitespace-normal">
                          <code className="font-mono text-xs font-semibold text-foreground">
                            social_oauth_state_*
                          </code>
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          10-minute{" "}
                          <code className="font-mono text-xs">HttpOnly</code>{" "}
                          cookie (Staff only)
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          CSRF state verification during administrative social
                          account OAuth linking.
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-3 whitespace-normal">
                          <code className="font-mono text-xs font-semibold text-foreground">
                            alramlah_planner_draft_v1
                          </code>
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          First-party{" "}
                          <code className="font-mono text-xs">
                            sessionStorage
                          </code>{" "}
                          (Cleared when tab closes)
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Preserves non-PII Umrah planner selections (dates,
                          hotel ids, passenger counts, never passport numbers or
                          contact PII) across page refreshes.
                        </TableCell>
                      </TableRow>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableCell className="px-4 py-3 whitespace-normal">
                          <code className="font-mono text-xs font-semibold text-foreground">
                            alramlah_attribution_v1
                          </code>
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          First-party{" "}
                          <code className="font-mono text-xs">
                            sessionStorage
                          </code>{" "}
                          (Cleared when tab closes)
                        </TableCell>
                        <TableCell className="px-4 py-3 whitespace-normal">
                          Stores non-PII first-touch campaign parameters (
                          <code className="font-mono text-xs">utm_source</code>,{" "}
                          <code className="font-mono text-xs">utm_medium</code>,{" "}
                          <code className="font-mono text-xs">
                            utm_campaign
                          </code>
                          ,{" "}
                          <code className="font-mono text-xs">utm_content</code>
                          , <code className="font-mono text-xs">utm_term</code>
                          ), relative{" "}
                          <code className="font-mono text-xs">
                            landing_page
                          </code>
                          , and sanitized external{" "}
                          <code className="font-mono text-xs">
                            http_referrer
                          </code>{" "}
                          so our concierge desk knows which pilgrimage guide or
                          campaign assisted your inquiry.
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </section>

              {/* 4. Retention Schedule (`OD-06` — Gate A Verified) */}
              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <FileCheck2
                    className="size-5 text-gold-text"
                    aria-hidden="true"
                  />
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-primary">
                    4. Data Retention Schedule &amp; Automated Purging
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Card className="gap-1 rounded-2xl border border-border bg-secondary/55 px-4 py-4 ring-0">
                    <h3 className="text-sm font-bold text-primary">
                      Passports &amp; Identity Scans
                    </h3>
                    <p className="text-xs font-bold text-gold-text tabular-nums">
                      60 Days Post-Return
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Passport bio-page scans, CNIC/B-Form images, and visa
                      photos in private R2 storage are automatically purged 60
                      days after your scheduled KSA return date.
                    </p>
                  </Card>

                  <Card className="gap-1 rounded-2xl border border-border bg-secondary/55 px-4 py-4 ring-0">
                    <h3 className="text-sm font-bold text-primary">
                      Unbooked Inquiries &amp; Leads
                    </h3>
                    <p className="text-xs font-bold text-gold-text tabular-nums">
                      24 Months
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Web inquiries and direct concierge consultation threads
                      that do not convert to confirmed bookings are purged or
                      anonymized 24 months after last activity.
                    </p>
                  </Card>

                  <Card className="gap-1 rounded-2xl border border-border bg-secondary/55 px-4 py-4 ring-0">
                    <h3 className="text-sm font-bold text-primary">
                      Financial &amp; Tax Ledgers
                    </h3>
                    <p className="text-xs font-bold text-gold-text tabular-nums">
                      6 Years (Statutory)
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Confirmed booking invoices and payment ledgers are
                      retained for 6 years pursuant to Section 174 of the
                      Pakistan Income Tax Ordinance, 2001.
                    </p>
                  </Card>
                </div>
              </section>

              {/* 5. Direct Concierge Messaging & Communication Opt-Out */}
              <section className="flex flex-col gap-2.5">
                <h2 className="text-xl font-bold tracking-[-0.02em] text-primary">
                  5. Direct Concierge Messaging &amp; Communication Opt-Out
                </h2>
                <p className="text-muted-foreground">
                  When you initiate a WhatsApp conversation via a direct{" "}
                  <code className="font-mono font-semibold text-primary">
                    wa.me
                  </code>{" "}
                  link or submit your phone number on an inquiry form, our
                  concierge desk communicates directly with you regarding
                  pricing updates, visa status alerts, and itinerary
                  confirmations. You may reply{" "}
                  <code className="font-mono font-semibold text-primary">
                    STOP
                  </code>{" "}
                  or request opt-out via email at any time to cease all
                  follow-up communications to your number.
                </p>
              </section>

              {/* 6. DSAR Rights & Verified Contact */}
              <section>
                <Card className="gap-3 rounded-2xl border border-gold-border/70 bg-secondary/55 px-6 py-6 ring-0">
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-primary">
                    6. Your Data Rights &amp; DSAR Deletion / Access Workflow
                  </h2>
                  <p className="text-muted-foreground">
                    You have the right to request access to, correction of, or
                    early erasure of your personal data and uploaded travel
                    documents (except where retention is mandated by Pakistani
                    tax or aviation law). To submit a Data Subject Access or
                    Deletion Request (DSAR), contact our Data Protection Officer
                    quoting your <code className="font-mono">ART-...</code>{" "}
                    reference and registered phone number. Verified requests are
                    completed within{" "}
                    <strong className="text-foreground">
                      14 business days
                    </strong>
                    :
                  </p>
                  <div className="flex flex-col gap-1.5 pt-1 text-xs text-foreground sm:text-sm">
                    <p>
                      <strong>Legal Entity:</strong> {legalEntityName}
                    </p>
                    <p>
                      <strong>Headquarters:</strong> {company.officeAddress}
                    </p>
                    <p>
                      <strong>Privacy &amp; DSAR Email:</strong>{" "}
                      <a
                        href={`mailto:${company.supportEmail}?subject=DSAR%20Privacy%20Request`}
                        className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                      >
                        {company.supportEmail}
                      </a>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <span>
                        <strong>
                          Verified Phone &amp; WhatsApp Concierge:
                        </strong>{" "}
                        <a
                          href={primaryTelHref}
                          className="inline-flex min-h-6 items-center font-semibold text-primary tabular-nums underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                        >
                          {company.hotlineDisplay}
                        </a>
                      </span>
                      <a
                        href={waDsarHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                      >
                        Submit DSAR via WhatsApp
                      </a>
                      <Link
                        href="/faq"
                        className="inline-flex min-h-6 items-center font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                      >
                        Frequently Asked Questions (FAQ)
                      </Link>
                    </div>
                  </div>
                </Card>
              </section>
            </div>
          </Card>
        </article>

        <TrustLegalCrosslinks currentPath="/privacy" />
      </div>
    </div>
  )
}
