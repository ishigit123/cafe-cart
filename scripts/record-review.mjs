#!/usr/bin/env node
// Records short review videos of the homepage (entrance, steam, stamp, marquee, scroll).
//   node scripts/record-review.mjs [baseUrl] [outDir]
import { mkdir, readdir, rename, rm } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:5173'
const outDir = path.resolve(process.argv[3] ?? 'review/phase-2-5')
const runs = [
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'mobile-390x844', width: 390, height: 844, mobile: true },
]

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch()
for (const r of runs) {
  const tmp = path.join(outDir, `.tmp-${r.name}`)
  const context = await browser.newContext({
    viewport: { width: r.width, height: r.height },
    isMobile: !!r.mobile,
    hasTouch: !!r.mobile,
    recordVideo: { dir: tmp, size: { width: r.width, height: r.height } },
  })
  const page = await context.newPage()
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.waitForTimeout(6500) // entrance, underline, signature, stamp, a few steam cycles
  if (!r.mobile) {
    await page.hover('a[href="#menu"]')
    await page.waitForTimeout(1300)
    await page.hover('#main a[href="#custom-cakes"]')
    await page.waitForTimeout(900)
  }
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 140)
    await page.waitForTimeout(160)
  }
  await page.waitForTimeout(2500) // marquee and categories
  await page.getByRole('button', { name: 'Croissants' }).click()
  await page.waitForTimeout(1200)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
  await page.waitForTimeout(1800)
  await context.close()
  const [file] = await readdir(tmp)
  await rename(path.join(tmp, file), path.join(outDir, `recording-${r.name}.webm`))
  await rm(tmp, { recursive: true, force: true })
  console.log('saved', `recording-${r.name}.webm`)
}
await browser.close()
