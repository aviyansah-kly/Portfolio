import * as T from 'three'
import {house} from './house.js'
import {garden} from './garden.js'
import {drawPlan} from './plan.js'
import {ease,clamp,layout} from './site.js'
const rad=Math.PI/180
const mix=(a,b,k)=>a+(b-a)*k
const vec=(...v)=>new T.Vector3(...v)

function frame(camera,site,aspect,t,detail=false,frontView=false){
  const mobile=innerWidth/innerHeight<=.8
  const end=site.id===98?9.5:10.13
  const halfSheet=site.w/2+1.39
  // Distance, azimuth, altitude, look-at height, centre of interest.
  const views=[
    [53,0,90,0,0],[37,33,44,.52,.23],[36,34,26,3.45,.32],
    [27,-24,10,5,2.38],[39,frontView?0:mobile?13:8.7,frontView?0:mobile?3.2:1.5,mobile?4.7:4.93,2.6]
  ]
  const a=Math.min(3,Math.floor(t)),k=ease(0,1,t-a)
  const [dist,yaw,alt,cy,cz]=detail==='studio'?[28,-24,8,4.48,2.85]:detail?[16,-16,1,5.72,3.42]:views[a].map((v,i)=>mix(v,views[a+1][i],k))
  const phi=yaw*rad,theta=alt*rad
  const center=vec(halfSheet*(1-ease(.03,.88,t)),cy,cz)
  const dir=vec(Math.sin(phi)*Math.cos(theta),Math.sin(theta),Math.cos(phi)*Math.cos(theta))
  camera.position.copy(center).addScaledVector(dir,dist)
  camera.up.set(-Math.sin(phi)*Math.sin(theta),Math.cos(theta),-Math.cos(phi)*Math.sin(theta))
  camera.lookAt(center);camera.updateMatrixWorld()
  let fit=0
  function bound(x,y,z){
    const p=vec(x,y,z).applyMatrix4(camera.matrixWorldInverse)
    fit=Math.max(fit,Math.abs(p.x)/(-p.z*aspect),Math.abs(p.y)/-p.z)
  }
  for(const s of [-1,1]){
    for(const z of [-7.51,7.51])bound(s*site.r,-.27,z)
    for(const z of [site.back,3.12])bound(s*site.r,7.26*ease(1.1,2,t),z)
    for(const z of [site.back+.84,2.67])bound(s*(site.r-.6),end*ease(2.14,2.74,t),z)
    bound(s*site.r,3.82*ease(2.04,2.39,t),7.02)
  }
  const drawingFit=Math.max((2*halfSheet+.08)/aspect,9.05)/dist
  const close=ease(2.52,2.99,t)*(1-ease(3.08,3.83,t))
  const base=Math.max(fit*1.05,mix(drawingFit,0,ease(0,.89,t)))
  const initial=mix(drawingFit,Math.max(fit*1.05,base),ease(.01,.62,t))
  const homeZoom=mobile?1-.035*ease(3.25,4,t):1
  const ratio=detail==='studio'?.244:detail?.167:initial*homeZoom*(1-(mobile?.045:.208)*close)
  camera.aspect=aspect;camera.fov=2*Math.atan(ratio)/rad;camera.updateProjectionMatrix()
}

