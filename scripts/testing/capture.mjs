import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const url = process.argv[2] ?? 'http://localhost:4173'
const dir = process.argv[3] ?? 'review/current'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({viewport:{width,height:width === 390 ? 844 : 900}, reducedMotion:'reduce'})
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('response', r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()) })
    await page.route('https://wa.me/**', r => r.abort())
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)
    const click = name => page.getByRole('button',{name,exact:true}).click()
    async function shot(name, target) {
      if (target) await page.locator(target).evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}))
      await page.waitForTimeout(500)
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({path:dir+'/'+name+'-'+width+'.png',animations:'disabled'})
    }
    await shot('home')
    await shot('menu','#menu')
    await click('Open scrapbook')
    await shot('scrapbook')
    await click('Customise this cake')
    await shot('form')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await shot('cakes','#custom-cakes')
    await click('Explore designs')
    await shot('gallery')
    await shot('contact','footer')
    assert.deepEqual(errors,[])
    await page.close()
    console.log('Captured',width)
  }
} finally { await browser.close() }
