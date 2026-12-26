import { expect, test } from '@playwright/test'

test.beforeEach(async ({page,context}) => {
  await context.route('https://wa.me/**', route => route.abort())
  await page.addInitScript(() => {
    HTMLAnchorElement.prototype.click = function () { document.title = this.href }
  })
})

test('story and footer use this bakery, demo is copy-only and disabled hides actions',async ({page}) => {
  const chats = page.getByRole('button',{name:'Chat on WhatsApp'})
  await page.goto('/?fixture=wa-off')
  await expect(page.locator('footer')).toBeVisible()
  await expect(chats).toHaveCount(0)
  await page.getByText('Open scrapbook').click()
  await expect(page.getByRole('dialog').getByText(/WhatsApp|Review enquiry/)).toHaveCount(0)
  await page.goto('/?fixture=wa-demo')
  await chats.last().click()
  await expect(page.getByLabel('Message preview')).toHaveValue(/Butter & Bloom/)
  await expect(page.getByText('Copy message')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goto('/?fixture=wa-live')
  await expect(chats).toHaveCount(2)
  for (const region of ['#story','footer']) {
    await page.evaluate(() => {document.title = 'ready'})
    await page.locator(region).getByText('Chat on WhatsApp').click()
    const url = new URL(await page.title())
    expect(url.origin+url.pathname).toBe('https://wa.me/12025550123')
    expect(url.searchParams.get('text')).toContain('Hello Lemon & Sugar!')
  }
})

test('live product review uses configured units and prices', async ({page}) => {
  await page.goto('/?fixture=wa-live')
  for(const [category,choice,expected,total] of [
    ['Cakes','1 kg','Cherry Kiss — 1 kg × 2','₹3,200'],
    ['Beverages','','Iced Latte — 1 cup × 2','₹380'],
    ['Cookies','Box of 6','Chocolate Chip — Box of 6 × 2','₹1,000'],
  ] as const) {
    await page.getByRole('list',{name:'Menu categories'}).getByRole('button',{name:category}).click()
    await page.getByText('Open scrapbook').click()
    const book = page.locator('dialog').first()
    if (choice) await book.getByRole('button',{name:choice,exact:true}).click()
    await book.getByLabel('Increase quantity').click()
    await book.getByText('Order on WhatsApp').click()
    const message = await page.getByLabel('Enquiry message').inputValue()
    expect(message).toContain(expected)
    expect(message).toContain('Estimated total: '+total)
    await page.getByText('Open WhatsApp',{exact:true}).click()
    expect(new URL(await page.title()).searchParams.get('text')).toBe(message)
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await expect(book).toBeHidden()
  }
})
