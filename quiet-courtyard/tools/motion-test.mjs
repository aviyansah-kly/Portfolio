import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'

const site=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1',port:5177}})
const root=process.env.TEST_URL||site.resolvedUrls.local[0]
const out=process.env.SHOTS||'qa'
await mkdir(out,{recursive:true})
const browser=await launch()
const errors=[]
async function check(width){
  const mobile=width===390
  const p=await browser.newPage({viewport:{width,height:mobile?844:900},reducedMotion:'no-preference',isMobile:mobile,hasTouch:mobile})
  p.setDefaultTimeout(75000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  await p.addInitScript(()=>{
    window.entries=[]
    const original=Element.prototype.animate
    Element.prototype.animate=function(...args){
      window.entries.push([this.closest('section')?.id||'top',this.tagName,...this.classList])
      return original.apply(this,args)
    }
  })
  const res=await p.goto(root,{waitUntil:'domcontentloaded'})
  assert.equal(res.status(),200)
  await p.waitForSelector('.story.live:not(.boot)')
  await p.waitForTimeout(2200)
  const click=async sel=>mobile?p.locator(sel).tap():p.locator(sel).click()
  async function settle(){
    // Wait for the browser's actual transition time, including slower CPU rendering.
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    await p.waitForFunction(()=>!document.getAnimations().some(a=>
      a.timeline===document.timeline&&a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime)))
  }
  const go=async id=>{
    if(id!=='inquire'&&mobile)await click('.menu-toggle')
    await click(id==='inquire'?'.mast .consult':'#menu [href="#'+id+'"]')
    await p.waitForURL('**/#'+id)
    await p.mouse.move(2,1)
    await p.waitForTimeout(id==='studio'?1850:1200)
    await settle()
    const y=(await p.locator('#'+id).boundingBox()).y
    const header=(await p.locator('.mast').boundingBox()).height
    assert(Math.abs(y-header)<3,'section offset '+id+' '+y+'/'+header)
    const name=id[0].toUpperCase()+id.slice(1)
    if(id==='studio')await p.locator('.view img').evaluate(el=>el.decode())
    if(['inquire','process'].includes(id)){
      const c=p.locator('#'+id+' .object canvas')
      await c.waitFor({state:'visible'})
      assert(await c.evaluate(el=>el.width>110&&el.height>80))
    }
    await p.screenshot({path:out+'/Maison Veyra-'+name+'-'+width+'.jpg',quality:95})
    console.log(width,name,'navigation and framing OK')
  }
  async function hover(sel){
    const button=p.locator(sel)
    await button.scrollIntoViewIfNeeded()
    await button.hover()
    const info=await (await p.waitForFunction(sel=>{
      const el=document.querySelector(sel)
      const clip=getComputedStyle(el,'::before').clipPath
      if(!el.matches(':hover')||!clip.startsWith('circle(153% at '))return false
      return [clip,el.style.getPropertyValue('--from-x'),getComputedStyle(el).color]
    },sel)).jsonValue()
    console.log(width,sel,'hover',info)
    assert(info[0].startsWith('circle(153%')&&info[1].endsWith('px'))
    assert.equal(info[2],'rgb(18, 53, 44)')
    await p.mouse.move(2,1)
  }
  if(!mobile)await hover('.inquiry')
  await go('project')
  await p.locator('.spread').evaluate(el=>el.scrollIntoView({block:'center'}))
  await p.waitForTimeout(1300)
  await settle()
  await p.screenshot({path:out+'/Maison Veyra-Spread-'+width+'.jpg',quality:95})
  await go('process')
  await click('.sequence summary >> nth=2')
  await p.waitForTimeout(700)
  assert(await p.locator('details').nth(2).evaluate(el=>el.open))
  await go('studio')
  await p.locator('.view img').evaluate(el=>el.decode())
  await click('.view')
  await p.waitForSelector('dialog[open]')
  assert.match(await p.locator('dialog img').getAttribute('src'),/studio-veyra.webp/)
  await click('dialog .ring')
  assert(!await p.locator('dialog').isVisible())
  await go('inquire')
  if(!mobile)await hover('.copy')
  const records=await p.evaluate(()=>window.entries)
  for(const id of ['project','process','studio','inquire'])assert(records.some(e=>e[0]===id&&e[1]==='H2'),id+' title')
  assert(records.some(e=>e.includes('view'))&&records.some(e=>e.includes('FIGURE')))
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForSelector('.story.static')
  assert(!await p.locator('#inquire .object').isVisible())
  await p.evaluate(()=>window.entries.length=0)
  await p.locator('#studio').evaluate(el=>el.scrollIntoView())
  await p.waitForTimeout(280)
  assert.equal(await p.evaluate(()=>window.entries.length),0)
  const top=async()=>Math.round((await p.locator('#studio').boundingBox()).y)
  const before=await top()
  await p.emulateMedia({reducedMotion:'no-preference'})
  await p.waitForSelector('.story.live')
  await p.waitForTimeout(450)
  const after=await top()
  assert(Math.abs(after-before)<4,'position restored on enabling motion '+before+' -> '+after)
  await p.locator('#inquire').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
  await p.waitForSelector('#inquire .object canvas')
  await p.waitForTimeout(430)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForSelector('.story.static')
  assert(!await p.locator('#inquire .object').isVisible())
  console.log(width,'gallery, studio zoom, section reveals and live motion preference changes OK')
  await p.close()
}
try{
  for(const width of [1440,390])await check(width)
  assert.deepEqual(errors,[])
  console.log('PASS',root)
}finally{
  await browser.close()
  site?.httpServer.close()
}
