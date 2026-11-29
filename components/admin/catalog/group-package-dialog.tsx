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
import { upsertGroupPackage } from "@/app/actions/groups"
import { Baby, Gift, Loader2, Plus } from "lucide-react"

export interface GroupPackageData {
  id?: string
  title: string
  slug: string
  tier: "economy" | "bronze" | "silver" | "gold" | "vip_5star"
  packageMode?: "with_flight" | "land_only"
  durationDays: number
  makkahNights: number
  madinahNights: number
  airlineId?: string | null
  makkahHotelId?: string | null
  madinahHotelId?: string | null
  makkahHotelNameSnapshot?: string | null
  makkahDistanceMeters?: number | null
  makkahStars?: number | null
  makkahIsShuttle?: boolean
  madinahHotelNameSnapshot?: string | null
  madinahDistanceMeters?: number | null
  madinahStars?: number | null
  madinahIsShuttle?: boolean
  includesVisa: boolean
  includesTransport: boolean
  includesZiyarat: boolean
  sharingPricePkr?: number
  quintPricePkr?: number
  quadPricePkr: number
  triplePricePkr: number
  doublePricePkr: number
  childWithoutBedPricePkr?: number
  infantPricePkr?: number
  supplierId?: string | null
  vendorExternalRef?: string | null
  netSharingPkr?: number | null
  netQuintPkr?: number | null
  netQuadPkr?: number | null
  netTriplePkr?: number | null
  netDoublePkr?: number | null
  netChildWithoutBedPkr?: number | null
  netInfantPkr?: number | null
  markupMode?: "fixed_pkr" | "percent" | null
  markupValue?: number | null
  lastSyncedAt?: Date | string | null
  giftedInclusions?: string[]
  multiHotelOptions?: Array<{
    pkgCode: string
    label: string
    makkahHotelName: string
    makkahDistance: string
    makkahShuttle?: boolean
    madinahHotelName: string
    madinahDistance: string
    madinahShuttle?: boolean
    sharingPricePkr: number
    quintPricePkr?: number
    quadPricePkr: number
    triplePricePkr: number
    doublePricePkr: number
    vendorExternalRef?: string
    netSharingPkr?: number | null
    netQuintPkr?: number | null
    netQuadPkr?: number | null
    netTriplePkr?: number | null
    netDoublePkr?: number | null
  }>
  highlights: string[]
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
}

interface GroupPackageDialogProps {
  pkg?: GroupPackageData
  airlines: { id: string; name: string; iataCode: string }[]
  hotels: { id: string; name: string; city: string; starRating: number }[]
  trigger?: React.ReactNode
}

