// Domain model for a configurable home-bakery storefront.
// Pure data: no React, no DOM. Future backends (Spring Boot + PostgreSQL) can
// serve the same shapes as JSON.

import type { Paise } from './money'

/* ------------------------------------------------------------------ images */

/** An ordinary image file (client photos, generated derivatives). */
export interface UrlImage {
  kind: 'url'
  /** Default src (smallest acceptable fallback). */
  src: string
  /** Responsive candidates, widest last. */
  srcset?: { src: string; width: number }[]
  /** Optional non-WebP fallback for very old browsers. */
  fallback?: string
  /** Intrinsic size of the largest candidate, used to reserve space. */
  width: number
  height: number
  alt: string
  /** True when the image has a transparent background (die-cut sticker). */
  transparent?: boolean
  /**
   * Transparent images only: the share of the image height that is empty below
   * the visible base (0–0.3). The shelf moves the image down by this much so
   * every product stands on the board by its visible bottom edge. Measure it
   * with `node scripts/measure-image-padding.mjs <folder>`.
   */
  baseInset?: number
  placeholderColor?: string
}

/** A cell on a contact sheet, rendered with CSS background-position (demo mode). */
export interface SpriteImage {
  kind: 'sprite'
  sheet: string
  cols: number
  rows: number
  /** zero based */
  col: number
  row: number
  /** Intrinsic size of one cell. */
  width: number
  height: number
  alt: string
}

export type ImageSource = UrlImage | SpriteImage

/* ------------------------------------------------------------------ theme */

export interface ThemeColors {
  cream: string
  espresso: string
  burgundy: string
  terracotta: string
  sage: string
  butter: string
}

export type DisplayFont = 'fraunces' | 'georgia'
export type BodyFont = 'dm-sans' | 'system'
export type HandFont = 'caveat' | 'none'

/** Small line-art mark beside the wordmark. */
export type BrandMark = 'croissant' | 'wheat' | 'none'

export interface Theme {
  colors: ThemeColors
  fonts: { display: DisplayFont; body: BodyFont; hand: HandFont }
  mark: BrandMark
}

/* ------------------------------------------------------------------ copy */

export interface NavCopy {
  menu: string
  story: string
  customCakes: string
  openMenu: string
  closeMenu: string
}

export interface HeroCopy {
  eyebrow: string
  /** Headline lines; the last line is set in italic with a hand-drawn underline. */
  headline: string[]
  /** Short supporting sentence under the headline. Omit to hide. */
  description?: string
  cta: string
  /** Secondary text link to the custom-cake section (hidden when custom cakes are off). */
  secondaryCta?: string
  /** Handwritten sign-off, e.g. "With love, Meera". Omit to hide. */
  signature?: string
  /** Circular stamp on the illustration. Omit to hide. */
  seal?: { ring: string }
}

/** Slim announcement strip between the hero and the menu. */
export interface MarqueeConfig {
  items: string[]
  /** Defaults to the theme burgundy and cream. */
  background?: string
  foreground?: string
  /** Seconds for one full loop; slower is calmer. */
  durationSeconds?: number
  pauseLabel: string
  playLabel: string
  ariaLabel: string
}

/** Wording of generated WhatsApp enquiries. `{bakery}` is replaced with the bakery name. */
export interface EnquiryCopy {
  greeting: string
  generalIntro: string
  productIntro: string
  customIntro: string
  estimateLabel: string
  closing: string
  attachHint: string
  labels: {
    occasion: string
    date: string
    flavour: string
    size: string
    shape: string
    recipe: string
    eggless: string
    regular: string
    frosting: string
    inscription: string
    pickup: string
    delivery: string
    notes: string
    each: string
  }
}

export interface SectionCopy {
  menuTitle: string
  /** Accessible label for the category list. */
  categoriesLabel: string
  cakeBandEyebrow: string
  cakeBandTitle: string
  cakeBandText: string
  /** Steps shown in the custom-cake preview, e.g. ["Occasion", "Flavour", …]. */
  cakeBandSteps: string[]
  backToTop: string
}

/**
 * Labels for the shelf. Placeholders: {name} product name, {category} category
 * label, {categoryLower} the label in lower case (for "View all cakes"),
 * {n} position, {total} count, {price} formatted price, {count} number.
 */
