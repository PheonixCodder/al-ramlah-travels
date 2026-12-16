"use client"

import * as React from "react"
import { cn } from "cn"
import {
  DayPicker,
  getDefaultClassNames,
  type DayButton,
  type Locale,
  type Matcher,
  type ModifiersClassNames,
} from "react-day-picker"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  getTodayPktDate,
  parseIsoCalendarDate,
  SHORT_MONTH_NAMES,
  toIsoCalendarDate,
} from "@/lib/domain/date-formatters"

export type CalendarDensity = "default" | "fares"

export interface CalendarDayMeta {
  /** Compact cell sub-label (e.g. `"245k"`, `"1.2m"`) rendered strictly at `text-xs` (`>= 12px`). */
  label?: string
  /** Optional number of departures/options available on this date. */
  count?: number
  /** Highlights the cell sub-label in accessible `--gold-text` when unselected. */
  isLowest?: boolean
  /** Renders a subtle availability dot below the day number when no text label is shown. */
  dot?: boolean
  /** Custom screen-reader summary appended to the day button `aria-label`. */
  ariaHint?: string
}

export interface CalendarStayWindow {
  from?: Date | string | null
  to?: Date | string | null
}

/**
 * Shared modifier classNames for coordinated `[arrival, departure]` stay windows
 * using Royal Midnight Petrol Teal (`#0A2433` / `bg-primary`).
 */
export const STAY_WINDOW_MODIFIERS_CLASSNAMES: ModifiersClassNames = {
  range_start:
    "relative isolate z-0 [&:not(:has([data-range-end=true]))]:after:pointer-events-none [&:not(:has([data-range-end=true]))]:after:absolute [&:not(:has([data-range-end=true]))]:after:inset-y-0 [&:not(:has([data-range-end=true]))]:after:right-0 [&:not(:has([data-range-end=true]))]:after:w-1/2 [&:not(:has([data-range-end=true]))]:after:bg-primary/10 rtl:[&:not(:has([data-range-end=true]))]:after:right-auto rtl:[&:not(:has([data-range-end=true]))]:after:left-0",
  range_middle: "rounded-none",
  range_end:
    "relative isolate z-0 [&:not(:has([data-range-start=true]))]:after:pointer-events-none [&:not(:has([data-range-start=true]))]:after:absolute [&:not(:has([data-range-start=true]))]:after:inset-y-0 [&:not(:has([data-range-start=true]))]:after:left-0 [&:not(:has([data-range-start=true]))]:after:w-1/2 [&:not(:has([data-range-start=true]))]:after:bg-primary/10 rtl:[&:not(:has([data-range-start=true]))]:after:left-auto rtl:[&:not(:has([data-range-start=true]))]:after:right-0",
}

function coerceStayDate(input: Date | string | null | undefined): Date | undefined {
  if (!input) return undefined
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return undefined
    return new Date(input.getFullYear(), input.getMonth(), input.getDate())
  }
  return parseIsoCalendarDate(input)
}

/**
 * Builds standard `range_start`, `range_middle`, and `range_end` DayPicker modifiers
 * from start/end ISO strings or local `Date` instances so single-date pickers share
 * unified stay-window highlighting (`AC-3`, `AC-6`, `AC-10`, `AC-11`).
 */
export function buildStayWindowModifiers(
  from?: Date | string | null,
  to?: Date | string | null
): Record<string, Matcher> {
  const fromDate = coerceStayDate(from)
  const toDate = coerceStayDate(to)
  if (!fromDate || !toDate) return {}

  const fromIso = toIsoCalendarDate(fromDate)
  const toIso = toIsoCalendarDate(toDate)
  if (!fromIso || !toIso || fromIso > toIso) return {}

  if (fromIso === toIso) {
    return {
      range_start: fromDate,
      range_end: toDate,
    }
  }

  return {
    range_start: fromDate,
    range_middle: { after: fromDate, before: toDate },
    range_end: toDate,
  }
}

const DESKTOP_CALENDAR_MEDIA = "(min-width: 768px)"

function subscribeDesktopCalendar(onStoreChange: () => void): () => void {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {}
  }
  const mql = window.matchMedia(DESKTOP_CALENDAR_MEDIA)
  if (typeof mql.addEventListener !== "function") {
    return () => {}
  }
  mql.addEventListener("change", onStoreChange)
  return () => mql.removeEventListener("change", onStoreChange)
}

