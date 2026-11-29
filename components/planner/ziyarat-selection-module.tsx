"use client"

import React, { useMemo } from "react"
import {
  Compass,
  Check,
  Car,
  Sparkles,
  Users,
  Luggage,
  Info,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { ArabicText } from "@/components/public/arabic-text"
import { cn } from "@/lib/utils"
import { usePlanner } from "./planner-context"

const CATEGORY_LABELS: Record<string, string> = {
  sedan: "Sedan",
  suv: "SUV",
  mpv: "MPV",
  van: "Van",
  minibus: "Minibus",
  bus: "Coach Bus",
  train: "High-Speed Rail",
}

export function ZiyaratSelectionModule() {
  const {
    pillars,
    catalog,
    ziyarat,
    derived,
    hasCityLegs,
    itinerary,
    setZiyaratScope,
    toggleZiyaratPlace,
    selectAllZiyaratPlaces,
    setFallbackVehicleId,
  } = usePlanner()

  const { citySequence } = itinerary
  const { scope, selectedPlaceIds, fallbackVehicleId } = ziyarat
  const { ziyaratPlaces, vehicles } = catalog
  const { leadVehicle } = derived

  const isSingleCityLocked =
    hasCityLegs &&
    (citySequence === "makkah_only" || citySequence === "madinah_only")

  const makkahPlaces = useMemo(
    () =>
      ziyaratPlaces
        .filter(
          (p) =>
            p.city === "makkah" && (p.isActive === undefined || p.isActive)
        )
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [ziyaratPlaces]
  )

  const madinahPlaces = useMemo(
    () =>
      ziyaratPlaces
        .filter(
          (p) =>
            p.city === "madinah" && (p.isActive === undefined || p.isActive)
        )
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [ziyaratPlaces]
  )

  const selectedMakkahCount = useMemo(
    () => makkahPlaces.filter((p) => selectedPlaceIds.includes(p.id)).length,
    [makkahPlaces, selectedPlaceIds]
  )

  const selectedMadinahCount = useMemo(
    () => madinahPlaces.filter((p) => selectedPlaceIds.includes(p.id)).length,
    [madinahPlaces, selectedPlaceIds]
  )

  const roadVehicles = useMemo(
    () =>
      vehicles
        .filter(
          (v) =>
            v.category !== "train" &&
            (v.isActive === undefined || v.isActive)
        )
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    [vehicles]
  )

  if (!pillars.ziyarat) {
    return null
  }

  return (
    <div className="flex w-full flex-col gap-5">
      {/* CARD 1: Sacred Ziyarat Cities & Excursion Vehicle Card */}
      <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
        <CardHeader className="flex flex-col justify-between gap-3 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
          <div>
            <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
              <Compass className="size-4 text-gold-text" aria-hidden="true" />
              <span>Sacred Ziyarat Tours</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Select which holy cities and historical landmarks to include in
              your guided tour
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="self-start border-gold-border bg-secondary px-3 py-1 text-xs font-bold text-gold-text tabular-nums sm:self-auto"
          >
            {selectedPlaceIds.length} Sacred{" "}
            {selectedPlaceIds.length === 1 ? "Site" : "Sites"} Selected
          </Badge>
        </CardHeader>

        <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
          {/* City Scope Selection */}
          {isSingleCityLocked ? (
            <Alert className="rounded-xl border-gold-border/50 bg-secondary p-3.5">
              <Info className="size-4 text-gold-text" aria-hidden="true" />
              <AlertTitle className="text-xs font-bold text-primary">
                Single City Itinerary
              </AlertTitle>
              <AlertDescription className="text-xs text-muted-foreground">
                Ziyarat tours are automatically locked to your stay in{" "}
                <strong className="text-primary">
                  {citySequence === "makkah_only" ? "Makkah" : "Madinah"}
                </strong>
                .
              </AlertDescription>
            </Alert>
          ) : (
            <ToggleGroup
              multiple={false}
              value={[scope]}
              onValueChange={(vals) => {
                const next = vals[0]
                if (next) {
                  setZiyaratScope(
                    next as "makkah_only" | "madinah_only" | "both"
                  )
                }
              }}
              className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3"
            >
              {[
                {
                  id: "both" as const,
                  title: "Makkah & Madinah",
                  arabic: "مكة والمدينة",
                  desc: "Guided historical tours in both holy cities",
                  count: makkahPlaces.length + madinahPlaces.length,
                },
                {
                  id: "makkah_only" as const,
                  title: "Makkah Only",
                  arabic: "مكة المكرمة",
                  desc: "Jabal al-Nour, Jabal Thawr, Arafat & Makkah sites",
                  count: makkahPlaces.length,
                },
                {
                  id: "madinah_only" as const,
                  title: "Madinah Only",
                  arabic: "المدينة المنورة",
                  desc: "Masjid Quba, Mount Uhud, Qiblatayn & Madinah sites",
                  count: madinahPlaces.length,
                },
              ].map((opt) => {
                const isSelected = scope === opt.id
                return (
                  <ToggleGroupItem
                    key={opt.id}
                    value={opt.id}
                    className={cn(
                      "group relative flex h-auto w-full flex-col items-stretch justify-between rounded-xl border p-3.5 text-left whitespace-normal transition-colors active:opacity-95 motion-reduce:transition-none",
                      isSelected
                        ? "border-primary bg-secondary shadow-2xs ring-1 ring-primary aria-pressed:bg-secondary"
                        : "border-border bg-card hover:border-gold-border hover:bg-secondary/50"
                    )}
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div>
                        <span className="block text-xs font-bold text-primary sm:text-sm">
                          {opt.title}
                        </span>
                        <ArabicText className="mt-0.5 block text-xs text-gold-text">
                          {opt.arabic}
                        </ArabicText>
                      </div>
                      <span
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card group-hover:border-gold-border"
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
                    <p className="mb-3 text-xs leading-relaxed font-normal text-muted-foreground">
                      {opt.desc}
                    </p>
                    <div className="flex items-center justify-between border-t border-border pt-2 text-xs font-bold text-gold-text tabular-nums">
                      <span>{opt.count} Landmarks</span>
                      <Compass
                        className="size-3 text-gold-text"
                        aria-hidden="true"
                      />
                    </div>
                  </ToggleGroupItem>
                )
              })}
            </ToggleGroup>
          )}

          {/* Excursion Vehicle Strip */}
          {pillars.transport &&
          leadVehicle &&
          leadVehicle.category !== "train" ? (
            <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-gold-border/50 bg-secondary p-3.5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary">
                  <Car className="size-4 text-gold-text" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-primary">
                      Assigned Excursion Vehicle: {leadVehicle.name}
                    </span>
                    <Badge
                      variant="outline"
                      className="border-border bg-card px-2 py-0.5 text-xs font-bold text-gold-text tabular-nums"
                    >
                      {leadVehicle.seatCapacity} Seats,{" "}
                      {leadVehicle.luggageCapacity} Bags
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Automatically matched to your selected Ground Transport
                    vehicle
                  </p>
                </div>
              </div>
              <Badge className="shrink-0 self-start bg-primary px-2.5 py-1 text-xs font-semibold text-gold sm:self-auto">
                <Check className="size-2.5 stroke-[3]" aria-hidden="true" />
                <span>Fleet Inherited</span>
              </Badge>
            </div>
          ) : (
            <div className="mt-4 border-t border-border pt-4">
              <div className="mb-2.5">
                <h4 className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Car
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>Select Excursion Road Vehicle</span>
                </h4>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {pillars.transport && leadVehicle?.category === "train"
                    ? "Primary transit uses rail. Choose a dedicated road vehicle for historical city tours."
                    : "Choose a dedicated private vehicle with driver for your city historical tours."}
                </p>
              </div>

              <ToggleGroup
                multiple={false}
                value={fallbackVehicleId ? [fallbackVehicleId] : []}
                onValueChange={(vals) => {
                  const next = vals[0]
                  if (next) setFallbackVehicleId(next)
                }}
                className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
              >
                {roadVehicles.map((v) => {
                  const isSelected = v.id === fallbackVehicleId
                  const categoryLabel =
                    CATEGORY_LABELS[v.category] ?? v.category.toUpperCase()

                  return (
                    <ToggleGroupItem
                      key={v.id}
                      value={v.id}
                      className={cn(
                        "group relative flex h-auto w-full flex-col items-stretch justify-between rounded-xl border p-3 text-left whitespace-normal transition-colors active:opacity-95 motion-reduce:transition-none",
                        isSelected
                          ? "border-primary bg-secondary shadow-2xs ring-1 ring-primary aria-pressed:bg-secondary"
                          : "border-border bg-card hover:border-gold-border hover:bg-secondary/50"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-primary">
                              {v.name}
                            </span>
                            <Badge
                              variant="outline"
                              className="border-border bg-card px-1.5 py-0 text-xs font-bold text-gold-text"
                            >
                              {categoryLabel}
                            </Badge>
                          </div>
                        </div>
                        <span
                          className={cn(
                            "flex size-4.5 shrink-0 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none",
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
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-3 text-xs font-normal text-muted-foreground tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Users
                            className="size-3 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>{v.seatCapacity} Seats</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Luggage
                            className="size-3 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>{v.luggageCapacity} Bags</span>
                        </span>
                      </div>
                    </ToggleGroupItem>
                  )
                })}
              </ToggleGroup>
            </div>
          )}
        </CardContent>
      </Card>

      {/* CARD 2: Makkah Sacred Landmarks Card */}
      {(scope === "both" || scope === "makkah_only") && (
        <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
          <CardHeader className="flex flex-col justify-between gap-3 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
            <div>
              <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
                <Sparkles
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>Makkah Historical Landmarks</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Sacred sites around Masjid al-Haram and the Mashair
              </CardDescription>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Badge
                variant="outline"
                className="border-border bg-secondary px-2.5 py-1 text-xs font-semibold text-primary tabular-nums"
              >
                {selectedMakkahCount} of {makkahPlaces.length} Selected
              </Badge>
              {selectedMakkahCount === makkahPlaces.length ? (
                <Badge
                  variant="outline"
                  className="rounded-lg border-primary bg-secondary px-2.5 py-1 text-xs font-bold text-primary"
                >
                  <Check className="size-3 stroke-[3]" aria-hidden="true" />
                  <span>All Makkah Selected</span>
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => selectAllZiyaratPlaces("makkah")}
                  className="border-gold-border bg-secondary text-xs font-bold text-gold-text shadow-2xs hover:bg-muted"
                >
                  Select All Makkah
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {makkahPlaces.map((place) => {
                const isSelected = selectedPlaceIds.includes(place.id)

                return (
                  <label
                    key={place.id}
                    className={cn(
                      "group relative flex cursor-pointer flex-col justify-between rounded-xl border p-4 transition-colors select-none focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none",
                      isSelected
                        ? "border-primary bg-secondary/50 shadow-2xs ring-1 ring-primary"
                        : "border-border bg-card opacity-85 hover:border-gold-border hover:bg-secondary/20 hover:opacity-100"
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm leading-snug font-bold text-primary sm:text-base">
                            {place.name}
                          </h4>
                          <ArabicText className="mt-1 block text-base leading-normal text-gold-text">
                            {place.arabicName}
                          </ArabicText>
                        </div>

                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleZiyaratPlace(place.id)}
                          aria-label={`Include ${place.name}`}
                          className="mt-0.5 size-5"
                        />
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                        {place.description}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-border pt-2.5 text-xs font-semibold">
                      <span
                        className={
                          isSelected
                            ? "inline-flex items-center gap-1 font-bold text-primary"
                            : "inline-flex items-center gap-1 text-gold-text"
                        }
                      >
                        {isSelected ? (
                          <>
                            <Check
                              className="size-3 stroke-[3] text-primary"
                              aria-hidden="true"
                            />
                            <span>Included in Tour</span>
                          </>
                        ) : (
                          <span>Select to Add</span>
                        )}
                      </span>
                      <span className="text-xs font-semibold text-gold-text">
                        Makkah Sanctuary
                      </span>
                    </div>
                  </label>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* CARD 3: Madinah Sacred Landmarks Card */}
      {(scope === "both" || scope === "madinah_only") && (
        <Card className="w-full rounded-2xl border border-border py-0 shadow-xs ring-0">
          <CardHeader className="flex flex-col justify-between gap-3 px-4 pt-4 pb-3 sm:flex-row sm:items-center sm:px-5 sm:pt-5">
            <div>
              <CardTitle className="flex items-center gap-1.5 text-xs font-semibold text-primary sm:text-sm">
                <Sparkles
                  className="size-4 text-gold-text"
                  aria-hidden="true"
                />
                <span>Madinah Historical Landmarks</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Sacred mosques and historical sites around Masjid an-Nabawi
              </CardDescription>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Badge
                variant="outline"
                className="border-border bg-secondary px-2.5 py-1 text-xs font-semibold text-primary tabular-nums"
              >
                {selectedMadinahCount} of {madinahPlaces.length} Selected
              </Badge>
              {selectedMadinahCount === madinahPlaces.length ? (
                <Badge
                  variant="outline"
                  className="rounded-lg border-primary bg-secondary px-2.5 py-1 text-xs font-bold text-primary"
                >
                  <Check className="size-3 stroke-[3]" aria-hidden="true" />
                  <span>All Madinah Selected</span>
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => selectAllZiyaratPlaces("madinah")}
                  className="border-gold-border bg-secondary text-xs font-bold text-gold-text shadow-2xs hover:bg-muted"
                >
                  Select All Madinah
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {madinahPlaces.map((place) => {
                const isSelected = selectedPlaceIds.includes(place.id)

                return (
                  <label
                    key={place.id}
                    className={cn(
                      "group relative flex cursor-pointer flex-col justify-between rounded-xl border p-4 transition-colors select-none focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none",
                      isSelected
                        ? "border-primary bg-secondary/50 shadow-2xs ring-1 ring-primary"
                        : "border-border bg-card opacity-85 hover:border-gold-border hover:bg-secondary/20 hover:opacity-100"
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm leading-snug font-bold text-primary sm:text-base">
                            {place.name}
                          </h4>
                          <ArabicText className="mt-1 block text-base leading-normal text-gold-text">
                            {place.arabicName}
                          </ArabicText>
                        </div>

                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleZiyaratPlace(place.id)}
                          aria-label={`Include ${place.name}`}
                          className="mt-0.5 size-5"
                        />
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                        {place.description}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-border pt-2.5 text-xs font-semibold">
                      <span
                        className={
                          isSelected
                            ? "inline-flex items-center gap-1 font-bold text-primary"
                            : "inline-flex items-center gap-1 text-gold-text"
                        }
                      >
                        {isSelected ? (
                          <>
                            <Check
                              className="size-3 stroke-[3] text-primary"
                              aria-hidden="true"
                            />
                            <span>Included in Tour</span>
                          </>
                        ) : (
                          <span>Select to Add</span>
                        )}
                      </span>
                      <span className="text-xs font-semibold text-gold-text">
                        Madinah Sanctuary
                      </span>
                    </div>
                  </label>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
