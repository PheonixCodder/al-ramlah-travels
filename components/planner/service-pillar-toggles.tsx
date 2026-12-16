"use client"

import React, { useState } from "react"
import {
  ShieldCheck,
  Plane,
  Building,
  Car,
  Compass,
  Lock,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import {
  usePlanner,
  type PlannerPresetMode,
  type ServicePillars,
} from "./planner-context"

interface PillarItem {
  key: keyof ServicePillars
  title: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
}

const PILLARS: PillarItem[] = [
  {
    key: "visa",
    title: "Umrah Visa",
    subtitle: "eVisa & Insurance",
    icon: ShieldCheck,
  },
  {
    key: "flights",
    title: "Flights",
    subtitle: "Pakistan to Saudi Arabia",
    icon: Plane,
  },
  {
    key: "hotels",
    title: "Hotels",
    subtitle: "Makkah & Madinah Stays",
    icon: Building,
  },
  {
    key: "transport",
    title: "Transport",
    subtitle: "Airport & City Transfers",
    icon: Car,
  },
  {
    key: "ziyarat",
    title: "Ziyarat Tours",
    subtitle: "Guided Holy Site Visits",
    icon: Compass,
  },
]

export interface ServicePillarTogglesProps {
  headingLevel?: "h2" | "h3"
}

export function ServicePillarToggles({
  headingLevel = "h2",
}: ServicePillarTogglesProps) {
  const { presetMode, pillars, togglePillar } = usePlanner()
  const HeadingTag = headingLevel
  const activeCount = Object.values(pillars).filter(Boolean).length

  const isCustomOrTransport =
    presetMode === "transport_only" || presetMode === "custom_mix"
  const [manualOverride, setManualOverride] = useState<{
    forMode: PlannerPresetMode
    open: boolean
  } | null>(null)

  const isOpen =
    manualOverride !== null && manualOverride.forMode === presetMode
      ? manualOverride.open
      : isCustomOrTransport

  return (
    <div className="w-full border-b border-border pb-6">
      <Collapsible
        open={isOpen}
        onOpenChange={(nextOpen) =>
          setManualOverride({ forMode: presetMode, open: nextOpen })
        }
        className="w-full"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <HeadingTag className="font-heading text-base leading-snug font-bold text-primary sm:text-lg">
              Included Services
            </HeadingTag>
            <p className="mt-0.5 text-xs leading-snug text-muted-foreground tabular-nums">
              {activeCount} of {PILLARS.length} services selected for your
              journey
            </p>
          </div>

          <CollapsibleTrigger className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:border-gold-border hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none">
            <SlidersHorizontal
              className="size-3.5 text-gold-text"
              aria-hidden="true"
            />
            <span>Customize included services</span>
            <ChevronDown
              className={cn(
                "size-4 text-gold-text transition-transform motion-reduce:transition-none",
                isOpen && "rotate-180"
              )}
              aria-hidden="true"
            />
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent className="pt-4">
          <div className="grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon
              const isActive = pillars[pillar.key]
              const isOnlyActive = activeCount === 1 && isActive

              return (
                <label
                  key={pillar.key}
                  title={
                    isOnlyActive
                      ? "At least 1 service pillar is required"
                      : undefined
                  }
                  className={cn(
                    "group relative flex cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-colors focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none",
                    isActive
                      ? "border-primary bg-card ring-1 ring-primary/20"
                      : "border-border bg-secondary/60 hover:border-gold-border hover:bg-card",
                    isOnlyActive && "cursor-default"
                  )}
                >
                  {/* Top Row: Icon on left, Switch on right */}
                  <div className="mb-2.5 flex w-full items-center justify-between gap-2">
                    <div
                      className={cn(
                        "flex size-7 items-center justify-center rounded-lg transition-colors motion-reduce:transition-none",
                        isActive
                          ? "bg-primary text-gold"
                          : "bg-muted text-muted-foreground group-hover:bg-accent group-hover:text-gold-text"
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </div>

                    <Switch
                      checked={isActive}
                      disabled={isOnlyActive}
                      onCheckedChange={() => togglePillar(pillar.key)}
                      aria-label={`Include ${pillar.title}`}
                    />
                  </div>

                  {/* Title & Subtitle Below */}
                  <div>
                    <span
                      className={cn(
                        "block text-xs leading-snug font-semibold",
                        isActive ? "text-primary" : "text-foreground"
                      )}
                    >
                      {pillar.title}
                    </span>
                    <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
                      {pillar.subtitle}
                    </p>
                    {isOnlyActive && (
                      <Badge
                        variant="outline"
                        className="mt-1.5 border-gold-border bg-secondary px-2 py-0.5 text-xs font-semibold text-gold-text"
                      >
                        <Lock
                          className="size-2.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>Required</span>
                      </Badge>
                    )}
                  </div>
                </label>
              )
            })}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}
