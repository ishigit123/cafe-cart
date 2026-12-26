import { expect, test, type Page } from '@playwright/test'

// Phase 3: "At the counter" with the demo catalogue, in every e2e project.

const shelf = (page: Page) => page.getByRole('region', { name: /on the shelf/ })
const centre = (page: Page) => shelf(page).locator('button[data-centre="true"]')
const productName = (page: Page) => page.locator('#menu h3').last()
const categories = (page: Page) => page.getByRole('list', { name: 'Menu categories' })

/** Wait until the stand has settled: one centre product whose label matches the visible name. */
async function settled(page: Page) {
  await expect(centre(page)).toHaveCount(1)
  await page.waitForTimeout(950) // one turn is 700 ms
  const label = (await centre(page).getAttribute('aria-label'))!.replace(/^Open /, '')
  await expect(productName(page)).toHaveText(label)
  return label
}

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  ;(page as unknown as { __errors: string[] }).__errors = errors
  await page.goto('/#menu')
  await page.evaluate(() => document.fonts.ready)
  await shelf(page).scrollIntoViewIfNeeded()
})

test.afterEach(async ({ page }) => {
  expect((page as unknown as { __errors: string[] }).__errors).toEqual([])
})

test('three products on the shelf, centre dominant, with name and price', async ({ page }) => {
  expect(await settled(page)).toBe('Cherry Kiss')
  await expect(page.locator('#menu').getByText(/From\s*₹850/)).toBeVisible()
  // scale and tilt read from each slot's transform (bounding boxes grow when rotated)
  const slots = await shelf(page)
    .locator('[data-slot]')
    .evaluateAll((els) =>
      els
        .filter((e) => getComputedStyle(e).visibility === 'visible' && Number(getComputedStyle(e).opacity) > 0.5)
        .map((e) => {
          const m = new DOMMatrix(getComputedStyle(e).transform)
          return { scale: Math.hypot(m.a, m.b), rotate: (Math.atan2(m.b, m.a) * 180) / Math.PI }
        }),
    )
  expect(slots).toHaveLength(3)
  const [l, c, r] = [...slots].sort((x, y) => x.rotate - y.rotate)
  expect(c!.scale).toBeCloseTo(1, 2)
  for (const side of [l!, r!]) {
    expect(side.scale).toBeGreaterThanOrEqual(0.72)
    expect(side.scale).toBeLessThanOrEqual(0.8)
    expect(Math.abs(side.rotate)).toBeGreaterThanOrEqual(8)
    expect(Math.abs(side.rotate)).toBeLessThanOrEqual(12)
  }
  await expect(page.locator('a[href^="https://wa.me"]')).toHaveCount(0) // no WhatsApp in Phase 3
})

test('arrows turn the stand both ways and wrap around', async ({ page }) => {
  await settled(page)
  const next = shelf(page).getByRole('button', { name: 'Next' })
  const prev = shelf(page).getByRole('button', { name: 'Previous' })
  await next.click()
  expect(await settled(page)).toBe('Midnight Fudge')
  await next.click()
  expect(await settled(page)).toBe('Lemon Cloud')
  await next.click()
  expect(await settled(page)).toBe('Cherry Kiss') // circular
  await prev.click()
  expect(await settled(page)).toBe('Lemon Cloud')
  await expect(shelf(page).locator('[aria-live="polite"]')).toHaveText('Lemon Cloud, 3 of 3')
})

