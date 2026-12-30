import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=process.env.URL_TEST
if(!url)throw Error('Set URL_TEST to the deployed origin')
const dir='.work/live'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_PATH,
 proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,
 args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
})
const errors=[],sizes=[]
try {
 for (const [width,height] of [[1440,900],[390,844],[320,650]]) {
   const p=await browser.newPage({viewport:{width,height},isMobile:width<800,hasTouch:width<800,deviceScaleFactor:width<800?2:1})
   p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
   p.on('pageerror',e=>errors.push(e.message))
   p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push([r.url(),r.failure().errorText])})
   await p.goto(url,{waitUntil:'networkidle',timeout:80000})
   await p.waitForSelector('#stage[data-mode=ready]',{timeout:15000})
   await p.evaluate(()=>document.fonts.ready)
   const info=await p.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].map(a=>({url:a.name,body:a.encodedBodySize,decoded:a.decodedBodySize,transfer:a.transferSize})))
   assert(info.every(a=>a.url.startsWith(url)))
   assert(info.some(a=>a.url.endsWith('/atlas.glb')&&a.decoded>0))
   const body=info.reduce((t,i)=>t+i.body,0),transfer=info.reduce((t,i)=>t+i.transfer,0)
   console.log(width,body,transfer,'WebGL, no external requests')
   sizes.push({width,body,transfer,info})
   const $=s=>p.locator(s)
   const shot=async name=>{await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));await p.screenshot({path:dir+'/'+name+'-'+width+'.png',fullPage:true})}
   await shot('Ruang-Latih')
   const b=await $('#stage').boundingBox()
   const click=async(x,y)=>width<800?p.touchscreen.tap(x,y):p.mouse.click(x,y)
   await click(b.x+b.width/2+b.height*.42/18,b.y+b.height*(.5-2.8/18))
   assert.equal(await $('h1').textContent(),'Perut')
   await $('[data-side="180"]').click()
   await p.waitForSelector('#stage[data-side="180"]')
   await p.mouse.move(10,10)
   await p.waitForTimeout(650)
   assert.equal(await $('h1').textContent(),'Punggung')
   if(width===1440)await shot('Punggung')
   await click(b.x+b.width/2+b.height*.77/18,b.y+b.height*(.5-.7/18))
   assert.equal(await $('h1').textContent(),'Bokong')
   await $('[data-side="0"]').click()
   await p.waitForSelector('#stage[data-side="0"]')
   await p.waitForTimeout(600)
   assert.equal(await $('h1').textContent(),'Dada')
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
   console.log(width,'live mesh taps, back and front, no lateral overflow OK')
   await p.close()
 }
}finally{
 await browser.close()
 writeFileSync(dir+'/report.json',JSON.stringify({sizes,errors},null,2))
 console.log(errors.slice(0,5))
 assert.equal(errors.length,0)
}
