#!/usr/bin/env node
// Phase 3.5 review captures: the counter at every viewport, frame-by-frame
// turns (a frozen clock, so frames are exact), every category, View all
// with three and with many products, rapid navigation, reduced motion and
// every test fixture.
//   node scripts/capture-phase35.mjs [baseUrl] [fixturesUrl] [outDir]
// Serve both builds first: node scripts/test-servers.mjs (5190 and 5191).
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:5190'
const fixtures = process.argv[3] ?? 'http://localhost:5191'
const outDir = path.resolve(process.argv[4] ?? 'review/phase-3.5')
const only = process.env.ONLY?.split(',')

const VIEWPORTS = [
  { name: '360x800', width: 360, height: 800, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
]
const vp = (name) => VIEWPORTS.find((v) => v.name === name)

await mkdir(path.join(outDir, 'frames'), { recursive: true })
const browser = await chromium.launch()
const report = []

async function open(v, url, { clock = false, reduced = false } = {}) {
  const context = await browser.newContext({
    viewport: { width: v.width, height: v.height },
    deviceScaleFactor: v.mobile ? 2 : 1,
    isMobile: !!v.mobile,
    hasTouch: !!v.mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  if (clock) await page.clock.install()
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  return { context, page, errors }
}

async function toMenu(page, clock = false) {
  await page.evaluate(() => document.querySelector('#menu')?.scrollIntoView({ block: 'start', behavior: 'instant' }))
  if (clock) await page.clock.runFor(1500)
  await page.waitForTimeout(900)
}

const shot = (page, name) => page.screenshot({ path: path.join(outDir, `${name}.png`) })
const shelf = (page) => page.getByRole('region', { name: /on the shelf/ })
const cats = (page) => page.getByRole('list', { name: 'Menu categories' })

async function sheet(name, files) {
  const metas = await Promise.all(files.map((f) => sharp(f).metadata()))
  const w = Math.max(...metas.map((m) => m.width))
  const h = metas[0].height
  await sharp({ create: { width: w, height: h * files.length, channels: 3, background: '#fff8e9' } })
    .composite(files.map((f, i) => ({ input: f, top: i * h, left: 0 })))
    .png()
    .toFile(path.join(outDir, `${name}.png`))
}

/** Frozen-clock frames of one action on the shelf. */
async function frames(page, name, act, times) {
  await page.clock.pauseAt(new Date(Date.now() + 60_000))
  await page.clock.runFor(50)
  await act()
  const files = []
  let t = 0
  for (const ms of times) {
    await page.clock.runFor(ms - t)
    t = ms
    await page.waitForTimeout(150)
    const file = path.join(outDir, 'frames', `${name}-${String(ms).padStart(3, '0')}ms.png`)
    await shelf(page).screenshot({ path: file })
    files.push(file)
  }
  await sheet(`${name}-sequence`, files)
}

const metrics = (page) =>
  page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth }))

