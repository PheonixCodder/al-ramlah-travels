"use client"

import * as React from "react"
import { Suspense, useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { AnimatePresence, motion } from "motion/react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"
import {
  AlertCircle,
  Building,
  Car,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileUp,
  FolderCheck,
  Gift,
  MessageCircle,
  Plane,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react"
import {
  lookupApplicationStatus,
  respondToApplicationQuoteAction,
  type StatusLookupResult,
} from "@/app/actions/applications"
import { trackPublicEvent } from "@/lib/observability/analytics-events"
import { HARAMAIN_EASE } from "@/components/motion"
import { useSafeQueryClient } from "@/components/providers/query-provider"
import { formatPkr, toWaMeUrl } from "@/components/public/public-utils"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  ResponsiveDataCell,
  ResponsiveDataTable,
  ResponsiveTableBody,
  ResponsiveTableHead,
  ResponsiveTableHeader,
  ResponsiveTableRow,
} from "@/components/public/responsive-data-table"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { DEFAULT_COMPANY_INFO } from "@/lib/company-info"
import {
  formatDisplayDate,
  formatPktTimestampDisplayDate,
} from "@/lib/domain/date-formatters"
import { formatCitySequence } from "@/lib/domain"
import { cn } from "@/lib/utils"

export interface StatusTrackerProps {
  agencyWhatsapp?: string
  surfaceClassName?: string
  variant?: "section" | "standalone"
}

export function sanitizeTrackRefParam(raw: string | null | undefined): string {
  if (!raw) return ""
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
  if (!cleaned.startsWith("ART-")) return ""
  return cleaned.slice(0, 32)
}

function StatusTrackerUrlHydrator({
  onPrefillRef,
  scrollOnPrefill = true,
}: {
  onPrefillRef: (refCode: string) => void
  scrollOnPrefill?: boolean
}): null {
  const searchParams = useSearchParams()
  const trackRefRaw = searchParams.get("trackRef") || searchParams.get("ref")

  useEffect(() => {
    const cleanRef = sanitizeTrackRefParam(trackRefRaw)
    if (!cleanRef) return
    onPrefillRef(cleanRef)
    if (scrollOnPrefill && typeof document !== "undefined") {
      document
        .getElementById("track-status")
        ?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }, [onPrefillRef, scrollOnPrefill, trackRefRaw])

  return null
}

function StatusActionIcon({
  loading,
  mode,
}: {
  loading: boolean
  mode: "search" | "check"
}) {
  if (loading) {
    return (
      <Spinner
        data-icon="inline-start"
        className="text-gold motion-reduce:animate-none"
        aria-hidden="true"
      />
    )
  }
  return mode === "search" ? (
    <Search data-icon="inline-start" className="text-gold" aria-hidden="true" />
  ) : (
    <CheckCircle2
      data-icon="inline-start"
      className="text-gold"
      aria-hidden="true"
    />
  )
}

const lookupFormSchema = z.object({
  referenceNumber: z
    .string()
    .trim()
    .min(8, "Enter your ART reference code (e.g. ART-20261114-…).")
    .max(32, "Reference code is too long."),
  customerPhone: z
    .string()
    .trim()
    .min(7, "Enter the matching registered phone or WhatsApp number.")
    .max(32, "Phone number is too long."),
})

type LookupFormValues = z.infer<typeof lookupFormSchema>

const revisionFormSchema = z.object({
  revisionNotes: z
    .string()
    .trim()
    .min(5, "Please describe the changes you want (at least 5 characters).")
    .max(1000, "Revision notes must be 1,000 characters or fewer."),
})

type RevisionFormValues = z.infer<typeof revisionFormSchema>

export function StatusTracker({
  agencyWhatsapp: propWhatsapp,
  surfaceClassName = "bg-surface",
  variant = "section",
}: StatusTrackerProps = {}) {
  const queryClient = useSafeQueryClient()
  const [lookupError, setLookupError] = useState<string | null>(null)
  const [lookupData, setLookupData] = useState<StatusLookupResult | null>(null)

  const [showRevisionForm, setShowRevisionForm] = useState(false)
  const [decisionMessage, setDecisionMessage] = useState<string | null>(null)
  const [decisionError, setDecisionError] = useState<string | null>(null)

  const lookupForm = useForm<LookupFormValues>({
    resolver: zodResolver(lookupFormSchema),
    defaultValues: {
      referenceNumber: "",
      customerPhone: "",
    },
  })

  const revisionForm = useForm<RevisionFormValues>({
    resolver: zodResolver(revisionFormSchema),
    defaultValues: {
      revisionNotes: "",
    },
  })

  const handlePrefillRef = useCallback(
    (refCode: string) => {
      const current = lookupForm.getValues("referenceNumber")
      if (current.trim().length === 0) {
        lookupForm.setValue("referenceNumber", refCode)
      }
    },
    [lookupForm]
  )

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ referenceNumber?: string }>
      const clean = sanitizeTrackRefParam(custom.detail?.referenceNumber)
      if (clean) {
        lookupForm.setValue("referenceNumber", clean)
      }
    }
    window.addEventListener("alramlah:prefill-tracker", handler)
    return () => window.removeEventListener("alramlah:prefill-tracker", handler)
  }, [lookupForm])

  const lookupMutation = useMutation(
    {
      mutationFn: async (values: LookupFormValues) =>
        lookupApplicationStatus({
          referenceNumber: values.referenceNumber.trim(),
          customerPhone: values.customerPhone.trim(),
        }),
      onSuccess: (res) => {
        if (res.success && res.application) {
          trackPublicEvent("booking_status_tracked", {
            found: true,
            application_status: res.application.status,
            source: res.application.source,
          })
          setLookupError(null)
          setLookupData(res)
          revisionForm.reset({
            revisionNotes: res.application.revisionNotesCustomer ?? "",
          })
          return
        }
        trackPublicEvent("booking_status_tracked", {
          found: false,
        })
        const msg =
          res.error ||
          "Unable to verify inquiry with the provided reference number and phone number."
        setLookupError(msg)
        setLookupData(null)
        toast.add({
          title: "Verification Failed",
          description: msg,
          type: "error",
        })
      },
      onError: (err) => {
        const msg = err instanceof Error ? err.message : "Lookup failed."
        setLookupError(msg)
        setLookupData(null)
        toast.add({
          title: "Lookup Error",
          description: msg,
          type: "error",
        })
      },
    },
    queryClient
  )

  const onLookupSubmit = lookupForm.handleSubmit((values) => {
    if (lookupMutation.isPending) return
    setLookupError(null)
    setDecisionMessage(null)
    setDecisionError(null)
    setShowRevisionForm(false)
    lookupMutation.mutate(values)
  })

  const decisionMutation = useMutation(
    {
      mutationFn: async (input: {
        decision: "accept" | "request_revision"
        revisionNotes?: string
      }) => {
        if (!lookupData?.application) {
          throw new Error("No active application loaded.")
        }
        const activePhone = lookupForm.getValues("customerPhone").trim()
        const displayedGrandTotal =
          lookupData.quote?.grandTotalPkr ??
          lookupData.application.latestQuote?.grandTotalPkr
        const res = await respondToApplicationQuoteAction({
          referenceNumber: lookupData.application.referenceNumber,
          customerPhone: activePhone,
          decision: input.decision,
          expectedAgreedTotalPkr:
            input.decision === "accept" &&
            typeof displayedGrandTotal === "number" &&
            displayedGrandTotal > 0
              ? displayedGrandTotal
              : undefined,
          revisionNotes:
            input.decision === "request_revision"
              ? input.revisionNotes?.trim()
              : undefined,
        })
        return {
          res,
          decision: input.decision,
          notes: input.revisionNotes?.trim(),
          referenceNumber: lookupData.application.referenceNumber,
          activePhone,
        }
      },
      onSuccess: async ({
        res,
        decision,
        notes,
        referenceNumber,
        activePhone,
      }) => {
        if (!res.success) {
          const msg = res.error || "Unable to record your quotation response."
          setDecisionError(msg)
          toast.add({
            title: "Response Not Recorded",
            description: msg,
            type: "error",
          })
          return
        }

        const nextStatus =
          res.status ??
          (decision === "accept" ? "quoted" : "revision_requested")
        const nextQuoteAccepted =
          decision === "accept"
            ? Boolean(res.quoteAcceptedByCustomer ?? true)
            : false

        setLookupData((prev) => {
          if (!prev?.application) return prev
          return {
            ...prev,
            application: {
              ...prev.application,
              status: nextStatus,
              quoteAcceptedByCustomer: nextQuoteAccepted,
              revisionNotesCustomer:
                decision === "request_revision"
                  ? (notes ?? null)
                  : prev.application.revisionNotesCustomer,
              voucherUrl:
                res.voucherUrl !== undefined
                  ? res.voucherUrl
                  : prev.application.voucherUrl,
              voucherGateState:
                res.voucherGateState ?? prev.application.voucherGateState,
            },
          }
        })

        setDecisionError(null)
        setShowRevisionForm(false)

        if (decision === "accept") {
          const isFullyApproved = nextStatus === "approved"
          const msg =
            isFullyApproved && res.voucherGateState === "unlocked"
              ? "Alhamdulillah. Your quotation is approved and your QR-signed Travel Confirmation Voucher is ready below."
              : "Alhamdulillah. Your quotation confirmation has been recorded. Please share your deposit transfer receipt with our Concierge on WhatsApp to lock your seats and unlock passport uploads."
          setDecisionMessage(msg)
          toast.add({
            title: isFullyApproved
              ? "Quotation Approved"
              : "Quotation Confirmed",
            description:
              isFullyApproved && res.voucherGateState === "unlocked"
                ? "Signed Travel Confirmation Voucher unlocked."
                : "Share deposit receipt with Concierge to lock seats & unlock passport upload.",
            type: "success",
          })
          if (res.voucherGateState === "unlocked") {
            try {
              const refreshed = await lookupApplicationStatus({
                referenceNumber,
                customerPhone: activePhone,
              })
              if (refreshed.success && refreshed.application) {
                setLookupData(refreshed)
              }
            } catch {
              // Non-fatal refresh for document checklist summary
            }
          }
        } else {
          const msg =
            "Your revision request has been routed to our Senior Quoting Director. We will notify you as soon as your updated worksheet is ready."
          setDecisionMessage(msg)
          toast.add({
            title: "Revision Requested",
            description: "Senior Quoting Director notified with your notes.",
            type: "success",
          })
        }
      },
      onError: (err) => {
        const msg =
          err instanceof Error
            ? err.message
            : "Unable to record your quotation response."
        setDecisionError(msg)
        toast.add({
          title: "Submission Error",
          description: msg,
          type: "error",
        })
      },
    },
    queryClient
  )

  const onRevisionSubmit = revisionForm.handleSubmit((values) => {
    if (decisionMutation.isPending) return
    decisionMutation.mutate({
      decision: "request_revision",
      revisionNotes: values.revisionNotes,
    })
  })

  const app = lookupData?.application
  const quote = lookupData?.quote ?? app?.latestQuote ?? null
  const agencyWhatsapp =
    lookupData?.agencyWhatsapp ??
    propWhatsapp ??
    DEFAULT_COMPANY_INFO.primaryWhatsapp

  const trackSubmitLabel = lookupMutation.isPending
    ? "Verifying inquiry…"
    : "Track Application Status"

  const isStandalone = variant === "standalone"

  const trackerCard = (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card p-6 shadow-xs",
        isStandalone ? "sm:p-8" : "sm:p-7"
      )}
    >
      {/* Authoritative 2-Column Horizontal Dossier Lookup Bar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
        <div className="flex flex-col gap-2.5 lg:col-span-5">
          {isStandalone ? (
            <h2 className="text-lg font-bold tracking-tight text-primary sm:text-xl">
              Lookup Reference &amp; Phone
            </h2>
          ) : (
            <h2 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-foreground sm:text-3xl">
              Track Your Inquiry &amp; Approve Quotation
            </h2>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Enter your official Reference Code (
            <span className="font-mono font-medium text-foreground">
              ART-20261114-…
            </span>
            ) and registered phone number to verify live status, approve
            quotations online, or open your signed voucher.
          </p>
          <div className="pt-0.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-primary">
              <ShieldCheck
                className="size-3.5 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>Verified E.164 Phone Match</span>
            </span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={onLookupSubmit}
            className="flex flex-col gap-3.5"
            noValidate
          >
            <FieldGroup className="gap-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Controller
                  name="referenceNumber"
                  control={lookupForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel
                        htmlFor="tracker-ref"
                        className="text-xs font-semibold text-primary"
                      >
                        Reference Code *
                      </FieldLabel>
                      <Input
                        {...field}
                        id="tracker-ref"
                        type="text"
                        required
                        placeholder="e.g. ART-20261114-K9P4M2X7Q8"
                        onChange={(e) =>
                          field.onChange(e.target.value.toUpperCase())
                        }
                        aria-invalid={
                          fieldState.invalid || Boolean(lookupError)
                        }
                        aria-describedby={
                          lookupError ? "tracker-lookup-error" : undefined
                        }
                        className="h-11 rounded-xl bg-background px-3.5 font-mono text-sm font-medium text-foreground tabular-nums placeholder:text-xs focus-visible:border-ring focus-visible:bg-card focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:placeholder:text-sm"
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />

                <Controller
                  name="customerPhone"
                  control={lookupForm.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel
                        htmlFor="tracker-phone"
                        className="text-xs font-semibold text-primary"
                      >
                        Matching Phone / WhatsApp *
                      </FieldLabel>
                      <Input
                        {...field}
                        id="tracker-phone"
                        type="tel"
                        required
                        placeholder="0327 4029701 / +44 7911…"
                        aria-invalid={
                          fieldState.invalid || Boolean(lookupError)
                        }
                        aria-describedby={
                          lookupError ? "tracker-lookup-error" : undefined
                        }
                        className="h-11 rounded-xl bg-background px-3.5 font-mono text-sm font-medium text-foreground tabular-nums placeholder:text-xs focus-visible:border-ring focus-visible:bg-card focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:placeholder:text-sm"
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              </div>

              <AnimatePresence initial={false}>
                {lookupError && (
                  <motion.div
                    key="tracker-error"
                    id="tracker-lookup-error"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: HARAMAIN_EASE }}
                  >
                    <Alert
                      role="alert"
                      variant="destructive"
                      className="border-destructive/30 bg-destructive/10 text-destructive"
                    >
                      <AlertCircle aria-hidden="true" />
                      <AlertTitle>Unable to Verify Inquiry</AlertTitle>
                      <AlertDescription className="text-destructive/90">
                        {lookupError}
                      </AlertDescription>
                    </Alert>
                  </motion.div>
                )}
              </AnimatePresence>

              <Button
                type="submit"
                disabled={lookupMutation.isPending}
                className="min-h-11 w-full rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-xs hover:bg-primary/90 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                <StatusActionIcon
                  loading={lookupMutation.isPending}
                  mode="search"
                />
                <span>{trackSubmitLabel}</span>
              </Button>
            </FieldGroup>
          </form>
        </div>
      </div>

      {/* ================= ANIMATED DOSSIER REVEAL ================= */}
      <AnimatePresence initial={false}>
        {app && (
          <motion.div
            key={app.referenceNumber}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: HARAMAIN_EASE }}
            className="mt-7 border-t border-border pt-6"
          >
            {/* Header details */}
            <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-lg font-bold text-primary tabular-nums">
                    {app.referenceNumber}
                  </span>
                  <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-semibold text-gold-text capitalize">
                    {app.presetMode.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Registered to{" "}
                  <strong className="text-foreground">
                    {app.customerName}
                  </strong>{" "}
                  ({app.customerCity}), submitted on{" "}
                  <span className="tabular-nums">
                    {formatPktTimestampDisplayDate(app.createdAt)}
                  </span>
                </p>
              </div>

              {/* Status Badge */}
              <div className="self-start sm:self-auto">
                {(app.status === "pending_quote" || app.status === "new") && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-border bg-accent px-3 py-1 text-xs font-bold text-gold-text">
                    <Clock
                      className="size-3.5 animate-pulse text-gold-text motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                    Pending Quoting Desk Review
                  </span>
                )}
                {app.status === "quoted" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-secondary px-3 py-1 text-xs font-bold text-primary">
                    <Sparkles
                      className="size-3.5 text-gold-text"
                      aria-hidden="true"
                    />
                    {app.quoteAcceptedByCustomer
                      ? "Quotation Confirmed — Awaiting Deposit"
                      : "Official Quotation Ready"}
                  </span>
                )}
                {app.status === "revision_requested" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-border bg-accent px-3 py-1 text-xs font-bold text-gold-text">
                    <RotateCcw
                      className="size-3.5 text-gold-text"
                      aria-hidden="true"
                    />
                    Revision Requested
                  </span>
                )}
                {app.status === "approved" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-status-success-border bg-status-success-bg px-3 py-1 text-xs font-bold text-status-success">
                    <CheckCircle2
                      className="size-3.5 text-status-success"
                      aria-hidden="true"
                    />
                    Application Approved
                  </span>
                )}
                {app.status === "rejected" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1 text-xs font-bold text-destructive">
                    <XCircle
                      className="size-3.5 text-destructive"
                      aria-hidden="true"
                    />
                    Inquiry Closed
                  </span>
                )}
                {app.status === "cancelled" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-bold text-muted-foreground">
                    Withdrawn by Pilgrim
                  </span>
                )}
              </div>
            </div>

            {/* Lifecycle Stepper */}
            <div className="mb-6">
              <span className="mb-2.5 block text-xs font-semibold text-gold-text">
                Inquiry Lifecycle Progress
              </span>

              {app.status === "rejected" ? (
                <Alert
                  role="alert"
                  variant="destructive"
                  className="border-destructive/30 bg-destructive/10 text-destructive"
                >
                  <XCircle aria-hidden="true" />
                  <AlertTitle>
                    Inquiry Closed: Reservation Unable to Proceed
                  </AlertTitle>
                  <AlertDescription className="text-destructive/90">
                    This inquiry could not be confirmed due to seat or allotment
                    expiry or consular constraints. Please contact our support
                    team via WhatsApp for alternative departure dates.
                  </AlertDescription>
                </Alert>
              ) : app.status === "cancelled" ? (
                <Alert className="border-border bg-muted">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Application Withdrawn by Pilgrim</AlertTitle>
                  <AlertDescription>
                    This inquiry was cancelled at the applicant&apos;s request.
                    You can build a new customized journey or request a group
                    package seat anytime.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  <div
                    className={cn(
                      "flex flex-col items-center rounded-xl border p-3 text-center transition-colors motion-reduce:transition-none",
                      app.status === "pending_quote" || app.status === "new"
                        ? "border-gold bg-accent/60 ring-1 ring-gold"
                        : "border-status-success-border bg-status-success-bg/70"
                    )}
                  >
                    <span className="mb-1 flex size-7 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground tabular-nums">
                      1
                    </span>
                    <span className="text-xs font-bold text-primary">
                      Received
                    </span>
                    <span className="text-xs text-muted-foreground">
                      In Quoting Desk
                    </span>
                  </div>

                  <div
                    className={cn(
                      "flex flex-col items-center rounded-xl border p-3 text-center transition-colors motion-reduce:transition-none",
                      app.status === "quoted" ||
                        app.status === "revision_requested"
                        ? "border-primary bg-secondary ring-1 ring-primary"
                        : app.status === "approved"
                          ? "border-status-success-border bg-status-success-bg/70"
                          : "border-border bg-background opacity-60"
                    )}
                  >
                    <span
                      className={cn(
                        "mb-1 flex size-7 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums",
                        app.status === "quoted" ||
                          app.status === "revision_requested" ||
                          app.status === "approved"
                          ? "bg-primary text-primary-foreground"
                          : "bg-border text-muted-foreground"
                      )}
                    >
                      2
                    </span>
                    <span className="text-xs font-bold text-primary">
                      {app.status === "revision_requested"
                        ? "Revising Quote"
                        : app.quoteAcceptedByCustomer
                          ? "Confirmed"
                          : "Quoted"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {app.quoteAcceptedByCustomer && app.status === "quoted"
                        ? "Awaiting Deposit Receipt"
                        : "Rates Finalized"}
                    </span>
                  </div>

                  <div
                    className={cn(
                      "flex flex-col items-center rounded-xl border p-3 text-center transition-colors motion-reduce:transition-none",
                      app.status === "approved"
                        ? "border-status-success-border bg-status-success-bg/80 ring-1 ring-primary"
                        : "border-border bg-background opacity-60"
                    )}
                  >
                    <span
                      className={cn(
                        "mb-1 flex size-7 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums",
                        app.status === "approved"
                          ? "bg-primary text-primary-foreground"
                          : "bg-border text-muted-foreground"
                      )}
                    >
                      3
                    </span>
                    <span className="text-xs font-bold text-primary">
                      Approved
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Confirmed &amp; Booked
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Voucher Gate Banner (`T-017` / `OD-04`) */}
            {app.status === "approved" && (
              <div className="mb-6">
                {app.voucherGateState === "unlocked" && app.voucherUrl ? (
                  <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-status-success-border bg-status-success-bg/70 p-4 sm:flex-row sm:items-center sm:p-5">
                    <div className="flex items-start gap-3">
                      <FileCheck2
                        className="mt-0.5 size-6 shrink-0 text-status-success"
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block text-xs font-semibold text-status-success">
                          Verified Travel Document Ready
                        </span>
                        <h3 className="text-base font-bold text-primary">
                          Official QR-Signed Confirmation Voucher Ready
                        </h3>
                        <p className="mt-0.5 text-xs text-status-success">
                          Your booking and payment status have been verified.
                          Open or print your official Haramain Travel Voucher
                          anytime.
                        </p>
                      </div>
                    </div>
                    <Link
                      href={app.voucherUrl}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold whitespace-nowrap text-gold shadow-xs transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                    >
                      <ShieldCheck className="size-4" aria-hidden="true" />
                      <span>View Signed Voucher</span>
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ) : (
                  <Alert className="rounded-2xl border-gold bg-background p-4 sm:p-5">
                    <Clock className="text-gold-text" aria-hidden="true" />
                    <AlertTitle className="text-sm font-bold text-primary sm:text-base">
                      Quotation Approved: Travel Voucher Opens Upon Payment
                      Verification
                    </AlertTitle>
                    <AlertDescription className="text-xs leading-relaxed">
                      Your acceptance is recorded on dossier{" "}
                      <strong className="font-mono text-primary tabular-nums">
                        {app.referenceNumber}
                      </strong>
                      . Share your bank transfer receipt with our Lahore
                      accounts desk on WhatsApp to activate your QR-signed
                      Travel Confirmation Voucher.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}

            {/* Pilgrim Document Portal Launch CTA (`Spec 0029` `AC-8`) */}
            {app.documentPortal?.unlocked === true &&
              app.documentPortal.portalPath && (
                <div
                  data-testid="tracker-document-portal-cta"
                  className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-gold-border bg-secondary/55 p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="flex items-start gap-3">
                    <FolderCheck
                      className="mt-0.5 size-6 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-primary">
                          Pilgrim Travel Document Checklist
                        </h3>
                        <span
                          role="status"
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                            app.documentPortal.reuploadRequestedCount > 0
                              ? "border-status-danger-border bg-status-danger-bg text-status-danger"
                              : app.documentPortal.totalRequiredCount > 0 &&
                                  app.documentPortal.approvedCount ===
                                    app.documentPortal.totalRequiredCount
                                ? "border-status-success-border bg-status-success-bg text-status-success"
                                : app.documentPortal.uploadedCount > 0
                                  ? "border-status-info-border bg-status-info-bg text-status-info"
                                  : "border-border bg-background text-primary"
                          )}
                        >
                          {app.documentPortal.reuploadRequestedCount > 0
                            ? `${app.documentPortal.reuploadRequestedCount} reupload needed`
                            : app.documentPortal.totalRequiredCount > 0 &&
                                app.documentPortal.approvedCount ===
                                  app.documentPortal.totalRequiredCount
                              ? `${app.documentPortal.approvedCount}/${app.documentPortal.totalRequiredCount} verified`
                              : app.documentPortal.uploadedCount > 0
                                ? `${app.documentPortal.uploadedCount + app.documentPortal.approvedCount}/${app.documentPortal.totalRequiredCount} uploaded`
                                : `${app.documentPortal.approvedCount}/${app.documentPortal.totalRequiredCount} verified`}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Submit passport details, passport bio scans, CNIC or
                        NADRA B-Forms, and visa photos for{" "}
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {app.totalPassportCount}
                        </span>{" "}
                        {app.totalPassportCount === 1 ? "pilgrim" : "pilgrims"}.
                      </p>
                    </div>
                  </div>
                  <Button
                    render={<Link href={app.documentPortal.portalPath} />}
                    nativeButton={false}
                    className="min-h-10 shrink-0 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <FileUp
                      className="text-gold"
                      data-icon="inline-start"
                      aria-hidden="true"
                    />
                    <span>Upload Travel Documents</span>
                  </Button>
                </div>
              )}

            {/* Pre-Built Group Package & Flight Block Card */}
            {app.groupPackage && (
              <div className="mb-6 rounded-2xl border border-gold-border bg-background p-5 sm:p-6">
                <div className="mb-4 flex flex-col justify-between gap-3 border-b border-border pb-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-gold">
                        Pre-Built Group Departure
                      </span>
                      {app.groupDeparture?.batchCode && (
                        <span className="rounded border border-border bg-secondary px-2 py-0.5 text-xs font-semibold text-gold-text">
                          Batch:{" "}
                          <span className="font-mono tabular-nums">
                            {app.groupDeparture.batchCode}
                          </span>
                        </span>
                      )}
                      <span className="rounded-full border border-gold-border bg-accent px-2.5 py-0.5 text-xs font-semibold text-gold-text capitalize">
                        {app.groupPackage.tier.replace(/_/g, " ")} Tier
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold tracking-[-0.02em] text-primary sm:text-xl">
                      {app.groupPackage.title}
                    </h3>
                    {app.selectedRoomType && (
                      <p className="mt-1 text-xs font-medium text-muted-foreground tabular-nums">
                        Room Allocation:{" "}
                        <strong className="text-primary capitalize">
                          {app.groupHotelSummary?.selectedRoomTierLabel ??
                            (app.selectedRoomType === "sharing"
                              ? "Sharing Bed"
                              : app.selectedRoomType === "quint"
                                ? "Quint Bed (5-Bed)"
                                : `${app.selectedRoomType} Room`)}
                        </strong>
                        {app.groupHotelSummary?.hotelsSummaryText
                          ? ` — ${app.groupHotelSummary.hotelsSummaryText}`
                          : ""}{" "}
                        ({app.groupPackage.durationDays} Days Total:{" "}
                        {app.groupPackage.makkahNights} Nights Makkah,{" "}
                        {app.groupPackage.madinahNights} Nights Madinah)
                      </p>
                    )}
                  </div>
                </div>

                {/* Flight & Airline Block */}
                <div className="mb-4 grid grid-cols-1 gap-3 border-b border-border pb-4 sm:grid-cols-2 md:grid-cols-3">
                  {app.departureCity && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-gold-text">
                        Departure Gateway
                      </span>
                      <span className="text-xs font-bold text-primary">
                        {app.departureCity.cityName} (
                        {app.departureCity.airportCode})
                      </span>
                    </div>
                  )}
                  {app.preferredAirline && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-gold-text">
                        Group Airline
                      </span>
                      <span className="text-xs font-bold text-primary">
                        {app.preferredAirline.name}
                      </span>
                    </div>
                  )}
                  {app.groupDeparture?.baggageAllowance && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-gold-text">
                        Baggage Allowance
                      </span>
                      <span className="text-xs font-bold text-primary">
                        {app.groupDeparture.baggageAllowance}
                      </span>
                    </div>
                  )}
                </div>

                {/* Flight Numbers & Schedule */}
                {app.groupDeparture &&
                  (app.groupDeparture.outboundFlightNumber ||
                    app.groupDeparture.returnFlightNumber ||
                    app.groupDeparture.flightScheduleSummary) && (
                    <div className="mb-4 border-b border-border pb-4 text-xs">
                      <div className="mb-1 flex items-center gap-2 font-bold text-primary">
                        <Plane
                          className="size-4 text-gold-text"
                          aria-hidden="true"
                        />
                        <span>Confirmed Group Flight Block</span>
                      </div>
                      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {app.groupDeparture.outboundFlightNumber && (
                          <div>
                            <span className="text-xs text-muted-foreground">
                              Outbound Flight:{" "}
                            </span>
                            <strong className="font-mono text-primary tabular-nums">
                              {app.groupDeparture.outboundFlightNumber}
                            </strong>
                          </div>
                        )}
                        {app.groupDeparture.returnFlightNumber && (
                          <div>
                            <span className="text-xs text-muted-foreground">
                              Return Flight:{" "}
                            </span>
                            <strong className="font-mono text-primary tabular-nums">
                              {app.groupDeparture.returnFlightNumber}
                            </strong>
                          </div>
                        )}
                      </div>
                      {app.groupDeparture.flightScheduleSummary && (
                        <p className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground">
                          {app.groupDeparture.flightScheduleSummary}
                        </p>
                      )}
                    </div>
                  )}

                {/* Gifted Inclusions */}
                {app.groupPackage.giftedInclusions.length > 0 && (
                  <div>
                    <span className="mb-2 block text-xs font-semibold text-gold-text">
                      Complimentary Gifted Inclusions
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {app.groupPackage.giftedInclusions.map((gift, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-0.5 text-xs font-medium text-primary"
                        >
                          <Gift
                            className="size-3 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>{gift}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Group Flight Ticket Reservation Card (`Spec 0032`) */}
            {app.groupTicket && (
              <div className="mb-6 rounded-2xl border border-gold-border bg-background p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-gold">
                      Confirmed Group Ticket
                    </span>
                    <span className="rounded border border-border bg-secondary px-2 py-0.5 text-xs font-semibold text-gold-text">
                      Code:{" "}
                      <span className="font-mono tabular-nums">
                        {app.groupTicket.ticketCode}
                      </span>
                    </span>
                  </div>
                  <span className="text-xs font-bold text-primary">
                    {app.groupTicket.airlineName} ({app.groupTicket.sector})
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-gold-text">
                      Outbound Flight
                    </span>
                    <span className="font-mono font-bold text-primary tabular-nums">
                      {app.groupTicket.outboundFlightNumber}
                    </span>
                    <span className="font-mono text-muted-foreground tabular-nums">
                      {formatDisplayDate(app.groupTicket.outboundDate)}
                      {app.groupTicket.outboundTime
                        ? ` at ${app.groupTicket.outboundTime}`
                        : ""}
                    </span>
                  </div>
                  {app.groupTicket.returnDate && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-gold-text">
                        Return Flight
                      </span>
                      <span className="font-mono font-bold text-primary tabular-nums">
                        {app.groupTicket.returnFlightNumber ?? "Confirmed"}
                      </span>
                      <span className="font-mono text-muted-foreground tabular-nums">
                        {formatDisplayDate(app.groupTicket.returnDate)}
                        {app.groupTicket.returnTime
                          ? ` at ${app.groupTicket.returnTime}`
                          : ""}
                      </span>
                    </div>
                  )}
                  {app.groupTicket.baggageAllowance && (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-gold-text">
                        Baggage Allowance
                      </span>
                      <span className="font-bold text-primary">
                        {app.groupTicket.baggageAllowance}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Itinerary Specs Details */}
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Stay Breakdown */}
              <div className="rounded-xl border border-border bg-background p-4">
                <h4 className="mb-3 flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Building
                    className="size-3.5 text-gold-text"
                    aria-hidden="true"
                  />
                  <span>
                    {app.hotelStays.length > 0
                      ? `Courtyard Accommodations (${app.hotelStays.length} ${
                          app.hotelStays.length === 1 ? "Stay" : "Stays"
                        })`
                      : app.groupHotelSummary &&
                          app.groupHotelSummary.stays.length > 0
                        ? `Haramain Group Accommodations (${app.groupHotelSummary.stays.length} ${
                            app.groupHotelSummary.stays.length === 1
                              ? "Stay"
                              : "Stays"
                          })`
                        : "Courtyard Accommodations (0 Stays)"}
                  </span>
                </h4>
                {app.hotelStays.length > 0 ? (
                  <div className="divide-y divide-border">
                    {app.hotelStays.map((stay) => (
                      <div
                        key={stay.stayOrder}
                        className="py-2.5 text-xs first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between font-bold text-primary">
                          <span>
                            Stay {stay.stayOrder}:{" "}
                            {stay.hotel?.name ?? `${stay.city} Property`}
                            {stay.hotel?.starRating
                              ? ` (${stay.hotel.starRating}★)`
                              : ""}
                          </span>
                          <span className="ml-2 shrink-0 text-xs font-semibold text-gold-text tabular-nums">
                            {stay.nights} Nights
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          <span className="font-mono tabular-nums">
                            {formatDisplayDate(stay.checkInDate)}
                          </span>{" "}
                          to{" "}
                          <span className="font-mono tabular-nums">
                            {formatDisplayDate(stay.checkOutDate)}
                          </span>
                          {stay.hotel?.distanceLabel
                            ? ` (${stay.hotel.distanceLabel})`
                            : ""}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2 text-xs font-medium text-primary">
                          <span className="capitalize">
                            {stay.sharedRoomType
                              ? stay.sharedRoomType === "sharing"
                                ? "Sharing Bed"
                                : `${stay.sharedRoomType} Room Sharing`
                              : `${stay.roomCategory} Room`}
                          </span>
                          {stay.mealPlan && (
                            <span className="rounded border border-border bg-secondary px-1.5 py-0.5 text-xs font-semibold text-gold-text capitalize">
                              {stay.mealPlan.replace(/_/g, " ")}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : app.groupHotelSummary &&
                  app.groupHotelSummary.stays.length > 0 ? (
                  <div className="divide-y divide-border">
                    {app.groupHotelSummary.stays.map((stay, idx) => (
                      <div
                        key={`${stay.city}-${idx}`}
                        className="py-2.5 text-xs first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between font-bold text-primary">
                          <span>
                            {stay.city === "makkah" ? "Makkah" : "Madinah"}:{" "}
                            {stay.hotelName}
                            {stay.starRating ? ` (${stay.starRating}★)` : ""}
                          </span>
                          {stay.nights > 0 ? (
                            <span className="ml-2 shrink-0 text-xs font-semibold text-gold-text tabular-nums">
                              {stay.nights}{" "}
                              {stay.nights === 1 ? "Night" : "Nights"}
                            </span>
                          ) : null}
                        </div>
                        {stay.distanceLabel ? (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {stay.distanceLabel}
                          </p>
                        ) : null}
                        {app.groupHotelSummary?.selectedRoomTierLabel ? (
                          <div className="mt-1.5 flex items-center gap-2 text-xs font-medium text-primary">
                            <span>
                              {app.groupHotelSummary.selectedRoomTierLabel}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {app.source === "group_ticket" || !app.includeHotels
                      ? "Flight-only or non-hotel service dossier — no hotel nights included."
                      : "No hotel accommodations requested on this custom leg."}
                  </p>
                )}
              </div>

              {/* Transport & Excursion Breakdown */}
              <div className="rounded-xl border border-border bg-background p-4">
                <h4 className="mb-3 flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Car className="size-3.5 text-gold-text" aria-hidden="true" />
                  <span>Transit &amp; Demographics</span>
                </h4>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 border-b border-border py-1.5 text-xs">
                    <span className="text-muted-foreground">
                      Pilgrim Count:
                    </span>
                    <span className="text-right font-semibold text-foreground tabular-nums">
                      {app.adults} Adults, {app.children} Children,{" "}
                      {app.infants} Infants ({app.bedAndSeatCount} Beds/Seats)
                    </span>
                  </div>

                  {app.ksaArrivalDate && (
                    <div className="flex items-center justify-between gap-2 border-b border-border py-1.5 text-xs">
                      <span className="text-muted-foreground">
                        Saudi Arabia Dates:
                      </span>
                      <span className="text-right font-semibold text-foreground tabular-nums">
                        {app.totalKsaDays ? `${app.totalKsaDays} Days ` : ""}(
                        {formatDisplayDate(app.ksaArrivalDate)} to{" "}
                        {formatDisplayDate(app.ksaDepartureDate, "Scheduled")})
                      </span>
                    </div>
                  )}

                  {(app.entryAirport ||
                    app.exitAirport ||
                    app.citySequence) && (
                    <div className="flex items-center justify-between gap-2 border-b border-border py-1.5 text-xs">
                      <span className="text-muted-foreground">
                        Airports &amp; Routing:
                      </span>
                      <span className="text-right font-semibold text-foreground">
                        {[
                          app.entryAirport ? `In: ${app.entryAirport}` : "",
                          app.citySequence
                            ? formatCitySequence(app.citySequence)
                            : "",
                          app.exitAirport ? `Out: ${app.exitAirport}` : "",
                        ]
                          .filter(Boolean)
                          .join(" / ")}
                      </span>
                    </div>
                  )}

                  {app.transportSegments.map((seg) => (
                    <div
                      key={seg.segmentOrder}
                      className="flex items-center justify-between gap-2 border-b border-border py-2 text-xs last:border-b-0"
                    >
                      <div>
                        <span className="font-semibold text-primary">
                          Leg {seg.segmentOrder}:{" "}
                          {seg.sector?.label ?? "Ground Sector"}
                        </span>
                        <p className="text-xs text-muted-foreground">
                          {seg.vehicle?.name ?? "Fleet Vehicle"} (
                          {seg.serviceType})
                        </p>
                      </div>
                      {seg.pickupTime && (
                        <span className="shrink-0 font-mono text-xs font-bold text-gold-text tabular-nums">
                          {seg.pickupTime}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ================= ITEMIZED QUOTATION TABLE ================= */}
            {quote ? (
              <div className="rounded-2xl border-2 border-gold bg-background p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <span className="block text-xs font-semibold text-gold-text">
                      Official Financial Quotation (v{quote.version})
                    </span>
                    <h4 className="text-base font-bold text-primary">
                      Itemized PKR Price Breakdown
                    </h4>
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-3 py-0.5 text-xs font-semibold capitalize",
                      quote.paymentStatus === "paid_in_full"
                        ? "border-status-success-border bg-status-success-bg text-status-success"
                        : quote.paymentStatus === "deposit_paid" ||
                            quote.paymentStatus === "partially_paid"
                          ? "border-gold-border bg-accent text-gold-text"
                          : "border-border bg-background text-foreground"
                    )}
                  >
                    {quote.paymentStatus.replace(/_/g, " ")}
                  </span>
                </div>

                <ResponsiveDataTable
                  caption={`Itemized PKR quotation breakdown for ${app.referenceNumber}`}
                  containerClassName="mb-4 max-md:overflow-hidden rounded-lg border border-border/60"
                  className="text-xs md:text-xs"
                >
                  <ResponsiveTableHeader className="bg-secondary/60">
                    <tr className="border-b border-border text-left text-xs font-semibold text-gold-text">
                      <ResponsiveTableHead className="px-3 py-2 text-gold-text md:px-3 md:py-2">
                        Service Component
                      </ResponsiveTableHead>
                      <ResponsiveTableHead
                        align="right"
                        className="px-3 py-2 text-gold-text md:px-3 md:py-2"
                      >
                        Amount (PKR)
                      </ResponsiveTableHead>
                    </tr>
                  </ResponsiveTableHeader>
                  <ResponsiveTableBody>
                    {quote.visaTotalPkr > 0 && (
                      <ResponsiveTableRow className="p-3 md:p-0">
                        <ResponsiveDataCell
                          isRowHeader
                          className="font-medium text-foreground md:px-3 md:py-2.5 md:text-xs"
                        >
                          KSA Umrah Visas &amp; Medical Insurance (
                          {app.totalPassportCount} Passports)
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Amount (PKR)"
                          mobileLayout="inline"
                          align="right"
                          className="md:px-3 md:py-2.5 md:text-xs"
                          valueClassName="font-mono font-semibold text-primary tabular-nums"
                        >
                          {formatPkr(quote.visaTotalPkr)}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )}
                    {quote.flightsTotalPkr > 0 && (
                      <ResponsiveTableRow className="p-3 md:p-0">
                        <ResponsiveDataCell
                          isRowHeader
                          className="font-medium text-foreground md:px-3 md:py-2.5 md:text-xs"
                        >
                          {app.source === "group_ticket"
                            ? "Group Flight Airfare Allocation"
                            : "Return Airfare Tickets"}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Amount (PKR)"
                          mobileLayout="inline"
                          align="right"
                          className="md:px-3 md:py-2.5 md:text-xs"
                          valueClassName="font-mono font-semibold text-primary tabular-nums"
                        >
                          {formatPkr(quote.flightsTotalPkr)}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )}
                    {typeof quote.consolidatedPackageTotalPkr === "number" &&
                      quote.consolidatedPackageTotalPkr > 0 && (
                        <ResponsiveTableRow className="p-3 md:p-0">
                          <ResponsiveDataCell
                            isRowHeader
                            className="font-medium text-foreground md:px-3 md:py-2.5 md:text-xs"
                          >
                            {app.source === "group_booking" ||
                            quote.presetMode === "group_package"
                              ? app.includeFlights
                                ? "Group Umrah Package (Hotels, Flights & Bundled Services)"
                                : "Group Umrah Land Package (Hotels & Bundled Services)"
                              : quote.presetMode === "hotels_only"
                                ? "Haramain Hotel Accommodations"
                                : quote.presetMode === "hajj_consultation"
                                  ? "Indicative Hajj Package Allocation"
                                  : "Consolidated Custom Umrah Package"}
                          </ResponsiveDataCell>
                          <ResponsiveDataCell
                            label="Amount (PKR)"
                            mobileLayout="inline"
                            align="right"
                            className="md:px-3 md:py-2.5 md:text-xs"
                            valueClassName="font-mono font-semibold text-primary tabular-nums"
                          >
                            {formatPkr(quote.consolidatedPackageTotalPkr)}
                          </ResponsiveDataCell>
                        </ResponsiveTableRow>
                      )}
                    {quote.makkahHotelTotalPkr > 0 && (
                      <ResponsiveTableRow className="p-3 md:p-0">
                        <ResponsiveDataCell
                          isRowHeader
                          className="font-medium text-foreground md:px-3 md:py-2.5 md:text-xs"
                        >
                          {app.source === "group_booking"
                            ? "Group Package Accommodations & Bundled Services"
                            : "Makkah Courtyard Accommodations"}
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Amount (PKR)"
                          mobileLayout="inline"
                          align="right"
                          className="md:px-3 md:py-2.5 md:text-xs"
                          valueClassName="font-mono font-semibold text-primary tabular-nums"
                        >
                          {formatPkr(quote.makkahHotelTotalPkr)}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )}
                    {quote.madinahHotelTotalPkr > 0 && (
                      <ResponsiveTableRow className="p-3 md:p-0">
                        <ResponsiveDataCell
                          isRowHeader
                          className="font-medium text-foreground md:px-3 md:py-2.5 md:text-xs"
                        >
                          Madinah Accommodations
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Amount (PKR)"
                          mobileLayout="inline"
                          align="right"
                          className="md:px-3 md:py-2.5 md:text-xs"
                          valueClassName="font-mono font-semibold text-primary tabular-nums"
                        >
                          {formatPkr(quote.madinahHotelTotalPkr)}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )}
                    {quote.transportTotalPkr > 0 && (
                      <ResponsiveTableRow className="p-3 md:p-0">
                        <ResponsiveDataCell
                          isRowHeader
                          className="font-medium text-foreground md:px-3 md:py-2.5 md:text-xs"
                        >
                          Ground Transport &amp; Private Transfers
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Amount (PKR)"
                          mobileLayout="inline"
                          align="right"
                          className="md:px-3 md:py-2.5 md:text-xs"
                          valueClassName="font-mono font-semibold text-primary tabular-nums"
                        >
                          {formatPkr(quote.transportTotalPkr)}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )}
                    {quote.ziyaratTotalPkr > 0 && (
                      <ResponsiveTableRow className="p-3 md:p-0">
                        <ResponsiveDataCell
                          isRowHeader
                          className="font-medium text-foreground md:px-3 md:py-2.5 md:text-xs"
                        >
                          Guided Sacred Ziyarat Excursions
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Amount (PKR)"
                          mobileLayout="inline"
                          align="right"
                          className="md:px-3 md:py-2.5 md:text-xs"
                          valueClassName="font-mono font-semibold text-primary tabular-nums"
                        >
                          {formatPkr(quote.ziyaratTotalPkr)}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )}
                    {quote.discountPkr > 0 && (
                      <ResponsiveTableRow className="p-3 text-status-success md:p-0">
                        <ResponsiveDataCell
                          isRowHeader
                          className="font-medium text-status-success md:px-3 md:py-2.5 md:text-xs"
                        >
                          Promotional / Loyalty Discount
                        </ResponsiveDataCell>
                        <ResponsiveDataCell
                          label="Amount (PKR)"
                          mobileLayout="inline"
                          align="right"
                          className="md:px-3 md:py-2.5 md:text-xs"
                          valueClassName="font-mono font-semibold text-status-success tabular-nums"
                        >
                          {`- ${formatPkr(quote.discountPkr)}`}
                        </ResponsiveDataCell>
                      </ResponsiveTableRow>
                    )}
                    <ResponsiveTableRow className="border-t-2 border-primary bg-secondary/45 p-3 hover:bg-secondary/45 md:bg-background md:p-0 md:hover:bg-background">
                      <ResponsiveDataCell
                        isRowHeader
                        className="text-sm font-bold text-primary md:px-3 md:py-3"
                      >
                        Grand Total (PKR)
                      </ResponsiveDataCell>
                      <ResponsiveDataCell
                        label="Amount (PKR)"
                        mobileLayout="inline"
                        align="right"
                        className="md:px-3 md:py-3"
                        valueClassName="font-mono text-base font-bold text-primary tabular-nums sm:text-lg"
                      >
                        {formatPkr(quote.grandTotalPkr)}
                      </ResponsiveDataCell>
                    </ResponsiveTableRow>
                  </ResponsiveTableBody>
                </ResponsiveDataTable>

                {quote.quoteNotesCustomer && (
                  <div className="mb-4 rounded-xl border border-border bg-background p-3 text-xs text-muted-foreground">
                    <strong className="text-primary">Quoting Desk Note:</strong>{" "}
                    {quote.quoteNotesCustomer}
                  </div>
                )}

                {decisionMessage && (
                  <Alert
                    role="status"
                    aria-live="polite"
                    className="mb-4 border-status-success-border bg-status-success-bg text-status-success"
                  >
                    <CheckCircle2
                      className="text-status-success"
                      aria-hidden="true"
                    />
                    <AlertTitle>Decision Recorded</AlertTitle>
                    <AlertDescription className="text-status-success">
                      {decisionMessage}
                    </AlertDescription>
                  </Alert>
                )}

                {decisionError && (
                  <Alert
                    role="alert"
                    variant="destructive"
                    className="mb-4 border-destructive/30 bg-destructive/10 text-destructive"
                  >
                    <AlertCircle aria-hidden="true" />
                    <AlertTitle>Quotation Action Failed</AlertTitle>
                    <AlertDescription className="text-destructive/90">
                      {decisionError}
                    </AlertDescription>
                  </Alert>
                )}

                {/* Online Pilgrim Quote Decision Bar (`T-017` / `OD-04` / `Spec 0034 AC-1`) */}
                {(app.status === "quoted" ||
                  app.status === "revision_requested") && (
                  <div
                    className={cn(
                      "mb-4 flex flex-col gap-3 rounded-xl p-4",
                      app.status === "quoted" && app.quoteAcceptedByCustomer
                        ? "border-2 border-gold-border bg-status-success-bg/65"
                        : "border border-gold-border bg-background"
                    )}
                  >
                    {app.status === "quoted" && app.quoteAcceptedByCustomer ? (
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2
                            className="mt-0.5 size-5 shrink-0 text-status-success"
                            aria-hidden="true"
                          />
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs font-bold text-status-success">
                              Quotation Confirmed by Pilgrim
                            </span>
                            <p className="text-xs font-semibold text-primary">
                              Quotation Confirmed — Share Deposit Transfer
                              Receipt with Concierge to Lock Seats &amp; Unlock
                              Passport Upload
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={toWaMeUrl(
                              agencyWhatsapp,
                              `Assalam-o-Alaikum Al Ramlah Travels, I have confirmed quotation ${app.referenceNumber} (${formatPkr(quote.grandTotalPkr)}) and am sharing my deposit transfer receipt to lock seats and unlock passport upload.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-wa-surface="status_tracker_deposit_receipt"
                            className="inline-flex min-h-9 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold whitespace-nowrap text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                          >
                            <MessageCircle
                              className="size-3.5 text-gold"
                              aria-hidden="true"
                            />
                            <span>Share Deposit Receipt on WhatsApp</span>
                            <ExternalLink
                              className="size-3 text-gold"
                              aria-hidden="true"
                            />
                          </a>

                          <Button
                            type="button"
                            variant="outline"
                            disabled={decisionMutation.isPending}
                            onClick={() => setShowRevisionForm((prev) => !prev)}
                            className="min-h-9 rounded-xl border-gold-border bg-card px-3.5 py-2 text-xs font-bold text-gold-text hover:bg-secondary focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <RotateCcw
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                            <span>Request Revision</span>
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <span className="block text-xs font-semibold text-gold-text">
                            Online Pilgrim Confirmation
                          </span>
                          <p className="text-xs font-semibold text-primary">
                            Confirm this official quotation online or request
                            itinerary adjustments.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            disabled={decisionMutation.isPending}
                            aria-label="Accept Official Quotation"
                            onClick={() =>
                              decisionMutation.mutate({ decision: "accept" })
                            }
                            className="min-h-9 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary/90 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <StatusActionIcon
                              loading={decisionMutation.isPending}
                              mode="check"
                            />
                            <span>Accept Quotation</span>
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            disabled={decisionMutation.isPending}
                            onClick={() => setShowRevisionForm((prev) => !prev)}
                            className="min-h-9 rounded-xl border-gold-border bg-card px-3.5 py-2 text-xs font-bold text-gold-text hover:bg-secondary focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <RotateCcw
                              data-icon="inline-start"
                              aria-hidden="true"
                            />
                            <span>Request Revision</span>
                          </Button>
                        </div>
                      </div>
                    )}

                    <AnimatePresence initial={false}>
                      {showRevisionForm && (
                        <motion.form
                          key="revision-form"
                          onSubmit={onRevisionSubmit}
                          noValidate
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{
                            duration: 0.2,
                            ease: HARAMAIN_EASE,
                          }}
                          className="flex flex-col gap-2.5 border-t border-border pt-3"
                        >
                          <Controller
                            name="revisionNotes"
                            control={revisionForm.control}
                            render={({ field, fieldState }) => (
                              <Field data-invalid={fieldState.invalid}>
                                <FieldLabel
                                  htmlFor="tracker-revision-notes"
                                  className="text-xs font-semibold text-primary"
                                >
                                  What adjustments would you like on your hotel,
                                  dates, or flights? *
                                </FieldLabel>
                                <Textarea
                                  {...field}
                                  id="tracker-revision-notes"
                                  rows={3}
                                  placeholder="e.g. Please upgrade Makkah hotel to Kaaba-view suite or shift arrival by 2 days…"
                                  aria-invalid={fieldState.invalid}
                                  className="rounded-xl bg-card p-3 text-xs text-foreground focus-visible:border-ring focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                />
                                <FieldError errors={[fieldState.error]} />
                              </Field>
                            )}
                          />
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowRevisionForm(false)}
                              className="text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                              Cancel
                            </Button>
                            <Button
                              type="submit"
                              size="sm"
                              disabled={decisionMutation.isPending}
                              className="min-h-8 rounded-lg bg-primary px-4 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {decisionMutation.isPending && (
                                <Spinner
                                  data-icon="inline-start"
                                  aria-hidden="true"
                                />
                              )}
                              <span>Submit Revision Request</span>
                            </Button>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* PDF & WhatsApp Direct Action */}
                <div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
                  <span className="text-xs text-muted-foreground">
                    Questions on payment or passport submission? Connect with
                    our Lahore concierge:
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={toWaMeUrl(
                        agencyWhatsapp,
                        `Assalam-o-Alaikum Al Ramlah Travels, I am reviewing Reference Code: ${app.referenceNumber} (Total: ${formatPkr(quote.grandTotalPkr)}). Please guide me on payment verification and passport collection.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-wa-surface="status_tracker_concierge"
                      className="flex min-h-9 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold whitespace-nowrap text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
                    >
                      <MessageCircle
                        className="size-4 text-gold"
                        aria-hidden="true"
                      />
                      <span>Concierge on WhatsApp</span>
                      <ExternalLink
                        className="size-3 text-gold"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {app.calculatedVisaTotalPkr ? (
                  <div className="rounded-2xl border-2 border-gold bg-background p-5">
                    <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
                      <div>
                        <span className="block text-xs font-semibold text-gold-text">
                          Direct Consular Rate
                        </span>
                        <h4 className="text-base font-bold text-primary">
                          KSA Visa &amp; Medical Insurance Rate
                        </h4>
                      </div>
                      <span className="rounded-full border border-status-success-border bg-status-success-bg px-2.5 py-0.5 text-xs font-bold text-status-success">
                        Official Rate
                      </span>
                    </div>
                    <div className="mb-2 flex items-baseline justify-between">
                      <span className="text-xs text-muted-foreground">
                        {app.totalPassportCount} Pilgrim Visa(s) &amp; Medical
                        Insurance
                      </span>
                      <span className="font-mono text-xl font-bold text-primary tabular-nums">
                        {formatPkr(app.calculatedVisaTotalPkr)}
                      </span>
                    </div>
                    <p className="text-xs text-gold-text">
                      Includes electronic Umrah visa processing with official
                      Nusuk / Masar platform clearance and comprehensive health
                      insurance.
                    </p>
                  </div>
                ) : null}

                <div className="rounded-xl border border-gold-border bg-accent/60 p-4 text-center">
                  <Clock
                    className="mx-auto mb-2 size-6 animate-pulse text-gold-text motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  <h4 className="text-sm font-bold text-primary">
                    Your Official Quote is Being Computed
                  </h4>
                  <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                    Our wholesale ticketing desk in Lahore is securing live
                    flight allocations and Haram courtyard room allotments. You
                    will receive an alert on WhatsApp within 24 hours.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )

  if (isStandalone) {
    return (
      <div id="track-status" className="w-full scroll-mt-20">
        <Suspense fallback={null}>
          <StatusTrackerUrlHydrator
            onPrefillRef={handlePrefillRef}
            scrollOnPrefill={false}
          />
        </Suspense>
        {trackerCard}
      </div>
    )
  }

  return (
    <section
      id="track-status"
      className={cn(
        "w-full scroll-mt-16 border-t border-border/60 py-14",
        surfaceClassName
      )}
    >
      <Suspense fallback={null}>
        <StatusTrackerUrlHydrator
          onPrefillRef={handlePrefillRef}
          scrollOnPrefill
        />
      </Suspense>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {trackerCard}
      </div>
    </section>
  )
}
