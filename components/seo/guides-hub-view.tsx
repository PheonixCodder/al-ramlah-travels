import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  ShieldCheck,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import {
  GuidesEditorialExplorer,
  type GuideExplorerCardItem,
} from "@/components/public/guides-editorial-explorer"
import { PublicPageHeader } from "@/components/public/public-page-header"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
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
  UMRAH_AUTHORITY_GUIDES,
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

const DESK_ACTION_CARDS: ReadonlyArray<{
  href: string
  title: string
  description: string
  ctaLabel: string
  iconName: "packages" | "builder" | "visa" | "hotels"
}> = [
  {
    href: "/umrah-packages",
    title: "Group Umrah Packages",
    description:
      "Compare fixed-departure Lahore, Karachi, and Islamabad PKR packages with verified flight schedules.",
    ctaLabel: "Browse Group Packages",
    iconName: "packages",
  },
  {
    href: "/custom-umrah",
    title: "Custom Umrah Builder",
    description:
      "Build a tailored itinerary with your exact nights, Makkah and Madinah hotels, and private fleet.",
    ctaLabel: "Open Custom Builder",
    iconName: "builder",
  },
  {
    href: "/umrah-visa",
    title: "Saudi Umrah E-Visa",
    description:
      "Review short-term and long-term visa tiers, Saudi Visa Bio steps, and Nusuk Hotel BRN rules.",
    ctaLabel: "Check E-Visa Rules",
    iconName: "visa",
  },
  {
    href: "/hotels/makkah",
    title: "Makkah & Madinah Hotels",
    description:
      "Compare walking-distance Clock Tower properties and 24/7 shuttle hotels with verified maps.",
    ctaLabel: "Compare Haramain Hotels",
    iconName: "hotels",
  },
]

