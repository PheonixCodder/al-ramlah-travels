"use client"

import React, { useState, useMemo, useRef } from "react"
import { format } from "date-fns"
import {
  Building2,
  Calendar,
  BedDouble,
  Check,
  ArrowRight,
  ArrowLeft,
  UtensilsCrossed,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatHotelDisplayName } from "@/lib/umrah/display-formatters"
import { cn } from "@/lib/utils"
import { usePlanner } from "./planner-context"
import { parseLocalIsoDate } from "./planner-date-picker"
import { HotelCard } from "./hotel-card"
import { RoomAllocator } from "./room-allocator"

function formatShortDateRange(checkIn: string, checkOut: string): string {
  if (!checkIn || !checkOut) return ""
  try {
    const d1 = parseLocalIsoDate(checkIn)
    const d2 = parseLocalIsoDate(checkOut)
    return `${format(d1, "d MMM")} → ${format(d2, "d MMM")}`
  } catch {
    return `${checkIn} → ${checkOut}`
  }
}

export function HotelSelectionModule() {
  const {
    pillars,
    catalog,
    itinerary,
    travellers,
    updateStay,
  } = usePlanner()

  const hotelsContainerRef = useRef<HTMLDivElement>(null)
  const [activeStayIndex, setActiveStayIndex] = useState<number>(0)
  const [starFilters, setStarFilters] = useState<Record<number, number>>({})

  const handleSelectStayAndScroll = (targetIndex: number) => {
    setActiveStayIndex(targetIndex)
    requestAnimationFrame(() => {
      hotelsContainerRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
    })
  }

  const { stays } = itinerary
  const activeStay = stays[activeStayIndex] ?? stays[0]
  const activeStayCity = activeStay?.city
  const activeStayOrder = activeStay?.stayOrder
  const activeStayStarFilter = activeStay?.starFilter

  const rawStarFilter = activeStayOrder
    ? (starFilters[activeStayOrder] ?? activeStayStarFilter ?? 0)
    : 0

  const allCityHotels = useMemo(() => {
    if (!activeStayCity) return []
    return catalog.hotels.filter((h) => h.city === activeStayCity)
  }, [catalog.hotels, activeStayCity])

  const starCounts = useMemo(() => {
    return {
      0: allCityHotels.length,
      5: allCityHotels.filter((h) => h.starRating === 5).length,
      4: allCityHotels.filter((h) => h.starRating === 4).length,
      3: allCityHotels.filter((h) => h.starRating === 3).length,
      2: allCityHotels.filter((h) => h.starRating === 2).length,
      1: allCityHotels.filter((h) => h.starRating === 1).length,
    }
  }, [allCityHotels])

  const currentStarFilter = useMemo(() => {
    if (
      rawStarFilter > 0 &&
      starCounts[rawStarFilter as keyof typeof starCounts] === 0
    ) {
      return 0
    }
    return rawStarFilter
  }, [rawStarFilter, starCounts])

  if (!pillars.hotels || !activeStay) {
    return null
  }

  const cityHotels = allCityHotels.filter((h) => {
    if (currentStarFilter > 0 && h.starRating !== currentStarFilter) return false
    return true
  })

  const selectedHotel = activeStay.hotelId
    ? catalog.hotels.find((h) => h.id === activeStay.hotelId)
    : undefined

  return (
    <div
      ref={hotelsContainerRef}
      id="haramain-hotels-top"
      className="flex w-full scroll-mt-24 flex-col gap-5"
    >
      {/* 1. Stay Selector & Header Card (Card 1) */}
      <Card className="w-full rounded-2xl border border-border py-0 ring-0">
        <CardHeader className="flex flex-col justify-between gap-2 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
          <div>
            <CardTitle>
              <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-primary sm:text-base">
                <Building2
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>Haramain Hotels</span>
              </h3>
            </CardTitle>
            <CardDescription className="text-xs leading-snug">
              Select your hotel and room type for each city stay
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="self-start border-gold-border bg-secondary px-3 py-1 text-xs font-bold text-gold-text sm:self-auto"
          >
            {stays.length} City {stays.length === 1 ? "Stay" : "Stays"}
          </Badge>
        </CardHeader>

        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          <ToggleGroup
            multiple={false}
            value={[String(activeStayIndex)]}
            onValueChange={(vals) => {
              const next = vals[0]
              if (next !== undefined) {
                setActiveStayIndex(Number(next))
              }
            }}
            className={cn(
              "grid w-full gap-3",
              stays.length === 1
                ? "grid-cols-1"
                : stays.length === 2
                  ? "grid-cols-1 sm:grid-cols-2"
                  : "grid-cols-1 sm:grid-cols-3"
            )}
          >
            {stays.map((stay, idx) => {
              const isActive = idx === activeStayIndex
              const stayHotel = stay.hotelId
                ? catalog.hotels.find((h) => h.id === stay.hotelId)
                : undefined
              const isConfigured = Boolean(stayHotel)
              const cityName =
                stay.city === "makkah" ? "Makkah Hotel" : "Madinah Hotel"
              const roomLabel =
                stay.roomCategory === "private"
                  ? "Private Rooms"
                  : "Shared Beds"
              const mealLabel =
                stay.mealPlan === "breakfast"
                  ? "Breakfast"
                  : stay.mealPlan === "half_board"
                    ? "Half Board"
                    : stay.mealPlan === "full_board"
                      ? "Full Board"
                      : "Room Only"

              return (
                <ToggleGroupItem
                  key={stay.stayOrder}
                  value={String(idx)}
                  className={cn(
                    "group relative flex h-auto w-full flex-col items-stretch justify-between rounded-xl border p-3.5 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 motion-reduce:transition-none",
                    isActive
                      ? "border-primary bg-primary/5 ring-2 ring-primary aria-pressed:bg-primary/5"
                      : "border-border bg-secondary/50 hover:border-gold-border hover:bg-card"
                  )}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <Badge
                        variant={isActive ? "default" : "outline"}
                        className={cn(
                          "rounded-md px-2 py-0.5 text-xs font-bold",
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "border-border bg-card text-primary group-hover:border-gold-border"
                        )}
                      >
                        Stay {stay.stayOrder}
                      </Badge>
                      {isActive ? (
                        <Badge className="bg-primary px-2 py-0.5 text-xs font-bold text-gold">
                          Active
                        </Badge>
                      ) : isConfigured ? (
                        <Badge className="bg-status-success-bg px-2 py-0.5 text-xs font-bold text-status-success">
                          <Check className="size-3 stroke-[3]" aria-hidden="true" />
                          <span>Configured</span>
                        </Badge>
                      ) : null}
                    </div>

                    <span
                      className={cn(
                        "block text-sm leading-snug font-bold tracking-tight transition-colors motion-reduce:transition-none",
                        isActive ? "text-primary" : "text-foreground"
                      )}
                    >
                      {cityName}
                    </span>

                    {/* Read-only schedule pill from Step 1 */}
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-gold-text tabular-nums">
                      <Calendar
                        className="size-3 text-gold-text"
                        aria-hidden="true"
                      />
                      <span>
                        {stay.nights} {stay.nights === 1 ? "Night" : "Nights"}:{" "}
                        {formatShortDateRange(
                          stay.checkInDate,
                          stay.checkOutDate
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Currently selected hotel & room summary */}
                  <div className="mt-3 border-t border-border pt-2.5">
                    <p className="truncate text-xs leading-snug font-semibold text-primary">
                      {stayHotel?.name
                        ? formatHotelDisplayName(stayHotel.name)
                        : "Not selected yet"}
                    </p>
                    <p className="mt-0.5 truncate text-xs leading-snug text-muted-foreground">
                      {roomLabel}, {mealLabel}
                    </p>
                  </div>
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>
        </CardContent>
      </Card>

      {/* 2. Room Type & Capacity Configuration Card (Card 2) */}
      <Card className="w-full rounded-2xl border border-border py-0 ring-0">
        <CardHeader className="flex flex-col justify-between gap-2 border-b border-border px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
          <div>
            <CardTitle>
              <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-primary sm:text-base">
                <BedDouble
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>Room Type &amp; Capacity</span>
              </h3>
            </CardTitle>
            <CardDescription className="text-xs leading-snug">
              Configure room allocation for Stay {activeStay.stayOrder} (
              {activeStay.city === "makkah" ? "Makkah" : "Madinah"})
            </CardDescription>
          </div>

          {selectedHotel ? (
            <Badge
              variant="outline"
              className="self-start border-gold-border/60 bg-secondary px-3 py-1 text-xs font-semibold text-primary sm:self-auto"
            >
              <span className="text-gold-text">For:</span>
              <span className="max-w-[200px] truncate font-bold sm:max-w-[280px]">
                {formatHotelDisplayName(selectedHotel.name)}
              </span>
              {typeof selectedHotel.starRating === "number" &&
                selectedHotel.starRating >= 1 && (
                  <span className="font-bold text-gold-text">
                    ({selectedHotel.starRating}-Star)
                  </span>
                )}
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="self-start border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground sm:self-auto"
            >
              Hotel not selected yet
            </Badge>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-4 px-4 py-4 sm:px-5 sm:py-5">
          <RoomAllocator
            hotel={selectedHotel}
            roomCategory={activeStay.roomCategory}
            sharedRoomType={activeStay.sharedRoomType}
            privateRoomAllocation={activeStay.privateRoomAllocation}
            bedAndSeatCount={travellers.bedAndSeatCount}
            onCategoryChange={(cat) =>
              updateStay(activeStay.stayOrder, { roomCategory: cat })
            }
            onSharedRoomTypeChange={(typ) =>
              updateStay(activeStay.stayOrder, { sharedRoomType: typ })
            }
            onPrivateAllocationChange={(alloc) =>
              updateStay(activeStay.stayOrder, { privateRoomAllocation: alloc })
            }
          />

          {/* Hotel Meal Plan / Dining Selector */}
          <div className="border-t border-border pt-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <UtensilsCrossed
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
                <span>Hotel Dining &amp; Meal Plan</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                Applies to Stay {activeStay.stayOrder} ({activeStay.nights}{" "}
                Nights)
              </span>
            </div>

            <ToggleGroup
              multiple={false}
              value={[activeStay.mealPlan ?? "room_only"]}
              onValueChange={(vals) => {
                const nextId = vals[0]
                if (!nextId) return
                const map = {
                  room_only: { bf: false, ln: false, dn: false },
                  breakfast: { bf: true, ln: false, dn: false },
                  half_board: { bf: true, ln: false, dn: true },
                  full_board: { bf: true, ln: true, dn: true },
                } as const
                const cfg = map[nextId as keyof typeof map]
                if (cfg) {
                  updateStay(activeStay.stayOrder, {
                    mealPlan: nextId as
                      | "room_only"
                      | "breakfast"
                      | "half_board"
                      | "full_board",
                    includeBreakfast: cfg.bf,
                    includeLunch: cfg.ln,
                    includeDinner: cfg.dn,
                  })
                }
              }}
              className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {[
                {
                  id: "room_only" as const,
                  title: "Room Only",
                  desc: "No meals included",
                },
                {
                  id: "breakfast" as const,
                  title: "Breakfast",
                  desc: "Daily buffet breakfast",
                },
                {
                  id: "half_board" as const,
                  title: "Half Board",
                  desc: "Breakfast + Dinner",
                },
                {
                  id: "full_board" as const,
                  title: "Full Board",
                  desc: "Breakfast + Lunch + Dinner",
                },
              ].map((option) => {
                const isSelected =
                  (activeStay.mealPlan ?? "room_only") === option.id
                return (
                  <ToggleGroupItem
                    key={option.id}
                    value={option.id}
                    className={cn(
                      "flex h-auto w-full flex-col items-start rounded-xl border p-2.5 text-left whitespace-normal transition-colors active:opacity-95 motion-reduce:transition-none",
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary aria-pressed:bg-primary/5"
                        : "border-border bg-secondary/50 hover:border-gold-border hover:bg-card"
                    )}
                  >
                    <span className="text-xs leading-snug font-bold text-primary">
                      {option.title}
                    </span>
                    <span className="mt-0.5 text-xs leading-snug font-normal text-muted-foreground">
                      {option.desc}
                    </span>
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
          </div>
        </CardContent>
      </Card>

      {/* 3. Choose Your Hotel Catalog Card (Card 3) */}
      <Card className="w-full rounded-2xl border border-border py-0 ring-0">
        <CardHeader className="flex flex-col justify-between gap-3 border-b border-border px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
          <div>
            <CardTitle>
              <h3 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-primary sm:text-base">
                <Building2
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>
                  Choose Your{" "}
                  {activeStay.city === "makkah" ? "Makkah" : "Madinah"} Hotel
                </span>
              </h3>
            </CardTitle>
            <CardDescription className="text-xs leading-snug">
              Showing {cityHotels.length}{" "}
              {activeStay.city === "makkah" ? "Makkah" : "Madinah"} propert
              {cityHotels.length === 1 ? "y" : "ies"} matching your criteria
            </CardDescription>
          </div>

          {/* Star Rating Filter Pills */}
          <ToggleGroup
            multiple={false}
            value={[String(currentStarFilter)]}
            onValueChange={(vals) => {
              const next = vals[0]
              if (next !== undefined) {
                const rating = Number(next)
                setStarFilters((prev) => ({
                  ...prev,
                  [activeStay.stayOrder]: rating,
                }))
                updateStay(activeStay.stayOrder, { starFilter: rating })
              }
            }}
            className="flex flex-wrap items-center gap-1.5"
          >
            {[
              { rating: 0, label: "All Hotels", count: starCounts[0] },
              { rating: 5, label: "5-Star", count: starCounts[5] },
              { rating: 4, label: "4-Star", count: starCounts[4] },
              { rating: 3, label: "3-Star", count: starCounts[3] },
              { rating: 2, label: "2-Star", count: starCounts[2] },
              { rating: 1, label: "1-Star", count: starCounts[1] },
            ].map((f) => {
              const isSelected = currentStarFilter === f.rating
              return (
                <ToggleGroupItem
                  key={f.rating}
                  value={String(f.rating)}
                  size="sm"
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors motion-reduce:transition-none",
                    isSelected
                      ? "bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-foreground aria-pressed:bg-primary"
                      : "border border-border bg-secondary text-foreground hover:border-gold-border hover:bg-card"
                  )}
                >
                  {f.label} ({f.count})
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>
        </CardHeader>

        <CardContent className="px-4 py-4 sm:px-5 sm:py-5">
          {cityHotels.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-secondary p-8 text-center">
              <Building2
                className="mx-auto size-8 text-gold-text"
                aria-hidden="true"
              />
              <p className="mt-2 text-xs leading-snug font-bold text-primary">
                No properties found
              </p>
              <p className="text-xs leading-snug text-muted-foreground">
                Try selecting &quot;All Hotels&quot; above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {cityHotels.map((hotel) => (
                <HotelCard
                  key={hotel.id}
                  hotel={hotel}
                  isSelected={activeStay.hotelId === hotel.id}
                  onSelect={() =>
                    updateStay(activeStay.stayOrder, { hotelId: hotel.id })
                  }
                />
              ))}
            </div>
          )}

          {/* Secondary Navigation Footer Bar (when multiple stays exist) */}
          {stays.length > 1 && (
            <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
              {activeStayIndex > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSelectStayAndScroll(activeStayIndex - 1)}
                  className="text-xs font-semibold whitespace-nowrap text-primary hover:text-gold-text"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>
                    Configure Stay {activeStayIndex}:{" "}
                    {stays[activeStayIndex - 1]?.city === "makkah"
                      ? "Makkah"
                      : "Madinah"}{" "}
                    Hotel
                  </span>
                </Button>
              ) : (
                <div />
              )}

              {activeStayIndex < stays.length - 1 ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleSelectStayAndScroll(activeStayIndex + 1)}
                  className="h-auto rounded-xl bg-primary px-4 py-2 text-xs font-semibold whitespace-nowrap text-primary-foreground hover:bg-primary-hover"
                >
                  <span>
                    Next: Stay {activeStayIndex + 2} (
                    {stays[activeStayIndex + 1]?.city === "makkah"
                      ? "Makkah"
                      : "Madinah"}
                    )
                  </span>
                  <ArrowRight className="size-3.5 text-gold" aria-hidden="true" />
                </Button>
              ) : (
                <div className="text-xs font-medium text-muted-foreground">
                  All {stays.length} city stays configured
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
