import type { CSSProperties } from 'react'
import type { ImageSource } from '../../../types/index'

interface Props {
  image: ImageSource
  sizes?: string
  onError?: () => void
  /** Above-the-fold images load eagerly with high priority. */
  priority?: boolean
  className?: string
  /** Decorative usage (e.g. a category icon next to its label). */
  decorative?: boolean
}

/**
 * Renders either an ordinary responsive image (client photos, generated WebP) or a
 * contact-sheet sprite cell (demo mode) with a reserved aspect ratio.
 */
export function ResponsiveImage({ image, sizes, priority = false, className, decorative = false, onError }: Props) {
  const alt = decorative ? '' : image.alt

  if (image.kind === 'sprite') {
    const style: CSSProperties = {
      aspectRatio: `${image.width} / ${image.height}`,
      backgroundImage: `url(${image.sheet})`,
      backgroundSize: `${image.cols * 100}% ${image.rows * 100}%`,
      backgroundPosition: `${image.cols > 1 ? (image.col / (image.cols - 1)) * 100 : 0}% ${
        image.rows > 1 ? (image.row / (image.rows - 1)) * 100 : 0
      }%`,
    }
    return decorative ? (
      <span className={className} style={{ display: 'block', ...style }} aria-hidden />
    ) : (
      <span className={className} style={{ display: 'block', ...style }} role="img" aria-label={alt} />
    )
  }

  const srcSet = image.srcset?.map((c) => `${c.src} ${c.width}w`).join(', ')
  return (
    <picture>
      {srcSet && <source type="image/webp" srcSet={srcSet} sizes={sizes} />}
      <img
        onError={onError}
        className={className}
        src={image.fallback ?? image.src}
        width={image.width}
        height={image.height}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        style={image.placeholderColor ? { backgroundColor: image.placeholderColor } : undefined}
      />
    </picture>
  )
}
