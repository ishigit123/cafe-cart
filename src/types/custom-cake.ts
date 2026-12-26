import type { ImageSource } from './images'
import type { Paise } from '../utils/money'

export interface Option {
  id: string
  label: string
  /** Optional price adjustment shown as "from" guidance only. */
  priceFrom?: Paise
}

export interface CakeDesign {
  id: string
  name: string
  image: ImageSource
  collageDetails?: ImageSource[]
  startingPrice?: Paise
  enabled?: boolean
  publicUrl?: string
}

export interface CustomCakeConfig {
  galleryEnabled?: boolean
  designs?: CakeDesign[]
  egglessOnly?: boolean
  leadTimeDays: number
  /** Orders placed after this hour (bakery time) count from the next day. */
  orderCutoffHour?: number
  maxAdvanceDays: number
  /** 0 = Sunday … 6 = Saturday */
  closedWeekdays: number[]
  /** ISO dates (YYYY-MM-DD) the bakery is closed. */
  closedDates: string[]
  occasions: Option[]
  flavours: Option[]
  sizes: Option[]
  shapes: Option[]
  eggPreference: boolean
  frostings: Option[]
  inscriptionMaxLength: number
  notesMaxLength: number
}
