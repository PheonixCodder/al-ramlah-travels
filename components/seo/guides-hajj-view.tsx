import * as React from "react"
import Link from "next/link"
import { MessageCircle, Phone } from "lucide-react"
import { HaramainSectionReveal } from "@/components/motion"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { HajjInquirySection } from "@/components/public/hajj-inquiry-section"
import { PublicPageHeader } from "@/components/public/public-page-header"
import { toWaMeUrl } from "@/components/public/public-utils"
import { HajjRegulatoryAtlas } from "@/components/public/umrah/hajj-regulatory-atlas"
import {
  FALLBACK_INDICATIVE_HAJJ_PACKAGES,
  HAJJ_2027_FAQS,
  HAJJ_FAQ_SECTION_HEADING,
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

      <HaramainSectionReveal as="div" yOffset={0} duration={0.2}>
        <PublicPageHeader
          container="page"
          title="Hajj 2027"
          description="Compare indicative Maktab categories and join our free priority list for Pakistan and overseas families."
          arabicText="لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ"
        />
      </HaramainSectionReveal>

      {/* Section 1: Clean Maktab Picker & Priority List Registration */}
      {renderedInquirySection}

      {/* Section 2: Clean 3-Tab Reference Card (Always Visible, Zero Reveal Gap) */}
      <HajjRegulatoryAtlas packages={displayPackages} />

      {/* Section 3: Sticky-Left FAQ Split Matching Home */}
      <section
        id="hajj-faq"
        aria-labelledby="hajj-faq-heading"
        className="mx-auto max-w-7xl scroll-mt-24 border-t border-border/70 px-4 pt-8 pb-16 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-4">
            <h2
              id="hajj-faq-heading"
              className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              {HAJJ_FAQ_SECTION_HEADING}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Planning Hajj 2027 from Pakistan or coordinating overseas family
              travel through Nusuk Hajj? Speak directly with our Askari 10,
              Lahore Cantt desk.
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={toTelHref(primaryWhatsapp)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 py-2 font-mono text-xs font-semibold text-primary-foreground tabular-nums transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <Phone
                  className="size-3.5 shrink-0 text-gold"
                  aria-hidden="true"
                />
                <span>{formatPkPhoneDisplay(primaryWhatsapp)}</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                data-wa-surface="hajj_advisory_desk"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <MessageCircle
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>WhatsApp</span>
              </a>
            </div>

            {secondaryPhone ? (
              <a
                href={toTelHref(secondaryPhone)}
                className="w-fit font-mono text-xs font-semibold text-muted-foreground tabular-nums underline decoration-border underline-offset-4 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {formatPkPhoneDisplay(secondaryPhone)}
              </a>
            ) : null}

            <nav
              aria-label="Related pilgrimage guides"
              className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm font-semibold text-primary"
            >
              <Link
                href="/umrah-packages"
                className="w-fit transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Umrah Packages
              </Link>
              <Link
                href="/umrah-visa"
                className="w-fit transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Umrah Visa
              </Link>
              <Link
                href="/hotels/makkah"
                className="w-fit transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Makkah Hotels
              </Link>
              <Link
                href="/contact"
                className="w-fit transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Contact Our Team
              </Link>
            </nav>
          </div>

          <div className="min-w-0 lg:col-span-8">
            <FaqAccordionClient
              faqs={HAJJ_2027_FAQS.map((f, i) => ({
                id: `hajj-faq-${i}`,
                question: f.question,
                answer: f.answer,
              }))}
            />
          </div>
        </div>
      </section>
    </div>
  )
}
