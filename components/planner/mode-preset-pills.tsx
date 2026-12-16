"use client"

import React from "react"
import { Sparkles, FileText, Plane, Building2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { usePlanner, type PlannerPresetMode } from "./planner-context"

interface PresetOption {
  id: Exclude<PlannerPresetMode, "transport_only" | "custom_mix">
  label: string
  subtitle: string
  icon: React.ComponentType<{ className?: string }>
}

const PRESETS: PresetOption[] = [
  {
    id: "complete_umrah",
    label: "Complete Umrah",
    subtitle: "All 5 Services Included",
    icon: Sparkles,
  },
  {
    id: "hotels_only",
    label: "Hotels Only",
    subtitle: "Makkah & Madinah Stays",
    icon: Building2,
  },
  {
    id: "visa_only",
    label: "Visa Only",
    subtitle: "Instant Fixed PKR Rate",
    icon: FileText,
  },
  {
    id: "flights_only",
    label: "Flights Only",
    subtitle: "Return Airfare Only",
    icon: Plane,
  },
]

const PRIMARY_PRESET_IDS = new Set<PlannerPresetMode>(
  PRESETS.map((preset) => preset.id)
)

export interface ModePresetPillsProps {
  headingLevel?: "h2" | "h3"
}

export function ModePresetPills({
  headingLevel = "h2",
}: ModePresetPillsProps) {
  const { presetMode, setPresetMode } = usePlanner()
  const HeadingTag = headingLevel
  const activePresetValue = PRIMARY_PRESET_IDS.has(presetMode)
    ? [presetMode]
    : []

  return (
    <div className="w-full border-b border-border pb-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <HeadingTag className="font-heading text-base leading-snug font-bold text-primary sm:text-lg">
            Choose Your Journey Mode
          </HeadingTag>
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
            Select a primary mode or customize individual services below
          </p>
        </div>

        {(presetMode === "transport_only" || presetMode === "custom_mix") && (
          <Badge
            variant="outline"
            className="border-gold-border bg-secondary px-2.5 py-0.5 text-xs font-semibold text-gold-text"
          >
            {presetMode === "transport_only"
              ? "Active: Transport Only"
              : "Active: Custom Mix"}
          </Badge>
        )}
      </div>

      <ToggleGroup
        multiple={false}
        value={activePresetValue}
        onValueChange={(vals) => {
          const next = vals[0]
          if (next) {
            setPresetMode(next as PlannerPresetMode)
          }
        }}
        className="grid w-full grid-cols-2 gap-2.5 lg:grid-cols-4"
      >
        {PRESETS.map((preset) => {
          const Icon = preset.icon
          const isActive = presetMode === preset.id

          return (
            <ToggleGroupItem
              key={preset.id}
              value={preset.id}
              className={cn(
                "group relative flex h-auto w-full flex-col items-start justify-between rounded-xl border p-3.5 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 motion-reduce:transition-none",
                isActive
                  ? "border-primary bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground aria-pressed:bg-primary"
                  : "border-border bg-card text-foreground hover:border-gold-border hover:bg-secondary/60"
              )}
            >
              <div className="mb-2 flex w-full items-center justify-between">
                <div
                  className={cn(
                    "flex size-7 items-center justify-center rounded-lg transition-colors motion-reduce:transition-none",
                    isActive
                      ? "bg-gold text-gold-foreground"
                      : "bg-secondary text-gold-text group-hover:bg-accent"
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </div>
                {isActive && (
                  <span className="size-2 rounded-full bg-gold ring-4 ring-gold/30" />
                )}
              </div>

              <div>
                <span
                  className={cn(
                    "block text-sm leading-snug font-semibold",
                    isActive ? "text-primary-foreground" : "text-foreground"
                  )}
                >
                  {preset.label}
                </span>
                <span
                  className={cn(
                    "mt-0.5 block text-xs leading-snug",
                    isActive
                      ? "text-primary-foreground/85"
                      : "text-muted-foreground"
                  )}
                >
                  {preset.subtitle}
                </span>
              </div>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </div>
  )
}
