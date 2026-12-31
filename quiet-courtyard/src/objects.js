import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// A small studio softbox reflected in turned brass, independent of the outdoor sun.
function brass(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=320
  const c=tile.getContext('2d')
  const g=c.createLinearGradient(66,0,220,320)
  for(const [pct,color] of [[0,'#785229'],[.19,'#f5d999'],[.25,'#fffce0'],[.34,'#bc904e'],
     [.43,'#926231'],[.49,'#4c351e'],[.535,'#311f13'],[.6,'#c8974e'],[.75,'#ffe9ad'],[.8,'#8a5b2d'],[1,'#302618']])g.addColorStop(pct,color)
  c.fillStyle=g;c.fillRect(0,0,320,320)
  for(const [x,y,s] of [[61,95,47],[239,120,35],[198,248,20]]){
    const glint=c.createRadialGradient(x,y,2,x,y,s)
    glint.addColorStop(0,'#fffdee');glint.addColorStop(.2,'#ffebadcb');glint.addColorStop(1,'#fff6d300')
    c.fillStyle=glint;c.fillRect(0,0,320,320)
  }
  const map=new T.CanvasTexture(tile)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshMatcapMaterial({matcap:map})
}

function makeStudy(node,key){
  const gold=brass()
  const paint=color=>new T.MeshLambertMaterial({color})
  function add(geo,m,x,y,z){
    const mesh=new T.Mesh(geo,m)
    node.add(mesh);mesh.position.set(x,y,z)
    return mesh
  }
  const box=(m,x,y,z,w,h,d,b=.012)=>add(b?new RoundedBoxGeometry(w,h,d,1,b):new T.BoxGeometry(w,h,d),m,x,y,z)
  const ring=(x,y,z,r,t,arc=Math.PI*2,m=gold)=>add(new T.TorusGeometry(r,t,12,56,arc),m,x,y,z)
  if(key){
    // The key's grip repeats the circle motif in the windows.
    for(const [x,y,r,t] of [[-1.37,0,.44,.072],[-1.37,0,.332,.026],[-1.75,0,.162,.041],[-1.3,.238,.137,.039],[-1.3,-.238,.137,.039]]){
      ring(x,y,0,r,t)
    }
    const profile=[[-1.05,0],[-1,.084],[-.93,.09],[-.895,.145],[-.8,.15],[-.78,.107],[-.75,.145],[-.7,.145],
      [-.65,.084],[-.58,.113],[-.45,.084],[.755,.077],[.765,.104],[.84,.1],[.86,.072],[1.47,.076],[1.52,.094],[1.58,.061],[1.58,0]]
    const shaft=new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),28)
    shaft.rotateZ(-Math.PI/2);add(shaft,gold,0,0,0)
    box(gold,1.213,-.102,0,.482,.137,.133)
    for(const [x,w,h] of [[1.03,.124,.322],[1.202,.114,.24],[1.372,.177,.36]])box(gold,x,-h*.5-.078,0,w,h,.114)
    box(gold,1.19,-.219,.07,.388,.039,.019)
    return
  }
  const stone=paint('#e1d8bd'),ivory=paint('#fffcf2'),shade=paint('#938268'),shadow=paint('#504a38')
  const wood=paint('#254439'),facing=paint('#38604d'),pane=paint('#d6ab5d')
  const base=-.96,step=.31
  // A stepped miniature of the entrance, with separate stone archivolts and a glazed fanlight.
  for(let i=0;i<3;i++){
    box(i===0?shade:stone,0,-1.2+i*.097,.06-i*.084,2.22-i*.17,.096,1.31-i*.235)
    box(ivory,0,-1.17+i*.097,.07-i*.084,2.24-i*.17,.03,1.33-i*.235)
  }
  for(const [inside,outside,depth,z,m] of [[.545,.95,.51,-.28,stone],[.58,.865,.13,.032,shade],[.63,.843,.21,.099,ivory],[.62,.682,.246,.124,stone],[.595,.623,.14,.072,gold]]){
    const s=new T.Shape()
    s.moveTo(-outside,0);s.absarc(0,0,outside,Math.PI,0,true)
    s.lineTo(inside,0);s.absarc(0,0,inside,0,Math.PI,false);s.closePath()
    add(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:26}),m,0,step,z-depth/2)
    for(const side of [-1,1])box(m,side*(inside+outside)/2,(base+step)/2,z,outside-inside,step-base,depth,0)
  }
  add(new T.CircleGeometry(.557,56,0,Math.PI),pane,0,step,-.036)
  ring(0,step,-.007,.46,.022,Math.PI,wood)
  for(let i=1;i<6;i++){
    const a=i*Math.PI/6
    box(wood,.27*Math.cos(a),step+.27*Math.sin(a),0,.55,.024,.025,0).rotation.z=a
  }
  box(shadow,0,-.317,-.085,1.17,1.31,.108)
  for(const side of [-1,1]){
    box(wood,side*.257,-.329,-.016,.496,1.195,.076)
    for(const [y,h] of [[-.151,.614],[-.69,.26]]){
      box(facing,side*.257,y,.034,.355,h,.036)
      box(wood,side*.257,y,.059,.312,h-.05,.035)
    }
    box(gold,side*.066,-.392,.082,.035,.275,.054)
    for(const y of [step,-.89]){
      box(stone,side*.747,y,.054,.397,.118,.402)
      box(ivory,side*.747,y+.055,.06,.429,.049,.451)
      box(gold,side*.747,y-.046,.071,.395,.016,.374)
    }
  }
  box(wood,0,step-.029,.028,1.153,.081,.156)
  ring(0,step,.035,.138,.019,Math.PI,gold)
  box(stone,0,1.095,.129,.154,.277,.249)
}

