import { expect, test } from '@playwright/test'
import {
  addDays,
  describeLeadTime,
  earliestOrderDate,
  formatIsoDate,
  isIsoDate,
  latestOrderDate,
  nowInZone,
  validateOrderDate,
  weekdayOf,
} from '../../src/services/calendar/bakeryCalendar'

const IST = 'Asia/Kolkata'
const rules = {
  leadTimeDays: 3,
  orderCutoffHour: 18,
  maxAdvanceDays: 90,
  closedWeekdays: [1], // Mondays
  closedDates: ['2027-01-01'],
}

// 2026-12-20 is a Sunday.
const morningIst = new Date('2026-12-20T04:30:00Z') // 10:00 IST
const eveningIst = new Date('2026-12-20T13:30:00Z') // 19:00 IST, past cutoff
const lateUtcStillSameDayInUtc = new Date('2026-12-20T20:00:00Z') // already 21 Dec 01:30 in IST

test.describe('bakery calendar', () => {
  test('validates ISO dates strictly', () => {
    expect(isIsoDate('2027-02-12')).toBe(true)
    expect(isIsoDate('2027-02-30')).toBe(false)
    expect(isIsoDate('2027-2-1')).toBe(false)
    expect(isIsoDate('12/02/2027')).toBe(false)
    expect(isIsoDate('')).toBe(false)
  })

  test('date arithmetic crosses months, years and leap days', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(weekdayOf('2026-12-20')).toBe(0)
  })

  test('uses the bakery time zone, not the device time zone', () => {
    expect(nowInZone(IST, lateUtcStillSameDayInUtc).date).toBe('2026-12-21')
    expect(nowInZone('America/New_York', lateUtcStillSameDayInUtc).date).toBe('2026-12-20')
  })

  test('earliest date applies lead time, cutoff hour and closed days', () => {
    // Sun 20 + 3 = Wed 23
    expect(earliestOrderDate(rules, IST, morningIst)).toBe('2026-12-23')
    // after 18:00 → counts from Monday: Thu 24
    expect(earliestOrderDate(rules, IST, eveningIst)).toBe('2026-12-24')
    // landing on a closed Monday moves to Tuesday
    const fri = new Date('2026-12-25T04:30:00Z') // Fri 25 + 3 = Mon 28 (closed) → Tue 29
    expect(earliestOrderDate(rules, IST, fri)).toBe('2026-12-29')
    // landing on a closed date moves on
    const tue = new Date('2026-12-29T04:30:00Z') // Tue 29 + 3 = Fri 1 Jan (closed) → Sat 2
    expect(earliestOrderDate(rules, IST, tue)).toBe('2027-01-02')
  })

  test('validates chosen dates with specific reasons', () => {
    const v = (d?: string) => validateOrderDate(d, rules, IST, morningIst)
    expect(v('2026-12-23')).toEqual({ ok: true, date: '2026-12-23' })
    expect(v(undefined)).toMatchObject({ ok: false, reason: 'missing' })
    expect(v('2026-13-01')).toMatchObject({ ok: false, reason: 'invalid' })
    expect(v('2026-12-19')).toMatchObject({ ok: false, reason: 'too-soon', earliest: '2026-12-23' })
    expect(v('2026-12-22')).toMatchObject({ ok: false, reason: 'too-soon' })
    expect(v('2026-12-28')).toMatchObject({ ok: false, reason: 'closed' })
    expect(v(addDays('2026-12-20', 91))).toMatchObject({ ok: false, reason: 'too-late' })
    expect(latestOrderDate(rules, IST, morningIst)).toBe('2027-03-20')
  })

  test('formats dates without device-zone shifts', () => {
    expect(formatIsoDate('2027-02-12')).toBe('12 February 2027')
    expect(formatIsoDate('2027-02-12', 'en-IN', true)).toBe('Friday, 12 February 2027')
  })

  test('describes product lead times', () => {
    expect(describeLeadTime(undefined)).toBeUndefined()
    expect(describeLeadTime(0)).toBe('Available same day')
    expect(describeLeadTime(6)).toBe('Order 6 hours ahead')
    expect(describeLeadTime(48)).toBe('Order 2 days ahead')
  })
})
