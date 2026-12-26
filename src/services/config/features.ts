// Feature flags are declared in each bakery's config, but a section is only shown
// when its flag is on AND the data it needs exists. This keeps absent sections
// hidden automatically (CLAUDE.md: "Hide absent sections").

import type { Bakery, FeatureFlags } from '../../domain/types'
import { whatsappMode } from '../whatsapp/whatsapp'

export type ResolvedFeatures = FeatureFlags & {
  /** A WhatsApp number is configured, so enquiry links can be opened. */
  whatsappConnected: boolean
  /** Enquiry review screens are shown (even in demo, without a number). */
  enquiries: boolean
  /** The catalogue has at least one visible category, so #menu exists. */
  menu: boolean
}

export function resolveFeatures(bakery: Bakery, visibleCategories = 1): ResolvedFeatures {
  const f = bakery.features
  const mode = whatsappMode(bakery)
  return {
    customCakes: f.customCakes && bakery.customCake !== null,
    story: f.story && !!bakery.story && bakery.story.paragraphs.length > 0,
    faq: f.faq && bakery.faq.length > 0,
    serviceArea: f.serviceArea && !!bakery.serviceArea,
    hours: f.hours && bakery.hours.length > 0,
    instagram: f.instagram && !!bakery.contact.instagramUrl,
    pastOrders: f.pastOrders && bakery.pastOrders.length > 0,
    testimonials: f.testimonials && bakery.testimonials.some((t) => t.permissionConfirmed),
    heroAmbience: f.heroAmbience,
    marquee: f.marquee && !!bakery.marquee && bakery.marquee.items.some((i) => i.trim()),
    whatsappConnected: mode === 'live',
    enquiries: mode !== 'disabled',
    menu: visibleCategories > 0,
  }
}
