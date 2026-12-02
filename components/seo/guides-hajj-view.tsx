import * as React from "react"
import Link from "next/link"
import {
  Building2,
  Compass,
  Globe2,
  MessageCircle,
  Phone,
  Plane,
  ShieldCheck,
} from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { HajjInquirySection } from "@/components/public/hajj-inquiry-section"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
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
import {
  coerceMaktabCode,
  FALLBACK_INDICATIVE_HAJJ_PACKAGES,
  HAJJ_2027_FAQS,
  HAJJ_FAQ_SECTION_HEADING,
  HAJJ_MAKTAB_CLARITY_HEADING,
  HAJJ_MAKTAB_CLARITY_ROWS,
  HAJJ_MORA_CHECKLIST_HEADING,
  HAJJ_MORA_POLICY_HEADING,
  HAJJ_MORA_POLICY_INTRO,
  HAJJ_MORA_VERIFICATION_PILLARS,
  HAJJ_PATHWAY_DIASPORA_COLUMN_LABEL,
  HAJJ_PATHWAY_MATRIX_ROWS,
  MAKTAB_ZONE_COMPARISON_ROWS,
} from "@/components/seo/guides-hajj-data"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
  type CompanyInfo,
} from "@/lib/company-info"
import {
  buildBreadcrumbJsonLd,
  buildFaqPageJsonLd,
  buildHajjServiceJsonLd,
  JsonLd,
} from "@/lib/seo/json-ld"
import type { PublicHajjPackageDto } from "@/lib/seo/public-queries"

export interface GuidesHajjSpokeViewProps {
  packages: ReadonlyArray<PublicHajjPackageDto>
  companyInfo?: Partial<CompanyInfo> | null
  inquirySection?: React.ReactNode
}