export function mount(el,reduced){
  if(reduced.matches||!window.WebGL2RenderingContext){el.hidden=true;return}
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  const key=el.classList.contains('key')
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-2,2,1,-1,.1,45)
  const pivot=new T.Group(),study=new T.Group()
  scene.add(pivot);pivot.add(study)
  makeStudy(study,key)
  cam.position.set(0,key?1.85:2.15,10)
  cam.lookAt(0,0,0)
  scene.add(new T.HemisphereLight(0xfff9eb,0x8c9186,1.81))
  const sun=new T.DirectionalLight(0xffefd5,2.36);sun.position.set(-3,6,4);scene.add(sun)
  renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio))
  el.appendChild(renderer.domElement)
  let visible=false,frame=0,last=0,phase=0
  function resize(){
    const {clientWidth:w,clientHeight:h}=el
    if(!w||!h)return
    const top=key?Math.max(1.14,2.04*h/w):Math.max(1.53,1.63*h/w)
    Object.assign(cam,{left:-top*w/h,right:top*w/h,top,bottom:-top})
    cam.updateProjectionMatrix();renderer.setSize(w,h,false)
  }
  function loop(time){
    frame=0
    if(!visible||document.hidden||reduced.matches)return
    frame=requestAnimationFrame(loop)
    if(time-last<40)return
    phase+=Math.min(100,time-last)*.001;last=time
    if(key){
      pivot.rotation.set(.05,-.27+.23*Math.sin(phase*.42),-.32+.027*Math.cos(phase*.59))
      study.rotation.x=.39+.39*Math.sin(phase*.61)
      pivot.position.set(.16,.088*Math.sin(phase*.96)+.055,0)
    }else{
      pivot.rotation.y=-.12+.57*Math.cos(phase*.38)
      pivot.position.y=.022*Math.sin(phase*.87)+.04
    }
    renderer.render(scene,cam)
  }
  function sync(){
    if(frame)cancelAnimationFrame(frame)
    frame=0
    if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(loop)
  }
  new ResizeObserver(resize).observe(el)
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(el)
  document.addEventListener('visibilitychange',sync)
  reduced.addEventListener('change',sync)
  resize()
}
