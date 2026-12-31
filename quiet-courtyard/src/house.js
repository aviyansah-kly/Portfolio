import {wings,walls,openings,posts,terraces,steps,stones,screens,boundary,randomStream} from './site.js'
import {workshop} from './finish.js'

export function house(scene) {
  const {box,stage,finish}=workshop(scene)
  const rand=randomStream(377)
  const mid=(a,b)=>(a+b)*.5, F=.54
  function slab(key,[x,z,X,Z],bottom,thickness,inset=0,opt){
    box(key,mid(x,X),bottom+thickness/2,mid(z,Z),X-x-2*inset,thickness,Z-z-2*inset,opt)
  }
  function run(key,[x,z,X,Z],bottom,height,depth,opt,lap=0){
    box(key,mid(x,X),bottom+height/2,mid(z,Z),X===x?depth:X-x+lap,height,Z===z?depth:Z-z+lap,opt)
  }
  const wingAt=x=>wings[x<=-3.5?0:x>=3.5?1:2]
  function ceiling(x,w=wingAt(x)){
    return F+w.h+w.pitch*(x-mid(w.x,w.end))
  }
  const shade={tint:.88,top:.62}
  // Earth, pad footings, grade beams and slab.
  stage(.12,.42,-.08)
  slab('footing',boundary,-.28,.22)
  slab('gravel',boundary,-.064,.084)
  stage(.2,.54,.02)
  for(const [x,z] of posts)box('footing',x,.143,z,.65,.25,.65)
  for(const w of wings){
    const {x,end:X,back:z,front:Z}=w
    stage(.33,.68,.02)
    for(const r of [[x,z,X,z],[x,Z,X,Z],[x,z,x,Z],[X,z,X,Z]])run('footing',r,.025,.32,.3,{},.26)
    stage(.49,.82,.33)
    slab('concrete',[x-.14,z-.14,X+.14,Z+.14],.33,.182)
    slab('floor',[x-.11,z-.11,X+.11,Z+.11],.511,.029)
  }
  stage(.65,.95,.02)
  for(const r of terraces) {
    slab('footing',r,.02,.4,.105)
    slab('edge',r,.417,.073)
    const [x,z,X,Z]=r,n=Math.ceil((X-x)/.94),m=Math.ceil((Z-z)/.94)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const dx=(X-x)/n,dz=(Z-z)/m,a=x+i*dx,b=z+j*dz
      slab('floor',[a,b,a+dx,b+dz],.49,.045,.006,{tint:.78+rand()*.22})
    }
  }
  for(const [i,r] of steps.entries()){
    stage(.77-i*.042,.99-i*.032,.02)
    slab('slate',r,.021,.322-i*.118,.043)
    slab('edge',r,.34-i*.118,.069)
  }
  for(const r of stones)slab('slate',r,.021,.04)
  // The outside posts carry the pitched rafters, with a lower, recessed link.
  stage(1.015,1.37,F)
  for(const [x,z] of posts){
    const h=ceiling(x)-F
    box('concrete',x,F+h/2,z,.242,h,.242,shade)
  }
  for(const w of wings) {
    const {x,end:X,front:Z,back:z,pitch}=w, cx=mid(x,X),cz=mid(z,Z)
    stage(1.35,1.59,F+w.h-.31)
    for(const a of [x,X])box('teak',a,ceiling(a,w)-.155,cz,.18,.31,Z-z+.34,{grain:true})
    for(const b of w.pitch?[z,-3.25,x<0?1.2:.28,Z]:[z,Z])
      box('teak',cx,F+w.h-.15,b,X-x+.69,.30,.196,{slope:pitch,grain:true})
  }
  stage(1.48,1.84,F)
  for(const [x,z,X,Z] of [...walls.slice(2),[-8.9,-5.5,-3.5,-5.5],[-3.5,-5.5,-1.15,-5.5],[.35,-5.5,3.5,-5.5],[3.5,-5.5,8.6,-5.5]]){
    const w=wingAt(mid(x,X)), h=ceiling(mid(x,X),w)-F-.06
    run('concrete',[x,z,X,Z],F,h,.21,{...shade,slope:w.pitch},.21)
    // Shadow line at the slab and wall junction.
    run('joint',[x,z,X,Z],F,.035,.214,{tint:.67},.21)
  }
  // Built-up, vented eaves. The two slopes rise towards the court.
  for(const [i,w] of wings.entries()){
    const {back,front,pitch:slope}=w
    const x=w.x-[.83,1.14,.04][i],X=w.end+[1.14,.83,.04][i]
    const z=back-.76,Z=front+[1.08,1.16,.94][i]
    const W=X-x,D=Z-z, cx=mid(x,X),cz=mid(z,Z), y=ceiling(cx,w)
    for(let b=z+.18;b<Z;b+=.59){
      const row=Math.floor((b-z)*.5)
      stage(1.69+row*.034,1.79+row*.034,y-.075)
      box('teak',cx,y-.075,b,W-.18,.15,.081,{slope,grain:true})
    }
    stage(2.015+i*.037,2.28+i*.037,z,'z')
    box('lining',cx,y+.012,cz,W,.044,D,{slope})
    box('dark',cx,y+.097,cz,W-.015,.13,D-.035,{slope})
    box('roof',cx,y+.192,cz,W+.046,.066,D+.046,{slope})
    for(const b of [z,Z]){
      box('bronze',cx,y+.107,b,W+.05,.206,.065,{slope})
      box('seam',cx,y+.229,b,W+.086,.057,.082,{slope})
      box('oak',cx,y+.009,b,W+.05,.043,.067,{slope,grain:true})
    }
    for(const a of [x,X]){
      box('bronze',a,ceiling(a,w)+.089,cz,.073,.219,D+.05)
      box('seam',a,ceiling(a,w)+.226,cz,.094,.057,D+.083)
    }
    for(let b=z+.08;b<Z;b+=.462)box('seam',cx,y+.246,b,W+.024,.046,.032,{slope})
  }

  for(const [x,z,X,Z,n] of openings){
    const w=wingAt(mid(x,X)),slope=w.pitch,h=ceiling(mid(x,X),w)-F-.295
    stage(2.16,2.46,F)
    for(const b of [F,F+h-.083])run('frame',[x,z,X,Z],b,.084,.152,{slope:b===F?0:slope})
    for(let j=0;j<=n;j++){
      const a=x+(X-x)*j/n,b=z+(Z-z)*j/n,H=ceiling(a,w)-F-.27
      box('frame',a,F+H/2,b,x===X?.124:.059,H,z===Z?.124:.059)
      if(j===n)break
      const A=a+(X-x)/n,B=b+(Z-z)/n
      const open=(x===-3.5&&j>0&&j<n-1)||(x===3.5&&z===.55&&j===1)
      stage(2.26,2.59,F)
      if(!open)run('glass',[a,b,A,B],F+.04,ceiling(mid(a,A),w)-F-.385,.016,{slope:slope/2})
      if(j===1)box('bronze',a+.051,F+1.06,b+.064,.033,.5,.038)
      stage(2.16,2.46,F)
    }
  }
  stage(2.18,2.55,F)
  box('oak',-.39,F+1.26,-5.5,1.47,2.52,.122,shade)
  box('concrete',-.4,F+2.693,-5.5,1.5,.36,.21)
  box('teak',5.5,F+1.17,-3.17,.069,2.34,.89)
  box('teak',4.82,F+1.17,-1.95,.94,2.34,.069)
  box('dark',-.91,F+1.13,-5.405,.043,.74,.072)
  for(const [x,z,X,Z,n] of screens){
    for(let i=0;i<=n;i++){
      const a=x+(X-x)*i/n,b=z+(Z-z)*i/n
      const h=ceiling(a,x<0?wings[0]:wings[1])-F-.16
      stage(2.24+i/n*.22,2.75+i/n*.17,F)
      box(i%4?'oak':'teak',a,F+h/2,b,.064,h,.166,{angle:x===X?1.38:-.2,tint:.81+rand()*.19,top:.6})
    }
    for(const y of [F+.07,F+2.77])run('bronze',[x,z,X,Z],y,.043,.066)
  }
  stage(2.22,2.63,F)
  // Low joinery and linen curtains leave a view into the living room.
  box('oak',-6.2,F+.436,-4.99,5.11,.872,.7,shade)
  box('floor',-6.2,F+.898,-4.99,5.15,.052,.72)
  box('oak',-8.42,F+.438,-3.07,.68,.87,3.16)
  box('oak',-6.22,F+.44,-2.47,.88,.88,2.15)
  box('floor',-6.22,F+.916,-2.47,.98,.071,2.26)
  for(let i=0;i<3;i++){
    box('teak',-5.46,F+.34,-3.18+i*.71,.36,.68,.36)
    box('fabric',-5.46,F+.685,-3.18+i*.71,.39,.065,.39)
  }
  box('dark',-4.98,F+.12,2.54,.94,.24,2.95)
  for(let j=0;j<3;j++){
    box('fabric',-4.98,F+.35,1.625+j*.91,.96,.25,.89)
    box('fabric',-4.58,F+.53,1.625+j*.91,.23,.69,.89)
  }
  box('fabric',-5.31,F+.27,3.74,1.7,.54,.59)
  box('teak',-6.34,F+.17,2.49,.71,.33,.69)
  box('oak',-6.34,F+.365,2.49,1.05,.067,1.03)
  box('dark',-8.48,F+.27,2.52,.61,.54,3.95)
  box('oak',7.26,F+.201,2.12,2.23,.4,1.91)
  box('fabric',7.26,F+.55,2.12,2.18,.31,1.89)
  for(const z of [1.68,2.56])box('fabric',8.05,F+.75,z,.45,.17,.76)
  box('oak',8.29,F+.77,2.12,.13,1.54,2.1)
  box('oak',8.18,F+1.33,-.83,.58,2.66,1.98)
  for(const [a,b,count] of [[-7.01,5.12,12],[5.71,4.21,16],[3.73,2.72,13]]){
    for(let i=0;i<count;i++){
      const x=a===3.73?a+i%2*.05:a+i*.073,z=a===3.73?b+i*.073:b+i%2*.052,H=ceiling(x)-F-.36
      box('fabric',x,F+H/2,z,.078,H,.078,{tint:i%2?.61:.94,top:.43})
    }
  }
  for(const [x,z] of [[-6.21,-2.04],[-6.21,-2.91],[-6.34,2.49],[8,.67],[8,3.48]]){
    const h=ceiling(x)-F
    box('frame',x,F+h*.79,z,.012,h*.42,.012)
    box('bronze',x,F+h*.59,z,.38,.127,.38)
    box('light',x,F+h*.59-.072,z,.354,.042,.354)
  }
  for(let j=0;j<8;j++){
    box('slate',-6.18,.544,.33+j*.66,5.11,.004,.008)
    box('slate',4.19+j*.59,.544,1.1,.008,.004,6.32)
  }
  for(let i=0;i<2;i++){
    box('teak',-.84+i*1.91,F+.207,-2.68,.098,.41,.36)
  }
  box('oak',.12,F+.45,-2.68,2.18,.085,.44,{grain:true})
  return finish()
}
