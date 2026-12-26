import { whatsapp } from './whatsapp.ts'
import { customCake } from './custom-cakes.ts'
import { copy } from './content.ts'
import { theme } from './theme.ts'
import type { Bakery } from '../../types/index.ts'
import { responsiveImage } from '../shared/assets.ts'
import { walnutShelf } from '../shared/decorations.ts'

export const bakery: Bakery = {
  id: 'butter-bloom',
  name: 'Butter & Bloom',
  demo: false,
  location: { locality: 'Sector 62', city: 'Noida', region: 'Uttar Pradesh', country: 'IN' },
  timeZone: 'Asia/Kolkata',
  locale: 'en-IN',
  currency: 'INR',
  contact: {
    ...whatsapp,
    instagramUrl: 'https://www.instagram.com/',
  },

  theme,

  copy,

  features: {
    customCakes: true,
    story: true,
    faq: true,
    serviceArea: true,
    hours: true,
    instagram: true,
    pastOrders: false,
    testimonials: false,
    heroAmbience: true,
    marquee: true,
  },

  ordering: { mode: 'whatsapp-enquiry' },

  hero: {
    image: responsiveImage({
      dir: 'hero',
      name: 'shop',
      widths: [480, 768, 1024, 1280, 1536],
      width: 1536,
      height: 1024,
      alt: 'Illustrated bakery counter under a striped awning: a baker pipes cream onto a cherry cake beside a split croissant and a cup of coffee.',
      fallbackWidth: 1280,
    }),
    // Anchors measured on assets/clients/butter-bloom/hero/shop.png, as % of the 3:2 illustration.
    steam: [
      { x: 40.4, y: 71.2, scale: 1.2, delay: 0, duration: 4.2 }, // left half of the split croissant
      { x: 44.1, y: 72.8, scale: 1, delay: 1.6, duration: 3.6 }, // right half
      { x: 22.6, y: 71.6, scale: 0.6, delay: 0.9, duration: 3.2 }, // coffee cup
    ],
    sealAt: { x: 87, y: 86 },
    ovenGlow: { x: 81.8, y: 53, w: 10, h: 15 },
  },

  counter: {
    presentation: 'sticker',
    // Same warm ivory as the baked stickers (images.config.mjs).
    stickerOutline: { color: '#FFF6E4', widthPx: 6 },
    // Approved walnut board; remove `image` to fall back to the built-in SVG board,
    // or set mode: 'floating' for products with contact shadows only.
    shelf: { mode: 'shelf', image: walnutShelf.image, baseline: walnutShelf.baseline },
    defaultCategoryId: 'cakes',
    allCategoriesFrom: 8,
  },

  marquee: {
    items: ['Freshly baked', 'Made with love', 'Small batches', 'Custom cakes', 'Handcrafted treats'],
    durationSeconds: 46,
    pauseLabel: 'Pause announcements',
    playLabel: 'Play announcements',
    ariaLabel: 'From the bakery',
  },

  fulfilment: {
    pickup: true,
    delivery: true,
    localities: ['Sector 18', 'Sector 50', 'Sector 62', 'Sector 76', 'Sector 137', 'Indirapuram'],
    deliveryNote: 'Delivery charges depend on distance and are confirmed on WhatsApp.',
    pickupNote: 'Pickup from Sector 62, Noida. Exact address shared on confirmation.',
  },

  customCake,

  story: {
    heading: 'Hello, I’m Meera.',
    paragraphs: [
      'My first orders came from neighbours who’d stop by for tea. I still bake in small batches in my Noida kitchen, and I still save the first warm cookie for teatime.',
    ],
  },

  faq: [
    {
      id: 'how-to-order',
      question: 'How do I order?',
      answer:
        'Pick a bake or design a cake. Review your enquiry, then confirm the price and date with the baker on WhatsApp.',
    },
    {
      id: 'reference-photo',
      question: 'Can I share a reference photo?',
      answer: 'Yes. Attach it in your WhatsApp chat after opening the enquiry.',
    },
    {
      id: 'notice',
      question: 'How much notice do you need?',
      answer: 'Custom cakes need at least three days. Everyday bakes are usually ready the next day.',
    },
  ],

  hours: [
    { weekday: 0, opens: '10:00', closes: '18:00' },
    { weekday: 1 },
    { weekday: 2, opens: '09:00', closes: '19:00' },
    { weekday: 3, opens: '09:00', closes: '19:00' },
    { weekday: 4, opens: '09:00', closes: '19:00' },
    { weekday: 5, opens: '09:00', closes: '19:00' },
    { weekday: 6, opens: '09:00', closes: '20:00' },
  ],

  serviceArea: {
    heading: 'Pickup & delivery',
    description: 'Fresh bakes delivered across Noida and nearby areas, or pick up from the kitchen.',
    localities: ['Sector 18', 'Sector 50', 'Sector 62', 'Sector 76', 'Sector 137', 'Indirapuram'],
  },

  testimonials: [],
  pastOrders: [],
}
