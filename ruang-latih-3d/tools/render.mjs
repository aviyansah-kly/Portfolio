// Offline renderer. Invoke with Vite, Playwright and a WebGL-capable Chromium.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
const mode=process.argv[2] || 'map'
const vite=await createServer({server:{host:'127.0.0.1',port:5192,hmr:false,watch:null}})
await vite.listen()
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:648,height:1200}})
 p.on('console',msg=>{if(msg.type()==='error') console.log(msg.text())})
 p.on('pageerror',console.error)
 const url=vite.resolvedUrls.local[0]
 if(mode==='map'){
  await p.goto(url+'tools/proof.html')
  await p.waitForFunction(()=>!!window.show)
  for(const a of [0,180]){
   for(const [id,label] of [[0,'base'],[8,'on'],[9,'map'],[a?2:1,'poster']]){
    const data=await p.evaluate(([a,id])=>{
      window.show(a,id===9?8:id,id===9?1:0)
      return document.querySelector('canvas').toDataURL(id===9?'image/png':'image/webp',.91).split(',')[1]
    },[a,id])
    writeFileSync('public/map/'+a+'-'+label+(id===9?'.png':'.webp'),Buffer.from(data,'base64'))
    if(label==='poster')await p.screenshot({path:'.work/proof-'+a+'.png'})
   }
  }
  const sprite=await p.evaluate(()=>{
    const buf=document.createElement('canvas');buf.width=120*7;buf.height=120
    const ctx=buf.getContext('2d')
    // Targeted crops of the seven muscles, from the same orthographic camera.
    const boxes=[[0,0,5.2,6.22],[180,0,4.4,6.68],[38,1.74,5.12,4.6],[14,2.65,3.59,4.77],[8,.12,3.14,4.64],[180,0,.98,5.16],[3,0,-2.5,6.2]]
    boxes.forEach(([angle,x,y,size],i)=>{
      window.show(angle,i+1)
      const scale=1200/18
      ctx.drawImage(document.querySelector('canvas'),324+(x-size/2)*scale,600-(y-.35+size/2)*scale,size*scale,size*scale,i*120,0,120,120)
    })
    return buf.toDataURL('image/webp',.94).split(',')[1]
  })
  writeFileSync('public/map/muscles.webp',Buffer.from(sprite,'base64'))
 }else{
  await p.goto(url+'tools/poses.html')
  await p.waitForFunction(()=>!!window.pose)
  for (const id of process.argv.slice(3))for (const step of [0,1]){
    const data=await p.evaluate(arg=>window.pose(...arg),[id,step])
    writeFileSync('public/moves/'+id+'-'+step+'.webp',Buffer.from(data,'base64'))
    console.log(id,step)
  }
 }
}finally{await browser.close();await vite.close()}
