// Shared art: the approved Phase 3 pack (assets-src/shared/phase-3). The
// pipeline copies only the files a bakery lists in its images.config.mjs, so a
// build never carries images it does not use. Paths here must match that list.

import type { Decoration, DecorationMotion, UrlImage } from '../../domain/types'
import { asset } from './assets'

const pack = (file: string, width: number, height: number, transparent = true): UrlImage => ({
  kind: 'url',
  src: asset(`images/shared/phase-3/${file}`),
  width,
  height,
  alt: '',
  transparent,
})

/** A decoration image with the idle motion that suits it. */
export interface Ingredient {
  image: UrlImage
  motion: DecorationMotion
}

/** Floating ingredients, 180 × 180 transparent WebPs, each with a fitting idle motion. */
export const ingredients = {
  cherries: { image: pack('decorations/cherries.webp', 180, 180), motion: 'swing' },
  vanilla: { image: pack('decorations/vanilla.webp', 180, 180), motion: 'float' },
  coffeeBean: { image: pack('decorations/coffee-bean.webp', 180, 180), motion: 'drift' },
  wheat: { image: pack('decorations/wheat.webp', 180, 180), motion: 'sway' },
  chocolate: { image: pack('decorations/chocolate.webp', 180, 180), motion: 'float' },
} satisfies Record<string, Ingredient>

/** Category illustrations, 320 × 320 transparent WebPs (navigation only). */
export const categoryArt = (id: 'cakes' | 'beverages' | 'croissants' | 'cookies' | 'brownies'): UrlImage =>
  pack(`categories/${id}.webp`, 320, 320)

/** Walnut display shelf, 1800 × 600 with transparent space above and below the plank. */
export const walnutShelf = {
  image: pack('shelf/walnut.webp', 1800, 600),
  /** Product bases rest at 49 % of the full image height (the plank's top surface). */
  baseline: 0.49,
}

/** Small helper so catalogue files read as a list of placements. */
export function place(
  ingredient: Ingredient,
  x: number,
  y: number,
  size: number,
  rotate = 0,
  mobile = false,
  motion: DecorationMotion = ingredient.motion,
): Decoration {
  return { image: ingredient.image, x, y, size, rotate, mobile, motion }
}
