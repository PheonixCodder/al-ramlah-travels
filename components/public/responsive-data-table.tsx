"use client"

import * as React from "react"
import { ChevronDown, ChevronUp } from "lucide-react"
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
}

export function ResponsiveTableRow({
  mobileHidden = false,
  className,
  ...props
}: ResponsiveTableRowProps): React.ReactElement {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "flex flex-col gap-2.5 border-b border-border p-4 transition-colors last:border-b-0 hover:bg-secondary/35 motion-reduce:transition-none md:table-row md:p-0",
        mobileHidden && "max-md:hidden",
        className
      )}
      {...props}
    />
  )
}

export interface ResponsiveTableBodyProps extends React.ComponentProps<"tbody"> {
  mobileInitialRows?: number
  mobileItemLabel?: string
}

export function ResponsiveTableBody({
  mobileInitialRows,
  mobileItemLabel = "rows",
  className,
  children,
  ...props
}: ResponsiveTableBodyProps): React.ReactElement {
  const [isExpanded, setIsExpanded] = React.useState(false)
  const childArray = React.Children.toArray(children)
  const totalRows = childArray.length
  const hasDisclosure =
    typeof mobileInitialRows === "number" &&
    mobileInitialRows > 0 &&
    totalRows > mobileInitialRows
  const hiddenCount = hasDisclosure ? totalRows - mobileInitialRows : 0

  const mappedChildren = hasDisclosure
    ? childArray.map((child, idx) => {
        if (
          !isExpanded &&
          idx >= mobileInitialRows &&
          React.isValidElement<ResponsiveTableRowProps>(child)
        ) {
          return React.cloneElement(child, {
            mobileHidden: true,
          })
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
          className="block border-t border-border bg-secondary/35 md:hidden"
        >
          <tr className="block">
            <td colSpan={20} className="block p-3">
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setIsExpanded((prev) => !prev)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-bold whitespace-nowrap text-primary transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:opacity-90 motion-reduce:transition-none"
              >
                {isExpanded ? (
                  <>
                    <span>
                      Show first {mobileInitialRows} {mobileItemLabel}
                    </span>
                    <ChevronUp className="size-4 shrink-0" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <span>
                      Show all {totalRows} {mobileItemLabel} (+{hiddenCount}{" "}
                      more)
                    </span>
                    <ChevronDown
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                  </>
                )}
              </button>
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
