import {preview} from 'vite'
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'

const server=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1',port:5188}})
const url=process.env.TEST_URL||server.resolvedUrls.local[0]
const browser=await launch()
const errors=[]
async function verify(width,height){
  const mobile=width<760
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'})
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(45000)
  const link=page.locator('.consult')
  const click=async selector=>mobile?page.locator(selector).tap():page.locator(selector).click()
  const fits=async docked=>{
    const rect=await link.boundingBox()
    assert(rect&&rect.height>=44&&rect.x>0&&rect.x+rect.width<=width)
    if(docked)assert(rect.y+rect.height<=(await page.locator('.mast').boundingBox()).height)
    else assert(rect.y>height-124&&rect.y+rect.height<=height)
    for(const selector of (docked?['.mast .brand','.menu-toggle','#menu']:['.skip','.chapters','.drawing'])){
      const box=await page.locator(selector).boundingBox()
      if(box)assert(box.x+box.width<=rect.x||rect.x+rect.width<=box.x||
        box.y+box.height<=rect.y||rect.y+rect.height<=box.y,'CTA overlaps '+selector)
    }
    assert(await link.evaluate(el=>{
      const a=el.querySelector('.consult-arrow')
      return document.documentElement.scrollWidth<=innerWidth&&a.querySelector('svg').clientWidth<=a.clientWidth+1
    }))
  }
  const checkForm=async id=>{
    await page.waitForURL('**/#inquire')
    await page.waitForSelector('.mast.at-form')
    await link.waitFor({state:'hidden'})
    assert.equal(await page.locator('#brief select').inputValue(),String(id))
    await page.waitForTimeout(760)
  }
  try{
    assert.equal((await page.goto(url)).status(),200)
    await page.waitForSelector('.story.live:not(.boot)')
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(1250)
    assert.equal(await page.locator('.brand img').count(),2)
    await page.evaluate(async()=>Promise.all([...document.querySelectorAll('.brand img')].map(img=>img.decode())))
    assert.match(await page.locator('[rel=icon]').getAttribute('href'),/monogram\.svg/)
    await fits(false)
    if(!mobile){
      await link.hover()
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('.consult'),'::before').clipPath.startsWith('circle(145%'))
      await page.mouse.move(1,1)
    }
    await click('.types [data-type="130"]')
    assert.equal(await link.innerText(),'Discuss Type 130')
    if(mobile)await link.tap()
    else {await link.focus();await page.keyboard.press('Enter')}
    await checkForm(130)
    await page.locator('#project').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
    await page.waitForSelector('.mast.lined:not(.at-form) .consult')
    await page.waitForTimeout(950)
    await fits(true)
    await click('.compare [data-type="98"]')
    assert.equal(await link.innerText(),'Discuss Type 98')
    await click('.consult')
    await checkForm(98)
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForSelector('.story.static')
    await click('footer .brand')
    await page.waitForFunction(()=>scrollY===0)
    await fits(false)
    assert.equal(await link.innerText(),'Discuss Type 98')
    console.log(width,'monogram, CTA position, type transfer, inquiry and return link OK')
  }finally{await page.close()}
}
try{
  await verify(1440,900)
  await verify(390,844)
  assert.deepEqual(errors,[])
  console.log('PASS',url)
}finally{
  await browser.close()
  server?.httpServer.close()
}
