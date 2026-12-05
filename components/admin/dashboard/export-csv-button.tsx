"use client"

import * as React from "react"
import { Download } from "lucide-react"

import { exportApplicationsCsvAction } from "@/app/actions/quotes"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { buildSanitizedCsv, sanitizeCsvCell } from "./overview-metrics"

export { sanitizeCsvCell, buildSanitizedCsv }

export type ExportCsvStatus =
  | "pending_quote"
  | "quoted"
  | "revision_requested"
  | "approved"
  | "rejected"
  | "cancelled"

export interface ExportCsvFilters {
  fromDate?: string
  toDate?: string
  status?: ExportCsvStatus
}

export interface ExportCsvButtonProps {
  filename?: string
  canExport?: boolean
  filters?: ExportCsvFilters
  fromDate?: string
  toDate?: string
  status?: ExportCsvStatus
}

function triggerBrowserCsvDownload(csvContent: string, downloadFilename: string) {
  const csvBlob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  })
  const url = URL.createObjectURL(csvBlob)
  const link = document.createElement("a")
  link.setAttribute("href", url)
  link.setAttribute("download", downloadFilename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function ExportCsvButton({
  filename = "al-ramlah-applications-export.csv",
  canExport = true,
  filters,
  fromDate,
  toDate,
  status,
}: ExportCsvButtonProps) {
  const [isExporting, setIsExporting] = React.useState(false)
  const [exportError, setExportError] = React.useState<string | null>(null)

  if (!canExport) {
    return null
  }

  const handleDownloadCsv = async () => {
    setExportError(null)
    setIsExporting(true)
    try {
      const res = await exportApplicationsCsvAction({
        fromDate: filters?.fromDate ?? fromDate,
        toDate: filters?.toDate ?? toDate,
        status: filters?.status ?? status,
      })
      if (!res.success) {
        const msg = res.error || "Failed to export CSV."
        setExportError(msg)
        toast.add({ title: "Export failed", description: msg, type: "error" })
        return
      }
      triggerBrowserCsvDownload(res.csvContent, res.filename || filename)
      toast.add({
        title: "CSV report exported",
        description: res.filename || filename,
        type: "success",
      })
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to export CSV."
      setExportError(msg)
      toast.add({ title: "Export failed", description: msg, type: "error" })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="outline"
        size="sm"
        disabled={isExporting}
        onClick={handleDownloadCsv}
        className="border-border bg-card text-xs font-semibold hover:border-gold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {isExporting ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <Download data-icon="inline-start" aria-hidden="true" />
        )}
        <span>{isExporting ? "Exporting…" : "Export CSV Report"}</span>
      </Button>
      {exportError && (
        <span
          role="alert"
          className="text-[11px] font-medium text-status-danger"
        >
          {exportError}
        </span>
      )}
    </div>
  )
}
