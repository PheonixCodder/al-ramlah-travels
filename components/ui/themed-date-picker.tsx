"use client"

import * as React from "react"
import { cn } from "cn"
import { CalendarDays } from "lucide-react"
import type { Matcher } from "react-day-picker"

import { Button } from "@/components/ui/button"
import {
  Calendar,
  type CalendarDayMeta,
  type CalendarDensity,
  type CalendarStayWindow,
} from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  formatDisplayDate,
  getTodayPktDate,
  parseIsoCalendarDate,
  toIsoCalendarDate,
} from "@/lib/domain/date-formatters"

export interface CalendarFooterBarProps {
  /** Next available ISO date (`YYYY-MM-DD`) to surface a jump button. */
  nextAvailableIso?: string | null
  nextAvailableLabel?: string
  onJumpToNextAvailable?: (iso: string) => void
  /** Optional quick jump to PKT today. */
  showTodayAction?: boolean
  todayLabel?: string
  onSelectToday?: () => void
  /** Optional concise footer hint (rendered at `text-xs`). */
  hint?: string | null
  /** Show Clear action when `hasValue` is true. */
  clearable?: boolean
  hasValue?: boolean
  clearLabel?: string
  onClear?: () => void
  className?: string
}

/**
 * Reusable calendar footer action bar (`"Jump to next available"`, `"Today"`, `"Clear date"`),
 * styled with a hairline top border outside DayPicker's live region (`AC-4`).
 */
export function CalendarFooterBar({
  nextAvailableIso,
  nextAvailableLabel = "Jump to next available",
  onJumpToNextAvailable,
  showTodayAction = false,
  todayLabel = "Today",
  onSelectToday,
  hint,
  clearable = false,
  hasValue = false,
  clearLabel = "Clear date",
  onClear,
  className,
}: CalendarFooterBarProps) {
  const canJump = Boolean(nextAvailableIso && onJumpToNextAvailable)
  const canToday = Boolean(showTodayAction && onSelectToday)
  const canClear = Boolean(clearable && hasValue && onClear)
  const trimmedHint = hint?.trim() ?? ""
  const hasHint = trimmedHint.length > 0

  if (!canJump && !canToday && !canClear && !hasHint) {
    return null
  }

  return (
    <div
      data-slot="calendar-footer-bar"
      className={cn(
        "sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-popover px-2.5 py-2",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {canJump && nextAvailableIso ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onJumpToNextAvailable?.(nextAvailableIso)}
            className="min-h-9 px-2.5 text-xs font-semibold text-primary hover:bg-secondary"
          >
            {nextAvailableLabel}
          </Button>
        ) : null}
        {canToday && onSelectToday ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onSelectToday}
            className="min-h-9 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            {todayLabel}
          </Button>
        ) : null}
        {hasHint ? (
          <span className="px-1 text-xs text-muted-foreground tabular-nums">
            {trimmedHint}
          </span>
        ) : null}
      </div>

      {canClear && onClear ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="ml-auto min-h-9 px-2.5 text-xs font-medium text-muted-foreground hover:text-destructive"
        >
          {clearLabel}
        </Button>
      ) : null}
    </div>
  )
}

function coerceDateInput(input: string | Date | undefined): Date | undefined {
  if (!input) return undefined
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return undefined
    return new Date(input.getFullYear(), input.getMonth(), input.getDate())
  }
  const trimmed = input.trim()
  if (/^\d{4}-\d{2}$/.test(trimmed)) {
    return parseIsoCalendarDate(`${trimmed}-01`)
  }
  return parseIsoCalendarDate(trimmed)
}