function getDesktopCalendarSnapshot(): boolean {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return false
  }
  return window.matchMedia(DESKTOP_CALENDAR_MEDIA).matches
}

function getDesktopCalendarServerSnapshot(): boolean {
  return false
}

/**
 * Hydration-safe responsive hook returning `false` during SSR/hydration
 * and matching `(min-width: 768px)` on the client (`AC-3`).
 */
export function useIsDesktopCalendar(): boolean {
  return React.useSyncExternalStore(
    subscribeDesktopCalendar,
    getDesktopCalendarSnapshot,
    getDesktopCalendarServerSnapshot
  )
}

interface CalendarExtrasContextValue {
  locale?: Partial<Locale>
  density: CalendarDensity
  dayMeta?: Readonly<Record<string, CalendarDayMeta>>
}

const CalendarExtrasContext = React.createContext<CalendarExtrasContextValue>({
  density: "default",
})

function CalendarRoot({
  className,
  rootRef,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  rootRef?: React.Ref<HTMLDivElement>
}) {
  return (
    <div
      data-slot="calendar"
      ref={rootRef}
      className={cn(className)}
      {...props}
    />
  )
}

function CalendarChevron({
  className,
  orientation,
  disabled: _disabled,
  size: _size,
  ...props
}: React.SVGProps<SVGSVGElement> & {
  orientation?: "up" | "down" | "left" | "right"
  disabled?: boolean
  size?: number
}) {
  void _disabled
  void _size

  if (orientation === "left") {
    return (
      <ChevronLeftIcon
        className={cn("size-4 rtl:rotate-180", className)}
        {...props}
      />
    )
  }

  if (orientation === "right") {
    return (
      <ChevronRightIcon
        className={cn("size-4 rtl:rotate-180", className)}
        {...props}
      />
    )
  }

  return <ChevronDownIcon className={cn("size-4", className)} {...props} />
}

function CalendarWeekNumber({
  children,
  ...props
}: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td {...props}>
      <div className="flex size-(--cell-size) items-center justify-center text-center">
        {children}
      </div>
    </td>
  )
}

function CalendarContextDayButton(
  props: React.ComponentProps<typeof DayButton>
) {
  const { locale, density, dayMeta } = React.useContext(CalendarExtrasContext)
  return (
    <CalendarDayButton
      locale={locale}
      density={density}
      dayMeta={dayMeta}
      {...props}
    />
  )
}

export type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
  /** `"default"` (`40/44px` square) or `"fares"` (`44×48px`/`48×52px` stacked with fare sub-label). */
  density?: CalendarDensity
  /** Per-date badges, lowest-fare gold accents, availability dots, and screen-reader hints keyed by `YYYY-MM-DD`. */
  dayMeta?: Readonly<Record<string, CalendarDayMeta>>
  /** Optional coordinated stay window `[from, to]` highlighted in Petrol Teal on single-date pickers. */
  stayWindow?: CalendarStayWindow
}

/**
 * Tactile Haramain-themed DayPicker calendar (`AC-3`) anchored by default to PKT today,
 * with `>= 40px` touch cells, `density="fares"` support (`text-xs` 12px floor),
 * clean PKT gold `today` ring, and crisp light-palette dropdown navigation.
 */
