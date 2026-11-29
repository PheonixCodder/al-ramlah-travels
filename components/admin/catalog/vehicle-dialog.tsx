"use client"

import * as React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/components/ui/toast"
import { upsertVehicle } from "@/app/actions/catalog"
import { Coins, Loader2, Plus } from "lucide-react"

export interface VehicleData {
  id?: string
  name: string
  category: "sedan" | "suv" | "van" | "minibus" | "bus" | "train"
  bookingMode: "private_only" | "shared_and_private" | "shared_only"
  seatCapacity: number
  luggageCapacity: number
  allowsCustomPickupTime: boolean
  defaultRateSar?: number
  ziyaratRateSar?: number
  imageUrl?: string | null
  description?: string | null
  isActive: boolean
  sortOrder: number
}

interface VehicleDialogProps {
  vehicle?: VehicleData
  trigger?: React.ReactNode
}

function VehicleFormBody({
  vehicle,
  onSuccess,
}: {
  vehicle?: VehicleData
  onSuccess: () => void
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState(vehicle?.name ?? "")
  const [category, setCategory] = useState<
    "sedan" | "suv" | "van" | "minibus" | "bus" | "train"
  >(vehicle?.category ?? "suv")
  const [bookingMode, setBookingMode] = useState<
    "private_only" | "shared_and_private" | "shared_only"
  >(vehicle?.bookingMode ?? "private_only")
  const [seatCapacity, setSeatCapacity] = useState<number>(
    vehicle?.seatCapacity ?? 7
  )
  const [luggageCapacity, setLuggageCapacity] = useState<number>(
    vehicle?.luggageCapacity ?? 5
  )
  const [allowsCustomPickupTime, setAllowsCustomPickupTime] = useState(
    vehicle?.allowsCustomPickupTime ?? true
  )
  const [defaultRateSar, setDefaultRateSar] = useState<number>(
    vehicle?.defaultRateSar ?? 250
  )
  const [ziyaratRateSar, setZiyaratRateSar] = useState<number>(
    vehicle?.ziyaratRateSar ?? 200
  )
  const [imageUrl, setImageUrl] = useState(
    vehicle?.imageUrl ??
      "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600"
  )
  const [description, setDescription] = useState(
    vehicle?.description ??
      "Private GMC Yukon / Toyota Fortuner with English & Urdu speaking drivers."
  )
  const [isActive, setIsActive] = useState(vehicle?.isActive ?? true)
  const [sortOrder, setSortOrder] = useState(vehicle?.sortOrder ?? 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await upsertVehicle({
        id: vehicle?.id,
        name,
        category,
        bookingMode,
        seatCapacity,
        luggageCapacity,
        allowsCustomPickupTime,
        defaultRateSar,
        ziyaratRateSar,
        imageUrl: imageUrl || undefined,
        description: description || undefined,
        isActive,
        sortOrder,
      })
      if (res.success) {
        toast.add({
          title: vehicle ? "Vehicle updated" : "Vehicle added",
          description: name,
          type: "success",
        })
        onSuccess()
        router.refresh()
      } else {
        const msg = res.error || "Failed to save vehicle."
        setError(msg)
        toast.add({ title: "Save failed", description: msg, type: "error" })
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save vehicle."
      setError(msg)
      toast.add({ title: "Save failed", description: msg, type: "error" })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {vehicle ? `Edit ${vehicle.name}` : "Add Fleet Vehicle"}
        </DialogTitle>
        <DialogDescription>
          Configure vehicle category, seat/luggage limits, default SAR rates,
          and booking modes.
        </DialogDescription>
      </DialogHeader>

      {error && (
        <Alert
          variant="destructive"
          className="border-status-danger-border bg-status-danger-bg text-status-danger"
        >
          <AlertDescription className="text-xs text-status-danger">
            {error}
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5 py-2">
        <div className="space-y-1.5">
          <Label htmlFor="v-name">Vehicle Model / Name</Label>
          <Input
            id="v-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. GMC Yukon / Toyota Fortuner"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="v-category">Category</Label>
            <NativeSelect
              id="v-category"
              value={category}
              onChange={(e) =>
                setCategory(
                  e.target.value as
                    | "sedan"
                    | "suv"
                    | "van"
                    | "minibus"
                    | "bus"
                    | "train"
                )
              }
              className="w-full [&_select]:h-9 [&_select]:bg-background"
            >
              <NativeSelectOption value="sedan">
                Sedan (Camry/Sonata)
              </NativeSelectOption>
              <NativeSelectOption value="suv">
                Luxury SUV (GMC/Fortuner)
              </NativeSelectOption>
              <NativeSelectOption value="van">
                Family Van (HiAce/Staria)
              </NativeSelectOption>
              <NativeSelectOption value="minibus">
                Minibus (Coaster)
              </NativeSelectOption>
              <NativeSelectOption value="bus">
                Luxury Coach Bus
              </NativeSelectOption>
              <NativeSelectOption value="train">
                Haramain High-Speed Train
              </NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="v-mode">Booking Mode</Label>
            <NativeSelect
              id="v-mode"
              value={bookingMode}
              onChange={(e) =>
                setBookingMode(
                  e.target.value as
                    | "private_only"
                    | "shared_and_private"
                    | "shared_only"
                )
              }
              className="w-full [&_select]:h-9 [&_select]:bg-background"
            >
              <NativeSelectOption value="private_only">
                Private Only
              </NativeSelectOption>
              <NativeSelectOption value="shared_and_private">
                Shared &amp; Private
              </NativeSelectOption>
              <NativeSelectOption value="shared_only">
                Shared Only
              </NativeSelectOption>
            </NativeSelect>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="v-seats">Seat Capacity (Adults/Kids)</Label>
            <Input
              id="v-seats"
              type="number"
              min={1}
              value={seatCapacity}
              onChange={(e) => setSeatCapacity(Number(e.target.value))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="v-luggage">Luggage Capacity (Pieces)</Label>
            <Input
              id="v-luggage"
              type="number"
              min={0}
              value={luggageCapacity}
              onChange={(e) => setLuggageCapacity(Number(e.target.value))}
              required
            />
          </div>
        </div>

        {/* SAR Rate Defaults */}
        <div className="space-y-2.5 rounded-lg bg-secondary/55 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Coins className="size-3.5 text-gold-text" aria-hidden="true" />
            <span>Base SAR Rates</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="v-default-rate" className="text-xs">
                Default Route Rate (SAR)
              </Label>
              <Input
                id="v-default-rate"
                type="number"
                min={0}
                value={defaultRateSar}
                onChange={(e) => setDefaultRateSar(Number(e.target.value))}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="v-ziyarat-rate" className="text-xs">
                Ziyarat Trip Rate (SAR)
              </Label>
              <Input
                id="v-ziyarat-rate"
                type="number"
                min={0}
                value={ziyaratRateSar}
                onChange={(e) => setZiyaratRateSar(Number(e.target.value))}
                required
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="v-image">Image URL</Label>
          <Input
            id="v-image"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://example.com/vehicle.jpg"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="v-desc">Description</Label>
          <Input
            id="v-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Driver service details, AC, luggage handling"
          />
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3">
          <div className="flex items-center gap-4">
            <Label
              htmlFor="v-custom-pickup"
              className="flex cursor-pointer items-center gap-2 text-xs font-normal"
            >
              <Checkbox
                id="v-custom-pickup"
                checked={allowsCustomPickupTime}
                onCheckedChange={(checked) =>
                  setAllowsCustomPickupTime(checked === true)
                }
              />
              <span>Custom Pickup Time</span>
            </Label>
            <Label
              htmlFor="v-active"
              className="flex cursor-pointer items-center gap-2 text-xs"
            >
              <Checkbox
                id="v-active"
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(checked === true)}
              />
              <span className="font-medium">Active in Fleet</span>
            </Label>
          </div>
          <div className="flex items-center gap-1.5">
            <Label htmlFor="v-sort" className="text-xs">
              Sort:
            </Label>
            <Input
              id="v-sort"
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="h-7 w-14 font-mono text-xs"
            />
          </div>
        </div>

        <DialogFooter className="pt-2">
          <DialogClose render={<Button variant="outline" type="button" />}>
            Cancel
          </DialogClose>
          <Button
            type="submit"
            disabled={loading}
            className="cursor-pointer gap-2 bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {loading && (
              <Loader2
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            )}
            <span>{vehicle ? "Save Changes" : "Create Vehicle"}</span>
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

export function VehicleDialog({ vehicle, trigger }: VehicleDialogProps) {
  const [open, setOpen] = useState(false)
  const [formSession, setFormSession] = useState(0)

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setFormSession((prev) => prev + 1)
    }
    setOpen(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          trigger ? (
            (trigger as React.ReactElement)
          ) : (
            <Button className="cursor-pointer gap-2 bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Vehicle</span>
            </Button>
          )
        }
      />
      <DialogContent className="sm:max-w-md">
        <VehicleFormBody
          key={`${vehicle?.id ?? "new"}-${formSession}`}
          vehicle={vehicle}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
