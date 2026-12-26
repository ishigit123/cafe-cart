// Butter & Bloom demo catalogue. Prices are invented sample prices in integer paise.
// Images: generated from assets/clients/butter-bloom/products/menu.png (5 columns × 3 rows, zero based,
// columns = categories) and the Phase 4 photo sets.

import { rupees } from '../../utils/money.ts'
import type { Catalogue, Product, ProductVariant } from '../../types/index.ts'
import { asset, cutoutProductImage, framedProductImage, stickerProductImage } from '../shared/assets.ts'
import { categoryArt, ingredients as i, place } from '../shared/decorations.ts'

const variant = (id: string, label: string, price: number, unit = label): ProductVariant => ({
  id,
  label,
  price: rupees(price),
  unit,
})

type Simple = {
  id: string
  categoryId: string
  name: string
  description: string
  photos?: string[]
  alt: string
  variants: ProductVariant[]
  eggless?: Product['eggless']
  leadTimeHours?: number
  display?: Product['display']
}

const simple = (p: Simple): Product => ({
  id: p.id,
  categoryId: p.categoryId,
  name: p.name,
  description: p.description,
  images: {
    sticker: stickerProductImage(p.id, p.alt),
    cutout: cutoutProductImage(p.id, p.alt),
    primary: p.photos?.length ? gallery(p.id, 0, p.photos[0]!) : framedProductImage(p.id, p.alt),
    details: p.photos?.slice(1).map((alt, i) => gallery(p.id, i + 1, alt)) ?? [],
  },
  ...(p.display ? { display: p.display } : {}),
  variants: p.variants,
  eggless: p.eggless ?? 'no',
  ...(p.leadTimeHours !== undefined ? { leadTimeHours: p.leadTimeHours } : {}),
  dietaryNotes: [],
  annotations: [],
  quantity: { min: 1, max: 24, step: 1 },
  available: true,
})

const gallery = (id: string, n: number, alt: string) => ({
  kind: 'url' as const,
  src: asset(`images/gallery/${id}-${n}-480.webp`),
  srcset: [
    { src: asset(`images/gallery/${id}-${n}-240.webp`), width: 240 },
    { src: asset(`images/gallery/${id}-${n}-480.webp`), width: 480 },
    { src: asset(`images/gallery/${id}-${n}-627.webp`), width: 627 },
  ],
  width: 627,
  height: 627,
  alt,
})

const piece = (price: number) => [variant('piece', '1 piece', price, 'piece')]
const cup = (price: number) => [variant('cup', '1 cup', price, 'cup')]

const products: Product[] = [
  // Cakes (sheet column 0)
  {
    ...simple({
      id: 'cherry-kiss',
      categoryId: 'cakes',
      name: 'Cherry Kiss',
      description: 'Vanilla sponge, cherry compote and piped cream.',
      alt: 'A slice of layered vanilla cake with cherry compote, whipped cream and two cherries',
      variants: [variant('500g', '500 g', 850), variant('1kg', '1 kg', 1600)],
      eggless: 'on-request',
      leadTimeHours: 48,
      photos: [
        'Whole cherry cake with piped cream on a porcelain stand by a window',
        'Glossy cherries on swirls of piped cream',
        'A slice of vanilla sponge layered with cherry compote',
        'Overhead view of the cherry cake on a floral plate',
      ],
    }),
    customisable: true,
    variantLabel: 'Weight',
    annotations: [
      { text: 'piped cream swirls', photo: 1 },
      { text: 'cherry compote inside', photo: 2 },
    ],
  },
  simple({
    id: 'midnight-fudge',
    categoryId: 'cakes',
    name: 'Midnight Fudge',
    description: 'Chocolate sponge with a glossy fudge finish.',
    alt: 'A slice of dark chocolate layer cake with fudge frosting and chocolate curls',
    variants: [variant('500g', '500 g', 950), variant('1kg', '1 kg', 1800)],
    eggless: 'on-request',
    leadTimeHours: 48,
  }),
  simple({
    id: 'lemon-cloud',
    categoryId: 'cakes',
    name: 'Lemon Cloud',
    description: 'Lemon zest, soft sponge and vanilla cream.',
    alt: 'A slice of lemon sponge cake with cream frosting, lemon zest and a lemon wheel',
    variants: [variant('500g', '500 g', 800), variant('1kg', '1 kg', 1500)],
    eggless: 'on-request',
    leadTimeHours: 48,
  }),

  // Beverages (column 1)
  simple({
    id: 'cappuccino',
    categoryId: 'beverages',
    name: 'Cappuccino',
    description: 'Espresso under a soft cap of milk foam.',
    alt: 'A cappuccino with leaf latte art in a speckled cream cup and saucer',
    variants: cup(160),
    eggless: 'always',
  }),
  simple({
    id: 'iced-latte',
    categoryId: 'beverages',
    name: 'Iced Latte',
    description: 'Espresso poured over ice and cold milk.',
    alt: 'An iced latte in a tall glass with coffee swirling into milk',
    photos: [
      'Tall glass of iced latte on a wooden table by a window',
      'Espresso pouring over ice into milk',
      'Close-up of coffee and milk swirling between ice cubes',
      'Iced latte from above with a ribbon of coffee around the ice',
    ],
    variants: cup(190),
    eggless: 'always',
    // a tall, narrow glass: a narrower contact shadow keeps it from looking wide-footed
    display: { shadowWidth: 0.46 },
  }),
  simple({
    id: 'hot-cocoa',
    categoryId: 'beverages',
    name: 'Hot Cocoa',
    description: 'Dark cocoa and warm milk with whipped cream.',
    alt: 'A mug of hot cocoa topped with whipped cream, marshmallows and chocolate shavings',
    variants: cup(180),
    eggless: 'always',
  }),

  // Croissants (column 2)
  simple({
    id: 'classic-butter-croissant',
    categoryId: 'croissants',
    name: 'Classic Butter',
    description: 'Golden layers with a soft honeycomb centre.',
    alt: 'A golden, flaky butter croissant',
    variants: piece(145),
  }),
  simple({
    id: 'almond-croissant',
    categoryId: 'croissants',
    name: 'Almond',
    description: 'Filled with almond cream and toasted flakes.',
    alt: 'An almond croissant topped with toasted almond flakes and powdered sugar',
    variants: piece(195),
  }),
  simple({
    id: 'chocolate-croissant',
    categoryId: 'croissants',
    name: 'Chocolate',
    description: 'Buttery pastry with a melting chocolate centre.',
    alt: 'A glossy chocolate-filled croissant with dark chocolate at each end',
    variants: piece(175),
  }),

  // Cookies (column 3)
  simple({
    id: 'chocolate-chip-cookie',
    categoryId: 'cookies',
    name: 'Chocolate Chip',
    description: 'Brown sugar dough studded with chocolate.',
    alt: 'A chunky chocolate chip cookie',
    variants: [variant('piece', '1 piece', 90, 'piece'), variant('box-6', 'Box of 6', 500, 'box')],
    eggless: 'on-request',
  }),
  simple({
    id: 'double-cocoa-cookie',
    categoryId: 'cookies',
    name: 'Double Cocoa',
    description: 'Dark cocoa dough and chocolate chunks.',
    alt: 'A dark double chocolate cookie with chocolate chunks',
    variants: [variant('piece', '1 piece', 110, 'piece'), variant('box-6', 'Box of 6', 620, 'box')],
    eggless: 'on-request',
  }),
  simple({
    id: 'oat-cookie',
    categoryId: 'cookies',
    name: 'Oat Cookie',
    description: 'Toasted oats with a hint of cinnamon.',
    alt: 'A golden oat cookie',
    variants: [variant('piece', '1 piece', 85, 'piece'), variant('box-6', 'Box of 6', 480, 'box')],
    eggless: 'yes',
  }),

  // Brownies (column 4)
  simple({
    id: 'fudge-square',
    categoryId: 'brownies',
    name: 'Fudge Square',
    description: 'A crackly top and dense chocolate centre.',
    alt: 'A fudgy chocolate brownie square with a crackled top',
    variants: piece(125),
    eggless: 'on-request',
  }),
  simple({
    id: 'walnut-brownie',
    categoryId: 'brownies',
    name: 'Walnut Brownie',
    description: 'Fudgy chocolate with crunchy walnuts.',
    alt: 'A chocolate brownie topped with walnut halves',
    variants: piece(145),
    eggless: 'on-request',
  }),
  simple({
    id: 'blondie',
    categoryId: 'brownies',
    name: 'Blondie',
    description: 'Brown butter and caramelised sugar.',
    alt: 'A golden blondie square studded with white chocolate',
    variants: piece(130),
    eggless: 'on-request',
  }),
]

