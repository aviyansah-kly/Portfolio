import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN || undefined, args: ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'] })
const base=process.env.BASE_URL || 'http://127.0.0.1:5182/'
for (const [width,height] of [[1440,900],[390,844],[320,650],[844,390]]) {
 const mobile=width!==1440
 const p=await b.newPage({ viewport:{width,height},isMobile:mobile,hasTouch:mobile, reducedMotion:'reduce' })
 p.setDefaultTimeout(12000)
 if(width===320) await p.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext=function(k,...a){return k.startsWith('webgl')?null:f.call(this,k,...a)}})
 const failures=[];p.on('pageerror',e=>failures.push(String(e)))
 const step=async (n)=>p.waitForFunction((i)=>document.querySelectorAll('.tour-steps button')[i]?.getAttribute('aria-current')==='step',n)
 const fit=async()=>assert.deepEqual(await p.evaluate(()=>[scrollY,document.documentElement.scrollHeight,document.documentElement.clientHeight,document.documentElement.scrollWidth,innerWidth]),[0,height,height,width,width])
 await p.goto(base)
 await step(0);await fit()
 const rect=await p.locator('.viewer').boundingBox()
 const bounds=await p.locator('main').boundingBox()
 assert.equal(bounds.y,0);assert.equal(bounds.height,height)
 const client=mobile ? await p.context().newCDPSession(p) : null
 async function direction(dir) {
   const x=Math.round(rect.x+rect.width*.5), y=Math.round(rect.y+rect.height*.52)
   if(!client){ await p.mouse.move(x,y);await p.mouse.wheel(0,dir*620);return }
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
   await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-dir*70}]})
   await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }
 if(width===390 || width===1440){
   await direction(1);await step(1);await fit()
   await p.waitForTimeout(380); await direction(1);await step(2);await fit()
   await p.waitForTimeout(380); await direction(-1);await step(1);await fit()
 } else { await p.getByRole('group',{name:'Tour chapters'}).getByRole('button',{name:'Interior'}).click();await step(1) }
 await p.getByRole('group',{name:'Tour chapters'}).getByRole('button',{name:'Floor plan'}).click();await step(2)
 await p.getByLabel('Switch residence').selectOption('10A')
 assert.equal(new URL(p.url()).searchParams.get('unit'),'10A')
 assert.equal(await p.locator('.room').count(),9)
 await p.getByRole('button',{name:'Inquire',exact:true}).click()
 assert.equal(await p.locator('dialog select').inputValue(),'10A')
 await p.keyboard.press('Escape')
 await p.goto(base+'?unit=04B&view=inside&light=night')
 await step(1);await fit()
 assert.equal(await p.getByRole('button',{name:'Night',exact:true}).getAttribute('aria-pressed'),'true')
 if(width===1440){
   await p.locator('main').focus(); await p.keyboard.press('PageDown'); await step(2); await fit()
 }
 if(process.env.OUTPUT) { await fs.mkdir(process.env.OUTPUT,{recursive:true}); await p.screenshot({path:path.join(process.env.OUTPUT,'sela-single-'+width+'.jpg')}) }
 assert.deepEqual(failures,[])
 console.log('PASS',width,height,'viewport, chapter navigation, unit, inquiry and deep link')
 await p.close()
}
await b.close()
