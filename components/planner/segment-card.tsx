"use client"

import React from "react"
import {
  Clock,
  Route,
  Car,
  UserCheck,
  Users,
  Lock,
  Sparkles,
  Check,
  Calendar,
} from "lucide-react"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { FieldLabel } from "@/components/ui/field"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getTodayPktIso } from "@/components/public/public-utils"
import { cn } from "@/lib/utils"
import {
  type PlannerTransportSectorItem,
  type PlannerVehicleItem,
  type TransportSegmentConfig,
} from "./planner-context"
import { PlannerDatePicker, formatDisplayDate } from "./planner-date-picker"
import { VehicleCapacityPill } from "./vehicle-capacity-pill"

interface SegmentCardProps {
  segment: TransportSegmentConfig
  sector: PlannerTransportSectorItem | undefined
  vehicles: PlannerVehicleItem[]
  bedAndSeatCount: number
  useSameVehicle: boolean
  presetMode?: string
  onUpdate: (updates: Partial<TransportSegmentConfig>) => void
  onSwitchRoute?: (segmentOrder: number, newSectorCode: string) => void
  hasStationTransfers?: boolean
  onToggleStationTransfers?: () => void
  onEnableCustomPerLeg?: () => void
}

const PICKUP_TIMES = [
  "00:00",
  "01:00",
  "02:00",
  "03:00",
  "04:00",
  "05:00",
  "06:00",
  "07:00",
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
  "22:00",
  "22:30",
  "23:00",
  "23:30",
]

function formatPickupTime(time: string): string {
  const [hStr, mStr] = time.split(":")
  if (!hStr || !mStr) return time
  const h = parseInt(hStr, 10)
  const ampm = h >= 12 ? "PM" : "AM"
  const h12 = h % 12 === 0 ? 12 : h % 12
  const paddedH12 = h12 < 10 ? `0${h12}` : `${h12}`
  return `${paddedH12}:${mStr} ${ampm}`
}

