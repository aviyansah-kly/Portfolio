import {chromium} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:5180}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'reduce'})
p.setDefaultTimeout(15000)
try{
 let release
 const blocked=new Promise(resolve=>{release=resolve})
 await p.route('**/atlas.glb',async r=>{await blocked;await r.abort()})
 await p.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'})
 await p.locator('#poster').waitFor()
 await p.locator('#poster').evaluate(img=>img.decode())
 assert.equal(await p.locator('#stage').getAttribute('data-mode'),'loading')
 await p.locator('#pick').click()
 await p.locator('#sheet [data-group="2"]').click()
 await p.locator('#stage.mapped[data-side="180"]').waitFor()
 release()
 await p.locator('#stage[data-mode="flat"]').waitFor()
 console.log('Poster while GLB is pending, alternate muscle and fallback after asset loss OK')
 const refs=new Set()
 for(const id of [1,2,3,4,5,6,7]){
   await p.locator('#pick').click()
   await p.locator('#sheet [data-group="'+id+'"]').click()
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320))
   for(const row of await p.locator('.move').all()){
     await row.click()
     await p.locator('#sheet img').first().waitFor()
     const check=await p.evaluate(async()=>{
       const all=[...document.querySelectorAll('#sheet img')]
       await Promise.all(all.map(i=>i.decode()))
       const body=document.querySelector('.sheet-body')
       return all.length===2&&all.every(i=>i.alt&&i.naturalWidth===640)&&body.scrollWidth<=body.clientWidth&&document.querySelectorAll('li').length===3&&!!document.querySelector('aside p')&&!!document.querySelector('[data-add]')
     })
     assert(check)
     refs.add(await p.locator('.source').getAttribute('href'))
     await p.keyboard.press('Escape')
     await p.locator('#sheet').waitFor({state:'hidden'})
   }
 }
 assert.equal(refs.size,15)
 console.log('All 15 exercise details, 30 pose images, 15 ACE references at 320 × 568 OK')
 await p.locator('.move').first().click()
 await p.locator('[data-add]').click()
 await p.locator('[data-duration="30"]').click()
 await p.locator('[data-clock="toggle"]').click()
 await p.waitForFunction(()=>document.querySelector('#time').textContent==='00:00',null,{timeout:37000})
 assert.equal(await p.locator('[data-clock="toggle"]').textContent(),'Ulangi')
 console.log('30 s countdown to completion OK')
}finally{await browser.close();server.httpServer.close()}
