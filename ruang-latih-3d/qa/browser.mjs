import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync,writeFileSync } from 'node:fs'
const path=process.env.OUT||'.work/qa'
mkdirSync(path,{recursive:true})
const server=process.env.URL_TEST?null:await preview({preview:{host:'127.0.0.1',port:5177}})
const url=process.env.URL_TEST||server.resolvedUrls.local[0]
const errors=[],report=[]
let browser
const sizes=[[1440,900],[390,844],[320,650]]
const labels={1:'Dada',2:'Punggung',3:'Bahu',4:'Lengan',5:'Perut',6:'Bokong',7:'Kaki'}
const xy={1:[.82,5],2:[.84,4.7],3:[2.35,5.52],4:[2.62,4.01],5:[.47,3.25],6:[.75,1],7:[.89,-1.25]}
async function test(width,height,flat){
 const mobile=width<800
 const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:width===320?'reduce':'no-preference',deviceScaleFactor:mobile?2:1})
 const p=await context.newPage()
 p.setDefaultTimeout(12000)
 const $=sel=>p.locator(sel)
 const log=(msg)=>{report.push({width,flat,msg});console.log(width,flat?'2D':'3D',msg)}
 const click=async sel=>{if(mobile)await $(sel).tap();else await $(sel).click()}
 const title=async id=>{await p.waitForFunction(v=>document.querySelector('h1').textContent===v,labels[id],{timeout:2800})
   assert.equal(await $('#names [aria-pressed=true]').getAttribute('data-group'),String(id))
   assert.equal(await $('#pick').textContent(),labels[id])
   assert.equal(await $('#list .move').count(),id===1?3:2)
 }
 const name=async id=>{
   if(mobile)await click('#pick')
   await click((mobile?'#sheet ':'#names ')+'[data-group="'+id+'"]')
 }
 const side=async n=>{
   await p.waitForSelector('#stage[data-side="'+n+'"]')
   await p.waitForTimeout(width===320||flat?120:500)
   if(flat)await p.waitForSelector('#stage.mapped')
 }
 const screen=async label=>{
   const filename=label+'-'+width+(flat?'-flat':'')+'.png'
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
   await p.screenshot({path:path+'/'+filename,fullPage:true})
 }
 const stage=async()=>$('#stage').boundingBox()
 const coord=async id=>{
   const b=await stage(),[x,y]=xy[id]
   return [b.x+b.width/2+b.height*x/18,b.y+b.height*(.5+(.35-y)/18)]
 }
 const hit=async id=>{
   const pt=await coord(id)
   if(mobile)await p.touchscreen.tap(...pt)
   else await p.mouse.click(...pt)
   await title(id)
 }
 const overflow=async()=>{
   const w=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,...[...document.querySelectorAll('dialog[open],dialog[open] .sheet-body')].map(el=>el.scrollWidth-el.clientWidth)])
   assert(w[0]<=w[1]&&w.slice(2).every(v=>v<2),'overflow '+w)
 }
 p.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('requestfailed',r=>{if(!r.failure().errorText.includes('ABORTED'))errors.push([r.url(),r.failure().errorText])})
 p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text().slice(0,200))})
 try{
   await p.goto(url,{waitUntil:'domcontentloaded',timeout:45000})
   const mode=flat?'flat':'ready'
   await p.waitForSelector('#stage[data-mode="'+mode+'"]',{timeout:30000})
   await side(0);await title(1);await overflow()
   const assets=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>[r.name,r.encodedBodySize,r.transferSize]))
   assert(assets.every(([name])=>name.startsWith(locationOrigin())),'external resource')
   function locationOrigin(){return new URL(url).origin}
   if(!flat)assert(assets.some(([name])=>name.endsWith('/atlas.glb')))
   log('Loaded '+assets.length+' same-origin resources · '+assets.reduce((a,x)=>a+x[1],0)+' body bytes')
   if(!flat||width===390)await screen('Ruang-Latih')
   if(!mobile&&!flat){
     await p.mouse.move(...await coord(3));await p.waitForTimeout(150)
     assert.equal(await $('#stage').evaluate(el=>el.style.cursor),'pointer')
     await title(1);log('hover kept chest selected')
   }
   for(const id of [5,3,4,7,1])await hit(id)
   await click('[data-side="180"]');await side(180);await title(2)
   if(!mobile&&!flat){await p.mouse.move(10,5);await screen('Punggung')}
   await hit(6);await hit(2);log('7 mesh/map picks, back toggle, name/list sync')
   await name(1);await side(0);await title(1)
   await name(6);await side(180);await title(6)
   await click('[data-side="0"]');await side(0);await title(1)
   if(!flat){
     await click('#plus');await click('#minus')
     await click('#reset');await side(0)
     const b=await stage()
     if(!mobile){
       await p.mouse.move(b.x+b.width*.2,b.y+b.height*.41);await p.mouse.down()
       await p.mouse.move(b.x+b.width*.83,b.y+b.height*.41,{steps:6});await p.mouse.up()
     }else{
       const c=await context.newCDPSession(p)
       const send=(type,pts)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))})
       const drag=async(x,y,dx,dy)=>{
        await send('touchStart',[[x,y]])
        for(let i=1;i<=5;i++)await send('touchMove',[[x+i*dx/5,y+i*dy/5]])
        await send('touchEnd',[])
       }
       await drag(b.width*.18,b.y+101,b.width*.63,1)
       await p.waitForSelector('#stage[data-side="180"]')
       const mid=b.width*.5
       await send('touchStart',[[mid-30,160],[mid+30,160]])
       await send('touchMove',[[mid-75,160],[mid+75,160]])
       await send('touchEnd',[])
       await p.waitForTimeout(180);assert(await $('#plus').isDisabled(),'pinch to max')
       await drag(mid,265,0,-100)
       await p.waitForTimeout(340);assert(await p.evaluate(()=>scrollY>0),'vertical pan must scroll')
       await p.evaluate(()=>scrollTo(0,0))
     }
     await p.waitForSelector('#stage[data-side="180"]')
     await click('#reset');await side(0)
     log(mobile?'touch rotate, pinch, page scroll, zoom, reset':'mouse rotation, zoom, reset')
   }
   await name(3);await side(0);await click('[data-filter="3"]')
   assert.equal(await $('#list .move').count(),0)
   await click('#clear');await title(3)
   await name(1);await side(0)
   for(let i=1;i<=3;i++){
    await click('[data-filter="'+i+'"]')
    assert.equal(await $('#list .move').count(),1)
   }
   await click('[data-filter="0"]')
   log('all equipment options, empty state, reset')
   if(mobile)await click('#jump')
   await click('[data-detail="knee"]')
   await overflow()
   assert.equal(await $('#sheet img').count(),2)
   assert.equal(await $('#sheet li').count(),3)
   if(!flat&&width!==320)await screen('Panduan')
   if(mobile)await click('[data-close]');else await p.keyboard.press('Escape')
   await p.waitForSelector('#sheet',{state:'hidden'})
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.detail),'knee')
   await click('[data-detail="press"]')
   await click('[data-add="press"]')
   await overflow()
   await click('[data-set][value="0"]')
   await click('[data-duration="30"]')
   await click('[data-clock="toggle"]')
   await p.waitForFunction(()=>document.getElementById('time').textContent!=='00:30')
   if(!flat&&width===390)await screen('Sesi')
   await p.reload({waitUntil:'domcontentloaded',timeout:45000})
   await click('#openSession')
   assert(await $('[data-set][value="0"]').isChecked())
   assert.equal(await $('#badge').textContent(),'1')
   assert.notEqual(await $('#time').textContent(),'00:30')
   if(await $('#time').textContent()!=='00:00'){
    await click('[data-clock="toggle"]')
    const paused=await $('#time').textContent()
    await p.waitForTimeout(1100)
    assert.equal(await $('#time').textContent(),paused)
   }
   await click('[data-clock="reset"]')
   assert.equal(await $('#time').textContent(),'00:30')
   await click('#sheet [data-detail="press"]');await click('[data-back]')
   await click('[data-delete="press"]')
   assert.equal(await $('#badge').textContent(),'0')
   log('detail open/close, focus, add, set, timer, reload, pause, reset, remove')
   if(!mobile&&!flat){
     await p.keyboard.press('Escape')
     await p.waitForSelector('#stage[data-mode=ready]')
     await $('#names [data-group="3"]').focus();await p.keyboard.press('Enter');await title(3)
     await $('#stage').focus();await p.keyboard.press('ArrowLeft');await p.waitForTimeout(480);await p.keyboard.press('Home')
     log('keyboard selection, Escape, keyboard rotation')
   }
 }catch(e){
   errors.push([width,flat,e.message.slice(0,600)])
   console.log('FAIL',width,flat,e.message.slice(0,600))
   await p.screenshot({path:path+'/error-'+width+'-'+flat+'.png',timeout:8000}).catch(()=>{})
 }finally{await context.close()}
}
try{
 for(const flat of [false,true]){
   if(process.env.MODE&&process.env.MODE!==(flat?'flat':'webgl'))continue
   browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:flat?['--disable-webgl','--disable-webgl2']:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
   for(const [w,h] of sizes)if(!process.env.WIDTH||Number(process.env.WIDTH)===w)await test(w,h,flat)
   await browser.close()
 }
}finally{
 if(browser?.isConnected())await browser.close()
 server?.httpServer.close()
 writeFileSync(path+'/results.json',JSON.stringify({url,report,errors},null,2))
 if(errors.length){console.error(errors.slice(0,6));process.exitCode=1}
}
