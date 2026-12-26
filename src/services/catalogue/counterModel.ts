// Pure logic behind the "At the counter" shelf. No React, no DOM: unit tested.

import { formatMoney } from '../../domain/money'
import type { Category, CounterConfig, ImageSource, Product, ProductPresentation } from '../../domain/types'

/* ------------------------------------------------------------ selection */

/** The configured default category when it is visible, otherwise the first one. */
export function pickCategory(categories: Category[], preferredId: string | undefined): Category | undefined {
  return categories.find((c) => c.id === preferredId) ?? categories[0]
}

/** Remembered product → configured default → first product. Never returns a product outside the list. */
export function pickProductIndex(products: Product[], rememberedId: string | undefined, defaultId: string | undefined): number {
  if (products.length === 0) return -1
  for (const id of [rememberedId, defaultId]) {
    const i = id ? products.findIndex((p) => p.id === id) : -1
    if (i >= 0) return i
  }
  return 0
}

/* ------------------------------------------------------------ rotation */

/**
 * Position of every product relative to the selected one.
 * 0 = centre, -1 left, +1 right; |offset| ≥ 2 is off-stage.
 * Three or more products wrap around (a revolving stand); two sit side by
 * side without duplication; one is simply centred.
 */
export function layoutOffsets(count: number, selected: number): number[] {
  if (count <= 0) return []
  if (count < 3) return Array.from({ length: count }, (_, i) => i - selected)
  const half = Math.floor(count / 2)
  return Array.from({ length: count }, (_, i) => ((((i - selected + half) % count) + count) % count) - half)
}

/** Index reached by stepping `delta` from `index`, wrapping for 3+ products and clamping for two. */
export function stepIndex(count: number, index: number, delta: number): number {
  if (count <= 0) return -1
  if (count < 3) return Math.max(0, Math.min(count - 1, index + delta))
  return (((index + delta) % count) + count) % count
}

/** Signed shortest number of steps from one index to another (positive = forwards). */
export function shortestStep(count: number, from: number, to: number): number {
  if (count < 3) return to - from
  let d = (to - from) % count
  if (d > count / 2) d -= count
  if (d < -count / 2) d += count
  return d
}

/*
  The stand is a shallow ellipse seen from slightly above. Each product has a
  continuous position on it, its offset: 0 is the front (centre), ±1 the two
  visible sides, and the back of the ring is reached at ±count/2 (or ±2 when
  there are more than four products, so the hidden ones wait at the back).
  Every visual property is a function of the angle round the ring, so a
  product that wraps from one side to the other travels behind the centre
  product instead of vanishing off-stage and reappearing.
*/

/**
 * Angle of a side position from the front, in radians: the widest point of the
 * ellipse. Wider angles would bunch the turn at the back; narrower ones make
 * the product going round the back move much faster than the others.
 */
export const SIDE_ANGLE = Math.PI / 2
/** Scale of a side product. */
export const SIDE_SCALE = 0.76
/** Tilt of a side product, in degrees; it straightens again towards the back. */
export const SIDE_TILT = 10
/** Scale at the very back of the ring (where products are invisible). */
const BACK_SCALE = 0.5
/** Beyond this angle a product is invisible: parked products wait behind the centre. */
const HIDDEN_ANGLE = (165 * Math.PI) / 180
/** How far a side product sits above the centre one, in box heights (the back is higher still). */
const SIDE_LIFT = 0.05
const SIDE_U = (1 + Math.cos(SIDE_ANGLE)) / 2
// shapes the scale curve so the sides land exactly on SIDE_SCALE
const SCALE_POWER = Math.log((SIDE_SCALE - BACK_SCALE) / (1 - BACK_SCALE)) / Math.log(SIDE_U)

/** Brings any offset onto the ring, in [-count/2, count/2). Two or fewer products do not wrap. */
export function ringOffset(offset: number, count: number): number {
  if (count < 3) return offset
  return ((((offset + count / 2) % count) + count) % count) - count / 2
}

/**
 * How far to move from the current (possibly fractional) offset to the
 * target. Every product of the ring gets the same answer, so they all turn
 * together: the shortest way round, or the way of the step when both ways are
 * equally long.
 */
export function ringDelta(current: number, target: number, count: number, direction: number): number {
  const d = target - ringOffset(current, count)
  if (count < 3) return d
  const r = ringOffset(d, count)
  if (Math.abs(Math.abs(r) - count / 2) < 1e-6 && direction !== 0) return -Math.sign(direction) * (count / 2)
  return r
}

