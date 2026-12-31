import * as T from 'three'
import {ease,randomStream} from './site.js'

export function garden(scene,site){
  const {port,l,r,w,front,back,access}=site
  const rand=randomStream(161),v=(...args)=>new T.Vector3(...args)
  const pos=[],colors=[]
  function tri(a,b,c,color){
    for(const p of [a,b,c]){
      pos.push(p.x,p.y,p.z)
      colors.push(color.r,color.g,color.b)
    }
  }
  const tones=['#4a622f','#52652d','#8b983d','#56733f','#907638','#537338','#334825']
  function plant(x,z,h,size) {
    const hue=new T.Color(tones[Math.floor(rand()*tones.length)])
    for(let i=0;i<14;i++){
      const a=i*2.399+rand()*.4,dx=Math.cos(a),dz=Math.sin(a),k=(i+1)/14
      const p=v(x+dx*.05,0,z+dz*.05),len=size*(.3+k*.58)
      const q=v(x+dx*len,h*(1.05-.83*k)*(.71+.4*rand()),z+dz*len)
      const t=p.clone().lerp(q,.62).add(v(0,.23*h,0))
      const d=.127*size,left=t.clone().add(v(-dz*d,-.04*h,dx*d)),right=t.clone().add(v(dz*d,-.04*h,-dx*d))
      const C=hue.clone().multiplyScalar(.6+rand()*.8)
      tri(p,t,left,C);tri(p,right,t,C.clone().multiplyScalar(.68))
      tri(t,q,left,C.clone().multiplyScalar(1.12));tri(t,right,q,C)
    }
  }
  for(let i=0;i<83;i++){
    const side=i%2===0?-1:1, edge=access.x+side*access.pathWidth/2
    const z=access.pathStart+.16+rand()*(7.25-access.pathStart-.16)
    const x=edge+side*(.105+rand()*.125)
    plant(x,z,(7.55-z)*(.17+rand()*.24),.09+rand()*.08)
    if(i%3===0){
      const h=.09+(7.53-z)*.36
      for(let j=0;j<7;j++){
        const a=j*.9
        tri(v(x,h,z),v(x+.055*Math.cos(a),h+.088,z+.067*Math.sin(a)),v(x+.041*Math.cos(a+1),h+.062,z+.049*Math.sin(a+1)),new T.Color(i%2?'#d28b62':'#feeece'))
      }
    }
  }
  for(let i=0;i<45;i++)plant(l+.3+rand()*(w-.6),-7.14+rand()*.39,.28+.59*rand(),.34)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const bed=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  bed.position.y=.08;bed.castShadow=bed.receiveShadow=true;scene.add(bed)
  const el=document.createElement('canvas')
  el.width=512;el.height=512
  const c=el.getContext('2d')
  c.scale(512/w,512/15);c.translate(r,7.5)
  for(const [x,z,X,Z] of [[l,back,r,front],[l,front,port,5.41],[r-.21,front,r,6.92],[l,5.38,port,7.41]]){
    c.fillStyle='#3b201682';c.shadowColor='#24140ca7';c.shadowBlur=20;c.fillRect(x,z,X-x,Z-z)
  }
  const ao=new T.Mesh(new T.PlaneGeometry(w,15),new T.MeshBasicMaterial({map:new T.CanvasTexture(el),transparent:true,depthWrite:false}))
  ao.position.y=.138;ao.rotation.x=-Math.PI/2;scene.add(ao)
  return t=>{
    ao.visible=t>1;ao.material.opacity=.79*ease(1,2.55,t)
    const k=ease(3.035,3.765,t)
    bed.visible=k>0;bed.scale.y=k
  }
}
