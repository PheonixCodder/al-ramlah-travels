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
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Minus,
  Pause,
  Plane,
  Play,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react"
import {
  ensureGsapPlugins,
  gsap,
  HARAMAIN_GSAP_EASE,
  MotionPillIndicator,
  useGSAP,
} from "@/components/motion"
import type { PublicHeroSlide } from "@/components/public/hero-slider"
import { shouldBypassNextImageOptimization } from "@/components/seo/umrah-pricing-helpers"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Calendar, useIsDesktopCalendar } from "@/components/ui/calendar"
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
import { CalendarFooterBar } from "@/components/ui/themed-date-picker"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  addDaysIso,
  diffDaysIso,
  formatDisplayDate,
  formatMonthYearLabel,
  getRollingPktMonthOptions,
  getTodayPktDate,
  parseIsoCalendarDate,
  toIsoCalendarDate,
} from "@/lib/domain/date-formatters"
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

interface AirportPickerOption {
  code: string
  cityName: string
  airportSubtitle: string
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
    imageUrl: "/brand/makkah-haram.webp",
    videoUrl: null,
    primaryCtaLabel: "Explore Umrah Packages",
    primaryCtaUrl: "/umrah-packages",
  },
  {
    id: "default-madinah-nabawi",
    title: "Peace & Proximity Near Masjid an-Nabawi",
    subtitle:
      "Handpicked Markaziyah stays, private GMC transfers, and guided Ziyarat tailored for your family.",
    imageUrl: "/brand/madinah-nabawi.webp",
    videoUrl: null,
    primaryCtaLabel: "View Madinah Hotels",
    primaryCtaUrl: "/hotels/madinah",
  },
]

const PAKISTAN_ORIGINS: ReadonlyArray<AirportPickerOption> = [
  {
    code: "ALL",
    cityName: "All Pakistan Origins",
    airportSubtitle: "Lahore, Islamabad, Karachi & regional gateways",
    label: "All Pakistan Origins",
  },
  {
    code: "LHE",
    cityName: "Lahore",
    airportSubtitle: "Allama Iqbal Intl",
    label: "Lahore (LHE)",
  },
  {
    code: "ISB",
    cityName: "Islamabad",
    airportSubtitle: "Islamabad Intl",
    label: "Islamabad (ISB)",
  },
  {
    code: "KHI",
    cityName: "Karachi",
    airportSubtitle: "Jinnah Intl",
    label: "Karachi (KHI)",
  },
  {
    code: "MUX",
    cityName: "Multan",
    airportSubtitle: "Multan Intl",
    label: "Multan (MUX)",
  },
  {
    code: "SKT",
    cityName: "Sialkot",
    airportSubtitle: "Sialkot Intl",
    label: "Sialkot (SKT)",
  },
  {
    code: "LYP",
    cityName: "Faisalabad",
    airportSubtitle: "Faisalabad Intl",
    label: "Faisalabad (LYP)",
  },
  {
    code: "PEW",
    cityName: "Peshawar",
    airportSubtitle: "Bacha Khan Intl",
    label: "Peshawar (PEW)",
  },
  {
    code: "UET",
    cityName: "Quetta",
    airportSubtitle: "Quetta Intl",
    label: "Quetta (UET)",
  },
]

const TICKET_DESTINATIONS: ReadonlyArray<AirportPickerOption> = [
  {
    code: "ALL",
    cityName: "All Destinations",
    airportSubtitle: "Saudi Arabia, UAE, Gulf & UK corridors",
    label: "All Destinations",
  },
  {
    code: "JED",
    cityName: "Jeddah",
    airportSubtitle: "King Abdulaziz Intl",
    label: "Jeddah (JED)",
  },
  {
    code: "MED",
    cityName: "Madinah",
    airportSubtitle: "Prince Mohammad bin Abdulaziz Intl",
    label: "Madinah (MED)",
  },
  {
    code: "RUH",
    cityName: "Riyadh",
    airportSubtitle: "King Khalid Intl",
    label: "Riyadh (RUH)",
  },
  {
    code: "DMM",
    cityName: "Dammam",
    airportSubtitle: "King Fahd Intl",
    label: "Dammam (DMM)",
  },
  {
    code: "DXB",
    cityName: "Dubai",
    airportSubtitle: "Dubai Intl",
    label: "Dubai (DXB)",
  },
  {
    code: "AUH",
    cityName: "Abu Dhabi",
    airportSubtitle: "Zayed Intl",
    label: "Abu Dhabi (AUH)",
  },
  {
    code: "SHJ",
    cityName: "Sharjah",
    airportSubtitle: "Sharjah Intl",
    label: "Sharjah (SHJ)",
  },
  {
    code: "DOH",
    cityName: "Doha",
    airportSubtitle: "Hamad Intl",
    label: "Doha (DOH)",
  },
  {
    code: "MCT",
    cityName: "Muscat",
    airportSubtitle: "Muscat Intl",
    label: "Muscat (MCT)",
  },
  {
    code: "BAH",
    cityName: "Bahrain",
    airportSubtitle: "Bahrain Intl",
    label: "Bahrain (BAH)",
  },
  {
    code: "LHR",
    cityName: "London",
    airportSubtitle: "London Heathrow",
    label: "London (LHR)",
  },
]

const CUSTOM_GATEWAY_OPTIONS: ReadonlyArray<AirportPickerOption> = [
  {
    code: "LHE",
    cityName: "Lahore",
    airportSubtitle: "Allama Iqbal Intl",
    label: "Lahore (LHE)",
  },
  {
    code: "KHI",
    cityName: "Karachi",
    airportSubtitle: "Jinnah Intl",
    label: "Karachi (KHI)",
  },
  {
    code: "ISB",
    cityName: "Islamabad",
    airportSubtitle: "Islamabad Intl",
    label: "Islamabad (ISB)",
  },
  {
    code: "MUX",
    cityName: "Multan",
    airportSubtitle: "Multan Intl",
    label: "Multan (MUX)",
  },
  {
    code: "SKT",
    cityName: "Sialkot",
    airportSubtitle: "Sialkot Intl",
    label: "Sialkot (SKT)",
  },
  {
    code: "LYP",
    cityName: "Faisalabad",
    airportSubtitle: "Faisalabad Intl",
    label: "Faisalabad (LYP)",
  },
  {
    code: "PEW",
    cityName: "Peshawar",
    airportSubtitle: "Bacha Khan Intl",
    label: "Peshawar (PEW)",
  },
  {
    code: "UET",
    cityName: "Quetta",
    airportSubtitle: "Quetta Intl",
    label: "Quetta (UET)",
  },
]