export interface ThemedDatePickerProps {
  id?: string
  /** Hidden input name when rendered in `"field"` mode (ignored for `"icon"` compound mode). */
  name?: string
  /** Current ISO date value (`YYYY-MM-DD` or `""`). */
  value: string
  /** Callback invoked with canonical `"YYYY-MM-DD"` on select or `""` on clear. */
  onChange: (isoDate: string) => void
  /** Minimum selectable date (`YYYY-MM-DD` or `Date`). */
  minDate?: string | Date
  /** Maximum selectable date (`YYYY-MM-DD` or `Date`). */
  maxDate?: string | Date
  /** Additional disabled date matchers merged with `minDate` / `maxDate`. */
  disabledDates?: Matcher | Matcher[]
  /** Fallback month displayed when `value` is empty (`YYYY-MM-DD`, `YYYY-MM`, or `Date`). */
  defaultMonth?: string | Date
  captionLayout?: "label" | "dropdown" | "dropdown-months" | "dropdown-years"
  startMonth?: Date
  endMonth?: Date
  numberOfMonths?: number
  density?: CalendarDensity
  dayMeta?: Readonly<Record<string, CalendarDayMeta>>
  stayWindow?: CalendarStayWindow
  nextAvailableIso?: string | null
  nextAvailableLabel?: string
  onJumpToNextAvailable?: (iso: string) => void
  clearable?: boolean
  clearLabel?: string
  footerHint?: string | null
  placeholder?: string
  /** `"field"` renders full `DD MMM YYYY` button; `"icon"` renders a `44×44px` trigger beside a compound text input. */
  triggerVariant?: "field" | "icon"
  ariaLabel?: string
  "aria-label"?: string
  "aria-invalid"?: boolean
  "aria-describedby"?: string
  disabled?: boolean
  align?: "start" | "center" | "end"
  side?: "top" | "bottom" | "left" | "right"
  sideOffset?: number
  className?: string
  triggerClassName?: string
  popoverClassName?: string
  closeOnSelect?: boolean
}

/**
 * Base UI Popover + Haramain-themed Calendar trigger replacing native `<input type="date">` (`AC-4`).
 * Anchors calendar month to `selectedDate ?? defaultMonth ?? minDate ?? PKT today` on open.
 */
