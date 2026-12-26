import type { UrlImage, ImageSource } from './images'
import type { Theme } from './theme'
import type { MarqueeConfig, SiteCopy } from './content'
import type { CustomCakeConfig } from './custom-cake'
import type { CounterConfig } from './catalogue'

export type OrderingMode =
  | 'whatsapp-enquiry' // MVP: prefilled WhatsApp message, nothing sent automatically
  | 'catalogue-only' // browse only, no enquiry buttons
  | 'online-order' // future: Spring Boot order API + Razorpay (not implemented)

export interface FeatureFlags {
  customCakes: boolean
  story: boolean
  faq: boolean
  serviceArea: boolean
  hours: boolean
  instagram: boolean
  pastOrders: boolean
  testimonials: boolean
  /** Ambient hero motion (steam, oven glow). Always off under reduced motion. */
  heroAmbience: boolean
  /** Announcement strip under the hero. */
  marquee: boolean
}

export interface HeroIllustration {
  image: UrlImage
  /** Overlay anchors as % of the illustration box. */
  steam: { x: number; y: number; scale: number; delay: number; /** seconds per rise */ duration: number }[]
  /** Stamp position as % of the illustration box (centre). */
  sealAt?: { x: number; y: number }
  ovenGlow?: { x: number; y: number; w: number; h: number }
}

export interface FaqItem {
  id: string
  question: string
  answer: string
}

export interface OpeningHours {
  /** 0 = Sunday … 6 = Saturday */
  weekday: number
  /** "09:00"–"19:00" in the bakery time zone; omitted = closed */
  opens?: string
  closes?: string
}

export interface StorySection {
  heading: string
  paragraphs: string[]
  image?: ImageSource
}

export interface Testimonial {
  id: string
  quote: string
  author: string
  /** Must be true: only genuine, permitted testimonials may be shown. */
  permissionConfirmed: boolean
}

export interface FulfilmentConfig {
  pickup: boolean
  delivery: boolean
  /** Delivery localities; empty means free-text locality. */
  localities: string[]
  deliveryNote?: string
  pickupNote?: string
}

export interface Bakery {
  id: string
  name: string
  /** Shown as a visible label until real client content is supplied. */
  demo: boolean
  logo?: ImageSource
  location: { locality: string; city: string; region?: string; country: string }
  timeZone: string
  locale: string
  currency: string
  contact: {
    whatsappEnabled: boolean
    /** International format digits only, no "+" (e.g. "919876543210"). Empty in demo. */
    whatsappDigits: string
    instagramUrl?: string
    email?: string
  }
  theme: Theme
  copy: SiteCopy
  features: FeatureFlags
  ordering: { mode: OrderingMode }
  hero: HeroIllustration
  counter: CounterConfig
  marquee?: MarqueeConfig
  fulfilment: FulfilmentConfig
  customCake: CustomCakeConfig | null
  story?: StorySection
  faq: FaqItem[]
  hours: OpeningHours[]
  serviceArea?: { heading: string; description: string; localities: string[] }
  testimonials: Testimonial[]
  pastOrders: ImageSource[]
}
