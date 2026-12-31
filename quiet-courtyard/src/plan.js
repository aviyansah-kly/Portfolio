import {randomStream} from './site.js'

// The first sheet stays registered to the plot. The adjoining front study
// uses the same openings, centre lines, eaves and front garden.
export function drawPlan(site,width=1944,animate=false){
  const {w,l,r,entry,access,port,id,round,back:b,front:f,windows,lines,posts,stair,split,service,parking}=site
  const sheet=[(w+2.78)*2,18.1],u=width/sheet[0],height=Math.round(sheet[1]*u)
  const paper=()=>{const el=document.createElement('canvas');el.width=width;el.height=height;return el}
  const dest=paper(),ink=dest.getContext('2d'),layers=[],rand=randomStream(617)
  const cream='#ffeacc',rose='#e7cda3',thin='#dfc89fa8',faint='#e5d7bb6e',wash='#ffe2c70d',deep='#112b3ec9',tau=Math.PI*2
  const large=id===149,small=id===98
  let c
  function pass(){
    const canvas=animate?paper():dest
    c=canvas.getContext('2d');c.setTransform(u,0,0,u,width/4,height/2)
    c.lineJoin='round';layers.push(canvas)
  }
  function line(x,z,X,Z,color=rose,size=.023,dash=[]){
    c.beginPath();c.setLineDash(dash);c.moveTo(x,z);c.lineTo(X,Z);c.strokeStyle=color;c.lineWidth=size;c.stroke();c.setLineDash([])
  }
  function rect(x,z,X,Z,fill=null,edge=rose,size=.021){
    if(fill){c.fillStyle=fill;c.fillRect(x,z,X-x,Z-z)}
    if(edge){c.strokeStyle=edge;c.lineWidth=size;c.strokeRect(x,z,X-x,Z-z)}
  }
  function arc(x,z,r,color=rose,size=.024,a=0,b=tau){
    c.beginPath();c.arc(x,z,r,a,b);c.strokeStyle=color;c.lineWidth=size;c.stroke()
  }
  function hatch(x,y,X,Y,gap=.11,color=faint){
    c.save();c.beginPath();c.rect(x,y,X-x,Y-y);c.clip()
    for(let p=x-Y+y;p<=X;p+=gap)line(p,Y,p+Y-y,y,color,.013)
    c.restore()
  }
  function type(s,x,y,h=.25,color=cream,vertical=false){
    c.save();c.translate(x,y);c.scale(.01,.01)
    if(vertical)c.rotate(-Math.PI/2)
    c.font='500 '+(h*100)+'px "Inter Tight",sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=color;c.fillText(s,0,0);c.restore()
  }
  function dimension(x,X,y,base,text,turn=false){
    c.save();if(turn)c.rotate(-Math.PI/2)
    line(x-.25,y,X+.25,y,thin,.02)
    for(const a of [x,X]){
      line(a,y+(y<base?-.27:.27),a,base,faint,.015)
      line(a-.085,y+.085,a+.085,y-.085,cream,.033)
    }
    type(text,(x+X)/2,y-.201,.283,cream);c.restore()
  }
  function bush(x,z,r){
    for(let k=0;k<2;k++){
      c.beginPath()
      for(let i=0;i<74;i++){
        const a=i*tau/74,rad=(.67+rand()*.37)*r
        c.lineTo(x+rad*Math.cos(a),z+rad*Math.sin(a))
      }
      c.closePath();c.fillStyle='#ebaf8a12';c.fill();c.strokeStyle=k?rose:thin;c.lineWidth=.017;c.stroke()
    }
    for(let j=0;j<21;j++){
      const a=j*2.4
      line(x,z,x+.77*r*Math.cos(a),z+.77*r*Math.sin(a),thin,.012)
    }
  }
  pass()
  rect(l,-7.5,r,7.5,null,rose,.035)
  for(const x of [l,split,r])line(x,-8.84,x,8.14,faint,.014,[.28,.09,.04,.09])
  for(const y of [b,f,7.5])line(l-1.14,y,r+.89,y,faint,.014,[.32,.07,.08,.07])
  dimension(l,r,-8.13,-7.26,w+'.00 m')
  dimension(-7.5,7.5,l-.636,l+.24,'15.00 m',true)
  for(const [x,z] of [[l,-7.5],[r,-7.5],[l,7.5],[r,7.5]]){
    line(x-.17,z,x+.17,z,cream,.026);line(x,z-.17,x,z+.17,cream,.026)
  }
  pass()
  rect(l,b,r,f,wash,null)
  for(const [x,z,X,Z] of lines)rect(x-.068,z-.068,X+.068,Z+.068,'#f6d9adc0',cream,.022)
  for(const [x,z] of posts)rect(x-.103,z-.103,x+.103,z+.103,cream,null)
  // The front door, landing and stair run.
  const {x:doorX,doorWidth,pathWidth,landingEnd,stepDepth,steps,pathStart}=access
  const a=doorX-doorWidth/2,q=doorX-pathWidth/2,Q=doorX+pathWidth/2
  const hinge=a+.836,leaf=.793
  line(hinge,f,hinge,f-leaf,cream,.042)
  arc(hinge,f,leaf,thin,.021,Math.PI,Math.PI*1.5)
  for(let j=0;j<16;j++)line(stair,f-j*.196,r-.086,f-j*.196,thin)
  line(r-.54,f-2.91,r-.54,f-.18,cream,.024)
  line(r-.678,f-.456,r-.54,f-.18,cream);line(r-.403,f-.456,r-.54,f-.18,cream)
  rect(q,f,Q,landingEnd,wash,cream)
  for(let j=0;j<steps;j++)rect(q,landingEnd+j*stepDepth,Q,landingEnd+(j+1)*stepDepth,wash,thin)
  rect(q,pathStart,Q,7.5,wash,cream)
  for(let j=1;j<4;j++)line(q,pathStart+(7.5-pathStart)*j/4,Q,pathStart+(7.5-pathStart)*j/4,thin,.016)
  rect(port,f,r,7.45,wash,thin)
  for(let j=1;j<10;j++)line(port,f+.51*j,r,f+.51*j,faint,.012)
  for(let i=1;i<9;i++)line(port+(r-port)*i/9,f,port+(r-port)*i/9,7.45,faint,.012)
  rect(r-.204,6.82,r,7.03,cream,null)
  function block(x,z,dx,dz,fill='#eca98717'){rect(x,z,x+dx,z+dz,fill,rose,.024)}
  const bw=split-l
  block(l+.217,b+.73,bw*.62,1.93);block(l+.245,b+.771,.52,.81);block(l+.245,b+1.757,.52,.815)
  block(l+.852,b+.795,bw*.62-.727,1.788,wash)
  block(l+.17,b+2.806,.552,.505);arc(l+.443,b+3.062,.142)
  block(service+.12,b+.083,1.671,.554)
  arc(service+.514,b+.37,.18);block(service+.17,b+2.228,1.53,.635);arc(service+.541,b+2.53,.23)
  block(split+.132,b+.162,Math.max(.62,service-split-.256),.622)
  block(l+.194,b+4.12,.73,2.506)
  for(let j=0;j<3;j++)block(l+.237,b+4.223+j*.778,.65,.728)
  arc(l+1.739,b+5.36,.414);arc(l+1.739,b+5.36,.36,thin)
  block(l+.194,b+6.45,1.36,.604)
  block(stair-1.36,b+4.09,.95,1.834)
  for(let j=0;j<2;j++)for(let s=0;s<2;s++)arc(stair-1.621+s*1.44,b+4.57+.832*j,.186)
  if(id!==98){
    type('BEDROOM',l+bw*.591,b+3.107,.213)
    type('LIVING',l+2.26,b+6.681,.209)
  }
  for(let i=0;i<parking;i++){
    const x=port+(i+.5)*(r-port)/parking,h=Math.min(1.09,(r-port)/parking*.367)
    c.save();c.translate(x,5.04)
    c.beginPath();c.roundRect(-h,-1.963,h*2,3.926,.281);c.fillStyle='#173342c1';c.fill();c.strokeStyle=rose;c.lineWidth=.026;c.stroke()
    rect(-h+.18,-.88,h-.18,.712,wash,thin)
    for(const s of [-1,1]){
      line(s*(h-.18),-.88,s*(h-.095),-1.467,rose)
      line(s*(h-.18),.712,s*(h-.096),1.368,rose)
      line(s*(h-.09),-1.369,s*(h-.09),1.38,thin)
      rect(s*h,.268,s*(h+.108),.373,thin,null)
    }
    for(const y of [-1.462,1.368])line(-h+.097,y,h-.097,y,rose)
    c.restore()
  }
  hatch(l,-7.47,r,b-.12,.163);hatch(l,pathStart,q,7.47,.105);hatch(Q,pathStart,port,7.47,.105)
  for(let j=0;j<4;j++)bush(l+.51+j*(w-1)/3,-7.22,.31+rand()*.157)
  for(const [x,z] of [[q-.17,6.03],[Q+.17,6.48],[q-.17,7.02],[Q+.18,7.12]])bush(x,z,.145)
  type('GROUND FLOOR    /    ILLUSTRATIVE',0,8.23,.274)
  pass()
  function frontStudy(){
    c.save();c.translate(w+2.78,5.495)
    const roof=small?9.06:9.77
    for(const y of [0,-3.46,-7.11,-roof-.15])line(l-.87,y,r+.84,y,faint,.016,[.53,.078,.073,.064])
    for(const x of [l,r,0])line(x,-12.84,x,1.71,faint,.016,[.36,.091,.07,.078])
    for(const y of [.03,.194])line(l-.945,y,r+.864,y,cream,.032)
    rect(l,-7.11,r,0,wash,cream,.036)
    for(const s of [-1,1]){
      line(s*(r-.25),-7.145,s*(r-1.07),-roof,cream,.057)
      line(s*(r-1.67),-7.145,s*(r-2.188),-roof,rose,.063)
    }
    for(let j=0;j<10;j++){
      const v=r-.269-j*.081,tile=(roof-7.18)/10
      line(-v,-7.195-j*tile,v,-7.195-j*tile,rose,.022)
      for(let x=-v+.35+j%2*.34;x<v-.092;x+=.693)line(x,-7.186-j*tile,x,-7.186-(j+1)*tile,thin,.013)
    }
    const cornice=(x,X,y)=>{
      for(let j=0;j<4;j++)line(x-j*.071,y-.07*j,X+j*.071,y-.07*j,j===3?cream:rose,j===1?.051:.027)
    }
    cornice(l+1,r-1,.02-roof);cornice(l+.204,r-.204,-7.08)
    rect(l+.069,-7.016,r-.069,-3.47,wash,thin)
    if(!small){
      rect(-1.001,-8.617,.993,-7.334,deep,cream,.031)
      cornice(-1.014,1.014,-8.574)
      if(large){
        arc(0,-7.747,.592,cream,.045,Math.PI,tau)
        line(-.589,-7.743,-.589,-7.321);line(.589,-7.743,.589,-7.321)
        line(-.574,-7.745,.574,-7.745);line(0,-8.315,0,-7.364)
      }else rect(-.464,-8.375,.464,-7.398,wash,cream)
    }
    for(let i=1;i<8;i++)line(l,-7.11+i*.46,r,-7.11+i*.46,faint,.015)
    function disc(x,y){
      arc(x,y,.499,rose,.04);arc(x,y,.419,cream,.029)
      line(x-.429,y,x+.429,y);line(x,y-.429,x,y+.429)
    }
    if(!small)for(const x of [l+.81,r-.81])disc(x,-5.21)
    const ax=small?l+.3:l+1.485,ax2=small?-.12:r-1.485
    rect(ax,-6.811,ax2,-3.641,deep,rose,.036);hatch(ax,-6.811,ax2,-3.641,.129)
    cornice(ax,ax2,-6.81);cornice(ax,ax2,-3.565)
    for(const [x,width,y,h] of windows){
      const a=x-width/2,A=x+width/2,Y=-y+h/2,b=-y-h/2
      rect(a-.12,b-.131,A+.121,Y+.131,deep,rose)
      rect(a,b,A,Y,wash,cream,.04)
      const n=width>1.4?4:2
      for(let j=1;j<n;j++)line(a+width*j/n,b,a+width*j/n,Y,cream,.023)
      for(let j=1;j<5;j++)line(a,b+h*j/5,A,b+h*j/5,rose)
      if((large&&x>0)||(small&&x<0)){
        rect(a,Y-.83,A,Y,wash,cream,.033)
        for(let i=0;i<11;i++)line(a+width*i/11,Y-.83,a+width*i/11,Y,rose,.019)
      }
    }
    rect(l+.03,-4.151,port,0,deep,cream,.038)
    cornice(l+.027,port,-4.08)
    rect(l+.24,-2.68,port-.24,-.283,wash,rose)
    if(large){
      arc(entry-.062,-2.635,.781,cream,.062,Math.PI,tau)
      arc(entry-.062,-2.635,.864,rose,.021,Math.PI,tau)
    }
    rect(a,-2.38,a+doorWidth,-.03,deep,cream,.034)
    line(a+doorWidth-.277,-2.38,a+doorWidth-.277,-.03,rose,.023)
    rect(port-.089,-3.441,r,-.089,wash,cream,.027);cornice(port-.128,r,-3.31)
    rect(port+.14,-3.04,r-.18,0,wash,rose,.024)
    for(const x of round)disc(x,-1.993)
    for(const x of [q-.17,Q+.17])bush(x,-.125,.145)
  }
  frontStudy();c.restore()
  pass()
  c.save();c.translate(w+2.78,0)
  dimension(l,r,6.43,5.42,w+'.00 m')
  type('STREET ELEVATION    /    TYPE '+id,0,8.23,.274)
  c.restore()
  function flatten(){
    if(!animate)return
    for(const layer of layers)ink.drawImage(layer,0,0)
    layers.length=0
  }
  return {canvas:dest,layers,flatten,sheet}
}
