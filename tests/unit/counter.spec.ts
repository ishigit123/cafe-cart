import { expect, test } from '@playwright/test'
import { bakery } from '../../src/clients/butter-bloom/config'
import { catalogue } from '../../src/clients/butter-bloom/catalogue'
import { rupees } from '../../src/utils/money'
import type { Catalogue, Category, Product } from '../../src/types/index'
import { createLocalCatalogue } from '../../src/services/catalogue/catalogueRepository'
import {
  displayImage,
  fill,
  layoutOffsets,
  pickCategory,
  pickProductIndex,
  placement,
  priceSummary,
  ringDelta,
  ringOffset,
  shortestStep,
  stepIndex,
} from '../../src/services/catalogue/counterModel'
import { validateConfig } from '../../src/services/validation/validateConfig'

const clone = <T>(v: T): T => structuredClone(v)
const product = (id: string) => catalogue.products.find((p) => p.id === id)!

test.describe('category derivation', () => {
  test('disabled, empty and duplicate categories are hidden; order follows displayOrder', () => {
    const c: Catalogue = clone(catalogue)
    c.categories.push(
      { id: 'sandwiches', label: 'Sandwiches', displayOrder: 0 },
      { id: 'archive', label: 'Archive', displayOrder: 2, enabled: false },
      { id: 'empty', label: 'Empty', displayOrder: 3 },
      { id: 'cakes', label: 'Duplicate cakes', displayOrder: 99 },
    )
    c.products.push({ ...product('cherry-kiss'), id: 'club', categoryId: 'sandwiches' })
    c.products.push({ ...product('cherry-kiss'), id: 'old', categoryId: 'archive' })
    const repo = createLocalCatalogue(c)
    expect(repo.categories().map((x) => x.id)).toEqual(['sandwiches', 'cakes', 'beverages', 'croissants', 'cookies', 'brownies'])
    expect(repo.product('old')).toBeUndefined() // products of disabled categories are hidden too
    expect(repo.category('cakes')!.label).toBe('Cakes') // first duplicate wins
  })

  test('validator reports duplicate ids, unknown categories and bad defaults', () => {
    const c: Catalogue = clone(catalogue)
    c.categories.push({ ...c.categories[0]! })
    c.products.push({ ...product('cappuccino'), id: 'stray', categoryId: 'nowhere' })
    c.categories[1]!.defaultProductId = 'cherry-kiss' // belongs to cakes, not beverages
    const b = clone(bakery)
    b.counter.defaultCategoryId = 'pies'
    const issues = validateConfig(b, c)
    const at = (path: string) => issues.filter((i) => i.path.startsWith(path))
    expect(at('categories').some((i) => i.level === 'error' && /Duplicate/i.test(i.message))).toBe(true)
    expect(issues.some((i) => i.level === 'error' && /Unknown category "nowhere"/.test(i.message))).toBe(true)
    expect(issues.some((i) => i.path === 'categories[1].defaultProductId')).toBe(true)
    expect(issues.some((i) => i.path === 'counter.defaultCategoryId')).toBe(true)
  })

  test('the demo configuration is valid', () => {
    expect(validateConfig(bakery, catalogue).filter((i) => i.level === 'error')).toEqual([])
  })

  test('default category, then first; invalid selections fall back', () => {
    const cats = createLocalCatalogue(catalogue).categories()
    expect(pickCategory(cats, 'beverages')!.id).toBe('beverages')
    expect(pickCategory(cats, 'gone')!.id).toBe('cakes')
    expect(pickCategory([], 'cakes')).toBeUndefined()
  })

  test('remembered product, then category default, then first', () => {
    const list = createLocalCatalogue(catalogue).productsIn('beverages')
    expect(pickProductIndex(list, 'hot-cocoa', 'iced-latte')).toBe(2)
    expect(pickProductIndex(list, 'gone', 'iced-latte')).toBe(1)
    expect(pickProductIndex(list, undefined, 'gone')).toBe(0)
    expect(pickProductIndex([], 'x', 'y')).toBe(-1)
  })
})

