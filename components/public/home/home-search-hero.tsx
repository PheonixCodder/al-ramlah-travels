"use client"

import * as React from "react"
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import Link from "next/link"
import NextImage, { type ImageProps } from "next/image"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Minus,
  Pause,
  Plane,
  Play,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react"
import {
  ensureGsapPlugins,
  gsap,
  HARAMAIN_GSAP_EASE,
  MotionPillIndicator,
  useGSAP,
} from "@/components/motion"
import type { PublicHeroSlide } from "@/components/public/hero-slider"
import { getTodayPktIso } from "@/components/public/public-utils"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Calendar } from "@/components/ui/calendar"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

type HeroSearchTab = "packages" | "tickets" | "custom"
type UmrahFlightMode = "all" | "land_only"
type UmrahProximityChoice = "any" | "walking" | "shuttle"

interface AirportComboOption {
  code: string
  cityName: string
  label: string
}

const PHOTO_SLIDE_DURATION_MS = 7_500
const VIDEO_MAX_DURATION_MS = 20_000
const VIDEO_BUFFER_STALL_MS = 7_500

const DEFAULT_HERO_SLIDES: PublicHeroSlide[] = [
  {
    id: "default-flagship-banner",
    title: "Where Purpose Meets Excellence",
    subtitle:
      "Direct Umrah departures, courtyard hotels within steps of the Haramain, and private Lahore concierge support.",
    imageUrl: "/brand/haramain-banner-bg.webp",
    videoUrl: null,
    primaryCtaLabel: "Plan Custom Umrah",
    primaryCtaUrl: "/custom-umrah",
  },
  {
    id: "default-makkah-haram",
    title: "Sacred Journeys, Thoughtfully Planned",
    subtitle:
      "Compare direct flights from Pakistan and verified Makkah & Madinah hotels with transparent PKR pricing.",
    imageUrl:
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&q=85&w=1920",
    videoUrl: null,
    primaryCtaLabel: "Explore Umrah Packages",
    primaryCtaUrl: "/umrah-packages",
  },
  {
    id: "default-madinah-nabawi",
    title: "Peace & Proximity Near Masjid an-Nabawi",
    subtitle:
      "Handpicked Markaziyah stays, private GMC transfers, and guided Ziyarat tailored for your family.",
    imageUrl:
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&q=85&w=1920",
    videoUrl: null,
    primaryCtaLabel: "View Madinah Hotels",
    primaryCtaUrl: "/hotels/madinah",
  },
]

const PAKISTAN_ORIGINS: ReadonlyArray<AirportComboOption> = [
  {
    code: "ALL",
    cityName: "All Pakistan Origins",
    label: "All Pakistan Origins",
  },
  { code: "LHE", cityName: "Lahore", label: "Lahore (LHE)" },
  { code: "ISB", cityName: "Islamabad", label: "Islamabad (ISB)" },
  { code: "KHI", cityName: "Karachi", label: "Karachi (KHI)" },
  { code: "MUX", cityName: "Multan", label: "Multan (MUX)" },
  { code: "SKT", cityName: "Sialkot", label: "Sialkot (SKT)" },
  { code: "LYP", cityName: "Faisalabad", label: "Faisalabad (LYP)" },
  { code: "PEW", cityName: "Peshawar", label: "Peshawar (PEW)" },
]

const TICKET_DESTINATIONS: ReadonlyArray<AirportComboOption> = [
  { code: "ALL", cityName: "All Destinations", label: "All Destinations" },
  { code: "JED", cityName: "Jeddah", label: "Jeddah (JED)" },
  { code: "MED", cityName: "Madinah", label: "Madinah (MED)" },
  { code: "RUH", cityName: "Riyadh", label: "Riyadh (RUH)" },
  { code: "DMM", cityName: "Dammam", label: "Dammam (DMM)" },
  { code: "DXB", cityName: "Dubai", label: "Dubai (DXB)" },
  { code: "AUH", cityName: "Abu Dhabi", label: "Abu Dhabi (AUH)" },
  { code: "SHJ", cityName: "Sharjah", label: "Sharjah (SHJ)" },
  { code: "DOH", cityName: "Doha", label: "Doha (DOH)" },
  { code: "MCT", cityName: "Muscat", label: "Muscat (MCT)" },
  { code: "BAH", cityName: "Bahrain", label: "Bahrain (BAH)" },
  { code: "LHR", cityName: "London", label: "London (LHR)" },
]

const CUSTOM_GATEWAY_OPTIONS: ReadonlyArray<AirportComboOption> = [
  { code: "LHE", cityName: "Lahore", label: "Lahore (LHE)" },
  { code: "KHI", cityName: "Karachi", label: "Karachi (KHI)" },
  { code: "ISB", cityName: "Islamabad", label: "Islamabad (ISB)" },
]

const UMRAH_DURATION_ITEMS = [
  { value: "__any__", label: "Any duration" },
  { value: "7,8,9,10", label: "7 to 10 Days" },
  { value: "14,15", label: "14 to 15 Days" },
  { value: "20,21", label: "20 to 21 Days" },
  { value: "28,29,30", label: "28+ Days" },
] as const

const UMRAH_ROOM_OPTIONS = [
  { value: "any", label: "Any" },
  { value: "sharing", label: "Sharing" },
  { value: "quint", label: "Quint" },
  { value: "quad", label: "Quad" },
  { value: "triple", label: "Triple" },
  { value: "double", label: "Double" },
] as const

const UMRAH_PROXIMITY_OPTIONS: ReadonlyArray<{
  value: UmrahProximityChoice
  label: string
}> = [
  { value: "any", label: "Any" },
  { value: "walking", label: "Walking <=500m" },
  { value: "shuttle", label: "Economy Shuttle" },
]

const CUSTOM_NIGHTS_ITEMS = [
  { value: "7", label: "7 Nights" },
  { value: "10", label: "10 Nights" },
  { value: "14", label: "14 Nights" },
  { value: "21", label: "21 Nights" },
  { value: "28", label: "28 Nights" },
] as const

const POPULAR_QUICK_LINKS: ReadonlyArray<
  | { href: string; origin: string; destination: string }
  | { href: string; label: string }