test('clicking a neighbour brings it to the centre; clicking the centre opens it', async ({ page }, info) => {
  await settled(page)
  const neighbour = shelf(page).getByRole('button', { name: 'Show Midnight Fudge' })
  if (/360|390|reduced/.test(info.project.name)) {
    // phones: the neighbour peeks in under the Next arrow, which does the same thing
    await shelf(page).getByRole('button', { name: 'Next' }).click()
  } else {
    await neighbour.click()
  }
  expect(await settled(page)).toBe('Midnight Fudge')
  await centre(page).click()
  const dialog = page.getByRole('dialog', { name: 'Midnight Fudge' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(centre(page)).toBeFocused()
})

test('keyboard: arrow keys inside the carousel', async ({ page }) => {
  await settled(page)
  await centre(page).focus()
  await page.keyboard.press('ArrowRight')
  expect(await settled(page)).toBe('Midnight Fudge')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  expect(await settled(page)).toBe('Lemon Cloud')
  await expect(centre(page)).toBeVisible()
})

test('rapid repeated clicks never leave the stand inconsistent', async ({ page }) => {
  await settled(page)
  const next = shelf(page).getByRole('button', { name: 'Next' })
  for (let i = 0; i < 7; i++) await next.click({ delay: 0 })
  // 7 steps of 3 = one step forwards
  expect(await settled(page)).toBe('Midnight Fudge')
  const visible = await shelf(page)
    .locator('[data-slot]')
    .evaluateAll((els) => els.filter((e) => getComputedStyle(e).visibility === 'visible').length)
  expect(visible).toBe(3)
})

test('mouse drag turns the stand; a short drag springs back; no click after dragging', async ({ page }, info) => {
  test.skip(/360|390|reduced/.test(info.project.name), 'mouse drag on desktop/tablet sizes')
  await settled(page)
  const box = (await centre(page).boundingBox())!
  const y = box.y + box.height * 0.6
  await page.mouse.move(box.x + box.width * 0.7, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.62, y, { steps: 3 })
  await page.mouse.up()
  expect(await settled(page)).toBe('Cherry Kiss') // too short: springs back
  await expect(page.getByRole('dialog')).toHaveCount(0) // and the drag didn't open it
  // about one product spacing (0.76 of a box): one step
  await page.mouse.move(box.x + box.width * 0.75, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.02, y, { steps: 8 })
  await page.mouse.up()
  expect(await settled(page)).toBe('Midnight Fudge')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('touch: horizontal swipe turns the stand, vertical swipe scrolls the page', async ({ page }, info) => {
  test.skip(!/360|390/.test(info.project.name), 'touch phones')
  await settled(page)
  const cdp = await page.context().newCDPSession(page)
  const box = (await centre(page).boundingBox())!
  const touch = async (points: [number, number][]) => {
    const [first, ...rest] = points
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: first![0], y: first![1] }] })
    for (const [x, y] of rest) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
      await page.waitForTimeout(16)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await touch(Array.from({ length: 10 }, (_, i) => [cx + 90 - i * 20, cy] as [number, number]))
  expect(await settled(page)).toBe('Midnight Fudge')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  const before = await page.evaluate(() => window.scrollY)
  await touch(Array.from({ length: 10 }, (_, i) => [cx, cy + 60 - i * 22] as [number, number]))
  await page.waitForTimeout(400)
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 40)
  expect(await settled(page)).toBe('Midnight Fudge') // unchanged by the vertical swipe
})

test('switching categories changes products, tint and remembers the last product', async ({ page }) => {
  await settled(page)
  const band = page.locator('#menu')
  const tint = () => band.evaluate((el) => getComputedStyle(el).getPropertyValue('--counter-tint').trim())
  expect(await tint()).toBe('#FFF6E5')
  await shelf(page).getByRole('button', { name: 'Next' }).click()
  expect(await settled(page)).toBe('Midnight Fudge')

  await categories(page).getByRole('button', { name: 'Beverages' }).click()
  await expect(categories(page).getByRole('button', { name: 'Beverages' })).toHaveAttribute('aria-pressed', 'true')
  expect(await settled(page)).toBe('Iced Latte') // configured default
  expect(await tint()).toBe('#EED9C5')
  await expect(page.locator('#menu').getByText(/₹190/)).toBeVisible()
  await expect(shelf(page).locator('[data-category]')).toHaveCount(1) // old layer gone

  await categories(page).getByRole('button', { name: 'Cakes' }).click()
  expect(await settled(page)).toBe('Midnight Fudge') // remembered
})

test('rapid category switching ends on the last choice with no stale products', async ({ page }) => {
  await settled(page)
  for (const name of ['Beverages', 'Croissants', 'Cookies', 'Brownies', 'Croissants']) {
    await categories(page).getByRole('button', { name }).click({ delay: 0 })
  }
  expect(await settled(page)).toBe('Classic Butter')
  await expect(shelf(page).locator('[data-category]')).toHaveCount(1)
  await expect(shelf(page).locator('[data-category="croissants"]')).toHaveCount(1)
  await expect(page.locator('#menu').getByText(/₹/).first()).toBeVisible()
})

