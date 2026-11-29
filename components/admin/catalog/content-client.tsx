"use client"

import * as React from "react"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import {
  FaqData,
  FaqDialog,
  HeroSlideData,
  HeroSlideDialog,
  TestimonialData,
  TestimonialDialog,
} from "./content-dialogs"
import type { HotelData } from "./hotel-dialog"
import {
  deleteFaq,
  deleteHeroSlide,
  deleteTestimonial,
  reorderCmsEntities,
  toggleFaqActive,
  toggleHeroSlideActive,
  toggleTestimonialActive,
} from "@/app/actions/cms"
import { updateHotelGalleryUrls } from "@/app/actions/catalog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  Edit2,
  Film,
  HelpCircle,
  Image as ImageIcon,
  Images,
  Loader2,
  Lock,
  MessageSquareQuote,
  Plus,
  Save,
  Sliders,
  Star,
  Trash2,
} from "lucide-react"

export type CmsSubTab = "slides" | "reviews" | "faqs" | "gallery"

interface ContentClientProps {
  initialSlides: HeroSlideData[]
  initialTestimonials: TestimonialData[]
  initialFaqs: FaqData[]
  initialHotels?: HotelData[]
  initialSubTab?: CmsSubTab
  canManageCms?: boolean
}

export function ContentClient({
  initialSlides,
  initialTestimonials,
  initialFaqs,
  initialHotels = [],
  initialSubTab = "slides",
  canManageCms = true,
}: ContentClientProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<CmsSubTab>(initialSubTab)
  const [slides, setSlides] = useState<HeroSlideData[]>(initialSlides)
  const [testimonials, setTestimonials] =
    useState<TestimonialData[]>(initialTestimonials)
  const [faqs, setFaqs] = useState<FaqData[]>(initialFaqs)
  const [hotels, setHotels] = useState<HotelData[]>(initialHotels)
  const [cmsFeedback, setCmsFeedback] = useState<{
    tone: "error" | "success"
    text: string
  } | null>(null)
  const [, startTransition] = useTransition()

  // Property Gallery Editor State
  const [selectedHotelId, setSelectedHotelId] = useState<string>(
    initialHotels[0]?.id ?? ""
  )
  const [galleryCoverUrl, setGalleryCoverUrl] = useState<string>(
    initialHotels[0]?.imageUrl ?? ""
  )
  const [galleryUrls, setGalleryUrls] = useState<string[]>(
    initialHotels[0]?.galleryUrls ?? []
  )
  const [newGalleryUrl, setNewGalleryUrl] = useState<string>("")
  const [savingGallery, setSavingGallery] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "slide" | "review" | "faq"
    id: string
    title: string
  } | null>(null)
  const [isDeletingTarget, setIsDeletingTarget] = useState(false)

  const [prevSubTab, setPrevSubTab] = useState(initialSubTab)
  if (prevSubTab !== initialSubTab) {
    setPrevSubTab(initialSubTab)
    setActiveTab(initialSubTab)
  }

  const [prevInitialSlides, setPrevInitialSlides] = useState(initialSlides)
  if (prevInitialSlides !== initialSlides) {
    setPrevInitialSlides(initialSlides)
    setSlides(initialSlides)
  }

  const [prevInitialTestimonials, setPrevInitialTestimonials] =
    useState(initialTestimonials)
  if (prevInitialTestimonials !== initialTestimonials) {
    setPrevInitialTestimonials(initialTestimonials)
    setTestimonials(initialTestimonials)
  }

  const [prevInitialFaqs, setPrevInitialFaqs] = useState(initialFaqs)
  if (prevInitialFaqs !== initialFaqs) {
    setPrevInitialFaqs(initialFaqs)
    setFaqs(initialFaqs)
  }

  const [prevInitialHotels, setPrevInitialHotels] = useState(initialHotels)
  if (prevInitialHotels !== initialHotels) {
    setPrevInitialHotels(initialHotels)
    setHotels(initialHotels)
    if (!selectedHotelId && initialHotels[0]?.id) {
      setSelectedHotelId(initialHotels[0].id)
      setGalleryCoverUrl(initialHotels[0].imageUrl)
      setGalleryUrls(initialHotels[0].galleryUrls ?? [])
    }
  }

  function handleSelectGalleryHotel(hotelId: string) {
    setSelectedHotelId(hotelId)
    const found = hotels.find((h) => h.id === hotelId)
    setGalleryCoverUrl(found?.imageUrl ?? "")
    setGalleryUrls(found?.galleryUrls ?? [])
    setNewGalleryUrl("")
    setCmsFeedback(null)
  }

  // Slides Handlers
  function handleSlideToggle(id: string, current: boolean) {
    const next = !current
    setCmsFeedback(null)
    setSlides((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isActive: next } : s))
    )
    startTransition(async () => {
      const res = await toggleHeroSlideActive(id, next)
      if (!res.success) {
        setSlides(initialSlides)
        const msg = res.error || "Failed to update slide visibility."
        setCmsFeedback({
          tone: "error",
          text: msg,
        })
        toast.add({ title: "Update failed", description: msg, type: "error" })
      } else {
        toast.add({
          title: next ? "Slide activated" : "Slide hidden",
          type: "success",
        })
      }
    })
  }

  function handleSlideMove(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= slides.length) return
    const nextList = [...slides]
    const [moved] = nextList.splice(index, 1)
    if (!moved) return
    nextList.splice(target, 0, moved)
    const reindexed = nextList.map((s, idx) => ({ ...s, sortOrder: idx }))
    setSlides(reindexed)
    const orderedIds = reindexed
      .map((s) => s.id)
      .filter((id): id is string => Boolean(id))

    startTransition(async () => {
      const res = await reorderCmsEntities({
        entityType: "hero_slides",
        orderedIds,
      })
      if (!res.success) {
        const msg = res.error || "Failed to reorder hero slides."
        setCmsFeedback({
          tone: "error",
          text: msg,
        })
        toast.add({ title: "Reorder failed", description: msg, type: "error" })
        return
      }
      router.refresh()
    })
  }

  function requestSlideDelete(id: string, title: string) {
    setDeleteTarget({ kind: "slide", id, title })
  }

  // Reviews Handlers
  function handleReviewToggle(id: string, current: boolean) {
    const next = !current
    setCmsFeedback(null)
    setTestimonials((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isActive: next } : t))
    )
    startTransition(async () => {
      const res = await toggleTestimonialActive(id, next)
      if (!res.success) {
        setTestimonials(initialTestimonials)
        const msg = res.error || "Failed to update review visibility."
        setCmsFeedback({
          tone: "error",
          text: msg,
        })
        toast.add({ title: "Update failed", description: msg, type: "error" })
      } else {
        toast.add({
          title: next ? "Review published" : "Review set to draft",
          type: "success",
        })
      }
    })
  }

  function handleReviewMove(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= testimonials.length) return
    const nextList = [...testimonials]
    const [moved] = nextList.splice(index, 1)
    if (!moved) return
    nextList.splice(target, 0, moved)
    const reindexed = nextList.map((t, idx) => ({ ...t, sortOrder: idx }))
    setTestimonials(reindexed)
    const orderedIds = reindexed
      .map((t) => t.id)
      .filter((id): id is string => Boolean(id))

    startTransition(async () => {
      const res = await reorderCmsEntities({
        entityType: "testimonials",
        orderedIds,
      })
      if (!res.success) {
        const msg = res.error || "Failed to reorder pilgrim reviews."
        setCmsFeedback({
          tone: "error",
          text: msg,
        })
        toast.add({ title: "Reorder failed", description: msg, type: "error" })
        return
      }
      router.refresh()
    })
  }

  function requestReviewDelete(id: string, name: string) {
    setDeleteTarget({ kind: "review", id, title: name })
  }

  // FAQs Handlers
  function handleFaqToggle(id: string, current: boolean) {
    const next = !current
    setCmsFeedback(null)
    setFaqs((prev) =>
      prev.map((f) => (f.id === id ? { ...f, isActive: next } : f))
    )
    startTransition(async () => {
      const res = await toggleFaqActive(id, next)
      if (!res.success) {
        setFaqs(initialFaqs)
        const msg = res.error || "Failed to update FAQ visibility."
        setCmsFeedback({
          tone: "error",
          text: msg,
        })
        toast.add({ title: "Update failed", description: msg, type: "error" })
      } else {
        toast.add({
          title: next ? "FAQ visible" : "FAQ hidden",
          type: "success",
        })
      }
    })
  }

  function handleFaqMove(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= faqs.length) return
    const nextList = [...faqs]
    const [moved] = nextList.splice(index, 1)
    if (!moved) return
    nextList.splice(target, 0, moved)
    const reindexed = nextList.map((f, idx) => ({ ...f, sortOrder: idx }))
    setFaqs(reindexed)
    const orderedIds = reindexed
      .map((f) => f.id)
      .filter((id): id is string => Boolean(id))

    startTransition(async () => {
      const res = await reorderCmsEntities({
        entityType: "faqs",
        orderedIds,
      })
      if (!res.success) {
        const msg = res.error || "Failed to reorder FAQs."
        setCmsFeedback({
          tone: "error",
          text: msg,
        })
        toast.add({ title: "Reorder failed", description: msg, type: "error" })
        return
      }
      router.refresh()
    })
  }

  function requestFaqDelete(id: string, q: string) {
    setDeleteTarget({ kind: "faq", id, title: q })
  }

  async function confirmDeleteTarget() {
    if (!deleteTarget) return
    const target = deleteTarget
    setIsDeletingTarget(true)
    setCmsFeedback(null)

    try {
      if (target.kind === "slide") {
        const prev = slides
        setSlides((list) => list.filter((s) => s.id !== target.id))
        const res = await deleteHeroSlide(target.id)
        if (!res.success) {
          setSlides(prev)
          const msg = res.error || "Failed to delete hero slide."
          setCmsFeedback({ tone: "error", text: msg })
          toast.add({ title: "Delete failed", description: msg, type: "error" })
          return
        }
        toast.add({ title: "Hero slide deleted", description: target.title, type: "success" })
      } else if (target.kind === "review") {
        const prev = testimonials
        setTestimonials((list) => list.filter((t) => t.id !== target.id))
        const res = await deleteTestimonial(target.id)
        if (!res.success) {
          setTestimonials(prev)
          const msg = res.error || "Failed to delete pilgrim review."
          setCmsFeedback({ tone: "error", text: msg })
          toast.add({ title: "Delete failed", description: msg, type: "error" })
          return
        }
        toast.add({ title: "Review deleted", description: target.title, type: "success" })
      } else {
        const prev = faqs
        setFaqs((list) => list.filter((f) => f.id !== target.id))
        const res = await deleteFaq(target.id)
        if (!res.success) {
          setFaqs(prev)
          const msg = res.error || "Failed to delete FAQ."
          setCmsFeedback({ tone: "error", text: msg })
          toast.add({ title: "Delete failed", description: msg, type: "error" })
          return
        }
        toast.add({ title: "FAQ deleted", description: target.title, type: "success" })
      }
      setDeleteTarget(null)
      router.refresh()
    } finally {
      setIsDeletingTarget(false)
    }
  }

  // Gallery Handlers
  function handleAddGalleryPhoto() {
    const trimmed = newGalleryUrl.trim()
    if (!trimmed) return
    if (galleryUrls.includes(trimmed)) {
      setNewGalleryUrl("")
      return
    }
    setGalleryUrls((prev) => [...prev, trimmed])
    setNewGalleryUrl("")
  }

  function handleMoveGalleryPhoto(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= galleryUrls.length) return
    const next = [...galleryUrls]
    const [moved] = next.splice(index, 1)
    if (!moved) return
    next.splice(target, 0, moved)
    setGalleryUrls(next)
  }

  function handleRemoveGalleryPhoto(index: number) {
    setGalleryUrls((prev) => prev.filter((_, idx) => idx !== index))
  }

  async function handleSaveHotelGallery(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedHotelId) return
    setSavingGallery(true)
    setCmsFeedback(null)

    try {
      const res = await updateHotelGalleryUrls({
        hotelId: selectedHotelId,
        imageUrl: galleryCoverUrl.trim() || undefined,
        galleryUrls,
      })
      if (!res.success) {
        setCmsFeedback({
          tone: "error",
          text: res.error || "Failed to save property gallery.",
        })
        return
      }
      setHotels((prev) =>
        prev.map((h) =>
          h.id === selectedHotelId
            ? {
                ...h,
                imageUrl: galleryCoverUrl.trim() || h.imageUrl,
                galleryUrls,
              }
            : h
        )
      )
      setCmsFeedback({
        tone: "success",
        text: "Property gallery photos saved.",
      })
      toast.add({
        title: "Property gallery saved",
        type: "success",
      })
      router.refresh()
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to save property gallery."
      setCmsFeedback({
        tone: "error",
        text: msg,
      })
      toast.add({ title: "Gallery save failed", description: msg, type: "error" })
    } finally {
      setSavingGallery(false)
    }
  }

  const totalGalleryImages = hotels.reduce(
    (sum, h) => sum + (h.galleryUrls?.length ?? 0),
    0
  )

  return (
    <Tabs
      value={activeTab}
      onValueChange={(v) => setActiveTab(v as CmsSubTab)}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Website Content &amp; Media CMS
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage public hero banner slides, verified pilgrim reviews, FAQs,
            and Haramain property photo galleries.
          </p>
        </div>
        <div>
          {canManageCms ? (
            <>
              {activeTab === "slides" && <HeroSlideDialog />}
              {activeTab === "reviews" && <TestimonialDialog />}
              {activeTab === "faqs" && <FaqDialog />}
            </>
          ) : (
            <Badge
              variant="outline"
              data-testid="cms-read-only-badge"
              className="gap-1.5 border-gold-border bg-accent/50 px-3 py-1 text-xs font-semibold text-gold-text"
            >
              <Lock className="size-3.5" aria-hidden="true" />
              <span>Super Admin Only · Read Only</span>
            </Badge>
          )}
        </div>
      </div>

      {cmsFeedback && (
        <Alert
          variant={cmsFeedback.tone === "error" ? "destructive" : "default"}
          className={
            cmsFeedback.tone === "error"
              ? "border-status-danger-border bg-status-danger-bg text-status-danger"
              : "border-status-success-border bg-status-success-bg text-status-success"
          }
        >
          <AlertDescription className="text-xs font-medium text-current">
            {cmsFeedback.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Official Base UI Tabs */}
      <TabsList
        variant="line"
        className="flex h-auto w-full flex-wrap justify-start gap-2 border-b border-border pb-3"
      >
        <TabsTrigger
          value="slides"
          className="flex h-auto flex-none cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs data-active:after:opacity-0"
        >
          <Sliders className="size-4" aria-hidden="true" />
          <span>Hero Slides ({slides.length})</span>
        </TabsTrigger>
        <TabsTrigger
          value="reviews"
          className="flex h-auto flex-none cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs data-active:after:opacity-0"
        >
          <MessageSquareQuote className="size-4" aria-hidden="true" />
          <span>Pilgrim Reviews ({testimonials.length})</span>
        </TabsTrigger>
        <TabsTrigger
          value="faqs"
          className="flex h-auto flex-none cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs data-active:after:opacity-0"
        >
          <HelpCircle className="size-4" aria-hidden="true" />
          <span>FAQs ({faqs.length})</span>
        </TabsTrigger>
        <TabsTrigger
          value="gallery"
          className="flex h-auto flex-none cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs data-active:after:opacity-0"
        >
          <Images className="size-4" aria-hidden="true" />
          <span>Property Gallery ({totalGalleryImages})</span>
        </TabsTrigger>
      </TabsList>

      {/* Hero Slides Tab */}
      <TabsContent value="slides" className="mt-0">
        {activeTab === "slides" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {slides.map((s, idx) => (
            <div
              key={s.id}
              className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow motion-reduce:transition-none ${
                s.isActive
                  ? "border-border hover:border-gold-border"
                  : "border-border/60 bg-muted/20 opacity-60"
              }`}
            >
              <div>
                <div className="relative h-44 w-full bg-muted">
                  <Image
                    src={s.imageUrl}
                    alt={s.title}
                    fill
                    unoptimized={s.imageUrl.startsWith("/uploads/r2-local/")}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/35 to-primary/20" />
                  <div className="absolute top-3 left-3">
                    {s.videoUrl?.trim() ? (
                      <Badge
                        data-testid="hero-slide-media-badge"
                        className="gap-1 border border-gold/40 bg-primary/90 text-[10px] font-semibold text-gold"
                      >
                        <Film className="size-3" aria-hidden="true" />
                        <span>Video + Poster</span>
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        data-testid="hero-slide-media-badge"
                        className="gap-1 border-primary-foreground/30 bg-primary/75 text-[10px] font-medium text-primary-foreground"
                      >
                        <ImageIcon className="size-3" aria-hidden="true" />
                        <span>Photo Slide</span>
                      </Badge>
                    )}
                  </div>
                  <div className="absolute right-3 bottom-3 left-3 text-primary-foreground">
                    {s.badge && (
                      <span
                        lang="ar"
                        dir="rtl"
                        className="block font-arabic text-xs font-medium text-gold"
                      >
                        {s.badge}
                      </span>
                    )}
                    <h3 className="line-clamp-1 text-base font-bold">
                      {s.title}
                    </h3>
                  </div>
                </div>

                <div className="space-y-2 p-4">
                  <p className="line-clamp-2 text-xs text-muted-foreground">
                    {s.subtitle}
                  </p>
                  <div className="flex items-center gap-2 pt-1 text-xs">
                    <Badge
                      variant="outline"
                      className="text-[10px] font-medium"
                    >
                      CTA: {s.primaryCtaLabel}
                    </Badge>
                    {s.secondaryCtaLabel && (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-medium"
                      >
                        2nd: {s.secondaryCtaLabel}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/80 bg-muted/10 px-4 py-2.5 text-xs">
                {canManageCms ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        s.id && handleSlideToggle(s.id, s.isActive)
                      }
                      className="flex cursor-pointer items-center gap-1.5 rounded font-medium transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                    >
                      {s.isActive ? (
                        <span className="font-semibold text-status-success">
                          Active in Hero
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Hidden</span>
                      )}
                    </button>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={idx === 0}
                        onClick={() => handleSlideMove(idx, -1)}
                        className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        title="Move Slide Up"
                        aria-label={`Move slide ${s.title} up`}
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={idx === slides.length - 1}
                        onClick={() => handleSlideMove(idx, 1)}
                        className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        title="Move Slide Down"
                        aria-label={`Move slide ${s.title} down`}
                      >
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </Button>
                      <HeroSlideDialog
                        slide={s}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Edit slide ${s.title}`}
                            className="size-7 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            <Edit2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Delete slide ${s.title}`}
                        onClick={() =>
                          s.id && requestSlideDelete(s.id, s.title)
                        }
                        className="size-7 cursor-pointer text-status-danger hover:bg-status-danger-bg hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <span
                    className={
                      s.isActive
                        ? "font-semibold text-status-success"
                        : "text-muted-foreground"
                    }
                  >
                    {s.isActive ? "Active in Hero" : "Hidden"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      </TabsContent>

      {/* Pilgrim Reviews Tab */}
      <TabsContent value="reviews" className="mt-0">
      {activeTab === "reviews" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((t, idx) => (
            <div
              key={t.id}
              className={`flex flex-col justify-between rounded-xl border bg-card p-4 shadow-2xs transition-shadow motion-reduce:transition-none ${
                t.isActive
                  ? "border-border hover:border-gold-border"
                  : "border-border/60 bg-muted/20 opacity-60"
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-gold-text">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="size-3.5 fill-gold text-gold-text"
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  {t.isFeatured && (
                    <Badge className="border-gold-border bg-accent/50 text-[10px] text-gold-text">
                      Featured
                    </Badge>
                  )}
                </div>

                <p className="line-clamp-4 text-xs leading-relaxed text-foreground italic">
                  &ldquo;{t.quote}&rdquo;
                </p>

                <div className="border-t border-border/60 pt-2">
                  <h4 className="text-sm font-semibold text-foreground">
                    {t.pilgrimName}
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    {t.city} · {t.packageOrJourneyType}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border/80 pt-3 text-xs">
                {canManageCms ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        t.id && handleReviewToggle(t.id, t.isActive)
                      }
                      className="flex cursor-pointer items-center gap-1.5 rounded font-medium transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                    >
                      {t.isActive ? (
                        <span className="font-semibold text-status-success">
                          Published
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Draft</span>
                      )}
                    </button>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={idx === 0}
                        onClick={() => handleReviewMove(idx, -1)}
                        className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        title="Move Up"
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={idx === testimonials.length - 1}
                        onClick={() => handleReviewMove(idx, 1)}
                        className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        title="Move Down"
                      >
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </Button>
                      <TestimonialDialog
                        testimonial={t}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="size-7 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            <Edit2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() =>
                          t.id && requestReviewDelete(t.id, t.pilgrimName)
                        }
                        className="size-7 cursor-pointer text-status-danger hover:bg-status-danger-bg hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <span
                    className={
                      t.isActive
                        ? "font-semibold text-status-success"
                        : "text-muted-foreground"
                    }
                  >
                    {t.isActive ? "Published" : "Draft"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      </TabsContent>

      {/* FAQs Tab */}
      <TabsContent value="faqs" className="mt-0">
      {activeTab === "faqs" && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {faqs.map((f, idx) => (
            <div
              key={f.id}
              className={`flex flex-col justify-between rounded-xl border bg-card p-4 shadow-2xs transition-shadow motion-reduce:transition-none ${
                f.isActive
                  ? "border-border hover:border-gold-border"
                  : "border-border/60 bg-muted/20 opacity-60"
              }`}
            >
              <div className="space-y-2">
                <Badge variant="outline" className="text-[10px] capitalize">
                  {f.category}
                </Badge>
                <h4 className="text-sm font-semibold text-foreground">
                  {f.question}
                </h4>
                <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                  {f.answer}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border/80 pt-3 text-xs">
                {canManageCms ? (
                  <>
                    <button
                      type="button"
                      onClick={() => f.id && handleFaqToggle(f.id, f.isActive)}
                      className="flex cursor-pointer items-center gap-1.5 rounded font-medium transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
                    >
                      {f.isActive ? (
                        <span className="font-semibold text-status-success">
                          Visible
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Hidden</span>
                      )}
                    </button>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={idx === 0}
                        onClick={() => handleFaqMove(idx, -1)}
                        className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        title="Move Up"
                      >
                        <ArrowUp className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={idx === faqs.length - 1}
                        onClick={() => handleFaqMove(idx, 1)}
                        className="size-7 cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        title="Move Down"
                      >
                        <ArrowDown className="size-3.5" aria-hidden="true" />
                      </Button>
                      <FaqDialog
                        faq={f}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="size-7 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          >
                            <Edit2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        }
                      />
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() =>
                          f.id && requestFaqDelete(f.id, f.question)
                        }
                        className="size-7 cursor-pointer text-status-danger hover:bg-status-danger-bg hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <span
                    className={
                      f.isActive
                        ? "font-semibold text-status-success"
                        : "text-muted-foreground"
                    }
                  >
                    {f.isActive ? "Visible" : "Hidden"}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      </TabsContent>

      {/* Property Photo Gallery Manager Tab */}
      <TabsContent value="gallery" className="mt-0">
      {activeTab === "gallery" && (
        <div className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-xs">
          {hotels.length === 0 ? (
            <Empty className="border border-dashed border-border p-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Images className="size-5 text-muted-foreground" aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle>No hotels available</EmptyTitle>
                <EmptyDescription className="text-xs">
                  Add at least one hotel in the Hotels Catalog tab first to
                  curate property photo galleries.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <form onSubmit={handleSaveHotelGallery} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="gallery-hotel-select">
                    Select Haramain Property
                  </Label>
                  <NativeSelect
                    id="gallery-hotel-select"
                    value={selectedHotelId}
                    onChange={(e) => handleSelectGalleryHotel(e.target.value)}
                    className="w-full [&_select]:h-9 [&_select]:bg-background"
                  >
                    {hotels.map((h) => (
                      <NativeSelectOption key={h.id} value={h.id}>
                        {h.name} ({h.city === "makkah" ? "Makkah" : "Madinah"} ·{" "}
                        {h.galleryUrls?.length ?? 0} gallery photos)
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="gallery-cover-url">
                    Primary Hero Cover Image URL
                  </Label>
                  <Input
                    id="gallery-cover-url"
                    value={galleryCoverUrl}
                    readOnly={!canManageCms}
                    disabled={!canManageCms}
                    onChange={(e) => setGalleryCoverUrl(e.target.value)}
                    placeholder="https://cdn.example.com/hotels/cover.jpg"
                  />
                </div>
              </div>

              {canManageCms && (
                <div className="space-y-2">
                  <Label htmlFor="gallery-new-url">
                    Add Room / Courtyard / Dining Photo URL
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="gallery-new-url"
                      value={newGalleryUrl}
                      onChange={(e) => setNewGalleryUrl(e.target.value)}
                      placeholder="https://cdn.example.com/posters/hotel.jpg"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddGalleryPhoto}
                      className="shrink-0 cursor-pointer gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Add Photo</span>
                    </Button>
                  </div>
                </div>
              )}

              {galleryUrls.length === 0 ? (
                <Empty className="rounded-xl border border-dashed border-border p-6">
                  <EmptyHeader>
                    <EmptyTitle className="text-xs font-medium text-muted-foreground">
                      No additional gallery photos attached to this property yet.
                    </EmptyTitle>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {galleryUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="overflow-hidden rounded-xl bg-secondary/50"
                    >
                      <div className="relative h-36 w-full bg-muted">
                        <Image
                          src={url}
                          alt={`Gallery photo ${idx + 1}`}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                        <Badge className="absolute top-2 left-2 bg-primary font-mono text-[10px] text-primary-foreground">
                          #{idx + 1}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <span className="truncate font-mono text-[10px] text-muted-foreground">
                          {url}
                        </span>
                        {canManageCms && (
                          <div className="flex shrink-0 items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              disabled={idx === 0}
                              onClick={() => handleMoveGalleryPhoto(idx, -1)}
                              className="size-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                              title="Move Earlier"
                            >
                              <ArrowUp className="size-3" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              disabled={idx === galleryUrls.length - 1}
                              onClick={() => handleMoveGalleryPhoto(idx, 1)}
                              className="size-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                              title="Move Later"
                            >
                              <ArrowDown className="size-3" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => handleRemoveGalleryPhoto(idx)}
                              className="size-6 cursor-pointer text-status-danger hover:bg-status-danger-bg hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                              title="Remove Photo"
                            >
                              <Trash2 className="size-3" aria-hidden="true" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {canManageCms && (
                <div className="flex items-center justify-end border-t border-border pt-3">
                  <Button
                    type="submit"
                    disabled={savingGallery}
                    className="cursor-pointer gap-2 bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {savingGallery ? (
                      <Loader2
                        className="size-4 animate-spin motion-reduce:animate-none"
                        aria-hidden="true"
                      />
                    ) : (
                      <Save className="size-4" aria-hidden="true" />
                    )}
                    <span>Save Property Gallery</span>
                  </Button>
                </div>
              )}
            </form>
          )}
        </div>
      )}
      </TabsContent>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !isDeletingTarget) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-status-danger-bg text-status-danger">
              <Trash2 className="size-5" aria-hidden="true" />
            </AlertDialogMedia>
            <AlertDialogTitle>
              Delete{" "}
              {deleteTarget?.kind === "slide"
                ? "hero slide"
                : deleteTarget?.kind === "review"
                  ? "pilgrim review"
                  : "FAQ"}
              ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes{" "}
              <span className="font-semibold text-foreground">
                &ldquo;{deleteTarget?.title}&rdquo;
              </span>{" "}
              from your public website CMS.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingTarget}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeletingTarget}
              onClick={confirmDeleteTarget}
            >
              {isDeletingTarget ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Tabs>
  )
}
