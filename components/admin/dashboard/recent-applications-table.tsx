"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, ArrowUpRight } from "lucide-react"

import type { ApplicationRowItem } from "@/components/admin/applications/applications-table"
import { StatusBadge, TabularPrice } from "@/components/layout/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  createDataTableColumnHelper,
  DataTable,
  DataTableColumnHeader,
} from "@/components/ui/data-table"
import { formatPktDateTimeLabel } from "./overview-metrics"

const columnHelper = createDataTableColumnHelper<ApplicationRowItem>()

export function RecentApplicationsTable({
  applications,
  slaOverdueHours,
}: {
  applications: ApplicationRowItem[]
  slaOverdueHours?: number
}) {
  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("referenceNumber", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Reference" />
          ),
          cell: ({ row }) => {
            const app = row.original
            return (
              <Link
                href={`/admin/applications/${app.id}`}
                title={formatPktDateTimeLabel(app.createdAt)}
                className="rounded font-mono text-xs font-bold text-primary hover:underline"
              >
                {app.referenceNumber}
              </Link>
            )
          },
        }),
        columnHelper.accessor("customerName", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Pilgrim" />
          ),
          cell: ({ row }) => {
            const app = row.original
            return (
              <div className="flex flex-col">
                <span
                  dir="auto"
                  className="text-xs font-semibold text-foreground"
                >
                  {app.customerName}
                </span>
                <span dir="auto" className="text-[11px] text-muted-foreground">
                  {app.customerCity}
                </span>
              </div>
            )
          },
        }),
        columnHelper.accessor("source", {
          header: "Source",
          cell: ({ row }) => {
            const app = row.original
            const isWhatsAppIntake = app.referenceNumber
              .toUpperCase()
              .startsWith("ART-WA-")
            return (
              <Badge
                variant="outline"
                className="border-border bg-secondary text-[11px] font-medium capitalize"
              >
                {isWhatsAppIntake
                  ? "WA Intake"
                  : app.source.replace(/_/g, " ")}
              </Badge>
            )
          },
        }),
        columnHelper.accessor("totalPassportCount", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Pilgrims" />
          ),
          cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">
              <span className="font-mono font-medium text-foreground tabular-nums">
                {row.original.totalPassportCount}
              </span>{" "}
              Pax
            </span>
          ),
        }),
        columnHelper.accessor("status", {
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Status" />
          ),
          cell: ({ row }) => (
            <StatusBadge
              status={row.original.status}
              createdAt={row.original.createdAt}
              slaOverdueHours={slaOverdueHours}
              showSlaWarning={true}
            />
          ),
        }),
        columnHelper.accessor(
          (row) =>
            row.quotes?.[0]?.grandTotalPkr || row.calculatedVisaTotalPkr || 0,
          {
            id: "amountPkr",
            header: ({ column }) => (
              <DataTableColumnHeader
                column={column}
                title="Amount"
                className="justify-end"
              />
            ),
            cell: ({ getValue }) => {
              const total = getValue()
              return (
                <div className="text-right">
                  {total > 0 ? (
                    <TabularPrice amount={total} className="text-xs" />
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Pending
                    </span>
                  )}
                </div>
              )
            },
          }
        ),
        columnHelper.display({
          id: "worksheet",
          header: () => (
            <div className="text-right text-xs font-semibold text-foreground">
              Worksheet
            </div>
          ),
          cell: ({ row }) => (
            <div className="text-right">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Open quoting worksheet for ${row.original.referenceNumber}`}
                render={
                  <Link href={`/admin/applications/${row.original.id}`} />
                }
                nativeButton={false}
                className="hover:text-primary"
              >
                <ArrowUpRight aria-hidden="true" />
              </Button>
            </div>
          ),
        }),
      ]),
    [slaOverdueHours]
  )

  const boundedApplications = React.useMemo(
    () => applications.slice(0, 6),
    [applications]
  )

  return (
    <Card className="border-border bg-card pb-0 shadow-xs">
      <CardHeader>
        <CardTitle className="font-display text-base font-bold text-foreground">
          Recent Inquiry Feed
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          Latest pilgrim dossiers submitted across public and WhatsApp channels
        </CardDescription>
        <CardAction>
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-semibold hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            render={<Link href="/admin/applications" />}
            nativeButton={false}
          >
            <span>View All Queue</span>
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="px-0">
        <DataTable
          data={boundedApplications}
          columns={columns}
          getRowId={(row) => row.id}
          enableSearch={false}
          enableColumnVisibility={false}
          enablePagination={false}
          defaultPageSize={6}
          emptyTitle="No recent applications"
          emptyDescription="New pilgrim inquiries will appear here as soon as they are submitted."
          tableContainerClassName="rounded-none border-0 border-t border-border shadow-none"
        />
      </CardContent>
    </Card>
  )
}
