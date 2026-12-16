/**
 * Isomorphic Pakistan Standard Time (`Asia/Karachi`, UTC+05:00) calendar date helpers,
 * deterministic SSR/client display formatters, and compact PKR fare formatters (`AC-1`).
 *
 * Strictly zero React, DOM, database, or Node-only imports so both React Server Components
 * and Client Components resolve identical output regardless of host timezone or ICU locale.
 */

import {
  addDays,
  getPktTodayIso,
  isValidIsoCalendarDate,
  parseIsoCalendarDateUtc,
} from "./date-chaining"

export { isValidIsoCalendarDate }

const MS_PER_DAY = 86_400_000
const STRICT_ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const YEAR_MONTH_RE = /^(\d{4})-(\d{2})$/

export const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const

export const SHORT_WEEKDAY_NAMES = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const

const MONTH_NAME_TO_INDEX: Readonly<Record<string, number>> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
}

export interface ParseIsoCalendarDateOptions {
  minYear?: number
  maxYear?: number
}

export interface RibbonDayLabel {
  monthKey: string
  monthLabel: string
  weekdayShort: string
  dayMonthLabel: string
}

export interface RollingMonthOption {
  key: string
  label: string
}

interface CalendarParts {
  year: number
  month: number
  day: number
}

function isValidGregorianParts(
  year: number,
  month: number,
  day: number,
  minYear: number = 1900,
  maxYear: number = 2100
): boolean {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    return false
  }
  if (
    year < minYear ||
    year > maxYear ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return false
  }
  const dt = new Date(Date.UTC(year, month - 1, day))
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() + 1 === month &&
    dt.getUTCDate() === day
  )
}

function resolveCalendarParts(
  isoOrDate: string | Date | null | undefined
): CalendarParts | null {
  if (isoOrDate == null) return null

  if (isoOrDate instanceof Date) {
    if (Number.isNaN(isoOrDate.getTime())) return null
    return {
      year: isoOrDate.getFullYear(),
      month: isoOrDate.getMonth() + 1,
      day: isoOrDate.getDate(),
    }
  }

  if (typeof isoOrDate !== "string") return null
  const utcMs = parseIsoCalendarDateUtc(isoOrDate)
  if (utcMs === null) return null

  const dt = new Date(utcMs)
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  }
}

/**
 * Returns today's `YYYY-MM-DD` calendar date in `Asia/Karachi` (`UTC+05:00`).
 * Satisfies AC-1.
 */
export function getTodayPktIso(now: Date = new Date()): string {
  const safeNow = Number.isNaN(now.getTime()) ? new Date() : now
  return getPktTodayIso(safeNow)
}

/**
 * Returns a local-midnight `Date` built from today's PKT calendar date (`Asia/Karachi`, UTC+05:00).
 * Satisfies AC-1.
 */
export function getTodayPktDate(now: Date = new Date()): Date {
  const iso = getTodayPktIso(now)
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y!, m! - 1, d!, 0, 0, 0, 0)
}

/**
 * Validates strict `YYYY-MM-DD` Gregorian calendar dates within `2020..2100`.
 * Matches `public-utils.ts` and `planner-context.tsx` invariants identically (`AC-1`).
 */
export function isStrictIsoCalendarDate(isoStr: string): boolean {
  if (typeof isoStr !== "string" || !STRICT_ISO_DATE_RE.test(isoStr)) {
    return false
  }
  if (!isValidIsoCalendarDate(isoStr)) {
    return false
  }
  const year = Number(isoStr.slice(0, 4))
  return year >= 2020 && year <= 2100
}

/**
 * Parses a strict Gregorian `YYYY-MM-DD` string into a local-midnight `Date`
 * without UTC day-shift rollovers. Rejects impossible dates like `"2026-02-31"`.
 * Satisfies AC-1.
 */
export function parseIsoCalendarDate(
  iso: string | null | undefined,
  options?: ParseIsoCalendarDateOptions
): Date | undefined {
  if (typeof iso !== "string") return undefined
  const trimmed = iso.trim()
  if (!STRICT_ISO_DATE_RE.test(trimmed)) return undefined

  const [yStr, mStr, dStr] = trimmed.split("-")
  const year = Number(yStr)
  const month = Number(mStr)
  const day = Number(dStr)
  const minYear = options?.minYear ?? 1900
  const maxYear = options?.maxYear ?? 2100

  if (!isValidGregorianParts(year, month, day, minYear, maxYear)) {
    return undefined
  }
  return new Date(year, month - 1, day, 0, 0, 0, 0)
}

/**
 * Formats a `Date` using its local calendar year/month/day into `"YYYY-MM-DD"`
 * without UTC timezone shift. Satisfies AC-1.
 */
export function toIsoCalendarDate(date: Date | null | undefined): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return ""
  }
  const y = String(date.getFullYear()).padStart(4, "0")
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

/**
 * Adds whole calendar days to a valid ISO date using DST-immune UTC math.
 * Returns `""` when `iso` is not a valid Gregorian date. Satisfies AC-1.
 */
