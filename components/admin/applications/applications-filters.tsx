"use client"

import * as React from "react"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Filter, Search, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface ApplicationsFiltersProps {
  currentQuery?: string
  currentStatus?: string
  currentSource?: string
  currentFilter?: string
  slaOverdueHours?: number
  countsByStatus: Record<string, number>
}

const STATUS_TABS = [
  { key: "all", label: "All Inquiries" },
  { key: "pending_quote", label: "Pending Quote" },
  { key: "quoted", label: "Quoted" },
  { key: "revision_requested", label: "Revision Req." },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
]

const SOURCE_OPTIONS = [
  { value: "all", label: "All Sources" },
  { value: "custom_builder", label: "Custom Builder" },
  { value: "group_booking", label: "Group Booking" },
  { value: "group_ticket", label: "Group Ticket" },
  { value: "hajj_inquiry", label: "Hajj Inquiry" },
]

export function ApplicationsFilters({
  currentQuery = "",
  currentStatus = "all",
  currentSource = "all",
  currentFilter,
  slaOverdueHours = 24,
  countsByStatus,
}: ApplicationsFiltersProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [searchTerm, setSearchTerm] = React.useState(currentQuery)

  const updateFilters = (updates: {
    q?: string
    status?: string
    source?: string
    filter?: string
  }) => {
    const params = new URLSearchParams(searchParams.toString())

    if (updates.q !== undefined) {
      if (updates.q) params.set("q", updates.q)
      else params.delete("q")
    }

    if (updates.status !== undefined) {
      if (updates.status && updates.status !== "all") {
        params.set("status", updates.status)
        // Critical: Do NOT preserve filter=overdue when navigating away from pending_quote
        if (updates.status !== "pending_quote") {
          params.delete("filter")
        }
      } else {
        params.delete("status")
        params.delete("filter")
      }
    }

    if (updates.source !== undefined) {
      if (updates.source && updates.source !== "all") params.set("source", updates.source)
      else params.delete("source")
    }

    if (updates.filter !== undefined) {
      if (updates.filter) params.set("filter", updates.filter)
      else params.delete("filter")
    }

    params.delete("page") // reset to page 1 on filter change
    router.push(`${pathname}?${params.toString()}`)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateFilters({ q: searchTerm.trim() })
  }

  const clearSearch = () => {
    setSearchTerm("")
    updateFilters({ q: "" })
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Top Bar: Search Input & Source Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2 sm:max-w-md">
          <InputGroup className="h-9 flex-1 bg-card">
            <InputGroupAddon align="inline-start">
              <Search aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              id="admin-global-search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reference (ART-...), pilgrim name, phone, city…"
              aria-label="Search applications"
              className="text-sm"
            />
            {searchTerm && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  onClick={clearSearch}
                  aria-label="Clear search"
                >
                  <X aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
          <Button type="submit" size="sm" variant="outline" className="h-9 shrink-0 cursor-pointer text-xs">
            Search
          </Button>
        </form>

        {/* Source Filter Select */}
        <div className="flex items-center gap-2">
          <Filter className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="text-xs font-medium text-muted-foreground">Source:</span>
          <Select
            items={SOURCE_OPTIONS}
            value={currentSource}
            onValueChange={(value) => {
              if (value !== null) updateFilters({ source: value })
            }}
          >
            <SelectTrigger
              aria-label="Filter applications by source"
              className="min-w-40 cursor-pointer bg-card text-xs font-medium data-[size=default]:h-9"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {SOURCE_OPTIONS.map((src) => (
                  <SelectItem key={src.value} value={src.value}>
                    {src.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Overdue Active Filter Indicator */}
      {(currentFilter === "overdue" || searchParams.get("filter") === "overdue") && (
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-status-danger-border bg-status-danger-bg px-3 py-1 text-xs font-semibold text-status-danger shadow-2xs">
            <span>Filtered by: SLA Overdue (&gt;{slaOverdueHours}h)</span>
            <button
              type="button"
              onClick={() => updateFilters({ filter: "" })}
              aria-label="Clear overdue filter"
              className="inline-flex size-4 cursor-pointer items-center justify-center rounded-full bg-status-danger/15 text-status-danger transition-colors hover:bg-status-danger/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              title="Clear Overdue Filter"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Status Filter Tabs */}
      <Tabs
        value={currentStatus}
        onValueChange={(value) => {
          if (typeof value === "string") {
            updateFilters({ status: value })
          }
        }}
      >
        <TabsList
          variant="line"
          aria-label="Filter applications by status"
          className="no-scrollbar h-auto w-full justify-start gap-1 overflow-x-auto border-b border-border pb-1"
        >
          {STATUS_TABS.map((tab) => {
            const isSelected = currentStatus === tab.key
            const count = countsByStatus[tab.key] ?? 0

            return (
              <TabsTrigger
                key={tab.key}
                value={tab.key}
                className="flex-none cursor-pointer gap-2 px-3 py-2 text-xs font-medium data-active:font-bold data-active:text-primary"
              >
                <span>{tab.label}</span>
                <Badge
                  variant={isSelected ? "secondary" : "outline"}
                  className="h-5 px-1.5 font-mono text-[11px] font-semibold tabular-nums"
                >
                  {count}
                </Badge>
              </TabsTrigger>
            )
          })}
        </TabsList>
      </Tabs>
    </div>
  )
}