> = [
  {
    href: "/group-tickets/lahore-to-jeddah",
    origin: "Lahore",
    destination: "Jeddah",
  },
  {
    href: "/group-tickets/islamabad-to-jeddah",
    origin: "Islamabad",
    destination: "Jeddah",
  },
  {
    href: "/group-tickets/karachi-to-jeddah",
    origin: "Karachi",
    destination: "Jeddah",
  },
  {
    href: "/group-tickets/lahore-to-dubai",
    origin: "Lahore",
    destination: "Dubai",
  },
  { href: "/#track-status", label: "Track Booking" },
]

const LEGACY_BUILDER_QUERY_KEYS = [
  "preset",
  "departureCity",
  "arrivalAirport",
  "makkahHotelId",
  "madinahHotelId",
  "visaOnly",
  "adults",
] as const

interface NetworkInformationLike extends EventTarget {
  readonly saveData?: boolean
}

interface NavigatorWithConnection {
  readonly connection?: NetworkInformationLike
}

const noopSubscribe = () => () => {}

function subscribeReducedMotion(onStoreChange: () => void): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {}
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
  mq.addEventListener("change", onStoreChange)
  return () => mq.removeEventListener("change", onStoreChange)
}

function getReducedMotionSnapshot(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function subscribeSaveData(onStoreChange: () => void): () => void {
  if (typeof navigator === "undefined") {
    return () => {}
  }
  const conn = (navigator as unknown as NavigatorWithConnection).connection
  if (!conn || typeof conn.addEventListener !== "function") {
    return () => {}
  }
  conn.addEventListener("change", onStoreChange)
  return () => conn.removeEventListener("change", onStoreChange)
}

function getSaveDataSnapshot(): boolean {
  if (typeof navigator === "undefined") {
    return false
  }
  return Boolean(
    (navigator as unknown as NavigatorWithConnection).connection?.saveData
  )
}

export interface HomeSearchHeroProps {
  slides?: PublicHeroSlide[]
  totalUmrahFlights?: number
  totalTicketBlocks?: number
}

function useSafeAppRouter() {
  try {
    return useRouter()
  } catch {
    return null
  }
}

function parseIsoCalendarDate(isoDate: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return undefined
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!year || !month || !day) return undefined
  return new Date(year, month - 1, day)
}

function formatPassengerSummary(
  adults: number,
  children: number,
  infants: number
): string {
  const parts: string[] = [`${adults} ${adults === 1 ? "Adult" : "Adults"}`]
  if (children > 0) {
    parts.push(`${children} ${children === 1 ? "Child" : "Children"}`)
  }
  if (infants > 0) {
    parts.push(`${infants} ${infants === 1 ? "Infant" : "Infants"}`)
  }
  return parts.join(", ")
}

interface DockAirportComboboxProps {
  id: string
  ariaLabel: string
  options: ReadonlyArray<AirportComboOption>
  valueCode: string
  disabled?: boolean
  placeholder: string
  onSelectCode: (code: string) => void
}

