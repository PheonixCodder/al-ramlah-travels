"use client"

import React, { useMemo } from "react"
import NextImage, { type ImageProps } from "next/image"
import {
  Car,
  Route,
  Sparkles,
  Users,
  Luggage,
  Check,
  AlertTriangle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { resolvePublicVehicleImageUrl } from "@/lib/domain/ziyarat-fleet-media"
import { cn } from "@/lib/utils"
import { usePlanner } from "./planner-context"
import { SegmentCard } from "./segment-card"
import { VehicleCapacityPill } from "./vehicle-capacity-pill"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

const CATEGORY_LABELS: Record<string, string> = {
  sedan: "Sedan",
  suv: "SUV",
  mpv: "MPV",
  van: "Van",
  minibus: "Minibus",
  bus: "Coach Bus",
  train: "High-Speed Rail",
}

export function TransportSelectionModule() {
  const {
    pillars,
    catalog,
    transport,
    travellers,
    presetMode,
    setUseSameVehicle,
    setGlobalVehicleId,
    updateSegment,
    toggleTransportSector,
    switchIntercityRoute,
    toggleTrainStationTransfers,
  } = usePlanner()

  const { useSameVehicle, globalVehicleId, segments } = transport
  const { vehicles, transportSectors } = catalog

  const roadVehicles = useMemo(() => {
    return vehicles
      .filter(
        (v) =>
          v.category !== "train" && (v.isActive === undefined || v.isActive)
      )
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  }, [vehicles])

  const selectedGlobalVehicle = globalVehicleId
    ? roadVehicles.find((v) => v.id === globalVehicleId)
    : undefined

  const activeSegments = useMemo(() => {
    return segments.filter(
      (segment) => presetMode !== "transport_only" || segment.enabled
    )
  }, [segments, presetMode])

  if (!pillars.transport) {
    return null
  }

  const hasStationTransfers = segments.some((s) => {
    if (s.enabled === false) return false
    if (s.sectorId === "MAK_TRN" || s.sectorId === "MED_TRN") return true
    const sec = transportSectors.find(
      (ts) => ts.id === s.sectorId || ts.code === s.sectorId
    )
    return sec?.code === "MAK_TRN" || sec?.code === "MED_TRN"
  })

  const AIRPORT_SECTOR_IDS = new Set([
    "JED_MAK",
    "MAK_JED",
    "AIR_MED",
    "MED_AIR",
    "JED_MED",
    "MED_JED",
  ])
  const INTERCITY_SECTOR_IDS = new Set(["MAK_MED", "MAK_BADR_MED", "MED_MAK"])

  const airportSectors = transportSectors.filter((s) =>
    AIRPORT_SECTOR_IDS.has(s.code)
  )
  const intercitySectors = transportSectors.filter((s) =>
    INTERCITY_SECTOR_IDS.has(s.code)
  )
  const ziyaratRailSectors = transportSectors.filter(
    (s) => !AIRPORT_SECTOR_IDS.has(s.code) && !INTERCITY_SECTOR_IDS.has(s.code)
  )

  const bedAndSeatCount = travellers.bedAndSeatCount

  return (
    <div className="flex w-full flex-col gap-5">
      {/* CARD 1: Ground Transport & Fleet Assignment Mode Card */}
      <Card className="w-full rounded-2xl border border-border py-0 ring-0">
        <CardHeader className="flex flex-col justify-between gap-2.5 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
          <div>
            <CardTitle>
              <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-primary sm:text-base">
                <Car className="size-4 text-gold-text" aria-hidden="true" />
                <span>Ground Transport &amp; Airport Transfers</span>
              </h3>
            </CardTitle>
            <CardDescription className="text-xs leading-snug">
              Select your vehicle fleet and pickup schedule for each transfer
              leg
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="self-start border-gold-border bg-secondary px-3 py-1 text-xs font-bold text-gold-text tabular-nums sm:self-auto"
          >
            {activeSegments.length}{" "}
            {presetMode === "transport_only" ? "Selected" : "Required"} Transfer
            {activeSegments.length === 1 ? "" : "s"}
          </Badge>
        </CardHeader>

        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          <ToggleGroup
            multiple={false}
            value={[useSameVehicle ? "same" : "custom"]}
            onValueChange={(vals) => {
              const next = vals[0]
              if (next === "same") setUseSameVehicle(true)
              if (next === "custom") setUseSameVehicle(false)
            }}
            className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2"
          >
            <ToggleGroupItem
              value="same"
              className={cn(
                "group flex h-auto w-full items-start justify-start gap-3 rounded-xl border p-3.5 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
                useSameVehicle
                  ? "border-primary bg-secondary ring-1 ring-primary aria-pressed:bg-secondary"
                  : "border-border bg-background hover:border-gold-border hover:bg-secondary/50"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                  useSameVehicle
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background group-hover:border-gold-border"
                )}
              >
                {useSameVehicle && (
                  <Check className="size-2.5 stroke-[3]" aria-hidden="true" />
                )}
              </span>
              <div>
                <div className="text-xs leading-snug font-bold text-primary">
                  Same Vehicle for All Transfers
                </div>
                <p className="mt-0.5 text-xs leading-snug font-normal text-muted-foreground">
                  Use one consistent private vehicle across all legs of your
                  journey
                </p>
              </div>
            </ToggleGroupItem>

            <ToggleGroupItem
              value="custom"
              className={cn(
                "group flex h-auto w-full items-start justify-start gap-3 rounded-xl border p-3.5 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
                !useSameVehicle
                  ? "border-primary bg-secondary ring-1 ring-primary aria-pressed:bg-secondary"
                  : "border-border bg-background hover:border-gold-border hover:bg-secondary/50"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                  !useSameVehicle
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background group-hover:border-gold-border"
                )}
              >
                {!useSameVehicle && (
                  <Check className="size-2.5 stroke-[3]" aria-hidden="true" />
                )}
              </span>
              <div>
                <div className="text-xs leading-snug font-bold text-primary">
                  Customize Vehicle Per Leg
                </div>
                <p className="mt-0.5 text-xs leading-snug font-normal text-muted-foreground">
                  Choose different vehicles, shared bus, or Haramain High-Speed
                  Rail per leg
                </p>
              </div>
            </ToggleGroupItem>
          </ToggleGroup>

          {/* Point-to-Point Sector Route Selector Grid in transport_only mode */}
          {presetMode === "transport_only" && (
            <div className="mt-5 flex flex-col gap-4 rounded-xl border border-border bg-secondary/60 p-4">
              <div>
                <h4 className="text-xs leading-snug font-bold text-primary">
                  Point-to-Point Sector Route Selector
                </h4>
                <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
                  Select which transfer sectors to include in your customized
                  Saudi transit package:
                </p>
              </div>

              {[
                {
                  title: "Airport Pickup & Drop-Off Transfers",
                  sectors: airportSectors,
                },
                {
                  title: "Intercity Makkah ↔ Madinah Transfers",
                  sectors: intercitySectors,
                },
                {
                  title: "Ziyarat & Rail Station Transfers",
                  sectors: ziyaratRailSectors,
                },
              ].map((group) => {
                if (group.sectors.length === 0) return null
                return (
                  <div key={group.title} className="flex flex-col gap-2">
                    <p className="flex items-center gap-1.5 text-xs leading-snug font-bold text-primary">
                      <span
                        className="size-1.5 rounded-full bg-gold"
                        aria-hidden="true"
                      />
                      <span>{group.title}</span>
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                      {group.sectors.map((sec) => {
                        const seg = segments.find(
                          (s) =>
                            s.sectorId === sec.id || s.sectorId === sec.code
                        )
                        const isEnabled = seg?.enabled ?? false
                        return (
                          <label
                            key={sec.id}
                            className={cn(
                              "flex cursor-pointer items-start gap-2.5 rounded-xl border bg-background p-3 text-left transition-colors focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none",
                              isEnabled
                                ? "border-primary bg-secondary/40"
                                : "border-border hover:border-gold-border"
                            )}
                          >
                            <Checkbox
                              checked={isEnabled}
                              onCheckedChange={() =>
                                toggleTransportSector(sec.id)
                              }
                              className="mt-0.5"
                            />
                            <div className="min-w-0">
                              <span className="block text-xs leading-snug font-bold text-primary">
                                {sec.label}
                              </span>
                              <span className="mt-0.5 block text-xs leading-snug text-muted-foreground tabular-nums">
                                {sec.approxDistanceKm ?? 80} km,{" "}
                                {sec.approxDurationMinutes ?? 60} mins
                              </span>
                            </div>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* CARD 2: Select Your Preferred Vehicle (when useSameVehicle) */}
      {useSameVehicle && (
        <Card className="w-full rounded-2xl border border-border py-0 ring-0">
          <CardHeader className="flex flex-col justify-between gap-2.5 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
            <div>
              <CardTitle>
                <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-primary sm:text-base">
                  <Sparkles
                    className="size-4 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>Select Your Preferred Vehicle Fleet</span>
                </h3>
              </CardTitle>
              <CardDescription className="text-xs leading-snug">
                This vehicle fleet will be assigned to all private transport
                legs of your journey
              </CardDescription>
            </div>
            {selectedGlobalVehicle ? (
              <Badge
                variant="outline"
                className="self-start border-border bg-secondary px-3 py-1 text-xs font-semibold text-primary sm:self-auto"
              >
                Selected: <strong>{selectedGlobalVehicle.name}</strong>
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="self-start border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground sm:self-auto"
              >
                Not selected yet
              </Badge>
            )}
          </CardHeader>

          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            <ToggleGroup
              multiple={false}
              value={selectedGlobalVehicle ? [selectedGlobalVehicle.id] : []}
              onValueChange={(vals) => {
                const next = vals[0]
                if (next) setGlobalVehicleId(next)
              }}
              className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {roadVehicles.map((v) => {
                const isSelected = Boolean(
                  selectedGlobalVehicle && v.id === selectedGlobalVehicle.id
                )
                const fitsAll = bedAndSeatCount <= v.seatCapacity
                const requiredQty = Math.max(
                  1,
                  Math.ceil(bedAndSeatCount / v.seatCapacity)
                )
                const categoryLabel =
                  CATEGORY_LABELS[v.category] ?? v.category.toUpperCase()
                const vehicleImageUrl = resolvePublicVehicleImageUrl(v)

                return (
                  <ToggleGroupItem
                    key={v.id}
                    value={v.id}
                    className={cn(
                      "group relative flex h-auto w-full flex-col items-stretch justify-between overflow-hidden rounded-xl border p-0 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
                      isSelected
                        ? "border-primary bg-secondary ring-1 ring-primary aria-pressed:bg-secondary"
                        : "border-border bg-background hover:border-gold-border hover:bg-secondary/50"
                    )}
                  >
                    {/* Top Vehicle Photo */}
                    <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-secondary">
                      <Image
                        src={vehicleImageUrl}
                        alt={v.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 280px"
                        unoptimized={!vehicleImageUrl.startsWith("/")}
                        className="object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-3.5">
                      {/* Top Row: Name + Category Pill + Radio/Check */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs leading-snug font-bold text-primary sm:text-sm">
                              {v.name}
                            </span>
                            <Badge
                              variant="outline"
                              className="border-border bg-secondary px-2 py-0.5 text-xs font-bold text-gold-text"
                            >
                              {categoryLabel}
                            </Badge>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                            isSelected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background group-hover:border-gold-border"
                          )}
                        >
                          {isSelected && (
                            <Check
                              className="size-3 stroke-[3]"
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </div>

                      {/* Middle Row: Capacity Badges */}
                      <div className="my-2.5 flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Users
                            className="size-3.5 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="font-bold text-foreground">
                              {v.seatCapacity}
                            </strong>{" "}
                            Seats
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Luggage
                            className="size-3.5 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="font-bold text-foreground">
                              {v.luggageCapacity}
                            </strong>{" "}
                            Bags
                          </span>
                        </span>
                      </div>

                      {/* Bottom Row: Group Fit Indicator */}
                      <div>
                        {fitsAll ? (
                          <Badge className="rounded-md border border-status-success-border bg-status-success-bg px-2 py-1 text-xs font-semibold text-status-success">
                            <Check
                              className="size-3 text-status-success"
                              aria-hidden="true"
                            />
                            <span>
                              Fits all {bedAndSeatCount} pilgrims (1 Vehicle)
                            </span>
                          </Badge>
                        ) : (
                          <Badge className="rounded-md border border-status-warning-border bg-status-warning-bg px-2 py-1 text-xs font-bold text-status-warning">
                            <AlertTriangle
                              className="size-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              Requires {requiredQty} &times; Vehicles for{" "}
                              {bedAndSeatCount} pilgrims
                            </span>
                          </Badge>
                        )}
                      </div>
                    </div>
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>

            {selectedGlobalVehicle &&
              bedAndSeatCount > selectedGlobalVehicle.seatCapacity && (
                <div className="mt-4 border-t border-border pt-3">
                  <VehicleCapacityPill
                    bedAndSeatCount={bedAndSeatCount}
                    vehicle={selectedGlobalVehicle}
                    allVehicles={roadVehicles}
                    onSelectVehicle={(id) => setGlobalVehicleId(id)}
                  />
                </div>
              )}
          </CardContent>
        </Card>
      )}

      {/* CARD 3: Your Transfer Schedule & Pickup Times Card */}
      <Card className="w-full rounded-2xl border border-border py-0 ring-0">
        <CardHeader className="flex flex-col justify-between gap-2.5 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
          <div>
            <CardTitle>
              <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-primary sm:text-base">
                <Route className="size-4 text-gold-text" aria-hidden="true" />
                <span>Transfer Legs &amp; Pickup Schedule</span>
              </h3>
            </CardTitle>
            <CardDescription className="text-xs leading-snug">
              Confirm pickup times and route options for each leg of your
              journey
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="self-start border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground tabular-nums sm:self-auto"
          >
            {activeSegments.length} Leg
            {activeSegments.length === 1 ? "" : "s"} Scheduled
          </Badge>
        </CardHeader>

        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          {activeSegments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-secondary p-6 text-center">
              <Car
                className="mx-auto mb-2 size-8 text-gold-text opacity-60"
                aria-hidden="true"
              />
              <p className="text-xs leading-snug font-semibold text-primary">
                No route sectors selected yet
              </p>
              <p className="mt-1 text-xs leading-snug text-muted-foreground">
                Select one or more transfer sectors from the route selector
                above to schedule pickup times.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {activeSegments.map((segment) => {
                const sector = transportSectors.find(
                  (s) =>
                    s.id === segment.sectorId || s.code === segment.sectorId
                )
                return (
                  <SegmentCard
                    key={segment.segmentOrder}
                    segment={segment}
                    sector={sector}
                    vehicles={vehicles}
                    bedAndSeatCount={bedAndSeatCount}
                    useSameVehicle={useSameVehicle}
                    presetMode={presetMode}
                    hasStationTransfers={hasStationTransfers}
                    onToggleStationTransfers={() =>
                      toggleTrainStationTransfers(
                        segment.segmentOrder,
                        segment.scheduledDate ?? ""
                      )
                    }
                    onUpdate={(updates) =>
                      updateSegment(segment.segmentOrder, updates)
                    }
                    onSwitchRoute={switchIntercityRoute}
                    onEnableCustomPerLeg={() => setUseSameVehicle(false)}
                  />
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
