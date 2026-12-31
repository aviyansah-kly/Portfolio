import {launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5192},logLevel:'error'})
await server.listen()
const browser=await launch()
const files=[149,130,98].flatMap(id=>['plan-'+id,'home-'+id]).concat('maison-veyra')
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
      const og=mode==='maison-veyra'
      const w=og?1080:1152,h=og?1080:1344
      const app=createScene(canvas,{still:true,frontView:false,id})
      app.resize(w,h);app.show(4)
      if(!og){
        const src=canvas.toDataURL('image/webp',.926)
        app.dispose();return src
      }
      const el=document.createElement('canvas');el.width=1600;el.height=840
      const ctx=el.getContext('2d')
      await document.fonts.load('530 156px "Cinzel"')
      const sky=new Image();sky.src='/blue-hour.webp';await sky.decode()
      ctx.drawImage(sky,0,0,1600,840)
      const veil=ctx.createLinearGradient(0,0,1600,310)
      veil.addColorStop(0,'#06242ce6');veil.addColorStop(.56,'#0c20355e');veil.addColorStop(1,'#0a1f350a')
      ctx.fillStyle=veil;ctx.fillRect(0,0,1600,840)
      ctx.drawImage(canvas,772,18,804,804)
      const mark=new Image();mark.src='/mark.svg';await mark.decode()
      ctx.drawImage(mark,90,101,84,78.4)
      ctx.fillStyle='#f6e4c3';ctx.font='550 27px "Inter Tight"'
      ctx.letterSpacing='5px';ctx.fillText('BY LANTAI STUDIO',204,151)
      ctx.letterSpacing='-5px';ctx.font='530 158px "Cinzel"'
      for(const [t,y] of [['MAISON',391],['VEYRA',543]]){
        const gold=ctx.createLinearGradient(0,y-110,0,y)
        gold.addColorStop(0,'#fff7df');gold.addColorStop(.76,'#e1ba84');gold.addColorStop(1,'#f9dca8')
        ctx.fillStyle=gold;ctx.fillText(t,83,y)
      }
      ctx.letterSpacing='4px';ctx.font='500 26px "Inter Tight"'
      ctx.fillStyle='#fff4dc';ctx.fillText('THE RESIDENCES',92,679)
      app.dispose();return el.toDataURL('image/jpeg',.93)
    },mode)
    const file='public/'+mode+(mode==='maison-veyra'?'.jpg':'.webp')
    const buffer=Buffer.from(data.split(',')[1],'base64')
    console.log(file,buffer.length);await writeFile(file,buffer)
  }
} finally {await browser.close();await server.close()}
