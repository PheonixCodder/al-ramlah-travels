"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  FileText,
  Inbox,
  Kanban,
  ListFilter,
  Search,
  Table as TableIcon,
  X,
} from "lucide-react"

import { ApplicationsKpiStrip } from "@/components/admin/applications/applications-kpi-strip"
import {
  ApplicationsTable,
  type ApplicationRowItem,
} from "@/components/admin/applications/applications-table"
import {
  MessagesClient,
  type ContactMessageData,
} from "@/components/admin/catalog/messages-client"
import {
  ApplicationsKanbanBoard,
  type KanbanApplicationItem,
} from "@/components/admin/hubs/applications-kanban-board"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

// ==========================================
// TYPES & HELPERS
// ==========================================

export type DeskApplicationItem = ApplicationRowItem

export type DeskTabKey = "pipeline" | "inquiries"

export function resolveSimplifiedDeskTab(
  rawTab: string | null | undefined,
  fallbackTab: DeskTabKey = "pipeline"
): DeskTabKey {
  const cleaned = (rawTab || "").trim().toLowerCase()
  if (
    cleaned === "inquiries" ||
    cleaned === "web_messages" ||
    cleaned === "messages"
  ) {
    return "inquiries"
  }
  if (
    cleaned === "pipeline" ||
    cleaned === "kanban" ||
    cleaned === "table"
  ) {
    return "pipeline"
  }
  return fallbackTab
}

export interface DeskHubClientProps {
  initialTab?: string
  initialView?: "kanban" | "table"
  initialQuery?: string
  initialStatus?: string
  initialSource?: string
  initialFilter?: string
  initialNowMs?: number
  applications: DeskApplicationItem[]
  slaHours?: number
  contactMessages: ContactMessageData[]
}

const SOURCE_FILTER_OPTIONS: Array<{ key: string; label: string }> = [
  { key: "all", label: "All Sources" },
  { key: "custom_builder", label: "Custom Builder" },
  { key: "group_booking", label: "Group Packages" },
  { key: "group_ticket", label: "Group Tickets" },
  { key: "hajj_inquiry", label: "Hajj Inquiry" },
]

const STATUS_FILTER_OPTIONS: Array<{ key: string; label: string }> = [
  { key: "all", label: "All Statuses" },
  { key: "pending_quote", label: "Pending Quote" },
  { key: "quoted", label: "Quoted" },
  { key: "revision_requested", label: "Revision Requested" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "cancelled", label: "Cancelled" },
]

function UnreadInquiriesBadge({
  count,
  isActive,
}: {
  count: number
  isActive: boolean
}) {
  if (count <= 0) return null
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
        isActive
          ? "bg-primary-foreground/20 text-primary-foreground"
          : "border border-status-info-border bg-status-info-bg text-status-info"
      )}
    >
      {count}
    </span>
  )
}

