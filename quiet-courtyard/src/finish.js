import * as T from 'three'
import {randomStream,ease} from './site.js'

// Physical repeats for grain, shuttering, limestone and fine aggregate.
function surface(kind){
  const n=512,rand=randomStream(604)
  const el=document.createElement('canvas')
  el.width=el.height=n
  const ctx=el.getContext('2d'), image=ctx.createImageData(n,n)
  const wood=kind==='wood',cast=kind==='cast'
  const noise=Array.from({length:64*64},()=>rand()-.5)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
    const ripple=Math.sin(i*.065+Math.sin(j*.042)+Math.sin(j*.009)*4)
    const grain=Math.sin(i*.43+ripple*2)
    const value=218+noise[(i>>3)+64*(j>>3)]*12+noise[(i>>5)+64*(j>>5)]*15+
      (rand()-.5)*(wood?26:kind==='grit'?102:54)+(wood?grain*11+ripple*16+9*Math.sin(i*1.8+ripple):0)
    for(let h=0;h<3;h++)image.data[k++]=value
    image.data[k++]=255
  }
  ctx.putImageData(image,0,0)
  if(wood||cast){
    const w=wood?32:128
    for(let i=0;i<n;i+=w){
      ctx.fillStyle='rgba(32,22,12,'+rand()*.16+')'
      ctx.fillRect(i,0,w,n)
      ctx.fillStyle=wood?'#3721138f':'#30241545'
      ctx.fillRect(i,0,wood?1.6:1,n)
      ctx.fillStyle='#fff9';ctx.fillRect(i+1,0,1,n)
    }
    for(let i=0;i<(wood?11500:4500);i++){
      ctx.fillStyle=rand()<.45?'#fff2':'#27190c23'
      ctx.fillRect(rand()*n,rand()*n,rand()*1.3,rand()*(wood?70:17))
    }
    if(cast)for(let j=0;j<n;j+=256){
      ctx.fillStyle='#39301c70';ctx.fillRect(0,j,n,1.2)
      ctx.fillStyle='#fff8';ctx.fillRect(0,j+1,n,1)
      for(let i=64;i<n;i+=128)for(let b=48;b<256;b+=160){
        ctx.fillStyle='#221c14a0';ctx.beginPath();ctx.arc(i,j+b,3.5,0,Math.PI*2);ctx.fill()
        ctx.fillStyle='#fff9';ctx.fillRect(i-2,j+b+3,4,1.6)
      }
    }
  }
  for(let k=0;k<2800;k++){
    ctx.fillStyle=rand()<.5?'#120b0033':'#ffffef67'
    ctx.fillRect(rand()*n,rand()*n,rand()*2.8,rand()*2.4)
  }
  const tex=new T.CanvasTexture(el)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  return tex
}

export function workshop(scene) {
  const textures={}, batches=new Map(), finishes=new Map()
  const cube=new T.BoxGeometry(),p=cube.attributes.position,n=cube.attributes.normal
  const palette={
    concrete:['#e1d9c9','cast',2.6], edge:['#dcd3bf','stone',1.2], footing:['#a89d86','cast',2],
    floor:['#eddfc7','stone',1],slate:['#93856f','stone',.9],
    gravel:['#d5c5a9','grit',1.45],dirt:['#9b896b','grit',1.1],earth:['#69563f','grit',1.8],
    oak:['#c28450','wood',1.15], teak:['#94542e','wood',1.2],lining:['#cf9157','wood',1.6],
    frame:['#34281e'],bronze:['#574231'], roof:['#605f55','stone',3.5],seam:['#443f34'],
    glass:['#303f3d'],fabric:['#eaddc9','stone',.8],dark:['#463528','wood',1.6],
    light:['#fff1c4'],joint:['#665444'],grass:['#8e8955','grit',.65]
  }
  function material(key){
    if(finishes.has(key))return finishes.get(key)
    const [color,kind]=palette[key]
    const map=kind?(textures[kind]??=surface(kind)):null
    const opt={vertexColors:true,map,color}
    const mat=key==='glass'?new T.MeshPhongMaterial({...opt,specular:0xe2d9c7,shininess:32,transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide}):
      new T.MeshLambertMaterial({...opt,emissive:key==='light'?0xffb458:0x000000})
    mat.userData={target:new T.Color(color),base:new T.Color(key==='frame'||key==='bronze'?'#766956':key==='roof'||key==='seam'?'#bcb09a':key==='teak'?'#b38960':key==='floor'?'#ffffff':key==='gravel'?'#cfc1a7':'#eadfcc')}
    finishes.set(key,mat)
    return mat
  }
  let phase
  function stage(start,end,level=0,axis='y'){
    phase={start,end,level,axis}
  }
  // All timbers and panels in one construction pass share a buffer per finish.
  function box(key,x,y,z,w,h,d,options={}){
    const {angle=0,slope=0,grain=false,tint=1,top=tint}=options
    const id=[key,phase.start,phase.end,phase.axis,phase.level].join('/')
    if(!batches.has(id))batches.set(id,{...phase,key,pos:[],uv:[],normal:[],color:[],indices:[]})
    const b=batches.get(id), off=b.pos.length/3
    const cs=Math.cos(angle),sn=Math.sin(angle), size=palette[key][2]||1
    for(let i=0;i<p.count;i++){
      const xx=p.getX(i)*w,yy=p.getY(i)*h,zz=p.getZ(i)*d
      const X=x+cs*xx+sn*zz,Z=z+cs*zz-sn*xx,Y=y+yy+slope*xx
      b.pos.push(X,Y-(phase.axis==='y'?phase.level:0),Z-(phase.axis==='z'?phase.level:0))
      const nx=n.getX(i)-slope*n.getY(i),ny=n.getY(i),nz=n.getZ(i)
      b.normal.push(cs*nx+sn*nz,ny,cs*nz-sn*nx)
      const u=(nz?X:Z)/size,v=(ny?X:Y)/size
      b.uv.push(grain?v:u,grain?u:v)
      let k=(yy>0?top:tint)*(ny<0?.82:1)
      if(y>=.45 && y<3.48 && Math.abs(x)>3.52 && Math.abs(x)<8.78 && z<(x<0?5.32:4.4) && !['concrete','frame','bronze','glass','light'].includes(key))k*=.53
      b.color.push(k,k,k)
    }
    for(const i of cube.index.array)b.indices.push(off+i)
  }
  const pieces=[]
  function finish(){
    for(const b of batches.values()){
      const geo=new T.BufferGeometry()
      for(const [label,arr,size] of [['position',b.pos,3],['normal',b.normal,3],['uv',b.uv,2],['color',b.color,3]])
        geo.setAttribute(label,new T.Float32BufferAttribute(arr,size))
      geo.setIndex(b.indices)
      const mesh=new T.Mesh(geo,material(b.key))
      mesh.castShadow=b.key!=='glass'&&b.key!=='gravel'
      mesh.receiveShadow=true
      mesh.position[b.axis]=b.level
      scene.add(mesh);pieces.push({mesh,start:b.start,end:b.end,axis:b.axis})
    }
    batches.clear();cube.dispose()
    return t=>{
      const m=ease(2.07,2.75,t)
      for(const mat of finishes.values()) mat.color.lerpColors(mat.userData.base,mat.userData.target,m)
      for(const {mesh,start,end,axis} of pieces){
        const k=ease(start,end,t)
        mesh.visible=k>.002
        if(mesh.visible)mesh.scale[axis]=k
      }
    }
  }
  return {box,stage,finish}
}