const ALL_FLIGHT_AIRPORTS: ReadonlyArray<AirportPickerOption> = [
  ...PAKISTAN_ORIGINS.filter((opt) => opt.code !== "ALL"),
  ...TICKET_DESTINATIONS.filter((opt) => opt.code !== "ALL"),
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
  { value: "walking", label: "Walking ≤ 500m" },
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
  { href: "/track", label: "Track Booking" },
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

interface SearchDockCellProps {
  label: string
  isActive?: boolean
  disabled?: boolean
  showDivider?: boolean
  fadeDivider?: boolean
  onHoverChange?: (hovered: boolean) => void
  className?: string
  cellClassName?: string
  children: React.ReactNode
  overlay?: React.ReactNode
}

function SearchDockCell({
  label,
  isActive = false,
  disabled = false,
  showDivider = false,
  fadeDivider = false,
  onHoverChange,
  className,
  cellClassName,
  children,
  overlay,
}: SearchDockCellProps): React.ReactElement {
  return (
    <div
      className={cn(
        "group/dock-slot relative flex items-stretch p-1.5",
        className
      )}
    >
      {showDivider ? (
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-3.5 bottom-3.5 left-0 hidden w-px bg-border/80 transition-opacity duration-150 motion-reduce:transition-none lg:block",
            isActive || fadeDivider
              ? "opacity-0"
              : "group-hover/dock-slot:opacity-0"
          )}
        />
      ) : null}
      <div
        data-open={isActive ? "true" : undefined}
        onMouseEnter={
          disabled || !onHoverChange ? undefined : () => onHoverChange(true)
        }
        onMouseLeave={
          disabled || !onHoverChange ? undefined : () => onHoverChange(false)
        }
        className={cn(
          "relative flex w-full min-w-0 flex-col justify-center gap-0.5 rounded-xl px-4 py-2.5 transition-[background-color,box-shadow] duration-150 select-none motion-reduce:transition-none",
          disabled
            ? "opacity-65"
            : isActive
              ? "z-20 bg-secondary/50 ring-[1.5px] ring-primary/70"
              : "bg-transparent hover:bg-secondary/75 has-[:focus-visible]:bg-secondary/45 has-[:focus-visible]:ring-[1.5px] has-[:focus-visible]:ring-primary/70",
          cellClassName
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "text-xs leading-none transition-colors duration-150 select-none motion-reduce:transition-none",
            isActive
              ? "font-semibold text-primary"
              : "font-medium text-muted-foreground"
          )}
        >
          {label}
        </span>
        {children}
      </div>
      {overlay}
    </div>
  )
}

interface DockAirportPickerProps {
  id: string
  ariaLabel: string
  sectionHeading: string
  iconKind?: "origin" | "destination"
  options: ReadonlyArray<AirportPickerOption>
  fallbackOptions?: ReadonlyArray<AirportPickerOption>
  valueCode: string
  disabled?: boolean
  placeholder: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectCode: (code: string) => void
}

