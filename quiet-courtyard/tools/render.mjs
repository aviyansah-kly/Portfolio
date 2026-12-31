import {launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5192},logLevel:'error'})
await server.listen()
const browser=await launch()
const files=[149,130,98].flatMap(id=>['plan-'+id,'home-'+id]).concat('studio-veyra','maison-veyra')
try{
  const page=await browser.newPage()
  page.on('console',m=>m.type()==='error'&&console.error(m.text()))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(server.resolvedUrls.local[0])
  for(const mode of (process.argv.length>2?process.argv.slice(2):files)){
    const data=await page.evaluate(async mode=>{
      await document.fonts.load('500 32px "Inter Tight"');await document.fonts.ready
      const id=Number(mode.split('-')[1])||149
      if(mode.startsWith('plan')){
        const {drawPlan}=await import('/src/plan.js')
        const {layout}=await import('/src/site.js')
        const plan=drawPlan(layout(id),1944,false)
        return plan.canvas.toDataURL('image/webp',.94)
      }
      const {createScene}=await import('/src/scene.js')
      const canvas=document.createElement('canvas')
      const og=mode==='maison-veyra',detail=mode==='studio-veyra'
      const w=og?1080:detail?1600:1152,h=og?1080:detail?1160:1344
      const app=createScene(canvas,{still:true,detailView:detail?'studio':false,frontView:false,id})
      app.resize(w,h);app.show(4)
      if(detail){
        const plate=document.createElement('canvas');plate.width=w;plate.height=h
        const ctx=plate.getContext('2d')
        const sky=ctx.createLinearGradient(0,0,0,h)
        sky.addColorStop(0,'#cbdace');sky.addColorStop(.65,'#ece5d1');sky.addColorStop(1,'#c8c8b0')
        ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
        ctx.drawImage(canvas,0,0)
        app.dispose();return plate.toDataURL('image/webp',.89)
      }
      if(!og){
        const src=canvas.toDataURL('image/webp',.926)
        app.dispose();return src
      }
      const el=document.createElement('canvas');el.width=1600;el.height=840
      const ctx=el.getContext('2d')
      ctx.fillStyle='#12352c';ctx.fillRect(0,0,1600,840)
      ctx.drawImage(canvas,755,9,816,816)
      ctx.fillStyle='#e5cfab';ctx.font='550 29px "Inter Tight"'
      ctx.letterSpacing='5px';ctx.fillText('LANTAI STUDIO',89,185)
      ctx.letterSpacing='-4px';ctx.font='500 109px "Inter Tight"'
      ctx.fillStyle='#fbf4ea';ctx.fillText('Maison Veyra',81,396)
      ctx.fillStyle='#e5cfab';ctx.font='400 52px "Inter Tight"';ctx.letterSpacing='-1.5px'
      ctx.fillText('A quieter kind',87,502);ctx.fillText('of grand.',87,564)
      ctx.letterSpacing='.5px';ctx.font='500 27px "Inter Tight"'
      ctx.fillText('RESIDENTIAL DESIGN',89,707)
      app.dispose();return el.toDataURL('image/jpeg',.93)
    },mode)
    const file='public/'+mode+(mode==='maison-veyra'?'.jpg':'.webp')
    const buffer=Buffer.from(data.split(',')[1],'base64')
    console.log(file,buffer.length);await writeFile(file,buffer)
  }
} finally {await browser.close();await server.close()}
