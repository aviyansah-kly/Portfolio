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
    shell:['#f9f7eb','stone',2.7],edge:['#fffdf5'], reveal:['#b9b4a8','stone',1],
    basalt:['#625d5a','stone',2.1], dark:['#383234'], rim:['#686363'],
    floor:['#e6d5c1','stone',1],slate:['#807769','stone',.82],paver:['#b0a69b','stone',1.4],
    oak:['#b77547','wood',1.25],frame:['#231f21'],bronze:['#92623f'],roof:['#686567','stone',2.1], seam:['#37343a'],
    glass:['#6c8189'],linen:['#e6c19b'],glow:['#ffe1aa'],soffit:['#efe4ce'],hearth:['#f9c487'],
    grass:['#6c7c40','grit',.72],soil:['#615046','grit',1.1],street:['#595656','grit',1.5]
  }
  function material(key){
    if(finishes.has(key))return finishes.get(key)
    const [color,kind]=palette[key]
    const map=kind?(textures[kind]??=surface(kind)):null
    const opt={vertexColors:true,map,color}
    const mat=key==='glass'?reflection():
      new T.MeshLambertMaterial({...opt,emissive:key==='glow'?0xffc57a:key==='hearth'?0x9b4d17:0x000000})
    mat.userData={target:new T.Color(color),base:new T.Color(key==='frame'||key==='bronze'?'#766956':key==='roof'||key==='seam'?'#bcb09a':key==='basalt'?'#a8856f':key==='paver'?'#b1a28d':'#eadfcc')}
    finishes.set(key,mat)
    return mat
  }
  let phase
  function stage(start,end,level=0,axis='y'){
    phase={start,end,level,axis}
  }
  // All timbers and panels in one construction pass share a buffer per finish.
  function box(key,x,y,z,w,h,d,options={}){
    const {angle=0,slope=0,grain=false,tint=1,top=tint,tilt=0,roll=0}=options
    const id=[key,phase.start,phase.end,phase.axis,phase.level].join('/')
    if(!batches.has(id))batches.set(id,{...phase,key,pos:[],uv:[],normal:[],color:[],indices:[]})
    const b=batches.get(id), off=b.pos.length/3
    const cs=Math.cos(angle),sn=Math.sin(angle), size=palette[key][2]||1
    for(let i=0;i<p.count;i++){
      const px=p.getX(i)*w,py=p.getY(i)*h,pz=p.getZ(i)*d
      const xx=px*Math.cos(roll)-py*Math.sin(roll),yy=py*Math.cos(roll)+px*Math.sin(roll)+pz*Math.sin(-tilt),zz=pz*Math.cos(tilt)+py*Math.sin(tilt)
      const X=x+cs*xx+sn*zz,Z=z+cs*zz-sn*xx,Y=y+yy+slope*xx
      b.pos.push(X,Y-(phase.axis==='y'?phase.level:0),Z-(phase.axis==='z'?phase.level:0))
      const nx=n.getX(i)*Math.cos(roll)-n.getY(i)*Math.sin(roll)-slope*n.getY(i)
      const ny=n.getY(i)*Math.cos(roll)*Math.cos(tilt)+n.getX(i)*Math.sin(roll)-n.getZ(i)*Math.sin(tilt),nz=n.getZ(i)*Math.cos(tilt)+n.getY(i)*Math.sin(tilt)
      b.normal.push(cs*nx+sn*nz,ny,cs*nz-sn*nx)
      const u=(nz?X:Z)/size,v=(ny?X:Y)/size
      b.uv.push(grain?v:u,grain?u:v)
      let k=(yy>0?top:tint)*(ny<0?.82:1)

      b.color.push(k,k,k)
    }
    for(const i of cube.index.array)b.indices.push(off+i)
  }
  const pieces=[]
  function sculpt(key,geometry,x,y,z,shadow=true){
    const mesh=new T.Mesh(geometry,material(key))
    const attr=geometry.getAttribute('position')
    if(!geometry.getAttribute('color'))geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(attr.count*3).fill(1),3))
    geometry.translate(x,y-phase.level,z)
    mesh.position.y=phase.level
    mesh.castShadow=shadow;mesh.receiveShadow=true
    scene.add(mesh);pieces.push({mesh,start:phase.start,end:phase.end,axis:phase.axis})
  }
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
      for(const mat of finishes.values()) if(mat.color)mat.color.lerpColors(mat.userData.base,mat.userData.target,m)
      for(const {mesh,start,end,axis} of pieces){
        const k=ease(start,end,t)
        mesh.visible=k>.002
        if(mesh.visible)mesh.scale[axis]=k
      }
    }
  }
  return {box,stage,finish,sculpt}
}

// Reflect the tree line across the whole elevation. A shared world-space
// projection keeps the image continuous across window panes and mullions.
function reflection(){
  const el=document.createElement('canvas')
  el.width=1024;el.height=768
  const c=el.getContext('2d'),rand=randomStream(1352)
  const sky=c.createLinearGradient(0,0,0,768)
  sky.addColorStop(0,'#486581');sky.addColorStop(.42,'#9abad0')
  sky.addColorStop(.737,'#f8e3c0');sky.addColorStop(1,'#88796c')
  c.fillStyle=sky;c.fillRect(0,0,1024,768)
  function branch(x,y,a,len,lvl){
    const X=x+Math.cos(a)*len,Y=y+Math.sin(a)*len
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y)
    c.strokeStyle='#483e38';c.lineWidth=lvl*lvl*.184;c.stroke()
    if(lvl>0)for(let i=0;i<3;i++)branch(X,Y,a+(i-1)*(.26+rand()*.42),len*(.53+rand()*.26),lvl-1)
    else for(let i=0;i<8;i++){
      c.fillStyle=rand()<.54?'#444b35ad':'#7b803f9e'
      c.beginPath();c.ellipse(X+rand()*26-13,Y+rand()*22-11,1+rand()*4,1+rand()*4,rand()*6,0,6.29);c.fill()
    }
  }
  for(const [x,l] of [[90,156],[320,87],[710,117],[960,138]])branch(x,779,-1.62,l,5)
  c.fillStyle='#f8b46940';c.fillRect(0,586,1024,182)
  const tex=new T.CanvasTexture(el)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.MirroredRepeatWrapping
  const mat=new T.ShaderMaterial({
    uniforms:{landscape:{value:tex}},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 point;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        point=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 point;
      uniform sampler2D landscape;
      void main(){
        vec3 eye=normalize(cameraPosition-point);
        vec2 uv=vec2(.5+point.x*.09-eye.x*.34,.19+point.y*.058-eye.y*.32);
        vec3 colour=texture2D(landscape,uv).rgb;
        gl_FragColor=vec4(colour*.89,.61);
        #include <colorspace_fragment>
      }`
  })
  mat.addEventListener('dispose',()=>tex.dispose())
  return mat
}