function DockAirportPicker({
  id,
  ariaLabel,
  sectionHeading,
  iconKind = "origin",
  options,
  fallbackOptions,
  valueCode,
  disabled = false,
  placeholder,
  open,
  onOpenChange,
  onSelectCode,
}: DockAirportPickerProps): React.ReactElement {
  const [query, setQuery] = useState("")
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const selectedOption = useMemo(
    () =>
      options.find((opt) => opt.code === valueCode) ??
      fallbackOptions?.find((opt) => opt.code === valueCode) ??
      options[0] ??
      null,
    [fallbackOptions, options, valueCode]
  )

  const searchableOptions = useMemo(() => {
    if (!fallbackOptions) return options
    const seen = new Set(options.map((o) => o.code))
    const merged = [...options]
    for (const extra of fallbackOptions) {
      if (!seen.has(extra.code)) {
        seen.add(extra.code)
        merged.push(extra)
      }
    }
    return merged
  }, [fallbackOptions, options])

  const filteredOptions = useMemo(() => {
    const clean = query.trim().toLowerCase()
    if (!clean) {
      if (
        selectedOption &&
        !options.some((opt) => opt.code === selectedOption.code)
      ) {
        return [selectedOption, ...options]
      }
      return options
    }
    return searchableOptions.filter(
      (opt) =>
        opt.cityName.toLowerCase().includes(clean) ||
        opt.code.toLowerCase().includes(clean) ||
        opt.airportSubtitle.toLowerCase().includes(clean)
    )
  }, [options, query, searchableOptions, selectedOption])

  useEffect(() => {
    if (!open) return
    const frame = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open])

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery("")
    }
    onOpenChange(nextOpen)
  }

  const RowIcon = iconKind === "destination" ? Plane : MapPin

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <button
            id={id}
            type="button"
            disabled={disabled}
            className="flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold text-foreground select-none focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-55 sm:text-[15px]"
          />
        }
      >
        <span className="sr-only">{ariaLabel}: </span>
        <span
          className={cn(
            "truncate",
            disabled ? "text-muted-foreground" : "text-foreground"
          )}
        >
          {selectedOption?.cityName ?? placeholder}
        </span>
        {!disabled && selectedOption && selectedOption.code !== "ALL" ? (
          <>
            {" "}
            <span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 font-mono text-xs font-bold text-primary tabular-nums">
              {selectedOption.code}
            </span>
          </>
        ) : (
          <ChevronDown
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={10}
        className="w-[320px] rounded-2xl bg-popover p-2.5 shadow-2xl sm:w-[360px]"
      >
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface/70 px-3 py-2 focus-within:border-primary focus-within:bg-card focus-within:ring-2 focus-within:ring-primary/15">
          <Search
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && filteredOptions.length > 0) {
                e.preventDefault()
                const firstMatch = filteredOptions[0]
                if (firstMatch) {
                  onSelectCode(firstMatch.code)
                  handleOpenChange(false)
                }
              }
            }}
            placeholder="Search city or IATA code..."
            aria-label={`Search ${sectionHeading}`}
            className="min-w-0 flex-1 bg-transparent text-sm font-medium text-foreground outline-none placeholder:text-muted-foreground"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("")
                searchInputRef.current?.focus({ preventScroll: true })
              }}
              aria-label="Clear airport search"
              className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="px-2.5 pt-2.5 pb-1 text-xs font-semibold text-muted-foreground">
          {sectionHeading}
        </div>

        <div className="flex max-h-72 flex-col gap-0.5 overflow-y-auto overscroll-contain">
          {filteredOptions.length > 0 ? (
            filteredOptions.map((opt) => {
              const isSelected = selectedOption?.code === opt.code
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    onSelectCode(opt.code)
                    handleOpenChange(false)
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-secondary/80 focus-visible:bg-secondary focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none",
                    isSelected ? "bg-secondary/90" : ""
                  )}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <RowIcon
                      className={cn(
                        "size-4 shrink-0",
                        isSelected ? "text-primary" : "text-gold-text"
                      )}
                      aria-hidden="true"
                    />
                    <span className="flex min-w-0 flex-col">
                      <span
                        className={cn(
                          "truncate text-sm font-semibold",
                          isSelected ? "text-primary" : "text-foreground"
                        )}
                      >
                        {opt.cityName}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {opt.airportSubtitle}
                      </span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {opt.code !== "ALL" ? (
                      <span
                        className={cn(
                          "rounded-md border px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
                          isSelected
                            ? "border-primary/30 bg-card text-primary"
                            : "border-border bg-surface text-primary"
                        )}
                      >
                        {opt.code}
                      </span>
                    ) : null}
                    {isSelected ? (
                      <Check
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                </button>
              )
            })
          ) : (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              No matching airport or city found.
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

interface TravellersPopoverProps {
  id: string
  fieldLabel: string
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
  fieldLabel,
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
            className="flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold text-foreground select-none focus-visible:outline-none active:opacity-85 sm:text-[15px]"
          />
        }
      >
        <span className="sr-only">{fieldLabel}: </span>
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
      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={10}
        className="w-72 rounded-2xl bg-popover p-4 shadow-2xl"
      >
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
      if (!root || !root.isConnected || !ensureGsapPlugins()) return

      try {
        const mm = gsap.matchMedia()
        mm.add("(prefers-reduced-motion: no-preference)", () => {
          try {
            if (!root.isConnected) return

            const copyTargets = Array.from(
              root.querySelectorAll<HTMLElement>("[data-hero-copy]")
            ).filter((el) => el.isConnected)
            const mediaTargets = Array.from(
              root.querySelectorAll<HTMLElement>("[data-hero-active-media]")
            ).filter((el) => el.isConnected)

            if (copyTargets.length > 0) {
              gsap.fromTo(
                copyTargets,
                { y: 12 },
                {
                  y: 0,
                  duration: 0.5,
                  ease: HARAMAIN_GSAP_EASE,
                  clearProps: "transform",
                }
              )
            }
            if (mediaTargets.length > 0) {
              gsap.fromTo(
                mediaTargets,
                { scale: 1.025 },
                {
                  scale: 1,
                  duration: 0.85,
                  ease: HARAMAIN_GSAP_EASE,
                  clearProps: "transform",
                }
              )
            }
          } catch {
            // Guard against null computed style or headless/extension DOM mutations
          }
        })

        return () => {
          try {
            mm.revert()
          } catch {
            // Guard against GSAP revert errors on externally detached nodes
          }
        }
      } catch {
        return () => {}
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

  const minCalendarDate = useMemo(() => getTodayPktDate(), [])
  const isDesktopCalendar = useIsDesktopCalendar()
  const rollingMonthOptions = useMemo(() => getRollingPktMonthOptions(6), [])

  const [activeTab, setActiveTab] = useState<HeroSearchTab>("packages")
  const [hoveredDockCell, setHoveredDockCell] = useState<string | null>(null)
  const setCellHovered = useCallback((key: string, hovered: boolean) => {
    setHoveredDockCell((prev) => (hovered ? key : prev === key ? null : prev))
  }, [])

  // Tab 1: Umrah Packages
  const [umrahCity, setUmrahCity] = useState<string>("ALL")
  const [umrahOriginOpen, setUmrahOriginOpen] = useState(false)
  const [umrahDeparture, setUmrahDeparture] = useState<string>("")
  const [umrahDepartureOpen, setUmrahDepartureOpen] = useState(false)
  const [umrahCalendarMonth, setUmrahCalendarMonth] =
    useState<Date>(minCalendarDate)
  const [umrahDuration, setUmrahDuration] = useState<string>("__any__")
  const [umrahDurationOpen, setUmrahDurationOpen] = useState(false)
  const [umrahMode, setUmrahMode] = useState<UmrahFlightMode>("all")
  const [umrahRoom, setUmrahRoom] = useState<string>("any")
  const [umrahProximity, setUmrahProximity] =
    useState<UmrahProximityChoice>("any")
  const [umrahPopoverOpen, setUmrahPopoverOpen] = useState(false)

  // Tab 2: Group Flights
  const [ticketOrigin, setTicketOrigin] = useState<string>("LHE")
  const [ticketOriginOpen, setTicketOriginOpen] = useState(false)
  const [ticketDestination, setTicketDestination] = useState<string>("JED")
  const [ticketDestOpen, setTicketDestOpen] = useState(false)
  const [ticketDate, setTicketDate] = useState<string>("")
  const [ticketDatePopoverOpen, setTicketDatePopoverOpen] = useState(false)
  const [ticketCalendarMonth, setTicketCalendarMonth] =
    useState<Date>(minCalendarDate)
  const [ticketAdults, setTicketAdults] = useState(1)
  const [ticketChildren, setTicketChildren] = useState(0)
  const [ticketInfants, setTicketInfants] = useState(0)
  const [ticketPaxPopoverOpen, setTicketPaxPopoverOpen] = useState(false)

  // Tab 3: Custom Umrah
  const [customGateway, setCustomGateway] = useState<string>("LHE")
  const [customGatewayOpen, setCustomGatewayOpen] = useState(false)
  const [customArrivalDate, setCustomArrivalDate] = useState<string>("")
  const [customDatePopoverOpen, setCustomDatePopoverOpen] = useState(false)
  const [customCalendarMonth, setCustomCalendarMonth] =
    useState<Date>(minCalendarDate)
  const [customNights, setCustomNights] = useState<string>("14")
  const [customNightsOpen, setCustomNightsOpen] = useState(false)
  const [customAdults, setCustomAdults] = useState(2)
  const [customChildren, setCustomChildren] = useState(0)
  const [customInfants, setCustomInfants] = useState(0)
  const [customPaxPopoverOpen, setCustomPaxPopoverOpen] = useState(false)

  const selectedUmrahDateObj = useMemo(
    () =>
      /^\d{4}-\d{2}-\d{2}$/.test(umrahDeparture)
        ? parseIsoCalendarDate(umrahDeparture)
        : undefined,
    [umrahDeparture]
  )
  const umrahCalendarDefaultMonth = useMemo(() => {
    if (selectedUmrahDateObj) return selectedUmrahDateObj
    if (/^\d{4}-\d{2}$/.test(umrahDeparture)) {
      return parseIsoCalendarDate(`${umrahDeparture}-01`) ?? minCalendarDate
    }
    return minCalendarDate
  }, [minCalendarDate, selectedUmrahDateObj, umrahDeparture])

  const selectedTicketDateObj = useMemo(
    () => (ticketDate ? parseIsoCalendarDate(ticketDate) : undefined),
    [ticketDate]
  )
  const selectedCustomDateObj = useMemo(
    () =>
      customArrivalDate ? parseIsoCalendarDate(customArrivalDate) : undefined,
    [customArrivalDate]
  )
  const customStayEndIso = useMemo(() => {
    if (!customArrivalDate) return ""
    const nightsNum = Number(customNights)
    if (!Number.isFinite(nightsNum) || nightsNum < 1) {
      return customArrivalDate
    }
    return addDaysIso(customArrivalDate, Math.min(89, Math.trunc(nightsNum)))
  }, [customArrivalDate, customNights])
  const customNightsSelectItems = useMemo(() => {
    const hasPreset = CUSTOM_NIGHTS_ITEMS.some(
      (opt) => opt.value === customNights
    )
    if (hasPreset) {
      return [...CUSTOM_NIGHTS_ITEMS]
    }
    const parsed = Number(customNights)
    const label =
      Number.isFinite(parsed) && parsed === 1
        ? "1 Night"
        : `${customNights} Nights`
    return [...CUSTOM_NIGHTS_ITEMS, { value: customNights, label }].sort(
      (a, b) => Number(a.value) - Number(b.value)
    )
  }, [customNights])

  const roomAndHaramSummary = useMemo(() => {
    const roomLabel =
      UMRAH_ROOM_OPTIONS.find((r) => r.value === umrahRoom)?.label ?? "Any"
    const roomPart = umrahRoom === "any" ? "Any Room" : `${roomLabel} Room`
    const proxPart =
      umrahProximity === "walking"
        ? "Walking ≤ 500m"
        : umrahProximity === "shuttle"
          ? "Economy Shuttle"
          : "Any Distance"
    if (umrahMode === "land_only") {
      return `Land-Only, ${roomPart}`
    }
    return `${roomPart}, ${proxPart}`
  }, [umrahMode, umrahProximity, umrahRoom])

  function handleSwapFlightRoute() {
    if (ticketOrigin !== "ALL" && ticketDestination !== "ALL") {
      setTicketOrigin(ticketDestination)
      setTicketDestination(ticketOrigin)
      return
    }
    if (ticketOrigin === "ALL" && ticketDestination !== "ALL") {
      setTicketOrigin(ticketDestination)
      setTicketDestination("ALL")
      return
    }
    if (ticketOrigin !== "ALL" && ticketDestination === "ALL") {
      setTicketOrigin("ALL")
      setTicketDestination(ticketOrigin)
      return
    }
    setTicketOrigin("LHE")
    setTicketDestination("JED")
  }

  function handleUmrahSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (umrahMode === "land_only") {
      params.set("mode", "land_only")
    } else {
      if (umrahCity && umrahCity !== "ALL") {
        params.set("city", umrahCity)
      }
      // satisfies AC-5: serialize chosen month (YYYY-MM) or exact date (YYYY-MM-DD) to UmrahFlightBoard
      if (umrahDeparture) {
        params.set("dateWindow", umrahDeparture)
      }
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
      className="relative flex min-h-[680px] w-full flex-col justify-between overflow-hidden bg-sidebar text-white sm:min-h-[640px] lg:min-h-[660px]"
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
              width={1920}
              height={1080}
              preload={idx === 0}
              unoptimized={shouldBypassNextImageOptimization(s.imageUrl)}
              className="h-full w-full object-cover object-center"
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

      {/* Directional Midnight Petrol Teal Scrims + Top Header Legibility Gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-sidebar/75 via-sidebar/30 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-sidebar/90 via-primary/65 to-primary/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-sidebar/85 via-transparent to-transparent"
      />

      {/* Foreground Content & Single-Row Floating Search Dock */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end gap-8 px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16 lg:px-8 lg:pt-18 lg:pb-18">
        <div
          data-hero-copy
          className="min-h-[124px] max-w-3xl sm:min-h-[140px]"
        >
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
                setHoveredDockCell(null)
              }
            }}
            className="gap-0"
          >
            {/* Floating Mode Pill Switcher */}
            <TabsList
              aria-label="Choose pilgrimage or flight search mode"
              className="mb-2.5 grid !h-auto min-h-11 w-full grid-cols-3 items-center gap-1 rounded-xl border border-white/15 bg-sidebar/75 p-1 backdrop-blur-md sm:flex sm:w-fit"
            >
              <TabsTrigger
                id="hero-tab-packages"
                value="packages"
                className="min-h-9 min-w-0 justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs leading-tight font-semibold text-white/85 transition-colors select-none hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none sm:flex-initial sm:gap-2 sm:px-4 sm:py-2 sm:text-sm data-active:bg-card data-active:text-primary data-active:shadow-none data-active:hover:text-primary"
              >
                <Compass
                  className="size-3.5 shrink-0 sm:size-4"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap sm:hidden">Umrah</span>
                <span className="hidden sm:inline">Umrah Packages</span>
              </TabsTrigger>

              <TabsTrigger
                id="hero-tab-tickets"
                value="tickets"
                className="min-h-9 min-w-0 justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs leading-tight font-semibold text-white/85 transition-colors select-none hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none sm:flex-initial sm:gap-2 sm:px-4 sm:py-2 sm:text-sm data-active:bg-card data-active:text-primary data-active:shadow-none data-active:hover:text-primary"
              >
                <Plane
                  className="size-3.5 shrink-0 sm:size-4"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap sm:hidden">Flights</span>
                <span className="hidden sm:inline">Group Flights</span>
              </TabsTrigger>

              <TabsTrigger
                id="hero-tab-custom"
                value="custom"
                className="min-h-9 min-w-0 justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs leading-tight font-semibold text-white/85 transition-colors select-none hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold motion-reduce:transition-none sm:flex-initial sm:gap-2 sm:px-4 sm:py-2 sm:text-sm data-active:bg-card data-active:text-primary data-active:shadow-none data-active:hover:text-primary"
              >
                <Sparkles
                  className="size-3.5 shrink-0 sm:size-4"
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap sm:hidden">Custom</span>
                <span className="hidden sm:inline">Custom Umrah</span>
              </TabsTrigger>
            </TabsList>

            {/* ONE Unified White Floating Search Bar (Inset Pill Hover + Active Open State + Flush CTA Cap) */}
            <div className="min-h-[344px] w-full rounded-2xl bg-card text-card-foreground shadow-2xl shadow-sidebar/40 lg:min-h-[68px]">
              {/* Tab 1: Umrah Packages */}
              <TabsContent value="packages" className="mt-0">
                <form
                  id="hero-panel-packages"
                  onSubmit={handleUmrahSearch}
                  className="flex flex-col divide-y divide-border/70 lg:grid lg:grid-cols-[1.05fr_1.05fr_0.9fr_1.2fr_auto] lg:items-stretch lg:divide-y-0"
                >
                  <SearchDockCell
                    label="Origin"
                    isActive={umrahOriginOpen && umrahMode !== "land_only"}
                    disabled={umrahMode === "land_only"}
                    onHoverChange={(h) => setCellHovered("pkg-origin", h)}
                  >
                    <DockAirportPicker
                      id="hero-umrah-origin"
                      ariaLabel="Departing airport or city"
                      sectionHeading="Pakistan Departure Gateways"
                      iconKind="origin"
                      options={PAKISTAN_ORIGINS}
                      valueCode={umrahMode === "land_only" ? "ALL" : umrahCity}
                      disabled={umrahMode === "land_only"}
                      placeholder="All Pakistan Origins"
                      open={umrahOriginOpen}
                      onOpenChange={setUmrahOriginOpen}
                      onSelectCode={setUmrahCity}
                    />
                  </SearchDockCell>

                  {/* satisfies AC-5: Umrah Departure month pills + exact-date calendar */}
                  <SearchDockCell
                    label="Departure"
                    isActive={
                      umrahDepartureOpen && umrahMode !== "land_only"
                    }
                    disabled={umrahMode === "land_only"}
                    showDivider
                    fadeDivider={
                      hoveredDockCell === "pkg-origin" ||
                      (umrahOriginOpen && umrahMode !== "land_only")
                    }
                    onHoverChange={(h) => setCellHovered("pkg-departure", h)}
                  >
                    <Popover
                      open={umrahMode !== "land_only" && umrahDepartureOpen}
                      onOpenChange={(nextOpen) => {
                        if (umrahMode === "land_only") {
                          setUmrahDepartureOpen(false)
                          return
                        }
                        if (nextOpen) {
                          setUmrahCalendarMonth(umrahCalendarDefaultMonth)
                        }
                        setUmrahDepartureOpen(nextOpen)
                      }}
                    >
                      <PopoverTrigger
                        render={
                          <button
                            id="hero-umrah-departure"
                            type="button"
                            disabled={umrahMode === "land_only"}
                            className={cn(
                              "flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold select-none focus-visible:outline-none active:opacity-85 disabled:cursor-not-allowed disabled:opacity-55 sm:text-[15px]",
                              umrahMode !== "land_only" && umrahDeparture
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          />
                        }
                      >
                        <span className="sr-only">Departure: </span>
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <CalendarDays
                            className="size-3.5 shrink-0 text-gold-text"
                            aria-hidden="true"
                          />
                          <span className="truncate tabular-nums">
                            {umrahMode === "land_only"
                              ? "Flexible Dates"
                              : selectedUmrahDateObj
                                ? formatDisplayDate(umrahDeparture, "Any Month")
                                : umrahDeparture
                                  ? formatMonthYearLabel(
                                      umrahDeparture,
                                      "Any Month"
                                    )
                                  : "Any Month"}
                          </span>
                        </span>
                        <ChevronDown
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </PopoverTrigger>
                      <PopoverContent
                        side="bottom"
                        align="start"
                        sideOffset={10}
                        className="w-auto rounded-2xl bg-popover p-0 shadow-2xl data-[side=top]:mb-4"
                      >
                        <div className="border-b border-border p-3 pb-2.5">
                          <p className="text-xs font-semibold text-muted-foreground">
                            Departure Month
                          </p>
                          <div
                            role="group"
                            aria-label="Departure month quick picks"
                            className="mt-2 grid grid-cols-3 gap-1.5"
                          >
                            {rollingMonthOptions.map((opt) => {
                              const isSelected = umrahDeparture === opt.key
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => {
                                    setUmrahDeparture(opt.key)
                                    const monthDate = parseIsoCalendarDate(
                                      `${opt.key}-01`
                                    )
                                    if (monthDate) {
                                      setUmrahCalendarMonth(monthDate)
                                    }
                                    setUmrahDepartureOpen(false)
                                  }}
                                  className={cn(
                                    "min-h-9 cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                                    isSelected
                                      ? "border-primary bg-primary text-primary-foreground"
                                      : "border-border bg-secondary/60 text-foreground hover:bg-secondary"
                                  )}
                                >
                                  {opt.label}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                        <Calendar
                          mode="single"
                          numberOfMonths={1}
                          today={minCalendarDate}
                          disabled={{ before: minCalendarDate }}
                          selected={selectedUmrahDateObj}
                          defaultMonth={umrahCalendarDefaultMonth}
                          month={umrahCalendarMonth}
                          onMonthChange={setUmrahCalendarMonth}
                          onSelect={(day) => {
                            setUmrahDeparture(day ? toIsoCalendarDate(day) : "")
                            setUmrahDepartureOpen(false)
                          }}
                        />
                        <CalendarFooterBar
                          clearable
                          hasValue={Boolean(umrahDeparture)}
                          clearLabel="Any Month"
                          onClear={() => {
                            setUmrahDeparture("")
                            setUmrahDepartureOpen(false)
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  </SearchDockCell>

                  <SearchDockCell
                    label="Duration"
                    isActive={umrahDurationOpen}
                    showDivider
                    fadeDivider={
                      hoveredDockCell === "pkg-departure" ||
                      (umrahDepartureOpen && umrahMode !== "land_only")
                    }
                    onHoverChange={(h) => setCellHovered("pkg-duration", h)}
                  >
                    <Select
                      items={UMRAH_DURATION_ITEMS}
                      value={umrahDuration}
                      open={umrahDurationOpen}
                      onOpenChange={setUmrahDurationOpen}
                      onValueChange={(v) => {
                        if (v !== null) setUmrahDuration(v)
                      }}
                    >
                      <SelectTrigger
                        id="hero-umrah-duration"
                        className="h-7 w-full cursor-pointer rounded-md border-0 bg-transparent px-0 text-sm font-semibold text-foreground shadow-none select-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-none data-[size=default]:h-7 sm:text-[15px]"
                      >
                        <span className="sr-only">Duration: </span>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent
                        alignItemWithTrigger={false}
                        side="bottom"
                        align="start"
                        sideOffset={10}
                        className="min-w-56 rounded-2xl bg-popover p-1.5 shadow-2xl"
                      >
                        <SelectGroup>
                          {UMRAH_DURATION_ITEMS.map((opt) => (
                            <SelectItem
                              key={opt.value}
                              value={opt.value}
                              className="cursor-pointer rounded-xl px-3 py-2 text-sm font-medium focus:bg-secondary/80 focus:text-primary"
                            >
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </SearchDockCell>

                  <SearchDockCell
                    label="Room & Haram"
                    isActive={umrahPopoverOpen}
                    showDivider
                    fadeDivider={
                      hoveredDockCell === "pkg-duration" || umrahDurationOpen
                    }
                    onHoverChange={(h) => setCellHovered("pkg-room", h)}
                    className="border-b-0!"
                  >
                    <Popover
                      open={umrahPopoverOpen}
                      onOpenChange={setUmrahPopoverOpen}
                    >
                      <PopoverTrigger
                        render={
                          <button
                            id="hero-umrah-room-haram"
                            type="button"
                            className="flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold text-foreground select-none focus-visible:outline-none active:opacity-85 sm:text-[15px]"
                          />
                        }
                      >
                        <span className="sr-only">Room &amp; Haram: </span>
                        <span className="truncate">{roomAndHaramSummary}</span>
                        <ChevronDown
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </PopoverTrigger>
                      <PopoverContent
                        side="bottom"
                        align="start"
                        sideOffset={10}
                        className="w-80 rounded-2xl bg-popover p-4 shadow-2xl"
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
                                  if (next === "land_only") {
                                    setUmrahDepartureOpen(false)
                                  }
                                }
                              }}
                              aria-labelledby="hero-umrah-flight-inclusion-label"
                              className="flex-wrap"
                            >
                              <ToggleGroupItem
                                value="all"
                                className="min-h-8 cursor-pointer rounded-lg border border-border bg-secondary/60 px-3 py-1 text-xs font-semibold text-foreground transition-colors select-none hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                              >
                                All packages
                              </ToggleGroupItem>
                              <ToggleGroupItem
                                value="land_only"
                                className="min-h-8 cursor-pointer rounded-lg border border-border bg-secondary/60 px-3 py-1 text-xs font-semibold text-foreground transition-colors select-none hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
                              >
                                Land only (no flight)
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
                                  className="min-h-8 cursor-pointer rounded-lg border border-border bg-secondary/60 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors select-none hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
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
                                  UmrahProximityChoice | undefined
                                if (next) setUmrahProximity(next)
                              }}
                              aria-labelledby="hero-umrah-proximity-label"
                              className="flex-wrap"
                            >
                              {UMRAH_PROXIMITY_OPTIONS.map((opt) => (
                                <ToggleGroupItem
                                  key={opt.value}
                                  value={opt.value}
                                  className="min-h-8 cursor-pointer rounded-lg border border-border bg-secondary/60 px-2.5 py-1 text-xs font-semibold text-foreground transition-colors select-none hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground motion-reduce:transition-none"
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
                  </SearchDockCell>

                  <div className="flex items-stretch border-t-0! lg:border-l-0!">
                    <Button
                      type="submit"
                      className="h-auto min-h-14 w-full items-center justify-center gap-2 rounded-none rounded-b-2xl border-0 bg-primary px-7 text-sm font-semibold whitespace-nowrap text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-50 sm:text-[15px] lg:min-h-16 lg:w-auto lg:self-stretch lg:rounded-none lg:rounded-r-2xl"
                    >
                      <Search className="size-4 shrink-0" aria-hidden="true" />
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
                  className="flex flex-col divide-y divide-border/70 lg:grid lg:grid-cols-[1.15fr_1.15fr_1fr_1fr_auto] lg:items-stretch lg:divide-y-0"
                >
                  <SearchDockCell
                    label="From"
                    isActive={ticketOriginOpen}
                    onHoverChange={(h) => setCellHovered("tkt-from", h)}
                    cellClassName="pb-4 lg:py-2.5 lg:pr-6"
                    overlay={
                      <button
                        type="button"
                        onClick={handleSwapFlightRoute}
                        aria-label="Swap flight origin and destination"
                        title="Swap origin and destination"
                        className="absolute right-4 -bottom-4 z-30 flex size-8 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-95 motion-reduce:transform-none motion-reduce:transition-none lg:top-1/2 lg:right-0 lg:bottom-auto lg:translate-x-1/2 lg:-translate-y-1/2"
                      >
                        <ArrowLeftRight
                          className="size-3.5"
                          aria-hidden="true"
                        />
                      </button>
                    }
                  >
                    <DockAirportPicker
                      id="hero-ticket-origin"
                      ariaLabel="Flight origin airport"
                      sectionHeading="Pakistan Departure Gateways"
                      iconKind="origin"
                      options={PAKISTAN_ORIGINS}
                      fallbackOptions={ALL_FLIGHT_AIRPORTS}
                      valueCode={ticketOrigin}
                      placeholder="Select origin"
                      open={ticketOriginOpen}
                      onOpenChange={setTicketOriginOpen}
                      onSelectCode={setTicketOrigin}
                    />
                  </SearchDockCell>

                  <SearchDockCell
                    label="To"
                    isActive={ticketDestOpen}
                    showDivider
                    fadeDivider={
                      hoveredDockCell === "tkt-from" || ticketOriginOpen
                    }
                    onHoverChange={(h) => setCellHovered("tkt-to", h)}
                    cellClassName="pt-4 lg:py-2.5 lg:pl-6"
                  >
                    <DockAirportPicker
                      id="hero-ticket-dest"
                      ariaLabel="Flight destination airport"
                      sectionHeading="Popular Flight Destinations"
                      iconKind="destination"
                      options={TICKET_DESTINATIONS}
                      fallbackOptions={ALL_FLIGHT_AIRPORTS}
                      valueCode={ticketDestination}
                      placeholder="Select destination"
                      open={ticketDestOpen}
                      onOpenChange={setTicketDestOpen}
                      onSelectCode={setTicketDestination}
                    />
                  </SearchDockCell>

                  <SearchDockCell
                    label="Departure Date"
                    isActive={ticketDatePopoverOpen}
                    showDivider
                    fadeDivider={hoveredDockCell === "tkt-to" || ticketDestOpen}
                    onHoverChange={(h) => setCellHovered("tkt-date", h)}
                  >
                    <Popover
                      open={ticketDatePopoverOpen}
                      onOpenChange={(nextOpen) => {
                        if (nextOpen) {
                          setTicketCalendarMonth(
                            selectedTicketDateObj ?? minCalendarDate
                          )
                        }
                        setTicketDatePopoverOpen(nextOpen)
                      }}
                    >
                      <PopoverTrigger
                        render={
                          <button
                            id="hero-ticket-date"
                            type="button"
                            className={cn(
                              "flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold select-none focus-visible:outline-none active:opacity-85 sm:text-[15px]",
                              selectedTicketDateObj
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          />
                        }
                      >
                        <span className="sr-only">Departure Date: </span>
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <CalendarDays
                            className="size-3.5 shrink-0 text-gold-text"
                            aria-hidden="true"
                          />
                          <span className="truncate tabular-nums">
                            {ticketDate
                              ? formatDisplayDate(ticketDate, "Any Date")
                              : "Any Date"}
                          </span>
                        </span>
                        <ChevronDown
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </PopoverTrigger>
                      <PopoverContent
                        side="bottom"
                        align="start"
                        sideOffset={10}
                        className="w-auto rounded-2xl bg-popover p-0 shadow-2xl data-[side=top]:mb-4"
                      >
                        {/* satisfies AC-6: 2-month desktop / 1-month mobile PKT ticket calendar */}
                        <Calendar
                          mode="single"
                          numberOfMonths={isDesktopCalendar ? 2 : 1}
                          today={minCalendarDate}
                          selected={selectedTicketDateObj}
                          defaultMonth={
                            selectedTicketDateObj ?? minCalendarDate
                          }
                          month={ticketCalendarMonth}
                          onMonthChange={setTicketCalendarMonth}
                          disabled={
                            minCalendarDate
                              ? { before: minCalendarDate }
                              : undefined
                          }
                          onSelect={(day) => {
                            setTicketDate(day ? toIsoCalendarDate(day) : "")
                            setTicketDatePopoverOpen(false)
                          }}
                        />
                        <CalendarFooterBar
                          clearable
                          hasValue={Boolean(ticketDate)}
                          clearLabel="Clear date filter"
                          onClear={() => {
                            setTicketDate("")
                            setTicketDatePopoverOpen(false)
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  </SearchDockCell>

                  <SearchDockCell
                    label="Passengers"
                    isActive={ticketPaxPopoverOpen}
                    showDivider
                    fadeDivider={
                      hoveredDockCell === "tkt-date" || ticketDatePopoverOpen
                    }
                    onHoverChange={(h) => setCellHovered("tkt-pax", h)}
                    className="border-b-0!"
                  >
                    <TravellersPopover
                      id="hero-ticket-passengers"
                      fieldLabel="Passengers"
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
                  </SearchDockCell>

                  <div className="flex items-stretch border-t-0! lg:border-l-0!">
                    <Button
                      type="submit"
                      className="h-auto min-h-14 w-full items-center justify-center gap-2 rounded-none rounded-b-2xl border-0 bg-primary px-7 text-sm font-semibold whitespace-nowrap text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-50 sm:text-[15px] lg:min-h-16 lg:w-auto lg:self-stretch lg:rounded-none lg:rounded-r-2xl"
                    >
                      <Search className="size-4 shrink-0" aria-hidden="true" />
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
                  className="flex flex-col divide-y divide-border/70 lg:grid lg:grid-cols-[1.15fr_1fr_0.9fr_1.1fr_auto] lg:items-stretch lg:divide-y-0"
                >
                  <SearchDockCell
                    label="Origin City"
                    isActive={customGatewayOpen}
                    onHoverChange={(h) => setCellHovered("cst-gateway", h)}
                  >
                    <DockAirportPicker
                      id="hero-custom-gateway"
                      ariaLabel="Custom Umrah origin city"
                      sectionHeading="Pakistan Departure Gateways"
                      iconKind="origin"
                      options={CUSTOM_GATEWAY_OPTIONS}
                      valueCode={customGateway}
                      placeholder="Select origin city"
                      open={customGatewayOpen}
                      onOpenChange={setCustomGatewayOpen}
                      onSelectCode={setCustomGateway}
                    />
                  </SearchDockCell>

                  <SearchDockCell
                    label="Arrival Date"
                    isActive={customDatePopoverOpen}
                    showDivider
                    fadeDivider={
                      hoveredDockCell === "cst-gateway" || customGatewayOpen
                    }
                    onHoverChange={(h) => setCellHovered("cst-date", h)}
                  >
                    <Popover
                      open={customDatePopoverOpen}
                      onOpenChange={(nextOpen) => {
                        if (nextOpen) {
                          setCustomCalendarMonth(
                            selectedCustomDateObj ?? minCalendarDate
                          )
                        }
                        setCustomDatePopoverOpen(nextOpen)
                      }}
                    >
                      <PopoverTrigger
                        render={
                          <button
                            id="hero-custom-arrival"
                            type="button"
                            className={cn(
                              "flex h-7 w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left text-sm font-semibold select-none focus-visible:outline-none active:opacity-85 sm:text-[15px]",
                              selectedCustomDateObj
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          />
                        }
                      >
                        <span className="sr-only">Arrival Date: </span>
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <CalendarDays
                            className="size-3.5 shrink-0 text-gold-text"
                            aria-hidden="true"
                          />
                          <span className="truncate tabular-nums">
                            {customArrivalDate
                              ? formatDisplayDate(
                                  customArrivalDate,
                                  "Flexible Date"
                                )
                              : "Flexible Date"}
                          </span>
                        </span>
                        <ChevronDown
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      </PopoverTrigger>
                      <PopoverContent
                        side="bottom"
                        align="start"
                        sideOffset={10}
                        className="w-auto rounded-2xl bg-popover p-0 shadow-2xl data-[side=top]:mb-4"
                      >
                        {/* satisfies AC-6: 2-month stay-window range preview up to 89 nights (90 inclusive visa days) */}
                        <Calendar
                          mode="single"
                          numberOfMonths={isDesktopCalendar ? 2 : 1}
                          today={minCalendarDate}
                          selected={selectedCustomDateObj}
                          defaultMonth={
                            selectedCustomDateObj ?? minCalendarDate
                          }
                          month={customCalendarMonth}
                          onMonthChange={setCustomCalendarMonth}
                          disabled={{ before: minCalendarDate }}
                          stayWindow={
                            customArrivalDate
                              ? {
                                  from: customArrivalDate,
                                  to: customStayEndIso,
                                }
                              : undefined
                          }
                          onSelect={(day) => {
                            if (!day) return
                            const pickedIso = toIsoCalendarDate(day)
                            if (!pickedIso) return
                            if (!customArrivalDate) {
                              setCustomArrivalDate(pickedIso)
                              return
                            }
                            const nightsDiff = diffDaysIso(
                              customArrivalDate,
                              pickedIso
                            )
                            if (nightsDiff <= 0 || nightsDiff > 89) {
                              setCustomArrivalDate(pickedIso)
                              return
                            }
                            setCustomNights(String(nightsDiff))
                            setCustomDatePopoverOpen(false)
                          }}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-2.5 py-2">
                          <CalendarFooterBar
                            hint={
                              customArrivalDate && customStayEndIso
                                ? `${formatDisplayDate(customArrivalDate)} to ${formatDisplayDate(customStayEndIso)} (${customNights}N)`
                                : "Pick arrival, then optional return (max 89 nights)"
                            }
                            clearable
                            hasValue={Boolean(customArrivalDate)}
                            clearLabel="Clear date"
                            onClear={() => {
                              setCustomArrivalDate("")
                              setCustomDatePopoverOpen(false)
                            }}
                            className="flex-1 border-t-0 px-0 py-0"
                          />
                          {customArrivalDate ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setCustomDatePopoverOpen(false)}
                              className="min-h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                            >
                              Done
                            </Button>
                          ) : null}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </SearchDockCell>

                  <SearchDockCell
                    label="Nights"
                    isActive={customNightsOpen}
                    showDivider
                    fadeDivider={
                      hoveredDockCell === "cst-date" || customDatePopoverOpen
                    }
                    onHoverChange={(h) => setCellHovered("cst-nights", h)}
                  >
                    <Select
                      items={customNightsSelectItems}
                      value={customNights}
                      open={customNightsOpen}
                      onOpenChange={setCustomNightsOpen}
                      onValueChange={(v) => {
                        if (v !== null) setCustomNights(v)
                      }}
                    >
                      <SelectTrigger
                        id="hero-custom-nights"
                        className="h-7 w-full cursor-pointer rounded-md border-0 bg-transparent px-0 text-sm font-semibold text-foreground shadow-none select-none focus-visible:border-0 focus-visible:ring-0 focus-visible:outline-none data-[size=default]:h-7 sm:text-[15px]"
                      >
                        <span className="sr-only">Nights: </span>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent
                        alignItemWithTrigger={false}
                        side="bottom"
                        align="start"
                        sideOffset={10}
                        className="min-w-48 rounded-2xl bg-popover p-1.5 shadow-2xl"
                      >
                        <SelectGroup>
                          {customNightsSelectItems.map((opt) => (
                            <SelectItem
                              key={opt.value}
                              value={opt.value}
                              className="cursor-pointer rounded-xl px-3 py-2 text-sm font-medium focus:bg-secondary/80 focus:text-primary"
                            >
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </SearchDockCell>

                  <SearchDockCell
                    label="Pilgrims"
                    isActive={customPaxPopoverOpen}
                    showDivider
                    fadeDivider={
                      hoveredDockCell === "cst-nights" || customNightsOpen
                    }
                    onHoverChange={(h) => setCellHovered("cst-pax", h)}
                    className="border-b-0!"
                  >
                    <TravellersPopover
                      id="hero-custom-travellers"
                      fieldLabel="Pilgrims"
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
                  </SearchDockCell>

                  <div className="flex items-stretch border-t-0! lg:border-l-0!">
                    <Button
                      type="submit"
                      className="h-auto min-h-14 w-full items-center justify-center gap-2 rounded-none rounded-b-2xl border-0 bg-primary px-7 text-sm font-semibold whitespace-nowrap text-primary-foreground hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold active:translate-y-px disabled:pointer-events-none disabled:opacity-50 sm:text-[15px] lg:min-h-16 lg:w-auto lg:self-stretch lg:rounded-none lg:rounded-r-2xl"
                    >
                      <Sparkles
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Open Builder</span>
                    </Button>
                  </div>
                </form>
              </TabsContent>
            </div>
          </Tabs>

          {/* Quiet Translucent Quick Links + Subtle Slide/Video Controls */}
          <div className="mt-4 flex min-h-14 flex-wrap items-center justify-between gap-4 pr-14 sm:min-h-8 sm:pr-16 2xl:pr-0">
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