function Calendar({
  className,
  classNames,
  showOutsideDays,
  captionLayout = "label",
  buttonVariant = "ghost",
  density = "default",
  dayMeta,
  stayWindow,
  today,
  modifiers,
  locale,
  formatters,
  components,
  ...props
}: CalendarProps) {
  const defaultClassNames = getDefaultClassNames()
  // satisfies AC-3: deterministic PKT today anchor computed once safely for SSR & hydration
  const defaultToday = React.useMemo(() => getTodayPktDate(), [])

  const mergedModifiers = React.useMemo(() => {
    if (props.mode === "range") return modifiers
    const stayMods = buildStayWindowModifiers(stayWindow?.from, stayWindow?.to)
    if (Object.keys(stayMods).length === 0) return modifiers
    return {
      ...stayMods,
      ...modifiers,
    }
  }, [props.mode, stayWindow?.from, stayWindow?.to, modifiers])

  const extrasValue = React.useMemo<CalendarExtrasContextValue>(
    () => ({ locale, density, dayMeta }),
    [locale, density, dayMeta]
  )

  const resolvedShowOutsideDays =
    showOutsideDays ?? !((props.numberOfMonths ?? 1) > 1)

  return (
    <CalendarExtrasContext.Provider value={extrasValue}>
      <DayPicker
        showOutsideDays={resolvedShowOutsideDays}
        today={today ?? defaultToday}
        modifiers={mergedModifiers}
        className={cn(
          "group/calendar bg-background p-2 [--cell-radius:var(--radius-md)] in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent",
          density === "fares"
            ? "[--cell-size:--spacing(11)] sm:[--cell-size:--spacing(12)]"
            : "[--cell-size:--spacing(10)] sm:[--cell-size:--spacing(11)]",
          className
        )}
        captionLayout={captionLayout}
        locale={locale}
        formatters={{
          formatMonthDropdown: (date) =>
            locale?.code
              ? date.toLocaleString(locale.code, { month: "short" })
              : (SHORT_MONTH_NAMES[date.getMonth()] ?? ""),
          ...formatters,
        }}
        classNames={{
          root: cn("w-fit", defaultClassNames.root),
          months: cn(
            "relative flex flex-col gap-4 md:flex-row",
            defaultClassNames.months
          ),
          month: cn("flex w-full flex-col gap-3", defaultClassNames.month),
          nav: cn(
            "pointer-events-none absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
            defaultClassNames.nav
          ),
          button_previous: cn(
            buttonVariants({ variant: buttonVariant }),
            "pointer-events-auto size-(--cell-size) p-0 select-none aria-disabled:opacity-40",
            defaultClassNames.button_previous
          ),
          button_next: cn(
            buttonVariants({ variant: buttonVariant }),
            "pointer-events-auto size-(--cell-size) p-0 select-none aria-disabled:opacity-40",
            defaultClassNames.button_next
          ),
          month_caption: cn(
            "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
            defaultClassNames.month_caption
          ),
          dropdowns: cn(
            "flex min-h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
            defaultClassNames.dropdowns
          ),
          dropdown_root: cn(
            "relative z-10 inline-flex min-h-9 items-center rounded-md border border-border bg-background px-2 text-sm font-medium text-foreground shadow-xs transition-colors hover:border-gold-border hover:bg-secondary/50 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40 data-[disabled=true]:opacity-50",
            defaultClassNames.dropdown_root
          ),
          dropdown: cn(
            "absolute inset-0 h-full w-full cursor-pointer bg-popover text-popover-foreground opacity-0",
            defaultClassNames.dropdown
          ),
          caption_label: cn(
            "select-none tabular-nums",
            captionLayout === "label"
              ? "text-sm font-semibold text-primary"
              : "pointer-events-none flex items-center gap-1 text-sm font-medium text-foreground [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
            defaultClassNames.caption_label
          ),
          month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
          weekdays: cn("flex", defaultClassNames.weekdays),
          weekday: cn(
            "flex-1 rounded-(--cell-radius) text-xs font-medium text-muted-foreground select-none",
            defaultClassNames.weekday
          ),
          week: cn(
            density === "fares" ? "mt-1.5 flex w-full" : "mt-2 flex w-full",
            defaultClassNames.week
          ),
          week_number_header: cn(
            "w-(--cell-size) select-none",
            defaultClassNames.week_number_header
          ),
          week_number: cn(
            "text-xs text-muted-foreground select-none tabular-nums",
            defaultClassNames.week_number
          ),
          day: cn(
            density === "fares"
              ? "group/day relative w-(--cell-size) flex-1 rounded-(--cell-radius) p-0 text-center select-none"
              : "group/day relative aspect-square h-full w-full flex-1 rounded-(--cell-radius) p-0 text-center select-none",
            "[&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
            props.showWeekNumber
              ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
              : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
            defaultClassNames.day
          ),
          range_start: cn(
            STAY_WINDOW_MODIFIERS_CLASSNAMES.range_start,
            defaultClassNames.range_start
          ),
          range_middle: cn(
            STAY_WINDOW_MODIFIERS_CLASSNAMES.range_middle,
            defaultClassNames.range_middle
          ),
          range_end: cn(
            STAY_WINDOW_MODIFIERS_CLASSNAMES.range_end,
            defaultClassNames.range_end
          ),
          // satisfies AC-3: remove bg-muted collision from today <td> so CalendarDayButton ring stays clean
          today: cn(defaultClassNames.today),
          outside: cn(
            "text-muted-foreground aria-selected:text-muted-foreground",
            defaultClassNames.outside
          ),
          disabled: cn(
            "text-muted-foreground opacity-50",
            defaultClassNames.disabled
          ),
          hidden: cn("invisible", defaultClassNames.hidden),
          footer: cn(
            "mt-2.5 border-t border-border pt-2.5 text-xs text-muted-foreground",
            defaultClassNames.footer
          ),
          ...classNames,
        }}
        components={{
          Root: CalendarRoot,
          Chevron: CalendarChevron,
          DayButton: CalendarContextDayButton,
          WeekNumber: CalendarWeekNumber,
          ...components,
        }}
        {...props}
      />
    </CalendarExtrasContext.Provider>
  )
}

