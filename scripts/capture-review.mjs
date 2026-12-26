#!/usr/bin/env node
// Captures review screenshots of a running dev/preview server.
//   node scripts/capture-review.mjs [baseUrl] [outDir]
// Defaults: http://localhost:5173  review/phase-2

import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:5173'
const outDir = path.resolve(process.argv[3] ?? 'review/phase-2')

const viewports = [
  { name: '360x800', width: 360, height: 800, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
]

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch()
const report = []
try {
  for (const v of viewports) {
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
    await page.goto(base, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    // let the entrance finish and catch the steam mid-rise
    await page.waitForTimeout(1900)
    const file = path.join(outDir, `hero-${v.name}.png`)
    await page.screenshot({ path: file })
    await page.screenshot({ path: path.join(outDir, `page-${v.name}.png`), fullPage: true })
    const metrics = await page.evaluate(() => {
      const r = (sel) => document.querySelector(sel)?.getBoundingClientRect()
      const cta = r('#main a[href="#menu"]')
      const h1 = r('#hero-title')
      const img = r('#main figure img')
      return {
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        ctaBottom: cta && Math.round(cta.bottom),
        h1Font: getComputedStyle(document.querySelector('#hero-title')).fontSize,
        h1Height: h1 && Math.round(h1.height),
        imgWidth: img && Math.round(img.width),
        imgBottom: img && Math.round(img.bottom),
        marqueeTop: r('section[aria-label] [aria-hidden] ul') && Math.round(r('section[aria-label] [aria-hidden] ul').top),
        menuTitleTop: r('#menu-title') && Math.round(r('#menu-title').top),
        headerBottom: r('header') && Math.round(r('header').bottom),
        imgTop: img && Math.round(img.top),
      }
    })
    report.push({ viewport: v.name, ...metrics, errors })
    await context.close()
  }
  // reduced-motion + open mobile nav, for review
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage()
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: path.join(outDir, 'hero-390x844-reduced-motion.png') })
  await page.getByRole('button', { name: /navigation/i }).click()
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(outDir, 'nav-open-390x844.png') })
  await ctx.close()
} finally {
  await browser.close()
}
console.table(report.map(({ errors, ...r }) => ({ ...r, errors: errors.length })))
for (const r of report) for (const e of r.errors) console.error(`${r.viewport}: ${e}`)