function GroupPackageFormBody({
  pkg,
  airlines,
  hotels,
  onSuccess,
}: {
  pkg?: GroupPackageData
  airlines: { id: string; name: string; iataCode: string }[]
  hotels: { id: string; name: string; city: string; starRating: number }[]
  onSuccess: () => void
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [title, setTitle] = useState(pkg?.title ?? "")
  const [slug, setSlug] = useState(pkg?.slug ?? "")
  const [tier, setTier] = useState<
    "economy" | "bronze" | "silver" | "gold" | "vip_5star"
  >(pkg?.tier ?? "vip_5star")
  const [packageMode, setPackageMode] = useState<"with_flight" | "land_only">(
    pkg?.packageMode ?? "with_flight"
  )
  const [durationDays, setDurationDays] = useState(pkg?.durationDays ?? 14)
  const [makkahNights, setMakkahNights] = useState(pkg?.makkahNights ?? 8)
  const [madinahNights, setMadinahNights] = useState(pkg?.madinahNights ?? 6)
  const [airlineId, setAirlineId] = useState(pkg?.airlineId ?? "")
  const [makkahHotelId, setMakkahHotelId] = useState(pkg?.makkahHotelId ?? "")
  const [madinahHotelId, setMadinahHotelId] = useState(
    pkg?.madinahHotelId ?? ""
  )
  const [makkahHotelNameSnapshot, setMakkahHotelNameSnapshot] = useState(
    pkg?.makkahHotelNameSnapshot ?? ""
  )
  const [madinahHotelNameSnapshot, setMadinahHotelNameSnapshot] = useState(
    pkg?.madinahHotelNameSnapshot ?? ""
  )
  const [includesVisa, setIncludesVisa] = useState(pkg?.includesVisa ?? true)
  const [includesTransport, setIncludesTransport] = useState(
    pkg?.includesTransport ?? true
  )
  const [includesZiyarat, setIncludesZiyarat] = useState(
    pkg?.includesZiyarat ?? true
  )

  const [sharingPricePkr, setSharingPricePkr] = useState<number>(
    pkg?.sharingPricePkr ?? 258299
  )
  const [quintPricePkr, setQuintPricePkr] = useState<number>(
    pkg?.quintPricePkr ?? 0
  )
  const [quadPricePkr, setQuadPricePkr] = useState<number>(
    pkg?.quadPricePkr ?? 385000
  )
  const [triplePricePkr, setTriplePricePkr] = useState<number>(
    pkg?.triplePricePkr ?? 425000
  )
  const [doublePricePkr, setDoublePricePkr] = useState<number>(
    pkg?.doublePricePkr ?? 495000
  )
  const [childWithoutBedPricePkr, setChildWithoutBedPricePkr] =
    useState<number>(pkg?.childWithoutBedPricePkr ?? 0)
  const [infantPricePkr, setInfantPricePkr] = useState<number>(
    pkg?.infantPricePkr ?? 65000
  )

  const [giftedInclusionsStr, setGiftedInclusionsStr] = useState(
    pkg?.giftedInclusions && pkg.giftedInclusions.length > 0
      ? pkg.giftedInclusions.join(", ")
      : "5L Zamzam Water Canister, Luxury Al-Ramlah Pilgrim Backpack, Haramain Bullet Train Ticket"
  )

  const [highlightsStr, setHighlightsStr] = useState(
    pkg?.highlights && pkg.highlights.length > 0
      ? pkg.highlights.join(", ")
      : "Direct Saudi Airlines, 50m Clock Tower Hotel, Dedicated Scholar Guide, Private Ziyarat Coach"
  )

  const [isFeatured, setIsFeatured] = useState(pkg?.isFeatured ?? true)
  const [isActive, setIsActive] = useState(pkg?.isActive ?? true)
  const [sortOrder, setSortOrder] = useState(pkg?.sortOrder ?? 0)

  function handleTitleChange(val: string) {
    setTitle(val)
    if (!pkg) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
      )
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const highlights = highlightsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    const giftedInclusions = giftedInclusionsStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    try {
      const res = await upsertGroupPackage({
        id: pkg?.id,
        title,
        slug,
        tier,
        packageMode,
        durationDays,
        makkahNights,
        madinahNights,
        airlineId: airlineId || undefined,
        makkahHotelId: makkahHotelId || undefined,
        madinahHotelId: madinahHotelId || undefined,
        makkahHotelNameSnapshot: makkahHotelNameSnapshot.trim() || null,
        madinahHotelNameSnapshot: madinahHotelNameSnapshot.trim() || null,
        includesVisa,
        includesTransport,
        includesZiyarat,
        sharingPricePkr,
        quintPricePkr,
        quadPricePkr,
        triplePricePkr,
        doublePricePkr,
        childWithoutBedPricePkr,
        infantPricePkr,
        giftedInclusions,
        multiHotelOptions: pkg?.multiHotelOptions ?? [],
        highlights,
        isFeatured,
        isActive,
        sortOrder,
      })
      if (res.success) {
        toast.add({
          title: pkg ? "Package updated" : "Package created",
          description: title,
          type: "success",
        })
        onSuccess()
        router.refresh()
      } else {
        const maybeError =
          "error" in res && typeof res.error === "string"
            ? res.error
            : "Failed to save package."
        setError(maybeError)
        toast.add({ title: "Save failed", description: maybeError, type: "error" })
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save package."
      setError(msg)
      toast.add({ title: "Save failed", description: msg, type: "error" })
    } finally {
      setLoading(false)
    }
  }

  const makkahHotels = hotels.filter((h) => h.city === "makkah")
  const madinahHotels = hotels.filter((h) => h.city === "madinah")

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          {pkg ? `Edit ${pkg.title}` : "Create Group Package"}
        </DialogTitle>
        <DialogDescription>
          Configure package mode, tier, hotel stays, airline partner, 5-tier
          room matrix, and gifted inclusions.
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

      <form onSubmit={handleSubmit} className="space-y-4 py-2">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="gp-title">Package Title</Label>
            <Input
              id="gp-title"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. 14 Days Super Deluxe Executive Umrah"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gp-slug">URL Slug</Label>
            <Input
              id="gp-slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="14-days-executive-umrah"
              className="font-mono text-xs"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="space-y-1.5">
            <Label htmlFor="gp-mode">Mode</Label>
            <NativeSelect
              id="gp-mode"
              value={packageMode}
              onChange={(e) =>
                setPackageMode(e.target.value as "with_flight" | "land_only")
              }
              className="w-full [&_select]:h-9 [&_select]:bg-background [&_select]:text-xs"
            >
              <NativeSelectOption value="with_flight">
                With Flight
              </NativeSelectOption>
              <NativeSelectOption value="land_only">
                Land Only
              </NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gp-tier">Tier</Label>
            <NativeSelect
              id="gp-tier"
              value={tier}
              onChange={(e) =>
                setTier(
                  e.target.value as
                    | "economy"
                    | "bronze"
                    | "silver"
                    | "gold"
                    | "vip_5star"
                )
              }
              className="w-full [&_select]:h-9 [&_select]:bg-background [&_select]:text-xs"
            >
              <NativeSelectOption value="economy">
                Economy Standard
              </NativeSelectOption>
              <NativeSelectOption value="bronze">
                Bronze Comfort
              </NativeSelectOption>
              <NativeSelectOption value="silver">
                Silver Executive
              </NativeSelectOption>
              <NativeSelectOption value="gold">Gold Elite</NativeSelectOption>
              <NativeSelectOption value="vip_5star">
                VIP 5-Star Luxury
              </NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gp-duration">Total Days</Label>
            <Input
              id="gp-duration"
              type="number"
              min={1}
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="font-mono tabular-nums"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gp-makkah">Makkah Nights</Label>
            <Input
              id="gp-makkah"
              type="number"
              min={0}
              value={makkahNights}
              onChange={(e) => setMakkahNights(Number(e.target.value))}
              className="font-mono tabular-nums"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gp-madinah">Madinah Nights</Label>
            <Input
              id="gp-madinah"
              type="number"
              min={0}
              value={madinahNights}
              onChange={(e) => setMadinahNights(Number(e.target.value))}
              className="font-mono tabular-nums"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="gp-airline">Partner Airline</Label>
            <NativeSelect
              id="gp-airline"
              value={airlineId}
              onChange={(e) => setAirlineId(e.target.value)}
              className="w-full [&_select]:h-9 [&_select]:bg-background [&_select]:text-xs"
            >
              <NativeSelectOption value="">Select Airline…</NativeSelectOption>
              {airlines.map((a) => (
                <NativeSelectOption key={a.id} value={a.id}>
                  {a.name} ({a.iataCode})
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gp-makkah-hotel">Makkah Hotel</Label>
            <NativeSelect
              id="gp-makkah-hotel"
              value={makkahHotelId}
              onChange={(e) => setMakkahHotelId(e.target.value)}
              className="w-full [&_select]:h-9 [&_select]:bg-background [&_select]:text-xs"
            >
              <NativeSelectOption value="">
                Select or use snapshot…
              </NativeSelectOption>
              {makkahHotels.map((h) => (
                <NativeSelectOption key={h.id} value={h.id}>
                  {h.name} ({h.starRating}★)
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gp-madinah-hotel">Madinah Hotel</Label>
            <NativeSelect
              id="gp-madinah-hotel"
              value={madinahHotelId}
              onChange={(e) => setMadinahHotelId(e.target.value)}
              className="w-full [&_select]:h-9 [&_select]:bg-background [&_select]:text-xs"
            >
              <NativeSelectOption value="">
                Select or use snapshot…
              </NativeSelectOption>
              {madinahHotels.map((h) => (
                <NativeSelectOption key={h.id} value={h.id}>
                  {h.name} ({h.starRating}★)
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="gp-makkah-snap" className="text-xs">
              Makkah Hotel Snapshot (if not linked)
            </Label>
            <Input
              id="gp-makkah-snap"
              value={makkahHotelNameSnapshot}
              onChange={(e) => setMakkahHotelNameSnapshot(e.target.value)}
              placeholder="e.g. Voco Makkah by IHG"
              className="text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="gp-madinah-snap" className="text-xs">
              Madinah Hotel Snapshot (if not linked)
            </Label>
            <Input
              id="gp-madinah-snap"
              value={madinahHotelNameSnapshot}
              onChange={(e) => setMadinahHotelNameSnapshot(e.target.value)}
              placeholder="e.g. Saja Al Madinah"
              className="text-xs"
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl bg-secondary/55 p-4">
          <span className="text-xs font-semibold text-foreground">
            Rate per Pilgrim by Room Category (PKR — 0 shows &ldquo;On
            Request&rdquo;)
          </span>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="space-y-1">
              <Label htmlFor="gp-sharing" className="text-xs font-medium">
                Sharing
              </Label>
              <Input
                id="gp-sharing"
                type="number"
                min={0}
                value={sharingPricePkr}
                onChange={(e) => setSharingPricePkr(Number(e.target.value))}
                className="font-mono text-sm font-semibold tabular-nums"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gp-quint" className="text-xs font-medium">
                Quint (5 Beds)
              </Label>
              <Input
                id="gp-quint"
                type="number"
                min={0}
                value={quintPricePkr}
                onChange={(e) => setQuintPricePkr(Number(e.target.value))}
                className="font-mono text-sm font-semibold tabular-nums"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gp-quad" className="text-xs font-medium">
                Quad (4 Beds)
              </Label>
              <Input
                id="gp-quad"
                type="number"
                min={0}
                value={quadPricePkr}
                onChange={(e) => setQuadPricePkr(Number(e.target.value))}
                className="font-mono text-sm font-semibold tabular-nums"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gp-triple" className="text-xs font-medium">
                Triple (3 Beds)
              </Label>
              <Input
                id="gp-triple"
                type="number"
                min={0}
                value={triplePricePkr}
                onChange={(e) => setTriplePricePkr(Number(e.target.value))}
                className="font-mono text-sm font-semibold tabular-nums"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gp-double" className="text-xs font-medium">
                Double (2 Beds)
              </Label>
              <Input
                id="gp-double"
                type="number"
                min={0}
                value={doublePricePkr}
                onChange={(e) => setDoublePricePkr(Number(e.target.value))}
                className="font-mono text-sm font-semibold tabular-nums"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-border/60 pt-2 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="gp-child-nobed" className="text-xs font-medium">
                Child Without Bed (PKR)
              </Label>
              <Input
                id="gp-child-nobed"
                type="number"
                min={0}
                value={childWithoutBedPricePkr}
                onChange={(e) =>
                  setChildWithoutBedPricePkr(Number(e.target.value))
                }
                className="font-mono text-sm tabular-nums"
                required
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                <Baby className="size-3.5 text-gold-text" aria-hidden="true" />
                <Label htmlFor="gp-infant">
                  Infant Price (&lt;2 yrs) (PKR)
                </Label>
              </div>
              <Input
                id="gp-infant"
                type="number"
                min={0}
                value={infantPricePkr}
                onChange={(e) => setInfantPricePkr(Number(e.target.value))}
                className="font-mono text-sm tabular-nums"
                required
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Gift className="size-3.5 text-gold-text" aria-hidden="true" />
            <Label htmlFor="gp-gifted">
              Gifted Inclusions &amp; Complimentary Amenities
            </Label>
          </div>
          <Input
            id="gp-gifted"
            value={giftedInclusionsStr}
            onChange={(e) => setGiftedInclusionsStr(e.target.value)}
            placeholder="e.g. 5L Zamzam Water, Luxury Pilgrim Kit & Ihram"
          />
        </div>

        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-3">
          <Label
            htmlFor="gp-includes-visa"
            className="flex cursor-pointer items-center gap-2 text-xs font-normal"
          >
            <Checkbox
              id="gp-includes-visa"
              checked={includesVisa}
              onCheckedChange={(checked) => setIncludesVisa(checked === true)}
            />
            <span>Includes Saudi Visa</span>
          </Label>
          <Label
            htmlFor="gp-includes-transport"
            className="flex cursor-pointer items-center gap-2 text-xs font-normal"
          >
            <Checkbox
              id="gp-includes-transport"
              checked={includesTransport}
              onCheckedChange={(checked) =>
                setIncludesTransport(checked === true)
              }
            />
            <span>Includes Transport</span>
          </Label>
          <Label
            htmlFor="gp-includes-ziyarat"
            className="flex cursor-pointer items-center gap-2 text-xs font-normal"
          >
            <Checkbox
              id="gp-includes-ziyarat"
              checked={includesZiyarat}
              onCheckedChange={(checked) => setIncludesZiyarat(checked === true)}
            />
            <span>Includes Ziyarat</span>
          </Label>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="gp-highlights">Highlights (comma-separated)</Label>
          <Input
            id="gp-highlights"
            value={highlightsStr}
            onChange={(e) => setHighlightsStr(e.target.value)}
            placeholder="Direct Flight, Luxury Haram Hotel, Scholar Guide"
          />
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3">
          <div className="flex items-center gap-4">
            <Label
              htmlFor="gp-is-active"
              className="flex cursor-pointer items-center gap-2 text-xs"
            >
              <Checkbox
                id="gp-is-active"
                checked={isActive}
                onCheckedChange={(checked) => setIsActive(checked === true)}
              />
              <span className="font-medium">Active Package</span>
            </Label>
            <Label
              htmlFor="gp-is-featured"
              className="flex cursor-pointer items-center gap-2 text-xs"
            >
              <Checkbox
                id="gp-is-featured"
                checked={isFeatured}
                onCheckedChange={(checked) => setIsFeatured(checked === true)}
              />
              <span className="font-medium">Featured on Home</span>
            </Label>
          </div>
          <div className="flex items-center gap-1.5">
            <Label htmlFor="gp-sort" className="text-xs">
              Sort:
            </Label>
            <Input
              id="gp-sort"
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="h-7 w-14 font-mono text-xs tabular-nums"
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
            <span>{pkg ? "Save Changes" : "Create Package"}</span>
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

export function GroupPackageDialog({
  pkg,
  airlines,
  hotels,
  trigger,
}: GroupPackageDialogProps) {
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
              <span>Create Package</span>
            </Button>
          )
        }
      />
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <GroupPackageFormBody
          key={`${pkg?.id ?? "new"}-${formSession}`}
          pkg={pkg}
          airlines={airlines}
          hotels={hotels}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
