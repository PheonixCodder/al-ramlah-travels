"use client"

import * as React from "react"
import { useId, useRef, useState } from "react"
import { cn } from "@/lib/utils"

export interface CorridorInsightTabItem {
  id: string
  label: string
  badge?: string
  content: React.ReactNode
}

export interface CorridorInsightsTabsProps {
  ariaLabel: string
  tabs: ReadonlyArray<CorridorInsightTabItem>
  defaultTabId?: string
  className?: string
}

/**
 * Accessible horizontal segmented tab switcher for Umrah gateway corridor insights (`GB-05`, `GB-06`).
 * Keeps all tab panels mounted in the DOM (`hidden={!isSelected}`) so SSR crawlers and
 * `renderToStaticMarkup` suites inspect 100% of fares, readiness summaries, and internal links.
 */
export function CorridorInsightsTabs({
  ariaLabel,
  tabs,
  defaultTabId,
  className,
}: CorridorInsightsTabsProps): React.ReactElement | null {
  const baseId = useId()
  const resolvedDefaultId =
    (defaultTabId && tabs.some((tab) => tab.id === defaultTabId)
      ? defaultTabId
      : tabs[0]?.id) ?? ""
  const [activeId, setActiveId] = useState<string>(resolvedDefaultId)
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  if (tabs.length === 0) {
    return null
  }

  const effectiveActiveId = tabs.some((tab) => tab.id === activeId)
    ? activeId
    : tabs[0]!.id

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex: number | null = null
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabs.length
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length
    } else if (event.key === "Home") {
      nextIndex = 0
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1
    }

    if (nextIndex === null) {
      return
    }

    event.preventDefault()
    const nextTab = tabs[nextIndex]
    if (!nextTab) {
      return
    }
    setActiveId(nextTab.id)
    tabButtonRefs.current[nextTab.id]?.focus({ preventScroll: true })
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-5", className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 [scrollbar-width:none]"
      >
        {tabs.map((tab, index) => {
          const isSelected = tab.id === effectiveActiveId
          const tabButtonId = `${baseId}-tab-${tab.id}`
          const panelId = `${baseId}-panel-${tab.id}`

          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabButtonRefs.current[tab.id] = el
              }}
              id={tabButtonId}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveId(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none sm:text-sm",
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              {tab.badge ? (
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
                    isSelected
                      ? "bg-gold text-gold-foreground"
                      : "bg-secondary text-gold-text"
                  )}
                >
                  {tab.badge}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <div>
        {tabs.map((tab) => {
          const isSelected = tab.id === effectiveActiveId
          const tabButtonId = `${baseId}-tab-${tab.id}`
          const panelId = `${baseId}-panel-${tab.id}`

          return (
            <div
              key={tab.id}
              id={panelId}
              role="tabpanel"
              aria-labelledby={tabButtonId}
              hidden={!isSelected}
              className={cn("min-w-0 outline-none", !isSelected && "hidden")}
            >
              {tab.content}
            </div>
          )
        })}
      </div>
    </div>
  )
}
