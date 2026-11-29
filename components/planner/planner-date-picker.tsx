"use client"

import * as React from "react"
import { useState } from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { FieldLabel } from "@/components/ui/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface PlannerDatePickerProps {
  value: string // Format: YYYY-MM-DD
  onChange: (isoDate: string) => void
  minDate?: string // Format: YYYY-MM-DD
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
  const parts = isoStr.split("-").map(Number)
  if (
    parts.length === 3 &&
    !isNaN(parts[0]) &&
    !isNaN(parts[1]) &&
    !isNaN(parts[2])
  ) {
    return new Date(parts[0], parts[1] - 1, parts[2])
  }
  return new Date()
}

/**
 * Formats a local Date object into a YYYY-MM-DD string without UTC timezone shifts.
 */
export function formatToLocalIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

/**
 * Formats a YYYY-MM-DD string into a clean display format (e.g. "15 Nov 2026").
 */
export function formatDisplayDate(isoStr: string): string {
  if (!isoStr) return ""
  try {
    const d = parseLocalIsoDate(isoStr)
    return format(d, "dd MMM yyyy")
  } catch {
    return isoStr
  }
}

export function PlannerDatePicker({
  value,
  onChange,
  minDate,
  label,
  badgeText,
  disabled = false,
  className,
  placeholder = "Select date",
  id,
}: PlannerDatePickerProps) {
  const [open, setOpen] = useState(false)

  const selectedDate = React.useMemo(() => {
    return value ? parseLocalIsoDate(value) : undefined
  }, [value])

  const formattedDisplay = React.useMemo(() => {
    return value ? formatDisplayDate(value) : ""
  }, [value])

  const minDateObj = React.useMemo(() => {
    if (!minDate) return undefined
    const d = parseLocalIsoDate(minDate)
    d.setHours(0, 0, 0, 0)
    return d
  }, [minDate])

  const datePickerContent = (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              "h-9 w-full justify-between gap-2 rounded-lg border-border bg-secondary px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-gold-border hover:bg-card motion-reduce:transition-none",
              className
            )}
          />
        }
      >
        <span className="flex items-center gap-1.5 truncate">
          <CalendarIcon
            className="size-3.5 shrink-0 text-gold-text"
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
        {badgeText && (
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
        className="z-50 w-auto rounded-2xl border-border bg-card p-2.5 shadow-xl shadow-primary/10"
      >
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(day) => {
            if (day) {
              onChange(formatToLocalIso(day))
              setOpen(false)
            }
          }}
          disabled={(date) => {
            if (!minDateObj) return false
            const target = new Date(date)
            target.setHours(0, 0, 0, 0)
            return target.getTime() < minDateObj.getTime()
          }}
          autoFocus
          classNames={{
            today:
              "rounded-md bg-secondary font-bold text-gold-text border border-border",
          }}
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
