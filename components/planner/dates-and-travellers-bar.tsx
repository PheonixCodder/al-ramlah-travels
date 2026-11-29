"use client"

import React from "react"
import { Calendar, Users, Plus, Minus, ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getTodayPktIso } from "@/components/public/public-utils"
import { usePlanner, addDaysToDateString } from "./planner-context"
import { PlannerDatePicker, formatDisplayDate } from "./planner-date-picker"

export function DatesAndTravellersBar() {
  const {
    dates,
    travellers,
    pillars,
    presetMode,
    hasCityLegs,
    setArrivalDate,
    setDepartureDate,
    setTravellers,
  } = usePlanner()

  const { totalKsaDays } = dates
  const { adults, children, infants, totalPassportCount, bedAndSeatCount } =
    travellers

  const todayPktIso = React.useMemo(() => getTodayPktIso(), [])

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Card 1: Pilgrims & Room Capacity (Full-Width) */}
      <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
          <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
            <Users className="size-4 text-gold-text" aria-hidden="true" />
            <span>Pilgrims &amp; Room Capacity</span>
          </CardTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="rounded-md border-border bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary tabular-nums"
            >
              {bedAndSeatCount}{" "}
              {bedAndSeatCount === 1 ? "Bed & Seat" : "Beds & Seats"}
            </Badge>
            <Badge
              variant="secondary"
              className="rounded-md border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums"
            >
              {totalPassportCount}{" "}
              {totalPassportCount === 1 ? "Passport" : "Passports"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          {/* 3-Column Pilgrims Grid: Adults, Children & Infants */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Adults Counter */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary p-3 sm:p-3.5">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-foreground">Adults</span>
                <span className="text-xs text-muted-foreground">
                  12+ yrs, Bed &amp; Seat
                </span>
              </div>
              <ButtonGroup>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={adults <= 1}
                  onClick={() => setTravellers({ adults: adults - 1 })}
                  title="Decrease Adults"
                  aria-label="Decrease Adults"
                  className="bg-card"
                >
                  <Minus className="size-3.5" aria-hidden="true" />
                </Button>
                <ButtonGroupText className="w-8 justify-center border-border bg-card px-0 text-sm font-bold text-primary tabular-nums">
                  {adults}
                </ButtonGroupText>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setTravellers({ adults: adults + 1 })}
                  title="Increase Adults"
                  aria-label="Increase Adults"
                  className="bg-card"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </Button>
              </ButtonGroup>
            </div>

            {/* Children Counter */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary p-3 sm:p-3.5">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-foreground">
                  Children
                </span>
                <span className="text-xs text-muted-foreground">
                  2–11 yrs, Bed &amp; Seat
                </span>
              </div>
              <ButtonGroup>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={children <= 0}
                  onClick={() => setTravellers({ children: children - 1 })}
                  title="Decrease Children"
                  aria-label="Decrease Children"
                  className="bg-card"
                >
                  <Minus className="size-3.5" aria-hidden="true" />
                </Button>
                <ButtonGroupText className="w-8 justify-center border-border bg-card px-0 text-sm font-bold text-primary tabular-nums">
                  {children}
                </ButtonGroupText>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setTravellers({ children: children + 1 })}
                  title="Increase Children"
                  aria-label="Increase Children"
                  className="bg-card"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </Button>
              </ButtonGroup>
            </div>

            {/* Infants Counter */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary p-3 sm:p-3.5">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-foreground">
                  Infants
                </span>
                <span className="text-xs text-muted-foreground">
                  Under 2 yrs, 0 Beds/Seats
                </span>
              </div>
              <ButtonGroup>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={infants <= 0}
                  onClick={() => setTravellers({ infants: infants - 1 })}
                  title="Decrease Infants"
                  aria-label="Decrease Infants"
                  className="bg-card"
                >
                  <Minus className="size-3.5" aria-hidden="true" />
                </Button>
                <ButtonGroupText className="w-8 justify-center border-border bg-card px-0 text-sm font-bold text-primary tabular-nums">
                  {infants}
                </ButtonGroupText>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={infants >= adults}
                  onClick={() => setTravellers({ infants: infants + 1 })}
                  title={
                    infants >= adults
                      ? "Infants cannot exceed accompanying adults"
                      : "Increase Infants"
                  }
                  aria-label="Increase Infants"
                  className="bg-card"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                </Button>
              </ButtonGroup>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Travel Window (Rendered ONLY when CitySequenceModule is NOT active) */}
      {!hasCityLegs && (
        <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
          <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
              <Calendar className="size-4 text-gold-text" aria-hidden="true" />
              <span>
                KSA Travel Dates{" "}
                {pillars.visa ? "(Required for Visa Tier)" : ""}
              </span>
            </CardTitle>
            <Badge
              variant="outline"
              className="border-gold-border/60 bg-secondary px-3 py-0.5 text-xs font-semibold text-gold-text tabular-nums"
            >
              {totalKsaDays} {totalKsaDays === 1 ? "Day" : "Days"} Total
            </Badge>
          </CardHeader>

          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            {presetMode === "transport_only" ? (
              <div className="flex flex-col gap-2.5 rounded-xl border border-gold-border/50 bg-secondary p-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-primary tabular-nums sm:text-base">
                    {formatDisplayDate(dates.arrivalDate)}
                  </span>
                  <ArrowRight
                    className="size-4 text-gold-text"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-bold text-primary tabular-nums sm:text-base">
                    {formatDisplayDate(dates.departureDate)}
                  </span>
                </div>
                <p className="border-t border-border pt-2 text-xs text-muted-foreground">
                  Calculated from your enabled transfer dates.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <PlannerDatePicker
                    id="travel-arrival-date"
                    label="KSA Arrival Date *"
                    value={dates.arrivalDate}
                    minDate={todayPktIso}
                    onChange={(d) => setArrivalDate(d)}
                  />
                  <PlannerDatePicker
                    id="travel-departure-date"
                    label="KSA Departure Date *"
                    value={dates.departureDate}
                    minDate={addDaysToDateString(dates.arrivalDate, 1)}
                    onChange={(d) => setDepartureDate(d)}
                  />
                </div>
                {pillars.visa && (
                  <p className="text-xs text-muted-foreground">
                    Your Umrah visa duration tier (Short-Term &le;30 Days vs
                    Extended &gt;30 Days) is calculated automatically on the
                    server from your KSA arrival and departure dates.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
