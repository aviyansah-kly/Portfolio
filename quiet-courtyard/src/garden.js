import * as T from 'three'
import {tree,wings,terraces,stones,ease,randomStream} from './site.js'

const tau=2*Math.PI, V=(...v)=>new T.Vector3(...v)
function brush(parent,lit=true){
  const pos=[],colors=[],indices=[]
  function tri(a,b,c,tint) {
    const n=pos.length/3
    for(const v of [a,b,c]){
      pos.push(v.x,v.y,v.z);colors.push(tint.r,tint.g,tint.b)
    }
    indices.push(n,n+1,n+2)
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices);g.computeVertexNormals()
    const mat=lit?new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}):new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
    const mesh=new T.Mesh(g,mat)
    mesh.castShadow=mesh.receiveShadow=lit
    parent.add(mesh)
  }
  return {tri,finish}
}
function crown(parent,rand,small){
  const twig=brush(parent),leaves=brush(parent)
  const bark=new T.Color('#63432a'), tips=[]
  function stem(a,b,r,s){
    const dir=b.clone().sub(a).normalize(),u=V(1,0,0).cross(dir).normalize(),v=dir.clone().cross(u)
    const count=r>.08?9:5
    function rim(c,w,i){
      const ang=i*tau/count
      return c.clone().addScaledVector(u,w*Math.cos(ang)).addScaledVector(v,w*Math.sin(ang))
    }
    for(let j=0;j<count;j++){
      const A=rim(a,r,j),B=rim(a,r,j+1),C=rim(b,s,j),D=rim(b,s,j+1)
      const tint=bark.clone().multiplyScalar(.62+rand()*.7)
      twig.tri(A,B,C,tint);twig.tri(B,D,C,tint)
    }
  }
  function fork(a,phi,dist,up,rad,level){
    const b=a.clone().add(V(Math.cos(phi)*dist,up,Math.sin(phi)*dist))
    const m=a.clone().lerp(b,.52).add(V((rand()-.5)*.21,-.067,(rand()-.5)*.21))
    stem(a,m,rad,rad*.74);stem(m,b,rad*.78,rad*.56)
    if(level===0){tips.push(b);return}
    for(let k=0;k<(level===2?3:2);k++){
      const p=phi+(k-1)*1.49+.24+rand()*.71
      fork(b,p,(.28+rand()*.58)*level**.31,(.1+rand()*.59)*level**.72,rad*.58,level-1)
    }
  }
  const A=V(0,0,0),B=V(-.12,.66,.05),C=V(.055,1.6,-.12),D=V(-.23,2.49,-.04)
  stem(A,B,.247,.165);stem(B,C,.174,.136);stem(C,D,.142,.104)
  for(let j=0;j<6;j++){
    const phi=j*2.4
    stem(V(Math.cos(phi)*.51,.01,Math.sin(phi)*.51),B,.022,.094)
    fork(j<2?C:D,phi,.53+rand()*.82,.78+rand()*1.23,.093,2)
  }
  fork(D,2.22,.35,1.91,.082,2)
  const palette=['#79722d','#9b8736','#b59240','#695f22','#7a772b','#55571d','#a86229']
  for(const center of tips){
    const size=.44+rand()*.51
    for(let j=0;j<(small?116:219);j++){
      const a=rand()*tau,r=size*Math.sqrt(rand()),l=.11+rand()*.179
      const shift=(rand()-.41)*.75*size+.19-r*.14
      const o=center.clone().add(V(Math.cos(a)*r,shift,Math.sin(a)*r))
      const p=a+rand()*1.3, dx=Math.cos(p)*l,dz=Math.sin(p)*l
      const h=(rand()-.54)*.23
      const left=o.clone().add(V(dx*.53+dz*.26,h*.64+.04,dz*.53-dx*.26))
      const right=o.clone().add(V(dx*.53-dz*.25,h*.5,dz*.53+dx*.25))
      const tip=o.clone().add(V(dx,h,dz))
      const col=new T.Color(palette[Math.floor(rand()*palette.length)]).multiplyScalar((.59+rand()*.58)*(.84+shift))
      leaves.tri(o,left,tip,col);leaves.tri(tip,right,o,col)
    }
  }
  twig.finish();leaves.finish()
}
function underplanting(group,rand,small) {
  const bed=brush(group)
  const colors=['#738448','#4e6228','#97a05d','#8e9343','#485728','#ba9d4a','#7e8a40']
  function tuft(x,z,s,broad){
    const c=new T.Color(colors[Math.floor(rand()*colors.length)])
    const count=broad?15:small?7:10
    for(let j=0;j<count;j++){
      const a=j*2.399+rand()*.43, d=Math.cos(a),e=Math.sin(a),r=s*(.61+.4*rand())
      const h=j/count, reach=r*(.22+.52*h),w=broad?r*.083:r*.043
      const base=V(x+d*.05*r,0,z+e*.05*r)
      const tip=V(x+d*reach,r*(1.05-.88*h),z+e*reach)
      const mid=base.clone().lerp(tip,.62).add(V(0,r*(.09+.29*h),0))
      const l=mid.clone().add(V(-e*w,-.02*r,d*w)),m=mid.clone().add(V(e*w,-.02*r,-d*w))
      const tone=c.clone().multiplyScalar(.7+rand()*.73)
      if(broad){
        bed.tri(base,l,mid,tone);bed.tri(mid,m,base,tone.clone().multiplyScalar(.67))
        bed.tri(l,tip,mid,tone.clone().multiplyScalar(1.22))
        bed.tri(mid,tip,m,tone.clone().multiplyScalar(.81))
      } else {
        bed.tri(base,l,m,tone);bed.tri(m,tip,l,tone)
      }
    }
  }
  for(let i=0;i<(small?960:1820);i++){
    let x=rand()*19.8-9.9,z=rand()*12.9-6.45
    const k=i%5
    if(k===0)x=-9.33-rand()*.73
    else if(k===1)x=9.05+rand()*.95
    else if(k===2)z=-5.85-rand()*.59
    else if(k===3){x=rand()*7.03+2.24;z=5.49+rand()*.78}
    else {x=rand()*2.48-.28;z=rand()*6.85-1.29}
    const tall=rand()>.91
    const scale=.62+.35*Math.sin(x*2+z*1.8)+.2*rand()
    tuft(x,z,tall?(.42+rand()*.65)*scale:(.18+rand()*.32)*scale,tall)
  }
  for(const [x,z] of [[4.9,5.9],[8.13,5.82],[1.67,3.1],[.24,1.2],[9.41,4.72],[-9.46,5.38]]){
    for(let i=0;i<6;i++)tuft(x+.6*rand()-.3,z+.29*rand(),.53+rand()*.57,true)
  }
  for(let i=0;i<16;i++)tuft(-9.53+rand()*.17,rand()*10-4.42,.72+rand()*.79,true)
  for(let i=0;i<640;i++){
    const a=rand()*tau, d=.44+rand()*2.1,x=tree[0]+Math.cos(a)*d,z=tree[1]+Math.sin(a)*d*1.7
    if(x<-.62||x>2.39||z<-1.71)continue
    const r=.017+rand()*.067,c=new T.Color(rand()>.5?'#9c8d73':'#72654f')
    const top=V(x,.8*r,z),A=V(x-r,0,z),B=V(x+r,0,z),C=V(x,0,z+r),D=V(x,0,z-r)
    bed.tri(A,top,C,c);bed.tri(B,top,C,c);bed.tri(A,top,D,c);bed.tri(B,top,D,c)
  }
  bed.finish()
}

