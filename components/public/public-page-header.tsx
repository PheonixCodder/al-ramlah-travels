import * as React from "react"
import type { BreadcrumbEntry } from "@/components/layout/breadcrumbs"
import { ArabicText } from "@/components/public/arabic-text"
import { buildBreadcrumbJsonLd, JsonLd } from "@/lib/seo/json-ld"
import { cn } from "@/lib/utils"

export interface PublicPageHeaderProps {
  /** Primary page heading (`Manrope` bold, locked scale across public pages). */
  title: React.ReactNode
  /** Concise 1–2 line lead description under the title. */
  description?: React.ReactNode
  /** Semantic heading level (`"h1"` default; `"h2"` when embedded inside a composite page). */
  headingLevel?: "h1" | "h2"
  /** Unboxed right-aligned sacred or brand Arabic script (`--gold-text` `#8A6420`, AA >= 4.5:1). */
  arabicText?: React.ReactNode
  /** Optional left-column action buttons below `description`. */
  actions?: React.ReactNode
  /** Optional compact right-aligned pills or controls beside `arabicText`. */
  rightSlot?: React.ReactNode
  /** Optional 5-column right summary card for 12-column split headers (e.g. `/guides`). */
  aside?: React.ReactNode
  /** Optional top navigation slot inside the header frame (e.g. policy switcher tabs or parent back-link). */
  topSlot?: React.ReactNode
  /** Optional bottom toolbar slot inside the `border-b` frame (e.g. `/faq` live search row). */
  children?: React.ReactNode
  /**
   * Optional Schema.org `BreadcrumbList` trail.
   * Emits ONLY invisible `<JsonLd data={buildBreadcrumbJsonLd(normalizedTrail)} />` — zero visible `Home > ...` UI clutter.
   * Omit when the parent page already emits `BreadcrumbList` JSON-LD above the header.
   */
  breadcrumbs?: ReadonlyArray<BreadcrumbEntry>
  /**
   * Outer spacing mode:
   * - `"page"` (default): wraps the `border-b` header inside `mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8`.
   * - `"inline"`: omits the outer container for views already wrapped in `mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8`.
   */
  container?: "page" | "inline"
  className?: string
}

function normalizeBreadcrumbTrail(
  breadcrumbs?: ReadonlyArray<BreadcrumbEntry>
): BreadcrumbEntry[] | null {
  if (!breadcrumbs || breadcrumbs.length === 0) {
    return null
  }
  const cleaned = breadcrumbs.filter(
    (entry) => entry.label.trim().length > 0 && entry.href.trim().length > 0
  )
  if (cleaned.length === 0) {
    return null
  }
  return cleaned[0]?.href === "/"
    ? [...cleaned]
    : [{ label: "Home", href: "/" }, ...cleaned]
}

/**
 * Unified Warm Canvas (`#FAF9F6`) page header shared across all main public pages, hubs, and Category 2 explorers.
 * Standardizes `<h1>` scale, top rhythm (`pt-6 sm:pt-8`), left/right alignment, unboxed gold `<ArabicText>`,
 * and bottom hairline (`border-b border-border pb-5`) while emitting invisible Schema.org `BreadcrumbList` JSON-LD
 * with zero visible `Home > ...` breadcrumb clutter.
 */
export function PublicPageHeader({
  title,
  description,
  headingLevel = "h1",
  arabicText,
  actions,
  rightSlot,
  aside,
  topSlot,
  children,
  breadcrumbs,
  container = "page",
  className,
}: PublicPageHeaderProps): React.ReactElement {
  const normalizedTrail = normalizeBreadcrumbTrail(breadcrumbs)
  const hasRightInline = Boolean(arabicText) || Boolean(rightSlot)
  const headingClassName =
    "min-w-0 font-heading text-2xl font-bold tracking-[-0.025em] text-balance wrap-break-word text-primary sm:text-3xl lg:text-4xl"

  const headingElement =
    headingLevel === "h2" ? (
      <h2 className={headingClassName}>{title}</h2>
    ) : (
      <h1 className={headingClassName}>{title}</h1>
    )

  const titleStack = (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-1.5",
        aside ? "lg:col-span-7" : ""
      )}
    >
      {headingElement}

      {description ? (
        <div className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </div>
      ) : null}

      {actions ? (
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          {actions}
        </div>
      ) : null}
    </div>
  )

  const innerFrame = (
    <>
      {normalizedTrail ? (
        <JsonLd data={buildBreadcrumbJsonLd(normalizedTrail)} />
      ) : null}

      {topSlot ? <div className="w-full">{topSlot}</div> : null}

      {aside ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="flex min-w-0 flex-col gap-2 lg:col-span-7">
            {hasRightInline ? (
              <div className="flex flex-wrap items-center gap-2.5">
                {arabicText ? (
                  <ArabicText className="text-base font-semibold text-gold-text sm:text-lg">
                    {arabicText}
                  </ArabicText>
                ) : null}
                {rightSlot}
              </div>
            ) : null}
            {headingElement}
            {description ? (
              <div className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {description}
              </div>
            ) : null}
            {actions ? (
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                {actions}
              </div>
            ) : null}
          </div>

          <div className="min-w-0 lg:col-span-5">{aside}</div>
        </div>
      ) : (
        <div
          className={cn(
            "flex flex-col",
            rightSlot
              ? "gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8"
              : "gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6"
          )}
        >
          {titleStack}

          {hasRightInline ? (
            <div
              className={cn(
                "flex flex-wrap items-center gap-2.5",
                rightSlot ? "lg:justify-end" : "shrink-0 sm:justify-end"
              )}
            >
              {arabicText ? (
                <ArabicText className="text-base font-semibold text-gold-text sm:text-lg">
                  {arabicText}
                </ArabicText>
              ) : null}
              {rightSlot}
            </div>
          ) : null}
        </div>
      )}

      {children}
    </>
  )

  if (container === "inline") {
    return (
      <header
        className={cn(
          "flex w-full flex-col gap-4 border-b border-border pb-5",
          className
        )}
      >
        {innerFrame}
      </header>
    )
  }

  return (
    <header
      className={cn(
        "mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8",
        className
      )}
    >
      <div className="flex w-full flex-col gap-4 border-b border-border pb-5">
        {innerFrame}
      </div>
    </header>
  )
}
