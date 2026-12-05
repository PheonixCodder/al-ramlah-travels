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
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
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
  ChevronLeft,
  ChevronRight,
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

const PAGE_SIZE = 24

type PropertyFilterValue =
  "all" | "walking" | "shuttle" | "featured" | "missing_photo"

function isRenderableHotelImage(raw: string | null | undefined): boolean {
  const trimmed = raw?.trim() ?? ""
  if (!trimmed) return false
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.startsWith("/\\")
  }
  try {
    const parsed = new URL(trimmed)
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      Boolean(parsed.hostname)
    )
  } catch {
    return false
  }
}

interface HotelsClientProps {
  initialHotels: HotelData[]
  canManageCatalog?: boolean
}

export function HotelsClient({
  initialHotels,
  canManageCatalog = false,
}: HotelsClientProps) {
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
  const [selectedPropertyFilter, setSelectedPropertyFilter] =
    useState<PropertyFilterValue>("all")
  const [currentPage, setCurrentPage] = useState(1)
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

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const isFiltered =
    normalizedQuery.length > 0 ||
    selectedCity !== "all" ||
    selectedRating !== "all" ||
    selectedPropertyFilter !== "all"

  const filteredHotels = hotels.filter((h) => {
    const matchesCity = selectedCity === "all" || h.city === selectedCity
    const matchesRating =
      selectedRating === "all" || h.starRating.toString() === selectedRating
    const matchesSearch =
      normalizedQuery.length === 0 ||
      h.name.toLowerCase().includes(normalizedQuery) ||
      h.distanceLabel.toLowerCase().includes(normalizedQuery) ||
      (h.locationNotes &&
        h.locationNotes.toLowerCase().includes(normalizedQuery))

    let matchesPropertyFilter = true
    if (selectedPropertyFilter === "walking") {
      matchesPropertyFilter = h.accessType === "walking"
    } else if (selectedPropertyFilter === "shuttle") {
      matchesPropertyFilter = h.accessType === "shuttle"
    } else if (selectedPropertyFilter === "featured") {
      matchesPropertyFilter = h.isFeatured
    } else if (selectedPropertyFilter === "missing_photo") {
      matchesPropertyFilter = !h.imageUrl || h.imageUrl.trim().length === 0
    }

    return (
      matchesCity && matchesRating && matchesSearch && matchesPropertyFilter
    )
  })

  const totalFiltered = filteredHotels.length
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const startIdx = (safePage - 1) * PAGE_SIZE
  const paginatedHotels = filteredHotels.slice(startIdx, startIdx + PAGE_SIZE)
  const showingFrom = totalFiltered === 0 ? 0 : startIdx + 1
  const showingTo = Math.min(startIdx + PAGE_SIZE, totalFiltered)

  const makkahCount = hotels.filter((h) => h.city === "makkah").length
  const madinahCount = hotels.filter((h) => h.city === "madinah").length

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
        toast.add({
          title: "Status update failed",
          description: msg,
          type: "error",
        })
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
        toast.add({
          title: "Hotel deactivated",
          description: msg,
          type: "info",
        })
      } else if (!res.success) {
        const msg = res.error || "Failed to delete hotel."
        setNotice({ tone: "error", text: msg })
        toast.add({ title: "Delete failed", description: msg, type: "error" })
        return
      } else {
        setHotels((prev) => prev.filter((h) => h.id !== target.id))
        toast.add({
          title: "Hotel deleted",
          description: target.name,
          type: "success",
        })
      }
      setDeleteTarget(null)
      router.refresh()
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Quick Stats */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Hotels Catalog
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage luxury pilgrim accommodations in Makkah Al-Mukarramah and
            Madinah Al-Munawwarah.
          </p>
        </div>
        {canManageCatalog && <HotelDialog />}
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
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={selectedCity}
          onValueChange={(v) => {
            setSelectedCity(v as "all" | "makkah" | "madinah")
            setCurrentPage(1)
          }}
        >
          <TabsList className="h-auto flex-wrap rounded-lg bg-muted p-1 text-xs">
            <TabsTrigger
              value="all"
              className="h-auto flex-none cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium tabular-nums data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
            >
              All Cities ({hotels.length})
            </TabsTrigger>
            <TabsTrigger
              value="makkah"
              className="h-auto flex-none cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium tabular-nums data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
            >
              Makkah ({makkahCount})
            </TabsTrigger>
            <TabsTrigger
              value="madinah"
              className="h-auto flex-none cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium tabular-nums data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
            >
              Madinah ({madinahCount})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <InputGroup className="h-9 w-full bg-background sm:w-56">
            <InputGroupAddon align="inline-start">
              <Search
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              placeholder="Search hotel or landmark"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              className="text-xs"
            />
            {searchQuery && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  aria-label="Clear hotel search"
                  onClick={() => {
                    setSearchQuery("")
                    setCurrentPage(1)
                  }}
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
              if (v !== null) {
                setSelectedRating(v)
                setCurrentPage(1)
              }
            }}
          >
            <SelectTrigger
              aria-label="Filter hotels by star rating"
              className="min-w-[110px] bg-background text-xs font-medium data-[size=default]:h-9"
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

          <Select
            items={[
              { value: "all", label: "All Properties" },
              { value: "walking", label: "Walking Only" },
              { value: "shuttle", label: "Shuttle Only" },
              { value: "featured", label: "Featured Only" },
              { value: "missing_photo", label: "Missing Cover Photo" },
            ]}
            value={selectedPropertyFilter}
            onValueChange={(v) => {
              if (v !== null) {
                setSelectedPropertyFilter(v as PropertyFilterValue)
                setCurrentPage(1)
              }
            }}
          >
            <SelectTrigger
              aria-label="Filter hotels by access or cover photo status"
              className="min-w-[155px] bg-background text-xs font-medium data-[size=default]:h-9"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All Properties</SelectItem>
                <SelectItem value="walking">Walking Only</SelectItem>
                <SelectItem value="shuttle">Shuttle Only</SelectItem>
                <SelectItem value="featured">Featured Only</SelectItem>
                <SelectItem value="missing_photo">
                  Missing Cover Photo
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Grid of Hotels */}
      {totalFiltered === 0 ? (
        <Empty className="rounded-2xl border border-dashed border-border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2
                className="size-6 text-muted-foreground"
                aria-hidden="true"
              />
            </EmptyMedia>
            <EmptyTitle>No hotels found</EmptyTitle>
            <EmptyDescription className="text-xs">
              {canManageCatalog
                ? "Try adjusting your search criteria or add a new property to the inventory."
                : "Try adjusting your search criteria."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {paginatedHotels.map((hotel) => {
              const globalIdx = hotels.findIndex((h) => h.id === hotel.id)
              const trimmedImageUrl = hotel.imageUrl?.trim() ?? ""
              const hasImage =
                trimmedImageUrl.length > 0 &&
                isRenderableHotelImage(trimmedImageUrl)

              return (
                <div
                  key={hotel.id}
                  className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md motion-reduce:transition-none ${
                    hotel.isActive
                      ? "border-border hover:border-gold-border"
                      : "border-border/60 bg-muted/30"
                  }`}
                >
                  <div className="flex flex-col">
                    <div
                      className={`relative h-44 w-full ${
                        hasImage
                          ? "bg-muted"
                          : "flex flex-col items-center justify-center gap-1.5 border-b border-border/60 bg-secondary/80 pb-5 text-muted-foreground"
                      }`}
                    >
                      {hasImage ? (
                        <>
                          <Image
                            src={trimmedImageUrl}
                            alt={hotel.name}
                            fill
                            unoptimized={shouldBypassNextImageOptimization(
                              trimmedImageUrl
                            )}
                            className="object-cover"
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-primary/85 via-transparent to-primary/25" />
                        </>
                      ) : (
                        <>
                          <Building2
                            className="size-7 text-primary/40"
                            aria-hidden="true"
                          />
                          <span className="text-xs font-medium text-muted-foreground">
                            No Cover Photo
                          </span>
                        </>
                      )}

                      <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                        <Badge
                          className={`text-xs font-semibold capitalize ${
                            hotel.city === "makkah"
                              ? "border border-gold-border bg-primary text-primary-foreground"
                              : "border border-status-warning-border bg-status-warning-bg text-status-warning"
                          }`}
                        >
                          <MapPin className="mr-1 size-3" aria-hidden="true" />
                          {hotel.city}
                        </Badge>
                        {hotel.isFeatured && (
                          <Badge className="border border-gold-border bg-gold text-xs font-semibold text-foreground">
                            Featured
                          </Badge>
                        )}
                        {hotel.galleryUrls && hotel.galleryUrls.length > 0 && (
                          <Badge className="bg-primary text-xs text-primary-foreground tabular-nums">
                            <Images
                              className="mr-1 size-3"
                              aria-hidden="true"
                            />
                            <span className="font-mono tabular-nums">
                              {hotel.galleryUrls.length}
                            </span>
                          </Badge>
                        )}
                      </div>

                      <div className="absolute top-2.5 right-2.5 flex items-center gap-0.5 rounded-full bg-primary/95 px-2 py-0.5">
                        {Array.from({ length: hotel.starRating }).map(
                          (_, i) => (
                            <Star
                              key={i}
                              className="size-3 fill-gold text-gold"
                              aria-hidden="true"
                            />
                          )
                        )}
                      </div>

                      <div
                        className={`absolute right-2.5 bottom-2 left-2.5 flex items-center justify-between gap-2 text-xs font-medium ${
                          hasImage
                            ? "text-primary-foreground"
                            : "text-foreground"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-1">
                          {hotel.accessType === "walking" ? (
                            <Footprints
                              className={`size-3.5 shrink-0 ${
                                hasImage ? "text-gold" : "text-gold-text"
                              }`}
                              aria-hidden="true"
                            />
                          ) : (
                            <Bus
                              className={`size-3.5 shrink-0 ${
                                hasImage ? "text-gold" : "text-gold-text"
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">
                            {hotel.distanceLabel}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 text-xs tabular-nums ${
                            hasImage
                              ? "text-primary-foreground/90"
                              : "text-muted-foreground"
                          }`}
                        >
                          <span className="font-mono tabular-nums">
                            {hotel.distanceMeters}
                          </span>
                          {" m"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 p-4">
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
                          <span className="truncate">
                            {hotel.locationNotes}
                          </span>
                        </p>
                      )}

                      <div className="flex flex-wrap gap-1.5 text-xs">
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
                            className="rounded bg-secondary px-2 py-0.5 text-xs text-foreground/80 capitalize"
                          >
                            {rt}
                          </span>
                        ))}
                      </div>

                      {canManageCatalog && (
                        <div className="flex flex-col gap-2 rounded-lg bg-secondary/45 p-2.5 text-xs">
                          <div className="flex items-center justify-between border-b border-border/50 pb-1 font-semibold text-foreground">
                            <span className="flex items-center gap-1 text-gold-text">
                              <Coins className="size-3.5" aria-hidden="true" />
                              <span>Rates (SAR / Night)</span>
                            </span>
                            {hotel.roomPriceSar ? (
                              <span className="font-normal text-muted-foreground tabular-nums">
                                {"Room: SAR "}
                                <span className="font-mono font-semibold text-foreground tabular-nums">
                                  {hotel.roomPriceSar}
                                </span>
                              </span>
                            ) : null}
                          </div>
                          <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
                            <div className="flex flex-col gap-0.5 rounded bg-background p-1.5">
                              <span className="font-sans text-xs text-muted-foreground">
                                Share
                              </span>
                              <span className="font-mono font-bold text-foreground tabular-nums">
                                {hotel.sharingPriceSar
                                  ? `${hotel.sharingPriceSar}`
                                  : "-"}
                              </span>
                            </div>
                            <div className="flex flex-col gap-0.5 rounded bg-background p-1.5">
                              <span className="font-sans text-xs text-muted-foreground">
                                Quad
                              </span>
                              <span className="font-mono font-bold text-foreground tabular-nums">
                                {hotel.quadPriceSar
                                  ? `${hotel.quadPriceSar}`
                                  : "-"}
                              </span>
                            </div>
                            <div className="flex flex-col gap-0.5 rounded bg-background p-1.5">
                              <span className="font-sans text-xs text-muted-foreground">
                                Triple
                              </span>
                              <span className="font-mono font-bold text-foreground tabular-nums">
                                {hotel.triplePriceSar
                                  ? `${hotel.triplePriceSar}`
                                  : "-"}
                              </span>
                            </div>
                            <div className="flex flex-col gap-0.5 rounded bg-background p-1.5">
                              <span className="font-sans text-xs text-muted-foreground">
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
                      )}
                    </div>
                  </div>

                  {/* Bottom Actions Bar */}
                  <div className="flex items-center justify-between border-t border-border/80 bg-muted/10 px-4 py-2.5 text-xs">
                    {canManageCatalog ? (
                      <button
                        type="button"
                        onClick={() =>
                          hotel.id && handleToggle(hotel.id, hotel.isActive)
                        }
                        className="flex cursor-pointer items-center gap-1.5 rounded font-medium transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-75 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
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
                            <span className="text-muted-foreground">
                              Hidden
                            </span>
                          </>
                        )}
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 font-medium">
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
                            <span className="text-muted-foreground">
                              Hidden
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    {canManageCatalog && (
                      <div className="flex items-center gap-1">
                        {hotel.id && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              disabled={isFiltered || globalIdx <= 0}
                              onClick={() =>
                                hotel.id && handleMove(hotel.id, -1)
                              }
                              aria-label={`Move ${hotel.name} earlier`}
                              className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                              title={
                                isFiltered
                                  ? "Clear filters to reorder"
                                  : "Move Earlier"
                              }
                            >
                              <ArrowUp
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              disabled={
                                isFiltered || globalIdx >= hotels.length - 1
                              }
                              onClick={() =>
                                hotel.id && handleMove(hotel.id, 1)
                              }
                              aria-label={`Move ${hotel.name} later`}
                              className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                              title={
                                isFiltered
                                  ? "Clear filters to reorder"
                                  : "Move Later"
                              }
                            >
                              <ArrowDown
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                          </>
                        )}
                        <HotelDialog
                          hotel={hotel}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${hotel.name}`}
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
                          aria-label={`Delete ${hotel.name}`}
                          onClick={() =>
                            hotel.id && requestDelete(hotel.id, hotel.name)
                          }
                          className="size-7 cursor-pointer text-status-danger hover:bg-status-danger-bg hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          title="Delete Hotel"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Pagination Bar */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground shadow-2xs sm:flex-row">
            <span className="tabular-nums">
              Showing{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {showingFrom}-{showingTo}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {totalFiltered}
              </span>{" "}
              {totalFiltered === 1 ? "property" : "properties"}
            </span>

            <div className="flex items-center gap-2">
              <span className="tabular-nums">
                Page{" "}
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {safePage}
                </span>{" "}
                of{" "}
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {totalPages}
                </span>
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="cursor-pointer bg-background"
                >
                  <ChevronLeft data-icon="inline-start" aria-hidden="true" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="cursor-pointer bg-background"
                >
                  <span>Next</span>
                  <ChevronRight data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {canManageCatalog && (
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
                from your hotel inventory. Referenced properties are safely
                deactivated.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={isDeleting}
                onClick={confirmDelete}
              >
                {isDeleting ? "Removing..." : "Remove Hotel"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
