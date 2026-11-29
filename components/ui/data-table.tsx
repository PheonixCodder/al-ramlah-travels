"use client"

import * as React from "react"
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  FlexRender,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table"
import {
  ArrowDownIcon,
  ArrowUpDownIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  Columns3Icon,
  InboxIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

export const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
})

export type DataTableFeatures = typeof dataTableFeatures

export type DataTableColumnDef<
  TData extends RowData,
  TValue = unknown,
> = ColumnDef<DataTableFeatures, TData, TValue>

export function createDataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>()
}

export interface DataTableColumnHeaderProps<
  TData extends RowData,
  TValue = unknown,
> extends React.ComponentProps<"div"> {
  column: Column<DataTableFeatures, TData, TValue>
  title: string
}

export function DataTableColumnHeader<
  TData extends RowData,
  TValue = unknown,
>({
  column,
  title,
  className,
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return <div className={cn("font-medium", className)}>{title}</div>
  }

  const sorted = column.getIsSorted()

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="-ml-2 h-7 px-2 text-xs font-semibold text-foreground hover:bg-muted"
        onClick={() => column.toggleSorting(sorted === "asc")}
      >
        <span>{title}</span>
        {sorted === "desc" ? (
          <ArrowDownIcon className="size-3.5 text-primary" aria-hidden="true" />
        ) : sorted === "asc" ? (
          <ArrowUpIcon className="size-3.5 text-primary" aria-hidden="true" />
        ) : (
          <ArrowUpDownIcon
            className="size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </Button>
    </div>
  )
}

export interface DataTableFacetOption {
  label: string
  value: string
}

export interface DataTableFacetFilterConfig {
  columnId: string
  label: string
  allLabel?: string
  options: DataTableFacetOption[]
}

export interface DataTableProps<TData extends RowData> {
  data: TData[]
  columns: DataTableColumnDef<TData, never>[] | DataTableColumnDef<TData>[]
  getRowId?: (originalRow: TData, index: number) => string
  searchPlaceholder?: string
  searchColumnId?: string
  enableSearch?: boolean
  enableColumnVisibility?: boolean
  enablePagination?: boolean
  enableRowSelection?: boolean
  defaultPageSize?: number
  pageSizeOptions?: number[]
  initialSorting?: SortingState
  facetFilters?: DataTableFacetFilterConfig[]
  toolbarSlot?: React.ReactNode
  toolbarActionsSlot?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: React.ReactNode
  onRowClick?: (row: TData) => void
  className?: string
  tableContainerClassName?: string
}

export function DataTable<TData extends RowData>({
  data,
  columns,
  getRowId,
  searchPlaceholder = "Filter records...",
  searchColumnId,
  enableSearch = true,
  enableColumnVisibility = true,
  enablePagination = true,
  enableRowSelection = false,
  defaultPageSize = 20,
  pageSizeOptions = [10, 20, 30, 50, 100],
  initialSorting = [],
  facetFilters = [],
  toolbarSlot,
  toolbarActionsSlot,
  emptyTitle = "No matching records",
  emptyDescription = "Adjust your search or filter criteria to view results.",
  emptyAction,
  onRowClick,
  className,
  tableContainerClassName,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting)
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  )
  const [globalFilter, setGlobalFilter] = React.useState("")
  const [columnVisibility, setColumnVisibility] =
    React.useState<ColumnVisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: defaultPageSize,
  })

  const paginationSelectId = React.useId()

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns: columns as DataTableColumnDef<TData>[],
    state: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      rowSelection,
      pagination,
    },
    ...(getRowId ? { getRowId } : {}),
    enableRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater)
      setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    },
    onGlobalFilterChange: (updater) => {
      setGlobalFilter(updater)
      setPagination((prev) => ({ ...prev, pageIndex: 0 }))
    },
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
  })

  const searchColumn = searchColumnId
    ? table.getColumn(searchColumnId)
    : undefined

  const searchValue = searchColumn
    ? String(searchColumn.getFilterValue() ?? "")
    : globalFilter

  const handleSearchChange = (nextVal: string) => {
    if (searchColumn) {
      searchColumn.setFilterValue(nextVal || undefined)
    } else {
      setGlobalFilter(nextVal)
    }
  }

  const hideableColumns = table
    .getAllColumns()
    .filter(
      (column) => typeof column.accessorFn !== "undefined" && column.getCanHide()
    )

  const showToolbar =
    enableSearch ||
    facetFilters.length > 0 ||
    Boolean(toolbarSlot) ||
    Boolean(toolbarActionsSlot) ||
    (enableColumnVisibility && hideableColumns.length > 0)

  const visibleRows = enablePagination
    ? table.getRowModel().rows
    : table.getPrePaginatedRowModel().rows

  const totalFilteredCount = table.getFilteredRowModel().rows.length
  const pageCount = Math.max(1, table.getPageCount())

  return (
    <div className={cn("flex w-full flex-col gap-3", className)}>
      {showToolbar ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            {enableSearch ? (
              <InputGroup className="w-full max-w-xs bg-card">
                <InputGroupAddon align="inline-start">
                  <SearchIcon aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  type="search"
                  value={searchValue}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                />
                {searchValue ? (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      type="button"
                      size="icon-xs"
                      aria-label="Clear search"
                      onClick={() => handleSearchChange("")}
                    >
                      <XIcon aria-hidden="true" />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>
            ) : null}

            {facetFilters.map((facet) => {
              const col = table.getColumn(facet.columnId)
              if (!col) return null
              const rawVal = col.getFilterValue()
              const activeVal =
                typeof rawVal === "string" && rawVal.length > 0
                  ? rawVal
                  : "__all__"
              const allItems = [
                {
                  label: facet.allLabel ?? `All ${facet.label}`,
                  value: "__all__",
                },
                ...facet.options,
              ]

              return (
                <Select
                  key={facet.columnId}
                  value={activeVal}
                  items={allItems}
                  onValueChange={(val) => {
                    if (val === null || val === "__all__") {
                      col.setFilterValue(undefined)
                    } else {
                      col.setFilterValue(val)
                    }
                  }}
                >
                  <SelectTrigger
                    size="sm"
                    className="min-w-36 bg-card"
                    aria-label={facet.label}
                  >
                    <SelectValue placeholder={facet.label} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {allItems.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )
            })}

            {toolbarSlot}
          </div>

          <div className="flex items-center gap-2">
            {toolbarActionsSlot}

            {enableColumnVisibility && hideableColumns.length > 0 ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button type="button" variant="outline" size="sm" />}
                >
                  <Columns3Icon data-icon="inline-start" aria-hidden="true" />
                  <span>Columns</span>
                  <ChevronDownIcon data-icon="inline-end" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  {hideableColumns.map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(checked) =>
                        column.toggleVisibility(Boolean(checked))
                      }
                    >
                      {column.id.replace(/([A-Z])/g, " $1").trim()}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      ) : null}

      <div
        className={cn(
          "overflow-hidden rounded-xl border border-border bg-card shadow-xs",
          tableContainerClassName
        )}
      >
        <Table>
          <TableHeader className="bg-muted/60">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} colSpan={header.colSpan}>
                    {header.isPlaceholder ? null : (
                      <FlexRender header={header} />
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {visibleRows.length > 0 ? (
              visibleRows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  onClick={
                    onRowClick ? () => onRowClick(row.original) : undefined
                  }
                  className={cn(onRowClick && "cursor-pointer")}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      <FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={Math.max(1, table.getVisibleLeafColumns().length)}
                  className="p-6"
                >
                  <Empty className="border-0 py-6">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <InboxIcon aria-hidden="true" />
                      </EmptyMedia>
                      <EmptyTitle>{emptyTitle}</EmptyTitle>
                      <EmptyDescription>{emptyDescription}</EmptyDescription>
                    </EmptyHeader>
                    {emptyAction}
                  </Empty>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {enablePagination && totalFilteredCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="text-xs text-muted-foreground tabular-nums">
            {enableRowSelection ? (
              <span>
                {table.getFilteredSelectedRowModel().rows.length} of{" "}
                {totalFilteredCount} row(s) selected
              </span>
            ) : (
              <span>Showing {visibleRows.length} of {totalFilteredCount} record(s)</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 lg:gap-6">
            <div className="hidden items-center gap-2 sm:flex">
              <Label
                htmlFor={paginationSelectId}
                className="text-xs font-medium text-muted-foreground"
              >
                Rows per page
              </Label>
              <Select
                value={`${pagination.pageSize}`}
                items={pageSizeOptions.map((size) => ({
                  label: `${size}`,
                  value: `${size}`,
                }))}
                onValueChange={(value) => {
                  if (value !== null) {
                    table.setPageSize(Number(value))
                  }
                }}
              >
                <SelectTrigger
                  size="sm"
                  className="w-20 bg-card tabular-nums"
                  id={paginationSelectId}
                >
                  <SelectValue placeholder={`${pagination.pageSize}`} />
                </SelectTrigger>
                <SelectContent side="top">
                  <SelectGroup>
                    {pageSizeOptions.map((size) => (
                      <SelectItem key={size} value={`${size}`}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="text-xs font-medium text-foreground tabular-nums">
              Page {pagination.pageIndex + 1} of {pageCount}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="hidden sm:inline-flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
                aria-label="Go to first page"
              >
                <ChevronsLeftIcon aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label="Go to previous page"
              >
                <ChevronLeftIcon aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                aria-label="Go to next page"
              >
                <ChevronRightIcon aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="hidden sm:inline-flex"
                onClick={() => table.setPageIndex(pageCount - 1)}
                disabled={!table.getCanNextPage()}
                aria-label="Go to last page"
              >
                <ChevronsRightIcon aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
