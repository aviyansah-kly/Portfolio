import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {launch} from './browser.mjs'
const srv=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1',port:5196}})
const url=process.env.TEST_URL||srv.resolvedUrls.local[0]
const b=await launch()
const dir=process.env.SHOTS||'qa'
await mkdir(dir,{recursive:true})
try{
 for(const [width,height] of [[320,568],[390,844],[667,375],[1440,900]]){
   const page=await b.newPage({viewport:{width,height},isMobile:width<800,hasTouch:width<800})
   const failures=[]
   page.on('pageerror',e=>failures.push(e.message))
   await page.goto(url)
   await page.waitForSelector('.story.live:not(.boot)',{timeout:60000})
   await page.evaluate(()=>document.fonts.ready)
   const controls=page.locator('.chapters button')
   assert.deepEqual(await page.locator('.chapter-label').allTextContents(),['Drawing','Foundation','Structure','Materials','Home'])
   assert.equal(await page.locator('.consult').innerText(),'Plan your home')
   assert.equal(await page.locator('.inquiry').isVisible(),false)
   assert.equal(await page.getByText('Skip animation',{exact:true}).count(),0)
   assert(await page.evaluate(()=>{
     const r=document.querySelector('.consult').getBoundingClientRect()
     return document.documentElement.scrollWidth<=innerWidth&&
       [...document.querySelectorAll('.chapters button')].every(b=>{
         const q=b.getBoundingClientRect(),label=b.querySelector('.chapter-label').getBoundingClientRect()
         const separate=q.right<=r.left+1||q.bottom<=r.top+1
         return q.height>=44&&q.width>=44&&q.left>=0&&q.right<=innerWidth&&
           q.bottom<=innerHeight&&label.left>=q.left-1&&label.right<=q.right+1&&separate
       })
   }),width+' timeline or button geometry')
   const jump=async i=>{
     if(width<800)await controls.nth(i).tap()
     else await controls.nth(i).click()
     await page.waitForFunction(i=>document.querySelector('.story').dataset.chapter===String(i),i)
     await page.waitForTimeout(500)
   }
   await jump(4)
   await page.screenshot({path:dir+'/Timeline-Home-'+width+'.jpg',quality:93,scale:'css'})
   await jump(1)
   const fills=await controls.evaluateAll(steps=>steps.map(s=>Number(s.style.getPropertyValue('--chapter-fill'))))
   assert(fills[0]>.94&&fills[1]<.05&&fills[4]===0)
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.waitForSelector('.story.static')
   assert.equal(await page.locator('.chapters').isVisible(),false)
   assert.deepEqual(failures,[])
   console.log(width,height,'five targets and labels fit; tap/click, reverse progress and fallback passed')
   await page.close()
 }
}finally{await b.close();srv?.httpServer.close()}
