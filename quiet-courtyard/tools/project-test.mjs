import {preview} from 'vite'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {launch} from './browser.mjs'
const srv=process.env.TEST_URL?null:await preview({preview:{host:'127.0.0.1',port:5193}})
const url=process.env.TEST_URL||srv.resolvedUrls.local[0]
const b=await launch()
const dir=process.env.SHOTS||'qa'
await mkdir(dir,{recursive:true})
try{
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
   const mobile=width<760
   const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const click=async l=>mobile?l.tap():l.click()
   const check=async id=>{
     assert.equal(await p.locator('.compare [aria-pressed=true]').getAttribute('data-type'),String(id))
     assert.equal(await p.locator('#residence-type').textContent(),'Type '+id)
     assert.equal(await p.locator('[data-image=home] img').getAttribute('src'),'/home-'+id+'.webp')
     assert.equal(await p.locator('[data-image=plan] img').getAttribute('src'),'/plan-'+id+'.webp')
     assert.equal(await p.locator('#brief select').inputValue(),String(id))
   }
   assert.equal((await p.goto(url+'#project')).status(),200)
   await p.evaluate(()=>document.fonts.ready)
   await p.locator('[data-image=home] img').evaluate(img=>img.decode())
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth))
   assert(await p.evaluate(()=>[...document.querySelectorAll('.compare button')].every(button=>{
     const box=button.getBoundingClientRect()
     return box.width>=44 && box.height>=44 && button.scrollWidth<=box.width+1
   })))
   if(width!==320)await p.screenshot({path:dir+'/Project-'+width+'.jpg',quality:94})
   await check(149)
   for(const id of [98,130,149]){
     const choice=p.locator('.compare [data-type="'+id+'"]')
     if(!mobile){await choice.focus();await p.keyboard.press('Enter')}
     else await choice.tap()
     await check(id)
   }
   await click(p.getByRole('button',{name:'Floor plan',exact:true}))
   assert(await p.locator('#plan-view').isVisible())
   assert(!await p.locator('#exterior-view').isVisible())
   await click(p.locator('.compare [data-type="130"]'))
   await check(130)
   assert(await p.locator('#plan-view').isVisible())
   await click(p.getByRole('button',{name:'Enlarge the floor plan of Type 130'}))
   await p.waitForSelector('dialog[open]')
   assert.match(await p.locator('dialog img').getAttribute('src'),/plan-130/)
   await p.keyboard.press('Escape')
   assert.equal(await p.locator('dialog').isVisible(),false)
   assert.equal(await p.locator('[data-image=plan]').evaluate(el=>el===document.activeElement),true)
   await click(p.getByRole('button',{name:'Street view',exact:true}))
   assert(await p.locator('#exterior-view').isVisible())
   await click(p.getByRole('link',{name:'Plan with Type 130'}))
   await p.waitForURL('**/#inquire')
   assert.equal(await p.locator('#brief select').inputValue(),'130')
   await p.locator('[name=site]').fill('Malang')
   await p.locator('[name=scope]').fill('A quiet home')
   await p.locator('[name=story]').fill('Lunch outdoors')
   await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}))
   await click(p.getByRole('button',{name:'Copy my project details'}))
   assert.match(await p.locator('.manual').inputValue(),/Type 130/)
   assert.match(await p.locator('.status').innerText(),/copy your project details/)
   assert.deepEqual(errors,[])
   console.log(width,'house comparison, gallery, enlargement, focus, form and copy passed')
   await p.close()
 }
}finally{await b.close();srv?.httpServer.close()}
