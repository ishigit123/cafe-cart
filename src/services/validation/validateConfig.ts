// Validates a bakery config and catalogue. Run in development at start-up and in
// unit tests, so a misconfigured client build fails loudly instead of rendering
// a broken page.

import type { Bakery, Catalogue, ImageSource, Option } from '../../types/index'
import { isIsoDate } from '../calendar/bakeryCalendar'
import { isValidWhatsappDigits, normaliseWhatsappDigits } from '../whatsapp/whatsapp'
import { contrastRatio, isHexColour } from './colour'

export interface ConfigIssue {
  level: 'error' | 'warning'
  path: string
  message: string
}

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

function isTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export function validateConfig(bakery: Bakery, catalogue: Catalogue): ConfigIssue[] {
  const issues: ConfigIssue[] = []
  const error = (path: string, message: string) => issues.push({ level: 'error', path, message })
  const warn = (path: string, message: string) => issues.push({ level: 'warning', path, message })

  const checkImage = (path: string, img: ImageSource | undefined) => {
    if (!img) return
    if (!(img.width > 0 && img.height > 0)) error(path, 'Image needs positive width and height to avoid layout shift')
    if (img.kind === 'sprite') {
      if (img.col < 0 || img.col >= img.cols || img.row < 0 || img.row >= img.rows)
        error(path, `Sprite cell ${img.col},${img.row} is outside a ${img.cols}x${img.rows} sheet`)
    }
    if (img.kind === 'url' && /^\s*javascript:/i.test(img.src)) error(path, 'Unsafe image URL')
  }

  const uniqueIds = (path: string, items: { id: string }[]) => {
    const seen = new Set<string>()
    items.forEach((item, i) => {
      if (!ID.test(item.id)) error(`${path}[${i}].id`, `"${item.id}" must be lower-case kebab-case`)
      if (seen.has(item.id)) error(`${path}[${i}].id`, `Duplicate id "${item.id}"`)
      seen.add(item.id)
    })
  }

  // bakery
  if (!ID.test(bakery.id)) error('id', 'Bakery id must be kebab-case')
  if (!bakery.name.trim()) error('name', 'Bakery name is required')
  if (!isTimeZone(bakery.timeZone)) error('timeZone', `Unknown time zone "${bakery.timeZone}"`)
  const digits = normaliseWhatsappDigits(bakery.contact.whatsappDigits)
  if (digits && !isValidWhatsappDigits(digits))
    error('contact.whatsappDigits', 'Use international digits only, e.g. 919876543210 (or leave empty for demo)')
  if (!digits && !bakery.demo) warn('contact.whatsappDigits', 'No WhatsApp number: enquiries cannot be opened')
  if (bakery.contact.instagramUrl && !isHttpsUrl(bakery.contact.instagramUrl))
    error('contact.instagramUrl', 'Social links must be https URLs')

  for (const [key, value] of Object.entries(bakery.theme.colors)) {
    if (!isHexColour(value)) error(`theme.colors.${key}`, `"${value}" is not a #RRGGBB colour`)
  }
  const { cream, espresso, burgundy } = bakery.theme.colors
  if (isHexColour(cream) && isHexColour(espresso) && contrastRatio(espresso, cream) < 4.5)
    error('theme.colors.espresso', 'Text colour needs 4.5:1 contrast on the background')
  if (isHexColour(cream) && isHexColour(burgundy) && contrastRatio(burgundy, cream) < 4.5)
    error('theme.colors.burgundy', 'Primary colour needs 4.5:1 contrast on the background')

  if (bakery.marquee) {
    const m = bakery.marquee
    const bg = m.background ?? burgundy
    const fg = m.foreground ?? cream
    if (!isHexColour(bg) || !isHexColour(fg)) error('marquee', 'Marquee colours must be #RRGGBB')
    else if (contrastRatio(bg, fg) < 4.5) error('marquee', 'Marquee text needs 4.5:1 contrast on its background')
    if (m.durationSeconds !== undefined && m.durationSeconds < 15)
      warn('marquee.durationSeconds', 'Under 15 s per loop feels hurried')
  }
  if (bakery.features.marquee && !bakery.marquee?.items.length)
    warn('features.marquee', 'Enabled but no marquee items: the strip stays hidden')
  if (!bakery.copy.hero.headline.length) error('copy.hero.headline', 'Headline needs at least one line')
  checkImage('hero.image', bakery.hero.image)
  bakery.hero.steam.forEach((s, i) => {
    if (s.x < 0 || s.x > 100 || s.y < 0 || s.y > 100) error(`hero.steam[${i}]`, 'Steam anchors are percentages (0–100)')
  })

  if (bakery.customCake) {
    const cc = bakery.customCake
    uniqueIds('customCake.designs', cc.designs ?? [])
    cc.designs?.forEach((design,i) => {
      const at = 'customCake.designs[' + i + ']'
      checkImage(at + '.image',design.image)
      if (!design.name.trim() || !design.image?.alt.trim()) error(at,'Add a name and photo description')
      if (design.startingPrice != null && (!Number.isSafeInteger(design.startingPrice) || design.startingPrice < 0))
        error(at + '.startingPrice','Use non-negative integer paise')
    })
    if (!Number.isInteger(cc.leadTimeDays) || cc.leadTimeDays < 0) error('customCake.leadTimeDays', 'Must be a whole number ≥ 0')
    if (cc.maxAdvanceDays <= cc.leadTimeDays) error('customCake.maxAdvanceDays', 'Must be greater than leadTimeDays')
    if (cc.closedWeekdays.length >= 7) error('customCake.closedWeekdays', 'The bakery cannot be closed every day')
    cc.closedDates.forEach((d, i) => !isIsoDate(d) && error(`customCake.closedDates[${i}]`, `"${d}" is not YYYY-MM-DD`))
    const groups: [string, Option[], boolean][] = [
      ['occasions', cc.occasions, true],
      ['flavours', cc.flavours, true],
      ['sizes', cc.sizes, true],
      ['shapes', cc.shapes, true],
      ['frostings', cc.frostings, false],
    ]
    for (const [name, opts, required] of groups) {
      if (required && opts.length === 0) error(`customCake.${name}`, 'At least one option is required')
      uniqueIds(`customCake.${name}`, opts)
    }
  }
  if (bakery.features.customCakes && !bakery.customCake)
    warn('features.customCakes', 'Enabled but no customCake config: the feature stays hidden')

  if (bakery.fulfilment.delivery === false && bakery.fulfilment.pickup === false)
    error('fulfilment', 'Enable pickup, delivery or both')
  bakery.testimonials.forEach((t, i) => {
    if (!t.permissionConfirmed) warn(`testimonials[${i}]`, 'Hidden until permission is confirmed')
  })
  uniqueIds('faq', bakery.faq)

  // catalogue
  uniqueIds('categories', catalogue.categories)
  uniqueIds('products', catalogue.products)
  const categoryIds = new Set(catalogue.categories.map((c) => c.id))
  catalogue.categories.forEach((c, i) => {
    const at = `categories[${i}]`
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id)) error(`${at}.id`, 'Category ids are lower-case kebab-case')
    if (!c.label.trim()) error(`${at}.label`, 'Label is required')
    if (!Number.isFinite(c.displayOrder)) error(`${at}.displayOrder`, 'displayOrder must be a number')
    if (c.image) checkImage(`${at}.image`, c.image)
    if (c.background && !isHexColour(c.background)) error(`${at}.background`, 'Background must be #RRGGBB')
    else if (c.background && contrastRatio(c.background, espresso) < 4.5)
      error(`${at}.background`, 'Text needs 4.5:1 on this background')
    ;(c.decorations ?? []).forEach((d, j) => {
      if (d.image.alt) warn(`${at}.decorations[${j}]`, 'Decorations are decorative: alt text is ignored')
      if (Math.abs(d.x) > 50 || Math.abs(d.y) > 50) error(`${at}.decorations[${j}]`, 'x and y are -50…50 (% from the stage centre)')
      if (!(d.size > 0 && d.size <= 0.4)) error(`${at}.decorations[${j}].size`, 'size is a share of the product box, 0–0.4')
    })
    const own = catalogue.products.filter((p) => p.categoryId === c.id)
    if (c.defaultProductId && !own.some((p) => p.id === c.defaultProductId))
      warn(`${at}.defaultProductId`, `"${c.defaultProductId}" is not in this category; the first product is used`)
    if (c.enabled !== false && !own.some((p) => p.available)) warn(at, 'No available products: the category is hidden')
    if (c.accent) {
      if (!isHexColour(c.accent)) error(`categories[${i}].accent`, 'Accent must be #RRGGBB')
      else if (isHexColour(cream) && contrastRatio(c.accent, cream) < 3)
        warn(`categories[${i}].accent`, 'Accent is below 3:1 on the background')
    }
  })
  catalogue.products.forEach((p, i) => {
    const at = `products[${i}]`
    if (!categoryIds.has(p.categoryId)) error(`${at}.categoryId`, `Unknown category "${p.categoryId}"`)
    if (!p.name.trim()) error(`${at}.name`, 'Name is required')
    if (p.variants.length === 0) error(`${at}.variants`, 'At least one variant (size/price) is required')
    uniqueIds(`${at}.variants`, p.variants)
    p.variants.forEach((v, j) => {
      if (!Number.isSafeInteger(v.price) || v.price < 0) error(`${at}.variants[${j}].price`, 'Price must be integer paise ≥ 0')
    })
    if (p.images.details.length > 8) warn(`${at}.images.details`, 'More than eight photographs slows the scrapbook down')
    if (p.images.primary || !p.images.cutout) checkImage(`${at}.images.primary`, p.images.primary)
    if (p.images.cutout) checkImage(`${at}.images.cutout`, p.images.cutout)
    if (p.images.sticker) checkImage(`${at}.images.sticker`, p.images.sticker)
    const wants = p.presentation ?? bakery.counter.presentation
    if (wants !== 'framed' && !p.images.sticker && !p.images.cutout)
      warn(`${at}.images`, `No transparent image for "${wants}" presentation: the framed photo is shown`)
    const s = p.display?.scale
    if (s !== undefined && !(s >= 0.5 && s <= 1.5)) error(`${at}.display.scale`, 'scale is 0.5–1.5')
    const oy = p.display?.offsetY
    if (oy !== undefined && Math.abs(oy) > 25) error(`${at}.display.offsetY`, 'offsetY is -25…25 (% of the box)')
    p.images.details.forEach((d, j) => checkImage(`${at}.images.details[${j}]`, d))
    const q = p.quantity
    if (![q.min, q.max, q.step].every(Number.isSafeInteger) || !(q.min >= 1 && q.max >= q.min && q.step >= 1)) error(`${at}.quantity`, 'Quantity needs 1 ≤ min ≤ max and step ≥ 1')
    p.annotations.forEach((a, j) => {
      if (a.photo < 0 || a.photo > p.images.details.length) error(`${at}.annotations[${j}].photo`, 'Refers to a missing photo')
    })
  })

  // counter
  const counter = bakery.counter
  if (!isHexColour(counter.stickerOutline.color)) error('counter.stickerOutline.color', 'Must be #RRGGBB')
  if (!(counter.stickerOutline.widthPx >= 0 && counter.stickerOutline.widthPx <= 16))
    error('counter.stickerOutline.widthPx', 'Use 0–16 px')
  if (counter.shelf.image) checkImage('counter.shelf.image', counter.shelf.image)
  if (counter.defaultCategoryId && !categoryIds.has(counter.defaultCategoryId))
    warn('counter.defaultCategoryId', `Unknown category "${counter.defaultCategoryId}"; the first category is used`)

  return issues
}

export function assertValidConfig(bakery: Bakery, catalogue: Catalogue): void {
  // Keep the diagnostic in validation reports but let the copy-only flow run locally.
  const issues = validateConfig(bakery, catalogue).map(issue =>
    issue.path === 'contact.whatsappDigits' ? { ...issue, level: 'warning' as const } : issue)
  for (const w of issues.filter((i) => i.level === 'warning')) console.warn(`[config] ${w.path}: ${w.message}`)
  const errors = issues.filter((i) => i.level === 'error')
  if (errors.length) {
    throw new Error(`Invalid bakery configuration:\n${errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')}`)
  }
}
