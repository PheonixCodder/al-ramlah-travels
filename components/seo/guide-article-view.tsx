import * as React from "react"
import NextImage, { type ImageProps } from "next/image"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { GuideVisualDiagram } from "@/components/public/guide-visual-diagram"
import { PublicPageHeader } from "@/components/public/public-page-header"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
  type CompanyInfo,
} from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import { resolveGuideVisualProfile } from "@/lib/domain/guides-media"
import {
  GUIDE_CATEGORY_META,
  type UmrahAuthorityGuide,
} from "@/lib/seo/guides-catalog"
import {
  buildFaqPageJsonLd,
  JsonLd,
  ORGANIZATION_JSONLD_ID,
} from "@/lib/seo/json-ld"
import {
  CANONICAL_ORIGIN,
  DEFAULT_PUBLIC_OG_IMAGE_URL,
} from "@/lib/seo/metadata"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

const UTC_SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

function formatEditorialDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || "").trim())
  if (!match) {
    return isoDate
  }
  const year = match[1]
  const monthIdx = Number(match[2]) - 1
  const day = Number(match[3])
  const monthLabel = UTC_SHORT_MONTHS[monthIdx]
  if (!monthLabel || !Number.isFinite(day)) {
    return isoDate
  }
  return `${monthLabel} ${day}, ${year}`
}

export interface GuideRateSnapshot {
  shortTermVisaPkr: number | null
  longTermVisaPkr: number | null
  lahoreLowestPackagePkr: number | null
  lahore15DayLowestPkr: number | null
  lahore21DayLowestPkr: number | null
  lahoreUpcomingFlightsCount: number
}

export interface GuideArticleViewProps {
  guide: UmrahAuthorityGuide
  rateSnapshot: GuideRateSnapshot
  companyInfo?: Partial<CompanyInfo> | null
  siblingGuides?: ReadonlyArray<UmrahAuthorityGuide>
}

