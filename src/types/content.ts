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
