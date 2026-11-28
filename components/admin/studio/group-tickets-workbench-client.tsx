"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  Loader2,
  Luggage,
  Plane,
  Plus,
  Search,
  Trash2,
  Utensils,
  XCircle,
} from "lucide-react"
import {
  deleteGroupTicket,
  toggleGroupTicketActive,
  upsertGroupTicket,
} from "@/app/actions/groups"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

export interface GroupTicketRecord {
  id: string
  slug: string
  ticketCode: string
  category: "umrah" | "ksa_one_way" | "uae_one_way" | "gulf_other" | "uk_other"
  isRoundTrip: boolean
  departureCityId: string | null
  originCode: string
  destinationCode: string
  sector: string
  airlineId: string | null
  airlineNameSnapshot: string
  outboundFlightNumber: string
  outboundDate: string
  outboundTime: string | null
  returnFlightNumber: string | null
  returnDate: string | null
  returnTime: string | null
  baggageAllowance: string | null
  mealIncluded: boolean
  totalSeats: number
  bookedSeats: number
  status: "open" | "filling_fast" | "sold_out" | "closed"
  adultPricePkr: number
  childPricePkr: number
  infantPricePkr: number
  supplierId?: string | null
  vendorExternalRef?: string | null
  upstreamSource?: string | null
  netAdultPkr?: number | null
  netChildPkr?: number | null
  netInfantPkr?: number | null
  markupMode?: "fixed_pkr" | "percent" | null
  markupValue?: number | null
  lastSyncedAt?: Date | string | null
  isFeatured: boolean
  isActive: boolean
  sortOrder: number
  airline?: { id: string; name: string; iataCode: string } | null
  departureCity?: { id: string; cityName: string; airportCode: string } | null
  supplier?: {
    id: string
    name: string
    codePrefix: string
    vendorAdapter: string
  } | null
}

export interface GroupTicketsWorkbenchClientProps {
  initialTickets: GroupTicketRecord[]
  airlines: { id: string; name: string; iataCode: string }[]
  departureCities: { id: string; cityName: string; airportCode: string }[]
  todayPktIso: string
  isSuperAdmin?: boolean
}

const CATEGORY_LABELS: Record<GroupTicketRecord["category"], string> = {
  umrah: "Umrah Sectors",
  ksa_one_way: "KSA One-Way",
  uae_one_way: "UAE One-Way",
  gulf_other: "Gulf Sectors",
  uk_other: "UK & Other",
}

const STATUS_BADGE_MAP: Record<GroupTicketRecord["status"], string> = {
  open: "border-status-success-border bg-status-success-bg text-status-success",
  filling_fast:
    "border-status-warning-border bg-status-warning-bg text-status-warning",
  sold_out:
    "border-status-danger-border bg-status-danger-bg text-status-danger",
  closed: "border-border bg-secondary text-muted-foreground",
}

function addDaysToIso(isoDate: string, days: number): string {
  const parts = isoDate.split("-").map((p) => Number.parseInt(p, 10))
  const utc = new Date(
    Date.UTC(parts[0] || 2026, (parts[1] || 1) - 1, (parts[2] || 1) + days)
  )
  return [
    String(utc.getUTCFullYear()).padStart(4, "0"),
    String(utc.getUTCMonth() + 1).padStart(2, "0"),
    String(utc.getUTCDate()).padStart(2, "0"),
  ].join("-")
}

