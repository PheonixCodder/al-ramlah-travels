"use client"

import * as React from "react"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { HotelData, HotelDialog } from "./hotel-dialog"
import {
  deleteHotel,
  reorderCatalogEntities,
  toggleHotelActive,
} from "@/app/actions/catalog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { toast } from "@/components/ui/toast"
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Bus,
  CheckCircle2,
  Coins,
  Edit2,
  Footprints,
  Images,
  MapPin,
  Search,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react"

interface HotelsClientProps {
  initialHotels: HotelData[]
}

export function HotelsClient({ initialHotels }: HotelsClientProps) {
  const router = useRouter()
  const [hotels, setHotels] = useState<HotelData[]>(initialHotels)
  const [prevInitialHotels, setPrevInitialHotels] = useState(initialHotels)
  if (prevInitialHotels !== initialHotels) {
    setPrevInitialHotels(initialHotels)
    setHotels(initialHotels)
  }

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCity, setSelectedCity] = useState<
    "all" | "makkah" | "madinah"
  >("all")
  const [selectedRating, setSelectedRating] = useState<string>("all")
  const [notice, setNotice] = useState<{
    tone: "error" | "info"
    text: string
  } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    name: string
  } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [, startTransition] = useTransition()

  const filteredHotels = hotels.filter((h) => {
    const matchesCity = selectedCity === "all" || h.city === selectedCity
    const matchesRating =
      selectedRating === "all" || h.starRating.toString() === selectedRating
    const matchesSearch =
      h.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      h.distanceLabel.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (h.locationNotes &&
        h.locationNotes.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchesCity && matchesRating && matchesSearch
  })

  function handleToggle(id: string, currentStatus: boolean) {
    const nextStatus = !currentStatus
    setNotice(null)
    startTransition(async () => {
      const res = await toggleHotelActive(id, nextStatus)
      if (res.success) {
        setHotels((prev) =>
          prev.map((h) => (h.id === id ? { ...h, isActive: nextStatus } : h))
        )
        toast.add({
          title: nextStatus ? "Hotel activated" : "Hotel hidden",
          type: "success",
        })
        router.refresh()
      } else {
        const msg = res.error || "Unable to update hotel visibility."
        setNotice({ tone: "error", text: msg })
        toast.add({ title: "Status update failed", description: msg, type: "error" })
      }
    })
  }

  function handleMove(hotelId: string, direction: -1 | 1) {
    const idx = hotels.findIndex((h) => h.id === hotelId)
    const targetIdx = idx + direction
    if (idx < 0 || targetIdx < 0 || targetIdx >= hotels.length) return
    const nextList = [...hotels]
    const [moved] = nextList.splice(idx, 1)
    if (!moved) return
    nextList.splice(targetIdx, 0, moved)
    const reindexed = nextList.map((item, i) => ({ ...item, sortOrder: i }))
    setHotels(reindexed)
    const orderedIds = reindexed
      .map((h) => h.id)
      .filter((id): id is string => Boolean(id))

    startTransition(async () => {
      const res = await reorderCatalogEntities({
        entityType: "hotels",
        orderedIds,
      })
      if (!res.success) {
        const msg = res.error || "Failed to reorder hotels."
        setNotice({ tone: "error", text: msg })
        toast.add({ title: "Reorder failed", description: msg, type: "error" })
        return
      }
      router.refresh()
    })
  }

  function requestDelete(id: string, name: string) {
    setDeleteTarget({ id, name })
  }

  async function confirmDelete() {
    if (!deleteTarget) return
    const target = deleteTarget
    setIsDeleting(true)
    setNotice(null)

    try {
      const res = await deleteHotel(target.id)
      if (res.softDeleted) {
        setHotels((prev) =>
          prev.map((h) => (h.id === target.id ? { ...h, isActive: false } : h))
        )
        const msg =
          res.error ||
          "Hotel is referenced by packages or applications, so it was deactivated instead."
        setNotice({ tone: "info", text: msg })
        toast.add({ title: "Hotel deactivated", description: msg, type: "info" })
      } else if (!res.success) {
        const msg = res.error || "Failed to delete hotel."
        setNotice({ tone: "error", text: msg })
        toast.add({ title: "Delete failed", description: msg, type: "error" })
        return
      } else {
        setHotels((prev) => prev.filter((h) => h.id !== target.id))
        toast.add({ title: "Hotel deleted", description: target.name, type: "success" })
      }
      setDeleteTarget(null)
      router.refresh()
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Quick Stats */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Hotels Catalog
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage luxury pilgrim accommodations in Makkah Al-Mukarramah and
            Madinah Al-Munawwarah.
          </p>
        </div>
        <HotelDialog />
      </div>

      {notice && (
        <Alert
          variant={notice.tone === "error" ? "destructive" : "default"}
          className={
            notice.tone === "error"
              ? "border-status-danger-border bg-status-danger-bg text-status-danger"
              : "border-status-warning-border bg-status-warning-bg text-status-warning"
          }
        >
          <AlertDescription className="text-xs font-medium text-current">
            {notice.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={selectedCity}
          onValueChange={(v) =>
            setSelectedCity(v as "all" | "makkah" | "madinah")
          }
        >
          <TabsList className="h-auto rounded-lg bg-muted p-1 text-xs">
            <TabsTrigger
              value="all"
              className="h-auto flex-none cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
            >
              All Cities ({hotels.length})
            </TabsTrigger>
            <TabsTrigger
              value="makkah"
              className="flex h-auto flex-none cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
            >
              <span
                className={`size-2 rounded-full ${
                  selectedCity === "makkah" ? "bg-gold" : "bg-status-success"
                }`}
              />
              Makkah ({hotels.filter((h) => h.city === "makkah").length})
            </TabsTrigger>
            <TabsTrigger
              value="madinah"
              className="flex h-auto flex-none cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
            >
              <span
                className={`size-2 rounded-full ${
                  selectedCity === "madinah" ? "bg-gold" : "bg-status-warning"
                }`}
              />
              Madinah ({hotels.filter((h) => h.city === "madinah").length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <InputGroup className="h-9 w-full bg-background sm:w-60">
            <InputGroupAddon align="inline-start">
              <Search className="size-3.5 text-muted-foreground" aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              placeholder="Search hotel or landmark"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="text-xs"
            />
            {searchQuery && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  aria-label="Clear hotel search"
                  onClick={() => setSearchQuery("")}
                >
                  <X className="size-3" aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>

          <Select
            items={[
              { value: "all", label: "All Stars" },
              { value: "5", label: "5 Stars" },
              { value: "4", label: "4 Stars" },
              { value: "3", label: "3 Stars" },
              { value: "2", label: "2 Stars" },
              { value: "1", label: "Economy" },
            ]}
            value={selectedRating}
            onValueChange={(v) => {
              if (v !== null) setSelectedRating(v)
            }}
          >
            <SelectTrigger
              aria-label="Filter hotels by star rating"
              className="data-[size=default]:h-9 min-w-[115px] bg-background text-xs font-medium"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All Stars</SelectItem>
                <SelectItem value="5">5 Stars</SelectItem>
                <SelectItem value="4">4 Stars</SelectItem>
                <SelectItem value="3">3 Stars</SelectItem>
                <SelectItem value="2">2 Stars</SelectItem>
                <SelectItem value="1">Economy</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Grid of Hotels */}
      {filteredHotels.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed border-border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2 className="size-6 text-muted-foreground" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No hotels found</EmptyTitle>
            <EmptyDescription className="text-xs">
              Try adjusting your search criteria or add a new property to the
              inventory.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredHotels.map((hotel) => {
            const globalIdx = hotels.findIndex((h) => h.id === hotel.id)
            return (
              <div
                key={hotel.id}
                className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md motion-reduce:transition-none ${
                  hotel.isActive
                    ? "border-border hover:border-gold-border"
                    : "border-border/60 bg-muted/30"
                }`}
              >
                <div>
                  <div className="relative h-44 w-full bg-muted">
                    <Image
                      src={hotel.imageUrl}
                      alt={hotel.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/85 via-transparent to-primary/25" />

                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <Badge
                        className={`text-[10px] font-semibold capitalize ${
                          hotel.city === "makkah"
                            ? "border border-gold-border bg-primary text-primary-foreground"
                            : "border border-status-warning-border bg-status-warning-bg text-status-warning"
                        }`}
                      >
                        <MapPin className="mr-1 size-3" aria-hidden="true" />
                        {hotel.city}
                      </Badge>
                      {hotel.isFeatured && (
                        <Badge className="border border-gold-border bg-gold text-[10px] font-semibold text-foreground">
                          Featured
                        </Badge>
                      )}
                      {hotel.galleryUrls && hotel.galleryUrls.length > 0 && (
                        <Badge className="bg-primary font-mono text-[10px] text-primary-foreground tabular-nums">
                          <Images
                            className="mr-1 size-2.5"
                            aria-hidden="true"
                          />
                          {hotel.galleryUrls.length}
                        </Badge>
                      )}
                    </div>

                    <div className="absolute top-2.5 right-2.5 flex items-center gap-0.5 rounded-full bg-primary/95 px-2 py-0.5">
                      {Array.from({ length: hotel.starRating }).map((_, i) => (
                        <Star
                          key={i}
                          className="size-3 fill-gold text-gold"
                          aria-hidden="true"
                        />
                      ))}
                    </div>

                    <div className="absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between text-xs font-medium text-primary-foreground">
                      <div className="flex items-center gap-1">
                        {hotel.accessType === "walking" ? (
                          <Footprints
                            className="size-3.5 text-gold"
                            aria-hidden="true"
                          />
                        ) : (
                          <Bus
                            className="size-3.5 text-gold"
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{hotel.distanceLabel}</span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-primary-foreground/90 tabular-nums">
                        {hotel.distanceMeters}m
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base leading-snug font-semibold text-foreground">
                        {hotel.name}
                      </h3>
                    </div>

                    {hotel.locationNotes && (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin
                          className="size-3 shrink-0 text-gold-text"
                          aria-hidden="true"
                        />
                        <span className="truncate">{hotel.locationNotes}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {hotel.allowsPrivateRooms && (
                        <span className="rounded bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                          Private
                        </span>
                      )}
                      {hotel.allowsSharedRooms && (
                        <span className="rounded bg-muted px-2 py-0.5 font-medium text-muted-foreground">
                          Shared
                        </span>
                      )}
                      {hotel.availableRoomTypes.map((rt) => (
                        <span
                          key={rt}
                          className="rounded bg-secondary px-1.5 py-0.5 text-[10px] text-foreground/80 capitalize"
                        >
                          {rt}
                        </span>
                      ))}
                    </div>

                    <div className="space-y-1.5 rounded-lg bg-secondary/45 p-2.5 text-xs">
                      <div className="flex items-center justify-between border-b border-border/50 pb-1 text-[11px] font-semibold text-foreground">
                        <span className="flex items-center gap-1 text-gold-text">
                          <Coins className="size-3" aria-hidden="true" />
                          Rates (SAR / Night)
                        </span>
                        {hotel.roomPriceSar ? (
                          <span className="text-muted-foreground">
                            Room:{" "}
                            <span className="font-mono tabular-nums">
                              SAR {hotel.roomPriceSar}
                            </span>
                          </span>
                        ) : null}
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-center text-[11px]">
                        <div className="rounded bg-background p-1">
                          <span className="block font-sans text-[9px] text-muted-foreground">
                            Share
                          </span>
                          <span className="font-mono font-bold text-foreground tabular-nums">
                            {hotel.sharingPriceSar
                              ? `${hotel.sharingPriceSar}`
                              : "-"}
                          </span>
                        </div>
                        <div className="rounded bg-background p-1">
                          <span className="block font-sans text-[9px] text-muted-foreground">
                            Quad
                          </span>
                          <span className="font-mono font-bold text-foreground tabular-nums">
                            {hotel.quadPriceSar ? `${hotel.quadPriceSar}` : "-"}
                          </span>
                        </div>
                        <div className="rounded bg-background p-1">
                          <span className="block font-sans text-[9px] text-muted-foreground">
                            Triple
                          </span>
                          <span className="font-mono font-bold text-foreground tabular-nums">
                            {hotel.triplePriceSar
                              ? `${hotel.triplePriceSar}`
                              : "-"}
                          </span>
                        </div>
                        <div className="rounded bg-background p-1">
                          <span className="block font-sans text-[9px] text-muted-foreground">
                            Double
                          </span>
                          <span className="font-mono font-bold text-foreground tabular-nums">
                            {hotel.doublePriceSar
                              ? `${hotel.doublePriceSar}`
                              : "-"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions Bar */}
                <div className="flex items-center justify-between border-t border-border/80 bg-muted/10 px-4 py-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      hotel.id && handleToggle(hotel.id, hotel.isActive)
                    }
                    className="flex cursor-pointer items-center gap-1.5 rounded font-medium transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    {hotel.isActive ? (
                      <>
                        <CheckCircle2
                          className="size-4 text-status-success"
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-status-success">
                          Active
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle
                          className="size-4 text-muted-foreground"
                          aria-hidden="true"
                        />
                        <span className="text-muted-foreground">Hidden</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    {hotel.id && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          disabled={globalIdx <= 0}
                          onClick={() => hotel.id && handleMove(hotel.id, -1)}
                          className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          title="Move Earlier"
                        >
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          disabled={globalIdx >= hotels.length - 1}
                          onClick={() => hotel.id && handleMove(hotel.id, 1)}
                          className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          title="Move Later"
                        >
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        </Button>
                      </>
                    )}
                    <HotelDialog
                      hotel={hotel}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          title="Edit Hotel"
                        >
                          <Edit2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() =>
                        hotel.id && requestDelete(hotel.id, hotel.name)
                      }
                      className="size-7 cursor-pointer text-status-danger hover:bg-status-danger-bg hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      title="Delete Hotel"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-status-danger-bg text-status-danger">
              <Trash2 className="size-5" aria-hidden="true" />
            </AlertDialogMedia>
            <AlertDialogTitle>Remove hotel from catalog?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes{" "}
              <span className="font-semibold text-foreground">
                &ldquo;{deleteTarget?.name}&rdquo;
              </span>{" "}
              from your hotel inventory. Referenced properties are safely deactivated.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={confirmDelete}
            >
              {isDeleting ? "Removing…" : "Remove Hotel"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