test('View all cakes: a centred gallery, the same detail entry point, and back to the shelf as it was', async ({ page }) => {
  await settled(page)
  const viewAll = page.getByRole('button', { name: 'View all cakes', exact: true })
  await viewAll.scrollIntoViewIfNeeded()
  const y = await page.evaluate(() => window.scrollY)
  await viewAll.click()
  await expect(page.getByRole('heading', { name: 'All Cakes' })).toBeFocused()
  const cells = page.locator('#menu ul').last().locator('> li')
  await expect(cells).toHaveCount(3)
  await page.waitForTimeout(700) // the gallery's staggered entrance
  const boxes = await cells.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect))
  const list = (await page.locator('#menu ul').last().boundingBox())!
  if (page.viewportSize()!.width < 600) {
    // phones: two columns, the third product centred below
    expect(Math.abs(boxes[0]!.top - boxes[1]!.top)).toBeLessThan(2)
    expect(boxes[2]!.top).toBeGreaterThan(boxes[0]!.bottom - 2)
    const mid = boxes[2]!.left + boxes[2]!.width / 2
    expect(Math.abs(mid - (list.x + list.width / 2))).toBeLessThan(3)
  } else {
    // three products: one balanced row, centred
    const tops = boxes.map((b) => b.top)
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(2)
    const left = boxes[0]!.left - list.x
    const right = list.x + list.width - boxes[2]!.right
    expect(Math.abs(left - right)).toBeLessThan(3)
  }
  // every item names the product, its price and its unit
  for (const text of ['Cherry Kiss', /₹850/, /500 g/]) await expect(cells.first().getByText(text).first()).toBeVisible()
  // the item opens the same product detail as the shelf, and focus comes back to it
  const lemon = page.locator('#menu').getByRole('button', { name: /Lemon Cloud/ })
  await lemon.click()
  const dialog = page.getByRole('dialog', { name: 'Lemon Cloud' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Lemon zest, soft sponge and vanilla cream.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()
  await expect(lemon).toBeFocused()
  await expect(lemon).toHaveAttribute('aria-current', 'true')
  // back to the shelf: the chosen product in the centre, the page where it was
  await page.getByRole('button', { name: 'Back to the shelf' }).first().click()
  await expect(viewAll).toBeFocused()
  expect(await settled(page)).toBe('Lemon Cloud')
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(4)
  await expect(categories(page).getByRole('button', { name: 'Cakes' })).toHaveAttribute('aria-pressed', 'true')
})

test('Open scrapbook preview: labelled dialog, Escape, focus and scroll restored', async ({ page }) => {
  await settled(page)
  const open = page.getByRole('button', { name: 'Open scrapbook' })
  await open.scrollIntoViewIfNeeded()
  const y = await page.evaluate(() => window.scrollY)
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Cherry Kiss' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('img')).toHaveCount(4)
  await expect(dialog.getByText(/₹850/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - y)).toBeLessThan(4)
})

test('decorations are decorative, never block taps, and are limited on phones', async ({ page }, info) => {
  await settled(page)
  const deco = shelf(page).locator('[aria-hidden="true"] img[alt=""]')
  expect(await deco.count()).toBeGreaterThan(0)
  const pe = await shelf(page).locator('[aria-hidden="true"]').first().evaluate((el) => getComputedStyle(el).pointerEvents)
  expect(pe).toBe('none')
  const shown = await deco.evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).length)
  if (/360|390|reduced/.test(info.project.name)) expect(shown).toBeLessThanOrEqual(2)
  if (info.project.name === 'e2e-reduced-motion') {
    const anim = await deco.first().evaluate((el) => getComputedStyle(el).animationName)
    expect(anim).toBe('none')
  }
})

test('the shelf never causes horizontal page scrolling', async ({ page }) => {
  await settled(page)
  for (const name of ['Beverages', 'Croissants', 'Cookies', 'Brownies']) {
    await categories(page).getByRole('button', { name }).click()
    await settled(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => window.innerWidth))
  }
})

test('category images come from the art pack; shelf products keep their own cutouts', async ({ page }) => {
  await settled(page)
  const navSrc = await categories(page).locator('img').first().getAttribute('src')
  expect(navSrc).toContain('shared/phase-3/categories/cakes.webp')
  const shelfSrc = await centre(page).locator('img').getAttribute('src')
  expect(shelfSrc).toContain('products/cherry-kiss-sticker.webp')
  await expect(shelf(page).locator('img[src*="shelf/walnut.webp"]')).toHaveCount(1)
})