export function GuidesHajjSpokeView({
  packages,
  companyInfo,
  inquirySection,
}: GuidesHajjSpokeViewProps): React.ReactElement {
  const displayPackages =
    packages.length > 0 ? packages : FALLBACK_INDICATIVE_HAJJ_PACKAGES
  const primaryWhatsapp =
    companyInfo?.primaryWhatsapp ?? DEFAULT_COMPANY_INFO.primaryWhatsapp
  const secondaryPhone =
    companyInfo?.secondaryPhone ?? DEFAULT_COMPANY_INFO.secondaryPhone
  const whatsappHref = toWaMeUrl(
    primaryWhatsapp,
    "Assalam o Alaikum Al Ramlah Travels, I would like indicative Hajj 2027 pre-registration guidance."
  )

  const serviceJsonLd = buildHajjServiceJsonLd(
    displayPackages.map((pkg) => ({
      slug: pkg.slug,
      title: pkg.title,
      maktabTier: pkg.maktabTier,
      durationDays: pkg.durationDays,
      regulatoryDisclaimer: pkg.regulatoryDisclaimer,
    }))
  )
  const faqJsonLd = buildFaqPageJsonLd(HAJJ_2027_FAQS)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { label: "Home", href: "/" },
    { label: "Hajj 2027 Pre-Registration", href: "/hajj-2027" },
  ])

  const renderedInquirySection =
    inquirySection !== undefined ? (
      inquirySection
    ) : (
      <HajjInquirySection
        hajjPackages={[...displayPackages]}
        agencyWhatsapp={primaryWhatsapp}
        secondaryPhone={secondaryPhone}
      />
    )

  return (
    <div className="bg-background text-foreground">
      <JsonLd data={serviceJsonLd} />
      <JsonLd data={faqJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      {/* Compact Light Sanctuary Page Header */}
      <header className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex max-w-3xl flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-[-0.025em] text-balance text-primary sm:text-4xl">
              Hajj 2027 Maktab Packages
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Pakistan MoRA/HGO &amp; Overseas Diaspora Nusuk pre-registration
              across Maktab A+, A, B, C.
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center self-start rounded-xl border border-gold-border bg-accent/35 px-4 py-2 sm:self-auto">
            <ArabicText className="text-base font-bold text-primary sm:text-lg">
              لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ
            </ArabicText>
          </div>
        </div>
      </header>

      {/* Unified Light Maktab Explorer & Pre-Registration Workbench */}
      {renderedInquirySection}

      {/* Clean Light Reference Matrices */}
      <HaramainSectionReveal
        as="section"
        className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8"
      >
        {/* Matrix 1: Maktab A+, A, B & C Camp Zone Comparison */}
        <div
          id="maktab-zone-comparison"
          className="flex scroll-mt-20 flex-col gap-5"
        >
          <div className="flex max-w-3xl flex-col gap-2">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
              Maktab A+, A, B &amp; C Camp Zone Comparison
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Review Mina camp zones (<ArabicText>مشعر منى</ArabicText>) and
              Jamarat (<ArabicText>الجمرات</ArabicText>) walking distances
              alongside Non-Shifting courtyard stays and Aziziya shifting
              itineraries before official quotas open.
            </p>
          </div>

          <Card className="gap-0 rounded-2xl border border-border bg-card py-0 shadow-xs ring-0">
            <div
              tabIndex={0}
              className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Table className="min-w-[840px] text-left text-sm">
                <TableCaption className="sr-only">
                  Comparison of Maktab A+, A, B, and C Mina camp standards,
                  Jamarat distances, shifting architecture, and Mashair
                  transport
                </TableCaption>
                <TableHeader className="bg-secondary/70">
                  <TableRow className="border-border hover:bg-secondary/70">
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      Maktab Category
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      Mina Camp Standard
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      Jamarat Proximity
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      Aziziya vs Non-Shifting Hotel Plan
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      Mashair Transit &amp; Best Fit
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {MAKTAB_ZONE_COMPARISON_ROWS.map((row) => {
                    const zoneCode = coerceMaktabCode(row.zone)
                    const matchedPkg = displayPackages.find(
                      (pkg) => coerceMaktabCode(pkg.maktabTier) === zoneCode
                    )
                    return (
                      <TableRow
                        key={row.zone}
                        className="border-border align-top hover:bg-secondary/35"
                      >
                        <TableCell className="px-4 py-4 align-top whitespace-normal">
                          <span className="block text-sm font-bold text-primary">
                            {row.zone}
                          </span>
                          {matchedPkg && matchedPkg.indicativeSharingPkr > 0 ? (
                            <span className="mt-1 block text-xs text-muted-foreground">
                              From{" "}
                              <span className="font-mono font-semibold text-gold-text tabular-nums">
                                {formatPkr(matchedPkg.indicativeSharingPkr)}
                              </span>
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground">
                          {row.minaCampStandard}
                        </TableCell>
                        <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground tabular-nums">
                          {row.jamaratProximity}
                        </TableCell>
                        <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground">
                          {row.stayArchitecture}
                        </TableCell>
                        <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-muted-foreground">
                          <p className="font-semibold text-primary">
                            {row.mashairTransit}
                          </p>
                          <p className="mt-1">{row.idealPilgrimProfile}</p>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>

        {/* Matrix 2: Pakistan Govt / Private HGO vs Overseas Diaspora (Nusuk Hajj) */}
        <div className="flex flex-col gap-5">
          <div className="flex max-w-3xl flex-col gap-2">
            <div className="flex items-center gap-2 text-primary">
              <Globe2
                className="size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
                Pakistan MoRA / HGO vs Overseas Diaspora (Nusuk Hajj)
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Verify whether your household applies under Pakistan&apos;s
              Ministry of Religious Affairs (MoRA) quota or Saudi Arabia&apos;s{" "}
              <strong className="text-primary">Nusuk Hajj</strong> platform for
              UK, USA, Canada, EU, Australia, and GCC diaspora families.
            </p>
          </div>

          <Card className="gap-0 rounded-2xl border border-border bg-card py-0 shadow-xs ring-0">
            <div
              tabIndex={0}
              className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Table className="min-w-[820px] text-left text-sm">
                <TableCaption className="sr-only">
                  Comparison of Hajj 2027 regulatory channels across Pakistan
                  Government Scheme, Private HGO quota, and Overseas Diaspora
                  Nusuk Hajj
                </TableCaption>
                <TableHeader className="bg-secondary/70">
                  <TableRow className="border-border hover:bg-secondary/70">
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      Regulatory Dimension
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      Pakistan Government Scheme (MoRA)
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      Pakistan Private HGO Quota
                    </TableHead>
                    <TableHead
                      scope="col"
                      className="h-auto px-4 py-3.5 text-xs font-semibold whitespace-normal text-primary"
                    >
                      {HAJJ_PATHWAY_DIASPORA_COLUMN_LABEL}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {HAJJ_PATHWAY_MATRIX_ROWS.map((row) => (
                    <TableRow
                      key={row.criterion}
                      className="border-border align-top hover:bg-secondary/35"
                    >
                      <TableCell className="px-4 py-4 align-top font-semibold whitespace-normal text-primary">
                        {row.criterion}
                      </TableCell>
                      <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground">
                        {row.pakistanGovernmentScheme}
                      </TableCell>
                      <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground">
                        {row.pakistanPrivateHgo}
                      </TableCell>
                      <TableCell className="px-4 py-4 align-top text-xs leading-relaxed whitespace-normal text-foreground">
                        {row.overseasDiasporaNusuk}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </HaramainSectionReveal>

      {/* MoRA Hajj Policy 2027-2030 & Official Digital Payment Verification */}
      <section
        id="mora-hajj-policy"
        className="scroll-mt-20 border-y border-border bg-surface py-10"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex max-w-3xl flex-col gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="size-5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
                {HAJJ_MORA_POLICY_HEADING}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {HAJJ_MORA_POLICY_INTRO}
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <Card className="gap-0 rounded-2xl border border-border bg-card py-0 shadow-xs ring-0 lg:col-span-7">
              <div className="border-b border-border bg-secondary/70 px-5 py-3.5">
                <h3 className="text-sm font-bold text-primary">
                  {HAJJ_MORA_CHECKLIST_HEADING}
                </h3>
              </div>
              <ol className="divide-y divide-border">
                {HAJJ_MORA_VERIFICATION_PILLARS.map((pillar) => (
                  <li
                    key={pillar.stepNumber}
                    className="flex items-start gap-3.5 px-5 py-4"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary font-mono text-xs font-bold text-primary tabular-nums">
                      {pillar.stepNumber}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-bold text-primary">
                          {pillar.title}
                        </h4>
                        <span className="rounded-md border border-gold-border bg-accent/35 px-2 py-0.5 text-xs font-semibold text-gold-text tabular-nums">
                          {pillar.highlightLabel}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {pillar.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="gap-0 rounded-2xl border border-border bg-card py-0 shadow-xs ring-0 lg:col-span-5">
              <div className="border-b border-border bg-secondary/70 px-5 py-3.5">
                <h3 className="text-sm font-bold text-primary">
                  {HAJJ_MAKTAB_CLARITY_HEADING}
                </h3>
              </div>
              <div
                tabIndex={0}
                className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Table className="min-w-[440px] text-left text-xs">
                  <TableCaption className="sr-only">
                    Comparison between Maktab Category A VIP and Category B and
                    C Mina camp standards, Jamarat walking proximity, bedding,
                    and catering tiers
                  </TableCaption>
                  <TableHeader className="bg-secondary/45">
                    <TableRow className="border-border hover:bg-secondary/45">
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3 text-xs font-semibold whitespace-normal text-primary"
                      >
                        Camp Standard
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3 text-xs font-semibold whitespace-normal text-primary"
                      >
                        Category A / VIP
                      </TableHead>
                      <TableHead
                        scope="col"
                        className="h-auto px-4 py-3 text-xs font-semibold whitespace-normal text-primary"
                      >
                        Category B &amp; C
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {HAJJ_MAKTAB_CLARITY_ROWS.map((row) => (
                      <TableRow
                        key={row.dimension}
                        className="border-border align-top hover:bg-secondary/35"
                      >
                        <TableCell className="px-4 py-3.5 align-top font-semibold whitespace-normal text-primary">
                          {row.dimension}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 align-top leading-relaxed whitespace-normal text-foreground tabular-nums">
                          {row.categoryAVip}
                        </TableCell>
                        <TableCell className="px-4 py-3.5 align-top leading-relaxed whitespace-normal text-muted-foreground tabular-nums">
                          {row.categoryBC}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Collapsible FAQs & Single Cross-Hub Directory Card */}
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
        <section id="hajj-faq" className="flex scroll-mt-20 flex-col gap-5">
          <div className="flex max-w-3xl flex-col gap-1.5">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl">
              {HAJJ_FAQ_SECTION_HEADING}
            </h2>
            <p className="text-sm text-muted-foreground">
              Verified Hajj 1448 AH answers covering MoRA 1Link verification,
              passport validity, Maktab zones, and overseas Nusuk coordination.
            </p>
          </div>

          <FaqAccordionClient
            faqs={HAJJ_2027_FAQS.map((f, i) => ({
              id: `hajj-faq-${i}`,
              question: f.question,
              answer: f.answer,
            }))}
          />
        </section>

        {/* Single Light Cross-Hub & Lahore Advisory Desk Card */}
        <Card className="gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs ring-0 sm:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex max-w-2xl flex-col gap-2">
              <h3 className="text-xl font-bold tracking-[-0.02em] text-primary">
                Askari 10 Lahore Advisory Desk &amp; Pilgrimage Guides
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Planning immediate Umrah before Hajj 2027 or coordinating
                dual-origin family travel? Call our Askari 10, Lahore Cantt desk
                on{" "}
                <a
                  href={toTelHref(primaryWhatsapp)}
                  className="inline-flex min-h-6 items-center gap-1 font-mono font-semibold text-primary tabular-nums underline decoration-gold-text/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85"
                >
                  <Phone
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{formatPkPhoneDisplay(primaryWhatsapp)}</span>
                </a>{" "}
                or{" "}
                <a
                  href={toTelHref(secondaryPhone)}
                  className="inline-flex min-h-6 items-center gap-1 font-mono font-semibold text-primary tabular-nums underline decoration-gold-text/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85"
                >
                  <Phone
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{formatPkPhoneDisplay(secondaryPhone)}</span>
                </a>
                .
              </p>
            </div>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-90 motion-reduce:transition-none lg:self-auto"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              <span>WhatsApp Hajj Advisory Desk</span>
            </a>
          </div>

          <nav
            aria-label="Related pilgrimage hubs and guides"
            className="flex flex-wrap gap-2.5 border-t border-border pt-4"
          >
            <Link
              href="/umrah-packages"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-85 motion-reduce:transition-none"
            >
              <ShieldCheck className="size-3.5 text-gold" aria-hidden="true" />
              <span>Group Umrah Packages</span>
            </Link>
            <Link
              href="/umrah-packages/from-lahore"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>Umrah from Lahore</span>
            </Link>
            <Link
              href="/umrah-visa"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>Saudi Umrah Visa Rates</span>
            </Link>
            <Link
              href="/group-tickets"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <Plane className="size-3.5 text-gold-text" aria-hidden="true" />
              <span>Group Air Tickets</span>
            </Link>
            <Link
              href="/hotels/makkah"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <Building2
                className="size-3.5 text-gold-text"
                aria-hidden="true"
              />
              <span>Makkah Hotels</span>
            </Link>
            <Link
              href="/hotels/madinah"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>Madinah Hotels</span>
            </Link>
            <Link
              href="/ziyarat"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <Compass className="size-3.5 text-gold-text" aria-hidden="true" />
              <span>Sacred Ziyarat Guide</span>
            </Link>
            <Link
              href="/faq"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>All Pilgrimage FAQs</span>
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>Lahore Cantt Office</span>
            </Link>
          </nav>
        </Card>
      </div>
    </div>
  )
}
