import * as React from "react"
import NextImage, { type ImageProps } from "next/image"
import { cn } from "@/lib/utils"

const Image = (
  typeof NextImage === "object" &&
  NextImage !== null &&
  "default" in NextImage &&
  (NextImage as { default?: React.ComponentType<ImageProps> }).default
    ? (NextImage as { default: React.ComponentType<ImageProps> }).default
    : NextImage
) as React.ComponentType<ImageProps>

const VERIFIED_LOCAL_AIRLINE_CODES = new Set([
  "sv",
  "pk",
  "pa",
  "er",
  "pf",
  "9p",
  "ek",
  "qr",
  "fz",
  "g9",
  "xy",
  "f3",
  "ov",
  "j9",
  "rx",
])

const AIRLINE_NAME_TO_CODE: Array<[RegExp, string]> = [
  [/saudia|saudi\s+arabian/i, "sv"],
  [/pakistan\s+international|\bpia\b/i, "pk"],
  [/air\s*blue/i, "pa"],
  [/serene/i, "er"],
  [/airsial|air\s+sial/i, "pf"],
  [/fly\s*jinnah/i, "9p"],
  [/emirates/i, "ek"],
  [/qatar/i, "qr"],
  [/fly\s*dubai/i, "fz"],
  [/air\s*arabia/i, "g9"],
  [/fly\s*nas/i, "xy"],
  [/fly\s*adeal/i, "f3"],
  [/salam\s*air/i, "ov"],
  [/jazeera/i, "j9"],
  [/riyadh\s*air/i, "rx"],
]

export function resolveAirlineLogoSrc(
  iataCode?: string | null,
  airlineName?: string | null,
  explicitLogoUrl?: string | null
): string | null {
  const normalizedCode = (iataCode ?? "").trim().toLowerCase()
  if (normalizedCode && VERIFIED_LOCAL_AIRLINE_CODES.has(normalizedCode)) {
    return `/airlines/${normalizedCode}.png`
  }

  if (airlineName) {
    for (const [pattern, code] of AIRLINE_NAME_TO_CODE) {
      if (pattern.test(airlineName)) {
        return `/airlines/${code}.png`
      }
    }
  }

  if (
    explicitLogoUrl &&
    explicitLogoUrl.startsWith("/") &&
    !explicitLogoUrl.includes("unsplash.com")
  ) {
    return explicitLogoUrl
  }

  return null
}

export interface AirlineLogoProps {
  iataCode?: string | null
  airlineName: string
  logoUrl?: string | null
  size?: "xs" | "sm" | "md" | "lg"
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<AirlineLogoProps["size"]>, string> = {
  xs: "h-6 w-10 px-1 py-0.5 rounded-md",
  sm: "h-8 w-12 px-1.5 py-1 rounded-lg",
  md: "h-10 w-16 px-2 py-1.5 rounded-xl",
  lg: "h-12 w-24 px-2.5 py-1.5 rounded-xl",
}

const IMG_DIMENSIONS: Record<
  NonNullable<AirlineLogoProps["size"]>,
  { width: number; height: number }
> = {
  xs: { width: 32, height: 18 },
  sm: { width: 40, height: 24 },
  md: { width: 56, height: 30 },
  lg: { width: 88, height: 38 },
}

export function AirlineLogo({
  iataCode,
  airlineName,
  logoUrl,
  size = "sm",
  className,
}: AirlineLogoProps) {
  const src = resolveAirlineLogoSrc(iataCode, airlineName, logoUrl)
  const dims = IMG_DIMENSIONS[size]
  const code = (iataCode ?? airlineName.slice(0, 2)).trim().toUpperCase()

  if (!src) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center border border-border bg-secondary font-mono text-[11px] font-semibold text-primary tabular-nums",
          SIZE_CLASSES[size],
          className
        )}
      >
        {code}
      </span>
    )
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden border border-border/70 bg-white",
        SIZE_CLASSES[size],
        className
      )}
    >
      <Image
        src={src}
        alt={`${airlineName} logo`}
        width={dims.width}
        height={dims.height}
        unoptimized
        className="max-h-full max-w-full object-contain"
      />
    </span>
  )
}
