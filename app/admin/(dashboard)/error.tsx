"use client"

import * as React from "react"
import Link from "next/link"
import { AlertTriangle, LayoutDashboard, RotateCcw } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function AdminDashboardErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  React.useEffect(() => {
    console.error(
      "[AdminDashboardErrorBoundary] Unhandled admin workspace error:",
      error.digest ?? error.name
    )
  }, [error])

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="flex min-h-[65vh] w-full items-center justify-center px-4 py-12 text-foreground"
    >
      <Card className="w-full max-w-lg border-border bg-card shadow-md">
        <CardHeader className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-gold/40 bg-primary/5 text-primary">
            <AlertTriangle className="size-7" aria-hidden="true" />
          </div>
          <CardTitle className="font-display text-2xl font-bold text-foreground">
            Unable to load this operational view
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Pilgrim applications, quotations, and CRM records remain intact.
            Retry this view or return to the Executive Overview dashboard.
          </CardDescription>
        </CardHeader>

        {error.digest && (
          <CardContent>
            <Alert
              variant="destructive"
              className="border-status-danger-border bg-status-danger-bg text-status-danger"
            >
              <AlertTriangle aria-hidden="true" />
              <AlertTitle className="text-xs font-semibold">
                Diagnostic Reference
              </AlertTitle>
              <AlertDescription className="text-xs tabular-nums">
                Diagnostic Ref: <span className="font-mono">{error.digest}</span>
              </AlertDescription>
            </Alert>
          </CardContent>
        )}

        <CardFooter className="flex w-full flex-col gap-3 border-t border-border sm:flex-row sm:justify-center">
          <Button type="button" onClick={() => reset()}>
            <RotateCcw data-icon="inline-start" aria-hidden="true" />
            <span>Retry View</span>
          </Button>

          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/admin" />}
          >
            <LayoutDashboard data-icon="inline-start" aria-hidden="true" />
            <span>Back to Overview</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
