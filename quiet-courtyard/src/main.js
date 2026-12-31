import {interactions,refresh,changeView,reduce as reduced} from './motion.js'
import {evening} from './evening.js'
import {clamp,types} from './site.js'

const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const menu=$('#menu'),toggle=$('.menu-toggle')
function openMenu(open){
  toggle.setAttribute('aria-expanded',String(open));menu.classList.toggle('open',open)
}
toggle.addEventListener('click',()=>openMenu(!menu.classList.contains('open')))
document.addEventListener('click',e=>{if(!toggle.contains(e.target))openMenu(false)})
document.addEventListener('focusin',e=>{if(!$('.mast').contains(e.target))openMenu(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&menu.classList.contains('open')){openMenu(false);toggle.focus()}
})
const mast=$('.mast'), links=$$('#menu a'),inquire=$('#inquire')
function header(){
  const past=scrollY>story.offsetHeight-stage.offsetHeight+10
  if(mast.classList.contains('lined')!==past){
    mast.classList.toggle('lined',past)
    $('meta[name=theme-color]').content=past?'#12352c':'#0a2437'
  }
  const atForm=inquire.getBoundingClientRect().top<=mast.offsetHeight+12
  mast.classList.toggle('at-form',atForm)
  for(const a of links){
    const r=$(a.hash).getBoundingClientRect()
    if(r.top<=mast.offsetHeight+8&&r.bottom>mast.offsetHeight+8)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
}
const dialog=$('dialog')
for(const button of $$('[data-image]')){
  button.addEventListener('click',()=>{
    const image=button.querySelector('img'),full=dialog.querySelector('img')
    full.src=image.src;full.alt=image.alt
    dialog.showModal()
    requestAnimationFrame(()=>{dialog.scrollLeft=(dialog.scrollWidth-dialog.clientWidth)/2})
  })
}
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})

const form=$('#brief'),status=$('.status'),manual=$('.manual')
form.addEventListener('input',()=>{
  status.textContent='';manual.hidden=true
  form.elements.story.setCustomValidity('')
})
form.addEventListener('submit',async e=>{
  e.preventDefault()
  const value=key=>form.elements[key].value.trim()
  if(!value('story')){
    form.elements.story.setCustomValidity('Please add a few words about your project.')
    form.reportValidity();return
  }
  const text=['Maison Veyra project brief for LANTAI Studio','House type','Maison Veyra Type '+value('model'),'','Site',value('site'),'','Project',value('scope'),'','Life at home',value('story')]
  if(value('timing'))text.push('','Budget or timing',value('timing'))
  const brief=text.join('\n')
  try{
    await navigator.clipboard.writeText(brief)
    status.textContent='Project details copied. Paste them into a message when you’re ready.'
    manual.hidden=true
  }catch{
    status.textContent='Select and copy your project details below.'
    manual.hidden=false;manual.value=brief;manual.focus();manual.select()
  }
})

const viewOptions=$$('[data-view]')
for(const option of viewOptions){
  option.addEventListener('click',()=>{
    const view=option.dataset.view
    viewOptions.forEach(b=>b.setAttribute('aria-pressed',String(b===option)))
    for(const panel of $$('[data-view-panel]'))panel.hidden=panel.dataset.viewPanel!==view
  })
}

