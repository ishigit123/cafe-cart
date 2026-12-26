// Test fixtures: the demo bakery with alternative catalogues, chosen at runtime
// with ?fixture=<name>. Built only for browser tests (VITE_BAKERY_ID=test-fixtures),
// never part of a client build. Every scenario uses the same reusable
// components: nothing here changes UI code.
//
//   empty   no categories (the counter and its links disappear)
//   one     a single category (no category selector)
//   two     two categories, custom cakes off: one with one product, one with two
//   twelve  12 visible categories (+ one disabled and one empty): overflow,
//           long names, "Sandwiches", categories without images or decorations
//   many    11 products: mixed shapes, framed photos, manual transparent images
//           without a sticker, long names and many units
//   default the demo catalogue

import { rupees } from '../../utils/money.ts'
import type { Bakery, Catalogue, Category, Product, ProductVariant } from '../../types/index.ts'
import { bakery as demo } from '../butter-bloom/config.ts'
import { catalogue as demoCatalogue } from '../butter-bloom/catalogue.ts'

const byId = new Map(demoCatalogue.products.map((p) => [p.id, p]))
const demoCategory = new Map(demoCatalogue.categories.map((c) => [c.id, c]))

function from(id: string, overrides: Partial<Product> & { id: string; categoryId: string }): Product {
  const base = byId.get(id)
  if (!base) throw new Error(`fixture: no demo product ${id}`)
  return { ...base, ...overrides }
}

const v = (id: string, label: string, price: number, unit = label): ProductVariant => ({ id, label, price: rupees(price), unit })

function category(id: string, label: string, displayOrder: number, extra: Partial<Category> = {}): Category {
  return { id, label, displayOrder, ...extra }
}

/** Demo products re-homed into another category under new ids. */
const clone = (srcId: string, id: string, categoryId: string, name: string, extra: Partial<Product> = {}) =>
  from(srcId, { id, categoryId, name, ...extra })

function twelve(): Catalogue {
  const art = (id: string) => demoCategory.get(id)!
  const categories: Category[] = [
    { ...art('cakes') },
    { ...art('beverages') },
    { ...art('croissants') },
    { ...art('cookies') },
    { ...art('brownies') },
    category('sandwiches', 'Sandwiches', 6, { background: '#F3E6CF', image: art('croissants').image }),
    category('cupcakes', 'Cupcakes', 7, { image: art('cakes').image }),
    category('mocktails', 'Mocktails', 8, { background: '#EBDCCB' }),
    category('cheesecakes', 'Cheesecakes', 9, { image: art('cakes').image }),
    category('breads', 'Breads', 10),
    category('seasonal', 'Seasonal Specials & Festive Hampers', 11, { background: '#F6E2C8' }),
    category('gluten-free', 'Gluten-free', 12),
    category('archive', 'Archived', 13, { enabled: false }),
    category('empty-shelf', 'Coming soon', 14),
  ]
  const products: Product[] = [
    ...demoCatalogue.products,
    clone('classic-butter-croissant', 'club-sandwich', 'sandwiches', 'Club Sandwich', { presentation: 'framed' }),
    clone('almond-croissant', 'caprese-croissant', 'sandwiches', 'Caprese Croissant'),
    clone('cherry-kiss', 'vanilla-cupcake', 'cupcakes', 'Vanilla Cupcake'),
    clone('iced-latte', 'rose-lemonade', 'mocktails', 'Rose Lemonade'),
    clone('lemon-cloud', 'baked-cheesecake', 'cheesecakes', 'Baked Cheesecake'),
    clone('blondie', 'sourdough', 'breads', 'Sourdough Loaf', { presentation: 'framed' }),
    clone('midnight-fudge', 'plum-cake', 'seasonal', 'Christmas Plum Cake'),
    clone('oat-cookie', 'gf-cookie', 'gluten-free', 'Almond Flour Cookie'),
    clone('fudge-square', 'archived-item', 'archive', 'Archived Brownie'),
  ]
  return { categories, products }
}

