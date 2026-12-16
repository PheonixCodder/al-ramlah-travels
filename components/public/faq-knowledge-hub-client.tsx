"use client"

import * as React from "react"
import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  X,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import type { FaqCategorySection } from "@/components/seo/trust-faq-fanout-data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { formatPkPhoneDisplay, toTelHref } from "@/lib/company-info"
import {
  BRAND_ARABIC_NAME,
  LIVE_RATE_CONFIRMATION_LABEL,
} from "@/lib/constants/brand"
import type { PublicFaqCategory } from "@/lib/seo/public-queries"
import { cn } from "@/lib/utils"

type TopicFilterKey = "all" | PublicFaqCategory

const FAQ_CATEGORY_LABELS: Record<PublicFaqCategory, string> = {
  packages: "Packages",
  visa: "Saudi Visa",
  hotels: "Hotels",
  transport: "Transport",
  hajj: "Hajj 2027",
  general: "Verification & Support",
}

const CROSS_HUB_DIRECTORY_LINKS: ReadonlyArray<{
  href: string
  label: string
}> = [
  { href: "/umrah-packages", label: "Group Umrah Packages" },
  { href: "/umrah-packages/from-lahore", label: "Umrah from Lahore" },
  { href: "/group-tickets", label: "Group Air Tickets" },
  { href: "/umrah-visa", label: "Saudi Umrah Visa" },
  { href: "/hotels/makkah", label: "Makkah Hotels" },
  { href: "/hotels/madinah", label: "Madinah Hotels" },
  { href: "/ziyarat", label: "Ziyarat & Fleet" },
  { href: "/hajj-2027", label: "Hajj 2027 Guide" },
  { href: "/about", label: "About Askari 10 HQ" },
  { href: "/contact", label: "Contact Desk" },
]

function formatTopicLabel(category: PublicFaqCategory): string {
  return (
    FAQ_CATEGORY_LABELS[category] ??
    category.charAt(0).toUpperCase() + category.slice(1)
  )
}

export interface FaqKnowledgeHubClientProps {
  sections: ReadonlyArray<FaqCategorySection>
  shortTermPricePkr: number | null
  longTermPricePkr: number | null
  whatsappNumber: string
  secondaryPhone?: string | null
}

