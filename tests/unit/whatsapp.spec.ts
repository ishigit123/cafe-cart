import { expect, test } from '@playwright/test'
import { bakery } from '../../src/bakeries/butter-bloom/bakery'
import { catalogue } from '../../src/bakeries/butter-bloom/catalogue'
import type { CustomCakeRequest } from '../../src/domain/types'
import {
  buildWhatsappLink,
  cleanText,
  composeCustomCakeEnquiry,
  composeProductEnquiry,
  isValidWhatsappDigits,
  normaliseWhatsappDigits,
  whatsappMode,
} from '../../src/services/whatsapp/whatsapp'

// These tests only build strings. No message is ever opened or sent.

const cherry = catalogue.products.find((p) => p.id === 'cherry-kiss')!

test.describe('WhatsApp service', () => {
  test('only enabled, non-demo clients with a valid number can navigate', () => {
    const client = structuredClone(bakery)
    client.demo = false
    client.contact.whatsappDigits = ''
    expect(whatsappMode(client)).toBe('preview')
    client.contact.whatsappDigits = '12+3456789'
    expect(whatsappMode(client)).toBe('preview')
    client.contact.whatsappDigits = '+1 (202) 555-0123'
    expect(whatsappMode(client)).toBe('live')
    client.demo = true
    expect(whatsappMode(client)).toBe('preview')
    client.contact.whatsappEnabled = false
    expect(whatsappMode(client)).toBe('disabled')
  })
  test('accepts international digits only', () => {
    expect(isValidWhatsappDigits('919876543210')).toBe(true)
    expect(isValidWhatsappDigits('09876543210')).toBe(false)
    expect(isValidWhatsappDigits('+919876543210')).toBe(false)
    expect(isValidWhatsappDigits('')).toBe(false)
    expect(normaliseWhatsappDigits('+91 98765-43210')).toBe('919876543210')
  })

  test('no link is created without a configured number (demo)', () => {
    expect(buildWhatsappLink('', 'Hello')).toBeNull()
    expect(buildWhatsappLink('12', 'Hello')).toBeNull()
  })

  test('encodes the message so it round-trips exactly', () => {
    const text = 'Hello Butter & Bloom!\n• Cherry Kiss — 500 g × 2 (₹850 each)\n50% off? #yes ?a=b&c'
    const link = buildWhatsappLink('919876543210', text)!
    const url = new URL(link)
    expect(url.origin + url.pathname).toBe('https://wa.me/919876543210')
    expect(url.searchParams.get('text')).toBe(text)
    expect(link).not.toContain(' ')
    expect(link).toContain('%26') // & is encoded, so it cannot add parameters
  })

  test('composes a product enquiry with quantity and estimate', () => {
    const msg = composeProductEnquiry(bakery, [
      { product: cherry, variant: cherry.variants[1]!, quantity: 2, eggless: true },
    ])
    expect(msg).toBe(
      [
        'Hello Butter & Bloom!',
        'I’d like to enquire about:',
        '• Cherry Kiss — 1 kg × 2 (₹1,600 each) · Eggless',
        'Estimated total: ₹3,200',
        '',
        'Could you confirm availability and the final price? Thank you!',
      ].join('\n'),
    )
  })

  test('composes a custom cake enquiry; locality only for delivery', () => {
    const cc = bakery.customCake!
    const request: CustomCakeRequest = {
      occasionId: 'birthday',
      date: '2027-02-12',
      flavourId: 'vanilla',
      sizeId: '1kg',
      shapeId: 'heart',
      eggless: true,
      inscription: '  Happy   birthday,\nTara!  ',
      notes: 'Pink icing\n\n\n\nand cherries',
      fulfilment: 'delivery',
      locality: 'Sector 62',
    }
    const msg = composeCustomCakeEnquiry(bakery, cc, request)
    expect(msg).toContain('Occasion: Birthday')
    expect(msg).toContain('Date needed: Friday, 12 February 2027')
    expect(msg).toContain('Size: 1 kg')
    expect(msg).toContain('Shape: Heart')
    expect(msg).toContain('Recipe: Eggless')
    expect(msg).toContain('Message on cake: “Happy birthday, Tara!”')
    expect(msg).toContain('Delivery to: Sector 62')
    expect(msg).toContain('Notes: Pink icing\n\nand cherries')
    expect(msg).toContain('I’ll share any inspiration photos in this chat.')

    const pickup = composeCustomCakeEnquiry(bakery, cc, { ...request, fulfilment: 'pickup' })
    expect(pickup).toContain('I’ll pick it up')
    expect(pickup).not.toContain('Sector 62')
  })

  test('cleans visitor text and enforces limits', () => {
    expect(cleanText('a\u0000b\u202Ec', 10)).toBe('abc')
    expect(cleanText('x'.repeat(50), 40)).toHaveLength(40)
    expect(cleanText(undefined, 10)).toBe('')
  })
})
