"use client"

import * as React from "react"
import {
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowLeftRight,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Filter,
  LayoutGrid,
  Luggage,
  MessageCircle,
  Pencil,
  Plane,
  RotateCcw,
  Search,
  Table2,
  Ticket,
  Utensils,
  X,
} from "lucide-react"
import { AirlineLogo } from "@/components/public/airline-logo"
import { ArabicText } from "@/components/public/arabic-text"
import { formatPkr } from "@/components/public/public-utils"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { useTrackedWaMeUrl } from "@/components/seo/utm-tracker"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Calendar,
  type CalendarDayMeta,
  useIsDesktopCalendar,
} from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { CalendarFooterBar } from "@/components/ui/themed-date-picker"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  formatCompactPkrFare,
  formatDisplayDate,
  formatRibbonDayLabel,
  getTodayPktDate,
  getTodayPktIso,
  parseIsoCalendarDate,
  toIsoCalendarDate,
} from "@/lib/domain/date-formatters"
import type {
  PublicGroupTicketCategory,
  PublicGroupTicketDto,
} from "@/lib/seo/public-queries"
import {
  buildValidCorridorRouteSlug,
  resolveAirportDirectoryEntry,
} from "@/lib/seo/slugs"
import { formatAirlineShortName } from "@/lib/umrah/display-formatters"
import { cn } from "@/lib/utils"

const LazyGroupTicketBookingModal = dynamic(() =>
  import("@/components/public/group-ticket-booking-modal").then(
    (mod) => mod.GroupTicketBookingModal
  )
)

export type CategoryFilterKey = "all" | PublicGroupTicketCategory
export type TripTypeFilterKey = "all" | "return" | "oneway"
export type SortKey = "lowest_fare" | "earliest" | "most_seats"
type ViewModeKey = "cards" | "matrix"

const PAGE_BATCH_SIZE = 20

const CATEGORY_FILTERS: ReadonlyArray<{
  key: CategoryFilterKey
  label: string
}> = [
  { key: "all", label: "All Sectors" },
  { key: "umrah", label: "Umrah Return" },
  { key: "ksa_one_way", label: "KSA One-Way" },
  { key: "uae_one_way", label: "UAE One-Way" },
  { key: "gulf_other", label: "Gulf" },
  { key: "uk_other", label: "UK" },
]

const CATEGORY_BADGE_LABELS: Record<PublicGroupTicketCategory, string> = {
  umrah: "Umrah Return",
  ksa_one_way: "KSA One-Way",
  uae_one_way: "UAE One-Way",
  gulf_other: "Gulf",
  uk_other: "UK",
}

const STANDARD_ORIGIN_ORDER = [
  "LHE",
  "KHI",
  "ISB",
  "MUX",
  "SKT",
  "LYP",
  "PEW",
  "UET",
]
const STANDARD_DEST_ORDER = [
  "JED",
  "MED",
  "RUH",
  "DMM",
  "DXB",
  "SHJ",
  "AUH",
  "MCT",
  "BAH",
  "DOH",
  "KWI",
  "LHR",
  "MAN",
]

function compareAsciiAsc(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function formatFlightTime(rawTime: string | null | undefined): string {
  const trimmed = (rawTime ?? "").trim()
  if (!trimmed) return ""
  return trimmed.replace(/(\b\d{1,2}:\d{2}):00\b/g, "$1")
}

function formatFlightDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "Schedule pending"
  const trimmed = isoDate.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return formatDisplayDate(trimmed, "Schedule pending")
  }
  const dmyMatch =
    /^(\d{1,2})-([A-Za-z]{3})-(\d{4})(?:\s+(\d{1,2}:\d{2})(?::00)?)?$/.exec(
      trimmed
    )
  if (dmyMatch) {
    const day = dmyMatch[1]!.padStart(2, "0")
    const month = dmyMatch[2]!
    const year = dmyMatch[3]!
    const time = dmyMatch[4]
    return time
      ? `${day} ${month} ${year} · ${time}`
      : `${day} ${month} ${year}`
  }
  return trimmed.replace(/(\b\d{1,2}:\d{2}):00\b/g, "$1")
}

function formatTicketBaggageLabel(
  allowance: string | null | undefined
): string {
  const trimmed = (allowance ?? "").trim()
  if (!trimmed) return "Standard Baggage"
  const match = /^\s*(\d+)\s*\+\s*(\d+)\s*(?:kg)?\s*$/i.exec(trimmed)
  if (!match) return trimmed
  const first = Number(match[1])
  const second = Number(match[2])
  if (!Number.isFinite(first) || !Number.isFinite(second)) return trimmed
  if (second <= 10) {
    return `${first} kg checked + ${second} kg cabin`
  }
  return `${first} + ${second} kg`
}

function hasCheckedBaggageIncluded(
  allowance: string | null | undefined
): boolean {
  const text = (allowance ?? "").trim().toLowerCase()
  if (!text) return false
  if (text === "0 kg" || text === "no bag" || text === "hand carry only") {
    return false
  }
  return true
}

function toggleCode(list: string[], code: string): string[] {
  return list.includes(code)
    ? list.filter((item) => item !== code)
    : [...list, code]
}

interface HydratedUrlFilters {
  origin?: string
  dest?: string
  category?: CategoryFilterKey
  trip?: TripTypeFilterKey
  date?: string
  adults?: number
  children?: number
  infants?: number
}

function parseBoundedIntParam(
  raw: string | null,
  min: number,
  max: number
): number | undefined {
  if (!raw) return undefined
  const trimmed = raw.trim()
  if (!/^\d+$/.test(trimmed)) return undefined
  const num = Number(trimmed)
  if (!Number.isInteger(num) || num < min || num > max) return undefined
  return num
}

function normalizeCategoryParam(
  raw: string | null
): CategoryFilterKey | undefined {
  if (!raw) return undefined
  const val = raw.trim().toLowerCase()
  if (
    val === "all" ||
    val === "umrah" ||
    val === "ksa_one_way" ||
    val === "uae_one_way" ||
    val === "gulf_other" ||
    val === "uk_other"
  ) {
    return val
  }
  return undefined
}

function normalizeTripParam(raw: string | null): TripTypeFilterKey | undefined {
  if (!raw) return undefined
  const val = raw.trim().toLowerCase()
  if (val === "return" || val === "round_trip") return "return"
  if (val === "oneway" || val === "one_way") return "oneway"
  if (val === "all") return "all"
  return undefined
}

function GroupTicketsUrlHydrator({
  onHydrate,
}: {
  onHydrate: (filters: HydratedUrlFilters) => void
}): null {
  const searchParams = useSearchParams()
  const serialized = searchParams?.toString() ?? ""

  useEffect(() => {
    if (!serialized) return
    const params = new URLSearchParams(serialized)
    const originRaw = params.get("origin")?.trim().toUpperCase()
    const destRaw = params.get("dest")?.trim().toUpperCase()
    const dateRaw = params.get("date")?.trim()
    const parsedAdults = parseBoundedIntParam(params.get("adults"), 1, 30)
    const parsedChildren = parseBoundedIntParam(params.get("children"), 0, 20)
    const rawInfants = parseBoundedIntParam(params.get("infants"), 0, 10)
    const parsedInfants =
      rawInfants !== undefined && parsedAdults !== undefined
        ? Math.min(rawInfants, parsedAdults)
        : rawInfants

    onHydrate({
      origin: originRaw && /^[A-Z]{3}$/.test(originRaw) ? originRaw : undefined,
      dest: destRaw && /^[A-Z]{3}$/.test(destRaw) ? destRaw : undefined,
      category: normalizeCategoryParam(params.get("category")),
      trip: normalizeTripParam(params.get("trip")),
      date:
        dateRaw && /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? dateRaw : undefined,
      adults: parsedAdults,
      children: parsedChildren,
      infants: parsedInfants,
    })
  }, [onHydrate, serialized])

  return null
}

export interface GroupTicketsExplorerProps {
  tickets: ReadonlyArray<PublicGroupTicketDto>
  agencyWhatsapp?: string
  lockedOrigin?: string
  lockedDestination?: string
  initialOrigin?: string
  initialDestination?: string
  initialCategory?: CategoryFilterKey
  initialTripType?: TripTypeFilterKey
  initialDate?: string
}

