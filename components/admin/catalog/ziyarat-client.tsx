"use client"

import * as React from "react"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { ZiyaratData, ZiyaratDialog } from "./ziyarat-dialog"
import {
  deleteZiyaratPlace,
  reorderCatalogEntities,
  toggleZiyaratActive,
} from "@/app/actions/catalog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { toast } from "@/components/ui/toast"
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  Edit2,
  MapPin,
  Trash2,
  XCircle,
} from "lucide-react"

interface ZiyaratClientProps {
  initialPlaces: ZiyaratData[]
  canManageCatalog?: boolean
}

export function ZiyaratClient({
  initialPlaces,
  canManageCatalog = false,
}: ZiyaratClientProps) {
  const router = useRouter()
  const [places, setPlaces] = useState<ZiyaratData[]>(initialPlaces)
  const [prevInitialPlaces, setPrevInitialPlaces] = useState(initialPlaces)
  if (prevInitialPlaces !== initialPlaces) {
    setPrevInitialPlaces(initialPlaces)
    setPlaces(initialPlaces)
  }

  const [activeCity, setActiveCity] = useState<"all" | "makkah" | "madinah">(
    "all"
  )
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

  const filteredPlaces = places.filter(
    (p) => activeCity === "all" || p.city === activeCity
  )

  function handleToggle(id: string, current: boolean) {
    const next = !current
    setNotice(null)
    startTransition(async () => {
      const res = await toggleZiyaratActive(id, next)
      if (res.success) {
        setPlaces((prev) =>
          prev.map((p) => (p.id === id ? { ...p, isActive: next } : p))
        )
        toast.add({
          title: next ? "Ziyarat site active" : "Ziyarat site hidden",
          type: "success",
        })
        router.refresh()
      } else {
        const msg = res.error || "Unable to update Ziyarat site visibility."
        setNotice({ tone: "error", text: msg })
        toast.add({ title: "Status update failed", description: msg, type: "error" })
      }
    })
  }

  function handleMove(placeId: string, direction: -1 | 1) {
    const idx = places.findIndex((p) => p.id === placeId)
    const target = idx + direction
    if (idx < 0 || target < 0 || target >= places.length) return
    const nextList = [...places]
    const [moved] = nextList.splice(idx, 1)
    if (!moved) return
    nextList.splice(target, 0, moved)
    const reindexed = nextList.map((p, i) => ({ ...p, sortOrder: i }))
    setPlaces(reindexed)
    const orderedIds = reindexed
      .map((p) => p.id)
      .filter((id): id is string => Boolean(id))

    startTransition(async () => {
      const res = await reorderCatalogEntities({
        entityType: "ziyarat_places",
        orderedIds,
      })
      if (!res.success) {
        const msg = res.error || "Failed to reorder Ziyarat sites."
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
      const res = await deleteZiyaratPlace(target.id)
      if (res.softDeleted) {
        setPlaces((prev) =>
          prev.map((p) => (p.id === target.id ? { ...p, isActive: false } : p))
        )
        const msg =
          res.error ||
          "Ziyarat landmark is referenced by pilgrim applications, so it was deactivated instead."
        setNotice({ tone: "info", text: msg })
        toast.add({ title: "Ziyarat deactivated", description: msg, type: "info" })
      } else if (!res.success) {
        const msg = res.error || "Failed to delete Ziyarat site."
        setNotice({ tone: "error", text: msg })
        toast.add({ title: "Delete failed", description: msg, type: "error" })
        return
      } else {
        setPlaces((prev) => prev.filter((p) => p.id !== target.id))
        toast.add({ title: "Ziyarat site deleted", description: target.name, type: "success" })
      }
      setDeleteTarget(null)
      router.refresh()
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Sacred Ziyarat Sites
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage historical sites in Makkah and Madinah with authentic
            calligraphy and spiritual summaries.
          </p>
        </div>
        {canManageCatalog && (
          <ZiyaratDialog
            defaultCity={activeCity === "madinah" ? "madinah" : "makkah"}
          />
        )}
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

      {/* Official Base UI City Switcher */}
      <Tabs
        value={activeCity}
        onValueChange={(v) => setActiveCity(v as "all" | "makkah" | "madinah")}
      >
        <TabsList className="h-auto w-fit rounded-lg bg-muted p-1 text-xs">
          <TabsTrigger
            value="all"
            className="h-auto flex-none cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-medium data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
          >
            All Sites ({places.length})
          </TabsTrigger>
          <TabsTrigger
            value="makkah"
            className="flex h-auto flex-none cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
          >
            <span
              className={`size-2 rounded-full ${
                activeCity === "makkah" ? "bg-gold" : "bg-status-success"
              }`}
            />
            Makkah Sites ({places.filter((p) => p.city === "makkah").length})
          </TabsTrigger>
          <TabsTrigger
            value="madinah"
            className="flex h-auto flex-none cursor-pointer items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium data-active:bg-primary data-active:font-semibold data-active:text-primary-foreground data-active:shadow-xs"
          >
            <span
              className={`size-2 rounded-full ${
                activeCity === "madinah" ? "bg-gold" : "bg-status-warning"
              }`}
            />
            Madinah Sites ({places.filter((p) => p.city === "madinah").length})
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Places Grid */}
      {filteredPlaces.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed border-border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Compass className="size-5 text-muted-foreground" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No Ziyarat landmarks in this view</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredPlaces.map((place) => {
          const globalIdx = places.findIndex((p) => p.id === place.id)
          return (
            <div
              key={place.id}
              className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md motion-reduce:transition-none ${
                place.isActive
                  ? "border-border hover:border-gold-border"
                  : "border-border/60 bg-muted/20 opacity-60"
              }`}
            >
              <div>
                <div className="relative h-40 w-full bg-muted">
                  {place.imageUrl ? (
                    <Image
                      src={place.imageUrl}
                      alt={place.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-muted text-muted-foreground">
                      <Compass
                        className="size-12 opacity-30"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                  <div className="absolute top-2.5 left-2.5">
                    <Badge
                      className={`text-[10px] font-semibold capitalize ${
                        place.city === "makkah"
                          ? "border border-gold-border bg-primary text-primary-foreground"
                          : "border border-status-warning-border bg-status-warning-bg text-status-warning"
                      }`}
                    >
                      <MapPin className="mr-1 size-3" aria-hidden="true" />
                      {place.city}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-foreground">
                      {place.name}
                    </h3>
                  </div>
                  <div
                    lang="ar"
                    dir="rtl"
                    className="font-arabic text-sm font-medium text-gold-text"
                  >
                    {place.arabicName}
                  </div>
                  <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                    {place.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/80 bg-muted/10 px-4 py-2.5 text-xs">
                {canManageCatalog ? (
                  <button
                    type="button"
                    onClick={() =>
                      place.id && handleToggle(place.id, place.isActive)
                    }
                    className="flex cursor-pointer items-center gap-1.5 rounded font-medium transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                  >
                    {place.isActive ? (
                      <>
                        <CheckCircle2
                          className="size-4 text-status-success"
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-status-success">
                          In Tour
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
                ) : (
                  <div className="flex items-center gap-1.5 font-medium">
                    {place.isActive ? (
                      <>
                        <CheckCircle2
                          className="size-4 text-status-success"
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-status-success">
                          In Tour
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
                  </div>
                )}

                {canManageCatalog && (
                  <div className="flex items-center gap-1">
                    {place.id && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          disabled={globalIdx <= 0}
                          onClick={() => place.id && handleMove(place.id, -1)}
                          className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          title="Move Up"
                        >
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          disabled={globalIdx >= places.length - 1}
                          onClick={() => place.id && handleMove(place.id, 1)}
                          className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          title="Move Down"
                        >
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        </Button>
                      </>
                    )}
                    <ZiyaratDialog
                      place={place}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          title="Edit Site"
                        >
                          <Edit2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() =>
                        place.id && requestDelete(place.id, place.name)
                      }
                      className="size-7 cursor-pointer text-status-danger hover:bg-status-danger-bg hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      title="Delete Site"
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
              <AlertDialogTitle>Delete Ziyarat site?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes{" "}
                <span className="font-semibold text-foreground">
                  &ldquo;{deleteTarget?.name}&rdquo;
                </span>{" "}
                from your Ziyarat sites list. Referenced landmarks are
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
                {isDeleting ? "Deleting…" : "Delete Site"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
