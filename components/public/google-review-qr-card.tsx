import * as React from "react"
import { ExternalLink, MapPin, QrCode } from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import {
  BRAND_GOOGLE_REVIEW_URL,
  BRAND_OFFICE_ADDRESS,
} from "@/lib/constants/brand"
import { cn } from "@/lib/utils"

export interface GoogleReviewQrCardProps {
  qrSvg: string
  variant?: "contact" | "voucher"
  reviewUrl?: string
  officeAddress?: string
  className?: string
}

/**
 * Policy-compliant Google Maps review QR card (`Spec 0042` AC-4, `OD-10`).
 * Displays a deterministic server-generated Haramain SVG QR code and direct
 * write-a-review link without fabricated star counts or incentives.
 */
export function GoogleReviewQrCard({
  qrSvg,
  variant = "contact",
  reviewUrl,
  officeAddress,
  className,
}: GoogleReviewQrCardProps): React.ReactElement {
  const isVoucher = variant === "voucher"
  const safeReviewUrl = reviewUrl?.trim() || BRAND_GOOGLE_REVIEW_URL
  const resolvedOfficeAddress = officeAddress?.trim() || BRAND_OFFICE_ADDRESS

  return (
    <section
      aria-labelledby="google-review-qr-heading"
      className={cn(
        "rounded-2xl border border-gold-border/60 bg-card shadow-xs",
        isVoucher
          ? "mt-6 p-5 sm:p-6 print:mt-4 print:break-inside-avoid print:rounded-xl print:p-4 print:shadow-none"
          : "p-6 sm:p-8",
        className
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-5 sm:flex-row sm:items-center",
          isVoucher ? "sm:gap-6" : "sm:gap-8"
        )}
      >
        <div
          role="img"
          aria-label="QR code to write a Google Maps review for Al Ramlah Travels"
          className={cn(
            "shrink-0 self-start overflow-hidden rounded-xl border border-gold-border/60 bg-accent/30 p-2.5 shadow-2xs sm:self-center [&_svg]:block [&_svg]:h-auto [&_svg]:w-full",
            isVoucher ? "w-32 sm:w-36" : "w-40 sm:w-44"
          )}
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
              <MapPin
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
              <span>Verified Askari 10, Lahore HQ</span>
            </div>
            <ArabicText className="text-base text-gold-text">
              تَقَبَّلَ اللَّهُ مِنَّا وَمِنْكُمْ
            </ArabicText>
          </div>

          <div className="flex flex-col gap-1.5">
            <h2
              id="google-review-qr-heading"
              className={cn(
                "font-display font-bold tracking-tight text-primary",
                isVoucher ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"
              )}
            >
              {isVoucher
                ? "Share Your Pilgrimage Experience"
                : "Share Your Experience With Our Lahore Desk"}
            </h2>
            <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {isVoucher
                ? "May Allah accept your pilgrimage and prayers. Once you return home, scan this QR code or open our Google Maps link to share honest feedback about your journey with our Askari 10 team."
                : "Returning from Makkah and Madinah or visited our Askari 10, Lahore Cantt office? Scan this QR code with your phone camera or open the review link to share honest feedback on Google Maps for fellow Pakistani families."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs leading-relaxed text-muted-foreground">
              {resolvedOfficeAddress}
            </p>

            <a
              href={safeReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none print:hidden"
            >
              <QrCode className="size-4 shrink-0 text-gold" aria-hidden="true" />
              <span>Write a Google Review</span>
              <ExternalLink
                className="size-3.5 shrink-0 text-gold"
                aria-hidden="true"
              />
            </a>

            <p className="hidden text-xs font-medium text-primary print:block">
              Scan the QR code above with your phone camera to post feedback on
              Google Maps.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
