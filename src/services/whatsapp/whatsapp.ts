// WhatsApp enquiry service. Composes plain-text messages and builds wa.me links.
//
// Rules (CLAUDE.md):
//  - A link is only built when the visitor explicitly asks for it (call site).
//  - Nothing is ever sent automatically; the visitor reviews and sends in WhatsApp.
//  - No personal data is logged or persisted here.

import { addPaise, formatMoney, multiplyPaise, type Paise } from '../../utils/money'
import type {
  Bakery,
  CustomCakeConfig,
  CustomCakeRequest,
  EnquiryCopy,
  Option,
  Product,
  ProductVariant,
} from '../../types/index'
import { formatIsoDate, isIsoDate } from '../calendar/bakeryCalendar'

/** E.164 without "+": country code + number, 8–15 digits, no leading zero. */
const WHATSAPP_DIGITS = /^[1-9]\d{7,14}$/

export function isValidWhatsappDigits(value: string): boolean {
  return WHATSAPP_DIGITS.test(value)
}

/** Remove spaces, dashes, brackets and a leading "+" from a configured number. */
export function normaliseWhatsappDigits(value: string): string {
  if (typeof value !== 'string') return ''
  return value.trim().replace(/^\+/, '').replace(/[\s()\-.]/g, '')
}

export const MAX_MESSAGE_LENGTH = 1800

export function whatsappMode(bakery: Bakery) {
  if (!bakery.contact.whatsappEnabled || bakery.ordering.mode !== 'whatsapp-enquiry') return 'disabled'
  if (bakery.demo || !isValidWhatsappDigits(normaliseWhatsappDigits(bakery.contact.whatsappDigits))) return 'preview'
  return 'live'
}

// Called synchronously by explicit clicks. Keep the storefront and draft in the original tab.
export function openWhatsapp(bakery: Bakery, message: string) {
  if (whatsappMode(bakery) !== 'live') return
  const url = buildWhatsappLink(bakery.contact.whatsappDigits, message)
  if (!url) return
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.target = '_blank'
  anchor.rel = 'noopener noreferrer'
  anchor.click()
}

export function composeGeneralEnquiry(bakery: Bakery) {
  const c = bakery.copy.enquiry
  return [fill(c.greeting, bakery), c.generalIntro].join('\n')
}

/**
 * Build https://wa.me/<digits>?text=<encoded>. Returns null when no valid number is
 * configured (demo mode) so the UI can explain that nothing will be sent.
 */
export function buildWhatsappLink(digits: string, text: string): string | null {
  const d = normaliseWhatsappDigits(digits)
  if (!isValidWhatsappDigits(d) || !text.trim() || text.length > MAX_MESSAGE_LENGTH) return null
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`
}

/** Strip control characters and collapse whitespace in visitor-entered text. */
export function cleanText(value: string | undefined, maxLength: number, allowNewlines = false): string {
  if (!value) return ''
  // eslint-disable-next-line no-control-regex
  let v = value.replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E]/g, '')
  v = allowNewlines ? v.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n') : v.replace(/\s+/g, ' ')
  return v.trim().slice(0, maxLength)
}

const fill = (template: string, bakery: Pick<Bakery, 'name'>) => template.replaceAll('{bakery}', bakery.name)

function label(options: Option[], id: string | undefined): string | undefined {
  return options.find((o) => o.id === id)?.label
}

export interface ProductEnquiry {
  product: Product
  variant: ProductVariant
  quantity: number
  personalisation?: string
  /** Visitor asked for eggless (only meaningful when the product offers it). */
  eggless?: boolean
}

export function composeProductEnquiry(
  bakery: Pick<Bakery, 'name' | 'locale' | 'currency'> & { copy: { enquiry: EnquiryCopy } },
  items: ProductEnquiry[],
): string {
  const c = bakery.copy.enquiry
  const money = (p: Paise) => formatMoney(p, bakery.locale, bakery.currency)
  const qty = (q: number) => Math.max(1, Math.floor(q))
  const lines = [fill(c.greeting, bakery), c.productIntro]
  for (const { product, variant, quantity, eggless, personalisation } of items) {
    const unit = variant.unit.trim()
    const choice = unit && !variant.label.toLowerCase().includes(unit.toLowerCase())
      ? variant.label + ' (' + unit + ')' : variant.label
    let line = `• ${product.name} — ${choice} × ${qty(quantity)} (${money(variant.price)} ${c.labels.each})`
    if (eggless) line += ` · ${c.labels.eggless}`
    if (eggless === false) line += ' / ' + c.labels.regular
    lines.push(line)
    if (product.personalisation && personalisation?.trim()) {
      lines.push(product.personalisation.label + ': ' + cleanText(personalisation, product.personalisation.maxLength))
    }
  }
  if (items.length) {
    const total = addPaise(...items.map((i) => multiplyPaise(i.variant.price, qty(i.quantity))))
    lines.push(`${c.estimateLabel}: ${money(total)}`)
  }
  lines.push('', c.closing)
  return lines.join('\n')
}

export function composeCustomCakeEnquiry(
  bakery: Pick<Bakery, 'name' | 'locale'> & { copy: { enquiry: EnquiryCopy } },
  config: CustomCakeConfig,
  request: CustomCakeRequest,
): string {
  const c = bakery.copy.enquiry
  const L = c.labels
  // a value of `true` prints the label on its own (e.g. "Pickup")
  const design = request.design
  const rows: [string, string | true | undefined][] = [
    ['Design', design?.name],
    ['Design link', publicDesignUrl(design?.publicUrl)],
    [L.occasion, request.occasionId === 'other' ? request.otherOccasion : label(config.occasions, request.occasionId)],
    [L.date, request.date && isIsoDate(request.date) ? formatIsoDate(request.date, bakery.locale, true) : undefined],
    [L.flavour, request.flavourId === 'other' ? request.otherFlavour : label(config.flavours, request.flavourId) ?? 'Help me choose'],
    [L.size, request.sizeId === 'other' ? request.otherSize : label(config.sizes, request.sizeId) ?? 'Not sure yet'],
    [L.shape, label(config.shapes, request.shapeId)],
    [L.recipe, config.egglessOnly ? L.eggless : config.eggPreference ? (request.noPreference ? 'No preference' : request.eggless ? L.eggless : L.regular) : undefined],
    ['Preferred colours', request.colours?.trim()],
    [L.frosting, label(config.frostings, request.frostingId)],
  ]
  const inscription = cleanText(request.inscription, config.inscriptionMaxLength)
  if (inscription) rows.push([L.inscription, `“${inscription}”`])
  if (request.fulfilment === 'delivery') {
    rows.push([L.delivery, cleanText(request.locality, 100) || undefined])
  } else {
    rows.push([L.pickup, true])
  }
  const notes = cleanText(request.notes, config.notesMaxLength, true)
  if (notes) rows.push([L.notes, notes])

  const lines = [fill(c.greeting, bakery), c.customIntro, '']
  for (const [k, v] of rows) if (v) lines.push(v === true ? k : `${k}: ${v}`)
  lines.push('', c.attachHint, c.closing)
  return lines.join('\n')
}

function publicDesignUrl(value?: string) {
  if (!value || !URL.canParse(value)) return
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(url.hostname) ||
      /\.(localhost|local|internal|test|invalid|lan)$/.test(url.hostname)) return
  return url.href
}
