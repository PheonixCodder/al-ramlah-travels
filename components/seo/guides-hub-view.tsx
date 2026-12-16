import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  BookOpen,
  Clock,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { PublicPageHero } from "@/components/public/public-page-hero"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_COMPANY_INFO,
  formatPkPhoneDisplay,
  toTelHref,
  type CompanyInfo,
} from "@/lib/company-info"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import {
  getGuidesByCategory,
  GUIDE_CATEGORY_META,
  UMRAH_AUTHORITY_GUIDES,
  type GuideCategoryKey,
} from "@/lib/seo/guides-catalog"
import {
  JsonLd,
  ORGANIZATION_JSONLD_ID,
  WEBSITE_JSONLD_ID,
} from "@/lib/seo/json-ld"
import { CANONICAL_ORIGIN } from "@/lib/seo/metadata"
import type { PublicVisaRateDto } from "@/lib/seo/public-queries"

export interface GuidesHubViewProps {
  visaRates: ReadonlyArray<PublicVisaRateDto>
  lahoreLowestPackagePkr: number | null
  lahoreUpcomingFlightsCount: number
  companyInfo?: Partial<CompanyInfo> | null
}

const CATEGORY_ORDER: readonly GuideCategoryKey[] = [
  "lahore_departures",
  "visa_and_nusuk",
  "hotels_and_transport",
  "family_and_diaspora",
]

const COMMERCIAL_DIRECTORY_LINKS: ReadonlyArray<{
  href: string
  label: string
}> = [
  {
    href: "/umrah-packages/from-lahore/15-days",
    label: "15-Day Umrah from Lahore",
  },
  {
    href: "/umrah-packages/from-lahore/21-days",
    label: "21-Day Umrah from Lahore",
  },
  { href: "/umrah-packages/from-lahore", label: "All Lahore Departures (LHE)" },
  {
    href: "/umrah-packages/from-karachi",
    label: "All Karachi Departures (KHI)",
  },
  {
    href: "/umrah-packages/from-islamabad",
    label: "All Islamabad Departures (ISB)",
  },
  { href: "/umrah-packages", label: "Group Umrah Packages in PKR" },
  {
    href: "/group-tickets/lahore-to-jeddah",
    label: "Lahore to Jeddah Air Tickets",
  },
  { href: "/umrah-visa", label: "Saudi Umrah E-Visa Rates" },
  { href: "/hotels/makkah", label: "Makkah Haramain Hotels" },
  { href: "/hotels/madinah", label: "Madinah Markaziyah Hotels" },
  { href: "/ziyarat/makkah", label: "Makkah Ziyarat Landmarks" },
  { href: "/ziyarat/madinah", label: "Madinah Ziyarat Landmarks" },
  { href: "/custom-umrah", label: "5-Pillar Custom Umrah Builder" },
  { href: "/hajj-2027", label: "Hajj 2027 Pre-Registration" },
]

