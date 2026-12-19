"use client"

import * as React from "react"
import NextImage, { type ImageProps } from "next/image"
import { Check, PlaneLanding } from "lucide-react"
import { ArabicText } from "@/components/public/arabic-text"
import { formatPkr } from "@/components/public/public-utils"
import { VisaEstimatorCard } from "@/components/public/visa-estimator-card"
import {
  VISA_BUILDER_FALLBACK_RATE_LABEL,
  type NormalizedVisaTierRow,
} from "@/components/seo/guides-visa-data"
import { LIVE_RATE_CONFIRMATION_LABEL } from "@/lib/constants/brand"
import { cn } from "@/lib/utils"

export interface VisaConsularWorkbenchProps {
  tierRows: ReadonlyArray<NormalizedVisaTierRow>
  whatsappNumber: string
}

type VisaTierKey = "short_term" | "long_term"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

function EVisaQrEmblem(): React.ReactElement {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className="size-12 shrink-0 text-primary"
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="14"
        height="14"
        rx="2"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <rect
        x="7.5"
        y="7.5"
        width="5"
        height="5"
        rx="0.75"
        fill="currentColor"
      />
      <rect
        x="31"
        y="3"
        width="14"
        height="14"
        rx="2"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <rect
        x="35.5"
        y="7.5"
        width="5"
        height="5"
        rx="0.75"
        fill="currentColor"
      />
      <rect
        x="3"
        y="31"
        width="14"
        height="14"
        rx="2"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <rect
        x="7.5"
        y="35.5"
        width="5"
        height="5"
        rx="0.75"
        fill="currentColor"
      />
      <rect x="21" y="5" width="3.5" height="3.5" fill="currentColor" />
      <rect x="21" y="12" width="3.5" height="5" fill="currentColor" />
      <rect
        x="21"
        y="21"
        width="6"
        height="6"
        rx="1"
        className="fill-gold-text"
      />
      <rect x="5" y="21" width="5" height="3.5" fill="currentColor" />
      <rect x="13" y="22" width="4" height="4" fill="currentColor" />
      <rect x="31" y="21" width="4" height="4" fill="currentColor" />
      <rect x="39" y="21" width="6" height="3.5" fill="currentColor" />
      <rect x="21" y="31" width="4" height="4" fill="currentColor" />
      <rect x="28" y="31" width="5" height="3.5" fill="currentColor" />
      <rect x="38" y="29" width="7" height="5" fill="currentColor" />
      <rect x="22" y="39" width="5" height="6" fill="currentColor" />
      <rect x="31" y="38" width="4" height="7" fill="currentColor" />
      <rect x="39" y="38" width="6" height="7" fill="currentColor" />
    </svg>
  )
}

const EVISA_SPECIMEN_REQUIREMENTS: ReadonlyArray<{
  step: string
  content: React.ReactNode
}> = [
  {
    step: "01",
    content:
      "Passport valid 6+ months & white-background photo (same rate for infants).",
  },
  {
    step: "02",
    content: (
      <>
        5-minute phone scan via{" "}
        <a
          href="#saudi-bio-fingerprint-guide"
          className="font-semibold text-primary underline decoration-gold-text/60 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
        >
          Saudi Visa Bio app
        </a>{" "}
        (ages 6 to 80).
      </>
    ),
  },
  {
    step: "03",
    content:
      "Carry NADRA Polio & Meningitis (ACWY-135) QR cards taken 10+ days prior.",
  },
  {
    step: "04",
    content: `Hotel-bundled Umrah visas use ${LIVE_RATE_CONFIRMATION_LABEL} for exact stay dates.`,
  },
] as const

