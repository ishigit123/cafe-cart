import type { UrlImage, ImageSource } from './images'
import type { Product } from './product'

/**
 * A small decorative ingredient floating around the shelf (coffee beans,
 * cherries…). Purely visual: hidden from assistive technology, never clickable.
 * Positions are percentages of the shelf stage, measured from its centre so a
 * layout works at every width: x -50…50, y -50…50 (negative = up/left).
 */
export interface Decoration {
  image: UrlImage
  x: number
  y: number
  /** Rendered width as a share of the centre product box (0.04–0.3 is typical). */
  size: number
  /** Resting rotation in degrees. */
  rotate?: number
  /** Shown on phones too. Decorations without it are hidden below 600 px. */
  mobile?: boolean
  /**
   * Idle motion: drift (a small wandering loop, e.g. coffee beans), sway (a
   * slow rock from its base, e.g. wheat), swing (a pendulum from the top, e.g.
   * cherries on a stem), float (a gentle bob, e.g. chocolate) or none.
   * Defaults to float. Every motion stops under reduced motion.
   */
  motion?: DecorationMotion
}

export type DecorationMotion = 'drift' | 'sway' | 'swing' | 'float' | 'none'

export interface Category {
  /** Stable, unique, kebab-case. Products refer to it through `categoryId`. */
  id: string
  label: string
  /** Ascending display order. */
  displayOrder: number
  /** Defaults to true. Disabled categories are hidden with their products. */
  enabled?: boolean
  /** Short line shown under the shelf heading for this category. */
  description?: string
  /** Illustration for the category button. Without one, the button shows its label only. */
  image?: ImageSource
  /** Soft background tint behind the shelf; falls back to the page cream. */
  background?: string
  /** Optional accent for the selected underline; ≥ 3:1 on cream (validated). */
  accent?: string
  decorations?: Decoration[]
  /** Product shown first for this category; falls back to the first product. */
  defaultProductId?: string
}

export interface Catalogue {
  categories: Category[]
  products: Product[]
}

/** How product images are presented on the shelf and in lists. */
export type ProductPresentation = 'sticker' | 'cutout' | 'framed'

/** Bakery-level settings for the "At the counter" shelf. */
export interface CounterConfig {
  /** Default presentation; each product may override it. */
  presentation: ProductPresentation
  /** Outline used when a product has a transparent cutout but no baked sticker. */
  stickerOutline: { color: string; widthPx: number }
  /**
   * shelf: products stand on a board (the built-in SVG board, or `image`).
   * floating: products float with soft contact shadows and no board.
   */
  shelf: {
    mode: 'shelf' | 'floating'
    /** Replacement board image. May have transparent space above and below the plank. */
    image?: UrlImage
    /** Where product bases rest, as a share of the image height (0–1). Default 0.5. */
    baseline?: number
  }
  /** Category selected on first visit; falls back to the first visible category. */
  defaultCategoryId?: string
  /** Show an "All categories" picker once there are at least this many categories. 0 = never. */
  allCategoriesFrom: number
}