// Categories are data: add, remove, rename, disable or reorder them here without
// touching any component. Backgrounds are soft tints behind the shelf;
// decorations are placed around the stage (see Decoration in domain/types.ts).
// Categories are data: add, remove, rename, disable or reorder them here without
// touching any component. Images come from the approved Phase 3 pack and are
// used in the navigation only; the shelf keeps each product's own cutout.
// Decorations: x/y are % from the stage centre, size is a share of the centre
// product box, and at most two per category are marked for phones.
export const catalogue: Catalogue = {
  categories: [
    {
      id: 'cakes',
      label: 'Cakes',
      displayOrder: 1,
      image: categoryArt('cakes'),
      background: '#FFF6E5',
      defaultProductId: 'cherry-kiss',
      decorations: [
        place(i.cherries, -38, -30, 0.2, -12, true),
        place(i.vanilla, 37, -34, 0.18, 16, true),
        place(i.cherries, 44, 4, 0.13, 24),
        place(i.vanilla, -45, 8, 0.12, -20),
      ],
    },
    {
      id: 'beverages',
      label: 'Beverages',
      displayOrder: 2,
      image: categoryArt('beverages'),
      background: '#EED9C5',
      defaultProductId: 'iced-latte',
      decorations: [
        place(i.coffeeBean, -31, -36, 0.11, -28, true),
        place(i.coffeeBean, 30, -42, 0.1, 38, true),
        place(i.coffeeBean, 36, -28, 0.08, 112),
        place(i.coffeeBean, -40, 2, 0.085, 64),
      ],
    },
    {
      id: 'croissants',
      label: 'Croissants',
      displayOrder: 3,
      image: categoryArt('croissants'),
      background: '#FAE6BF',
      decorations: [
        place(i.wheat, -38, -26, 0.2, -18, true),
        place(i.wheat, 39, -34, 0.16, 152, true),
      ],
    },
    {
      id: 'cookies',
      label: 'Cookies',
      displayOrder: 4,
      image: categoryArt('cookies'),
      background: '#F2DFC5',
      decorations: [
        place(i.chocolate, -35, -30, 0.13, -10, true),
        place(i.chocolate, 36, -36, 0.11, 28, true),
        place(i.chocolate, 42, 4, 0.09, -36),
      ],
    },
    {
      id: 'brownies',
      label: 'Brownies',
      displayOrder: 5,
      image: categoryArt('brownies'),
      background: '#E8D1BF',
      decorations: [
        place(i.chocolate, -36, -28, 0.14, 14, true),
        place(i.chocolate, 35, -36, 0.12, -22, true),
      ],
    },
  ],
  products,
}