export function VisaConsularWorkbench({
  tierRows,
  whatsappNumber,
}: VisaConsularWorkbenchProps): React.ReactElement {
  const [activeTier, setActiveTier] = React.useState<VisaTierKey>("short_term")
  const [tierOverride, setTierOverride] = React.useState<{
    tier: VisaTierKey
    nonce: number
  } | null>(null)

  const handleSelectTier = (tier: VisaTierKey) => {
    setActiveTier(tier)
    setTierOverride((prev) => ({
      tier,
      nonce: (prev?.nonce ?? 0) + 1,
    }))
  }

  const handleDerivedTierChange = React.useCallback((tier: VisaTierKey) => {
    setActiveTier(tier)
  }, [])

  return (
    <section
      aria-label="Saudi Umrah visa pricing and instant PKR calculator"
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: 2 Clean Rate Cards + 4-Row Plain-English Essentials */}
        <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {tierRows.map((row) => {
              const isActive = activeTier === row.tier
              const isShortTerm = row.tier === "short_term"
              return (
                <button
                  key={row.tier}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectTier(row.tier)}
                  className={cn(
                    "flex min-w-0 cursor-pointer flex-col justify-between gap-4 rounded-2xl p-6 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-95 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
                    isActive
                      ? "border-2 border-primary bg-card"
                      : "border border-border bg-card hover:border-primary/40"
                  )}
                >
                  <span className="flex flex-col gap-3">
                    <span className="flex items-start justify-between gap-2">
                      <span className="flex flex-col gap-0.5">
                        <span className="text-base font-bold text-primary">
                          {isShortTerm ? "Short-Term Visa" : "Long-Term Visa"}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {isShortTerm
                            ? "Up to 30 days in Saudi Arabia"
                            : "31 to 90 days in Saudi Arabia"}
                        </span>
                      </span>

                      <span
                        className={cn(
                          "shrink-0 text-xs font-semibold",
                          isActive
                            ? "rounded-full bg-primary px-2.5 py-0.5 text-primary-foreground"
                            : "text-muted-foreground"
                        )}
                      >
                        {isActive ? "Selected" : "Select"}
                      </span>
                    </span>

                    {row.pricePkr !== null ? (
                      <span className="flex flex-col gap-0.5">
                        <span className="font-mono text-3xl font-bold tracking-[-0.02em] text-primary tabular-nums">
                          {formatPkr(row.pricePkr)}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          per passport
                        </span>
                      </span>
                    ) : (
                      <span className="text-base font-bold text-primary">
                        {VISA_BUILDER_FALLBACK_RATE_LABEL}
                      </span>
                    )}
                  </span>

                  <span className="text-sm leading-relaxed text-muted-foreground">
                    {isShortTerm
                      ? "Official single-entry Saudi Umrah e-visa with mandatory medical insurance included."
                      : "Extended up-to-90-day Saudi stay with full emergency medical insurance included."}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-border bg-secondary md:col-span-5 md:aspect-auto md:min-h-[280px] md:border-r md:border-b-0">
                <Image
                  src="/brand/haramain-flights.webp"
                  alt="Saudi arrival flight wing above sunlit clouds en route to Jeddah and Madinah"
                  fill
                  sizes="(min-width: 1024px) 24vw, (min-width: 768px) 42vw, 94vw"
                  preload
                  className="object-cover"
                />
                <div className="absolute inset-x-3 bottom-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-background/95 px-3 py-1 text-xs font-semibold text-primary shadow-xs">
                    <PlaneLanding
                      className="size-3.5 shrink-0 text-gold-text"
                      aria-hidden="true"
                    />
                    <span>24 to 72h MOFA E-Visa Issuance</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 bg-background p-5 sm:p-6 md:col-span-7">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-base font-bold tracking-[-0.015em] text-primary">
                      Official Saudi Umrah E-Visa Specimen
                    </h2>
                    <ArabicText className="text-sm font-semibold text-gold-text">
                      تأشيرة عمرة إلكترونية
                    </ArabicText>
                  </div>

                  <div className="flex items-center gap-3.5 rounded-xl border border-border bg-secondary/45 p-3">
                    <div className="rounded-lg border border-gold-border/60 bg-background p-1.5">
                      <EVisaQrEmblem />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                          90-Day Validity
                        </span>
                        <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-semibold text-primary">
                          JED / MED / RUH Entry
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <Check
                          className="size-3.5 shrink-0 text-gold-text"
                          aria-hidden="true"
                        />
                        <span>
                          Printable PDF with mandatory Saudi medical insurance
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-border pt-3">
                  <span className="text-xs font-semibold text-primary">
                    4-Step Requirements &amp; Rules
                  </span>
                  <ol className="flex flex-col gap-2">
                    {EVISA_SPECIMEN_REQUIREMENTS.map((req) => (
                      <li
                        key={req.step}
                        className="flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground sm:text-sm"
                      >
                        <span className="mt-0.5 shrink-0 font-mono text-xs font-bold text-gold-text tabular-nums">
                          {req.step}
                        </span>
                        <span>{req.content}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Clean Airbnb-Grade Sticky Instant Estimator */}
        <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
          <VisaEstimatorCard
            tierRows={tierRows}
            whatsappNumber={whatsappNumber}
            selectedTierOverride={tierOverride}
            onDerivedTierChange={handleDerivedTierChange}
          />
        </div>
      </div>
    </section>
  )
}
