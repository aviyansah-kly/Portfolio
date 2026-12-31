import * as T from 'three'
import {house} from './house.js'
import {garden} from './garden.js'
import {drawPlan,sheet} from './plan.js'
import {ease,clamp,boundary} from './site.js'

const vec=(...v)=>new T.Vector3(...v)
const rad=Math.PI/180
const mix=(a,b,k)=>a+(b-a)*k
// Azimuth, altitude, look-at height, focal length expressed as camera distance,
// centre of interest along z, and horizontal crop of the site plinth.
const views=[
  [0,90,0,54,0,1],
  [28,43,.46,45,0,1],
  [31,31,1.9,38,0,1],
  [-13,7.4,2.35,19,.7,1],
  [13,12.5,2.64,33,.4,1]
]
const detail=[-12,5.1,2.66,15,1,.42]
function cameraAt(cam,aspect,t,detailView=false){
  const a=Math.min(Math.floor(t),3), k=ease(0,1,t-a)
  const [yaw,alt,cy,dist,cz,crop]=detailView?detail:views[a].map((v,i)=>mix(v,views[a+1][i],k))
  const portrait=innerWidth<=760 || innerWidth/innerHeight<=.8
  const close=ease(2.13,2.95,t)*(1-ease(3.07,3.91,t))
  const phi=yaw*rad,th=(alt+(portrait?12*close:0))*rad, dir=vec(Math.sin(phi)*Math.cos(th),Math.sin(th),Math.cos(phi)*Math.cos(th))
  const center=vec(portrait?0:-1.66*close,cy,cz)
  cam.position.copy(center).addScaledVector(dir,dist)
  cam.up.set(-Math.sin(phi)*Math.sin(th),Math.cos(th),-Math.cos(phi)*Math.sin(th))
  cam.lookAt(center);cam.updateMatrixWorld()
  let fit=0
  const bound=(x,y,z)=>{
    const p=vec(x,y,z).applyMatrix4(cam.matrixWorldInverse)
    fit=Math.max(fit,Math.abs(p.x)/(-p.z*aspect),Math.abs(p.y)/-p.z)
  }
  const bw=10.61*crop,bh=7.23
  for(const x of [-bw,bw])for(const z of [-bh,bh])bound(x,-.3,z)
  for(const x of [-9.9*crop,9.5*crop])for(const z of [-6.27,6.47])bound(x,4.68*ease(1,1.92,t),z)
  bound(0,7.16*ease(2.78,3.78,t),0)
  const planFit=Math.max(13.32/aspect,9.35)/dist
  const margin=aspect<1.15?1.055:1.045
  const wide=portrait?fit*margin:mix(fit*margin,.44/Math.max(.81,aspect),close)
  const ratio=detailView?.285:mix(planFit,wide,ease(0,.96,t))
  cam.aspect=aspect;cam.fov=2*Math.atan(ratio)/rad;cam.updateProjectionMatrix()
}
export function createScene(canvas,{still=false,intro=false,detailView=false}={}){
  const small=!still&&innerWidth<760
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:still,powerPreference:'low-power'})
  renderer.setClearColor(0x000000,0)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.3,135)
  const ambient=new T.HemisphereLight(0xfff8eb,0xd2bda0,1.53)
  const sun=new T.DirectionalLight(0xffe4c2,2.33)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(still?3072:small?768:1280)
  Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-13,top:13,near:.5,far:78})
  sun.shadow.normalBias=.023;sun.shadow.bias=-.00032;sun.shadow.radius=2
  const sky=new T.DirectionalLight(0xfff9ec,.44)
  sky.position.set(9,6,-12)
  scene.add(sun,ambient,sky)
  const build=house(scene), grow=garden(scene,small)
  const backing=document.createElement('canvas');backing.width=768;backing.height=576
  const ink=backing.getContext('2d')
  for(const [blur,alpha] of [[31,.21],[9,.19],[3,.12]]){
    ink.shadowColor='rgba(70,48,22,'+alpha+')';ink.shadowBlur=blur;ink.shadowOffsetY=5
    ink.fillStyle='#533815';ink.fillRect(68,72,632,432)
  }
  const contact=new T.Mesh(new T.PlaneGeometry(25.6,19.2),new T.MeshBasicMaterial({map:new T.CanvasTexture(backing),transparent:true,depthWrite:false}))
  contact.position.y=-.29;contact.rotation.x=-Math.PI/2;scene.add(contact)
  let aspect=1
  const plate=still?null:inkDrawing(scene,small?1080:1890,intro)
  function resize(w,h){
    aspect=w/h
    renderer.setPixelRatio(still?1:Math.min(window.devicePixelRatio,innerWidth<760?1.5:1.8))
    renderer.setSize(w,h,false)
  }
  function show(t,drawing=1){
    plate?.(drawing,t)
    build(t);grow(t);contact.material.opacity=ease(.21,.51,t);contact.visible=t>.21
    const golden=ease(2.33,3.94,t)
    sun.position.set(-17,26-golden*11,14+golden*3)
    sun.color.set(0xfff0d8).lerp(new T.Color(0xffdab0),golden)
    sun.intensity=2.17+golden*.66
    ambient.intensity=1.49+golden*.22
    sun.castShadow=t>.15
    cameraAt(cam,aspect,t,detailView)
    renderer.render(scene,cam)
  }
  function dispose(){
    scene.traverse(o=>{
      o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()
    })
    sun.shadow.dispose();renderer.dispose()
  }
  return {resize,show,dispose}
}

function inkDrawing(scene,width,intro) {
  const plan=drawPlan(width,intro),geometry=new T.PlaneGeometry(...sheet)
  function layer(canvas,order){
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    mesh.rotation.x=-Math.PI/2;mesh.position.y=.032;mesh.renderOrder=order
    scene.add(mesh)
    return mesh
  }
  const full=layer(plan.canvas,4),passes=[]
  full.visible=!intro
  let pen=null
  if(intro){
    plan.layers.forEach((canvas,i)=>passes.push(layer(canvas,i+5)))
    const [x,z,X,Z]=boundary, path=[vec(x,.033,z),vec(X,.033,z),vec(X,.033,Z),vec(x,.033,Z),vec(x,.033,z)]
    const points=new T.CurvePath()
    for(let i=0;i<4;i++)points.add(new T.LineCurve3(path[i],path[i+1]))
    pen=new T.Line(new T.BufferGeometry().setFromPoints(points.getSpacedPoints(300)),new T.LineBasicMaterial({color:0x463e32}))
    scene.add(pen)
  }
  return (p,t)=>{
    if(p<1&&pen){
      pen.geometry.setDrawRange(0,Math.floor(clamp(p*3.3)*301))
      passes.forEach((mesh,i)=>{
        const f=clamp((p-[.19,.26,.43,.57][i])/[.22,.37,.38,.43][i])
        mesh.visible=f>0
        mesh.material.opacity=Math.min(f*1.8,1)
        if(i===1||i===2){
          mesh.material.map.repeat.x=mesh.scale.x=f
          mesh.position.x=(f-1)*sheet[0]/2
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
      scene.remove(pen);pen.geometry.dispose();pen.material.dispose();pen=null
      full.material.map.needsUpdate=true
    }
    full.visible=t<1.6
    full.material.opacity=(1-.82*ease(.25,.95,t))*(1-ease(1,1.6,t))
  }
}