function DockAirportCombobox({
  id,
  ariaLabel,
  options,
  valueCode,
  disabled = false,
  placeholder,
  onSelectCode,
}: DockAirportComboboxProps): React.ReactElement {
  const selectedOption = useMemo(
    () => options.find((opt) => opt.code === valueCode) ?? options[0] ?? null,
    [options, valueCode]
  )

  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="min-w-0 flex-1">
        <Combobox
          items={options}
          value={selectedOption}
          disabled={disabled}
          itemToStringLabel={(item) => item.cityName}
          isItemEqualToValue={(a, b) => a.code === b.code}
          onValueChange={(next) => {
            if (next) {
              onSelectCode(next.code)
            }
          }}
        >
          <ComboboxInput
            id={id}
            aria-label={ariaLabel}
            placeholder={placeholder}
            disabled={disabled}
            showTrigger
            className="h-7 w-full border-0 bg-transparent px-0 text-sm font-semibold text-foreground shadow-none ring-0 focus-within:border-0 focus-within:ring-0 has-[[data-slot=input-group-control]:focus-visible]:border-0 has-[[data-slot=input-group-control]:focus-visible]:ring-0 [&_input]:h-7 [&_input]:px-0 [&_input]:text-sm [&_input]:font-semibold [&_input]:text-foreground [&_input]:placeholder:font-normal"
          />
          <ComboboxContent className="min-w-60">
            <ComboboxEmpty>No matching airport found.</ComboboxEmpty>
            <ComboboxList>
              {(item: AirportComboOption) => (
                <ComboboxItem key={item.code} value={item}>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                    <span className="truncate">{item.cityName}</span>
                    {item.code !== "ALL" ? (
                      <Badge
                        variant="secondary"
                        className="font-mono text-[11px] font-bold text-primary tabular-nums"
                      >
                        {item.code}
                      </Badge>
                    ) : null}
                  </span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>
      {!disabled && selectedOption && selectedOption.code !== "ALL" ? (
        <span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary tabular-nums">
          {selectedOption.code}
        </span>
      ) : null}
    </div>
  )
}

interface TravellersPopoverProps {
  id: string
  label: string
  adults: number
  childrenCount: number
  infants: number
  open: boolean
  onOpenChange: (open: boolean) => void
  onChangeCounts: (next: {
    adults: number
    children: number
    infants: number
  }) => void
}

function TravellersPopover({
  id,
  label,
  adults,
  childrenCount,
  infants,
  open,
  onOpenChange,
  onChangeCounts,
}: TravellersPopoverProps): React.ReactElement {
  const summary = formatPassengerSummary(adults, childrenCount, infants)

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        render={
          <button
            id={id}
            type="button"
            className="flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85"
          />
        }
      >
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <Users
            className="size-3.5 shrink-0 text-gold-text"
            aria-hidden="true"
          />
          <span className="truncate tabular-nums">{summary}</span>
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={10} className="w-72 p-4">
        <div className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">
                Adults
              </span>
              <span className="text-xs text-muted-foreground">Age 12+ yrs</span>
            </div>
            <ButtonGroup>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={adults <= 1}
                aria-label={`Decrease Adults for ${label}`}
                onClick={() => {
                  const nextAdults = Math.max(1, adults - 1)
                  onChangeCounts({
                    adults: nextAdults,
                    children: childrenCount,
                    infants: Math.min(infants, nextAdults),
                  })
                }}
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </Button>
              <span className="flex min-w-8 items-center justify-center border-y border-border px-2 text-sm font-semibold tabular-nums">
                {adults}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={adults >= 12}
                aria-label={`Increase Adults for ${label}`}
                onClick={() =>
                  onChangeCounts({
                    adults: Math.min(12, adults + 1),
                    children: childrenCount,
                    infants,
                  })
                }
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </Button>
            </ButtonGroup>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">
                Children
              </span>
              <span className="text-xs text-muted-foreground">
                Age 2 to 11 yrs
              </span>
            </div>
            <ButtonGroup>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={childrenCount <= 0}
                aria-label={`Decrease Children for ${label}`}
                onClick={() =>
                  onChangeCounts({
                    adults,
                    children: Math.max(0, childrenCount - 1),
                    infants,
                  })
                }
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </Button>
              <span className="flex min-w-8 items-center justify-center border-y border-border px-2 text-sm font-semibold tabular-nums">
                {childrenCount}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={childrenCount >= 12}
                aria-label={`Increase Children for ${label}`}
                onClick={() =>
                  onChangeCounts({
                    adults,
                    children: Math.min(12, childrenCount + 1),
                    infants,
                  })
                }
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </Button>
            </ButtonGroup>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">
                Infants
              </span>
              <span className="text-xs text-muted-foreground">
                Under 2 yrs (0 beds)
              </span>
            </div>
            <ButtonGroup>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={infants <= 0}
                aria-label={`Decrease Infants for ${label}`}
                onClick={() =>
                  onChangeCounts({
                    adults,
                    children: childrenCount,
                    infants: Math.max(0, infants - 1),
                  })
                }
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </Button>
              <span className="flex min-w-8 items-center justify-center border-y border-border px-2 text-sm font-semibold tabular-nums">
                {infants}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                disabled={infants >= adults}
                aria-label={`Increase Infants for ${label}`}
                onClick={() =>
                  onChangeCounts({
                    adults,
                    children: childrenCount,
                    infants: Math.min(adults, infants + 1),
                  })
                }
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </Button>
            </ButtonGroup>
          </div>

          <div className="border-t border-border pt-2.5">
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="w-full rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
            >
              Done
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function HomeSearchHero({
  slides = [],
}: HomeSearchHeroProps): React.ReactElement {
  const router = useSafeAppRouter()
  const activeSlides = slides.length > 0 ? slides : DEFAULT_HERO_SLIDES

  const [current, setCurrent] = useState(0)
  const heroRef = useRef<HTMLElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  const hasHydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  )
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  )
  const prefersSaveData = useSyncExternalStore(
    subscribeSaveData,
    getSaveDataSnapshot,
    () => false
  )

  const [isPausedByInteraction, setIsPausedByInteraction] = useState(false)
  const [isVideoPaused, setIsVideoPaused] = useState(false)
  const [isHeroInViewport, setIsHeroInViewport] = useState(true)
  const [isDocumentVisible, setIsDocumentVisible] = useState(true)
  const [failedVideoIds, setFailedVideoIds] = useState<ReadonlySet<string>>(
    () => new Set()
  )
  const [stalledVideoSessionKey, setStalledVideoSessionKey] = useState<
    string | null
  >(null)
  const [playingVideoSessionKey, setPlayingVideoSessionKey] = useState<
    string | null
  >(null)

  const safeCurrent = current < activeSlides.length ? current : 0
  const activeSlide = activeSlides[safeCurrent] ?? activeSlides[0]!
  const slideIdentity = activeSlide.id ?? String(safeCurrent)
  const trimmedVideoUrl = activeSlide.videoUrl?.trim() || null
  const activeVideoSessionKey = trimmedVideoUrl
    ? `${slideIdentity}:${trimmedVideoUrl}`
    : null

  const canUseAmbientVideo =
    hasHydrated && !prefersReducedMotion && !prefersSaveData
  const isVideoStalled =
    activeVideoSessionKey !== null &&
    stalledVideoSessionKey === activeVideoSessionKey
  const isVideoCapableSlide =
    canUseAmbientVideo &&
    Boolean(trimmedVideoUrl) &&
    !failedVideoIds.has(slideIdentity) &&
    !isVideoStalled
  const hasVideoStartedPlaying =
    isVideoCapableSlide &&
    activeVideoSessionKey !== null &&
    playingVideoSessionKey === activeVideoSessionKey
  const isStageVisible = isHeroInViewport && isDocumentVisible

  // Pause off-screen or hidden-tab video playback immediately
  useEffect(() => {
    const root = heroRef.current
    const handleVisibilityChange = () => {
      if (typeof document !== "undefined") {
        setIsDocumentVisible(document.visibilityState !== "hidden")
      }
    }

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange)
    }

    let observer: IntersectionObserver | null = null
    if (root && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0]
          if (entry) {
            setIsHeroInViewport(entry.isIntersecting)
          }
        },
        { threshold: 0.05 }
      )
      observer.observe(root)
    }

    return () => {
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange)
      }
      observer?.disconnect()
    }
  }, [])

  // Drive ambient HTML5 <video> play/pause safely with AbortError guard
  useEffect(() => {
    const el = videoRef.current
    if (!isVideoCapableSlide || !activeVideoSessionKey || !el) {
      return
    }

    el.defaultMuted = true
    el.muted = true

    if (isVideoPaused || !isStageVisible) {
      el.pause()
      return
    }

    let cancelled = false
    const playPromise = el.play()
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch((err: unknown) => {
        if (cancelled) return
        const errName =
          err && typeof err === "object" && "name" in err
            ? String((err as { name?: unknown }).name)
            : ""
        if (errName === "AbortError") {
          return
        }
        setFailedVideoIds((prev) => {
          if (prev.has(slideIdentity)) return prev
          const next = new Set(prev)
          next.add(slideIdentity)
          return next
        })
      })
    }

    return () => {
      cancelled = true
      el.pause()
    }
  }, [
    activeVideoSessionKey,
    isStageVisible,
    isVideoCapableSlide,
    isVideoPaused,
    slideIdentity,
  ])

  // Buffering stall fallback -> poster + normal slide rotation
  useEffect(() => {
    if (
      !isVideoCapableSlide ||
      !activeVideoSessionKey ||
      hasVideoStartedPlaying ||
      isVideoPaused ||
      !isStageVisible
    ) {
      return
    }

    const stallTimer = setTimeout(() => {
      setStalledVideoSessionKey(activeVideoSessionKey)
      if (activeSlides.length > 1 && !isPausedByInteraction) {
        setCurrent((prev) => (prev + 1) % activeSlides.length)
      }
    }, VIDEO_BUFFER_STALL_MS)

    return () => clearTimeout(stallTimer)
  }, [
    activeSlides.length,
    activeVideoSessionKey,
    hasVideoStartedPlaying,
    isPausedByInteraction,
    isStageVisible,
    isVideoCapableSlide,
    isVideoPaused,
  ])

  // Auto-advance photo & video slides when not paused
  useEffect(() => {
    if (
      activeSlides.length <= 1 ||
      prefersReducedMotion ||
      isPausedByInteraction ||
      !isStageVisible
    ) {
      return
    }

    if (isVideoCapableSlide) {
      if (isVideoPaused) {
        return
      }
      const ceilingTimer = setTimeout(() => {
        setCurrent((prev) => (prev + 1) % activeSlides.length)
      }, VIDEO_MAX_DURATION_MS)
      return () => clearTimeout(ceilingTimer)
    }

    const photoTimer = setTimeout(() => {
      setCurrent((prev) => (prev + 1) % activeSlides.length)
    }, PHOTO_SLIDE_DURATION_MS)
    return () => clearTimeout(photoTimer)
  }, [
    activeSlides.length,
    activeVideoSessionKey,
    isPausedByInteraction,
    isStageVisible,
    isVideoCapableSlide,
    isVideoPaused,
    prefersReducedMotion,
    safeCurrent,
  ])

  // Authored GSAP focal settle without SSR opacity:0
  useGSAP(
    () => {
      const root = heroRef.current
      if (!root || !ensureGsapPlugins()) return

      const mm = gsap.matchMedia()
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-hero-copy]",
          { y: 12 },
          {
            y: 0,
            duration: 0.5,
            ease: HARAMAIN_GSAP_EASE,
            clearProps: "transform",
          }
        )
        gsap.fromTo(
          "[data-hero-active-media]",
          { scale: 1.025 },
          {
            scale: 1,
            duration: 0.85,
            ease: HARAMAIN_GSAP_EASE,
            clearProps: "transform",
          }
        )
      })

      return () => {
        mm.revert()
      }
    },
    { scope: heroRef, dependencies: [safeCurrent] }
  )

  const navigateTo = useCallback(
    (href: string, replace = false) => {
      if (router) {
        if (replace) {
          router.replace(href)
        } else {
          router.push(href)
        }
      } else if (typeof window !== "undefined") {
        if (replace) {
          window.location.replace(href)
        } else {
          window.location.assign(href)
        }
      }
    },
    [router]
  )

  // Preserve legacy `/?preset=...` and `#journey-builder` bookmarks cleanly without ISR bailout
  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const hasLegacyQuery = LEGACY_BUILDER_QUERY_KEYS.some((key) =>
      params.has(key)
    )
    if (window.location.hash === "#journey-builder" || hasLegacyQuery) {
      navigateTo(`/custom-umrah${window.location.search}`, true)
    }
  }, [navigateTo])

  const todayPkt = useMemo(() => getTodayPktIso(), [])
  const minCalendarDate = useMemo(
    () => parseIsoCalendarDate(todayPkt),
    [todayPkt]
  )

  const [activeTab, setActiveTab] = useState<HeroSearchTab>("packages")

  // Tab 1: Umrah Packages
  const [umrahCity, setUmrahCity] = useState<string>("ALL")
  const [umrahDuration, setUmrahDuration] = useState<string>("__any__")
  const [umrahMode, setUmrahMode] = useState<UmrahFlightMode>("all")
  const [umrahRoom, setUmrahRoom] = useState<string>("any")
  const [umrahProximity, setUmrahProximity] =
    useState<UmrahProximityChoice>("any")
  const [umrahPopoverOpen, setUmrahPopoverOpen] = useState(false)

  // Tab 2: Group Flights
  const [ticketOrigin, setTicketOrigin] = useState<string>("LHE")
  const [ticketDestination, setTicketDestination] = useState<string>("JED")
  const [ticketDate, setTicketDate] = useState<string>("")
  const [ticketDatePopoverOpen, setTicketDatePopoverOpen] = useState(false)
  const [ticketAdults, setTicketAdults] = useState(1)
  const [ticketChildren, setTicketChildren] = useState(0)
  const [ticketInfants, setTicketInfants] = useState(0)
  const [ticketPaxPopoverOpen, setTicketPaxPopoverOpen] = useState(false)

  // Tab 3: Custom Umrah
  const [customGateway, setCustomGateway] = useState<string>("LHE")
  const [customArrivalDate, setCustomArrivalDate] = useState<string>("")
  const [customDatePopoverOpen, setCustomDatePopoverOpen] = useState(false)
  const [customNights, setCustomNights] = useState<string>("14")
  const [customAdults, setCustomAdults] = useState(2)
  const [customChildren, setCustomChildren] = useState(0)
  const [customInfants, setCustomInfants] = useState(0)
  const [customPaxPopoverOpen, setCustomPaxPopoverOpen] = useState(false)

  const selectedTicketDateObj = useMemo(
    () => (ticketDate ? parseIsoCalendarDate(ticketDate) : undefined),
    [ticketDate]
  )
  const selectedCustomDateObj = useMemo(
    () =>
      customArrivalDate ? parseIsoCalendarDate(customArrivalDate) : undefined,
    [customArrivalDate]
  )

  const roomAndHaramSummary = useMemo(() => {
    const roomLabel =
      UMRAH_ROOM_OPTIONS.find((r) => r.value === umrahRoom)?.label ?? "Any"
    const roomPart =
      umrahRoom === "any" ? "Any Room" : `${roomLabel} Room`
    const proxPart =
      umrahProximity === "walking"
        ? "Walking <=500m"
        : umrahProximity === "shuttle"
          ? "Economy Shuttle"
          : "Any Distance"
    if (umrahMode === "land_only") {
      return `Land-Only, ${roomPart}`
    }
    return `${roomPart}, ${proxPart}`
  }, [umrahMode, umrahProximity, umrahRoom])

  function handleUmrahSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (umrahMode === "land_only") {
      params.set("mode", "land_only")
    } else if (umrahCity && umrahCity !== "ALL") {
      params.set("city", umrahCity)
    }
    if (umrahRoom !== "any") {
      params.set("room", umrahRoom)
    }
    if (umrahProximity === "walking") {
      params.set("makkahBand", "up_to_300m,300_to_600m")
    } else if (umrahProximity === "shuttle") {
      params.set("makkahBand", "shuttle")
    }
    if (umrahDuration && umrahDuration !== "__any__") {
      params.set("duration", umrahDuration)
    }
    const qs = params.toString()
    navigateTo(qs ? `/umrah-packages?${qs}` : "/umrah-packages")
  }

  function handleTicketsSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (ticketOrigin && ticketOrigin !== "ALL") {
      params.set("origin", ticketOrigin)
    }
    if (ticketDestination && ticketDestination !== "ALL") {
      params.set("dest", ticketDestination)
    }
    if (ticketDate) {
      params.set("date", ticketDate)
    }
    if (ticketAdults !== 1) {
      params.set("adults", String(ticketAdults))
    }
    if (ticketChildren > 0) {
      params.set("children", String(ticketChildren))
    }
    if (ticketInfants > 0) {
      params.set("infants", String(ticketInfants))
    }
    const qs = params.toString()
    navigateTo(qs ? `/group-tickets?${qs}` : "/group-tickets")
  }

  function handleCustomLaunch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const params = new URLSearchParams()
    params.set("preset", "complete_umrah")
    params.set("departureCity", customGateway)
    if (customArrivalDate) {
      params.set("arrivalDate", customArrivalDate)
    }
    params.set("nights", customNights)
    params.set("adults", String(customAdults))
    if (customChildren > 0) {
      params.set("children", String(customChildren))
    }
    if (customInfants > 0) {
      params.set("infants", String(customInfants))
    }
    navigateTo(`/custom-umrah?${params.toString()}`)
  }

  function prevSlide() {
    setCurrent((prev) => {
      const base = prev < activeSlides.length ? prev : 0
      return base === 0 ? activeSlides.length - 1 : base - 1
    })
  }

  function nextSlide() {
    setCurrent((prev) => {
      const base = prev < activeSlides.length ? prev : 0
      return (base + 1) % activeSlides.length
    })
  }

  function handleVideoError(targetIdentity: string) {
    setFailedVideoIds((prev) => {
      if (prev.has(targetIdentity)) return prev
      const next = new Set(prev)
      next.add(targetIdentity)
      return next
    })
  }

  const showSlideControls = activeSlides.length > 1 || isVideoCapableSlide

  return (
    <section
      ref={heroRef}
      aria-labelledby="home-hero-heading"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPausedByInteraction(true)}
      onMouseLeave={() => setIsPausedByInteraction(false)}
      onFocusCapture={() => setIsPausedByInteraction(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPausedByInteraction(false)
        }
      }}
      className="relative -mt-18 flex min-h-[610px] w-full flex-col justify-between overflow-hidden bg-sidebar text-white lg:min-h-[650px]"
    >
      {/* Full-Bleed CMS Photo & Lazy Ambient Video Layer */}
      {activeSlides.map((s, idx) => {
        const shouldMountSlide = idx === 0 || hasHydrated
        if (!shouldMountSlide) {
          return null
        }
        const isCurrent = idx === safeCurrent
        const itemIdentity = s.id ?? String(idx)
        const shouldMountSlideVideo =
          isCurrent && isVideoCapableSlide && Boolean(activeVideoSessionKey)

        return (
          <div
            key={s.id ?? idx}
            aria-hidden={!isCurrent}
            data-hero-active-media={isCurrent ? "true" : undefined}
            className={cn(
              "absolute inset-0",
              prefersReducedMotion
                ? ""
                : "transition-opacity duration-700 ease-out",
              isCurrent
                ? "z-0 opacity-100"
                : "pointer-events-none z-0 opacity-0"
            )}
          >
            <Image
              src={s.imageUrl}
              alt={s.title}
              fill
              preload={idx === 0}
              unoptimized={shouldBypassNextImageOptimization(s.imageUrl)}
              className="object-cover object-center"
              sizes="100vw"
            />

            {shouldMountSlideVideo && activeVideoSessionKey && (
              <video
                key={activeVideoSessionKey}
                ref={videoRef}
                src={trimmedVideoUrl ?? undefined}
                poster={s.imageUrl}
                muted
                playsInline
                preload="metadata"
                loop={activeSlides.length === 1 || isPausedByInteraction}
                aria-hidden="true"
                data-testid="hero-ambient-video"
                onPlaying={() =>
                  setPlayingVideoSessionKey(activeVideoSessionKey)
                }
                onEnded={() => {
                  if (
                    activeSlides.length > 1 &&
                    !isPausedByInteraction &&
                    !isVideoPaused
                  ) {
                    setCurrent((prev) => (prev + 1) % activeSlides.length)
                  }
                }}
                onError={() => handleVideoError(itemIdentity)}
                className={cn(
                  "pointer-events-none absolute inset-0 size-full object-cover object-center transition-opacity duration-500 ease-out motion-reduce:transition-none",
                  hasVideoStartedPlaying ? "opacity-100" : "opacity-0"
                )}
              />
            )}
          </div>
        )
      })}

      {/* Directional Midnight Petrol Teal Scrims */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-sidebar/92 via-primary/72 to-primary/35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-sidebar/85 via-transparent to-sidebar/45"
      />

      {/* Foreground Content & Single-Row Floating Search Dock */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end gap-8 px-4 pt-26 pb-9 sm:px-6 sm:pt-30 sm:pb-11 lg:px-8 lg:pt-32 lg:pb-12">
        <div data-hero-copy className="max-w-3xl">
          <h1
            id="home-hero-heading"
            className="min-w-0 text-3xl leading-[1.08] font-bold tracking-[-0.025em] text-balance break-words text-white sm:text-5xl lg:text-[3.35rem]"
          >
            {activeSlide.title}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            {activeSlide.subtitle}
          </p>
        </div>

        {/* Single-Row Floating Search Dock */}
        <div className="w-full">
          <Tabs
            value={activeTab}
            onValueChange={(nextVal) => {
              if (
                nextVal === "packages" ||
                nextVal === "tickets" ||
                nextVal === "custom"
              ) {
                setActiveTab(nextVal)
              }
            }}
            className="gap-0"
          >
            {/* Floating Mode Pill Switcher */}
            <TabsList
              aria-label="Choose pilgrimage or flight search mode"
              className="mb-2.5 flex !h-auto w-full flex-wrap items-center justify-start gap-1 rounded-xl border border-white/15 bg-sidebar/75 p-1 backdrop-blur-md sm:w-fit"
            >
              <TabsTrigger
                id="hero-tab-packages"
                value="packages"
                className="min-h-9 flex-1 gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white/85 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none sm:flex-initial sm:gap-2 sm:px-4 sm:py-2 sm:text-sm data-active:bg-card data-active:text-primary data-active:shadow-none"
              >
                <Compass className="size-4 shrink-0" aria-hidden="true" />
                <span>Umrah Packages</span>
              </TabsTrigger>

              <TabsTrigger
                id="hero-tab-tickets"
                value="tickets"
                className="min-h-9 flex-1 gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white/85 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none sm:flex-initial sm:gap-2 sm:px-4 sm:py-2 sm:text-sm data-active:bg-card data-active:text-primary data-active:shadow-none"
              >
                <Plane className="size-4 shrink-0" aria-hidden="true" />
                <span>Group Flights</span>
              </TabsTrigger>

              <TabsTrigger
                id="hero-tab-custom"
                value="custom"
                className="min-h-9 flex-1 gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white/85 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none sm:flex-initial sm:gap-2 sm:px-4 sm:py-2 sm:text-sm data-active:bg-card data-active:text-primary data-active:shadow-none"
              >
                <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                <span>Custom Umrah</span>
              </TabsTrigger>
            </TabsList>

            {/* ONE Unified White Floating Search Bar */}
            <div className="w-full rounded-2xl bg-card p-2 text-card-foreground shadow-2xl shadow-sidebar/35">
              {/* Tab 1: Umrah Packages */}
              <TabsContent value="packages" className="mt-0">
                <form
                  id="hero-panel-packages"
                  onSubmit={handleUmrahSearch}
                  className="flex flex-col divide-y divide-border/80 lg:grid lg:grid-cols-[1.25fr_1fr_1.35fr_auto] lg:items-center lg:divide-x lg:divide-y-0"
                >
                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-umrah-origin"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Origin
                    </label>
                    <DockAirportCombobox
                      id="hero-umrah-origin"
                      ariaLabel="Departing airport or city"
                      options={PAKISTAN_ORIGINS}
                      valueCode={umrahMode === "land_only" ? "ALL" : umrahCity}
                      disabled={umrahMode === "land_only"}
                      placeholder="All Pakistan Origins"
                      onSelectCode={setUmrahCity}
                    />
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-umrah-duration"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Duration
                    </label>
                    <Select
                      items={UMRAH_DURATION_ITEMS}
                      value={umrahDuration}
                      onValueChange={(v) => {
                        if (v !== null) setUmrahDuration(v)
                      }}
                    >
                      <SelectTrigger
                        id="hero-umrah-duration"
                        className="h-7 w-full border-0 bg-transparent px-0 text-sm font-semibold text-foreground shadow-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[size=default]:h-7"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        <SelectGroup>
                          {UMRAH_DURATION_ITEMS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-umrah-room-haram"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Room &amp; Haram
                    </label>
                    <Popover
                      open={umrahPopoverOpen}
                      onOpenChange={setUmrahPopoverOpen}
                    >
                      <PopoverTrigger
                        render={
                          <button
                            id="hero-umrah-room-haram"
                            type="button"
                            className="flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85"
                          />
                        }
                      >
                        <span className="truncate">{roomAndHaramSummary}</span>
                        <ChevronDown
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </PopoverTrigger>
                      <PopoverContent
                        align="start"
                        sideOffset={10}
                        className="w-80 p-4"
                      >
                        <div className="flex flex-col gap-4">
                          <div className="flex flex-col gap-1.5">
                            <span
                              id="hero-umrah-flight-inclusion-label"
                              className="text-xs font-semibold text-foreground"
                            >
                              Flight Inclusion
                            </span>
                            <ToggleGroup
                              multiple={false}
                              spacing={1}
                              value={[umrahMode]}
                              onValueChange={(vals) => {
                                const next = vals[0]
                                if (next === "all" || next === "land_only") {
                                  setUmrahMode(next)
                                }
                              }}
                              aria-labelledby="hero-umrah-flight-inclusion-label"
                              className="flex-wrap"
                            >
                              <ToggleGroupItem
                                value="all"
                                className="min-h-8 rounded-lg border border-border bg-secondary/60 px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                              >
                                All Flights
                              </ToggleGroupItem>
                              <ToggleGroupItem
                                value="land_only"
                                className="min-h-8 rounded-lg border border-border bg-secondary/60 px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                              >
                                Without Flight
                              </ToggleGroupItem>
                            </ToggleGroup>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <span
                              id="hero-umrah-room-tier-label"
                              className="text-xs font-semibold text-foreground"
                            >
                              Room Occupancy
                            </span>
                            <ToggleGroup
                              multiple={false}
                              spacing={1}
                              value={[umrahRoom]}
                              onValueChange={(vals) => {
                                const next = vals[0]
                                if (next) setUmrahRoom(next)
                              }}
                              aria-labelledby="hero-umrah-room-tier-label"
                              className="flex-wrap"
                            >
                              {UMRAH_ROOM_OPTIONS.map((opt) => (
                                <ToggleGroupItem
                                  key={opt.value}
                                  value={opt.value}
                                  className="min-h-8 rounded-lg border border-border bg-secondary/60 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                                >
                                  {opt.label}
                                </ToggleGroupItem>
                              ))}
                            </ToggleGroup>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <span
                              id="hero-umrah-proximity-label"
                              className="text-xs font-semibold text-foreground"
                            >
                              Makkah Proximity
                            </span>
                            <ToggleGroup
                              multiple={false}
                              spacing={1}
                              value={[umrahProximity]}
                              onValueChange={(vals) => {
                                const next = vals[0] as
                                  | UmrahProximityChoice
                                  | undefined
                                if (next) setUmrahProximity(next)
                              }}
                              aria-labelledby="hero-umrah-proximity-label"
                              className="flex-wrap"
                            >
                              {UMRAH_PROXIMITY_OPTIONS.map((opt) => (
                                <ToggleGroupItem
                                  key={opt.value}
                                  value={opt.value}
                                  className="min-h-8 rounded-lg border border-border bg-secondary/60 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                                >
                                  {opt.label}
                                </ToggleGroupItem>
                              ))}
                            </ToggleGroup>
                          </div>

                          <div className="border-t border-border pt-2.5">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setUmrahPopoverOpen(false)}
                              className="w-full rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                            >
                              Apply Selection
                            </Button>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="pt-2 lg:pt-0 lg:pl-2">
                    <Button
                      type="submit"
                      className="h-13 w-full rounded-xl bg-primary px-7 text-sm font-semibold whitespace-nowrap text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-50 lg:w-auto"
                    >
                      <Search data-icon="inline-start" aria-hidden="true" />
                      <span>Search Packages</span>
                    </Button>
                  </div>
                </form>
              </TabsContent>

              {/* Tab 2: Group Flights */}
              <TabsContent value="tickets" className="mt-0">
                <form
                  id="hero-panel-tickets"
                  onSubmit={handleTicketsSearch}
                  className="flex flex-col divide-y divide-border/80 lg:grid lg:grid-cols-[1.15fr_1.15fr_1fr_0.95fr_auto] lg:items-center lg:divide-x lg:divide-y-0"
                >
                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-ticket-origin"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      From
                    </label>
                    <DockAirportCombobox
                      id="hero-ticket-origin"
                      ariaLabel="Flight origin airport"
                      options={PAKISTAN_ORIGINS}
                      valueCode={ticketOrigin}
                      placeholder="Select origin"
                      onSelectCode={setTicketOrigin}
                    />
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-ticket-dest"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      To
                    </label>
                    <DockAirportCombobox
                      id="hero-ticket-dest"
                      ariaLabel="Flight destination airport"
                      options={TICKET_DESTINATIONS}
                      valueCode={ticketDestination}
                      placeholder="Select destination"
                      onSelectCode={setTicketDestination}
                    />
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-ticket-date"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Departure Date
                    </label>
                    <Popover
                      open={ticketDatePopoverOpen}
                      onOpenChange={setTicketDatePopoverOpen}
                    >
                      <PopoverTrigger
                        render={
                          <button
                            id="hero-ticket-date"
                            type="button"
                            className={cn(
                              "flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85",
                              selectedTicketDateObj
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          />
                        }
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <CalendarDays
                            className="size-3.5 shrink-0 text-gold-text"
                            aria-hidden="true"
                          />
                          <span className="truncate tabular-nums">
                            {selectedTicketDateObj
                              ? format(selectedTicketDateObj, "dd MMM yyyy")
                              : "Any Date"}
                          </span>
                        </span>
                        <ChevronDown
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </PopoverTrigger>
                      <PopoverContent
                        align="start"
                        sideOffset={10}
                        className="w-auto p-0"
                      >
                        <Calendar
                          mode="single"
                          selected={selectedTicketDateObj}
                          disabled={
                            minCalendarDate
                              ? { before: minCalendarDate }
                              : undefined
                          }
                          onSelect={(day) => {
                            setTicketDate(day ? format(day, "yyyy-MM-dd") : "")
                            setTicketDatePopoverOpen(false)
                          }}
                        />
                        {ticketDate ? (
                          <div className="border-t border-border p-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setTicketDate("")
                                setTicketDatePopoverOpen(false)
                              }}
                              className="w-full text-xs text-muted-foreground"
                            >
                              Clear date filter
                            </Button>
                          </div>
                        ) : null}
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-ticket-passengers"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Passengers
                    </label>
                    <TravellersPopover
                      id="hero-ticket-passengers"
                      label="group flight"
                      adults={ticketAdults}
                      childrenCount={ticketChildren}
                      infants={ticketInfants}
                      open={ticketPaxPopoverOpen}
                      onOpenChange={setTicketPaxPopoverOpen}
                      onChangeCounts={(next) => {
                        setTicketAdults(next.adults)
                        setTicketChildren(next.children)
                        setTicketInfants(next.infants)
                      }}
                    />
                  </div>

                  <div className="pt-2 lg:pt-0 lg:pl-2">
                    <Button
                      type="submit"
                      className="h-13 w-full rounded-xl bg-primary px-7 text-sm font-semibold whitespace-nowrap text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-50 lg:w-auto"
                    >
                      <Search data-icon="inline-start" aria-hidden="true" />
                      <span>Search Flights</span>
                    </Button>
                  </div>
                </form>
              </TabsContent>

              {/* Tab 3: Custom Umrah */}
              <TabsContent value="custom" className="mt-0">
                <form
                  id="hero-panel-custom"
                  onSubmit={handleCustomLaunch}
                  className="flex flex-col divide-y divide-border/80 lg:grid lg:grid-cols-[1.15fr_1fr_1fr_1fr_auto] lg:items-center lg:divide-x lg:divide-y-0"
                >
                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-custom-gateway"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Origin City
                    </label>
                    <DockAirportCombobox
                      id="hero-custom-gateway"
                      ariaLabel="Custom Umrah origin city"
                      options={CUSTOM_GATEWAY_OPTIONS}
                      valueCode={customGateway}
                      placeholder="Select origin city"
                      onSelectCode={setCustomGateway}
                    />
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-custom-arrival"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Arrival Date
                    </label>
                    <Popover
                      open={customDatePopoverOpen}
                      onOpenChange={setCustomDatePopoverOpen}
                    >
                      <PopoverTrigger
                        render={
                          <button
                            id="hero-custom-arrival"
                            type="button"
                            className={cn(
                              "flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85",
                              selectedCustomDateObj
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          />
                        }
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <CalendarDays
                            className="size-3.5 shrink-0 text-gold-text"
                            aria-hidden="true"
                          />
                          <span className="truncate tabular-nums">
                            {selectedCustomDateObj
                              ? format(selectedCustomDateObj, "dd MMM yyyy")
                              : "Flexible Date"}
                          </span>
                        </span>
                        <ChevronDown
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </PopoverTrigger>
                      <PopoverContent
                        align="start"
                        sideOffset={10}
                        className="w-auto p-0"
                      >
                        <Calendar
                          mode="single"
                          selected={selectedCustomDateObj}
                          disabled={
                            minCalendarDate
                              ? { before: minCalendarDate }
                              : undefined
                          }
                          onSelect={(day) => {
                            setCustomArrivalDate(
                              day ? format(day, "yyyy-MM-dd") : ""
                            )
                            setCustomDatePopoverOpen(false)
                          }}
                        />
                        {customArrivalDate ? (
                          <div className="border-t border-border p-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setCustomArrivalDate("")
                                setCustomDatePopoverOpen(false)
                              }}
                              className="w-full text-xs text-muted-foreground"
                            >
                              Clear date
                            </Button>
                          </div>
                        ) : null}
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-custom-nights"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Nights
                    </label>
                    <Select
                      items={CUSTOM_NIGHTS_ITEMS}
                      value={customNights}
                      onValueChange={(v) => {
                        if (v !== null) setCustomNights(v)
                      }}
                    >
                      <SelectTrigger
                        id="hero-custom-nights"
                        className="h-7 w-full border-0 bg-transparent px-0 text-sm font-semibold text-foreground shadow-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-[size=default]:h-7"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        <SelectGroup>
                          {CUSTOM_NIGHTS_ITEMS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-0.5 rounded-xl px-3.5 py-2 transition-colors focus-within:bg-secondary/45 hover:bg-secondary/35 motion-reduce:transition-none">
                    <label
                      htmlFor="hero-custom-travellers"
                      className="text-[11px] font-medium text-muted-foreground"
                    >
                      Travellers
                    </label>
                    <TravellersPopover
                      id="hero-custom-travellers"
                      label="custom Umrah"
                      adults={customAdults}
                      childrenCount={customChildren}
                      infants={customInfants}
                      open={customPaxPopoverOpen}
                      onOpenChange={setCustomPaxPopoverOpen}
                      onChangeCounts={(next) => {
                        setCustomAdults(next.adults)
                        setCustomChildren(next.children)
                        setCustomInfants(next.infants)
                      }}
                    />
                  </div>

                  <div className="pt-2 lg:pt-0 lg:pl-2">
                    <Button
                      type="submit"
                      className="h-13 w-full rounded-xl bg-gold px-7 text-sm font-semibold whitespace-nowrap text-gold-foreground hover:bg-gold/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-50 lg:w-auto"
                    >
                      <Sparkles data-icon="inline-start" aria-hidden="true" />
                      <span>Build Itinerary</span>
                    </Button>
                  </div>
                </form>
              </TabsContent>
            </div>
          </Tabs>

          {/* Quiet Translucent Quick Links + Subtle Slide/Video Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 pr-14 sm:pr-16 2xl:pr-0">
            <nav
              aria-label="Popular flight routes and booking lookup"
              className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-white/80"
            >
              <span className="font-medium text-white/60">Popular:</span>
              {POPULAR_QUICK_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-7 items-center gap-1 rounded-sm font-medium whitespace-nowrap text-white/90 transition-colors hover:text-gold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:opacity-80 motion-reduce:transition-none"
                >
                  {"origin" in item ? (
                    <>
                      <span>{item.origin}</span>
                      <ArrowRight
                        className="size-3 shrink-0 text-gold"
                        aria-hidden="true"
                      />
                      <span>{item.destination}</span>
                    </>
                  ) : (
                    <span>{item.label}</span>
                  )}
                </Link>
              ))}
            </nav>

            {showSlideControls ? (
              <div className="flex items-center gap-2">
                {activeSlides.length > 1 ? (
                  <div
                    role="group"
                    aria-label="Slide pagination"
                    className="inline-flex items-center gap-0.5 rounded-full border border-white/15 bg-sidebar/65 px-2 py-1 backdrop-blur-xs"
                  >
                    {activeSlides.map((s, i) => {
                      const isActive = i === safeCurrent
                      return (
                        <button
                          key={s.id ?? i}
                          type="button"
                          onClick={() => setCurrent(i)}
                          aria-current={isActive ? "true" : undefined}
                          className="group relative inline-flex min-h-6 min-w-6 cursor-pointer items-center justify-center rounded-full px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:scale-95 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transform-none"
                        >
                          <span className="sr-only">Go to slide </span>
                          <span className="sr-only">
                            {i + 1}: {s.title}
                          </span>
                          {isActive ? (
                            <span
                              aria-hidden="true"
                              className="relative block h-1.5 w-5 rounded-full bg-white/25"
                            >
                              <MotionPillIndicator
                                layoutId="home-search-hero-slide-pill"
                                className="absolute inset-0 rounded-full bg-gold"
                              />
                            </span>
                          ) : (
                            <span
                              aria-hidden="true"
                              className="block size-1.5 rounded-full bg-white/45 transition-colors group-hover:bg-white/85 motion-reduce:transition-none"
                            />
                          )}
                        </button>
                      )
                    })}
                  </div>
                ) : null}

                {isVideoCapableSlide ? (
                  <button
                    type="button"
                    onClick={() => setIsVideoPaused((prev) => !prev)}
                    aria-label={
                      isVideoPaused
                        ? "Play background video"
                        : "Pause background video"
                    }
                    aria-pressed={isVideoPaused}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-sidebar/75 text-white transition-colors hover:border-gold hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none"
                  >
                    {isVideoPaused ? (
                      <Play className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Pause className="size-3.5" aria-hidden="true" />
                    )}
                  </button>
                ) : null}

                {activeSlides.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={prevSlide}
                      aria-label="Previous slide"
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-sidebar/75 text-white transition-colors hover:border-gold hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none"
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      aria-label="Next slide"
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-sidebar/75 text-white transition-colors hover:border-gold hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none"
                    >
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
