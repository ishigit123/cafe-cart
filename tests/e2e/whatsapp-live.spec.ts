import { expect, test } from '@playwright/test'
import { bakery } from '../../src/bakeries/butter-bloom/bakery'
import { normaliseWhatsappDigits, whatsappMode } from '../../src/services/whatsapp/whatsapp'

test('live recipient and message for every entry point without external navigation', async ({page,context}) => {
  test.skip(whatsappMode(bakery) !== 'live', 'Requires live configuration')
  await context.route('https://wa.me/**', route => route.abort())
  await page.addInitScript(() => {
    HTMLAnchorElement.prototype.click = function () {
      document.documentElement.dataset.captured = this.href
    }
  })
  await page.goto('/')
  const click = (name:string) => page.getByRole('button',{name,exact:true}).click()
  async function verify(expected:string) {
    const href = await page.evaluate(() => {
      const {dataset} = document.documentElement
      const captured = dataset.captured
      delete dataset.captured
      return captured
    })
    const url = new URL(href!)
    expect(url.origin).toBe('https://wa.me')
    expect(url.pathname === '/' + normaliseWhatsappDigits(bakery.contact.whatsappDigits)).toBe(true)
    expect(url.searchParams.get('text')).toBe(expected)
  }
  for (const region of ['#story','footer']) {
    await page.locator(region).getByText('Chat on WhatsApp').click()
    await verify(bakery.copy.enquiry.greeting.replace('{bakery}',bakery.name)+'\n'+bakery.copy.enquiry.generalIntro)
  }
  await click('Open scrapbook')
  await click('1 kg')
  await click('Increase quantity')
  await click('Order on WhatsApp')
  const product = await page.getByLabel('Enquiry message').inputValue()
  expect(product).toContain('1 kg × 2')
  await click('Open WhatsApp')
  await verify(product)
  await page.keyboard.press('Escape')
  await click('Customise this cake')
  await click('Birthday')
  const date=page.locator('input[type=date]')
  await date.fill((await date.getAttribute('min'))!)
  await click('Continue')
  await click('Continue')
  await page.getByLabel('Message on cake').fill('A & B + 50%')
  const custom = await page.getByLabel('Enquiry summary').inputValue()
  expect(custom).toContain('Design: Cherry Kiss')
  expect(custom).not.toContain('cherry-kiss')
  await click('Send enquiry on WhatsApp')
  await verify(custom)
  await expect(page.getByLabel('Enquiry summary')).toHaveValue(custom)
})
