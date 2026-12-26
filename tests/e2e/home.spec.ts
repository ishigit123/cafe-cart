import { bakery } from '../../src/bakeries/butter-bloom/bakery'
import { expect, test } from '@playwright/test'

// Phase 2 / 2.5: header + hero. Runs in every e2e project (360, 390, 768, 1024, 1440, 1920, reduced motion).

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  // The site must not contact any external service while browsing.
  page.on('request', (r) => {
    const host = new URL(r.url()).hostname
    if (!['localhost', '127.0.0.1'].includes(host) && !r.url().startsWith('data:')) errors.push(`external request: ${r.url()}`)
  })
  ;(page as unknown as { __errors: string[] }).__errors = errors
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})

test.afterEach(async ({ page }) => {
  expect((page as unknown as { __errors: string[] }).__errors).toEqual([])
})

test('no horizontal scrolling', async ({ page }) => {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth)
})

test('headline and CTA are visible in the first viewport, with no loading gate', async ({ page }) => {
  const h1 = page.getByRole('heading', { level: 1 })
  await expect(h1).toHaveText('From my kitchen to yours.')
  const cta = page.getByRole('link', { name: 'Explore the menu' })
  await expect(cta).toBeVisible()
  const box = (await cta.boundingBox())!
  const vh = page.viewportSize()!.height
  expect(box.y + box.height).toBeLessThanOrEqual(vh)
  expect(box.height).toBeGreaterThanOrEqual(44)
})

test('mobile: heading and CTA come before the illustration', async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 900, 'stacked layout only')
  const ctaBox = (await page.getByRole('link', { name: 'Explore the menu' }).boundingBox())!
  const imgBox = (await page.locator('#main figure img').boundingBox())!
  expect(imgBox.y).toBeGreaterThan(ctaBox.y + ctaBox.height)
  // phones: full-bleed illustration; tablets: capped so the counter stays in view
  const vw = page.viewportSize()!.width
  if (vw < 600) expect(imgBox.width).toBeGreaterThanOrEqual(vw)
  else expect(imgBox.width).toBeGreaterThanOrEqual(Math.min(vw * 0.9, 700))
})

test('hero illustration loads a responsive WebP with reserved space', async ({ page }) => {
  const img = page.locator('#main figure img')
  await expect(img).toHaveAttribute('width', '1536')
  await expect(img).toHaveAttribute('height', '1024')
  await expect(img).toHaveAttribute('fetchpriority', 'high')
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBeGreaterThan(0)
  const current = await img.evaluate((el: HTMLImageElement) => el.currentSrc)
  expect(current).toMatch(/\/images\/hero\/shop-\d+\.webp$/)
})

test('CTA scrolls to the menu section', async ({ page }) => {
  await page.getByRole('link', { name: 'Explore the menu' }).click()
  await expect(page).toHaveURL(/#menu$/)
  await expect(page.getByRole('heading', { name: 'At the counter' })).toBeInViewport()
})

test('steam wisps are anchored to the artwork, or hidden for reduced motion', async ({ page }, info) => {
  const steam = page.locator('#main figure [data-steam]')
  await expect(steam).toHaveCount(3)
  if (info.project.name.includes('reduced-motion')) {
    for (const s of await steam.all()) await expect(s).toBeHidden()
    return
  }
  const frame = (await page.locator('#main figure img').boundingBox())!
  const expected = [
    [40.4, 71.2],
    [44.1, 72.8],
    [22.6, 71.6],
  ]
  for (const [i, [x, y]] of expected.entries()) {
    const b = (await steam.nth(i).boundingBox())!
    // anchor = bottom centre of the wisp box (before sway, which is applied to the inner svg)
    const ax = ((b.x + b.width / 2 - frame.x) / frame.width) * 100
    const ay = ((b.y + b.height - frame.y) / frame.height) * 100
    expect(Math.abs(ax - x!), `wisp ${i} x`).toBeLessThan(0.6)
    expect(Math.abs(ay - y!), `wisp ${i} y`).toBeLessThan(0.6)
  }
})

test('reduced motion disables entrance and ambient animation', async ({ page }, info) => {
  test.skip(!info.project.name.includes('reduced-motion'))
  const anim = await page.getByRole('heading', { level: 1 }).locator('span span').first().evaluate((el) => getComputedStyle(el).animationName)
  expect(anim).toBe('none')
  const glow = await page.locator('#main figure [class*="glow"]').evaluate((el) => getComputedStyle(el).animationName)
  expect(glow).toBe('none')
})

test('header navigation works on desktop and mobile', async ({ page }) => {
  const width = page.viewportSize()!.width
  const toggle = page.getByRole('button', { name: /navigation/i })
  await expect(page.getByRole('link', { name: 'Custom cakes' })).toBeVisible()
  if (width >= 768) {
    await expect(toggle).toBeHidden()
    await page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Our story' }).click()
    await expect(page).toHaveURL(/#story$/)
    return
  }
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  const mobileNav = page.getByRole('navigation', { name: 'Main (mobile)' })
  await expect(mobileNav.getByRole('link', { name: 'Menu' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(toggle).toBeFocused()
  await toggle.click()
  await mobileNav.getByRole('link', { name: 'Our story' }).click()
  await expect(page).toHaveURL(/#story$/)
  await expect(mobileNav).toBeHidden()
})

test('keyboard: skip link is first and reaches main content', async ({ page }) => {
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#main$/)
})

test('footer reflects the configured demo flag', async ({ page }) => {
  await expect(page.locator('footer').getByText(bakery.copy.demoLabel)).toHaveCount(bakery.demo ? 1 : 0)
})