test.describe('revolving stand', () => {
  test('offsets for 0, 1, 2, 3 and many products', () => {
    expect(layoutOffsets(0, 0)).toEqual([])
    expect(layoutOffsets(1, 0)).toEqual([0])
    expect(layoutOffsets(2, 0)).toEqual([0, 1])
    expect(layoutOffsets(2, 1)).toEqual([-1, 0])
    expect(layoutOffsets(3, 0)).toEqual([0, 1, -1])
    expect(layoutOffsets(5, 4)).toEqual([1, 2, -2, -1, 0])
    const ten = layoutOffsets(10, 3)
    expect(ten[3]).toBe(0)
    expect(new Set(ten).size).toBe(10) // no product appears twice
  })

  test('stepping wraps for three or more and clamps for two', () => {
    expect(stepIndex(3, 2, 1)).toBe(0)
    expect(stepIndex(3, 0, -1)).toBe(2)
    expect(stepIndex(2, 1, 1)).toBe(1)
    expect(stepIndex(2, 0, -1)).toBe(0)
    expect(stepIndex(1, 0, 1)).toBe(0)
    expect(shortestStep(5, 4, 0)).toBe(1)
    expect(shortestStep(5, 0, 4)).toBe(-1)
    expect(shortestStep(2, 0, 1)).toBe(1)
  })

  test('every product turns by the same amount, the shortest way round', () => {
    // three products, forwards: the left one goes round the back to the right
    expect(ringDelta(-1, 1, 3, 1)).toBe(-1)
    expect(ringDelta(1, 0, 3, 1)).toBe(-1)
    expect(ringDelta(0, -1, 3, 1)).toBe(-1)
    // four products: a half-turn tie follows the direction of the step
    expect(ringDelta(0, 2, 4, 1)).toBe(-2)
    expect(ringDelta(0, -2, 4, -1)).toBe(2)
    // interrupted mid-turn (fractional offset): continues from where it is
    expect(ringDelta(0.4, -1, 3, 1)).toBeCloseTo(-1.4)
    // two products never wrap
    expect(ringDelta(-1, 0, 2, 1)).toBe(1)
    expect(ringOffset(4, 3)).toBe(1)
    expect(ringOffset(-1.5, 3)).toBe(-1.5)
  })

  test('placement: centre dominant, sides smaller, tilted and recessed along an ellipse', () => {
    const c = placement(0, 0.76, 3)
    const l = placement(-1, 0.76, 3)
    const r = placement(1, 0.76, 3)
    expect(c).toMatchObject({ x: 0, rotate: 0, scale: 1, opacity: 1, shadow: 1 })
    expect(l.x).toBeCloseTo(-0.76)
    expect(l.scale).toBeGreaterThanOrEqual(0.72)
    expect(l.scale).toBeLessThanOrEqual(0.8)
    expect(Math.abs(l.rotate)).toBeGreaterThanOrEqual(8)
    expect(Math.abs(l.rotate)).toBeLessThanOrEqual(12)
    expect(l.rotate).toBeLessThan(0)
    expect(r.rotate).toBeGreaterThan(0)
    expect(l.y).toBeLessThan(0) // sits back (higher)
    expect(c.z).toBeGreaterThan(l.z)
    expect(c.shadow).toBeGreaterThan(l.shadow) // the centre shadow is the strongest
    expect(l.shadow).toBeGreaterThan(0.3)
    // the half-way point is above the straight line between centre and side: a curve
    const mid = placement(0.5, 0.76, 3)
    expect(mid.y).toBeGreaterThan(r.y / 2)
  })

  test('the back of the ring is behind the centre, smaller and higher', () => {
    const back = placement(1.5, 0.76, 3)
    const front = placement(0, 0.76, 3)
    expect(Math.abs(back.x)).toBeLessThan(0.01)
    expect(back.z).toBeLessThan(placement(1, 0.76, 3).z)
    expect(back.scale).toBeLessThan(0.6)
    expect(back.y).toBeLessThan(front.y)
    // the path is continuous through the back: no jump from one side to the other
    for (let o = -1.5; o <= 1.5; o += 0.05) {
      const a = placement(o, 0.76, 3)
      const b = placement(o + 0.05, 0.76, 3)
      expect(Math.abs(a.x - b.x)).toBeLessThan(0.25) // a teleport would be ~1.5
      expect(Math.abs(a.scale - b.scale)).toBeLessThan(0.08)
    }
    expect(placement(1.5, 0.76, 3).x).toBeCloseTo(placement(-1.5, 0.76, 3).x)
  })

  test('three products are always visible; with more, the extras wait unseen at the back', () => {
    for (let o = -1.5; o <= 1.5; o += 0.25) expect(placement(o, 0.76, 3).opacity).toBe(1)
    expect(placement(2, 0.76, 4).opacity).toBe(0)
    expect(placement(2, 0.76, 11).opacity).toBe(0)
    expect(placement(4, 0.76, 11).opacity).toBe(0)
    expect(placement(1, 0.76, 11).opacity).toBe(1)
    // fading is gradual on the way round, not a cut
    const going = placement(1.5, 0.76, 11).opacity
    expect(going).toBeGreaterThan(0)
    expect(going).toBeLessThan(1)
  })
})

