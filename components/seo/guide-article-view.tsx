import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { FaqAccordionClient } from "@/components/public/faq-accordion-client"
import { PublicPageHero } from "@/components/public/public-page-hero"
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
  const articleUrl = `${CANONICAL_ORIGIN}/guides/${encodeURIComponent(guide.slug)}`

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
    image: DEFAULT_PUBLIC_OG_IMAGE_URL,
    articleSection: categoryMeta.label,
    author: { "@id": ORGANIZATION_JSONLD_ID },
    publisher: { "@id": ORGANIZATION_JSONLD_ID },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
  }

  const faqJsonLd = buildFaqPageJsonLd(guide.faqs)
  const primaryContextualLink = guide.contextualLinks[0]

  return (
    <div className="bg-background text-foreground">
      {/* Emit Article + FAQPage JSON-LD BEFORE PublicPageHero so BreadcrumbList stays last */}
      <JsonLd data={articleJsonLd} />
      <JsonLd data={faqJsonLd} />

      <PublicPageHero
        variant="read"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pilgrim Guides", href: "/guides" },
          { label: guide.breadcrumbTitle, href: `/guides/${guide.slug}` },
        ]}
        arabicInvocation={guide.arabicTerm?.arabic}
        title={guide.title}
        description={guide.summary}
        actions={
          <>
            {primaryContextualLink ? (
              <Link
                href={primaryContextualLink.href}
                rel={
                  primaryContextualLink.href.includes("/custom-umrah?") ||
                  primaryContextualLink.href.startsWith("/track")
                    ? "nofollow"
                    : undefined
                }
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <span>{primaryContextualLink.label}</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            ) : null}
            <Link
              href="/guides"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold-border bg-card px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <BookOpen
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>All 15 Pilgrim Guides</span>
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left 8 Columns: Read-Mode Editorial Article */}
          <div className="flex min-w-0 flex-col gap-8 lg:col-span-8">
            {/* Key Takeaways for GEO / AI Citation & Quick Pilgrim Review */}
            <section
              aria-labelledby="key-takeaways-heading"
              className="flex flex-col gap-4 rounded-2xl border border-gold-border/75 bg-card p-6 shadow-2xs sm:p-7"
            >
              <h2
                id="key-takeaways-heading"
                className="font-heading text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl"
              >
                Key Takeaways for Pakistani Pilgrims
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
                <Badge
                  variant="secondary"
                  className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                >
                  {categoryMeta.shortLabel}
                </Badge>
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{guide.readingMinutes} min read</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Updated{" "}
                    <time dateTime={guide.updatedAt}>{guide.updatedAt}</time>
                  </span>
                </span>
              </div>

              <ul className="flex max-w-[68ch] flex-col gap-2.5 text-sm leading-relaxed text-foreground">
                {guide.keyTakeaways.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-1 size-4 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              {guide.arabicTerm ? (
                <div className="flex flex-col gap-1 border-t border-border pt-3.5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <ArabicText className="text-base font-semibold text-primary">
                      {guide.arabicTerm.arabic}
                    </ArabicText>
                    <span className="font-semibold text-gold-text">
                      ({guide.arabicTerm.transliteration})
                    </span>
                  </div>
                  <span>{guide.arabicTerm.meaning}</span>
                </div>
              ) : null}
            </section>

            {/* Main Structured Editorial Sections */}
            <article className="flex flex-col gap-8 rounded-2xl border border-border bg-card p-6 shadow-2xs sm:p-8 lg:p-10">
              {guide.sections.map((section, idx) => (
                <section
                  key={section.id}
                  id={section.id}
                  aria-labelledby={`heading-${section.id}`}
                  className={
                    idx > 0
                      ? "flex scroll-mt-24 flex-col gap-4 border-t border-border pt-8"
                      : "flex scroll-mt-24 flex-col gap-4"
                  }
                >
                  <h2
                    id={`heading-${section.id}`}
                    className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-[1.65rem]"
                  >
                    {section.heading}
                  </h2>

                  <div className="flex max-w-[68ch] flex-col gap-3.5 text-sm leading-relaxed text-foreground sm:text-base">
                    {section.paragraphs.map((para) => (
                      <p key={para}>{para}</p>
                    ))}
                  </div>

                  {section.table ? (
                    <ResponsiveDataTable
                      containerClassName="mt-2 overflow-hidden rounded-xl border border-border"
                      className="md:min-w-[620px]"
                      caption={section.table.caption}
                    >
                      <ResponsiveTableHeader className="bg-secondary/75">
                        <ResponsiveTableRow className="border-border hover:bg-secondary/75">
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
                            className="border-border align-top hover:bg-secondary/35"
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
                    <ul className="mt-1 flex max-w-[68ch] flex-col gap-2.5 rounded-xl bg-secondary/55 p-4 text-xs leading-relaxed text-foreground sm:p-5 sm:text-sm">
                      {section.checklist.map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <CheckCircle2
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}
            </article>

            {/* Contextual Commercial Spokes Directory */}
            <section
              aria-labelledby="contextual-spokes-heading"
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-2xs sm:p-8"
            >
              <div className="flex flex-col gap-1">
                <h2
                  id="contextual-spokes-heading"
                  className="font-heading text-xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-2xl"
                >
                  Apply This Guide in Live Planning Tools
                </h2>
                <p className="text-sm text-muted-foreground">
                  Move directly from guidance into live Lahore departure seats,
                  verified Haramain hotels, and automated visa calculations.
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
                    className="group flex flex-col justify-between gap-2 rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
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

            {/* Visible FAQ Section (1:1 Parity with FAQPage JSON-LD) */}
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
                <p className="text-sm text-muted-foreground">
                  Verified answers aligned with Saudi consular rules and Al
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
          </div>

          {/* Right 4 Columns: Sticky TOC, Live PKR Rate Snapshot & Askari 10 Desk */}
          <aside
            aria-label="Guide navigation and live PKR rate snapshot"
            className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-24 lg:col-span-4"
          >
            {/* Table of Contents */}
            <nav
              aria-label="Guide sections"
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-2xs"
            >
              <h2 className="text-sm font-bold tracking-tight text-primary">
                On This Guide
              </h2>
              <ol className="flex flex-col gap-1.5 border-l border-border pl-3.5 text-xs sm:text-sm">
                {guide.sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="inline-flex min-h-7 items-baseline gap-2 py-0.5 leading-snug font-medium text-muted-foreground transition-colors hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                    >
                      <span className="font-mono text-xs font-bold text-gold-text tabular-nums">
                        {index + 1}.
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
                      {guide.sections.length + 1}.
                    </span>
                    <span>Frequently Asked Questions</span>
                  </a>
                </li>
              </ol>
            </nav>

            {/* Live Lahore & Pakistan PKR Rate Snapshot */}
            <section
              aria-labelledby="live-pkr-snapshot-heading"
              className="flex flex-col gap-3.5 rounded-2xl border border-gold-border/80 bg-card p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
                <h2
                  id="live-pkr-snapshot-heading"
                  className="text-sm font-bold text-primary"
                >
                  Live Lahore &amp; Pakistan PKR Rate Snapshot
                </h2>
                <Badge
                  variant="secondary"
                  className="h-auto shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold text-gold-text"
                >
                  Live Catalog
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
                    Visa-Only (&lt;= 30d KSA)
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
                  href="/umrah-packages/from-lahore/15-days"
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <span>Check 15-Day Lahore Departures</span>
                  <ArrowRight
                    className="size-3.5 shrink-0"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/custom-umrah"
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Sparkles
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>Open Custom Journey Builder</span>
                </Link>
              </div>
            </section>

            {/* Askari 10 Lahore Concierge Card */}
            <section
              aria-labelledby="desk-concierge-heading"
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-2xs"
            >
              <h2
                id="desk-concierge-heading"
                className="text-sm font-bold text-primary"
              >
                Askari 10 Lahore Desk Assistance
              </h2>
              <p className="text-xs font-semibold text-gold-text">
                Al Ramlah Travels (<ArabicText>{BRAND_ARABIC_NAME}</ArabicText>)
              </p>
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
                  className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-border bg-secondary/60 px-3 py-1.5 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{primaryDisplay}</span>
                </a>
                <a
                  href={toTelHref(secondaryPhone)}
                  className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-border bg-secondary/60 px-3 py-1.5 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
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
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-gold-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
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

        {/* Sibling Guides Cluster */}
        {siblingGuides.length > 0 ? (
          <section
            aria-labelledby="sibling-guides-heading"
            className="mt-12 flex flex-col gap-5 border-t border-border pt-10"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1">
                <h2
                  id="sibling-guides-heading"
                  className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary"
                >
                  Related Umrah Authority Guides
                </h2>
                <p className="text-sm text-muted-foreground">
                  Continue reading complementary manuals curated by our Lahore
                  pilgrimage team.
                </p>
              </div>
              <Link
                href="/guides"
                className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:self-auto"
              >
                <Compass
                  className="size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Browse All 15 Guides</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {siblingGuides.map((sibling) => (
                <article
                  key={sibling.slug}
                  className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs"
                >
                  <div className="flex flex-col gap-2">
                    <h3 className="text-base leading-snug font-bold tracking-[-0.015em] text-primary">
                      <Link
                        href={`/guides/${sibling.slug}`}
                        className="rounded-sm transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        {sibling.title}
                      </Link>
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
                      <span>
                        {GUIDE_CATEGORY_META[sibling.category].shortLabel}
                      </span>
                      <span>({sibling.readingMinutes} min)</span>
                    </div>
                    <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {sibling.summary}
                    </p>
                  </div>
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
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
