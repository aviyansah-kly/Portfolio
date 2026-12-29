// The headings, HTML links and three poster images are present on first paint.
// One native scroll position drives the camera, text and chapter navigation.
const media=matchMedia('(min-width:821px) and (min-height:580px) and (prefers-reduced-motion:no-preference)');
const story=document.querySelector('#story');
const stage=story.querySelector('.stage');
const chapters=[...story.querySelectorAll('.chapter')];
const links=[...story.querySelectorAll('[data-step]')];
const explore=story.querySelector('.explore');
const canvas=story.querySelector('canvas');
const film=story.querySelector('video');
const menu=document.querySelector('#navigation');
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>n*n*(3-2*n);
const limit=()=>story.offsetHeight-stage.offsetHeight;
const scrollPosition=()=>2*clamp(-story.getBoundingClientRect().top/Math.max(1,limit()));
let index=-1,position=0,frame=0,previous=0,clock=0;
let live,city,request,movieURL,epoch=0,slow=0;
let x=0,y=0,pointerX=0,pointerY=0;
const pause=()=>document.hidden||!!document.querySelector('dialog[open]')||story.getBoundingClientRect().bottom<0;
function activate(i) {
  if(index===i)return;
  index=i;
  chapters.forEach((section,j)=>{
    section.inert=j!==i;
    section.classList.toggle('active',i===j);
  });
  for(const link of links){
    if(link===explore)continue;
    if(Number(link.dataset.step)===index)link.setAttribute('aria-current',link.closest('.mast')?'location':'step');
    else link.removeAttribute('aria-current');
  }
  const next=index+1;
  explore.dataset.step=next;
  explore.href=next===3?'#field':'#'+chapters[next].id;
  explore.lastElementChild.textContent=next===3?'Field notes':'Scroll to explore';
}
function timeline(n){
  const part=n>=1?1:0;
  return part+ease(clamp((n-part-.085)/.83));
}
function seek() {
  if(!movieURL||film.readyState<1||film.seeking)return;
  const center=position<=1?47-2.6*position:44.4+9*(position-1);
  film.style.setProperty('--center',center+'%');
  const expand=ease(clamp((position-.14)/.81));
  film.style.setProperty('--frame-width',Math.min(stage.clientWidth,stage.clientHeight*1.85) * (1-expand) + stage.clientWidth*expand+'px');
  const t=position<=1?40*position:40+56*(position-1);
  const time=(Math.round(t)+.2)/24;
  if(Math.abs(film.currentTime-time)>.012)film.currentTime=time;
}
function paint(now){
  frame=0;
  if(!media.matches)return;
  const target=timeline(scrollPosition());
  const dt=previous?Math.min(120,now-previous):33;
  const moving=Math.abs(target-position)>.0005;
  if(!moving && live && dt<33){schedule();return;}
  previous=now;
  position=moving?position+(target-position)*(1-Math.exp(-dt/57)):target;
  activate(Math.round(position));
  const fromKey=Math.abs(position-index);
  const scrubbing=fromKey>.004;
  const inMotion=live||stage.dataset.mode==='film';
  stage.classList.toggle('scrubbing',inMotion&&scrubbing);
  const fade=inMotion?ease(clamp((fromKey-.18)/.3)):0;
  stage.style.setProperty('--copy',1-fade);
  stage.style.setProperty('--drift',(position>index?-1:1)*fade*28+'px');
  if(live) {
    const k=1-Math.exp(-dt/165);
    x+=(pointerX-x)*k;
    y+=(pointerY-y)*k;
    clock+=dt*.001;
    city.draw(position,clock,x,y);
    // Avoid a continuous render loop on a device that cannot keep up.
    slow=dt>89 ? slow+1 : 0;
    if(slow>9){useFilm(epoch);return;}
  }else if(stage.dataset.mode==='film')seek();
  if((moving||live)&&!pause())schedule();
}
function schedule(){
  if(!frame&&media.matches)frame=requestAnimationFrame(paint);
}
function resize(){
  if(live) {
    const w=stage.clientWidth,h=stage.clientHeight;
    const scale=Math.min(1.8,devicePixelRatio,Math.sqrt(3200000/(w*h)));
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  schedule();
}
function stop(){
  live=false;
  city?.dispose();city=null;
  request?.abort();request=null;
  if(movieURL){
    film.removeAttribute('src');film.load();
    URL.revokeObjectURL(movieURL);movieURL=null;
  }
  stage.dataset.mode='still';
  stage.classList.remove('scrubbing');
  stage.style.removeProperty('--copy');
  stage.style.removeProperty('--drift');
}
// The same geometry is pre-rendered for software rasterizers. Neither mode
// runs on small viewports, with reduced motion or with data saving enabled.
async function useFilm(ticket){
  if(ticket!==epoch||!media.matches||request)return;
  stop();
  if(!film.canPlayType('video/webm; codecs="vp9"'))return;
  const controller=request=new AbortController();
  try{
    const result=await fetch('/maps/relief.webm',{signal:controller.signal,priority:'low'});
    if(!result.ok)return;
    const bytes=await result.blob();
    if(ticket!==epoch||controller.signal.aborted)return;
    movieURL=URL.createObjectURL(bytes);film.src=movieURL;film.load();
  }catch{ /* Static city plates remain available. */ }
}
async function start(ticket) {
  const net=navigator.connection;
  if(ticket!==epoch||!media.matches||net?.saveData||/2g/.test(net?.effectiveType)||navigator.deviceMemory<4)return;
  try {
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'low-power'});
    if(!gl)return useFilm(ticket);
    const debug=gl.getExtension('WEBGL_debug_renderer_info');
    const renderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
    if(/swiftshader|llvmpipe|software rasterizer/i.test(renderer))return useFilm(ticket);
    const {createCity}=await import('./relief.js');
    if(ticket!==epoch)return;
    city=createCity(canvas);
    live=true;slow=0;previous=0;
    resize();
    city.draw(position,clock,x,y);
    stage.dataset.mode='realtime';
  }catch{useFilm(ticket);}
}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  if(live)useFilm(epoch);
});
film.addEventListener('loadeddata',()=>{
  if(!movieURL)return;
  stage.dataset.mode='film';schedule();
});
film.addEventListener('seeked',seek);
film.addEventListener('error',()=>{if(movieURL)stop();});
stage.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!live)return;
  pointerX=2*e.clientX/stage.clientWidth-1;
  pointerY=2*e.clientY/stage.clientHeight-1;
});
stage.addEventListener('pointerleave',()=>{pointerX=pointerY=0;});
function go(i,behavior='smooth') {
  const top=i===3?document.querySelector('#field').offsetTop:story.offsetTop+limit()*i/2;
  scrollTo({top,behavior});
}
for(const link of links)link.addEventListener('click',e=>{
  if(!media.matches||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();const i=Number(link.dataset.step);go(i);
  if(!e.detail){
    const heading=i===3?document.querySelector('#field-title'):chapters[i].querySelector('h1,h2');
    const focus=()=>{heading.tabIndex=-1;heading.focus({preventScroll:true});};
    if(i===index)focus();
    else window.addEventListener('scrollend',focus,{once:true});
  }
});
document.querySelector('.menu-toggle').addEventListener('click',()=>menu.showModal());
menu.querySelector('nav').addEventListener('click',e=>{
  if(e.target.closest('a,button'))menu.close();
},true);
function configure(){
  const old=index,ticket=++epoch;
  stop();
  document.documentElement.classList.toggle('enhanced',media.matches);
  if(media.matches){
    menu.close();
    const hash=chapters.findIndex(c=>location.hash==='#'+c.id);
    if(hash>=0)go(hash,'instant');
    position=timeline(scrollPosition());activate(Math.round(position));schedule();
    const begin=()=>start(ticket);
    if(document.readyState==='complete')begin();
    else window.addEventListener('load',begin,{once:true});
  }else{
    index=-1;
    chapters.forEach(c=>{c.inert=false;c.classList.remove('active');});
    if(old>0&&scrollY<story.offsetHeight)chapters[old].scrollIntoView();
  }
}
media.addEventListener('change',configure);
document.addEventListener('visibilitychange',schedule);
document.querySelector('#guide').addEventListener('close',schedule);
addEventListener('resize',resize);
addEventListener('scroll',schedule,{passive:true});
addEventListener('pageshow',schedule);
configure();
