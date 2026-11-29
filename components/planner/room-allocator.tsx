"use client"

import React, { useMemo } from "react"
import { BedDouble, Info, Sparkles, Users2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { calculatePrivateRoomSplits } from "@/lib/domain/room-splitter"
import { cn } from "@/lib/utils"
import { usePlanner, type PlannerHotelItem } from "./planner-context"

interface RoomAllocatorProps {
  hotel?: PlannerHotelItem
  roomCategory: "shared" | "private"
  sharedRoomType?: "sharing" | "double" | "triple" | "quad"
  privateRoomAllocation: { double: number; triple: number; quad: number }
  bedAndSeatCount: number
  onCategoryChange: (category: "shared" | "private") => void
  onSharedRoomTypeChange?: (
    type: "sharing" | "double" | "triple" | "quad"
  ) => void
  onPrivateAllocationChange: (alloc: {
    double: number
    triple: number
    quad: number
  }) => void
}

function formatRoomSplitLabel(opt: {
  double: number
  triple: number
  quad: number
}): string {
  const parts: string[] = []
  if (opt.quad > 0) parts.push(`${opt.quad} Quad${opt.quad > 1 ? "s" : ""}`)
  if (opt.triple > 0)
    parts.push(`${opt.triple} Triple${opt.triple > 1 ? "s" : ""}`)
  if (opt.double > 0)
    parts.push(`${opt.double} Double${opt.double > 1 ? "s" : ""}`)
  return parts.join(" + ") || "1 Private Room"
}

export function RoomAllocator({
  hotel,
  roomCategory,
  privateRoomAllocation,
  bedAndSeatCount,
  onCategoryChange,
  onSharedRoomTypeChange,
  onPrivateAllocationChange,
}: RoomAllocatorProps) {
  const { travellers } = usePlanner()
  const allowsShared = hotel?.allowsSharedRooms ?? true
  const allowsPrivate = hotel?.allowsPrivateRooms ?? true

  const splits = useMemo(
    () =>
      calculatePrivateRoomSplits(
        bedAndSeatCount,
        hotel?.availableRoomTypes as
          | Array<"double" | "triple" | "quad">
          | undefined
      ),
    [bedAndSeatCount, hotel?.availableRoomTypes]
  )

  const isCurrentSplit = (opt: {
    double: number
    triple: number
    quad: number
  }) => {
    return (
      privateRoomAllocation.double === opt.double &&
      privateRoomAllocation.triple === opt.triple &&
      privateRoomAllocation.quad === opt.quad
    )
  }

  const allSplitOptions = [
    {
      key: "primary",
      alloc: splits.primaryAllocation,
      isRecommended: true,
    },
    ...splits.validAlternatives.map((alt, idx) => ({
      key: `alt-${idx}`,
      alloc: alt,
      isRecommended: false,
    })),
  ]

  const activeSplitKey =
    allSplitOptions.find((opt) => isCurrentSplit(opt.alloc))?.key ?? "primary"

  return (
    <div className="w-full rounded-xl border border-border bg-secondary/50 p-4">
      <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <BedDouble className="size-4 text-gold-text" aria-hidden="true" />
          <span>Room Type Selection</span>
        </span>

        <ToggleGroup
          multiple={false}
          value={[roomCategory]}
          onValueChange={(vals) => {
            const next = vals[0]
            if (next === "private" && allowsPrivate) {
              onCategoryChange("private")
            } else if (next === "shared" && allowsShared) {
              onCategoryChange("shared")
              onSharedRoomTypeChange?.("sharing")
            }
          }}
          className="self-start sm:self-auto"
        >
          {allowsPrivate && (
            <ToggleGroupItem
              value="private"
              className={cn(
                "gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors motion-reduce:transition-none",
                roomCategory === "private"
                  ? "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover hover:text-primary-foreground aria-pressed:bg-primary"
                  : "border border-border bg-card text-foreground hover:bg-muted"
              )}
            >
              <BedDouble className="size-3.5" aria-hidden="true" />
              <span>Private Rooms</span>
            </ToggleGroupItem>
          )}
          {allowsShared && (
            <ToggleGroupItem
              value="shared"
              className={cn(
                "gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors motion-reduce:transition-none",
                roomCategory === "shared"
                  ? "bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover hover:text-primary-foreground aria-pressed:bg-primary"
                  : "border border-border bg-card text-foreground hover:bg-muted"
              )}
            >
              <Users2 className="size-3.5" aria-hidden="true" />
              <span>Shared Room Beds</span>
            </ToggleGroupItem>
          )}
        </ToggleGroup>
      </div>

      {roomCategory === "shared" && allowsShared ? (
        <div className="rounded-xl border border-gold-border/60 bg-card p-4 shadow-2xs">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Users2 className="size-4 text-primary" aria-hidden="true" />
                <h4 className="text-xs font-bold text-primary tabular-nums sm:text-sm">
                  {bedAndSeatCount} Shared Bed{bedAndSeatCount > 1 ? "s" : ""}{" "}
                  Reserved
                </h4>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Individual beds in separate men&apos;s and women&apos;s shared
                rooms.
              </p>
            </div>

            <Badge
              variant="outline"
              className="shrink-0 self-start border-gold-border bg-secondary px-3 py-1 text-xs font-bold text-gold-text sm:self-auto"
            >
              <Sparkles className="size-3 text-gold-text" aria-hidden="true" />
              <span>{LIVE_RATE_CONFIRMATION_LABEL}</span>
            </Badge>
          </div>

          {(travellers.children > 0 || travellers.infants > 0) && (
            <Alert className="mt-3 rounded-lg border-border bg-secondary p-2.5">
              <Info className="size-4 text-gold-text" aria-hidden="true" />
              <AlertTitle className="text-xs font-bold text-gold-text">
                Note for Families
              </AlertTitle>
              <AlertDescription className="text-xs leading-relaxed text-gold-text">
                You are travelling with{" "}
                {travellers.children > 0
                  ? `${travellers.children} child(ren)`
                  : ""}
                {travellers.children > 0 && travellers.infants > 0
                  ? " and "
                  : ""}
                {travellers.infants > 0
                  ? `${travellers.infants} infant(s)`
                  : ""}
                . For comfort and family privacy together,{" "}
                <strong>Private Rooms</strong> are strongly recommended.
              </AlertDescription>
            </Alert>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Intelligent room allocation for{" "}
            <strong className="text-foreground tabular-nums">
              {bedAndSeatCount} passenger{bedAndSeatCount > 1 ? "s" : ""}
            </strong>{" "}
            (Quad, Triple &amp; Double combinations):
          </p>

          <ToggleGroup
            multiple={false}
            value={[activeSplitKey]}
            onValueChange={(vals) => {
              const selectedKey = vals[0]
              const found = allSplitOptions.find((o) => o.key === selectedKey)
              if (found) {
                onPrivateAllocationChange({
                  double: found.alloc.double,
                  triple: found.alloc.triple,
                  quad: found.alloc.quad,
                })
              }
            }}
            className="flex flex-wrap items-center gap-2 pt-1"
          >
            {allSplitOptions.map((opt) => {
              const isSelected = isCurrentSplit(opt.alloc)
              return (
                <ToggleGroupItem
                  key={opt.key}
                  value={opt.key}
                  className={cn(
                    "h-auto gap-2 rounded-xl border px-3.5 py-2 text-left transition-colors active:opacity-95 motion-reduce:transition-none",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover hover:text-primary-foreground aria-pressed:bg-primary"
                      : "border-border bg-card text-foreground hover:border-gold-border"
                  )}
                >
                  <span className="text-xs font-semibold tabular-nums">
                    {formatRoomSplitLabel(opt.alloc)}
                  </span>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                      opt.isRecommended
                        ? isSelected
                          ? "bg-gold text-gold-foreground"
                          : "bg-status-success-bg text-status-success"
                        : isSelected
                          ? "bg-secondary text-primary"
                          : "bg-muted text-muted-foreground"
                    )}
                  >
                    {opt.isRecommended ? "Recommended" : "Alternative"} (
                    {opt.alloc.totalRooms} Room
                    {opt.alloc.totalRooms > 1 ? "s" : ""})
                  </Badge>
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>
        </div>
      )}
    </div>
  )
}
