// Money is stored as integer paise (₹1 = 100 paise) to avoid floating-point error.
// The same integers can be passed to Razorpay (amounts in the smallest currency unit)
// by a future backend.

declare const paiseBrand: unique symbol
export type Paise = number & { readonly [paiseBrand]: true }

export function paise(value: number): Paise {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`Paise must be a non-negative safe integer, got ${value}`)
  }
  return value as Paise
}

/** Convenience for configuration files: rupees(850) === 85000 paise. */
export function rupees(value: number): Paise {
  const p = Math.round(value * 100)
  if (Math.abs(p - value * 100) > 1e-6) throw new RangeError(`Rupee amount has more than 2 decimals: ${value}`)
  return paise(p)
}

export function addPaise(...amounts: Paise[]): Paise {
  return paise(amounts.reduce<number>((sum, a) => sum + a, 0))
}

export function multiplyPaise(amount: Paise, quantity: number): Paise {
  if (!Number.isSafeInteger(quantity) || quantity < 0) throw new RangeError(`Invalid quantity ${quantity}`)
  return paise(amount * quantity)
}

const formatters = new Map<string, Intl.NumberFormat>()

/**
 * Format for display. Whole-rupee amounts show no decimals (₹850); others show
 * two (₹849.50). Uses the bakery's locale and currency.
 */
export function formatMoney(amount: Paise, locale = 'en-IN', currency = 'INR'): string {
  const whole = amount % 100 === 0
  const key = `${locale}|${currency}|${whole}`
  let f = formatters.get(key)
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    })
    formatters.set(key, f)
  }
  return f.format(amount / 100)
}