export function addDaysIso(iso: string, days: number): string {
  const utcMs = parseIsoCalendarDateUtc(iso)
  if (utcMs === null) return ""
  const dt = new Date(utcMs)
  const cleanIso = [
    String(dt.getUTCFullYear()).padStart(4, "0"),
    String(dt.getUTCMonth() + 1).padStart(2, "0"),
    String(dt.getUTCDate()).padStart(2, "0"),
  ].join("-")
  return addDays(cleanIso, days)
}

/**
 * Computes signed calendar day difference (`endIso - startIso`) via UTC midnight math.
 * Immune to Daylight Saving Time transitions. Returns `0` when either date is invalid.
 * Satisfies AC-1.
 */
export function diffDaysIso(startIso: string, endIso: string): number {
  const startMs = parseIsoCalendarDateUtc(startIso)
  const endMs = parseIsoCalendarDateUtc(endIso)
  if (startMs === null || endMs === null) return 0
  return Math.round((endMs - startMs) / MS_PER_DAY)
}

/**
 * Formats a calendar date deterministically as `DD MMM YYYY` (e.g. `"25 Dec 2026"`).
 * Satisfies AC-1.
 */
export function formatDisplayDate(
  isoOrDate: string | Date | null | undefined,
  fallback: string = ""
): string {
  const parts = resolveCalendarParts(isoOrDate)
  if (!parts) return fallback
  const dd = String(parts.day).padStart(2, "0")
  const mmm = SHORT_MONTH_NAMES[parts.month - 1]
  if (!mmm) return fallback
  return `${dd} ${mmm} ${String(parts.year).padStart(4, "0")}`
}

/**
 * Formats an instant timestamp (`Date` or ISO timestamp string) in Pakistan Standard Time
 * (`Asia/Karachi`, UTC+05:00) deterministically as `DD MMM YYYY`.
 */
export function formatPktTimestampDisplayDate(
  tsOrDate: string | Date | null | undefined,
  fallback: string = ""
): string {
  if (tsOrDate == null) return fallback
  if (typeof tsOrDate === "string") {
    const trimmed = tsOrDate.trim()
    if (!trimmed) return fallback
    if (STRICT_ISO_DATE_RE.test(trimmed)) {
      return formatDisplayDate(trimmed, fallback)
    }
    const parsed = new Date(trimmed)
    if (Number.isNaN(parsed.getTime())) return fallback
    return formatDisplayDate(getTodayPktIso(parsed), fallback)
  }
  if (tsOrDate instanceof Date) {
    if (Number.isNaN(tsOrDate.getTime())) return fallback
    return formatDisplayDate(getTodayPktIso(tsOrDate), fallback)
  }
  return fallback
}

/**
 * Formats a calendar date deterministically as `DD MMM` (e.g. `"25 Dec"`).
 * Satisfies AC-1.
 */
export function formatShortDisplayDate(
  isoOrDate: string | Date | null | undefined,
  fallback: string = ""
): string {
  const parts = resolveCalendarParts(isoOrDate)
  if (!parts) return fallback
  const dd = String(parts.day).padStart(2, "0")
  const mmm = SHORT_MONTH_NAMES[parts.month - 1]
  if (!mmm) return fallback
  return `${dd} ${mmm}`
}

/**
 * Formats a calendar date deterministically as `EEE, DD MMM` (e.g. `"Fri, 25 Dec"`).
 * Satisfies AC-1.
 */
export function formatWeekdayShortDate(
  isoOrDate: string | Date | null | undefined,
  fallback: string = ""
): string {
  const parts = resolveCalendarParts(isoOrDate)
  if (!parts) return fallback
  const utcDay = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day)
  ).getUTCDay()
  const weekday = SHORT_WEEKDAY_NAMES[utcDay]
  const mmm = SHORT_MONTH_NAMES[parts.month - 1]
  if (!weekday || !mmm) return fallback
  return `${weekday}, ${String(parts.day).padStart(2, "0")} ${mmm}`
}

/**
 * Formats `"YYYY-MM"`, `"YYYY-MM-DD"`, or `Date` deterministically as `MMM YYYY` (e.g. `"Dec 2026"`).
 * Satisfies AC-1.
 */
export function formatMonthYearLabel(
  ymOrDate: string | Date | null | undefined,
  fallback: string = ""
): string {
  if (ymOrDate == null) return fallback

  if (typeof ymOrDate === "string") {
    const trimmed = ymOrDate.trim()
    const ymMatch = YEAR_MONTH_RE.exec(trimmed)
    if (ymMatch) {
      const year = Number(ymMatch[1])
      const month = Number(ymMatch[2])
      if (year >= 1900 && year <= 2100 && month >= 1 && month <= 12) {
        const mmm = SHORT_MONTH_NAMES[month - 1]
        return mmm ? `${mmm} ${String(year).padStart(4, "0")}` : fallback
      }
      return fallback
    }
  }

  const parts = resolveCalendarParts(ymOrDate)
  if (!parts) return fallback
  const mmm = SHORT_MONTH_NAMES[parts.month - 1]
  if (!mmm) return fallback
  return `${mmm} ${String(parts.year).padStart(4, "0")}`
}