function DeskActionIcon({
  iconName,
}: {
  iconName: "packages" | "builder" | "visa" | "hotels"
}): React.ReactElement {
  switch (iconName) {
    case "packages":
      return (
        <PackageCheck
          className="size-4 shrink-0 text-gold-text"
          aria-hidden="true"
        />
      )
    case "builder":
      return (
        <Compass
          className="size-4 shrink-0 text-gold-text"
          aria-hidden="true"
        />
      )
    case "visa":
      return (
        <FileCheck2
          className="size-4 shrink-0 text-gold-text"
          aria-hidden="true"
        />
      )
    case "hotels":
      return (
        <Building2
          className="size-4 shrink-0 text-gold-text"
          aria-hidden="true"
        />
      )
  }
}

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
  const leadGuide = featuredGuides[0]
  const spotlightGuides = featuredGuides.slice(1, 3)
  const topicGuidesCount = UMRAH_AUTHORITY_GUIDES.length - featuredGuides.length

  const explorerItems: GuideExplorerCardItem[] = UMRAH_AUTHORITY_GUIDES.map(
    (guide) => {
      const profile = resolveGuideVisualProfile(guide.slug, guide.category)
      const categoryMeta = GUIDE_CATEGORY_META[guide.category]
      return {
        slug: guide.slug,
        title: guide.title,
        category: guide.category,
        categoryLabel: categoryMeta.shortLabel,
        readingMinutes: guide.readingMinutes,
        summary: guide.summary,
        arabicTerm: guide.arabicTerm
          ? {
              arabic: guide.arabicTerm.arabic,
              meaning: guide.arabicTerm.meaning,
            }
          : undefined,
        coverImage: profile.coverImage,
        coverAlt: profile.coverAlt,
        highlightTag: profile.highlightTag,
      }
    }
  )

  return (
    <div className="bg-background text-foreground">
      {/* Mount CollectionPage + ItemList BEFORE PublicPageHeader so BreadcrumbList stays last */}
      <JsonLd data={collectionJsonLd} />
      <JsonLd data={itemListJsonLd} />

      <PublicPageHeader
        container="page"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pilgrim Guides", href: "/guides" },
        ]}
        arabicText="دَلِيلُ الْمُعْتَمِرِ"
        title="Umrah Planning Guides"
        description="Clear, practical guides from our Askari 10, Lahore Cantt desk covering flight budgets, Saudi Visa Bio, Nusuk Rawdah permits, Haramain hotels, and family travel."
      />

      {/* Live Lahore & Visa Snapshot Strip */}
      <section
        aria-label="Live Lahore Umrah and Visa Rate Snapshot"
        className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:px-6">
          <dl className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
            <div className="flex items-center justify-between gap-4 md:pr-6">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Short-Term E-Visa (≤ 30d)
                </dt>
                <dd className="font-mono text-base font-bold text-primary tabular-nums">
                  {shortTermRate
                    ? formatPkr(shortTermRate.pricePkr)
                    : "Live Quote"}
                </dd>
              </div>
              <Link
                href="/umrah-visa"
                className="inline-flex min-h-8 shrink-0 items-center gap-1 text-xs font-semibold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>Visa Rules</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-3 md:border-t-0 md:px-6 md:pt-0">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Long-Term E-Visa (31 to 90d)
                </dt>
                <dd className="font-mono text-base font-bold text-primary tabular-nums">
                  {longTermRate
                    ? formatPkr(longTermRate.pricePkr)
                    : "Live Quote"}
                </dd>
              </div>
              <Link
                href="/umrah-visa"
                className="inline-flex min-h-8 shrink-0 items-center gap-1 text-xs font-semibold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>E-Visa Guide</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border pt-3 md:border-t-0 md:pt-0 md:pl-6">
              <div className="flex flex-col gap-0.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Lahore Umrah Packages ({lahoreUpcomingFlightsCount} schedules)
                </dt>
                <dd className="font-mono text-base font-bold text-primary tabular-nums">
                  {lahoreLowestPackagePkr && lahoreLowestPackagePkr > 0
                    ? `from ${formatPkr(lahoreLowestPackagePkr)}`
                    : "On Request"}
                </dd>
              </div>
              <Link
                href="/umrah-packages/from-lahore"
                className="inline-flex min-h-8 shrink-0 items-center gap-1 text-xs font-semibold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>Lahore Matrix</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </dl>
        </div>
      </section>

      {/* Section 1: Flagship Editorial Bento */}
      {leadGuide ? (
        <section
          aria-labelledby="featured-guides-heading"
          className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
        >
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex max-w-2xl flex-col gap-1.5">
              <h2
                id="featured-guides-heading"
                className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
              >
                Essential Starting Guides
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Start with three foundational manuals covering 15-day and 21-day
                PKR budgets alongside Saudi Visa Bio enrollment.
              </p>
            </div>

            <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
              {UMRAH_AUTHORITY_GUIDES.length} guides ({featuredGuides.length}{" "}
              featured, {topicGuidesCount} by topic)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {(() => {
              const leadProfile = resolveGuideVisualProfile(
                leadGuide.slug,
                leadGuide.category
              )
              const leadCategoryMeta = GUIDE_CATEGORY_META[leadGuide.category]
              return (
                <article className="flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-gold-border lg:col-span-7">
                  <div className="flex flex-1 flex-col">
                    <Link
                      href={`/guides/${leadGuide.slug}`}
                      className="relative block aspect-[16/10] w-full overflow-hidden bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Image
                        src={leadProfile.coverImage}
                        alt={leadProfile.coverAlt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 680px"
                        preload
                        className="object-cover"
                      />
                      <span className="absolute top-3 left-3 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
                        {leadCategoryMeta.shortLabel}
                      </span>
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-background/95 px-3 py-1 text-xs font-medium text-foreground tabular-nums shadow-2xs">
                        <Clock
                          className="size-3.5 shrink-0 text-gold-text"
                          aria-hidden="true"
                        />
                        <span>{leadGuide.readingMinutes} min read</span>
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-5 p-6 sm:p-7">
                      <div className="flex flex-col gap-3">
                        <h3 className="font-heading text-xl leading-snug font-bold tracking-[-0.02em] text-primary sm:text-2xl">
                          <Link
                            href={`/guides/${leadGuide.slug}`}
                            className="rounded-sm transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            {leadGuide.title}
                          </Link>
                        </h3>

                        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                          {leadGuide.summary}
                        </p>

                        <ul className="mt-1 flex flex-col gap-2 text-sm text-foreground">
                          {leadGuide.keyTakeaways.slice(0, 3).map((point) => (
                            <li
                              key={point}
                              className="flex items-start gap-2.5 leading-relaxed"
                            >
                              <CheckCircle2
                                className="mt-0.5 size-4 shrink-0 text-gold-text"
                                aria-hidden="true"
                              />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <span className="text-xs font-medium text-muted-foreground">
                          {leadProfile.highlightTag}
                        </span>
                        <Link
                          href={`/guides/${leadGuide.slug}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                        >
                          <span>Read Full Guide</span>
                          <ArrowRight
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              )
            })()}

            <div className="flex flex-col gap-6 lg:col-span-5">
              {spotlightGuides.map((guide, index) => {
                const profile = resolveGuideVisualProfile(
                  guide.slug,
                  guide.category
                )
                const categoryMeta = GUIDE_CATEGORY_META[guide.category]
                return (
                  <article
                    key={guide.slug}
                    className="flex min-w-0 flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-gold-border"
                  >
                    <Link
                      href={`/guides/${guide.slug}`}
                      className="relative block aspect-[16/10] w-full overflow-hidden bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Image
                        src={profile.coverImage}
                        alt={profile.coverAlt}
                        fill
                        sizes="(max-width: 1024px) 100vw, 480px"
                        preload={index === 0}
                        className="object-cover"
                      />
                      <span className="absolute top-3 left-3 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
                        {categoryMeta.shortLabel}
                      </span>
                      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-xs font-medium text-foreground tabular-nums shadow-2xs">
                        <Clock
                          className="size-3.5 shrink-0 text-gold-text"
                          aria-hidden="true"
                        />
                        <span>{guide.readingMinutes} min read</span>
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                      <div className="flex flex-col gap-2">
                        <h3 className="font-heading text-lg leading-snug font-bold tracking-[-0.015em] text-primary">
                          <Link
                            href={`/guides/${guide.slug}`}
                            className="rounded-sm transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            {guide.title}
                          </Link>
                        </h3>
                        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {guide.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
                        <span className="truncate text-xs font-medium text-muted-foreground">
                          {profile.highlightTag}
                        </span>
                        <Link
                          href={`/guides/${guide.slug}`}
                          className="inline-flex min-h-8 shrink-0 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <span>Read Guide</span>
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
          </div>
        </section>
      ) : null}

      {/* Section 2: Interactive 15-Guide Library Explorer */}
      <GuidesEditorialExplorer items={explorerItems} />

      {/* Section 3: Askari 10 Planning Desk Split */}
      <section
        id="cat-planning-desk"
        aria-labelledby="askari-desk-heading"
        className="mx-auto max-w-7xl border-t border-border/70 px-4 pt-10 pb-16 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="flex flex-col gap-4 lg:col-span-5">
            <h2
              id="askari-desk-heading"
              className="font-heading text-2xl font-bold tracking-[-0.02em] text-primary"
            >
              Askari 10 Planning Desk
            </h2>
            <p className="inline-flex flex-wrap items-center gap-2 text-sm font-semibold text-gold-text">
              <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
              <span>
                Al Ramlah Travels (<ArabicText>{BRAND_ARABIC_NAME}</ArabicText>)
              </span>
            </p>
            <p className="inline-flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>{officeAddress}</span>
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={toTelHref(primaryPhone)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-gold-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Phone
                  className="size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>{primaryDisplay}</span>
              </a>
              <a
                href={toTelHref(secondaryPhone)}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-primary tabular-nums transition-colors hover:border-gold-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
                className="inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
              >
                <MessageCircle
                  className="size-3.5 shrink-0 text-gold"
                  aria-hidden="true"
                />
                <span>WhatsApp Pilgrim Desk</span>
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {DESK_ACTION_CARDS.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-gold-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-bold text-primary">
                      {card.title}
                    </h3>
                    <DeskActionIcon iconName={card.iconName} />
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {card.description}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1.5 pt-1 text-xs font-bold text-primary">
                  <span>{card.ctaLabel}</span>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