function GroupTicketFormBody({
  ticket,
  airlines,
  departureCities,
  todayPktIso,
  isSuperAdmin,
  onCancel,
  onSaved,
}: {
  ticket: GroupTicketRecord | null
  airlines: { id: string; name: string; iataCode: string }[]
  departureCities: { id: string; cityName: string; airportCode: string }[]
  todayPktIso: string
  isSuperAdmin: boolean
  onCancel: () => void
  onSaved: (savedTicket: GroupTicketRecord) => void
}) {
  const [ticketCode, setTicketCode] = React.useState(
    ticket?.ticketCode ?? `ART-TKT-${todayPktIso.replace(/-/g, "").slice(2, 6)}`
  )
  const [slug, setSlug] = React.useState(ticket?.slug ?? "")
  const [category, setCategory] = React.useState<GroupTicketRecord["category"]>(
    ticket?.category ?? "umrah"
  )
  const [isRoundTrip, setIsRoundTrip] = React.useState(
    ticket?.isRoundTrip ?? true
  )
  const [departureCityId, setDepartureCityId] = React.useState(
    ticket?.departureCityId ?? departureCities[0]?.id ?? ""
  )
  const [originCode, setOriginCode] = React.useState(
    ticket?.originCode ?? departureCities[0]?.airportCode ?? "LHE"
  )
  const [destinationCode, setDestinationCode] = React.useState(
    ticket?.destinationCode ?? "JED"
  )
  const [sector, setSector] = React.useState(
    ticket?.sector ?? "LHE-JED / JED-LHE"
  )
  const [airlineId, setAirlineId] = React.useState(
    ticket?.airlineId ?? airlines[0]?.id ?? ""
  )
  const [airlineNameSnapshot, setAirlineNameSnapshot] = React.useState(
    ticket?.airlineNameSnapshot ?? airlines[0]?.name ?? "Saudia Airlines"
  )
  const [outboundFlightNumber, setOutboundFlightNumber] = React.useState(
    ticket?.outboundFlightNumber ?? "SV-739"
  )
  const [outboundDate, setOutboundDate] = React.useState(
    ticket?.outboundDate ?? addDaysToIso(todayPktIso, 20)
  )
  const [outboundTime, setOutboundTime] = React.useState(
    ticket?.outboundTime ?? "04:15"
  )
  const [returnFlightNumber, setReturnFlightNumber] = React.useState(
    ticket?.returnFlightNumber ?? "SV-738"
  )
  const [returnDate, setReturnDate] = React.useState(
    ticket?.returnDate ?? addDaysToIso(todayPktIso, 34)
  )
  const [returnTime, setReturnTime] = React.useState(
    ticket?.returnTime ?? "18:20"
  )
  const [baggageAllowance, setBaggageAllowance] = React.useState(
    ticket?.baggageAllowance ?? "23 KG x 2 + 7 KG Cabin"
  )
  const [mealIncluded, setMealIncluded] = React.useState(
    ticket?.mealIncluded ?? true
  )
  const [totalSeats, setTotalSeats] = React.useState(ticket?.totalSeats ?? 30)
  const [bookedSeats, setBookedSeats] = React.useState(ticket?.bookedSeats ?? 0)
  const [status, setStatus] = React.useState<GroupTicketRecord["status"]>(
    ticket?.status ?? "open"
  )
  const [adultPricePkr, setAdultPricePkr] = React.useState(
    ticket?.adultPricePkr ?? 155000
  )
  const [childPricePkr, setChildPricePkr] = React.useState(
    ticket?.childPricePkr ?? 130000
  )
  const [infantPricePkr, setInfantPricePkr] = React.useState(
    ticket?.infantPricePkr ?? 38000
  )
  const [netAdultPkr, setNetAdultPkr] = React.useState<string>(
    ticket?.netAdultPkr ? String(ticket.netAdultPkr) : ""
  )
  const [isFeatured, setIsFeatured] = React.useState(
    ticket?.isFeatured ?? false
  )
  const [isActive, setIsActive] = React.useState(ticket?.isActive ?? true)
  const [sortOrder, setSortOrder] = React.useState(ticket?.sortOrder ?? 0)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)

    try {
      const parsedNetAdult =
        isSuperAdmin && netAdultPkr.trim()
          ? Math.max(0, Number.parseInt(netAdultPkr.trim(), 10) || 0)
          : undefined

      const res = await upsertGroupTicket({
        id: ticket?.id,
        slug: slug.trim() || undefined,
        ticketCode: ticketCode.trim().toUpperCase(),
        category,
        isRoundTrip,
        departureCityId: departureCityId || null,
        originCode: originCode.trim().toUpperCase(),
        destinationCode: destinationCode.trim().toUpperCase(),
        sector: sector.trim(),
        airlineId: airlineId || null,
        airlineNameSnapshot: airlineNameSnapshot.trim() || "Airline TBA",
        outboundFlightNumber: outboundFlightNumber.trim().toUpperCase(),
        outboundDate,
        outboundTime: outboundTime.trim() || null,
        returnFlightNumber: isRoundTrip
          ? returnFlightNumber.trim().toUpperCase() || null
          : null,
        returnDate: isRoundTrip ? returnDate || null : null,
        returnTime: isRoundTrip ? returnTime.trim() || null : null,
        baggageAllowance: baggageAllowance.trim() || null,
        mealIncluded,
        totalSeats: Math.max(1, totalSeats),
        bookedSeats: Math.max(0, bookedSeats),
        status,
        adultPricePkr: Math.max(1, adultPricePkr),
        childPricePkr: Math.max(0, childPricePkr),
        infantPricePkr: Math.max(0, infantPricePkr),
        ...(parsedNetAdult !== undefined
          ? { netAdultPkr: parsedNetAdult }
          : {}),
        isFeatured,
        isActive,
        sortOrder,
      })

      if (!res.success || !res.data) {
        setError(res.error || "Failed to save group ticket.")
        return
      }

      const selectedCity =
        departureCities.find((c) => c.id === res.data.departureCityId) ?? null
      const selectedAirline =
        airlines.find((a) => a.id === res.data.airlineId) ?? null

      onSaved({
        ...res.data,
        airline: selectedAirline,
        departureCity: selectedCity,
        supplier: ticket?.supplier ?? null,
      })
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to save group ticket."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle className="font-sans text-base font-bold text-foreground">
          {ticket
            ? `Edit Ticket ${ticket.ticketCode}`
            : "Add Group Ticket Block"}
        </DialogTitle>
        <DialogDescription className="text-xs text-muted-foreground">
          Manage confirmed airline seat blocks for Umrah, KSA one-way, UAE, or
          international group sectors.
        </DialogDescription>
      </DialogHeader>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-status-danger-border bg-status-danger-bg p-2.5 text-xs font-medium text-status-danger"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="gt-code" className="text-xs font-semibold">
            Ticket Code *
          </Label>
          <Input
            id="gt-code"
            value={ticketCode}
            onChange={(e) => setTicketCode(e.target.value.toUpperCase())}
            placeholder="ART-TKT-LHE-JED-01"
            className="h-8 font-mono text-xs font-bold"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-category" className="text-xs font-semibold">
            Sector Category
          </Label>
          <select
            id="gt-category"
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as GroupTicketRecord["category"])
            }
            className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <option value="umrah">Umrah Sectors</option>
            <option value="ksa_one_way">KSA One-Way</option>
            <option value="uae_one_way">UAE One-Way</option>
            <option value="gulf_other">Gulf Sectors</option>
            <option value="uk_other">UK &amp; Other</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-slug" className="text-xs font-semibold">
            Slug (optional)
          </Label>
          <Input
            id="gt-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase())}
            placeholder="auto-generated-from-code"
            className="h-8 font-mono text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="space-y-1">
          <Label htmlFor="gt-city" className="text-xs font-semibold">
            Gateway City
          </Label>
          <select
            id="gt-city"
            value={departureCityId}
            onChange={(e) => {
              const nextId = e.target.value
              setDepartureCityId(nextId)
              const matched = departureCities.find((c) => c.id === nextId)
              if (matched) {
                setOriginCode(matched.airportCode)
                setSector(
                  isRoundTrip
                    ? `${matched.airportCode}-${destinationCode} / ${destinationCode}-${matched.airportCode}`
                    : `${matched.airportCode}-${destinationCode}`
                )
              }
            }}
            className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <option value="">Custom Origin</option>
            {departureCities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.cityName} ({c.airportCode})
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-origin" className="text-xs font-semibold">
            Origin IATA *
          </Label>
          <Input
            id="gt-origin"
            value={originCode}
            onChange={(e) => setOriginCode(e.target.value.toUpperCase())}
            maxLength={8}
            className="h-8 font-mono text-xs"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-dest" className="text-xs font-semibold">
            Dest IATA *
          </Label>
          <Input
            id="gt-dest"
            value={destinationCode}
            onChange={(e) => setDestinationCode(e.target.value.toUpperCase())}
            maxLength={8}
            className="h-8 font-mono text-xs"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-sector" className="text-xs font-semibold">
            Sector Label *
          </Label>
          <Input
            id="gt-sector"
            value={sector}
            onChange={(e) => setSector(e.target.value.toUpperCase())}
            placeholder="LHE-JED / JED-LHE"
            className="h-8 font-mono text-xs"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="gt-airline" className="text-xs font-semibold">
            Airline Partner
          </Label>
          <select
            id="gt-airline"
            value={airlineId}
            onChange={(e) => {
              const nextId = e.target.value
              setAirlineId(nextId)
              const matched = airlines.find((a) => a.id === nextId)
              if (matched) setAirlineNameSnapshot(matched.name)
            }}
            className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <option value="">Custom / Snapshot Carrier</option>
            {airlines.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.iataCode})
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-airline-name" className="text-xs font-semibold">
            Display Airline Name *
          </Label>
          <Input
            id="gt-airline-name"
            value={airlineNameSnapshot}
            onChange={(e) => setAirlineNameSnapshot(e.target.value)}
            className="h-8 text-xs"
            required
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-secondary/50 px-3 py-2">
        <div className="flex items-center gap-2">
          <Switch
            id="gt-roundtrip"
            checked={isRoundTrip}
            onCheckedChange={setIsRoundTrip}
          />
          <Label
            htmlFor="gt-roundtrip"
            className="cursor-pointer text-xs font-semibold"
          >
            Round-Trip Sector
          </Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            id="gt-meal"
            checked={mealIncluded}
            onCheckedChange={setMealIncluded}
          />
          <Label
            htmlFor="gt-meal"
            className="cursor-pointer text-xs font-semibold"
          >
            Meal Included
          </Label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-lg bg-secondary/40 p-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="gt-out-flt" className="text-xs font-semibold">
            Outbound Flight *
          </Label>
          <Input
            id="gt-out-flt"
            value={outboundFlightNumber}
            onChange={(e) =>
              setOutboundFlightNumber(e.target.value.toUpperCase())
            }
            className="h-8 bg-card font-mono text-xs"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-out-date" className="text-xs font-semibold">
            Outbound Date *
          </Label>
          <Input
            id="gt-out-date"
            type="date"
            value={outboundDate}
            onChange={(e) => setOutboundDate(e.target.value)}
            className="h-8 bg-card font-mono text-xs"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-out-time" className="text-xs font-semibold">
            Departure Time
          </Label>
          <Input
            id="gt-out-time"
            value={outboundTime}
            onChange={(e) => setOutboundTime(e.target.value)}
            placeholder="04:15"
            className="h-8 bg-card font-mono text-xs"
          />
        </div>

        {isRoundTrip && (
          <>
            <div className="space-y-1">
              <Label htmlFor="gt-ret-flt" className="text-xs font-semibold">
                Return Flight
              </Label>
              <Input
                id="gt-ret-flt"
                value={returnFlightNumber}
                onChange={(e) =>
                  setReturnFlightNumber(e.target.value.toUpperCase())
                }
                className="h-8 bg-card font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gt-ret-date" className="text-xs font-semibold">
                Return Date
              </Label>
              <Input
                id="gt-ret-date"
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="h-8 bg-card font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="gt-ret-time" className="text-xs font-semibold">
                Return Time
              </Label>
              <Input
                id="gt-ret-time"
                value={returnTime}
                onChange={(e) => setReturnTime(e.target.value)}
                placeholder="18:20"
                className="h-8 bg-card font-mono text-xs"
              />
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="gt-baggage" className="text-xs font-semibold">
            Baggage Allowance
          </Label>
          <Input
            id="gt-baggage"
            value={baggageAllowance}
            onChange={(e) => setBaggageAllowance(e.target.value)}
            className="h-8 text-xs"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-total-seats" className="text-xs font-semibold">
            Total Seats *
          </Label>
          <Input
            id="gt-total-seats"
            type="number"
            min={Math.max(1, bookedSeats)}
            value={totalSeats}
            onChange={(e) =>
              setTotalSeats(
                Math.max(1, Number.parseInt(e.target.value, 10) || 1)
              )
            }
            className="h-8 font-mono text-xs tabular-nums"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-status" className="text-xs font-semibold">
            Status
          </Label>
          <select
            id="gt-status"
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as GroupTicketRecord["status"])
            }
            className="h-8 w-full rounded-lg border border-input bg-background px-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <option value="open">Open</option>
            <option value="filling_fast">Filling Fast</option>
            <option value="sold_out">Sold Out</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {ticket && (
        <div className="space-y-1">
          <Label htmlFor="gt-booked-seats" className="text-xs font-semibold">
            Booked Seats (Locked)
          </Label>
          <Input
            id="gt-booked-seats"
            type="number"
            readOnly
            value={bookedSeats}
            onChange={(e) => setBookedSeats(Number(e.target.value) || 0)}
            className="h-8 w-32 bg-secondary/60 font-mono text-xs tabular-nums"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-lg bg-secondary/50 p-3 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="gt-adult-pkr" className="text-xs font-semibold">
            Adult Retail (PKR) *
          </Label>
          <Input
            id="gt-adult-pkr"
            type="number"
            min={1}
            value={adultPricePkr}
            onChange={(e) =>
              setAdultPricePkr(
                Math.max(1, Number.parseInt(e.target.value, 10) || 1)
              )
            }
            className="h-8 bg-card font-mono text-xs font-bold tabular-nums"
            required
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-child-pkr" className="text-xs font-semibold">
            Child Retail (PKR)
          </Label>
          <Input
            id="gt-child-pkr"
            type="number"
            min={0}
            value={childPricePkr}
            onChange={(e) =>
              setChildPricePkr(
                Math.max(0, Number.parseInt(e.target.value, 10) || 0)
              )
            }
            className="h-8 bg-card font-mono text-xs tabular-nums"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="gt-infant-pkr" className="text-xs font-semibold">
            Infant Retail (PKR)
          </Label>
          <Input
            id="gt-infant-pkr"
            type="number"
            min={0}
            value={infantPricePkr}
            onChange={(e) =>
              setInfantPricePkr(
                Math.max(0, Number.parseInt(e.target.value, 10) || 0)
              )
            }
            className="h-8 bg-card font-mono text-xs tabular-nums"
          />
        </div>
      </div>

      {isSuperAdmin && (
        <div className="space-y-1 rounded-lg border border-dashed border-gold-border bg-accent/30 p-3">
          <Label htmlFor="gt-net-adult" className="text-xs font-semibold">
            Super Admin · Vendor Net Adult Cost (PKR, optional)
          </Label>
          <Input
            id="gt-net-adult"
            type="number"
            min={0}
            value={netAdultPkr}
            onChange={(e) => setNetAdultPkr(e.target.value)}
            placeholder="e.g. 148000"
            className="h-8 bg-card font-mono text-xs tabular-nums"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch
              id="gt-active"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
            <Label htmlFor="gt-active" className="cursor-pointer text-xs">
              Active on Website
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="gt-featured"
              checked={isFeatured}
              onCheckedChange={setIsFeatured}
            />
            <Label htmlFor="gt-featured" className="cursor-pointer text-xs">
              Featured
            </Label>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Label htmlFor="gt-sort" className="text-xs">
            Sort:
          </Label>
          <Input
            id="gt-sort"
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
            className="h-8 w-16 font-mono text-xs tabular-nums"
          />
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={saving}
          onClick={onCancel}
          className="cursor-pointer text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={saving}
          className="cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {saving && (
            <Loader2
              className="size-3.5 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          )}
          <span>{ticket ? "Save Ticket Changes" : "Publish Group Ticket"}</span>
        </Button>
      </DialogFooter>
    </form>
  )
}

export function GroupTicketsWorkbenchClient({
  initialTickets,
  airlines,
  departureCities,
  todayPktIso,
  isSuperAdmin = false,
}: GroupTicketsWorkbenchClientProps) {
  const router = useRouter()
  const [tickets, setTickets] =
    React.useState<GroupTicketRecord[]>(initialTickets)
  const [prevInitial, setPrevInitial] = React.useState(initialTickets)
  if (prevInitial !== initialTickets) {
    setPrevInitial(initialTickets)
    setTickets(initialTickets)
  }

  const [searchQuery, setSearchQuery] = React.useState("")
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all")
  const [statusFilter, setStatusFilter] = React.useState<string>("all")
  const [notice, setNotice] = React.useState<{
    type: "success" | "info" | "error"
    text: string
  } | null>(null)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editingTicket, setEditingTicket] =
    React.useState<GroupTicketRecord | null>(null)
  const [dialogSession, setDialogSession] = React.useState(0)
  const [deleteTarget, setDeleteTarget] =
    React.useState<GroupTicketRecord | null>(null)
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const metrics = React.useMemo(() => {
    let openCount = 0
    let seatsAvailable = 0
    let roundTripCount = 0
    for (const t of tickets) {
      if (t.isActive && (t.status === "open" || t.status === "filling_fast")) {
        openCount += 1
        seatsAvailable += Math.max(0, t.totalSeats - t.bookedSeats)
      }
      if (t.isRoundTrip) roundTripCount += 1
    }
    return {
      total: tickets.length,
      openCount,
      seatsAvailable,
      roundTripCount,
    }
  }, [tickets])

  const filteredTickets = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return tickets.filter((t) => {
      if (categoryFilter !== "all" && t.category !== categoryFilter)
        return false
      if (statusFilter !== "all" && t.status !== statusFilter) return false
      if (!q) return true
      return (
        t.ticketCode.toLowerCase().includes(q) ||
        t.sector.toLowerCase().includes(q) ||
        t.originCode.toLowerCase().includes(q) ||
        t.destinationCode.toLowerCase().includes(q) ||
        t.airlineNameSnapshot.toLowerCase().includes(q) ||
        t.outboundFlightNumber.toLowerCase().includes(q)
      )
    })
  }, [tickets, searchQuery, categoryFilter, statusFilter])

  async function handleToggleActive(t: GroupTicketRecord) {
    setBusyId(`toggle-${t.id}`)
    const next = !t.isActive
    try {
      const res = await toggleGroupTicketActive(t.id, next)
      if (!res.success) {
        setNotice({
          type: "error",
          text: res.error || "Failed to toggle ticket.",
        })
        return
      }
      setTickets((prev) =>
        prev.map((item) =>
          item.id === t.id ? { ...item, isActive: next } : item
        )
      )
      setNotice({
        type: "info",
        text: `Group ticket ${t.ticketCode} is now ${next ? "Active" : "Hidden"}.`,
      })
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  async function executeDelete() {
    if (!deleteTarget) return
    const target = deleteTarget
    setBusyId(`del-${target.id}`)
    try {
      const res = await deleteGroupTicket(target.id)
      if (res.softDeleted) {
        setTickets((prev) =>
          prev.map((item) =>
            item.id === target.id
              ? { ...item, isActive: false, status: "closed" }
              : item
          )
        )
        setNotice({ type: "info", text: res.error })
        setDeleteTarget(null)
        router.refresh()
        return
      }
      if (!res.success) {
        setNotice({
          type: "error",
          text: res.error || "Failed to delete ticket.",
        })
        setDeleteTarget(null)
        return
      }
      setTickets((prev) => prev.filter((item) => item.id !== target.id))
      setNotice({
        type: "success",
        text: `Deleted group ticket ${target.ticketCode}.`,
      })
      setDeleteTarget(null)
      router.refresh()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium",
            notice.type === "error"
              ? "border-status-danger-border bg-status-danger-bg text-status-danger"
              : notice.type === "info"
                ? "border-status-info-border bg-status-info-bg text-status-info"
                : "border-status-success-border bg-status-success-bg text-status-success"
          )}
        >
          <div className="flex items-center gap-2">
            {notice.type === "error" ? (
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            Ticket Blocks
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-foreground tabular-nums">
            {metrics.total}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            Active &amp; Bookable
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-status-success tabular-nums">
            {metrics.openCount}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            Available Seats
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-primary tabular-nums">
            {metrics.seatsAvailable}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            Round-Trip / One-Way
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-foreground tabular-nums">
            {metrics.roundTripCount} / {metrics.total - metrics.roundTripCount}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ticket code, sector, airline, flight #…"
              aria-label="Search group tickets"
              className="h-9 pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by ticket status"
              className="h-9 cursor-pointer rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="filling_fast">Filling Fast</option>
              <option value="sold_out">Sold Out</option>
              <option value="closed">Closed</option>
            </select>

            <Button
              type="button"
              size="sm"
              onClick={() => {
                setEditingTicket(null)
                setDialogSession((n) => n + 1)
                setDialogOpen(true)
              }}
              className="h-9 cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Plus className="size-3.5 text-gold" aria-hidden="true" />
              <span>Add Group Ticket</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
          {(
            [
              { key: "all", label: "All Categories" },
              { key: "umrah", label: "Umrah Sectors" },
              { key: "ksa_one_way", label: "KSA One-Way" },
              { key: "uae_one_way", label: "UAE One-Way" },
              { key: "gulf_other", label: "Gulf Sectors" },
              { key: "uk_other", label: "UK & Other" },
            ] as const
          ).map((cat) => {
            const active = categoryFilter === cat.key
            return (
              <button
                key={cat.key}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoryFilter(cat.key)}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                  active
                    ? "bg-primary font-semibold text-primary-foreground"
                    : "bg-secondary text-foreground hover:bg-accent"
                )}
              >
                {cat.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Table */}
      {filteredTickets.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <Plane className="size-8 text-gold-text" aria-hidden="true" />
          <p className="text-sm font-bold text-foreground">
            No group tickets match your filter
          </p>
          <p className="text-xs text-muted-foreground">
            Add a manual group airline seat block or publish synced blocks from
            Vendor Sync Inbox.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          className="overflow-x-auto rounded-xl border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-secondary/60 text-xs font-semibold text-muted-foreground">
                <th className="px-3.5 py-3">Code &amp; Sector</th>
                <th className="px-3.5 py-3">Flight &amp; Dates</th>
                <th className="px-3.5 py-3">Inclusions</th>
                <th className="px-3.5 py-3">Retail Tariff (PKR)</th>
                <th className="px-3.5 py-3">Seats</th>
                <th className="px-3.5 py-3">Status</th>
                <th className="px-3.5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filteredTickets.map((t) => {
                const remaining = Math.max(0, t.totalSeats - t.bookedSeats)
                return (
                  <tr
                    key={t.id}
                    className={cn(
                      "transition-colors hover:bg-secondary/25 motion-reduce:transition-none",
                      !t.isActive && "opacity-60"
                    )}
                  >
                    <td className="px-3.5 py-3 align-middle">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-foreground tabular-nums">
                            {t.ticketCode}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {CATEGORY_LABELS[t.category]}
                          </Badge>
                        </div>
                        <span className="font-semibold text-primary">
                          {t.sector} ({t.isRoundTrip ? "Round Trip" : "One Way"}
                          )
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {t.airlineNameSnapshot}
                          {t.supplier ? ` · ${t.supplier.codePrefix}` : ""}
                        </span>
                      </div>
                    </td>

                    <td className="px-3.5 py-3 align-middle">
                      <div className="flex flex-col gap-0.5 font-mono text-[11px]">
                        <span className="font-bold text-foreground">
                          {t.outboundFlightNumber} · {t.outboundDate}
                          {t.outboundTime ? ` (${t.outboundTime})` : ""}
                        </span>
                        {t.isRoundTrip && t.returnFlightNumber && (
                          <span className="text-muted-foreground">
                            {t.returnFlightNumber} · {t.returnDate ?? "TBD"}
                            {t.returnTime ? ` (${t.returnTime})` : ""}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3.5 py-3 align-middle">
                      <div className="flex flex-col gap-1 text-[11px] text-muted-foreground">
                        {t.baggageAllowance && (
                          <span className="inline-flex items-center gap-1">
                            <Luggage className="size-3" aria-hidden="true" />
                            <span>{t.baggageAllowance}</span>
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Utensils className="size-3" aria-hidden="true" />
                          <span>
                            {t.mealIncluded ? "Meal Included" : "No Meal"}
                          </span>
                        </span>
                      </div>
                    </td>

                    <td className="px-3.5 py-3 align-middle">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-bold text-primary">
                          Adt: PKR{" "}
                          <span className="font-mono tabular-nums">
                            {t.adultPricePkr.toLocaleString("en-PK")}
                          </span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Chd:{" "}
                          {t.childPricePkr > 0 ? (
                            <>
                              PKR{" "}
                              <span className="font-mono tabular-nums">
                                {t.childPricePkr.toLocaleString("en-PK")}
                              </span>
                            </>
                          ) : (
                            "Adult Rate"
                          )}{" "}
                          · Inf: PKR{" "}
                          <span className="font-mono tabular-nums">
                            {t.infantPricePkr.toLocaleString("en-PK")}
                          </span>
                        </span>
                        {isSuperAdmin && t.netAdultPkr ? (
                          <span className="text-[10px] font-semibold text-gold-text">
                            Net Adt: PKR{" "}
                            <span className="font-mono tabular-nums">
                              {t.netAdultPkr.toLocaleString("en-PK")}
                            </span>
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-3.5 py-3 align-middle font-mono tabular-nums">
                      <span className="font-bold text-foreground">
                        {remaining}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        / {t.totalSeats}
                      </span>
                    </td>

                    <td className="px-3.5 py-3 align-middle">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px] font-semibold capitalize",
                          STATUS_BADGE_MAP[t.status]
                        )}
                      >
                        {t.status.replace("_", " ")}
                      </Badge>
                    </td>

                    <td className="px-3.5 py-3 text-right align-middle">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          size="xs"
                          variant="ghost"
                          disabled={busyId === `toggle-${t.id}`}
                          onClick={() => handleToggleActive(t)}
                          className="cursor-pointer gap-1 text-[11px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {t.isActive ? (
                            <>
                              <CheckCircle2
                                className="size-3 text-status-success"
                                aria-hidden="true"
                              />
                              <span className="text-status-success">
                                Active
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle
                                className="size-3 text-muted-foreground"
                                aria-hidden="true"
                              />
                              <span>Hidden</span>
                            </>
                          )}
                        </Button>

                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Edit ticket ${t.ticketCode}`}
                          onClick={() => {
                            setEditingTicket(t)
                            setDialogSession((n) => n + 1)
                            setDialogOpen(true)
                          }}
                          className="cursor-pointer text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <Edit2 className="size-3.5" aria-hidden="true" />
                        </Button>

                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Delete ticket ${t.ticketCode}`}
                          onClick={() => setDeleteTarget(t)}
                          className="cursor-pointer text-status-danger hover:bg-status-danger-bg hover:text-status-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <GroupTicketFormBody
            key={`${editingTicket?.id ?? "new"}-${dialogSession}`}
            ticket={editingTicket}
            airlines={airlines}
            departureCities={departureCities}
            todayPktIso={todayPktIso}
            isSuperAdmin={isSuperAdmin}
            onCancel={() => setDialogOpen(false)}
            onSaved={(saved) => {
              setTickets((prev) => {
                const exists = prev.some((item) => item.id === saved.id)
                if (exists) {
                  return prev.map((item) =>
                    item.id === saved.id ? saved : item
                  )
                }
                return [saved, ...prev]
              })
              setDialogOpen(false)
              setNotice({
                type: "success",
                text: `Saved group ticket ${saved.ticketCode} (${saved.sector}).`,
              })
              router.refresh()
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-status-danger">
              Delete Group Ticket
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {deleteTarget
                ? `Delete group ticket "${deleteTarget.ticketCode}" (${deleteTarget.sector})? Tickets linked to existing bookings are deactivated and closed safely instead.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={Boolean(busyId)}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={Boolean(busyId)}
              onClick={executeDelete}
              className="cursor-pointer gap-1.5 text-xs font-semibold"
            >
              {busyId?.startsWith("del-") && (
                <Loader2
                  className="size-3.5 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              <span>Confirm Delete</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
