import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {launch} from './browser.mjs'

const server=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1',port:5179}})
const url=process.env.TEST_URL||server.resolvedUrls.local[0]
const browser=await launch()
const folder=process.env.SHOTS||'qa'
await mkdir(folder,{recursive:true})
const labels=['Drawing','Foundation','Structure','Materials','Home']
const errors=[]
const log=(...items)=>console.log(new Date().toISOString().slice(11,19),...items)
async function open(width,mode='normal'){
  const context=await browser.newContext({
    viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,
    deviceScaleFactor:width===390?2:1,reducedMotion:mode==='reduced'?'reduce':'no-preference'
  })
  const p=await context.newPage()
  p.setDefaultTimeout(60000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push(r.url())})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  if(mode==='nogl')await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...a){return kind.startsWith('webgl')?null:original.call(this,kind,...a)}
  })
  const res=await p.goto(url,{waitUntil:'domcontentloaded'})
  assert.equal(res.status(),200)
  assert.equal(new URL(p.url()).origin,new URL(url).origin)
  assert.match(await p.title(),/Maison Veyra/)
  const live=mode==='normal'
  await p.waitForSelector(live?'.story.live:not(.boot)':'.story.static')
  await p.evaluate(()=>document.fonts.ready)
  assert(await p.evaluate(()=>document.fonts.check('60px "Cinzel"') && document.fonts.check('60px "Inter Tight"') && document.documentElement.scrollWidth<=window.innerWidth))
  log(width,mode,res.status(),await p.title())
  return p
}
async function go(p,n){
  await p.evaluate(i=>{
    const distance=document.querySelector('.story').offsetHeight-document.querySelector('.stage').offsetHeight
    window.scrollTo({top:distance*i/4.76,behavior:'instant'})
  },n)
  await settled(p,n)
}
async function settled(p,n){
  await p.waitForSelector('.story[data-chapter="'+Math.floor(n)+'"]')
  await p.waitForFunction(i=>{
    const d=document.querySelector('.story').offsetHeight-document.querySelector('.stage').offsetHeight
    return Math.abs(scrollY/d*4.76-i)<.06
  },n)
  await p.waitForTimeout(540)
  assert.match(await p.locator('[aria-current="step"]').textContent(),new RegExp(labels[Math.floor(n)]))
}
async function form(p,manual=false){
  await p.locator('.talk').click()
  await p.waitForURL('**/#inquire')
  assert.equal(await p.locator('#brief').evaluate(f=>f.checkValidity()),false)
  await p.locator('[name=site]').fill('Malang')
  await p.locator('[name=scope]').fill('A garden room')
  await p.locator('textarea[name=story]').fill('Shade for long lunches')
  if(manual)await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
  else await p.context().grantPermissions(['clipboard-read','clipboard-write'])
  const outgoing=[]
  p.on('request',r=>{if(r.method()!=='GET')outgoing.push(r.url())})
  await p.getByRole('button',{name:'Copy my project details'}).click()
  await p.waitForFunction(()=>document.querySelector('.status').textContent.length>0)
  const copied=manual?await p.locator('.manual').inputValue():await p.evaluate(()=>navigator.clipboard.readText())
  assert.match(copied,/Maison Veyra Type 130/)
  assert.match(copied,/Site\nMalang\n\nProject\nA garden room\n\nLife at home\nShade for long lunches/)
  assert.equal(await p.locator('.manual').isVisible(),manual)
  assert.equal(outgoing.length,0)
  log('Form validation and',manual?'manual copy':'clipboard readback','OK, no submission')
}
async function walkthrough(width){
  const p=await open(width)
  await p.waitForTimeout(2300)
  for(const [i,label] of labels.entries()){
    if(i)await go(p,i)
    const box=await p.locator('.drawing').boundingBox()
    assert(box.x>=-1&&box.x+box.width<=width+1)
    if(width===390){
      const heading=await p.locator('h1').boundingBox()
      assert(heading.y+heading.height<box.y)
      assert(await p.evaluate(()=>document.querySelector('.drawing canvas').width<=document.querySelector('.drawing').clientWidth*1.5+1))
    }
    await p.screenshot({path:folder+'/Maison Veyra-'+label+'-'+width+'.jpg',quality:95,scale:'css'})
    log(width,label,'OK')
  }
  for(const type of [98,130,149]){
    await p.locator('.types [data-type="'+type+'"]').click()
    await p.waitForTimeout(430)
    assert.equal(await p.locator('#brief select').inputValue(),String(type))
    assert.equal(await p.locator('[data-image=home] img').getAttribute('src'),'/home-'+type+'.webp')
    assert.equal(await p.locator('.compare [aria-pressed=true]').getAttribute('data-type'),String(type))
    assert.equal(await p.locator('.types [aria-pressed=true]').getAttribute('data-type'),String(type))
    assert.equal(await p.locator('.story.live').count(),1)
    if(type!==149)await p.screenshot({path:folder+'/Maison Veyra-Home-'+type+'-'+width+'.jpg',quality:94,scale:'css'})
  }
  log(width,'all three type selectors and images OK')
  await go(p,2);await go(p,0)
  log(width,'reverse scroll OK')
  if(width===1440){
    await p.locator('.chapters button').first().focus()
    await p.keyboard.press('ArrowRight');await settled(p,1)
    await p.keyboard.press('ArrowLeft');await settled(p,0)
    await p.locator('.chapters button').nth(2).focus();await p.keyboard.press('Enter');await settled(p,2)
    await p.keyboard.press('End');await settled(p,4.15)
    await p.keyboard.press('Home');await settled(p,0)
    log('Keyboard navigation OK')
  }else{
    await p.locator('.chapters button').nth(2).tap();await settled(p,2)
    await p.locator('.menu-toggle').tap()
    assert(await p.locator('#menu').isVisible())
    await p.keyboard.press('Escape')
    assert(!(await p.locator('#menu').isVisible()))
    log('Chapter tap, menu, Escape OK')
  }
  assert.equal(await p.getByText('Skip animation',{exact:true}).count(),0)
  if(width===390)await p.locator('.menu-toggle').tap()
  await p.locator('#menu [href="#project"]').click()
  await p.waitForURL('**/#project')
  assert((await p.locator('#project').boundingBox()).y<120)
  await p.locator('.compare [data-type="130"]').click()
  assert.equal(await p.locator('#brief select').inputValue(),'130')
  await p.getByRole('button',{name:'Floor plan',exact:true}).click()
  await p.locator('[data-image=plan]').click()
  assert.match(await p.locator('dialog img').getAttribute('src'),/plan-130.webp/)
  await p.waitForSelector('dialog[open]')
  await p.keyboard.press('Escape')
  assert(!(await p.locator('dialog').isVisible()))
  await p.locator('summary').nth(1).click()
  assert(await p.locator('details').nth(1).evaluate(d=>d.open))
  await form(p,width===390)
  log('Direct project navigation, drawing enlargement and process OK')
  await p.context().close()
}
async function fallback(width,mode){
  const p=await open(width,mode)
  assert(await p.locator('.poster').isVisible())
  assert(!(await p.locator('.drawing canvas').isVisible()))
  await p.locator('.poster').evaluate(img=>img.decode())
  await p.locator('.types [data-type="98"]').click()
  assert.equal(await p.locator('.poster').getAttribute('src'),'/plan-98.webp')
  await p.locator('.poster').evaluate(img=>img.decode())
  await p.locator('[data-image=home]').scrollIntoViewIfNeeded()
  await p.locator('[data-image=home] img').evaluate(img=>img.decode())
  await p.getByRole('button',{name:'Floor plan',exact:true}).click()
  await p.locator('[data-image=plan] img').evaluate(img=>img.decode())
  assert(await p.evaluate(()=>[...document.querySelectorAll('figure img')].every(img=>img.naturalWidth>1000)))
  log(mode,'static plan and home OK')
  await p.context().close()
}
try{
  const tasks=process.argv.slice(2)
  if(!tasks.length||tasks.includes('desktop'))await walkthrough(1440)
  if(!tasks.length||tasks.includes('mobile'))await walkthrough(390)
  if(!tasks.length||tasks.includes('fallback')){
    await fallback(390,'reduced');await fallback(1440,'nogl')
  }
  assert.deepEqual(errors,[])
  log('PASS',url)
}finally{
  await browser.close()
  server?.httpServer.close()
}
