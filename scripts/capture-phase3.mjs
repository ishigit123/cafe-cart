#!/usr/bin/env node
// Phase 3 review captures: the counter at each viewport, every category,
// View all, the preview, plus fixture scenarios (12 categories, one category).
//   node scripts/capture-phase3.mjs [baseUrl] [outDir] [fixtureUrl]
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:5173'
const outDir = path.resolve(process.argv[3] ?? 'review/phase-3')
const fixtures = process.argv[4]
const only = process.env.ONLY?.split(',')

const viewports = [
  { name: '360x800', width: 360, height: 800, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
].filter((v) => !only || only.includes(v.name))

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch()
const report = []

async function open(v, url) {
  const context = await browser.newContext({
    viewport: { width: v.width, height: v.height },
    deviceScaleFactor: v.mobile ? 2 : 1,
    isMobile: !!v.mobile,
    hasTouch: !!v.mobile,
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  return { context, page, errors }
}

const toMenu = async (page) => {
  await page.locator('#menu').scrollIntoViewIfNeeded()
  await page.evaluate(() => document.querySelector('#menu').scrollIntoView({ block: 'start', behavior: 'instant' }))
  await page.waitForTimeout(900)
}

const shot = (page, name) => page.screenshot({ path: path.join(outDir, `${name}.png`) })

try {
  for (const v of viewports) {
    const { context, page, errors } = await open(v, base)
    await page.screenshot({ path: path.join(outDir, `home-${v.name}.png`), fullPage: true })
    await toMenu(page)
    await shot(page, `counter-${v.name}`)
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    if (v.name === '1440x900' || v.name === '390x844') {
      const cats = await page.getByRole('list', { name: 'Menu categories' }).getByRole('button').allInnerTexts()
      for (const c of cats) {
        await page.getByRole('list', { name: 'Menu categories' }).getByRole('button', { name: c }).click()
        await page.waitForTimeout(1100)
        await shot(page, `category-${c.toLowerCase()}-${v.name}`)
      }
      await page.getByRole('list', { name: 'Menu categories' }).getByRole('button', { name: cats[0] }).click()
      await page.waitForTimeout(800)
      await page.getByRole('button', { name: 'View all' }).click()
      await page.waitForTimeout(700)
      await page.locator('#menu').evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
      await page.waitForTimeout(300)
      await shot(page, `view-all-${v.name}`)
      await page.getByRole('button', { name: 'Back to the shelf' }).click()
      await page.waitForTimeout(700)
      await page.getByRole('button', { name: 'Open scrapbook' }).click()
      await page.waitForTimeout(700)
      await shot(page, `preview-${v.name}`)
      await page.keyboard.press('Escape')
    }
    report.push({ viewport: v.name, ...metrics, errors: errors.length, firstError: errors[0] })
    await context.close()
  }
  if (fixtures) {
    for (const [fixture, v] of [
      ['twelve', viewports.find((x) => x.name === '1440x900')],
      ['twelve', viewports.find((x) => x.name === '390x844')],
      ['one', viewports.find((x) => x.name === '1440x900')],
      ['one', viewports.find((x) => x.name === '390x844')],
      ['many', viewports.find((x) => x.name === '1440x900')],
    ]) {
      if (!v) continue
      const { context, page, errors } = await open(v, `${fixtures}?fixture=${fixture}`)
      await toMenu(page)
      await shot(page, `fixture-${fixture}-${v.name}`)
      report.push({ viewport: `${fixture} ${v.name}`, errors: errors.length, firstError: errors[0] })
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.table(report)
