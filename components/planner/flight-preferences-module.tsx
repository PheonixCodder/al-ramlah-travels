"use client"

import React from "react"
import {
  Plane,
  PlaneTakeoff,
  PlaneLanding,
  MapPin,
  Compass,
  Sparkles,
  ArrowRight,
  Check,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { AirlineLogo } from "@/components/public/airline-logo"
import { cn } from "@/lib/utils"
import { usePlanner } from "./planner-context"
import { formatDisplayDate } from "./planner-date-picker"

export function FlightPreferencesModule() {
  const {
    pillars,
    flights,
    dates,
    catalog,
    hasCityLegs,
    itinerary,
    setEntryAirport,
    setExitAirport,
    updateFlights,
  } = usePlanner()

  if (!pillars.flights) {
    return null
  }

  const { departureCities, airlines } = catalog
  const { entryAirport, exitAirport } = itinerary

  const selectedDepartureCity =
    departureCities.find((c) => c.id === flights.departureCityId) ??
    departureCities[0]

  const filteredAirlines = airlines.filter((airline) => {
    if (flights.routeType === "direct") {
      return airline.isDirectAvailable !== false
    }
    if (flights.routeType === "connecting") {
      return airline.isConnectingAvailable !== false
    }
    return true
  })

  return (
    <div className="flex w-full flex-col gap-5">
      {/* 1. Flight Route Summary Banner (Top Card) */}
      <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
        <CardHeader className="flex flex-col justify-between gap-2 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
          <div>
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
              <Plane className="size-4 text-gold-text" aria-hidden="true" />
              <span>Return Flight Route Summary</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Your confirmed routing between Pakistan and Saudi Arabia
            </CardDescription>
          </div>
          <Badge className="self-start border border-status-success-border bg-status-success-bg px-2.5 py-0.5 text-xs font-semibold text-status-success sm:self-auto">
            Return Airfare Included
          </Badge>
        </CardHeader>

        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2">
            {/* Outbound Flight */}
            <div className="flex flex-col justify-between rounded-xl border border-border bg-secondary p-3.5 sm:p-4">
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-gold shadow-2xs">
                      <PlaneTakeoff className="size-3.5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold text-primary">
                      Outbound Flight
                    </span>
                  </div>
                  <span className="text-xs font-medium text-gold-text tabular-nums">
                    {formatDisplayDate(dates.arrivalDate)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-muted-foreground">
                      Origin
                    </span>
                    <p className="text-xs font-bold text-primary sm:text-sm">
                      {selectedDepartureCity?.cityName ?? "Pakistan"} (
                      {selectedDepartureCity?.airportCode ?? "PAK"})
                    </p>
                  </div>
                  <ArrowRight
                    className="size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 text-right">
                    <span className="block text-xs font-medium text-muted-foreground">
                      Arrival
                    </span>
                    <p className="text-xs font-bold text-primary sm:text-sm">
                      {entryAirport === "JED"
                        ? "Jeddah (JED)"
                        : "Madinah (MED)"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Airport Toggle for Standalone Flight Customers */}
              {!hasCityLegs && (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    Entry Airport:
                  </span>
                  <ButtonGroup>
                    <Button
                      type="button"
                      size="sm"
                      variant={entryAirport === "JED" ? "default" : "outline"}
                      onClick={() => setEntryAirport("JED")}
                    >
                      Jeddah (JED)
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={entryAirport === "MED" ? "default" : "outline"}
                      onClick={() => setEntryAirport("MED")}
                    >
                      Madinah (MED)
                    </Button>
                  </ButtonGroup>
                </div>
              )}
            </div>

            {/* Return Flight */}
            <div className="flex flex-col justify-between rounded-xl border border-border bg-secondary p-3.5 sm:p-4">
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-gold shadow-2xs">
                      <PlaneLanding className="size-3.5" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold text-primary">
                      Return Flight
                    </span>
                  </div>
                  <span className="text-xs font-medium text-gold-text tabular-nums">
                    {formatDisplayDate(dates.departureDate)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2.5">
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-muted-foreground">
                      Origin
                    </span>
                    <p className="text-xs font-bold text-primary sm:text-sm">
                      {exitAirport === "MED" ? "Madinah (MED)" : "Jeddah (JED)"}
                    </p>
                  </div>
                  <ArrowRight
                    className="size-4 shrink-0 text-gold-text"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 text-right">
                    <span className="block text-xs font-medium text-muted-foreground">
                      Arrival
                    </span>
                    <p className="text-xs font-bold text-primary sm:text-sm">
                      {selectedDepartureCity?.cityName ?? "Pakistan"} (
                      {selectedDepartureCity?.airportCode ?? "PAK"})
                    </p>
                  </div>
                </div>
              </div>

              {/* Airport Toggle for Standalone Flight Customers */}
              {!hasCityLegs && (
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-xs font-medium text-muted-foreground">
                    Exit Airport:
                  </span>
                  <ButtonGroup>
                    <Button
                      type="button"
                      size="sm"
                      variant={exitAirport === "MED" ? "default" : "outline"}
                      onClick={() => setExitAirport("MED")}
                    >
                      Madinah (MED)
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={exitAirport === "JED" ? "default" : "outline"}
                      onClick={() => setExitAirport("JED")}
                    >
                      Jeddah (JED)
                    </Button>
                  </ButtonGroup>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Departure City Card */}
      <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
          <div>
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
              <MapPin className="size-4 text-gold-text" aria-hidden="true" />
              <span>Departure City</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Choose your departure airport in Pakistan
            </CardDescription>
          </div>
          <span className="text-xs font-medium text-gold-text tabular-nums">
            {departureCities.length} Cities
          </span>
        </CardHeader>

        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          <ToggleGroup
            multiple={false}
            value={flights.departureCityId ? [flights.departureCityId] : []}
            onValueChange={(vals) => {
              const next = vals[0]
              if (next) {
                updateFlights({ departureCityId: next })
              }
            }}
            className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-4"
          >
            {departureCities.map((city) => {
              const isSelected = flights.departureCityId === city.id
              return (
                <ToggleGroupItem
                  key={city.id}
                  value={city.id}
                  className={cn(
                    "group relative flex h-auto w-full flex-col items-start justify-between rounded-xl border p-3 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 motion-reduce:transition-none",
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/20 aria-pressed:bg-primary/5"
                      : "border-border bg-secondary/50 hover:border-gold-border hover:bg-card"
                  )}
                >
                  <div className="mb-2 flex w-full items-center justify-between">
                    <Badge
                      variant={isSelected ? "default" : "outline"}
                      className={cn(
                        "rounded-md px-2 py-0.5 font-mono text-xs font-bold",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "border-border bg-card text-primary group-hover:border-gold-border"
                      )}
                    >
                      {city.airportCode}
                    </Badge>
                    <div
                      className={cn(
                        "flex size-4 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card group-hover:border-gold-border"
                      )}
                    >
                      {isSelected && (
                        <Check
                          className="size-2.5 stroke-[3]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>
                  <div>
                    <p
                      className={cn(
                        "text-xs font-bold tracking-tight transition-colors motion-reduce:transition-none sm:text-sm",
                        isSelected ? "text-primary" : "text-foreground"
                      )}
                    >
                      {city.cityName}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug font-normal text-muted-foreground">
                      {city.airportName}
                    </p>
                  </div>
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>
        </CardContent>
      </Card>

      {/* 3. Flight Type & Cabin Class (2-Column Side-by-Side Cards) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Left: Flight Type */}
        <Card className="flex flex-col justify-between rounded-2xl border border-border py-0 shadow-xs ring-0">
          <CardHeader className="px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
              <Compass className="size-4 text-gold-text" aria-hidden="true" />
              <span>Flight Routing</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Select non-stop or 1-stop connecting flight
            </CardDescription>
          </CardHeader>

          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            <ToggleGroup
              multiple={false}
              value={[flights.routeType]}
              onValueChange={(vals) => {
                const next = vals[0]
                if (next) {
                  updateFlights({
                    routeType: next as "direct" | "connecting",
                  })
                }
              }}
              className="grid w-full grid-cols-2 gap-2.5"
            >
              {[
                {
                  id: "direct" as const,
                  title: "Direct Flight",
                  desc: "Non-stop to Saudi Arabia",
                },
                {
                  id: "connecting" as const,
                  title: "1-Stop Flight",
                  desc: "Connecting flight",
                },
              ].map((item) => {
                const isSelected = flights.routeType === item.id
                return (
                  <ToggleGroupItem
                    key={item.id}
                    value={item.id}
                    className={cn(
                      "group relative flex h-auto w-full flex-col items-start justify-between rounded-xl border p-3 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 motion-reduce:transition-none",
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20 aria-pressed:bg-primary/5"
                        : "border-border bg-secondary/50 hover:border-gold-border hover:bg-card"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-xs font-bold whitespace-nowrap sm:text-sm",
                          isSelected ? "text-primary" : "text-foreground"
                        )}
                      >
                        {item.title}
                      </span>
                      <div
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card group-hover:border-gold-border"
                        )}
                      >
                        {isSelected && (
                          <Check
                            className="size-2.5 stroke-[3]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-xs leading-tight font-normal text-muted-foreground">
                      {item.desc}
                    </p>
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
          </CardContent>
        </Card>

        {/* Right: Cabin Class */}
        <Card className="flex flex-col justify-between rounded-2xl border border-border py-0 shadow-xs ring-0">
          <CardHeader className="px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
              <Sparkles className="size-4 text-gold-text" aria-hidden="true" />
              <span>Cabin Class</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Choose your seating &amp; service level
            </CardDescription>
          </CardHeader>

          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            <ToggleGroup
              multiple={false}
              value={[flights.cabinClass]}
              onValueChange={(vals) => {
                const next = vals[0]
                if (next) {
                  updateFlights({
                    cabinClass: next as "economy" | "business",
                  })
                }
              }}
              className="grid w-full grid-cols-2 gap-2.5"
            >
              {[
                {
                  id: "economy" as const,
                  title: "Economy",
                  desc: "Standard cabin seating",
                },
                {
                  id: "business" as const,
                  title: "Business",
                  desc: "Lie-flat priority cabin",
                },
              ].map((item) => {
                const isSelected = flights.cabinClass === item.id
                return (
                  <ToggleGroupItem
                    key={item.id}
                    value={item.id}
                    className={cn(
                      "group relative flex h-auto w-full flex-col items-start justify-between rounded-xl border p-3 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 motion-reduce:transition-none",
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20 aria-pressed:bg-primary/5"
                        : "border-border bg-secondary/50 hover:border-gold-border hover:bg-card"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-xs font-bold whitespace-nowrap sm:text-sm",
                          isSelected ? "text-primary" : "text-foreground"
                        )}
                      >
                        {item.title}
                      </span>
                      <div
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card group-hover:border-gold-border"
                        )}
                      >
                        {isSelected && (
                          <Check
                            className="size-2.5 stroke-[3]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-xs leading-tight font-normal text-muted-foreground">
                      {item.desc}
                    </p>
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
          </CardContent>
        </Card>
      </div>

      {/* 4. Preferred Airline Card */}
      <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
        <CardHeader className="flex flex-col justify-between gap-1 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
          <div>
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
              <Plane className="size-4 text-gold-text" aria-hidden="true" />
              <span>Preferred Airline</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Choose a specific airline or let us find the best rate
            </CardDescription>
          </div>
          {flights.routeType === "direct" && (
            <span className="text-xs font-medium text-gold-text tabular-nums">
              Showing {filteredAirlines.length} direct carrier
              {filteredAirlines.length === 1 ? "" : "s"}
            </span>
          )}
        </CardHeader>

        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          <ToggleGroup
            multiple={false}
            value={[flights.preferredAirlineId || "any"]}
            onValueChange={(vals) => {
              const next = vals[0]
              if (next !== undefined) {
                updateFlights({
                  preferredAirlineId: next === "any" ? "" : next,
                })
              }
            }}
            className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {/* Card 1: Any Airline */}
            <ToggleGroupItem
              value="any"
              className={cn(
                "group relative flex h-auto w-full flex-col items-start justify-between rounded-xl border p-3.5 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 motion-reduce:transition-none",
                flights.preferredAirlineId === ""
                  ? "border-primary bg-primary/5 ring-1 ring-primary/20 aria-pressed:bg-primary/5"
                  : "border-border bg-secondary/50 hover:border-gold-border hover:bg-card"
              )}
            >
              <div className="mb-2 flex w-full items-center justify-between">
                <Badge
                  variant="outline"
                  className="rounded-md border-gold-border bg-secondary px-2 py-0.5 text-xs font-bold text-gold-text"
                >
                  Best Rate
                </Badge>
                <div
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                    flights.preferredAirlineId === ""
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card group-hover:border-gold-border"
                  )}
                >
                  {flights.preferredAirlineId === "" && (
                    <Check className="size-2.5 stroke-[3]" aria-hidden="true" />
                  )}
                </div>
              </div>
              <div>
                <p
                  className={cn(
                    "text-xs font-bold tracking-tight transition-colors motion-reduce:transition-none sm:text-sm",
                    flights.preferredAirlineId === ""
                      ? "text-primary"
                      : "text-foreground"
                  )}
                >
                  Any Airline
                </p>
                <p className="mt-0.5 text-xs leading-tight font-normal text-muted-foreground">
                  Best available fare for your dates
                </p>
              </div>
            </ToggleGroupItem>

            {/* Filtered Airlines */}
            {filteredAirlines.map((airline) => {
              const isSelected = flights.preferredAirlineId === airline.id
              const routeAvailability =
                airline.isDirectAvailable && airline.isConnectingAvailable
                  ? "Direct & 1-Stop"
                  : airline.isDirectAvailable
                    ? "Direct Flights"
                    : "1-Stop Flights"

              return (
                <ToggleGroupItem
                  key={airline.id}
                  value={airline.id}
                  className={cn(
                    "group relative flex h-auto w-full flex-col items-start justify-between rounded-xl border p-3.5 text-left whitespace-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring active:opacity-95 motion-reduce:transition-none",
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/20 aria-pressed:bg-primary/5"
                      : "border-border bg-secondary/50 hover:border-gold-border hover:bg-card"
                  )}
                >
                  <div className="mb-2 flex w-full items-center justify-between">
                    <Badge
                      variant={isSelected ? "default" : "outline"}
                      className={cn(
                        "rounded-md px-2 py-0.5 font-mono text-xs font-bold",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "border-border bg-card text-primary group-hover:border-gold-border"
                      )}
                    >
                      {airline.iataCode}
                    </Badge>
                    <div
                      className={cn(
                        "flex size-4 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card group-hover:border-gold-border"
                      )}
                    >
                      {isSelected && (
                        <Check
                          className="size-2.5 stroke-[3]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>
                  <div className="w-full">
                    <div className="flex items-center gap-2">
                      <AirlineLogo
                        iataCode={airline.iataCode}
                        airlineName={airline.name}
                        logoUrl={airline.logoUrl}
                        size="xs"
                      />
                      <p
                        className={cn(
                          "min-w-0 flex-1 text-xs leading-snug font-bold tracking-tight transition-colors motion-reduce:transition-none sm:text-sm",
                          isSelected ? "text-primary" : "text-foreground"
                        )}
                      >
                        {airline.name}
                      </p>
                    </div>
                    <p className="mt-1 text-xs leading-tight font-normal text-muted-foreground">
                      {routeAvailability}
                    </p>
                  </div>
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>
        </CardContent>
      </Card>
    </div>
  )
}
