"use client"

import * as React from "react"
import { useMemo, useState } from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Luggage,
  MessageCircle,
  Plane,
  Search,
  Utensils,
} from "lucide-react"
import { submitGroupTicketApplication } from "@/app/actions/applications"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { DEFAULT_COMPANY_INFO } from "@/lib/company-info"
import type { PublicGroupTicketDto } from "@/lib/seo/public-queries"
import { readStoredAttribution } from "@/lib/seo/utm"

export interface GroupTicketBookingModalProps {
  ticket: PublicGroupTicketDto
  trigger?: React.ReactNode
  agencyWhatsapp?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  hideTrigger?: boolean
}

function createSubmissionKey(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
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

export function GroupTicketBookingModal({
  ticket,
  trigger,
  agencyWhatsapp = DEFAULT_COMPANY_INFO.primaryWhatsapp,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  hideTrigger = false,
}: GroupTicketBookingModalProps): React.ReactElement {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen)
      }
      controlledOnOpenChange?.(nextOpen)
    },
    [controlledOnOpenChange, isControlled]
  )

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submissionKey, setSubmissionKey] = useState(() =>
    createSubmissionKey("tkt")
  )
  const [honeypot, setHoneypot] = useState("")
  const [copiedRef, setCopiedRef] = useState(false)
  const [successResult, setSuccessResult] = useState<{
    referenceNumber: string
    estimatedTotalPkr: number
    whatsappLink?: string
  } | null>(null)

  const [adults, setAdults] = useState<number>(1)
  const [children, setChildren] = useState<number>(0)
  const [infants, setInfants] = useState<number>(0)

  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [customerWhatsapp, setCustomerWhatsapp] = useState("")
  const [customerCity, setCustomerCity] = useState("Lahore")
  const [customerEmail, setCustomerEmail] = useState("")
  const [specialRequests, setSpecialRequests] = useState("")

  const carrierName = ticket.airline?.name ?? ticket.airlineNameSnapshot
  const remainingSeats = Math.max(0, ticket.seatsRemaining)
  const partySeatCount = adults + children
  const totalPassports = adults + children + infants
  const isSoldOut = remainingSeats <= 0 || ticket.status === "sold_out"
  const isOverCapacity = partySeatCount > remainingSeats

  const adultFare = ticket.adultPricePkr > 0 ? ticket.adultPricePkr : 0
  const effectiveChildFare =
    ticket.childPricePkr > 0 ? ticket.childPricePkr : adultFare
  const effectiveInfantFare =
    ticket.infantPricePkr > 0 ? ticket.infantPricePkr : 0

  const isPriceAvailable = adultFare > 0
  const estimatedTotal = useMemo(() => {
    if (!isPriceAvailable) return 0
    return (
      adults * adultFare +
      children * effectiveChildFare +
      infants * effectiveInfantFare
    )
  }, [
    adults,
    children,
    infants,
    adultFare,
    effectiveChildFare,
    effectiveInfantFare,
    isPriceAvailable,
  ])

  function syncPhoneToWhatsapp(nextPhone: string) {
    setCustomerPhone(nextPhone)
    if (!customerWhatsapp || customerWhatsapp === customerPhone) {
      setCustomerWhatsapp(nextPhone)
    }
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {}
    if (customerName.trim().length < 2) {
      errors.customerName = "Please enter the lead passenger name."
    }
    if (customerCity.trim().length < 2) {
      errors.customerCity = "Please enter your city of residence."
    }
    if (customerPhone.trim().replace(/\D/g, "").length < 9) {
      errors.customerPhone = "Please enter a valid mobile or landline number."
    }
    if (customerWhatsapp.trim().replace(/\D/g, "").length < 9) {
      errors.customerWhatsapp =
        "Please enter a valid WhatsApp number for PNR & ticket confirmation."
    }
    if (
      customerEmail.trim().length > 0 &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
    ) {
      errors.customerEmail = "Please enter a valid email address or leave blank."
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (loading || isSoldOut || isOverCapacity || !isPriceAvailable) {
      return
    }
    setError(null)
    if (!validateForm()) {
      return
    }

    setLoading(true)
    try {
      const res = await submitGroupTicketApplication({
        groupTicketId: ticket.id,
        passengers: { adults, children, infants },
        contact: {
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerWhatsapp: (customerWhatsapp || customerPhone).trim(),
          customerCity: customerCity.trim(),
          customerEmail: customerEmail.trim() || undefined,
          specialRequests: specialRequests.trim() || undefined,
        },
        clientSubmissionId: submissionKey,
        honeypot,
        attribution: readStoredAttribution(),
      })

      if (!res.success || !res.referenceNumber) {
        setError(
          res.error ||
            "Unable to hold flight seats right now. Please verify passenger details or contact our ticketing desk."
        )
        return
      }

      setSuccessResult({
        referenceNumber: res.referenceNumber,
        estimatedTotalPkr: res.estimatedTotalPkr ?? estimatedTotal,
        whatsappLink: res.whatsappLink,
      })
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to submit group ticket reservation. Please try again."
      )
    } finally {
      setLoading(false)
    }
  }

  function handleResetAndClose() {
    setSuccessResult(null)
    setError(null)
    setFieldErrors({})
    setCopiedRef(false)
    setSubmissionKey(createSubmissionKey("tkt"))
    setOpen(false)
  }

  async function handleCopyReference(referenceNumber: string) {
    try {
      await navigator.clipboard.writeText(referenceNumber)
      setCopiedRef(true)
      setTimeout(() => setCopiedRef(false), 2200)
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  const fallbackWhatsappUrl = toWaMeUrl(
    agencyWhatsapp,
    successResult
      ? `Assalam-o-Alaikum Al Ramlah Travels, my Group Ticket seat hold reference is ${successResult.referenceNumber} for ${ticket.ticketCode} (${ticket.originCode} to ${ticket.destinationCode}, ${adults} Adult${adults > 1 ? "s" : ""}, ${children} Child, ${infants} Infant). Please confirm PNR issuance.`
      : `Assalam-o-Alaikum Al Ramlah Travels, please confirm availability on group ticket ${ticket.ticketCode} (${ticket.originCode} to ${ticket.destinationCode}).`
  )
  const finalWhatsappUrl = successResult?.whatsappLink || fallbackWhatsappUrl

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (!nextOpen) {
          setError(null)
          setFieldErrors({})
          setCopiedRef(false)
        }
      }}
    >
      {!hideTrigger ? (
        <DialogTrigger
          render={
            trigger && React.isValidElement(trigger) ? (
              trigger
            ) : (
              <Button
                type="button"
                disabled={isSoldOut || !isPriceAvailable}
                className="min-h-10 bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90"
              >
                {isSoldOut ? "Sold Out" : "Reserve Flight Seats"}
              </Button>
            )
          }
        />
      ) : null}

      <DialogContent className="max-h-[92vh] overflow-y-auto overscroll-contain sm:max-w-xl">
        {successResult ? (
          <div className="flex flex-col gap-5 py-2">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-status-success-bg text-status-success">
                <CheckCircle2 className="size-8" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <DialogTitle className="font-display text-2xl font-bold text-primary">
                  Flight Seat Hold Confirmed
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  Our Askari 10 ticketing desk has locked your soft seat hold for{" "}
                  <strong className="text-foreground">
                    {ticket.ticketCode}
                  </strong>{" "}
                  ({ticket.originCode} to {ticket.destinationCode}).
                </DialogDescription>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl bg-secondary/75 p-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <span className="font-semibold text-muted-foreground">
                  Booking Reference
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-background px-3 py-1 font-mono text-sm font-bold text-primary tabular-nums">
                    {successResult.referenceNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyReference(successResult.referenceNumber)
                    }
                    aria-label="Copy booking reference number"
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-background px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    {copiedRef ? (
                      <Check className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedRef ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Carrier &amp; Sector</span>
                <span className="font-semibold text-foreground">
                  {carrierName} ({ticket.originCode} to {ticket.destinationCode})
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  Outbound Departure
                </span>
                <span className="font-semibold text-foreground tabular-nums">
                  <span className="font-mono">{ticket.outboundFlightNumber}</span>{" "}
                  on{" "}
                  <span className="font-mono">
                    {formatFlightDate(ticket.outboundDate)}
                  </span>
                  {ticket.outboundTime ? (
                    <>
                      {" "}
                      at <span className="font-mono">{ticket.outboundTime}</span>
                    </>
                  ) : null}
                </span>
              </div>

              {ticket.isRoundTrip && ticket.returnDate ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Return Flight</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    <span className="font-mono">
                      {ticket.returnFlightNumber || "Return Leg"}
                    </span>{" "}
                    on{" "}
                    <span className="font-mono">
                      {formatFlightDate(ticket.returnDate)}
                    </span>
                    {ticket.returnTime ? (
                      <>
                        {" "}
                        at <span className="font-mono">{ticket.returnTime}</span>
                      </>
                    ) : null}
                  </span>
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Passenger Summary</span>
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {partySeatCount} Seat{partySeatCount === 1 ? "" : "s"} (
                  {adults}A, {children}C{infants > 0 ? `, ${infants}I` : ""})
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="font-semibold text-foreground">
                  Estimated Payable Total (PKR)
                </span>
                <span className="font-mono text-base font-bold text-primary tabular-nums">
                  {formatPkr(successResult.estimatedTotalPkr)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              {finalWhatsappUrl ? (
                <a
                  href={finalWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:text-sm"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  <span>Confirm PNR on WhatsApp</span>
                </a>
              ) : null}

              <Link
                href={`/?trackRef=${encodeURIComponent(successResult.referenceNumber)}#track-status`}
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-secondary px-4 py-2.5 text-xs font-semibold text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:text-sm"
              >
                <Search className="size-4" aria-hidden="true" />
                <span>Track Booking Status</span>
              </Link>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleResetAndClose}
                className="w-full sm:w-auto"
              >
                Close
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="border-gold-border bg-secondary font-mono text-xs font-bold text-gold-text"
                >
                  {ticket.ticketCode}
                </Badge>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {ticket.isRoundTrip ? "Round-Trip Block" : "One-Way Block"}
                </span>
              </div>
              <DialogTitle className="font-display text-xl font-bold text-primary">
                Reserve Group Air Seats: {ticket.originCode} to{" "}
                {ticket.destinationCode}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {carrierName}
                {ticket.airline?.iataCode
                  ? ` (${ticket.airline.iataCode})`
                  : ""}{" "}
                · Outbound {ticket.outboundFlightNumber} on{" "}
                {formatFlightDate(ticket.outboundDate)} ·{" "}
                <span className="font-mono font-semibold text-primary tabular-nums">
                  {remainingSeats}
                </span>{" "}
                seats available.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Accessible Honeypot */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor={`gt-website-${ticket.id}`}>Website</label>
                <input
                  id={`gt-website-${ticket.id}`}
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-status-danger-border bg-status-danger-bg p-3 text-xs font-medium text-status-danger"
                >
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              ) : null}

              {/* Flight Leg Specification Well */}
              <div className="flex flex-col gap-2.5 rounded-xl bg-secondary/70 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                    <Plane className="size-3.5" aria-hidden="true" />
                    <span>
                      {ticket.outboundFlightNumber}:{" "}
                      {formatFlightDate(ticket.outboundDate)}
                      {ticket.outboundTime ? ` (${ticket.outboundTime})` : ""}
                    </span>
                  </span>
                  {ticket.isRoundTrip && ticket.returnDate ? (
                    <span className="font-semibold text-foreground tabular-nums">
                      Return{" "}
                      {ticket.returnFlightNumber ? (
                        <span className="font-mono">
                          {ticket.returnFlightNumber}
                        </span>
                      ) : null}
                      :{" "}
                      <span className="font-mono">
                        {formatFlightDate(ticket.returnDate)}
                      </span>
                      {ticket.returnTime ? (
                        <>
                          {" "}
                          (
                          <span className="font-mono">{ticket.returnTime}</span>
                          )
                        </>
                      ) : null}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Luggage className="size-3.5 text-gold-text" aria-hidden="true" />
                    <span>
                      {ticket.baggageAllowance || "Standard Airline Baggage"}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Utensils className="size-3.5 text-gold-text" aria-hidden="true" />
                    <span>
                      {ticket.mealIncluded
                        ? "In-Flight Meal Included"
                        : "No Meal Included"}
                    </span>
                  </span>
                </div>
              </div>

              {/* Passenger Seat Counts */}
              <div className="flex flex-col gap-2.5 rounded-xl bg-secondary/55 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-muted-foreground tabular-nums">
                  <span>Passenger Seats</span>
                  <span>
                    Seats Required: {partySeatCount} of {remainingSeats} open ·
                    Travelers: {totalPassports}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor={`gt-adults-${ticket.id}`}
                      className="text-xs font-semibold"
                    >
                      Adults (12+ yrs)
                    </Label>
                    <Input
                      id={`gt-adults-${ticket.id}`}
                      type="number"
                      min={1}
                      max={30}
                      value={adults}
                      onChange={(e) => {
                        const nextAdults = Math.max(
                          1,
                          Math.min(30, Number(e.target.value) || 1)
                        )
                        setAdults(nextAdults)
                        if (infants > nextAdults) {
                          setInfants(nextAdults)
                        }
                      }}
                      required
                    />
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {adultFare > 0 ? formatPkr(adultFare) : "On Request"}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor={`gt-children-${ticket.id}`}
                      className="text-xs font-semibold"
                    >
                      Children (2 to 11 yrs)
                    </Label>
                    <Input
                      id={`gt-children-${ticket.id}`}
                      type="number"
                      min={0}
                      max={20}
                      value={children}
                      onChange={(e) =>
                        setChildren(
                          Math.max(0, Math.min(20, Number(e.target.value) || 0))
                        )
                      }
                    />
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {effectiveChildFare > 0
                        ? formatPkr(effectiveChildFare)
                        : "On Request"}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label
                      htmlFor={`gt-infants-${ticket.id}`}
                      className="text-xs font-semibold"
                    >
                      Infants (&lt;2 yrs)
                    </Label>
                    <Input
                      id={`gt-infants-${ticket.id}`}
                      type="number"
                      min={0}
                      max={Math.min(10, adults)}
                      value={infants}
                      onChange={(e) =>
                        setInfants(
                          Math.max(
                            0,
                            Math.min(10, adults, Number(e.target.value) || 0)
                          )
                        )
                      }
                    />
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {effectiveInfantFare > 0
                        ? formatPkr(effectiveInfantFare)
                        : "Included / TBA"}
                    </span>
                  </div>
                </div>

                {isOverCapacity ? (
                  <div
                    role="alert"
                    className="flex items-center gap-1.5 rounded-lg border border-status-danger-border bg-status-danger-bg p-2.5 text-xs font-medium text-status-danger"
                  >
                    <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                    <span>
                      Requested {partySeatCount} seat
                      {partySeatCount === 1 ? "" : "s"} exceeds the{" "}
                      {remainingSeats} remaining on this block (infants travel
                      on lap with 0 seats).
                    </span>
                  </div>
                ) : null}
              </div>

              {/* Lead Traveler Contact Fields */}
              <FieldGroup className="gap-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field data-invalid={Boolean(fieldErrors.customerName)}>
                    <FieldLabel htmlFor={`gt-name-${ticket.id}`}>
                      Lead Traveler Name *
                    </FieldLabel>
                    <Input
                      id={`gt-name-${ticket.id}`}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Muhammad Usman"
                      aria-invalid={Boolean(fieldErrors.customerName)}
                      required
                    />
                    {fieldErrors.customerName ? (
                      <FieldError>{fieldErrors.customerName}</FieldError>
                    ) : null}
                  </Field>

                  <Field data-invalid={Boolean(fieldErrors.customerCity)}>
                    <FieldLabel htmlFor={`gt-city-${ticket.id}`}>
                      City of Residence *
                    </FieldLabel>
                    <Input
                      id={`gt-city-${ticket.id}`}
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      placeholder="e.g. Lahore / Karachi"
                      aria-invalid={Boolean(fieldErrors.customerCity)}
                      required
                    />
                    {fieldErrors.customerCity ? (
                      <FieldError>{fieldErrors.customerCity}</FieldError>
                    ) : null}
                  </Field>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field data-invalid={Boolean(fieldErrors.customerPhone)}>
                    <FieldLabel htmlFor={`gt-phone-${ticket.id}`}>
                      Phone Number *
                    </FieldLabel>
                    <Input
                      id={`gt-phone-${ticket.id}`}
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => syncPhoneToWhatsapp(e.target.value)}
                      placeholder="0327 4029701"
                      aria-invalid={Boolean(fieldErrors.customerPhone)}
                      required
                    />
                    {fieldErrors.customerPhone ? (
                      <FieldError>{fieldErrors.customerPhone}</FieldError>
                    ) : null}
                  </Field>

                  <Field data-invalid={Boolean(fieldErrors.customerWhatsapp)}>
                    <FieldLabel htmlFor={`gt-wa-${ticket.id}`}>
                      WhatsApp Number *
                    </FieldLabel>
                    <Input
                      id={`gt-wa-${ticket.id}`}
                      type="tel"
                      value={customerWhatsapp}
                      onChange={(e) => setCustomerWhatsapp(e.target.value)}
                      placeholder="0327 4029701"
                      aria-invalid={Boolean(fieldErrors.customerWhatsapp)}
                      required
                    />
                    {fieldErrors.customerWhatsapp ? (
                      <FieldError>{fieldErrors.customerWhatsapp}</FieldError>
                    ) : null}
                  </Field>
                </div>

                <Field data-invalid={Boolean(fieldErrors.customerEmail)}>
                  <FieldLabel htmlFor={`gt-email-${ticket.id}`}>
                    Email Address (Optional)
                  </FieldLabel>
                  <Input
                    id={`gt-email-${ticket.id}`}
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="traveler@example.com"
                    aria-invalid={Boolean(fieldErrors.customerEmail)}
                  />
                  {fieldErrors.customerEmail ? (
                    <FieldError>{fieldErrors.customerEmail}</FieldError>
                  ) : null}
                </Field>

                <Field>
                  <FieldLabel htmlFor={`gt-notes-${ticket.id}`}>
                    Special Requests (Passport Notes, Wheelchair, Family PNR)
                  </FieldLabel>
                  <Textarea
                    id={`gt-notes-${ticket.id}`}
                    rows={2}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Seat grouping, wheelchair assistance, or pairing with a Land-Only Umrah package..."
                  />
                </Field>
              </FieldGroup>

              {/* Live Estimated Fare Summary */}
              <div className="flex flex-col justify-between gap-2 rounded-xl border border-gold-border bg-accent/45 p-3.5 text-xs sm:flex-row sm:items-center">
                <div className="flex flex-col gap-0.5">
                  <span className="text-muted-foreground tabular-nums">
                    {isPriceAvailable
                      ? `${adults} Adult × ${formatPkr(adultFare)}${
                          children > 0
                            ? ` + ${children} Child × ${formatPkr(effectiveChildFare)}`
                            : ""
                        }${
                          infants > 0 && effectiveInfantFare > 0
                            ? ` + ${infants} Infant × ${formatPkr(effectiveInfantFare)}`
                            : ""
                        }`
                      : "Fare quoted by Askari 10 ticketing desk upon review:"}
                  </span>
                  <span className="font-mono text-base font-bold text-primary tabular-nums">
                    {isPriceAvailable ? formatPkr(estimatedTotal) : "On Request"}
                  </span>
                </div>
                <Badge
                  variant="outline"
                  className="self-start border-gold-border bg-card text-xs font-semibold text-foreground sm:self-auto"
                >
                  Live Soft Seat Hold
                </Badge>
              </div>

              <DialogFooter className="pt-2">
                <DialogClose
                  render={
                    <Button
                      variant="outline"
                      type="button"
                      className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    />
                  }
                >
                  Cancel
                </DialogClose>
                <Button
                  type="submit"
                  disabled={
                    loading || isSoldOut || isOverCapacity || !isPriceAvailable
                  }
                  className="gap-2 bg-primary whitespace-nowrap text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2
                      className="size-4 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : (
                    <ArrowRight className="size-4" aria-hidden="true" />
                  )}
                  <span>Confirm Seat Hold</span>
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
