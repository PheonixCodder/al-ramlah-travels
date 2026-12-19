"use client"

import * as React from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface ResponsiveDataTableProps extends React.ComponentProps<"table"> {
  caption?: string
  containerClassName?: string
}

export function ResponsiveDataTable({
  caption,
  containerClassName,
  className,
  children,
  ...props
}: ResponsiveDataTableProps): React.ReactElement {
  return (
    <div
      data-slot="responsive-data-table"
      className={cn(
        "relative w-full min-w-0 md:overflow-x-auto",
        containerClassName
      )}
    >
      <table
        data-slot="table"
        className={cn(
          "block w-full caption-bottom text-left text-xs sm:text-sm md:table",
          className
        )}
        {...props}
      >
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        {children}
      </table>
    </div>
  )
}

export function ResponsiveTableHeader({
  className,
  ...props
}: React.ComponentProps<"thead">): React.ReactElement {
  return (
    <thead
      data-slot="table-header"
      className={cn(
        "sr-only bg-secondary md:not-sr-only md:table-header-group [&_tr]:border-b [&_tr]:border-border",
        className
      )}
      {...props}
    />
  )
}

export interface ResponsiveTableHeadProps extends React.ComponentProps<"th"> {
  align?: "left" | "right"
}

export function ResponsiveTableHead({
  align = "left",
  className,
  ...props
}: ResponsiveTableHeadProps): React.ReactElement {
  return (
    <th
      data-slot="table-head"
      scope="col"
      className={cn(
        "h-auto px-4 py-3 text-left align-middle font-bold whitespace-normal text-primary",
        align === "right" && "text-right",
        className
      )}
      {...props}
    />
  )
}

export interface ResponsiveTableRowProps extends React.ComponentProps<"tr"> {
  mobileHidden?: boolean
  collapsedHidden?: boolean
}

export function ResponsiveTableRow({
  mobileHidden = false,
  collapsedHidden = false,
  className,
  ...props
}: ResponsiveTableRowProps): React.ReactElement {
  return (
    <tr
      data-slot="table-row"
      hidden={collapsedHidden || undefined}
      className={cn(
        "flex flex-col gap-2.5 border-b border-border p-4 transition-colors last:border-b-0 hover:bg-secondary/35 motion-reduce:transition-none md:table-row md:p-0",
        mobileHidden && "max-md:hidden",
        collapsedHidden && "hidden",
        className
      )}
      {...props}
    />
  )
}

export interface ResponsiveTableBodyProps extends React.ComponentProps<"tbody"> {
  initialRows?: number
  mobileInitialRows?: number
  mobileItemLabel?: string
}

export function ResponsiveTableBody({
  initialRows,
  mobileInitialRows,
  mobileItemLabel = "rows",
  className,
  children,
  ...props
}: ResponsiveTableBodyProps): React.ReactElement {
  const [isExpanded, setIsExpanded] = React.useState(false)
  const childArray = React.Children.toArray(children)
  const totalRows = childArray.length
  const effectiveInitialRows =
    typeof initialRows === "number" && initialRows > 0
      ? initialRows
      : mobileInitialRows
  const isAllViewportsCap = typeof initialRows === "number" && initialRows > 0
  const hasDisclosure =
    typeof effectiveInitialRows === "number" &&
    effectiveInitialRows > 0 &&
    totalRows > effectiveInitialRows
  const hiddenCount =
    hasDisclosure && effectiveInitialRows ? totalRows - effectiveInitialRows : 0
  const toggleLabel = isExpanded
    ? `Show first ${effectiveInitialRows} ${mobileItemLabel}`
    : `Show all ${totalRows} ${mobileItemLabel} (+${hiddenCount} more)`

  const mappedChildren =
    hasDisclosure && effectiveInitialRows
      ? childArray.map((child, idx) => {
          if (
            !isExpanded &&
            idx >= effectiveInitialRows &&
            React.isValidElement<ResponsiveTableRowProps>(child)
          ) {
            return React.cloneElement(
              child,
              isAllViewportsCap
                ? { collapsedHidden: true }
                : { mobileHidden: true }
            )
          }
          return child
        })
      : children

  return (
    <>
      <tbody
        data-slot="table-body"
        className={cn(
          "flex flex-col divide-y divide-border md:table-row-group md:divide-y-0 [&_tr:last-child]:border-0",
          className
        )}
        {...props}
      >
        {mappedChildren}
      </tbody>
      {hasDisclosure ? (
        <tfoot
          data-slot="table-mobile-disclosure"
          className={cn(
            "border-t border-border bg-secondary/35",
            isAllViewportsCap
              ? "block md:table-footer-group"
              : "block md:hidden"
          )}
        >
          <tr className={isAllViewportsCap ? "block md:table-row" : "block"}>
            <td
              colSpan={20}
              className={
                isAllViewportsCap ? "block p-3 md:table-cell" : "block p-3"
              }
            >
              <Button
                type="button"
                variant="outline"
                aria-expanded={isExpanded}
                onClick={() => setIsExpanded((prev) => !prev)}
                className="min-h-10 w-full rounded-xl border-border bg-background px-4 py-2 text-xs font-bold whitespace-nowrap text-primary transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none"
              >
                <span>{toggleLabel}</span>
                {isExpanded ? (
                  <ChevronUp
                    data-icon="inline-end"
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronDown
                    data-icon="inline-end"
                    className="size-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </Button>
            </td>
          </tr>
        </tfoot>
      ) : null}
    </>
  )
}

export interface ResponsiveDataCellProps extends React.ComponentProps<"td"> {
  label?: string
  isRowHeader?: boolean
  mobileLayout?: "stacked" | "inline"
  align?: "left" | "right"
  valueClassName?: string
}

export function ResponsiveDataCell({
  label,
  isRowHeader = false,
  mobileLayout = "stacked",
  align = "left",
  className,
  valueClassName,
  children,
  ...props
}: ResponsiveDataCellProps): React.ReactElement {
  if (isRowHeader) {
    return (
      <td
        data-slot="table-cell"
        className={cn(
          "block p-0 text-sm leading-snug font-bold text-primary md:table-cell md:px-4 md:py-3.5 md:align-top",
          align === "right" && "md:text-right",
          className
        )}
        {...props}
      >
        {children}
      </td>
    )
  }

  return (
    <td
      data-slot="table-cell"
      className={cn(
        mobileLayout === "inline"
          ? "flex items-baseline justify-between gap-3 p-0 text-xs md:table-cell md:px-4 md:py-3.5 md:align-middle md:text-sm"
          : "flex flex-col gap-0.5 p-0 text-xs wrap-anywhere md:table-cell md:px-4 md:py-3.5 md:align-top md:text-sm md:wrap-normal",
        align === "right" && "md:text-right",
        className
      )}
      {...props}
    >
      {label ? (
        <span className="shrink-0 text-xs font-semibold text-muted-foreground md:hidden">
          {label}
        </span>
      ) : null}
      <div
        className={cn(
          "min-w-0 leading-relaxed text-foreground md:contents",
          mobileLayout === "inline" && "text-right",
          valueClassName
        )}
      >
        {children}
      </div>
    </td>
  )
}
