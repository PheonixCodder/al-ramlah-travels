"use client"

import React from "react"
import { Sparkles, FileText, Plane, Building2, Car, Sliders } from "lucide-react"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { usePlanner, type PlannerPresetMode } from "./planner-context"

interface PresetOption {
  id: PlannerPresetMode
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
    id: "visa_only",
    label: "Visa Only",
    subtitle: "Instant Fixed PKR Rate",
    icon: FileText,
  },
  {
    id: "flights_only",
    label: "Flight Ticket Only",
    subtitle: "Return Airfare Only",
    icon: Plane,
  },
  {
    id: "hotels_only",
    label: "Hotels Only",
    subtitle: "Makkah & Madinah Stays",
    icon: Building2,
  },
  {
    id: "transport_only",
    label: "Transport Only",
    subtitle: "Private Cars, Vans & Buses",
    icon: Car,
  },
  {
    id: "custom_mix",
    label: "Custom Package",
    subtitle: "Select Your Own Services",
    icon: Sliders,
  },
]

export function ModePresetPills() {
  const { presetMode, setPresetMode } = usePlanner()

  return (
    <div className="w-full">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
        <span className="text-xs font-semibold text-gold-text">
          Journey Mode Presets
        </span>
        <span className="text-xs text-muted-foreground">
          Select a curated preset or customize individual services below
        </span>
      </div>

      <ToggleGroup
        multiple={false}
        value={[presetMode]}
        onValueChange={(vals) => {
          const next = vals[0]
          if (next) {
            setPresetMode(next as PlannerPresetMode)
          }
        }}
        className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3"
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
                  ? "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/15 hover:bg-primary-hover hover:text-primary-foreground aria-pressed:bg-primary"
                  : "border-border bg-secondary text-foreground hover:border-gold-border hover:bg-card"
              )}
            >
              <div className="mb-2 flex w-full items-center justify-between">
                <div
                  className={cn(
                    "flex size-7 items-center justify-center rounded-lg transition-colors motion-reduce:transition-none",
                    isActive
                      ? "bg-gold text-gold-foreground"
                      : "bg-muted text-gold-text group-hover:bg-accent"
                  )}
                >
                  <Icon className="size-4" />
                </div>
                {isActive && (
                  <span className="size-2 rounded-full bg-gold ring-4 ring-gold/30" />
                )}
              </div>

              <div>
                <h4
                  className={cn(
                    "text-xs leading-tight font-semibold sm:text-sm",
                    isActive ? "text-primary-foreground" : "text-foreground"
                  )}
                >
                  {preset.label}
                </h4>
                <p
                  className={cn(
                    "mt-0.5 text-xs tracking-tight",
                    isActive
                      ? "text-primary-foreground/85"
                      : "text-muted-foreground"
                  )}
                >
                  {preset.subtitle}
                </p>
              </div>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </div>
  )
}
