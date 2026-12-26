// Date logic in the bakery's time zone, independent of the visitor's device zone.
// Calendar dates are plain "YYYY-MM-DD" strings; arithmetic is done in UTC on
// date-only values so daylight-saving changes can never shift a day.

import type { CustomCakeConfig } from '../../domain/types'

export type IsoDate = string

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/

export function isIsoDate(value: string): value is IsoDate {
  const m = ISO.exec(value)
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const t = new Date(Date.UTC(y, mo - 1, d))
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d
}

function toUtc(iso: IsoDate): Date {
  const m = ISO.exec(iso)
  if (!m || !isIsoDate(iso)) throw new RangeError(`Invalid ISO date: ${iso}`)
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
}

function fromUtc(d: Date): IsoDate {
  return d.toISOString().slice(0, 10)
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  const d = toUtc(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return fromUtc(d)
}

/** 0 = Sunday … 6 = Saturday */
export function weekdayOf(iso: IsoDate): number {
  return toUtc(iso).getUTCDay()
}

export function compareDates(a: IsoDate, b: IsoDate): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/** Current calendar date and hour in the given IANA time zone. */
export function nowInZone(timeZone: string, now: Date = new Date()): { date: IsoDate; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? ''
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour: Number(get('hour')),
    minute: Number(get('minute')),
  }
}

type CalendarRules = Pick<
  CustomCakeConfig,
  'leadTimeDays' | 'orderCutoffHour' | 'maxAdvanceDays' | 'closedWeekdays' | 'closedDates'
>

export function isClosed(iso: IsoDate, rules: Pick<CalendarRules, 'closedWeekdays' | 'closedDates'>): boolean {
  return rules.closedWeekdays.includes(weekdayOf(iso)) || rules.closedDates.includes(iso)
}

/** Earliest date a custom order can be ready, skipping closed days. */
export function earliestOrderDate(rules: CalendarRules, timeZone: string, now: Date = new Date()): IsoDate {
  const { date, hour } = nowInZone(timeZone, now)
  const pastCutoff = rules.orderCutoffHour !== undefined && hour >= rules.orderCutoffHour
  let candidate = addDays(date, rules.leadTimeDays + (pastCutoff ? 1 : 0))
  for (let i = 0; i < 366 && isClosed(candidate, rules); i++) candidate = addDays(candidate, 1)
  return candidate
}

export function latestOrderDate(rules: CalendarRules, timeZone: string, now: Date = new Date()): IsoDate {
  return addDays(nowInZone(timeZone, now).date, rules.maxAdvanceDays)
}

export type DateValidation =
  | { ok: true; date: IsoDate }
  | { ok: false; reason: 'missing' | 'invalid' | 'too-soon' | 'too-late' | 'closed'; earliest: IsoDate; latest: IsoDate }

export function validateOrderDate(
  value: string | undefined,
  rules: CalendarRules,
  timeZone: string,
  now: Date = new Date(),
): DateValidation {
  const earliest = earliestOrderDate(rules, timeZone, now)
  const latest = latestOrderDate(rules, timeZone, now)
  const fail = (reason: Exclude<DateValidation, { ok: true }>['reason']): DateValidation => ({
    ok: false,
    reason,
    earliest,
    latest,
  })
  if (!value) return fail('missing')
  if (!isIsoDate(value)) return fail('invalid')
  if (compareDates(value, earliest) < 0) return fail('too-soon')
  if (compareDates(value, latest) > 0) return fail('too-late')
  if (isClosed(value, rules)) return fail('closed')
  return { ok: true, date: value }
}

/** "12 February 2027" (locale-aware, never shifted by the device zone). */
export function formatIsoDate(iso: IsoDate, locale = 'en-IN', withWeekday = false): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(withWeekday ? { weekday: 'long' } : {}),
  }).format(toUtc(iso))
}

/** Human description of a product's notice period. */
export function describeLeadTime(hours: number | undefined): string | undefined {
  if (hours === undefined) return undefined
  if (hours <= 0) return 'Available same day'
  if (hours < 24) return `Order ${hours} hour${hours === 1 ? '' : 's'} ahead`
  const days = Math.ceil(hours / 24)
  return `Order ${days} day${days === 1 ? '' : 's'} ahead`
}
