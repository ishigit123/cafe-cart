import type { CakeDesign } from './custom-cake'
import type { Paise } from '../utils/money'

export type Fulfilment = 'pickup' | 'delivery'

export interface CustomCakeRequest {
  design?: CakeDesign
  otherOccasion?: string
  otherFlavour?: string
  otherSize?: string
  colours?: string
  noPreference?: boolean
  occasionId?: string
  /** YYYY-MM-DD in the bakery's time zone. */
  date?: string
  flavourId?: string
  sizeId?: string
  shapeId?: string
  eggless: boolean
  frostingId?: string
  inscription?: string
  notes?: string
  fulfilment: Fulfilment
  locality?: string
}

export interface OrderLine {
  productId: string
  variantId: string
  quantity: number
  /** Captured at draft time; the baker confirms final pricing. */
  unitPrice: Paise
}

/**
 * A customer's intended order. In the MVP it only feeds the WhatsApp message.
 * A future backend can persist it and move it through submitted → confirmed → paid.
 */
export interface OrderDraft {
  id: string
  bakeryId: string
  createdAt: string
  lines: OrderLine[]
  customCake?: CustomCakeRequest
  fulfilment?: Fulfilment
  locality?: string
  estimatedTotal?: Paise
  status: 'draft'
}
