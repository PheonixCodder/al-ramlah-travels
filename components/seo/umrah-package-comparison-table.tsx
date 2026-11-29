import * as React from "react"
import Link from "next/link"
import { ArrowRight, Building2, Plane } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { PublicGroupPackageDto } from "@/lib/seo/public-queries"
import {
  formatTierPriceOrOnRequest,
  TIER_DISPLAY_LABELS,
} from "@/components/seo/umrah-pricing-helpers"

export interface UmrahPackageComparisonTableProps {
  packages: ReadonlyArray<PublicGroupPackageDto>
  caption?: string
}

/**
 * Server-rendered semantic HTML `<table>` comparing all active fixed-departure Umrah packages
 * across `Sharing`, `Quad`, `Triple`, `Double`, and `Infant (<2 yrs)` PKR tiers (`Spec 0025` §3 `#2`, `OD-09b`, `OD-09d`).
 */
export function UmrahPackageComparisonTable({
  packages,
  caption = "2026–2027 Fixed-Departure Group Umrah Packages in Pakistani Rupees (PKR) — Adult Occupancy & Infant Tariffs",
}: UmrahPackageComparisonTableProps): React.ReactElement {
  return (
    <Card className="gap-0 rounded-2xl border border-border py-0 ring-0 shadow-xs">
      <div
        tabIndex={0}
        className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <Table className="min-w-[920px] caption-top text-left text-xs sm:text-sm">
          <TableCaption className="mt-0 border-b border-border bg-secondary/65 px-4 py-3 text-left text-xs font-medium text-muted-foreground">
            {caption}
          </TableCaption>
          <TableHeader className="bg-secondary">
            <TableRow className="border-border hover:bg-secondary">
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-4 py-3.5 font-bold text-primary"
              >
                Package &amp; Duration
              </TableHead>
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-4 py-3.5 font-bold text-primary"
              >
                Haramain Hotels &amp; Airline
              </TableHead>
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-3.5 py-3.5 font-bold text-primary"
              >
                Sharing
              </TableHead>
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-3.5 py-3.5 font-bold text-primary"
              >
                Quint (5-Bed)
              </TableHead>
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-3.5 py-3.5 font-bold text-primary"
              >
                Quad (4-Bed)
              </TableHead>
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-3.5 py-3.5 font-bold text-primary"
              >
                Triple (3-Bed)
              </TableHead>
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-3.5 py-3.5 font-bold text-primary"
              >
                Double (2-Bed)
              </TableHead>
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-3.5 py-3.5 font-bold text-primary"
              >
                Infant (&lt;2 yrs)
              </TableHead>
              <TableHead
                scope="col"
                className="h-auto whitespace-normal px-4 py-3.5 text-right font-bold text-primary"
              >
                Next Departure
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="text-foreground">
            {packages.length === 0 ? (
              <TableRow className="border-border hover:bg-transparent">
                <TableCell
                  colSpan={9}
                  className="whitespace-normal px-4 py-8 text-center text-sm text-muted-foreground"
                >
                  Seasonal fixed-departure group seat blocks are currently
                  refreshing.{" "}
                  <Link
                    href="/?preset=complete_umrah#journey-builder"
                    className="inline-flex min-h-6 items-center rounded-sm font-semibold text-primary underline decoration-gold-text/50 underline-offset-4 transition-colors hover:text-gold-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                  >
                    Configure a custom flexible-date Umrah itinerary
                  </Link>{" "}
                  for a live PKR quotation.
                </TableCell>
              </TableRow>
            ) : (
              packages.map((pkg) => {
                const sharing = formatTierPriceOrOnRequest(pkg.sharingPricePkr)
                const quint = formatTierPriceOrOnRequest(pkg.quintPricePkr)
                const quad = formatTierPriceOrOnRequest(pkg.quadPricePkr)
                const triple = formatTierPriceOrOnRequest(pkg.triplePricePkr)
                const double = formatTierPriceOrOnRequest(pkg.doublePricePkr)
                const infant = formatTierPriceOrOnRequest(pkg.infantPricePkr)
                const makkahName =
                  pkg.makkahHotel?.name ?? pkg.makkahHotelNameSnapshot ?? null
                const makkahDist =
                  pkg.makkahHotel?.distanceLabel ??
                  (pkg.makkahIsShuttle
                    ? "Haram Shuttle"
                    : typeof pkg.makkahDistanceMeters === "number"
                      ? `${pkg.makkahDistanceMeters}m Walk`
                      : null)
                const madinahName =
                  pkg.madinahHotel?.name ?? pkg.madinahHotelNameSnapshot ?? null
                const madinahDist =
                  pkg.madinahHotel?.distanceLabel ??
                  (pkg.madinahIsShuttle
                    ? "Markaziyah Shuttle"
                    : typeof pkg.madinahDistanceMeters === "number"
                      ? `${pkg.madinahDistanceMeters}m Walk`
                      : null)
                const nextBatch =
                  pkg.departures.find(
                    (dep) =>
                      (dep.status === "open" || dep.status === "filling_fast") &&
                      dep.seatsRemaining > 0
                  ) ?? pkg.departures[0]

                return (
                  <TableRow
                    key={pkg.id}
                    className="border-border hover:bg-secondary/50"
                  >
                    <TableCell className="whitespace-normal px-4 py-4 align-top">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-gold-text">
                          {TIER_DISPLAY_LABELS[pkg.tier]}
                        </span>
                        <Link
                          href={`/umrah-packages/${pkg.slug}`}
                          className="inline-flex min-h-6 items-center rounded-sm font-display text-sm font-bold text-primary transition-colors hover:text-gold-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none sm:text-base"
                        >
                          {pkg.title}
                        </Link>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          <span className="font-mono font-semibold text-foreground">
                            {pkg.durationDays}
                          </span>{" "}
                          Days (
                          <span className="font-mono">{pkg.makkahNights}</span>N
                          Makkah,{" "}
                          <span className="font-mono">{pkg.madinahNights}</span>N
                          Madinah)
                        </span>
                        {pkg.packageMode === "land_only" ? (
                          <Badge
                            variant="secondary"
                            className="h-auto w-fit rounded-md px-2 py-0.5 text-xs font-semibold text-primary"
                          >
                            Land-Only
                          </Badge>
                        ) : null}
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-normal px-4 py-4 align-top text-xs text-muted-foreground">
                      <div className="flex flex-col gap-1.5">
                        <span className="inline-flex items-start gap-1.5">
                          <Building2
                            className="mt-0.5 size-3.5 shrink-0 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="text-foreground">Makkah:</strong>{" "}
                            {makkahName
                              ? makkahDist
                                ? `${makkahName} (${makkahDist})`
                                : makkahName
                              : "Verified Haramain Contract Hotel"}
                          </span>
                        </span>
                        <span className="inline-flex items-start gap-1.5">
                          <Building2
                            className="mt-0.5 size-3.5 shrink-0 text-gold-text"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="text-foreground">Madinah:</strong>{" "}
                            {madinahName
                              ? madinahDist
                                ? `${madinahName} (${madinahDist})`
                                : madinahName
                              : "Verified Markaziyah Hotel"}
                          </span>
                        </span>
                        {pkg.packageMode === "land_only" ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-gold-text">
                            Ground Package (Flights Excluded)
                          </span>
                        ) : pkg.airline ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                            <Plane
                              className="size-3.5 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span>
                              {pkg.airline.name} (
                              <span className="font-mono tabular-nums">
                                {pkg.airline.iataCode}
                              </span>
                              )
                            </span>
                          </span>
                        ) : null}
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-normal px-3.5 py-4 align-top font-semibold">
                      {sharing.isBookable ? (
                        <span className="font-mono text-primary tabular-nums">
                          {sharing.label}
                        </span>
                      ) : (
                        <span className="text-gold-text">On Request</span>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-normal px-3.5 py-4 align-top font-semibold">
                      {quint.isBookable ? (
                        <span className="font-mono text-primary tabular-nums">
                          {quint.label}
                        </span>
                      ) : (
                        <span className="text-gold-text">On Request</span>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-normal px-3.5 py-4 align-top font-bold">
                      {quad.isBookable ? (
                        <span className="font-mono text-primary tabular-nums">
                          {quad.label}
                        </span>
                      ) : (
                        <span className="font-semibold text-gold-text">
                          On Request
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-normal px-3.5 py-4 align-top font-semibold">
                      {triple.isBookable ? (
                        <span className="font-mono text-primary tabular-nums">
                          {triple.label}
                        </span>
                      ) : (
                        <span className="text-gold-text">On Request</span>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-normal px-3.5 py-4 align-top font-semibold">
                      {double.isBookable ? (
                        <span className="font-mono text-primary tabular-nums">
                          {double.label}
                        </span>
                      ) : (
                        <span className="text-gold-text">On Request</span>
                      )}
                    </TableCell>

                    <TableCell className="whitespace-normal px-3.5 py-4 align-top">
                      <div className="flex flex-col gap-0.5">
                        {infant.isBookable ? (
                          <span className="font-mono font-semibold text-foreground tabular-nums">
                            {infant.label}
                          </span>
                        ) : (
                          <span className="font-semibold text-gold-text">
                            On Request
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          0 bed · 0 seat
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="whitespace-normal px-4 py-4 text-right align-top">
                      <div className="flex flex-col items-end gap-1.5">
                        {nextBatch ? (
                          <>
                            <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                              {nextBatch.departureDate}
                            </span>
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {nextBatch.departureCity?.airportCode ?? "PAK"} ·{" "}
                              {nextBatch.seatsRemaining > 0
                                ? `${nextBatch.seatsRemaining} seats`
                                : "Sold Out"}
                            </span>
                          </>
                        ) : pkg.packageMode === "land_only" ? (
                          <span className="text-xs font-medium text-primary">
                            Flexible Arrival
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-gold-text">
                            Dates Releasing Soon
                          </span>
                        )}
                        <Link
                          href={`/umrah-packages/${pkg.slug}`}
                          className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-primary/25 bg-secondary px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-85 motion-reduce:transition-none"
                        >
                          <span>Details</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}
