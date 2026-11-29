"use client"

import * as React from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  XAxis,
  YAxis,
} from "recharts"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

export interface StatusDistributionItem {
  name: string
  count: number
  pkrValue: number
  color: string
}

export interface PillarDemandItem {
  pillar: string
  inquiries: number
  fillColor: string
}

export interface MonthlyRevenueTrajectoryItem {
  monthKey: string
  monthLabel: string
  collectedPkr: number
  approvedPkr: number
  quotedPkr: number
}

export interface LeadSourceBreakdownItem {
  source: string
  inquiries: number
  approvedCount: number
  fillColor: string
}

export interface DashboardChartsProps {
  statusData: StatusDistributionItem[]
  pillarData: PillarDemandItem[]
  monthlyTrajectoryData?: MonthlyRevenueTrajectoryItem[]
  leadSourceData?: LeadSourceBreakdownItem[]
}

const trajectoryChartConfig = {
  collectedPkr: {
    label: "Collected Cash (PKR)",
    color: "var(--chart-1)",
  },
  approvedPkr: {
    label: "Approved Bookings (PKR)",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

const leadSourceChartConfig = {
  inquiries: {
    label: "Total Leads",
    color: "var(--chart-1)",
  },
  approvedCount: {
    label: "Approved Bookings",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

const pipelineChartConfig = {
  pkrValue: {
    label: "Pipeline Value (PKR)",
    color: "var(--chart-1)",
  },
  count: {
    label: "Dossiers",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

const pillarChartConfig = {
  inquiries: {
    label: "Pillar Inclusions",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

function formatPkrCompact(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`
  if (val >= 1_000) return `${(val / 1_000).toFixed(0)}k`
  return `${val}`
}

export function DashboardCharts({
  statusData,
  pillarData,
  monthlyTrajectoryData = [],
  leadSourceData = [],
}: DashboardChartsProps) {
  const trajectoryTotalCollected = React.useMemo(
    () => monthlyTrajectoryData.reduce((sum, m) => sum + m.collectedPkr, 0),
    [monthlyTrajectoryData]
  )

  const totalLeads = React.useMemo(
    () => leadSourceData.reduce((sum, s) => sum + s.inquiries, 0),
    [leadSourceData]
  )

  const totalPipelineDossiers = React.useMemo(
    () => statusData.reduce((sum, s) => sum + s.count, 0),
    [statusData]
  )

  return (
    <div className="flex flex-col gap-6">
      {/* Row 1: Bookings & Revenue Trend AreaChart + Applications by Source BarChart */}
      {(monthlyTrajectoryData.length > 0 || leadSourceData.length > 0) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="@container/card min-w-0 border-border lg:col-span-7">
            <CardHeader>
              <CardTitle>Bookings &amp; Revenue Trajectory (PKT)</CardTitle>
              <CardDescription>
                6-month Asia/Karachi comparison of verified cash collected vs.
                approved bookings
              </CardDescription>
              <CardAction>
                <Badge variant="outline" className="text-xs tabular-nums">
                  <span className="font-mono font-semibold">
                    PKR {formatPkrCompact(trajectoryTotalCollected)}
                  </span>{" "}
                  Cash
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="px-2 pt-2 sm:px-6">
              <ChartContainer
                config={trajectoryChartConfig}
                className="aspect-auto h-[260px] w-full"
              >
                <AreaChart
                  accessibilityLayer
                  data={monthlyTrajectoryData}
                  margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="fillCollected"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--color-collectedPkr)"
                        stopOpacity={0.75}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-collectedPkr)"
                        stopOpacity={0.08}
                      />
                    </linearGradient>
                    <linearGradient
                      id="fillApproved"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--color-approvedPkr)"
                        stopOpacity={0.65}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-approvedPkr)"
                        stopOpacity={0.08}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="monthLabel"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tickFormatter={formatPkrCompact}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Area
                    dataKey="approvedPkr"
                    type="monotone"
                    fill="url(#fillApproved)"
                    stroke="var(--color-approvedPkr)"
                    strokeWidth={2}
                  />
                  <Area
                    dataKey="collectedPkr"
                    type="monotone"
                    fill="url(#fillCollected)"
                    stroke="var(--color-collectedPkr)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
          </Card>

          <Card className="@container/card min-w-0 border-border lg:col-span-5">
            <CardHeader>
              <CardTitle>Applications by Source</CardTitle>
              <CardDescription>
                Lead volume vs. approved bookings across intake channels
              </CardDescription>
              <CardAction>
                <Badge variant="outline" className="text-xs tabular-nums">
                  <span className="font-mono font-semibold">{totalLeads}</span>{" "}
                  Leads
                </Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="px-2 pt-2 sm:px-6">
              <ChartContainer
                config={leadSourceChartConfig}
                className="aspect-auto h-[260px] w-full"
              >
                <BarChart
                  accessibilityLayer
                  data={leadSourceData}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
                >
                  <CartesianGrid horizontal={false} />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="source"
                    tickLine={false}
                    axisLine={false}
                    width={100}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar
                    dataKey="inquiries"
                    fill="var(--color-inquiries)"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={18}
                  />
                  <Bar
                    dataKey="approvedCount"
                    fill="var(--color-approvedCount)"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={18}
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Row 2: Pipeline Status Funnel BarChart + Service Pillar Demand BarChart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="@container/card min-w-0 border-border lg:col-span-7">
          <CardHeader>
            <CardTitle>Pipeline Status Funnel (PKR)</CardTitle>
            <CardDescription>
              Live volume and total monetary value across pipeline milestones
            </CardDescription>
            <CardAction>
              <Badge variant="outline" className="text-xs tabular-nums">
                <span className="font-mono font-semibold">
                  {totalPipelineDossiers}
                </span>{" "}
                Dossiers
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="px-2 pt-2 sm:px-6">
            <ChartContainer
              config={pipelineChartConfig}
              className="aspect-auto h-[260px] w-full"
            >
              <BarChart
                accessibilityLayer
                data={statusData}
                margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  yAxisId="left"
                  orientation="left"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatPkrCompact}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent indicator="dot" />}
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  yAxisId="left"
                  dataKey="pkrValue"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={42}
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
                <Bar
                  yAxisId="right"
                  dataKey="count"
                  fill="var(--color-count)"
                  opacity={0.45}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={18}
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
          <CardFooter className="flex flex-wrap items-center justify-center gap-4 border-t border-border/60 bg-transparent text-xs text-muted-foreground">
            {statusData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.name}:</span>
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {item.count}
                </span>
              </div>
            ))}
          </CardFooter>
        </Card>

        <Card className="@container/card min-w-0 border-border lg:col-span-5">
          <CardHeader>
            <CardTitle>Service Pillar Mix</CardTitle>
            <CardDescription>
              Pilgrim inclusion requests across the 5 travel pillars
            </CardDescription>
          </CardHeader>
          <CardContent className="px-2 pt-2 sm:px-6">
            <ChartContainer
              config={pillarChartConfig}
              className="aspect-auto h-[260px] w-full"
            >
              <BarChart
                accessibilityLayer
                data={pillarData}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
              >
                <CartesianGrid horizontal={false} />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="pillar"
                  tickLine={false}
                  axisLine={false}
                  width={84}
                />
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent indicator="dot" />}
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="inquiries"
                  radius={[0, 6, 6, 0]}
                  maxBarSize={26}
                >
                  {pillarData.map((entry) => (
                    <Cell key={entry.pillar} fill={entry.fillColor} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
