import {launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5192},logLevel:'error'})
await server.listen()
const browser=await launch()
try{
  const page=await browser.newPage()
  page.on('console',m=>m.type()==='error'&&console.error(m.text()))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(server.resolvedUrls.local[0])
  for(const mode of (process.argv.length>2?process.argv.slice(2):['plan','home','terrace','courtyard'])){
    const data=await page.evaluate(async mode=>{
      await document.fonts.ready
      if(mode==='plan'){
        const {drawPlan}=await import('/src/plan.js')
        const stock=drawPlan(1998).canvas,ctx=stock.getContext('2d')
        ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#f7f4eb';ctx.fillRect(0,0,stock.width,stock.height)
        return stock.toDataURL('image/webp',.92)
      }
      const {createScene}=await import('/src/scene.js')
      const canvas=document.createElement('canvas')
      const og=mode==='courtyard',room=mode==='terrace'
      const w=og?1600:room?1920:2160,h=og?840:room?1120:1350
      const app=createScene(canvas,{still:true,detailView:room})
      app.resize(w,h);app.show(4)
      const el=document.createElement('canvas'); el.width=w;el.height=h
      const ctx=el.getContext('2d')
      if(og||room){
        ctx.fillStyle='#f6f2e8';ctx.fillRect(0,0,w,h)
      }
      if(og)ctx.drawImage(canvas,72,5,w-144,h-114)
      else ctx.drawImage(canvas,0,0)
      if(og){
        ctx.fillStyle='#272820';ctx.font='500 35px "DM Sans"';ctx.fillText('LANTAI Studio',58,73)
        ctx.font='56px "Instrument Serif"';ctx.fillText('Courtyard No. 01',58,h-42)
        ctx.font='italic 51px "Instrument Serif"';ctx.textAlign='right';ctx.fillStyle='#a64e2c'
        ctx.fillText('From line to living.',w-58,h-42)
      }
      return el.toDataURL(og?'image/jpeg':'image/webp',og?.91:.91)
    },mode)
    const file='public/'+mode+(mode==='courtyard'?'.jpg':'.webp')
    const buffer=Buffer.from(data.split(',')[1],'base64')
    console.log(file,buffer.length)
    await writeFile(file,buffer)
  }
} finally {await browser.close();await server.close()}
