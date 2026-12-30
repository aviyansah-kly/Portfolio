import {nearestSide,isVisible,type Group,type Side} from './muscles'
import {flatMap} from './poster'
type Scene=Awaited<ReturnType<typeof import('./webgl').createScene>>
type Selection={id:Group}
export function viewer(state:Selection,choose:(id:Group,turn?:boolean)=>void){
 const stage=document.querySelector<HTMLElement>('#stage')!
 const canvas=stage.querySelector<HTMLCanvasElement>('#model')!
 const fallback=flatMap(stage.querySelector<HTMLCanvasElement>('#static')!)
 const poster=stage.querySelector<HTMLImageElement>('#poster')!
 const hint=document.querySelector<HTMLElement>('#hint')!
 const sides=[...document.querySelectorAll<HTMLButtonElement>('[data-side]')]
 const zoomIn=document.querySelector<HTMLButtonElement>('#plus')!
 const zoomOut=document.querySelector<HTMLButtonElement>('#minus')!
 const reset=document.querySelector<HTMLButtonElement>('#reset')!
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let scene:Scene|undefined,angle=0,zoom=1,frame=0,hover:Group|undefined
 let lastMap='',lastSide:Side|undefined,mode='loading'
 function draw(){
   const side=nearestSide(angle)
   if(side!==lastSide){
     lastSide=side
     for(const btn of sides)btn.setAttribute('aria-pressed',String(Number(btn.dataset.side)===side))
     stage.dataset.side=String(side)
   }
   zoomIn.disabled=!scene||zoom>=1.84
   zoomOut.disabled=!scene||zoom<=.86
   if(scene){
     scene.draw(state.id,angle,zoom,hover)
     return
   }
   const key=side+'-'+state.id
   if(key===lastMap)return
   lastMap=key
   if(mode==='loading'&&key==='0-1'){
     stage.classList.remove('mapped')
     return
   }
   if((side===0&&state.id===1)||(side===180&&state.id===2)){
     poster.src='/map/'+side+'-poster.webp'
   }
   fallback.paint(side,state.id).then(ok=>{
     if(ok&&lastMap===key)stage.classList.add('mapped')
   }).catch(()=>{hint.textContent='Pilih otot lewat nama'})
 }
 function flat(){
   scene?.dispose();scene=undefined;mode='flat';lastMap=''
   stage.dataset.mode='flat'
   hint.textContent='Peta 2D · Ketuk otot untuk memilih'
   stage.setAttribute('aria-label','Peta otot dua dimensi. Gunakan tombol depan, belakang, atau pilihan nama.')
   draw()
 }
 function setZoom(n:number){
   if(!scene)return
   zoom=Math.min(1.85,Math.max(.85,n));draw()
 }
 function stop(){if(frame)cancelAnimationFrame(frame);frame=0}
 function rotate(dest:number,snap=false,resetZoom=false){
   stop();hover=undefined
   const start=angle,z0=zoom
   let delta=(dest-start)%360
   if(delta>180)delta-=360
   if(delta< -180)delta+=360
   if(!scene||snap||reduced.matches||Math.abs(delta)<1){
     angle=dest;if(resetZoom)zoom=1;draw();return
   }
   const time=performance.now()
   function tick(now:number){
     const t=Math.min(1,Math.max(0,(now-time)/420)),ease=1-(1-t)**3
     angle=start+delta*ease
     if(resetZoom)zoom=z0+(1-z0)*ease
     draw()
     frame=t<1?requestAnimationFrame(tick):0
   }
   frame=requestAnimationFrame(tick)
 }
 function turn(side:Side){
   rotate(side,false,true)
 }
 function face(side:Side){
   if(!isVisible(state.id,side))choose(side===180?2:1,false)
   turn(side)
 }
 sides.forEach(b=>b.onclick=()=>face(+b.dataset.side! as Side))
 reset.onclick=()=>face(0)
 zoomIn.onclick=()=>setZoom(zoom+.2)
 zoomOut.onclick=()=>setZoom(zoom-.2)
 stage.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     if(scene)rotate(angle+(e.key==='ArrowRight'?30:-30))
     else face(nearestSide(angle)===0?180:0)
   }else if(e.key==='Home')reset.click()
   else if(e.key==='+'||e.key==='=')zoomIn.click()
   else if(e.key==='-')zoomOut.click()
   else return
   e.preventDefault()
 }
 function hit(x:number,y:number){
    const r=stage.getBoundingClientRect()
    return scene?scene.hit((x-r.left)/r.width,(y-r.top)/r.height):fallback.hit(x,y)
 }
 let drag=false,firstX=0,firstY=0,base=0,baseZoom=1,distance=0
 const touch=new Map<number,{x:number,y:number}>()
 const gap=()=>{
   const [a,b]=[...touch.values()]
   return Math.hypot(a.x-b.x,a.y-b.y)
 }
 stage.addEventListener('pointerdown',e=>{
   if(e.button!==0)return
   stop();stage.setPointerCapture(e.pointerId)
   touch.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(touch.size===1){
     firstX=e.clientX;firstY=e.clientY;base=angle;drag=false
   }else if(touch.size===2){distance=gap();baseZoom=zoom;drag=true}
   hover=undefined
 })
 stage.addEventListener('pointermove',e=>{
   if(!touch.has(e.pointerId)){
     if(e.pointerType!=='mouse'||frame)return
     const id=hit(e.clientX,e.clientY)
     stage.style.cursor=id?'pointer':scene?'grab':'default'
     if(id!==hover){hover=id;draw()}
     return
   }
   touch.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(touch.size===2&&distance>0){setZoom(baseZoom*gap()/distance);return}
   const delta=e.clientX-firstX
   if(Math.hypot(delta,e.clientY-firstY)>6)drag=true
   if(drag&&scene){
     stage.style.cursor='grabbing';angle=base+delta*290/Math.min(stage.clientWidth,620);draw()
   }
 })
 function release(e:PointerEvent){
   if(!touch.delete(e.pointerId))return
   if(touch.size===1){
     const pt=[...touch.values()][0];firstX=pt.x;firstY=pt.y;base=angle
   }
   stage.style.cursor=''
   if(touch.size||drag||e.type!=='pointerup')return
   const id=hit(e.clientX,e.clientY)
   if(id)choose(id,false)
 }
 stage.addEventListener('pointerup',release)
 stage.addEventListener('pointercancel',release)
 stage.addEventListener('lostpointercapture',release)
 stage.addEventListener('pointerleave',()=>{hover=undefined;draw()})
 stage.addEventListener('wheel',e=>{
   if(e.ctrlKey&&scene){e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.006))}
 },{passive:false})
 canvas.addEventListener('webglcontextlost',()=>{stop();flat()})
 draw()
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
 if(!context)flat()
 else import('./webgl').then(async({createScene})=>{
   const s=await createScene(canvas,context)
   if(context.isContextLost()){s.dispose();flat();return}
   scene=s;mode='ready';draw()
   requestAnimationFrame(()=>{if(scene)stage.dataset.mode='ready'})
 }).catch(flat)
 return {draw,turn}
}