try {
  // 1. the counter at every viewport, plus View all (three cakes)
  for (const v of VIEWPORTS.filter((x) => !only || only.includes(x.name))) {
    const { context, page, errors } = await open(v, base)
    await toMenu(page)
    await shot(page, `counter-${v.name}`)
    const m = await metrics(page)
    await page.getByRole('button', { name: 'View all cakes' }).click()
    await page.waitForTimeout(900)
    await page.locator('#menu').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
    await page.waitForTimeout(200)
    await shot(page, `view-all-three-${v.name}`)
    report.push({ shot: `counter + view all ${v.name}`, overflow: m.overflow, errors: errors.length, first: errors[0] })
    await context.close()
  }

  // 2. turns, frame by frame (desktop and phone)
  for (const name of ['1440x900', '390x844']) {
    const { context, page, errors } = await open(vp(name), base, { clock: true })
    await toMenu(page, true)
    await frames(page, `turn-${name}`, () => shelf(page).getByRole('button', { name: 'Next' }).click(), [0, 120, 240, 360, 480, 600, 720])
    report.push({ shot: `turn ${name}`, errors: errors.length, first: errors[0] })
    await context.close()
  }

  // 3. rapid navigation: five quick steps, caught mid-turn and settled
  {
    const { context, page, errors } = await open(vp('1440x900'), base, { clock: true })
    await toMenu(page, true)
    await frames(
      page,
      'rapid-1440x900',
      async () => {
        for (let i = 0; i < 5; i++) {
          await shelf(page).getByRole('button', { name: 'Next' }).click()
          await page.clock.runFor(70)
        }
      },
      [0, 150, 300, 900],
    )
    report.push({ shot: 'rapid', errors: errors.length, first: errors[0] })
    await context.close()
  }

  // 4. every category after a change (the transition itself is in the walkthrough videos:
  // full-section screenshots are slower than the 0.5 s change, so they cannot catch it)
  {
    const { context, page, errors } = await open(vp('1440x900'), base)
    await toMenu(page)
    for (const c of ['Beverages', 'Croissants', 'Cookies', 'Brownies']) {
      await cats(page).getByRole('button', { name: c }).click()
      await page.waitForTimeout(1200)
      await shot(page, `category-${c.toLowerCase()}-1440x900`)
    }
    report.push({ shot: 'categories', errors: errors.length, first: errors[0] })
    await context.close()
  }

  // 5. reduced motion: the turn lands at once
  {
    const { context, page, errors } = await open(vp('1440x900'), base, { reduced: true })
    await toMenu(page)
    await shelf(page).getByRole('button', { name: 'Next' }).click()
    await page.waitForTimeout(60)
    await shot(page, 'reduced-motion-after-next-60ms-1440x900')
    report.push({ shot: 'reduced motion', errors: errors.length, first: errors[0] })
    await context.close()
  }

  // 6. fixtures: empty, one, two, twelve, many
  for (const [fixture, names] of [
    ['empty', ['1440x900', '390x844']],
    ['one', ['1440x900', '390x844']],
    ['two', ['1440x900', '390x844']],
    ['twelve', ['1440x900', '768x1024', '390x844']],
    ['many', ['1440x900', '1024x768', '390x844', '360x800']],
  ]) {
    for (const name of names) {
      const { context, page, errors } = await open(vp(name), `${fixtures}/?fixture=${fixture}`)
      await toMenu(page)
      await shot(page, `fixture-${fixture}-${name}`)
      const m = await metrics(page)
      if (fixture === 'many') {
        await page.getByRole('button', { name: /^View all/ }).click()
        await page.waitForTimeout(1200)
        await page.locator('#menu').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
        await page.waitForTimeout(200)
        await page.screenshot({ path: path.join(outDir, `view-all-many-${name}.png`), fullPage: false })
        await page.locator('#menu').screenshot({ path: path.join(outDir, `view-all-many-${name}-full.png`) })
      }
      if (fixture === 'two') {
        await cats(page).getByRole('button', { name: 'Beverages' }).click()
        await page.waitForTimeout(1000)
        await shot(page, `fixture-two-beverages-${name}`)
        await page.getByRole('button', { name: /^View all/ }).click()
        await page.waitForTimeout(900)
        await page.locator('#menu').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
        await shot(page, `view-all-two-${name}`)
      }
      report.push({ shot: `fixture ${fixture} ${name}`, overflow: m.overflow, errors: errors.length, first: errors[0] })
      await context.close()
    }
  }

  // 7. many products: a turn with products waiting at the back
  {
    const { context, page, errors } = await open(vp('1440x900'), `${fixtures}/?fixture=many`, { clock: true })
    await toMenu(page, true)
    await frames(page, 'turn-many-1440x900', () => shelf(page).getByRole('button', { name: 'Next' }).click(), [0, 175, 350, 525, 720])
    report.push({ shot: 'turn many', errors: errors.length, first: errors[0] })
    await context.close()
  }
} finally {
  await browser.close()
}
console.table(report)
