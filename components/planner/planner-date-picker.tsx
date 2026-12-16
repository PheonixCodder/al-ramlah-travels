"use client"

import * as React from "react"
import { useState } from "react"
import { CalendarDays } from "lucide-react"
import type { Matcher } from "react-day-picker"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { FieldLabel } from "@/components/ui/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  formatDisplayDate as formatSharedDisplayDate,
  getTodayPktDate,
  parseIsoCalendarDate,
  toIsoCalendarDate,
} from "@/lib/domain/date-formatters"
import { cn } from "@/lib/utils"

export interface PlannerDatePickerProps {
  value: string // Format: YYYY-MM-DD
  onChange: (isoDate: string) => void
  minDate?: string // Format: YYYY-MM-DD
  maxDate?: string // Format: YYYY-MM-DD
  rangeStart?: string // Format: YYYY-MM-DD
  rangeEnd?: string // Format: YYYY-MM-DD
  numberOfMonths?: number
  label?: string
  badgeText?: string
  disabled?: boolean
  className?: string
  placeholder?: string
  id?: string
}

/**
 * Parses YYYY-MM-DD string into a local Date object without UTC timezone shifts.
 */
export function parseLocalIsoDate(isoStr: string): Date {
  return parseIsoCalendarDate(isoStr) ?? getTodayPktDate()
}

/**
 * Formats a local Date object into a YYYY-MM-DD string without UTC timezone shifts.
 */
export function formatToLocalIso(date: Date): string {
  return toIsoCalendarDate(date)
}

/**
 * Formats a YYYY-MM-DD string into a deterministic display format (e.g. "15 Nov 2026").
 */
export function formatDisplayDate(isoStr: string): string {
  if (!isoStr) return ""
  return formatSharedDisplayDate(isoStr, isoStr)
}

export function PlannerDatePicker({
  value,
  onChange,
  minDate,
  maxDate,
  rangeStart,
  rangeEnd,
  numberOfMonths = 1,
  label,
  badgeText,
  disabled = false,
  className,
  placeholder = "Select date",
  id,
}: PlannerDatePickerProps) {
  const [open, setOpen] = useState(false)
  const todayPktDate = React.useMemo(() => getTodayPktDate(), [])

  const selectedDate = React.useMemo(
    () => parseIsoCalendarDate(value),
    [value]
  )

  const formattedDisplay = React.useMemo(() => {
    return value ? formatDisplayDate(value) : ""
  }, [value])

  const minDateObj = React.useMemo(
    () => parseIsoCalendarDate(minDate),
    [minDate]
  )

  const maxDateObj = React.useMemo(
    () => parseIsoCalendarDate(maxDate),
    [maxDate]
  )

  // satisfies AC-10: anchor calendar viewport to selected date, minimum date, or PKT today
  const anchorMonth = React.useMemo(
    () => selectedDate ?? minDateObj ?? todayPktDate,
    [selectedDate, minDateObj, todayPktDate]
  )
  const anchorKey = toIsoCalendarDate(anchorMonth)
  const [monthState, setMonthState] = React.useState<{
    anchorKey: string
    month: Date
  }>(() => ({
    anchorKey,
    month: anchorMonth,
  }))

  const displayedMonth =
    monthState.anchorKey === anchorKey ? monthState.month : anchorMonth

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setMonthState({ anchorKey, month: anchorMonth })
      }
      setOpen(nextOpen)
    },
    [anchorKey, anchorMonth]
  )

  const disabledMatcher = React.useMemo<Matcher | Matcher[] | undefined>(() => {
    const matchers: Matcher[] = []
    if (minDateObj) matchers.push({ before: minDateObj })
    if (maxDateObj) matchers.push({ after: maxDateObj })
    return matchers.length > 0 ? matchers : undefined
  }, [minDateObj, maxDateObj])

  const stayWindow = React.useMemo(
    () =>
      rangeStart || rangeEnd
        ? { from: rangeStart, to: rangeEnd }
        : undefined,
    [rangeStart, rangeEnd]
  )

  const datePickerContent = (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              "min-h-11 w-full justify-between gap-2 rounded-lg border-border bg-secondary px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-gold-border hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none sm:text-sm",
              className
            )}
          />
        }
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          <CalendarDays
            className="size-4 shrink-0 text-gold-text"
            aria-hidden="true"
          />
          <span
            className={cn(
              "truncate tabular-nums",
              !formattedDisplay && "text-muted-foreground"
            )}
          >
            {formattedDisplay || placeholder}
          </span>
        </span>
        {!label && badgeText && (
          <Badge
            variant="outline"
            className="shrink-0 rounded border-border bg-card px-1.5 py-0 text-xs font-bold text-primary"
          >
            {badgeText}
          </Badge>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-auto rounded-2xl border border-border bg-popover p-2.5 shadow-md"
      >
        {/* satisfies AC-10: keep pagedNavigation false so J01 2-click Next crosses >30d predictably */}
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={anchorMonth}
          month={displayedMonth}
          onMonthChange={(nextMonth) =>
            setMonthState({ anchorKey, month: nextMonth })
          }
          today={todayPktDate}
          numberOfMonths={numberOfMonths}
          stayWindow={stayWindow}
          onSelect={(day) => {
            if (!day) return
            const nextIso = toIsoCalendarDate(day)
            if (nextIso) {
              onChange(nextIso)
              setOpen(false)
            }
          }}
          disabled={disabledMatcher}
          autoFocus
        />
      </PopoverContent>
    </Popover>
  )

  if (label) {
    return (
      <div className="flex w-full flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <FieldLabel
            htmlFor={id}
            className="text-xs font-medium text-muted-foreground"
          >
            {label}
          </FieldLabel>
          {badgeText && !disabled && (
            <Badge
              variant="outline"
              className="rounded border-border bg-secondary px-1.5 py-0 text-xs font-bold text-gold-text"
            >
              {badgeText}
            </Badge>
          )}
        </div>
        {datePickerContent}
      </div>
    )
  }

  return datePickerContent
}
