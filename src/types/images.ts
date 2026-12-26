/** An ordinary image file (client photos, generated derivatives). */
export interface UrlImage {
  kind: 'url'
  /** Default src (smallest acceptable fallback). */
  src: string
  /** Responsive candidates, widest last. */
  srcset?: { src: string; width: number }[]
  /** Optional non-WebP fallback for very old browsers. */
  fallback?: string
  /** Intrinsic size of the largest candidate, used to reserve space. */
  width: number
  height: number
  alt: string
  /** True when the image has a transparent background (die-cut sticker). */
  transparent?: boolean
  /**
   * Transparent images only: the share of the image height that is empty below
   * the visible base (0–0.3). The shelf moves the image down by this much so
   * every product stands on the board by its visible bottom edge. Measure it
   * with `node scripts/images/measure-image-padding.mjs <folder>`.
   */
  baseInset?: number
  placeholderColor?: string
}

/** A cell on a contact sheet, rendered with CSS background-position (demo mode). */
export interface SpriteImage {
  kind: 'sprite'
  sheet: string
  cols: number
  rows: number
  /** zero based */
  col: number
  row: number
  /** Intrinsic size of one cell. */
  width: number
  height: number
  alt: string
}

export type ImageSource = UrlImage | SpriteImage
