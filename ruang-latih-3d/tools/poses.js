import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const gl=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
gl.setSize(640,480)
document.body.append(gl.domElement)
const V=(...p)=>new T.Vector3(...p)
const binary=async path=>(await fetch('/.work/'+path+'.bin')).arrayBuffer()
const joints=await (await fetch('/.work/joints.json')).json()
const index=new T.BufferAttribute(new Uint32Array(await binary('faces')),1)
const steel=0x55595e,metal=0x85878b,rubber=0x24252a,accent=0xcb513b
window.pose=async(name,step)=>{
 const key=name+step
 const scene=new T.Scene()
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68})
 const raw=new Float32Array(await binary(key))
 const n=raw.length/6
 const pos=new Float32Array(n*3),rgb=new Float32Array(n*3)
 const shade=new T.Color(0xff4b2b)
 for(let i=0;i<n;i++){
   pos.set(raw.subarray(i*6,i*6+3),i*3)
   const g=raw[i*6+3],t=raw[i*6+4]
   const base=new T.Color(g*.83,g*.845,g*.88).convertSRGBToLinear()
   base.lerp(shade,Math.max(0,(t-.09)/.91)).toArray(rgb,i*3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(rgb,3))
 geo.setIndex(index);geo.computeVertexNormals()
 const man=new T.Mesh(geo,mat);scene.add(man)
 const add=(g,p,c,m=.05)=>{
  const obj=new T.Mesh(g,new T.MeshStandardMaterial({color:c,roughness:.45,metalness:m}))
  obj.position.copy(p);scene.add(obj);return obj
 }
 const box=(size,at,c=steel,r=.08)=>add(new RoundedBoxGeometry(...size,2,r),V(...at),c)
 const rod=(a,b,r,c=steel,segments=20)=>{
   const v=b.clone().sub(a)
   const o=add(new T.CylinderGeometry(r,r,v.length(),segments),a.clone().lerp(b,.5),c,c===metal?.36:.09)
   o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
 }
 const rail=(from,to,size=.25,c=steel)=>rod(V(...from),V(...to),size,c)
 const db=(grip,dir)=>{
  const off=d=>grip.clone().addScaledVector(dir,d)
  rod(off(-.94),off(.94),.123,0xc1c5ce)
  for(const k of [-1,1]){
   rod(off(.56*k),off(.99*k),.65,0x3f4248,10)
   rod(off(1*k),off(1.052*k),.53,rubber,10)
   rod(off(1.05*k),off(1.08*k),.31,steel)
   rod(off(.52*k),off(.58*k),.33,metal)
  }
 }
 const {L,R}=joints[key]
 if(['press','lateral','front','curl'].includes(name)){
  for(const side of [L,R])db(V(...side[6]),name==='lateral'?V(0,0,1):V(1,0,0))
 }
 if(name==='triceps')db(V(0,L[6][1],L[6][2]),V(0,1,0))
 if(name==='press'){
  box([2.98,.52,11.22],[0,-.27,-3.05],rubber,.21)
  box([1.15,.41,10.33],[0,-.69,-3.05])
  for(const z of [-7.12,1.09]){
   box([.61,3.3,.65],[0,-2.26,z])
   box([4.89,.41,.75],[0,-3.98,z])
   for(const x of [-2.23,2.23])box([.57,.5,.9],[x,-3.97,z],rubber)
  }
 }
 if(['machine','curl','row','legpress'].includes(name)){
   const floor=name==='legpress'?-1.54:-4.05
   box([3.26,.55,4.17],[0,.008,.98],rubber,.19)
   if(name!=='row'){
      let tilt=name==='legpress'?-.214:-.038
      box([3.27,7.51,.63],[0,3.79,-1.2+tilt*3.8],rubber,.21).rotation.x=tilt
      box([.72,8.09,.46],[0,3.45,-1.7+tilt*3.8]).rotation.x=tilt
   }else{
      box([2.44,2.69,.55],[0,4.22,1.79],rubber,.19)
      rail([0,4.9,2.22],[0,.17,2.94])
   }
   box([.82,-floor,.82],[0,floor/2,.46])
   box([.94,.51,6.6],[0,floor,1.25])
   for(const z of [-1.68,4.17])box([5.05,.38,.67],[0,floor,z])
   if(name==='machine'||name==='row'){
    const isRow=name==='row'
    const towerZ=isRow?7.84:-3.16
    box([2.39,12.49,1.25],[0,2.12,towerZ],0x303239,.24)
    box([2.07,5.73,1.32],[0,-.66,towerZ],rubber,.18)
    rail([0,7.86,towerZ],[0,8.23,isRow?7.5:1.2],.31)
    for(const s of [1,-1]){
      const [x,y,z]=L[6]
      const x1=(x+1)*s
      rail([0,7.96,towerZ],[x1,8.2,isRow?7.7:1.1],.23)
      rail([x1,8.15,isRow?7.7:1.1],[x1,y,z],.19,metal)
      rail([x1,y,z],[(x-.65)*s,y,z],.165,rubber)
      rail([x1,y,z],[x1,y+.26,z],.22,accent)
      rail([0,floor,towerZ],[0,floor,0])
    }
   }
   if(name==='legpress'){
     const z=L[2][2]
     for(const x of [-1.55,1.55]){
       rail([x,-1.52,-.92],[x,-1.52,11.2],.25,metal)
       rail([x,-1.5,z+.39],[x,1.6,z+1.25],.21)
     }
     box([5.63,4.88,.44],[0,1.84,z+1.44],0x363941).rotation.x=-.47
     box([5.03,.52,.67],[0,-1.58,10.85])
   }
 }
 let angle={knee:-64,press:63,machine:44,front:-38,lateral:-13,curl:28,crunch:74,plank:-69,bridge:112,kick:-111,bird:114,row:128,triceps:65,squat:47,legpress:59}[name]
 const el={knee:14,press:19,machine:11,crunch:15,plank:9,bird:10,bridge:11,squat:5}[name]||9
 const rad=Math.PI/180
 const camera=new T.OrthographicCamera(-10,10,7.5,-7.5,.1,180)
 const dir=V(Math.sin(rad*angle),Math.tan(rad*el),Math.cos(rad*angle)).normalize()
 camera.position.copy(dir.clone().multiplyScalar(60));camera.lookAt(0,0,0)
 camera.updateMatrixWorld()
 const bounds=new T.Box3()
 let minY=Infinity
 for(const obj of scene.children){
   obj.updateMatrixWorld()
   const m=camera.matrixWorldInverse.clone().multiply(obj.matrixWorld)
   const p=obj.geometry.attributes.position
   for(let i=0;i<p.count;i++){
      const v=V().fromBufferAttribute(p,i)
      minY=Math.min(minY,v.clone().applyMatrix4(obj.matrixWorld).y)
      bounds.expandByPoint(v.applyMatrix4(m))
   }
 }
 const center=bounds.getCenter(V()),size=bounds.getSize(V())
 const h=Math.max(size.x*.75,size.y)*1.075
 Object.assign(camera,{left:center.x-h*2/3,right:center.x+h*2/3,top:center.y+h/2,bottom:center.y-h/2})
 camera.updateProjectionMatrix()
 const light=(where,power,color=0xffffff)=>{
   const l=new T.DirectionalLight(color,power);l.position.copy(where.applyQuaternion(camera.quaternion));scene.add(l)
 }
 scene.add(new T.HemisphereLight(0xf1f4ff,0xb5a29e,1.12))
 light(V(-.6,1.15,1),2.43)
 light(V(1.3,.68,-.55),3.81,0xe5edff)
 light(V(-1,.28,-.91),2.7,0xffefdf)
 gl.render(scene,camera)
 const webp=gl.domElement.toDataURL('image/webp',.91)
 for(const o of scene.children){o.geometry?.dispose();o.material?.dispose()}
 return webp.split(',')[1]
}
