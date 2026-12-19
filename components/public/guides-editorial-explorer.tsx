"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Clock, Search, X } from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { GuideCategoryKey } from "@/lib/seo/guides-catalog"

export interface GuideExplorerCardItem {
  slug: string
  title: string
  category: GuideCategoryKey
  categoryLabel: string
  readingMinutes: number
  summary: string
  arabicTerm?: {
    arabic: string
    meaning: string
  }
  coverImage: string
  coverAlt: string
  highlightTag: string
}

export interface GuidesEditorialExplorerProps {
  items: ReadonlyArray<GuideExplorerCardItem>
}

type GuideFilterKey = "all" | GuideCategoryKey

const CATEGORY_FILTER_DEFS: ReadonlyArray<{
  key: GuideFilterKey
  label: string
}> = [
  { key: "all", label: "All Guides" },
  { key: "lahore_departures", label: "Lahore Departures" },
  { key: "visa_and_nusuk", label: "Visa & Nusuk" },
  { key: "hotels_and_transport", label: "Hotels & Transport" },
  { key: "family_and_diaspora", label: "Family & Elders" },
]

export function GuidesEditorialExplorer({
  items,
}: GuidesEditorialExplorerProps): React.ReactElement {
  const [selectedCategory, setSelectedCategory] =
    React.useState<GuideFilterKey>("all")
  const [searchQuery, setSearchQuery] = React.useState("")

  const categoryCounts = React.useMemo(() => {
    const counts: Record<GuideFilterKey, number> = {
      all: items.length,
      lahore_departures: 0,
      visa_and_nusuk: 0,
      hotels_and_transport: 0,
      family_and_diaspora: 0,
    }
    for (const item of items) {
      counts[item.category] += 1
    }
    return counts
  }, [items])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredItems = React.useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false
      }
      if (!normalizedQuery) {
        return true
      }
      const haystack = [
        item.title,
        item.summary,
        item.categoryLabel,
        item.highlightTag,
        item.slug.replace(/-/g, " "),
      ]
        .join(" ")
        .toLowerCase()
      return haystack.includes(normalizedQuery)
    })
  }, [items, normalizedQuery, selectedCategory])

  function handleResetFilters(): void {
    setSelectedCategory("all")
    setSearchQuery("")
  }

  return (
    <section
      id="guides-library"
      aria-labelledby="library-guides-heading"
      className="mx-auto max-w-7xl border-t border-border/70 px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex max-w-2xl flex-col gap-1.5">
            <h2
              id="library-guides-heading"
              className="font-heading text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              Complete Umrah Guide Library
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Filter by topic or search across all 15 practical guides written
              by our Lahore travel desk.
            </p>
          </div>

          <p
            aria-live="polite"
            className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums"
          >
            Showing {filteredItems.length} of {items.length} guides
          </p>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <ToggleGroup
            multiple={false}
            spacing={1}
            value={[selectedCategory]}
            onValueChange={(vals) => {
              const next = vals[0] as GuideFilterKey | undefined
              if (next) {
                setSelectedCategory(next)
              }
            }}
            aria-label="Filter Umrah guides by category"
            className="flex w-full flex-wrap items-center rounded-xl border border-border bg-secondary p-1 lg:w-auto"
          >
            {CATEGORY_FILTER_DEFS.map((cat) => (
              <ToggleGroupItem
                key={cat.key}
                value={cat.key}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-background/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 disabled:pointer-events-none disabled:opacity-50 aria-pressed:bg-primary aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
              >
                <span>{cat.label}</span>
                <span className="tabular-nums opacity-85">
                  ({categoryCounts[cat.key]})
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <InputGroup className="h-10 w-full bg-card lg:max-w-sm">
            <InputGroupAddon align="inline-start">
              <Search
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search guides: Rawdah, Visa Bio, Wheelchair, Train..."
              aria-label="Search Umrah planning guides"
              className="text-sm"
            />
            {searchQuery.trim().length > 0 ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label="Clear guide search"
                  onClick={() => setSearchQuery("")}
                >
                  <X className="size-3.5" aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </InputGroup>
        </div>

        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <article
                key={item.slug}
                className="flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-gold-border"
              >
                <div className="flex flex-1 flex-col">
                  <Link
                    href={`/guides/${item.slug}`}
                    className="relative block aspect-[16/10] w-full overflow-hidden bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <Image
                      src={item.coverImage}
                      alt={item.coverAlt}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 400px"
                      className="object-cover"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
                      {item.categoryLabel}
                    </span>
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-background/95 px-2.5 py-1 text-xs font-medium text-foreground tabular-nums shadow-2xs">
                      <Clock
                        className="size-3.5 shrink-0 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>{item.readingMinutes} min</span>
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col gap-2.5 p-5">
                    {item.arabicTerm ? (
                      <ArabicText className="text-sm font-semibold text-gold-text">
                        {item.arabicTerm.arabic}
                      </ArabicText>
                    ) : null}

                    <h3 className="font-heading text-lg leading-snug font-bold tracking-[-0.015em] text-primary">
                      <Link
                        href={`/guides/${item.slug}`}
                        className="rounded-sm transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {item.title}
                      </Link>
                    </h3>

                    <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {item.summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3.5">
                  <span className="truncate text-xs font-medium text-muted-foreground">
                    {item.highlightTag}
                  </span>
                  <Link
                    href={`/guides/${item.slug}`}
                    className="inline-flex min-h-8 shrink-0 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span>Read Guide</span>
                    <ArrowRight
                      className="size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <p className="font-heading text-lg font-bold text-primary">
              No guides matched your search
            </p>
            <p className="max-w-md text-sm text-muted-foreground">
              Try another keyword such as Rawdah, Visa Bio, Wheelchair, or reset
              to browse all 15 Umrah guides.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetFilters}
              className="mt-1 rounded-full"
            >
              Show All {items.length} Guides
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
