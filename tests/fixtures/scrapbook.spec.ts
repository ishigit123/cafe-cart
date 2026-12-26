import { test, expect } from '@playwright/test'

test('album layouts, reset, keyboard zoom and edited enquiry', async ({ page }) => {
  await page.goto('/?fixture=album')
  await page.evaluate(() => { HTMLAnchorElement.prototype.click = function () { document.title = this.href } })
  await page.getByRole('button', {name:'Open scrapbook'}).click()
  const book = page.locator('dialog').first()
  const next = book.getByRole('button', {name:'Next', exact:true})
  await book.getByText('1 kg', {exact:true}).click()
  await book.getByLabel('Increase quantity').click()
  await book.getByLabel('Inscription').fill('Hello')
  await book.getByText('Order on WhatsApp').click()
  const message = page.getByLabel('Enquiry message')
  await expect(message).toHaveValue(/1 kg × 2/)
  await expect(message).toHaveValue(/3,200/)
  await expect(message).toHaveValue(/Hello/)
  const edit = 'Price & date? + #1 🍒'
  await message.fill(edit)
  await page.getByText('Open WhatsApp', {exact:true}).click()
  await expect(page).toHaveTitle('https://wa.me/12025550123?text='+encodeURIComponent(edit))
  await page.keyboard.press('Escape')
  for (const n of [1,2,3,4,6,0]) {
    await expect(book.locator('[data-print]')).toHaveCount(Math.min(4,n || 1))
    if (n === 2) {
      await expect(book.getByLabel('Inscription')).toHaveValue('')
      await expect(book.getByText('500 g',{exact:true}).first()).toHaveAttribute('aria-pressed','true')
    }
    if (n === 6) {
      await book.getByText('+2').click()
      await page.keyboard.press('ArrowRight')
      await expect(page.getByText('5 / 6')).toBeVisible()
      await page.keyboard.press('Escape')
    }
    await next.click()
  }
  await next.evaluate(el => { for(let i=0;i<14;i++) (el as HTMLButtonElement).click() })
  await expect(book).toHaveAccessibleName('Album 3')
})

test('catalogue-only and single item', async ({page}) => {
  for (const fixture of ['browse','two']) {
    await page.goto('/?fixture='+fixture)
    await page.getByRole('button',{name:'Open scrapbook'}).click()
    const book = page.getByRole('dialog')
    await expect(book).toBeVisible()
    if (fixture === 'two') await expect(book.getByLabel('Next')).toHaveCount(0)
    else await expect(book.getByText(/enquir|quantity/i)).toHaveCount(0)
  }
})
