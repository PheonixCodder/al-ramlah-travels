"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderCheck,
  Lock,
  Mail,
  MessageCircle,
  Printer,
  Receipt,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react"

import {
  issueApplicationVoucherTokenAction,
  recordApplicationPaymentAction,
  saveDirectBookingPricingAction,
  sendBookingSummaryEmailAction,
  verifyApplicationPaymentAction,
} from "@/app/actions/quotes"
import { evaluateAdminVoucherGate } from "@/components/admin/applications/voucher-gate"
import { StatusBadge, TabularPrice } from "@/components/layout/status-badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import type { ApplicationRateHintsResult } from "@/lib/domain/quote-hints"
import { formatWhatsAppPhone, toWaMeUrl } from "@/lib/phone"

export interface DirectBookingApplicationProps {
  id: string
  referenceNumber: string
  source: "custom_builder" | "group_booking" | "hajj_inquiry" | "group_ticket"
  status:
    | "pending_quote"
    | "quoted"
    | "revision_requested"
    | "approved"
    | "rejected"
    | "cancelled"
  customerName: string
  customerPhone: string
  customerWhatsapp: string
  customerEmail?: string | null
  ksaArrivalDate: string | null
  ksaDepartureDate: string | null
  totalPassportCount: number
  totalKsaDays: number | null
  agreedTotalPkr: number
  depositRequiredPkr: number
  amountPaidPkr: number
  paymentStatus: string
  supplierId: string | null
  supplierNetCostPkr: number
  commissionPkr: number
  customerPriceNotes: string | null
  internalAdminNotes: string | null
  voucherToken: string | null
}

export interface PaymentHistoryRow {
  id: string
  amountPkr: number
  paymentMethod:
    | "bank_transfer"
    | "cash_lahore_hq"
    | "cheque_pay_order"
    | "online_gateway"
    | "other"
  bankReference: string | null
  receiptR2Key: string | null
  notes: string | null
  verifiedAt: Date | string | null
  createdAt: Date | string
}

export interface SafeSupplierOption {
  id: string
  name: string
  codePrefix: string
}

interface BookingPricingAndPaymentCardProps {
  application: DirectBookingApplicationProps
  paymentsHistory: PaymentHistoryRow[]
  currentUserRole: string
  rateHints: ApplicationRateHintsResult
  sarToPkrRate: number
  suppliers: SafeSupplierOption[]
  portalPath: string | null
}

const PAYMENT_METHOD_LABELS: Record<PaymentHistoryRow["paymentMethod"], string> =
  {
    bank_transfer: "Bank Transfer",
    cash_lahore_hq: "Cash (Lahore HQ)",
    cheque_pay_order: "Cheque / Pay Order",
    online_gateway: "Online Gateway",
    other: "Other Method",
  }

function getPaymentStatusBadgeMeta(status: string): {
  label: string
  className: string
} {
  switch (status) {
    case "paid_in_full":
      return {
        label: "Paid in Full",
        className:
          "border-status-success-border bg-status-success-bg text-status-success",
      }
    case "deposit_paid":
      return {
        label: "Deposit Verified",
        className:
          "border-status-info-border bg-status-info-bg text-status-info",
      }
    case "partially_paid":
      return {
        label: "Partial Payment",
        className:
          "border-status-warning-border bg-status-warning-bg text-status-warning",
      }
    default:
      return {
        label: "Unpaid",
        className: "border-border bg-secondary text-muted-foreground",
      }
  }
}

