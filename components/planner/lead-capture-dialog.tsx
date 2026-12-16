"use client"

import React, { useRef, useState } from "react"
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Loader2,
  AlertCircle,
  Search,
  ShieldCheck,
} from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  submitCustomApplication,
  type CustomApplicationResult,
} from "@/app/actions/applications"
import { trackPublicEvent } from "@/lib/observability/analytics-events"
import { readStoredAttribution } from "@/lib/seo/utm"
import { usePlanner, type PlannerSubmissionPayload } from "./planner-context"

interface LeadCaptureDialogProps {
  isOpen: boolean
  onClose: () => void
  payload: Omit<PlannerSubmissionPayload, "contact">
  isVisaOnly: boolean
  calculatedVisaTotalPkr?: number
}

export function LeadCaptureDialog({
  isOpen,
  onClose,
  payload,
  isVisaOnly,
}: LeadCaptureDialogProps) {
  const {
    contactDraft,
    updateContactDraft,
    clientSubmissionId,
    resetSubmissionSession,
    pillars,
    togglePillar,
    dates,
  } = usePlanner()

  const [honeypot, setHoneypot] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState<CustomApplicationResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [visaBrnConfirmed, setVisaBrnConfirmed] = useState(false)
  const inFlightRef = useRef(false)

  const requiresVisaBrnQualification =
    isVisaOnly ||
    payload.presetMode === "visa_only" ||
    (payload.includeVisa && !payload.includeHotels)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (inFlightRef.current || isLoading) return
    if (requiresVisaBrnQualification && !visaBrnConfirmed) {
      setError(
        "Please confirm qualifying residency/visa eligibility or a pre-arranged Nusuk-verified hotel BRN, or switch to Visa + Hotels."
      )
      return
    }
    inFlightRef.current = true
    setError(null)
    setFieldErrors({})
    setIsLoading(true)

    try {
      const fullPayload: PlannerSubmissionPayload = {
        ...payload,
        clientSubmissionId: payload.clientSubmissionId || clientSubmissionId,
        honeypot,
        attribution: readStoredAttribution(),
        contact: {
          customerName: contactDraft.customerName.trim(),
          customerPhone: contactDraft.customerPhone.trim(),
          customerWhatsapp: (contactDraft.sameAsPhone
            ? contactDraft.customerPhone
            : contactDraft.customerWhatsapp
          ).trim(),
          customerCity: contactDraft.customerCity.trim(),
          customerEmail: contactDraft.customerEmail.trim() || undefined,
          specialRequests: contactDraft.specialRequests.trim() || undefined,
        },
      }

      const res = await submitCustomApplication(fullPayload)
      if (res.success) {
        trackPublicEvent("custom_builder_submitted", {
          preset_mode: payload.presetMode,
          total_ksa_days: dates.totalKsaDays,
          adults: payload.passengers.adults,
          children: payload.passengers.children,
          infants: payload.passengers.infants,
          include_visa: payload.includeVisa,
          include_flights: payload.includeFlights,
          include_hotels: payload.includeHotels,
          include_transport: payload.includeTransport,
          include_ziyarat: payload.includeZiyarat,
        })
        setResult(res)
      } else {
        setError(res.error || "Failed to submit request. Please check inputs.")
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors)
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submission failed.")
    } finally {
      inFlightRef.current = false
      setIsLoading(false)
    }
  }

  const handleCopyRef = () => {
    if (result?.referenceNumber) {
      navigator.clipboard.writeText(result.referenceNumber)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleTrackStatus = () => {
    const refCode = result?.referenceNumber ?? ""
    onClose()
    const element = document.getElementById("track-status")
    if (element) {
      if (refCode && typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("alramlah:prefill-tracker", {
            detail: { referenceNumber: refCode },
          })
        )
      }
      element.scrollIntoView({ behavior: "smooth" })
      return
    }
    const targetUrl = refCode
      ? `/track?trackRef=${encodeURIComponent(refCode)}`
      : "/track"
    if (typeof window !== "undefined") {
      window.location.assign(targetUrl)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border border-border bg-card p-5 sm:max-w-md">
        {result?.success ? (
          <div className="flex flex-col items-center py-2 text-center">
            <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-status-success-bg text-status-success">
              <CheckCircle2 className="size-8" aria-hidden="true" />
            </div>

            <DialogTitle className="text-lg font-bold text-primary">
              Inquiry Dispatched Successfully!
            </DialogTitle>

            <DialogDescription className="mt-1 max-w-sm text-xs text-muted-foreground">
              Your customized pilgrimage inquiry has been registered in our
              quoting desk.
            </DialogDescription>

            {/* Reference Number Box */}
            <div className="mt-4 flex w-full flex-col items-center justify-center rounded-xl border border-gold-border/50 bg-secondary p-3.5">
              <span className="text-xs font-semibold text-gold-text">
                Official Reference Code
              </span>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-xl font-bold tracking-wider text-primary tabular-nums">
                  {result.referenceNumber}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleCopyRef}
                  title="Copy reference code"
                  aria-label="Copy reference code"
                  className="text-muted-foreground hover:bg-muted hover:text-primary"
                >
                  <Copy className="size-4" aria-hidden="true" />
                </Button>
              </div>
              {copied && (
                <span className="mt-0.5 text-xs font-semibold text-status-success">
                  Copied to clipboard!
                </span>
              )}
            </div>

            {/* Pricing note if visa only */}
            {result.isVisaOnly && result.calculatedVisaTotalPkr && (
              <div className="mt-3 w-full rounded-lg border border-border bg-secondary p-2.5 text-xs tabular-nums">
                <span className="text-muted-foreground">
                  Fixed Visa Total:{" "}
                </span>
                <strong className="text-sm font-bold text-primary tabular-nums">
                  PKR {result.calculatedVisaTotalPkr.toLocaleString()}
                </strong>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  ({result.totalKsaDays} Days in KSA,{" "}
                  {result.calculatedVisaTier?.replace("_", " ").toUpperCase()})
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-5 flex w-full flex-col gap-2">
              {result.whatsappUrl && (
                <Button
                  nativeButton={false}
                  render={
                    <a
                      href={result.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-wa-surface="custom_builder_modal_submitted"
                    />
                  }
                  className="h-auto w-full rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-primary-foreground hover:bg-primary-hover"
                >
                  <MessageCircle
                    className="size-4 text-gold"
                    aria-hidden="true"
                  />
                  <span>Send Itinerary to WhatsApp Concierge</span>
                  <ExternalLink
                    className="size-3 text-gold"
                    aria-hidden="true"
                  />
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={handleTrackStatus}
                className="h-auto w-full rounded-xl border-border bg-secondary px-4 py-2 text-xs font-semibold whitespace-nowrap text-foreground hover:bg-card"
              >
                <Search
                  className="size-3.5 text-gold-text"
                  aria-hidden="true"
                />
                <span>Track Application Status Live</span>
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setResult(null)
                  resetSubmissionSession()
                  onClose()
                }}
                className="mt-1 text-xs whitespace-nowrap text-muted-foreground hover:text-foreground"
              >
                Close and start another inquiry
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <DialogHeader className="mb-3">
              <DialogTitle className="text-base font-bold text-primary">
                {isVisaOnly
                  ? "Confirm Visa Inquiry"
                  : "Request Official Journey Quote"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Provide your contact details. Our pilgrimage consultants will
                prepare your personalized itinerary quote.
              </DialogDescription>
            </DialogHeader>

            {/* Hidden Anti-Spam Honeypot (T-055) */}
            <div aria-hidden="true" className="sr-only">
              <label htmlFor="dialog-lead-website">Website</label>
              <input
                id="dialog-lead-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {error && (
              <Alert
                role="alert"
                variant="destructive"
                className="mb-3 border-status-danger-border bg-status-danger-bg text-status-danger"
              >
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertDescription className="text-xs text-status-danger">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-3">
              {/* Full Name */}
              <Field
                data-invalid={
                  Boolean(fieldErrors["contact.customerName"]) || undefined
                }
                className="gap-1"
              >
                <FieldLabel
                  htmlFor="dialog-lead-full-name"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Lead Pilgrim Full Name *
                </FieldLabel>
                <Input
                  id="dialog-lead-full-name"
                  type="text"
                  required
                  aria-invalid={Boolean(fieldErrors["contact.customerName"])}
                  aria-describedby={
                    fieldErrors["contact.customerName"]
                      ? "dialog-err-name"
                      : undefined
                  }
                  placeholder="e.g. Muhammad Usman Farooq"
                  value={contactDraft.customerName}
                  onChange={(e) =>
                    updateContactDraft({ customerName: e.target.value })
                  }
                  className="h-9 border-border bg-secondary text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card md:text-xs"
                />
                {fieldErrors["contact.customerName"] && (
                  <FieldError id="dialog-err-name" className="text-xs">
                    {fieldErrors["contact.customerName"]}
                  </FieldError>
                )}
              </Field>

              {/* Phone & City */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Field
                  data-invalid={
                    Boolean(fieldErrors["contact.customerPhone"]) || undefined
                  }
                  className="gap-1"
                >
                  <FieldLabel
                    htmlFor="dialog-lead-phone"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Phone Number *
                  </FieldLabel>
                  <Input
                    id="dialog-lead-phone"
                    type="tel"
                    required
                    aria-invalid={Boolean(fieldErrors["contact.customerPhone"])}
                    aria-describedby={
                      fieldErrors["contact.customerPhone"]
                        ? "dialog-err-phone"
                        : undefined
                    }
                    placeholder="0327 4029701 or +44…"
                    value={contactDraft.customerPhone}
                    onChange={(e) =>
                      updateContactDraft({ customerPhone: e.target.value })
                    }
                    className="h-9 border-border bg-secondary text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card md:text-xs"
                  />
                  {fieldErrors["contact.customerPhone"] && (
                    <FieldError id="dialog-err-phone" className="text-xs">
                      {fieldErrors["contact.customerPhone"]}
                    </FieldError>
                  )}
                </Field>

                <Field
                  data-invalid={
                    Boolean(fieldErrors["contact.customerCity"]) || undefined
                  }
                  className="gap-1"
                >
                  <FieldLabel
                    htmlFor="dialog-lead-city"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    City of Residence *
                  </FieldLabel>
                  <Input
                    id="dialog-lead-city"
                    type="text"
                    required
                    aria-invalid={Boolean(fieldErrors["contact.customerCity"])}
                    aria-describedby={
                      fieldErrors["contact.customerCity"]
                        ? "dialog-err-city"
                        : undefined
                    }
                    placeholder="e.g. Lahore / London / Dubai"
                    value={contactDraft.customerCity}
                    onChange={(e) =>
                      updateContactDraft({
                        cityTouched: true,
                        customerCity: e.target.value,
                      })
                    }
                    className="h-9 border-border bg-secondary text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card md:text-xs"
                  />
                  {fieldErrors["contact.customerCity"] && (
                    <FieldError id="dialog-err-city" className="text-xs">
                      {fieldErrors["contact.customerCity"]}
                    </FieldError>
                  )}
                </Field>
              </div>

              {/* WhatsApp number if different */}
              <div className="flex items-center gap-2">
                <Checkbox
                  id="dialog-lead-same-whatsapp"
                  checked={contactDraft.sameAsPhone}
                  onCheckedChange={(checked) =>
                    updateContactDraft({ sameAsPhone: Boolean(checked) })
                  }
                />
                <FieldLabel
                  htmlFor="dialog-lead-same-whatsapp"
                  className="cursor-pointer text-xs text-muted-foreground"
                >
                  WhatsApp is same as phone number
                </FieldLabel>
              </div>

              {!contactDraft.sameAsPhone && (
                <Field
                  data-invalid={
                    Boolean(fieldErrors["contact.customerWhatsapp"]) ||
                    undefined
                  }
                  className="gap-1"
                >
                  <FieldLabel
                    htmlFor="dialog-lead-whatsapp"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    WhatsApp Number *
                  </FieldLabel>
                  <Input
                    id="dialog-lead-whatsapp"
                    type="tel"
                    required
                    aria-invalid={Boolean(
                      fieldErrors["contact.customerWhatsapp"]
                    )}
                    placeholder="0327 4029701 or +44…"
                    value={contactDraft.customerWhatsapp}
                    onChange={(e) =>
                      updateContactDraft({ customerWhatsapp: e.target.value })
                    }
                    className="h-9 border-border bg-secondary text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card md:text-xs"
                  />
                  {fieldErrors["contact.customerWhatsapp"] && (
                    <FieldError className="text-xs">
                      {fieldErrors["contact.customerWhatsapp"]}
                    </FieldError>
                  )}
                </Field>
              )}

              {/* Email Address (Optional) */}
              <Field
                data-invalid={
                  Boolean(fieldErrors["contact.customerEmail"]) || undefined
                }
                className="gap-1"
              >
                <FieldLabel
                  htmlFor="dialog-lead-email"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Email Address (Optional)
                </FieldLabel>
                <Input
                  id="dialog-lead-email"
                  type="email"
                  aria-invalid={Boolean(fieldErrors["contact.customerEmail"])}
                  placeholder="name@example.com"
                  value={contactDraft.customerEmail}
                  onChange={(e) =>
                    updateContactDraft({ customerEmail: e.target.value })
                  }
                  className="h-9 border-border bg-secondary text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card md:text-xs"
                />
                {fieldErrors["contact.customerEmail"] && (
                  <FieldError className="text-xs">
                    {fieldErrors["contact.customerEmail"]}
                  </FieldError>
                )}
              </Field>

              {/* Special Requests */}
              <Field
                data-invalid={
                  Boolean(fieldErrors["contact.specialRequests"]) || undefined
                }
                className="gap-1"
              >
                <FieldLabel
                  htmlFor="dialog-lead-special-requests"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Special Requests / Elderly Care / Hotel Floor Preferences
                </FieldLabel>
                <Textarea
                  id="dialog-lead-special-requests"
                  rows={2}
                  aria-invalid={Boolean(fieldErrors["contact.specialRequests"])}
                  placeholder="e.g. Traveling with elderly parents; wheelchair assistance requested."
                  value={contactDraft.specialRequests}
                  onChange={(e) =>
                    updateContactDraft({ specialRequests: e.target.value })
                  }
                  className="border-border bg-secondary text-xs font-medium text-foreground focus-visible:border-gold-border focus-visible:bg-card md:text-xs"
                />
              </Field>

              {/* Standalone Umrah Visa Nusuk BRN / Residency Qualification */}
              {requiresVisaBrnQualification && (
                <div className="rounded-xl border border-gold-border bg-secondary/75 p-3 text-xs">
                  <div className="flex items-start gap-2">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <div className="flex flex-1 flex-col gap-1.5">
                      <p className="leading-relaxed font-medium text-foreground">
                        Per Saudi Ministry of Hajj &amp; Umrah rules, standalone
                        Umrah e-Visa issuance requires qualifying residency/visa
                        eligibility (UK/US/EU/Schengen/GCC) or a pre-arranged
                        Nusuk-verified hotel BRN.
                      </p>
                      <div className="flex items-start gap-2">
                        <Checkbox
                          id="dialog-visa-brn-confirm"
                          checked={visaBrnConfirmed}
                          onCheckedChange={(checked) =>
                            setVisaBrnConfirmed(checked === true)
                          }
                          className="mt-0.5"
                        />
                        <FieldLabel
                          htmlFor="dialog-visa-brn-confirm"
                          className="cursor-pointer text-xs leading-snug font-semibold text-primary"
                        >
                          Confirm residency eligibility or pre-arranged Nusuk
                          hotel BRN.
                        </FieldLabel>
                      </div>
                      {!pillars.hotels && (
                        <div>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => {
                              onClose()
                              togglePillar("hotels", { goToAddedStep: true })
                            }}
                            className="border-gold-border bg-card font-semibold text-primary hover:bg-secondary"
                          >
                            Switch to Visa + Hotels
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="mt-4 border-t border-border bg-transparent px-0 pt-3 pb-0 sm:mx-0 sm:mb-0">
              <div className="flex w-full items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={isLoading}
                  size="sm"
                  className="text-xs"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={
                    isLoading ||
                    !contactDraft.customerName.trim() ||
                    !contactDraft.customerPhone.trim() ||
                    !contactDraft.customerCity.trim() ||
                    (requiresVisaBrnQualification && !visaBrnConfirmed)
                  }
                  size="sm"
                  className="bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
                >
                  {isLoading ? (
                    <>
                      <Loader2
                        className="mr-1.5 size-3.5 motion-safe:animate-spin"
                        aria-hidden="true"
                      />
                      <span>Submitting…</span>
                    </>
                  ) : isVisaOnly ? (
                    "Submit Visa Application"
                  ) : (
                    "Request Official Quote"
                  )}
                </Button>
              </div>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
