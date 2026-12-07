"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Star,
} from "lucide-react"

import {
  recordGoogleReviewWhatsappClickAction,
  sendGoogleReviewRequestEmailAction,
} from "@/app/actions/google-review-outreach"
import { ArabicText } from "@/components/public/arabic-text"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { toast } from "@/components/ui/toast"
import { BRAND_GOOGLE_REVIEW_URL } from "@/lib/constants/brand"
import type { GoogleReviewEligibilityResult } from "@/lib/seo/google-review-qr"

export interface PostTripReviewCardProps {
  applicationId: string
  referenceNumber: string
  customerName: string
  customerEmail: string | null
  waMeHref: string | null
  reviewUrl?: string
  eligibility: GoogleReviewEligibilityResult
  lastRequestedAtIso: string | null
  lastRequestedChannel: string | null
}

interface ReviewFeedback {
  tone: "success" | "error"
  message: string
}

function formatPktTimestamp(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(date)
}

function formatOutreachChannelLabel(channel: string | null): string {
  switch (channel) {
    case "whatsapp":
      return "WhatsApp"
    case "email":
      return "Email"
    case "auto_cron_48h":
      return "Auto Email (48h)"
    default:
      return "Desk Outreach"
  }
}

export function PostTripReviewCard({
  applicationId,
  referenceNumber,
  customerName,
  customerEmail,
  waMeHref,
  reviewUrl = BRAND_GOOGLE_REVIEW_URL,
  eligibility,
  lastRequestedAtIso,
  lastRequestedChannel,
}: PostTripReviewCardProps) {
  const router = useRouter()
  const [sendingEmail, setSendingEmail] = React.useState(false)
  const [loggingWhatsapp, setLoggingWhatsapp] = React.useState(false)
  const [copiedLink, setCopiedLink] = React.useState(false)
  const [feedback, setFeedback] = React.useState<ReviewFeedback | null>(null)
  const [optimisticSent, setOptimisticSent] = React.useState<{
    sentAtIso: string
    channel: string
  } | null>(null)

  const cleanEmail = (customerEmail ?? "").trim()
  const hasUsableEmail =
    cleanEmail.length > 0 && cleanEmail.toUpperCase() !== "[REDACTED]"

  const effectiveLastSent =
    optimisticSent ??
    (lastRequestedAtIso
      ? {
          sentAtIso: lastRequestedAtIso,
          channel: lastRequestedChannel ?? "email",
        }
      : null)

  const formattedLastSent = formatPktTimestamp(
    effectiveLastSent?.sentAtIso ?? null
  )

  const statusBadge = effectiveLastSent
    ? {
        label: "Requested",
        className:
          "border-status-success-border bg-status-success-bg text-status-success",
      }
    : eligibility.isEligibleForAutoCron
      ? {
          label: "48h Window Ready",
          className:
            "border-status-info-border bg-status-info-bg text-status-info",
        }
      : eligibility.isReturned || !eligibility.hasReturnDate
        ? {
            label: "Ready Anytime",
            className: "border-gold-border bg-accent/60 text-gold-text",
          }
        : {
            label: "Pre-Return",
            className: "border-border bg-background text-muted-foreground",
          }

  const handleSendEmail = async () => {
    setFeedback(null)
    setSendingEmail(true)
    try {
      const res = await sendGoogleReviewRequestEmailAction({
        applicationId,
      })
      if (!res.success) {
        const message =
          res.error || "Failed to send post-trip Google review email."
        setFeedback({ tone: "error", message })
        toast.add({
          title: "Review email failed",
          description: message,
          type: "error",
        })
        return
      }
      setOptimisticSent({ sentAtIso: res.sentAt, channel: "email" })
      const message = `Review request email sent to ${cleanEmail} for ${referenceNumber}.`
      setFeedback({ tone: "success", message })
      toast.add({
        title: "Review email sent",
        description: message,
        type: "success",
      })
      router.refresh()
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to send post-trip Google review email."
      setFeedback({ tone: "error", message })
      toast.add({
        title: "Review email failed",
        description: message,
        type: "error",
      })
    } finally {
      setSendingEmail(false)
    }
  }

  const handleWhatsappClick = () => {
    setLoggingWhatsapp(true)
    setFeedback(null)
    void recordGoogleReviewWhatsappClickAction({ applicationId })
      .then((res) => {
        if (!res.success) {
          const message =
            res.error || "Could not record WhatsApp review outreach."
          setFeedback({ tone: "error", message })
          toast.add({
            title: "WhatsApp log warning",
            description: message,
            type: "error",
          })
          return
        }
        setOptimisticSent({ sentAtIso: res.sentAt, channel: "whatsapp" })
        const message = `WhatsApp review invitation prepared for ${customerName}.`
        setFeedback({ tone: "success", message })
        toast.add({
          title: "WhatsApp review logged",
          description: message,
          type: "success",
        })
        router.refresh()
      })
      .catch((err: unknown) => {
        const message =
          err instanceof Error
            ? err.message
            : "Could not record WhatsApp review outreach."
        setFeedback({ tone: "error", message })
      })
      .finally(() => {
        setLoggingWhatsapp(false)
      })
  }

  const handleCopyReviewLink = async () => {
    try {
      await navigator.clipboard.writeText(reviewUrl)
      setCopiedLink(true)
      toast.add({
        title: "Google review link copied",
        description: "Direct Askari 10 Google Maps review URL copied.",
        type: "success",
      })
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      setFeedback({
        tone: "error",
        message: "Clipboard access was blocked by the browser.",
      })
    }
  }

  return (
    <Card className="border-border bg-card shadow-xs">
      <CardHeader className="border-b border-border bg-secondary/30 pb-3">
        <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-foreground">
          <Star className="size-4 text-gold-text" aria-hidden="true" />
          <span>Post-Trip Google Review</span>
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Neutral feedback invitation for returning pilgrims (
          <ArabicText className="text-xs font-medium text-primary">
            تقبل الله
          </ArabicText>
          ).
        </CardDescription>
        <CardAction>
          <Badge variant="outline" className={statusBadge.className}>
            {statusBadge.label}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-3.5 pt-4">
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-background p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-foreground">
              Return Eligibility
            </span>
            {eligibility.returnDateIso && (
              <span className="font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
                {eligibility.returnDateIso}
              </span>
            )}
          </div>
          <p className="text-xs text-foreground tabular-nums">
            {eligibility.statusLabel}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Automated email sends once 48h to 14d post-return when verified
            payment and email are on file.
          </p>
        </div>

        {effectiveLastSent && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-status-success-border bg-status-success-bg/70 px-3 py-2 text-xs text-status-success">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Last requested via{" "}
                {formatOutreachChannelLabel(effectiveLastSent.channel)}
              </span>
            </span>
            {formattedLastSent && (
              <span className="text-[11px] font-medium tabular-nums">
                {formattedLastSent} PKT
              </span>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          {waMeHref ? (
            <Button
              size="sm"
              variant="outline"
              onClick={handleWhatsappClick}
              aria-busy={loggingWhatsapp}
              nativeButton={false}
              className="min-h-9 w-full justify-center border-status-success-border bg-status-success-bg text-xs font-semibold text-status-success hover:bg-status-success-bg/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:translate-y-px"
              render={
                <a href={waMeHref} target="_blank" rel="noopener noreferrer" />
              }
            >
              <MessageCircle
                className="size-3.5"
                data-icon="inline-start"
                aria-hidden="true"
              />
              <span>1-Click WhatsApp Review</span>
              <ExternalLink
                className="size-3"
                data-icon="inline-end"
                aria-hidden="true"
              />
            </Button>
          ) : (
            <p className="rounded-lg border border-border bg-background px-3 py-2 text-[11px] text-muted-foreground">
              No valid WhatsApp number is recorded on this dossier.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="default"
              disabled={sendingEmail || !hasUsableEmail}
              onClick={handleSendEmail}
              className="min-h-9 flex-1 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:translate-y-px disabled:opacity-50"
            >
              <Mail
                className="size-3.5"
                data-icon="inline-start"
                aria-hidden="true"
              />
              <span>
                {sendingEmail
                  ? "Sending Email..."
                  : effectiveLastSent
                    ? "Resend Review Email"
                    : "Send Review Email"}
              </span>
            </Button>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleCopyReviewLink}
              className="min-h-9 text-xs font-medium"
            >
              {copiedLink ? (
                <Check
                  className="size-3.5 text-status-success"
                  data-icon="inline-start"
                  aria-hidden="true"
                />
              ) : (
                <Copy
                  className="size-3.5"
                  data-icon="inline-start"
                  aria-hidden="true"
                />
              )}
              <span>{copiedLink ? "Copied Link" : "Copy Review Link"}</span>
            </Button>
          </div>

          {hasUsableEmail ? (
            <p className="text-[11px] text-muted-foreground">
              Pilgrim email:{" "}
              <span className="font-mono text-foreground">{cleanEmail}</span>
            </p>
          ) : (
            <p className="text-[11px] text-gold-text">
              Record a pilgrim email address to enable email review requests.
            </p>
          )}
        </div>

        {feedback && (
          <Alert
            variant={feedback.tone === "error" ? "destructive" : "default"}
            className={`p-2.5 text-xs ${
              feedback.tone === "error"
                ? "border-status-danger-border bg-status-danger-bg text-status-danger"
                : "border-status-success-border bg-status-success-bg text-status-success"
            }`}
          >
            {feedback.tone === "error" ? (
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            )}
            <AlertDescription className="text-xs text-current">
              {feedback.message}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
