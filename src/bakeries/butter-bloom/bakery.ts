import photos from './cake-photos.json' with { type: 'json' }
// Butter & Bloom — fictional demo bakery. Every name, price and story here is
// invented for the portfolio demo and must be replaced before a client launch.

import { rupees } from '../../domain/money'
import type { Bakery } from '../../domain/types'
import { responsiveImage } from '../shared/assets'
import { walnutShelf } from '../shared/decorations'

const designs = photos.filter(p => p.enabled).map(p => {
  const width = Math.min(p.width, 1440)
  return {
    id: p.id,
    name: p.name,
    image: responsiveImage({
      dir: 'butter-bloom/custom-cakes', name: p.id, alt: p.alt,
      widths: [...[320,640,960].filter(w => w < width), width],
      width, height: Math.round(p.height * width / p.width),
    }),
  }
})

export const bakery: Bakery = {
  id: 'butter-bloom',
  name: 'Butter & Bloom',
  demo: false,
  location: { locality: 'Sector 62', city: 'Noida', region: 'Uttar Pradesh', country: 'IN' },
  timeZone: 'Asia/Kolkata',
  locale: 'en-IN',
  currency: 'INR',
  contact: {
    // Demo: intentionally empty. Enquiry links are only created when a number is set.
    whatsappEnabled: true,
    whatsappDigits: '917300924185',
    instagramUrl: 'https://www.instagram.com/',
  },

  theme: {
    colors: {
      cream: '#FFF8E9',
      espresso: '#482414',
      burgundy: '#84241C',
      terracotta: '#BD6947',
      sage: '#CDD3B5',
      butter: '#FAE6BF',
    },
    fonts: { display: 'fraunces', body: 'dm-sans', hand: 'caveat' },
    mark: 'croissant',
  },

  copy: {
    counter: {
      carouselLabel: '{category} on the shelf',
      previous: 'Previous',
      next: 'Next',
      showProduct: 'Show {name}',
      openProduct: 'Open {name}',
      position: '{name}, {n} of {total}',
      from: 'From',
      openScrapbook: 'Open scrapbook',
      viewAll: 'View all {categoryLower}',
      hideAll: 'Back to the shelf',
      viewAllHeading: 'All {category}',
      allCategories: 'All categories',
      scrollCategoriesBack: 'Earlier categories',
      scrollCategoriesForward: 'More categories',
      close: 'Close',
      scrapbook: {
        back: 'Back to {category}',
        options: 'Options',
        quantity: 'Quantity',
        total: 'Total',
        notice: '{hours} hours’ notice',
        review: 'Review enquiry',
        enquire: 'Order on WhatsApp',
        confirm: 'Please check price and date with the baker.',
        demo: 'Demo · Copy only',
        regular: 'Regular',
        copy: 'Copy message',
        open: 'Open WhatsApp',
      },
    },
    meta: {
      title: 'Butter & Bloom · Home bakery in Noida',
      description:
        'Small-batch cakes, croissants, cookies and coffee from a home kitchen in Noida. Browse the counter and send an enquiry on WhatsApp.',
    },
    skipToContent: 'Skip to content',
    demoLabel: 'Fictional demo · sample prices',
    nav: {
      menu: 'Menu',
      story: 'Our story',
      customCakes: 'Custom cakes',
      openMenu: 'Open navigation',
      closeMenu: 'Close navigation',
    },
    hero: {
      eyebrow: 'Home bakery · Noida',
      headline: ['From my kitchen', 'to yours.'],
      description:
        'Handcrafted cakes, buttery croissants and little indulgences, freshly baked for your everyday cravings and special celebrations.',
      cta: 'Explore the menu',
      secondaryCta: 'Design a cake',
      signature: 'With love, Meera',
      seal: { ring: 'Baked with love · Small batch · Noida · ' },
    },
    sections: {
      menuTitle: 'At the counter',
      categoriesLabel: 'Menu categories',
      cakeBandEyebrow: 'Made especially for you',
      cakeBandTitle: 'Have a cake in mind?',
      cakeBandText:
        'Something you’ve saved on Pinterest, a little twist on one of our cakes, or an idea entirely your own? Let’s bake it together.',
      cakeBandSteps: ['Occasion & date', 'Flavour, size & shape', 'Message & delivery'],
      backToTop: 'Back to top',
    },
    enquiry: {
      greeting: 'Hello {bakery}!',
      generalIntro: 'What do you have available this week? I would love to know more about ordering.',
      productIntro: 'I’d like to enquire about:',
      customIntro: 'I’d like to request a custom cake.',
      estimateLabel: 'Estimated total',
      closing: 'Could you confirm availability and the final price? Thank you!',
      attachHint: 'I’ll share any inspiration photos in this chat.',
      labels: {
        occasion: 'Occasion',
        date: 'Date needed',
        flavour: 'Flavour',
        size: 'Size',
        shape: 'Shape',
        recipe: 'Recipe',
        eggless: 'Eggless',
        regular: 'Regular (with egg)',
        frosting: 'Frosting',
        inscription: 'Message on cake',
        pickup: 'I’ll pick it up',
        delivery: 'Delivery to',
        notes: 'Notes',
        each: 'each',
      },
    },
  },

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
    // Anchors measured on assets-src/shop.png, as % of the 3:2 illustration.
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

  customCake: {
    galleryEnabled: true,
    designs,
    leadTimeDays: 3,
    orderCutoffHour: 18,
    maxAdvanceDays: 90,
    closedWeekdays: [1],
    closedDates: [],
    occasions: [
      { id: 'birthday', label: 'Birthday' },
      { id: 'anniversary', label: 'Anniversary' },
      { id: 'wedding', label: 'Wedding' },
      { id: 'just-because', label: 'Just because' },
    ],
    flavours: [
      { id: 'vanilla', label: 'Vanilla' },
      { id: 'chocolate', label: 'Chocolate' },
      { id: 'lemon', label: 'Lemon' },
      { id: 'red-velvet', label: 'Red velvet' },
    ],
    sizes: [
      { id: '500g', label: '500 g', priceFrom: rupees(850) },
      { id: '1kg', label: '1 kg', priceFrom: rupees(1600) },
      { id: '1-5kg', label: '1.5 kg' },
      { id: '2kg', label: '2 kg', priceFrom: rupees(3000) },
    ],
    shapes: [
      { id: 'round', label: 'Round' },
      { id: 'heart', label: 'Heart' },
      { id: 'square', label: 'Square' },
    ],
    eggPreference: true,
    frostings: [
      { id: 'buttercream', label: 'Buttercream' },
      { id: 'whipped-cream', label: 'Whipped cream' },
      { id: 'ganache', label: 'Chocolate ganache' },
    ],
    inscriptionMaxLength: 40,
    notesMaxLength: 400,
  },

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
