import * as React from "react"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function AdminDashboardLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading Al Ramlah Travels operational workspace"
      className="flex w-full flex-col gap-6"
    >
      <span className="sr-only">
        Loading Al Ramlah Travels operational workspace…
      </span>

      {/* Header bar skeleton */}
      <div className="flex flex-col justify-between gap-3 border-b border-border/80 pb-5 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-56 rounded-lg" />
          <Skeleton className="h-8 w-36 rounded-lg" />
        </div>
      </div>

      {/* 6 SectionCards skeleton */}
      <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @4xl/main:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <Card key={idx} className="border-border">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="mt-2 h-8 w-36" />
            </CardHeader>
            <CardFooter className="flex-col items-start gap-1.5 border-t-0 bg-transparent pt-0">
              <Skeleton className="h-3.5 w-44" />
              <Skeleton className="h-3 w-36" />
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* Charts skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="border-border lg:col-span-7">
          <CardHeader>
            <Skeleton className="h-5 w-56" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[260px] w-full rounded-lg" />
          </CardContent>
        </Card>
        <Card className="border-border lg:col-span-5">
          <CardHeader>
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-60 max-w-full" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[260px] w-full rounded-lg" />
          </CardContent>
        </Card>
      </div>

      {/* Main operational table skeleton */}
      <Card className="border-border">
        <CardHeader className="border-b border-border">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-8 w-32 rounded-lg" />
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 pt-4">
          {[0, 1, 2, 3, 4].map((rowIdx) => (
            <Skeleton key={rowIdx} className="h-11 w-full rounded-lg" />
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