export function GuidesHubView({
  visaRates,
  lahoreLowestPackagePkr,
  lahoreUpcomingFlightsCount,
  companyInfo,
}: GuidesHubViewProps): React.ReactElement {
  const shortTermRate = visaRates.find(
    (r) => r.tier === "short_term" && r.pricePkr > 0
  )
  const longTermRate = visaRates.find(
    (r) => r.tier === "long_term" && r.pricePkr > 0
  )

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
    "Assalam o Alaikum Al Ramlah Travels, I am reading your Pilgrim Guides and need assistance planning Umrah."
  )

  const hubUrl = `${CANONICAL_ORIGIN}/guides`
  const collectionJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${hubUrl}#collection`,
    url: hubUrl,
    name: "Umrah & Hajj Pilgrim Authority Guides from Lahore, Pakistan",
    description:
      "15 detailed planning manuals covering 15-day and 21-day Lahore Umrah costs, Saudi Visa Bio enrollment, Nusuk Rawdah permits, elderly wheelchairs, and Miqat rules.",
    inLanguage: "en-PK",
    isPartOf: { "@id": WEBSITE_JSONLD_ID },
    provider: { "@id": ORGANIZATION_JSONLD_ID },
    mainEntity: { "@id": `${hubUrl}#itemlist` },
  }

  const itemListJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${hubUrl}#itemlist`,
    name: "15 Al Ramlah Travels Pilgrim Authority Guides",
    url: hubUrl,
    numberOfItems: UMRAH_AUTHORITY_GUIDES.length,
    itemListElement: UMRAH_AUTHORITY_GUIDES.map((guide, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: guide.title,
      url: `${CANONICAL_ORIGIN}/guides/${encodeURIComponent(guide.slug)}`,
    })),
  }

  const featuredGuides = UMRAH_AUTHORITY_GUIDES.filter((g) => g.featured)
  const featuredSlugSet = new Set(featuredGuides.map((g) => g.slug))
  const visibleCategories = CATEGORY_ORDER.map((catKey) => ({
    catKey,
    meta: GUIDE_CATEGORY_META[catKey],
    guides: getGuidesByCategory(catKey).filter(
      (g) => !featuredSlugSet.has(g.slug)
    ),
  })).filter((entry) => entry.guides.length > 0)
  const categoryTotal = visibleCategories.reduce(
    (sum, entry) => sum + entry.guides.length,
    0
  )

  return (
    <div className="bg-background text-foreground">
      {/* Mount CollectionPage + ItemList BEFORE PublicPageHero so BreadcrumbList stays last */}
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={itemListJsonLd} />

      <PublicPageHero
        variant="read"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pilgrim Guides", href: "/guides" },
        ]}
        arabicInvocation="وَتَزَوَّدُوا فَإِنَّ خَيْرَ الزَّادِ التَّقْوَىٰ"
        title="Pakistan & Lahore Umrah Pilgrim Guides"
        description="Askari 10 desk-verified manuals covering 15-day and 21-day Lahore itineraries, Saudi Visa Bio biometrics, Nusuk Rawdah QR permits, elderly wheelchair hotel selection, infant bed rules, and airborne Miqat procedures."
        actions={
          <>
            <Link
              href="/umrah-packages/from-lahore/15-days"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>Explore 15-Day Lahore Umrah</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              href="/custom-umrah"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gold-border bg-card px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <Sparkles
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>Build Custom Umrah</span>
            </Link>
          </>
        }
        aside={
          <aside
            aria-label="Live Lahore and Pakistan PKR Rate Snapshot"
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <h2 className="text-sm font-bold text-primary">
                Live Lahore &amp; Visa PKR Snapshot
              </h2>
              <Badge
                variant="secondary"
                className="h-auto rounded-md px-2 py-0.5 text-xs font-semibold text-gold-text"
              >
                Retail PKR
              </Badge>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex flex-col gap-0.5">
                <dt className="text-muted-foreground">Lahore Lowest Batch</dt>
                <dd className="font-mono text-sm font-bold text-primary tabular-nums">
                  {lahoreLowestPackagePkr && lahoreLowestPackagePkr > 0
                    ? formatPkr(lahoreLowestPackagePkr)
                    : "On Request"}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-muted-foreground">Active LHE Flights</dt>
                <dd className="font-mono text-sm font-bold text-foreground tabular-nums">
                  {lahoreUpcomingFlightsCount} schedules
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-muted-foreground">Visa-Only (&le; 30d)</dt>
                <dd className="font-mono text-sm font-bold text-primary tabular-nums">
                  {shortTermRate
                    ? formatPkr(shortTermRate.pricePkr)
                    : "Live Quote"}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-muted-foreground">Visa-Only (31 to 90d)</dt>
                <dd className="font-mono text-sm font-bold text-primary tabular-nums">
                  {longTermRate
                    ? formatPkr(longTermRate.pricePkr)
                    : "Live Quote"}
                </dd>
              </div>
            </dl>
            <Link
              href="/umrah-packages/from-lahore"
              className="inline-flex min-h-8 items-center gap-1.5 border-t border-border pt-2.5 text-xs font-bold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
            >
              <span>Inspect Live Lahore Flight Matrix</span>
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </aside>
        }
      />

      {/* Category Jump Bar */}
      <section className="border-b border-border bg-secondary/45 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Pilgrim guide categories"
            className="flex flex-wrap items-center gap-2"
          >
            {visibleCategories.map(({ catKey, meta, guides }) => (
              <a
                key={catKey}
                href={`#cat-${catKey}`}
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-gold-border hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:text-sm"
              >
                <span>{meta.shortLabel}</span>
                <span className="font-mono text-xs text-gold-text tabular-nums">
                  ({guides.length})
                </span>
              </a>
            ))}
          </nav>

          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {UMRAH_AUTHORITY_GUIDES.length} Desk-Verified Guides ·{" "}
            {featuredGuides.length} featured, {categoryTotal} by topic
          </span>
        </div>
      </section>

      {/* Featured Flagship Guides */}
      {featuredGuides.length > 0 ? (
        <section
          aria-labelledby="featured-guides-heading"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
        >
          <div className="mb-6 flex max-w-3xl flex-col gap-1.5">
            <h2
              id="featured-guides-heading"
              className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              Essential Starting Guides for Lahore &amp; Pakistan Pilgrims
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Start with our three most requested operational manuals covering
              15-day and 21-day PKR budgets alongside Saudi Visa Bio smartphone
              enrollment.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {featuredGuides.map((guide) => {
              const catMeta = GUIDE_CATEGORY_META[guide.category]
              return (
                <article
                  key={guide.slug}
                  className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-gold-border/75 bg-card p-6 shadow-2xs"
                >
                  <div className="flex flex-col gap-3">
                    <h3 className="font-heading text-xl leading-snug font-bold tracking-[-0.015em] text-primary">
                      <Link
                        href={`/guides/${guide.slug}`}
                        className="rounded-sm transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                      >
                        {guide.title}
                      </Link>
                    </h3>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="secondary"
                        className="h-auto rounded-md px-2.5 py-0.5 text-xs font-semibold text-gold-text"
                      >
                        {catMeta.shortLabel}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                        <Clock
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{guide.readingMinutes} min read</span>
                      </span>
                    </div>

                    {guide.arabicTerm ? (
                      <div className="rounded-xl bg-secondary/65 px-3.5 py-2.5">
                        <ArabicText className="text-sm font-semibold text-primary">
                          {guide.arabicTerm.arabic}
                        </ArabicText>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {guide.arabicTerm.meaning}
                        </p>
                      </div>
                    ) : null}

                    <p className="text-sm leading-relaxed text-foreground">
                      {guide.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-border pt-3.5">
                    <Link
                      href={`/guides/${guide.slug}`}
                      className="inline-flex min-h-8 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                    >
                      <span>Open {guide.breadcrumbTitle}</span>
                      <ArrowRight
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      ) : null}

      {/* 4 Structured Category Sections */}
      <div className="border-t border-border bg-surface">
        {visibleCategories.map(
          ({ catKey, meta, guides: categoryGuides }, idx) => (
            <section
              key={catKey}
              id={`cat-${catKey}`}
              aria-labelledby={`cat-heading-${catKey}`}
              className={
                idx > 0
                  ? "scroll-mt-24 border-t border-border py-10 sm:py-12"
                  : "scroll-mt-24 py-10 sm:py-12"
              }
            >
              <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div className="flex max-w-3xl flex-col gap-1.5">
                    <h2
                      id={`cat-heading-${catKey}`}
                      className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
                    >
                      {meta.label}
                    </h2>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {meta.description}
                    </p>
                  </div>

                  <Link
                    href={meta.primaryHref}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:self-auto"
                  >
                    <span>{meta.primaryLabel}</span>
                    <ArrowRight
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {categoryGuides.map((guide) => (
                    <article
                      key={guide.slug}
                      className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs sm:p-6"
                    >
                      <div className="flex flex-col gap-2.5">
                        <h3 className="text-lg leading-snug font-bold tracking-[-0.015em] text-primary">
                          <Link
                            href={`/guides/${guide.slug}`}
                            className="rounded-sm transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                          >
                            {guide.title}
                          </Link>
                        </h3>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
                          <span className="inline-flex items-center gap-1 font-medium text-gold-text">
                            <BookOpen
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{guide.sections.length} Sections</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{guide.readingMinutes} min read</span>
                          </span>
                          <span>Updated {guide.updatedAt}</span>
                        </div>

                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {guide.summary}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        <Link
                          href={`/guides/${guide.slug}`}
                          className="inline-flex min-h-7 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                        >
                          <span>Read {guide.breadcrumbTitle}</span>
                          <ArrowRight
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </Link>

                        {guide.contextualLinks[0] ? (
                          <Link
                            href={guide.contextualLinks[0].href}
                            className="inline-flex min-h-7 items-center rounded-lg border border-border bg-secondary/60 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                          >
                            {guide.contextualLinks[0].label}
                          </Link>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          )
        )}
      </div>

      {/* Lahore Advisory Desk & Commercial Spokes Directory */}
      <section className="border-t border-border bg-background py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-2xs sm:p-8">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex flex-col gap-1.5">
                <h2 className="font-heading text-xl font-bold tracking-[-0.02em] text-primary sm:text-2xl">
                  Askari 10 Lahore Cantt Pilgrim Concierge
                </h2>
                <p className="inline-flex flex-wrap items-center gap-1.5 text-xs font-semibold text-gold-text sm:text-sm">
                  <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Al Ramlah Travels (
                    <ArabicText>{BRAND_ARABIC_NAME}</ArabicText>)
                  </span>
                </p>
                <p className="inline-flex items-start gap-1.5 text-xs text-muted-foreground sm:text-sm">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{officeAddress}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={toTelHref(primaryPhone)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary/60 px-3.5 py-2 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{primaryDisplay}</span>
                </a>
                <a
                  href={toTelHref(secondaryPhone)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary/60 px-3.5 py-2 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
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
                  data-wa-surface="guides_hub_desk"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  <MessageCircle
                    className="size-3.5 shrink-0 text-gold"
                    aria-hidden="true"
                  />
                  <span>WhatsApp Pilgrim Desk</span>
                </a>
              </div>
            </div>

            <nav
              aria-label="Explore Umrah packages, flights, hotels, and visas"
              className="flex flex-wrap items-center gap-2 border-t border-border pt-5"
            >
              <span className="inline-flex items-center gap-1.5 pr-2 text-xs font-bold text-primary">
                <Compass
                  className="size-4 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>Plan Your Journey:</span>
              </span>
              {COMMERCIAL_DIRECTORY_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-8 items-center rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>
    </div>
  )
}
