import { chromium } from 'playwright'
const browser = await chromium.launch({channel: process.env.PLAYWRIGHT_CHANNEL})
try {
  for(const [width,height] of [[390,844],[1440,900],[360,800],[768,1024]]) {
    const page = await browser.newPage({viewport:{width,height},reducedMotion:width===360?'reduce':'no-preference'})
    await page.goto('http://localhost:5190/')
    await page.evaluate(()=>document.fonts.ready)
    const open = page.getByRole('button',{name:'Open scrapbook'})
    const shot = async name=>{
      await page.waitForTimeout(550)
      await page.mouse.move(1,1)
      await page.screenshot({path:'review/phase-4/'+name+'-'+width+'.png'})
    }
    await open.click()
    await shot('cake')
    if(width===390 || width===1440) {
      await page.getByText('Review enquiry',{exact:true}).click()
      await shot('review')
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await page.getByRole('button',{name:'Beverages',exact:true}).first().click()
      await page.waitForTimeout(700)
      await open.click()
      await shot('latte')
      await page.locator('[data-print="1"]').click()
      await shot('zoom')
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await page.goto('http://localhost:5191/?fixture=album')
      await open.click()
      for (const n of [1,2,3,4,6,0]) {
        if (n !== 4) await shot('album-'+n)
        await page.getByRole('dialog').getByRole('button',{name:'Next',exact:true}).click()
      }
    }
    await page.close()
  }
} finally { await browser.close() }