export function ThemedDatePicker({
  id,
  name,
  value,
  onChange,
  minDate,
  maxDate,
  disabledDates,
  defaultMonth,
  captionLayout = "label",
  startMonth,
  endMonth,
  numberOfMonths = 1,
  density = "default",
  dayMeta,
  stayWindow,
  nextAvailableIso,
  nextAvailableLabel,
  onJumpToNextAvailable,
  clearable = false,
  clearLabel,
  footerHint,
  placeholder = "Select date",
  triggerVariant = "field",
  ariaLabel,
  "aria-label": ariaLabelAttr,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  disabled = false,
  align = "start",
  side = "bottom",
  sideOffset = 6,
  className,
  triggerClassName,
  popoverClassName,
  closeOnSelect = true,
}: ThemedDatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const todayPktDate = React.useMemo(() => getTodayPktDate(), [])

  const selectedDate = React.useMemo(() => coerceDateInput(value), [value])
  const minDateObj = React.useMemo(() => coerceDateInput(minDate), [minDate])
  const maxDateObj = React.useMemo(() => coerceDateInput(maxDate), [maxDate])
  const defaultMonthObj = React.useMemo(
    () => coerceDateInput(defaultMonth),
    [defaultMonth]
  )

  const anchorMonth = React.useMemo(
    () => selectedDate ?? defaultMonthObj ?? minDateObj ?? todayPktDate,
    [selectedDate, defaultMonthObj, minDateObj, todayPktDate]
  )
  const [month, setMonth] = React.useState<Date>(() => anchorMonth)

  // satisfies AC-4: synchronize displayed calendar month whenever popover opens
  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (nextOpen) {
        setMonth(anchorMonth)
      }
      setOpen(nextOpen)
    },
    [anchorMonth]
  )

  const disabledMatcher = React.useMemo<Matcher | Matcher[] | undefined>(() => {
    const matchers: Matcher[] = []
    if (minDateObj) matchers.push({ before: minDateObj })
    if (maxDateObj) matchers.push({ after: maxDateObj })
    if (disabledDates) {
      if (Array.isArray(disabledDates)) {
        matchers.push(...disabledDates)
      } else {
        matchers.push(disabledDates)
      }
    }
    return matchers.length > 0 ? matchers : undefined
  }, [minDateObj, maxDateObj, disabledDates])

  const resolvedStartMonth = React.useMemo(() => {
    if (startMonth) return startMonth
    if (captionLayout.startsWith("dropdown") && minDateObj) {
      return new Date(minDateObj.getFullYear(), minDateObj.getMonth(), 1)
    }
    return undefined
  }, [startMonth, captionLayout, minDateObj])

  const resolvedEndMonth = React.useMemo(() => {
    if (endMonth) return endMonth
    if (captionLayout.startsWith("dropdown") && maxDateObj) {
      return new Date(maxDateObj.getFullYear(), maxDateObj.getMonth(), 1)
    }
    return undefined
  }, [endMonth, captionLayout, maxDateObj])

  const handleJump = React.useCallback(
    (iso: string) => {
      const target = coerceDateInput(iso)
      if (target) {
        setMonth(target)
      }
      onJumpToNextAvailable?.(iso)
    },
    [onJumpToNextAvailable]
  )

  const handleClear = React.useCallback(() => {
    onChange("")
    setOpen(false)
  }, [onChange])

  const displayLabel = React.useMemo(
    () => (value ? formatDisplayDate(value, "") : ""),
    [value]
  )

  const resolvedAriaLabel =
    ariaLabelAttr ??
    ariaLabel ??
    (triggerVariant === "icon" ? "Open calendar" : undefined)

  return (
    <>
      {triggerVariant === "field" && name ? (
        <input type="hidden" name={name} value={value} />
      ) : null}
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          render={
            triggerVariant === "icon" ? (
              <Button
                id={id}
                type="button"
                variant="outline"
                size="icon"
                disabled={disabled}
                aria-label={resolvedAriaLabel}
                aria-invalid={ariaInvalid}
                aria-describedby={ariaDescribedBy}
                className={cn(
                  "size-11 min-h-11 min-w-11 shrink-0 rounded-lg border-border bg-card text-gold-text transition-colors hover:border-gold-border hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  className,
                  triggerClassName
                )}
              />
            ) : (
              <Button
                id={id}
                type="button"
                variant="outline"
                disabled={disabled}
                aria-label={resolvedAriaLabel}
                aria-invalid={ariaInvalid}
                aria-describedby={ariaDescribedBy}
                className={cn(
                  "min-h-11 w-full justify-between gap-2 rounded-lg border-border bg-background px-3 py-2 text-left text-sm font-normal text-foreground transition-colors hover:border-gold-border hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  !displayLabel && "text-muted-foreground",
                  className,
                  triggerClassName
                )}
              />
            )
          }
        >
          {triggerVariant === "icon" ? (
            <CalendarDays className="size-4" aria-hidden="true" />
          ) : (
            <>
              <span
                className={cn(
                  "truncate tabular-nums",
                  !displayLabel && "text-muted-foreground"
                )}
              >
                {displayLabel || placeholder}
              </span>
              <CalendarDays
                className="size-4 shrink-0 text-gold-text"
                aria-hidden="true"
              />
            </>
          )}
        </PopoverTrigger>
        <PopoverContent
          align={align}
          side={side}
          sideOffset={sideOffset}
          className={cn(
            "w-auto rounded-2xl border border-border bg-popover p-0 shadow-xl",
            popoverClassName
          )}
        >
          <Calendar
            mode="single"
            selected={selectedDate}
            month={month}
            onMonthChange={setMonth}
            today={todayPktDate}
            captionLayout={captionLayout}
            startMonth={resolvedStartMonth}
            endMonth={resolvedEndMonth}
            numberOfMonths={numberOfMonths}
            density={density}
            dayMeta={dayMeta}
            stayWindow={stayWindow}
            disabled={disabledMatcher}
            onSelect={(day) => {
              if (!day) return
              const nextIso = toIsoCalendarDate(day)
              if (nextIso) {
                onChange(nextIso)
              }
              if (closeOnSelect) {
                setOpen(false)
              }
            }}
            autoFocus
          />
          <CalendarFooterBar
            nextAvailableIso={nextAvailableIso}
            nextAvailableLabel={nextAvailableLabel}
            onJumpToNextAvailable={nextAvailableIso ? handleJump : undefined}
            hint={footerHint}
            clearable={clearable}
            hasValue={Boolean(value)}
            clearLabel={clearLabel}
            onClear={handleClear}
          />
        </PopoverContent>
      </Popover>
    </>
  )
}