// Soft contact, independent of the angle of the late afternoon sun.
function shade(scene,plants=false){
  const el=document.createElement('canvas');el.width=1024;el.height=700
  const c=el.getContext('2d');c.scale(1024/21.1,700/14.4);c.translate(10.55,7.2)
  const zone=(x,z,X,Z,n=22,alpha=.46)=>{
    c.save();c.shadowColor='rgba(46,31,12,'+alpha+')';c.shadowBlur=n
    c.fillStyle='#37240f66';c.fillRect(x,z,X-x,Z-z);c.restore()
  }
  if(!plants){
  for(const w of wings)zone(w.x,w.back,w.end,w.front,52,.72)
  for(const t of terraces)zone(...t,24,.62)
  for(const s of stones)zone(...s,6,.66)
  } else for(const [x,z,X,Z] of [[-10.2,-6.81,-9.45,6.06],[9.4,-6.9,10.34,5.9],[2.41,5.62,9.63,6.08],[-.25,-1.36,2.1,5.38],[-9.44,-6.86,9.37,-6.06]])
    zone(x,z,X,Z,29,.72)
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(el),transparent:true,depthWrite:false})
  const plane=new T.Mesh(new T.PlaneGeometry(21.1,14.4),mat)
  plane.rotation.x=-Math.PI/2;plane.position.y=.026;scene.add(plane)
  return plane
}
export function garden(scene,small) {
  const rand=randomStream(89)
  const canopy=new T.Group(),ground=new T.Group(),ao=shade(scene),bed=shade(scene,true)
  canopy.position.set(tree[0],.022,tree[1])
  ground.position.y=.025;scene.add(canopy,ground)
  let ready=false
  return t=>{
    ao.visible=t>.5;ao.material.opacity=ease(.5,1.45,t)*.81
    if(t>3.07&&!ready){
      crown(canopy,rand,small);underplanting(ground,rand,small);ready=true
    }
    const a=ease(3.08,3.77,t), b=ease(3.09,3.71,t)
    bed.visible=b>.001;bed.material.opacity=b*.81
    canopy.visible=a>.001;ground.visible=b>.001
    canopy.scale.set(a*.91,a*1.045,a*.91);ground.scale.y=b
  }
}