export function SegmentCard({
  segment,
  sector,
  vehicles,
  bedAndSeatCount,
  useSameVehicle,
  presetMode,
  onUpdate,
  onSwitchRoute,
  hasStationTransfers = false,
  onToggleStationTransfers,
  onEnableCustomPerLeg,
}: SegmentCardProps) {
  if (!sector) return null

  const todayPktIso = getTodayPktIso()
  const isItineraryMode = presetMode !== "transport_only"
  const canShareSector = Boolean(
    sector.isSharedBusEligible || sector.supportsTrain
  )
  const isPrivate = !canShareSector || segment.serviceType === "private"

  const availableVehicles = vehicles.filter((v) => {
    if (isPrivate) {
      return (
        v.category !== "train" &&
        v.bookingMode !== "shared_only" &&
        (v.isActive === undefined || v.isActive)
      )
    }
    if (v.category === "train") {
      return sector.supportsTrain && (v.isActive === undefined || v.isActive)
    }
    return (
      v.bookingMode !== "private_only" &&
      (v.isActive === undefined || v.isActive)
    )
  })

  const effectiveVehicles =
    availableVehicles.length > 0 ? availableVehicles : vehicles

  const selectedVehicle = segment.vehicleId
    ? effectiveVehicles.find((v) => v.id === segment.vehicleId)
    : undefined

  const isBadrRoute = sector.code === "MAK_BADR_MED"
  const isStandardMakMed = sector.code === "MAK_MED"

  return (
    <Card className="rounded-xl border border-border py-0 ring-0 transition-colors hover:border-gold-border motion-reduce:transition-none">
      <CardContent className="p-4">
        {/* 1. Card Top Header */}
        <div className="flex flex-col gap-2.5 border-b border-border pb-3">
          {/* Main Title Row: Leg Badge + Title + Service Mode */}
          <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Badge className="shrink-0 rounded-lg bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground tabular-nums">
                Leg {segment.segmentOrder}
              </Badge>
              <h4 className="truncate text-sm leading-snug font-bold text-primary sm:text-base sm:whitespace-normal">
                {sector.label}
              </h4>
            </div>

            {/* Service Mode Selector / Pill */}
            {canShareSector ? (
              <ToggleGroup
                multiple={false}
                value={[isPrivate ? "private" : "shared"]}
                onValueChange={(vals) => {
                  const next = vals[0]
                  if (next === "private") {
                    const validVehicles = vehicles.filter(
                      (v) =>
                        v.category !== "train" &&
                        v.bookingMode !== "shared_only" &&
                        (v.isActive === undefined || v.isActive)
                    )
                    const keepsCurrent = validVehicles.some(
                      (v) => v.id === segment.vehicleId
                    )
                    onUpdate({
                      serviceType: "private",
                      vehicleId: keepsCurrent ? segment.vehicleId : "",
                      pickupTime: segment.pickupTime || "10:00",
                    })
                  } else if (next === "shared") {
                    const validVehicles = vehicles.filter((v) => {
                      if (v.category === "train") {
                        return (
                          sector.supportsTrain &&
                          (v.isActive === undefined || v.isActive)
                        )
                      }
                      return (
                        v.bookingMode !== "private_only" &&
                        (v.isActive === undefined || v.isActive)
                      )
                    })
                    const keepsCurrent = validVehicles.some(
                      (v) => v.id === segment.vehicleId
                    )
                    onUpdate({
                      serviceType: "shared",
                      vehicleId: keepsCurrent ? segment.vehicleId : "",
                      pickupTime: "",
                    })
                  }
                }}
                className="shrink-0 self-start rounded-lg border border-border bg-secondary p-1 sm:self-auto"
              >
                <ToggleGroupItem
                  value="private"
                  size="sm"
                  className={cn(
                    "gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none",
                    isPrivate
                      ? "bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground aria-pressed:bg-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <UserCheck className="size-3.5" aria-hidden="true" />
                  <span>Private</span>
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="shared"
                  size="sm"
                  className={cn(
                    "gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none",
                    !isPrivate
                      ? "bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground aria-pressed:bg-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Users className="size-3.5" aria-hidden="true" />
                  <span>Shared</span>
                </ToggleGroupItem>
              </ToggleGroup>
            ) : (
              <Badge
                variant="outline"
                className="shrink-0 self-start border-border bg-secondary px-2.5 py-1 text-xs font-semibold text-gold-text sm:self-auto"
              >
                <Lock className="size-3 text-gold-text" aria-hidden="true" />
                <span>Private Only</span>
              </Badge>
            )}
          </div>

          {/* Metadata Pills Row */}
          <div className="flex flex-wrap items-center gap-2">
            {isItineraryMode && segment.scheduledDate && (
              <Badge
                variant="outline"
                className="rounded-md border-border bg-secondary px-2.5 py-1 text-xs font-medium text-foreground"
              >
                <Calendar
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
                <span>
                  Transit Date:{" "}
                  <strong className="font-bold text-primary tabular-nums">
                    {formatDisplayDate(segment.scheduledDate)}
                  </strong>
                </span>
              </Badge>
            )}

            <Badge
              variant="outline"
              className="rounded-md border-border bg-secondary px-2.5 py-1 text-xs font-normal text-muted-foreground tabular-nums"
            >
              <Route className="size-3.5 text-gold-text" aria-hidden="true" />
              <span>
                {sector.approxDistanceKm ?? 80} km, ~
                {sector.approxDurationMinutes ?? 60} mins
              </span>
            </Badge>

            {sector.supportsTrain && (
              <Badge
                variant="outline"
                className="rounded-md border-gold-border bg-secondary px-2 py-1 text-xs font-semibold text-gold-text"
              >
                <Sparkles
                  className="size-3 text-gold-text"
                  aria-hidden="true"
                />
                <span>Haramain High-Speed Rail Eligible</span>
              </Badge>
            )}
          </div>
        </div>

        {/* 2. Optional Intercity Route Upgrade Callout (MAK_MED / MAK_BADR_MED) */}
        {isStandardMakMed && onSwitchRoute && (
          <Alert className="my-3 rounded-xl border-gold-border/50 bg-secondary p-3 pr-3 sm:pr-48">
            <Sparkles className="size-4 text-gold-text" aria-hidden="true" />
            <AlertDescription className="text-xs leading-snug">
              <span className="font-bold text-primary">
                Historical Ziyarat Detour Available:
              </span>{" "}
              <span className="text-muted-foreground">
                Route via sacred Badr Battlefield (+2 hours, historical
                landmarks).
              </span>
            </AlertDescription>
            <AlertAction className="static mt-2 sm:absolute sm:top-2.5 sm:right-3 sm:mt-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onSwitchRoute(segment.segmentOrder, "MAK_BADR_MED")
                }
                className="border-gold-border bg-card text-xs font-bold whitespace-nowrap text-gold-text hover:bg-muted"
              >
                <Sparkles
                  className="size-3 text-gold-text"
                  aria-hidden="true"
                />
                <span>Via Badr Detour</span>
              </Button>
            </AlertAction>
          </Alert>
        )}

        {isBadrRoute && onSwitchRoute && (
          <Alert className="my-3 rounded-xl border-primary/30 bg-primary/5 p-3 pr-3 sm:pr-48">
            <Check className="size-4 text-primary" aria-hidden="true" />
            <AlertDescription className="text-xs leading-snug">
              <span className="font-bold text-primary">
                Badr Battlefield Detour Selected:
              </span>{" "}
              <span className="text-muted-foreground">
                Transfer includes guided stop at historical Badr landmarks.
              </span>
            </AlertDescription>
            <AlertAction className="static mt-2 sm:absolute sm:top-2.5 sm:right-3 sm:mt-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onSwitchRoute(segment.segmentOrder, "MAK_MED")}
                className="border-border bg-card text-xs font-semibold whitespace-nowrap text-foreground hover:bg-secondary"
              >
                Switch to Direct Highway
              </Button>
            </AlertAction>
          </Alert>
        )}

        {/* 3. Bottom Controls Grid */}
        {useSameVehicle && isPrivate && isItineraryMode ? (
          /* Case A: Global Vehicle is Active & Private Transport & Itinerary Mode */
          <div className="mt-3 grid grid-cols-1 items-center gap-4 pt-3 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                Assigned Vehicle Fleet
              </span>
              <div className="flex items-center justify-between rounded-lg border border-border bg-secondary px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <Car
                    className="size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      "truncate font-bold",
                      selectedVehicle ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    {selectedVehicle?.name ?? "Not selected yet"}
                  </span>
                  {selectedVehicle && (
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      ({selectedVehicle.seatCapacity} Seats,{" "}
                      {selectedVehicle.luggageCapacity} Bags)
                    </span>
                  )}
                </div>
                {onEnableCustomPerLeg && (
                  <Button
                    type="button"
                    variant="link"
                    size="xs"
                    onClick={onEnableCustomPerLeg}
                    className="ml-2 h-auto p-0 text-xs font-bold whitespace-nowrap text-gold-text hover:text-primary"
                  >
                    Change per leg
                  </Button>
                )}
              </div>
            </div>

            <div>
              <FieldLabel
                htmlFor={`pickup-select-${segment.segmentOrder}`}
                className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-muted-foreground"
              >
                <Clock className="size-3 text-gold-text" aria-hidden="true" />
                <span>Pickup Time</span>
              </FieldLabel>
              <NativeSelect
                id={`pickup-select-${segment.segmentOrder}`}
                value={segment.pickupTime || "10:00"}
                onChange={(e) => onUpdate({ pickupTime: e.target.value })}
                className="w-full *:data-[slot=native-select]:h-9 *:data-[slot=native-select]:bg-card *:data-[slot=native-select]:text-xs *:data-[slot=native-select]:font-semibold *:data-[slot=native-select]:tabular-nums"
              >
                {PICKUP_TIMES.map((time) => (
                  <NativeSelectOption key={time} value={time}>
                    {formatPickupTime(time)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
          </div>
        ) : !isItineraryMode ? (
          /* Case B (transport_only Mode): 3-Column Grid including PKT-anchored Date Picker */
          <div className="mt-3 grid grid-cols-1 items-start gap-4 pt-3 md:grid-cols-3">
            <div>
              <PlannerDatePicker
                id={`transit-date-${segment.segmentOrder}`}
                label="Transit Date"
                value={segment.scheduledDate ?? ""}
                minDate={todayPktIso}
                onChange={(date) => onUpdate({ scheduledDate: date })}
              />
            </div>

            <div>
              <FieldLabel
                htmlFor={`vehicle-select-${segment.segmentOrder}`}
                className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-muted-foreground"
              >
                <Car className="size-3 text-gold-text" aria-hidden="true" />
                <span>
                  {isPrivate
                    ? "Transit Vehicle Fleet"
                    : "Transit Rail / Bus Service"}
                </span>
              </FieldLabel>
              <NativeSelect
                id={`vehicle-select-${segment.segmentOrder}`}
                value={segment.vehicleId}
                onChange={(e) => onUpdate({ vehicleId: e.target.value })}
                className="w-full *:data-[slot=native-select]:h-9 *:data-[slot=native-select]:bg-card *:data-[slot=native-select]:text-xs *:data-[slot=native-select]:font-medium"
              >
                <NativeSelectOption value="" disabled>
                  {isPrivate ? "Select a vehicle..." : "Select rail or bus..."}
                </NativeSelectOption>
                {effectiveVehicles.map((v) => (
                  <NativeSelectOption key={v.id} value={v.id}>
                    {v.name} ({v.seatCapacity} Seats, {v.luggageCapacity} Bags)
                  </NativeSelectOption>
                ))}
              </NativeSelect>

              {isPrivate && (
                <VehicleCapacityPill
                  bedAndSeatCount={bedAndSeatCount}
                  vehicle={selectedVehicle}
                  allVehicles={vehicles}
                  onSelectVehicle={(id) => onUpdate({ vehicleId: id })}
                />
              )}
            </div>

            <div>
              <FieldLabel
                htmlFor={`pickup-select-${segment.segmentOrder}`}
                className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-muted-foreground"
              >
                <Clock className="size-3 text-gold-text" aria-hidden="true" />
                <span>Pickup Schedule</span>
              </FieldLabel>

              {isPrivate ? (
                <NativeSelect
                  id={`pickup-select-${segment.segmentOrder}`}
                  value={segment.pickupTime || "10:00"}
                  onChange={(e) => onUpdate({ pickupTime: e.target.value })}
                  className="w-full *:data-[slot=native-select]:h-9 *:data-[slot=native-select]:bg-card *:data-[slot=native-select]:text-xs *:data-[slot=native-select]:font-semibold *:data-[slot=native-select]:tabular-nums"
                >
                  {PICKUP_TIMES.map((time) => (
                    <NativeSelectOption key={time} value={time}>
                      {formatPickupTime(time)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary p-2.5 text-xs text-muted-foreground">
                  <Lock
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Fixed Schedule:</strong> Departure schedule assigned
                    by station operator.
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Case C (Per-Leg Customization / Shared Service in Itinerary Mode): 2 Spacious Columns */
          <div className="mt-3 grid grid-cols-1 items-start gap-4 pt-3 sm:grid-cols-2">
            <div>
              <FieldLabel
                htmlFor={`vehicle-select-${segment.segmentOrder}`}
                className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-muted-foreground"
              >
                <Car className="size-3 text-gold-text" aria-hidden="true" />
                <span>
                  {isPrivate
                    ? "Transit Vehicle Fleet"
                    : "Transit Rail / Bus Service"}
                </span>
              </FieldLabel>
              <NativeSelect
                id={`vehicle-select-${segment.segmentOrder}`}
                value={segment.vehicleId}
                onChange={(e) => onUpdate({ vehicleId: e.target.value })}
                className="w-full *:data-[slot=native-select]:h-9 *:data-[slot=native-select]:bg-card *:data-[slot=native-select]:text-xs *:data-[slot=native-select]:font-medium"
              >
                <NativeSelectOption value="" disabled>
                  {isPrivate ? "Select a vehicle..." : "Select rail or bus..."}
                </NativeSelectOption>
                {effectiveVehicles.map((v) => (
                  <NativeSelectOption key={v.id} value={v.id}>
                    {v.name} ({v.seatCapacity} Seats, {v.luggageCapacity} Bags)
                  </NativeSelectOption>
                ))}
              </NativeSelect>

              {isPrivate && (
                <VehicleCapacityPill
                  bedAndSeatCount={bedAndSeatCount}
                  vehicle={selectedVehicle}
                  allVehicles={vehicles}
                  onSelectVehicle={(id) => onUpdate({ vehicleId: id })}
                />
              )}
            </div>

            <div>
              <FieldLabel
                htmlFor={`pickup-select-${segment.segmentOrder}`}
                className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-muted-foreground"
              >
                <Clock className="size-3 text-gold-text" aria-hidden="true" />
                <span>Pickup Schedule</span>
              </FieldLabel>

              {isPrivate ? (
                <NativeSelect
                  id={`pickup-select-${segment.segmentOrder}`}
                  value={segment.pickupTime || "10:00"}
                  onChange={(e) => onUpdate({ pickupTime: e.target.value })}
                  className="w-full *:data-[slot=native-select]:h-9 *:data-[slot=native-select]:bg-card *:data-[slot=native-select]:text-xs *:data-[slot=native-select]:font-semibold *:data-[slot=native-select]:tabular-nums"
                >
                  {PICKUP_TIMES.map((time) => (
                    <NativeSelectOption key={time} value={time}>
                      {formatPickupTime(time)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary p-2.5 text-xs text-muted-foreground">
                  <Lock
                    className="size-3.5 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Fixed Schedule:</strong> Departure schedule assigned
                    by station operator.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Haramain Rail Station Transfers Callout */}
        {selectedVehicle?.category === "train" && (
          <Alert className="mt-4 rounded-xl border-gold-border/50 bg-secondary p-3.5 pr-3 sm:pr-52">
            <Sparkles className="size-4 text-gold-text" aria-hidden="true" />
            <AlertDescription className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-primary">
                <span>Haramain High-Speed Rail Station Connection</span>
                <Badge
                  variant="secondary"
                  className="bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary"
                >
                  {hasStationTransfers
                    ? "Station Transfers Active"
                    : "Station Transfers Not Added"}
                </Badge>
              </div>
              <p className="max-w-xl text-xs leading-snug text-muted-foreground">
                The Haramain High-Speed Rail drops passengers at Makkah
                Rusaifah Station and Madinah Knowledge Economic City Station.
                {hasStationTransfers
                  ? " Private hotel and station road transfers (Makkah & Madinah) are included in your itinerary."
                  : " Add dedicated private hotel and station road transfers to complete your transfers directly."}
              </p>
            </AlertDescription>
            {onToggleStationTransfers && (
              <AlertAction className="static mt-2 sm:absolute sm:top-3.5 sm:right-3.5 sm:mt-0">
                <Button
                  type="button"
                  size="sm"
                  variant={hasStationTransfers ? "outline" : "default"}
                  onClick={onToggleStationTransfers}
                  className="whitespace-nowrap"
                >
                  {hasStationTransfers ? (
                    <>
                      <Check
                        className="size-3.5 text-status-success"
                        aria-hidden="true"
                      />
                      <span>Remove Transfers</span>
                    </>
                  ) : (
                    <>
                      <Sparkles
                        className="size-3.5 text-gold"
                        aria-hidden="true"
                      />
                      <span>+ Station Transfers</span>
                    </>
                  )}
                </Button>
              </AlertAction>
            )}
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