export function DeskHubClient({
  initialTab = "pipeline",
  initialView = "kanban",
  initialQuery = "",
  initialStatus = "all",
  initialSource = "all",
  initialFilter = "",
  initialNowMs,
  applications,
  slaHours = 24,
  contactMessages,
}: DeskHubClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [nowMs, setNowMs] = React.useState<number>(() => initialNowMs ?? 0)

  React.useEffect(() => {
    const syncTimer = window.setTimeout(() => {
      setNowMs(Date.now())
    }, 0)
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now())
    }, 60_000)
    return () => {
      window.clearTimeout(syncTimer)
      window.clearInterval(intervalId)
    }
  }, [])

  const urlTab = searchParams.get("tab")
  const activeTab: DeskTabKey = React.useMemo(
    () =>
      resolveSimplifiedDeskTab(
        urlTab,
        resolveSimplifiedDeskTab(initialTab, "pipeline")
      ),
    [urlTab, initialTab]
  )

  const [pipelineViewMode, setPipelineViewMode] = React.useState<
    "kanban" | "table"
  >(() => {
    const rawView = (searchParams.get("view") || urlTab || "").toLowerCase()
    if (rawView === "table") return "table"
    return initialView
  })
  const [searchQuery, setSearchQuery] = React.useState(
    () => searchParams.get("q") || initialQuery
  )
  const [sourceFilter, setSourceFilter] = React.useState(
    () => searchParams.get("source") || initialSource || "all"
  )
  const [statusFilter, setStatusFilter] = React.useState(
    () => searchParams.get("status") || initialStatus || "all"
  )
  const [onlyOverdue, setOnlyOverdue] = React.useState(
    () => (searchParams.get("filter") || initialFilter) === "overdue"
  )

  const switchTab = (tab: DeskTabKey) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("tab", tab)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const pendingCount = React.useMemo(
    () => applications.filter((a) => a.status === "pending_quote").length,
    [applications]
  )
  const unreadContactMessages = React.useMemo(
    () => contactMessages.filter((m) => m.status === "unread").length,
    [contactMessages]
  )

  const filteredApplications = React.useMemo(() => {
    const effectiveNow = nowMs > 0 ? nowMs : (initialNowMs ?? 0)
    const slaMs = Math.max(1, slaHours) * 3600 * 1000

    return applications.filter((app) => {
      if (sourceFilter !== "all" && app.source !== sourceFilter) {
        return false
      }
      if (statusFilter !== "all" && app.status !== statusFilter) {
        return false
      }
      if (onlyOverdue) {
        if (app.status !== "pending_quote" || effectiveNow <= 0) return false
        const createdMs = new Date(app.createdAt).getTime()
        if (effectiveNow - createdMs <= slaMs) return false
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchRef = app.referenceNumber.toLowerCase().includes(q)
        const matchName = app.customerName.toLowerCase().includes(q)
        const matchPhone = app.customerPhone.includes(q)
        const matchWa = app.customerWhatsapp.includes(q)
        const matchCity = app.customerCity.toLowerCase().includes(q)
        const matchPkg =
          app.groupPackage?.title.toLowerCase().includes(q) ?? false
        const matchTicket =
          (app.groupTicket?.ticketCode.toLowerCase().includes(q) ||
            app.groupTicket?.sector.toLowerCase().includes(q)) ??
          false
        if (
          !matchRef &&
          !matchName &&
          !matchPhone &&
          !matchWa &&
          !matchCity &&
          !matchPkg &&
          !matchTicket
        ) {
          return false
        }
      }
      return true
    })
  }, [
    applications,
    sourceFilter,
    statusFilter,
    onlyOverdue,
    searchQuery,
    nowMs,
    initialNowMs,
    slaHours,
  ])

  const kpiData = React.useMemo(() => {
    const effectiveNow = nowMs > 0 ? nowMs : (initialNowMs ?? 0)
    const totalCount = applications.length
    const pending = applications.filter(
      (a) => a.status === "pending_quote"
    ).length
    const overdue = applications.filter(
      (a) =>
        a.status === "pending_quote" &&
        effectiveNow > 0 &&
        effectiveNow - new Date(a.createdAt).getTime() > slaHours * 3600 * 1000
    ).length

    const resolveTotal = (a: DeskApplicationItem) =>
      a.agreedTotalPkr && a.agreedTotalPkr > 0
        ? a.agreedTotalPkr
        : (a.quotes?.[0]?.grandTotalPkr ?? 0)

    const quotedPipelinePkr = applications
      .filter((a) => a.status === "quoted")
      .reduce((sum, a) => sum + resolveTotal(a), 0)
    const approvedRevenuePkr = applications
      .filter((a) => a.status === "approved")
      .reduce((sum, a) => sum + resolveTotal(a), 0)

    return {
      totalCount,
      pendingCount: pending,
      overdueCount: overdue,
      quotedPipelinePkr,
      approvedRevenuePkr,
    }
  }, [applications, nowMs, initialNowMs, slaHours])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    sourceFilter !== "all" ||
    statusFilter !== "all" ||
    onlyOverdue

  const resetFilters = () => {
    setSearchQuery("")
    setSourceFilter("all")
    setStatusFilter("all")
    setOnlyOverdue(false)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Inbox className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Bookings &amp; Inquiries Desk
            </h1>
            <p className="text-xs text-muted-foreground">
              Manage custom Umrah builders, group packages, group tickets, direct PKR ledgers, and website contact messages.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            render={<Link href="/admin/applications" />}
            nativeButton={false}
            className="gap-1.5 border-border bg-card text-xs font-semibold text-foreground hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ListFilter className="size-3.5 text-primary" aria-hidden="true" />
            <span>Full Paginated Queue</span>
          </Button>
        </div>
      </div>

      {/* 2-Tab Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div
          role="tablist"
          aria-label="Bookings and inquiries sections"
          className="flex items-center gap-2 overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "pipeline"}
            onClick={() => switchTab("pipeline")}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shadow-2xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 active:opacity-80 motion-reduce:transition-none",
              activeTab === "pipeline"
                ? "bg-primary text-primary-foreground shadow-xs focus-visible:outline-gold"
                : "border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-primary"
            )}
          >
            <Kanban className="size-4" aria-hidden="true" />
            <span>Bookings Pipeline</span>
            {pendingCount > 0 && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
                  activeTab === "pipeline"
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "border border-status-warning-border bg-status-warning-bg text-status-warning"
                )}
              >
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "inquiries"}
            onClick={() => switchTab("inquiries")}
            aria-label="Website & Hajj Inquiries"
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap shadow-2xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 active:opacity-80 motion-reduce:transition-none",
              activeTab === "inquiries"
                ? "bg-primary text-primary-foreground shadow-xs focus-visible:outline-gold"
                : "border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-primary"
            )}
          >
            <FileText className="size-4" aria-hidden="true" />
            <span>Web &amp; Hajj Leads</span>
            <UnreadInquiriesBadge
              count={unreadContactMessages}
              isActive={activeTab === "inquiries"}
            />
          </button>
        </div>
      </div>

      {/* TAB 1: BOOKINGS PIPELINE (KANBAN BOARD & TABLE VIEW) */}
      {activeTab === "pipeline" && (
        <div className="flex flex-col gap-6">
          <ApplicationsKpiStrip data={kpiData} slaOverdueHours={slaHours} />

          {/* Controls Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-md">
                <label htmlFor="desk-pipeline-search" className="sr-only">
                  Search booking reference, pilgrim name, phone, city, package, or ticket sector
                </label>
                <Search
                  className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="desk-pipeline-search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ART- ref, pilgrim name, phone, city, package…"
                  className="pr-8 pl-9 text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search query"
                    onClick={() => setSearchQuery("")}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="desk-status-filter"
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    Status:
                  </label>
                  <select
                    id="desk-status-filter"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {STATUS_FILTER_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={onlyOverdue}
                    onChange={(e) => setOnlyOverdue(e.target.checked)}
                    className="size-3.5 accent-primary"
                  />
                  <span>Overdue ({slaHours}h+)</span>
                </label>

                <div className="flex items-center rounded-xl border border-border bg-secondary/50 p-1">
                  <button
                    type="button"
                    onClick={() => setPipelineViewMode("kanban")}
                    className={cn(
                      "flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none",
                      pipelineViewMode === "kanban"
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Kanban className="size-3.5" aria-hidden="true" />
                    <span>Kanban Board</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPipelineViewMode("table")}
                    className={cn(
                      "flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-80 motion-reduce:transition-none",
                      pipelineViewMode === "table"
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <TableIcon className="size-3.5" aria-hidden="true" />
                    <span>Table View</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-semibold text-muted-foreground">
                  Source:
                </span>
                {SOURCE_FILTER_OPTIONS.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setSourceFilter(s.key)}
                    className={cn(
                      "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 active:opacity-80 motion-reduce:transition-none",
                      sourceFilter === s.key
                        ? "bg-primary font-semibold text-primary-foreground focus-visible:outline-gold"
                        : "bg-secondary text-muted-foreground hover:bg-secondary/80 hover:text-foreground focus-visible:outline-primary"
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">
                  {filteredApplications.length} / {applications.length} dossiers
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="cursor-pointer font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          </div>

          {pipelineViewMode === "kanban" ? (
            <ApplicationsKanbanBoard
              applications={
                filteredApplications as unknown as KanbanApplicationItem[]
              }
              slaHours={slaHours}
              initialNowMs={nowMs > 0 ? nowMs : initialNowMs}
            />
          ) : (
            <ApplicationsTable applications={filteredApplications} />
          )}
        </div>
      )}

      {/* TAB 2: WEBSITE CONTACT MESSAGES & HAJJ INQUIRIES */}
      {activeTab === "inquiries" && (
        <div className="flex flex-col gap-4">
          <MessagesClient initialMessages={contactMessages} />
        </div>
      )}
    </div>
  )
}
