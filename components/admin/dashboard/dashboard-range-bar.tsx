"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { OverviewRangeKey } from "./overview-metrics"

const RANGE_ITEMS: Array<{
  value: OverviewRangeKey
  shortLabel: string
  label: string
}> = [
  { value: "7d", shortLabel: "7D", label: "Last 7 Days" },
  { value: "30d", shortLabel: "30D", label: "Last 30 Days" },
  { value: "90d", shortLabel: "90D", label: "Last 90 Days" },
  { value: "12m", shortLabel: "12M", label: "Last 12 Months" },
  { value: "all", shortLabel: "All Time", label: "All Time" },
]

export function DashboardRangeBar({
  rangeKey,
}: {
  rangeKey: OverviewRangeKey
}) {
  const router = useRouter()
  const [isPending, startTransition] = React.useTransition()

  const navigateRange = (nextRange: string) => {
    startTransition(() => {
      router.push(`/admin?range=${nextRange}`)
    })
  }

  return (
    <div className="flex items-center gap-2" data-pending={isPending || undefined}>
      <ToggleGroup
        multiple={false}
        variant="outline"
        size="sm"
        spacing={0}
        value={[rangeKey]}
        onValueChange={(vals) => {
          const next = vals[0]
          if (next && next !== rangeKey) {
            navigateRange(next)
          }
        }}
        aria-label="Filter executive metrics by time range"
        className="hidden bg-card sm:flex"
      >
        {RANGE_ITEMS.map((item) => (
          <ToggleGroupItem
            key={item.value}
            value={item.value}
            className="font-mono text-xs tabular-nums aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {item.shortLabel}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Select
        value={rangeKey}
        items={RANGE_ITEMS.map((item) => ({
          label: item.label,
          value: item.value,
        }))}
        onValueChange={(val) => {
          if (val !== null && val !== rangeKey) {
            navigateRange(val)
          }
        }}
      >
        <SelectTrigger
          size="sm"
          className="w-36 bg-card sm:hidden"
          aria-label="Select executive metrics time range"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} side="bottom">
          <SelectGroup>
            {RANGE_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