test('a turn moves every product together round one ring: no gap, no duplicate, the shelf stays still', async ({ page }, info) => {
  test.skip(info.project.name === 'e2e-reduced-motion', 'animated turns only')
  await settled(page)
  const board = shelf(page).locator('img[src*="shelf/walnut.webp"]')
  const before = (await board.boundingBox())!
  // sample every frame of one turn, in the page
  const frames = await shelf(page).evaluate(async (region) => {
    const slots = [...region.querySelectorAll<HTMLElement>('[data-slot]')]
    region.querySelector<HTMLButtonElement>('button[aria-label="Next"]')!.click()
    const out: { t: number; visible: number; centres: number; maxScale: number; xs: number[] }[] = []
    const t0 = performance.now()
    while (performance.now() - t0 < 900) {
      await new Promise((r) => requestAnimationFrame(r))
      const st = slots.map((e) => {
        const cs = getComputedStyle(e)
        const m = new DOMMatrix(cs.transform)
        return { visible: cs.visibility === 'visible' && Number(cs.opacity) > 0.05, scale: Math.hypot(m.a, m.b), x: m.e }
      })
      out.push({
        t: performance.now(),
        visible: st.filter((s) => s.visible).length,
        centres: region.querySelectorAll('[data-centre="true"]').length,
        maxScale: Math.max(...st.map((s) => s.scale)),
        xs: st.map((s) => s.x),
      })
    }
    return { frames: out, box: slots[0]!.offsetWidth }
  })
  expect(frames.frames.length).toBeGreaterThan(4)
  for (const f of frames.frames) {
    expect(f.visible).toBe(3) // the product going round stays on the stand: no empty position
    expect(f.centres).toBe(1) // one interactive centre at every moment
    expect(f.maxScale).toBeGreaterThan(0.88) // something always stands near the front
  }
  // no teleporting: a jump from one side to the other would be ~1.5 boxes in a single frame;
  // allow for the fast pass behind the centre and for frames a busy machine drops
  const fs = frames.frames
  for (let i = 1; i < fs.length; i++) {
    const dt = fs[i]!.t - fs[i - 1]!.t
    const limit = frames.box * (0.35 + (8 * dt) / 700)
    fs[i]!.xs.forEach((x, k) => expect(Math.abs(x - fs[i - 1]!.xs[k]!)).toBeLessThan(limit))
  }
  expect(await settled(page)).toBe('Midnight Fudge')
  expect(await board.boundingBox()).toEqual(before)
})

test('products rest on the shelf on soft contact shadows, strongest at the centre', async ({ page }) => {
  await settled(page)
  const shadows = await shelf(page)
    .locator('[data-shadow]')
    .evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)).sort((a, b) => b - a))
  expect(shadows).toHaveLength(3)
  expect(shadows[0]).toBeGreaterThan(0.95) // centre
  expect(shadows[1]).toBeGreaterThan(0.3)
  expect(shadows[1]).toBeLessThan(shadows[0]!) // sides lighter
  // the centre image stands on its visible base: the transparent margin below it is compensated
  const inset = await centre(page).locator('[data-product-image]').evaluate((el) => getComputedStyle(el).getPropertyValue('--base-inset'))
  expect(inset.trim()).toBe('0.80%')
})

test('ingredients have their own idle motions, and pause while the shelf is offscreen', async ({ page }, info) => {
  await settled(page)
  const motions = await shelf(page).locator('[data-motion]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('data-motion')))])
  expect(motions).toEqual(expect.arrayContaining(['swing', 'float'])) // cherries and vanilla
  await categories(page).getByRole('button', { name: 'Croissants' }).click()
  await settled(page)
  await expect(shelf(page).locator('[data-motion="sway"]').first()).toBeAttached() // wheat
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await expect(shelf(page).locator('[data-motion]').first().locator('xpath=..')).toHaveAttribute('data-paused', 'true')
  if (info.project.name !== 'e2e-reduced-motion') {
    const state = await shelf(page).locator('[data-motion="sway"] > span').first().evaluate((el) => getComputedStyle(el).animationPlayState)
    expect(state).toBe('paused')
  }
  await shelf(page).scrollIntoViewIfNeeded()
  await expect(shelf(page).locator('[data-motion]').first().locator('xpath=..')).not.toHaveAttribute('data-paused')
})

test('reduced motion: a turn lands at once, nothing drifts', async ({ page }, info) => {
  test.skip(info.project.name !== 'e2e-reduced-motion', 'reduced-motion project')
  await settled(page)
  await shelf(page).getByRole('button', { name: 'Next' }).click()
  await page.waitForTimeout(50)
  const scale = await centre(page)
    .locator('xpath=..')
    .evaluate((e) => {
      const m = new DOMMatrix(getComputedStyle(e).transform)
      return Math.hypot(m.a, m.b)
    })
  expect(scale).toBeCloseTo(1, 2)
  const anims = await shelf(page)
    .locator('[data-motion] *')
    .evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName).filter((n) => n !== 'none'))
  expect(anims).toEqual([])
})