export function GroupTicketsExplorer({
  tickets,
  agencyWhatsapp,
  lockedOrigin,
  lockedDestination,
  initialOrigin,
  initialDestination,
  initialCategory = "all",
  initialTripType = "all",
  initialDate = "",
}: GroupTicketsExplorerProps): React.ReactElement {
  const todayPkt = useMemo(() => getTodayPktIso(), [])
  const todayPktDate = useMemo(() => getTodayPktDate(), [])
  const isDesktopCalendar = useIsDesktopCalendar()

  const normalizedLockedOrigin = lockedOrigin?.trim().toUpperCase() || undefined
  const normalizedLockedDest =
    lockedDestination?.trim().toUpperCase() || undefined

  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilterKey>(initialCategory)
  const [tripTypeFilter, setTripTypeFilter] =
    useState<TripTypeFilterKey>(initialTripType)
  const [selectedOrigins, setSelectedOrigins] = useState<string[]>(() => {
    if (normalizedLockedOrigin) return [normalizedLockedOrigin]
    const clean = initialOrigin?.trim().toUpperCase()
    return clean && clean !== "ALL" ? [clean] : []
  })
  const [selectedDestinations, setSelectedDestinations] = useState<string[]>(
    () => {
      if (normalizedLockedDest) return [normalizedLockedDest]
      const clean = initialDestination?.trim().toUpperCase()
      return clean && clean !== "ALL" ? [clean] : []
    }
  )
  const [selectedDate, setSelectedDate] = useState<string>(initialDate)
  const [datePopoverOpen, setDatePopoverOpen] = useState<boolean>(false)
  const [ribbonDatePopoverOpen, setRibbonDatePopoverOpen] =
    useState<boolean>(false)
  const [activeRibbonMonth, setActiveRibbonMonth] = useState<string | null>(
    null
  )
  const dateStripRef = useRef<HTMLDivElement | null>(null)
  const cardsContainerRef = useRef<HTMLDivElement | null>(null)
  const [stripScrollState, setStripScrollState] = useState({
    left: false,
    right: false,
  })
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([])
  const [baggageOnly, setBaggageOnly] = useState<boolean>(false)
  const [mealOnly, setMealOnly] = useState<boolean>(false)
  const [sortBy, setSortBy] = useState<SortKey>("lowest_fare")
  const [viewMode, setViewMode] = useState<ViewModeKey>("cards")
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_BATCH_SIZE)
  const [expandedTicketIds, setExpandedTicketIds] = useState<
    Record<string, boolean>
  >({})
  const [editSearchOpen, setEditSearchOpen] = useState<boolean>(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false)

  const [selectedTicket, setSelectedTicket] =
    useState<PublicGroupTicketDto | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [requestedPassengers, setRequestedPassengers] = useState<{
    adults: number
    children: number
    infants: number
    hasUrlOverride: boolean
  }>({ adults: 1, children: 0, infants: 0, hasUrlOverride: false })

  const deferredCategoryFilter = useDeferredValue(categoryFilter)
  const deferredTripTypeFilter = useDeferredValue(tripTypeFilter)
  const deferredSelectedOrigins = useDeferredValue(selectedOrigins)
  const deferredSelectedDestinations = useDeferredValue(selectedDestinations)
  const deferredSelectedDate = useDeferredValue(selectedDate)
  const deferredSearchQuery = useDeferredValue(searchQuery)
  const deferredSelectedAirlines = useDeferredValue(selectedAirlines)
  const deferredBaggageOnly = useDeferredValue(baggageOnly)
  const deferredMealOnly = useDeferredValue(mealOnly)
  const deferredSortBy = useDeferredValue(sortBy)
  const deferredViewMode = useDeferredValue(viewMode)
  const deferredVisibleLimit = useDeferredValue(visibleLimit)
  const deferredRequestedPassengers = useDeferredValue(requestedPassengers)

  const requestedSeatCount =
    requestedPassengers.adults + requestedPassengers.children
  const deferredRequestedSeatCount =
    deferredRequestedPassengers.adults + deferredRequestedPassengers.children

  const selectedDateObj = useMemo(
    () => (selectedDate ? parseIsoCalendarDate(selectedDate) : undefined),
    [selectedDate]
  )

  const handleHydrateFromUrl = useCallback(
    (hydrated: HydratedUrlFilters) => {
      React.startTransition(() => {
        if (!normalizedLockedOrigin && hydrated.origin) {
          setSelectedOrigins([hydrated.origin])
        }
        if (!normalizedLockedDest && hydrated.dest) {
          setSelectedDestinations([hydrated.dest])
        }
        if (hydrated.category) {
          setCategoryFilter(hydrated.category)
        }
        if (hydrated.trip) {
          setTripTypeFilter(hydrated.trip)
        }
        if (hydrated.date) {
          setSelectedDate(hydrated.date)
        }
        if (
          hydrated.adults !== undefined ||
          hydrated.children !== undefined ||
          hydrated.infants !== undefined
        ) {
          const nextAdults = hydrated.adults ?? 1
          const nextChildren = hydrated.children ?? 0
          const nextInfants = Math.min(nextAdults, hydrated.infants ?? 0)
          setRequestedPassengers({
            adults: nextAdults,
            children: nextChildren,
            infants: nextInfants,
            hasUrlOverride: true,
          })
        }
        setVisibleLimit(PAGE_BATCH_SIZE)
      })
    },
    [normalizedLockedOrigin, normalizedLockedDest]
  )

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilterKey, number> = {
      all: tickets.length,
      umrah: 0,
      ksa_one_way: 0,
      uae_one_way: 0,
      gulf_other: 0,
      uk_other: 0,
    }
    for (const t of tickets) {
      counts[t.category] += 1
    }
    return counts
  }, [tickets])

  const originFacets = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of tickets) {
      const code = t.originCode.trim().toUpperCase()
      if (!code) continue
      counts.set(code, (counts.get(code) ?? 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => {
      const idxA = STANDARD_ORIGIN_ORDER.indexOf(a[0])
      const idxB = STANDARD_ORIGIN_ORDER.indexOf(b[0])
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return b[1] - a[1] || a[0].localeCompare(b[0])
    })
  }, [tickets])

  const destinationFacets = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of tickets) {
      const code = t.destinationCode.trim().toUpperCase()
      if (!code) continue
      counts.set(code, (counts.get(code) ?? 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => {
      const idxA = STANDARD_DEST_ORDER.indexOf(a[0])
      const idxB = STANDARD_DEST_ORDER.indexOf(b[0])
      if (idxA !== -1 && idxB !== -1) return idxA - idxB
      if (idxA !== -1) return -1
      if (idxB !== -1) return 1
      return b[1] - a[1] || a[0].localeCompare(b[0])
    })
  }, [tickets])

  const originSelectItems = useMemo(
    () => [
      { value: "ALL", label: "All Pakistan Origins" },
      ...originFacets.map(([code]) => {
        const entry = resolveAirportDirectoryEntry(code)
        return {
          value: code,
          label: entry ? `${entry.cityName} (${code})` : code,
        }
      }),
    ],
    [originFacets]
  )

  const destSelectItems = useMemo(
    () => [
      { value: "ALL", label: "All Destinations" },
      ...destinationFacets.map(([code]) => {
        const entry = resolveAirportDirectoryEntry(code)
        return {
          value: code,
          label: entry ? `${entry.cityName} (${code})` : code,
        }
      }),
    ],
    [destinationFacets]
  )

  const categorySelectItems = useMemo(
    () =>
      CATEGORY_FILTERS.map((c) => ({
        value: c.key,
        label: c.label,
      })),
    []
  )

  const airlineFacets = useMemo(() => {
    const map = new Map<
      string,
      {
        label: string
        iataCode: string | null
        logoUrl: string | null
        count: number
        lowestPkr: number
      }
    >()
    for (const t of tickets) {
      const carrier = (t.airline?.name ?? t.airlineNameSnapshot).trim()
      if (!carrier) continue
      const existing = map.get(carrier)
      const candidatePrice =
        t.adultPricePkr > 0 ? t.adultPricePkr : Number.MAX_SAFE_INTEGER
      if (existing) {
        existing.count += 1
        if (candidatePrice < existing.lowestPkr) {
          existing.lowestPkr = candidatePrice
        }
      } else {
        map.set(carrier, {
          label: formatAirlineShortName(carrier, t.airline?.iataCode),
          iataCode: t.airline?.iataCode ?? null,
          logoUrl: t.airline?.logoUrl ?? null,
          count: 1,
          lowestPkr: candidatePrice,
        })
      }
    }
    return Array.from(map.entries()).sort(
      (a, b) => a[1].lowestPkr - b[1].lowestPkr || a[0].localeCompare(b[0])
    )
  }, [tickets])

  const searchableTickets = useMemo(
    () =>
      tickets.map((ticket) => {
        const carrierName = ticket.airline?.name ?? ticket.airlineNameSnapshot
        return {
          ticket,
          originCode: ticket.originCode.trim().toUpperCase(),
          destCode: ticket.destinationCode.trim().toUpperCase(),
          carrier: carrierName.trim(),
          hasBaggage: hasCheckedBaggageIncluded(ticket.baggageAllowance),
          hay: [
            carrierName,
            ticket.airline?.iataCode ?? "",
            ticket.ticketCode,
            ticket.sector,
            ticket.originCode,
            ticket.destinationCode,
            ticket.outboundFlightNumber,
            ticket.returnFlightNumber ?? "",
          ]
            .join(" ")
            .toLowerCase(),
        }
      }),
    [tickets]
  )

  // satisfies AC-8: filter-aware date ribbon across all active filters (excluding only selectedDate) + outboundDate >= todayPkt
  const dateStripOptions = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase()
    const map = new Map<string, { count: number; lowestPkr: number }>()
    for (const item of searchableTickets) {
      const { ticket, originCode, destCode, carrier, hasBaggage, hay } = item
      if (categoryFilter !== "all" && ticket.category !== categoryFilter) {
        continue
      }
      if (tripTypeFilter === "return" && !ticket.isRoundTrip) {
        continue
      }
      if (tripTypeFilter === "oneway" && ticket.isRoundTrip) {
        continue
      }
      if (normalizedLockedOrigin && originCode !== normalizedLockedOrigin) {
        continue
      }
      if (
        !normalizedLockedOrigin &&
        selectedOrigins.length > 0 &&
        !selectedOrigins.includes(originCode)
      ) {
        continue
      }
      if (normalizedLockedDest && destCode !== normalizedLockedDest) {
        continue
      }
      if (
        !normalizedLockedDest &&
        selectedDestinations.length > 0 &&
        !selectedDestinations.includes(destCode)
      ) {
        continue
      }
      if (
        selectedAirlines.length > 0 &&
        !selectedAirlines.includes(carrier)
      ) {
        continue
      }
      if (baggageOnly && !hasBaggage) {
        continue
      }
      if (mealOnly && !ticket.mealIncluded) {
        continue
      }
      if (
        deferredRequestedPassengers.hasUrlOverride &&
        deferredRequestedSeatCount > 1 &&
        ticket.seatsRemaining < deferredRequestedSeatCount
      ) {
        continue
      }
      if (normalizedQuery && !hay.includes(normalizedQuery)) {
        continue
      }
      if (!ticket.outboundDate || ticket.outboundDate < todayPkt) {
        continue
      }
      const existing = map.get(ticket.outboundDate)
      const price =
        ticket.adultPricePkr > 0
          ? ticket.adultPricePkr
          : Number.MAX_SAFE_INTEGER
      if (existing) {
        existing.count += 1
        if (price < existing.lowestPkr) existing.lowestPkr = price
      } else {
        map.set(ticket.outboundDate, { count: 1, lowestPkr: price })
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [
    searchableTickets,
    categoryFilter,
    tripTypeFilter,
    normalizedLockedOrigin,
    normalizedLockedDest,
    selectedOrigins,
    selectedDestinations,
    selectedAirlines,
    baggageOnly,
    mealOnly,
    deferredRequestedPassengers.hasUrlOverride,
    deferredRequestedSeatCount,
    searchQuery,
    todayPkt,
  ])

  const dateStripItems = useMemo(
    () =>
      dateStripOptions.map(([isoDate, info]) => ({
        isoDate,
        ...formatRibbonDayLabel(isoDate),
        count: info.count,
        lowestPkr:
          info.lowestPkr < Number.MAX_SAFE_INTEGER ? info.lowestPkr : null,
      })),
    [dateStripOptions]
  )

  const dateStripTotalFlights = useMemo(
    () => dateStripItems.reduce((sum, item) => sum + item.count, 0),
    [dateStripItems]
  )

  const availableRibbonDateSet = useMemo(
    () => new Set(dateStripItems.map((item) => item.isoDate)),
    [dateStripItems]
  )

  const { calendarDayMeta, nextAvailableIso } = useMemo(() => {
    let globalLowestPkr = Number.MAX_SAFE_INTEGER
    for (const item of dateStripItems) {
      if (
        item.lowestPkr !== null &&
        item.lowestPkr > 0 &&
        item.lowestPkr < globalLowestPkr
      ) {
        globalLowestPkr = item.lowestPkr
      }
    }
    const hasGlobalLowest = globalLowestPkr < Number.MAX_SAFE_INTEGER
    const meta: Record<string, CalendarDayMeta> = {}
    for (const item of dateStripItems) {
      const isLowest = Boolean(
        hasGlobalLowest &&
          item.lowestPkr !== null &&
          item.lowestPkr === globalLowestPkr
      )
      const compactLabel =
        item.lowestPkr !== null && item.lowestPkr > 0
          ? formatCompactPkrFare(item.lowestPkr)
          : undefined
      const fareHint =
        item.lowestPkr !== null && item.lowestPkr > 0
          ? `${isLowest ? "lowest fare from" : "from"} ${formatPkr(item.lowestPkr)}`
          : undefined
      const countHint = `${item.count} ${item.count === 1 ? "departure" : "departures"}`
      meta[item.isoDate] = {
        label: compactLabel,
        count: item.count,
        isLowest,
        dot: !compactLabel,
        ariaHint: fareHint ? `${fareHint}, ${countHint}` : countHint,
      }
    }
    return {
      calendarDayMeta: meta,
      nextAvailableIso: dateStripItems[0]?.isoDate ?? null,
    }
  }, [dateStripItems])

  const defaultCalendarMonth = useMemo(
    () =>
      selectedDateObj ??
      (nextAvailableIso ? parseIsoCalendarDate(nextAvailableIso) : undefined) ??
      todayPktDate,
    [nextAvailableIso, selectedDateObj, todayPktDate]
  )

  const ribbonMonths = useMemo(() => {
    const months = new Map<
      string,
      { key: string; label: string; dateCount: number; flightCount: number }
    >()
    for (const item of dateStripItems) {
      const existing = months.get(item.monthKey)
      if (existing) {
        existing.dateCount += 1
        existing.flightCount += item.count
      } else {
        months.set(item.monthKey, {
          key: item.monthKey,
          label: item.monthLabel,
          dateCount: 1,
          flightCount: item.count,
        })
      }
    }
    return Array.from(months.values())
  }, [dateStripItems])

  const effectiveRibbonMonth =
    activeRibbonMonth && ribbonMonths.some((m) => m.key === activeRibbonMonth)
      ? activeRibbonMonth
      : null

  const visibleDateStripItems = useMemo(
    () =>
      effectiveRibbonMonth
        ? dateStripItems.filter(
            (item) => item.monthKey === effectiveRibbonMonth
          )
        : dateStripItems,
    [dateStripItems, effectiveRibbonMonth]
  )

  const selectedRibbonItem = useMemo(
    () =>
      selectedDate
        ? (dateStripItems.find((item) => item.isoDate === selectedDate) ?? null)
        : null,
    [dateStripItems, selectedDate]
  )

  const cheapestRibbonMaxPkr = useMemo(() => {
    const prices: number[] = []
    for (const item of visibleDateStripItems) {
      if (item.lowestPkr !== null && item.lowestPkr > 0) {
        prices.push(item.lowestPkr)
      }
    }
    if (prices.length < 3) return null
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    if (max <= min) return null
    return min * 1.05
  }, [visibleDateStripItems])

  const [quickCalendarMonth, setQuickCalendarMonth] = useState<Date>(
    () => defaultCalendarMonth
  )
  const [ribbonCalendarMonth, setRibbonCalendarMonth] = useState<Date>(
    () => defaultCalendarMonth
  )

  const updateStripScrollState = useCallback(() => {
    const el = dateStripRef.current
    if (!el) return
    const nextLeft = el.scrollLeft > 4
    const nextRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
    setStripScrollState((prev) =>
      prev.left === nextLeft && prev.right === nextRight
        ? prev
        : { left: nextLeft, right: nextRight }
    )
  }, [])

  useEffect(() => {
    const el = dateStripRef.current
    if (!el) return
    const rafId = window.requestAnimationFrame(updateStripScrollState)
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        updateStripScrollState()
      })
      ro.observe(el)
    }
    window.addEventListener("resize", updateStripScrollState)
    return () => {
      window.cancelAnimationFrame(rafId)
      ro?.disconnect()
      window.removeEventListener("resize", updateStripScrollState)
    }
  }, [
    updateStripScrollState,
    visibleDateStripItems.length,
    effectiveRibbonMonth,
  ])

  const scrollDateStrip = (direction: -1 | 1) => {
    const el = dateStripRef.current
    if (!el) return
    const step = Math.max(240, Math.round(el.clientWidth * 0.65))
    el.scrollBy({
      left: direction * step,
      behavior: "smooth",
    })
  }

  const scrollDateCardIntoView = useCallback((isoDate: string) => {
    window.requestAnimationFrame(() => {
      const container = dateStripRef.current
      if (!container) return
      const target = container.querySelector<HTMLElement>(
        `[data-date-card="${isoDate}"]`
      )
      target?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      })
    })
  }, [])

  const selectRibbonDate = useCallback(
    (iso: string, closePopover: () => void) => {
      if (!iso || iso < todayPkt || !availableRibbonDateSet.has(iso)) return
      const parsed = parseIsoCalendarDate(iso)
      if (parsed) {
        setQuickCalendarMonth(parsed)
        setRibbonCalendarMonth(parsed)
      }
      const pickedMonth = iso.slice(0, 7)
      React.startTransition(() => {
        if (
          effectiveRibbonMonth !== null &&
          effectiveRibbonMonth !== pickedMonth
        ) {
          setActiveRibbonMonth(pickedMonth)
        }
        setSelectedDate(iso)
        setVisibleLimit(PAGE_BATCH_SIZE)
      })
      closePopover()
      scrollDateCardIntoView(iso)
    },
    [
      availableRibbonDateSet,
      effectiveRibbonMonth,
      scrollDateCardIntoView,
      todayPkt,
    ]
  )

  const clearRibbonDate = useCallback((closePopover?: () => void) => {
    React.startTransition(() => {
      setSelectedDate("")
      setVisibleLimit(PAGE_BATCH_SIZE)
    })
    closePopover?.()
  }, [])

  const isCalendarDayDisabled = useCallback(
    (date: Date) => {
      const iso = toIsoCalendarDate(date)
      return !iso || iso < todayPkt || !availableRibbonDateSet.has(iso)
    },
    [availableRibbonDateSet, todayPkt]
  )

  const matchingTickets = useMemo(() => {
    const normalizedQuery = deferredSearchQuery.trim().toLowerCase()
    const matching: PublicGroupTicketDto[] = []
    for (const item of searchableTickets) {
      const { ticket, originCode, destCode, carrier, hasBaggage, hay } = item
      if (
        deferredCategoryFilter !== "all" &&
        ticket.category !== deferredCategoryFilter
      ) {
        continue
      }
      if (deferredTripTypeFilter === "return" && !ticket.isRoundTrip) {
        continue
      }
      if (deferredTripTypeFilter === "oneway" && ticket.isRoundTrip) {
        continue
      }
      if (normalizedLockedOrigin && originCode !== normalizedLockedOrigin) {
        continue
      }
      if (
        !normalizedLockedOrigin &&
        deferredSelectedOrigins.length > 0 &&
        !deferredSelectedOrigins.includes(originCode)
      ) {
        continue
      }
      if (normalizedLockedDest && destCode !== normalizedLockedDest) {
        continue
      }
      if (
        !normalizedLockedDest &&
        deferredSelectedDestinations.length > 0 &&
        !deferredSelectedDestinations.includes(destCode)
      ) {
        continue
      }
      if (
        deferredSelectedDate &&
        ticket.outboundDate !== deferredSelectedDate
      ) {
        continue
      }
      if (
        deferredSelectedAirlines.length > 0 &&
        !deferredSelectedAirlines.includes(carrier)
      ) {
        continue
      }
      if (deferredBaggageOnly && !hasBaggage) {
        continue
      }
      if (deferredMealOnly && !ticket.mealIncluded) {
        continue
      }
      if (
        deferredRequestedPassengers.hasUrlOverride &&
        deferredRequestedSeatCount > 1 &&
        ticket.seatsRemaining < deferredRequestedSeatCount
      ) {
        continue
      }
      if (normalizedQuery && !hay.includes(normalizedQuery)) {
        continue
      }
      matching.push(ticket)
    }
    return matching
  }, [
    searchableTickets,
    deferredSearchQuery,
    deferredCategoryFilter,
    deferredTripTypeFilter,
    normalizedLockedOrigin,
    normalizedLockedDest,
    deferredSelectedOrigins,
    deferredSelectedDestinations,
    deferredSelectedDate,
    deferredSelectedAirlines,
    deferredBaggageOnly,
    deferredMealOnly,
    deferredRequestedPassengers.hasUrlOverride,
    deferredRequestedSeatCount,
  ])

  const filteredTickets = useMemo(() => {
    const sorted = [...matchingTickets]
    if (deferredSortBy === "earliest") {
      sorted.sort(
        (a, b) =>
          compareAsciiAsc(a.outboundDate, b.outboundDate) ||
          compareAsciiAsc(a.outboundTime ?? "", b.outboundTime ?? "")
      )
    } else if (deferredSortBy === "most_seats") {
      sorted.sort((a, b) => b.seatsRemaining - a.seatsRemaining)
    } else {
      sorted.sort((a, b) => {
        const priceA =
          a.adultPricePkr > 0 ? a.adultPricePkr : Number.MAX_SAFE_INTEGER
        const priceB =
          b.adultPricePkr > 0 ? b.adultPricePkr : Number.MAX_SAFE_INTEGER
        return (
          priceA - priceB || compareAsciiAsc(a.outboundDate, b.outboundDate)
        )
      })
    }
    return sorted
  }, [matchingTickets, deferredSortBy])

  const lowestFilteredAdultPkr = useMemo(() => {
    let min = Number.MAX_SAFE_INTEGER
    for (const t of filteredTickets) {
      if (t.adultPricePkr > 0 && t.adultPricePkr < min) {
        min = t.adultPricePkr
      }
    }
    return min < Number.MAX_SAFE_INTEGER ? min : null
  }, [filteredTickets])

  const earliestDateSummary = useMemo(() => {
    if (filteredTickets.length === 0) return null
    let min = filteredTickets[0]?.outboundDate ?? ""
    for (const t of filteredTickets) {
      if (t.outboundDate && t.outboundDate < min) {
        min = t.outboundDate
      }
    }
    return min || null
  }, [filteredTickets])

  const mostSeatsCount = useMemo(() => {
    let max = 0
    for (const t of filteredTickets) {
      if (t.seatsRemaining > max) max = t.seatsRemaining
    }
    return max
  }, [filteredTickets])

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (categoryFilter !== "all") count += 1
    if (tripTypeFilter !== "all") count += 1
    if (!normalizedLockedOrigin && selectedOrigins.length > 0) count += 1
    if (!normalizedLockedDest && selectedDestinations.length > 0) count += 1
    if (selectedDate) count += 1
    if (searchQuery.trim()) count += 1
    if (selectedAirlines.length > 0) count += 1
    if (baggageOnly) count += 1
    if (mealOnly) count += 1
    if (requestedPassengers.hasUrlOverride && requestedSeatCount > 1) {
      count += 1
    }
    return count
  }, [
    categoryFilter,
    tripTypeFilter,
    normalizedLockedOrigin,
    normalizedLockedDest,
    selectedOrigins,
    selectedDestinations,
    selectedDate,
    searchQuery,
    selectedAirlines,
    baggageOnly,
    mealOnly,
    requestedPassengers.hasUrlOverride,
    requestedSeatCount,
  ])

  const hasActiveFilters = activeFiltersCount > 0 || sortBy !== "lowest_fare"

  const resetFilters = () => {
    React.startTransition(() => {
      setCategoryFilter("all")
      setTripTypeFilter("all")
      if (!normalizedLockedOrigin) setSelectedOrigins([])
      if (!normalizedLockedDest) setSelectedDestinations([])
      setSelectedDate("")
      setActiveRibbonMonth(null)
      setSearchQuery("")
      setSelectedAirlines([])
      setBaggageOnly(false)
      setMealOnly(false)
      setRequestedPassengers({
        adults: 1,
        children: 0,
        infants: 0,
        hasUrlOverride: false,
      })
      setSortBy("lowest_fare")
      setVisibleLimit(PAGE_BATCH_SIZE)
    })
  }

  const routeOriginLabel = normalizedLockedOrigin
    ? (resolveAirportDirectoryEntry(normalizedLockedOrigin)?.cityName ??
      normalizedLockedOrigin)
    : selectedOrigins.length === 1
      ? (resolveAirportDirectoryEntry(selectedOrigins[0])?.cityName ??
        selectedOrigins[0])
      : "All Pakistan Gateways"

  const routeDestLabel = normalizedLockedDest
    ? (resolveAirportDirectoryEntry(normalizedLockedDest)?.cityName ??
      normalizedLockedDest)
    : selectedDestinations.length === 1
      ? (resolveAirportDirectoryEntry(selectedDestinations[0])?.cityName ??
        selectedDestinations[0])
      : "KSA, UAE, Gulf & UK"

  const visibleCards = useMemo(
    () => filteredTickets.slice(0, deferredVisibleLimit),
    [filteredTickets, deferredVisibleLimit]
  )
  const remainingCount = Math.max(
    0,
    filteredTickets.length - visibleCards.length
  )

  const waUrl = useTrackedWaMeUrl(
    agencyWhatsapp,
    requestedPassengers.hasUrlOverride
      ? `Assalam-o-Alaikum Al Ramlah Travels, please share confirmed group air ticket fares for ${requestedPassengers.adults} Adults${requestedPassengers.children > 0 ? `, ${requestedPassengers.children} Children` : ""}${requestedPassengers.infants > 0 ? `, ${requestedPassengers.infants} Infants` : ""}.`
      : "Assalam-o-Alaikum Al Ramlah Travels, please share today's confirmed group air ticket inventory and PKR seat fares."
  )

  const renderSidebarFilters = (idPrefix: string) => (
    <div className="flex flex-col gap-5">
      {/* Sector Category */}
      <div className="flex flex-col gap-2">
        <span
          id={`${idPrefix}-sector-category-heading`}
          className="text-xs font-bold text-foreground"
        >
          Sector Category
        </span>
        <ToggleGroup
          multiple={false}
          orientation="vertical"
          spacing={1}
          value={[categoryFilter]}
          onValueChange={(vals) => {
            const next = vals[0] as CategoryFilterKey | undefined
            if (next) {
              React.startTransition(() => {
                setCategoryFilter(next)
                setVisibleLimit(PAGE_BATCH_SIZE)
              })
            }
          }}
          aria-labelledby={`${idPrefix}-sector-category-heading`}
          className="w-full"
        >
          {CATEGORY_FILTERS.map((cat) => (
            <ToggleGroupItem
              key={cat.key}
              value={cat.key}
              className="flex min-h-9 w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:font-semibold data-pressed:text-primary-foreground motion-reduce:transition-none"
            >
              <span>{cat.label}</span>
              <span className="text-xs font-bold tabular-nums opacity-85">
                {categoryCounts[cat.key]}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {/* Trip Type */}
      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <span
          id={`${idPrefix}-trip-type-heading`}
          className="text-xs font-bold text-foreground"
        >
          Trip Type
        </span>
        <ToggleGroup
          multiple={false}
          spacing={1}
          value={[tripTypeFilter]}
          onValueChange={(vals) => {
            const next = vals[0] as TripTypeFilterKey | undefined
            if (next) {
              React.startTransition(() => {
                setTripTypeFilter(next)
                setVisibleLimit(PAGE_BATCH_SIZE)
              })
            }
          }}
          aria-labelledby={`${idPrefix}-trip-type-heading`}
          className="grid w-full grid-cols-3 rounded-xl bg-secondary/70 p-1"
        >
          <ToggleGroupItem
            value="all"
            className="min-h-8 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:font-semibold data-pressed:text-primary-foreground motion-reduce:transition-none"
          >
            All Trips
          </ToggleGroupItem>
          <ToggleGroupItem
            value="return"
            className="min-h-8 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:font-semibold data-pressed:text-primary-foreground motion-reduce:transition-none"
          >
            Return
          </ToggleGroupItem>
          <ToggleGroupItem
            value="oneway"
            className="min-h-8 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:font-semibold data-pressed:text-primary-foreground motion-reduce:transition-none"
          >
            One-Way
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {/* Departing From */}
      {!normalizedLockedOrigin && originFacets.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <span className="text-xs font-bold text-foreground">
            Departing From
          </span>
          <div className="flex flex-col gap-2">
            {originFacets.map(([code, count]) => {
              const entry = resolveAirportDirectoryEntry(code)
              const checkboxId = `${idPrefix}-origin-${code}`
              const checked = selectedOrigins.includes(code)
              return (
                <label
                  key={code}
                  htmlFor={checkboxId}
                  className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground"
                >
                  <span className="flex items-center gap-2">
                    <Checkbox
                      id={checkboxId}
                      checked={checked}
                      onCheckedChange={() => {
                        React.startTransition(() => {
                          setSelectedOrigins((prev) => toggleCode(prev, code))
                          setVisibleLimit(PAGE_BATCH_SIZE)
                        })
                      }}
                    />
                    <span className="font-medium">
                      {entry ? `${entry.cityName} (${code})` : code}
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {count}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      ) : null}

      {/* Destination */}
      {!normalizedLockedDest && destinationFacets.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <span className="text-xs font-bold text-foreground">Destination</span>
          <div className="flex flex-col gap-2">
            {destinationFacets.map(([code, count]) => {
              const entry = resolveAirportDirectoryEntry(code)
              const checkboxId = `${idPrefix}-dest-${code}`
              const checked = selectedDestinations.includes(code)
              return (
                <label
                  key={code}
                  htmlFor={checkboxId}
                  className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground"
                >
                  <span className="flex items-center gap-2">
                    <Checkbox
                      id={checkboxId}
                      checked={checked}
                      onCheckedChange={() => {
                        React.startTransition(() => {
                          setSelectedDestinations((prev) =>
                            toggleCode(prev, code)
                          )
                          setVisibleLimit(PAGE_BATCH_SIZE)
                        })
                      }}
                    />
                    <span className="font-medium">
                      {entry ? `${entry.cityName} (${code})` : code}
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {count}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      ) : null}

      {/* Fare Includes */}
      <div className="flex flex-col gap-2 border-t border-border pt-4">
        <span className="text-xs font-bold text-foreground">Fare Includes</span>
        <div className="flex flex-col gap-2">
          <label
            htmlFor={`${idPrefix}-baggage-only`}
            className="flex cursor-pointer items-center gap-2 text-xs text-foreground"
          >
            <Checkbox
              id={`${idPrefix}-baggage-only`}
              checked={baggageOnly}
              onCheckedChange={(checked) => {
                React.startTransition(() => {
                  setBaggageOnly(checked === true)
                  setVisibleLimit(PAGE_BATCH_SIZE)
                })
              }}
            />
            <span className="font-medium">Checked Baggage</span>
          </label>
          <label
            htmlFor={`${idPrefix}-meal-only`}
            className="flex cursor-pointer items-center gap-2 text-xs text-foreground"
          >
            <Checkbox
              id={`${idPrefix}-meal-only`}
              checked={mealOnly}
              onCheckedChange={(checked) => {
                React.startTransition(() => {
                  setMealOnly(checked === true)
                  setVisibleLimit(PAGE_BATCH_SIZE)
                })
              }}
            />
            <span className="font-medium">Meal Included</span>
          </label>
        </div>
      </div>

      {/* Airlines */}
      {airlineFacets.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <span className="text-xs font-bold text-foreground">Airlines</span>
          <div className="flex flex-col gap-2">
            {airlineFacets.map(([carrier, info]) => {
              const checkboxId = `${idPrefix}-air-${carrier.replace(/\s+/g, "-")}`
              const checked = selectedAirlines.includes(carrier)
              return (
                <label
                  key={carrier}
                  htmlFor={checkboxId}
                  className="flex cursor-pointer items-center justify-between gap-2 text-xs text-foreground"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Checkbox
                      id={checkboxId}
                      checked={checked}
                      onCheckedChange={() => {
                        React.startTransition(() => {
                          setSelectedAirlines((prev) =>
                            toggleCode(prev, carrier)
                          )
                          setVisibleLimit(PAGE_BATCH_SIZE)
                        })
                      }}
                    />
                    <AirlineLogo
                      iataCode={info.iataCode}
                      airlineName={info.label}
                      logoUrl={info.logoUrl}
                      size="xs"
                    />
                    <span className="truncate font-medium">{info.label}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-primary tabular-nums">
                    {info.lowestPkr < Number.MAX_SAFE_INTEGER
                      ? formatPkr(info.lowestPkr)
                      : String(info.count)}
                  </span>
                </label>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )

  return (
    <section
      aria-labelledby="tickets-explorer-heading"
      className="flex flex-col gap-5"
    >
      <Suspense fallback={null}>
        <GroupTicketsUrlHydrator onHydrate={handleHydrateFromUrl} />
      </Suspense>

      {/* Top Section Heading + View Switcher */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <h2
            id="tickets-explorer-heading"
            className="text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-3xl"
          >
            Confirmed Group Flight Schedule &amp; PKR Fares
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Compare direct and 1-stop airline group seat allocations in real
            time with checked baggage, flight numbers, and live seat counts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            aria-live="polite"
            className="text-xs font-semibold text-muted-foreground tabular-nums"
          >
            Showing{" "}
            <span className="font-bold text-primary">
              {filteredTickets.length}
            </span>{" "}
            of{" "}
            <span className="font-bold text-foreground">{tickets.length}</span>{" "}
            {tickets.length === 1 ? "departure" : "departures"}
          </span>

          <ToggleGroup
            multiple={false}
            spacing={1}
            value={[viewMode]}
            onValueChange={(vals) => {
              const next = vals[0]
              if (next === "cards" || next === "matrix") {
                React.startTransition(() => {
                  setViewMode(next)
                })
              }
            }}
            aria-label="Choose group ticket display view"
            className="rounded-xl border border-border bg-secondary/70 p-1"
          >
            <ToggleGroupItem
              value="cards"
              className="min-h-9 gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:font-semibold data-pressed:text-primary-foreground motion-reduce:transition-none"
            >
              <LayoutGrid data-icon="inline-start" aria-hidden="true" />
              <span>Flight Cards</span>
            </ToggleGroupItem>
            <ToggleGroupItem
              value="matrix"
              className="min-h-9 gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:font-semibold data-pressed:text-primary-foreground motion-reduce:transition-none"
            >
              <Table2 data-icon="inline-start" aria-hidden="true" />
              <span>Fare Matrix</span>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {/* Compact Route Summary & Search Strip */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
            <span className="inline-flex items-center gap-1.5 font-bold text-primary">
              <Plane className="size-4 text-gold-text" aria-hidden="true" />
              <span>{routeOriginLabel}</span>
              <ArrowRight
                className="size-3.5 text-gold-text"
                aria-hidden="true"
              />
              <span>{routeDestLabel}</span>
            </span>
            <Badge variant="secondary" className="font-semibold">
              {tripTypeFilter === "return"
                ? "Round-Trip"
                : tripTypeFilter === "oneway"
                  ? "One-Way"
                  : "All Trips"}
            </Badge>
            <Badge variant="secondary" className="font-semibold text-primary">
              Confirmed Departures
            </Badge>
            {selectedDate ? (
              <Badge
                variant="outline"
                className="border-border bg-secondary/75 text-xs font-semibold text-foreground tabular-nums"
              >
                <CalendarDays
                  data-icon="inline-start"
                  className="text-gold-text"
                  aria-hidden="true"
                />
                <span>{formatFlightDate(selectedDate)}</span>
              </Badge>
            ) : null}
            {requestedPassengers.hasUrlOverride ? (
              <Badge
                variant="outline"
                className="border-gold-border bg-secondary/75 text-xs font-semibold text-primary tabular-nums"
              >
                <span>
                  {requestedPassengers.adults} Adult
                  {requestedPassengers.adults > 1 ? "s" : ""}
                  {requestedPassengers.children > 0
                    ? `, ${requestedPassengers.children} Child${requestedPassengers.children > 1 ? "ren" : ""}`
                    : ""}
                  {requestedPassengers.infants > 0
                    ? `, ${requestedPassengers.infants} Infant${requestedPassengers.infants > 1 ? "s" : ""}`
                    : ""}
                  {requestedSeatCount > 1
                    ? ` · ${requestedSeatCount} seats`
                    : ""}
                </span>
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <InputGroup className="h-10 w-full bg-background sm:w-56">
              <InputGroupAddon align="inline-start">
                <Search aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput
                aria-label="Search airline, flight code, or airport"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value
                  setSearchQuery(val)
                  React.startTransition(() => {
                    setVisibleLimit(PAGE_BATCH_SIZE)
                  })
                }}
                placeholder="Search flight no., airline…"
                className="text-xs"
              />
              {searchQuery ? (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    aria-label="Clear flight search"
                    onClick={() => {
                      setSearchQuery("")
                      React.startTransition(() => {
                        setVisibleLimit(PAGE_BATCH_SIZE)
                      })
                    }}
                  >
                    <X aria-hidden="true" />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>

            <Button
              type="button"
              variant="outline"
              onClick={() => setMobileFiltersOpen(true)}
              className="min-h-10 rounded-xl border-border bg-background px-3 text-xs font-semibold text-foreground lg:hidden"
            >
              <Filter
                data-icon="inline-start"
                className="text-primary"
                aria-hidden="true"
              />
              <span>Filters</span>
              {activeFiltersCount > 0 ? (
                <span className="rounded-full bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground tabular-nums">
                  {activeFiltersCount}
                </span>
              ) : null}
            </Button>

            <Button
              type="button"
              variant="secondary"
              aria-expanded={editSearchOpen}
              onClick={() => setEditSearchOpen((prev) => !prev)}
              className="min-h-10 rounded-xl border border-border px-3.5 text-xs font-semibold text-primary hover:border-primary"
            >
              <Pencil data-icon="inline-start" aria-hidden="true" />
              <span>{editSearchOpen ? "Hide search" : "Edit search"}</span>
            </Button>

            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                className="min-h-10 rounded-xl border-border bg-background px-3 text-xs font-semibold text-primary hover:border-primary"
              >
                <RotateCcw data-icon="inline-start" aria-hidden="true" />
                <span>Reset</span>
              </Button>
            ) : null}
          </div>
        </div>

        {/* Inline Quick Search Editor */}
        {editSearchOpen ? (
          <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
            {!normalizedLockedOrigin ? (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="explorer-quick-origin"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Origin Airport
                </label>
                <Select
                  items={originSelectItems}
                  value={selectedOrigins[0] ?? "ALL"}
                  onValueChange={(v) => {
                    if (v !== null) {
                      React.startTransition(() => {
                        setSelectedOrigins(v === "ALL" ? [] : [v])
                        setVisibleLimit(PAGE_BATCH_SIZE)
                      })
                    }
                  }}
                >
                  <SelectTrigger
                    id="explorer-quick-origin"
                    className="h-11 w-full rounded-xl bg-background px-3 text-xs font-semibold text-foreground data-[size=default]:h-11"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectGroup>
                      {originSelectItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {!normalizedLockedDest ? (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="explorer-quick-dest"
                  className="text-xs font-semibold text-muted-foreground"
                >
                  Destination Airport
                </label>
                <Select
                  items={destSelectItems}
                  value={selectedDestinations[0] ?? "ALL"}
                  onValueChange={(v) => {
                    if (v !== null) {
                      React.startTransition(() => {
                        setSelectedDestinations(v === "ALL" ? [] : [v])
                        setVisibleLimit(PAGE_BATCH_SIZE)
                      })
                    }
                  }}
                >
                  <SelectTrigger
                    id="explorer-quick-dest"
                    className="h-11 w-full rounded-xl bg-background px-3 text-xs font-semibold text-foreground data-[size=default]:h-11"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectGroup>
                      {destSelectItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="explorer-quick-category"
                className="text-xs font-semibold text-muted-foreground"
              >
                Sector Category
              </label>
              <Select
                items={categorySelectItems}
                value={categoryFilter}
                onValueChange={(v) => {
                  if (v !== null) {
                    React.startTransition(() => {
                      setCategoryFilter(v as CategoryFilterKey)
                      setVisibleLimit(PAGE_BATCH_SIZE)
                    })
                  }
                }}
              >
                <SelectTrigger
                  id="explorer-quick-category"
                  className="h-11 w-full rounded-xl bg-background px-3 text-xs font-semibold text-foreground data-[size=default]:h-11"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    {categorySelectItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="explorer-quick-date"
                className="text-xs font-semibold text-muted-foreground"
              >
                Departure Date
              </label>
              <Popover
                open={datePopoverOpen}
                onOpenChange={(nextOpen) => {
                  if (nextOpen) {
                    setQuickCalendarMonth(defaultCalendarMonth)
                  }
                  setDatePopoverOpen(nextOpen)
                }}
              >
                <PopoverTrigger
                  render={
                    <Button
                      id="explorer-quick-date"
                      type="button"
                      variant="outline"
                      className={cn(
                        "h-11 w-full justify-start rounded-xl bg-background px-3 text-left text-xs font-semibold",
                        !selectedDateObj && "text-muted-foreground"
                      )}
                    />
                  }
                >
                  <CalendarDays
                    data-icon="inline-start"
                    className="text-gold-text"
                    aria-hidden="true"
                  />
                  <span className="truncate tabular-nums">
                    {selectedDate
                      ? formatDisplayDate(selectedDate, "Any Departure Date")
                      : "Any Departure Date"}
                  </span>
                </PopoverTrigger>
                <PopoverContent
                  side="bottom"
                  align="start"
                  className="w-auto rounded-2xl bg-popover p-0 shadow-2xl"
                >
                  {/* satisfies AC-8: fares calendar with disabled past/empty dates and Jump to next available */}
                  <Calendar
                    mode="single"
                    density="fares"
                    dayMeta={calendarDayMeta}
                    numberOfMonths={isDesktopCalendar ? 2 : 1}
                    today={todayPktDate}
                    month={quickCalendarMonth}
                    defaultMonth={defaultCalendarMonth}
                    onMonthChange={setQuickCalendarMonth}
                    selected={selectedDateObj}
                    disabled={isCalendarDayDisabled}
                    onSelect={(day) => {
                      if (!day) {
                        clearRibbonDate(() => setDatePopoverOpen(false))
                        return
                      }
                      selectRibbonDate(toIsoCalendarDate(day), () =>
                        setDatePopoverOpen(false)
                      )
                    }}
                    footer={
                      nextAvailableIso || selectedDate ? (
                        <CalendarFooterBar
                          nextAvailableIso={nextAvailableIso}
                          onJumpToNextAvailable={(iso) =>
                            selectRibbonDate(iso, () =>
                              setDatePopoverOpen(false)
                            )
                          }
                          clearable
                          hasValue={Boolean(selectedDate)}
                          clearLabel="Clear date filter"
                          onClear={() =>
                            clearRibbonDate(() => setDatePopoverOpen(false))
                          }
                          className="border-t-0 p-0"
                        />
                      ) : undefined
                    }
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        ) : null}

        {/* Flagship Month + Fare Cards Ribbon */}
        {dateStripItems.length > 0 ? (
          <div className="flex flex-col gap-2.5 border-t border-border pt-3">
            {/* Mini-Header: Month Quick-Jump Pills + Calendar Date Picker */}
            <div className="flex items-center justify-between gap-2.5">
              <div className="relative min-w-0 flex-1">
                <div
                  role="group"
                  aria-label="Jump to departure month"
                  className="flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pr-7 [&::-webkit-scrollbar]:hidden"
                >
                  <button
                    type="button"
                    aria-pressed={effectiveRibbonMonth === null}
                    onClick={() => {
                      setActiveRibbonMonth(null)
                      dateStripRef.current?.scrollTo({
                        left: 0,
                        behavior: "smooth",
                      })
                    }}
                    className={cn(
                      "inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none",
                      effectiveRibbonMonth === null
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "bg-secondary/70 text-foreground hover:bg-secondary"
                    )}
                  >
                    <span>All Months</span>
                    <span className="text-xs tabular-nums opacity-80">
                      ({dateStripItems.length})
                    </span>
                  </button>

                  {ribbonMonths.map((month) => {
                    const isMonthActive = effectiveRibbonMonth === month.key
                    return (
                      <button
                        key={month.key}
                        type="button"
                        aria-pressed={isMonthActive}
                        onClick={() => {
                          setActiveRibbonMonth(month.key)
                          dateStripRef.current?.scrollTo({
                            left: 0,
                            behavior: "smooth",
                          })
                        }}
                        className={cn(
                          "inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none",
                          isMonthActive
                            ? "bg-primary text-primary-foreground shadow-2xs"
                            : "bg-secondary/70 text-foreground hover:bg-secondary"
                        )}
                      >
                        <span>{month.label}</span>
                        <span className="text-xs tabular-nums opacity-80">
                          ({month.dateCount})
                        </span>
                      </button>
                    )
                  })}
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-card via-card/85 to-transparent"
                />
              </div>

              <div className="flex shrink-0 items-center gap-1 border-l border-border/75 pl-2.5">
                <Popover
                  open={ribbonDatePopoverOpen}
                  onOpenChange={(nextOpen) => {
                    if (nextOpen) {
                      const targetIso =
                        selectedDate ||
                        visibleDateStripItems[0]?.isoDate ||
                        nextAvailableIso ||
                        todayPkt
                      const parsed = parseIsoCalendarDate(targetIso)
                      if (parsed) {
                        setRibbonCalendarMonth(parsed)
                      }
                    }
                    setRibbonDatePopoverOpen(nextOpen)
                  }}
                >
                  <PopoverTrigger
                    render={
                      <Button
                        type="button"
                        variant={selectedDate ? "default" : "outline"}
                        size="sm"
                        aria-label={
                          selectedDate
                            ? `Selected departure date ${selectedRibbonItem ? selectedRibbonItem.dayMonthLabel : formatFlightDate(selectedDate)}`
                            : "Pick Date — choose departure date from calendar"
                        }
                        className={cn(
                          "min-h-8 rounded-full px-3 text-xs font-semibold whitespace-nowrap",
                          selectedDate
                            ? "bg-primary text-primary-foreground hover:bg-primary/90"
                            : "border-border bg-background text-foreground hover:bg-secondary"
                        )}
                      />
                    }
                  >
                    <CalendarDays data-icon="inline-start" aria-hidden="true" />
                    <span className="tabular-nums">
                      {selectedRibbonItem
                        ? selectedRibbonItem.dayMonthLabel
                        : selectedDate
                          ? formatFlightDate(selectedDate)
                          : "Pick Date"}
                    </span>
                  </PopoverTrigger>
                  <PopoverContent
                    side="bottom"
                    align="end"
                    className="w-auto rounded-2xl bg-popover p-0 shadow-2xl"
                  >
                    <Calendar
                      mode="single"
                      density="fares"
                      dayMeta={calendarDayMeta}
                      numberOfMonths={isDesktopCalendar ? 2 : 1}
                      today={todayPktDate}
                      month={ribbonCalendarMonth}
                      defaultMonth={defaultCalendarMonth}
                      onMonthChange={setRibbonCalendarMonth}
                      selected={selectedDateObj}
                      disabled={isCalendarDayDisabled}
                      onSelect={(day) => {
                        if (!day) {
                          clearRibbonDate(() =>
                            setRibbonDatePopoverOpen(false)
                          )
                          return
                        }
                        selectRibbonDate(toIsoCalendarDate(day), () =>
                          setRibbonDatePopoverOpen(false)
                        )
                      }}
                      footer={
                        nextAvailableIso || selectedDate ? (
                          <CalendarFooterBar
                            nextAvailableIso={nextAvailableIso}
                            onJumpToNextAvailable={(iso) =>
                              selectRibbonDate(iso, () =>
                                setRibbonDatePopoverOpen(false)
                              )
                            }
                            clearable
                            hasValue={Boolean(selectedDate)}
                            clearLabel="Clear date filter"
                            onClear={() =>
                              clearRibbonDate(() =>
                                setRibbonDatePopoverOpen(false)
                              )
                            }
                            className="border-t-0 p-0"
                          />
                        ) : undefined
                      }
                    />
                  </PopoverContent>
                </Popover>

                {selectedDate ? (
                  <button
                    type="button"
                    aria-label="Clear selected date"
                    onClick={() => {
                      React.startTransition(() => {
                        setSelectedDate("")
                        setVisibleLimit(PAGE_BATCH_SIZE)
                      })
                    }}
                    className="flex size-8 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Scrollbar-Free Fare Cards Track */}
            <div className="flex items-center gap-1.5">
              {stripScrollState.left ? (
                <button
                  type="button"
                  aria-label="Scroll dates left"
                  onClick={() => scrollDateStrip(-1)}
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </button>
              ) : null}

              <div
                ref={dateStripRef}
                onScroll={updateStripScrollState}
                className="min-w-0 flex-1 snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto scroll-smooth py-1 [&::-webkit-scrollbar]:hidden"
              >
                <ToggleGroup
                  multiple={false}
                  spacing={2}
                  value={[selectedDate || "__ALL__"]}
                  onValueChange={(vals) => {
                    const next = vals[0]
                    React.startTransition(() => {
                      if (vals.length === 0 || next === "__ALL__") {
                        setSelectedDate("")
                      } else if (next) {
                        setSelectedDate(next)
                      }
                      setVisibleLimit(PAGE_BATCH_SIZE)
                    })
                  }}
                  aria-label="Filter departure dates"
                  className="flex w-max items-stretch gap-2"
                >
                  <ToggleGroupItem
                    value="__ALL__"
                    className={cn(
                      "flex h-auto min-w-[112px] shrink-0 snap-start flex-col items-stretch justify-between gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none",
                      selectedDate === ""
                        ? "border-primary bg-primary text-primary-foreground shadow-xs hover:bg-primary hover:text-primary-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:text-primary-foreground"
                        : "border-border/80 bg-background/50 text-foreground hover:border-primary/40 hover:bg-secondary/50 hover:text-foreground"
                    )}
                  >
                    <span className="text-xs font-bold whitespace-nowrap">
                      All Dates
                    </span>
                    <span
                      className={cn(
                        "text-xs font-bold whitespace-nowrap tabular-nums",
                        selectedDate === ""
                          ? "text-primary-foreground"
                          : "text-primary"
                      )}
                    >
                      {dateStripTotalFlights}{" "}
                      {dateStripTotalFlights === 1 ? "flight" : "flights"}
                    </span>
                    <span
                      className={cn(
                        "text-xs whitespace-nowrap tabular-nums",
                        selectedDate === ""
                          ? "text-primary-foreground/80"
                          : "text-muted-foreground"
                      )}
                    >
                      {dateStripItems.length} dates
                    </span>
                  </ToggleGroupItem>

                  {visibleDateStripItems.map((item) => {
                    const isSelected = selectedDate === item.isoDate
                    const isBestFare =
                      cheapestRibbonMaxPkr !== null &&
                      item.lowestPkr !== null &&
                      item.lowestPkr > 0 &&
                      item.lowestPkr <= cheapestRibbonMaxPkr

                    return (
                      <ToggleGroupItem
                        key={item.isoDate}
                        value={item.isoDate}
                        data-date-card={item.isoDate}
                        className={cn(
                          "flex h-auto min-w-[132px] shrink-0 snap-start flex-col items-stretch justify-between gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground shadow-xs hover:bg-primary hover:text-primary-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:text-primary-foreground"
                            : "border-border/80 bg-background/50 text-foreground hover:border-primary/40 hover:bg-secondary/50 hover:text-foreground"
                        )}
                      >
                        <span className="text-xs font-semibold whitespace-nowrap">
                          {item.weekdayShort
                            ? `${item.weekdayShort}, ${item.dayMonthLabel}`
                            : item.dayMonthLabel}
                        </span>

                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className={cn(
                              "text-xs font-bold whitespace-nowrap tabular-nums",
                              isSelected
                                ? "text-primary-foreground"
                                : isBestFare
                                  ? "text-status-success"
                                  : "text-foreground"
                            )}
                          >
                            {item.lowestPkr !== null
                              ? formatPkr(item.lowestPkr)
                              : "Check fares"}
                          </span>
                          {isBestFare ? (
                            <span
                              className={cn(
                                "rounded px-1 py-0.5 text-xs leading-none font-semibold whitespace-nowrap",
                                isSelected
                                  ? "bg-gold/20 text-gold"
                                  : "bg-status-success-bg text-status-success"
                              )}
                            >
                              Best
                            </span>
                          ) : null}
                        </div>

                        <span
                          className={cn(
                            "text-xs whitespace-nowrap tabular-nums",
                            isSelected
                              ? "text-primary-foreground/80"
                              : "text-muted-foreground"
                          )}
                        >
                          {item.count} {item.count === 1 ? "flight" : "flights"}
                        </span>
                      </ToggleGroupItem>
                    )
                  })}
                </ToggleGroup>
              </div>

              {stripScrollState.right ? (
                <button
                  type="button"
                  aria-label="Scroll dates right"
                  onClick={() => scrollDateStrip(1)}
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-xs transition-colors hover:border-primary/40 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none"
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Main Split Workspace: Left Faceted Sidebar + Right Schedule Feed */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Desktop Faceted Sidebar */}
        <aside
          aria-label="Filter confirmed flights"
          className="hidden w-full shrink-0 rounded-2xl border border-border bg-card p-5 shadow-xs lg:block lg:w-[264px]"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              <Filter className="size-4 text-gold-text" aria-hidden="true" />
              <span>Filter Flights</span>
            </span>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="link"
                size="xs"
                onClick={resetFilters}
                className="h-auto px-1 py-0 text-xs font-semibold text-primary"
              >
                Reset all
              </Button>
            ) : null}
          </div>
          {renderSidebarFilters("desktop")}
        </aside>

        {/* Mobile Filter Sheet */}
        <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
          <SheetContent
            side="left"
            className="w-[300px] overflow-y-auto bg-card p-0 sm:w-[340px]"
          >
            <SheetHeader className="border-b border-border px-5 py-4">
              <SheetTitle className="text-lg font-bold tracking-[-0.02em] text-foreground">
                Filter Departures
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                Narrow down confirmed group air tickets by sector, origin,
                destination, baggage, meal, or airline.
              </SheetDescription>
            </SheetHeader>
            <div className="p-5">
              {mobileFiltersOpen ? renderSidebarFilters("mobile") : null}
            </div>
          </SheetContent>
        </Sheet>

        {/* Right Feed: Sort Tabs + Schedule Cards + Matrix Table */}
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {/* 3-Tab Quick Sort Bar */}
          <ToggleGroup
            multiple={false}
            spacing={2}
            value={[sortBy]}
            onValueChange={(vals) => {
              const next = vals[0] as SortKey | undefined
              if (!next || next === sortBy) {
                cardsContainerRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                })
                return
              }
              React.startTransition(() => {
                setSortBy(next)
                setVisibleLimit(PAGE_BATCH_SIZE)
              })
            }}
            aria-label="Sort confirmed group air tickets"
            className="grid w-full grid-cols-3 gap-1 rounded-2xl border border-border bg-card p-1 shadow-xs sm:gap-1.5 sm:p-1.5"
          >
            {(
              [
                {
                  key: "lowest_fare",
                  mobileLabel: "Cheapest",
                  label: "Cheapest",
                  mobileSummary:
                    lowestFilteredAdultPkr !== null
                      ? formatPkr(lowestFilteredAdultPkr)
                      : "On Request",
                  summary:
                    lowestFilteredAdultPkr !== null
                      ? formatPkr(lowestFilteredAdultPkr)
                      : "On Request",
                },
                {
                  key: "earliest",
                  mobileLabel: "Earliest",
                  label: "Earliest Departure",
                  mobileSummary: earliestDateSummary
                    ? formatFlightDate(earliestDateSummary)
                    : "Any Date",
                  summary: earliestDateSummary
                    ? formatFlightDate(earliestDateSummary)
                    : "Any Date",
                },
                {
                  key: "most_seats",
                  mobileLabel: "Most Seats",
                  label: "Most Seats",
                  mobileSummary:
                    mostSeatsCount > 0 ? `${mostSeatsCount} seats` : "Check",
                  summary:
                    mostSeatsCount > 0
                      ? `Up to ${mostSeatsCount} seats`
                      : "Check status",
                },
              ] as const
            ).map((option) => {
              const isSelected = sortBy === option.key
              return (
                <ToggleGroupItem
                  key={option.key}
                  value={option.key}
                  className={cn(
                    "flex h-auto min-h-12 min-w-0 flex-col items-start justify-center gap-0.5 rounded-xl border px-2 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none sm:px-3.5",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-xs hover:bg-primary hover:text-primary-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground data-pressed:bg-primary data-pressed:text-primary-foreground"
                      : "border-transparent text-foreground hover:bg-secondary/70"
                  )}
                >
                  <span className="flex w-full min-w-0 items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-bold whitespace-nowrap sm:hidden">
                      {option.mobileLabel}
                    </span>
                    <span className="hidden text-xs font-bold whitespace-nowrap sm:inline">
                      {option.label}
                    </span>
                    {isSelected ? (
                      <span className="hidden shrink-0 items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-xs leading-none font-bold text-gold-foreground sm:inline-flex">
                        <Check className="size-3" aria-hidden="true" />
                        <span>Active</span>
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "w-full truncate text-xs tabular-nums",
                      isSelected
                        ? "text-primary-foreground/85"
                        : "text-muted-foreground"
                    )}
                  >
                    <span className="sm:hidden">{option.mobileSummary}</span>
                    <span className="hidden sm:inline">{option.summary}</span>
                  </span>
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>

          <div ref={cardsContainerRef} className="flex flex-col gap-3.5">
            {/* Flight Schedule Cards View */}
            <div
              hidden={deferredViewMode !== "cards"}
              aria-hidden={deferredViewMode !== "cards" ? true : undefined}
              className="flex flex-col gap-3.5"
            >
              {visibleCards.length > 0 ? (
                <>
                  {visibleCards.map((ticket) => {
                    const carrierName =
                      ticket.airline?.name ?? ticket.airlineNameSnapshot
                    const shortCarrier = formatAirlineShortName(
                      carrierName,
                      ticket.airline?.iataCode
                    )
                    const isSoldOut =
                      ticket.seatsRemaining <= 0 || ticket.status === "sold_out"
                    const isFillingFast =
                      !isSoldOut &&
                      (ticket.status === "filling_fast" ||
                        ticket.seatsRemaining <= 5)
                    const adultRateText =
                      ticket.adultPricePkr > 0
                        ? formatPkr(ticket.adultPricePkr)
                        : "On Request"
                    const childRate =
                      ticket.childPricePkr > 0
                        ? ticket.childPricePkr
                        : ticket.adultPricePkr
                    const childRateText =
                      childRate > 0 ? formatPkr(childRate) : "On Request"
                    const infantRateText =
                      ticket.infantPricePkr > 0
                        ? formatPkr(ticket.infantPricePkr)
                        : "On Request"
                    const canBook = !isSoldOut && ticket.adultPricePkr > 0
                    const isCheapest =
                      lowestFilteredAdultPkr !== null &&
                      ticket.adultPricePkr === lowestFilteredAdultPkr
                    const isExpanded = Boolean(expandedTicketIds[ticket.id])
                    // satisfies AC-5
                    const corridorSlug = buildValidCorridorRouteSlug(
                      ticket.originCode,
                      ticket.destinationCode
                    )
                    const outboundTimeLabel = formatFlightTime(
                      ticket.outboundTime
                    )
                    const returnTimeLabel = formatFlightTime(ticket.returnTime)
                    const estimatedGroupTotalPkr =
                      requestedPassengers.hasUrlOverride &&
                      ticket.adultPricePkr > 0
                        ? ticket.adultPricePkr * requestedPassengers.adults +
                          childRate * requestedPassengers.children +
                          (ticket.infantPricePkr > 0
                            ? ticket.infantPricePkr
                            : 0) *
                            requestedPassengers.infants
                        : 0

                    return (
                      <article
                        key={ticket.id}
                        className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-colors hover:border-gold-border motion-reduce:transition-none"
                      >
                        <div className="flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
                          {/* Left: Carrier & Sector */}
                          <div className="flex min-w-0 flex-col gap-1.5 md:w-52 md:shrink-0">
                            <div className="flex items-center gap-2">
                              <AirlineLogo
                                iataCode={ticket.airline?.iataCode}
                                airlineName={shortCarrier}
                                logoUrl={ticket.airline?.logoUrl}
                                size="sm"
                              />
                              <span className="truncate text-sm font-bold text-foreground">
                                {shortCarrier}
                              </span>
                            </div>

                            <span className="font-mono text-xs font-semibold text-primary tabular-nums">
                              {ticket.outboundFlightNumber}
                              {ticket.isRoundTrip && ticket.returnFlightNumber
                                ? ` / ${ticket.returnFlightNumber}`
                                : ""}
                            </span>

                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="secondary">
                                {CATEGORY_BADGE_LABELS[ticket.category]}
                              </Badge>
                              {isCheapest ? (
                                <Badge className="bg-status-success-bg text-status-success">
                                  Cheapest
                                </Badge>
                              ) : null}
                            </div>
                          </div>

                          {/* Center: Route Timeline & Inclusions */}
                          <div className="flex min-w-0 flex-1 flex-col gap-2.5 md:border-x md:border-border md:px-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-lg font-bold text-primary tabular-nums">
                                  {ticket.originCode}
                                </span>
                                {ticket.isRoundTrip ? (
                                  <ArrowLeftRight
                                    className="size-4 text-gold-text"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <ArrowRight
                                    className="size-4 text-gold-text"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="font-mono text-lg font-bold text-primary tabular-nums">
                                  {ticket.destinationCode}
                                </span>
                              </div>

                              {isSoldOut ? (
                                <span className="rounded-full bg-status-danger-bg px-2.5 py-0.5 text-xs font-bold text-status-danger">
                                  Sold Out
                                </span>
                              ) : isFillingFast ? (
                                <span className="rounded-full bg-status-warning-bg px-2.5 py-0.5 text-xs font-bold text-status-warning tabular-nums">
                                  {ticket.seatsRemaining}{" "}
                                  {ticket.seatsRemaining === 1
                                    ? "Seat"
                                    : "Seats"}{" "}
                                  Left
                                </span>
                              ) : (
                                <span className="rounded-full bg-status-success-bg px-2.5 py-0.5 text-xs font-bold text-status-success tabular-nums">
                                  {ticket.seatsRemaining}{" "}
                                  {ticket.seatsRemaining === 1
                                    ? "Seat"
                                    : "Seats"}{" "}
                                  Open
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground tabular-nums">
                              <span>
                                Out:{" "}
                                <span className="font-medium">
                                  {formatFlightDate(ticket.outboundDate)}
                                  {outboundTimeLabel
                                    ? ` · ${outboundTimeLabel}`
                                    : ""}
                                </span>
                              </span>
                              {ticket.isRoundTrip ? (
                                <span>
                                  Return:{" "}
                                  <span className="font-medium">
                                    {formatFlightDate(ticket.returnDate)}
                                    {returnTimeLabel
                                      ? ` · ${returnTimeLabel}`
                                      : ""}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-muted-foreground">
                                  One-Way
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/75 px-2.5 py-1 font-medium text-foreground">
                                <Luggage
                                  className="size-3.5 text-gold-text"
                                  aria-hidden="true"
                                />
                                <span>
                                  {formatTicketBaggageLabel(
                                    ticket.baggageAllowance
                                  )}
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/75 px-2.5 py-1 font-medium text-foreground">
                                <Utensils
                                  className="size-3.5 text-gold-text"
                                  aria-hidden="true"
                                />
                                <span>
                                  {ticket.mealIncluded
                                    ? "In-Flight Meal Included"
                                    : "Meal Optional / Excluded"}
                                </span>
                              </span>
                            </div>
                          </div>

                          {/* Right: Price & Select CTA */}
                          <div className="flex flex-row items-center justify-between gap-3 border-t border-border pt-3 md:w-44 md:shrink-0 md:flex-col md:items-end md:border-t-0 md:pt-0">
                            <div className="flex flex-col md:items-end">
                              <span className="text-lg font-bold text-primary tabular-nums sm:text-xl">
                                {adultRateText}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                Total per adult
                              </span>
                              {estimatedGroupTotalPkr > 0 ? (
                                <span className="text-xs font-semibold text-gold-text tabular-nums">
                                  Est. {formatPkr(estimatedGroupTotalPkr)} total
                                </span>
                              ) : null}
                            </div>

                            <Button
                              type="button"
                              disabled={!canBook}
                              onClick={() => {
                                setSelectedTicket(ticket)
                                setModalOpen(true)
                              }}
                              className="min-h-11 bg-primary px-5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
                            >
                              <Ticket
                                data-icon="inline-start"
                                aria-hidden="true"
                              />
                              <span>{isSoldOut ? "Sold Out" : "Select"}</span>
                            </Button>
                          </div>
                        </div>

                        {/* Expandable Bottom Details via Collapsible */}
                        <Collapsible
                          open={isExpanded}
                          onOpenChange={(nextOpen) =>
                            setExpandedTicketIds((prev) => ({
                              ...prev,
                              [ticket.id]: nextOpen,
                            }))
                          }
                          className="border-t border-border bg-secondary/45 px-4 py-2.5 sm:px-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <CollapsibleTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="min-h-8 px-1 text-xs font-semibold text-primary hover:bg-transparent hover:underline"
                                />
                              }
                            >
                              <span>Flight details</span>
                              {isExpanded ? (
                                <ChevronUp
                                  data-icon="inline-end"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronDown
                                  data-icon="inline-end"
                                  aria-hidden="true"
                                />
                              )}
                            </CollapsibleTrigger>

                            {corridorSlug ? (
                              <Link
                                href={`/group-tickets/${corridorSlug}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-gold-text hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80"
                              >
                                <span>
                                  All {ticket.originCode} to{" "}
                                  {ticket.destinationCode} flights
                                </span>
                                <ArrowRight
                                  className="size-3"
                                  aria-hidden="true"
                                />
                              </Link>
                            ) : (
                              <span className="text-xs font-medium text-muted-foreground">
                                {ticket.originCode} to {ticket.destinationCode}{" "}
                                flights
                              </span>
                            )}
                          </div>

                          <CollapsibleContent
                            keepMounted
                            className="mt-3 grid grid-cols-1 gap-2.5 border-t border-border pt-3 text-xs data-[closed]:hidden sm:grid-cols-3"
                          >
                            <div className="px-1 py-1">
                              <span className="block text-muted-foreground">
                                Child Fare (2 to 11 yrs)
                              </span>
                              <span className="font-bold text-foreground tabular-nums">
                                {childRateText}
                              </span>
                            </div>
                            <div className="px-1 py-1">
                              <span className="block text-muted-foreground">
                                Infant Fare (&lt;2 yrs, 0 seat)
                              </span>
                              <span className="font-bold text-foreground tabular-nums">
                                {infantRateText}
                              </span>
                            </div>
                            <div className="px-1 py-1">
                              <span className="block text-muted-foreground">
                                Reference &amp; Sector
                              </span>
                              <span className="font-semibold text-primary">
                                <span className="font-mono tabular-nums">
                                  {ticket.ticketCode}
                                </span>{" "}
                                ({ticket.sector})
                              </span>
                            </div>
                          </CollapsibleContent>
                        </Collapsible>
                      </article>
                    )
                  })}

                  {remainingCount > 0 ? (
                    <div className="flex justify-center pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          React.startTransition(() => {
                            setVisibleLimit((prev) => prev + PAGE_BATCH_SIZE)
                          })
                        }
                        className="min-h-11 px-6 text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        Show more flights ({remainingCount} more)
                      </Button>
                    </div>
                  ) : null}
                </>
              ) : (
                <Empty className="border bg-card p-7 shadow-xs sm:p-9">
                  <EmptyHeader className="max-w-xl">
                    <EmptyMedia variant="icon">
                      <Plane aria-hidden="true" />
                    </EmptyMedia>
                    <ArabicText className="text-lg font-semibold text-gold-text">
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </ArabicText>
                    <EmptyTitle className="text-xl font-bold tracking-[-0.02em] text-foreground sm:text-2xl">
                      {tickets.length === 0
                        ? "Confirmed Group Flights Updating Shortly"
                        : "No Group Tickets Match Your Selected Filters"}
                    </EmptyTitle>
                    <EmptyDescription>
                      {tickets.length === 0
                        ? "Our Askari 10, Lahore Cantt ticketing desk is currently confirming fresh Umrah, KSA, UAE, Gulf, and UK seat allotments. Request bespoke fares via the Custom Umrah Builder or message our ticketing team on WhatsApp."
                        : "Clear one or more sector, airport, or airline filters to view all active departures, or message our ticketing desk directly on WhatsApp."}
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent className="max-w-xl">
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      {hasActiveFilters ? (
                        <Button
                          type="button"
                          onClick={resetFilters}
                          className="min-h-11 bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-sm"
                        >
                          <RotateCcw
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                          <span>Reset Filters</span>
                        </Button>
                      ) : null}
                      <Button
                        nativeButton={false}
                        render={<Link href="/custom-umrah" />}
                        className="min-h-11 border border-primary/30 bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-sm"
                      >
                        <Compass data-icon="inline-start" aria-hidden="true" />
                        <span>Request Custom Flight Quote</span>
                      </Button>
                      <Button
                        nativeButton={false}
                        variant="secondary"
                        render={
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-wa-surface="group_tickets_empty_state"
                          />
                        }
                        className="min-h-11 border border-border px-5 text-xs font-semibold text-primary hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-sm"
                      >
                        <MessageCircle
                          data-icon="inline-start"
                          aria-hidden="true"
                        />
                        <span>WhatsApp Ticketing Desk</span>
                      </Button>
                    </div>
                  </EmptyContent>
                </Empty>
              )}
            </div>

            {/* Semantic Fare Matrix Table (Header in SSR DOM; rows mount only when active to keep initial DOM lean) */}
            <div
              hidden={deferredViewMode !== "matrix"}
              aria-hidden={deferredViewMode !== "matrix" ? true : undefined}
            >
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                <div className="border-b border-border bg-secondary/65 px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                  Confirmed Group Airline Departures &amp; Published PKR Fares
                  from Pakistan
                </div>

                <ResponsiveDataTable
                  caption="Confirmed Group Airline Departures & Published PKR Fares from Pakistan"
                  containerClassName="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  className="text-xs sm:text-sm md:min-w-[760px]"
                >
                  <ResponsiveTableHeader>
                    <ResponsiveTableRow className="hover:bg-secondary md:p-0">
                      <ResponsiveTableHead className="px-4 py-3">
                        Sector &amp; Carrier
                      </ResponsiveTableHead>
                      <ResponsiveTableHead className="px-3.5 py-3">
                        Outbound
                      </ResponsiveTableHead>
                      <ResponsiveTableHead className="px-3.5 py-3">
                        Return
                      </ResponsiveTableHead>
                      <ResponsiveTableHead className="px-3.5 py-3">
                        Baggage / Meal
                      </ResponsiveTableHead>
                      <ResponsiveTableHead
                        align="right"
                        className="px-3.5 py-3"
                      >
                        Adult (PKR)
                      </ResponsiveTableHead>
                      <ResponsiveTableHead
                        align="right"
                        className="px-3.5 py-3"
                      >
                        Child (PKR)
                      </ResponsiveTableHead>
                      <ResponsiveTableHead
                        align="right"
                        className="px-3.5 py-3"
                      >
                        Seats Left
                      </ResponsiveTableHead>
                      <ResponsiveTableHead align="right" className="px-4 py-3">
                        Action
                      </ResponsiveTableHead>
                    </ResponsiveTableRow>
                  </ResponsiveTableHeader>

                  {deferredViewMode !== "matrix" ? (
                    <ResponsiveTableBody />
                  ) : filteredTickets.length === 0 ? (
                    <ResponsiveTableBody>
                      <ResponsiveTableRow className="hover:bg-transparent">
                        <td colSpan={8} className="block p-0 md:table-cell">
                          <Empty className="border-0 py-8">
                            <EmptyHeader>
                              <EmptyMedia variant="icon">
                                <Plane aria-hidden="true" />
                              </EmptyMedia>
                              <EmptyTitle>No Matching Departures</EmptyTitle>
                              <EmptyDescription>
                                No active confirmed group departures match the
                                current filter.
                              </EmptyDescription>
                            </EmptyHeader>
                            {hasActiveFilters ? (
                              <EmptyContent>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={resetFilters}
                                >
                                  <RotateCcw
                                    data-icon="inline-start"
                                    aria-hidden="true"
                                  />
                                  <span>Reset filters</span>
                                </Button>
                              </EmptyContent>
                            ) : null}
                          </Empty>
                        </td>
                      </ResponsiveTableRow>
                    </ResponsiveTableBody>
                  ) : (
                    <ResponsiveTableBody
                      mobileInitialRows={8}
                      mobileItemLabel="flights"
                    >
                      {visibleCards.map((ticket) => {
                        const carrier =
                          ticket.airline?.name ?? ticket.airlineNameSnapshot
                        const shortCarrier = formatAirlineShortName(
                          carrier,
                          ticket.airline?.iataCode
                        )
                        const isSoldOut =
                          ticket.seatsRemaining <= 0 ||
                          ticket.status === "sold_out"
                        const childFare =
                          ticket.childPricePkr > 0
                            ? ticket.childPricePkr
                            : ticket.adultPricePkr
                        return (
                          <ResponsiveTableRow
                            key={ticket.id}
                            className="hover:bg-secondary/50"
                          >
                            <ResponsiveDataCell
                              isRowHeader
                              className="md:px-4 md:py-3.5"
                            >
                              <div className="flex items-start gap-2.5">
                                <AirlineLogo
                                  iataCode={ticket.airline?.iataCode}
                                  airlineName={shortCarrier}
                                  logoUrl={ticket.airline?.logoUrl}
                                  size="xs"
                                  className="mt-0.5"
                                />
                                <div className="min-w-0">
                                  <span className="block font-bold text-primary">
                                    <span className="font-mono">
                                      {ticket.originCode}
                                    </span>{" "}
                                    to{" "}
                                    <span className="font-mono">
                                      {ticket.destinationCode}
                                    </span>{" "}
                                    ({ticket.isRoundTrip ? "RT" : "OW"})
                                  </span>
                                  <span className="block text-xs font-normal text-muted-foreground">
                                    {shortCarrier} (
                                    <span className="font-mono tabular-nums">
                                      {ticket.ticketCode}
                                    </span>
                                    )
                                  </span>
                                </div>
                              </div>
                            </ResponsiveDataCell>

                            <ResponsiveDataCell
                              label="Outbound"
                              mobileLayout="inline"
                              className="md:px-3.5 md:py-3.5 md:align-top md:text-xs"
                              valueClassName="font-mono tabular-nums"
                            >
                              <span className="block font-mono font-semibold text-foreground tabular-nums">
                                {ticket.outboundFlightNumber}
                              </span>
                              <span className="font-mono text-muted-foreground tabular-nums">
                                {formatFlightDate(ticket.outboundDate)}
                              </span>
                            </ResponsiveDataCell>

                            <ResponsiveDataCell
                              label="Return"
                              mobileLayout="inline"
                              className="md:px-3.5 md:py-3.5 md:align-top md:text-xs"
                              valueClassName="font-mono tabular-nums"
                            >
                              {ticket.isRoundTrip && ticket.returnDate ? (
                                <>
                                  <span className="block font-mono font-semibold text-foreground tabular-nums">
                                    {ticket.returnFlightNumber || "Return Leg"}
                                  </span>
                                  <span className="font-mono text-muted-foreground tabular-nums">
                                    {formatFlightDate(ticket.returnDate)}
                                  </span>
                                </>
                              ) : (
                                <span className="text-muted-foreground">
                                  One-Way
                                </span>
                              )}
                            </ResponsiveDataCell>

                            <ResponsiveDataCell
                              label="Baggage / Meal"
                              mobileLayout="inline"
                              className="md:px-3.5 md:py-3.5 md:align-top md:text-xs md:whitespace-normal md:text-muted-foreground"
                            >
                              <span className="block text-foreground">
                                {formatTicketBaggageLabel(
                                  ticket.baggageAllowance
                                )}
                              </span>
                              <span className="text-muted-foreground">
                                {ticket.mealIncluded
                                  ? "Meal Included"
                                  : "No Meal"}
                              </span>
                            </ResponsiveDataCell>

                            <ResponsiveDataCell
                              label="Adult (PKR)"
                              align="right"
                              mobileLayout="inline"
                              className="md:px-3.5 md:py-3.5 md:align-top"
                            >
                              <span className="font-mono font-bold text-primary tabular-nums">
                                {ticket.adultPricePkr > 0
                                  ? formatPkr(ticket.adultPricePkr)
                                  : "On Request"}
                              </span>
                            </ResponsiveDataCell>

                            <ResponsiveDataCell
                              label="Child (PKR)"
                              align="right"
                              mobileLayout="inline"
                              className="md:px-3.5 md:py-3.5 md:align-top"
                            >
                              <span className="font-mono font-semibold text-foreground tabular-nums">
                                {childFare > 0
                                  ? formatPkr(childFare)
                                  : "On Request"}
                              </span>
                            </ResponsiveDataCell>

                            <ResponsiveDataCell
                              label="Seats Left"
                              align="right"
                              mobileLayout="inline"
                              className="md:px-3.5 md:py-3.5 md:align-top md:text-xs"
                            >
                              {isSoldOut ? (
                                <span className="font-semibold text-status-danger">
                                  Sold Out
                                </span>
                              ) : (
                                <span className="font-mono font-semibold text-primary tabular-nums">
                                  {ticket.seatsRemaining}
                                </span>
                              )}
                            </ResponsiveDataCell>

                            <ResponsiveDataCell
                              align="right"
                              className="pt-1 md:px-4 md:py-3.5 md:align-top"
                            >
                              <Button
                                type="button"
                                size="sm"
                                disabled={
                                  isSoldOut || ticket.adultPricePkr <= 0
                                }
                                onClick={() => {
                                  setSelectedTicket(ticket)
                                  setModalOpen(true)
                                }}
                                className="min-h-11 w-full bg-primary text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none md:min-h-8 md:w-auto"
                              >
                                Select
                              </Button>
                            </ResponsiveDataCell>
                          </ResponsiveTableRow>
                        )
                      })}
                    </ResponsiveTableBody>
                  )}
                </ResponsiveDataTable>
              </div>
              {deferredViewMode === "matrix" && remainingCount > 0 ? (
                <div className="flex justify-center pt-3.5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      React.startTransition(() => {
                        setVisibleLimit((prev) => prev + PAGE_BATCH_SIZE)
                      })
                    }
                    className="min-h-11 px-6 text-xs font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Show more flights ({remainingCount} more)
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {selectedTicket ? (
        <LazyGroupTicketBookingModal
          key={selectedTicket.id}
          ticket={selectedTicket}
          initialPassengers={{
            adults: requestedPassengers.adults,
            children: requestedPassengers.children,
            infants: requestedPassengers.infants,
          }}
          agencyWhatsapp={agencyWhatsapp}
          open={modalOpen}
          onOpenChange={setModalOpen}
          hideTrigger
        />
      ) : null}
    </section>
  )
}