export function BookingPricingAndPaymentCard({
  application,
  paymentsHistory,
  currentUserRole,
  rateHints,
  sarToPkrRate,
  suppliers,
  portalPath,
}: BookingPricingAndPaymentCardProps) {
  const router = useRouter()
  const isSuperAdmin = currentUserRole === "super_admin"

  const [agreedTotalInput, setAgreedTotalInput] = React.useState<string>(() =>
    String(application.agreedTotalPkr > 0 ? application.agreedTotalPkr : "")
  )
  const [depositRequiredInput, setDepositRequiredInput] = React.useState<string>(
    () =>
      String(
        application.depositRequiredPkr > 0 ? application.depositRequiredPkr : ""
      )
  )
  const [customerPriceNotes, setCustomerPriceNotes] = React.useState<string>(
    application.customerPriceNotes ?? ""
  )
  const [targetStatus, setTargetStatus] = React.useState<
    DirectBookingApplicationProps["status"]
  >(application.status)

  const [supplierId, setSupplierId] = React.useState<string>(
    application.supplierId ?? ""
  )
  const [supplierNetCostInput, setSupplierNetCostInput] = React.useState<string>(
    () =>
      String(
        application.supplierNetCostPkr > 0 ? application.supplierNetCostPkr : ""
      )
  )
  const [allowBelowNetCost, setAllowBelowNetCost] =
    React.useState<boolean>(false)
  const [internalAdminNotes, setInternalAdminNotes] = React.useState<string>(
    application.internalAdminNotes ?? ""
  )

  const [savingPricing, setSavingPricing] = React.useState(false)
  const [pricingFeedback, setPricingFeedback] = React.useState<{
    tone: "success" | "error"
    message: string
  } | null>(null)

  const [paymentAmountInput, setPaymentAmountInput] = React.useState<string>("")
  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentHistoryRow["paymentMethod"]>("bank_transfer")
  const [bankReference, setBankReference] = React.useState<string>("")
  const [receiptR2Key, setReceiptR2Key] = React.useState<string>("")
  const [paymentNotes, setPaymentNotes] = React.useState<string>("")
  const [uploadingReceipt, setUploadingReceipt] = React.useState(false)
  const [recordingPayment, setRecordingPayment] = React.useState(false)
  const [verifyingPaymentId, setVerifyingPaymentId] = React.useState<
    string | null
  >(null)
  const [paymentFeedback, setPaymentFeedback] = React.useState<{
    tone: "success" | "error"
    message: string
  } | null>(null)

  const [recipientEmailOverride, setRecipientEmailOverride] =
    React.useState<string>(application.customerEmail ?? "")
  const [sendingEmail, setSendingEmail] = React.useState(false)
  const [issuingVoucher, setIssuingVoucher] = React.useState(false)
  const [issuedVoucherUrl, setIssuedVoucherUrl] = React.useState<string | null>(
    application.voucherToken
      ? `/voucher/${encodeURIComponent(application.voucherToken)}`
      : null
  )
  const [copiedVoucher, setCopiedVoucher] = React.useState(false)
  const [dispatchFeedback, setDispatchFeedback] = React.useState<{
    tone: "success" | "error"
    message: string
  } | null>(null)

  const parsedAgreedTotal = Math.max(
    0,
    Math.floor(Number(agreedTotalInput) || 0)
  )
  const parsedDepositRequired = Math.max(
    0,
    Math.floor(Number(depositRequiredInput) || 0)
  )
  const parsedSupplierNet = Math.max(
    0,
    Math.floor(Number(supplierNetCostInput) || 0)
  )
  const previewMarginPkr =
    parsedSupplierNet > 0 ? parsedAgreedTotal - parsedSupplierNet : 0
  const isBelowNet =
    isSuperAdmin && parsedSupplierNet > 0 && parsedAgreedTotal < parsedSupplierNet

  const verifiedLedgerSum = paymentsHistory.reduce(
    (sum, p) => (p.verifiedAt ? sum + p.amountPkr : sum),
    0
  )
  const effectivePaidPkr =
    verifiedLedgerSum > 0 ? verifiedLedgerSum : application.amountPaidPkr
  const currentTotalPkr = application.agreedTotalPkr
  const balanceDuePkr = Math.max(0, currentTotalPkr - effectivePaidPkr)

  const voucherGate = evaluateAdminVoucherGate({
    applicationStatus: application.status,
    agreedTotalPkr: currentTotalPkr,
    depositRequiredPkr: application.depositRequiredPkr,
    amountPaidPkr: application.amountPaidPkr,
    paymentStatus: application.paymentStatus,
    verifiedPaymentsSumPkr: verifiedLedgerSum > 0 ? verifiedLedgerSum : null,
  })

  const paymentBadge = getPaymentStatusBadgeMeta(application.paymentStatus)

  const waTargetPhone = formatWhatsAppPhone(
    application.customerWhatsapp || application.customerPhone
  )
  const waMessage = `Assalam-o-Alaikum ${application.customerName}, regarding your Al Ramlah Travels booking (${application.referenceNumber}):\nAgreed Package Total: PKR ${currentTotalPkr.toLocaleString("en-PK")}\nVerified Paid: PKR ${effectivePaidPkr.toLocaleString("en-PK")}\nBalance Due: PKR ${balanceDuePkr.toLocaleString("en-PK")}`
  const waUrl = toWaMeUrl(waTargetPhone, waMessage)

  const handleSavePricing = async (overrideStatus?: DirectBookingApplicationProps["status"]) => {
    setPricingFeedback(null)
    setSavingPricing(true)
    const statusToSubmit = overrideStatus ?? targetStatus

    try {
      const res = await saveDirectBookingPricingAction({
        applicationId: application.id,
        agreedTotalPkr: parsedAgreedTotal,
        depositRequiredPkr: parsedDepositRequired,
        customerPriceNotes: customerPriceNotes.trim() || null,
        targetStatus: statusToSubmit,
        ...(isSuperAdmin
          ? {
              supplierId: supplierId || null,
              supplierNetCostPkr: parsedSupplierNet,
              allowBelowNetCost,
              internalAdminNotes: internalAdminNotes.trim() || null,
            }
          : {}),
      })

      if (!res.success) {
        const message = res.error || "Unable to save direct booking pricing."
        setPricingFeedback({
          tone: "error",
          message,
        })
        toast.add({
          title: "Pricing save failed",
          description: message,
          type: "error",
        })
        return
      }

      setTargetStatus(res.status)
      if (res.voucherToken) {
        setIssuedVoucherUrl(`/voucher/${encodeURIComponent(res.voucherToken)}`)
      }
      const message = `Saved PKR ${res.agreedTotalPkr.toLocaleString("en-PK")} (${res.status.replace(/_/g, " ")}).`
      setPricingFeedback({
        tone: "success",
        message,
      })
      toast.add({
        title: "Booking pricing saved",
        description: message,
        type: "success",
      })
      router.refresh()
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unexpected error saving booking pricing."
      setPricingFeedback({
        tone: "error",
        message,
      })
      toast.add({
        title: "Pricing save failed",
        description: message,
        type: "error",
      })
    } finally {
      setSavingPricing(false)
    }
  }

  const handleReceiptUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0]
    if (!file) return
    setPaymentFeedback(null)
    setUploadingReceipt(true)

    try {
      const presignRes = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          contentType: file.type || "image/jpeg",
          folder: "receipts",
          sizeBytes: file.size,
        }),
      })
      const presignJson = (await presignRes.json()) as {
        success?: boolean
        uploadUrl?: string
        key?: string
        contentType?: string
        error?: string
      }

      if (!presignRes.ok || !presignJson.success || !presignJson.uploadUrl || !presignJson.key) {
        throw new Error(
          presignJson.error || "Failed to obtain secure receipt upload URL."
        )
      }

      const uploadRes = await fetch(presignJson.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": presignJson.contentType || file.type || "application/octet-stream",
        },
        body: file,
      })

      if (!uploadRes.ok) {
        throw new Error("Receipt file upload failed.")
      }

      setReceiptR2Key(presignJson.key)
      const message = `Uploaded receipt to private R2: ${presignJson.key}`
      setPaymentFeedback({
        tone: "success",
        message,
      })
      toast.add({
        title: "Receipt uploaded",
        description: message,
        type: "success",
      })
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to upload receipt file."
      setPaymentFeedback({
        tone: "error",
        message,
      })
      toast.add({
        title: "Receipt upload failed",
        description: message,
        type: "error",
      })
    } finally {
      setUploadingReceipt(false)
      event.target.value = ""
    }
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    const amountPkr = Math.max(0, Math.floor(Number(paymentAmountInput) || 0))
    if (amountPkr <= 0) {
      const message = "Enter a positive payment amount in PKR."
      setPaymentFeedback({
        tone: "error",
        message,
      })
      toast.add({
        title: "Invalid payment amount",
        description: message,
        type: "error",
      })
      return
    }

    setPaymentFeedback(null)
    setRecordingPayment(true)
    try {
      const res = await recordApplicationPaymentAction({
        applicationId: application.id,
        amountPkr,
        paymentMethod,
        bankReference: bankReference.trim() || null,
        receiptR2Key: receiptR2Key.trim() || null,
        notes: paymentNotes.trim() || null,
      })

      if (!res.success) {
        const message = res.error || "Unable to record payment receipt."
        setPaymentFeedback({
          tone: "error",
          message,
        })
        toast.add({
          title: "Payment recording failed",
          description: message,
          type: "error",
        })
        return
      }

      setPaymentAmountInput("")
      setBankReference("")
      setReceiptR2Key("")
      setPaymentNotes("")
      if (res.voucherToken) {
        setIssuedVoucherUrl(`/voucher/${encodeURIComponent(res.voucherToken)}`)
      }
      const message = `Payment recorded. Verified paid total: PKR ${res.amountPaidPkr.toLocaleString("en-PK")}.`
      setPaymentFeedback({
        tone: "success",
        message,
      })
      toast.add({
        title: "Payment recorded",
        description: message,
        type: "success",
      })
      router.refresh()
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to record payment."
      setPaymentFeedback({
        tone: "error",
        message,
      })
      toast.add({
        title: "Payment recording failed",
        description: message,
        type: "error",
      })
    } finally {
      setRecordingPayment(false)
    }
  }

  const handleVerifyPayment = async (paymentId: string) => {
    setPaymentFeedback(null)
    setVerifyingPaymentId(paymentId)
    try {
      const res = await verifyApplicationPaymentAction({
        applicationId: application.id,
        paymentId,
      })
      if (!res.success) {
        const message = res.error || "Unable to verify payment row."
        setPaymentFeedback({
          tone: "error",
          message,
        })
        toast.add({
          title: "Verification failed",
          description: message,
          type: "error",
        })
        return
      }
      if (res.voucherToken) {
        setIssuedVoucherUrl(`/voucher/${encodeURIComponent(res.voucherToken)}`)
      }
      const message = `Payment verified. Updated settled total: PKR ${res.amountPaidPkr.toLocaleString("en-PK")}.`
      setPaymentFeedback({
        tone: "success",
        message,
      })
      toast.add({
        title: "Payment verified",
        description: message,
        type: "success",
      })
      router.refresh()
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to verify payment."
      setPaymentFeedback({
        tone: "error",
        message,
      })
      toast.add({
        title: "Verification failed",
        description: message,
        type: "error",
      })
    } finally {
      setVerifyingPaymentId(null)
    }
  }

  const handleSendSummaryEmail = async () => {
    setDispatchFeedback(null)
    setSendingEmail(true)
    try {
      const res = await sendBookingSummaryEmailAction({
        applicationId: application.id,
        recipientEmail: recipientEmailOverride.trim() || undefined,
      })
      if (!res.success) {
        const message = res.error || "Failed to email booking summary."
        setDispatchFeedback({
          tone: "error",
          message,
        })
        toast.add({
          title: "Email dispatch failed",
          description: message,
          type: "error",
        })
        return
      }
      const message = res.dryRun
        ? `Booking summary email logged (dry run) for ${res.recipientEmail}.`
        : `Booking summary email dispatched to ${res.recipientEmail}.`
      setDispatchFeedback({
        tone: "success",
        message,
      })
      toast.add({
        title: "Booking summary emailed",
        description: message,
        type: "success",
      })
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to send booking email."
      setDispatchFeedback({
        tone: "error",
        message,
      })
      toast.add({
        title: "Email dispatch failed",
        description: message,
        type: "error",
      })
    } finally {
      setSendingEmail(false)
    }
  }

  const handleIssueVoucherToken = async () => {
    setDispatchFeedback(null)
    setIssuingVoucher(true)
    try {
      const res = await issueApplicationVoucherTokenAction({
        applicationId: application.id,
      })
      if (!res.success) {
        const message = res.error || "Voucher could not be issued."
        setDispatchFeedback({
          tone: "error",
          message,
        })
        toast.add({
          title: "Voucher locked",
          description: message,
          type: "error",
        })
        return
      }
      setIssuedVoucherUrl(res.voucherUrl)
      const message = `Official confirmation voucher active (${res.paymentBanner}).`
      setDispatchFeedback({
        tone: "success",
        message,
      })
      toast.add({
        title: "Public QR voucher ready",
        description: message,
        type: "success",
      })
      router.refresh()
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to activate voucher."
      setDispatchFeedback({
        tone: "error",
        message,
      })
      toast.add({
        title: "Voucher activation failed",
        description: message,
        type: "error",
      })
    } finally {
      setIssuingVoucher(false)
    }
  }

  const handleCopyVoucherUrl = async () => {
    if (!issuedVoucherUrl || typeof window === "undefined") return
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${issuedVoucherUrl}`
      )
      setCopiedVoucher(true)
      toast.add({
        title: "Voucher link copied",
        description: "Public confirmation link copied to clipboard.",
        type: "info",
      })
      window.setTimeout(() => setCopiedVoucher(false), 2000)
    } catch {
      // Clipboard fallback ignored
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* 1. DIRECT BOOKING FINANCIAL SUMMARY & PRICING LEDGER */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border bg-secondary/40 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <Banknote className="size-4 text-primary" aria-hidden="true" />
                <span>Direct Booking Pricing &amp; Status</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Confirmed PKR booking total, required deposit, and pipeline transition.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={application.status} showSlaWarning={false} />
              <Badge
                variant="outline"
                className={`text-[11px] font-semibold ${paymentBadge.className}`}
              >
                {paymentBadge.label}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 pt-4">
          {/* Top KPI Strip */}
          <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-border bg-background p-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Agreed Total
              </span>
              <TabularPrice
                amount={currentTotalPkr}
                className="text-sm font-bold text-primary"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Verified Paid
              </span>
              <TabularPrice
                amount={effectivePaidPkr}
                className="text-sm font-bold text-status-success"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Balance Due
              </span>
              <TabularPrice
                amount={balanceDuePkr}
                className="text-sm font-bold text-foreground"
              />
            </div>
          </div>

          {/* Live Catalog Reference Strip */}
          {rateHints.estimatedGrandTotalPkr > 0 && (
            <div className="flex flex-col gap-2 rounded-xl border border-gold-border/60 bg-accent/40 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-gold-text">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  <span>
                    Catalog Estimate (1 SAR = PKR {sarToPkrRate})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <TabularPrice
                    amount={rateHints.estimatedGrandTotalPkr}
                    className="font-bold text-primary"
                  />
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() =>
                      setAgreedTotalInput(
                        String(rateHints.estimatedGrandTotalPkr)
                      )
                    }
                    className="border-gold-border bg-card text-[11px] font-semibold text-gold-text hover:bg-secondary"
                  >
                    Apply Estimate
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-muted-foreground">
                {rateHints.visaHint.totalPkr > 0 && (
                  <span>
                    Visa:{" "}
                    <strong className="font-mono text-foreground tabular-nums">
                      PKR {rateHints.visaHint.totalPkr.toLocaleString()}
                    </strong>
                  </span>
                )}
                {rateHints.makkahHotelHint.totalPkr > 0 && (
                  <span>
                    Makkah Hotel:{" "}
                    <strong className="font-mono text-foreground tabular-nums">
                      PKR {rateHints.makkahHotelHint.totalPkr.toLocaleString()}
                    </strong>
                  </span>
                )}
                {rateHints.madinahHotelHint.totalPkr > 0 && (
                  <span>
                    Madinah Hotel:{" "}
                    <strong className="font-mono text-foreground tabular-nums">
                      PKR {rateHints.madinahHotelHint.totalPkr.toLocaleString()}
                    </strong>
                  </span>
                )}
                {rateHints.transportHint.totalPkr > 0 && (
                  <span>
                    Transport:{" "}
                    <strong className="font-mono text-foreground tabular-nums">
                      PKR {rateHints.transportHint.totalPkr.toLocaleString()}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Pricing Form */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field className="gap-1.5">
              <FieldLabel
                htmlFor="booking-agreed-total-pkr"
                className="text-xs font-semibold text-foreground"
              >
                Agreed Package Total (PKR) *
              </FieldLabel>
              <Input
                id="booking-agreed-total-pkr"
                type="number"
                min={0}
                step={500}
                value={agreedTotalInput}
                onChange={(e) => setAgreedTotalInput(e.target.value)}
                placeholder="e.g. 320000"
                className="font-mono tabular-nums"
              />
            </Field>

            <Field className="gap-1.5">
              <FieldLabel
                htmlFor="booking-deposit-required-pkr"
                className="text-xs font-semibold text-foreground"
              >
                Required Deposit (PKR)
              </FieldLabel>
              <Input
                id="booking-deposit-required-pkr"
                type="number"
                min={0}
                step={500}
                value={depositRequiredInput}
                onChange={(e) => setDepositRequiredInput(e.target.value)}
                placeholder="0 = any verified deposit unlocks voucher"
                className="font-mono tabular-nums"
              />
            </Field>
          </div>

          <Field className="gap-1.5">
            <FieldLabel
              htmlFor="booking-target-status"
              className="text-xs font-semibold text-foreground"
            >
              Booking Pipeline Stage
            </FieldLabel>
            <NativeSelect
              id="booking-target-status"
              value={targetStatus}
              onChange={(e) =>
                setTargetStatus(
                  e.target.value as DirectBookingApplicationProps["status"]
                )
              }
              className="w-full [&_select]:h-9 [&_select]:bg-background [&_select]:text-xs [&_select]:font-medium"
            >
              <NativeSelectOption value="pending_quote">
                Pending Quote
              </NativeSelectOption>
              <NativeSelectOption value="quoted">
                Quoted (Rates Confirmed)
              </NativeSelectOption>
              <NativeSelectOption value="revision_requested">
                Revision Requested
              </NativeSelectOption>
              <NativeSelectOption value="approved">
                Approved (Locks Group/Ticket Seats)
              </NativeSelectOption>
              <NativeSelectOption value="rejected">
                Rejected (Releases Seats)
              </NativeSelectOption>
              <NativeSelectOption value="cancelled">
                Cancelled (Releases Seats)
              </NativeSelectOption>
            </NativeSelect>
          </Field>

          <Field className="gap-1.5">
            <FieldLabel
              htmlFor="booking-customer-price-notes"
              className="text-xs font-semibold text-foreground"
            >
              Pilgrim-Facing Inclusions &amp; Price Note
            </FieldLabel>
            <Textarea
              id="booking-customer-price-notes"
              rows={2}
              value={customerPriceNotes}
              onChange={(e) => setCustomerPriceNotes(e.target.value)}
              placeholder="Shown on the public status tracker and official confirmation voucher..."
              className="text-xs"
            />
          </Field>

          {/* Super-Admin Only Wholesale Supplier Cost & Commission Controls (T-061) */}
          {isSuperAdmin && (
            <div className="flex flex-col gap-3 rounded-xl border border-gold-border bg-secondary/50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <ShieldCheck className="size-3.5 text-gold-text" aria-hidden="true" />
                  <span>Wholesale Supplier &amp; Margin (Super Admin Only)</span>
                </span>
                {parsedSupplierNet > 0 && (
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      previewMarginPkr >= 0
                        ? "text-status-success"
                        : "text-status-danger"
                    }`}
                  >
                    Margin: PKR {previewMarginPkr.toLocaleString("en-PK")}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field className="gap-1.5">
                  <FieldLabel
                    htmlFor="booking-supplier-id"
                    className="text-[11px] font-semibold text-foreground"
                  >
                    B2B Supplier
                  </FieldLabel>
                  <NativeSelect
                    id="booking-supplier-id"
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full [&_select]:h-9 [&_select]:bg-background [&_select]:text-xs"
                  >
                    <NativeSelectOption value="">
                      Unassigned / Direct
                    </NativeSelectOption>
                    {suppliers.map((sup) => (
                      <NativeSelectOption key={sup.id} value={sup.id}>
                        {sup.name} ({sup.codePrefix})
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>

                <Field className="gap-1.5">
                  <FieldLabel
                    htmlFor="booking-supplier-net-pkr"
                    className="text-[11px] font-semibold text-foreground"
                  >
                    Wholesale Supplier Net Cost (PKR)
                  </FieldLabel>
                  <Input
                    id="booking-supplier-net-pkr"
                    type="number"
                    min={0}
                    step={500}
                    value={supplierNetCostInput}
                    onChange={(e) => setSupplierNetCostInput(e.target.value)}
                    placeholder="0"
                    className="bg-background font-mono text-xs tabular-nums"
                  />
                </Field>
              </div>

              {isBelowNet && (
                <label
                  htmlFor="booking-allow-below-net"
                  className="flex cursor-pointer items-start gap-2 rounded-lg border border-status-danger-border bg-status-danger-bg p-2.5 text-[11px] text-status-danger"
                >
                  <Checkbox
                    id="booking-allow-below-net"
                    checked={allowBelowNetCost}
                    onCheckedChange={(checked) =>
                      setAllowBelowNetCost(Boolean(checked))
                    }
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="block">Below Supplier Net Cost Warning</strong>
                    Authorize loss-leader booking below PKR{" "}
                    {parsedSupplierNet.toLocaleString("en-PK")} net cost.
                  </span>
                </label>
              )}

              <Field className="gap-1.5">
                <FieldLabel
                  htmlFor="booking-internal-admin-notes"
                  className="text-[11px] font-semibold text-foreground"
                >
                  Confidential Desk Notes (Super Admin Only)
                </FieldLabel>
                <Textarea
                  id="booking-internal-admin-notes"
                  rows={2}
                  value={internalAdminNotes}
                  onChange={(e) => setInternalAdminNotes(e.target.value)}
                  placeholder="PNR remarks, supplier confirmation code, or internal cost notes..."
                  className="bg-background text-xs"
                />
              </Field>
            </div>
          )}

          {pricingFeedback && (
            <Alert
              variant={pricingFeedback.tone === "error" ? "destructive" : "default"}
              className={`p-2.5 text-xs ${
                pricingFeedback.tone === "error"
                  ? "border-status-danger-border bg-status-danger-bg text-status-danger"
                  : "border-status-success-border bg-status-success-bg text-status-success"
              }`}
            >
              {pricingFeedback.tone === "error" ? (
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              )}
              <AlertDescription className="text-xs text-current">
                {pricingFeedback.message}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              disabled={savingPricing}
              onClick={() => handleSavePricing()}
              className="flex-1 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Save className="size-3.5" aria-hidden="true" />
              <span>{savingPricing ? "Saving..." : "Save Pricing & Stage"}</span>
            </Button>

            {application.status !== "approved" && (
              <Button
                type="button"
                variant="outline"
                disabled={savingPricing}
                onClick={() => handleSavePricing("approved")}
                className="border-status-success-border bg-status-success-bg text-xs font-semibold text-status-success hover:bg-status-success-bg/80"
              >
                <Check className="size-3.5" aria-hidden="true" />
                <span>Save &amp; Approve</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 2. VERIFIED PAYMENTS LEDGER & RECEIPT ENTRY */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border bg-secondary/30 pb-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                <Receipt className="size-4 text-primary" aria-hidden="true" />
                <span>Payments &amp; Bank Receipts Ledger</span>
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Append-only verified PKR payments against this booking.
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono text-xs tabular-nums">
              {paymentsHistory.length} Entries
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 pt-4">
          {paymentsHistory.length > 0 ? (
            <div className="flex flex-col gap-2">
              {paymentsHistory.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <TabularPrice
                      amount={p.amountPkr}
                      className="text-sm font-bold text-foreground"
                    />
                    {p.verifiedAt ? (
                      <Badge
                        variant="outline"
                        className="border-status-success-border bg-status-success-bg text-[11px] font-semibold text-status-success"
                      >
                        Verified
                      </Badge>
                    ) : (
                      <Button
                        type="button"
                        size="xs"
                        disabled={verifyingPaymentId === p.id}
                        onClick={() => handleVerifyPayment(p.id)}
                        className="bg-status-info-bg text-status-info border border-status-info-border hover:bg-status-info-bg/80 text-[11px] font-semibold"
                      >
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        <span>
                          {verifyingPaymentId === p.id
                            ? "Verifying..."
                            : "Verify Receipt"}
                        </span>
                      </Button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span>{PAYMENT_METHOD_LABELS[p.paymentMethod]}</span>
                    {p.bankReference && (
                      <span className="font-mono text-foreground">
                        Ref: {p.bankReference}
                      </span>
                    )}
                    {p.receiptR2Key && (
                      <span className="font-mono text-primary truncate max-w-[220px]">
                        R2: {p.receiptR2Key}
                      </span>
                    )}
                  </div>
                  {p.notes && (
                    <p className="text-[11px] text-muted-foreground">{p.notes}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-border bg-background p-4 text-center text-xs text-muted-foreground">
              No bank transfers or cash receipts recorded yet.
            </div>
          )}

          {/* Record Payment Form */}
          <form
            onSubmit={handleRecordPayment}
            className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/35 p-3.5"
          >
            <span className="text-xs font-bold text-foreground">
              Record New Payment Receipt
            </span>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="payment-amount-pkr"
                  className="text-[11px] font-semibold text-foreground"
                >
                  Amount Received (PKR) *
                </label>
                <Input
                  id="payment-amount-pkr"
                  type="number"
                  min={1}
                  step={500}
                  value={paymentAmountInput}
                  onChange={(e) => setPaymentAmountInput(e.target.value)}
                  placeholder="e.g. 100000"
                  className="bg-background font-mono text-xs tabular-nums"
                />
              </div>

              <Field className="gap-1">
                <FieldLabel
                  htmlFor="payment-method-select"
                  className="text-[11px] font-semibold text-foreground"
                >
                  Payment Channel
                </FieldLabel>
                <NativeSelect
                  id="payment-method-select"
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(
                      e.target.value as PaymentHistoryRow["paymentMethod"]
                    )
                  }
                  className="w-full [&_select]:h-9 [&_select]:bg-background [&_select]:text-xs"
                >
                  <NativeSelectOption value="bank_transfer">
                    Bank Transfer (IBFT / Meezan)
                  </NativeSelectOption>
                  <NativeSelectOption value="cash_lahore_hq">
                    Cash at Lahore HQ
                  </NativeSelectOption>
                  <NativeSelectOption value="cheque_pay_order">
                    Cheque / Pay Order
                  </NativeSelectOption>
                  <NativeSelectOption value="online_gateway">
                    Online Gateway
                  </NativeSelectOption>
                  <NativeSelectOption value="other">
                    Other Method
                  </NativeSelectOption>
                </NativeSelect>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="payment-bank-ref"
                  className="text-[11px] font-semibold text-foreground"
                >
                  Bank TID / Receipt Ref
                </label>
                <Input
                  id="payment-bank-ref"
                  type="text"
                  value={bankReference}
                  onChange={(e) => setBankReference(e.target.value)}
                  placeholder="e.g. MZN-8841920"
                  className="bg-background font-mono text-xs"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="payment-receipt-upload"
                  className="text-[11px] font-semibold text-foreground"
                >
                  Upload Receipt Proof (Private R2)
                </label>
                <label
                  htmlFor="payment-receipt-upload"
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground hover:bg-secondary"
                >
                  <Upload className="size-3.5 text-primary" aria-hidden="true" />
                  <span>
                    {uploadingReceipt
                      ? "Uploading..."
                      : receiptR2Key
                        ? "Receipt Attached"
                        : "Select JPG/PNG/PDF"}
                  </span>
                </label>
                <input
                  id="payment-receipt-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleReceiptUpload}
                  className="sr-only"
                />
              </div>
            </div>

            {receiptR2Key && (
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="payment-receipt-r2-key"
                  className="text-[11px] font-semibold text-foreground"
                >
                  Private Receipt R2 Key
                </label>
                <Input
                  id="payment-receipt-r2-key"
                  type="text"
                  value={receiptR2Key}
                  onChange={(e) => setReceiptR2Key(e.target.value)}
                  className="bg-background font-mono text-[11px]"
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="payment-notes"
                className="text-[11px] font-semibold text-foreground"
              >
                Ledger Note
              </label>
              <Input
                id="payment-notes"
                type="text"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder="e.g. Advance booking deposit verified by accounts"
                className="bg-background text-xs"
              />
            </div>

            {paymentFeedback && (
              <Alert
                variant={paymentFeedback.tone === "error" ? "destructive" : "default"}
                className={`p-2.5 text-xs ${
                  paymentFeedback.tone === "error"
                    ? "border-status-danger-border bg-status-danger-bg text-status-danger"
                    : "border-status-success-border bg-status-success-bg text-status-success"
                }`}
              >
                {paymentFeedback.tone === "error" ? (
                  <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                )}
                <AlertDescription className="text-xs text-current">
                  {paymentFeedback.message}
                </AlertDescription>
              </Alert>
            )}

            <Button
              type="submit"
              disabled={recordingPayment || currentTotalPkr <= 0}
              className="bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Receipt className="size-3.5" aria-hidden="true" />
              <span>
                {recordingPayment
                  ? "Recording..."
                  : "Record & Verify Payment"}
              </span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 3. PILGRIM DISPATCH, VOUCHER GATE & DOCUMENT PORTAL */}
      <Card className="border-border bg-card shadow-xs">
        <CardHeader className="border-b border-border bg-secondary/30 pb-3">
          <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            <span>Voucher Gate &amp; Pilgrim Dispatch</span>
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-3.5 pt-4">
          {voucherGate.allowed ? (
            <div className="flex flex-col gap-2.5 rounded-xl border border-status-success-border bg-status-success-bg/70 p-3.5 text-xs text-status-success">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold">{voucherGate.paymentBanner}</span>
                <span className="font-mono font-semibold tabular-nums">
                  Paid PKR {voucherGate.verifiedAmountPaidPkr.toLocaleString("en-PK")}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  className="bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                  render={
                    <Link href={`/admin/applications/${application.id}/voucher`} />
                  }
                  nativeButton={false}
                >
                  <Printer className="size-3.5" aria-hidden="true" />
                  <span>Open &amp; Print Voucher</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={issuingVoucher}
                  onClick={handleIssueVoucherToken}
                  className="border-status-success-border bg-card text-xs font-semibold text-status-success hover:bg-secondary"
                >
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  <span>
                    {issuingVoucher
                      ? "Issuing..."
                      : issuedVoucherUrl
                        ? "Refresh QR Link"
                        : "Issue Public QR Link"}
                  </span>
                </Button>

                {issuedVoucherUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCopyVoucherUrl}
                    className="border-border bg-card text-xs text-foreground hover:bg-secondary"
                  >
                    {copiedVoucher ? (
                      <Check className="size-3.5 text-status-success" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedVoucher ? "Copied" : "Copy Public Voucher"}</span>
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-gold-border bg-accent/60 p-3.5 text-xs text-gold-text">
              <Lock className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <span className="font-bold text-foreground">
                  Confirmation Voucher Locked
                </span>
                <span>{voucherGate.message}</span>
              </div>
            </div>
          )}

          {/* Direct WhatsApp + Email Summary */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3.5">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="booking-summary-email"
                className="text-[11px] font-semibold text-foreground"
              >
                Pilgrim Email for Booking Summary
              </label>
              <div className="flex gap-2">
                <Input
                  id="booking-summary-email"
                  type="email"
                  value={recipientEmailOverride}
                  onChange={(e) => setRecipientEmailOverride(e.target.value)}
                  placeholder="pilgrim@example.com"
                  className="text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={sendingEmail || currentTotalPkr <= 0}
                  onClick={handleSendSummaryEmail}
                  className="shrink-0 text-xs font-semibold"
                >
                  <Mail className="size-3.5" aria-hidden="true" />
                  <span>{sendingEmail ? "Sending..." : "Email Summary"}</span>
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-status-success-border bg-status-success-bg px-3 py-1.5 text-xs font-semibold text-status-success hover:bg-status-success-bg/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <MessageCircle className="size-3.5" aria-hidden="true" />
                  <span>1-Click WhatsApp Summary</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              )}

              {portalPath && (
                <Button
                  size="sm"
                  variant="outline"
                  className="min-h-9 border-gold-border text-xs font-semibold text-primary hover:bg-secondary"
                  render={<Link href={portalPath} target="_blank" />}
                  nativeButton={false}
                >
                  <FolderCheck className="size-3.5 text-primary" aria-hidden="true" />
                  <span>Pilgrim Docs Portal</span>
                  <Send className="size-3" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>

          {dispatchFeedback && (
            <Alert
              variant={dispatchFeedback.tone === "error" ? "destructive" : "default"}
              className={`p-2.5 text-xs ${
                dispatchFeedback.tone === "error"
                  ? "border-status-danger-border bg-status-danger-bg text-status-danger"
                  : "border-status-success-border bg-status-success-bg text-status-success"
              }`}
            >
              {dispatchFeedback.tone === "error" ? (
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              )}
              <AlertDescription className="text-xs text-current">
                {dispatchFeedback.message}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
