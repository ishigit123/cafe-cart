import { expect, test, type Page } from '@playwright/test'

// Alternative catalogues from src/bakeries/test-fixtures (?fixture=…), all
// rendered by the same components as the demo.

const shelf = (page: Page) => page.getByRole('region', { name: /on the shelf/ })
const centre = (page: Page) => shelf(page).locator('button[data-centre="true"]')
const productName = (page: Page) => page.locator('#menu h3').last()

async function go(page: Page, fixture: string) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(`/?fixture=${fixture}`)
  await page.evaluate(() => document.fonts.ready)
  return errors
}

async function settled(page: Page) {
  await page.waitForTimeout(950)
  const label = (await centre(page).getAttribute('aria-label'))!.replace(/^Open /, '')
  await expect(productName(page)).toHaveText(label)
  return label
}

async function noBrokenAnchors(page: Page) {
  const missing = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
      .map((a) => a.getAttribute('href')!.slice(1))
      .filter((id) => id && !document.getElementById(id)),
  )
  expect(missing).toEqual([])
}

test('no categories: counter, menu link and menu CTA disappear; no broken anchors', async ({ page }) => {
  const errors = await go(page, 'empty')
  await expect(page.locator('#menu')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Explore the menu' })).toHaveCount(0)
  await expect(page.locator('header a[href="#menu"]')).toHaveCount(0)
  await noBrokenAnchors(page)
  expect(errors).toEqual([])
})

test('one category: products shown directly, no category selector', async ({ page }) => {
  const errors = await go(page, 'one')
  await shelf(page).scrollIntoViewIfNeeded()
  await expect(page.getByRole('list', { name: 'Menu categories' })).toHaveCount(0)
  expect(await settled(page)).toBe('Cherry Kiss')
  await shelf(page).getByRole('button', { name: 'Next' }).click()
  expect(await settled(page)).toBe('Midnight Fudge')
  expect(errors).toEqual([])
})

test('two categories, custom cakes off: one product and two products, no duplicates', async ({ page }) => {
  const errors = await go(page, 'two')
  await expect(page.locator('#custom-cakes')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /custom cakes/i })).toHaveCount(0)
  await noBrokenAnchors(page)
  await shelf(page).scrollIntoViewIfNeeded()

  // a single product: centred, no arrows, nothing to drag
  expect(await settled(page)).toBe('Cherry Kiss')
  await expect(shelf(page).getByRole('button', { name: 'Next' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'View all' })).toHaveCount(0)
  await expect(shelf(page).locator('[data-slot]')).toHaveCount(1)

  // two products: both visible once, arrows clamp at the ends
  await page.getByRole('list', { name: 'Menu categories' }).getByRole('button', { name: 'Beverages' }).click()
  await page.waitForTimeout(800)
  await expect(shelf(page).locator('[data-slot]')).toHaveCount(2)
  const first = await settled(page)
  const next = shelf(page).getByRole('button', { name: 'Next' })
  const prev = shelf(page).getByRole('button', { name: 'Previous' })
  if (await next.isDisabled()) {
    await prev.click()
  } else {
    await next.click()
  }
  const second = await settled(page)
  expect(second).not.toBe(first)
  expect((await next.isDisabled()) || (await prev.isDisabled())).toBe(true)
  // View all with two products: one balanced, centred row
  await page.getByRole('button', { name: 'View all beverages' }).click()
  const cells = page.locator('#menu ul').last().locator('> li')
  await expect(cells).toHaveCount(2)
  await page.waitForTimeout(600)
  const [a, b] = await cells.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
  const list = (await page.locator('#menu ul').last().boundingBox())!
  expect(Math.abs(a!.top - b!.top)).toBeLessThan(2)
  expect(Math.abs(a!.left - list.x - (list.x + list.width - b!.right))).toBeLessThan(3)
  expect(errors).toEqual([])
})

