import { bakery } from '../../src/bakeries/butter-bloom/bakery'
import { expect, test } from '@playwright/test'

// Phase 2.5: hero content, ornaments, marquee and the category preview.

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})

test('hero shows configured description, secondary CTA and signature; no demo label in the hero', async ({ page }) => {
  const hero = page.locator('section[aria-labelledby="hero-title"]')
  await expect(hero.getByText(/^Handcrafted cakes, buttery croissants/)).toBeVisible()
  await expect(hero.getByRole('link', { name: 'Design a cake' })).toHaveAttribute('href', '#custom-cakes')
  await expect(hero.getByText('With love, Meera')).toBeVisible()
  await expect(hero.getByText('Fictional demo · sample prices')).toHaveCount(0)
  await expect(page.locator('footer').getByText(bakery.copy.demoLabel)).toHaveCount(bakery.demo ? 1 : 0)
  // accent line keeps the hand-drawn underline
  await expect(page.locator('#hero-title svg')).toHaveCount(1)
})

test('the beginning of the next section is visible on wide desktops', async ({ page }, info) => {
  test.skip(!['e2e-1440', 'e2e-1920'].includes(info.project.name), 'desktop composition only')
  const marquee = page.getByRole('region', { name: 'From the bakery' })
  await expect(marquee).toBeInViewport()
  const header = (await page.locator('header').boundingBox())!
  const art = (await page.locator('#main figure img').boundingBox())!
  expect(art.y).toBeGreaterThan(header.y + header.height + 8) // never touches the navigation
})

test('marquee: one accessible list, a pause control, and stillness under reduced motion', async ({ page }, info) => {
  const marquee = page.getByRole('region', { name: 'From the bakery' })
  await expect(marquee.getByRole('listitem')).toHaveCount(5)
  const track = marquee.locator('[class*="track"]')
  if (info.project.name === 'e2e-reduced-motion') {
    expect(await track.evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    await expect(marquee.getByRole('button')).toBeHidden()
    return
  }
  const toggle = marquee.getByRole('button', { name: 'Pause announcements' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await toggle.click()
  await expect(marquee.getByRole('button', { name: 'Play announcements' })).toHaveAttribute('aria-pressed', 'true')
  expect(await track.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe('paused')
})

test('marquee loops seamlessly: the two halves are identical in width', async ({ page }) => {
  const rows = page.locator('[class*="track"] > ul')
  await expect(rows).toHaveCount(2)
  const [a, b] = await rows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))
  expect(Math.abs(a! - b!)).toBeLessThan(0.5)
  expect(a!).toBeGreaterThan(await page.evaluate(() => window.innerWidth))
})

test('category preview: five illustrated categories with a selected state', async ({ page }) => {
  const rail = page.getByRole('list', { name: 'Menu categories' })
  const buttons = rail.getByRole('button')
  await expect(buttons).toHaveText(['Cakes', 'Beverages', 'Croissants', 'Cookies', 'Brownies'])
  await expect(buttons.first()).toHaveAttribute('aria-pressed', 'true')
  await rail.scrollIntoViewIfNeeded()
  await buttons.nth(2).click()
  await expect(buttons.nth(2)).toHaveAttribute('aria-pressed', 'true')
  await expect(buttons.first()).toHaveAttribute('aria-pressed', 'false')
  await expect(rail.locator('img')).toHaveCount(5)
})

test('category preview: on phones the next category peeks in and the rail scrolls natively', async ({ page }, info) => {
  test.skip(!info.project.name.match(/360|390|reduced/), 'phone layout only')
  const rail = page.getByRole('list', { name: 'Menu categories' })
  await rail.scrollIntoViewIfNeeded()
  const vw = await page.evaluate(() => window.innerWidth)
  const boxes = await rail.getByRole('button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))
  const partial = boxes.find((b) => b.left < vw && b.right > vw)
  expect(partial, 'a category is cut by the right edge').toBeTruthy()
  expect(vw - partial!.left).toBeGreaterThan(16)
  const scroller = rail.locator('xpath=..')
  expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  // the page itself never scrolls sideways
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(vw)
})

test('no developer placeholder copy is visible', async ({ page }) => {
  await expect(page.getByText(/arrives in Phase/i)).toHaveCount(0)
})
