import type { CSSProperties } from 'react'
import type { ImageSource, Product } from '../../types/index'
import { displayImage } from '../../services/catalogue/counterModel'
import { useBakery } from '../../hooks/useBakery'
import { ResponsiveImage } from '../../components/ui/ResponsiveImage/ResponsiveImage'
import s from './ProductImage.module.css'

const OUTLINE_FILTER_ID = 'bb-sticker-outline'

interface Props {
  product: Product
  sizes: string
  priority?: boolean
  className?: string
  /** Decorative when a visible name sits next to the image. */
  decorative?: boolean
}

/**
 * Renders a product in its presentation mode: a baked sticker, a bare cutout,
 * a cutout with a CSS sticker outline (client images supplied without one), or
 * the original photograph in a vintage paper frame. All variants fill the same
 * box and sit on its bottom edge, so the shelf never has to know which is used.
 */
export function ProductImage({ product, sizes, priority = false, className = '', decorative = false }: Props) {
  const { bakery } = useBakery()
  const shown = displayImage(product, bakery.counter)
  const inset = shown.presentation === 'framed' ? 0 : baseShift(shown.image)
  return (
    <span
      className={`${s.box} ${s[shown.presentation]} ${shown.cssOutline ? s.cssOutline : ''} ${className}`}
      style={inset ? ({ '--base-inset': `${(inset * 100).toFixed(2)}%` } as CSSProperties) : undefined}
      data-presentation={shown.presentation}
      data-product-image={product.id}
    >
      <ResponsiveImage image={shown.image} sizes={sizes} priority={priority} decorative={decorative} className={s.img} />
    </span>
  )
}

/**
 * How far to move a transparent image down so its visible base meets the
 * bottom of its (square) box: the configured empty share below the base,
 * scaled by how much of the box height the contained image fills.
 */
function baseShift(image: ImageSource): number {
  if (image.kind !== 'url' || !image.baseInset) return 0
  return Math.max(0, Math.min(0.3, image.baseInset)) * Math.min(1, image.height / image.width)
}

/** One shared SVG filter: dilates the alpha into a warm outline (configurable colour and width). */
export function StickerOutlineFilter() {
  const { bakery } = useBakery()
  const { color, widthPx } = bakery.counter.stickerOutline
  return (
    <svg width="0" height="0" aria-hidden focusable="false" style={{ position: 'absolute' }}>
      <filter id={OUTLINE_FILTER_ID} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feMorphology in="SourceAlpha" operator="dilate" radius={widthPx} result="grown" />
        <feFlood floodColor={color} />
        <feComposite in2="grown" operator="in" result="outline" />
        <feMerge>
          <feMergeNode in="outline" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </svg>
  )
}
