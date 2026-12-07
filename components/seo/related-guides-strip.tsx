import * as React from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  getRelatedGuidesForSpoke,
  GUIDE_CATEGORY_META,
  type GuideSpokeKey,
} from "@/lib/seo/guides-catalog"
import { cn } from "@/lib/utils"

export interface RelatedGuidesStripProps {
  spokeKey: GuideSpokeKey
  heading?: string
  description?: string
  limit?: number
  className?: string
}

const DEFAULT_HEADINGS: Record<
  GuideSpokeKey,
  { heading: string; description: string }
> = {
  lahore: {
    heading: "Lahore & Pakistan Pilgrim Authority Guides",
    description:
      "Step-by-step Askari 10 desk manuals covering 15-day and 21-day Lahore budgets, direct carriers, and airborne Miqat procedures.",
  },
  visa: {
    heading: "Saudi Umrah Visa & Nusuk Compliance Guides",
    description:
      "Detailed walkthroughs for Saudi Visa Bio smartphone enrollment, Nusuk Rawdah permits, Hotel BRN rules, and agency verification.",
  },
  hotels: {
    heading: "Haramain Hotel & Intercity Transport Guides",
    description:
      "Compare Clock Tower walking access, shuttle timings, elderly wheelchair routes, and family room bed accounting rules.",
  },
  ziyarat: {
    heading: "Haramain Rail, Fleet & Miqat Reference Guides",
    description:
      "Practical logistics for Haramain High-Speed Rail vs private GMC transfers, Dhul-Hulayfah stops, and senior mobility.",
  },
  packages: {
    heading: "Umrah Planning & Seasonal Cost Guides",
    description:
      "Compare fixed group batches against custom itineraries, seasonal weather calendars, and family infant seat rules.",
  },
}

/**
 * Reusable editorial cross-link strip mounting 3 to 4 topical authority guides
 * onto commercial Umrah, Visa, Hotel, and Ziyarat hubs (`Spec 0040` AC-3).
 */
export function RelatedGuidesStrip({
  spokeKey,
  heading,
  description,
  limit = 4,
  className,
}: RelatedGuidesStripProps): React.ReactElement | null {
  const guides = getRelatedGuidesForSpoke(spokeKey, limit)
  if (guides.length === 0) {
    return null
  }

  const defaults = DEFAULT_HEADINGS[spokeKey]
  const resolvedHeading = heading ?? defaults.heading
  const resolvedDescription = description ?? defaults.description
  const headingId = `related-guides-${spokeKey}-heading`

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "border-t border-border bg-secondary/45 py-10 sm:py-12",
        className
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex max-w-3xl flex-col gap-1.5">
            <h2
              id={headingId}
              className="font-display text-2xl font-bold tracking-[-0.02em] text-balance text-primary sm:text-3xl"
            >
              {resolvedHeading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {resolvedDescription}
            </p>
          </div>

          <Link
            href="/guides"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-xl border border-gold-border bg-card px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:self-auto"
          >
            <BookOpen
              className="size-3.5 shrink-0 text-gold-text"
              aria-hidden="true"
            />
            <span>All 15 Pilgrim Guides</span>
            <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {guides.map((guide) => {
            const catMeta = GUIDE_CATEGORY_META[guide.category]
            return (
              <article
                key={guide.slug}
                className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-2xs"
              >
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-base leading-snug font-bold tracking-[-0.015em] text-primary">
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
                      className="h-auto rounded-md px-2 py-0.5 text-xs font-semibold text-gold-text"
                    >
                      {catMeta.shortLabel}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground tabular-nums">
                      <Clock className="size-3 shrink-0" aria-hidden="true" />
                      <span>{guide.readingMinutes} min read</span>
                    </span>
                  </div>

                  <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {guide.summary}
                  </p>
                </div>

                <div className="border-t border-border pt-3">
                  <Link
                    href={`/guides/${guide.slug}`}
                    className="inline-flex min-h-7 items-center gap-1.5 text-xs font-bold text-primary underline decoration-gold-text/55 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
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
      </div>
    </section>
  )
}
