"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileJson,
  Loader2,
  PackageCheck,
  Plane,
  Search,
  Server,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react"
import {
  curateAndPublishStagedFlightGroupAction,
  dismissVendorSyncItemsAction,
  importVendorSyncPayloadAction,
  publishStagedGroupTicketsAction,
} from "@/app/actions/vendor-sync"
import {
  alRamlahVendorSyncPackageV2Schema,
  alRamlahVendorSyncTicketV2Schema,
  type AlRamlahVendorSyncPackageV2,
  type AlRamlahVendorSyncTicketV2,
} from "@/lib/validations/vendor-sync"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

export interface VendorSyncItemRecord {
  id: string
  supplierId: string
  itemKind: "umrah_package" | "group_ticket"
  vendorExternalRef: string
  flightGroupKey: string | null
  upstreamSource: string | null
  payloadJson: Record<string, unknown>
  status: "staged" | "published" | "dismissed"
  publishedPackageId: string | null
  publishedDepartureId: string | null
  publishedTicketId: string | null
  lastSyncedAt: Date | string
  supplier: {
    id: string
    name: string
    slug: string
    codePrefix: string
    vendorAdapter: "manual" | "upsky_mcp" | "saer_mcp" | "tfc_mcp"
    umrahMarkupMode: "fixed_pkr" | "percent"
    umrahMarkupValue: number
    ticketMarkupMode: "fixed_pkr" | "percent"
    ticketMarkupValue: number
  }
}

export interface VendorSyncInboxClientProps {
  initialItems: VendorSyncItemRecord[]
  isSuperAdmin: boolean
}

type PackageTierValue = "economy" | "bronze" | "silver" | "gold" | "vip_5star"
type MarkupModeValue = "fixed_pkr" | "percent"

function computeRetailPreview(
  netPkr: number | null | undefined,
  mode: MarkupModeValue,
  value: number
): number {
  if (
    netPkr === null ||
    netPkr === undefined ||
    !Number.isFinite(netPkr) ||
    netPkr <= 0
  ) {
    return 0
  }
  const safeVal = Number.isFinite(value) && value >= 0 ? value : 0
  return mode === "percent"
    ? Math.round(netPkr * (1 + safeVal / 100))
    : Math.round(netPkr + safeVal)
}

function formatPkrOrRequest(val: number | null | undefined): string {
  if (!val || val <= 0) return "On Request"
  return `PKR ${val.toLocaleString("en-PK")}`
}

interface ParsedPackageItem {
  row: VendorSyncItemRecord
  pkg: AlRamlahVendorSyncPackageV2
}

interface FlightGroupCluster {
  groupKey: string
  supplier: VendorSyncItemRecord["supplier"]
  flightGroupKey: string
  items: ParsedPackageItem[]
  leadPkg: AlRamlahVendorSyncPackageV2
}

interface GroupDraftState {
  selectedIds: string[]
  primaryId: string
  title: string
  tier: "" | PackageTierValue
  markupMode: MarkupModeValue
  markupValue: number
  expanded: boolean
}