/** Angle round the ring for an offset: 0 front, ±SIDE_ANGLE sides, ±π back. */
export function ringAngle(offset: number, count: number): number {
  const o = ringOffset(offset, count)
  const a = Math.abs(o)
  if (count < 3) return Math.sign(o) * Math.min(a, 1.6) * SIDE_ANGLE
  const back = Math.min(count / 2, 2)
  const angle = a <= 1 ? a * SIDE_ANGLE : SIDE_ANGLE + (Math.PI - SIDE_ANGLE) * Math.min(1, (a - 1) / (back - 1))
  return Math.sign(o) * angle
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number) => v * v * (3 - 2 * v)

export interface Placement {
  /** Horizontal position in product-box widths. */
  x: number
  /** Vertical position in box heights (negative = up, i.e. further back). */
  y: number
  scale: number
  /** Degrees. */
  rotate: number
  opacity: number
  z: number
  /** Contact shadow strength, 0–1: strongest at the front. */
  shadow: number
}

/**
 * Shelf placement for an offset. `spread` is the distance from the centre to
 * a side product in box widths; `count` is the number of products on the ring.
 */
export function placement(offset: number, spread: number, count = 3): Placement {
  const angle = ringAngle(offset, count)
  const depth = Math.cos(angle) // 1 front … −1 back
  const u = (depth + 1) / 2 // 1 front, 0.5 sides, 0 back
  const radius = spread / Math.sin(SIDE_ANGLE)
  // Fully visible up to the sides. With four or more products the extras wait
  // at the back, so they fade as they pass behind the centre. Three products
  // never wait there: the one going round stays visible behind the others, so
  // the stand never shows a gap.
  const opacity = count === 3 ? 1 : smooth(clamp01((HIDDEN_ANGLE - Math.abs(angle)) / (HIDDEN_ANGLE - SIDE_ANGLE)))
  return {
    x: radius * Math.sin(angle),
    y: (-SIDE_LIFT * (1 - u)) / (1 - SIDE_U),
    scale: BACK_SCALE + (1 - BACK_SCALE) * u ** SCALE_POWER,
    rotate: (SIDE_TILT * Math.sin(angle)) / Math.sin(SIDE_ANGLE),
    opacity,
    z: Math.round(100 + depth * 50),
    shadow: opacity * (0.6 + 0.4 * smooth(clamp01((u - SIDE_U) / (1 - SIDE_U)))),
  }
}

/* ------------------------------------------------------------ pricing */

export interface PriceSummary {
  /** "From" when sizes are priced differently, otherwise empty. */
  prefix: string
  amount: string
  /** The default (first) variant's label, e.g. "500 g", "1 cup", "Box of 6". */
  unit: string
}

export function priceSummary(product: Product, locale: string, currency: string, fromLabel: string): PriceSummary {
  const first = product.variants[0]
  if (!first) return { prefix: '', amount: '', unit: '' }
  const min = product.variants.reduce((m, v) => (v.price < m.price ? v : m), first)
  const varies = product.variants.some((v) => v.price !== first.price)
  return {
    prefix: varies ? fromLabel : '',
    amount: formatMoney(min.price, locale, currency),
    unit: min.label,
  }
}

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m))
}

/* ------------------------------------------------------------ images */

export interface DisplayImage {
  image: ImageSource
  presentation: ProductPresentation
  /** Draw the warm outline in CSS because no baked sticker exists. */
  cssOutline: boolean
}

/**
 * Chooses what to show for a product. Requested presentation comes from the
 * product, else the bakery default. Missing transparent images fall back to
 * the framed original photograph, so client photos never need background removal.
 */
export function displayImage(product: Product, counter: Pick<CounterConfig, 'presentation'>): DisplayImage {
  const wanted = product.presentation ?? counter.presentation
  const { sticker, cutout, primary } = product.images
  if (wanted === 'sticker') {
    if (sticker) return { image: sticker, presentation: 'sticker', cssOutline: false }
    if (cutout) return { image: cutout, presentation: 'sticker', cssOutline: true }
  }
  if (wanted === 'cutout') {
    if (cutout) return { image: cutout, presentation: 'cutout', cssOutline: false }
    if (sticker) return { image: sticker, presentation: 'sticker', cssOutline: false }
  }
  if (!primary && cutout) return { image: cutout, presentation: 'cutout', cssOutline: false }
  return { image: primary!, presentation: 'framed', cssOutline: false }
}