export function FaqKnowledgeHubClient({
  sections,
  shortTermPricePkr,
  longTermPricePkr,
  whatsappNumber,
  secondaryPhone,
}: FaqKnowledgeHubClientProps): React.ReactElement {
  const firstFaqId = sections[0]?.items[0]?.id ?? null

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTopic, setSelectedTopic] = useState<TopicFilterKey>("all")
  const [openIds, setOpenIds] = useState<Set<string>>(() =>
    firstFaqId ? new Set([firstFaqId]) : new Set()
  )
  const [searchClosedIds, setSearchClosedIds] = useState<Set<string>>(
    () => new Set()
  )

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const isSearching = normalizedQuery.length > 0
  const queryTokens = useMemo(
    () => (normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : []),
    [normalizedQuery]
  )

  const totalFaqCount = useMemo(
    () => sections.reduce((sum, sec) => sum + sec.items.length, 0),
    [sections]
  )

  const searchMatchedSections = useMemo(() => {
    if (queryTokens.length === 0) {
      return sections
    }
    return sections.map((sec) => {
      const topicLabel = formatTopicLabel(sec.category).toLowerCase()
      const filteredItems = sec.items.filter((faq) => {
        const haystack =
          `${faq.question} ${faq.answer} ${sec.title} ${topicLabel}`.toLowerCase()
        return queryTokens.every((token) => haystack.includes(token))
      })
      return {
        ...sec,
        items: filteredItems,
      }
    })
  }, [sections, queryTokens])

  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    let totalMatched = 0
    for (const sec of searchMatchedSections) {
      counts[sec.category] = sec.items.length
      totalMatched += sec.items.length
    }
    counts.all = totalMatched
    return counts
  }, [searchMatchedSections])

  const visibleSections = useMemo(
    () =>
      searchMatchedSections.filter(
        (sec) =>
          sec.items.length > 0 &&
          (selectedTopic === "all" || sec.category === selectedTopic)
      ),
    [searchMatchedSections, selectedTopic]
  )

  const visibleFaqIds = useMemo(
    () => visibleSections.flatMap((sec) => sec.items.map((item) => item.id)),
    [visibleSections]
  )

  const isFaqOpen = (id: string): boolean => {
    if (isSearching) {
      return !searchClosedIds.has(id)
    }
    return openIds.has(id)
  }

  const areAllVisibleOpen =
    visibleFaqIds.length > 0 && visibleFaqIds.every((id) => isFaqOpen(id))

  const isFiltering = isSearching || selectedTopic !== "all"

  const handleSearchChange = (nextValue: string) => {
    setSearchQuery(nextValue)
    setSearchClosedIds(new Set())
  }

  const handleToggleFaq = (id: string) => {
    if (isSearching) {
      setSearchClosedIds((prev) => {
        const next = new Set(prev)
        if (next.has(id)) {
          next.delete(id)
        } else {
          next.add(id)
        }
        return next
      })
      return
    }

    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleToggleExpandAll = () => {
    if (visibleFaqIds.length === 0) return

    if (isSearching) {
      if (areAllVisibleOpen) {
        setSearchClosedIds(new Set(visibleFaqIds))
      } else {
        setSearchClosedIds(new Set())
      }
      return
    }

    setOpenIds((prev) => {
      const next = new Set(prev)
      if (areAllVisibleOpen) {
        for (const id of visibleFaqIds) {
          next.delete(id)
        }
      } else {
        for (const id of visibleFaqIds) {
          next.add(id)
        }
      }
      return next
    })
  }

  const handleResetSearchAndFilters = () => {
    setSearchQuery("")
    setSelectedTopic("all")
    setSearchClosedIds(new Set())
  }

  const waHref = toWaMeUrl(
    whatsappNumber,
    "Assalam-o-Alaikum Al Ramlah Travels! I have a question regarding an Umrah, Saudi visa, or Hajj 2027 itinerary."
  )
  const primaryDisplay = formatPkPhoneDisplay(whatsappNumber)
  const primaryTelHref = toTelHref(whatsappNumber)
  const secondaryDisplay = secondaryPhone
    ? formatPkPhoneDisplay(secondaryPhone)
    : null
  const secondaryTelHref = secondaryPhone ? toTelHref(secondaryPhone) : null

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Above-the-Fold Compact Sanctuary Header + Live Search Row */}
      <header className="flex flex-col gap-5 border-b border-border pb-6">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h1 className="text-3xl font-bold tracking-[-0.025em] text-balance text-primary sm:text-4xl">
              Pilgrim Help &amp; FAQs
            </h1>
            <ArabicText className="text-base font-semibold text-gold-text sm:text-lg">
              {BRAND_ARABIC_NAME}
            </ArabicText>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Direct answers on Saudi visas, Makkah hotels, transfers, and Hajj
            2027.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <InputGroup className="h-12 rounded-xl border-input bg-card shadow-2xs">
              <InputGroupAddon align="inline-start" className="pl-3.5">
                <Search
                  className="size-4 text-muted-foreground"
                  aria-hidden="true"
                />
              </InputGroupAddon>
              <InputGroupInput
                id="faq-search-input"
                type="text"
                inputMode="search"
                value={searchQuery}
                onChange={(event) => handleSearchChange(event.target.value)}
                aria-label="Search pilgrim FAQs"
                placeholder="Search visa tiers, infants, Jeddah airport, NICOP, wheelchair, Hajj 2027…"
                className="h-full text-sm text-foreground placeholder:text-muted-foreground"
              />
              {searchQuery.length > 0 ? (
                <InputGroupAddon align="inline-end" className="pr-2">
                  <InputGroupButton
                    size="icon-sm"
                    aria-label="Clear search query"
                    onClick={() => handleSearchChange("")}
                    className="min-h-8 min-w-8 rounded-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 disabled:pointer-events-none disabled:opacity-50"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end">
            <p
              aria-live="polite"
              className="text-xs font-semibold text-muted-foreground tabular-nums sm:text-sm"
            >
              {isFiltering
                ? `${visibleFaqIds.length} of ${totalFaqCount} answers`
                : `${totalFaqCount} verified answers`}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={handleToggleExpandAll}
              disabled={visibleFaqIds.length === 0}
              className="min-h-11 rounded-xl border-border bg-card px-4 text-xs font-semibold text-foreground shadow-2xs hover:border-gold-border hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 disabled:pointer-events-none disabled:opacity-50 sm:text-sm"
            >
              {areAllVisibleOpen ? (
                <ChevronUp data-icon="inline-start" aria-hidden="true" />
              ) : (
                <ChevronDown data-icon="inline-start" aria-hidden="true" />
              )}
              <span>{areAllVisibleOpen ? "Collapse All" : "Expand All"}</span>
            </Button>
          </div>
        </div>
      </header>

      {/* 2-Column Asymmetric Knowledge Desk */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Sticky Rail */}
        <aside
          aria-label="FAQ topic filters, quick rules, and Lahore desk contact"
          className="flex flex-col gap-5 lg:sticky lg:top-24 lg:col-span-4"
        >
          {/* 1. Topic Filter Card */}
          <section
            aria-labelledby="faq-topic-filter-heading"
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs"
          >
            <h2
              id="faq-topic-filter-heading"
              className="px-1 text-sm font-bold text-primary"
            >
              Filter by Topic
            </h2>
            <div
              role="group"
              aria-label="Filter FAQ topics"
              className="flex flex-col gap-1"
            >
              <button
                type="button"
                aria-pressed={selectedTopic === "all"}
                onClick={() => setSelectedTopic("all")}
                className={cn(
                  "flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none sm:text-sm",
                  selectedTopic === "all"
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "text-foreground hover:bg-secondary hover:text-primary"
                )}
              >
                <span>All Topics</span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                    selectedTopic === "all"
                      ? "bg-primary-foreground/15 text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                  )}
                >
                  {topicCounts.all ?? totalFaqCount}
                </span>
              </button>

              {sections.map((sec) => {
                const isSelected = selectedTopic === sec.category
                const count = topicCounts[sec.category] ?? 0
                return (
                  <button
                    key={sec.category}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedTopic(sec.category)}
                    className={cn(
                      "flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none sm:text-sm",
                      isSelected
                        ? "bg-primary font-semibold text-primary-foreground"
                        : "text-foreground hover:bg-secondary hover:text-primary"
                    )}
                  >
                    <span>{formatTopicLabel(sec.category)}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                        isSelected
                          ? "bg-primary-foreground/15 text-primary-foreground"
                          : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* 2. Compact Quick-Reference Rules Card */}
          <section
            aria-labelledby="faq-quick-rules-heading"
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-2xs"
          >
            <h2
              id="faq-quick-rules-heading"
              className="text-sm font-bold text-primary"
            >
              Quick-Reference Haramain Rules
            </h2>
            <dl className="divide-y divide-border text-xs">
              <div className="flex flex-col gap-1 pb-3">
                <dt className="font-semibold text-foreground">
                  Short-Term Visa (1 to 30 days)
                </dt>
                <dd className="text-muted-foreground tabular-nums">
                  {shortTermPricePkr
                    ? `${formatPkr(shortTermPricePkr)} (Visa-Only)`
                    : "Fixed PKR (Visa-Only)"}
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-3">
                <dt className="font-semibold text-foreground">
                  Long-Term Visa (31 to 90 days)
                </dt>
                <dd className="text-muted-foreground tabular-nums">
                  {longTermPricePkr
                    ? `${formatPkr(longTermPricePkr)} (Visa-Only)`
                    : "Fixed PKR (Visa-Only)"}
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-3">
                <dt className="font-semibold text-foreground">
                  Infants (Under 2 Years)
                </dt>
                <dd className="text-muted-foreground">
                  Passport + e-Visa required; 0 hotel beds, 0 vehicle seats
                </dd>
              </div>

              <div className="flex flex-col gap-1 py-3">
                <dt className="font-semibold text-foreground">
                  Makkah-First Flights
                </dt>
                <dd className="text-muted-foreground">
                  Inbound lands at Jeddah (JED) with ground or rail transfer
                </dd>
              </div>

              <div className="flex flex-col gap-1.5 pt-3">
                <dt className="font-semibold text-foreground">
                  Hotels, Flights &amp; Fleet
                </dt>
                <dd>
                  <Badge
                    variant="secondary"
                    className="h-auto rounded-lg border border-gold-border/60 bg-accent/65 px-2.5 py-1 text-xs font-semibold whitespace-normal text-accent-foreground"
                  >
                    {LIVE_RATE_CONFIRMATION_LABEL}
                  </Badge>
                </dd>
              </div>
            </dl>
          </section>

          {/* 3. Ask Lahore Cantt Desk Card */}
          <section
            aria-labelledby="faq-ask-desk-heading"
            className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs"
          >
            <div className="flex flex-col gap-1">
              <h2
                id="faq-ask-desk-heading"
                className="text-sm font-bold text-primary"
              >
                Ask Lahore Cantt Desk
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Direct guidance from Sector C, Askari 10 pilgrimage consultants.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                render={
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-wa-surface="faq_sidebar"
                  />
                }
                nativeButton={false}
                className="min-h-11 w-full justify-center rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 sm:text-sm"
              >
                <MessageCircle data-icon="inline-start" aria-hidden="true" />
                <span>Ask on WhatsApp</span>
              </Button>

              <Button
                variant="outline"
                render={<Link href="/custom-umrah" />}
                nativeButton={false}
                className="min-h-10 w-full justify-center rounded-xl border-border bg-background px-4 text-xs font-semibold text-foreground hover:border-gold-border hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90"
              >
                <Compass data-icon="inline-start" aria-hidden="true" />
                <span>Open Custom Planner</span>
                <ArrowRight data-icon="inline-end" aria-hidden="true" />
              </Button>

              <Button
                variant="outline"
                render={<Link href="/contact" />}
                nativeButton={false}
                className="min-h-10 w-full justify-center rounded-xl border-border bg-background px-4 text-xs font-semibold text-foreground hover:border-gold-border hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90"
              >
                <MapPin data-icon="inline-start" aria-hidden="true" />
                <span>Contact Office</span>
              </Button>
            </div>

            <div className="flex flex-col gap-1 border-t border-border pt-3">
              <a
                href={primaryTelHref}
                className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary tabular-nums transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
              >
                <Phone
                  className="size-3.5 shrink-0 text-gold-text"
                  aria-hidden="true"
                />
                <span>{primaryDisplay}</span>
              </a>
              {secondaryDisplay &&
              secondaryTelHref &&
              secondaryDisplay !== primaryDisplay ? (
                <a
                  href={secondaryTelHref}
                  className="inline-flex min-h-9 items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary tabular-nums transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <Phone
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>{secondaryDisplay}</span>
                </a>
              ) : null}
            </div>
          </section>
        </aside>

        {/* Right Clean Collapsible Q&A Stream */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {visibleSections.length > 0 ? (
            visibleSections.map((section) => (
              <section
                key={section.category}
                id={`faq-cat-${section.category}`}
                aria-labelledby={`heading-${section.category}`}
                className="flex scroll-mt-24 flex-col rounded-2xl border border-border bg-card p-5 shadow-2xs sm:p-6"
              >
                <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex max-w-2xl flex-col gap-1">
                    <h2
                      id={`heading-${section.category}`}
                      className="text-lg font-bold tracking-[-0.015em] text-primary sm:text-xl"
                    >
                      {section.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {section.subtitle}
                    </p>
                  </div>
                  <Link
                    href={section.hubHref}
                    className="inline-flex min-h-6 shrink-0 items-center gap-1.5 text-xs font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none sm:text-sm"
                  >
                    <span>{section.hubLabel}</span>
                    <ArrowRight
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </div>

                <div className="divide-y divide-border">
                  {section.items.map((faq) => {
                    const isOpen = isFaqOpen(faq.id)
                    return (
                      <details key={faq.id} open={isOpen} className="group">
                        <summary
                          onClick={(event) => {
                            event.preventDefault()
                            handleToggleFaq(faq.id)
                          }}
                          className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 text-left transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none [&::-webkit-details-marker]:hidden"
                        >
                          <h3 className="text-sm leading-snug font-semibold text-foreground group-open:text-primary sm:text-base">
                            {faq.question}
                          </h3>
                          <ChevronDown
                            className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 group-open:text-primary motion-reduce:transform-none motion-reduce:transition-none"
                            aria-hidden="true"
                          />
                        </summary>
                        <p className="pb-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                          {faq.answer}
                        </p>
                      </details>
                    )
                  })}
                </div>
              </section>
            ))
          ) : (
            <Empty className="rounded-2xl border border-border bg-card p-8 shadow-2xs">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Search className="size-4 text-primary" aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle className="text-base font-bold text-primary">
                  No matching FAQ answers
                </EmptyTitle>
                <EmptyDescription>
                  No verified answers matched your current filter across Umrah
                  packages, Saudi visas, hotels, transport, or Hajj 2027.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    type="button"
                    onClick={handleResetSearchAndFilters}
                    className="min-h-10 rounded-xl px-4 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 sm:text-sm"
                  >
                    Clear Search
                  </Button>
                  <Button
                    variant="outline"
                    render={
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-wa-surface="faq_empty_state"
                      />
                    }
                    nativeButton={false}
                    className="min-h-10 rounded-xl border-border bg-background px-4 text-xs font-semibold text-foreground hover:border-gold-border hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 sm:text-sm"
                  >
                    <MessageCircle
                      data-icon="inline-start"
                      aria-hidden="true"
                    />
                    <span>Ask on WhatsApp</span>
                  </Button>
                </div>
              </EmptyContent>
            </Empty>
          )}

          {/* Compact Cross-Hub Directory */}
          <section
            aria-labelledby="faq-directory-heading"
            className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs sm:p-6"
          >
            <h2
              id="faq-directory-heading"
              className="text-base font-bold text-primary sm:text-lg"
            >
              Explore Haramain Guides &amp; Booking Tools
            </h2>
            <nav
              aria-label="Pilgrimage guides and hubs"
              className="flex flex-wrap gap-2"
            >
              {CROSS_HUB_DIRECTORY_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-9 items-center rounded-xl border border-border bg-secondary/70 px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-gold-border hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </section>
        </div>
      </div>
    </div>
  )
}
