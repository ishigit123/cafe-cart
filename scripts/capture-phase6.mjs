import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL})
try {
  for (const width of [390,1440]) {
    const page = await browser.newPage({viewport:{width,height:width===390?844:900}})
    await page.route('https://wa.me/**',route=>route.abort())
    const shot = async name => {
      await page.waitForTimeout(500)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true)
      await page.screenshot({path:'review/phase-6/'+name+'-'+width+'.png'})
    }
    await page.goto('http://localhost:5210/')
    await page.evaluate(()=>document.fonts.ready)
    await page.locator('footer').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
    await shot('contact')
    await page.locator('footer button').click()
    await shot('demo')
    await page.goto('http://localhost:5211/?fixture=wa-live')
    await page.getByText('Open scrapbook').click()
    await shot('order')
    await page.getByText('Order on WhatsApp').click()
    await shot('review')
    await page.close()
  }
} finally {await browser.close()}
