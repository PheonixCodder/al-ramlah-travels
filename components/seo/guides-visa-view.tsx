import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  Fingerprint,
  Globe2,
  HeartPulse,
  MessageCircle,
  Phone,
  ShieldCheck,
  Users,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { VisaEstimatorCard } from "@/components/public/visa-estimator-card"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  buildUmrahVisaFaqs,
  normalizePublicVisaTierRows,
  SAUDI_BIO_ENROLLMENT_STEPS,
  toVisaServiceJsonLdInputs,
  VACCINATION_AND_ENTRY_RULES,
  VISA_BUILDER_FALLBACK_RATE_LABEL,
  VISA_ELIGIBILITY_MATRIX_ROWS,
  VISA_FAQ_SECTION_HEADING,
} from "@/components/seo/guides-visa-data"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
  type CompanyInfo,
} from "@/lib/company-info"
import {
  BRAND_ARABIC_NAME,
  LIVE_RATE_CONFIRMATION_LABEL,
} from "@/lib/constants/brand"
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildVisaServiceJsonLd,
  JsonLd,
} from "@/lib/seo/json-ld"
import type { PublicVisaRateDto } from "@/lib/seo/public-queries"

export interface GuidesVisaSpokeViewProps {
  visaRates: ReadonlyArray<PublicVisaRateDto>
  companyInfo?: Partial<CompanyInfo> | null
}

const CROSS_HUB_LINKS: ReadonlyArray<{ href: string; label: string }> = [
  {
    href: "/custom-umrah?preset=visa_only",
    label: "Start Visa-Only Application",
  },
  {
    href: "/umrah-packages",
    label: "Group Umrah Packages in PKR",
  },
  {
    href: "/umrah-packages/from-lahore",
    label: "Umrah from Lahore (LHE)",
  },
  {
    href: "/group-tickets",
    label: "Confirmed Group Air Tickets",
  },
  {
    href: "/hotels/makkah",
    label: "Makkah Courtyard & Shuttle Hotels",
  },
  {
    href: "/hotels/madinah",
    label: "Madinah Markaziyah Hotels",
  },
  {
    href: "/faq",
    label: "Frequently Asked Questions",
  },
  {
    href: "/contact",
    label: "Contact Lahore Visa Desk",
  },
] as const

