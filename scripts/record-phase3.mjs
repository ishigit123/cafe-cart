#!/usr/bin/env node
// Records short walkthroughs (WebM): desktop and phone, plus many products
// when a fixtures URL is given.
//   node scripts/record-phase3.mjs [baseUrl] [outDir] [fixturesUrl]
import { mkdir, rename, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:5190'
const outDir = path.resolve(process.argv[3] ?? 'review/phase-3/video')
await mkdir(outDir, { recursive: true })
const browser = await chromium.launch()

async function record(name, viewport, mobile, script) {
  const tmp = path.join(outDir, `.tmp-${name}`)
  const context = await browser.newContext({
    viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
    recordVideo: { dir: tmp, size: viewport },
  })
  const page = await context.newPage()
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  await page.evaluate(() => document.querySelector('#menu').scrollIntoView({ behavior: 'smooth' }))
  await page.waitForTimeout(1400)
  await script(page)
  await context.close()
  const [file] = await readdir(tmp)
  await rename(path.join(tmp, file), path.join(outDir, `${name}.webm`))
  await rm(tmp, { recursive: true })
}

const cats = (page) => page.getByRole('list', { name: 'Menu categories' })
const next = (page) => page.getByRole('region', { name: /on the shelf/ }).getByRole('button', { name: 'Next' })

await record('desktop-1440', { width: 1440, height: 900 }, false, async (page) => {
  for (let i = 0; i < 3; i++) { await next(page).click(); await page.waitForTimeout(1000) }
  // rapid clicks: the turn continues smoothly
  for (let i = 0; i < 4; i++) { await next(page).click({ delay: 0 }); await page.waitForTimeout(110) }
  await page.waitForTimeout(1100)
  for (const c of ['Beverages', 'Croissants', 'Cookies', 'Brownies']) {
    await cats(page).getByRole('button', { name: c }).click(); await page.waitForTimeout(1300)
  }
  await page.keyboard.press('Tab')
  await page.getByRole('region', { name: /on the shelf/ }).locator('button[data-centre="true"]').focus()
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) { await page.keyboard.press(k); await page.waitForTimeout(800) }
  await page.getByRole('button', { name: /^View all/ }).click(); await page.waitForTimeout(1500)
  await page.locator('#menu ul').last().locator('button').first().click(); await page.waitForTimeout(1400)
  await page.keyboard.press('Escape'); await page.waitForTimeout(700)
  await page.getByRole('button', { name: 'Back to the shelf' }).first().click(); await page.waitForTimeout(1100)
  await page.getByRole('button', { name: 'Open scrapbook' }).click(); await page.waitForTimeout(1600)
  await page.keyboard.press('Escape'); await page.waitForTimeout(900)
})

await record('phone-390', { width: 390, height: 844 }, true, async (page) => {
  const box = await page.getByRole('region', { name: /on the shelf/ }).locator('button[data-centre="true"]').boundingBox()
  const cdp = await page.context().newCDPSession(page)
  const swipe = async (dir) => {
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx + dir * 90, y: cy }] })
    for (let i = 1; i <= 12; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: cx + dir * (90 - i * 15), y: cy }] })
      await page.waitForTimeout(16)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(1000)
  }
  await swipe(1); await swipe(1); await swipe(-1)
  await cats(page).getByRole('button', { name: 'Beverages' }).click(); await page.waitForTimeout(1300)
  await swipe(1)
  await cats(page).getByRole('button', { name: 'Croissants' }).click(); await page.waitForTimeout(1300)
  await page.getByRole('button', { name: 'Open scrapbook' }).click(); await page.waitForTimeout(1600)
  await page.keyboard.press('Escape'); await page.waitForTimeout(800)
})

// many products (fixture build): products waiting at the back turn in from behind
const fixtures = process.argv[4]
if (fixtures) {
  await record('many-products-1440', { width: 1440, height: 900 }, false, async (page) => {
    await page.goto(`${fixtures}/?fixture=many`, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.querySelector('#menu').scrollIntoView({ block: 'start' }))
    await page.waitForTimeout(900)
    for (let i = 0; i < 4; i++) { await next(page).click(); await page.waitForTimeout(950) }
    for (let i = 0; i < 4; i++) { await next(page).click({ delay: 0 }); await page.waitForTimeout(90) }
    await page.waitForTimeout(1200)
    await page.getByRole('button', { name: /^View all/ }).click(); await page.waitForTimeout(1800)
    await page.mouse.wheel(0, 500); await page.waitForTimeout(900)
    await page.getByRole('button', { name: 'Back to the shelf' }).first().click(); await page.waitForTimeout(1200)
  })
}

await browser.close()
console.log('videos in', outDir)
