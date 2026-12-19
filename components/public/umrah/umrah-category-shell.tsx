import * as React from "react"
import { PublicPageHeader } from "@/components/public/public-page-header"
import { Skeleton } from "@/components/ui/skeleton"
import { BRAND_ARABIC_NAME } from "@/lib/constants/brand"
import type { PakistanGatewayCitySlug } from "@/lib/seo/slugs"

export type UmrahCategoryRouteKey =
  "all" | PakistanGatewayCitySlug | "ramadan-2027"

export interface UmrahCategoryHeaderProps {
  activeRoute: UmrahCategoryRouteKey
  breadcrumbs?: ReadonlyArray<{ label: string; href: string }>
  title: string
  description: string
  arabicText?: React.ReactNode
  totalDeparturesCount?: number
  lowestFarePkr?: number | null
  customBuilderHref?: string
}

export function UmrahCategoryHeader({
  title,
  description,
  arabicText = BRAND_ARABIC_NAME,
}: UmrahCategoryHeaderProps): React.ReactElement {
  return (
    <PublicPageHeader
      container="page"
      title={title}
      description={description}
      arabicText={arabicText}
    />
  )
}

export function UmrahCategoryExplorerSkeleton(): React.ReactElement {
  return (
    <div
      aria-busy="true"
      aria-label="Loading Umrah departures"
      className="min-h-screen bg-background"
    >
      <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-2">
            <Skeleton className="h-9 w-72 sm:h-10 sm:w-96" />
            <Skeleton className="h-4 w-full max-w-xl" />
          </div>
          <Skeleton className="h-6 w-28" />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pt-3.5 pb-8 sm:px-6 sm:pt-4 sm:pb-10 lg:px-8">
        <div className="rounded-2xl border border-border bg-card p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border/80 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-9 w-56 rounded-xl" />
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
              <Skeleton className="h-8 w-24 rounded-full" />
            </div>
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>

          <div className="mt-3 flex items-stretch gap-2 overflow-hidden">
            {Array.from({ length: 7 }, (_, idx) => (
              <Skeleton
                key={idx}
                className="h-16 min-w-[132px] shrink-0 rounded-xl"
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col items-start gap-5 lg:flex-row">
          <div className="hidden w-[272px] shrink-0 rounded-2xl border border-border bg-card p-4 lg:flex lg:flex-col lg:gap-4">
            <Skeleton className="h-5 w-20" />
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-5/6" />
              <Skeleton className="h-5 w-4/5" />
            </div>
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <Skeleton className="h-4 w-24" />
              <div className="flex flex-wrap gap-1.5">
                <Skeleton className="h-8 w-14 rounded-lg" />
                <Skeleton className="h-8 w-16 rounded-lg" />
                <Skeleton className="h-8 w-14 rounded-lg" />
                <Skeleton className="h-8 w-16 rounded-lg" />
              </div>
            </div>
            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
            <div className="flex flex-col gap-3 border-t border-border pt-3">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
            </div>
          </div>

          <div className="flex w-full min-w-0 flex-1 flex-col gap-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-2.5 sm:px-4">
              <Skeleton className="h-5 w-36" />
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-8 w-16 rounded-lg" />
                <Skeleton className="h-8 w-24 rounded-lg" />
                <Skeleton className="h-8 w-24 rounded-lg" />
                <Skeleton className="h-8 w-18 rounded-lg" />
              </div>
            </div>

            {Array.from({ length: 4 }, (_, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5 md:grid-cols-12"
              >
                <div className="flex items-center gap-3 md:col-span-3">
                  <Skeleton className="h-10 w-16 shrink-0 rounded-xl" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>

                <div className="flex flex-col gap-2 md:col-span-6">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                  <div className="flex gap-1.5 pt-1">
                    <Skeleton className="h-5 w-20 rounded-md" />
                    <Skeleton className="h-5 w-24 rounded-md" />
                  </div>
                </div>

                <div className="flex flex-col gap-2 border-t border-border pt-3 md:col-span-3 md:items-end md:border-t-0 md:border-l md:pt-0 md:pl-4">
                  <Skeleton className="h-6 w-28" />
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="h-10 w-36 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