/**
 * Formats an ISO date into structured ribbon strip parts (`monthKey`, `monthLabel`, `weekdayShort`, `dayMonthLabel`).
 * Satisfies AC-1.
 */
export function formatRibbonDayLabel(
  isoOrDate: string | Date | null | undefined
): RibbonDayLabel {
  const parts = resolveCalendarParts(isoOrDate)
  if (!parts) {
    const raw = typeof isoOrDate === "string" ? isoOrDate.trim() : ""
    return {
      monthKey: raw.length >= 7 ? raw.slice(0, 7) : "",
      monthLabel: raw.length >= 7 ? raw.slice(0, 7) : "",
      weekdayShort: "",
      dayMonthLabel: raw,
    }
  }
  const yyyy = String(parts.year).padStart(4, "0")
  const mm = String(parts.month).padStart(2, "0")
  const dd = String(parts.day).padStart(2, "0")
  const mmm = SHORT_MONTH_NAMES[parts.month - 1] ?? ""
  const utcDay = new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day)
  ).getUTCDay()
  const weekday = SHORT_WEEKDAY_NAMES[utcDay] ?? ""

  return {
    monthKey: `${yyyy}-${mm}`,
    monthLabel: `${mmm} ${yyyy}`,
    weekdayShort: weekday,
    dayMonthLabel: `${dd} ${mmm}`,
  }
}

/**
 * Formats PKR fare amounts into compact calendar cell badges (`245k`, `1.2m`, `< 1000`).
 * Satisfies AC-1.
 */
export function formatCompactPkrFare(amountPkr: number): string {
  if (!Number.isFinite(amountPkr) || amountPkr < 0) {
    return ""
  }
  const rounded = Math.round(amountPkr)
  if (rounded < 1000) {
    return String(rounded)
  }
  if (rounded >= 999_500) {
    const millions = Math.round((rounded / 1_000_000) * 10) / 10
    const formatted = millions.toFixed(1).replace(/\.0$/, "")
    return `${formatted}m`
  }
  const thousands = Math.round(rounded / 1000)
  return `${thousands}k`
}

/**
 * Parses user-typed dates (`YYYY-MM-DD`, `DD MMM YYYY`, `DD/MM/YYYY`, or `DD-MM-YYYY`)
 * into canonical `"YYYY-MM-DD"`, rejecting Gregorian rollovers (`31 Feb`) or out-of-range years.
 * Satisfies AC-1, AC-4.
 */
export function parseFlexibleUserDateToIso(
  raw: string | null | undefined,
  options?: ParseIsoCalendarDateOptions
): string | null {
  if (typeof raw !== "string") return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  const minYear = options?.minYear ?? 1900
  const maxYear = options?.maxYear ?? 2100

  if (STRICT_ISO_DATE_RE.test(trimmed)) {
    const parsed = parseIsoCalendarDate(trimmed, { minYear, maxYear })
    return parsed ? toIsoCalendarDate(parsed) : null
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyNumeric = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed)
  if (dmyNumeric) {
    const day = Number(dmyNumeric[1])
    const month = Number(dmyNumeric[2])
    const year = Number(dmyNumeric[3])
    if (!isValidGregorianParts(year, month, day, minYear, maxYear)) {
      return null
    }
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
  }

  // DD MMM YYYY (also accepts optional comma or hyphen separators)
  const dmyText = /^(\d{1,2})[\s-]+([A-Za-z]+),?[\s-]+(\d{4})$/.exec(trimmed)
  if (dmyText) {
    const day = Number(dmyText[1])
    const monthIdx = MONTH_NAME_TO_INDEX[dmyText[2]!.toLowerCase()]
    const year = Number(dmyText[3])
    if (
      monthIdx === undefined ||
      !isValidGregorianParts(year, monthIdx, day, minYear, maxYear)
    ) {
      return null
    }
    return `${String(year).padStart(4, "0")}-${String(monthIdx).padStart(2, "0")}-${String(day).padStart(2, "0")}`
  }

  return null
}

/**
 * Generates rolling Pakistan-timezone month quick-pills (`YYYY-MM` + `MMM YYYY`).
 */
export function getRollingPktMonthOptions(
  count: number = 6,
  now: Date = new Date()
): RollingMonthOption[] {
  const safeCount = Math.max(1, Math.min(24, Math.trunc(count)))
  const todayIso = getTodayPktIso(now)
  const startYear = Number(todayIso.slice(0, 4))
  const startMonthIndex = Number(todayIso.slice(5, 7)) - 1

  const out: RollingMonthOption[] = []
  for (let i = 0; i < safeCount; i++) {
    const dt = new Date(Date.UTC(startYear, startMonthIndex + i, 1))
    const key = `${String(dt.getUTCFullYear()).padStart(4, "0")}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`
    const label = formatMonthYearLabel(key)
    out.push({ key, label })
  }
  return out
}