test.describe('prices and images', () => {
  test('"From" only when sizes are priced differently', () => {
    const cake = priceSummary(product('cherry-kiss'), 'en-IN', 'INR', 'From')
    expect(cake).toMatchObject({ prefix: 'From', unit: '500 g' })
    expect(cake.amount).toMatch(/850/)
    const latte = priceSummary(product('iced-latte'), 'en-IN', 'INR', 'From')
    expect(latte).toMatchObject({ prefix: '', unit: '1 cup' })
    const same: Product = { ...product('fudge-square'), variants: [
      { id: 'a', label: 'Box of 6', price: rupees(600), unit: 'box' },
      { id: 'b', label: 'Gift box of 6', price: rupees(600), unit: 'box' },
    ] }
    expect(priceSummary(same, 'en-IN', 'INR', 'From').prefix).toBe('')
  })

  test('presentation falls back sticker → CSS outline → framed', () => {
    const p = product('cappuccino')
    expect(displayImage(p, { presentation: 'sticker' })).toMatchObject({ presentation: 'sticker', cssOutline: false })
    const manual: Product = { ...p, images: { ...p.images, sticker: undefined } }
    expect(displayImage(manual, { presentation: 'sticker' })).toMatchObject({ presentation: 'sticker', cssOutline: true })
    expect(displayImage(manual, { presentation: 'cutout' }).presentation).toBe('cutout')
    const photoOnly: Product = { ...p, images: { primary: p.images.primary, details: [] } }
    expect(displayImage(photoOnly, { presentation: 'sticker' }).presentation).toBe('framed')
    expect(displayImage({ ...p, presentation: 'framed' }, { presentation: 'sticker' }).image).toBe(p.images.primary)
  })

  test('copy templates', () => {
    expect(fill('{name}, {n} of {total}', { name: 'Iced Latte', n: 2, total: 3 })).toBe('Iced Latte, 2 of 3')
    expect(fill('Hi {missing}', {})).toBe('Hi {missing}')
  })

  test('categories are data: a new category needs no code', () => {
    const c: Catalogue = clone(catalogue)
    const sandwiches: Category = { id: 'sandwiches', label: 'Sandwiches', displayOrder: 6 }
    c.categories.push(sandwiches)
    c.products.push({ ...product('classic-butter-croissant'), id: 'club', categoryId: 'sandwiches', name: 'Club' })
    expect(validateConfig(bakery, c).filter((i) => i.level === 'error')).toEqual([])
    expect(createLocalCatalogue(c).categories().at(-1)!.id).toBe('sandwiches')
  })
})
