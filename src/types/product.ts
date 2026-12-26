import type { ImageSource } from './images'
import type { ProductPresentation } from './catalogue'
import type { Paise } from '../utils/money'

export interface ProductVariant {
  id: string
  /** Override the product recipe choices when a size has different availability. */
  eggless?: EgglessAvailability
  /** e.g. "500 g", "1 kg", "Box of 6" */
  label: string
  price: Paise
  /** Unit used in enquiries, e.g. "piece", "cup", "500 g". The label is what customers see. */
  unit: string
}

export type EgglessAvailability = 'yes' | 'no' | 'on-request' | 'always'

export interface Annotation {
  text: string
  /** Which photo it belongs to: 0 = primary, 1–3 = details */
  photo: number
}

export interface Product {
  customisable?: boolean
  id: string
  categoryId: string
  name: string
  description: string
  images: {
    /** Transparent image with a baked warm outline ("sticker" mode). */
    sticker?: ImageSource
    /** Transparent image without an outline ("cutout" mode, or sticker mode with a CSS outline). */
    cutout?: ImageSource
    /** The original photograph. May be omitted when a cutout is available. */
    primary?: ImageSource
    /** Additional photographs (any number; the scrapbook shows up to three at once). */
    details: ImageSource[]
  }
  /** Overrides the bakery's default presentation for this product. */
  presentation?: ProductPresentation
  /**
   * Optional optical adjustments on the shelf, for images that need them:
   * scale (1 = default), vertical offset in % of the box (positive = down),
   * and the contact shadow's width as a share of the box (default 0.62) and
   * strength (1 = default), e.g. narrower for a tall glass.
   */
  display?: { scale?: number; offsetY?: number; shadowWidth?: number; shadowStrength?: number }
  /** At least one. The first is the default and the "from" price. */
  variants: ProductVariant[]
  personalisation?: { label: string; maxLength: number }
  variantLabel?: string
  eggless: EgglessAvailability
  /** Hours of notice needed, if known. */
  leadTimeHours?: number
  dietaryNotes: string[]
  annotations: Annotation[]
  quantity: { min: number; max: number; step: number }
  available: boolean
}