export function GuidesVisaSpokeView({
  visaRates,
  companyInfo,
}: GuidesVisaSpokeViewProps): React.ReactElement {
  const tierRows = normalizePublicVisaTierRows(visaRates)
  const faqs = buildUmrahVisaFaqs(tierRows)
  const serviceJsonLd = buildVisaServiceJsonLd(
    toVisaServiceJsonLdInputs(tierRows)
  )
  const faqJsonLd = buildFaqPageJsonLd(faqs)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: "Saudi Umrah Visa Guide", href: "/umrah-visa" },
  ])

  const primaryWhatsapp =
    companyInfo?.primaryWhatsapp ?? DEFAULT_COMPANY_INFO.primaryWhatsapp
  const secondaryPhone =
    companyInfo?.secondaryPhone ?? DEFAULT_COMPANY_INFO.secondaryPhone
  const whatsappHref = toWaMeUrl(
    primaryWhatsapp,
    "Assalam o Alaikum Al Ramlah Travels, I need a Saudi Umrah e-Visa quote in PKR."
  )

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={serviceJsonLd} />
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      {/* Above-the-Fold Calculator & Tier Overview */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-7">
            <div className="flex flex-col gap-2">
              <h1 className="text-3xl font-bold tracking-[-0.025em] text-balance text-primary sm:text-4xl lg:leading-[1.12]">
                Saudi Umrah E-Visa Rates
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                Fixed PKR per-passport pricing auto-derived from your KSA travel
                dates.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {tierRows.map((row) => (
                <Card
                  key={row.tier}
                  className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-bold tracking-[-0.02em] text-primary">
                        {row.tier === "short_term"
                          ? "Short-Term Umrah Visa"
                          : "Long-Term Umrah Visa"}
                      </h2>
                      <Badge
                        variant="secondary"
                        className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text tabular-nums"
                      >
                        {row.tier === "short_term"
                          ? "1 to 30 inclusive days"
                          : "31 to 90 inclusive days"}
                      </Badge>
                    </div>

                    {row.pricePkr !== null ? (
                      <div className="text-2xl font-bold tracking-[-0.02em] text-primary tabular-nums sm:text-3xl">
                        {formatPkr(row.pricePkr)}
                      </div>
                    ) : (
                      <div className="text-sm font-bold text-gold-text">
                        {VISA_BUILDER_FALLBACK_RATE_LABEL}
                      </div>
                    )}

                    <p className="text-xs font-medium text-muted-foreground">
                      Per passport (Adults, Children &amp; Infants)
                    </p>
                  </div>

                  <p className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                    {row.notes}
                  </p>
                </Card>
              ))}
            </div>

            <Card className="gap-0 rounded-2xl border border-border bg-card p-0 py-0 shadow-2xs ring-0">
              <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <div className="flex flex-col gap-2 p-5">
                  <div className="flex items-start gap-2">
                    <CalendarClock
                      className="mt-0.5 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-bold text-primary">
                      Hotel-Bundled Nusuk Masar
                    </h2>
                  </div>
                  <Badge
                    variant="outline"
                    className="h-auto w-fit rounded-md border-gold-border bg-secondary/55 px-2 py-0.5 text-xs font-semibold text-gold-text"
                  >
                    {LIVE_RATE_CONFIRMATION_LABEL}
                  </Badge>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {tierRows[0]?.masarBundleRule}. Stay days compute from KSA
                    Arrival to Departure dates automatically.
                  </p>
                </div>

                <div className="flex flex-col gap-2 p-5">
                  <div className="flex items-start gap-2">
                    <Users
                      className="mt-0.5 size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-bold text-primary">
                      Infant (&lt;2 Years) Rule
                    </h2>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Visa passports equal{" "}
                    <strong className="text-foreground">
                      Adults + Children + Infants
                    </strong>
                    . Every infant needs a passport and e-visa while taking{" "}
                    <span className="font-semibold text-foreground tabular-nums">
                      0
                    </span>{" "}
                    hotel beds and{" "}
                    <span className="font-semibold text-foreground tabular-nums">
                      0
                    </span>{" "}
                    transport seats.
                  </p>
                </div>
              </div>
            </Card>
          </div>

          <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
            <VisaEstimatorCard
              tierRows={tierRows}
              whatsappNumber={primaryWhatsapp}
            />
          </div>
        </div>
      </section>

      {/* Nusuk Hotel BRN, Saudi Visa Bio & NADRA Compliance Guide */}
      <section
        id="nusuk-compliance-guide"
        className="border-y border-border bg-surface py-10 lg:py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex max-w-3xl flex-col gap-1.5">
            <div className="flex items-start gap-2">
              <ShieldCheck
                className="mt-1 size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <h2 className="text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl">
                Nusuk Hotel BRN, Saudi Visa Bio &amp; NADRA Compliance Guide
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Essential Saudi Ministry of Hajj and Umrah rules and Pakistani
              departure documentation required prior to e-visa submission.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
            <Card className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <Building2
                      className="mt-1 size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold tracking-[-0.01em] text-primary">
                      Nusuk Hotel BRN Requirement
                    </h3>
                  </div>
                  <Badge
                    variant="secondary"
                    className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                  >
                    Operator Routed
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Pakistani passport holders cannot self-issue an Umrah e-visa
                  directly on Nusuk. Every visa filing from Pakistan must route
                  through an authorized travel operator linked to a confirmed{" "}
                  <strong className="font-semibold text-foreground">
                    Nusuk Hotel Booking Reference Number (BRN)
                  </strong>{" "}
                  and a confirmed return flight ticket.
                </p>
              </div>
              <p className="border-t border-border pt-3 text-xs font-medium text-primary">
                Al Ramlah Travels verifies hotel BRN and Masar itinerary linkage
                before MOFA filing.
              </p>
            </Card>

            <Card className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <Fingerprint
                      className="mt-1 size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold tracking-[-0.01em] text-primary">
                      Saudi Visa Bio Smartphone Enrollment
                    </h3>
                  </div>
                  <Badge
                    variant="secondary"
                    className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text tabular-nums"
                  >
                    Ages 6+
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Applicants aged{" "}
                  <strong className="font-semibold text-foreground tabular-nums">
                    6+
                  </strong>{" "}
                  complete passport MRZ scanning, facial capture, and 10-finger
                  enrollment on the official Saudi Visa Bio mobile app before
                  filing, reducing routine embassy and Tasheer visits. Children
                  under 6 and seniors over 80 hold age-based exceptions.
                </p>
              </div>
              <a
                href="#saudi-bio-fingerprint-guide"
                className="inline-flex min-h-7 items-center gap-1.5 border-t border-border pt-3 text-xs font-semibold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>View step-by-step Saudi Visa Bio checklist</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
            </Card>

            <Card className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <FileCheck2
                      className="mt-1 size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold tracking-[-0.01em] text-primary">
                      NADRA Digital Vaccination Certificates
                    </h3>
                  </div>
                  <Badge
                    variant="secondary"
                    className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                  >
                    Exit &amp; Entry
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Mandatory{" "}
                  <strong className="font-semibold text-foreground">
                    NADRA-integrated Polio and Meningitis (ACWY-135)
                  </strong>{" "}
                  vaccination certificates from authorized government hospitals
                  or centers are required for Pakistani departure clearance and
                  Saudi port entry.
                </p>
              </div>
              <p className="border-t border-border pt-3 text-xs font-medium text-primary tabular-nums">
                Complete ACWY-135 at least 10 days before travel and carry
                printed QR cards in cabin baggage.
              </p>
            </Card>

            <Card className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs ring-0">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-2">
                    <Users
                      className="mt-1 size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold tracking-[-0.01em] text-primary">
                      Women Traveling Without a Mahram
                    </h3>
                  </div>
                  <Badge
                    variant="secondary"
                    className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                  >
                    Group Eligibility
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Under current Saudi Ministry of Hajj and Umrah rules,{" "}
                  <strong className="font-semibold text-foreground">
                    women of any age
                  </strong>{" "}
                  are eligible to perform Umrah without a Mahram when traveling
                  as part of an organized, licensed Umrah group.
                </p>
              </div>
              <p className="border-t border-border pt-3 text-xs font-medium text-primary">
                Group filings include verified Nusuk Hotel BRN lodging, group
                transfers, and return airfare.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Biometrics & Health Readiness */}
      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
            <div
              id="saudi-bio-fingerprint-guide"
              className="flex min-w-0 scroll-mt-24 flex-col gap-4 lg:col-span-7"
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start gap-2">
                  <Fingerprint
                    className="mt-1 size-5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl">
                    Saudi Visa Bio App Fingerprint Guide
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Complete smartphone biometric enrollment from home in Pakistan
                  without standing in embassy queues.
                </p>
              </div>

              <Card className="gap-0 rounded-2xl border border-border bg-card p-0 py-0 shadow-2xs ring-0">
                <ol className="divide-y divide-border">
                  {SAUDI_BIO_ENROLLMENT_STEPS.map((step) => (
                    <li
                      key={step.stepNumber}
                      className="flex items-start gap-3.5 px-5 py-4"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-primary tabular-nums">
                        {step.stepNumber}
                      </span>
                      <div className="flex flex-col gap-1">
                        <h3 className="text-sm font-bold text-primary">
                          {step.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {step.instruction}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            </div>

            <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start gap-2">
                  <HeartPulse
                    className="mt-1 size-5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl">
                    Vaccination &amp; Entry Port Rules
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Carry physical vaccination cards in cabin hand-carry for
                  Pakistani departure and Saudi immigration inspection.
                </p>
              </div>

              <Card className="gap-0 rounded-2xl border border-border bg-card p-0 py-0 shadow-2xs ring-0">
                <div className="divide-y divide-border">
                  {VACCINATION_AND_ENTRY_RULES.map((item) => (
                    <div
                      key={item.title}
                      className="flex flex-col gap-1.5 px-5 py-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-primary">
                          {item.title}
                        </h3>
                        <Badge
                          variant="secondary"
                          className="h-auto rounded-md px-2 py-0.5 text-xs font-semibold text-gold-text"
                        >
                          {item.badge}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {item.requirement}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Passport & Residency Matrix */}
      <section className="border-y border-border bg-surface py-10 lg:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex max-w-3xl flex-col gap-1.5">
            <div className="flex items-start gap-2">
              <Globe2
                className="mt-1 size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <h2 className="text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl">
                Passport &amp; Residency Visa Matrix
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Compare Saudi permit rules across Pakistani, overseas diaspora,
              GCC, UK, US, and EU passport profiles traveling together.
            </p>
          </div>

          <Card className="gap-0 rounded-2xl border border-border bg-card py-0 shadow-2xs ring-0">
            <ResponsiveDataTable
              className="md:text-sm lg:min-w-[780px]"
              caption="Comparison of Saudi Umrah visa eligibility across Pakistani, GCC, UK, US, Canadian, and EU passport and residency profiles"
            >
              <ResponsiveTableHeader className="bg-secondary/70">
                <ResponsiveTableRow className="border-border hover:bg-secondary/70">
                  <ResponsiveTableHead className="text-xs font-semibold">
                    Traveler Passport / Residency Profile
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="text-xs font-semibold">
                    Applicable Saudi Permit
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="text-xs font-semibold">
                    Hotel &amp; Nusuk Masar Coupling
                  </ResponsiveTableHead>
                  <ResponsiveTableHead className="text-xs font-semibold">
                    Biometrics &amp; Health Clearance
                  </ResponsiveTableHead>
                </ResponsiveTableRow>
              </ResponsiveTableHeader>
              <ResponsiveTableBody>
                {VISA_ELIGIBILITY_MATRIX_ROWS.map((row) => (
                  <ResponsiveTableRow
                    key={row.travelerCategory}
                    className="border-border align-top hover:bg-secondary/35"
                  >
                    <ResponsiveDataCell isRowHeader className="md:py-4">
                      {row.travelerCategory}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Applicable Saudi Permit"
                      mobileLayout="stacked"
                      className="md:py-4"
                      valueClassName="text-xs leading-relaxed text-foreground"
                    >
                      {row.recommendedPermit}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Hotel & Nusuk Masar Coupling"
                      mobileLayout="stacked"
                      className="md:py-4"
                      valueClassName="text-xs leading-relaxed text-foreground"
                    >
                      {row.hotelMasarRule}
                    </ResponsiveDataCell>
                    <ResponsiveDataCell
                      label="Biometrics & Health Clearance"
                      mobileLayout="stacked"
                      className="md:py-4"
                      valueClassName="text-xs leading-relaxed text-muted-foreground"
                    >
                      {row.biometricsAndHealth}
                    </ResponsiveDataCell>
                  </ResponsiveTableRow>
                ))}
              </ResponsiveTableBody>
            </ResponsiveDataTable>
          </Card>
        </div>
      </section>

      {/* Collapsible FAQs & Cross-Hub Directory */}
      <section id="visa-faq" className="py-10 lg:py-14">
        <div className="mx-auto flex max-w-5xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl">
                {VISA_FAQ_SECTION_HEADING}
              </h2>
              <p className="text-sm text-muted-foreground">
                Official Saudi consular, Nusuk Masar, and Pakistani biometric
                guidance verified by our Lahore visa desk.
              </p>
            </div>

            <FaqAccordionClient
              faqs={faqs.map((faq, idx) => ({
                id: `visa-faq-${idx}`,
                question: faq.question,
                answer: faq.answer,
              }))}
            />
          </div>

          <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-2xs">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex flex-col gap-1.5">
                <h3 className="text-lg font-bold tracking-[-0.02em] text-primary sm:text-xl">
                  Askari 10, Lahore Cantt Visa Desk
                </h3>
                <p className="flex items-start gap-1.5 text-xs text-muted-foreground sm:text-sm">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    In-person passport review and Saudi Bio support{" "}
                    <span className="whitespace-nowrap">
                      (
                      <ArabicText className="whitespace-nowrap">
                        {BRAND_ARABIC_NAME}
                      </ArabicText>
                      )
                    </span>
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={toTelHref(primaryWhatsapp)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary/60 px-3.5 py-2 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{formatPkPhoneDisplay(primaryWhatsapp)}</span>
                </a>
                <a
                  href={toTelHref(secondaryPhone)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary/60 px-3.5 py-2 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{formatPkPhoneDisplay(secondaryPhone)}</span>
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-wa-surface="visa_guide_desk"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-gold-border bg-secondary px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <MessageCircle
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>WhatsApp Visa Desk</span>
                </a>
              </div>
            </div>

            <nav
              aria-label="Related Umrah packages, hotels, and pilgrim guides"
              className="flex flex-wrap items-center gap-2 border-t border-border pt-4"
            >
              {CROSS_HUB_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  rel={
                    item.href.includes("/custom-umrah?") ||
                    item.href.startsWith("/track")
                      ? "nofollow"
                      : undefined
                  }
                  className={
                    item.href === "/custom-umrah?preset=visa_only"
                      ? "inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      : "inline-flex min-h-9 items-center rounded-xl border border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  }
                >
                  <span>{item.label}</span>
                  {item.href === "/custom-umrah?preset=visa_only" ? (
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  ) : null}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>
    </div>
  )
}