export type CalendarDayButtonProps = React.ComponentProps<typeof DayButton> & {
  locale?: Partial<Locale>
  density?: CalendarDensity
  dayMeta?: Readonly<Record<string, CalendarDayMeta>>
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale: _locale,
  density = "default",
  dayMeta,
  children,
  "aria-label": ariaLabelProp,
  ...props
}: CalendarDayButtonProps) {
  void _locale

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  const isoDate = toIsoCalendarDate(day.date)
  const meta = !modifiers.outside ? dayMeta?.[isoDate] : undefined

  const isSelectedSingle = Boolean(
    modifiers.selected &&
      !modifiers.range_start &&
      !modifiers.range_end &&
      !modifiers.range_middle
  )
  const isSelectedEdge = Boolean(
    isSelectedSingle || modifiers.range_start || modifiers.range_end
  )

  const computedAriaLabel = React.useMemo(() => {
    if (!ariaLabelProp) return undefined
    if (!meta || modifiers.disabled) return ariaLabelProp

    const hints: string[] = [ariaLabelProp]
    if (meta.ariaHint) {
      hints.push(meta.ariaHint)
    } else {
      if (meta.label) {
        hints.push(meta.isLowest ? `lowest fare ${meta.label}` : meta.label)
      }
      if (typeof meta.count === "number" && meta.count > 0) {
        hints.push(
          `${meta.count} ${meta.count === 1 ? "option" : "options"}`
        )
      }
    }
    return hints.join(", ")
  }, [ariaLabelProp, meta, modifiers.disabled])

  const showFaresLayout = density === "fares" || Boolean(meta?.label)

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={isoDate}
      data-today={modifiers.today || undefined}
      data-selected-single={isSelectedSingle}
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      aria-label={computedAriaLabel}
      className={cn(
        "relative isolate z-10 flex size-auto w-full min-w-(--cell-size) flex-col items-center justify-center gap-0.5 border-0 leading-none font-normal",
        density === "fares"
          ? "min-h-12 px-0.5 py-1 sm:min-h-[52px]"
          : "aspect-square p-0",
        "group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50",
        modifiers.outside &&
          "text-muted-foreground/55 hover:bg-transparent hover:text-muted-foreground/75",
        !modifiers.outside &&
          "data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground data-[selected-single=true]:hover:bg-primary-hover data-[selected-single=true]:hover:text-primary-foreground",
        !modifiers.outside &&
          "data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[range-start=true]:hover:bg-primary-hover data-[range-start=true]:hover:text-primary-foreground",
        !modifiers.outside &&
          "data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-end=true]:hover:bg-primary-hover data-[range-end=true]:hover:text-primary-foreground",
        !modifiers.outside &&
          "data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-primary/10 data-[range-middle=true]:font-medium data-[range-middle=true]:text-primary data-[range-middle=true]:hover:bg-primary/20 data-[range-middle=true]:hover:text-primary",
        modifiers.today &&
          !modifiers.outside &&
          !isSelectedEdge &&
          "ring-1 ring-inset ring-gold-border font-semibold",
        className
      )}
      {...props}
    >
      {!modifiers.outside && (showFaresLayout || meta?.dot) ? (
        <>
          <span className="leading-none tabular-nums">{children}</span>
          {meta?.label ? (
            <span
              className={cn(
                "text-xs leading-none tracking-tight tabular-nums",
                isSelectedEdge
                  ? "font-medium text-primary-foreground/90"
                  : modifiers.disabled
                    ? "font-normal text-muted-foreground"
                    : meta.isLowest
                      ? "font-semibold text-gold-text"
                      : "font-normal text-muted-foreground"
              )}
            >
              {meta.label}
            </span>
          ) : meta?.dot ? (
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                isSelectedEdge ? "bg-primary-foreground" : "bg-gold-text"
              )}
            />
          ) : null}
        </>
      ) : (
        children
      )}
    </Button>
  )
}

export { Calendar, CalendarDayButton }
