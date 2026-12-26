import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { bakery } from '../../src/clients/butter-bloom/config'
import { catalogue } from '../../src/clients/butter-bloom/catalogue'
import { MENU_CUTOUT_SIZE, MENU_FRAMED_SIZE } from '../../src/clients/shared/assets'
import { rupees } from '../../src/utils/money'
import type { Bakery, Catalogue } from '../../src/types/index'
import { createLocalCatalogue } from '../../src/services/catalogue/catalogueRepository'
import { contrastRatio } from '../../src/services/validation/colour'
import { resolveFeatures } from '../../src/services/validation/features'
import { validateConfig } from '../../src/services/validation/validateConfig'

const clone = <T>(v: T): T => structuredClone(v)
const errors = (b: Bakery, c: Catalogue) => validateConfig(b, c).filter((i) => i.level === 'error')

test.describe('configuration', () => {
  test('the demo bakery and catalogue are valid', () => {
    expect(errors(bakery, catalogue)).toEqual([])
  })

  test('palette meets the documented contrast ratios', () => {
    const c = bakery.theme.colors
    expect(contrastRatio(c.espresso, c.cream)).toBeGreaterThan(12)
    expect(contrastRatio(c.burgundy, c.cream)).toBeGreaterThan(8)
  })

  test('rejects common mistakes', () => {
    const b = clone(bakery)
    b.contact.whatsappDigits = '+91 98765'
    b.contact.instagramUrl = 'http://instagram.com/x'
    b.timeZone = 'Mars/Olympus'
    const c = clone(catalogue)
    c.products[1]!.id = c.products[0]!.id
    c.products[2]!.categoryId = 'pies'
    c.products[3]!.variants[0]!.price = 12.5 as never
    c.products[4]!.variants = []
    const paths = errors(b, c).map((e) => e.path)
    expect(paths).toEqual(
      expect.arrayContaining([
        'contact.whatsappDigits',
        'contact.instagramUrl',
        'timeZone',
        'products[1].id',
        'products[2].categoryId',
        'products[3].variants[0].price',
        'products[4].variants',
      ]),
    )
  })

  test('feature flags hide sections whose data is absent', () => {
    const f = resolveFeatures({ ...bakery, demo: true })
    expect(f.customCakes).toBe(true)
    expect(f.testimonials).toBe(false) // none supplied
    expect(f.pastOrders).toBe(false)
    expect(f.whatsappConnected).toBe(false)

    const b = clone(bakery)
    b.customCake = null
    b.faq = []
    b.demo = false
    b.contact.whatsappDigits = '919876543210'
    const g = resolveFeatures(b)
    expect(g.customCakes).toBe(false)
    expect(g.faq).toBe(false)
    expect(g.whatsappConnected).toBe(true)
  })

  test('repository orders categories and hides empty or unavailable data', () => {
    const c = clone(catalogue)
    c.categories.push({ id: 'pies', label: 'Pies', displayOrder: 0, image: c.categories[0]!.image })
    c.products[0]!.available = false
    const repo = createLocalCatalogue(c)
    expect(repo.categories().map((x) => x.id)).toEqual(['cakes', 'beverages', 'croissants', 'cookies', 'brownies'])
    expect(repo.productsIn('cakes').map((p) => p.id)).toEqual(['midnight-fudge', 'lemon-cloud'])
    expect(repo.product('cherry-kiss')).toBeUndefined()
    expect(createLocalCatalogue({ categories: [], products: [] }).categories()).toEqual([])
  })

  test('prices are stored as integer paise', () => {
    for (const p of catalogue.products) for (const v of p.variants) expect(Number.isSafeInteger(v.price)).toBe(true)
    expect(catalogue.products[0]!.variants[0]!.price).toBe(rupees(850))
  })

  test('declared image sizes match the generated derivatives', () => {
    const manifestPath = '.image-cache/manifest.json'
    test.skip(!existsSync(manifestPath), 'run `npm run images` first')
    const m = JSON.parse(readFileSync(manifestPath, 'utf8'))
    const hero = m['hero-shop']
    expect([hero.width, hero.height]).toEqual([bakery.hero.image.width, bakery.hero.image.height])
    const declared = (bakery.hero.image.srcset ?? []).map((s) => s.width)
    expect(hero.webp.map((w: { width: number }) => w.width)).toEqual(declared)
    for (const [id, e] of Object.entries<{ width: number; cutout: { width: number; status: string } }>(m['menu-sheet'])) {
      expect(e.width, id).toBe(MENU_FRAMED_SIZE)
      expect(e.cutout.width, id).toBe(MENU_CUTOUT_SIZE)
      expect(e.cutout.status, `${id} cutout reviewed`).toBe('accepted')
    }
  })
})
