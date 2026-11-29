"use client"

import React from "react"
import { Users, Sparkles } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  calculateVehicleQuantity,
  type VehicleCapacitySpec,
} from "@/lib/domain/vehicle-capacity"
import type { PlannerVehicleItem } from "./planner-context"

interface VehicleCapacityPillProps {
  bedAndSeatCount: number
  vehicle: PlannerVehicleItem | undefined
  allVehicles?: PlannerVehicleItem[]
  onSelectVehicle?: (vehicleId: string) => void
}

export function VehicleCapacityPill({
  bedAndSeatCount,
  vehicle,
  allVehicles,
  onSelectVehicle,
}: VehicleCapacityPillProps) {
  if (!vehicle) return null

  const spec: VehicleCapacitySpec = {
    seatCapacity: vehicle.seatCapacity,
    bookingMode: vehicle.bookingMode,
  }

  const result = calculateVehicleQuantity(bedAndSeatCount, spec, allVehicles)

  return (
    <div className="mt-2 flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge
          variant="outline"
          className="rounded-md border-border bg-secondary px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-primary"
        >
          <Users className="size-3 text-gold-text" aria-hidden="true" />
          <span>
            Capacity: {vehicle.seatCapacity} Seats / {vehicle.luggageCapacity}{" "}
            Bags
          </span>
        </Badge>

        {result.requiredQuantity > 1 && (
          <Badge className="rounded-md border border-status-warning-border bg-status-warning-bg px-2 py-0.5 text-xs font-bold whitespace-nowrap text-status-warning">
            Requires {result.requiredQuantity} &times; {vehicle.name}
          </Badge>
        )}
      </div>

      {result.suggestUpgrade && (
        <Alert className="rounded-lg border-gold-border/50 bg-secondary p-2 text-xs text-muted-foreground">
          <Sparkles className="size-3.5 text-gold-text" aria-hidden="true" />
          <AlertDescription className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            <span>
              <strong className="text-primary">Capacity Advisory:</strong>{" "}
              {bedAndSeatCount} passengers exceeds single-vehicle capacity (
              {vehicle.seatCapacity} seats).
            </span>

            {result.recommendedLargerVehicles &&
            result.recommendedLargerVehicles.length > 0 ? (
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-primary">
                  Recommended single-vehicle upgrades:
                </span>
                {result.recommendedLargerVehicles.slice(0, 3).map((lv) => (
                  <Button
                    key={lv.id ?? lv.name}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => lv.id && onSelectVehicle?.(lv.id)}
                    disabled={!onSelectVehicle || !lv.id}
                    className="border-gold-border bg-card font-bold text-primary hover:bg-muted"
                  >
                    {lv.name} ({lv.seatCapacity}-seat)
                  </Button>
                ))}
              </div>
            ) : (
              <span>
                Consider upgrading to a larger SUV or passenger van for
                single-vehicle family comfort.
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
