import { bakery } from '../../src/clients/butter-bloom/config'
import { whatsappMode } from '../../src/services/whatsapp/whatsapp'
import { expect, test } from '@playwright/test'

test('cake gallery and enquiry share the selected design', async ({page}) => {
  const live = whatsappMode(bakery) === 'live'
  await page.goto('/')
  const section = page.locator('#custom-cakes')
  await section.getByText('Explore designs').click()
  const items=section.getByRole('article')
  await expect(items).toHaveCount(6)
  for (const item of await items.all()) {
    const photo=item.locator('img')
    await photo.scrollIntoViewIfNeeded()
    await expect.poll(()=>photo.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
  await items.last().getByText('Request this design').click()
  const dialog=page.getByRole('dialog')
  await expect(dialog.getByText('Strawberry Ribbon')).toBeVisible()
  const birthday = dialog.getByRole('button', { name: 'Birthday', exact: true })
  // The shared dialog's generic button reset must preserve the choice styling.
  await expect(birthday).toHaveCSS('border-top-style', 'solid')
  await birthday.click()
  await expect(birthday).toHaveAttribute('aria-pressed', 'true')
  const date=dialog.locator('input[type=date]')
  await date.fill((await date.getAttribute('min'))!)
  await dialog.getByText('Delivery',{exact:true}).click()
  await dialog.getByLabel('Delivery locality').fill('Hidden locality')
  await dialog.getByText('Pickup',{exact:true}).click()
  await dialog.getByText('Continue').click()
  await dialog.getByText('Continue').click()
  const message=await dialog.getByLabel(live ? 'Enquiry summary' : 'Demo message preview').inputValue()
  expect(message).toContain('Design: Strawberry Ribbon')
  expect(message).not.toMatch(/bb-006|localhost|Hidden locality|images\/|Notes:|Preferred colours:/)
  await expect(dialog.getByText('Copy message')).toBeVisible()
  await page.keyboard.press('Escape')
  await section.getByText('Collapse gallery').click()
  await expect(items).toHaveCount(0)
})