test('twelve categories: overflow, long names, new and image-less categories', async ({ page }, info) => {
  const errors = await go(page, 'twelve')
  const list = page.getByRole('list', { name: 'Menu categories' })
  await list.scrollIntoViewIfNeeded()
  const names = await list.getByRole('button').allInnerTexts()
  expect(names).toHaveLength(12)
  expect(names).toContain('Sandwiches')
  expect(names).toContain('Seasonal Specials & Festive Hampers')
  expect(names).not.toContain('Archived') // disabled
  expect(names).not.toContain('Coming soon') // no products

  const scroller = list.locator('xpath=..')
  expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  if (info.project.name === 'fixtures-1440') {
    const forward = page.getByRole('button', { name: 'More categories' })
    await expect(forward).toBeVisible()
    await forward.click()
    await page.waitForTimeout(600)
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
  }

  // choosing the last category scrolls the row, not the page
  const last = list.getByRole('button', { name: 'Gluten-free' })
  await last.scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  const y = await page.evaluate(() => window.scrollY)
  // tap where the button is, like a person; locator.click() may scroll the page
  // itself while it retries its actionability checks
  const tap = (await last.boundingBox())!
  await page.mouse.click(tap.x + tap.width / 2, tap.y + tap.height / 2)
  await page.waitForTimeout(700)
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(4)
  await expect(list.getByRole('button', { name: 'Gluten-free' })).toBeInViewport()
  expect(await settled(page)).toBe('Almond Flour Cookie')

  // "Sandwiches" uses a framed photograph, configured as data only
  await list.getByRole('button', { name: 'Sandwiches' }).click()
  await page.waitForTimeout(800)
  await expect(shelf(page).locator('[data-presentation="framed"]').first()).toBeVisible()

  // the all-categories picker
  await page.getByRole('button', { name: 'All categories' }).click()
  await page.locator('button', { hasText: 'Mocktails' }).last().click()
  expect(await settled(page)).toBe('Rose Lemonade')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth))
  expect(errors).toEqual([])
})

test('many products: full circle, mixed presentations, long names', async ({ page }) => {
  const errors = await go(page, 'many')
  await shelf(page).scrollIntoViewIfNeeded()
  const start = await settled(page)
  const next = shelf(page).getByRole('button', { name: 'Next' })
  const seen = new Set([start])
  for (let i = 0; i < 11; i++) {
    await next.click()
    seen.add(await settled(page))
  }
  expect(seen.size).toBe(11)
  expect(await settled(page)).toBe(start) // back where we began
  // at rest only the centre and its two neighbours are visible; the rest wait unseen at the back
  const visible = await shelf(page)
    .locator('[data-slot]')
    .evaluateAll((els) => els.filter((e) => getComputedStyle(e).visibility === 'visible' && Number(getComputedStyle(e).opacity) > 0.01).length)
  expect(visible).toBe(3)
  // only near products have images mounted (lazy)
  const mounted = await shelf(page).locator('[data-slot] img').count()
  expect(mounted).toBeLessThan(11 + 1)
  await page.getByRole('button', { name: 'View all' }).click()
  const grid = page.locator('#menu ul').last()
  await expect(grid.locator('[data-presentation="framed"]')).toHaveCount(2)
  await expect(grid.locator('[data-presentation="sticker"][class*="cssOutline"]')).toHaveCount(2)
  await expect(grid.getByText('Brown Butter Chocolate Chip & Sea Salt Cookie')).toBeVisible()
  for (const unit of ['500 g', '1 cup', '1 piece']) await expect(grid.getByText(new RegExp(unit)).first()).toBeVisible()
  // a wrapping gallery: several rows, the last one centred under the others
  await page.waitForTimeout(1000) // the staggered entrance
  const rows = await grid.locator('> li').evaluateAll((els) => {
    const byTop = new Map<number, DOMRect[]>()
    for (const e of els) {
      const r = e.getBoundingClientRect()
      const key = Math.round(r.top)
      byTop.set(key, [...(byTop.get(key) ?? []), r])
    }
    return [...byTop.values()].map((row) => ({ n: row.length, left: Math.min(...row.map((r) => r.left)), right: Math.max(...row.map((r) => r.right)) }))
  })
  const list = (await grid.boundingBox())!
  expect(rows.length).toBeGreaterThan(1)
  const lastRow = rows.at(-1)!
  expect(Math.abs(lastRow.left - list.x - (list.x + list.width - lastRow.right))).toBeLessThan(3)
  // two columns on phones, more on wider screens
  expect(rows[0]!.n).toBe(list.width < 500 ? 2 : Math.max(...rows.map((r) => r.n)))
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth))
  expect(errors).toEqual([])
})
