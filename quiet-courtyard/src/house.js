import * as T from 'three'
import {workshop} from './finish.js'
import {randomStream} from './site.js'

// A masonry bay, a covered drive and a mansard roof share one set of axes.
export function house(scene,site){
  const {box,sculpt,stage,finish}=workshop(scene)
  const {id,w,l,r,port,front:f,back:b,entry,access,lines,upstairs,posts,stair,round,windows}=site
  const grand=id===149,compact=id===98,rand=randomStream(712)
  const F=.32,U=3.73,E=7.18,top=compact?9.06:9.77
  const depth=f-b,mid=(b+f)/2
  function panel(key,left,right,bottom,high,z,d=.16,opt={}){
    box(key,(left+right)/2,(bottom+high)/2,z,right-left,high-bottom,d,opt)
  }
  function span(key,x,y,z,X,Y,Z,depth=.11){
    box(key,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,X-x||depth,Y-y||depth,Z-z||depth)
  }
  function rod(key,x,y,X,Y,z,width=.022,d=width){
    box(key,(x+X)*.5,(y+Y)*.5,z,Math.hypot(Y-y,X-x)+width*.32,width,d,{roll:Math.atan2(Y-y,X-x)})
  }
  // Projecting mouldings use five distinct profiles and a thin recessed shadow joint.
  function crown(key,a,A,y,z,s=1,deep=.27){
    let v=y
    for(const [out,h] of [[.03,.064],[.082,.046],[.103,.081],[.134,.043],[.184,.078]]){
      const p=out*s
      box(key,(a+A)/2,v+h*s/2,z+p*.48,A-a+p*2,h*s,deep+p,{tint:.86,top:1})
      v+=h*s
    }
  }
  function glaze(x,y,z,width,h,columns=2,rows=4,outer='edge'){
    const a=x-width/2,A=x+width/2,base=y-h/2
    const upper=y>4&&y<7, Z=z-(upper?1.38:.38), depth=z-Z
    // Build a small furnished room behind the actual window aperture.
    // The facade pieces are cut around the same opening below.
    box('room',x,y,Z,width+.36,h+.16,.10)
    box('oak',x,base-.025,Z+depth*.50,width+.33,.08,depth)
    for(const side of [-1,1]){
      box('room',x+side*(width/2+.09),y,Z+depth*.50,.11,h,depth)
      for(let j=0;j<3;j++)box('linen',x+side*(width*.445-j*.026),y,z-.27,.033,h*.94,.055,{tint:.76+j*.1})
    }
    if(upper){
      const sofaW=width*.66, Y=base+h*.18
      box('roomTextile',x,Y,Z+.39,sofaW,.23,.39)
      box('roomTextile',x,Y+.18,Z+.18,sofaW,.35,.16,{tint:.86})
      for(const side of [-1,1]){
        box('roomTextile',x+side*sofaW*.46,Y+.12,Z+.386,.12,.24,.405)
        box('linen',x+side*sofaW*.22,Y+.20,Z+.286,.15,.17,.12)
      }
      box('oak',x-width*.12,base+h*.094,Z+.69,width*.38,.055,.26)
      box('frame',x-width*.12,base+h*.043,Z+.69,.085,.18,.085)
      box('oak',x+width*.31,y+h*.16,Z+.12,width*.23,h*.26,.045)
      box('roomArt',x+width*.31,y+h*.16,Z+.151,width*.18,h*.207,.028)
      box('bronze',x-width*.27,y+h*.28,Z+.58,.024,h*.45,.024)
      const shade=new T.ConeGeometry(Math.min(.16,width*.145),.19,20,1,true)
      sculpt('roomLamp',shade,x-width*.27,y+h*.067,Z+.58,false)
      sculpt('roomLamp',new T.SphereGeometry(.039,12,8),x-width*.27,y+h*.051,Z+.58,false)
    }
    box('glass',x,y,z+.085,width,h,.014)
    for(let i=0;i<=columns;i++)box('frame',a+width*i/columns,y,z+.113,i===0||i===columns||i===columns/2?.052:.021,h+.05,.064)
    for(let j=0;j<=rows;j++)box('frame',x,base+h*j/rows,z+.115,width+.025,j===0||j===rows?.059:.023,.059)
    for(const p of [-1,1]){
      box(outer,x+p*(width/2+.106),y,z+.122,.12,h+.32,.215)
      box(outer,x+p*(width/2+.187),y,z+.102,.046,h+.38,.225)
      box(outer,x,y+p*(h/2+.109),z+.125,width+.367,.13,.209)
      box(outer,x,y+p*(h/2+.197),z+.146,width+.43,.048,.265)
    }
  }
  function oculus(x,y,z,radius){
    for(const [rad,thick,d,key] of [[radius+.055,.07,.064,'reveal'],[radius+.032,.047,.111,'edge'],[radius,.039,.115,'frame']])
      sculpt(key,new T.TorusGeometry(rad,thick,7,44),x,y,z+d)
    sculpt('linen',new T.CircleGeometry(radius,44),x,y,z+.02)
    sculpt('glass',new T.CircleGeometry(radius,44),x,y,z+.05,false)
    box('frame',x,y,z+.128,radius*2,.044,.051)
    box('frame',x,y,z+.13,.044,radius*2,.05)
  }
  function arch(x,z,y,radius,outer=.21){
    for(const [rad,thick,d,key] of [[radius+outer*.5,outer*.5,.07,'shell'],[radius+.036,.038,.145,'edge'],[radius+.134,.033,.153,'edge']]){
      sculpt(key,new T.TorusGeometry(rad,thick,8,44,Math.PI),x,y,z+d)
    }
  }
  function railing(x,y,z,width,h){
    for(let j=0;j<2;j++)box('frame',x,y+j*h,z,width,.046,.046)
    const n=Math.round(width/.22)
    for(let j=0;j<=n;j++)box('frame',x-width/2+width*j/n,y+h/2,z,j===0||j===n?.041:.018,h,.031)
    // Paired scrolls are drawn in real depth, in front of the glazing.
    const bays=Math.max(1,Math.round(width/.46))
    for(let j=0;j<bays;j++)for(const sign of [-1,1]){
      const center=x-width/2+(j+.5)*width/bays
      let X=center,Y=y+h*.5
      for(let i=0;i<=17;i++){
        const p=i/17,a=1.6*Math.PI*p,r=.139*(1-p*.85)
        const xx=center+sign*Math.sin(a)*r,yy=y+h*(.5+sign*.24)-sign*Math.cos(a)*r
        rod('frame',X,Y,xx,yy,z+.021,.015);X=xx;Y=yy
      }
    }
  }
  stage(.12,.39,-.23)
  box('slate',0,-.12,0,w+.04,.22,15.04)
  box('paver',0,-.035,0,w,.094,15)
  stage(.27,.59,.012)
  for(const [x,z] of posts)box('reveal',x,.103,z,.54,.18,.54)
  for(const [x,z,X,Z] of lines)span('reveal',x,.022,z,X,.195,Z,.194)
  stage(.5,.82,.167)
  box('shell',0,.227,mid,w,.132,depth)
  box('floor',0,.301,mid,w,.037,depth)
  // Starter courses follow the wall axes so the rooms remain legible above the slab.
  stage(.79,.98,.319)
  for(const [x,z,X,Z] of lines){
    const offset=x===X?(x===l?.08:x===r?-.08:0):0
    box('basalt',(x+X)*.5+offset,.355,(z+Z)*.5,X-x||.151,.072,Z-z||.151,{tint:.6})
  }
  for(const [x,z] of posts)box('basalt',x,.385,z,.206,.131,.206,{tint:.43})
  stage(.65,.96,0)
  const walk=(port+r)*.5
  box('slate',walk,.063,(f+7.5)/2,r-port,.107,7.5-f)
  for(let j=0;j<10;j++)for(let i=0;i<12;i++){
    const dx=(r-port)/12
    box('paver',port+(i+.5)*dx,.116,f+.257+.514*j,dx-.012,.031,.505,{tint:.65+rand()*.33})
  }
  // A continuous street-to-door route: paving, three low risers and a level landing.
  const {x:doorX,pathWidth,doorWidth,landingEnd,stepDepth,steps,pathStart}=access
  const walkL=doorX-pathWidth/2,walkR=doorX+pathWidth/2,grade=.035
  box('floor',doorX,F/2,(f+landingEnd)/2,pathWidth,F,landingEnd-f)
  for(let j=0;j<steps;j++){
    const h=F-(F-grade)*(j+1)/(steps+1),z=landingEnd+(j+.5)*stepDepth
    box('reveal',doorX,h/2,z,pathWidth,h,stepDepth)
    box('floor',doorX,h-.018,z+.004,pathWidth+.014,.036,stepDepth+.014)
  }
  const tileN=4,dz=(7.5-pathStart)/tileN
  box('reveal',doorX,.012,(pathStart+7.5)/2,pathWidth,.023,7.5-pathStart)
  for(let j=0;j<tileN;j++)box('floor',doorX,.027,pathStart+(j+.5)*dz,pathWidth-.009,.019,dz-.014,{tint:.90+j*.018})
  for(const [a,b] of [[l+.022,walkL-.012],[walkR+.012,port-.024]])
    box('grass',(a+b)/2,.041,(pathStart+7.45)/2,b-a,.064,7.45-pathStart)
  box('grass',0,.048,(b-7.5)/2,w-.03,.073,b+7.5)
  for(const [row,y] of [[lines,F],[upstairs,U]]){
    const j=y===F?0:.49
    stage(1+j,1.31+j,y)
    for(const [x,z] of posts)box('shell',x,y+1.63,z,.184,3.26,.184)
    stage(1.245+j,1.397+j,y+2.98)
    for(const z of [b+.09,b+3.63,f-.09])box('shell',0,y+3.16,z,w,.33,.18)
    for(const x of [l+.09,site.split,r-.09])box('shell',x,y+3.16,mid,.184,.33,depth)
    stage(1.27+j,1.53+j,y)
    for(const [x,z,X,Z] of row){
      if(z===f&&Z===f)continue
      const wallX=x===X&&x===l?l+.08:x===X&&x===r?r-.08:x
      span('shell',wallX,y,z,x===X?wallX:X,y+3.23,Z,.16)
    }
    if(!j){
      stage(1.4,1.61,U-.18)
      box('floor',0,U-.093,mid,w,.186,depth)
      stage(1.26,1.6,F)
      for(let n=0;n<16;n++)box('floor',stair+.5,F+(n+1)*.207,f-3.244+n*.196,.95,.11,.207)
    }
  }
  stage(2.01,2.26,F)
  panel('shell',port,r,F,U,f+.01,.176,{top:.64})
  panel('reveal',l,doorX-doorWidth/2,F,U,f+.021,.174)
  panel('reveal',doorX+doorWidth/2,port,F,U,f+.021,.174)
  panel('reveal',doorX-doorWidth/2,doorX+doorWidth/2,F+2.48,U,f+.021,.174)
  for(let j=0;j<6;j++)box('reveal',walk,.66+j*.48,f+.104,r-port,.013,.018)
  // Portico with a genuinely open arch on 149.
  const porchZ=4.58, archY=2.655
  const hood=grand?'shell':'basalt'
  for(const p of [l+.112,port-.104]){
    box(hood,p,1.964,(porchZ+f)/2,.206,3.38,porchZ-f+.13)
    box(hood,p,2.056,porchZ,.235,3.58,.27)
    box(hood,p,.44,porchZ,.269,.266,.317)
  }
  if(grand){
    const rad=.779
    const shape=new T.Shape()
    shape.moveTo(-1.008,0);shape.lineTo(-1.008,1.34);shape.lineTo(1.008,1.34)
    shape.lineTo(1.008,0);shape.lineTo(rad,0);shape.absarc(0,0,rad,0,Math.PI,false);shape.closePath()
    sculpt('shell',new T.ExtrudeGeometry(shape,{depth:.23,bevelEnabled:false,curveSegments:27}),entry-.06,archY,porchZ-.113)
    arch(entry-.06,porchZ+.08,archY,rad)
    for(const s of [-1,1]){
      box('shell',entry-.06+s*(rad+.103),(archY+F)/2,porchZ,.206,archY-F,.24)
      for(const off of [.038,.135])box('edge',entry-.06+s*(rad+off),(archY+F)/2,porchZ+.225,.063,archY-F,.066)
    }
  }else panel(hood,l,port,3.27,3.97,porchZ,.235)
  box(hood,(port+l)/2,3.829,(porchZ+f)/2,port-l,.31,porchZ-f)
  crown(hood,l+.06,port-.06,3.89,porchZ,1.36)
  stage(2.19,2.56,F)
  // The front door has its own threshold and timber leaf, not a window grid.
  const doorZ=f+.072,zGlass=doorZ-.02,doorH=2.43,a=doorX-doorWidth/2,A=doorX+doorWidth/2
  box('floor',doorX,F+.006,f+.11,doorWidth,.028,.27)
  for(const x of [a+.031,A-.031])box('oak',x,F+doorH/2,doorZ,.068,doorH,.17)
  box('oak',doorX,F+doorH,doorZ,doorWidth,.078,.17)
  box('oak',a+.441,F+1.19,doorZ,.793,2.34,.108)
  for(let j=0;j<5;j++)box('bronze',a+.154+j*.143,F+1.19,doorZ+.056,.009,2.29,.008)
  box('frame',A-.277,F+1.19,doorZ,.038,2.34,.14)
  box('glass',A-.161,F+1.19,zGlass,.222,2.34,.014)
  box('oak',A-.161,F+.083,doorZ,.228,.14,.12)
  box('room',doorX,F+1.24,f-.95,doorWidth+.05,2.48,.11)
  box('oak',doorX,F-.005,f-.443,doorWidth,.033,.90)
  box('bronze',a+.21,F+1.19,doorZ+.107,.042,.59,.068)
  box('roomLamp',doorX,F+2.48,f+.4,.31,.027,.078)
  for(const x of round)oculus(x,1.938,f+.126,.439)
  // Side walls continue up past the drive. Their stepped tops lead into the cornice.
  stage(2.044,2.425,.11)
  for(const s of [-1,1]){
    const x=s*(r-.094),height=s===1?3.41:3.02
    const last=s===1?6.84:4.72
    const side=new T.Shape()
    side.moveTo(f,.11);side.lineTo(last,.11);side.lineTo(last,height)
    side.bezierCurveTo(last-.72,height,f+.51,height+.18,f+.414,7.12)
    side.lineTo(f,7.12);side.closePath()
    const profile=new T.ExtrudeGeometry(side,{depth:.181,bevelEnabled:false,curveSegments:18})
    profile.rotateY(-Math.PI/2)
    sculpt('shell',profile,x+.09,0,0)
    box('shell',x,5.21,f+.242,.184,3.97,.47)
  }
  const zEnd=6.91,cz=(f+zEnd)/2
  stage(2.35,2.65,3.055)
  const awning=compact?'basalt':'shell'
  for(const x of [port-.036,r-.108])box(awning,x,3.217,cz,.168,.265,zEnd-f)
  box(awning,walk,3.272,cz,r-port,.143,zEnd-f)
  for(let i=1;i<=4;i++){
    const cx=port+(r-port)*i/5
    box('reveal',cx,3.178,cz,(r-port)/5-.1,.05,zEnd-f-.46)
    for(let j=0;j<3;j++)box('soffit',cx,3.139,f+.93+1.287*j,(r-port)/5-.15,.039,1.187)
    for(const z of [f+.89,zEnd-.575])box('glow',cx,3.103,z,.098,.041,.099)
  }
  panel(awning,port-.101,r,3.109,3.314,zEnd,.206)
  crown(awning,port-.11,r-.072,3.276,zEnd,.98)
  stage(2.07,2.32,U)
  const tall=windows.map(([x,width,y,h])=>[x-width/2,x+width/2,y-h/2,y+h/2])
  // Split every solid facade layer into bands around the tall window openings.
  function wall(key,a,A,y,Y,z,d,opt={}){
    if(!(A>a&&Y>y))return
    const cut=tall.filter(([x,X,low,hi])=>x<A&&X>a&&low<Y&&hi>y)
    const levels=[...new Set([y,Y,...cut.flatMap(([, ,low,hi])=>[Math.max(y,low),Math.min(Y,hi)])])].sort((u,v)=>u-v)
    for(let i=1;i<levels.length;i++){
      const low=levels[i-1],hi=levels[i],middle=(low+hi)/2
      let cursor=a
      for(const [x,X] of cut.filter(([, ,bottom,top])=>middle>bottom&&middle<top).sort((u,v)=>u[0]-v[0])){
        if(x>cursor+.0001)panel(key,cursor,Math.min(x,A),low,hi,z,d,opt)
        cursor=Math.max(cursor,X)
      }
      if(A>cursor+.0001)panel(key,cursor,A,low,hi,z,d,opt)
    }
  }
  wall('shell',l,r,5.39-1.675,5.39+1.675,f+.034,.215)
  for(let j=0;j<6;j++)wall('reveal',l+.06,r-.06,4.154+j*.48,4.166+j*.48,f+.15,.021)
  const high=grand?'basalt':'shell'
  if(!compact){
    const a=l+1.487,A=r-1.487
    wall(high,a,A,U,6.96,f+.364,.443)
    for(const x of [a+.14,A-.14])wall(high,x-.1155,x+.1155,3.765,6.935,f+.622,.18)
    for(let j=0;j<5;j++)wall(grand?'rim':'reveal',a+.235,A-.235,4.2235+j*.496,4.2365+j*.496,f+.59,.025)
    crown(high,a-.06,A+.06,6.62,f+.69,1.31)
    crown(high,a-.142,A+.142,6.979,f+.711,.85)
    crown(high,a+.07,A-.07,3.491,f+.671,.83)
    for(const x of [l+.811,r-.811])oculus(x,5.22,f+.178,grand?.469:.4)
    for(const x of [-1.12,0,1.12])box('bronze',x,3.424,f+.652,.18,.233,.37)
  }else{
    wall('basalt',l+.37,-.106,U,7.25,f+.425,.55)
    for(let j=0;j<16;j++)wall('edge',.1105+j*.15,.1515+j*.15,3.844,7.042,f+.172,.061)
    crown('basalt',l+.219,-.094,6.99,f+.712,1.26)
    crown('basalt',l+.139,.067,7.288,f+.727,.78)
  }
  stage(2.315,2.696,U)
  for(const [x,ww,y,hh] of windows){
    const exposed=compact&&x>0
    glaze(x,y,f+(exposed?.226:compact?.721:.613),ww,hh,ww>1.6?4:2,5,exposed?'shell':compact?'rim':grand?'rim':'edge')
  }
  if(grand)railing(.971,3.858,f+1.016,2.071,.921)
  if(compact)railing(-1.33,4.109,f+1.025,1.555,1.021)
  // Hipped mansard with lapped courses, raised hips, dormer and cap.
  stage(2.08,2.33,E-.293)
  box('shell',0,E-.071,mid+.065,w-.133,.179,depth+.882)
  crown('edge',l+.237,r-.237,6.914,f+.307,1.008)
  stage(2.285,2.755,E)
  const R=r-.302,Z=f+.393,ledge=compact?.61:.942,H=top-E,n=compact?7:9
  const theta=-Math.atan(ledge/H),h=H/n
  // Roof returns on both sides meet the tiled front at a diagonal hip.
  for(let j=0;j<n;j++){
    const p=(j+.5)/n,xx=R-p*ledge,Y=E+(j+.5)*h,zz=Z-p*ledge
    const N=Math.ceil(xx*2/.71),spanW=(2*xx)/N
    box('seam',0,Y,zz-.081,xx*2+.04,h/Math.cos(theta)+.02,.144,{tilt:theta})
    for(let i=0;i<N;i++){
      box('roof',-xx+(i+.5)*spanW,Y+.011,zz+.029,spanW-.009,h/Math.cos(theta)-.015,.1,{tilt:theta,tint:.72+rand()*.31,top:.704})
    }
    for(const s of [-1,1])box('roof',s*xx,Y,mid+.21,.117,h/Math.cos(theta)+.016,zz-b-ledge*p,{roll:-theta*s,tint:.77})
    box('roof',0,Y,b+p*ledge,2*xx,h/Math.cos(theta)+.01,.118,{tilt:-theta})
  }
  for(const s of [-1,1])for(const q of [0,1.41]){
    if(compact&&q)continue
    const steps=22
    for(let j=0;j<steps;j++){
      const p=(j+.5)/steps
      box('seam',s*(R-q-ledge*p),E+p*H,Z-p*ledge+.078,.145,H/steps+.027,.142,{tilt:theta,roll:-theta*s})
    }
  }
  stage(2.635,2.873,top-.14)
  box('shell',0,top,mid+.206,(R-ledge)*2+.188,.179,depth-ledge*2+.619)
  crown('edge',-R+ledge-.058,R-ledge+.058,top-.065,Z-ledge,1.057)
  if(!compact){
    stage(2.37,2.829,E)
    const z=Z+.017,a=grand?1.051:.929
    box(grand?'shell':'basalt',0,E+.737,z-.329,a*2,1.513,.809)
    crown(grand?'edge':'rim',-a,a,E+1.441,z+.084,.819)
    if(grand){
      const rad=.647,y=E+.475
      sculpt('frame',new T.CircleGeometry(rad,36,0,Math.PI),0,y,z+.104,false)
      sculpt('glass',new T.CircleGeometry(rad,36,0,Math.PI),0,y,z+.116,false)
      sculpt('frame',new T.TorusGeometry(rad,.047,8,38,Math.PI),0,y,z+.134)
      arch(0,z+.057,y,rad+.055,.158)
      box('glass',0,E+.219,z+.141,rad*2,.536,.076)
      for(let i=-2;i<=2;i++){
        const x=i*rad*.5,h=.482+Math.sqrt(rad*rad-x*x)
        box('frame',x,E+h/2,z+.19,.031,h,.05)
      }
      for(const off of [.207,.475,.718]){
        const w=2*Math.sqrt(rad*rad-Math.max(0,off-.475)**2)
        box('frame',0,E+off,z+.189,w,.033,.046)
      }
      crown('edge',-1.34,1.34,E-.08,z+.11,.65)
    }else glaze(0,E+.65,z+.096,.951,1.119,2,2,'rim')
  }
  return finish()
}

