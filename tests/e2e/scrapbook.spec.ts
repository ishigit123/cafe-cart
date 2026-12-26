import { bakery } from '../../src/bakeries/butter-bloom/bakery'
import { whatsappMode } from '../../src/services/whatsapp/whatsapp'
import { expect, test } from '@playwright/test'

test('configured review, keyboard navigation and shelf sync', async ({ page }) => {
  const live = whatsappMode(bakery) === 'live'
  await page.goto('/')
  const trigger = page.locator('button[data-centre="true"]')
  await trigger.focus()
  await page.keyboard.press('Enter')
  const book = page.locator('dialog').first()
  await expect(book).toHaveAccessibleName('Cherry Kiss')
  await book.getByRole('button', { name: 'Eggless' }).click()
  await book.getByRole('button', { name: live ? 'Order on WhatsApp' : 'Review enquiry' }).click()
  await expect(page.getByLabel('Enquiry message')).toHaveValue(/Eggless/)
  await expect(page.getByRole('button', {name: live ? 'Open WhatsApp' : 'Copy message'})).toBeVisible()
  await expect(page.getByRole('button', {name: live ? 'Copy message' : 'Open WhatsApp'})).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(book.getByRole('button', {name: live ? 'Order on WhatsApp' : 'Review enquiry'})).toBeFocused()
  await book.getByRole('button', {name:'Next', exact:true}).focus()
  await page.keyboard.press('Enter')
  await expect(book).toHaveAccessibleName('Midnight Fudge')
  await expect(book.getByRole('button', {name: 'Eggless'})).toHaveAttribute('aria-pressed', 'false')
  if (await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    expect(await book.evaluate(el => el.getAnimations({subtree:true}).filter(a => Number(a.effect?.getTiming().duration) > 1).length)).toBe(0)
  }
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveAccessibleName(/Midnight Fudge/)
})
