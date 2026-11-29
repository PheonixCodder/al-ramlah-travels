import * as React from "react"
import {
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { TabularPrice } from "@/components/layout/status-badge"
import { cn } from "@/lib/utils"

export interface ExecutiveKpiData {
  collectedRevenuePkr?: number
  approvedRevenuePkr: number
  paidRevenuePkr: number
  unpaidRevenuePkr: number
  quotedPipelinePkr: number
  totalApplicationsCount: number
  customCount: number
  groupCount: number
  hajjCount: number
  whatsappIntakeCount?: number
  pendingActionCount: number
  overdueSlaCount: number
  slaOverdueHours?: number
  approvalRatePercent: number
  totalDecidedCount: number
  approvedPilgrimsCount: number
}

export function ExecutiveKpiCards({ data }: { data: ExecutiveKpiData }) {
  const collectedPkr = data.collectedRevenuePkr ?? data.paidRevenuePkr
  const slaHours =
    typeof data.slaOverdueHours === "number" &&
    Number.isFinite(data.slaOverdueHours) &&
    data.slaOverdueHours >= 1
      ? Math.floor(data.slaOverdueHours)
      : 24

  const compactFormatter = new Intl.NumberFormat("en-PK", {
    notation: "compact",
  })

  const collectionPct =
    data.approvedRevenuePkr > 0
      ? Math.min(
          100,
          Math.round((collectedPkr / data.approvedRevenuePkr) * 100)
        )
      : 0

  return (
    <div className="grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @4xl/main:grid-cols-3">
      {/* 1. Collected Revenue (Verified Cash Ledger) */}
      <Card className="@container/card border-border">
        <CardHeader>
          <CardDescription>Collected Revenue</CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold text-status-success tabular-nums @[250px]/card:text-3xl">
            <TabularPrice amount={collectedPkr} className="font-bold" />
          </CardTitle>
          <CardAction>
            <Badge
              variant="outline"
              className="border-status-success-border bg-status-success-bg text-status-success tabular-nums"
            >
              <Wallet aria-hidden="true" />
              <span>{collectionPct}% Collected</span>
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 border-t-0 bg-transparent pt-0 text-xs">
          <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
            <span>Booked: PKR {compactFormatter.format(data.approvedRevenuePkr)}</span>
            <TrendingUp
              className="size-3.5 text-status-success"
              aria-hidden="true"
            />
          </div>
          <div className="text-muted-foreground tabular-nums">
            Balance due: PKR {compactFormatter.format(data.unpaidRevenuePkr)}
          </div>
        </CardFooter>
      </Card>

      {/* 2. Quoted Pipeline */}
      <Card className="@container/card border-border">
        <CardHeader>
          <CardDescription>Quoted Pipeline</CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold text-status-info tabular-nums @[250px]/card:text-3xl">
            <TabularPrice
              amount={data.quotedPipelinePkr}
              className="font-bold"
            />
          </CardTitle>
          <CardAction>
            <Badge
              variant="outline"
              className="border-status-info-border bg-status-info-bg text-status-info"
            >
              <DollarSign aria-hidden="true" />
              <span>Active Quotes</span>
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 border-t-0 bg-transparent pt-0 text-xs">
          <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
            Open proposals awaiting confirmation
          </div>
          <div className="text-muted-foreground">
            Excludes cancelled &amp; declined dossiers
          </div>
        </CardFooter>
      </Card>

      {/* 3. Total Inquiries */}
      <Card className="@container/card border-border">
        <CardHeader>
          <CardDescription>Total Inquiries</CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold text-foreground tabular-nums @[250px]/card:text-3xl">
            {data.totalApplicationsCount.toLocaleString("en-PK")}
          </CardTitle>
          <CardAction>
            <Badge
              variant="outline"
              className="border-border bg-secondary text-primary"
            >
              <FileText aria-hidden="true" />
              <span>Intake Volume</span>
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 border-t-0 bg-transparent pt-0 text-xs">
          <div className="line-clamp-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-medium text-foreground tabular-nums">
            <span>{data.customCount} Custom</span>
            <span>{data.groupCount} Group</span>
            <span>{data.hajjCount} Hajj</span>
            {(data.whatsappIntakeCount ?? 0) > 0 && (
              <span>{data.whatsappIntakeCount} WA</span>
            )}
          </div>
          <div className="text-muted-foreground">
            Across builder, packages, tickets &amp; Hajj
          </div>
        </CardFooter>
      </Card>

      {/* 4. Awaiting Action (Configurable SLA) */}
      <Card
        className={cn(
          "@container/card",
          data.overdueSlaCount > 0
            ? "border-status-danger-border"
            : "border-border"
        )}
      >
        <CardHeader>
          <CardDescription>Awaiting Action</CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold text-foreground tabular-nums @[250px]/card:text-3xl">
            {data.pendingActionCount.toLocaleString("en-PK")}
          </CardTitle>
          <CardAction>
            <Badge
              variant="outline"
              className={cn(
                "tabular-nums",
                data.overdueSlaCount > 0
                  ? "border-status-danger-border bg-status-danger-bg text-status-danger"
                  : "border-status-warning-border bg-status-warning-bg text-status-warning"
              )}
            >
              <Clock aria-hidden="true" />
              <span>
                {data.overdueSlaCount > 0
                  ? `${data.overdueSlaCount} > ${slaHours}h SLA`
                  : `${slaHours}h SLA Target`}
              </span>
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 border-t-0 bg-transparent pt-0 text-xs">
          <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
            Pending quoting worksheet review
          </div>
          <div className="text-muted-foreground">
            {data.overdueSlaCount > 0
              ? "Prioritize overdue dossiers in Quote Desk"
              : "All pending quotes within response window"}
          </div>
        </CardFooter>
      </Card>

      {/* 5. Quote Approval Rate */}
      <Card className="@container/card border-border">
        <CardHeader>
          <CardDescription>Approval Rate</CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold text-foreground tabular-nums @[250px]/card:text-3xl">
            {Number.isFinite(data.approvalRatePercent)
              ? data.approvalRatePercent.toFixed(1)
              : "0.0"}
            %
          </CardTitle>
          <CardAction>
            <Badge
              variant="outline"
              className="border-gold-border/60 bg-accent text-gold-text"
            >
              <CheckCircle2 aria-hidden="true" />
              <span>Conversion</span>
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 border-t-0 bg-transparent pt-0 text-xs">
          <div className="line-clamp-1 font-medium text-foreground tabular-nums">
            Across {data.totalDecidedCount.toLocaleString("en-PK")} decided
            dossiers
          </div>
          <div className="text-muted-foreground">
            Approved vs. declined &amp; cancelled outcomes
          </div>
        </CardFooter>
      </Card>

      {/* 6. Pilgrims Approved */}
      <Card className="@container/card border-border">
        <CardHeader>
          <CardDescription>Pilgrims Approved</CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold text-foreground tabular-nums @[250px]/card:text-3xl">
            {data.approvedPilgrimsCount.toLocaleString("en-PK")}
          </CardTitle>
          <CardAction>
            <Badge
              variant="outline"
              className="border-primary/25 bg-primary/10 text-primary"
            >
              <Users aria-hidden="true" />
              <span>Passports</span>
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 border-t-0 bg-transparent pt-0 text-xs">
          <div className="line-clamp-1 font-medium text-foreground">
            Confirmed passports in pipeline
          </div>
          <div className="text-muted-foreground">
            Adults, children &amp; infants in approved bookings
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}