export function GuideArticleView({
  guide,
  rateSnapshot,
  companyInfo,
  siblingGuides = [],
}: GuideArticleViewProps): React.ReactElement {
  const categoryMeta = GUIDE_CATEGORY_META[guide.category]
  const visualProfile = resolveGuideVisualProfile(guide.slug, guide.category)
  const articleUrl = `${CANONICAL_ORIGIN}/guides/${encodeURIComponent(guide.slug)}`
  const articleHeroImageAbsoluteUrl = `${CANONICAL_ORIGIN}${visualProfile.coverImage}`
  const formattedUpdatedDate = formatEditorialDate(guide.updatedAt)

  const primaryPhone =
    companyInfo?.primaryWhatsapp ?? DEFAULT_COMPANY_INFO.primaryWhatsapp
  const secondaryPhone =
    companyInfo?.secondaryPhone ?? DEFAULT_COMPANY_INFO.secondaryPhone
  const officeAddress =
    companyInfo?.officeAddress ?? DEFAULT_COMPANY_INFO.officeAddress

  const primaryDisplay = formatPkPhoneDisplay(primaryPhone)
  const secondaryDisplay = formatPkPhoneDisplay(secondaryPhone)
  const waHref = toWaMeUrl(
    primaryPhone,
    `Assalam o Alaikum Al Ramlah Travels, I just read "${guide.breadcrumbTitle}" and would like guidance for our family Umrah.`
  )

  const articleJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${articleUrl}#article`,
    headline: guide.title,
    description: guide.seoDescription,
    datePublished: guide.publishedAt,
    dateModified: guide.updatedAt,
    inLanguage: "en-PK",
    image: [articleHeroImageAbsoluteUrl, DEFAULT_PUBLIC_OG_IMAGE_URL],
    articleSection: categoryMeta.label,
    author: { "@id": ORGANIZATION_JSONLD_ID },
    publisher: { "@id": ORGANIZATION_JSONLD_ID },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
  }

  const faqJsonLd = buildFaqPageJsonLd(guide.faqs)

  return (
    <div className="bg-background text-foreground">
      {/* Emit Article + FAQPage JSON-LD BEFORE PublicPageHeader so BreadcrumbList stays last */}
      <JsonLd data={articleJsonLd} />
      <JsonLd data={faqJsonLd} />

      <PublicPageHeader
        container="page"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pilgrim Guides", href: "/guides" },
          { label: guide.breadcrumbTitle, href: `/guides/${guide.slug}` },
        ]}
        topSlot={
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
            <Link
              href="/guides"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-gold-border hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <ArrowLeft
                className="size-3.5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>All 15 Guides</span>
            </Link>
            <Badge
              variant="secondary"
              className="h-auto rounded-full px-3 py-1 text-xs font-semibold text-gold-text"
            >
              {categoryMeta.shortLabel}
            </Badge>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Clock
                className="size-3.5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>{guide.readingMinutes} min read</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CalendarDays
                className="size-3.5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>
                Updated{" "}
                <time dateTime={guide.updatedAt}>{formattedUpdatedDate}</time>
              </span>
            </span>
          </div>
        }
        arabicText={guide.arabicTerm?.arabic}
        title={guide.title}
        description={guide.summary}
      />

      <div className="mx-auto max-w-7xl px-4 pt-8 pb-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Main Editorial Column (8 Columns) */}
          <article className="flex min-w-0 flex-col gap-8 lg:col-span-8">
            {/* A. Hero Cover Photograph Card */}
            <figure className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-secondary">
                <Image
                  src={visualProfile.coverImage}
                  alt={visualProfile.coverAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 820px"
                  preload
                  className="object-cover"
                />
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-xs leading-relaxed text-muted-foreground">
                <span>{visualProfile.coverCaption}</span>
                {guide.arabicTerm ? (
                  <span className="inline-flex flex-wrap items-center gap-2 text-foreground">
                    <ArabicText className="text-sm font-semibold text-primary">
                      {guide.arabicTerm.arabic}
                    </ArabicText>
                    <span className="font-semibold text-gold-text">
                      {guide.arabicTerm.transliteration}:
                    </span>
                    <span className="text-muted-foreground">
                      {guide.arabicTerm.meaning}
                    </span>
                  </span>
                ) : null}
              </figcaption>
            </figure>

            {/* B. Key Takeaways Quick-Answer Card */}
            <section
              aria-labelledby="key-takeaways-heading"
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:p-7"
            >
              <h2
                id="key-takeaways-heading"
                className="font-heading text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl"
              >
                Key Takeaways
              </h2>

              <ol className="divide-y divide-border">
                {guide.keyTakeaways.map((point, idx) => (
                  <li
                    key={point}
                    className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-gold-border/75 bg-background font-mono text-xs font-bold text-gold-text tabular-nums"
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <p className="text-sm leading-relaxed text-foreground sm:text-base">
                      {point}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            {/* C. Bespoke Topic Visual Diagram */}
            <GuideVisualDiagram
              diagramKind={visualProfile.diagramKind}
              guideTitle={guide.title}
            />

            {/* D. Editorial Article Chapters */}
            {guide.sections.map((section, idx) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`heading-${section.id}`}
                className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:p-8"
              >
                <h2
                  id={`heading-${section.id}`}
                  className="flex flex-col gap-1.5 font-heading text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl"
                >
                  <span className="text-xs font-semibold text-gold-text tabular-nums">
                    Chapter{" "}
                    <span className="font-mono">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </span>
                  <span>{section.heading}</span>
                </h2>

                <div className="flex max-w-[68ch] flex-col gap-4 text-sm leading-[1.75] text-foreground sm:text-base">
                  {section.paragraphs.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </div>

                {section.table ? (
                  <ResponsiveDataTable
                    containerClassName="mt-1 overflow-hidden rounded-xl border border-border"
                    className="md:min-w-[600px]"
                    caption={section.table.caption}
                  >
                    <ResponsiveTableHeader className="bg-background">
                      <ResponsiveTableRow className="border-border hover:bg-background">
                        {section.table.columns.map((col) => (
                          <ResponsiveTableHead
                            key={col}
                            className="text-xs font-bold"
                          >
                            {col}
                          </ResponsiveTableHead>
                        ))}
                      </ResponsiveTableRow>
                    </ResponsiveTableHeader>
                    <ResponsiveTableBody
                      mobileInitialRows={8}
                      mobileItemLabel="entries"
                      className="tabular-nums"
                    >
                      {section.table.rows.map((row) => (
                        <ResponsiveTableRow
                          key={row[0]}
                          className="border-border align-top hover:bg-background"
                        >
                          {row.map((cell, cellIdx) => (
                            <ResponsiveDataCell
                              key={`${row[0]}-${cellIdx}`}
                              isRowHeader={cellIdx === 0}
                              label={
                                cellIdx > 0
                                  ? section.table?.columns[cellIdx]
                                  : undefined
                              }
                              mobileLayout="stacked"
                              valueClassName={
                                cellIdx > 0
                                  ? "text-xs leading-relaxed text-foreground sm:text-sm"
                                  : undefined
                              }
                            >
                              {cell}
                            </ResponsiveDataCell>
                          ))}
                        </ResponsiveTableRow>
                      ))}
                    </ResponsiveTableBody>
                  </ResponsiveDataTable>
                ) : null}

                {section.checklist && section.checklist.length > 0 ? (
                  <ul className="mt-1 flex max-w-[68ch] flex-col gap-2.5 rounded-xl border border-border bg-background p-4 text-sm leading-relaxed text-foreground sm:p-5">
                    {section.checklist.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 size-4 shrink-0 text-gold-text"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}

            {/* E. Contextual Planning Links */}
            <section
              aria-labelledby="contextual-spokes-heading"
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:p-7"
            >
              <div className="flex flex-col gap-1">
                <h2
                  id="contextual-spokes-heading"
                  className="font-heading text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl"
                >
                  Apply This Guide in Live Planning Tools
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Move directly from editorial guidance into live Lahore
                  departures, verified Haramain hotels, and automated visa
                  calculators.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {guide.contextualLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    rel={
                      item.href.includes("/custom-umrah?") ||
                      item.href.startsWith("/track")
                        ? "nofollow"
                        : undefined
                    }
                    className="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-background p-4 transition-colors hover:border-gold-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-primary group-hover:text-gold-text">
                        {item.label}
                      </span>
                      <ArrowRight
                        className="size-4 shrink-0 text-gold-text"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.contextNote}
                    </p>
                  </Link>
                ))}
              </div>
            </section>

            {/* F. Visible Collapsible Guide FAQs (1:1 Parity with FAQPage JSON-LD) */}
            <section
              id="guide-faqs"
              aria-labelledby="guide-faqs-heading"
              className="flex scroll-mt-24 flex-col gap-4"
            >
              <div className="flex flex-col gap-1">
                <h2
                  id="guide-faqs-heading"
                  className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary"
                >
                  Frequently Asked Questions
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Verified answers aligned with Saudi consular governance and Al
                  Ramlah Travels quoting policy.
                </p>
              </div>

              <FaqAccordionClient
                faqs={guide.faqs.map((faq, idx) => ({
                  id: `${guide.slug}-faq-${idx}`,
                  question: faq.question,
                  answer: faq.answer,
                }))}
              />
            </section>
          </article>

          {/* Sticky Right Reading & Live Rates Rail (4 Columns) */}
          <aside
            aria-label="Guide navigation and live PKR rate snapshot"
            className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:col-span-4"
          >
            {/* Card 1: In This Guide */}
            <nav
              aria-label="In this guide"
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
            >
              <h2 className="text-sm font-bold tracking-tight text-primary">
                In This Guide
              </h2>
              <ol className="flex flex-col gap-1.5 border-l border-border pl-3.5 text-xs sm:text-sm">
                {guide.sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="inline-flex min-h-7 items-baseline gap-2 py-0.5 leading-snug font-medium text-muted-foreground transition-colors hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                    >
                      <span className="font-mono text-xs font-bold text-gold-text tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>{section.heading}</span>
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href="#guide-faqs"
                    className="inline-flex min-h-7 items-baseline gap-2 py-0.5 leading-snug font-medium text-muted-foreground transition-colors hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    <span className="font-mono text-xs font-bold text-gold-text tabular-nums">
                      {String(guide.sections.length + 1).padStart(2, "0")}
                    </span>
                    <span>Frequently Asked Questions</span>
                  </a>
                </li>
              </ol>
            </nav>

            {/* Card 2: Live Lahore & Visa PKR Snapshot */}
            <section
              aria-labelledby="live-pkr-snapshot-heading"
              className="flex flex-col gap-3.5 rounded-2xl border border-gold-border/80 bg-card p-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                <h2
                  id="live-pkr-snapshot-heading"
                  className="text-sm font-bold text-primary"
                >
                  Live Lahore &amp; Visa PKR Snapshot
                </h2>
                <Badge
                  variant="secondary"
                  className="h-auto shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                >
                  Live PKR
                </Badge>
              </div>

              <dl className="divide-y divide-border text-xs">
                <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                  <dt className="text-muted-foreground">
                    Lahore (LHE) Lowest Package
                  </dt>
                  <dd className="shrink-0 text-right font-mono font-bold text-primary tabular-nums">
                    {rateSnapshot.lahoreLowestPackagePkr &&
                    rateSnapshot.lahoreLowestPackagePkr > 0
                      ? formatPkr(rateSnapshot.lahoreLowestPackagePkr)
                      : "On Request"}
                  </dd>
                </div>

                {rateSnapshot.lahore15DayLowestPkr &&
                rateSnapshot.lahore15DayLowestPkr > 0 ? (
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-muted-foreground">
                      15-Day Lahore Batch Floor
                    </dt>
                    <dd className="shrink-0 text-right font-mono font-bold text-primary tabular-nums">
                      {formatPkr(rateSnapshot.lahore15DayLowestPkr)}
                    </dd>
                  </div>
                ) : null}

                {rateSnapshot.lahore21DayLowestPkr &&
                rateSnapshot.lahore21DayLowestPkr > 0 ? (
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="text-muted-foreground">
                      21-Day Lahore Batch Floor
                    </dt>
                    <dd className="shrink-0 text-right font-mono font-bold text-primary tabular-nums">
                      {formatPkr(rateSnapshot.lahore21DayLowestPkr)}
                    </dd>
                  </div>
                ) : null}

                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">
                    Visa-Only (Up to 30d KSA)
                  </dt>
                  <dd className="shrink-0 text-right font-mono font-bold text-primary tabular-nums">
                    {rateSnapshot.shortTermVisaPkr &&
                    rateSnapshot.shortTermVisaPkr > 0
                      ? formatPkr(rateSnapshot.shortTermVisaPkr)
                      : "Published in Builder"}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-muted-foreground">
                    Visa-Only (31 to 90d KSA)
                  </dt>
                  <dd className="shrink-0 text-right font-mono font-bold text-primary tabular-nums">
                    {rateSnapshot.longTermVisaPkr &&
                    rateSnapshot.longTermVisaPkr > 0
                      ? formatPkr(rateSnapshot.longTermVisaPkr)
                      : "Published in Builder"}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2.5">
                  <dt className="text-muted-foreground">
                    Active LHE Schedules
                  </dt>
                  <dd className="shrink-0 text-right font-semibold text-foreground tabular-nums">
                    <span className="font-mono">
                      {rateSnapshot.lahoreUpcomingFlightsCount}
                    </span>{" "}
                    active
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col gap-2 border-t border-border pt-3">
                <Link
                  href="/custom-umrah"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <span>Plan Custom Umrah</span>
                  <ArrowRight
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/umrah-packages/from-lahore"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-gold-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <span>Browse Lahore Packages</span>
                </Link>
              </div>
            </section>

            {/* Card 3: Askari 10, Lahore Cantt Desk */}
            <section
              aria-labelledby="desk-concierge-heading"
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex flex-col gap-0.5">
                <h2
                  id="desk-concierge-heading"
                  className="text-sm font-bold text-primary"
                >
                  Askari 10, Lahore Cantt Desk
                </h2>
                <p className="text-xs font-semibold text-gold-text">
                  Al Ramlah Travels (
                  <ArabicText>{BRAND_ARABIC_NAME}</ArabicText>)
                </p>
              </div>
              <p className="inline-flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                <MapPin
                  className="mt-0.5 size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>{officeAddress}</span>
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <a
                  href={toTelHref(primaryPhone)}
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{primaryDisplay}</span>
                </a>
                <a
                  href={toTelHref(secondaryPhone)}
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{secondaryDisplay}</span>
                </a>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-wa-surface="guide_article_sidebar"
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-gold-border bg-accent/55 px-4 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <MessageCircle
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>Message on WhatsApp</span>
                </a>
              </div>
            </section>
          </aside>
        </div>

        {/* Photo-Topped Related Guide Cards */}
        {siblingGuides.length > 0 ? (
          <section
            aria-labelledby="sibling-guides-heading"
            className="mt-14 flex flex-col gap-6 border-t border-border pt-10"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1">
                <h2
                  id="sibling-guides-heading"
                  className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary"
                >
                  Related Umrah Authority Guides
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Continue reading complementary manuals curated by our Askari
                  10 Lahore pilgrimage desk.
                </p>
              </div>
              <Link
                href="/guides"
                className="inline-flex min-h-10 items-center gap-1.5 self-start rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-gold-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:self-auto"
              >
                <Compass
                  className="size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Browse All 15 Guides</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {siblingGuides.map((sibling) => {
                const siblingVisual = resolveGuideVisualProfile(
                  sibling.slug,
                  sibling.category
                )
                return (
                  <article
                    key={sibling.slug}
                    className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-gold-border"
                  >
                    <Link
                      href={`/guides/${sibling.slug}`}
                      className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Image
                        src={siblingVisual.coverImage}
                        alt={siblingVisual.coverAlt}
                        fill
                        sizes="(max-width: 768px) 100vw, 400px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                          <span className="font-semibold text-gold-text">
                            {GUIDE_CATEGORY_META[sibling.category].shortLabel}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock
                              className="size-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{sibling.readingMinutes} min read</span>
                          </span>
                        </div>
                        <h3 className="text-base leading-snug font-bold tracking-[-0.015em] text-primary">
                          <Link
                            href={`/guides/${sibling.slug}`}
                            className="rounded-sm transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                          >
                            {sibling.title}
                          </Link>
                        </h3>
                        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {sibling.summary}
                        </p>
                      </div>

                      <div className="border-t border-border pt-3">
                        <Link
                          href={`/guides/${sibling.slug}`}
                          className="inline-flex min-h-7 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                        >
                          <span>Open {sibling.breadcrumbTitle}</span>
                          <ArrowRight
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
