// Helpers for referring to generated image derivatives from configuration.
// Paths are relative to Vite's BASE_URL so a build can be hosted at any sub-path.

import type { UrlImage } from '../../types/index.ts'

const base: string = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'

export function asset(path: string): string {
  return `${base}${path.replace(/^\//, '')}`
}

/** Responsive image produced by scripts/images/build-images.mjs ("responsive" job). */
export function responsiveImage(opts: {
  dir: string
  name: string
  widths: number[]
  width: number
  height: number
  alt: string
  fallbackWidth?: number
}): UrlImage {
  const srcset = opts.widths.map((w) => ({ src: asset(`images/${opts.dir}/${opts.name}-${w}.webp`), width: w }))
  return {
    kind: 'url',
    src: srcset[Math.min(1, srcset.length - 1)]!.src,
    srcset,
    ...(opts.fallbackWidth ? { fallback: asset(`images/${opts.dir}/${opts.name}-${opts.fallbackWidth}.jpg`) } : {}),
    width: opts.width,
    height: opts.height,
    alt: opts.alt,
  }
}

/** Size of every cell produced from assets/clients/butter-bloom/products/menu.png (square, see build manifest). */
export const MENU_FRAMED_SIZE = 356
/**
 * Transparent outputs share one square canvas: the subject is centred and its
 * base sits on a common baseline, so every product stands on the shelf at the
 * same height whichever variant is shown.
 */
export const MENU_CUTOUT_SIZE = 380

export function framedProductImage(id: string, alt: string): UrlImage {
  return { kind: 'url', src: asset(`images/products/${id}.webp`), width: MENU_FRAMED_SIZE, height: MENU_FRAMED_SIZE, alt }
}

const transparent = (file: string, alt: string, baseInset: number): UrlImage => ({
  kind: 'url',
  src: asset(`images/products/${file}`),
  width: MENU_CUTOUT_SIZE,
  height: MENU_CUTOUT_SIZE,
  alt,
  transparent: true,
  baseInset,
})

/** Transparent product with no outline. */
// Measured with scripts/images/measure-image-padding.mjs: the pipeline leaves room
// for the outline below each base (0.8 % for stickers, 2.9 % for cutouts).
export const cutoutProductImage = (id: string, alt: string) => transparent(`${id}-cutout.webp`, alt, 0.029)
/** Transparent product with the shelf-weight warm outline. */
export const stickerProductImage = (id: string, alt: string) => transparent(`${id}-sticker.webp`, alt, 0.008)
/** Thinner outline for small category buttons (decorative, so alt is empty). */
export const categorySticker = (id: string) => transparent(`${id}-sticker-thin.webp`, '', 0.008)