const story=$('.story'),stage=$('.stage'),drawing=$('.drawing'),canvas=$('.drawing canvas')
const chapters=$$('.chapters button')
const intro=$('.intro'),next=$('.next-label')
let chosen=149
function note(i){
  const {width,parking,detail}=types[chosen]
  return [
    'Two storeys, three bedrooms and a dedicated laundry room on '+(width===8?'an ':'a ')+width+' × 15 m plot.',
    'The '+width+'-metre frontage gives the entrance its own path beside a '+(parking===2?'two-car':'single-car')+' carport.',
    'Two floors provide '+chosen+' m² of space, including three bedrooms and three bathrooms.',
    detail,
    'At dusk, a lit path leads to the sheltered entrance of Type '+chosen+'.'
  ][i]
}
function choose(id){
  if(id===chosen||!types[id])return
  chosen=id
  const title='Maison Veyra Type '+id
  for(const b of $$('[data-type]'))b.setAttribute('aria-pressed',String(Number(b.dataset.type)===id))
  const plan=$('[data-image=plan] img'),home=$('[data-image=home] img'),poster=$('.poster')
  plan.src=poster.src='/plan-'+id+'.webp'
  plan.alt=poster.alt=title+', illustrative ground floor and front elevation.'
  home.src='/home-'+id+'.webp';home.alt=title+'. '+types[id].detail
  $('.selected').textContent='Type '+id+' · Street view'
  $('#plan-caption').textContent='Type '+id+' · Illustrative floor plan and elevation'
  $('#residence-type').textContent='Type '+id
  $('#plot-dimensions').textContent=types[id].width+' × 15 m'
  $('.residence-cta span').textContent='Plan with Type '+id
  $('[data-image=plan]').setAttribute('aria-label','Enlarge the floor plan of Type '+id)
  $('[data-image=home]').setAttribute('aria-label','Enlarge the street view of Type '+id)
  $('.feature').textContent=types[id].detail
  form.elements.model.value=String(id);status.textContent='';manual.hidden=true
  intro.textContent=note(Math.max(0,index))
  refresh(intro);refresh($('.feature'))
  for(const img of [plan,home])img.onload=()=>changeView(img)
  if(!active)poster.onload=()=>changeView(poster)
  canvas.setAttribute('aria-label',title+'. '+intro.textContent)
  if(app&&active){
    drawIntro=false
    try{app.select(id);dirty=true;schedule();changeView(canvas)}catch(err){console.warn('Using the still views.',err);fallback()}
  }
}
for(const b of $$('[data-type]'))b.addEventListener('click',()=>choose(Number(b.dataset.type)))
form.elements.model.addEventListener('change',e=>choose(Number(e.target.value)))
const stops=[0,1,2,3,4]
let index=-1,app,frame=0,active=true,inView=true,dirty=true,start=null
let drawIntro=true,progress=0,goal=0,last=0
function setChapter(i){
  if(index===i)return
  if(index!==-1)refresh(intro)
  index=i;story.dataset.chapter=i
  chapters.forEach((b,n)=>n===i?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'))
  intro.textContent=note(i)
  next.textContent=['Scroll to explore','See the structure','See the materials','See the home','Explore the project'][i]
  canvas.setAttribute('aria-label','Maison Veyra Type '+chosen+'. '+chapters[i].querySelector('.chapter-label').textContent+'. '+note(i))
}
function setProgress(t) {
  // Each segment fills into the next. No DOM measurement during scrolling.
  chapters.forEach((button,i)=>{
    const fill=i===4?clamp((t-3.5)*2):clamp(t-i)
    button.style.setProperty('--chapter-fill',fill)
  })
}
const distance=()=>story.offsetHeight-stage.offsetHeight
function chapter(i){
  if(!active||i>4){$('#project').scrollIntoView();return}
  const top=story.offsetTop+distance()*(i===4?4.15:stops[i])/4.76
  window.scrollTo({top,behavior:'smooth'})
}
chapters.forEach((b,i)=>{
  b.addEventListener('click',()=>chapter(i))
  b.addEventListener('keydown',e=>{
    const n={ArrowRight:Math.min(i+1,4),ArrowLeft:Math.max(i-1,0),Home:0,End:4}[e.key]
    if(n===undefined)return
    e.preventDefault();chapters[n].focus({preventScroll:true});chapter(n)
  })
})
$('.explore').addEventListener('click',()=>chapter(index+1))
// A preference change resizes both the scroll story and the miniature studies.
// Preserve the section's screen position through that single layout change.
function readingPosition(){
  if(story.getBoundingClientRect().bottom>=stage.offsetHeight)return null
  const blocks=$$('main>section[id],.sequence,#brief,footer.bar')
  const anchor=blocks.filter(el=>el.getBoundingClientRect().top<=mast.offsetHeight+3).pop()||blocks[0]
  const before=anchor.getBoundingClientRect().top
  return ()=>window.scrollBy({top:anchor.getBoundingClientRect().top-before,behavior:'instant'})
}
function fallback(){
  stage.style.removeProperty("--night");active=false;cancelAnimationFrame(frame);frame=0;app?.dispose();app=null
  const restore=readingPosition()
  story.classList.remove('live','boot');story.classList.add('static')
  setChapter(0);setProgress(0);next.textContent='View project'
  const poster=$('.poster');poster.src='/plan-'+chosen+'.webp'
  if(restore)restore()
  else if(scrollY>stage.offsetHeight)window.scrollTo(0,0)
  header()
}
function schedule(){
  if(!active||!app||!inView||document.hidden||frame)return
  frame=requestAnimationFrame(update)
}
function update(now){
  frame=0
  if(!inView||document.hidden||!active)return
  if(dirty){
    app.resize(Math.max(drawing.clientWidth,1),Math.max(drawing.clientHeight,1))
    dirty=false
  }
  if(start===null)start=now
  const dt=last?Math.min(400,now-last):90
  last=now
  if(Math.abs(goal-progress)<.002)progress=goal
  else progress+=(goal-progress)*(1-Math.exp(-dt/64))
  if(goal>.005)drawIntro=false
  const pen=drawIntro?clamp(.08+(now-start)/1930):1
  if(pen===1)drawIntro=false
  setChapter(Math.min(4,Math.floor(progress+.5)));setProgress(progress)
  stage.style.setProperty('--night',clamp((progress-.1)/.92))
  try{app.show(progress,pen)}catch(err){console.warn('Using the still views.',err);fallback();return}
  story.classList.remove('boot')
  if(progress!==goal||pen<1)schedule()
}
function track(){
  header()
  if(!active)return
  const raw=4.76*clamp((scrollY-story.offsetTop)/Math.max(1,distance()))
  const step=Math.floor(raw)
  // A little room on either side of each drawing stop for a trackpad or finger to settle.
  goal=Math.min(4,step+clamp((raw-step-.055)/.89))
  if(goal!==progress||dirty)schedule()
}
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting
  if(inView){track();schedule()}
  else if(frame){cancelAnimationFrame(frame);frame=0}
}).observe(story)
document.addEventListener('visibilitychange',schedule)
window.addEventListener('scroll',track,{passive:true})
new ResizeObserver(()=>{dirty=true;track()}).observe(drawing)
window.addEventListener('resize',()=>{dirty=true;track()})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
reduced.addEventListener('change',()=>{if(reduced.matches)fallback();else if(!active)startStory()})
async function startStory(){
  if(reduced.matches||!window.WebGL2RenderingContext){fallback();return}
  active=true;dirty=true;start=null;last=0
  const restore=story.classList.contains('static')?readingPosition():null
  story.classList.remove('static');story.classList.add('live','boot')
  restore?.()
  next.textContent='Scroll to explore'
  try{
    const [{createScene}]=await Promise.all([import('./scene.js'),document.fonts.ready])
    if(!active)return
    track();progress=goal
    drawIntro=progress===0&&!location.hash
    app=createScene(canvas,{intro:drawIntro,id:chosen})
    schedule()
  }catch(err){console.warn('Using the still views.',err);fallback()}
}
mast.classList.add('has-consult')
header()
interactions()
evening(reduced)
startStory()