export interface CounterCopy {
  carouselLabel: string
  previous: string
  next: string
  /** Accessible label for a neighbouring product button. */
  showProduct: string
  /** Accessible label for the centre product button. */
  openProduct: string
  /** Live announcement after the selection changes. */
  position: string
  /** Shown before the price when sizes are priced differently. */
  from: string
  openScrapbook: string
  /** The link under the shelf, e.g. "View all {categoryLower}". */
  viewAll: string
  /** Return from the gallery, e.g. "Back to the shelf" ({category} available). */
  hideAll: string
  /** Gallery heading, e.g. "All {category}". */
  viewAllHeading: string
  allCategories: string
  scrollCategoriesBack: string
  scrollCategoriesForward: string
  close: string
  scrapbook: {
    back: string
    options: string
    quantity: string
    total: string
    notice: string
    review: string
    enquire: string
    confirm: string
    demo: string
    regular: string
    copy: string
    open: string
  }
}

export interface MetaCopy {
  title: string
  description: string
}

export interface SiteCopy {
  counter: CounterCopy
  meta: MetaCopy
  nav: NavCopy
  hero: HeroCopy
  sections: SectionCopy
  enquiry: EnquiryCopy
  demoLabel: string
  skipToContent: string
}

/* ------------------------------------------------------------------ bakery */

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

/* ------------------------------------------------------------------ catalogue */

/**
 * A small decorative ingredient floating around the shelf (coffee beans,
 * cherries…). Purely visual: hidden from assistive technology, never clickable.
 * Positions are percentages of the shelf stage, measured from its centre so a
 * layout works at every width: x -50…50, y -50…50 (negative = up/left).
 */
export interface Decoration {
  image: UrlImage
  x: number
  y: number
  /** Rendered width as a share of the centre product box (0.04–0.3 is typical). */
  size: number
  /** Resting rotation in degrees. */
  rotate?: number
  /** Shown on phones too. Decorations without it are hidden below 600 px. */
  mobile?: boolean
  /**
   * Idle motion: drift (a small wandering loop, e.g. coffee beans), sway (a
   * slow rock from its base, e.g. wheat), swing (a pendulum from the top, e.g.
   * cherries on a stem), float (a gentle bob, e.g. chocolate) or none.
   * Defaults to float. Every motion stops under reduced motion.
   */
  motion?: DecorationMotion
}

export type DecorationMotion = 'drift' | 'sway' | 'swing' | 'float' | 'none'

export interface Category {
  /** Stable, unique, kebab-case. Products refer to it through `categoryId`. */
  id: string
  label: string
  /** Ascending display order. */
  displayOrder: number
  /** Defaults to true. Disabled categories are hidden with their products. */
  enabled?: boolean
  /** Short line shown under the shelf heading for this category. */
  description?: string
  /** Illustration for the category button. Without one, the button shows its label only. */
  image?: ImageSource
  /** Soft background tint behind the shelf; falls back to the page cream. */
  background?: string
  /** Optional accent for the selected underline; ≥ 3:1 on cream (validated). */
  accent?: string
  decorations?: Decoration[]
  /** Product shown first for this category; falls back to the first product. */
  defaultProductId?: string
}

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

export interface Catalogue {
  categories: Category[]
  products: Product[]
}

/** How product images are presented on the shelf and in lists. */
export type ProductPresentation = 'sticker' | 'cutout' | 'framed'

/** Bakery-level settings for the "At the counter" shelf. */
export interface CounterConfig {
  /** Default presentation; each product may override it. */
  presentation: ProductPresentation
  /** Outline used when a product has a transparent cutout but no baked sticker. */
  stickerOutline: { color: string; widthPx: number }
  /**
   * shelf: products stand on a board (the built-in SVG board, or `image`).
   * floating: products float with soft contact shadows and no board.
   */
  shelf: {
    mode: 'shelf' | 'floating'
    /** Replacement board image. May have transparent space above and below the plank. */
    image?: UrlImage
    /** Where product bases rest, as a share of the image height (0–1). Default 0.5. */
    baseline?: number
  }
  /** Category selected on first visit; falls back to the first visible category. */
  defaultCategoryId?: string
  /** Show an "All categories" picker once there are at least this many categories. 0 = never. */
  allCategoriesFrom: number
}

/* ------------------------------------------------------------------ orders */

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
