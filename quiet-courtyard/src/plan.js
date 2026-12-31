import {boundary,wings,tree,walls,openings,doors,posts,terraces,steps,stones,screens,randomStream} from './site.js'

// An ink plate, co-registered with the model. Separate passes allow the
// first view to be drawn with a pen stroke, a section cut and a landscape wash.
export const sheet = [27,19]
export function drawPlan(width=2700, animate=false) {
  const u=width/sheet[0], height=Math.round(sheet[1]*u)
  const paper=()=>{const el=document.createElement('canvas'); el.width=width;el.height=height;return el}
  const dest=paper(), ink=dest.getContext('2d')
  const layers=[]
  let c
  function pass(){
    const canvas=animate?paper():dest
    c=canvas.getContext('2d')
    c.setTransform(u,0,0,u,width/2,height/2)
    c.lineJoin='round'
    layers.push(canvas)
  }
  const rand=randomStream(4617), tau=2*Math.PI
  const soot='#312f27', sepia='#746c58', dim='#433e32', rust='#ac512e'
  function line(x,y,X,Y,w=.021,color=soot,dash=[]){
    c.beginPath(); c.setLineDash(dash); c.moveTo(x,y);c.lineTo(X,Y)
    c.lineWidth=w;c.strokeStyle=color;c.stroke();c.setLineDash([])
  }
  function rect(x,y,X,Y,fill,stroke,w=.019){
    if(fill){c.fillStyle=fill;c.fillRect(x,y,X-x,Y-y)}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.strokeRect(x,y,X-x,Y-y)}
  }
  function circle(x,y,r,fill,color,w=.021,a=0,b=tau){
    c.beginPath();c.arc(x,y,r,a,b)
    if(fill){c.fillStyle=fill;c.fill()}
    if(color){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  }
  function type(t,x,y,s=.24,col=dim,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(.01,.01)
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=col
    c.font='500 '+(s*100)+'px "DM Sans", Arial, sans-serif';c.fillText(t,0,0);c.restore()
  }
  function hatch(x,y,X,Y,space=.13,w=.012,color='#6f63576b',dir=1) {
    c.save();c.beginPath();c.rect(x,y,X-x,Y-y);c.clip()
    for(let p=x-Y+y;p<X;p+=space)line(p,dir===1?Y:y,p+Y-y,dir===1?y:Y,w,color)
    c.restore()
  }
  function dimension(coords,y,start,end,turn=false){
    c.save();if(turn){c.rotate(-Math.PI/2);coords=coords.map(x=>-x).reverse()}
    line(coords[0]-.45,y,coords.at(-1)+.45,y,.019,dim)
    coords.forEach((x,i)=>{
      line(x,start,x,end,.013,'#665e508a')
      line(x-.106,y+.106,x+.106,y-.106,.039,soot)
      circle(x,y,.037,soot)
      if(i)type((x-coords[i-1]).toFixed(2),(x+coords[i-1])/2,y-.22,.265)
    })
    c.restore()
  }
  function foliage(x,y,r,main=false){
    c.save();c.translate(x,y);c.scale(r,r)
    const dark=main?'#7d3822':'#55553b', tone=main?'#b45832':'#83815b'
    const dot=(a,b,d,f)=>circle(a,b,d,f)
    // Canopy silhouettes, stipples and radial twigs.
    for(let k=0;k<18;k++){
      const phi=rand()*tau, dist=.45*rand()
      dot(Math.cos(phi)*dist+.16,Math.sin(phi)*dist+.15,.66+rand()*.31,'#5e4c3108')
    }
    for(let i=0;i<140;i++){
      const a=rand()*tau, p=Math.sqrt(rand())*.92
      dot(Math.cos(a)*p,Math.sin(a)*p,.07+rand()*.21,tone+(main?'18':'0d'))
    }
    for(let j=0;j<3;j++){
      c.beginPath()
      for(let i=0;i<=230;i++){
        const a=i*tau/230, t=.92+.06*Math.sin(8*a)+.046*Math.cos(17*a)+.14*rand()-.055*j
        c.lineTo(t*Math.cos(a),t*Math.sin(a))
      }
      c.closePath();c.lineWidth=.009;c.strokeStyle=dark+(j?'71':'bd');c.stroke()
    }
    for(let i=0;i<(main?42:24);i++){
      const a=i*2.399, l=.65+.36*rand()
      const dx=Math.cos(a)*l,dy=Math.sin(a)*l
      line(0,0,dx*.48,dy*.48,.012,dark+'8a')
      line(dx*.48,dy*.48,dx-dy*.13,dy+dx*.13,.006,dark+'ac')
      for(let j=0;j<5;j++){
        const p=.28+rand()*.46,q=p+.28*rand(),d=(j%2?1:-1)*rand()*.26
        line(dx*p,dy*p,dx*q+dy*d,dy*q-dx*d,.006,dark+'aa')
      }
    }
    for(let i=0;i<(main?1700:450);i++){
      const a=rand()*tau,r=Math.sqrt(rand()), x=Math.cos(a)*r, y=Math.sin(a)*r
      dot(x,y,.003+rand()*.022,(rand()<.51?dark:tone)+(main?'91':'80'))
    }
    circle(0,0,.042,dark);c.restore()
  }
  pass()
  const [x,y,X,Y]=boundary
  rect(x,y,X,Y,'#90785008',dim,.038)
  for(const v of [-8.9,-3.5,.36,3.5,8.6])line(v,-9.45+rand(),v,9.45-rand(),.014,'#75634e80',[.45,.12,.065,.12])
  for(const v of [-5.5,-3.25,.58,4.45,5.35])line(-13.45+rand(),v,13.45-rand(),v,.013,'#60543d75',[.49,.09,.08,.09])
  for(const v of [x,X])line(v,-9,v,8.4,.013,sepia)
  for(const v of [y,Y])line(-12.5,v,12.9,v,.013,sepia)
  for(const [a,b] of [[x,y],[x,Y],[X,y],[X,Y]]){
    line(a-.28,b,a+.28,b,.025);line(a,b-.28,a,b+.28,.025)
  }
  dimension([-8.9,-3.5,3.5,8.6],-7.87,-8.49,-5.1)
  dimension([-5.5,-3.25,1.2,5.35],-11.34,-11.95,-8.4,true)
  dimension([-5.5,-1.95,4.45],11.32,11.92,8.4,true)
  dimension([x,X],7.91,7.03,8.51)
  // North point and section datum
  circle(11.65,-7.62,.44,null,dim,.018)
  line(11.65,-6.93,11.65,-8.32,.027)
  for(let i=0;i<=13;i++)line(11.65,-8.3,11.65-i*.01,-7.58,.019)
  line(11.65,-8.3,11.78,-7.58);line(11.78,-7.58,11.65,-7.72)
  type('N',11.65,-8.64,.29)
  pass()
  for(const {x,end,back,front} of wings) {
    rect(x,back,end,front,'#faf7edb0',soot,.034)
    for(let p=back+.35;p<front;p+=.346)line(x,p,end,p,.01,'#8c725349')
    for(let j=0;j<100;j++){
      const p=x+(end-x)*rand(),q=back+(front-back)*rand()
      line(p,q,Math.min(end,p+.45*rand()),q,.009,'#9a7f573b')
    }
    rect(x,back,x+.31,front,'#7663481e')
    rect(x,back,end,back+.24,'#7663481e')
  }
  for(const t of [...terraces,...steps,...stones]){
    const [a,b,A,B]=t
    rect(...t,'#baa88c44',dim,.025)
    if(A-a>1.9)for(let i=a+.71;i<A;i+=.71)line(i,b,i,B,.012,sepia)
    if(B-b>1.9)for(let i=b+.71;i<B;i+=.71)line(a,i,A,i,.012,sepia)
  }
  for(const r of [[-10.48,-7.14,-9.36,7.14],[-9.36,-7.14,10.49,-6.17],[9.08,-6.17,10.49,7.14],[-.36,-1.78,2.39,5.8]]){
    hatch(...r,.107,.011,'#68634761')
  }
  for(const [a,b,A,B] of walls){
    rect(a-.105,b-.105,A+.105,B+.105,soot)
    hatch(a-.088,b-.088,A+.088,B+.088,.09,.011,'#f0dfb580')
  }
  for(const [a,b] of posts)rect(a-.134,b-.134,a+.134,b+.134,'#1d1b17')
  for(const [a,b,A,B,n] of openings){
    const dx=b===B?0:.059,dy=a===A?0:.059
    for(const d of [-1,0,1])line(a+d*dx,b+d*dy,A+d*dx,B+d*dy,.024)
    for(let i=0;i<=n;i++) {
      const p=a+(A-a)*i/n,q=b+(B-b)*i/n
      line(p-dx*1.6,q-dy*1.6,p+dx*1.6,q+dy*1.6,.062)
    }
  }
  for(const [a,b,A,B] of doors){
    const d=Math.hypot(A-a,B-b)
    line(a,b,a+B-b,b+A-a,.055);circle(a,b,d,null,dim,.018,0,Math.PI/2)
  }
  for(const [a,b,A,B,n] of screens){
    for(let i=0;i<=n;i++){
      const p=a+(A-a)*i/n,q=b+(B-b)*i/n
      line(p-(A===a?.09:.04),q-(A===a?.04:.09),p+(A===a?.09:.04),q+(A===a?.04:.09),.07,dim)
    }
  }
  pass()
  const block=(x,y,w,h,fill='#f6f1e5')=>rect(x,y,x+w,y+h,fill,dim,.025)
  block(-8.77,-5.37,5.14,.74,'#cab89b76')
  block(-8.77,-4.63,.7,3.13,'#cab89b76')
  for(let i=0;i<7;i++)line(-8.07+i*.72,-5.37,-8.07+i*.72,-4.63)
  block(-6.92,-5.26,1.03,.55);block(-6.87,-5.21,.59,.45)
  for(let i=0;i<4;i++)circle(-8.56+i%2*.29,-3.63+Math.floor(i/2)*.28,.1,null,soot)
  block(-6.67,-3.56,.9,2.18,'#dacfbb')
  for(let i=0;i<3;i++)circle(-5.46,-3.18+i*.71,.208,'#f6f1e5',dim)
  block(-8.77,.54,.58,3.96);hatch(-8.77,.54,-8.19,4.5)
  block(-7.41,.73,2.88,3.59,'#c3ab7a22')
  block(-5.48,1.06,1,2.98)
  for(let i=0;i<3;i++)block(-5.42,1.18+i*.9,.75,.86,'#d4c9b5')
  block(-5.48,3.45,1.7,.59,'#d4c9b5')
  circle(-6.34,2.49,.6,'#eee5d3',soot);circle(-6.34,2.49,.55,null,sepia)
  circle(-4.77,.61,.31,null,dim);circle(-6.98,3.81,.42,null,dim)
  block(5.71,.51,2.73,3.14,'#c3ab7a29')
  block(6.14,1.17,2.22,1.91); block(6.21,1.24,1.51,1.77,'#ddd3c2')
  for(let i=0;i<2;i++){
    block(7.8,1.28+i*.91,.45,.78)
    block(7.74,.44+i*2.74,.58,.55,'#d6c5a9')
    circle(8.01,.71+i*2.74,.14,null,soot)
  }
  block(7.89,-1.82,.58,1.99);hatch(7.89,-1.82,8.47,.17)
  block(5.64,-5.37,1.35,1.37);line(5.64,-5.37,6.99,-4);line(6.99,-5.37,5.64,-4)
  block(7.7,-3.56,.75,1.37);circle(8.03,-2.85,.246,null,dim)
  block(3.66,-5.37,.62,2.04);hatch(3.66,-5.37,4.28,-3.33)
  // Sliding tracks, bench, and cut-through marks
  block(.88,-5.33,2.2,.46,'#cfbfa6')
  type('K I T C H E N',-5.04,-.67,.218)
  type('L I V I N G',-5.94,4.78,.22)
  type('B E D R O O M',5.11,-.56,.212)
  type('B A T H',6.69,-3.2,.203)
  type('E N T R Y',-.28,-3.92,.208)
  line(-.4,-6.98,-.4,-5.79,.033,rust)
  line(-.56,-6.1,-.4,-5.79,.034,rust);line(-.24,-6.1,-.4,-5.79,.034,rust)
  for(let i=0;i<5;i++)rect(6.36+i*.75,6.35,6.36+(i+1)*.75,6.47,i%2?'#eee8da':soot,soot,.016)
  type('0',6.35,6.79,.23);type('5 m',10.09,6.79,.23)
  pass()
  // A few planting beds follow the outside boundary.
  for(let j=0;j<4300;j++){
    const a=-10.5+rand()*21,b=-7.16+rand()*14.32
    if(a<-9.27||a>9.04||b<-6||a>-.44&&a<2.4&&b>-1.82&&b<5.72||a>3&&b>5.51&&b<6.13)
      circle(a,b,.008+rand()*.02,rand()<.5?'#413f2a81':'#857c486c')
  }
  for(const [a,b,r] of [[-9.78,-5.3,.91],[-9.98,-4,.6],[-8,-6.57,.54],[8.95,-6.1,1.1],[9.9,-4.77,.68],[9.76,2.71,.83],[9.94,4.1,.58],[-9.84,3.6,.58],[-9.52,5.54,1.03],[3.55,5.99,.43],[4.42,5.87,.35],[1.58,5.24,.61],[-.07,5.59,.36],[1.95,4.47,.35]])foliage(a,b,r)
  foliage(...tree,1.93,true)
  type('C O U R T Y A R D',.54,3.36,.264,rust)
  line(.36,-1.86,.36,2.85,.017,rust,[.16,.07])
  line(-2,.58,2.67,.58,.017,rust,[.16,.07])
  circle(...tree,2.12,null,rust,.017)
  // One upload per sheet. Composite once after the opening pass.
  function flatten(){
    if(!animate)return
    for(const layer of layers)ink.drawImage(layer,0,0)
    layers.length=0
  }
  return {canvas:dest,layers,flatten}
}