function many(): Catalogue {
  const ids = [
    'cherry-kiss', 'iced-latte', 'classic-butter-croissant', 'chocolate-chip-cookie', 'fudge-square',
    'cappuccino', 'lemon-cloud', 'hot-cocoa', 'oat-cookie', 'walnut-brownie', 'almond-croissant',
  ]
  const units = [
    [v('500g', '500 g', 850), v('1kg', '1 kg', 1600)],
    [v('cup', '1 cup', 190, 'cup')],
    [v('piece', '1 piece', 140, 'piece')],
    [v('piece', '1 piece', 90, 'piece'), v('box-6', 'Box of 6', 500, 'box')],
    [v('piece', '1 piece', 125, 'piece')],
  ]
  const products = ids.map((id, i) => {
    const p = byId.get(id)!
    const extra: Partial<Product> = { variants: units[i % units.length]! }
    if (i === 4 || i === 8) extra.presentation = 'framed'
    // manual transparent image without a baked sticker: drawn with the CSS outline
    if (i === 6 || i === 9) extra.images = { ...p.images, sticker: undefined }
    if (i === 3) extra.name = 'Brown Butter Chocolate Chip & Sea Salt Cookie'
    if (i === 7) extra.display = { scale: 0.9, offsetY: -2 }
    return from(id, { id: `many-${id}`, categoryId: 'everything', ...extra })
  })
  return {
    categories: [category('everything', 'Everything', 1, { background: '#F4E3CC', decorations: demoCategory.get('beverages')!.decorations })],
    products,
  }
}

function pick(name: string | null): { bakery: Bakery; catalogue: Catalogue } {
  const b = structuredClone(demo)
  b.demo = true
  b.contact.whatsappDigits = ''
  const c = (cat: Catalogue) => ({ bakery: b, catalogue: cat })
  switch (name) {
    case 'no-designs':
      b.customCake!.designs = []
      b.customCake!.egglessOnly = true
      b.fulfilment.delivery = false
      return c(demoCatalogue)
    case 'wa-off':
      b.contact.whatsappEnabled = false
      return c(demoCatalogue)
    case 'wa-demo':
      b.contact.whatsappDigits = '12025550123'
      return c(demoCatalogue)
    case 'wa-live':
      b.name = 'Lemon & Sugar'
      b.demo = false
      b.contact.whatsappDigits = '+1 (202) 555-0123'
      return c(demoCatalogue)
    case 'delivery':
      b.demo = false
      b.contact.whatsappDigits = '12025550123'
      b.fulfilment.pickup = false
      b.customCake!.galleryEnabled = false
      b.customCake!.leadTimeDays = 5
      return c(demoCatalogue)
    case 'album':
    case 'browse': {
      if (name === 'browse') b.ordering.mode = 'catalogue-only'
      else { b.demo = false; b.contact.whatsappDigits = '12025550123' }
      const base = byId.get('cherry-kiss')!
      const images = base.images
      return c({
        categories: [category('album', 'Album', 1)],
        products: [1,2,3,4,6,0].map(n => clone('cherry-kiss', 'album-' + n, 'album',
          n === 6 ? 'A Very Long Product Name With Vanilla Cream and Cherry Compote' : 'Album ' + n, {
            images: { ...images, primary: n ? images.primary : undefined, details: [...images.details, ...images.details].slice(0, Math.max(0,n-1)) },
            annotations: [],
            personalisation: { label: 'Inscription', maxLength: 40 },
          })),
      })
    }
    case 'empty':
      return c({ categories: [], products: [] })
    case 'one':
      return c({ categories: [demoCategory.get('cakes')!], products: demoCatalogue.products.filter((p) => p.categoryId === 'cakes') })
    case 'two':
      b.features.customCakes = false
      return c({
        categories: [demoCategory.get('cakes')!, demoCategory.get('beverages')!],
        products: [
          byId.get('cherry-kiss')!,
          ...demoCatalogue.products.filter((p) => p.categoryId === 'beverages').slice(0, 2),
        ],
      })
    case 'twelve':
      return c(twelve())
    case 'many':
      return c(many())
    default:
      return c(demoCatalogue)
  }
}

const fixture = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('fixture')
const chosen = pick(fixture)

export const bakery: Bakery = { ...chosen.bakery, id: 'test-fixtures' }
export const catalogue: Catalogue = chosen.catalogue
