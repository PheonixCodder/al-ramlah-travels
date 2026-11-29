"use client"

import React from "react"
import {
  ShieldCheck,
  Plane,
  Building,
  Car,
  Compass,
  Lock,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { usePlanner, type ServicePillars } from "./planner-context"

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

export function ServicePillarToggles() {
  const { pillars, togglePillar } = usePlanner()
  const activeCount = Object.values(pillars).filter(Boolean).length

  return (
    <div className="w-full">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
        <span className="text-xs font-semibold text-gold-text">
          Active Service Pillars
        </span>
        <span className="text-xs text-muted-foreground">
          Toggle any service card on or off
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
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
                  ? "border-primary bg-card shadow-sm ring-1 ring-primary/15"
                  : "border-border bg-secondary/60 opacity-75 hover:border-gold-border hover:bg-card hover:opacity-100",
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
                  <Icon className="size-4" />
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
                <h4
                  className={cn(
                    "text-xs leading-snug font-semibold",
                    isActive ? "text-primary" : "text-foreground"
                  )}
                >
                  {pillar.title}
                </h4>
                <p className="mt-0.5 text-xs leading-tight text-muted-foreground">
                  {pillar.subtitle}
                </p>
                {isOnlyActive && (
                  <Badge
                    variant="outline"
                    className="mt-1.5 border-gold-border bg-secondary px-2 py-0.5 text-xs font-semibold text-gold-text"
                  >
                    <Lock className="size-2.5 shrink-0" aria-hidden="true" />
                    <span>Required</span>
                  </Badge>
                )}
              </div>
            </label>
          )
        })}
      </div>
    </div>
  )
}
