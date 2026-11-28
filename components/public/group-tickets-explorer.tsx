"use client"

import * as React from "react"
import { useMemo, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import {
  ArrowLeftRight,
  ArrowRight,
  Compass,
  LayoutGrid,
  Luggage,
  MessageCircle,
  Plane,
  RotateCcw,
  Table2,
  Ticket,
  Utensils,
} from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { Button } from "@/components/ui/button"
import type {
  PublicGroupTicketCategory,
  PublicGroupTicketDto,
} from "@/lib/seo/public-queries"

const LazyGroupTicketBookingModal = dynamic(() =>
  import("@/components/public/group-ticket-booking-modal").then(
    (mod) => mod.GroupTicketBookingModal
  )
)

type CategoryFilterKey = "all" | PublicGroupTicketCategory
type SortKey = "recommended" | "earliest" | "lowest_fare" | "most_seats"
type ViewModeKey = "cards" | "matrix"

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

const STANDARD_ORIGIN_ORDER = ["LHE", "KHI", "ISB", "MUX", "PEW", "SKT"]

const CATEGORY_BADGE_LABELS: Record<PublicGroupTicketCategory, string> = {
  umrah: "Umrah Return",
  ksa_one_way: "KSA One-Way",
  uae_one_way: "UAE One-Way",
  gulf_other: "Gulf Sector",
  uk_other: "UK Sector",
}

function formatFlightDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "TBA"
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0)
  )
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date)
}

export interface GroupTicketsExplorerProps {
  tickets: ReadonlyArray<PublicGroupTicketDto>
  agencyWhatsapp?: string
}

