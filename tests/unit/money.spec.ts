import { expect, test } from '@playwright/test'
import { addPaise, formatMoney, multiplyPaise, paise, rupees } from '../../src/domain/money'

test.describe('money (integer paise)', () => {
  test('converts rupees to paise exactly', () => {
    expect(rupees(850)).toBe(85000)
    expect(rupees(849.5)).toBe(84950)
    expect(rupees(0.1) + rupees(0.2)).toBe(30) // no floating point drift
  })

  test('rejects fractional or negative paise', () => {
    expect(() => paise(10.5)).toThrow(RangeError)
    expect(() => paise(-1)).toThrow(RangeError)
    expect(() => rupees(1.234)).toThrow(RangeError)
  })

  test('adds and multiplies', () => {
    expect(addPaise(rupees(160), rupees(190), rupees(180))).toBe(53000)
    expect(multiplyPaise(rupees(145), 3)).toBe(43500)
    expect(() => multiplyPaise(rupees(1), 1.5)).toThrow(RangeError)
  })

  test('formats Indian rupees with grouping and optional decimals', () => {
    expect(formatMoney(rupees(850))).toBe('₹850')
    expect(formatMoney(rupees(125000))).toBe('₹1,25,000')
    expect(formatMoney(rupees(849.5))).toBe('₹849.50')
  })
})