export function createScene(canvas,{still=false,intro=false,detailView=false,frontView=false,id=149}={}){
  const small=!still&&innerWidth<760
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:still,powerPreference:'low-power'})
  renderer.setClearColor(0x000000,0)
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.3,135)
  const ambient=new T.HemisphereLight(0xfff9ff,0xe8d0bc,1.72)
  const sun=new T.DirectionalLight(0xffebd6,2.73)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(still?2560:small?768:1280)
  Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-9,top:12,near:.5,far:73})
  sun.shadow.normalBias=.014;sun.shadow.bias=-.00026
  const sky=new T.DirectionalLight(0xddeeff,.65)
  sky.position.set(9,6,-12)
  scene.add(sun,ambient,sky)
  let site,build,grow,plate,aspect=1,model,lamps
  function eveningLights(){
    const lamps=[]
    function lamp(x,y,z,power,reach){
      const light=new T.PointLight(0xffb456,0,reach,1.8)
      light.position.set(x,y,z)
      model.add(light);lamps.push([light,power])
    }
    lamp(site.access.x,2.79,site.front+.94,5.8,3.7)
    lamp((site.port+site.r)/2,2.83,site.front+1.23,7,4.8)
    for(const [x,w,y] of site.windows)lamp(x-w*.24,y+.28,site.front-.25,3,1.75)
    lamp(site.access.x+.5,.57,5.64,1.6,1.84)
    return turn=>{for(const [light,power] of lamps)light.intensity=turn*power}
  }
  function free(){
    if(!model)return
    const disposed=new Set()
    model.traverse(m=>{
      for(const a of [m.geometry,m.material?.map,m.material]){
        if(a&&!disposed.has(a)){disposed.add(a);a.dispose()}
      }
    })
    scene.remove(model)
  }
  function select(number,animate=false){
    free();model=new T.Group();scene.add(model)
    site=layout(number)
    build=house(model,site);grow=garden(model,site,small);lamps=eveningLights()
    plate=still?null:inkDrawing(model,site,small?1296:2184,animate)
  }
  select(id,intro)
  function resize(w,h){
    aspect=w/h
    renderer.setPixelRatio(still?1:Math.min(window.devicePixelRatio,innerWidth<760?1.5:1.8))
    renderer.setSize(w,h,false)
  }
  function show(t,drawing=1){
    plate?.(drawing,t)
    build(t);grow(t)
    const warm=ease(2,4,t)
    sun.position.set(-16,25-warm*9,17+warm*5)
    sun.color.set(0xfffaf4).lerp(new T.Color(0xffe9d1),warm)
    const dusk=ease(3.06,3.94,t)
    lamps(dusk)
    sun.intensity=2.57+warm*.32-dusk*1.38
    ambient.intensity=1.76+warm*.15-dusk*.53
    ambient.color.set(0xfff9ff).lerp(new T.Color(0xa8c3f1),dusk)
    sky.intensity=.65+dusk*.49
    sun.castShadow=t>.15
    frame(cam,site,aspect,t,detailView,frontView)
    renderer.render(scene,cam)
  }
  function dispose(){
    free();sun.shadow.dispose()
    // A later change of motion preference can reuse this canvas and GL context.
    const gl=renderer.getContext()
    if(!gl.isContextLost()){
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    }
    renderer.dispose()
  }
  return {resize,show,dispose,select}
}

function inkDrawing(scene,site,width,intro) {
  const plan=drawPlan(site,width,intro),geometry=new T.PlaneGeometry(...plan.sheet)
  function layer(canvas,order){
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    mesh.position.x=plan.sheet[0]/4;mesh.rotation.x=-Math.PI/2;mesh.position.y=.032;mesh.renderOrder=order
    scene.add(mesh)
    return mesh
  }
  const full=layer(plan.canvas,4),passes=[]
  full.visible=!intro
  let pen=null
  if(intro){
    plan.layers.forEach((canvas,i)=>passes.push(layer(canvas,i+5)))
    const stroke=new T.PlaneGeometry(1,.049).translate(.5,0,0).rotateX(-Math.PI/2)
    const ink=new T.MeshBasicMaterial({color:0xe5cfab})
    pen=[site.l,site.r,site.r,site.l].map((x,i)=>{
      const line=new T.Mesh(stroke,ink)
      line.position.set(x,.033,i<2?-7.5:7.5)
      line.rotation.y=-i*Math.PI/2
      scene.add(line)
      return line
    })
  }
  return (p,t)=>{
    if(p<1&&pen){
      let length=clamp(p*3.3)*2*(site.w+15)
      pen.forEach((line,i)=>{
        const edge=i%2===0?site.w:15
        line.visible=length>0
        line.scale.x=Math.max(0,Math.min(edge,length))
        length-=edge
      })
      passes.forEach((mesh,i)=>{
        const f=clamp((p-[.19,.26,.43,.57][i])/[.22,.37,.38,.43][i])
        mesh.visible=f>0
        mesh.material.opacity=Math.min(f*1.8,1)
        if(i===1||i===2){
          mesh.material.map.repeat.x=mesh.scale.x=f
          mesh.position.x=plan.sheet[0]/4+(f-1)*plan.sheet[0]/2
        }
      })
      return
    }
    if(pen){
      plan.flatten()
      for(const mesh of passes){
        scene.remove(mesh);mesh.material.map.dispose();mesh.material.dispose()
      }
      passes.length=0
      scene.remove(...pen);pen[0].geometry.dispose();pen[0].material.dispose();pen=null
      full.material.map.needsUpdate=true
    }
    full.visible=t<.87
    full.material.opacity=1-ease(.02,.66,t)
  }
}


