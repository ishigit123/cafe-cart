import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
const dir='review/phase-5'
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL})
const main = process.env.E2E_PORT || '5200'
const fixtures = process.env.E2E_FIXTURES_PORT || '5201'

async function record(page,width) {
  const session = await page.context().newCDPSession(page)
  const encoder = spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','8','-i','pipe:0','-an','-pix_fmt','yuv420p','-preset','veryfast','-threads','1','-movflags','faststart',dir+'/walkthrough-'+width+'.mp4'],{stdio:['pipe','inherit','inherit']})
  const done = new Promise(resolve=>encoder.on('exit',resolve))
  let frame
  session.on('Page.screencastFrame',event=>{
    frame=Buffer.from(event.data,'base64')
    session.send('Page.screencastFrameAck',{sessionId:event.sessionId}).catch(()=>{})
  })
  await session.send('Page.startScreencast',{format:'jpeg',quality:82})
  const clock=setInterval(()=>{if(frame && !encoder.stdin.writableNeedDrain) encoder.stdin.write(frame)},125)
  return async()=>{
    clearInterval(clock)
    await session.send('Page.stopScreencast')
    encoder.stdin.end()
    assert.equal(await done,0)
  }
}
try {
  for (const [width,height] of [[390,844],[1440,900],[360,800],[768,1024],[1024,768],[1920,1080]]) {
    const page=await browser.newPage({viewport:{width,height},reducedMotion:width===360?'reduce':'no-preference'})
    page.setDefaultTimeout(12000)
    page.on('pageerror',e=>console.error(e))
    const shot=async name=>{
      await page.waitForTimeout(650)
      await page.screenshot({path:dir+'/'+name+'-'+width+'.png'})
    }
    const click=name=>page.getByRole('button',{name,exact:true}).click()
    await page.goto('http://localhost:'+main+'/')
    await page.evaluate(()=>document.fonts.ready)
    const land=()=>page.locator('#custom-cakes').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await land()
    const stop=[390,1440].includes(width) ? await record(page,width):null
    await shot('landing')
    await click('Explore designs')
    await shot('gallery')
    await page.locator('#custom-cakes > div').nth(1).screenshot({path:dir+'/full-gallery-'+width+'.png'})
    await page.locator('#custom-cakes article button').first().click()
    await shot('preview')
    await page.keyboard.press('Escape')
    await page.getByRole('button',{name:'Request this design'}).first().click()
    await shot('selected')
    await click('Continue')
    await shot('validation')
    await click('Birthday')
    const date=page.locator('input[type=date]')
    await date.fill(await date.getAttribute('min'))
    await click('Delivery')
    await page.getByLabel('Delivery locality').fill('Sector 62')
    await shot('step-1')
    await click('Continue')
    await click('Chocolate')
    await click('1 kg')
    await click('Eggless')
    await shot('step-2')
    await click('Continue')
    await page.getByLabel('Message on cake').fill('Happy birthday, Tara!')
    await page.getByLabel('Preferred colours').fill('Lavender and ivory')
    await page.getByLabel('What would you like to change?').fill('Could we add lavender bows & pearls?')
    await shot('step-3')
    await page.getByLabel('Demo message preview').evaluate(el=>el.scrollIntoView({block:'center'}))
    await shot('message')
    if(stop) await stop()
    await page.goto('http://localhost:'+fixtures+'/?fixture=no-designs')
    await land()
    await shot('empty')
    await page.close()
    console.log('Captured',width)
  }
} finally {await browser.close()}