export function GroupTicketsExplorer({
  tickets,
  agencyWhatsapp,
}: GroupTicketsExplorerProps): React.ReactElement {
  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilterKey>("all")
  const [originFilter, setOriginFilter] = useState<string>("ALL")
  const [airlineFilter, setAirlineFilter] = useState<string>("all")
  const [mealOnly, setMealOnly] = useState<boolean>(false)
  const [sortBy, setSortBy] = useState<SortKey>("recommended")
  const [viewMode, setViewMode] = useState<ViewModeKey>("cards")

  const [selectedTicket, setSelectedTicket] =
    useState<PublicGroupTicketDto | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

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

  const availableOrigins = useMemo(() => {
    const present = new Set(
      tickets.map((t) => t.originCode.trim().toUpperCase()).filter(Boolean)
    )
    const ordered = STANDARD_ORIGIN_ORDER.filter((code) => present.has(code))
    const extras = Array.from(present)
      .filter((code) => !STANDARD_ORIGIN_ORDER.includes(code))
      .sort()
    const merged = ordered.length > 0 ? [...ordered, ...extras] : STANDARD_ORIGIN_ORDER
    return Array.from(new Set(merged))
  }, [tickets])

  const availableAirlines = useMemo(() => {
    const map = new Map<string, string>()
    for (const t of tickets) {
      const key = (t.airline?.name ?? t.airlineNameSnapshot).trim()
      if (key && !map.has(key)) {
        const suffix = t.airline?.iataCode ? ` (${t.airline.iataCode})` : ""
        map.set(key, `${key}${suffix}`)
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  }, [tickets])

  const filteredTickets = useMemo(() => {
    const matching = tickets.filter((ticket) => {
      if (categoryFilter !== "all" && ticket.category !== categoryFilter) {
        return false
      }
      if (
        originFilter !== "ALL" &&
        ticket.originCode.trim().toUpperCase() !== originFilter
      ) {
        return false
      }
      if (airlineFilter !== "all") {
        const carrier = (
          ticket.airline?.name ?? ticket.airlineNameSnapshot
        ).trim()
        if (carrier !== airlineFilter) return false
      }
      if (mealOnly && !ticket.mealIncluded) {
        return false
      }
      return true
    })

    if (sortBy === "recommended") {
      return matching
    }

    const sorted = [...matching]
    if (sortBy === "earliest") {
      sorted.sort((a, b) => a.outboundDate.localeCompare(b.outboundDate))
    } else if (sortBy === "lowest_fare") {
      sorted.sort((a, b) => {
        const priceA =
          a.adultPricePkr > 0 ? a.adultPricePkr : Number.MAX_SAFE_INTEGER
        const priceB =
          b.adultPricePkr > 0 ? b.adultPricePkr : Number.MAX_SAFE_INTEGER
        return priceA - priceB
      })
    } else if (sortBy === "most_seats") {
      sorted.sort((a, b) => b.seatsRemaining - a.seatsRemaining)
    }
    return sorted
  }, [tickets, categoryFilter, originFilter, airlineFilter, mealOnly, sortBy])

  const hasActiveFilters =
    categoryFilter !== "all" ||
    originFilter !== "ALL" ||
    airlineFilter !== "all" ||
    mealOnly ||
    sortBy !== "recommended"

  const resetFilters = () => {
    setCategoryFilter("all")
    setOriginFilter("ALL")
    setAirlineFilter("all")
    setMealOnly(false)
    setSortBy("recommended")
  }

  const waUrl = toWaMeUrl(
    agencyWhatsapp,
    "Assalam-o-Alaikum Al Ramlah Travels, please share today's confirmed group air ticket inventory and PKR seat fares."
  )

  const isCardsView = viewMode === "cards"
  const isMatrixView = viewMode === "matrix"

  return (
    <section
      aria-labelledby="tickets-explorer-heading"
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-1">
          <h2
            id="tickets-explorer-heading"
            className="font-display text-2xl font-bold text-primary sm:text-3xl"
          >
            Live Group Seat Inventory &amp; PKR Fare Blocks
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Filter confirmed Umrah return, Saudi Arabia, UAE, Gulf, and UK
            airline seat blocks by Pakistani departure airport and carrier.
          </p>
        </div>

        <span
          aria-live="polite"
          className="shrink-0 text-xs font-semibold text-muted-foreground tabular-nums"
        >
          Showing{" "}
          <span className="font-mono font-bold text-primary">
            {filteredTickets.length}
          </span>{" "}
          of{" "}
          <span className="font-mono font-bold text-foreground">
            {tickets.length}
          </span>{" "}
          {tickets.length === 1 ? "flight block" : "flight blocks"}
        </span>
      </div>

      {/* Filter & View Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5">
        {/* Row 1: Route Categories + Cards/Matrix Switcher */}
        <div className="flex flex-col gap-3 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter group air tickets by route category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {CATEGORY_FILTERS.map((cat) => {
              const isSelected = categoryFilter === cat.key
              const count = categoryCounts[cat.key]
              return (
                <button
                  key={cat.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setCategoryFilter(cat.key)}
                  className={
                    isSelected
                      ? "inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                      : "inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary/70 px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-gold-border hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  }
                >
                  <span>{cat.label}</span>
                  <span
                    className={
                      isSelected
                        ? "rounded-full bg-white/15 px-1.5 py-0.5 font-mono text-xs font-bold text-white tabular-nums"
                        : "rounded-full bg-background px-1.5 py-0.5 font-mono text-xs font-semibold text-muted-foreground tabular-nums"
                    }
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          <div
            role="group"
            aria-label="Choose group ticket display view"
            className="inline-flex self-start rounded-xl border border-border bg-secondary/70 p-1 lg:self-auto"
          >
            <button
              type="button"
              aria-pressed={isCardsView}
              onClick={() => setViewMode("cards")}
              className={
                isCardsView
                  ? "inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  : "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              }
            >
              <LayoutGrid className="size-3.5" aria-hidden="true" />
              <span>Flight Cards</span>
            </button>
            <button
              type="button"
              aria-pressed={isMatrixView}
              onClick={() => setViewMode("matrix")}
              className={
                isMatrixView
                  ? "inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  : "inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              }
            >
              <Table2 className="size-3.5" aria-hidden="true" />
              <span>Fare Matrix</span>
            </button>
          </div>
        </div>

        {/* Row 2: Origin Gateway Pills + Airline, Meal & Sort */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              Origin Airport:
            </span>
            <div
              role="group"
              aria-label="Filter group air tickets by Pakistani origin airport"
              className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-secondary/60 p-1"
            >
              <button
                type="button"
                aria-pressed={originFilter === "ALL"}
                onClick={() => setOriginFilter("ALL")}
                className={
                  originFilter === "ALL"
                    ? "inline-flex min-h-8 items-center rounded-lg bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                    : "inline-flex min-h-8 items-center rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                }
              >
                All Origins
              </button>
              {availableOrigins.map((code) => {
                const active = originFilter === code
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setOriginFilter(code)}
                    className={
                      active
                        ? "inline-flex min-h-8 items-center rounded-lg bg-primary px-2.5 py-1 font-mono text-xs font-semibold text-primary-foreground tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                        : "inline-flex min-h-8 items-center rounded-lg px-2.5 py-1 font-mono text-xs font-medium text-muted-foreground tabular-nums transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                    }
                  >
                    {code}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              aria-label="Filter by airline carrier"
              value={airlineFilter}
              onChange={(e) => setAirlineFilter(e.target.value)}
              className="min-h-10 rounded-xl border border-input bg-background px-3 py-1.5 text-xs font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <option value="all">All Airlines</option>
              {availableAirlines.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <button
              type="button"
              aria-pressed={mealOnly}
              onClick={() => setMealOnly((prev) => !prev)}
              className={
                mealOnly
                  ? "inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-primary bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                  : "inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-gold-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              }
            >
              <Utensils className="size-3.5" aria-hidden="true" />
              <span>Meal Included</span>
            </button>

            <select
              aria-label="Sort confirmed group tickets"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="min-h-10 rounded-xl border border-input bg-background px-3 py-1.5 text-xs font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <option value="recommended">Sort: Featured &amp; Upcoming</option>
              <option value="earliest">Sort: Earliest Flight</option>
              <option value="lowest_fare">Sort: Lowest Adult Fare</option>
              <option value="most_seats">Sort: Most Seats Open</option>
            </select>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Flight Block Cards Grid View */}
      <div
        hidden={viewMode !== "cards"}
        aria-hidden={viewMode !== "cards" ? true : undefined}
      >
        {filteredTickets.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {filteredTickets.map((ticket) => {
              const carrierName =
                ticket.airline?.name ?? ticket.airlineNameSnapshot
              const isSoldOut =
                ticket.seatsRemaining <= 0 || ticket.status === "sold_out"
              const isFillingFast =
                !isSoldOut &&
                (ticket.status === "filling_fast" || ticket.seatsRemaining <= 5)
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

              return (
                <article
                  key={ticket.id}
                  className="@container flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-colors hover:border-gold-border motion-reduce:transition-none"
                >
                  {/* Deep Haramain Emerald Specification Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-sidebar px-5 py-3.5 text-sidebar-foreground">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs font-semibold text-gold">
                        <Plane className="size-3.5" aria-hidden="true" />
                        <span>
                          {carrierName}
                          {ticket.airline?.iataCode
                            ? ` (${ticket.airline.iataCode})`
                            : ""}
                        </span>
                      </span>
                      <span className="font-mono text-xs font-semibold text-sidebar-foreground/85 tabular-nums">
                        {ticket.ticketCode}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-sidebar-accent px-2.5 py-0.5 text-xs font-medium text-sidebar-foreground">
                        {ticket.isRoundTrip ? "Round-Trip" : "One-Way"}
                      </span>
                      {isSoldOut ? (
                        <span className="rounded-full bg-status-danger-bg px-2.5 py-0.5 text-xs font-bold text-status-danger">
                          Sold Out
                        </span>
                      ) : isFillingFast ? (
                        <span className="rounded-full bg-status-warning-bg px-2.5 py-0.5 text-xs font-bold text-status-warning tabular-nums">
                          <span className="font-mono">
                            {ticket.seatsRemaining}
                          </span>{" "}
                          Seats Left
                        </span>
                      ) : (
                        <span className="rounded-full bg-status-success-bg px-2.5 py-0.5 text-xs font-bold text-status-success tabular-nums">
                          <span className="font-mono">
                            {ticket.seatsRemaining}
                          </span>{" "}
                          Seats Open
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col gap-4 p-5">
                    {/* Route Headline */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xl font-bold text-primary tabular-nums">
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
                          <span className="font-mono text-xl font-bold text-primary tabular-nums">
                            {ticket.destinationCode}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-foreground">
                          {ticket.sector}
                        </h3>
                      </div>

                      <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-gold-text">
                        {CATEGORY_BADGE_LABELS[ticket.category]}
                      </span>
                    </div>

                    {/* Outbound & Optional Return Flight Legs (Borderless recessed wells inside outer card) */}
                    <div
                      className={
                        ticket.isRoundTrip
                          ? "grid grid-cols-1 gap-2.5 @sm:grid-cols-2"
                          : "grid grid-cols-1 gap-2.5"
                      }
                    >
                      <div className="flex flex-col gap-1 rounded-xl bg-secondary/65 p-3.5 text-xs">
                        <span className="font-semibold text-gold-text">
                          Outbound Flight
                        </span>
                        <span className="font-mono text-sm font-bold text-primary tabular-nums">
                          {ticket.outboundFlightNumber}
                        </span>
                        <span className="font-mono text-foreground tabular-nums">
                          {formatFlightDate(ticket.outboundDate)}
                          {ticket.outboundTime ? ` at ${ticket.outboundTime}` : ""}
                        </span>
                      </div>

                      {ticket.isRoundTrip ? (
                        <div className="flex flex-col gap-1 rounded-xl bg-secondary/65 p-3.5 text-xs">
                          <span className="font-semibold text-gold-text">
                            Return Flight
                          </span>
                          <span className="font-mono text-sm font-bold text-primary tabular-nums">
                            {ticket.returnFlightNumber || "Return Leg"}
                          </span>
                          <span className="font-mono text-foreground tabular-nums">
                            {formatFlightDate(ticket.returnDate)}
                            {ticket.returnTime ? ` at ${ticket.returnTime}` : ""}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    {/* Baggage & Meal Indicators */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/70 px-2.5 py-1 font-medium text-foreground">
                        <Luggage
                          className="size-3.5 text-gold-text"
                          aria-hidden="true"
                        />
                        <span>
                          {ticket.baggageAllowance || "Standard Baggage"}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/70 px-2.5 py-1 font-medium text-foreground">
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

                    {/* 3-Column PKR Fare Strip */}
                    <div className="grid grid-cols-3 divide-x divide-border overflow-hidden rounded-xl bg-secondary/65 text-center">
                      <div className="flex flex-col gap-0.5 px-2.5 py-2.5">
                        <span className="text-xs font-medium text-muted-foreground">
                          Adult (12+ yrs)
                        </span>
                        <span className="font-mono text-xs font-bold text-primary tabular-nums sm:text-sm">
                          {adultRateText}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5 px-2.5 py-2.5">
                        <span className="text-xs font-medium text-muted-foreground">
                          Child (2–11 yrs)
                        </span>
                        <span className="font-mono text-xs font-bold text-foreground tabular-nums sm:text-sm">
                          {childRateText}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5 px-2.5 py-2.5">
                        <span className="text-xs font-medium text-muted-foreground">
                          Infant (&lt;2 yrs)
                        </span>
                        <span className="font-mono text-xs font-bold text-foreground tabular-nums sm:text-sm">
                          {infantRateText}
                        </span>
                      </div>
                    </div>

                    {/* Footer Price & Action */}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
                      <div className="flex flex-col">
                        <span className="text-xs text-muted-foreground">
                          Confirmed Adult Fare
                        </span>
                        <span className="font-mono text-lg font-bold text-primary tabular-nums">
                          {adultRateText}
                        </span>
                      </div>

                      <Button
                        type="button"
                        disabled={!canBook}
                        onClick={() => {
                          setSelectedTicket(ticket)
                          setModalOpen(true)
                        }}
                        className="min-h-10 gap-1.5 bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Ticket className="size-3.5" aria-hidden="true" />
                        <span>{isSoldOut ? "Sold Out" : "Reserve Seats"}</span>
                      </Button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-border bg-card p-7 shadow-xs sm:p-9 lg:flex-row lg:items-center">
            <div className="flex max-w-2xl flex-col gap-2">
              <ArabicText className="text-lg font-semibold text-gold-text">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </ArabicText>
              <h3 className="font-display text-xl font-bold text-primary sm:text-2xl">
                {tickets.length === 0
                  ? "New Confirmed Group Seat Blocks Updating Shortly"
                  : "No Group Tickets Match Your Selected Filters"}
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {tickets.length === 0
                  ? "Our Askari 10, Lahore Cantt ticketing desk is currently confirming fresh Umrah, KSA, UAE, Gulf, and UK seat allotments. Request bespoke fares via the Journey Builder or message our ticketing team on WhatsApp."
                  : "Clear one or more sector, airport, or airline filters to view all active seat blocks, or message our ticketing desk directly on WhatsApp."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {hasActiveFilters ? (
                <Button
                  type="button"
                  onClick={resetFilters}
                  className="min-h-11 bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 sm:text-sm"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  <span>Reset Filters</span>
                </Button>
              ) : null}
              <Link
                href="/?preset=flight_visa#journey-builder"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
              >
                <Compass className="size-4" aria-hidden="true" />
                <span>Request Custom Flight Quote</span>
              </Link>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-5 py-2.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none sm:text-sm"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>WhatsApp Ticketing Desk</span>
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Semantic Fare Matrix Table (Always in SSR DOM for crawlers & comparison) */}
      <div
        hidden={viewMode !== "matrix"}
        aria-hidden={viewMode !== "matrix" ? true : undefined}
      >
        <div
          tabIndex={0}
          className="overflow-x-auto rounded-2xl border border-border bg-card shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <table className="w-full min-w-[820px] border-collapse text-left text-xs sm:text-sm">
            <caption className="border-b border-border bg-secondary/65 px-4 py-3 text-left text-xs font-medium text-muted-foreground">
              Confirmed Group Airline Seat Blocks &amp; Published PKR Fares from
              Pakistan
            </caption>
            <thead className="border-b border-border bg-secondary text-primary">
              <tr>
                <th scope="col" className="px-4 py-3 font-bold">
                  Sector &amp; Carrier
                </th>
                <th scope="col" className="px-3.5 py-3 font-bold">
                  Outbound
                </th>
                <th scope="col" className="px-3.5 py-3 font-bold">
                  Return
                </th>
                <th scope="col" className="px-3.5 py-3 font-bold">
                  Baggage / Meal
                </th>
                <th scope="col" className="px-3.5 py-3 text-right font-bold">
                  Adult (PKR)
                </th>
                <th scope="col" className="px-3.5 py-3 text-right font-bold">
                  Child (PKR)
                </th>
                <th scope="col" className="px-3.5 py-3 text-right font-bold">
                  Seats Left
                </th>
                <th scope="col" className="px-4 py-3 text-right font-bold">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-foreground">
              {filteredTickets.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-6 text-center text-xs text-muted-foreground"
                  >
                    No active confirmed group ticket blocks match the current
                    filter.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((ticket) => {
                  const carrier =
                    ticket.airline?.name ?? ticket.airlineNameSnapshot
                  const isSoldOut =
                    ticket.seatsRemaining <= 0 || ticket.status === "sold_out"
                  const childFare =
                    ticket.childPricePkr > 0
                      ? ticket.childPricePkr
                      : ticket.adultPricePkr
                  return (
                    <tr
                      key={ticket.id}
                      className="transition-colors hover:bg-secondary/50 motion-reduce:transition-none"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <span className="block font-bold text-primary">
                          {ticket.originCode} to {ticket.destinationCode} (
                          {ticket.isRoundTrip ? "RT" : "OW"})
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {carrier} · {ticket.ticketCode}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5 align-top font-mono text-xs tabular-nums">
                        <span className="block font-semibold text-foreground">
                          {ticket.outboundFlightNumber}
                        </span>
                        <span className="text-muted-foreground">
                          {formatFlightDate(ticket.outboundDate)}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5 align-top text-xs tabular-nums">
                        {ticket.isRoundTrip && ticket.returnDate ? (
                          <>
                            <span className="block font-mono font-semibold text-foreground">
                              {ticket.returnFlightNumber || "Return Leg"}
                            </span>
                            <span className="font-mono text-muted-foreground">
                              {formatFlightDate(ticket.returnDate)}
                            </span>
                          </>
                        ) : (
                          <span className="text-muted-foreground">One-Way</span>
                        )}
                      </td>
                      <td className="px-3.5 py-3.5 align-top text-xs text-muted-foreground">
                        <span className="block text-foreground">
                          {ticket.baggageAllowance || "Standard Baggage"}
                        </span>
                        <span>
                          {ticket.mealIncluded ? "Meal Included" : "No Meal"}
                        </span>
                      </td>
                      <td className="px-3.5 py-3.5 text-right align-top font-mono font-bold text-primary tabular-nums">
                        {ticket.adultPricePkr > 0
                          ? formatPkr(ticket.adultPricePkr)
                          : "On Request"}
                      </td>
                      <td className="px-3.5 py-3.5 text-right align-top font-mono font-semibold tabular-nums">
                        {childFare > 0 ? formatPkr(childFare) : "On Request"}
                      </td>
                      <td className="px-3.5 py-3.5 text-right align-top text-xs font-semibold tabular-nums">
                        {isSoldOut ? (
                          <span className="text-status-danger">Sold Out</span>
                        ) : (
                          <span className="font-mono text-primary">
                            {ticket.seatsRemaining}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right align-top">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isSoldOut || ticket.adultPricePkr <= 0}
                          onClick={() => {
                            setSelectedTicket(ticket)
                            setModalOpen(true)
                          }}
                          className="bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Reserve
                        </Button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTicket ? (
        <LazyGroupTicketBookingModal
          key={selectedTicket.id}
          ticket={selectedTicket}
          agencyWhatsapp={agencyWhatsapp}
          open={modalOpen}
          onOpenChange={setModalOpen}
          hideTrigger
        />
      ) : null}
    </section>
  )
}