export function VendorSyncInboxClient({
  initialItems,
  isSuperAdmin,
}: VendorSyncInboxClientProps) {
  const router = useRouter()
  const [items, setItems] = React.useState<VendorSyncItemRecord[]>(initialItems)
  const [prevInitial, setPrevInitial] = React.useState(initialItems)
  if (prevInitial !== initialItems) {
    setPrevInitial(initialItems)
    setItems(initialItems)
  }

  const [vendorFilter, setVendorFilter] = React.useState<string>("all")
  const [statusFilter, setStatusFilter] = React.useState<string>("staged")
  const [kindFilter, setKindFilter] = React.useState<
    "all" | "umrah_package" | "group_ticket"
  >("all")
  const [searchQuery, setSearchQuery] = React.useState("")

  const [notice, setNotice] = React.useState<{
    type: "success" | "info" | "error"
    text: string
  } | null>(null)
  const [busyKey, setBusyKey] = React.useState<string | null>(null)

  const [importOpen, setImportOpen] = React.useState(false)
  const [importJsonText, setImportJsonText] = React.useState("")

  const [groupDrafts, setGroupDrafts] = React.useState<
    Record<string, GroupDraftState>
  >({})
  const [selectedTicketIds, setSelectedTicketIds] = React.useState<string[]>([])

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return items.filter((item) => {
      if (
        vendorFilter !== "all" &&
        item.supplier.vendorAdapter !== vendorFilter
      )
        return false
      if (statusFilter !== "all" && item.status !== statusFilter) return false
      if (kindFilter !== "all" && item.itemKind !== kindFilter) return false
      if (!q) return true
      const rawText = JSON.stringify(item.payloadJson).toLowerCase()
      return (
        item.vendorExternalRef.toLowerCase().includes(q) ||
        (item.flightGroupKey ?? "").toLowerCase().includes(q) ||
        item.supplier.name.toLowerCase().includes(q) ||
        rawText.includes(q)
      )
    })
  }, [items, vendorFilter, statusFilter, kindFilter, searchQuery])

  const { clusters, ticketRows, stats } = React.useMemo(() => {
    const clusterMap = new Map<string, FlightGroupCluster>()
    const tickets: Array<{
      row: VendorSyncItemRecord
      ticket: AlRamlahVendorSyncTicketV2
    }> = []

    let stagedPackages = 0
    let stagedTickets = 0
    let publishedCount = 0

    for (const item of items) {
      if (item.status === "staged") {
        if (item.itemKind === "umrah_package") stagedPackages += 1
        else stagedTickets += 1
      } else if (item.status === "published") {
        publishedCount += 1
      }
    }

    for (const row of filteredItems) {
      if (row.itemKind === "umrah_package") {
        const parsed = alRamlahVendorSyncPackageV2Schema.safeParse(
          row.payloadJson
        )
        if (!parsed.success) continue
        const key = `${row.supplierId}::${row.flightGroupKey || parsed.data.flightGroupKey || row.id}`
        const existing = clusterMap.get(key)
        if (existing) {
          existing.items.push({ row, pkg: parsed.data })
        } else {
          clusterMap.set(key, {
            groupKey: key,
            supplier: row.supplier,
            flightGroupKey: row.flightGroupKey || parsed.data.flightGroupKey,
            items: [{ row, pkg: parsed.data }],
            leadPkg: parsed.data,
          })
        }
      } else {
        const parsed = alRamlahVendorSyncTicketV2Schema.safeParse(
          row.payloadJson
        )
        if (!parsed.success) continue
        tickets.push({ row, ticket: parsed.data })
      }
    }

    return {
      clusters: Array.from(clusterMap.values()),
      ticketRows: tickets,
      stats: {
        stagedPackages,
        flightGroupCount: clusterMap.size,
        stagedTickets,
        publishedCount,
      },
    }
  }, [items, filteredItems])

  function getGroupDraft(cluster: FlightGroupCluster): GroupDraftState {
    const existing = groupDrafts[cluster.groupKey]
    if (existing) return existing
    const allIds = cluster.items.map((i) => i.row.id)
    return {
      selectedIds: allIds,
      primaryId: allIds[0] ?? "",
      title: cluster.leadPkg.title,
      tier: "",
      markupMode: cluster.supplier.umrahMarkupMode,
      markupValue: cluster.supplier.umrahMarkupValue,
      expanded: cluster.items.length <= 4,
    }
  }

  function updateGroupDraft(
    cluster: FlightGroupCluster,
    patch: Partial<GroupDraftState>
  ) {
    setGroupDrafts((prev) => {
      const current = prev[cluster.groupKey] ?? getGroupDraft(cluster)
      return {
        ...prev,
        [cluster.groupKey]: { ...current, ...patch },
      }
    })
  }

  async function handleImportJson(e: React.FormEvent) {
    e.preventDefault()
    if (!importJsonText.trim()) return
    setBusyKey("import-json")
    setNotice(null)
    try {
      const res = await importVendorSyncPayloadAction(importJsonText.trim())
      if (!res.success || !res.summary) {
        setNotice({
          type: "error",
          text: res.error || "Failed to import vendor sync JSON.",
        })
        return
      }
      setImportOpen(false)
      setImportJsonText("")
      setNotice({
        type: "success",
        text: `Imported ${res.summary.supplierName}: ${res.summary.stagedPackages} staged packages, ${res.summary.autoUpdatedPackages} auto-updated packages, ${res.summary.stagedTickets} staged tickets, ${res.summary.autoUpdatedTickets} auto-updated tickets.`,
      })
      router.refresh()
    } finally {
      setBusyKey(null)
    }
  }

  async function handlePublishCluster(cluster: FlightGroupCluster) {
    const draft = getGroupDraft(cluster)
    if (draft.selectedIds.length === 0) {
      setNotice({
        type: "error",
        text: "Select at least one hotel option to bundle and publish.",
      })
      return
    }
    setBusyKey(`pub-${cluster.groupKey}`)
    setNotice(null)
    try {
      const res = await curateAndPublishStagedFlightGroupAction({
        syncItemIds: draft.selectedIds,
        primarySyncItemId: draft.primaryId || draft.selectedIds[0],
        title: draft.title.trim() || undefined,
        tier: draft.tier || undefined,
        markupMode: draft.markupMode,
        markupValue: draft.markupValue,
      })
      if (!res.success) {
        setNotice({
          type: "error",
          text: res.error || "Failed to publish flight group package.",
        })
        return
      }
      setItems((prev) =>
        prev.map((item) =>
          draft.selectedIds.includes(item.id)
            ? {
                ...item,
                status: "published",
                publishedPackageId: res.packageId,
                publishedDepartureId: res.departureId ?? null,
              }
            : item
        )
      )
      setNotice({
        type: "success",
        text: `Published "${draft.title || cluster.leadPkg.title}" (/umrah-packages/${res.slug}) with ${res.bundledOptions} hotel option(s).`,
      })
      router.refresh()
    } finally {
      setBusyKey(null)
    }
  }

  async function handleDismissItems(ids: string[], label: string) {
    if (ids.length === 0) return
    setBusyKey(`dismiss-${ids[0]}`)
    setNotice(null)
    try {
      const res = await dismissVendorSyncItemsAction({ syncItemIds: ids })
      if (!res.success) {
        setNotice({
          type: "error",
          text: res.error || "Failed to dismiss vendor items.",
        })
        return
      }
      setItems((prev) =>
        prev.map((item) =>
          ids.includes(item.id) ? { ...item, status: "dismissed" } : item
        )
      )
      setSelectedTicketIds((prev) => prev.filter((id) => !ids.includes(id)))
      setNotice({
        type: "info",
        text: `Dismissed ${res.dismissedCount} item(s) from ${label}.`,
      })
      router.refresh()
    } finally {
      setBusyKey(null)
    }
  }

  async function handlePublishTickets() {
    if (selectedTicketIds.length === 0) return
    setBusyKey("pub-tickets")
    setNotice(null)
    try {
      const res = await publishStagedGroupTicketsAction({
        syncItemIds: selectedTicketIds,
      })
      if (!res.success) {
        setNotice({
          type: "error",
          text: res.error || "Failed to publish staged group tickets.",
        })
        return
      }
      setItems((prev) =>
        prev.map((item) =>
          selectedTicketIds.includes(item.id)
            ? { ...item, status: "published" }
            : item
        )
      )
      setSelectedTicketIds([])
      setNotice({
        type: "success",
        text: `Published ${res.publishedCount} group ticket block(s) to live inventory.`,
      })
      router.refresh()
    } finally {
      setBusyKey(null)
    }
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-12 text-center">
        <ShieldAlert
          className="size-9 text-status-warning"
          aria-hidden="true"
        />
        <h2 className="text-base font-bold text-foreground">
          Super Administrator Access Required
        </h2>
        <p className="max-w-md text-xs text-muted-foreground">
          Vendor MCP feeds contain wholesale supplier net payables and automated
          markup formulas, which are restricted to Super Administrators.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium",
            notice.type === "error"
              ? "border-status-danger-border bg-status-danger-bg text-status-danger"
              : notice.type === "info"
                ? "border-status-info-border bg-status-info-bg text-status-info"
                : "border-status-success-border bg-status-success-bg text-status-success"
          )}
        >
          <div className="flex items-center gap-2">
            {notice.type === "error" ? (
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="cursor-pointer underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            Staged Umrah Options
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-primary tabular-nums">
            {stats.stagedPackages}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            Matched Flight Groups
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-foreground tabular-nums">
            {stats.flightGroupCount}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            Staged Group Tickets
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-gold-text tabular-nums">
            {stats.stagedTickets}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <span className="text-xs font-medium text-muted-foreground">
            Published Synced Records
          </span>
          <div className="mt-1 font-mono text-2xl font-bold text-status-success tabular-nums">
            {stats.publishedCount}
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hotel, flight #, vendor ref, or sector…"
              aria-label="Search vendor sync items"
              className="h-9 pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              aria-label="Filter by supplier adapter"
              className="h-9 cursor-pointer rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <option value="all">All Vendors</option>
              <option value="upsky_mcp">UpSky MCP</option>
              <option value="saer_mcp">SAER.PK MCP</option>
              <option value="tfc_mcp">TFC Tours MCP</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by sync status"
              className="h-9 cursor-pointer rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <option value="staged">Staged Inbox</option>
              <option value="published">Published</option>
              <option value="dismissed">Dismissed</option>
              <option value="all">All Statuses</option>
            </select>

            <select
              value={kindFilter}
              onChange={(e) =>
                setKindFilter(
                  e.target.value as "all" | "umrah_package" | "group_ticket"
                )
              }
              aria-label="Filter by inventory kind"
              className="h-9 cursor-pointer rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <option value="all">Packages + Tickets</option>
              <option value="umrah_package">Umrah Packages</option>
              <option value="group_ticket">Group Tickets</option>
            </select>

            <Button
              type="button"
              size="sm"
              onClick={() => setImportOpen(true)}
              className="h-9 cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <FileJson className="size-3.5 text-gold" aria-hidden="true" />
              <span>Import Sync JSON</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Server className="size-3.5 text-gold-text" aria-hidden="true" />
            <span>
              Headless sync command:{" "}
              <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                npm run vendor:sync
              </code>{" "}
              (or push{" "}
              <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                al-ramlah-vendor-sync/v2
              </code>{" "}
              via{" "}
              <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-foreground">
                /api/admin/vendor-sync
              </code>
              )
            </span>
          </span>
        </div>
      </div>

      {/* Empty State */}
      {clusters.length === 0 && ticketRows.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <PackageCheck className="size-8 text-gold-text" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">
              No vendor sync items in this view
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              Run <code className="font-mono">npm run vendor:sync</code> from
              your local operator station or click &ldquo;Import Sync
              JSON&rdquo; to stage UpSky, SAER.PK, or TFC Tours exports.
            </p>
          </div>
        </div>
      )}

      {/* Umrah Flight Group Bundles */}
      {clusters.length > 0 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">
              Staged Umrah Flight Groups ({clusters.length})
            </h2>
            <span className="text-xs text-muted-foreground">
              Bundle 1 primary + optional secondary hotels sharing a departure
              into one website package
            </span>
          </div>

          {clusters.map((cluster) => {
            const draft = getGroupDraft(cluster)
            const lead = cluster.leadPkg
            const isBusy = busyKey === `pub-${cluster.groupKey}`
            const hasUpskyCrossSource = cluster.items.some(
              (entry) =>
                cluster.supplier.vendorAdapter === "tfc_mcp" &&
                (entry.row.upstreamSource ?? entry.pkg.upstreamSource) ===
                  "upsky"
            )

            return (
              <section
                key={cluster.groupKey}
                className="overflow-hidden rounded-xl border border-border bg-card"
              >
                {/* Flight Group Header */}
                <div className="flex flex-col gap-3 border-b border-border bg-secondary/40 p-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-primary font-mono text-[11px] text-primary-foreground">
                        {cluster.supplier.codePrefix}
                      </Badge>
                      <Badge variant="outline" className="text-[11px]">
                        {lead.packageMode === "land_only"
                          ? "Land Only"
                          : "With Flight"}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="font-mono text-[11px]"
                      >
                        {lead.gatewayCode} → {lead.arrivalAirportCode}
                      </Badge>
                      <span className="font-mono text-xs font-bold text-foreground tabular-nums">
                        {lead.outboundFlight
                          ? `${lead.outboundFlight.flightNumber} · ${lead.outboundFlight.departureDate}`
                          : lead.sectorSummary}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {lead.seatsAvailable}
                        </span>{" "}
                        seats ·{" "}
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {cluster.items.length}
                        </span>{" "}
                        {cluster.items.length === 1 ? "option" : "options"}
                      </span>
                      {hasUpskyCrossSource && (
                        <Badge
                          variant="outline"
                          className="gap-1 border-status-warning-border bg-status-warning-bg text-[10px] font-semibold text-status-warning"
                        >
                          <AlertTriangle
                            className="size-3"
                            aria-hidden="true"
                          />
                          <span>TFC Upstream: UpSky (Check Duplicates)</span>
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs font-medium text-muted-foreground">
                      Group Key:{" "}
                      <span className="font-mono text-foreground">
                        {cluster.flightGroupKey}
                      </span>{" "}
                      · {lead.airlineName} · {lead.makkahNights}N Makkah /{" "}
                      {lead.madinahNights}N Madinah
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() =>
                        updateGroupDraft(cluster, {
                          expanded: !draft.expanded,
                        })
                      }
                      className="cursor-pointer gap-1 text-xs"
                    >
                      {draft.expanded ? (
                        <ChevronUp className="size-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="size-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {draft.expanded ? "Collapse" : "Configure Bundle"}
                      </span>
                    </Button>

                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      disabled={Boolean(busyKey)}
                      onClick={() =>
                        handleDismissItems(
                          draft.selectedIds,
                          cluster.flightGroupKey
                        )
                      }
                      className="cursor-pointer gap-1 text-xs text-status-danger hover:bg-status-danger-bg"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      <span>Dismiss</span>
                    </Button>

                    <Button
                      type="button"
                      size="sm"
                      disabled={isBusy || draft.selectedIds.length === 0}
                      onClick={() => handlePublishCluster(cluster)}
                      className="cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {isBusy ? (
                        <Loader2
                          className="size-3.5 animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : (
                        <Sparkles
                          className="size-3.5 text-gold"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        Curate &amp; Publish ({draft.selectedIds.length})
                      </span>
                    </Button>
                  </div>
                </div>

                {draft.expanded && (
                  <div className="flex flex-col gap-4 p-4">
                    {/* Curation Title, Tier & Markup Controls */}
                    <div className="grid grid-cols-1 gap-3 rounded-lg bg-secondary/40 p-3 sm:grid-cols-4">
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-[11px] font-semibold">
                          Published Package Title
                        </Label>
                        <Input
                          value={draft.title}
                          onChange={(e) =>
                            updateGroupDraft(cluster, { title: e.target.value })
                          }
                          className="h-8 bg-background text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold">
                          Tier
                        </Label>
                        <select
                          value={draft.tier}
                          onChange={(e) =>
                            updateGroupDraft(cluster, {
                              tier: e.target.value as "" | PackageTierValue,
                            })
                          }
                          className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                        >
                          <option value="">Auto-Infer from Hotel</option>
                          <option value="vip_5star">VIP 5-Star</option>
                          <option value="gold">Gold</option>
                          <option value="silver">Silver</option>
                          <option value="bronze">Bronze</option>
                          <option value="economy">Economy</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold">
                            Markup Mode
                          </Label>
                          <select
                            value={draft.markupMode}
                            onChange={(e) =>
                              updateGroupDraft(cluster, {
                                markupMode: e.target.value as MarkupModeValue,
                              })
                            }
                            className="h-8 w-full rounded-md border border-input bg-background px-1.5 text-xs"
                          >
                            <option value="fixed_pkr">+PKR</option>
                            <option value="percent">+%</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold">
                            Value
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            value={draft.markupValue}
                            onChange={(e) =>
                              updateGroupDraft(cluster, {
                                markupValue: Math.max(
                                  0,
                                  Number.parseInt(e.target.value, 10) || 0
                                ),
                              })
                            }
                            className="h-8 bg-background font-mono text-xs tabular-nums"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Hotel Options Comparison Table */}
                    <div
                      tabIndex={0}
                      className="overflow-x-auto rounded-lg border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <table className="w-full min-w-[780px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-border bg-secondary/60 text-[11px] font-semibold text-muted-foreground">
                            <th className="px-3 py-2">Bundle</th>
                            <th className="px-3 py-2">Primary</th>
                            <th className="px-3 py-2">
                              Makkah &amp; Madinah Hotels
                            </th>
                            <th className="px-3 py-2">Sharing</th>
                            <th className="px-3 py-2">Quint</th>
                            <th className="px-3 py-2">Quad</th>
                            <th className="px-3 py-2">Triple</th>
                            <th className="px-3 py-2">Double</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/70">
                          {cluster.items.map(({ row, pkg }) => {
                            const checked = draft.selectedIds.includes(row.id)
                            const isPrimary = draft.primaryId === row.id
                            const sharingRetail = computeRetailPreview(
                              pkg.trueNetPkr.sharing,
                              draft.markupMode,
                              draft.markupValue
                            )
                            const quintRetail = computeRetailPreview(
                              pkg.trueNetPkr.quint,
                              draft.markupMode,
                              draft.markupValue
                            )
                            const quadRetail = computeRetailPreview(
                              pkg.trueNetPkr.quad,
                              draft.markupMode,
                              draft.markupValue
                            )
                            const tripleRetail = computeRetailPreview(
                              pkg.trueNetPkr.triple,
                              draft.markupMode,
                              draft.markupValue
                            )
                            const doubleRetail = computeRetailPreview(
                              pkg.trueNetPkr.double,
                              draft.markupMode,
                              draft.markupValue
                            )

                            return (
                              <tr
                                key={row.id}
                                className={cn(
                                  isPrimary && "bg-primary/5",
                                  !checked && "opacity-60"
                                )}
                              >
                                <td className="px-3 py-2.5 align-middle">
                                  <Checkbox
                                    checked={checked}
                                    onCheckedChange={(val) => {
                                      const nextIds = val
                                        ? [...draft.selectedIds, row.id]
                                        : draft.selectedIds.filter(
                                            (id) => id !== row.id
                                          )
                                      updateGroupDraft(cluster, {
                                        selectedIds: nextIds,
                                        primaryId:
                                          isPrimary && !val
                                            ? (nextIds[0] ?? "")
                                            : draft.primaryId || row.id,
                                      })
                                    }}
                                  />
                                </td>
                                <td className="px-3 py-2.5 align-middle">
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant={isPrimary ? "default" : "outline"}
                                    disabled={!checked}
                                    onClick={() =>
                                      updateGroupDraft(cluster, {
                                        primaryId: row.id,
                                        title: pkg.title,
                                      })
                                    }
                                    className="cursor-pointer text-[10px]"
                                  >
                                    {isPrimary ? "Primary" : "Set Primary"}
                                  </Button>
                                </td>
                                <td className="px-3 py-2.5 align-middle">
                                  <div className="flex flex-col gap-0.5">
                                    <span className="font-semibold text-foreground">
                                      {pkg.makkahHotel.name}
                                      {pkg.makkahHotel.isShuttle
                                        ? " (Shuttle)"
                                        : pkg.makkahHotel.distanceMeters !==
                                            null
                                          ? ` (${pkg.makkahHotel.distanceMeters}m)`
                                          : ""}
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">
                                      {pkg.madinahHotel?.name ||
                                        "Madinah Hotel TBA"}
                                      {pkg.madinahHotel?.distanceMeters !==
                                        null &&
                                      pkg.madinahHotel?.distanceMeters !==
                                        undefined
                                        ? ` (${pkg.madinahHotel.distanceMeters}m)`
                                        : ""}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">
                                      Ref:{" "}
                                      <span className="font-mono">
                                        {row.vendorExternalRef}
                                      </span>
                                    </span>
                                  </div>
                                </td>
                                {[
                                  {
                                    net: pkg.trueNetPkr.sharing,
                                    retail: sharingRetail,
                                  },
                                  {
                                    net: pkg.trueNetPkr.quint,
                                    retail: quintRetail,
                                  },
                                  {
                                    net: pkg.trueNetPkr.quad,
                                    retail: quadRetail,
                                  },
                                  {
                                    net: pkg.trueNetPkr.triple,
                                    retail: tripleRetail,
                                  },
                                  {
                                    net: pkg.trueNetPkr.double,
                                    retail: doubleRetail,
                                  },
                                ].map((cell, idx) => (
                                  <td
                                    key={idx}
                                    className="px-3 py-2.5 align-middle"
                                  >
                                    <div className="flex flex-col">
                                      <span className="font-mono text-[11px] font-bold text-primary tabular-nums">
                                        {formatPkrOrRequest(cell.retail)}
                                      </span>
                                      <span className="text-[10px] text-muted-foreground">
                                        Net:{" "}
                                        <span className="font-mono tabular-nums">
                                          {formatPkrOrRequest(cell.net)}
                                        </span>
                                      </span>
                                    </div>
                                  </td>
                                ))}
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            )
          })}
        </div>
      )}

      {/* Staged Group Tickets */}
      {ticketRows.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Synced Group Ticket Blocks ({ticketRows.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Verify supplier net rates and computed retail tariff before
                publishing to public Group Tickets.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="xs"
                variant="ghost"
                disabled={selectedTicketIds.length === 0 || Boolean(busyKey)}
                onClick={() =>
                  handleDismissItems(selectedTicketIds, "selected tickets")
                }
                className="cursor-pointer gap-1 text-xs text-status-danger hover:bg-status-danger-bg"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span>Dismiss ({selectedTicketIds.length})</span>
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={
                  selectedTicketIds.length === 0 || busyKey === "pub-tickets"
                }
                onClick={handlePublishTickets}
                className="cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {busyKey === "pub-tickets" ? (
                  <Loader2
                    className="size-3.5 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Plane className="size-3.5 text-gold" aria-hidden="true" />
                )}
                <span>Publish Tickets ({selectedTicketIds.length})</span>
              </Button>
            </div>
          </div>

          <div
            tabIndex={0}
            className="overflow-x-auto rounded-lg border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-secondary/60 text-[11px] font-semibold text-muted-foreground">
                  <th className="px-3 py-2">Select</th>
                  <th className="px-3 py-2">Supplier &amp; Ref</th>
                  <th className="px-3 py-2">Sector &amp; Flight</th>
                  <th className="px-3 py-2">Seats</th>
                  <th className="px-3 py-2">Adult Net → Retail</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {ticketRows.map(({ row, ticket }) => {
                  const checked = selectedTicketIds.includes(row.id)
                  const retailAdult = computeRetailPreview(
                    ticket.trueNetPkr.adult,
                    row.supplier.ticketMarkupMode,
                    row.supplier.ticketMarkupValue
                  )
                  return (
                    <tr key={row.id}>
                      <td className="px-3 py-2.5 align-middle">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(val) =>
                            setSelectedTicketIds((prev) =>
                              val
                                ? [...prev, row.id]
                                : prev.filter((id) => id !== row.id)
                            )
                          }
                        />
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-foreground">
                            {row.supplier.name}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {row.vendorExternalRef}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-primary">
                            {ticket.sector} ({ticket.category})
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {ticket.outboundFlightNumber} ·{" "}
                            {ticket.outboundDate}
                            {ticket.returnDate
                              ? ` / ${ticket.returnFlightNumber ?? ""} · ${ticket.returnDate}`
                              : " (One-Way)"}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-middle font-mono tabular-nums">
                        {ticket.seatsAvailable}
                      </td>
                      <td className="px-3 py-2.5 align-middle font-mono tabular-nums">
                        <span className="text-muted-foreground">
                          {formatPkrOrRequest(ticket.trueNetPkr.adult)}
                        </span>{" "}
                        →{" "}
                        <span className="font-bold text-primary">
                          {formatPkrOrRequest(retailAdult)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        <Badge
                          variant="outline"
                          className="text-[10px] capitalize"
                        >
                          {row.status}
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual JSON Import Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-xl">
          <form onSubmit={handleImportJson} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Import Vendor Sync Payload (v2)</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Paste JSON exported by{" "}
                <code className="font-mono">upsky-mcp</code>,{" "}
                <code className="font-mono">saer-mcp</code>, or{" "}
                <code className="font-mono">tfctours-mcp</code> (schema{" "}
                <code className="font-mono">al-ramlah-vendor-sync/v2</code>) or
                load a `.json` file from disk.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="sync-json-input"
                  className="text-xs font-semibold"
                >
                  Vendor Export JSON *
                </Label>
                <Input
                  type="file"
                  accept="application/json,.json"
                  className="h-8 w-56 cursor-pointer text-xs"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const text = await file.text()
                    setImportJsonText(text)
                  }}
                />
              </div>
              <Textarea
                id="sync-json-input"
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
                placeholder='{"schemaVersion": "al-ramlah-vendor-sync/v2", "vendor": "upsky", ...}'
                className="min-h-[220px] font-mono text-xs"
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setImportOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={busyKey === "import-json"}
                className="cursor-pointer gap-1.5 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {busyKey === "import-json" && (
                  <Loader2
                    className="size-3.5 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                )}
                <span>Ingest Payload</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
